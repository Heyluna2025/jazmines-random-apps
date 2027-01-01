// Builds index.html (word-search graphic) and renders it to PNG.
const fs = require('fs');
const path = require('path');
const COLS = 24;
const ROWS = [
  ['MONEY', 'CLIENTS', 'FREEDOM'],
  ['AUTOMATION', 'SALES', 'LOVE'],
  ['PASSIVEINCOME', 'GROWTH'],
  ['PEACE', 'SIXFIGURES', 'FOCUS'],
  ['TRAVEL', 'HAPPINESS', 'LEADS'],
  ['DEBTFREE', 'CONFIDENCE'],
  ['VIRALCONTENT', 'WEALTH'],
  ['GOODHEALTH', 'NEWSKILLS'],
  ['MORETIME', 'SUCCESS', 'MENTOR'],
  ['DREAMHOUSE', 'BIGWINS', 'JOY'],
  ['HIGHTICKET', 'FAMILYTIME'],
  ['ABUNDANCE', 'BREAKTHROUGH'],
  ['FIRSTSALE', 'CLARITY', 'NEWCAR'],
];
let seed = 2027;
const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const FILL = 'BCDFGHJKLMNPQRSTVWXYZ'; // consonants only: no accidental words
const grid = ROWS.map(words => {
  const free = COLS - words.reduce((n, w) => n + w.length, 0);
  const gaps = new Array(words.length + 1).fill(0);
  for (let i = 0; i < free; i++) gaps[Math.floor(rnd() * gaps.length)]++;
  let row = '';
  words.forEach((w, i) => {
    for (let g = 0; g < gaps[i]; g++) row += FILL[Math.floor(rnd() * FILL.length)];
    row += w;
  });
  while (row.length < COLS) row += FILL[Math.floor(rnd() * FILL.length)];
  return row;
});
const cells = grid.map(r => [...r].map(c => `<i>${c}</i>`).join('')).join('\n');
// Brand assets come from the club's own app in this repo.
const SHARED = path.join(__dirname, '..', 'your-future-starts-here', 'public', 'shared');
const bebas = fs.readFileSync(path.join(SHARED, 'fonts', 'bebas-neue-400-latin.woff2')).toString('base64');
const nunito = fs.readFileSync(path.join(SHARED, 'fonts', 'nunito-variable-latin.woff2')).toString('base64');
// The "A" mark, same path as public/shared/logo.js.
const LOGO = `<span class="logo" role="img" aria-label="AI Empowered Club">
<svg class="logo-mark" viewBox="0 0 240 200" aria-hidden="true"><path d="M76 45A24 24 0 0 1 114 45L232 192H114L32 100Z"/><circle cx="34" cy="164" r="28"/></svg>
<span class="logo-text"><span class="logo-name">AI Empowered</span><span class="logo-sub">Club</span></span></span>`;
const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>AI Empowered Club — 2027 Word Search</title>
<style>
@font-face{font-family:'Bebas Neue';src:url(data:font/woff2;base64,${bebas}) format('woff2')}
@font-face{font-family:'Nunito';font-weight:200 1000;src:url(data:font/woff2;base64,${nunito}) format('woff2')}
*{box-sizing:border-box;margin:0}
body{background:#10082c;display:grid;place-items:center;min-height:100vh;font-family:'Nunito',system-ui,sans-serif}
.card{width:1080px;height:1350px;position:relative;color:#fff;padding:44px;
 background:radial-gradient(900px 620px at 88% -8%,#3a2487 0%,transparent 62%),
 radial-gradient(760px 540px at -8% 108%,#2a1868 0%,transparent 62%),#160b3a}
.frame{height:100%;border:2px solid #c9b8f5;padding:56px 46px 40px;display:flex;flex-direction:column;align-items:center}
.logo{display:inline-flex;align-items:center;gap:.4em;line-height:1;white-space:nowrap;font-size:92px;color:#fff}
.logo-mark{height:1.5em;width:auto;display:block;fill:currentColor}
.logo-text{display:inline-flex;flex-direction:column;align-items:center}
.logo-name,.logo-sub{font-family:'Bebas Neue',sans-serif;text-transform:uppercase;font-weight:400}
.logo-name{font-size:1.12em;letter-spacing:.03em;line-height:.9}
.logo-sub{font-size:.46em;letter-spacing:.5em;text-indent:.5em;margin-top:.14em;line-height:1}
.banner{margin-top:52px;width:100%;background:linear-gradient(180deg,#f3eeff,#c9b8f5);color:#160b3a;text-align:center;
 padding:22px 20px 16px;font-family:'Bebas Neue',sans-serif;font-size:58px;line-height:1.08;letter-spacing:.03em}
.banner em{font-style:normal;font-size:1.3em;color:#3a2487}
.grid{margin-top:48px;display:grid;grid-template-columns:repeat(24,1fr);width:100%;border-top:1.5px solid #c9b8f5aa;border-left:1.5px solid #c9b8f5aa}
.grid i{font-style:normal;aspect-ratio:1/1.32;display:grid;place-items:center;font-weight:700;font-size:27px;
 border-right:1.5px solid #c9b8f5aa;border-bottom:1.5px solid #c9b8f5aa}
.foot{margin-top:auto;width:100%;display:flex;justify-content:space-between;align-items:center;font-size:20px;letter-spacing:.12em;color:#c9b8f5;font-weight:800}
.foot span:last-child{color:#ffffffbd;font-weight:700}
</style></head><body>
<div class="card"><div class="frame">
${LOGO}
<div class="banner">The first three things you see<br>will come to you in <em>2027</em>!</div>
<div class="grid">
${cells}
</div>
<div class="foot"><span>#AIEMPOWERED2027</span><span>COMMENT YOUR 3 WORDS 👇</span></div>
</div></div>
</body></html>`;
fs.writeFileSync(path.join(__dirname, 'index.html'), html);
(async () => {
  const { chromium } = require('playwright');
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 2 });
  await p.goto('file://' + path.join(__dirname, 'index.html'));
  await p.locator('.card').screenshot({ path: path.join(__dirname, 'ai-empowered-club-2027.png') });
  await b.close();
  console.log(grid.join('\n'));
})();
