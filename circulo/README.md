# Circulo

Paid communities and courses for creators: a member feed, a classroom, and Stripe checkout, all behind one link.

## What it does

- **Directory:** browse circles by category, popular/latest, search, featured.
- **Circles:** an About/join page, a community feed (posts, comments, likes, pinning), a classroom (courses → lessons with YouTube/Vimeo/Loom embeds and progress tracking), and a members list.
- **Pricing:** free, one-time (lifetime), monthly or yearly, in PHP.
- **Payments:** Stripe Checkout. Subscriptions renew through Stripe; canceling a membership cancels the subscription.
- **Creator payouts:** Stripe Connect Express. Once a creator connects, each sale goes to them and Circulo keeps `PLATFORM_FEE_PCT` (10% by default) as an application fee.
- **Referrals:** members share `?ref=<their id>` and earn the circle's commission %. Commissions are tracked as *owed by the creator*; the creator pays them (GCash, bank) and marks them paid. They are **not** auto-paid.
- **Creator dashboard:** earnings, referral liabilities, sales list, and course and lesson editing.

## Run it

```bash
cd circulo
npm install
cp .env.example .env.local      # leave STRIPE_SECRET_KEY empty for demo mode
npm run seed                    # demo circles; creator login maya@demo.circulo / demo1234
npm run dev                     # http://localhost:3000
```

With no Stripe key, paid joins go to a simulated checkout so you can click through everything.

## Turn on real payments

1. Put your keys in `.env.local`: `STRIPE_SECRET_KEY=sk_test_…`, and set `APP_URL` to the public URL.
2. Webhook: in Stripe → Developers → Webhooks, point to `https://<your-domain>/api/stripe/webhook` with events
   `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `invoice.paid`,
   `customer.subscription.deleted` and `account.updated`. Put the signing secret in `STRIPE_WEBHOOK_SECRET`.
   For local testing: `stripe listen --forward-to localhost:3000/api/stripe/webhook`.
3. Enable **Connect** in your Stripe dashboard so creators can onboard from *My circles → Connect payouts*.

Access is granted on the success page *and* by the webhook. Both are idempotent, so a missed webhook doesn't lock a buyer out.

## Before production: read this

- **Database:** SQLite in `./data`. That works on a VPS or Railway/Render with a disk, but **not on Vercel** (no persistent disk). Move to Postgres before you deploy serverless.
- **Stripe in the Philippines:** Last I knew, the Philippines wasn't on Stripe's list of supported countries, and Connect Express payouts only go to creators in supported countries. Check stripe.com/global before launch. If PH creators can't be onboarded, they can't receive payouts, and PayMongo or Xendit is the alternative.
- **Not built yet:** password reset and email, file and video hosting (lessons link to YouTube/Vimeo/Loom), moderation and reporting, refunds UI, automatic referral payouts, terms and privacy pages.
