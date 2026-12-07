import Link from 'next/link';
import { currentUser } from '@/lib/auth';
import { communitiesForUser, type CommunityCard } from '@/lib/db';
import { logout } from '@/app/actions';
import { Avatar, CommunityIcon } from './ui';

export async function TopBar({ current }: { current?: CommunityCard }) {
  const user = await currentUser();
  const mine = user ? communitiesForUser(user.id) : [];
  return (
    <header className="topbar">
      <div className="wrap">
        <details className="switcher">
          <summary>
            {current ? (
              <>
                <CommunityIcon c={current} />
                <b className="ellipsis" style={{ fontSize: 17 }}>{current.name}</b>
              </>
            ) : (
              <span className="brand">
                <span className="brand-mark" /> circulo
              </span>
            )}
            <span className="chev">⌃⌄</span>
          </summary>
          <div className="menu">
            <Link href="/create">➕ Create a community</Link>
            <Link href="/">🧭 Discover communities</Link>
            {mine.length ? <hr /> : null}
            {mine.map((c) => (
              <Link key={c.id} href={`/c/${c.slug}/feed`}>
                <CommunityIcon c={c} size="sm" />
                <span className="ellipsis">{c.name}</span>
              </Link>
            ))}
            {user ? (
              <>
                <hr />
                <Link href="/dashboard">💼 Creator dashboard</Link>
              </>
            ) : null}
          </div>
        </details>
        {current ? (
          <form action="/" className="topsearch">
            <input name="q" placeholder="Search communities" aria-label="Search communities" />
          </form>
        ) : (
          <div className="grow" />
        )}
        {user ? (
          <div className="row">
            <Link href="/dashboard" title={user.email}>
              <Avatar name={user.name} color={user.color} size="sm" />
            </Link>
            <form action={logout}>
              <button className="linkbtn small">Log out</button>
            </form>
          </div>
        ) : (
          <div className="row">
            <Link href="/login" className="btn ghost upper">Log in</Link>
          </div>
        )}
      </div>
    </header>
  );
}
