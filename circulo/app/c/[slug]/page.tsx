import Link from 'next/link';
import { loadCommunity } from '@/lib/community';
import { db } from '@/lib/db';
import { appUrl, stripe } from '@/lib/stripe';
import { priceLabel } from '@/lib/format';
import { joinCommunity, leaveCommunity } from '@/app/actions';
import { Avatar, Flash } from '@/components/ui';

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
      `SELECT co.id, co.title, co.description, (SELECT COUNT(*) FROM lessons l WHERE l.course_id = co.id) n
       FROM courses co WHERE co.community_id = ? ORDER BY co.position`,
    )
    .all(c.id) as { id: number; title: string; description: string; n: number }[];
  const owner = db().prepare('SELECT name, color FROM users WHERE id = ?').get(c.owner_id) as { name: string; color: string };
  const ref = sp.ref ?? '';
  const referrer = ref
    ? (db().prepare('SELECT name FROM users WHERE id = ?').get(Number(ref)) as { name: string } | undefined)
    : undefined;
  const lessonsTotal = courses.reduce((a, x) => a + x.n, 0);

  return (
    <main className="wrap c-main">
      <div>
        <Flash sp={sp} />
        <div className="card pad">
          {c.tagline ? <h2 style={{ fontSize: '1.4rem' }}>{c.tagline}</h2> : null}
          <div className="pre" style={{ color: 'var(--ink-2)' }}>{c.description || 'No description yet.'}</div>
        </div>
        <div className="section-title" style={{ marginTop: 26 }}>
          <h3>What&apos;s inside</h3>
          <span className="muted small">{courses.length} courses · {lessonsTotal} lessons</span>
        </div>
        {courses.length ? (
          <div className="card">
            {courses.map((co, i) => (
              <div key={co.id} className="row" style={{ padding: '14px 18px', borderTop: i ? '1px solid var(--line)' : 0 }}>
                <span className="pill">{m ? '📖' : '🔒'}</span>
                <div className="grow">
                  <b>{co.title}</b>
                  {co.description ? <div className="muted small">{co.description}</div> : null}
                </div>
                <span className="muted small">{co.n} lessons</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="card pad muted">The creator hasn&apos;t published courses yet.</div>
        )}
      </div>

      <aside className="side">
        <div className="card pad">
          <div className="price" style={{ fontSize: 28, fontFamily: 'var(--serif)' }}>{priceLabel(c)}</div>
          <div className="muted small" style={{ marginBottom: 14 }}>
            {c.price_cents
              ? c.billing === 'one_time'
                ? 'One payment, lifetime access'
                : `Renews every ${c.billing}. Cancel anytime.`
              : 'Free to join'}
          </div>
          {m ? (
            <>
              <Link href={`/c/${slug}/feed`} className="btn accent block big">Open community</Link>
              {!isOwner ? (
                <form action={leaveCommunity} style={{ marginTop: 10, textAlign: 'center' }}>
                  <input type="hidden" name="slug" value={slug} />
                  <button className="linkbtn small">{c.billing !== 'one_time' && c.price_cents ? 'Cancel membership' : 'Leave circle'}</button>
                </form>
              ) : null}
            </>
          ) : (
            <form action={joinCommunity}>
              <input type="hidden" name="slug" value={slug} />
              <input type="hidden" name="ref" value={ref} />
              <button className="btn accent block big">
                {c.price_cents ? `Join for ${priceLabel(c)}` : 'Join for free'}
              </button>
              {referrer ? <div className="hint center" style={{ marginTop: 8 }}>Invited by {referrer.name}</div> : null}
              {c.price_cents ? (
                <div className="hint center" style={{ marginTop: 8 }}>
                  {stripe() ? '🔒 Secure checkout by Stripe' : 'Demo mode — payment will be simulated'}
                </div>
              ) : null}
              {!user ? <div className="hint center">You&apos;ll create an account first.</div> : null}
            </form>
          )}
        </div>

        {m && c.referral_pct > 0 && user ? (
          <div className="card pad">
            <h3>Invite &amp; earn {c.referral_pct}%</h3>
            <p className="small muted">Share your link. You earn {c.referral_pct}% of every membership it sells.</p>
            <input readOnly value={`${appUrl()}/c/${slug}?ref=${user.id}`} />
          </div>
        ) : null}

        <div className="card pad">
          <div className="row">
            <Avatar name={owner.name} color={owner.color} size="lg" />
            <div>
              <div className="muted small">Your host</div>
              <b>{owner.name}</b>
            </div>
          </div>
        </div>
      </aside>
    </main>
  );
}
