// Cover for the monthly new launch price guide, reused every month.
// Flat design in the site palette (25 Dec 2026): red field, pink and gold circles, the month in a corner badge, and each region's lowest entry psf from that month's data.
// Usage: node articles-src/make-price-guide-cover.cjs "December 2026" img/new-launch-prices-2026-12.jpg
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const [label = "November 2026", out = "img/new-launch-prices-cover.jpg"]  = process.argv.slice(2);
const data = JSON.parse(fs.readFileSync(path.join(__dirname, "data/price-guide.json"), "utf8"));
data.projects = data.projects.filter(p => p.left == null || p.left > 0); // only projects with units left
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
body{margin:0;width:${W}px;height:${H}px;font-family:Inter,"Helvetica Neue",Arial,sans-serif;color:#2a1a1d;position:relative;overflow:hidden;background:#E43D12}
.o1{position:absolute;right:-170px;top:-190px;width:760px;height:760px;border-radius:50%;background:#FFA2B6}
.o2{position:absolute;right:300px;top:470px;width:150px;height:150px;border-radius:50%;background:#EFB11D}
.t{position:absolute;left:80px;top:92px;width:1000px}
.k{font-size:24px;letter-spacing:.2em;text-transform:uppercase;color:#2a1a1d;margin:0 0 20px;font-weight:700}
h1{font-size:102px;line-height:.98;margin:0 0 26px;font-weight:800;letter-spacing:-.035em;color:#EBE9E1}
.s{font-size:28px;white-space:nowrap;color:#2a1a1d;margin:0;line-height:1.35;font-weight:500}
.d{position:absolute;right:64px;top:64px;background:#EBE9E1;color:#2a1a1d;border-radius:22px;padding:18px 30px 20px;text-align:center;box-shadow:0 12px 34px rgba(42,26,29,.25)}
.d b{display:block;font-size:20px;letter-spacing:.18em;text-transform:uppercase;color:#D6536D}
.d span{display:block;font-size:46px;font-weight:800;margin-top:2px}
.cs{position:absolute;left:80px;right:80px;bottom:64px;display:grid;grid-template-columns:repeat(4,1fr);gap:18px}
.c{background:#EBE9E1;border-radius:20px;padding:20px 24px;border-top:8px solid #EFB11D;box-shadow:0 12px 30px rgba(42,26,29,.22)}
.c:nth-child(2){border-top-color:#D6536D}.c:nth-child(3){border-top-color:#2a1a1d}.c:nth-child(4){border-top-color:#FFA2B6}
.c p{margin:0}
.r{font-size:22px;font-weight:800;letter-spacing:.08em;color:#E43D12}
.r span{font-weight:500;letter-spacing:0;color:#6f6366;font-size:19px;margin-left:10px}
.v{font-size:40px;font-weight:800;margin-top:8px!important}
.v small{font-size:20px;font-weight:500;color:#6f6366}
.n{font-size:18px;color:#6f6366;margin-top:4px!important}
</style></head><body>
<div class="o1"></div><div class="o2"></div>
<div class="t"><p class="k">newlaunch.rsvp · price guide</p><h1>What a new condo costs right now</h1><p class="s">Entry price, psf, unit sizes and stock for all ${data.projects.length} launches still selling</p></div>
<div class="d"><b>Prices as at</b><span>${label}</span></div>
<div class="cs">${cards}</div>
</body></html>`;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: W, height: H } });
  await p.setContent(html); await p.screenshot({ path: path.isAbsolute(out) ? out : path.join(__dirname, out), type: "jpeg", quality: 88 });
  await b.close(); console.log("wrote", out);
})();
