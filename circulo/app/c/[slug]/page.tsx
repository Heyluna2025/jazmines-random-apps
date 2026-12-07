import Link from 'next/link';
import { loadCommunity } from '@/lib/community';
import { db } from '@/lib/db';
import { appUrl, stripe } from '@/lib/stripe';
import { compact, priceLabel } from '@/lib/format';
import { joinCommunity, leaveCommunity } from '@/app/actions';
import { Avatar, CoverArt, Flash } from '@/components/ui';
import { CommunitySide } from '@/components/CommunitySide';

export const dynamic = 'force-dynamic';

export default async function About({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const { c, user, m, isOwner } = await loadCommunity(slug);
  const courses = db()
    .prepare(
      `SELECT co.id, co.title, (SELECT COUNT(*) FROM lessons l WHERE l.course_id = co.id) n
       FROM courses co WHERE co.community_id = ? ORDER BY co.position`,
    )
    .all(c.id) as { id: number; title: string; n: number }[];
  const owner = db().prepare('SELECT name, color FROM users WHERE id = ?').get(c.owner_id) as { name: string; color: string };
  const ref = sp.ref ?? '';
  const referrer = ref
    ? (db().prepare('SELECT name FROM users WHERE id = ?').get(Number(ref)) as { name: string } | undefined)
    : undefined;
  const joinLabel = c.price_cents ? `Join ${priceLabel(c)}` : 'Join group';

  return (
    <main className="wrap c-main">
      <div>
        <Flash sp={sp} />
        <div className="card pad">
          <h2 style={{ fontSize: '1.6rem' }}>{c.name}</h2>
          <div className="about-cover">
            <CoverArt c={c} title />
          </div>
          <div className="facts">
            <span>🌐 Public</span>
            <span>👥 {compact(c.member_count)} members</span>
            <span>🏷 {priceLabel(c)}</span>
            <span className="row" style={{ gap: 6 }}>
              <Avatar name={owner.name} color={owner.color} size="sm" /> By {owner.name}
            </span>
          </div>
          {c.tagline ? <p style={{ fontWeight: 600, fontSize: 17 }}>{c.tagline}</p> : null}
          <div className="pre" style={{ color: 'var(--ink-2)' }}>{c.description || 'No description yet.'}</div>
          {courses.length ? (
            <>
              <h3 style={{ marginTop: 24 }}>What&apos;s inside</h3>
              <ul style={{ paddingLeft: 18, margin: 0, color: 'var(--ink-2)' }}>
                {courses.map((co) => (
                  <li key={co.id}>
                    {co.title} <span className="muted small">· {co.n} lessons</span>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </div>
      </div>

      <aside className="side first">
        <CommunitySide c={c}>
          {m ? (
            <>
              <Link href={`/c/${slug}/feed`} className="btn block upper">Open community</Link>
              {!isOwner ? (
                <form action={leaveCommunity} style={{ marginTop: 10, textAlign: 'center' }}>
                  <input type="hidden" name="slug" value={slug} />
                  <button className="linkbtn small">
                    {c.billing !== 'one_time' && c.price_cents ? 'Cancel membership' : 'Leave group'}
                  </button>
                </form>
              ) : null}
            </>
          ) : (
            <form action={joinCommunity}>
              <input type="hidden" name="slug" value={slug} />
              <input type="hidden" name="ref" value={ref} />
              <button className="btn block big upper">{joinLabel}</button>
              {referrer ? <div className="hint center" style={{ marginTop: 8 }}>Invited by {referrer.name}</div> : null}
              {c.price_cents ? (
                <div className="hint center" style={{ marginTop: 6 }}>
                  {c.billing === 'one_time' ? 'One payment, lifetime access. ' : `Billed every ${c.billing}. Cancel anytime. `}
                  {stripe() ? 'Secure checkout by Stripe.' : 'Demo: payment is simulated.'}
                </div>
              ) : null}
              {!user ? <div className="hint center">You&apos;ll create an account first.</div> : null}
            </form>
          )}
        </CommunitySide>

        {m && c.referral_pct > 0 && user ? (
          <div className="card pad">
            <b>Invite &amp; earn {c.referral_pct}%</b>
            <p className="small muted" style={{ margin: '6px 0 10px' }}>
              You earn {c.referral_pct}% of every membership your link sells.
            </p>
            <input readOnly value={`${appUrl()}/c/${slug}?ref=${user.id}`} />
          </div>
        ) : null}
      </aside>
    </main>
  );
}
