import { redirect } from 'next/navigation';
import { loadCommunity } from '@/lib/community';
import { db } from '@/lib/db';
import { appUrl, platformFeePct } from '@/lib/stripe';
import { money, timeAgo } from '@/lib/format';
import { addCourse, addEvent, addLesson, deleteCourse, deleteEvent, deleteLesson, markReferralPaid, updateCommunity } from '@/app/actions';
import { Flash } from '@/components/ui';
import { CommunityFields } from '@/components/CommunityForm';

export const dynamic = 'force-dynamic';

export default async function Manage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const { c, user, isOwner } = await loadCommunity(slug);
  if (!isOwner || !user) redirect(`/c/${slug}`);

  const courses = db().prepare('SELECT * FROM courses WHERE community_id = ? ORDER BY position').all(c.id) as {
    id: number;
    title: string;
    description: string;
  }[];
  const lessons = db()
    .prepare(
      `SELECT l.id, l.course_id, l.title, l.video_url FROM lessons l JOIN courses co ON co.id = l.course_id
       WHERE co.community_id = ? ORDER BY l.position`,
    )
    .all(c.id) as { id: number; course_id: number; title: string; video_url: string }[];
  const events = db()
    .prepare('SELECT id, title, starts_at FROM events WHERE community_id = ? ORDER BY starts_at DESC LIMIT 30')
    .all(c.id) as { id: number; title: string; starts_at: string }[];
  const payments = db()
    .prepare(
      `SELECT p.*, u.name buyer, r.name referrer FROM payments p JOIN users u ON u.id = p.user_id
       LEFT JOIN users r ON r.id = p.referrer_id WHERE p.community_id = ? ORDER BY p.created_at DESC LIMIT 50`,
    )
    .all(c.id) as {
    id: number;
    amount_cents: number;
    platform_fee_cents: number;
    referral_cents: number;
    created_at: string;
    buyer: string;
    referrer: string | null;
    kind: string;
  }[];
  const totals = db()
    .prepare(
      `SELECT COALESCE(SUM(amount_cents),0) gross, COALESCE(SUM(platform_fee_cents),0) fees,
              COALESCE(SUM(referral_cents),0) refs FROM payments WHERE community_id = ?`,
    )
    .get(c.id) as { gross: number; fees: number; refs: number };
  const owed = db()
    .prepare(
      `SELECT p.referrer_id, u.name, u.email, SUM(p.referral_cents) owed, COUNT(*) n FROM payments p JOIN users u ON u.id = p.referrer_id
       WHERE p.community_id = ? AND p.referral_paid = 0 AND p.referral_cents > 0 GROUP BY p.referrer_id ORDER BY owed DESC`,
    )
    .all(c.id) as { referrer_id: number; name: string; email: string; owed: number; n: number }[];

  return (
    <main className="wrap" style={{ paddingTop: 24, paddingBottom: 60, maxWidth: 900 }}>
      <Flash sp={sp} />

      <div className="grid3">
        <div className="card pad"><div className="muted small">Gross sales</div><h2 style={{ margin: 0 }}>{money(totals.gross)}</h2></div>
        <div className="card pad"><div className="muted small">Circulo fee</div><h2 style={{ margin: 0 }}>{money(totals.fees)}</h2>
          <div className="hint">{user.stripe_ready ? `${platformFeePct()}% per sale` : 'Connect Stripe on your dashboard to receive payouts'}</div></div>
        <div className="card pad"><div className="muted small">Referral commissions</div><h2 style={{ margin: 0 }}>{money(totals.refs)}</h2></div>
      </div>

      <div className="card pad" style={{ marginTop: 18 }}>
        <div className="muted small">Your circle&apos;s link</div>
        <input readOnly value={`${appUrl()}/c/${slug}`} />
      </div>

      <h2 style={{ marginTop: 34 }}>Details &amp; pricing</h2>
      <form action={updateCommunity} className="card pad">
        <input type="hidden" name="slug" value={slug} />
        <CommunityFields c={c} />
        <button className="btn accent">Save changes</button>
      </form>

      <h2 id="classroom" style={{ marginTop: 34 }}>Classroom</h2>
      <div className="stack">
        {courses.map((co) => (
          <div key={co.id} className="card pad">
            <div className="row between">
              <h3 style={{ margin: 0 }}>📘 {co.title}</h3>
              <form action={deleteCourse}>
                <input type="hidden" name="slug" value={slug} />
                <input type="hidden" name="course_id" value={co.id} />
                <button className="linkbtn small">Delete course</button>
              </form>
            </div>
            <ol style={{ paddingLeft: 20 }}>
              {lessons.filter((l) => l.course_id === co.id).map((l) => (
                <li key={l.id} style={{ padding: '4px 0' }}>
                  <span className="row between">
                    <span>{l.title} {l.video_url ? <span className="pill">▶ video</span> : null}</span>
                    <form action={deleteLesson}>
                      <input type="hidden" name="slug" value={slug} />
                      <input type="hidden" name="lesson_id" value={l.id} />
                      <button className="linkbtn small">Remove</button>
                    </form>
                  </span>
                </li>
              ))}
            </ol>
            <details>
              <summary className="btn ghost tiny">+ Add lesson</summary>
              <form action={addLesson} style={{ marginTop: 12 }}>
                <input type="hidden" name="slug" value={slug} />
                <input type="hidden" name="course_id" value={co.id} />
                <div className="field"><label>Lesson title</label><input name="title" required /></div>
                <div className="field"><label>Video link (YouTube, Vimeo or Loom)</label><input name="video_url" placeholder="https://youtu.be/…" /></div>
                <div className="field"><label>Notes</label><textarea name="body" /></div>
                <button className="btn">Add lesson</button>
              </form>
            </details>
          </div>
        ))}
        <form action={addCourse} className="card pad">
          <input type="hidden" name="slug" value={slug} />
          <h3>New course</h3>
          <div className="grid2">
            <div className="field"><label>Title</label><input name="title" required /></div>
            <div className="field"><label>Short description</label><input name="description" /></div>
          </div>
          <button className="btn">Add course</button>
        </form>
      </div>

      <h2 id="calendar" style={{ marginTop: 34 }}>Calendar</h2>
      <div className="card pad">
        {events.map((e) => (
          <div key={e.id} className="row between" style={{ padding: '6px 0', borderBottom: '1px solid var(--line)' }}>
            <span><span className="pill">{e.starts_at}</span> {e.title}</span>
            <form action={deleteEvent}>
              <input type="hidden" name="slug" value={slug} />
              <input type="hidden" name="event_id" value={e.id} />
              <button className="linkbtn small">Remove</button>
            </form>
          </div>
        ))}
        <form action={addEvent} style={{ marginTop: events.length ? 16 : 0 }}>
          <input type="hidden" name="slug" value={slug} />
          <div className="grid2">
            <div className="field"><label>Event title</label><input name="title" required placeholder="Weekly live Q&A" /></div>
            <div className="field"><label>Meeting link</label><input name="link" type="url" placeholder="https://zoom.us/… or Google Meet" /></div>
          </div>
          <div className="grid3">
            <div className="field"><label>Date</label><input name="date" type="date" required /></div>
            <div className="field"><label>Time (PHT)</label><input name="time" type="time" defaultValue="19:00" required /></div>
            <div className="field"><label>Length (minutes)</label><input name="duration_min" type="number" defaultValue={60} min={15} max={600} /></div>
          </div>
          <div className="field"><label>Description</label><input name="description" /></div>
          <button className="btn">Add event</button>
        </form>
      </div>

      <h2 id="referrals" style={{ marginTop: 34 }}>Referral payouts owed</h2>
      <div className="card">
        {owed.length ? (
          <table>
            <thead><tr><th>Member</th><th>Sales</th><th>Owed</th><th /></tr></thead>
            <tbody>
              {owed.map((o) => (
                <tr key={o.referrer_id}>
                  <td>{o.name}<div className="muted small">{o.email}</div></td>
                  <td>{o.n}</td>
                  <td><b>{money(o.owed)}</b></td>
                  <td style={{ textAlign: 'right' }}>
                    <form action={markReferralPaid}>
                      <input type="hidden" name="slug" value={slug} />
                      <input type="hidden" name="referrer_id" value={o.referrer_id} />
                      <button className="btn ghost tiny">Mark as paid</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="pad muted">Nothing owed. Pay referrers yourself (GCash, bank), then mark them paid here.</div>
        )}
      </div>

      <h2 style={{ marginTop: 34 }}>Recent sales</h2>
      <div className="card">
        {payments.length ? (
          <table>
            <thead><tr><th>Member</th><th>Amount</th><th>Fee</th><th>Referred by</th><th>When</th></tr></thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id}>
                  <td>{p.buyer} {p.kind === 'demo' ? <span className="pill">demo</span> : null}</td>
                  <td>{money(p.amount_cents)}</td>
                  <td>{money(p.platform_fee_cents)}</td>
                  <td>{p.referrer ? `${p.referrer} (${money(p.referral_cents)})` : '—'}</td>
                  <td className="muted">{timeAgo(p.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="pad muted">No sales yet.</div>
        )}
      </div>
    </main>
  );
}
