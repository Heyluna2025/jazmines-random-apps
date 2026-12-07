import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { stripe, appUrl } from '@/lib/stripe';

export const runtime = 'nodejs';

export async function GET() {
  const user = await currentUser();
  const s = stripe();
  if (user && s && user.stripe_account_id) {
    const a = await s.accounts.retrieve(user.stripe_account_id);
    db()
      .prepare('UPDATE users SET stripe_ready = ? WHERE id = ?')
      .run(a.charges_enabled && a.details_submitted ? 1 : 0, user.id);
  }
  return NextResponse.redirect(`${appUrl()}/dashboard`);
}
