import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCommunity } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { stripe } from '@/lib/stripe';
import { priceLabel } from '@/lib/format';
import { completeDemoCheckout } from '@/app/actions';

export default async function DemoCheckout({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  if (stripe()) redirect('/');
  const c = getCommunity(sp.c ?? '');
  if (!c) redirect('/');
  await requireUser(`/c/${c.slug}`);
  return (
    <main className="wrap" style={{ maxWidth: 440, padding: '60px 20px' }}>
      <div className="card pad center">
        <div style={{ fontSize: 44 }}>{c.emoji}</div>
        <h2>{c.name}</h2>
        <p className="price" style={{ fontSize: 26 }}>{priceLabel(c)}</p>
        <p className="muted small">
          This is a simulated checkout because no Stripe key is configured. With a key, members go to Stripe Checkout
          instead.
        </p>
        <form action={completeDemoCheckout}>
          <input type="hidden" name="slug" value={c.slug} />
          <input type="hidden" name="ref" value={sp.ref ?? ''} />
          <button className="btn accent block big">Simulate successful payment</button>
        </form>
        <p style={{ marginTop: 12 }}><Link href={`/c/${c.slug}`} className="muted small">Cancel</Link></p>
      </div>
    </main>
  );
}
