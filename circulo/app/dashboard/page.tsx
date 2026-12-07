import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { communitiesForUser, db } from '@/lib/db';
import { stripe, platformFeePct } from '@/lib/stripe';
import { money, priceLabel } from '@/lib/format';
import { CommunityCardView, Flash } from '@/components/ui';

export const dynamic = 'force-dynamic';

export default async function Dashboard({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireUser('/dashboard');
  const sp = await searchParams;
  const mine = communitiesForUser(user.id);
  const owned = mine.filter((c) => c.role === 'owner');
  const joined = mine.filter((c) => c.role !== 'owner');

  const revenue = db()
    .prepare(
      `SELECT COALESCE(SUM(p.amount_cents - p.platform_fee_cents),0) net, COUNT(*) n
       FROM payments p JOIN communities c ON c.id = p.community_id WHERE c.owner_id = ?`,
    )
    .get(user.id) as { net: number; n: number };
  const referral = db()
    .prepare(
      `SELECT COALESCE(SUM(CASE WHEN referral_paid = 0 THEN referral_cents END),0) owed,
              COALESCE(SUM(CASE WHEN referral_paid = 1 THEN referral_cents END),0) paid,
              COUNT(*) n
       FROM payments WHERE referrer_id = ? AND referral_cents > 0`,
    )
    .get(user.id) as { owed: number; paid: number; n: number };
  const hasStripe = !!stripe();

  return (
    <main className="wrap" style={{ padding: '36px 20px' }}>
      <div className="row between wrap-row">
        <h1 style={{ fontSize: '2.3rem' }}>Hi, {user.name.split(' ')[0]}</h1>
        <Link href="/create" className="btn accent">+ New circle</Link>
      </div>
      <Flash sp={sp} />

      <div className="grid3" style={{ marginTop: 10 }}>
        <div className="card pad">
          <div className="muted small">Your earnings (after Circulo fee)</div>
          <h2 style={{ margin: '6px 0 0' }}>{money(revenue.net)}</h2>
          <div className="muted small">{revenue.n} sales</div>
        </div>
        <div className="card pad">
          <div className="muted small">Referral commissions owed to you</div>
          <h2 style={{ margin: '6px 0 0' }}>{money(referral.owed)}</h2>
          <div className="muted small">{money(referral.paid)} already paid · {referral.n} referrals</div>
        </div>
        <div className="card pad">
          <div className="muted small">Payouts</div>
          {user.stripe_ready ? (
            <>
              <h3 style={{ margin: '6px 0 4px' }}>✅ Stripe connected</h3>
              <div className="muted small">Sales pay out to your bank. Circulo keeps {platformFeePct()}%.</div>
            </>
          ) : (
            <>
              <h3 style={{ margin: '6px 0 8px' }}>{user.stripe_account_id ? 'Finish Stripe setup' : 'Connect Stripe to get paid'}</h3>
              {hasStripe ? (
                <a href="/api/stripe/connect" className="btn tiny">Connect payouts</a>
              ) : (
                <div className="muted small">Available once the platform Stripe key is set.</div>
              )}
            </>
          )}
        </div>
      </div>

      <div className="section-title">
        <h2>Circles you run</h2>
      </div>
      {owned.length ? (
        <div className="card">
          <table>
            <thead>
              <tr>
                <th>Circle</th>
                <th>Members</th>
                <th>Price</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {owned.map((c) => (
                <tr key={c.id}>
                  <td>
                    <Link href={`/c/${c.slug}/feed`} className="row">
                      <span style={{ fontSize: 20 }}>{c.emoji}</span> <b>{c.name}</b>
                    </Link>
                  </td>
                  <td>{c.member_count}</td>
                  <td>{priceLabel(c)}</td>
                  <td style={{ textAlign: 'right' }}>
                    <Link href={`/c/${c.slug}/manage`} className="btn ghost tiny">Manage</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card pad muted">
          You don&apos;t run a circle yet. <Link href="/create" style={{ color: 'var(--accent)' }}>Start one</Link> — it&apos;s free.
        </div>
      )}

      <div className="section-title">
        <h2>Circles you&apos;re in</h2>
      </div>
      {joined.length ? (
        <div className="cards">
          {joined.map((c) => (
            <CommunityCardView key={c.id} c={c} />
          ))}
        </div>
      ) : (
        <div className="card pad muted">
          Nothing yet. <Link href="/#explore" style={{ color: 'var(--accent)' }}>Explore circles</Link>.
        </div>
      )}
    </main>
  );
}
