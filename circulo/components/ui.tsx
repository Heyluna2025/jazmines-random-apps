import Link from 'next/link';
import type { CommunityCard } from '@/lib/db';
import { compact, initials, priceLabel } from '@/lib/format';

export function Avatar({ name, color, size }: { name: string; color: string; size?: 'sm' | 'lg' }) {
  return (
    <span className={`avatar ${size ?? ''}`} style={{ background: color }} aria-hidden>
      {initials(name)}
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
    background: `radial-gradient(circle at 88% 10%, rgba(255,255,255,.28) 0 14%, transparent 15%), radial-gradient(circle at 72% 130%, rgba(255,255,255,.18) 0 34%, transparent 35%), linear-gradient(120deg, ${color}, ${color}bb)`,
  };
}

export function CommunityCardView({ c, rank }: { c: CommunityCard; rank?: number }) {
  return (
    <Link href={`/c/${c.slug}`} className="card ccard">
      <div className="cover" style={coverStyle(c.color)}>
        <div className="emoji">{c.emoji}</div>
        {rank ? <span className="pill rank">{rank === 1 ? '🥇 #1' : `#${rank}`}</span> : null}
        {!rank && c.featured ? <span className="pill rank">⭐ Featured</span> : null}
      </div>
      <div className="body">
        <h3>{c.name}</h3>
        <div className="by">by {c.owner_name}</div>
        <p className="desc">{c.tagline || c.description}</p>
      </div>
      <div className="foot">
        <span className="row">
          <span className="pill">{c.category}</span>
          <span className="muted">{compact(c.member_count)} members</span>
        </span>
        <span className={`price ${c.price_cents ? '' : 'free'}`}>{priceLabel(c)}</span>
      </div>
    </Link>
  );
}
