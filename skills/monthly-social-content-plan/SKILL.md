---
name: monthly-social-content-plan
description: Monthly social media content plan for any brand, business, coach, school or community. It reviews last month's Facebook and Instagram posts (what worked, what didn't, what to keep, stop, start and test), writes next month's full plan (dates, titles, slide text or reel scripts, ready-to-paste captions, hashtags, stories), and designs the post graphics in the brand's own look from its colours, fonts and inspiration images. It sets up a reusable brand profile on first use. Use it whenever someone asks for a content plan, content calendar, social media plan, monthly post schedule, captions, carousel or reel graphics, a social media review or post analysis, or "what should we post next month", even if they don't name a platform or say "skill".
---

# Monthly social content plan (any brand)

This skill turns one brand's monthly social routine into a repeatable process. It was built from the routine AI Empowered Club (AEC) runs on the 1st of every month, and works for any brand once a **brand profile** is filled in.

Each run produces three things, in this order:
1. **Last month's review:** what got engagement and what didn't, with keep / stop / start / test.
2. **Next month's plan:** every post written out in full, so the team sees exactly what will go live.
3. **The graphics:** covers for every post plus full carousels for week 1, in the brand's look.

The review decides the plan, and the approved copy decides the graphics, which is why the order matters.

Files in this skill (read each when you reach its step):
- `references/brand-profile-template.md`: the questions and fields for a brand profile.
- `references/review-and-plan.md`: the review checklist, pillars, post fields, caption rules, seasonal calendars and the scorecard.
- `references/graphics.md`: how to turn a brand plus inspiration images into 4 or 5 looks, canvas setup, layouts and image-credit policy.
- `references/example-aec.md`: a filled-in brand profile and real results (AEC, December 2026).
- `assets/brand.css`: the shared stylesheet for the graphics, driven by brand colour and font variables.
- `assets/plan-page-example-aec.html`: a finished plan page to copy the structure from.

## Step 0: Load or create the brand profile

Look for an existing profile first: a `brand-profile.md` in the project, a file the person points to, or one in their Drive. If there is one, read it and ask only what changed this month (new offers, dates, links).

If there isn't one, build it with `references/brand-profile-template.md`. Gather what you can yourself before asking:
- their website and existing posts (colours, tone, offers, hashtags);
- any design system or brand kit they have;
- logos and past graphics in Drive or uploads;
- the connected accounts (Meta ad account, Instagram account, Facebook Page, community platform).

Then ask the person only for the gaps, in one short batch of questions. Save the profile as `brand-profile.md` where they want it, so next month starts from it. Use `references/example-aec.md` to see what "filled in" looks like.

## Step 1: Gather last month's data

Work out the **review month** (just ended) and **plan month** (starting), in the brand's own time zone. Meta returns times in US Pacific; convert them.

Use whatever is connected, and say what wasn't:
- **Meta connector:** `ads_get_ad_accounts` → `ads_get_ig_accounts` → `ads_get_ig_media`, with `filters` set to `product_type` in `["FEED","REELS"]` and a `date_range` in Unix seconds. Page through `next_cursor`. Record each post's date, type, caption, likes and comments. Pull the month before as a baseline. This connector does not read Facebook Page posts, reach, views, saves or shares.
- **Insights export:** ask for the Meta Business Suite CSV (Insights → Content → Export) for Instagram and Facebook. It fills those gaps.
- **Community platform** (Circle, Skool, Facebook Group, Discord), if the brand has one: member posts per space, top-commented stories (the best source of member or customer wins), upcoming events and announcements.
- **Drive or files:** last month's graphics (Instagram's image URLs are usually blocked from the sandbox), logos, offer drafts, event details.
- **Other platforms** (TikTok, LinkedIn, YouTube), only if the profile lists them and data is available. Otherwise plan them without a review.

Big data sets (hundreds of posts) go to files and get summarised with `jq` or a short script rather than read raw.

## Step 2: Write the review

Follow `references/review-and-plan.md` § Review:
- Lead with the finding in one line with numbers.
- Key figures, every post with a Keep / Fix / Drop verdict, patterns, and missed moments.
- Keep / Stop / Start / Test.
- What couldn't be measured and how to get it next month.
- A comparison with last month's scorecard.

Be honest when the numbers are tiny. If everything is near zero, the problem is reach, so don't crown a winner with 2 likes.

## Step 3: Write the plan

Follow `references/review-and-plan.md` § Plan, using the pillars, cadence, voice and offers in the brand profile:
- Put real events and launches on the calendar first, then fill the gaps with the pillars.
- Default rhythm: 4 or 5 feed posts a week with 2 Reels, a fixed day for each series, each post marked "Must post" or "If there's time". The profile can change this.
- Give new people one clear call to action all month. Don't push an offer that has no date, price or link.
- Write every post in full: date, time, format, pillar, title, cover hook, every slide's text or a time-coded Reel script, the full caption with hashtags and link, asset notes, and flags for anything unconfirmed.
- Follow the profile's language and voice rules and its banned claims. Use customer or member stories only with their permission.
- Add a Stories plan and the next month's checklist and scorecard.

Publish the review and plan as **one page** (an Artifact) with the same structure as `assets/plan-page-example-aec.html`: header with jump links, the review (finding, figures, bars, findings, keep/stop/start/test, post table, data gaps), a month calendar with colour chips per pillar, each post as a phone preview next to its full copy and a Copy caption button, the Stories plan, and the monthly checklist with the scorecard. Restyle it in the brand's colours and fonts. Load the `artifact-design` guidance (or run the quickstart) before writing it.

## Step 4: Make the graphics

Read `references/graphics.md`. Then:
1. **Confirm scope.** The default is every cover plus every slide of week 1, so the look is approved before the rest gets made.
2. **Define the looks.** Turn the brand's colours, fonts, past posts and any inspiration images into 4 or 5 named looks, one per pillar or post type. Show the person the mapping in one table.
3. **Images.** Reuse logos, past hero images and real photos first. Draw everything else as vector art. Use AI image generation only with a clear yes, because it spends credits. Then make a few hero scenes, 2 options each, and reuse them all month. Never let an image model write text. Leave a dashed **Photo** box where a real photo belongs.
4. **Build a Design canvas** (Artifact quickstart with intent `design`). Upload images and logos as assets. Write `project/canvas.json` first, then `project/brand.css` (from `assets/brand.css`, with the brand's values filled in), then the artboards in batches of 4 to 7 per publish.
5. **Sizes:** feed posts are 1080 × 1350; Reel covers are 1080 × 1920 with all words inside the middle 1080 × 1350. Lay out one row per week with a title note, one row per full carousel, and a sticky note mapping looks to pillars.

## Step 5: Hand over

Reply briefly with:
- the plan link and the canvas link, both private until shared from the page's Share menu;
- the 3 to 5 key findings;
- what to confirm before posting (links, prices, dates, permissions, photos);
- any credits spent;
- where the brand profile was saved;
- an offer to finish the remaining slides or schedule the next run for the 1st of the month.
