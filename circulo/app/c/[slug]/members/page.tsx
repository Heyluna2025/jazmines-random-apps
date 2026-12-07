import { loadCommunity } from '@/lib/community';
import { db } from '@/lib/db';
import { timeAgo } from '@/lib/format';
import { Avatar } from '@/components/ui';

export const dynamic = 'force-dynamic';

export default async function Members({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { c } = await loadCommunity(slug, { member: true });
  const members = db()
    .prepare(
      `SELECT u.name, u.color, m.role, m.created_at FROM memberships m JOIN users u ON u.id = m.user_id
       WHERE m.community_id = ? AND m.status = 'active' ORDER BY m.role = 'owner' DESC, m.created_at DESC LIMIT 500`,
    )
    .all(c.id) as { name: string; color: string; role: string; created_at: string }[];
  return (
    <main className="wrap" style={{ padding: '26px 20px 60px' }}>
      <h3>{members.length} members</h3>
      <div className="members">
        {members.map((m, i) => (
          <div key={i} className="card member">
            <Avatar name={m.name} color={m.color} />
            <div>
              <b>{m.name}</b>
              <div className="muted small">
                {m.role === 'owner' ? <span className="pill accent">Host</span> : `Joined ${timeAgo(m.created_at)}`}
              </div>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
