import type { Community } from './db';

export function money(cents: number, currency = 'php'): string {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: currency.toUpperCase(),
    maximumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}

export function priceLabel(c: Pick<Community, 'price_cents' | 'billing' | 'currency'>): string {
  if (c.price_cents <= 0) return 'Free';
  const base = money(c.price_cents, c.currency);
  return c.billing === 'year' ? `${base}/yr` : c.billing === 'month' ? `${base}/mo` : base;
}

export function compact(n: number): string {
  return n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, '')}k` : String(n);
}

export function timeAgo(sqliteDate: string): string {
  const then = new Date(sqliteDate.replace(' ', 'T') + 'Z').getTime();
  const s = Math.max(1, Math.round((Date.now() - then) / 1000));
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d}d ago`;
  return new Date(then).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');
}

/** Turn a YouTube/Vimeo/Loom link into an embeddable URL, or null. */
export function embedUrl(url: string): string | null {
  if (!url) return null;
  let m = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]{11})/);
  if (m) return `https://www.youtube.com/embed/${m[1]}`;
  m = url.match(/vimeo\.com\/(\d+)/);
  if (m) return `https://player.vimeo.com/video/${m[1]}`;
  m = url.match(/loom\.com\/share\/(\w+)/);
  if (m) return `https://www.loom.com/embed/${m[1]}`;
  return null;
}
