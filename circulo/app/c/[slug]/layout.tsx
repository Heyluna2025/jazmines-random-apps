import Link from 'next/link';
import { loadCommunity } from '@/lib/community';
import { coverStyle } from '@/components/ui';
import { compact, priceLabel } from '@/lib/format';
import { Tabs } from './tabs';

export default async function CommunityLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { c, m, isOwner } = await loadCommunity(slug);
  return (
    <>
      <header className="c-head">
        <div className="c-banner" style={coverStyle(c.color)} />
        <div className="wrap">
          <div className="c-title">
            <div className="emoji">{c.emoji}</div>
            <div className="grow" style={{ paddingBottom: 4 }}>
              <h1 style={{ fontSize: '1.9rem', margin: 0 }}>{c.name}</h1>
              <div className="muted small">
                by {c.owner_name} · {compact(c.member_count)} members · {priceLabel(c)} · {c.category}
              </div>
            </div>
            {m ? null : (
              <Link href={`/c/${slug}`} className="btn accent">Join</Link>
            )}
          </div>
          <Tabs slug={slug} member={!!m} owner={isOwner} />
        </div>
      </header>
      {children}
    </>
  );
}
