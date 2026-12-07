'use server';

import bcrypt from 'bcryptjs';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { db, getCommunity, membershipOf, postCategories, uniqueSlug, CATEGORIES, type Community } from '@/lib/db';
import { currentUser, endSession, requireUser, startSession } from '@/lib/auth';
import { stripe, appUrl, platformFeePct } from '@/lib/stripe';
import { feeFor, grantMembership, validReferrer } from '@/lib/payments';

const COLORS = ['#E2552D', '#127C75', '#5B4BDB', '#C2337A', '#D99A1E', '#2F6FD6', '#3E8E41'];

function str(fd: FormData, key: string, max = 5000): string {
  return String(fd.get(key) ?? '').trim().slice(0, max);
}

function safeNext(n: string): string {
  return n.startsWith('/') && !n.startsWith('//') ? n : '/';
}

function back(path: string, error: string): never {
  const sep = path.includes('?') ? '&' : '?';
  redirect(`${path}${sep}error=${encodeURIComponent(error)}`);
}

/* ---------------- auth ---------------- */

export async function register(fd: FormData) {
  const name = str(fd, 'name', 80);
  const email = str(fd, 'email', 200).toLowerCase();
  const password = String(fd.get('password') ?? '');
  const next = safeNext(str(fd, 'next') || '/');
  const self = `/register?next=${encodeURIComponent(next)}`;
  if (!name || !/^\S+@\S+\.\S+$/.test(email)) back(self, 'Enter your name and a valid email.');
  if (password.length < 8) back(self, 'Password must be at least 8 characters.');
  if (db().prepare('SELECT 1 FROM users WHERE email = ?').get(email)) back(self, 'That email already has an account.');
  const hash = await bcrypt.hash(password, 10);
  const color = COLORS[Math.floor(Math.random() * COLORS.length)];
  const { lastInsertRowid } = db()
    .prepare('INSERT INTO users (email, name, password_hash, color) VALUES (?, ?, ?, ?)')
    .run(email, name, hash, color);
  await startSession(Number(lastInsertRowid));
  redirect(next);
}

export async function login(fd: FormData) {
  const email = str(fd, 'email', 200).toLowerCase();
  const password = String(fd.get('password') ?? '');
  const next = safeNext(str(fd, 'next') || '/');
  const row = db().prepare('SELECT id, password_hash FROM users WHERE email = ?').get(email) as
    | { id: number; password_hash: string }
    | undefined;
  if (!row || !(await bcrypt.compare(password, row.password_hash))) {
    back(`/login?next=${encodeURIComponent(next)}`, 'Wrong email or password.');
  }
  await startSession(row.id);
  redirect(next);
}

export async function logout() {
  await endSession();
  redirect('/');
}

/* ---------------- joining & paying ---------------- */

export async function joinCommunity(fd: FormData) {
  const slug = str(fd, 'slug', 100);
  const ref = str(fd, 'ref', 20);
  const c = getCommunity(slug);
  if (!c) redirect('/');
  const user = await requireUser(`/c/${slug}${ref ? `?ref=${ref}` : ''}`);
  if (membershipOf(c.id, user.id)) redirect(`/c/${slug}/feed`);
  const referrerId = validReferrer(c.id, user.id, ref);

  if (c.price_cents <= 0) {
    grantMembership({ communityId: c.id, userId: user.id, referrerId });
    redirect(`/c/${slug}/feed`);
  }

  const s = stripe();
  if (!s) redirect(`/checkout/demo?c=${slug}${referrerId ? `&ref=${referrerId}` : ''}`);

  const owner = db().prepare('SELECT stripe_account_id, stripe_ready FROM users WHERE id = ?').get(c.owner_id) as {
    stripe_account_id: string | null;
    stripe_ready: number;
  };
  const destination = owner.stripe_ready && owner.stripe_account_id ? owner.stripe_account_id : null;
  const fee = feeFor(c, c.price_cents);
  const metadata = {
    community_id: String(c.id),
    user_id: String(user.id),
    referrer_id: referrerId ? String(referrerId) : '',
    platform_fee_cents: String(fee),
  };
  const recurring = c.billing === 'month' || c.billing === 'year';

  const session = await s.checkout.sessions.create({
    mode: recurring ? 'subscription' : 'payment',
    customer_email: user.email,
    client_reference_id: String(user.id),
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: c.currency,
          unit_amount: c.price_cents,
          product_data: { name: `${c.name} — membership` },
          ...(recurring ? { recurring: { interval: c.billing as 'month' | 'year' } } : {}),
        },
      },
    ],
    metadata,
    ...(recurring
      ? {
          subscription_data: {
            metadata,
            ...(destination
              ? { application_fee_percent: platformFeePct(), transfer_data: { destination } }
              : {}),
          },
        }
      : destination
        ? { payment_intent_data: { application_fee_amount: fee, transfer_data: { destination }, metadata } }
        : { payment_intent_data: { metadata } }),
    success_url: `${appUrl()}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${appUrl()}/c/${slug}`,
  });
  redirect(session.url!);
}

export async function leaveCommunity(fd: FormData) {
  const slug = str(fd, 'slug', 100);
  const user = await requireUser();
  const c = getCommunity(slug);
  if (!c) redirect('/');
  const m = db()
    .prepare(`SELECT role, stripe_subscription_id FROM memberships WHERE community_id = ? AND user_id = ?`)
    .get(c.id, user.id) as { role: string; stripe_subscription_id: string | null } | undefined;
  if (!m || m.role === 'owner') redirect(`/c/${slug}`);
  const s = stripe();
  if (m.stripe_subscription_id && s) {
    await s.subscriptions.cancel(m.stripe_subscription_id).catch(() => null);
  }
  db().prepare(`UPDATE memberships SET status = 'canceled' WHERE community_id = ? AND user_id = ?`).run(c.id, user.id);
  redirect(`/c/${slug}`);
}

/* ---------------- creator ---------------- */

function readCommunityForm(fd: FormData) {
  const priceRaw = Number(str(fd, 'price', 12) || 0);
  const billing = ['one_time', 'month', 'year'].includes(str(fd, 'billing')) ? str(fd, 'billing') : 'one_time';
  const category = (CATEGORIES as readonly string[]).includes(str(fd, 'category')) ? str(fd, 'category') : 'Other';
  return {
    name: str(fd, 'name', 80),
    tagline: str(fd, 'tagline', 200),
    description: str(fd, 'description', 5000),
    category,
    emoji: str(fd, 'emoji', 8) || '⭕',
    color: /^#[0-9a-fA-F]{6}$/.test(str(fd, 'color')) ? str(fd, 'color') : '#E2552D',
    price_cents: Number.isFinite(priceRaw) && priceRaw > 0 ? Math.round(priceRaw * 100) : 0,
    billing,
    referral_pct: Math.min(50, Math.max(0, Math.round(Number(str(fd, 'referral_pct', 3) || 0)) || 0)),
    cover_url: /^https:\/\/\S+$/.test(str(fd, 'cover_url', 500)) ? str(fd, 'cover_url', 500) : '',
    post_categories:
      str(fd, 'post_categories', 300)
        .split(',')
        .map((x) => x.trim().slice(0, 30))
        .filter(Boolean)
        .slice(0, 8)
        .join(',') || 'General',
  };
}

export async function createCommunity(fd: FormData) {
  const user = await requireUser('/create');
  const f = readCommunityForm(fd);
  if (!f.name) back('/create', 'Give your community a name.');
  if (f.price_cents > 0 && f.price_cents < 5000) back('/create', 'Paid communities must cost at least ₱50.');
  const slug = uniqueSlug(f.name);
  const id = db().transaction(() => {
    const { lastInsertRowid } = db()
      .prepare(
        `INSERT INTO communities (slug, owner_id, name, tagline, description, category, emoji, color, price_cents, billing, referral_pct, cover_url, post_categories)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(slug, user.id, f.name, f.tagline, f.description, f.category, f.emoji, f.color, f.price_cents, f.billing, f.referral_pct, f.cover_url, f.post_categories);
    db()
      .prepare(`INSERT INTO memberships (community_id, user_id, role) VALUES (?, ?, 'owner')`)
      .run(lastInsertRowid, user.id);
    db()
      .prepare(`INSERT INTO posts (community_id, user_id, title, body, pinned) VALUES (?, ?, ?, ?, 1)`)
      .run(lastInsertRowid, user.id, `Welcome to ${f.name}! 👋`, 'Introduce yourself below — who are you and what do you want to get out of this community?');
    return Number(lastInsertRowid);
  })();
  void id;
  redirect(`/c/${slug}/manage?created=1`);
}

async function ownerOf(slug: string): Promise<Community> {
  const user = await requireUser(`/c/${slug}/manage`);
  const c = getCommunity(slug);
  if (!c || c.owner_id !== user.id) redirect(`/c/${slug}`);
  return c;
}

export async function updateCommunity(fd: FormData) {
  const slug = str(fd, 'slug', 100);
  const c = await ownerOf(slug);
  const f = readCommunityForm(fd);
  if (!f.name) back(`/c/${slug}/manage`, 'Name is required.');
  if (f.price_cents > 0 && f.price_cents < 5000) back(`/c/${slug}/manage`, 'Paid communities must cost at least ₱50.');
  db()
    .prepare(
      `UPDATE communities SET name=?, tagline=?, description=?, category=?, emoji=?, color=?, price_cents=?, billing=?, referral_pct=?, cover_url=?, post_categories=? WHERE id=?`,
    )
    .run(f.name, f.tagline, f.description, f.category, f.emoji, f.color, f.price_cents, f.billing, f.referral_pct, f.cover_url, f.post_categories, c.id);
  revalidatePath(`/c/${slug}`, 'layout');
  redirect(`/c/${slug}/manage?saved=1`);
}

export async function addCourse(fd: FormData) {
  const slug = str(fd, 'slug', 100);
  const c = await ownerOf(slug);
  const title = str(fd, 'title', 120);
  if (!title) back(`/c/${slug}/manage#classroom`, 'Course title is required.');
  const pos = (db().prepare('SELECT COALESCE(MAX(position),0)+1 p FROM courses WHERE community_id=?').get(c.id) as { p: number }).p;
  db()
    .prepare('INSERT INTO courses (community_id, title, description, position) VALUES (?, ?, ?, ?)')
    .run(c.id, title, str(fd, 'description', 1000), pos);
  redirect(`/c/${slug}/manage#classroom`);
}

export async function deleteCourse(fd: FormData) {
  const slug = str(fd, 'slug', 100);
  const c = await ownerOf(slug);
  db().prepare('DELETE FROM courses WHERE id = ? AND community_id = ?').run(Number(fd.get('course_id')), c.id);
  redirect(`/c/${slug}/manage#classroom`);
}

export async function addLesson(fd: FormData) {
  const slug = str(fd, 'slug', 100);
  const c = await ownerOf(slug);
  const courseId = Number(fd.get('course_id'));
  const course = db().prepare('SELECT id FROM courses WHERE id = ? AND community_id = ?').get(courseId, c.id);
  const title = str(fd, 'title', 160);
  if (!course || !title) back(`/c/${slug}/manage#classroom`, 'Lesson title is required.');
  const pos = (db().prepare('SELECT COALESCE(MAX(position),0)+1 p FROM lessons WHERE course_id=?').get(courseId) as { p: number }).p;
  db()
    .prepare('INSERT INTO lessons (course_id, title, body, video_url, position) VALUES (?, ?, ?, ?, ?)')
    .run(courseId, title, str(fd, 'body', 20000), str(fd, 'video_url', 500), pos);
  redirect(`/c/${slug}/manage#classroom`);
}

export async function deleteLesson(fd: FormData) {
  const slug = str(fd, 'slug', 100);
  const c = await ownerOf(slug);
  db()
    .prepare(
      'DELETE FROM lessons WHERE id = ? AND course_id IN (SELECT id FROM courses WHERE community_id = ?)',
    )
    .run(Number(fd.get('lesson_id')), c.id);
  redirect(`/c/${slug}/manage#classroom`);
}

export async function addEvent(fd: FormData) {
  const slug = str(fd, 'slug', 100);
  const c = await ownerOf(slug);
  const title = str(fd, 'title', 160);
  const date = str(fd, 'date', 10);
  const time = str(fd, 'time', 5) || '19:00';
  if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) {
    back(`/c/${slug}/manage#calendar`, 'Event needs a title, date and time.');
  }
  const link = str(fd, 'link', 500);
  db()
    .prepare('INSERT INTO events (community_id, title, description, starts_at, duration_min, link) VALUES (?, ?, ?, ?, ?, ?)')
    .run(c.id, title, str(fd, 'description', 2000), `${date} ${time}`, Math.min(600, Math.max(15, Number(str(fd, 'duration_min', 4)) || 60)), /^https?:\/\//.test(link) ? link : '');
  redirect(`/c/${slug}/manage#calendar`);
}

export async function deleteEvent(fd: FormData) {
  const slug = str(fd, 'slug', 100);
  const c = await ownerOf(slug);
  db().prepare('DELETE FROM events WHERE id = ? AND community_id = ?').run(Number(fd.get('event_id')), c.id);
  redirect(`/c/${slug}/manage#calendar`);
}

export async function markReferralPaid(fd: FormData) {
  const slug = str(fd, 'slug', 100);
  const c = await ownerOf(slug);
  db()
    .prepare('UPDATE payments SET referral_paid = 1 WHERE community_id = ? AND referrer_id = ?')
    .run(c.id, Number(fd.get('referrer_id')));
  redirect(`/c/${slug}/manage#referrals`);
}

/* ---------------- community activity ---------------- */

async function memberOf(slug: string) {
  const user = await requireUser(`/c/${slug}`);
  const c = getCommunity(slug);
  if (!c) redirect('/');
  const m = membershipOf(c.id, user.id);
  if (!m) redirect(`/c/${slug}`);
  return { user, c, m };
}

export async function createPost(fd: FormData) {
  const slug = str(fd, 'slug', 100);
  const { user, c } = await memberOf(slug);
  const title = str(fd, 'title', 200);
  if (!title) back(`/c/${slug}/feed`, 'Your post needs a title.');
  const cats = postCategories(c);
  const category = cats.includes(str(fd, 'category')) ? str(fd, 'category') : cats[0];
  db()
    .prepare('INSERT INTO posts (community_id, user_id, title, body, category) VALUES (?, ?, ?, ?, ?)')
    .run(c.id, user.id, title, str(fd, 'body', 10000), category);
  redirect(`/c/${slug}/feed`);
}

export async function addComment(fd: FormData) {
  const slug = str(fd, 'slug', 100);
  const { user, c } = await memberOf(slug);
  const postId = Number(fd.get('post_id'));
  const body = str(fd, 'body', 4000);
  const ok = db().prepare('SELECT 1 FROM posts WHERE id = ? AND community_id = ?').get(postId, c.id);
  if (ok && body) db().prepare('INSERT INTO comments (post_id, user_id, body) VALUES (?, ?, ?)').run(postId, user.id, body);
  redirect(`/c/${slug}/feed/${postId}`);
}

export async function toggleLike(fd: FormData) {
  const slug = str(fd, 'slug', 100);
  const { user, c } = await memberOf(slug);
  const postId = Number(fd.get('post_id'));
  if (!db().prepare('SELECT 1 FROM posts WHERE id = ? AND community_id = ?').get(postId, c.id)) return;
  const del = db().prepare('DELETE FROM likes WHERE post_id = ? AND user_id = ?').run(postId, user.id);
  if (!del.changes) db().prepare(`INSERT INTO likes (post_id, user_id, created_at) VALUES (?, ?, datetime('now'))`).run(postId, user.id);
  revalidatePath(`/c/${slug}/feed`);
  revalidatePath(`/c/${slug}/feed/${postId}`);
}

export async function togglePin(fd: FormData) {
  const slug = str(fd, 'slug', 100);
  const { c, m } = await memberOf(slug);
  if (m.role !== 'owner') return;
  db().prepare('UPDATE posts SET pinned = 1 - pinned WHERE id = ? AND community_id = ?').run(Number(fd.get('post_id')), c.id);
  revalidatePath(`/c/${slug}/feed`);
}

export async function deletePost(fd: FormData) {
  const slug = str(fd, 'slug', 100);
  const { user, c, m } = await memberOf(slug);
  const postId = Number(fd.get('post_id'));
  db()
    .prepare('DELETE FROM posts WHERE id = ? AND community_id = ? AND (user_id = ? OR ?)')
    .run(postId, c.id, user.id, m.role === 'owner' ? 1 : 0);
  redirect(`/c/${slug}/feed`);
}

export async function completeLesson(fd: FormData) {
  const slug = str(fd, 'slug', 100);
  const { user, c } = await memberOf(slug);
  const lessonId = Number(fd.get('lesson_id'));
  const row = db()
    .prepare('SELECT l.course_id FROM lessons l JOIN courses co ON co.id = l.course_id WHERE l.id = ? AND co.community_id = ?')
    .get(lessonId, c.id) as { course_id: number } | undefined;
  if (!row) return;
  const done = db().prepare('DELETE FROM lesson_progress WHERE user_id = ? AND lesson_id = ?').run(user.id, lessonId);
  if (!done.changes) db().prepare('INSERT INTO lesson_progress (user_id, lesson_id) VALUES (?, ?)').run(user.id, lessonId);
  redirect(`/c/${slug}/classroom/${row.course_id}?lesson=${lessonId}`);
}

/* ---------------- demo checkout (no Stripe key) ---------------- */

export async function completeDemoCheckout(fd: FormData) {
  if (stripe()) redirect('/');
  const slug = str(fd, 'slug', 100);
  const user = await currentUser();
  const c = getCommunity(slug);
  if (!user || !c) redirect('/');
  const referrerId = validReferrer(c.id, user.id, str(fd, 'ref', 20));
  const { recordPayment } = await import('@/lib/payments');
  db().transaction(() => {
    grantMembership({ communityId: c.id, userId: user.id, referrerId });
    recordPayment({
      community: c,
      userId: user.id,
      amountCents: c.price_cents,
      platformFeeCents: feeFor(c, c.price_cents),
      referrerId,
      stripeRef: `demo_${c.id}_${user.id}_${Date.now()}`,
      kind: 'demo',
    });
  })();
  redirect(`/c/${slug}/feed?welcome=1`);
}
