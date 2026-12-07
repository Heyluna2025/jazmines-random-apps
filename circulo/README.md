# Circulo

Paid communities and courses for creators: a member feed, a classroom, and Stripe checkout, all behind one link.

## What it does

The layout follows the standard community-app pattern: a discovery grid, then inside each community a top bar with a community switcher and tabs: **Community · Classroom · Calendar · Members · Leaderboards · About**.

- **Discover:** a searchable grid of communities with cover cards, category chips, popular/newest sorting, ranking and paging.
- **Community feed:** a "Write something" composer, post categories (set per community), filter chips, pinned posts, likes, comments and "last comment" times. The sidebar shows the community card (cover, link, stats) and a 30-day leaderboard.
- **Levels and points:** each like another member gives your post earns you 1 point. Nine levels, shown as a badge on avatars. The Leaderboards tab has your level card, the level distribution, and 7-day, 30-day and all-time boards.
- **Classroom:** course cards with progress bars; lessons with YouTube/Vimeo/Loom embeds and mark-complete.
- **Calendar:** a month grid plus upcoming events with join links (times in PHT).
- **Members:** members and admins, with levels and points.
- **About and join:** free, one-time, monthly or yearly pricing in PHP through Stripe Checkout. Subscriptions renew through Stripe; canceling a membership cancels the subscription.
- **Creator payouts:** Stripe Connect Express. Once a creator connects, sales go to them and Circulo keeps `PLATFORM_FEE_PCT` (10% by default).
- **Referrals:** members share `?ref=<their id>` and earn the community's commission %. Commissions are tracked as *owed by the creator*, who pays them (GCash, bank) and marks them paid. They are **not** auto-paid.
- **Settings (owner):** details, cover image URL, post categories, pricing, courses and lessons, events, sales and referral payouts.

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
