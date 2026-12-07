import Link from 'next/link';
import { loadCommunity } from '@/lib/community';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

type Ev = { id: number; title: string; description: string; starts_at: string; duration_min: number; link: string };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** Today's date in Manila, as YYYY-MM-DD. */
function manilaToday(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(new Date());
}

function fmtTime(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')}${h < 12 ? 'am' : 'pm'}`;
}

export default async function Calendar({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const { c, isOwner } = await loadCommunity(slug, { member: true });
  const today = manilaToday();
  const [ty, tm] = today.split('-').map(Number);
  const m = /^(\d{4})-(\d{2})$/.exec(sp.month ?? '');
  const year = m ? Number(m[1]) : ty;
  const month = m ? Number(m[2]) : tm; // 1-12
  const ym = (y: number, mo: number) => `${y}-${String(mo).padStart(2, '0')}`;
  const prev = month === 1 ? ym(year - 1, 12) : ym(year, month - 1);
  const next = month === 12 ? ym(year + 1, 1) : ym(year, month + 1);

  const events = db()
    .prepare(`SELECT * FROM events WHERE community_id = ? AND starts_at LIKE ? ORDER BY starts_at`)
    .all(c.id, `${ym(year, month)}-%`) as Ev[];
  const upcoming = db()
    .prepare(`SELECT * FROM events WHERE community_id = ? AND substr(starts_at, 1, 10) >= ? ORDER BY starts_at LIMIT 5`)
    .all(c.id, today) as Ev[];

  const first = new Date(Date.UTC(year, month - 1, 1));
  const startDow = first.getUTCDay();
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells: { date: string | null; n: number }[] = [];
  for (let i = 0; i < startDow; i++) cells.push({ date: null, n: 0 });
  for (let d = 1; d <= days; d++) cells.push({ date: `${ym(year, month)}-${String(d).padStart(2, '0')}`, n: d });
  while (cells.length % 7) cells.push({ date: null, n: 0 });

  return (
    <main className="wrap" style={{ paddingTop: 24, paddingBottom: 60 }}>
      {upcoming.length ? (
        <div className="card pad" style={{ marginBottom: 18 }}>
          <b>Upcoming events</b>
          {upcoming.map((e) => (
            <div key={e.id} className="row" style={{ marginTop: 10 }}>
              <span className="pill accent">{e.starts_at.slice(5, 10).replace('-', '/')} · {fmtTime(e.starts_at.slice(11))}</span>
              <span className="grow ellipsis"><b>{e.title}</b> <span className="muted small">{e.description}</span></span>
              {e.link ? <a href={e.link} target="_blank" rel="noreferrer" className="btn tiny">Join</a> : null}
            </div>
          ))}
        </div>
      ) : null}

      <div className="cal-head">
        <Link href={`?month=${prev}`} className="btn ghost tiny">‹</Link>
        <h2 style={{ margin: 0 }}>{MONTHS[month - 1]} {year}</h2>
        <div className="row">
          <Link href={`?month=${next}`} className="btn ghost tiny">›</Link>
          {isOwner ? <Link href={`/c/${slug}/manage#calendar`} className="btn tiny">+ Event</Link> : null}
        </div>
      </div>
      <div className="cal">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
          <div key={d} className="dow">{d}</div>
        ))}
        {cells.map((cell, i) => (
          <div key={i} className={`day ${cell.date ? '' : 'out'} ${cell.date === today ? 'today' : ''}`}>
            {cell.date ? <span className="num">{cell.n}</span> : null}
            {cell.date
              ? events
                  .filter((e) => e.starts_at.startsWith(cell.date!))
                  .map((e) =>
                    e.link ? (
                      <a key={e.id} className="ev" href={e.link} target="_blank" rel="noreferrer" title={e.title}>
                        {fmtTime(e.starts_at.slice(11))} {e.title}
                      </a>
                    ) : (
                      <span key={e.id} className="ev" title={e.title}>{fmtTime(e.starts_at.slice(11))} {e.title}</span>
                    ),
                  )
              : null}
          </div>
        ))}
      </div>
      <p className="muted small" style={{ marginTop: 10 }}>Times are Philippine time (PHT).</p>
    </main>
  );
}
