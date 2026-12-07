import Link from 'next/link';
import { redirect } from 'next/navigation';
import { stripe } from '@/lib/stripe';
import { fulfillCheckoutSession } from '@/lib/payments';

export const dynamic = 'force-dynamic';

/** Stripe sends buyers here. We confirm the session ourselves so access works even before the webhook lands. */
export default async function Success({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { session_id } = await searchParams;
  const s = stripe();
  if (!s || !session_id) redirect('/');
  const session = await s.checkout.sessions.retrieve(session_id);
  const done = fulfillCheckoutSession(session);
  if (done) redirect(`/c/${done.slug}/feed?welcome=1`);
  return (
    <main className="wrap narrow center" style={{ padding: '80px 20px' }}>
      <h1 style={{ fontSize: '2rem' }}>Payment processing…</h1>
      <p className="muted">Your payment hasn&apos;t cleared yet. You&apos;ll get access as soon as Stripe confirms it.</p>
      <Link href="/dashboard" className="btn">Go to my circles</Link>
    </main>
  );
}
