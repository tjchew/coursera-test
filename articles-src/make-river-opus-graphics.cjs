// Cover, location map, schools map and launch calendar for The River Opus article.
// Usage: node articles-src/make-river-opus-graphics.cjs <osm17.jpg> <osm15.jpg> <cover-photo.jpg>
// osm17: OpenStreetMap tiles, zoom 17, 1200x800, centred on 1.2903, 103.8300.
// osm15: OpenStreetMap tiles, zoom 15, 1100x900, centred on 1.2900, 103.8271.
// cover-photo: "Singapore River at Robertson Quay - 2022-08-14" (Wzhkevin, CC BY-SA 4.0, Wikimedia Commons).
// Points are placed with Web Mercator maths from published coordinates, not by hand.
//   Site: Valley Point, 491 River Valley Road (OneMap address point, via teyang-lau/HDB_Resale_Prices supermarket_coordinates.csv)
//   MRT exits: LTA MRT Station Exit dataset (LTAMRTStationExitGEOJSON)
//   Schools: teyang-lau/HDB_Resale_Prices school_coordinates_clean.csv
const { chromium } = require("playwright");
const path = require("path");
const out = f => path.join(__dirname, "img", f);
const fs = require("fs");
const [P17, P15, PCOVER] = process.argv.slice(2);
const img = f => "data:image/jpeg;base64," + fs.readFileSync(f).toString("base64");
const merc = (z, c, W, H) => { const n = 2 ** z, X = lo => (lo + 180) / 360 * n * 256, Y = la => (1 - Math.log(Math.tan(la * Math.PI / 180) + 1 / Math.cos(la * Math.PI / 180)) / Math.PI) / 2 * n * 256; return ([la, lo]) => [X(lo) - X(c[1]) + W / 2, Y(la) - Y(c[0]) + H / 2]; };
const SITE_POLY = [[1.29371, 103.827317], [1.292809, 103.827921], [1.292676, 103.826935], [1.292571, 103.826161], [1.292861, 103.826216]]; // OpenStreetMap landuse outline of the Valley Point site

const SITE = [1.293036, 103.827125];
const R = 6371000, K = Math.PI / 180, COS = Math.cos(SITE[0] * K);
const metres = ([la, lo]) => [(lo - SITE[1]) * K * R * COS, (la - SITE[0]) * K * R]; // east, north
const dist = p => Math.round(Math.hypot(...metres(p)));

const exits = [
  ["Great World MRT, Exit 2", [1.2928695, 103.8326271], "#a0522d"],
  ["Havelock MRT, Exit 3", [1.2888436, 103.8333695], "#a0522d"],
  ["Tiong Bahru MRT, Exit B", [1.2863619, 103.8274964], "#1a9a4a"],
];
const schools = [
  ["Alexandra Primary", [1.291299, 103.823941], "#e23c78"],
  ["Zhangde Primary", [1.284498, 103.826149], "#e23c78"],
  ["River Valley Primary", [1.294183, 103.836019], "#e0a21b"],
  ["Gan Eng Seng Primary", [1.285955, 103.815228], "#1f6fd1"],
];
const fmt = m => m >= 995 ? `about ${(m / 1000).toFixed(1)}km` : `about ${Math.round(m / 10) * 10}m`;

const css = `*{box-sizing:border-box}body{margin:0;position:relative;overflow:hidden;font-family:Inter,"Helvetica Neue",Arial,sans-serif;color:#13294b;background:#eef4fb}
svg{position:absolute;inset:0}.n{position:absolute;right:20px;top:16px;font-weight:800;font-size:15px;text-align:center}
.lab{position:absolute;background:#fff;border-radius:8px;padding:4px 10px;font-size:15px;font-weight:800;box-shadow:0 2px 8px rgba(0,0,0,.18);white-space:nowrap}
.lab small{display:block;font-weight:600;font-size:12px;color:#4a5d7a}
.card{position:absolute;background:#13294b;color:#fff;border-radius:12px;padding:10px 16px;box-shadow:0 6px 18px rgba(0,0,0,.25);white-space:nowrap}
.card b{display:block;font-size:19px}.card span{font-size:14px;color:#d6e4f7}
.att{position:absolute;left:10px;bottom:8px;font-size:12px;color:#4a5d7a;background:rgba(255,255,255,.9);padding:3px 8px;border-radius:4px}`;

const grid = (W, H, step) => {
  let g = "";
  for (let x = 0; x <= W; x += step) g += `<line x1="${x}" y1="0" x2="${x}" y2="${H}" stroke="#d9e5f3" stroke-width="1"/>`;
  for (let y = 0; y <= H; y += step) g += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="#d9e5f3" stroke-width="1"/>`;
  return g;
};

const KIM_SENG_PARK = [1.2925, 103.8335]; // where Alexandra Canal meets the Singapore River, by Kim Seng Bridge (read off the OSM base, approximate)

const locationMap = () => {
  const W = 1200, H = 800, c = [1.2903, 103.83], P = merc(17, c, W, H);
  const s = P(SITE), poly = SITE_POLY.map(P).map(p => p.join(",")).join(" ");
  const ex = exits.map(([n, ll, col]) => ({ n, col, p: P(ll), d: dist(ll) })), k = P(KIM_SENG_PARK);
  const off = [[18, -46], [18, -14], [18, -62]];
  return { W, H, html: `<!doctype html><html><head><meta charset="utf-8"><style>${css}body{width:${W}px;height:${H}px}.bg{position:absolute;left:0;top:0;filter:saturate(.45) brightness(1.04)}</style></head><body>
<img class="bg" src="${img(P17)}"><svg width="${W}" height="${H}">
${ex.map(e => `<line x1="${s[0]}" y1="${s[1]}" x2="${e.p[0]}" y2="${e.p[1]}" stroke="#13294b" stroke-width="3" stroke-dasharray="8 6"/>`).join("")}
<polygon points="${poly}" fill="#1f6fd1" fill-opacity=".38" stroke="#13294b" stroke-width="4"/>
${ex.map(e => `<circle cx="${e.p[0]}" cy="${e.p[1]}" r="12" fill="${e.col}" stroke="#fff" stroke-width="3"/>`).join("")}
<circle cx="${k[0]}" cy="${k[1]}" r="9" fill="#0f8fa8" stroke="#fff" stroke-width="3"/></svg>
${ex.map((e, i) => `<div class="lab" style="left:${e.p[0] + off[i][0]}px;top:${e.p[1] + off[i][1]}px">${e.n}<small>${fmt(e.d)} in a straight line</small></div>`).join("")}
<div class="lab" style="left:${k[0] + 16}px;top:${k[1] + 4}px;color:#0f6f84">Singapore River<small>Alexandra Canal joins it at Kim Seng Park</small></div>
<div class="card" style="left:${s[0] - 290}px;top:${s[1] + 60}px"><b>The River Opus</b><span>Former Valley Point and Fraser Suites · 407 homes</span></div>
<div class="n">▲<br>N</div><div class="att">Map data © OpenStreetMap contributors (ODbL). MRT exits: LTA. Distances from Valley Point's address point. Site outline approximate.</div></body></html>` };
};

const schoolsMap = () => {
  const W = 1100, H = 900, c = [1.29, 103.8271], P = merc(15, c, W, H), mpp = 156543.03392 * Math.cos(c[0] * Math.PI / 180) / 2 ** 15;
  const s = P(SITE), r1 = 1000 / mpp, r2 = 2000 / mpp;
  const dots = schools.map(([n, ll, col]) => ({ n, col, p: P(ll), d: dist(ll) }));
  return { W, H, html: `<!doctype html><html><head><meta charset="utf-8"><style>${css}body{width:${W}px;height:${H}px}.bg{position:absolute;left:0;top:0;filter:saturate(.45) brightness(1.04)}</style></head><body>
<img class="bg" src="${img(P15)}"><svg width="${W}" height="${H}">
<circle cx="${s[0]}" cy="${s[1]}" r="${r2}" fill="#1f6fd1" fill-opacity=".05" stroke="#1f6fd1" stroke-width="2.5" stroke-dasharray="8 6"/>
<circle cx="${s[0]}" cy="${s[1]}" r="${r1}" fill="#e23c78" fill-opacity=".07" stroke="#e23c78" stroke-width="3"/>
<circle cx="${s[0]}" cy="${s[1]}" r="11" fill="#13294b" stroke="#fff" stroke-width="3"/>
${dots.map(d => `<circle cx="${d.p[0]}" cy="${d.p[1]}" r="10" fill="${d.col}" stroke="#fff" stroke-width="3"/>`).join("")}
<text x="${s[0] + r1 * 0.72}" y="${s[1] - r1 * 0.72}" font-size="16" font-weight="800" fill="#e23c78" stroke="#fff" stroke-width="4" paint-order="stroke">1km</text>
<text x="${s[0] + r2 * 0.70}" y="${s[1] - r2 * 0.72 + 20}" font-size="16" font-weight="800" fill="#1f6fd1" stroke="#fff" stroke-width="4" paint-order="stroke">2km</text></svg>
<div class="lab" style="left:${s[0] - 165}px;top:${s[1] - 50}px">The River Opus</div>
${dots.map(d => `<div class="lab" style="left:${d.p[0] + 14}px;top:${d.p[1] - 14}px;color:${d.col}">${d.n}<small>${fmt(d.d)}</small></div>`).join("")}
<div class="n">▲<br>N</div><div class="att">Map data © OpenStreetMap contributors (ODbL). Straight-line distances from Valley Point's address point.</div></body></html>` };
};

const calendar = () => {
  const W = 1000, H = 520;
  // Three weeks, Mon 15 Feb to Sun 7 Mar 2027. 1 Mar 2027 is a Monday.
  const days = [...Array.from({ length: 14 }, (_, i) => ["Feb", 15 + i]), ...Array.from({ length: 7 }, (_, i) => ["Mar", 1 + i])];
  const kind = ([m, d]) => (m === "Feb" && d >= 19) || (m === "Mar" && d <= 2) ? "pv" : m === "Mar" && d >= 3 && d <= 5 ? "cl" : m === "Mar" && d === 6 ? "bk" : "";
  const note = ([m, d]) => m === "Feb" && d === 19 ? "Preview opens" : m === "Mar" && d === 2 ? "Last preview day" : m === "Mar" && d === 3 ? "Showflat closed" : m === "Mar" && d === 6 ? "Booking day" : "";
  const cells = days.map(x => `<div class="c ${kind(x)}"><b>${x[1]}${x[1] === 15 || (x[0] === "Mar" && x[1] === 1) ? ` <em>${x[0]}</em>` : ""}</b>${note(x) ? `<span>${note(x)}</span>` : ""}</div>`).join("");
  return { W, H, html: `<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box}body{margin:0;width:${W}px;height:${H}px;background:#e6f0fb;font-family:Inter,"Helvetica Neue",Arial,sans-serif;color:#13294b;padding:30px 40px}
h1{margin:0;font-size:32px;font-weight:800}p.s{margin:6px 0 18px;font-size:17px;color:#4a5d7a}
.g{display:grid;grid-template-columns:repeat(7,1fr);gap:8px;background:#fff;border-radius:20px;padding:16px;box-shadow:0 4px 18px rgba(30,70,130,.08)}
.h{font-size:13px;font-weight:800;color:#6a7d99;text-align:center;letter-spacing:.06em}
.c{height:78px;border-radius:12px;background:#f3f7fc;padding:6px 9px;font-size:12px;line-height:1.15}.c b{display:block;font-size:19px;margin-bottom:2px}.c em{font-style:normal;font-size:13px}
.pv{background:#bcd7f5}.cl{background:#fff;border:2px dashed #9bb6d8;color:#6a7d99}.bk{background:#1f4fa3;color:#fff}
.lg{display:flex;gap:22px;margin-top:16px;font-size:15px;align-items:center}.lg i{display:inline-block;width:22px;height:16px;border-radius:5px;margin-right:8px;vertical-align:-2px}
.src{margin-top:12px;font-size:13px;color:#4a5d7a}
</style></head><body><h1>The River Opus: likely launch dates, Feb to Mar 2027</h1>
<p class="s">Target preview date from the developer's preliminary information. Booking date from launch listings.</p>
<div class="g">${["MON","TUE","WED","THU","FRI","SAT","SUN"].map(d => `<div class="h">${d}</div>`).join("")}${cells}</div>
<div class="lg"><span><i style="background:#bcd7f5"></i>Preview (19 Feb to 2 Mar)</span><span><i style="background:#fff;border:2px dashed #9bb6d8"></i>Showflat closed (est.)</span><span><i style="background:#1f4fa3"></i>Booking day (Sat 6 Mar)</span></div>
<p class="src">Closure days and the end of the preview are our estimate from the usual launch pattern. Subject to change.</p>
</body></html>` };
};

const cover = () => {
  const W = 1600, H = 900;
  return { W, H, html: `<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box}body{margin:0;width:${W}px;height:${H}px;font-family:Inter,"Helvetica Neue",Arial,sans-serif;color:#fff;position:relative;overflow:hidden;
background:linear-gradient(90deg,rgba(10,24,52,.92) 0%,rgba(10,24,52,.72) 38%,rgba(10,24,52,.1) 66%,rgba(10,24,52,0) 100%),
linear-gradient(0deg,rgba(10,24,52,.7) 0%,rgba(10,24,52,0) 32%),url(${img(PCOVER)}) center/cover no-repeat,#0a1834}
.t{position:absolute;left:86px;top:120px;width:900px}
.k{font-size:24px;letter-spacing:.2em;font-weight:800;color:#ffcf3f;margin:0 0 22px}
h1{font-size:80px;line-height:1.02;margin:0 0 26px;font-weight:800;letter-spacing:-.03em;text-shadow:0 4px 30px rgba(0,0,0,.35)}
.s{font-size:30px;color:#dbe6f7;margin:0;line-height:1.35}
.f{position:absolute;left:86px;bottom:70px;display:flex;gap:16px}
.f div{background:rgba(10,24,52,.45);border:1px solid rgba(255,255,255,.3);border-radius:18px;padding:14px 22px}
.f b{display:block;font-size:34px}.f span{font-size:18px;color:#cfdcf2}
</style></head><body>
<div class="t"><p class="k">NEW LAUNCH · RIVER VALLEY · D10</p><h1>The River Opus:<br>no land bid,<br>no discount</h1><p class="s">999 years near the river. The neighbours set the price.</p></div>
<div class="f"><div><b>407</b><span>homes</span></div><div><b>999 yrs</b><span>from 1877</span></div><div><b>19 Feb 2027</b><span>target preview</span></div></div>
</body></html>` };
};

(async () => {
  for (const [n, ll] of [...exits.map(e => [e[0], e[1]]), ...schools.map(s => [s[0], s[1]]), ["Kim Seng Park", KIM_SENG_PARK]]) console.log(n, dist(ll) + "m");
  const b = await chromium.launch();
  for (const [f, g, dpr] of [["river-opus-cover.jpg", cover, 1], ["river-opus-map.jpg", locationMap, 1], ["river-opus-schools-map.jpg", schoolsMap, 1], ["river-opus-calendar.jpg", calendar, 1.5]]) {
    const { W, H, html } = g();
    const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: dpr });
    await p.setContent(html); await p.waitForTimeout(300);
    await p.screenshot({ path: out(f), type: "jpeg", quality: 86 });
    await p.close();
  }
  await b.close();
})();
