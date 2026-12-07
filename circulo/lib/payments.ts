import 'server-only';
import type Stripe from 'stripe';
import { db, type Community } from './db';
import { platformFeePct } from './stripe';

/** A referrer only counts if they are an active member of the community and not the buyer. */
export function validReferrer(communityId: number, buyerId: number, ref: unknown): number | null {
  const id = Number(ref);
  if (!Number.isInteger(id) || id <= 0 || id === buyerId) return null;
  const ok = db()
    .prepare(`SELECT 1 FROM memberships WHERE community_id = ? AND user_id = ? AND status = 'active'`)
    .get(communityId, id);
  return ok ? id : null;
}

export function grantMembership(opts: {
  communityId: number;
  userId: number;
  referrerId: number | null;
  subscriptionId?: string | null;
}) {
  db()
    .prepare(
      `INSERT INTO memberships (community_id, user_id, role, status, referred_by, stripe_subscription_id)
       VALUES (?, ?, 'member', 'active', ?, ?)
       ON CONFLICT (community_id, user_id) DO UPDATE SET
         status = 'active',
         referred_by = COALESCE(memberships.referred_by, excluded.referred_by),
         stripe_subscription_id = COALESCE(excluded.stripe_subscription_id, memberships.stripe_subscription_id)`,
    )
    .run(opts.communityId, opts.userId, opts.referrerId, opts.subscriptionId ?? null);
}

/** Records a payment once per stripe_ref (idempotent). Returns true if it was new. */
export function recordPayment(opts: {
  community: Pick<Community, 'id' | 'referral_pct'>;
  userId: number;
  amountCents: number;
  platformFeeCents: number;
  referrerId: number | null;
  stripeRef: string;
  kind: 'stripe' | 'demo';
}): boolean {
  const referralCents = opts.referrerId ? Math.round((opts.amountCents * opts.community.referral_pct) / 100) : 0;
  const res = db()
    .prepare(
      `INSERT OR IGNORE INTO payments
        (community_id, user_id, amount_cents, platform_fee_cents, referrer_id, referral_cents, stripe_ref, kind)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      opts.community.id,
      opts.userId,
      opts.amountCents,
      opts.platformFeeCents,
      opts.referrerId,
      referralCents,
      opts.stripeRef,
      opts.kind,
    );
  return res.changes > 0;
}

function communityById(id: number) {
  return db().prepare('SELECT * FROM communities WHERE id = ?').get(id) as Community | undefined;
}

function ownerIsConnected(c: Community): boolean {
  const row = db().prepare('SELECT stripe_ready FROM users WHERE id = ?').get(c.owner_id) as
    | { stripe_ready: number }
    | undefined;
  return !!row?.stripe_ready;
}

export function feeFor(c: Community, amountCents: number): number {
  return ownerIsConnected(c) ? Math.round((amountCents * platformFeePct()) / 100) : 0;
}

/** Grants access for a completed Checkout Session. Safe to call more than once. */
export function fulfillCheckoutSession(session: Stripe.Checkout.Session): { slug: string } | null {
  const meta = session.metadata ?? {};
  const communityId = Number(meta.community_id);
  const userId = Number(meta.user_id);
  const community = communityById(communityId);
  if (!community || !userId) return null;
  const paid = session.payment_status === 'paid' || session.payment_status === 'no_payment_required';
  if (session.status !== 'complete' || !paid) return null;

  const referrerId = meta.referrer_id ? Number(meta.referrer_id) || null : null;
  const subscriptionId =
    typeof session.subscription === 'string' ? session.subscription : session.subscription?.id ?? null;
  const amount = session.amount_total ?? community.price_cents;

  db().transaction(() => {
    grantMembership({ communityId, userId, referrerId, subscriptionId });
    recordPayment({
      community,
      userId,
      amountCents: amount,
      platformFeeCents: Number(meta.platform_fee_cents) || 0,
      referrerId,
      stripeRef: session.id,
      kind: 'stripe',
    });
  })();
  return { slug: community.slug };
}

/** Records a subscription renewal (not the first invoice — that one is covered by checkout). */
export function recordRenewal(invoice: Stripe.Invoice) {
  if (invoice.billing_reason !== 'subscription_cycle') return;
  const meta = invoice.parent?.subscription_details?.metadata ?? {};
  const communityId = Number(meta.community_id);
  const userId = Number(meta.user_id);
  const community = communityById(communityId);
  if (!community || !userId) return;
  const referrerId = meta.referrer_id ? Number(meta.referrer_id) || null : null;
  recordPayment({
    community,
    userId,
    amountCents: invoice.amount_paid,
    platformFeeCents: feeFor(community, invoice.amount_paid),
    referrerId,
    stripeRef: invoice.id!,
    kind: 'stripe',
  });
}

export function cancelBySubscription(subscriptionId: string) {
  db()
    .prepare(`UPDATE memberships SET status = 'canceled' WHERE stripe_subscription_id = ? AND role = 'member'`)
    .run(subscriptionId);
}
