import Link from 'next/link';
import { notFound } from 'next/navigation';
import { loadCommunity } from '@/lib/community';
import { db } from '@/lib/db';
import { embedUrl } from '@/lib/format';
import { completeLesson } from '@/app/actions';

export const dynamic = 'force-dynamic';

type Lesson = { id: number; title: string; body: string; video_url: string; done: number };

export default async function CoursePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; courseId: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { slug, courseId } = await params;
  const sp = await searchParams;
  const { c, user } = await loadCommunity(slug, { member: true });
  const course = db()
    .prepare('SELECT id, title FROM courses WHERE id = ? AND community_id = ?')
    .get(Number(courseId), c.id) as { id: number; title: string } | undefined;
  if (!course) notFound();
  const lessons = db()
    .prepare(
      `SELECT l.id, l.title, l.body, l.video_url,
        EXISTS (SELECT 1 FROM lesson_progress lp WHERE lp.lesson_id = l.id AND lp.user_id = ?) done
       FROM lessons l WHERE l.course_id = ? ORDER BY l.position`,
    )
    .all(user!.id, course.id) as Lesson[];
  const current = lessons.find((l) => l.id === Number(sp.lesson)) ?? lessons.find((l) => !l.done) ?? lessons[0];
  const idx = current ? lessons.indexOf(current) : -1;
  const nextLesson = idx >= 0 ? lessons[idx + 1] : undefined;
  const embed = current ? embedUrl(current.video_url) : null;

  return (
    <main className="wrap" style={{ paddingTop: 24, paddingBottom: 60 }}>
      <Link href={`/c/${slug}/classroom`} className="muted small">← All courses</Link>
      <h2 style={{ margin: '10px 0 16px' }}>{course.title}</h2>
      <div className="lesson-layout">
        <nav className="card lesson-list" style={{ padding: 8, alignSelf: 'start' }}>
          {lessons.map((l, i) => (
            <Link key={l.id} href={`?lesson=${l.id}`} className={l.id === current?.id ? 'on' : ''}>
              <span className={`check ${l.done ? 'done' : ''}`}>{l.done ? '✓' : ''}</span>
              <span>{i + 1}. {l.title}</span>
            </Link>
          ))}
          {!lessons.length ? <div className="muted small" style={{ padding: 10 }}>No lessons yet.</div> : null}
        </nav>
        {current ? (
          <article className="card pad">
            {embed ? (
              <div className="video">
                <iframe src={embed} title={current.title} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen />
              </div>
            ) : current.video_url ? (
              <p><a href={current.video_url} target="_blank" rel="noreferrer" className="btn ghost">▶ Watch video</a></p>
            ) : null}
            <h2>{current.title}</h2>
            <div className="pre" style={{ color: 'var(--ink-2)' }}>{current.body}</div>
            <div className="row" style={{ marginTop: 24 }}>
              <form action={completeLesson}>
                <input type="hidden" name="slug" value={slug} />
                <input type="hidden" name="lesson_id" value={current.id} />
                <button className={`btn ${current.done ? 'ghost' : 'accent'}`}>
                  {current.done ? '✓ Completed — undo' : 'Mark as complete'}
                </button>
              </form>
              {nextLesson ? <Link href={`?lesson=${nextLesson.id}`} className="btn ghost">Next lesson →</Link> : null}
            </div>
          </article>
        ) : null}
      </div>
    </main>
  );
}
