import Link from 'next/link';
import { loadCommunity } from '@/lib/community';
import { db } from '@/lib/db';
import { coverStyle } from '@/components/ui';

export const dynamic = 'force-dynamic';

export default async function Classroom({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { c, user, isOwner } = await loadCommunity(slug, { member: true });
  const courses = db()
    .prepare(
      `SELECT co.id, co.title, co.description,
        (SELECT COUNT(*) FROM lessons l WHERE l.course_id = co.id) total,
        (SELECT COUNT(*) FROM lessons l JOIN lesson_progress lp ON lp.lesson_id = l.id
           WHERE l.course_id = co.id AND lp.user_id = ?) done
       FROM courses co WHERE co.community_id = ? ORDER BY co.position`,
    )
    .all(user!.id, c.id) as { id: number; title: string; description: string; total: number; done: number }[];

  return (
    <main className="wrap" style={{ paddingTop: 24, paddingBottom: 60 }}>
      {courses.length ? (
        <div className="courses">
          {courses.map((co) => {
            const pct = co.total ? Math.round((co.done / co.total) * 100) : 0;
            return (
              <Link key={co.id} href={`/c/${slug}/classroom/${co.id}`} className="card course">
                <div className="cover" style={coverStyle(c.color)}>
                  <span className="cover-title">{co.title}</span>
                </div>
                <div className="inner">
                  <b style={{ fontSize: 16 }}>{co.title}</b>
                  <p className="muted small" style={{ margin: 0, flex: 1 }}>{co.description}</p>
                  <div className="bar" style={{ marginTop: 8 }}><span style={{ width: `${pct}%` }} /></div>
                  <div className="muted small">{pct}% · {co.total} lessons</div>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="card pad muted center">
          No courses yet.{' '}
          {isOwner ? <Link href={`/c/${slug}/manage#classroom`} style={{ color: 'var(--accent)' }}>Add your first course →</Link> : null}
        </div>
      )}
    </main>
  );
}
