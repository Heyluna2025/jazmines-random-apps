# Graphics

## Contents
1. From brand to looks
2. Canvas setup
3. Layouts (copy and adapt)
4. Image policy

---

## 1. From brand to looks

Build a small visual system so the month looks like one brand, while each pillar is still easy to recognise in the grid.

1. **Collect:** the brand's colours (hex), fonts, logos (light and dark), 2 or 3 past posts, and any inspiration images.
2. **Read the inspiration images for structure, not for copying:** the layout (hub infographic, big headline over a scene, poster with spaced capitals, person plus a big shadow), the background (white, dark, gradient, grid), and the type treatment. Recreate those ideas in the brand's own colours and fonts. Never copy another company's logo, artwork or name.
3. **Define 4 or 5 looks** and map each to a pillar. A pattern that worked for AEC:

| Look | Built from | Good for |
|---|---|---|
| Icon hub: white background, dashed ring, central core, 5 or 6 round icon nodes with thick outlines and caps labels | Flat infographic inspo | Learn / tips / templates |
| Future self: a person small at the bottom with a huge brand-colour silhouette behind them (AI image), heavy headline | Silhouette poster inspo | Proof / customer wins |
| Dark poster: dramatic hero image (AI or photo), wide-spaced capitals, one huge word, pill button | Event poster inspo | Invite / events / offers |
| Brand grid: primary colour gradient with faint grid lines, condensed capitals, big soft circle, one accent dot | The brand's own past carousels | Inside / quotes / lessons / recaps |
| Dark brand: near-black with the brand grid and a glow | The brand's design system | Programs, graduations, premium offers |

4. **Type:** one heavy headline face, one condensed face for big caps (optional), one italic accent face for one or two words, and one clean body face. Google Fonts keep it simple: for example Archivo 900, Anton, Instrument Serif italic, Inter.
5. **Colour discipline:** one dominant colour, one support colour, one sharp accent used sparingly (dots, step labels, "Day 1"). Text is plainly dark on light or light on dark.
6. **Footer on every slide:** the handle on the left; "SAVE for LATER" with a bookmark (Learn), "Swipe →" or a link pill on the right. Carousel slides 2 onwards get a small count pill (`2/7`).

## 2. Canvas setup

- One Design canvas per month: Artifact quickstart with intent `design`, then the Design type with title "<Brand> <Month> Graphics". If the person has a design system, install it as that type's instructions describe.
- Upload logos and images first: Artifact `publish` with `asset: true` and `file_paths`. Resize photos to about 1296 × 1609 JPEG at quality 86.
- `project/canvas.json` comes first, listing every artboard. Feed posts are `w:1080, h:1350`; Reel covers are `w:1080, h:1920`. Leave 80 px between frames in a row. Put a title note above each row (`kind: "title1"`, at about `rowY − 300`), and a sticky note mapping looks to pillars.
- The first artboard is `Main.dc.html`. Name the others by date: `Dec04-1.dc.html` for carousel slides, `Dec08.dc.html` for single covers.
- Copy `assets/brand.css` to `project/brand.css` and set its variables to the brand's values. Each artboard links it after the `support.js` line and loads the Google Fonts in its `<helmet>`.
- Publish in batches of 4 to 7 artboards. Don't render or screenshot the canvas to check it unless asked.

## 3. Layouts (copy and adapt)

Every artboard uses this skeleton:

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>[Date] slide [n]: [hook]</title>
<script src="./support.js"></script>
<link rel="stylesheet" href="brand.css">
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=[FONTS]&display=swap">
<style>body{margin:0}</style>
</helmet>
<div class="post" style="width: 1080px; height: 1350px"> … </div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":1080,"height":1350}}'>
class Component extends DCLogic {
renderVals() { return {}; }
}
</script>
</body>
</html>
```

**Icon hub cover:** headline at top (y 136 to 400: heavy line, accent italic line, heavy line).
- Ring: `.ring` at 240,490, 600 × 600.
- Core: `.core` at 430,680.
- Six node centres: 540,490 · 280,640 · 800,640 · 280,940 · 800,940 · 540,1090. For five nodes: 540,490 · 825,697 · 716,1033 · 364,1033 · 255,697.
- Labels sit 76 px below each node centre.
- Nodes use `.node.p` (primary), `.node.a` (accent) or `.node.s` (soft) with an inline stroke SVG icon (24 × 24).

**Hero image cover (Proof or Invite):** `<img class="bgimg">` fills the board. Text goes in the empty part of the image: the upper left for a person at the bottom left, mirrored with `transform: scaleX(-1)` for variety. Use a heavy headline in ink plus a second line in the primary colour, a short accent rule and a small label.

**Reel cover (1080 × 1920):** the image fills the board; details in wide-spaced caps near y 300; one huge word, a short line and a pill near y 1150. Keep every word between y 285 and y 1635.

**Brand grid slide:** `.grid-bg` background, a big `.disc` circle cut off at an edge, one small accent dot, a condensed-caps headline (130 to 230 px), and an italic accent line.

**How-to slide (slide 2 onwards):** accent step label ("STEP 1"), a 64 px heading, 34 px body or bullets, and a simple vector illustration on the right (a phone with list rows, a chat window, a receipt, a table with plates). The template or prompt slide is a dark rounded box with the fill-in parts in the accent colour.

**Photo box:** `.photo` with a camera icon and a label ("Photo · Dec 6 event"), for real photos to drop in later.

**Last slide (CTA):** centred italic line, a primary pill with the offer, "link in bio", a soft box holding the comment question, and the logo.

**Day tiles** (challenges or countdowns): a row of 7 rounded tiles with "DAY" and a big number. Day 1 uses the accent colour.

Draw with divs and inline SVG: circles, rounded rectangles, clip-path triangles and stroke icons. That covers almost everything without image credits.

## 4. Image policy

1. Reuse first: logos, past hero images, real photos.
2. Vector next: icons, devices, receipts, chat bubbles, tiles, charts, org charts, party props.
3. AI images only with a clear yes, because they cost credits. Make a small batch of hero scenes (2 options each, 4:5) and reuse them all month. Tell the person what was spent.
4. Never let an image model write words; AI text comes out garbled. All text lives in the artboard.
5. Prompt pattern: subject + brand colours in hex + "large empty space at the top for text" + "No text, no letters, no logos."
