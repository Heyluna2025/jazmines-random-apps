import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { stripe, appUrl } from '@/lib/stripe';

export const runtime = 'nodejs';

/** Starts (or resumes) Stripe Connect Express onboarding for the signed-in creator. */
export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.redirect(`${appUrl()}/login?next=/dashboard`);
  const s = stripe();
  if (!s) return NextResponse.redirect(`${appUrl()}/dashboard?error=${encodeURIComponent('Add STRIPE_SECRET_KEY to enable payouts.')}`);

  let accountId = user.stripe_account_id;
  if (!accountId) {
    const account = await s.accounts.create({
      type: 'express',
      email: user.email,
      capabilities: { card_payments: { requested: true }, transfers: { requested: true } },
      metadata: { circulo_user_id: String(user.id) },
    });
    accountId = account.id;
    db().prepare('UPDATE users SET stripe_account_id = ? WHERE id = ?').run(accountId, user.id);
  }

  const link = await s.accountLinks.create({
    account: accountId,
    type: 'account_onboarding',
    refresh_url: `${appUrl()}/api/stripe/connect`,
    return_url: `${appUrl()}/api/stripe/connect/return`,
  });
  return NextResponse.redirect(link.url);
}
