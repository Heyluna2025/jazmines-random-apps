import 'server-only';
import { db } from './db';

/** Points needed to reach each level (index 0 = level 1). One like on your post = 1 point. */
export const LEVELS = [0, 5, 15, 40, 100, 250, 600, 1500, 4000];

export function levelFor(points: number): number {
  let lvl = 1;
  LEVELS.forEach((min, i) => {
    if (points >= min) lvl = i + 1;
  });
  return lvl;
}

export function toNextLevel(points: number): number | null {
  const next = LEVELS.find((min) => min > points);
  return next === undefined ? null : next - points;
}

/** Points per member of a community, optionally only counting likes since `days` ago. */
export function pointsByUser(communityId: number, days?: number): Map<number, number> {
  const rows = db()
    .prepare(
      `SELECT p.user_id, COUNT(*) pts FROM likes l JOIN posts p ON p.id = l.post_id
       WHERE p.community_id = ? AND l.user_id != p.user_id ${days ? `AND l.created_at >= datetime('now', ?)` : ''}
       GROUP BY p.user_id`,
    )
    .all(...(days ? [communityId, `-${days} days`] : [communityId])) as { user_id: number; pts: number }[];
  return new Map(rows.map((r) => [r.user_id, r.pts]));
}

export type Ranked = { id: number; name: string; color: string; points: number; level: number };

export function leaderboard(communityId: number, days?: number, limit = 10): Ranked[] {
  const all = pointsByUser(communityId, days);
  const total = days ? pointsByUser(communityId) : all;
  const ids = [...all.entries()].filter(([, p]) => p > 0).sort((a, b) => b[1] - a[1]).slice(0, limit);
  if (!ids.length) return [];
  const users = db()
    .prepare(`SELECT id, name, color FROM users WHERE id IN (${ids.map(() => '?').join(',')})`)
    .all(...ids.map(([id]) => id)) as { id: number; name: string; color: string }[];
  const byId = new Map(users.map((u) => [u.id, u]));
  return ids.map(([id, points]) => ({ ...byId.get(id)!, points, level: levelFor(total.get(id) ?? 0) }));
}
