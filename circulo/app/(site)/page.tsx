import Link from 'next/link';
import { CATEGORIES, listCommunities } from '@/lib/db';
import { CommunityCardView } from '@/components/ui';

export const dynamic = 'force-dynamic';

const PER_PAGE = 12;
const ICONS: Record<string, string> = {
  All: '🔥', Tech: '💻', Business: '💼', Design: '🎨', Health: '💪', Education: '📚', Finance: '💰', Other: '✨',
};

export default async function Discover({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const category = sp.category ?? 'All';
  const sort = sp.sort === 'latest' ? 'latest' : 'popular';
  const q = sp.q?.trim() || '';
  const all = listCommunities({ category, sort, q });
  const pages = Math.max(1, Math.ceil(all.length / PER_PAGE));
  const page = Math.min(pages, Math.max(1, Number(sp.page) || 1));
  const list = all.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const ranked = sort === 'popular' && category === 'All' && !q;

  const href = (over: Record<string, string>) => {
    const p = new URLSearchParams({ ...(category !== 'All' ? { category } : {}), ...(sort !== 'popular' ? { sort } : {}), ...(q ? { q } : {}), ...over });
    if (p.get('category') === 'All') p.delete('category');
    if (p.get('sort') === 'popular') p.delete('sort');
    if (p.get('page') === '1') p.delete('page');
    const s = p.toString();
    return s ? `/?${s}` : '/';
  };

  return (
    <main className="wrap">
      <section className="discover">
        <h1>Discover communities</h1>
        <div className="sub">
          or <Link href="/create" className="link">create your own</Link>
        </div>
        <form action="/" className="bigsearch">
          {category !== 'All' ? <input type="hidden" name="category" value={category} /> : null}
          <input name="q" defaultValue={q} placeholder="Search for anything" aria-label="Search communities" />
        </form>
      </section>

      <div className="row between" style={{ gap: 14 }}>
        <div className="chips grow">
          {['All', ...CATEGORIES].map((cat) => (
            <Link key={cat} href={href({ category: cat, page: '1' })} className={`chip ${cat === category ? 'on' : ''}`}>
              {ICONS[cat]} {cat === 'All' ? 'All' : cat}
            </Link>
          ))}
        </div>
        <div className="chips" style={{ flex: 'none' }}>
          <Link href={href({ sort: 'popular', page: '1' })} className={`chip ${sort === 'popular' ? 'on' : ''}`}>Popular</Link>
          <Link href={href({ sort: 'latest', page: '1' })} className={`chip ${sort === 'latest' ? 'on' : ''}`}>Newest</Link>
        </div>
      </div>

      {list.length ? (
        <div className="cards">
          {list.map((c, i) => (
            <CommunityCardView key={c.id} c={c} rank={ranked ? (page - 1) * PER_PAGE + i + 1 : undefined} />
          ))}
        </div>
      ) : (
        <div className="card pad center muted" style={{ marginTop: 22 }}>
          No communities match. <Link href="/create" className="link">Create one</Link>
        </div>
      )}

      {pages > 1 ? (
        <div className="pager">
          {page > 1 ? <Link href={href({ page: String(page - 1) })} className="btn ghost tiny">‹ Previous</Link> : null}
          {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
            <Link key={n} href={href({ page: String(n) })} className={`btn tiny ${n === page ? 'dark' : 'ghost'}`}>{n}</Link>
          ))}
          {page < pages ? <Link href={href({ page: String(page + 1) })} className="btn ghost tiny">Next ›</Link> : null}
        </div>
      ) : null}
    </main>
  );
}
