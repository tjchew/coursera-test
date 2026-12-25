// Cover for the monthly new launch price guide, reused every month.
// Photo backdrop, title, the month in a corner badge, and each region's lowest entry psf from that month's data.
// Usage: node articles-src/make-price-guide-cover.cjs "November 2026" img/new-launch-prices-2026-11.jpg [img/cover-bg-construction.jpg]
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const [label = "November 2026", out = "img/new-launch-prices-cover.jpg", bg = "img/cover-bg-construction.jpg"] = process.argv.slice(2);
const data = JSON.parse(fs.readFileSync(path.join(__dirname, "data/price-guide.json"), "utf8"));
data.projects = data.projects.filter(p => p.left == null || p.left > 0); // only projects with units left
const bgUrl = "data:image/jpeg;base64," + fs.readFileSync(path.join(__dirname, bg)).toString("base64");
const num = n => n.toLocaleString("en-SG");
const regions = [["OCR", "Outside Central"], ["RCR", "City Fringe"], ["CCR", "Core Central"], ["EC", "Executive Condo"]];
const cards = regions.map(([r, name]) => {
  const ps = data.projects.filter(p => p.region === r && p.fromPsf);
  if (!ps.length) return "";
  return `<div class="c"><p class="r">${r}<span>${name}</span></p><p class="v"><small>from</small> S$${num(Math.min(...ps.map(p => p.fromPsf)))}<small> psf</small></p><p class="n">${ps.length} project${ps.length > 1 ? "s" : ""} selling</p></div>`;
}).join("");
const W = 1600, H = 900;
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box}
body{margin:0;width:${W}px;height:${H}px;font-family:"Helvetica Neue",Arial,sans-serif;color:#fff;position:relative;overflow:hidden;
background:linear-gradient(90deg,rgba(18,30,24,.92) 0%,rgba(18,30,24,.7) 34%,rgba(18,30,24,.1) 58%,rgba(18,30,24,0) 100%),
linear-gradient(0deg,rgba(18,30,24,.85) 0%,rgba(18,30,24,0) 32%),url(${bgUrl}) 0 22%/2150px auto}
.t{position:absolute;left:80px;top:92px;width:920px}
.k{font-size:24px;letter-spacing:.2em;text-transform:uppercase;color:#cfc59a;margin:0 0 20px;font-weight:600}
h1{font-size:98px;line-height:1.0;margin:0 0 24px;font-weight:800;letter-spacing:-.025em;text-shadow:0 4px 30px rgba(0,0,0,.35)}
.s{font-size:28px;white-space:nowrap;color:#ece8d8;margin:0;line-height:1.35}
.d{position:absolute;right:64px;top:64px;background:#fff;color:#17231c;border-radius:22px;padding:18px 30px 20px;text-align:center;box-shadow:0 12px 34px rgba(0,0,0,.4)}
.d b{display:block;font-size:20px;letter-spacing:.18em;text-transform:uppercase;color:#6b5f2a}
.d span{display:block;font-size:46px;font-weight:800;margin-top:2px}
.cs{position:absolute;left:80px;right:80px;bottom:64px;display:grid;grid-template-columns:repeat(4,1fr);gap:18px}
.c{background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.22);border-radius:20px;padding:20px 24px;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}
.c p{margin:0}
.r{font-size:22px;font-weight:800;letter-spacing:.08em;color:#fff}
.r span{font-weight:500;letter-spacing:0;color:#dcd8cf;font-size:19px;margin-left:10px}
.v{font-size:40px;font-weight:800;margin-top:8px!important}
.v small{font-size:20px;font-weight:500;color:#ece8d8}
.n{font-size:18px;color:#cfc59a;margin-top:4px!important}
</style></head><body>
<div class="t"><p class="k">newlaunch.rsvp · price guide</p><h1>What a new condo costs right now</h1><p class="s">Entry price, psf, unit sizes and stock for all ${data.projects.length} launches still selling</p></div>
<div class="d"><b>Prices as at</b><span>${label}</span></div>
<div class="cs">${cards}</div>
</body></html>`;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: W, height: H } });
  await p.setContent(html); await p.screenshot({ path: path.isAbsolute(out) ? out : path.join(__dirname, out), type: "jpeg", quality: 88 });
  await b.close(); console.log("wrote", out);
})();
