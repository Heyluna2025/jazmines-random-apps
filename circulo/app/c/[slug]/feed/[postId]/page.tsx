import Link from 'next/link';
import { notFound } from 'next/navigation';
import { loadCommunity } from '@/lib/community';
import { db } from '@/lib/db';
import { timeAgo } from '@/lib/format';
import { addComment, deletePost, toggleLike } from '@/app/actions';
import { Avatar } from '@/components/ui';
import { levelFor, pointsByUser } from '@/lib/levels';

export const dynamic = 'force-dynamic';

export default async function PostPage({ params }: { params: Promise<{ slug: string; postId: string }> }) {
  const { slug, postId } = await params;
  const { c, user, isOwner } = await loadCommunity(slug, { member: true });
  const p = db()
    .prepare(
      `SELECT p.*, u.name author, u.color,
        (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) likes,
        EXISTS (SELECT 1 FROM likes l WHERE l.post_id = p.id AND l.user_id = ?) liked
       FROM posts p JOIN users u ON u.id = p.user_id WHERE p.id = ? AND p.community_id = ?`,
    )
    .get(user!.id, Number(postId), c.id) as
    | { id: number; user_id: number; title: string; body: string; category: string; created_at: string; author: string; color: string; likes: number; liked: number }
    | undefined;
  if (!p) notFound();
  const comments = db()
    .prepare(
      `SELECT x.id, x.user_id, x.body, x.created_at, u.name, u.color FROM comments x JOIN users u ON u.id = x.user_id
       WHERE x.post_id = ? ORDER BY x.created_at, x.id`,
    )
    .all(p.id) as { id: number; user_id: number; body: string; created_at: string; name: string; color: string }[];
  const points = pointsByUser(c.id);
  const lvl = (id: number) => levelFor(points.get(id) ?? 0);

  return (
    <main className="wrap narrow" style={{ padding: '26px 20px 60px' }}>
      <Link href={`/c/${slug}/feed`} className="muted small">← Back to community</Link>
      <article className="card post" style={{ marginTop: 12 }}>
        <div className="row">
          <Avatar name={p.author} color={p.color} level={lvl(p.user_id)} />
          <div className="meta">
            <b style={{ color: 'var(--ink)' }}>{p.author}</b>
            <div>{timeAgo(p.created_at)} · {p.category}</div>
          </div>
        </div>
        <h2 style={{ marginTop: 14 }}>{p.title}</h2>
        <div className="pre">{p.body}</div>
        <div className="actions">
          <form action={toggleLike}>
            <input type="hidden" name="slug" value={slug} />
            <input type="hidden" name="post_id" value={p.id} />
            <button className={`linkbtn ${p.liked ? 'liked' : ''}`}>👍 {p.likes}</button>
          </form>
          <span>💬 {comments.length}</span>
          {isOwner || p.user_id === user!.id ? (
            <form action={deletePost}>
              <input type="hidden" name="slug" value={slug} />
              <input type="hidden" name="post_id" value={p.id} />
              <button className="linkbtn">Delete</button>
            </form>
          ) : null}
        </div>
        <div style={{ marginTop: 16 }}>
          {comments.map((x) => (
            <div key={x.id} className="comment">
              <Avatar name={x.name} color={x.color} size="sm" level={lvl(x.user_id)} />
              <div className="bubble">
                <div className="small"><b>{x.name}</b> <span className="muted">· {timeAgo(x.created_at)}</span></div>
                <div className="pre">{x.body}</div>
              </div>
            </div>
          ))}
          <form action={addComment} className="comment" style={{ alignItems: 'flex-start' }}>
            <input type="hidden" name="slug" value={slug} />
            <input type="hidden" name="post_id" value={p.id} />
            <Avatar name={user!.name} color={user!.color} size="sm" level={lvl(user!.id)} />
            <div className="grow">
              <textarea name="body" required placeholder="Write a comment…" style={{ minHeight: 70 }} />
              <button className="btn tiny" style={{ marginTop: 8 }}>Comment</button>
            </div>
          </form>
        </div>
      </article>
    </main>
  );
}
