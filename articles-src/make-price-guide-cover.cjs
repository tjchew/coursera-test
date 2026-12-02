// Cover for the monthly new launch price guide. Reused every month: the skyline is drawn from
// that month's data and the date badge sits in the top-right corner.
// Usage: node articles-src/make-price-guide-cover.cjs "November 2026" img/new-launch-prices-2026-11.jpg
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const [label = "November 2026", out = "img/new-launch-prices-cover.jpg", bg] = process.argv.slice(2);
// Optional 3rd arg: a background photo (e.g. img/cover-bg-construction.jpg). With it the skyline is drawn as a slim strip.
const bgUrl = bg ? "data:image/jpeg;base64," + fs.readFileSync(path.join(__dirname, bg)).toString("base64") : null;
const data = JSON.parse(fs.readFileSync(path.join(__dirname, "data/price-guide.json"), "utf8"));
const col = { OCR: "#2fb27a", RCR: "#f2a93b", CCR: "#e4577a", EC: "#5b8def" };
const ps = data.projects.filter(p => p.fromPsf).sort((a, b) => a.fromPsf - b.fromPsf);
const max = Math.max(...ps.map(p => p.fromPsf));
const W = 1600, H = 900, baseY = 860, top = bgUrl ? 720 : 500, bw = (W - 120) / ps.length;
const bars = ps.map((p, i) => {
  const h = (p.fromPsf / max) * (baseY - top), x = 60 + i * bw, y = baseY - h;
  const win = [];
  for (let wy = y + 14; wy < baseY - 12; wy += 22) win.push(`<rect x="${x + bw * 0.3}" y="${wy}" width="${bw * 0.4}" height="8" rx="1.5" fill="#fff" opacity="${(i * 7 + wy) % 5 ? 0.12 : 0.45}"/>`);
  return `<rect x="${x + 2}" y="${y}" width="${bw - 4}" height="${h}" rx="3" fill="${col[p.region]}" opacity=".9"/>${win.join("")}`;
}).join("");
const legend = ["OCR", "RCR", "CCR", "EC"].map(r => `<span><i style="background:${col[r]}"></i>${r}</span>`).join("");
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
body{margin:0;${bgUrl ? `background:linear-gradient(90deg,rgba(18,12,31,.92) 0%,rgba(18,12,31,.75) 45%,rgba(18,12,31,.15) 80%),linear-gradient(0deg,rgba(18,12,31,.85) 0%,rgba(18,12,31,0) 35%),url(${bgUrl}) center/cover !important;` : ""}width:${W}px;height:${H}px;font-family:"Helvetica Neue",Arial,sans-serif;background:radial-gradient(ellipse at 20% 0%,#3a2a63 0%,#1d1530 55%,#120c1f 100%);color:#fff;position:relative;overflow:hidden}
svg{position:absolute;left:0;top:0}
.t{position:absolute;left:80px;top:96px;width:1400px}
.k{font-size:26px;letter-spacing:.18em;text-transform:uppercase;color:#c9b8f0;margin:0 0 18px}
h1{max-width:1000px;font-size:96px;line-height:1.02;margin:0 0 22px;font-weight:800;letter-spacing:-.02em}
.s{font-size:30px;color:#ded6f2;margin:0;max-width:1200px;white-space:nowrap;line-height:1.3}
.d{position:absolute;right:70px;top:70px;background:#fff;color:#1d1530;border-radius:20px;padding:20px 30px;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.35)}
.d b{display:block;font-size:22px;letter-spacing:.16em;text-transform:uppercase;color:#7a56d6}
.d span{display:block;font-size:46px;font-weight:800;margin-top:4px}
.l{position:absolute;left:80px;top:420px;display:flex;gap:26px;font-size:24px;color:#ded6f2}
.l i{display:inline-block;width:18px;height:18px;border-radius:4px;margin-right:9px;vertical-align:-2px}
</style></head><body>
<svg width="${W}" height="${H}"><line x1="40" y1="${baseY}" x2="${W - 40}" y2="${baseY}" stroke="#fff" stroke-opacity=".3" stroke-width="2"/>${bars}</svg>
<div class="t"><p class="k">newlaunch.rsvp · price guide</p><h1>What a new condo costs right now</h1><p class="s">Entry price, psf, unit sizes and stock for all ${data.projects.length} launches still selling</p></div>
<div class="d"><b>Prices as at</b><span>${label}</span></div>
<div class="l">${legend}<span style="opacity:.75">· each block is one project, by entry psf</span></div>
</body></html>`;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: W, height: H } });
  await p.setContent(html); await p.screenshot({ path: path.isAbsolute(out) ? out : path.join(__dirname, out), type: "jpeg", quality: 88 });
  await b.close(); console.log("wrote", out);
})();
