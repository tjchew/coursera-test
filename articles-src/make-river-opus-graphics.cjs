// Cover, location map, schools map and launch calendar for The River Opus article.
// Usage: node articles-src/make-river-opus-graphics.cjs
// No map tiles could be fetched when this was made, so both maps are schematic: points are placed to scale
// (equirectangular, fine at this size) from published coordinates, not by hand.
//   Site: Valley Point, 491 River Valley Road (OneMap address point, via teyang-lau/HDB_Resale_Prices supermarket_coordinates.csv)
//   MRT exits: LTA MRT Station Exit dataset (LTAMRTStationExitGEOJSON)
//   Schools: teyang-lau/HDB_Resale_Prices school_coordinates_clean.csv
const { chromium } = require("playwright");
const path = require("path");
const out = f => path.join(__dirname, "img", f);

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

const locationMap = () => {
  const W = 900, H = 620, mpp = 2.0, ox = 330, oy = 140; // site at (ox, oy), 2 m per pixel
  const P = p => { const [e, n] = metres(p); return [ox + e / mpp, oy - n / mpp]; };
  const s = P(SITE);
  const ex = exits.map(([n, ll, col]) => ({ n, col, p: P(ll), d: dist(ll) }));
  const lines = ex.map(e => `<line x1="${s[0]}" y1="${s[1]}" x2="${e.p[0]}" y2="${e.p[1]}" stroke="#13294b" stroke-width="2.5" stroke-dasharray="7 6"/>`).join("");
  return { W, H, html: `<!doctype html><html><head><meta charset="utf-8"><style>${css}body{width:${W}px;height:${H}px}</style></head><body>
<svg width="${W}" height="${H}">${grid(W, H, 50)}${lines}
<circle cx="${s[0]}" cy="${s[1]}" r="${58 / mpp * 1.0}" fill="#1f6fd1" fill-opacity=".3" stroke="#13294b" stroke-width="4"/><circle cx="${s[0]}" cy="${s[1]}" r="6" fill="#13294b"/>
${ex.map(e => `<circle cx="${e.p[0]}" cy="${e.p[1]}" r="11" fill="${e.col}" stroke="#fff" stroke-width="3"/>`).join("")}
<line x1="${W - 230}" y1="${H - 40}" x2="${W - 230 + 250 / mpp}" y2="${H - 40}" stroke="#13294b" stroke-width="4"/>
<text x="${W - 230}" y="${H - 50}" font-size="13" font-weight="700" fill="#13294b">250m</text></svg>
${ex.map(e => `<div class="lab" style="left:${e.p[0] + 16}px;top:${e.p[1] - 14}px">${e.n}<small>${fmt(e.d)} in a straight line</small></div>`).join("")}
<div class="card" style="left:${s[0] - 310}px;top:${s[1] + 60}px"><b>The River Opus</b><span>Former Valley Point and Fraser Suites · 407 homes</span></div>
<div class="n">▲<br>N</div><div class="att">Schematic, to scale. Grid squares are 100m. Distances measured from Valley Point's address point. Exit locations: LTA.</div></body></html>` };
};

const schoolsMap = () => {
  const W = 860, H = 700, mpp = 5.0, ox = 470, oy = 290;
  const P = p => { const [e, n] = metres(p); return [ox + e / mpp, oy - n / mpp]; };
  const s = P(SITE), r1 = 1000 / mpp, r2 = 2000 / mpp;
  const dots = schools.map(([n, ll, col]) => ({ n, col, p: P(ll), d: dist(ll) }));
  return { W, H, html: `<!doctype html><html><head><meta charset="utf-8"><style>${css}body{width:${W}px;height:${H}px}</style></head><body>
<svg width="${W}" height="${H}">${grid(W, H, 40)}
<circle cx="${s[0]}" cy="${s[1]}" r="${r2}" fill="#1f6fd1" fill-opacity=".05" stroke="#1f6fd1" stroke-width="2.5" stroke-dasharray="8 6"/>
<circle cx="${s[0]}" cy="${s[1]}" r="${r1}" fill="#e23c78" fill-opacity=".07" stroke="#e23c78" stroke-width="3"/>
<circle cx="${s[0]}" cy="${s[1]}" r="10" fill="#13294b" stroke="#fff" stroke-width="3"/>
${dots.map(d => `<circle cx="${d.p[0]}" cy="${d.p[1]}" r="9" fill="${d.col}" stroke="#fff" stroke-width="3"/>`).join("")}
<text x="${s[0] + r1 * 0.72}" y="${s[1] - r1 * 0.72}" font-size="15" font-weight="800" fill="#e23c78" stroke="#fff" stroke-width="4" paint-order="stroke">1km</text>
<text x="${s[0] + r2 * 0.70}" y="${s[1] - r2 * 0.72 + 20}" font-size="15" font-weight="800" fill="#1f6fd1" stroke="#fff" stroke-width="4" paint-order="stroke">2km</text></svg>
<div class="lab" style="left:${s[0] - 150}px;top:${s[1] - 18}px">The River Opus</div>
${dots.map(d => `<div class="lab" style="left:${d.p[0] + 14}px;top:${d.p[1] - 14}px;color:${d.col}">${d.n}<small>${fmt(d.d)}</small></div>`).join("")}
<div class="n">▲<br>N</div><div class="att">Schematic, to scale. Grid squares are 200m. Straight-line distances from Valley Point's address point.</div></body></html>` };
};

const calendar = () => {
  const W = 1000, H = 520;
  // Three weeks, Mon 15 Feb to Sun 7 Mar 2027. 1 Mar 2027 is a Monday.
  const days = [...Array.from({ length: 14 }, (_, i) => ["Feb", 15 + i]), ...Array.from({ length: 7 }, (_, i) => ["Mar", 1 + i])];
  const kind = ([m, d]) => (m === "Feb" && d >= 20) || (m === "Mar" && d <= 2) ? "pv" : m === "Mar" && d >= 3 && d <= 5 ? "cl" : m === "Mar" && d === 6 ? "bk" : "";
  const note = ([m, d]) => m === "Feb" && d === 20 ? "Preview opens" : m === "Mar" && d === 2 ? "Last preview day" : m === "Mar" && d === 3 ? "Showflat closed" : m === "Mar" && d === 6 ? "Booking day" : "";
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
<p class="s">Not confirmed by the developer. Dates from launch listings; closure days are our estimate.</p>
<div class="g">${["MON","TUE","WED","THU","FRI","SAT","SUN"].map(d => `<div class="h">${d}</div>`).join("")}${cells}</div>
<div class="lg"><span><i style="background:#bcd7f5"></i>Preview (20 Feb to 2 Mar)</span><span><i style="background:#fff;border:2px dashed #9bb6d8"></i>Showflat closed (est.)</span><span><i style="background:#1f4fa3"></i>Booking day (Sat 6 Mar)</span></div>
<p class="src">Preview and booking dates from launch listings (Nov 2026). Subject to change.</p>
</body></html>` };
};

const cover = () => {
  const W = 1600, H = 900;
  return { W, H, html: `<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box}body{margin:0;width:${W}px;height:${H}px;font-family:Inter,"Helvetica Neue",Arial,sans-serif;color:#fff;position:relative;overflow:hidden;
background:radial-gradient(circle at 78% 40%,#2c5aa0 0%,#13294b 55%,#0a1834 100%)}
.big{position:absolute;right:60px;top:40px;font-size:470px;font-weight:900;letter-spacing:-.06em;color:rgba(255,255,255,.08);line-height:1}
.wave{position:absolute;left:0;right:0;bottom:0;height:260px}
.t{position:absolute;left:86px;top:120px;width:980px}
.k{font-size:24px;letter-spacing:.2em;font-weight:800;color:#ffcf3f;margin:0 0 22px}
h1{font-size:82px;line-height:1.02;margin:0 0 26px;font-weight:800;letter-spacing:-.03em}
.s{font-size:30px;color:#dbe6f7;margin:0;line-height:1.35}
.f{position:absolute;left:86px;bottom:70px;display:flex;gap:16px}
.f div{background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.25);border-radius:18px;padding:14px 22px}
.f b{display:block;font-size:34px}.f span{font-size:18px;color:#cfdcf2}
</style></head><body><div class="big">999</div>
<svg class="wave" viewBox="0 0 1600 260" preserveAspectRatio="none"><path d="M0,150 C300,90 500,210 800,150 C1100,90 1300,210 1600,150 L1600,260 L0,260Z" fill="rgba(120,180,255,.12)"/><path d="M0,190 C300,130 520,250 820,190 C1120,130 1320,240 1600,185 L1600,260 L0,260Z" fill="rgba(120,180,255,.16)"/></svg>
<div class="t"><p class="k">NEW LAUNCH · RIVER VALLEY · D10</p><h1>The River Opus:<br>no land bid, no discount</h1><p class="s">A 999-year launch where the price list, not a tender, sets the bar.</p></div>
<div class="f"><div><b>407</b><span>homes</span></div><div><b>999 yrs</b><span>from 1877</span></div><div><b>6 Mar 2027</b><span>booking day (expected)</span></div></div>
</body></html>` };
};

(async () => {
  for (const [n, ll] of [...exits.map(e => [e[0], e[1]]), ...schools.map(s => [s[0], s[1]])]) console.log(n, dist(ll) + "m");
  const b = await chromium.launch();
  for (const [f, g, dpr] of [["river-opus-cover.jpg", cover, 1], ["river-opus-map.jpg", locationMap, 1], ["river-opus-schools-map.jpg", schoolsMap, 1], ["river-opus-calendar.jpg", calendar, 1.5]]) {
    const { W, H, html } = g();
    const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: dpr });
    await p.setContent(html); await p.waitForTimeout(200);
    await p.screenshot({ path: out(f), type: "jpeg", quality: 86 });
    await p.close();
  }
  await b.close();
})();
