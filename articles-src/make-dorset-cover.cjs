// Dorset Gardens cover: a Farrer Park skyline photo with the site's warm ink overlay and gold label (same style as the GLS cover).
// Usage: node articles-src/make-dorset-cover.cjs <photo.jpg>   (writes img/dorset-gardens-cover.jpg)
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const photo = "data:image/jpeg;base64," + fs.readFileSync(process.argv[2]).toString("base64");
(async () => {
  const W = 1600, H = 900;
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box}body{margin:0;width:${W}px;height:${H}px;font-family:Inter,"Helvetica Neue",Arial,sans-serif;color:#fff;position:relative;overflow:hidden;
background:linear-gradient(90deg,rgba(42,26,29,.94) 0%,rgba(42,26,29,.74) 38%,rgba(42,26,29,.1) 66%,rgba(42,26,29,0) 100%),
linear-gradient(0deg,rgba(42,26,29,.7) 0%,rgba(42,26,29,0) 30%),url(${photo}) center bottom/cover no-repeat,#2a1a1d}
.t{position:absolute;left:86px;top:130px;width:1000px}
.k{font-size:24px;letter-spacing:.2em;font-weight:800;color:#EFB11D;margin:0 0 22px}
h1{font-size:84px;line-height:1.02;margin:0 0 26px;font-weight:800;letter-spacing:-.03em;text-shadow:0 4px 30px rgba(0,0,0,.35)}
.s{font-size:30px;color:#f4ece4;margin:0;line-height:1.35}
.f{position:absolute;left:86px;bottom:70px;display:flex;gap:16px}
.f div{background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.25);border-radius:18px;padding:14px 22px}
.f b{display:block;font-size:34px}.f span{font-size:18px;color:#eadfd6}
</style></head><body>
<div class="t"><p class="k">FARRER PARK · DISTRICT 8</p><h1>Dorset Gardens:<br>S$450 psf above<br>Piccadilly Grand?</h1><p class="s">Nine developers agreed on the land. Will buyers agree on the price?</p></div>
<div class="f"><div><b>S$1,338</b><span>land cost, psf ppr</span></div><div><b>S$2,900 to 2,950</b><span>our average estimate, psf</span></div><div><b>425</b><span>homes</span></div></div>
</body></html>`;
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: W, height: H } });
  await p.setContent(html); await p.waitForTimeout(400);
  await p.screenshot({ path: path.join(__dirname, "img", "dorset-gardens-cover.jpg"), type: "jpeg", quality: 88 });
  await b.close();
})();
