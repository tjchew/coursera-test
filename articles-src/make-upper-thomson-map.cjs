// Upper Thomson Parcel A location map: OpenStreetMap tiles (zoom 17, 5x5 stitched, centre 1.3978N 103.8181E) with approximate site, MRT and Springleaf Residence markers.
// Usage: node articles-src/make-upper-thomson-map.cjs <osm-stitched.jpg>
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const src = process.argv[2];
const crop = [250, 240, 520, 560], site = [447, 488], r = 68, mrt = [516, 496], sr = [470, 690];
(async () => {
  const b = await chromium.launch();
  const [cx, cy, W, H] = crop, s = [site[0] - cx, site[1] - cy], t = [mrt[0] - cx, mrt[1] - cy], p = [sr[0] - cx, sr[1] - cy];
  const img = "data:image/jpeg;base64," + fs.readFileSync(src).toString("base64");
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
body{margin:0;width:${W}px;height:${H}px;overflow:hidden;position:relative;font-family:Inter,Arial,sans-serif}
.bg{position:absolute;left:${-cx}px;top:${-cy}px;filter:saturate(.5) brightness(1.04)}
svg{position:absolute;inset:0}
.card{position:absolute;left:12px;top:12px;background:#0f2d5c;color:#fff;border-radius:12px;padding:10px 16px;box-shadow:0 6px 18px rgba(0,0,0,.25);white-space:nowrap}
.card b{display:block;font-size:19px}.card span{font-size:14px;color:#dbe6f7}
.lab{position:absolute;background:#fff;border-radius:8px;padding:4px 10px;font-size:15px;font-weight:800;color:#0f2d5c;box-shadow:0 2px 8px rgba(0,0,0,.2);white-space:nowrap}
.att{position:absolute;left:8px;bottom:6px;font-size:12px;color:#444;background:rgba(255,255,255,.85);padding:2px 6px;border-radius:4px}
.n{position:absolute;right:18px;top:14px;font-weight:800;font-size:15px;text-align:center;color:#0f2d5c}
</style></head><body><img class="bg" src="${img}">
<svg width="${W}" height="${H}">
<circle cx="${s[0]}" cy="${s[1]}" r="${r}" fill="#ff8a1f" fill-opacity=".42" stroke="#e23c78" stroke-width="4"/><circle cx="${s[0]}" cy="${s[1]}" r="6" fill="#e23c78"/>
<circle cx="${t[0]}" cy="${t[1]}" r="11" fill="#d42e12" stroke="#fff" stroke-width="3"/>
<circle cx="${p[0]}" cy="${p[1]}" r="9" fill="#3db8ff" stroke="#fff" stroke-width="3"/></svg>
<div class="lab" style="left:${t[0] + 16}px;top:${t[1] - 34}px">Springleaf MRT (TE4)</div>
<div class="lab" style="left:${p[0] + 16}px;top:${p[1] - 14}px">Springleaf Residence</div>
<div class="card"><b>Parcel A site</b><span>Sold Oct 2025 at S$1,062 psf ppr · about 596 homes</span></div>
<div class="n">▲<br>N</div><div class="att">Map data © OpenStreetMap contributors (ODbL). Site position approximate.</div></body></html>`;
  const pg = await b.newPage({ viewport: { width: W, height: H } });
  await pg.setContent(html); await pg.waitForTimeout(300);
  await pg.screenshot({ path: path.join(__dirname, "img", "upper-thomson-parcel-a-map.jpg"), type: "jpeg", quality: 86 });
  await b.close();
})();
