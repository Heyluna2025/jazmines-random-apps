import Link from 'next/link';
import { loadCommunity } from '@/lib/community';
import { db, postCategories } from '@/lib/db';
import { timeAgo } from '@/lib/format';
import { leaderboard, levelFor, pointsByUser } from '@/lib/levels';
import { createPost, toggleLike, togglePin } from '@/app/actions';
import { Avatar, Flash } from '@/components/ui';
import { CommunitySide, MiniLeaderboard } from '@/components/CommunitySide';

export const dynamic = 'force-dynamic';

type PostRow = {
  id: number;
  user_id: number;
  title: string;
  body: string;
  pinned: number;
  category: string;
  created_at: string;
  author: string;
  color: string;
  likes: number;
  comments: number;
  last_comment: string | null;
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
  const cats = postCategories(c);
  const cat = sp.cat && cats.includes(sp.cat) ? sp.cat : null;
  const posts = db()
    .prepare(
      `SELECT p.id, p.user_id, p.title, p.body, p.pinned, p.category, p.created_at, u.name author, u.color,
        (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) likes,
        (SELECT COUNT(*) FROM comments x WHERE x.post_id = p.id) comments,
        (SELECT MAX(x.created_at) FROM comments x WHERE x.post_id = p.id) last_comment,
        EXISTS (SELECT 1 FROM likes l WHERE l.post_id = p.id AND l.user_id = ?) liked
       FROM posts p JOIN users u ON u.id = p.user_id
       WHERE p.community_id = ? ${cat ? 'AND p.category = ?' : ''}
       ORDER BY p.pinned DESC, COALESCE((SELECT MAX(x.created_at) FROM comments x WHERE x.post_id = p.id), p.created_at) DESC, p.id DESC
       LIMIT 100`,
    )
    .all(...(cat ? [user!.id, c.id, cat] : [user!.id, c.id])) as PostRow[];
  const points = pointsByUser(c.id);
  const lvl = (id: number) => levelFor(points.get(id) ?? 0);

  return (
    <main className="wrap c-main">
      <div>
        {sp.welcome ? <div className="flash ok">You&apos;re in! Introduce yourself to the community 👋</div> : null}
        <Flash sp={sp} />
        <details className="card composer-box">
          <summary className="composer">
            <Avatar name={user!.name} color={user!.color} size="sm" level={lvl(user!.id)} />
            <span className="fake">Write something</span>
          </summary>
          <form action={createPost} style={{ padding: '0 16px 16px' }}>
            <input type="hidden" name="slug" value={slug} />
            <div className="field">
              <input name="title" placeholder="Title" required maxLength={200} style={{ fontSize: 18, fontWeight: 600 }} />
            </div>
            <div className="field">
              <textarea name="body" placeholder="Write something…" />
            </div>
            <div className="row between">
              <select name="category" defaultValue={cat ?? cats[0]} style={{ width: 'auto' }}>
                {cats.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
              <button className="btn upper">Post</button>
            </div>
          </form>
        </details>

        <div className="chips feed-filters">
          <Link href={`/c/${slug}/feed`} className={`chip ${!cat ? 'on' : ''}`}>All</Link>
          {cats.map((x) => (
            <Link key={x} href={`/c/${slug}/feed?cat=${encodeURIComponent(x)}`} className={`chip ${cat === x ? 'on' : ''}`}>
              {x}
            </Link>
          ))}
        </div>

        {posts.map((p) => (
          <article key={p.id} className="card post">
            {p.pinned ? <div className="pinned-label">📌 Pinned</div> : null}
            <div className="head">
              <Avatar name={p.author} color={p.color} level={lvl(p.user_id)} />
              <div>
                <div className="who">{p.author}</div>
                <div className="when">
                  {timeAgo(p.created_at)} · <Link href={`/c/${slug}/feed?cat=${encodeURIComponent(p.category)}`}>{p.category}</Link>
                </div>
              </div>
            </div>
            <Link href={`/c/${slug}/feed/${p.id}`}>
              <h3>{p.title}</h3>
              {p.body ? <p className="excerpt">{p.body}</p> : null}
            </Link>
            <div className="actions">
              <form action={toggleLike}>
                <input type="hidden" name="slug" value={slug} />
                <input type="hidden" name="post_id" value={p.id} />
                <button className={`linkbtn ${p.liked ? 'liked' : ''}`} aria-label="Like">👍 {p.likes}</button>
              </form>
              <Link href={`/c/${slug}/feed/${p.id}`}>💬 {p.comments}</Link>
              {p.last_comment ? <span className="muted small">Last comment {timeAgo(p.last_comment)}</span> : null}
              <span className="grow" />
              {isOwner ? (
                <form action={togglePin}>
                  <input type="hidden" name="slug" value={slug} />
                  <input type="hidden" name="post_id" value={p.id} />
                  <button className="linkbtn small">{p.pinned ? 'Unpin' : 'Pin'}</button>
                </form>
              ) : null}
            </div>
          </article>
        ))}
        {!posts.length ? <div className="card pad muted center">No posts here yet. Start the conversation.</div> : null}
      </div>

      <aside className="side">
        <CommunitySide c={c}>
          {isOwner ? (
            <Link href={`/c/${slug}/manage`} className="btn ghost block upper">Settings</Link>
          ) : (
            <Link href={`/c/${slug}`} className="btn ghost block upper">Invite people</Link>
          )}
        </CommunitySide>
        <MiniLeaderboard slug={slug} rows={leaderboard(c.id, 30, 5)} />
      </aside>
    </main>
  );
}
