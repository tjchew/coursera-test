// Dorset Gardens location map: OpenStreetMap screenshot (zoom 17, centre 1.3135N 103.8525E) with a site marker, MRT link and Piccadilly Grand.
// Usage: node articles-src/make-dorset-map.cjs <osm-screenshot.jpg>
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const src = process.argv[2];
const crop = [520, 100, 560, 480], site = [775, 238], r = 50, mrt = [787, 452], pg = [722, 520];
(async () => {
  const b = await chromium.launch();
  const [cx, cy, W, H] = crop, s = [site[0] - cx, site[1] - cy], t = [mrt[0] - cx, mrt[1] - cy], p = [pg[0] - cx, pg[1] - cy];
  const img = "data:image/jpeg;base64," + fs.readFileSync(src).toString("base64");
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
body{margin:0;width:${W}px;height:${H}px;overflow:hidden;position:relative;font-family:Inter,Arial,sans-serif}
.bg{position:absolute;left:${-cx}px;top:${-cy}px;filter:saturate(.45) brightness(1.04)}
svg{position:absolute;inset:0}
.card{position:absolute;left:12px;top:12px;background:#1d1530;color:#fff;border-radius:12px;padding:10px 16px;box-shadow:0 6px 18px rgba(0,0,0,.25);white-space:nowrap}
.card b{display:block;font-size:19px}.card span{font-size:14px;color:#e6dff7}
.lab{position:absolute;background:#fff;border-radius:8px;padding:4px 10px;font-size:15px;font-weight:800;color:#1d1530;box-shadow:0 2px 8px rgba(0,0,0,.2);white-space:nowrap}
.att{position:absolute;left:8px;bottom:6px;font-size:12px;color:#444;background:rgba(255,255,255,.85);padding:2px 6px;border-radius:4px}
.n{position:absolute;right:18px;top:14px;font-weight:800;font-size:15px;text-align:center;color:#1d1530}
</style></head><body><img class="bg" src="${img}">
<svg width="${W}" height="${H}"><line x1="${s[0]}" y1="${s[1]}" x2="${t[0]}" y2="${t[1]}" stroke="#1d1530" stroke-width="3" stroke-dasharray="7 6"/>
<text x="${s[0] + 14}" y="${(s[1] + t[1]) / 2 + 40}" font-size="16" font-weight="800" fill="#1d1530" stroke="#fff" stroke-width="4" paint-order="stroke">about 250m</text>
<circle cx="${s[0]}" cy="${s[1]}" r="${r}" fill="#ff8a1f" fill-opacity=".45" stroke="#e23c78" stroke-width="4"/><circle cx="${s[0]}" cy="${s[1]}" r="6" fill="#e23c78"/>
<circle cx="${t[0]}" cy="${t[1]}" r="11" fill="#d42e12" stroke="#fff" stroke-width="3"/>
<circle cx="${p[0]}" cy="${p[1]}" r="9" fill="#3db8ff" stroke="#fff" stroke-width="3"/></svg>
<div class="lab" style="left:${t[0] + 18}px;top:${t[1] - 16}px">Farrer Park MRT (NE8)</div>
<div class="lab" style="left:${p[0] + 16}px;top:${p[1] - 14}px">Piccadilly Grand</div>
<div class="card"><b>Dorset Road site</b><span>Sold Oct 2025 at S$1,338 psf ppr · about 428 homes</span></div>
<div class="n">▲<br>N</div><div class="att">Map data © OpenStreetMap contributors (ODbL). Site position approximate.</div></body></html>`;
  const pg2 = await b.newPage({ viewport: { width: W, height: H } });
  await pg2.setContent(html); await pg2.waitForTimeout(300);
  await pg2.screenshot({ path: path.join(__dirname, "img", "dorset-gardens-land-map.jpg"), type: "jpeg", quality: 86 });
  await b.close();
})();
