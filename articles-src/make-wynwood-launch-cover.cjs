// Cover for the Wynwood Grand launch-prices article: CDL's artist's impression with a price card in the site palette (25 Dec 2026).
// Usage: node articles-src/make-wynwood-launch-cover.cjs img/wynwood-grand-launch-cover.jpg   (needs img/wynwood-grand-cover.jpg, the render without the card)
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const out = process.argv[2] || "img/wynwood-grand-launch-cover.jpg";
const bg = "data:image/jpeg;base64," + fs.readFileSync(path.join(__dirname, "img/wynwood-grand-cover.jpg")).toString("base64");
const W = 1600, H = 880;
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box}
body{margin:0;width:${W}px;height:${H}px;font-family:Inter,"Helvetica Neue",Arial,sans-serif;position:relative;overflow:hidden;background:#2a1a1d url(${bg}) center/cover}
.sh{position:absolute;inset:0;background:linear-gradient(0deg,rgba(42,26,29,.8) 0%,rgba(42,26,29,0) 26%)}
.card{position:absolute;left:56px;top:56px;width:820px;background:#EBE9E1;border-radius:28px;border-top:12px solid #E43D12;padding:34px 44px 38px;box-shadow:0 18px 48px rgba(42,26,29,.35)}
.k{margin:0;font-size:24px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#D6536D}
.big{margin:6px 0 0;font-size:168px;line-height:1;font-weight:800;letter-spacing:-.04em;color:#E43D12}
.l1{margin:6px 0 0;font-size:40px;font-weight:700;color:#2a1a1d}
.l2{margin:8px 0 0;font-size:30px;color:#4a3a3c}
.u{position:absolute;left:60px;bottom:44px;font-size:30px;font-weight:700;color:#EBE9E1}
</style></head><body><div class="sh"></div>
<div class="card"><p class="k">Wynwood Grand · Launch prices</p><p class="big">S$1,783</p><p class="l1">psf, the lowest starting price</p><p class="l2">829 sq ft 3-bedroom from S$1.478 million</p></div>
<div class="u">newlaunch.rsvp</div>
</body></html>`;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: W, height: H } });
  await p.setContent(html); await p.waitForTimeout(300);
  await p.screenshot({ path: path.isAbsolute(out) ? out : path.join(__dirname, out), type: "jpeg", quality: 90 });
  await b.close(); console.log("wrote", out);
})();
