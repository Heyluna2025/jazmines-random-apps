import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';

const g = globalThis as unknown as { __circuloDb?: Database.Database };

export function db(): Database.Database {
  if (g.__circuloDb) return g.__circuloDb;
  const file = path.resolve(process.env.DATABASE_PATH || './data/circulo.db');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const conn = new Database(file);
  conn.pragma('journal_mode = WAL');
  conn.pragma('foreign_keys = ON');
  conn.exec(fs.readFileSync(path.join(process.cwd(), 'lib', 'schema.sql'), 'utf8'));
  migrate(conn);
  g.__circuloDb = conn;
  return conn;
}

/** Adds columns introduced after a database was first created. */
function migrate(conn: Database.Database) {
  const has = (table: string, col: string) =>
    (conn.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]).some((c) => c.name === col);
  const add = (table: string, col: string, def: string) => {
    if (!has(table, col)) conn.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${def}`);
  };
  add('communities', 'cover_url', "TEXT NOT NULL DEFAULT ''");
  add('communities', 'post_categories', "TEXT NOT NULL DEFAULT 'General,Wins,Questions,Introductions'");
  add('posts', 'category', "TEXT NOT NULL DEFAULT 'General'");
  add('likes', 'created_at', "TEXT NOT NULL DEFAULT '2000-01-01 00:00:00'");
}

export type User = {
  id: number;
  email: string;
  name: string;
  color: string;
  stripe_account_id: string | null;
  stripe_ready: number;
};

export type Community = {
  id: number;
  slug: string;
  owner_id: number;
  name: string;
  tagline: string;
  description: string;
  category: string;
  emoji: string;
  color: string;
  price_cents: number;
  billing: 'one_time' | 'month' | 'year';
  currency: string;
  referral_pct: number;
  featured: number;
  cover_url: string;
  post_categories: string;
  created_at: string;
};

export function postCategories(c: Pick<Community, 'post_categories'>): string[] {
  const list = c.post_categories.split(',').map((x) => x.trim()).filter(Boolean);
  return list.length ? list : ['General'];
}

export type CommunityCard = Community & { owner_name: string; member_count: number };

export const CATEGORIES = ['Tech', 'Business', 'Design', 'Health', 'Education', 'Finance', 'Other'] as const;

const cardSelect = `
  SELECT c.*, u.name AS owner_name,
    (SELECT COUNT(*) FROM memberships m WHERE m.community_id = c.id AND m.status = 'active') AS member_count
  FROM communities c JOIN users u ON u.id = c.owner_id`;

export function listCommunities(opts: { category?: string; sort?: string; q?: string }): CommunityCard[] {
  const where: string[] = [];
  const args: unknown[] = [];
  if (opts.category && opts.category !== 'All') {
    where.push('c.category = ?');
    args.push(opts.category);
  }
  if (opts.q) {
    where.push('(c.name LIKE ? OR c.tagline LIKE ? OR u.name LIKE ?)');
    const like = `%${opts.q}%`;
    args.push(like, like, like);
  }
  const order = opts.sort === 'latest' ? 'c.created_at DESC, c.id DESC' : 'member_count DESC, c.id ASC';
  const sql = `${cardSelect} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY ${order}`;
  return db().prepare(sql).all(...args) as CommunityCard[];
}

export function featuredCommunities(): CommunityCard[] {
  return db().prepare(`${cardSelect} WHERE c.featured = 1 ORDER BY member_count DESC LIMIT 3`).all() as CommunityCard[];
}

export function getCommunity(slug: string): CommunityCard | undefined {
  return db().prepare(`${cardSelect} WHERE c.slug = ?`).get(slug) as CommunityCard | undefined;
}

export function communitiesForUser(userId: number): (CommunityCard & { role: string })[] {
  return db()
    .prepare(
      `SELECT c.*, u.name AS owner_name, m.role,
        (SELECT COUNT(*) FROM memberships x WHERE x.community_id = c.id AND x.status = 'active') AS member_count
       FROM memberships m JOIN communities c ON c.id = m.community_id JOIN users u ON u.id = c.owner_id
       WHERE m.user_id = ? AND m.status = 'active' ORDER BY m.role = 'owner' DESC, c.name`,
    )
    .all(userId) as (CommunityCard & { role: string })[];
}

export function membershipOf(communityId: number, userId: number | undefined) {
  if (!userId) return undefined;
  return db()
    .prepare(`SELECT * FROM memberships WHERE community_id = ? AND user_id = ? AND status = 'active'`)
    .get(communityId, userId) as { role: 'owner' | 'member'; referred_by: number | null } | undefined;
}

export function slugify(s: string): string {
  return (
    s
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^\w\s-]/g, '')
      .trim()
      .replace(/[\s_]+/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 48) || 'community'
  );
}

export function uniqueSlug(base: string): string {
  const root = slugify(base);
  let slug = root;
  let n = 1;
  while (db().prepare('SELECT 1 FROM communities WHERE slug = ?').get(slug)) slug = `${root}-${++n}`;
  return slug;
}
