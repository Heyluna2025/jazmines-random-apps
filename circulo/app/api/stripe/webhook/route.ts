import { NextResponse } from 'next/server';
import type Stripe from 'stripe';
import { stripe } from '@/lib/stripe';
import { db } from '@/lib/db';
import { cancelBySubscription, fulfillCheckoutSession, recordRenewal } from '@/lib/payments';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  const s = stripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!s || !secret) return NextResponse.json({ error: 'Stripe is not configured' }, { status: 400 });

  let event: Stripe.Event;
  try {
    event = s.webhooks.constructEvent(await req.text(), req.headers.get('stripe-signature') ?? '', secret);
  } catch {
    return NextResponse.json({ error: 'Bad signature' }, { status: 400 });
  }

  switch (event.type) {
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded':
      fulfillCheckoutSession(event.data.object);
      break;
    case 'invoice.paid':
      recordRenewal(event.data.object);
      break;
    case 'customer.subscription.deleted':
      cancelBySubscription(event.data.object.id);
      break;
    case 'account.updated': {
      const a = event.data.object;
      db()
        .prepare('UPDATE users SET stripe_ready = ? WHERE stripe_account_id = ?')
        .run(a.charges_enabled && a.details_submitted ? 1 : 0, a.id);
      break;
    }
  }
  return NextResponse.json({ received: true });
}
