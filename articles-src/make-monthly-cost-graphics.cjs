// Cover and payment calendar for the progressive payment article.
// Usage: node articles-src/make-monthly-cost-graphics.cjs   (writes img/monthly-cost-cover.jpg and img/monthly-cost-calendar.jpg)
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const out = f => path.join(__dirname, "img", f);
const bg = "data:image/jpeg;base64," + fs.readFileSync(out("cover-bg-construction.jpg")).toString("base64");

// [month, year, stage, % of price, you pay (S$), bank pays (S$), instalment after (S$)]
const st = [
  ["MAR", "2027", "Booking fee", "5%", "100,000", "", "0"],
  ["MAY", "2027", "Sign the sale and purchase agreement", "15%", "300,000", "", "0"],
  ["SEP", "2027", "Foundation done", "10%", "100,000", "100,000", "370"],
  ["APR", "2028", "Concrete frame done", "10%", "", "200,000", "1,109"],
  ["OCT", "2028", "Walls done", "5%", "", "100,000", "1,478"],
  ["MAR", "2029", "Roof and ceiling done", "5%", "", "100,000", "1,848"],
  ["AUG", "2029", "Doors, windows, wiring done", "5%", "", "100,000", "2,218"],
  ["JAN", "2030", "Car park, roads, drains done", "5%", "", "100,000", "2,587"],
  ["JUN", "2030", "Keys: TOP", "25%", "", "500,000", "4,435"],
  ["JUN", "2031", "Legal completion: CSC", "15%", "", "300,000", "5,544"],
];
const shades = ["#0b3a75", "#0b3a75", "#1456a8", "#1456a8", "#1f6fd0", "#1f6fd0", "#3b8be6", "#3b8be6", "#0b3a75", "#0b3a75"];

const calendar = () => {
  const W = 1600, H = 960;
  const tiles = st.map(([m, y, name, pct, you, bank, inst], i) => `
  <div class="t"><div class="top" style="background:${shades[i]}"><span>${m}</span><b>${y}</b><i>${i + 1}</i></div>
  <div class="bd"><p class="n">${name}</p><p class="p">${pct} <small>of the price</small></p>
  ${you ? `<p class="r"><u></u>You pay <b>S$${you}</b></p>` : ""}${bank ? `<p class="r"><u class="bk"></u>Bank pays <b>S$${bank}</b></p>` : ""}
  <p class="m">Monthly bill after: <b>S$${inst}</b></p></div></div>`).join("");
  return { W, H, html: `<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box}body{margin:0;width:${W}px;height:${H}px;background:#e6f0fb;font-family:Inter,"Helvetica Neue",Arial,sans-serif;color:#10264a;position:relative}
h1{position:absolute;left:56px;top:34px;margin:0;font-size:46px;font-weight:800;letter-spacing:-.02em}
.sub{position:absolute;left:56px;top:96px;margin:0;font-size:22px;color:#456089}
.g{position:absolute;left:40px;right:40px;top:150px;display:grid;grid-template-columns:repeat(5,1fr);gap:20px}
.t{background:#fff;border-radius:22px;overflow:hidden;box-shadow:0 4px 18px rgba(20,70,140,.1)}
.top{color:#fff;padding:14px 20px;display:flex;align-items:baseline;gap:10px;position:relative}
.top span{font-size:34px;font-weight:800;letter-spacing:.06em}.top b{font-size:24px;font-weight:600;opacity:.85}
.top i{position:absolute;right:16px;top:14px;font-style:normal;width:34px;height:34px;border-radius:50%;background:rgba(255,255,255,.2);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:18px}
.bd{padding:16px 20px 20px;height:290px;position:relative}
.n{margin:0;font-size:20px;font-weight:700;line-height:1.25;min-height:50px}
.p{margin:12px 0 10px;font-size:40px;font-weight:800;color:#1456a8}.p small{font-size:16px;font-weight:500;color:#6b7fa0}
.r{margin:6px 0;font-size:17px;display:flex;align-items:center;gap:8px;color:#34507a}.r b{color:#10264a}
.r u{width:12px;height:12px;border-radius:3px;background:#f2a900;display:inline-block}.r u.bk{background:#1f6fd0}
.m{position:absolute;left:20px;right:20px;bottom:18px;margin:0;padding-top:12px;border-top:1px dashed #c3d4ee;font-size:16px;color:#456089}.m b{font-size:20px;color:#10264a}
.src{position:absolute;left:56px;right:56px;bottom:26px;margin:0;font-size:15px;color:#456089;line-height:1.4}
</style></head><body>
<h1>Ten payments, one staircase</h1><p class="sub">A S$2 million new launch booked in March 2027, with a 75% loan. Dates are our estimates; every project sets its own.</p>
<div class="g">${tiles}</div>
<p class="src">Percentages follow the progressive payment schedule for uncompleted private homes. Monthly bill: S$1.5m loan at an assumed 2.0% a year over 30 years, drawn in steps. Our illustration, not a bank quote.</p>
</body></html>` };
};

const cover = () => {
  const W = 1600, H = 900;
  return { W, H, html: `<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box}body{margin:0;width:${W}px;height:${H}px;font-family:Inter,"Helvetica Neue",Arial,sans-serif;color:#fff;position:relative;overflow:hidden;
background:linear-gradient(90deg,rgba(8,30,66,.95) 0%,rgba(8,30,66,.8) 38%,rgba(8,30,66,.15) 64%,rgba(8,30,66,0) 100%),
linear-gradient(0deg,rgba(8,30,66,.7) 0%,rgba(8,30,66,0) 30%),url(${bg}) left -300px center/1900px auto no-repeat,#081e42}
.t{position:absolute;left:86px;top:120px;width:980px}
.k{font-size:24px;letter-spacing:.2em;font-weight:800;color:#8cc3ff;margin:0 0 22px}
h1{font-size:96px;line-height:1.0;margin:0 0 26px;font-weight:800;letter-spacing:-.03em;text-shadow:0 4px 30px rgba(0,0,0,.35)}
.s{font-size:30px;color:#dbe6f7;margin:0;line-height:1.35}
.f{position:absolute;left:86px;bottom:70px;display:flex;gap:16px}
.f div{background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.25);border-radius:18px;padding:14px 22px}
.f b{display:block;font-size:34px}.f span{font-size:18px;color:#cfdcf2}
</style></head><body>
<div class="t"><p class="k">NEW LAUNCH · WHAT YOU REALLY PAY</p><h1>S$0 a month.<br>S$569,600 first.</h1><p class="s">The bill for a S$2m new launch arrives in ten steps.</p></div>
<div class="f"><div><b>10</b><span>payments</span></div><div><b>S$5,544</b><span>full monthly bill</span></div><div><b>Jun 2031</b><span>last payment (our estimate)</span></div></div>
</body></html>` };
};

(async () => {
  const browser = await chromium.launch();
  for (const [fn, file] of [[cover, "monthly-cost-cover.jpg"], [calendar, "monthly-cost-calendar.jpg"]]) {
    const { W, H, html } = fn();
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    await page.setContent(html);
    await page.screenshot({ path: out(file), type: "jpeg", quality: 88 });
    await page.close();
  }
  await browser.close();
})();
