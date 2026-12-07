import Link from 'next/link';
import { loadCommunity } from '@/lib/community';
import { db } from '@/lib/db';
import { timeAgo } from '@/lib/format';
import { levelFor, pointsByUser } from '@/lib/levels';
import { Avatar } from '@/components/ui';

export const dynamic = 'force-dynamic';

export default async function Members({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const { c } = await loadCommunity(slug, { member: true });
  const admins = sp.tab === 'admins';
  const members = db()
    .prepare(
      `SELECT u.id, u.name, u.color, m.role, m.created_at FROM memberships m JOIN users u ON u.id = m.user_id
       WHERE m.community_id = ? AND m.status = 'active' ${admins ? "AND m.role = 'owner'" : ''}
       ORDER BY m.role = 'owner' DESC, m.created_at DESC LIMIT 500`,
    )
    .all(c.id) as { id: number; name: string; color: string; role: string; created_at: string }[];
  const points = pointsByUser(c.id);
  return (
    <main className="wrap" style={{ paddingTop: 24, paddingBottom: 60, maxWidth: 820 }}>
      <div className="chips" style={{ marginBottom: 16 }}>
        <Link href="?" className={`chip ${!admins ? 'on' : ''}`}>Members {c.member_count}</Link>
        <Link href="?tab=admins" className={`chip ${admins ? 'on' : ''}`}>Admins</Link>
      </div>
      <div className="card members-list">
        {members.map((m) => (
          <div key={m.id} className="member">
            <Avatar name={m.name} color={m.color} level={levelFor(points.get(m.id) ?? 0)} />
            <div className="grow">
              <div className="row">
                <b>{m.name}</b>
                {m.role === 'owner' ? <span className="pill accent">Owner</span> : null}
              </div>
              <div className="muted small">
                Joined {timeAgo(m.created_at)} · {points.get(m.id) ?? 0} points
              </div>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
