import Link from 'next/link';
import type { Community, CommunityCard } from '@/lib/db';
import { compact, initials, priceLabel } from '@/lib/format';

export function Avatar({ name, color, size, level }: { name: string; color: string; size?: 'sm' | 'lg'; level?: number }) {
  return (
    <span className={`avatar ${size ?? ''}`} style={{ background: color }} title={name}>
      {initials(name)}
      {level ? <span className="lvl">{level}</span> : null}
    </span>
  );
}

export function Flash({ sp }: { sp: Record<string, string | string[] | undefined> }) {
  const error = typeof sp.error === 'string' ? sp.error : null;
  const ok = sp.saved ? 'Saved.' : sp.created ? 'Your community is live. Add a course, then share the link.' : null;
  if (error) return <div className="flash error">{error}</div>;
  if (ok) return <div className="flash ok">{ok}</div>;
  return null;
}

export function coverStyle(color: string): React.CSSProperties {
  return {
    background: `radial-gradient(circle at 85% 15%, rgba(255,255,255,.25) 0 16%, transparent 17%), radial-gradient(circle at 10% 120%, rgba(0,0,0,.18) 0 40%, transparent 41%), linear-gradient(135deg, ${color}, ${color}aa)`,
  };
}

/** The community's cover image, or a branded gradient with its emoji when it has none. */
export function CoverArt({ c, title }: { c: Pick<Community, 'cover_url' | 'color' | 'emoji' | 'name'>; title?: boolean }) {
  if (c.cover_url) {
    return (
      <div className="cover">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={c.cover_url} alt="" />
      </div>
    );
  }
  return (
    <div className="cover" style={coverStyle(c.color)}>
      <span className="big-emoji">{c.emoji}</span>
      {title ? <span className="cover-title">{c.name}</span> : null}
    </div>
  );
}

export function CommunityIcon({ c, size }: { c: Pick<Community, 'color' | 'emoji'>; size?: 'sm' }) {
  return (
    <span className={`c-icon ${size ?? ''}`} style={{ background: `${c.color}22` }}>
      {c.emoji}
    </span>
  );
}

export function CommunityCardView({ c, rank }: { c: CommunityCard; rank?: number }) {
  return (
    <Link href={`/c/${c.slug}`} className="card ccard">
      <div style={{ position: 'relative' }}>
        <CoverArt c={c} title />
        {rank ? <span className="rank">#{rank}</span> : null}
      </div>
      <div className="body">
        <div className="title">
          <CommunityIcon c={c} />
          <span className="ellipsis">{c.name}</span>
        </div>
        <p className="desc">{c.tagline || c.description}</p>
        <div className="meta">
          <span>👤 {compact(c.member_count)}</span>
          <span className="muted">{c.category}</span>
          <b>{priceLabel(c)}</b>
        </div>
      </div>
    </Link>
  );
}
