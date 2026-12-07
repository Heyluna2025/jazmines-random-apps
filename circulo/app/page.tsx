import Link from 'next/link';
import { CATEGORIES, featuredCommunities, listCommunities } from '@/lib/db';
import { CommunityCardView } from '@/components/ui';

export const dynamic = 'force-dynamic';

type SP = Promise<Record<string, string | undefined>>;

export default async function Home({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const category = sp.category ?? 'All';
  const sort = sp.sort === 'latest' ? 'latest' : 'popular';
  const q = sp.q?.trim() || '';
  const list = listCommunities({ category, sort, q });
  const featured = !q && category === 'All' ? featuredCommunities() : [];

  const href = (over: Record<string, string>) => {
    const p = new URLSearchParams({ ...(category !== 'All' ? { category } : {}), sort, ...(q ? { q } : {}), ...over });
    if (p.get('category') === 'All') p.delete('category');
    return `/?${p.toString()}#explore`;
  };

  return (
    <main>
      <section className="hero wrap">
        <div className="ring-deco" aria-hidden>
          <span style={{ borderColor: '#E2552D' }} />
          <span style={{ borderColor: '#127C75' }} />
          <span style={{ borderColor: '#5B4BDB' }} />
        </div>
        <h1>
          Your knowledge, <em>your circle,</em>
          <br />
          your income.
        </h1>
        <p>
          Circulo gives you a community, a classroom and a checkout in one link. Upload what you know, set a price, and
          start selling on day one.
        </p>
        <div className="row" style={{ justifyContent: 'center' }}>
          <Link href="/create" className="btn accent big">Start your circle — free</Link>
          <a href="#explore" className="btn ghost big">Explore circles</a>
        </div>
      </section>

      <div className="wrap">
        <div className="how">
          <div className="card">
            <div className="n">1</div>
            <h3>Create your circle</h3>
            <p className="muted">Name it, describe it, choose free, one-time, monthly or yearly pricing.</p>
          </div>
          <div className="card">
            <div className="n">2</div>
            <h3>Add your lessons</h3>
            <p className="muted">Courses and lessons with video links and notes. Members track their progress.</p>
          </div>
          <div className="card">
            <div className="n">3</div>
            <h3>Get paid, grow by referral</h3>
            <p className="muted">Stripe Checkout takes the payment. Members earn a commission for every friend they bring.</p>
          </div>
        </div>

        {featured.length ? (
          <>
            <div className="section-title">
              <h2>⭐ Featured circles</h2>
            </div>
            <div className="cards">
              {featured.map((c) => (
                <CommunityCardView key={c.id} c={c} />
              ))}
            </div>
          </>
        ) : null}

        <div id="explore" className="section-title">
          <h2>Explore</h2>
          <span className="muted">{list.length} circles</span>
        </div>
        <div className="filters">
          {['All', ...CATEGORIES].map((cat) => (
            <Link key={cat} href={href({ category: cat })} className={`chip ${cat === category ? 'on' : ''}`}>
              {cat}
            </Link>
          ))}
          <span style={{ width: 10 }} />
          <Link href={href({ sort: 'popular' })} className={`chip ${sort === 'popular' ? 'on' : ''}`}>Popular</Link>
          <Link href={href({ sort: 'latest' })} className={`chip ${sort === 'latest' ? 'on' : ''}`}>Latest</Link>
          <form action="/#explore" className="search" style={{ padding: 0, border: 0 }}>
            {category !== 'All' ? <input type="hidden" name="category" value={category} /> : null}
            <input type="hidden" name="sort" value={sort} />
            <input name="q" defaultValue={q} placeholder="Search circles or creators" className="search" />
          </form>
        </div>
        {list.length ? (
          <div className="cards">
            {list.map((c, i) => (
              <CommunityCardView key={c.id} c={c} rank={sort === 'popular' && category === 'All' && !q ? i + 1 : undefined} />
            ))}
          </div>
        ) : (
          <div className="card pad center muted">
            No circles here yet. <Link href="/create" style={{ color: 'var(--accent)' }}>Be the first.</Link>
          </div>
        )}
      </div>
    </main>
  );
}
