import { loadCommunity } from '@/lib/community';
import { TopBar } from '@/components/TopBar';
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
      <TopBar current={c} />
      <div className="c-nav">
        <div className="wrap">
          <Tabs slug={slug} member={!!m} owner={isOwner} />
        </div>
      </div>
      {children}
    </>
  );
}
