import 'server-only';
import { notFound, redirect } from 'next/navigation';
import { getCommunity, membershipOf } from './db';
import { currentUser } from './auth';

/** Loads a community; when `member` is true, sends non-members to the join page. */
export async function loadCommunity(slug: string, opts: { member?: boolean } = {}) {
  const c = getCommunity(slug);
  if (!c) notFound();
  const user = await currentUser();
  const m = membershipOf(c.id, user?.id);
  if (opts.member && !m) redirect(user ? `/c/${slug}` : `/login?next=/c/${slug}`);
  return { c, user, m, isOwner: m?.role === 'owner' };
}
