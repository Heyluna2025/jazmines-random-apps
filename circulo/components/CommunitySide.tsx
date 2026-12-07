import Link from 'next/link';
import type { CommunityCard } from '@/lib/db';
import { db } from '@/lib/db';
import { compact } from '@/lib/format';
import { appUrl } from '@/lib/stripe';
import { CoverArt } from './ui';

/** Right-hand card: cover, name, link, description, stats and a call to action. */
export function CommunitySide({ c, children }: { c: CommunityCard; children?: React.ReactNode }) {
  const posts = (db().prepare('SELECT COUNT(*) n FROM posts WHERE community_id = ?').get(c.id) as { n: number }).n;
  const courses = (db().prepare('SELECT COUNT(*) n FROM courses WHERE community_id = ?').get(c.id) as { n: number }).n;
  return (
    <div className="card side-card">
      <CoverArt c={c} />
      <div className="inner">
        <h3>{c.name}</h3>
        <div className="muted small ellipsis" style={{ marginBottom: 10 }}>
          {appUrl().replace(/^https?:\/\//, '')}/c/{c.slug}
        </div>
        <p className="small" style={{ color: 'var(--ink-2)' }}>{c.tagline || c.description.slice(0, 160)}</p>
        <div className="side-stats">
          <div><b>{compact(c.member_count)}</b><span>Members</span></div>
          <div><b>{compact(posts)}</b><span>Posts</span></div>
          <div><b>{courses}</b><span>Courses</span></div>
        </div>
        {children}
      </div>
    </div>
  );
}

export function MiniLeaderboard({
  slug,
  rows,
}: {
  slug: string;
  rows: { id: number; name: string; color: string; points: number; level: number }[];
}) {
  return (
    <div className="card">
      <div className="row between" style={{ padding: '14px 16px 4px' }}>
        <b>Leaderboard (30-day)</b>
      </div>
      {rows.length ? (
        rows.map((r, i) => (
          <div key={r.id} className="board-row">
            <span className="pos">{['🥇', '🥈', '🥉'][i] ?? i + 1}</span>
            <span className="grow ellipsis">{r.name}</span>
            <span className="pts">+{r.points}</span>
          </div>
        ))
      ) : (
        <div className="board-row muted">No points yet. Likes on your posts earn points.</div>
      )}
      <div style={{ padding: '8px 16px 14px' }}>
        <Link href={`/c/${slug}/leaderboards`} className="link small">See all leaderboards</Link>
      </div>
    </div>
  );
}
