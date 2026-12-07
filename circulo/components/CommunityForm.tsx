import { CATEGORIES, type Community } from '@/lib/db';

export function CommunityFields({ c }: { c?: Partial<Community> }) {
  return (
    <>
      <div className="grid2">
        <div className="field">
          <label htmlFor="name">Circle name</label>
          <input id="name" name="name" required maxLength={80} defaultValue={c?.name} placeholder="e.g. Freelance Designers PH" />
        </div>
        <div className="field">
          <label htmlFor="category">Category</label>
          <select id="category" name="category" defaultValue={c?.category ?? 'Business'}>
            {CATEGORIES.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="field">
        <label htmlFor="tagline">One-line pitch</label>
        <input id="tagline" name="tagline" maxLength={200} defaultValue={c?.tagline} placeholder="What will members get?" />
      </div>
      <div className="field">
        <label htmlFor="description">About</label>
        <textarea id="description" name="description" rows={6} defaultValue={c?.description} placeholder="Who it's for, what's inside, what they'll be able to do after." />
      </div>
      <div className="grid3">
        <div className="field">
          <label htmlFor="price">Price (₱)</label>
          <input id="price" name="price" type="number" min={0} step="1" defaultValue={c?.price_cents ? c.price_cents / 100 : 0} />
          <div className="hint">0 = free. Paid circles: ₱50 minimum.</div>
        </div>
        <div className="field">
          <label htmlFor="billing">Billing</label>
          <select id="billing" name="billing" defaultValue={c?.billing ?? 'one_time'}>
            <option value="one_time">One-time (lifetime access)</option>
            <option value="month">Monthly</option>
            <option value="year">Yearly</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="referral_pct">Referral commission (%)</label>
          <input id="referral_pct" name="referral_pct" type="number" min={0} max={50} defaultValue={c?.referral_pct ?? 0} />
          <div className="hint">Members earn this % of each sale they refer.</div>
        </div>
      </div>
      <div className="field">
        <label htmlFor="cover_url">Cover image URL (optional)</label>
        <input id="cover_url" name="cover_url" type="url" defaultValue={c?.cover_url} placeholder="https://… (1460×760 works best)" />
        <div className="hint">Leave empty to use a color cover with your icon.</div>
      </div>
      <div className="field">
        <label htmlFor="post_categories">Post categories</label>
        <input id="post_categories" name="post_categories" defaultValue={c?.post_categories ?? 'General,Wins,Questions,Introductions'} />
        <div className="hint">Comma-separated, up to 8. Members pick one when they post.</div>
      </div>
      <div className="grid2">
        <div className="field">
          <label htmlFor="emoji">Icon (emoji)</label>
          <input id="emoji" name="emoji" maxLength={8} defaultValue={c?.emoji ?? '⭕'} />
        </div>
        <div className="field">
          <label htmlFor="color">Cover color</label>
          <input id="color" name="color" type="color" defaultValue={c?.color ?? '#E2552D'} style={{ height: 44, padding: 4 }} />
        </div>
      </div>
    </>
  );
}
