import Link from 'next/link';
import { loadCommunity } from '@/lib/community';
import { db } from '@/lib/db';
import { timeAgo } from '@/lib/format';
import { createPost, toggleLike, togglePin } from '@/app/actions';
import { Avatar, Flash } from '@/components/ui';

export const dynamic = 'force-dynamic';

type PostRow = {
  id: number;
  title: string;
  body: string;
  pinned: number;
  created_at: string;
  author: string;
  color: string;
  likes: number;
  comments: number;
  liked: number;
};

export default async function Feed({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const { c, user, isOwner } = await loadCommunity(slug, { member: true });
  const posts = db()
    .prepare(
      `SELECT p.id, p.title, p.body, p.pinned, p.created_at, u.name author, u.color,
        (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) likes,
        (SELECT COUNT(*) FROM comments x WHERE x.post_id = p.id) comments,
        EXISTS (SELECT 1 FROM likes l WHERE l.post_id = p.id AND l.user_id = ?) liked
       FROM posts p JOIN users u ON u.id = p.user_id
       WHERE p.community_id = ? ORDER BY p.pinned DESC, p.created_at DESC, p.id DESC LIMIT 100`,
    )
    .all(user!.id, c.id) as PostRow[];
  const recent = db()
    .prepare(
      `SELECT u.name, u.color FROM memberships m JOIN users u ON u.id = m.user_id
       WHERE m.community_id = ? AND m.status = 'active' ORDER BY m.created_at DESC LIMIT 8`,
    )
    .all(c.id) as { name: string; color: string }[];

  return (
    <main className="wrap c-main">
      <div>
        {sp.welcome ? <div className="flash ok">You&apos;re in! Say hi to the circle 👋</div> : null}
        <Flash sp={sp} />
        <details className="card" style={{ marginBottom: 16 }}>
          <summary className="row" style={{ padding: '14px 18px', cursor: 'pointer', listStyle: 'none' }}>
            <Avatar name={user!.name} color={user!.color} size="sm" />
            <span className="muted">Write something…</span>
          </summary>
          <form action={createPost} style={{ padding: '0 18px 18px' }}>
            <input type="hidden" name="slug" value={slug} />
            <div className="field">
              <input name="title" placeholder="Title" required maxLength={200} />
            </div>
            <div className="field">
              <textarea name="body" placeholder="Share a win, ask a question…" />
            </div>
            <button className="btn accent">Post</button>
          </form>
        </details>

        {posts.map((p) => (
          <article key={p.id} className="card post">
            <div className="row">
              <Avatar name={p.author} color={p.color} size="sm" />
              <span className="meta">
                <b style={{ color: 'var(--ink)' }}>{p.author}</b> · {timeAgo(p.created_at)}
              </span>
              {p.pinned ? <span className="pill accent">📌 Pinned</span> : null}
            </div>
            <Link href={`/c/${slug}/feed/${p.id}`}>
              <h3>{p.title}</h3>
              {p.body ? <p className="excerpt pre">{p.body}</p> : null}
            </Link>
            <div className="actions">
              <form action={toggleLike}>
                <input type="hidden" name="slug" value={slug} />
                <input type="hidden" name="post_id" value={p.id} />
                <button className={`linkbtn ${p.liked ? 'liked' : ''}`}>♥ {p.likes}</button>
              </form>
              <Link href={`/c/${slug}/feed/${p.id}`}>💬 {p.comments}</Link>
              {isOwner ? (
                <form action={togglePin}>
                  <input type="hidden" name="slug" value={slug} />
                  <input type="hidden" name="post_id" value={p.id} />
                  <button className="linkbtn">{p.pinned ? 'Unpin' : 'Pin'}</button>
                </form>
              ) : null}
            </div>
          </article>
        ))}
        {!posts.length ? <div className="card pad muted center">No posts yet — start the conversation.</div> : null}
      </div>

      <aside className="side">
        <div className="card pad">
          <h3>{c.emoji} {c.name}</h3>
          <p className="small muted">{c.tagline}</p>
          <div className="stat"><span>Members</span><b>{c.member_count}</b></div>
          <div className="stat"><span>Posts</span><b>{posts.length}</b></div>
        </div>
        <div className="card pad">
          <div className="row between" style={{ marginBottom: 10 }}>
            <b>New members</b>
            <Link href={`/c/${slug}/members`} className="small muted">See all</Link>
          </div>
          <div className="row wrap-row" style={{ gap: 6 }}>
            {recent.map((r, i) => (
              <span key={i} title={r.name}>
                <Avatar name={r.name} color={r.color} size="sm" />
              </span>
            ))}
          </div>
        </div>
      </aside>
    </main>
  );
}
