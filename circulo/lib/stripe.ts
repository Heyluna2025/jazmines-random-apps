import 'server-only';
import Stripe from 'stripe';

let client: Stripe | null | undefined;

/** Returns a Stripe client, or null when STRIPE_SECRET_KEY is not set (demo mode). */
export function stripe(): Stripe | null {
  if (client !== undefined) return client;
  const key = process.env.STRIPE_SECRET_KEY;
  client = key ? new Stripe(key) : null;
  return client;
}

export function appUrl(): string {
  return (process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, '');
}

export function platformFeePct(): number {
  const n = Number(process.env.PLATFORM_FEE_PCT ?? 10);
  return Number.isFinite(n) && n >= 0 && n < 100 ? n : 10;
}
