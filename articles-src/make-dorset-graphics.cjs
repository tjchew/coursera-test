// Cover and key-dates calendar for the Dorset Gardens article.
// Usage: node articles-src/make-dorset-graphics.cjs <osm-screenshot.jpg>  (writes img/dorset-gardens-cover.jpg and img/dorset-gardens-timeline.jpg)
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const out = f => path.join(__dirname, "img", f);
const map = "data:image/jpeg;base64," + fs.readFileSync(process.argv[2]).toString("base64");

const calendar = () => {
  const W = 1200, H = 1000;
  const dows = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
  // March 2027 starts on a Monday
  const cells = [];
  for (let i = 0; i < 1; i++) cells.push("");
  for (let d = 1; d <= 31; d++) cells.push(d);
  const cls = d => d >= 6 && d <= 16 ? "pv" : d >= 17 && d <= 19 ? "cl" : d === 20 ? "bk" : "";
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
<h1>Dorset Gardens: key dates</h1><p class="sub">Our estimate. The developer's target is a March 2027 preview.</p>
<div class="card"><h2>March 2027</h2><div class="g">${dows.map(d => `<div class="dw">${d}</div>`).join("")}${grid}</div></div>
<div class="leg">
<div class="l"><i style="background:#9cc3f0"></i><div><b>Preview</b><span>Sat 6 to Tue 16 Mar 2027</span></div></div>
<div class="l"><i style="background:#d6e6f8"></i><div><b>Showflat closed</b><span>Wed 17 to Fri 19 Mar 2027</span></div></div>
<div class="l"><i style="background:#0f4fb3"></i><div><b>Booking day</b><span>Sat 20 Mar 2027</span></div></div>
</div>
<div class="after"><p>AFTER YOU BUY</p><div class="row">
<div class="a"><small>2Q 2030 (developer's estimate)</small><b>TOP and keys</b><span>Preliminary, subject to change</span></div>
</div></div>
<p class="src">Preview and booking dates are our estimate from the usual launch pattern (preview of about 10 days, showflat closed on the days before booking, booking on a Saturday). TOP is the developer's preliminary estimate.</p>
</body></html>`;
  return { W, H, html };
};

const cover = () => {
  const W = 1600, H = 900;
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box}body{margin:0;width:${W}px;height:${H}px;font-family:Inter,"Helvetica Neue",Arial,sans-serif;color:#fff;position:relative;overflow:hidden;
background:linear-gradient(90deg,rgba(10,24,52,.95) 0%,rgba(10,24,52,.82) 42%,rgba(10,24,52,.35) 100%),url(${map}) center -80px/2100px auto no-repeat,#0a1834}
.t{position:absolute;left:86px;top:140px;width:1000px}
.k{font-size:24px;letter-spacing:.2em;font-weight:800;color:#ffcf3f;margin:0 0 22px}
h1{font-size:84px;line-height:1.02;margin:0 0 26px;font-weight:800;letter-spacing:-.03em}
.s{font-size:30px;color:#dbe6f7;margin:0;line-height:1.35}
.f{position:absolute;left:86px;bottom:70px;display:flex;gap:16px}
.f div{background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.25);border-radius:18px;padding:14px 22px}
.f b{display:block;font-size:34px}.f span{font-size:18px;color:#cfdcf2}
</style></head><body>
<div class="t"><p class="k">FARRER PARK · DISTRICT 8</p><h1>Dorset Gardens:<br>S$450 psf above<br>Piccadilly Grand?</h1><p class="s">Nine developers agreed on the land. Will buyers agree on the price?</p></div>
<div class="f"><div><b>S$1,338</b><span>land cost, psf ppr</span></div><div><b>S$2,900 to 2,950</b><span>our average estimate, psf</span></div><div><b>425</b><span>homes</span></div></div>
</body></html>`;
  return { W, H, html };
};

(async () => {
  const browser = await chromium.launch();
  for (const [fn, file] of [[cover, "dorset-gardens-cover.jpg"], [calendar, "dorset-gardens-timeline.jpg"]]) {
    const { W, H, html } = fn();
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    await page.setContent(html);
    await page.screenshot({ path: out(file), type: "jpeg", quality: 88 });
    await page.close();
  }
  await browser.close();
})();
