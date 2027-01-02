// Three explainer graphics for the "how to choose a property agent" article.
// Usage: node articles-src/make-choose-agent-graphics.cjs
const { chromium } = require("playwright");
const path = require("path");
const out = f => path.join(__dirname, "img", f);
const base = `*{box-sizing:border-box}body{margin:0;font-family:Inter,"Helvetica Neue",Arial,sans-serif;color:#10264a;position:relative;overflow:hidden;background:#e6f0fb}
h1{position:absolute;left:56px;top:34px;margin:0;font-size:44px;font-weight:800;letter-spacing:-.02em}.sub{position:absolute;left:56px;top:92px;margin:0;font-size:22px;color:#456089}
.src{position:absolute;left:56px;right:56px;bottom:22px;margin:0;font-size:15px;color:#456089}`;

// 1. Exclusive vs non-exclusive timeline
const timeline = { file: "choose-agent-agreement.jpg", W: 1600, H: 620, html: `<style>${base}
.axis{position:absolute;left:300px;right:56px;top:160px;height:40px;display:flex}.axis div{flex:1;text-align:center;font-weight:700;font-size:20px;color:#456089;border-left:2px dashed #b7cbe8;padding-top:6px}
.lab{position:absolute;left:56px;width:230px;font-size:24px;font-weight:800}.lab small{display:block;font-size:16px;font-weight:500;color:#456089;margin-top:4px}
.bar{position:absolute;height:80px;border-radius:14px;color:#fff;font-weight:700;font-size:21px;display:flex;align-items:center;padding:0 22px}
</style><h1>How long each agreement binds you</h1><p class="sub">Exclusive: one agency, up to 3 months, then 3 months of tail. Non-exclusive: no set period.</p>
<div class="axis"><div>Month 1</div><div>2</div><div>3</div><div>4</div><div>5</div><div>6</div></div>
<div class="lab" style="top:236px">Exclusive<small>One agency only</small></div>
<div class="bar" style="left:300px;top:226px;width:570px;background:#0b3a75">Agreement runs: up to 3 months</div>
<div class="bar" style="left:870px;top:226px;width:674px;width:570px;background:#3b8be6">3 more months: commission still owed on parties the agency introduced</div>
<div class="lab" style="top:386px">Non-exclusive<small>More than one agency</small></div>
<div class="bar" style="left:300px;top:376px;width:1244px;background:#9ec5f5;color:#10264a">No set period. You pay only the agency that completes the deal.</div>
<p class="src">Source: CEA, "What to take note of when engaging a property agent". Whatever you agree, it is written in the prescribed estate agency agreement.</p>` };

// 2. One agent, one side
const sides = { file: "choose-agent-one-side.jpg", W: 1600, H: 560, html: `<style>${base}
.n{position:absolute;top:190px;width:300px;height:170px;border-radius:22px;background:#fff;box-shadow:0 4px 18px rgba(20,70,140,.12);display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:30px;font-weight:800}
.n small{font-size:17px;font-weight:500;color:#456089;margin-top:6px}
.ok{position:absolute;height:6px;background:#1f6fd0;border-radius:3px}.no{position:absolute;height:6px;background:#d6435a;border-radius:3px}
.tag{position:absolute;font-size:20px;font-weight:700;width:360px;text-align:center}
</style><h1>One agent acts for one side</h1><p class="sub">CEA banned dual representation from 15 November 2010. It covers all property types.</p>
<div class="n" style="left:56px">You<small>buyer or seller</small></div>
<div class="n" style="left:650px;background:#0b3a75;color:#fff">Your agent<small style="color:#cfe0f7">declares conflicts and fees</small></div>
<div class="n" style="left:1244px">The other side<small>has their own agent, or none</small></div>
<div class="ok" style="left:356px;top:272px;width:294px"></div><div class="tag" style="left:23px;top:300px;width:360px;color:#1f6fd0;left:320px">Acts for you</div>
<div class="no" style="left:950px;top:272px;width:294px;background:repeating-linear-gradient(90deg,#d6435a 0 18px,transparent 18px 30px)"></div><div class="tag" style="left:917px;top:300px;color:#d6435a">Not allowed to act for both</div>
<p class="src">Source: CEA, "No dual representation". An agent may help the other side with paperwork only with your consent, and must say they are not acting for that party.</p>` };

// 3. Money path
const money = { file: "choose-agent-money.jpg", W: 1600, H: 560, html: `<style>${base}
.n{position:absolute;height:120px;border-radius:20px;background:#fff;box-shadow:0 4px 18px rgba(20,70,140,.12);display:flex;align-items:center;justify-content:center;font-size:26px;font-weight:800;text-align:center;padding:0 14px}
.you{left:56px;top:210px;width:250px;background:#0b3a75;color:#fff}
.p{left:760px;width:300px;height:90px;font-size:22px}
.ln{position:absolute;left:306px;width:454px;height:5px;background:#1f6fd0;border-radius:3px;transform-origin:left center}
.ag{left:1240px;top:210px;width:300px;background:#f6e3e6;color:#a42a3f;box-shadow:none;border:3px dashed #d6435a}
.ag{flex-direction:column;text-align:center}.ag small{display:block;font-size:17px;font-weight:600;margin-top:4px}
.tg{position:absolute;left:420px;font-size:19px;font-weight:700;color:#1f6fd0}
</style><h1>Your money goes straight to the payee</h1><p class="sub">Option fee, deposits, proceeds, duties and fees: by bank transfer, PayNow or crossed cheque.</p>
<div class="n you">You</div>
<div class="n p" style="top:150px">Seller</div><div class="n p" style="top:260px">Lawyer</div><div class="n p" style="top:370px">Stamp duty</div>
<div class="ln" style="top:272px;transform:rotate(-14deg);width:470px"></div><div class="ln" style="top:272px"></div><div class="ln" style="top:272px;transform:rotate(14deg);width:470px"></div>
<div class="n ag"><div>Agent<small>must not handle transaction money</small></div></div>
<p class="src">Source: CEA. Agents must not handle the option fee, down payment, stamp duties, deposits, sale proceeds or legal fees.</p>` };

(async () => {
  const browser = await chromium.launch();
  for (const g of [timeline, sides, money]) {
    const page = await browser.newPage({ viewport: { width: g.W, height: g.H }, deviceScaleFactor: 1 });
    await page.setContent(`<!doctype html><html><head><meta charset="utf-8"></head><body style="width:${g.W}px;height:${g.H}px">${g.html}</body></html>`);
    await page.screenshot({ path: out(g.file), type: "jpeg", quality: 88 });
    await page.close();
  }
  await browser.close();
})();
