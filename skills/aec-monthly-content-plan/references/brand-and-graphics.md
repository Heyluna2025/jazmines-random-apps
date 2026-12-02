# Brand and graphics

## Contents
1. Colours and type
2. The five looks, by pillar
3. Assets (Drive IDs, hero images)
4. Canvas setup
5. Artboard layouts (copy and adapt)
6. Image generation policy

---

## 1. Colours and type

These match the November 2026 AEC carousels and the "AI Builders Camp" design system.

| Name | Hex | Use |
|---|---|---|
| AEC violet (grid top) | #5B21D6 | Violet grid background, top of gradient |
| Grape | #4C1D95 | Violet grid bottom, dark text on lilac |
| ABC violet | #7942E2 (light #6A35D4) | Pills, buttons, hub core, accent headline words |
| Lilac | #DDD0FF | Big circles, hub nodes, quote panels |
| Lavender | #AE95FD | Accents on the dark ABC look |
| Orange | #EE6A3C (text-safe #D9541F) | One accent per slide: dots, step labels, "Day 1" |
| Ink | #141217 | Text on white, outlines |
| ABC ground | #0A0612 | Dark ABC background |
| Paper | #FBF8F4 / #FFFFFF | White slides |

Type (Google Fonts):
- **Anton:** condensed capitals for violet-grid headlines (the November "YOUR CLIENTS ARE LEARNING CLAUDE TOO" look).
- **Archivo 900:** heavy headlines (ABC headline formula).
- **Instrument Serif italic:** the one or two accent words ("planned in 5 minutes", "did it.").
- **Inter:** body text, labels, footers.

Fonts link for each artboard's `<helmet>`:
`https://fonts.googleapis.com/css2?family=Anton&family=Archivo:wght@500;700;900&family=Instrument+Serif:ital@1&family=Inter:wght@400;500;600;700;800&display=swap`

Every slide has a footer: `@aiempoweredclub` on the left; on the right, `SAVE for LATER` with a bookmark icon (Learn), `Swipe →`, or a link pill. Carousel slides 2 onwards carry a black count pill (`2/7`).

## 2. The five looks, by pillar

| Pillar or post | Look | Background | Headline |
|---|---|---|---|
| Learn: Prompt of the Week | **Icon hub** (flat infographic): a dashed ring, a violet "AI" core, and 6 (or 5) circular nodes in violet, orange or lilac with thick ink outlines and uppercase labels | Paper | Archivo 900 black, serif italic violet middle line |
| Learn slides 2 onwards | November 18 white slide: step label in orange, 64 px Inter 800 heading, 34 px body, a simple vector illustration (phone, receipt, chat window); the prompt slide is a dark box (#1B1233) with the fill-in parts in orange | Paper | Inter 800 |
| Member Win | **Future self:** a person small at the bottom with a huge violet silhouette shadow (AI image); flip it with `scaleX(-1)` for alternate posts | Off-white | Archivo 900 black, second line violet, short orange rule |
| Invite (events, free offer) | **Dark poster:** human and robot hands with a violet glow (AI image); wide-spaced capitals (`letter-spacing:.32em`) for details, one huge Archivo word | Dark violet | Archivo 900 white + serif lilac |
| Inside the Club, recaps, quotes, lessons | **Violet grid** (November 20 look): 68 px grid lines, big lilac circle cut off at an edge, one orange dot | Violet gradient + grid | Anton white caps, serif lilac line |
| ABC: graduation, camp, AI office | **ABC night:** dark ground, lavender grid, soft purple glow, ABC violet pill | #0A0612 | Archivo 900 + serif lavender |
| Reels on a learning topic | **Glowing brain** (AI image) | Deep violet | Archivo 900 + serif lilac |
| Holidays | **Circuit parol** (AI image) under a dark fade | Deep violet | Serif + Archivo |

Day tiles (for a 7-day challenge) are white rounded tiles with "DAY" and an Anton number. Day 1 is orange and Day 7 lilac.

## 3. Assets

Google Drive (owner: the AEC account):
- `aec-logo.png` (black, landscape): `1se0ELZlOd1RHRGlwtbXfVu6epoFH0IGv`
- `aec_logo_white.png`: `1p0uCD_6Cp7-iGMoXtnYW8iTl9ADl2w-K`
- `aec-icon.png`: `1NBYNqiABaikuGxXiIftHodxbVCSWYU13`
- November reference carousels: "Nov 18 carousel preview.png" `1fxMo4vsbGituMALRm537n3qzM7pAVoZt`, "Nov 20 carousel preview.png" `18s-9qW9KorlFjTAqPqtj9tHPesgW_v3D`

Download with `download_file_content`. The bytes are saved under the session's tool-results folder; copy them into a staging folder, then upload them to the canvas with Artifact `publish` + `asset: true` (`file_paths` for several at once).

AI hero images made in December 2026 (Magnific, Personal project, about 65 credits each): human and robot hands, future-self shadow, circuit brain, and two circuit parols. Reuse them before generating new ones (search them with `creations_search`). The December canvas holds resized copies.

Resize images before uploading: about 1296 × 1609 JPEG at quality 86 keeps each one under 300 KB.

## 4. Canvas setup

- Use one Design canvas per month, titled "AEC <Month> Graphics".
- `project/canvas.json` comes first, listing every artboard. Feed posts are `w:1080, h:1350`; Reel covers are `w:1080, h:1920`. Leave 80 px between frames in a row; a row with a title note needs about 420 px above it (title note at `y = rowY − 300`, `kind: "title1"`, `maxW` = row width).
- `Main.dc.html` is the first artboard (the first post of the month).
- File names: `Dec04-1.dc.html` … for carousel slides, `Dec08.dc.html` for a single cover.
- Each artboard links `aec.css` (copy `assets/aec.css` to `project/aec.css`) after the `support.js` line, and the fonts link in `<helmet>`.
- Publish in batches (canvas.json + Main first, then 4 to 7 artboards per call). Don't render or screenshot the canvas to check it unless the person asks.

## 5. Artboard layouts (copy and adapt)

Shared skeleton:

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Dec 7 slide 1: Noche Buena in 5 minutes</title>
<script src="./support.js"></script>
<link rel="stylesheet" href="aec.css">
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="FONTS LINK FROM SECTION 1">
<style>body{margin:0}</style>
</helmet>
<!-- ONE ROOT DIV HERE: class="aec" plus a look class, fixed width/height -->
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":1080,"height":1350}}'>
class Component extends DCLogic {
renderVals() { return {}; }
}
</script>
</body>
</html>
```

### A. Icon hub cover (Learn)

Positions are on a 1080 × 1350 board: ring at 240,490 (600 × 600); core at 430,680. Six nodes (centre points): top 540,490 · top-left 280,640 · top-right 800,640 · bottom-left 280,940 · bottom-right 800,940 · bottom 540,1090. Each label sits 76 px below its node's centre. For 5 nodes, use 540,490 · 825,697 · 716,1033 · 364,1033 · 255,697.

```html
<div class="aec" style="width: 1080px; height: 1350px; background: #fbf8f4">
  <div class="top"><img class="logo" src="/_blob/BLACK_LOGO" alt="AI Empowered Club"><span class="pill v">Prompt of the Week</span></div>
  <div style="position: absolute; left: 64px; top: 136px; width: 952px">
    <h1 class="heavy" style="font-size: 78px">Noche Buena,</h1>
    <div class="serif" style="font-size: 92px; line-height: .95; color: #6a35d4">planned in 5 minutes</div>
    <h1 class="heavy" style="font-size: 78px">with AI.</h1>
  </div>
  <div class="ring"></div>
  <div class="core"><!-- sparkle svg --><span>AI</span></div>
  <div class="node v" style="left: 540px; top: 490px"><svg class="ico" style="stroke: #ffffff" viewBox="0 0 24 24" aria-hidden="true"><!-- icon paths --></svg></div>
  <div class="lab" style="left: 540px; top: 566px">Menu</div>
  <!-- five more node + lab pairs; node classes v (violet), o (orange), l (lilac, ink icon) -->
  <div class="foot"><span>@aiempoweredclub</span><span class="save"><svg class="ico" style="width: 30px; height: 30px; fill: #141217; stroke: #141217" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg>SAVE for LATER</span></div>
</div>
```

Icon paths that work well (24 × 24, stroke):
- sparkle: `M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z`
- people: `M16 19v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1` + circle 9,7 r3.5
- wallet: rect 2,6,20,14 rx2 + `M2 10h20`
- tag: `M3 12V4h8l10 10-8 8z` + circle 7.5,8.5 r1.5
- clock: circle r9 + `M12 7v5l3 2`
- cart: `M2 3h3l2.5 12h11l2-8H6.2` + two wheels
- gift: rect 3,8,18,13 + `M12 8v13M3 12h18`
- heart: `M12 21s-8-5-8-11a5 5 0 0 1 8-4 5 5 0 0 1 8 4c0 6-8 11-8 11z`
- chat: `M21 12a8 8 0 0 1-11.5 7.2L4 21l1.8-5.5A8 8 0 1 1 21 12z`
- briefcase: rect 2,7,20,14 + `M9 7V4h6v3`
- book: `M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4z` + mirrored
- link, lock, eye, video, document, target, graduation cap, star, pen: draw them the same simple way

### B. Future-self cover (Member Win)

```html
<div class="aec" style="width: 1080px; height: 1350px; background: #f6f5f8">
  <img class="bgimg" src="/_blob/FUTURE_SELF" alt="…">  <!-- add style="transform: scaleX(-1)" to flip -->
  <div class="top"><img class="logo" src="/_blob/BLACK_LOGO" alt="AI Empowered Club"><span class="pill v">Member Win</span></div>
  <div style="position: absolute; left: 64px; top: 190px; width: 560px; display: flex; flex-direction: column; gap: 22px">
    <h1 class="heavy" style="font-size: 76px">Line one in black.</h1>
    <h2 class="heavy" style="font-size: 76px; color: #6a35d4">Line two in violet.</h2>
    <div style="width: 90px; height: 8px; background: #ee6a3c; border-radius: 4px"></div>
    <p style="margin: 0; font-size: 30px; color: #5e5470; font-weight: 600">A Builder's story</p>
  </div>
  <div class="foot"><span>@aiempoweredclub</span><span>Swipe →</span></div>
</div>
```

When flipped, move the text block to `left: 470px; width: 546px`.

### C. Dark poster Reel cover (Invite), 1080 × 1920

The background image covers the whole board. Logo and spaced details sit at about y 300; the big word and the pill sit at about y 1150. Keep every word between y 285 and y 1635.

```html
<div class="aec" style="width: 1080px; height: 1920px; background: #0a0612; color: #ffffff">
  <img class="bgimg" src="/_blob/HANDS" alt="…">
  <div style="position: absolute; left: 0; right: 0; top: 300px; display: flex; flex-direction: column; align-items: center; gap: 22px; text-align: center">
    <img src="/_blob/WHITE_LOGO" alt="AI Empowered Club" style="height: 58px; width: auto">
    <div class="spaced" style="font-size: 30px; margin-top: 26px">AI Build Day · Quezon City</div>
    <div class="spaced" style="font-size: 44px; font-weight: 300">Sunday · Dec 6</div>
  </div>
  <div style="position: absolute; left: 0; right: 0; top: 1150px; display: flex; flex-direction: column; align-items: center; gap: 8px; text-align: center">
    <div class="serif" style="font-size: 64px; color: #ddd0ff">Hook question?</div>
    <div class="heavy" style="font-size: 200px">Perfect.</div>
    <div class="pill o" style="margin-top: 26px; font-size: 30px">link.here</div>
  </div>
</div>
```

### D. Violet grid slide (Inside the Club, quotes, lessons)

```html
<div class="aec violet" style="width: 1080px; height: 1350px">
  <div class="disc" style="left: 760px; top: 860px; width: 620px; height: 620px; background: #ddd0ff"></div>
  <div class="disc" style="left: 690px; top: 1010px; width: 64px; height: 64px; background: #ee6a3c"></div>
  <div class="top"><img class="logo" src="/_blob/WHITE_LOGO" alt="AI Empowered Club"><span class="pill w" style="padding: 6px 16px; font-size: 22px">4/7</span></div>
  <h2 class="anton" style="position: absolute; left: 64px; top: 260px; width: 940px; font-size: 150px">One honest reply beats 20 polite likes.</h2>
  <p class="serif" style="position: absolute; left: 380px; top: 1020px; margin: 0; font-size: 84px; color: #ddd0ff">Feedback is the win.</p>
  <div class="foot"><span>@aiempoweredclub</span><span>Swipe →</span></div>
</div>
```

### E. Photo placeholder (real event photos)

```html
<div class="photo" style="left: 90px; top: 310px; width: 900px; height: 640px">
  <svg class="ico" style="width: 80px; height: 80px; stroke: #ffffff" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="14" rx="2"/><circle cx="12" cy="13" r="4"/><path d="M9 6l1.5-2h3L15 6"/></svg>
  <span>Photo · Dec 6 Build Day</span>
</div>
```

### F. The last slide (CTA)

White, centred: a serif line (about 92 px), a violet pill ("Join AI Empowered Club" or the month's offer), "Start free · link in bio", a lilac comment-question box with an ink border, and the black logo.

## 6. Image generation policy

Credits cost money, so:
1. Reuse existing hero images first.
2. Draw everything else as vector art (hub icons, phones, receipts, chat bubbles, dice, day tiles, org charts).
3. Generate only with a clear yes from the person: a small batch of hero scenes (2 options each, 4:5), then reuse them across the month.
4. Never let an image model write words. AI text comes out garbled; all text goes in the artboard.
5. Prompt pattern: subject + AEC colours (deep violet #1A0B3D to #4C1D95, violet #7C3AED, warm orange glow) + "large empty space at the top for text" + "No text, no letters, no logos."
