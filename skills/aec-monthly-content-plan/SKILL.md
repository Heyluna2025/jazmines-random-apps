---
name: aec-monthly-content-plan
description: Monthly Facebook and Instagram content plan for AI Empowered Club (AEC) and AI Builders Camp (ABC). It reviews last month's posts (what worked, what didn't, what to keep, stop, start and test), writes next month's full plan (dates, titles, slide text or reel scripts, ready-to-paste Taglish captions, hashtags, stories), and designs the graphics in the AEC/ABC look on a design canvas. Use it every 1st of the month, and whenever someone asks for an AEC or ABC content plan, content calendar, social media plan, post ideas, captions, carousel or reel graphics, a monthly social review or post analysis, even if they don't say "skill" or name the month.
---

# AEC monthly content plan

This skill repeats the monthly routine the AEC team runs on the 1st of every month. It produces three things, in this order:

1. **Last month's review:** what got engagement, what didn't, and what to keep, stop, start and test.
2. **Next month's plan:** every post written out in full, so the team can see exactly what will go live.
3. **The graphics:** covers for every post plus full carousels for week 1, in the AEC/ABC look.

The review comes first because it decides the plan: formats that flopped get fixed or dropped, and what worked gets more room. The graphics come last because they follow the approved copy.

Reference files (read them when you reach that step):
- `references/analysis-and-plan.md`: the review checklist, post fields, caption rules, content pillars and a Philippine seasonal calendar.
- `references/brand-and-graphics.md`: colours, type, the five graphic looks, the Drive asset IDs, and copy-ready artboard layouts.
- `assets/plan-page-example.html`: the December 2026 plan page. Copy its structure for the plan page.
- `assets/aec.css`: the shared stylesheet for the design canvas.

## Before you start

Work out the two months: the **review month** (the one that just ended) and the **plan month** (the one starting). Use Manila time (UTC+8) for every date and time. Meta returns timestamps in US Pacific time (for example `-0800`), so add 16 hours before you report a post time.

Ask the person running it only for what you can't find yourself. Usually that's:
- the Meta Business Suite **Insights export** (CSV) for Instagram and Facebook, if they have it. It holds reach, views, saves, shares and follows, which the connector can't read;
- this month's **offers and dates**: batch start dates, prices, sign-up links, and anything still to be confirmed;
- whether to use **AI image credits** for the graphics. The default is no: use vector art plus the images already generated.

## Step 1: Gather last month's data

Run these in parallel where you can.

**Instagram and Facebook (Meta connector)**
1. Call `ads_get_ad_accounts`. AEC's account is in PHP, with the Page "AI Empowered Club".
2. Call `ads_get_ig_accounts` with that account to get the IG account `@aiempoweredclub`.
3. Call `ads_get_ig_media` with `filters` set to `product_type` in `["FEED","REELS"]` and a `date_range` of Unix seconds for the review month in Manila time. Page through `next_cursor`. Record each post's date, type (carousel, image or reel), caption, likes and comments.
4. Also pull the month before, for a baseline.

The connector **cannot** read Facebook Page posts, and it doesn't give reach, saves, shares or views. Say so in the review and use the CSV export if the person gives you one. Instagram image URLs are blocked from the sandbox, so to see last month's actual graphics, find the slide PNGs in Google Drive (search titles like `Nov20_slide`, `carousel preview`).

**The community (Circle connector, "AI Empowered Club")**
- `list_posts` with `sort: latest`, `per_page: 100` and `status: all`, paged until you pass the start of the review month. Results are large, so save them to files and summarise with `jq` rather than reading them raw.
- Count member posts per space (Friday Camp Wins, Campfire Stories, Challenge Wins, Show & Tell, Share Wins) and note the stories with the most comments. These are the best source of **member wins** and the real Taglish voice of the audience.
- Read the team's announcements (Club Announcements, Camp Announcements, Announcements + AI News) for what happened and what's coming.
- `list_events` with a date range covering the plan month: live classes, Build Days, Breakfast Clubs, graduations, partner events.

**Drive (Google Drive connector)**
- Drafts and launches: search for the current offers (free challenge, new courses, batch pages).
- Last month's graphics and the AEC logos (IDs are in `references/brand-and-graphics.md`).

## Step 2: Write the review

Follow `references/analysis-and-plan.md` § Review. In short:
- Lead with a one-line finding with numbers, for example: "12 posts got 20 likes and 1 comment in total".
- Key figures: posts, Reels, likes per post, comments, the longest gap with no posts, and member posts in Circle.
- Every post in a table with a verdict: **Keep**, **Fix** (and how) or **Drop**.
- Patterns: formats, topics, faces versus no faces, calls to action, posting gaps, and big moments that never reached the feed.
- Keep / Stop / Start / Test lists.
- What you couldn't see and how to get it next time.
- Compare against last month's scorecard if there was one.

Be honest about small numbers. When everything is near zero, the problem is reach, not one post, so say that instead of crowning a "winner" with 2 likes.

## Step 3: Write the plan

Follow `references/analysis-and-plan.md` § Plan. The working rules:
- **Build it on real events first.** Put Circle events, launches and graduations on the calendar, then fill the gaps with the pillars.
- **Cadence:** 4 or 5 feed posts a week (about 18 to 20 a month), including **2 Reels a week**. Use one fixed day per series, for example Prompt of the Week on Mondays.
- **Pillars:** Learn (Prompt of the Week), Member Win, Inside the Club (events, recaps, behind the scenes), and Invite (offers). Each week needs one Learn, one Member Win and one event or invite post.
- **One call to action for new people** all month, usually the free 7-Day AI Empowered Challenge. Don't promote a program with no open date.
- **Write every post in full:** date and time, format, pillar, title, the hook on the cover, every slide's text or a scene-by-scene Reel script, the full caption with hashtags, the link, asset notes, and an orange flag for anything to confirm.
- **Captions:** Taglish, about 70% English, in Coach Jazmine's warm "bestie" voice. No em dashes, no income promises, and a question people can answer in a word or two. Links go "in bio" on Instagram and in full on Facebook.
- **Member stories:** use first names only after the member agrees. Flag each one with the Circle post it came from.
- Add a Stories plan (3 to 5 frames a day, spread out) and the next "1st of the month" checklist with a scorecard holding this month's goals.

Publish the review and plan together as **one page** (an Artifact), copying the structure of `assets/plan-page-example.html`:
1. Header with jump links.
2. The review, headed by its finding: figures, likes-per-post bars, findings, Keep/Stop/Start/Test, the post table, and the data gaps.
3. A month calendar with each post as a coloured chip by pillar, plus the events.
4. Every post as an Instagram preview (cover tile plus caption) next to its full slides or script and a Copy caption button.
5. The Stories plan.
6. The monthly checklist and scorecard.

Load the `artifact-design` guidance (or run the quickstart) before publishing. Keep the AEC colours from the brand file.

## Step 4: Make the graphics

Read `references/brand-and-graphics.md` first. Then:

1. **Ask about scope** if nobody has said. The default is the cover for every post plus every slide of week 1, so the team approves the look before the rest is made.
2. **Images.** Reuse what exists: the AEC logos from Drive, last month's hero images, and real event photos. Use AI image generation (Magnific or Higgsfield) only if the person says yes to spending credits. When they do, generate a few hero scenes (2 options each) and reuse them all month. Everything else is drawn as vector art in the artboards. Leave a dashed box marked **Photo** wherever a real event photo belongs.
3. **Create a Design canvas** (Artifact quickstart with intent `design`, then the Design type). Upload the images and logos as assets. Write `project/canvas.json` with every artboard first, then `project/aec.css` (from `assets/aec.css`), then the artboards in batches of 4 to 7 per publish.
4. **Sizes:** feed posts are 1080 × 1350. Reel covers are 1080 × 1920, with all words inside the middle 1080 × 1350 so the grid crop stays clean.
5. **Canvas layout:** one row per week, each with a big title note ("Week 2 covers · Dec 8 to 12"). Full carousels go one row per post. Add a sticky note that maps each look to its pillar.
6. Pick the look by pillar (the table in the brand file): Learn uses the white icon hub, Member Win the future-self shadow, Invite the dark violet poster, Inside the Club the violet grid with condensed caps, and camp or graduation posts the dark ABC look.

## Step 5: Hand over

Reply briefly with:
- the plan page link and the canvas link (both private until shared from the page's Share menu);
- the 3 to 5 most important findings;
- what to confirm before posting (links, dates, prices, member permissions, photos);
- the credits used, if any;
- an offer to make the remaining slides, or to schedule this run for the next 1st of the month.
