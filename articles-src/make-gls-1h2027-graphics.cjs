// Cover and timeline graphics for the 1H2027 GLS article.
// Cover palette (25 Dec 2026): natural photo sky, ink overlay #2a1a1d, gold #EFB11D label. Timeline below still uses its older colours.
// Usage: node articles-src/make-gls-1h2027-graphics.cjs [--cover-only]   (writes img/gls-1h2027-cover.jpg and img/gls-1h2027-timeline.jpg)
const { chromium } = require("playwright");
const path = require("path");
const out = f => path.join(__dirname, "img", f);

// [site, region, units, tender opens (month index from Jan 2027 = 0), est. tender close, est. launch from, est. launch to, colour]
const sites = [
  ["Plymouth Ave / Dunearn Rd", "CCR", 250, 0, 2, 14, 20, "#7a56d6"],
  ["Serangoon North View", "OCR", 235, 0, 2, 14, 20, "#e0a21b"],
  ["Kitchener Link", "RCR", 145, 1, 3, 15, 21, "#1aa37a"],
  ["Morrison Lane", "CCR", 205, 1, 3, 15, 21, "#7a56d6"],
  ["Chuan Grove", "OCR", 930, 2, 4, 16, 22, "#e0a21b"],
  ["Slim Barracks Rise", "RCR", 545, 2, 4, 16, 22, "#1aa37a"],
  ["Cross Street", "CCR", 315, 2, 4, 16, 22, "#7a56d6"],
  ["Jalan Tembusu", "RCR", 615, 3, 5, 17, 23, "#1aa37a"],
  ["Upper Changi Link (EC)", "EC", 650, 5, 7, 19, 25, "#e23c78"],
  ["Brickland Close", "OCR", 870, 5, 7, 19, 25, "#e0a21b"],
];
const months = ["J","F","M","A","M","J","J","A","S","O","N","D"];
const N = 27; // Jan 2027 to Mar 2029

const timeline = () => {
  const W = 1200, left = 330, colW = (W - left - 48) / N;
  const head = Array.from({ length: N }, (_, i) => `<div class="m${i % 12 === 0 ? " y" : ""}" style="left:${left + i * colW}px;width:${colW}px">${months[i % 12]}</div>`).join("");
  const years = [[0, "2027"], [12, "2028"], [24, "2029"]].map(([i, y]) => `<div class="yr" style="left:${left + i * colW}px">${y}</div>`).join("");
  const grid = Array.from({ length: N }, (_, i) => `<div class="g${i % 12 === 0 ? " gy" : ""}" style="left:${left + i * colW}px"></div>`).join("");
  const rows = sites.map(([n, r, u, o, c, a, b, col], k) => {
    const top = 150 + k * 58;
    return `<div class="row" style="top:${top}px"><b>${n}</b><span class="tag" style="background:${col}">${r}</span><span class="u">${u.toLocaleString("en-SG")} homes</span></div>
    <div class="dot" style="top:${top + 14}px;left:${left + o * colW + colW / 2 - 9}px;border-color:${col};background:${col}"></div>
    <div class="line" style="top:${top + 22}px;left:${left + o * colW + colW / 2}px;width:${(c - o) * colW}px;border-color:${col}"></div>
    <div class="dot hollow" style="top:${top + 14}px;left:${left + c * colW + colW / 2 - 9}px;border-color:${col}"></div>
    <div class="bar" style="top:${top + 8}px;left:${left + a * colW + 2}px;width:${(b - a + 1) * colW - 4}px;background:${col}">launch window</div>`;
  }).join("");
  const H = 150 + sites.length * 58 + 210;
  return { W, H, html: `<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box}body{margin:0;width:${W}px;height:${H}px;background:#e6f0fb;font-family:Inter,"Helvetica Neue",Arial,sans-serif;color:#1d1530;position:relative}
h1{position:absolute;left:48px;top:30px;margin:0;font-size:40px;font-weight:800;letter-spacing:-.01em}
.sub{position:absolute;left:48px;top:82px;margin:0;font-size:19px;color:#5b5170}
.card{position:absolute;left:32px;right:32px;top:112px;height:${sites.length * 58 + 64}px;background:#fff;border-radius:22px;box-shadow:0 4px 18px rgba(30,70,130,.08)}
.yr{position:absolute;top:120px;font-size:15px;font-weight:800;color:#7a56d6;padding-left:4px}
.m{position:absolute;top:138px;text-align:center;font-size:12px;color:#8a809c;font-weight:600}
.g{position:absolute;top:156px;height:${sites.length * 58 + 4}px;border-left:1px solid #f1ebe2}.gy{border-left:2px solid #d9cdf5}
.row{position:absolute;left:52px;width:280px;height:46px;display:flex;flex-wrap:wrap;align-items:center;column-gap:8px}
.row b{font-size:17px;width:100%;line-height:1.1;margin-top:4px}.tag{font-size:11px;color:#fff;font-weight:800;border-radius:6px;padding:2px 6px;letter-spacing:.05em}.u{font-size:13px;color:#6b6180}
.dot{position:absolute;width:18px;height:18px;border-radius:50%;border:3px solid;z-index:2}.hollow{background:#fff}
.line{position:absolute;border-top:3px dashed;height:0}
.bar{position:absolute;height:30px;border-radius:9px;color:#fff;font-size:12px;font-weight:700;display:flex;align-items:center;justify-content:center;opacity:.9;letter-spacing:.02em}
.leg{position:absolute;left:48px;right:48px;top:${150 + sites.length * 58 + 50}px;display:flex;gap:16px}
.lg{flex:1;background:#fff;border-radius:16px;padding:14px 18px;font-size:15px;line-height:1.35;display:flex;gap:12px;align-items:flex-start}
.lg i{flex:none;margin-top:3px}.lg b{display:block;font-size:16px}
.src{position:absolute;left:48px;right:48px;bottom:22px;margin:0;font-size:14px;color:#6b6180}
</style></head><body>
<h1>From land tender to showflat</h1><p class="sub">The ten Confirmed List sites, January 2027 to March 2029. Our estimates, except the tender months.</p>
<div class="card"></div>${years}${head}${grid}${rows}
<div class="leg">
<div class="lg"><i class="dot" style="position:static;display:inline-block;background:#1d1530;border-color:#1d1530"></i><div><b>Tender opens</b>Planned month, from URA's programme</div></div>
<div class="lg"><i class="dot hollow" style="position:static;display:inline-block;border-color:#1d1530"></i><div><b>Tender closes</b>Our estimate: about 2 months later</div></div>
<div class="lg"><i style="display:inline-block;width:34px;height:18px;border-radius:5px;background:#1d1530;opacity:.85"></i><div><b>Likely launch to buyers</b>Our estimate: 12 to 18 months after the tender closes</div></div>
</div>
<p class="src">Sources: URA 1H2027 GLS programme (2 Dec 2026) for tender months and unit estimates. Close and launch windows are our estimates, based on 2025 to 2026 GLS sites. Developers set their own timing.</p>
</body></html>` };
};

const cover = () => {
  const W = 1600, H = 900;
  const bg = "data:image/jpeg;base64," + require("fs").readFileSync(path.join(__dirname, "img/cover-bg-construction.jpg")).toString("base64");
  return { W, H, html: `<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box}body{margin:0;width:${W}px;height:${H}px;font-family:Inter,"Helvetica Neue",Arial,sans-serif;color:#fff;position:relative;overflow:hidden;
background:linear-gradient(90deg,rgba(42,26,29,.94) 0%,rgba(42,26,29,.78) 36%,rgba(42,26,29,.12) 62%,rgba(42,26,29,0) 100%),
linear-gradient(0deg,rgba(42,26,29,.7) 0%,rgba(42,26,29,0) 30%),url(${bg}) right -200px center/1820px auto no-repeat,#2a1a1d}
.t{position:absolute;left:86px;top:130px;width:900px}
.k{font-size:24px;letter-spacing:.2em;font-weight:800;color:#EFB11D;margin:0 0 22px}
h1{font-size:84px;line-height:1.0;margin:0 0 26px;font-weight:800;letter-spacing:-.03em;text-shadow:0 4px 30px rgba(0,0,0,.35)}
.s{font-size:30px;color:#f4ece4;margin:0;line-height:1.35}
.f{position:absolute;left:86px;bottom:70px;display:flex;gap:16px}
.f div{background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.25);border-radius:18px;padding:14px 22px}
.f b{display:block;font-size:34px}.f span{font-size:18px;color:#eadfd6}
</style></head><body>
<div class="t"><p class="k">GOVERNMENT LAND SALES · 1H2027</p><h1>4,760 more homes.<br>No discount in sight.</h1><p class="s">The land sold in 2027 sets the condo prices of 2028.</p></div>
<div class="f"><div><b>10</b><span>sites</span></div><div><b>S$1,500</b><span>typical land, psf ppr</span></div><div><b>2028</b><span>likely launches</span></div></div>
</body></html>` };
};

(async () => {
  const browser = await chromium.launch();
  const coverOnly = process.argv.includes("--cover-only");   // keep the recoloured timeline untouched
  for (const [fn, file] of [[cover, "gls-1h2027-cover.jpg"], [timeline, "gls-1h2027-timeline.jpg"]].filter(([f]) => !coverOnly || f === cover)) {
    const { W, H, html } = fn();
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    await page.setContent(html);
    await page.screenshot({ path: out(file), type: "jpeg", quality: 88 });
    await page.close();
  }
  await browser.close();
})();
