// Location maps for the 1H2027 GLS article: OpenStreetMap screenshots (zoom 17) with a site marker and MRT link drawn on top.
// Usage: node articles-src/make-gls-maps.cjs <puntong.jpg> <bedok.jpg>
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const [pPuntong, pBedok] = process.argv.slice(2);
const maps = [
  { src: pPuntong, out: "gls-lorong-puntong-map.jpg", crop: [380, 60, 940, 600], site: [672, 455], r: 30, mrt: [889, 238],
    title: "Lorong Puntong / Sin Ming Avenue", sub: "Sold Sep 2026 at S$1,612 psf ppr · about 140 homes", mrtName: "Bright Hill MRT (TE7)", dist: "about 350m", card: [700, 628] },
  { src: pBedok, out: "gls-new-upper-changi-map.jpg", crop: [360, 60, 940, 640], site: [565, 570], r: 62, mrt: [900, 425],
    title: "New Upper Changi Road", sub: "Sold Sep 2026 at S$1,537 psf ppr · about 1,010 homes", mrtName: "Bedok MRT (EW5)", dist: "about 400m", card: [925, 660] },
];
(async () => {
  const b = await chromium.launch();
  for (const m of maps) {
    const [cx, cy, W, H] = m.crop, s = [m.site[0] - cx, m.site[1] - cy], t = [m.mrt[0] - cx, m.mrt[1] - cy], c = [m.card[0] - cx, m.card[1] - cy];
    const img = "data:image/jpeg;base64," + fs.readFileSync(m.src).toString("base64");
    const html = `<!doctype html><html><head><meta charset="utf-8"><style>
body{margin:0;width:${W}px;height:${H}px;overflow:hidden;position:relative;font-family:Inter,Arial,sans-serif}
.bg{position:absolute;left:${-cx}px;top:${-cy}px;filter:saturate(.45) brightness(1.04)}
svg{position:absolute;inset:0}
.card{position:absolute;left:${c[0]}px;top:${c[1]}px;transform:translate(-10%,-100%);background:#1d1530;color:#fff;border-radius:12px;padding:10px 16px;box-shadow:0 6px 18px rgba(0,0,0,.25)}
.card{white-space:nowrap}.card b{display:block;font-size:19px}.card span{font-size:14px;color:#e6dff7}
.mrt{position:absolute;left:${t[0] + 16}px;top:${t[1] - 14}px;background:#fff;border-radius:8px;padding:4px 10px;font-size:15px;font-weight:800;color:#1d1530;box-shadow:0 2px 8px rgba(0,0,0,.2)}
.att{position:absolute;left:8px;top:6px;font-size:12px;color:#444;background:rgba(255,255,255,.85);padding:2px 6px;border-radius:4px}
.n{position:absolute;right:18px;top:14px;font-weight:800;font-size:15px;text-align:center;color:#1d1530}
</style></head><body><img class="bg" src="${img}">
<svg width="${W}" height="${H}"><line x1="${s[0]}" y1="${s[1]}" x2="${t[0]}" y2="${t[1]}" stroke="#1d1530" stroke-width="3" stroke-dasharray="7 6"/>
<text x="${(s[0] + t[0]) / 2 + 10}" y="${(s[1] + t[1]) / 2 - 8}" font-size="16" font-weight="800" fill="#1d1530" stroke="#fff" stroke-width="4" paint-order="stroke">${m.dist}</text>
<circle cx="${s[0]}" cy="${s[1]}" r="${m.r}" fill="#ff8a1f" fill-opacity=".45" stroke="#e23c78" stroke-width="4"/><circle cx="${s[0]}" cy="${s[1]}" r="6" fill="#e23c78"/>
<circle cx="${t[0]}" cy="${t[1]}" r="11" fill="#d42e12" stroke="#fff" stroke-width="3"/>
<line x1="${c[0] + 30}" y1="${c[1]}" x2="${s[0]}" y2="${s[1] + m.r - 4}" stroke="#1d1530" stroke-width="2"/></svg>
<div class="mrt">${m.mrtName}</div><div class="card"><b>${m.title}</b><span>${m.sub}</span></div>
<div class="n">▲<br>N</div><div class="att">Map data © OpenStreetMap contributors (ODbL). Site position approximate.</div></body></html>`;
    const p = await b.newPage({ viewport: { width: W, height: H } });
    await p.setContent(html); await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(__dirname, "img", m.out), type: "jpeg", quality: 86 });
  }
  await b.close();
})();
