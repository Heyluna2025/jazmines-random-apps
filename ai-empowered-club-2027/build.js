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
const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>The AI Empowered Club — 2027 Word Search</title>
<style>
*{box-sizing:border-box;margin:0}
body{background:#050608;display:grid;place-items:center;min-height:100vh;font-family:'Inter',system-ui,sans-serif}
.card{width:1080px;height:1350px;position:relative;color:#f4ead2;padding:44px;
 background:radial-gradient(900px 600px at 85% -10%,#1b2a3f 0%,transparent 60%),
 radial-gradient(700px 500px at -10% 110%,#2a2110 0%,transparent 60%),#0a0c10}
.frame{height:100%;border:2px solid #c9a961;padding:58px 46px 40px;display:flex;flex-direction:column;align-items:center}
.eyebrow{font-size:20px;letter-spacing:.5em;color:#c9a961;font-weight:600;margin-right:-.5em}
h1{font-family:'Inter Display','Inter',sans-serif;font-weight:800;font-size:64px;letter-spacing:.06em;margin-top:14px;text-align:center;line-height:1.05}
h1 b{color:#e6c67a;font-weight:800}
.tag{font-size:17px;letter-spacing:.42em;color:#9aa3b2;margin-top:14px;margin-right:-.42em}
.banner{margin-top:48px;width:100%;background:linear-gradient(180deg,#ecd292,#c9a961);color:#0a0c10;text-align:center;
 padding:26px 20px;font-weight:800;font-size:38px;line-height:1.22;letter-spacing:.02em}
.banner em{font-style:normal;font-size:1.25em;font-weight:900}
.grid{margin-top:48px;display:grid;grid-template-columns:repeat(24,1fr);width:100%;border-top:1.5px solid #f4ead2aa;border-left:1.5px solid #f4ead2aa}
.grid i{font-style:normal;aspect-ratio:1/1.32;display:grid;place-items:center;font-weight:600;font-size:26px;
 border-right:1.5px solid #f4ead2aa;border-bottom:1.5px solid #f4ead2aa}
.foot{margin-top:auto;width:100%;display:flex;justify-content:space-between;align-items:center;font-size:19px;letter-spacing:.12em;color:#c9a961;font-weight:600}
.foot span:last-child{color:#9aa3b2;font-weight:500}
</style></head><body>
<div class="card"><div class="frame">
<div class="eyebrow">THE</div>
<h1><b>AI</b> EMPOWERED CLUB</h1>
<div class="tag">LEARN · BUILD · EARN WITH AI</div>
<div class="banner">THE FIRST THREE THINGS YOU SEE<br>WILL COME TO YOU IN <em>2027</em>!</div>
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
