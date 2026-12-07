import { loadCommunity } from '@/lib/community';
import { db } from '@/lib/db';
import { LEVELS, leaderboard, levelFor, pointsByUser, toNextLevel } from '@/lib/levels';
import { Avatar } from '@/components/ui';

export const dynamic = 'force-dynamic';

export default async function Leaderboards({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { c, user } = await loadCommunity(slug, { member: true });
  const points = pointsByUser(c.id);
  const mine = points.get(user!.id) ?? 0;
  const myLevel = levelFor(mine);
  const next = toNextLevel(mine);
  const memberIds = db()
    .prepare(`SELECT user_id FROM memberships WHERE community_id = ? AND status = 'active'`)
    .all(c.id) as { user_id: number }[];
  const dist = LEVELS.map(() => 0);
  memberIds.forEach(({ user_id }) => dist[levelFor(points.get(user_id) ?? 0) - 1]++);
  const total = Math.max(1, memberIds.length);
  const boards: [string, number | undefined][] = [
    ['Leaderboard (7-day)', 7],
    ['Leaderboard (30-day)', 30],
    ['Leaderboard (all-time)', undefined],
  ];

  return (
    <main className="wrap" style={{ paddingTop: 24, paddingBottom: 60 }}>
      <div className="card level-hero">
        <div className="me">
          <Avatar name={user!.name} color={user!.color} size="lg" level={myLevel} />
          <h2 style={{ margin: '10px 0 0' }}>{user!.name}</h2>
          <div className="link" style={{ fontWeight: 600 }}>Level {myLevel}</div>
          <div className="muted small">
            {next === null ? 'Max level reached 🎉' : <><b style={{ color: 'var(--ink)' }}>{next}</b> points to level up</>}
          </div>
        </div>
        <div className="level-list">
          {LEVELS.map((min, i) => (
            <div key={i} className={`level-row ${myLevel >= i + 1 ? 'reached' : ''}`}>
              <span className="badge">{myLevel > i + 1 ? '✓' : i + 1}</span>
              <div>
                <div style={{ fontWeight: 500 }}>Level {i + 1}</div>
                <div className="muted tiny-text">
                  {min} pts · {Math.round((dist[i] / total) * 100)}% of members
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <p className="muted small" style={{ marginTop: 10 }}>
        You earn 1 point each time another member likes your post. Points are counted per community.
      </p>

      <div className="boards">
        {boards.map(([title, days]) => {
          const rows = leaderboard(c.id, days, 10);
          return (
            <div key={title} className="card board" style={{ paddingBottom: 10 }}>
              <h3>{title}</h3>
              {rows.length ? (
                rows.map((r, i) => (
                  <div key={r.id} className="board-row">
                    <span className="pos">{['🥇', '🥈', '🥉'][i] ?? i + 1}</span>
                    <Avatar name={r.name} color={r.color} size="sm" level={r.level} />
                    <span className="grow ellipsis">{r.name}</span>
                    <span className="pts">{days ? '+' : ''}{r.points}</span>
                  </div>
                ))
              ) : (
                <div className="board-row muted">No points yet.</div>
              )}
            </div>
          );
        })}
      </div>
    </main>
  );
}
