// Cover for the "how to choose a property agent" article.
// Usage: node articles-src/make-choose-agent-cover.cjs   (writes img/choose-agent-cover.jpg)
const { chromium } = require("playwright");
const path = require("path");
const W = 1600, H = 900;
const rows = [1, 2, 3, 4, 5].map(() => `<div class="r"><div class="av"></div><div class="tx"><i></i><u></u></div><div class="bd">NO. 1</div></div>`).join("");
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box}body{margin:0;width:${W}px;height:${H}px;font-family:Inter,"Helvetica Neue",Arial,sans-serif;color:#fff;position:relative;overflow:hidden;background:linear-gradient(160deg,#0a2a5c 0%,#0e4a94 55%,#2b78d6 100%)}
.t{position:absolute;left:86px;top:110px;width:700px}
.k{font-size:24px;letter-spacing:.2em;font-weight:800;color:#8cc3ff;margin:0 0 22px}
h1{font-size:84px;line-height:1.02;margin:0 0 26px;font-weight:800;letter-spacing:-.03em}
.s2{font-size:30px;color:#dbe6f7;margin:0;line-height:1.35}
.list{position:absolute;left:860px;top:190px;width:300px}
.r{height:96px;margin-bottom:16px;background:#fff;border-radius:18px;display:flex;align-items:center;gap:14px;padding:0 16px;box-shadow:0 8px 22px rgba(0,0,0,.22);opacity:.9}
.av{width:52px;height:52px;border-radius:50%;background:#c9d9ef}
.tx{flex:1}.tx i{display:block;height:12px;border-radius:6px;background:#c9d9ef;width:90%;margin-bottom:10px}.tx u{display:block;height:10px;border-radius:5px;background:#e1eaf6;width:60%}
.bd{background:#f2a900;color:#10264a;font-weight:800;font-size:15px;border-radius:999px;padding:6px 10px;white-space:nowrap}
.card{position:absolute;left:1190px;top:190px;width:350px;height:566px;background:#fff;color:#10264a;border-radius:22px;padding:26px;box-shadow:0 14px 34px rgba(0,0,0,.3)}
.card h3{margin:0 0 4px;font-size:22px;letter-spacing:.06em;color:#1456a8}.card p.s{margin:0 0 18px;font-size:16px;color:#5b7094}
.c{display:flex;gap:12px;align-items:flex-start;margin:0 0 15px;font-size:19px;font-weight:600;line-height:1.25}
.c b{flex:none;width:30px;height:30px;border-radius:50%;background:#1f6fd0;color:#fff;display:flex;align-items:center;justify-content:center;font-size:18px}
.c small{display:block;font-weight:500;font-size:14px;color:#5b7094;margin-top:2px}
.cap{position:absolute;top:130px;font-size:20px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#bcd6f6}
</style></head><body>
<div class="t"><p class="k">CHOOSING A PROPERTY AGENT</p><h1>Everyone is<br>number one.</h1><p class="s2">Seven things you can check instead.</p></div>
<div class="list">${rows}</div>
<div class="card"><h3>CEA PUBLIC REGISTER</h3><p class="s">Free. Public. Same for every agent.</p>
<div class="c"><b>✓</b><span>Registered?<small>Search by phone number</small></span></div>
<div class="c"><b>✓</b><span>Deals in 36 months<small>Who they represented</small></span></div>
<div class="c"><b>✓</b><span>Enforcement actions<small>Past 3 years</small></span></div>
<div class="c"><b>✓</b><span>Awards<small>On the profile page</small></span></div>
<div class="c"><b>✓</b><span>Agreement and commission<small>Negotiable, in writing</small></span></div>
<div class="c"><b>✓</b><span>One side only<small>No dual representation</small></span></div>
<div class="c"><b>✓</b><span>Your money<small>Never through the agent</small></span></div></div>
<div class="cap" style="left:860px">What they say</div><div class="cap" style="left:1190px">What you can check</div>
</body></html>`;
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  await page.setContent(html);
  await page.screenshot({ path: path.join(__dirname, "img", "choose-agent-cover.jpg"), type: "jpeg", quality: 88 });
  await browser.close();
})();
