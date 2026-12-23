// Dover Drive article graphics: location map, cover and key-dates calendar.
// Usage: node articles-src/make-dover-drive-graphics.cjs <osm-z17-stitched.jpg> <osm-z16-stitched.jpg>
// z17 = 4x4 OSM tiles centred 1.2990N 103.7835E (origin tile 103320/65061); z16 = 4x4 tiles centred 1.2998N 103.7875E.
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const out = f => path.join(__dirname, "img", f);
const b64 = f => "data:image/jpeg;base64," + fs.readFileSync(f).toString("base64");
const map17 = b64(process.argv[2]), map16 = b64(process.argv[3]);

const map = () => {
  const crop = [300, 250, 724, 520], site = [640, 500], r = 62, mrt = [996, 440], fms = [824, 346];
  const [cx, cy, W, H] = crop, rel = p => [p[0] - cx, p[1] - cy];
  const s = rel(site), t = rel(mrt), f = rel(fms);
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
body{margin:0;width:${W}px;height:${H}px;overflow:hidden;position:relative;font-family:Inter,Arial,sans-serif}
.bg{position:absolute;left:${-cx}px;top:${-cy}px;filter:saturate(.5) brightness(1.04)}
svg{position:absolute;inset:0}
.card{position:absolute;left:12px;top:12px;background:#0f2d5c;color:#fff;border-radius:12px;padding:10px 16px;box-shadow:0 6px 18px rgba(0,0,0,.25);white-space:nowrap}
.card b{display:block;font-size:19px}.card span{font-size:14px;color:#dbe6f7}
.lab{position:absolute;background:#fff;border-radius:8px;padding:4px 10px;font-size:15px;font-weight:800;color:#0f2d5c;box-shadow:0 2px 8px rgba(0,0,0,.2);white-space:nowrap}
.att{position:absolute;left:8px;bottom:6px;font-size:12px;color:#444;background:rgba(255,255,255,.85);padding:2px 6px;border-radius:4px}
.n{position:absolute;right:18px;top:14px;font-weight:800;font-size:15px;text-align:center;color:#0f2d5c}
</style></head><body><img class="bg" src="${map17}">
<svg width="${W}" height="${H}">
<line x1="${s[0]}" y1="${s[1]}" x2="${t[0]}" y2="${t[1]}" stroke="#0f2d5c" stroke-width="3" stroke-dasharray="8 6"/>
<circle cx="${s[0]}" cy="${s[1]}" r="${r}" fill="#ff8a1f" fill-opacity=".42" stroke="#e23c78" stroke-width="4"/><circle cx="${s[0]}" cy="${s[1]}" r="6" fill="#e23c78"/>
<circle cx="${t[0]}" cy="${t[1]}" r="11" fill="#d42e12" stroke="#fff" stroke-width="3"/>
<circle cx="${f[0]}" cy="${f[1]}" r="9" fill="#3db8ff" stroke="#fff" stroke-width="3"/></svg>
<div class="lab" style="left:${t[0] - 190}px;top:${t[1] + 16}px">one-north MRT (CC23)</div>
<div class="lab" style="left:${s[0] + 70}px;top:${s[1] + 26}px;background:#0f2d5c;color:#fff">about 423m</div>
<div class="lab" style="left:${f[0] - 70}px;top:${f[1] + 14}px">Fairfield Methodist schools</div>
<div class="card"><b>Dover Drive site</b><span>Sold Mar 2026 at S$1,556 psf ppr · about 625 homes</span></div>
<div class="n">▲<br>N</div><div class="att">Map data © OpenStreetMap contributors (ODbL). Site position approximate.</div></body></html>`;
  return { W, H, html };
};

const calendar = () => {
  const W = 1200, H = 1000;
  const dows = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
  // June 2027 starts on a Tuesday
  const cells = ["", ""];
  for (let d = 1; d <= 30; d++) cells.push(d);
  const cls = d => d >= 12 && d <= 22 ? "pv" : d >= 23 && d <= 25 ? "cl" : d === 26 ? "bk" : "";
  const grid = cells.map(d => `<div class="c ${d ? cls(d) : ""}">${d || ""}</div>`).join("");
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box}body{margin:0;width:${W}px;height:${H}px;background:#e6f0fb;font-family:Inter,"Helvetica Neue",Arial,sans-serif;color:#10264d;position:relative}
h1{position:absolute;left:48px;top:34px;margin:0;font-size:44px;font-weight:800;letter-spacing:-.02em}
.sub{position:absolute;left:48px;top:92px;margin:0;font-size:20px;color:#456089}
.card{position:absolute;left:48px;top:140px;width:540px;background:#fff;border-radius:22px;padding:26px 28px;box-shadow:0 4px 18px rgba(30,70,130,.1)}
.card h2{margin:0 0 14px;text-align:center;font-size:26px}
.g{display:grid;grid-template-columns:repeat(7,1fr);gap:8px 6px;text-align:center}
.dw{font-size:15px;font-weight:700;color:#6d82a3;padding-bottom:4px}
.c{height:54px;display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:600;border-radius:12px}
.pv{background:#9cc3f0;color:#0b2d5c}.cl{background:#d6e6f8;color:#456089}.bk{background:#0f4fb3;color:#fff}
.leg{position:absolute;left:628px;top:140px;width:524px;display:flex;flex-direction:column;gap:14px}
.l{background:#fff;border-radius:18px;padding:16px 20px;display:flex;gap:16px;align-items:center;box-shadow:0 4px 18px rgba(30,70,130,.08)}
.l i{flex:none;width:40px;height:40px;border-radius:11px}.l b{display:block;font-size:20px}.l span{font-size:18px;color:#456089}
.after{position:absolute;left:48px;right:48px;top:690px}
.after p{margin:0 0 12px;font-size:16px;letter-spacing:.14em;font-weight:800;color:#6d82a3}
.row{display:flex;gap:16px}.a{flex:1;background:#fff;border-radius:16px;padding:16px 20px;border-top:6px solid #0f4fb3;box-shadow:0 4px 18px rgba(30,70,130,.08)}
.a small{display:block;font-size:15px;color:#6d82a3}.a b{display:block;font-size:24px;margin:2px 0}.a span{font-size:16px;color:#456089}
.src{position:absolute;left:48px;right:48px;bottom:30px;margin:0;font-size:15px;color:#6d82a3}
</style></head><body>
<h1>Dover Drive: key dates</h1><p class="sub">Our estimate. The developers have not announced dates.</p>
<div class="card"><h2>June 2027</h2><div class="g">${dows.map(d => `<div class="dw">${d}</div>`).join("")}${grid}</div></div>
<div class="leg">
<div class="l"><i style="background:#9cc3f0"></i><div><b>Preview</b><span>Sat 12 to Tue 22 Jun 2027</span></div></div>
<div class="l"><i style="background:#d6e6f8"></i><div><b>Showflat closed</b><span>Wed 23 to Fri 25 Jun 2027</span></div></div>
<div class="l"><i style="background:#0f4fb3"></i><div><b>Booking day</b><span>Sat 26 Jun 2027</span></div></div>
</div>
<div class="after"><p>THE ROAD TO LAUNCH</p><div class="row">
<div class="a"><small>31 Mar 2026</small><b>Land awarded</b><span>URA tender award at S$951 million</span></div><div class="a"><small>About 12 to 15 months later</small><b>Sales launch</b><span>Timing reported by EdgeProp; dates not announced</span></div><div class="a"><small>Our estimate</small><b>2031</b><span>Completion, to be confirmed</span></div>
</div></div>
<p class="src">Preview and booking dates are our estimate from the usual launch pattern (preview of about 10 days, showflat closed on the days before booking, booking on a Saturday), placed about 14 months after the award, as with Hudson Place Residences.</p>
</body></html>`;
  return { W, H, html };
};

const cover = () => {
  const W = 1600, H = 900;
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box}body{margin:0;width:${W}px;height:${H}px;font-family:Inter,"Helvetica Neue",Arial,sans-serif;color:#fff;position:relative;overflow:hidden;
background:linear-gradient(90deg,rgba(10,24,52,.95) 0%,rgba(10,24,52,.82) 42%,rgba(10,24,52,.35) 100%),url(${map16}) center 40%/1700px auto no-repeat,#0a1834}
.t{position:absolute;left:86px;top:140px;width:1000px}
.k{font-size:24px;letter-spacing:.2em;font-weight:800;color:#ffcf3f;margin:0 0 22px}
h1{font-size:84px;line-height:1.02;margin:0 0 26px;font-weight:800;letter-spacing:-.03em}
.s{font-size:30px;color:#dbe6f7;margin:0;line-height:1.35}
.f{position:absolute;left:86px;bottom:70px;display:flex;gap:16px}
.f div{background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.25);border-radius:18px;padding:14px 22px}
.f b{display:block;font-size:34px}.f span{font-size:18px;color:#cfdcf2}
</style></head><body>
<div class="t"><p class="k">ONE-NORTH · DISTRICT 5</p><h1>Dover Drive:<br>the land cost<br>50% more</h1><p class="s">The Hudson Place developers are back. What will buyers pay?</p></div>
<div class="f"><div><b>S$1,556</b><span>land cost, psf ppr</span></div><div><b>S$2,950 to 3,000</b><span>our average estimate, psf</span></div><div><b>625</b><span>homes</span></div></div>
</body></html>`;
  return { W, H, html };
};

(async () => {
  const browser = await chromium.launch();
  for (const [fn, file, q] of [[map, "dover-drive-map.jpg", 86], [cover, "dover-drive-cover.jpg", 88], [calendar, "dover-drive-timeline.jpg", 88]]) {
    const { W, H, html } = fn();
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    await page.setContent(html);
    await page.waitForTimeout(300);
    await page.screenshot({ path: out(file), type: "jpeg", quality: q });
    await page.close();
  }
  await browser.close();
})();
