// Location map, schools map and launch calendar for the Lentor Signature article.
// Usage: node articles-src/make-lentor-signature-graphics.cjs <osm-zoom17.jpg> <osm-zoom15.jpg>
// The two inputs are OpenStreetMap screenshots (1440x731): zoom 17 centred on 1.386000, 103.834300 and
// zoom 15 centred on 1.380000, 103.836000. Points are placed with Web Mercator maths, not by hand.
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const [p17, p15] = process.argv.slice(2);
const out = f => path.join(__dirname, "img", f);

const px = (z, c, [lat, lon]) => { // lat/lon -> pixel on a 1440x731 screenshot centred on c at zoom z
  const mpp = 156543.03392 * Math.cos(c[0] * Math.PI / 180) / 2 ** z, k = 111320;
  return [720 + (lon - c[1]) * k * Math.cos(c[0] * Math.PI / 180) / mpp, 365.5 - (lat - c[0]) * k / mpp];
};
const SITE = [1.386888, 103.832664];           // centre of the Lentor Signature plot (OpenStreetMap)
const STN = [1.3848246, 103.8366201];          // Lentor MRT station (OpenStreetMap)
const MALL = [1.3857866, 103.8345904];         // Lentor Modern mall
const schools = [                              // OpenStreetMap school locations; distances are straight lines from SITE
  ["Anderson Primary", [1.3844392, 103.8414160], "about 1.0km", "#e23c78"],
  ["CHIJ St Nicholas Girls'", [1.3734491, 103.8340775], "about 1.5km", "#1f6fd1"],
  ["Mayflower Primary", [1.3766642, 103.8432421], "about 1.6km", "#1f6fd1"],
  ["Ang Mo Kio Primary", [1.3689530, 103.8393687], "about 2.1km", "#1f6fd1"],
];
const img = f => "data:image/jpeg;base64," + fs.readFileSync(f).toString("base64");
const css = `body{margin:0;position:relative;overflow:hidden;font-family:Inter,"Helvetica Neue",Arial,sans-serif;color:#13294b}
.bg{position:absolute;filter:saturate(.45) brightness(1.04)}svg{position:absolute;inset:0}
.att{position:absolute;left:8px;top:6px;font-size:12px;color:#444;background:rgba(255,255,255,.88);padding:2px 6px;border-radius:4px}
.n{position:absolute;right:18px;top:14px;font-weight:800;font-size:15px;text-align:center}
.lab{position:absolute;background:#fff;border-radius:8px;padding:4px 10px;font-size:15px;font-weight:800;box-shadow:0 2px 8px rgba(0,0,0,.2);white-space:nowrap}
.lab small{display:block;font-weight:600;font-size:12px;color:#4a5d7a}
.card{position:absolute;background:#13294b;color:#fff;border-radius:12px;padding:10px 16px;box-shadow:0 6px 18px rgba(0,0,0,.25);white-space:nowrap}
.card b{display:block;font-size:19px}.card span{font-size:14px;color:#d6e4f7}`;

const locationMap = () => {
  const c = [1.386, 103.8343], cx = 330, cy = 150, W = 900, H = 520;
  const s = px(17, c, SITE).map((v, i) => v - [cx, cy][i]), t = px(17, c, STN).map((v, i) => v - [cx, cy][i]), m = px(17, c, MALL).map((v, i) => v - [cx, cy][i]);
  return { W, H, html: `<!doctype html><html><head><meta charset="utf-8"><style>${css}body{width:${W}px;height:${H}px}.bg{left:${-cx}px;top:${-cy}px}</style></head><body>
<img class="bg" src="${img(p17)}"><svg width="${W}" height="${H}">
<path d="M${s[0] + 40},${s[1] + 30} Q${s[0] + 120},${s[1] + 90} ${m[0] - 8},${m[1] - 6}" fill="none" stroke="#13294b" stroke-width="3" stroke-dasharray="7 6"/>
<text x="${(s[0] + m[0]) / 2 - 10}" y="${(s[1] + m[1]) / 2 + 70}" font-size="16" font-weight="800" fill="#13294b" stroke="#fff" stroke-width="4" paint-order="stroke">about 250m to the mall and MRT</text>
<circle cx="${s[0]}" cy="${s[1]}" r="62" fill="#1f6fd1" fill-opacity=".35" stroke="#13294b" stroke-width="4"/><circle cx="${s[0]}" cy="${s[1]}" r="6" fill="#13294b"/>
<line x1="140" y1="${H - 90}" x2="${s[0] - 20}" y2="${s[1] + 58}" stroke="#13294b" stroke-width="2"/>
<circle cx="${m[0]}" cy="${m[1]}" r="9" fill="#ffb21f" stroke="#fff" stroke-width="3"/>
<circle cx="${t[0]}" cy="${t[1]}" r="11" fill="#d42e12" stroke="#fff" stroke-width="3"/></svg>
<div class="lab" style="left:${t[0] + 16}px;top:${t[1] - 14}px">Lentor MRT (TE5)<small>Thomson-East Coast Line</small></div>
<div class="lab" style="left:${m[0] + 14}px;top:${m[1] - 40}px">Lentor Modern mall<small>MRT link below</small></div>
<div class="card" style="left:20px;top:${H - 90}px"><b>Lentor Signature</b><span>553 homes · land S$1,278 psf ppr</span></div>
<div class="n">▲<br>N</div><div class="att">Map data © OpenStreetMap contributors (ODbL). Site position approximate.</div></body></html>` };
};

const schoolsMap = () => {
  const c = [1.38, 103.836], cx = 300, cy = 0, W = 840, H = 731, mpp = 156543.03392 * Math.cos(c[0] * Math.PI / 180) / 2 ** 15;
  const s = px(15, c, SITE).map((v, i) => v - [cx, cy][i]), r1 = 1000 / mpp, r2 = 2000 / mpp;
  const dots = schools.map(([n, ll, d, col]) => { const p = px(15, c, ll).map((v, i) => v - [cx, cy][i]); return { n, p, d, col }; });
  return { W, H, html: `<!doctype html><html><head><meta charset="utf-8"><style>${css}body{width:${W}px;height:${H}px}.bg{left:${-cx}px;top:${-cy}px}</style></head><body>
<img class="bg" src="${img(p15)}"><svg width="${W}" height="${H}">
<circle cx="${s[0]}" cy="${s[1]}" r="${r2}" fill="#1f6fd1" fill-opacity=".05" stroke="#1f6fd1" stroke-width="2.5" stroke-dasharray="8 6"/>
<circle cx="${s[0]}" cy="${s[1]}" r="${r1}" fill="#e23c78" fill-opacity=".07" stroke="#e23c78" stroke-width="3"/>
<circle cx="${s[0]}" cy="${s[1]}" r="10" fill="#13294b" stroke="#fff" stroke-width="3"/>
${dots.map(d => `<circle cx="${d.p[0]}" cy="${d.p[1]}" r="9" fill="${d.col}" stroke="#fff" stroke-width="3"/>`).join("")}
<text x="${s[0] + r1 * 0.72}" y="${s[1] - r1 * 0.72}" font-size="15" font-weight="800" fill="#e23c78" stroke="#fff" stroke-width="4" paint-order="stroke">1km</text>
<text x="${s[0] - r2 * 0.70}" y="${s[1] - r2 * 0.72 + 20}" font-size="15" font-weight="800" fill="#1f6fd1" stroke="#fff" stroke-width="4" paint-order="stroke">2km</text></svg>
<div class="lab" style="left:${s[0] - 170}px;top:${s[1] - 18}px">Lentor Signature</div>
${dots.map(d => `<div class="lab" style="left:${d.p[0] + 14}px;top:${d.p[1] - 14}px;color:${d.col}">${d.n}<small>${d.d}</small></div>`).join("")}
<div class="n">▲<br>N</div><div class="att">Map data © OpenStreetMap contributors (ODbL). Straight-line distances from the centre of the site.</div></body></html>` };
};

const calendar = () => {
  const W = 1000, H = 560;
  // February 2027 starts on a Monday. Columns Mon..Sun.
  const day = d => d >= 13 && d <= 23 ? "pv" : d >= 24 && d <= 26 ? "cl" : d === 27 ? "bk" : "";
  const cells = Array.from({ length: 28 }, (_, i) => i + 1).map(d => `<div class="c ${day(d)}"><b>${d}</b>${d === 13 ? "<span>Preview opens</span>" : d === 23 ? "<span>Last preview day</span>" : d === 24 ? "<span>Showflat closed</span>" : d === 27 ? "<span>Booking day</span>" : ""}</div>`).join("");
  return { W, H, html: `<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box}body{margin:0;width:${W}px;height:${H}px;background:#e6f0fb;font-family:Inter,"Helvetica Neue",Arial,sans-serif;color:#13294b;padding:30px 40px}
h1{margin:0;font-size:32px;font-weight:800}p.s{margin:6px 0 18px;font-size:17px;color:#4a5d7a}
.g{display:grid;grid-template-columns:repeat(7,1fr);gap:8px;background:#fff;border-radius:20px;padding:16px;box-shadow:0 4px 18px rgba(30,70,130,.08)}
.h{font-size:13px;font-weight:800;color:#6a7d99;text-align:center;letter-spacing:.06em}
.c{height:66px;border-radius:12px;background:#f3f7fc;padding:6px 9px;font-size:12px;line-height:1.15}.c b{display:block;font-size:19px;margin-bottom:2px}
.pv{background:#bcd7f5}.cl{background:#fff;border:2px dashed #9bb6d8;color:#6a7d99}.bk{background:#1f4fa3;color:#fff}
.lg{display:flex;gap:22px;margin-top:16px;font-size:15px;align-items:center}.lg i{display:inline-block;width:22px;height:16px;border-radius:5px;margin-right:8px;vertical-align:-2px}
.src{margin-top:12px;font-size:13px;color:#4a5d7a}
</style></head><body><h1>Lentor Signature: likely launch dates, February 2027</h1>
<p class="s">Our estimate. The developer has not confirmed any date, and the launch may move to March.</p>
<div class="g">${["MON","TUE","WED","THU","FRI","SAT","SUN"].map(d => `<div class="h">${d}</div>`).join("")}${cells}</div>
<div class="lg"><span><i style="background:#bcd7f5"></i>Preview (est. 13 to 23 Feb)</span><span><i style="background:#fff;border:2px dashed #9bb6d8"></i>Showflat closed (est.)</span><span><i style="background:#1f4fa3"></i>Booking day (one listing shows Sat 27 Feb)</span></div>
<p class="src">Booking date from a mortgage portal's launch listing (27 Nov 2026). Preview and closure days are our estimate from the usual launch pattern. Subject to change.</p>
</body></html>` };
};

(async () => {
  const b = await chromium.launch();
  for (const [f, g] of [["lentor-signature-map.jpg", locationMap], ["lentor-signature-schools-map.jpg", schoolsMap], ["lentor-signature-calendar.jpg", calendar]]) {
    const { W, H, html } = g();
    const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: f.includes("calendar") ? 1.5 : 1 });
    await p.setContent(html); await p.waitForTimeout(300);
    await p.screenshot({ path: out(f), type: "jpeg", quality: 86 });
  }
  await b.close();
})();
