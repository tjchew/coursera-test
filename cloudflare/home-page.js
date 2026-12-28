import { EmailMessage } from "cloudflare:email";
// newlaunch.rsvp/ homepage wrapper. The homepage itself is still served by the "huathappens" Worker (static assets);
// this Worker calls it through a service binding (SITE) and adds:
//   1) an "Articles" link at the top right, 2) a "Latest articles" row just above the TikTok section.
// Articles come from articles/index.json on GitHub Pages, so new articles appear here automatically.
// Routes: newlaunch.rsvp/ (live) and newlaunch.rsvp/home-preview (preview, noindex),
//         newlaunch.rsvp/robots.txt and newlaunch.rsvp/sitemap.xml (SEO, see below).
// Rollback: point the newlaunch.rsvp/ route back to the "huathappens" Worker.
const FEED = "https://tjchew.github.io/coursera-test/articles/index.json";
const HOME_ORIGIN = "https://tjchew.github.io/coursera-test/homepage/";
const esc = s => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const CSS = `.top-links a.art-nav{font-weight:700;color:var(--ink,#1b1433)}
#articles .art-grid{display:grid;grid-template-columns:1fr;gap:16px;margin-top:18px}
@media(min-width:720px){#articles .art-grid{grid-template-columns:repeat(3,1fr)}}
#articles a.art-card{display:flex;flex-direction:column;text-decoration:none;color:inherit;background:#fff;border-radius:22px;overflow:hidden;box-shadow:var(--shadow);transition:transform .15s}
#articles a.art-card:hover{transform:translateY(-3px)}
#articles .art-card img{width:100%;aspect-ratio:16/9;object-fit:cover;display:block;background:#eee}
#articles .art-card div{padding:14px 16px 16px;display:flex;flex-direction:column;gap:6px}
#articles .art-k{font-size:12px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--pink-d,#e0195f)}
#articles .art-card h3{font-family:var(--head);font-weight:800;font-size:19px;line-height:1.2;letter-spacing:-.01em;margin:0}
#articles .art-card p{margin:0;font-size:14px;color:var(--ink-2,#4a4366);line-height:1.5}
#articles .art-more{font-weight:700;font-size:14px;margin-top:4px}
#articles .art-all{display:inline-flex;align-items:center;min-height:46px;padding:0 20px;border-radius:999px;background:#fff;box-shadow:var(--shadow);text-decoration:none;font-weight:700;font-size:15px;color:var(--ink,#1b1433);white-space:nowrap}
#articles .tt-head{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:16px}
#articles .tt-head>div{flex:1 1 420px}
#articles .art-search{display:flex;gap:8px;margin-top:16px}
#articles .art-search input{flex:1;min-width:0;font:inherit;font-size:16px;padding:12px 18px;border-radius:999px;border:1px solid var(--line);background:#fff;box-shadow:var(--shadow)}
#articles .art-search button{font:inherit;font-weight:700;padding:0 20px;border-radius:999px;border:0;background:var(--ink,#1b1433);color:#fff;cursor:pointer}
#approach .ap-steps{list-style:none;margin:24px 0 0;padding:0;display:grid;grid-template-columns:1fr;gap:0;counter-reset:ap}
#approach .ap-steps li{position:relative;padding:0 0 22px 58px}
#approach .ap-steps li::before{content:"";position:absolute;left:19px;top:40px;bottom:0;border-left:3px dashed rgba(27,20,51,.18)}
#approach .ap-steps li:last-child::before{display:none}
#approach .ap-n{position:absolute;left:0;top:0;width:41px;height:41px;border-radius:50%;display:grid;place-items:center;font-family:var(--head);font-weight:800;font-size:18px;color:#fff;box-shadow:var(--shadow)}
#approach .ap-card{background:#fff;border-radius:22px;box-shadow:var(--shadow);padding:16px 18px 18px;display:flex;flex-direction:column;gap:6px}
@media(min-width:900px){#approach .ap-steps{grid-template-columns:repeat(6,1fr);gap:14px}
#approach .ap-steps li{padding:58px 0 0}
#approach .ap-steps li::before{left:44px;right:-14px;top:19px;bottom:auto;border-left:0;border-top:3px dashed rgba(27,20,51,.18)}
#approach .ap-card{height:100%;box-sizing:border-box}}
#approach li:nth-child(1) .ap-n{background:var(--pink)}#approach li:nth-child(2) .ap-n{background:var(--orange)}#approach li:nth-child(3) .ap-n{background:var(--violet)}
#approach li:nth-child(4) .ap-n{background:var(--sky)}#approach li:nth-child(5) .ap-n{background:var(--mint)}#approach li:nth-child(6) .ap-n{background:var(--ink)}
#approach .ap-when{font-size:12px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--pink-d,#e0195f)}
#approach .ap-steps h3{font-family:var(--head);font-weight:800;font-size:19px;line-height:1.2;letter-spacing:-.01em;margin:0}
#approach .ap-steps p{margin:0;font-size:14px;line-height:1.5;color:var(--ink-2,#4a4366)}
#approach .ap-note{margin-top:18px;background:var(--sunset);color:var(--ink,#1b1433);border-radius:22px;padding:20px 22px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px}
#approach .ap-note div{flex:1 1 380px}
#approach .ap-note strong{display:block;font-family:var(--head);font-size:21px;font-weight:800;margin-bottom:4px}
#approach .ap-note p{margin:0;font-size:15px;line-height:1.5}
#approach .ap-note a{display:inline-flex;align-items:center;min-height:48px;padding:0 22px;border-radius:999px;background:#fff;color:var(--ink,#1b1433);font-weight:700;font-size:15px;text-decoration:none;white-space:nowrap;box-shadow:var(--shadow)}`;

// Layout (13 Dec 2026 redesign, tj): sections are re-ordered with flex "order" so the native sections (start, reviews, tiktok, band)
// can move without buffering the page. Order: hero, articles, approach, reviews, start, free book, tiktok, final CTA band, footer.
const LAYOUT_CSS = `html{scroll-behavior:smooth;overflow-x:clip}
.wrap{display:flex;flex-direction:column}
.wrap>header.top{order:0}.wrap>section.hero{order:1}.wrap>#articles{order:2}.wrap>#approach{order:3}.wrap>#reviews{order:4}.wrap>#start{order:5}.wrap>#freebook{order:6}.wrap>#tiktok{order:7}.wrap>section.band{order:8}.wrap>footer{order:9}
.wrap>header.top{position:sticky;top:0;z-index:60;margin-inline:calc(50% - 50vw);padding-inline:calc(50vw - 50%);background:rgba(255,249,242,.86);-webkit-backdrop-filter:saturate(1.4) blur(14px);backdrop-filter:saturate(1.4) blur(14px);transition:box-shadow .2s}
.wrap>header.top.scrolled{box-shadow:0 1px 0 var(--line),0 10px 24px -16px rgba(27,20,51,.25)}
.wrap section.block{scroll-margin-top:76px}
.wrap>#articles{padding-top:56px}
.wrap>#approach .ap-card,.wrap>#articles a.art-card{border:1px solid var(--line)}
.wrap>section.band{margin-top:72px}
.wa-fab{display:none}
@media(max-width:720px){
.wa-fab{display:flex;align-items:center;justify-content:center;gap:8px;position:fixed;left:14px;right:14px;bottom:max(14px,env(safe-area-inset-bottom));z-index:70;min-height:52px;border-radius:999px;background:#25d366;color:#fff;font-weight:800;font-size:16px;text-decoration:none;box-shadow:0 10px 28px -8px rgba(27,20,51,.45);transform:translateY(140%);transition:transform .25s}
.wa-fab.on{transform:none}
.wrap>footer{padding-bottom:84px}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}`;
const FAB = `<a class="wa-fab" href="https://wa.me/6591805759" aria-label="WhatsApp TJ">WhatsApp TJ</a>
<script>(function(){var h=document.querySelector("header.top"),f=document.querySelector(".wa-fab"),hero=document.querySelector("section.hero");function u(){var y=window.scrollY;if(h)h.classList.toggle("scrolled",y>8);if(f&&hero)f.classList.toggle("on",y>hero.offsetTop+hero.offsetHeight-80)}addEventListener("scroll",u,{passive:true});u()})();</script>`;
// "My approach" section (structure inspired by a section tj liked; copy is tj's own). Live since 1 Dec 2026 (tj approved).
const STEPS = [
  ["Week 1", "A coffee chat", "You tell me your plans, your family and your timeline. I listen first. No showflat, no pitch."],
  ["Week 1 to 2", "Your numbers, in full", "I work out your budget: cash, CPF, loan, and what happens if rates go up. You see the whole picture before we view anything."],
  ["Week 2 to 4", "A shortlist that makes sense", "I compare new launches and resale homes like for like, and tell you which ones I'd skip and why."],
  ["Before you commit", "Sell and buy in the right order", "Upgrading? I plan the timeline so you don't pay two loans at once or end up renting in between."],
  ["Deal day", "Negotiation and paperwork", "I negotiate hard for you and coordinate the OTP, bank loan and lawyers, so nothing slips through."],
  ["Keys and after", "Still here after the keys", "Defects, renting out, or your next move a few years later. Same WhatsApp, same me."]
];
const APPROACH = `<section class="block" id="approach"><span class="kicker">My approach</span><h2>Your property journey, with me beside you</h2>
<p class="lede">Buying or upgrading is a few months of big decisions. Here's how we'll walk through it together, from our first chat to the day you get your keys, and after.</p>
<ol class="ap-steps">${STEPS.map(([w, h, p], i) => `<li><span class="ap-n">${i + 1}</span><div class="ap-card"><span class="ap-when">${w}</span><h3>${h}</h3><p>${p}</p></div></li>`).join("")}</ol>
<div class="ap-note"><div><strong>We check in, even when you're not buying.</strong><p>New baby, new job, loan lock-in ending? We sit down, rerun the numbers and adjust the plan.</p></div><a href="https://wa.me/6591805759">Start my journey →</a></div></section>`;
function section(posts) {
  const cards = posts.map(p => `<a class="art-card" href="${esc(p.url)}">${p.cover ? `<img src="${esc(p.cover)}" alt="" loading="lazy">` : ""}<div><span class="art-k">${esc(p.category)} · ${esc(p.dateLabel)}</span><h3>${esc(p.title)}</h3><p>${esc(p.description)}</p><span class="art-more">Read · ${esc(p.readMins)} min →</span></div></a>`).join("");
  return `<section class="block" id="articles"><div class="tt-head"><div><span class="kicker">Articles</span><h2>Singapore property, explained straight</h2><p class="lede">Plain-English breakdowns of new launches, resale homes and the market, with the numbers that matter.</p></div><a class="art-all" href="/articles/">All articles →</a></div>
<form class="art-search" action="/articles/" method="get" role="search"><input type="search" name="q" placeholder="Search articles, e.g. Lorong Chuan" aria-label="Search articles"><button type="submit">Search</button></form>
<div class="art-grid">${cards}</div></section>`;
}
// SEO: /robots.txt points Google at /sitemap.xml, which is the articles sitemap plus the homepage and the game.
const ROBOTS = `User-agent: *
Allow: /
Disallow: /home-preview

Sitemap: https://newlaunch.rsvp/sitemap.xml
`;
const EXTRA_URLS = ["https://newlaunch.rsvp/", "https://newlaunch.rsvp/huathappens"];
async function sitemap() {
  let xml = "";
  try {
    const r = await fetch("https://tjchew.github.io/coursera-test/articles/sitemap.xml", { cf: { cacheTtl: 300, cacheEverything: true } });
    if (r.ok) xml = await r.text();
  } catch {}
  if (!xml.includes("</urlset>")) xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n</urlset>\n`;
  const extra = EXTRA_URLS.map(u => `<url><loc>${u}</loc></url>`).join("\n");
  xml = xml.replace(/(<urlset[^>]*>\n?)/, `$1${extra}\n`);
  return new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=300" } });
}
// Free checklist book: a rotating 3D book + lead form (name, mobile, email, PDPA consent).
// The form POSTs (JSON, no query string) to this same Worker. The Worker checks it, emails the lead to tj through
// Cloudflare Email Routing (binding LEAD_MAIL, variable LEAD_TO), then hands back the PDF link. Live since 4 Dec 2026 (tj approved).
const BOOK_PDF = "https://tjchew.github.io/coursera-test/downloads/sellers-checklist.pdf";
const BOOK_CSS = `#freebook{--fb-cream:#efe9df;--fb-paper:#f7f3ec;--fb-green:#1d3a2c;--fb-orange:#c9663a;--fb-serif:"Instrument Serif",Georgia,"Times New Roman",serif}
#freebook .fb-wrap{background:var(--fb-cream);border-radius:28px;box-shadow:var(--shadow);padding:28px 20px;display:grid;grid-template-columns:1fr;gap:24px;align-items:center;overflow:hidden;position:relative}
@media(min-width:860px){#freebook .fb-wrap{grid-template-columns:1fr 1.1fr;padding:40px 44px;gap:40px}}
#freebook .fb-stage{position:relative;height:340px;display:grid;place-items:center;perspective:1100px}
#freebook .fb-disc{position:absolute;width:250px;height:250px;border-radius:50%;background:var(--fb-green)}
#freebook .fb-orbit{position:absolute;width:310px;height:310px;border-radius:50%;border:2px dotted rgba(201,102,58,.55);animation:fbSpin 40s linear infinite}
#freebook .fb-orbit::after{content:"";position:absolute;top:24px;left:40px;width:14px;height:14px;border-radius:50%;background:var(--fb-orange)}
#freebook .fb-shadow{position:absolute;bottom:22px;width:170px;height:18px;border-radius:50%;background:rgba(0,0,0,.28);filter:blur(8px);animation:fbShadow 9s ease-in-out infinite}
#freebook .fb-book{--w:184px;--h:252px;--d:30px;position:relative;width:var(--w);height:var(--h);transform-style:preserve-3d;animation:fbTurn 9s ease-in-out infinite}
#freebook .fb-stage:hover .fb-book{animation-play-state:paused}
#freebook .fb-face{position:absolute;inset:0;backface-visibility:hidden;border-radius:3px 6px 6px 3px;overflow:hidden}
#freebook .fb-front{transform:translateZ(calc(var(--d)/2));display:flex;flex-direction:column;box-shadow:inset 6px 0 8px -4px rgba(0,0,0,.25)}
#freebook .fb-back{transform:rotateY(180deg) translateZ(calc(var(--d)/2));background:var(--fb-green);color:var(--fb-paper);padding:22px 18px;display:flex;flex-direction:column;gap:10px;font-size:11px;line-height:1.45}
#freebook .fb-spine{width:var(--d);left:calc(50% - var(--d)/2);transform:rotateY(-90deg) translateZ(calc(var(--w)/2));background:var(--fb-green);border-radius:2px;display:grid;place-items:center}
#freebook .fb-spine span{writing-mode:vertical-rl;transform:rotate(180deg);font:600 9px/1 ui-monospace,Menlo,monospace;letter-spacing:.18em;color:var(--fb-paper)}
#freebook .fb-pages{width:var(--d);left:calc(50% - var(--d)/2);transform:rotateY(90deg) translateZ(calc(var(--w)/2 - 3px));height:calc(var(--h) - 6px);top:3px;background:repeating-linear-gradient(90deg,#fff 0 2px,#e8e2d6 2px 3px);border-radius:0}
#freebook .fb-top{height:var(--d);top:calc(50% - var(--d)/2);width:calc(var(--w) - 3px);transform:rotateX(90deg) translateZ(calc(var(--h)/2));background:repeating-linear-gradient(0deg,#fff 0 2px,#e8e2d6 2px 3px)}
#freebook .fb-c-top{flex:0 0 56%;background:var(--fb-paper);padding:12px 14px 0;display:flex;flex-direction:column}
#freebook .fb-c-meta{display:flex;justify-content:space-between;font:600 6.5px/1 ui-monospace,Menlo,monospace;letter-spacing:.14em;color:#6b6b66;border-bottom:1px solid #cfc8bb;padding-bottom:6px}
#freebook .fb-c-meta b{color:var(--fb-orange);font-weight:600}
#freebook .fb-c-title{margin:auto 0;font-family:var(--head);font-weight:300;font-size:24px;line-height:.98;letter-spacing:-.01em;color:var(--fb-green);text-transform:uppercase}
#freebook .fb-c-title strong{font-weight:800}
#freebook .fb-c-title i{display:block;width:22px;height:2px;background:var(--fb-orange);margin-top:9px}
#freebook .fb-c-bot{flex:1;background:var(--fb-green);position:relative;padding:14px;display:flex;flex-direction:column;justify-content:flex-end;color:var(--fb-paper)}
#freebook .fb-c-bot::before{content:"";position:absolute;top:14px;right:16px;width:22px;height:22px;border-radius:50%;background:var(--fb-orange)}
#freebook .fb-c-bot::after{content:"";position:absolute;right:-40px;top:-10px;width:150px;height:150px;border-radius:50%;border:1px solid rgba(255,255,255,.12)}
#freebook .fb-c-sub{font-family:var(--fb-serif);font-style:italic;font-size:25px;line-height:1}
#freebook .fb-c-foot{display:flex;justify-content:space-between;font:600 6px/1 ui-monospace,Menlo,monospace;letter-spacing:.14em;margin-top:10px;opacity:.75}
#freebook .fb-tag{position:absolute;top:-12px;right:-14px;transform:translateZ(calc(var(--d)/2 + 2px)) rotate(12deg);backface-visibility:hidden;background:var(--fb-orange);color:#fff;font:800 10px/1.1 var(--head);letter-spacing:.04em;text-transform:uppercase;text-align:center;width:62px;height:62px;border-radius:50%;display:grid;place-items:center;box-shadow:0 4px 10px rgba(0,0,0,.2)}
#freebook .fb-back h4{margin:0;font-family:var(--fb-serif);font-style:italic;font-weight:400;font-size:20px}
#freebook .fb-back ul{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:7px}
#freebook .fb-back li::before{content:"☐ ";color:var(--fb-orange)}
@keyframes fbTurn{0%{transform:rotateX(6deg) rotateY(-28deg)}40%{transform:rotateX(6deg) rotateY(28deg)}50%{transform:rotateX(6deg) rotateY(28deg)}75%{transform:rotateX(6deg) rotateY(208deg)}90%,100%{transform:rotateX(6deg) rotateY(332deg)}}
@keyframes fbShadow{0%,100%{transform:scaleX(1)}40%,50%{transform:scaleX(.85)}75%{transform:scaleX(.6)}}
@keyframes fbSpin{to{transform:rotate(360deg)}}
@media(prefers-reduced-motion:reduce){#freebook .fb-book,#freebook .fb-orbit,#freebook .fb-shadow{animation:none}#freebook .fb-book{transform:rotateX(6deg) rotateY(-24deg)}}
#freebook .fb-copy h2{font-family:var(--head);font-weight:800;color:var(--fb-green);font-size:clamp(32px,6vw,50px);line-height:.98;letter-spacing:-.02em;margin:8px 0 10px;text-transform:uppercase}
#freebook .fb-copy h2 em{font-family:var(--fb-serif);font-weight:400;text-transform:none;color:var(--fb-orange);font-size:1.15em;letter-spacing:0}
#freebook .fb-kick{font:600 12px/1 ui-monospace,Menlo,monospace;letter-spacing:.16em;color:var(--fb-orange);text-transform:uppercase;display:flex;align-items:center;gap:8px}
#freebook .fb-kick::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--fb-orange)}
#freebook .fb-lede{font-family:var(--fb-serif);font-style:italic;font-size:21px;line-height:1.3;color:#2b2b28;margin:0 0 16px}
#freebook form{display:grid;grid-template-columns:1fr;gap:10px}
@media(min-width:560px){#freebook form{grid-template-columns:1fr 1fr}#freebook .fb-full{grid-column:1/-1}}
#freebook input[type=text],#freebook input[type=tel],#freebook input[type=email]{font:inherit;font-size:16px;padding:13px 16px;border-radius:14px;border:1px solid #cfc8bb;background:#fff;color:#1b1b18;min-width:0;width:100%;box-sizing:border-box}
#freebook input:focus{outline:2px solid var(--fb-orange);outline-offset:1px}
#freebook .fb-consent{display:flex;gap:10px;align-items:flex-start;font-size:12.5px;line-height:1.5;color:#4a4a45}
#freebook .fb-consent input{margin-top:3px;width:18px;height:18px;accent-color:var(--fb-green);flex:0 0 auto}
#freebook .fb-btn{font:inherit;font-weight:800;font-size:16px;min-height:52px;border:0;border-radius:999px;background:var(--fb-orange);color:#fff;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:10px;text-decoration:none;padding:0 24px}
#freebook .fb-btn:disabled{opacity:.6;cursor:wait}
#freebook .fb-hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}
#freebook .fb-msg{font-size:14px;color:#b3261e;min-height:1em}
#freebook .fb-done{display:none;background:#fff;border-radius:18px;padding:18px;gap:10px;flex-direction:column;align-items:flex-start}
#freebook .fb-done strong{font-family:var(--head);font-size:20px;color:var(--fb-green)}
#freebook.sent form{display:none}#freebook.sent .fb-done{display:flex}`;
const BOOK = `<section class="block" id="freebook"><div class="fb-wrap">
<div class="fb-stage" aria-hidden="true"><div class="fb-orbit"></div><div class="fb-disc"></div><div class="fb-shadow"></div>
<div class="fb-book">
<div class="fb-face fb-front"><div class="fb-c-top"><div class="fb-c-meta"><span>THE SELLER'S CHECKLIST</span><b>E-BOOK</b></div><div class="fb-c-title"><strong>The</strong><br>Seller's<br>Checklist<i></i></div></div>
<div class="fb-c-bot"><div class="fb-c-sub">Sell, settle,<br>move.</div><div class="fb-c-foot"><span>BY TJ CHEW</span><span>FREE E-BOOK</span></div></div></div>
<div class="fb-face fb-back"><h4>Inside</h4><ul><li>Selling your flat: 7 steps</li><li>After the sale: 7 steps</li><li>Moving: 6 steps</li><li>From Intent to Sell to moving day</li></ul></div>
<div class="fb-face fb-spine"><span>THE SELLER'S CHECKLIST · TJ CHEW</span></div>
<div class="fb-face fb-pages"></div><div class="fb-face fb-top"></div>
<div class="fb-tag">Free<br>check-<br>list</div>
</div></div>
<div class="fb-copy"><span class="fb-kick">Free e-book · digital edition</span>
<h2>Get your <em>free</em> seller's checklist</h2>
<p class="fb-lede">Selling your flat? Every step from Intent to Sell to moving day, on one page you can tick off.</p>
<form id="fb-form" novalidate>
<input type="text" name="name" placeholder="Your name" autocomplete="name" required aria-label="Your name">
<input type="tel" name="mobile" placeholder="Mobile, e.g. 9123 4567" autocomplete="tel" inputmode="tel" required aria-label="Mobile number">
<input class="fb-full" type="email" name="email" placeholder="Email" autocomplete="email" required aria-label="Email">
<div class="fb-hp" aria-hidden="true"><input type="text" name="company" tabindex="-1" autocomplete="off"></div>
<label class="fb-consent fb-full"><input type="checkbox" name="consent" value="yes" required><span>I agree that TJ Chew may collect, use and keep my name, mobile number and email to send me this checklist and to contact me about property matters by call, SMS, WhatsApp or email, in line with the Personal Data Protection Act. I can withdraw my consent at any time.</span></label>
<button class="fb-btn fb-full" type="submit">Send me the free checklist ↓</button>
<div class="fb-msg fb-full" role="alert"></div>
</form>
<div class="fb-done" role="status"><strong>It's yours. Happy reading!</strong><span>Your download should start on its own. If it doesn't, tap below.</span><a class="fb-btn" href="${BOOK_PDF}" target="_blank" rel="noopener" download>Download the PDF ↓</a></div>
</div></div>
<script>(function(){var s=document.getElementById("freebook"),f=document.getElementById("fb-form"),m=f.querySelector(".fb-msg"),b=f.querySelector("button");
f.addEventListener("submit",function(e){e.preventDefault();m.textContent="";var d=Object.fromEntries(new FormData(f));
d.mobile=(d.mobile||"").replace(/[\\s-]/g,"").replace(/^\\+?65/,"");
if(!(d.name||"").trim())return m.textContent="Please tell me your name.";
if(!/^[3689]\\d{7}$/.test(d.mobile))return m.textContent="Please enter an 8-digit Singapore mobile number.";
if(!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(d.email||""))return m.textContent="Please check your email address.";
if(!d.consent)return m.textContent="Please tick the consent box so I can send you the checklist.";
b.disabled=true;b.textContent="Sending…";d.page=location.pathname;
fetch(location.pathname,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(d)}).then(function(r){return r.json()}).then(function(j){
if(!j.ok)throw new Error(j.error||"x");s.classList.add("sent");var a=document.createElement("a");a.href=j.url;a.download="";a.target="_blank";a.rel="noopener";document.body.appendChild(a);a.click();a.remove();
if(window.gtag)gtag("event","generate_lead",{form:"free_checklist"});if(window.fbq)fbq("track","Lead");
}).catch(function(){b.disabled=false;b.textContent="Send me the free checklist ↓";m.textContent="Sorry, that didn't go through. Please try again, or WhatsApp me at 9180 5759.";});});})();</script>
</section>`;
const LEAD_FROM = "leads@newlaunch.rsvp";
const b64 = t => btoa(String.fromCharCode(...new TextEncoder().encode(t)));
async function lead(request, env, ctx) {
  let d = {};
  try { d = await request.json(); } catch {}
  const name = String(d.name || "").trim().slice(0, 80), mobile = String(d.mobile || "").replace(/\D/g, "").replace(/^65(?=\d{8}$)/, ""), email = String(d.email || "").trim().slice(0, 120);
  const bad = msg => new Response(JSON.stringify({ ok: false, error: msg }), { status: 400, headers: { "content-type": "application/json" } });
  if (d.company) return new Response(JSON.stringify({ ok: true, url: BOOK_PDF }), { headers: { "content-type": "application/json" } }); // bot honeypot
  if (!name || !/^[3689]\d{7}$/.test(mobile) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || d.consent !== "yes") return bad("invalid");
  const row = { time: new Date().toISOString(), name, mobile, email, consent: "PDPA consent given", book: "Seller's checklist", page: String(d.page || ""), ip: request.headers.get("cf-connecting-ip") || "" };
  // Email tj via Cloudflare Email Routing: send_email binding LEAD_MAIL, destination = verified address in LEAD_TO.
  if (env.LEAD_MAIL && env.LEAD_TO) {
    const sgt = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 16).replace("T", " ");
    const body = `${name} downloaded the ${row.book}.\r\n\r\nMobile: ${mobile}\r\nWhatsApp: https://wa.me/65${mobile}\r\nEmail: ${email}\r\nTime: ${sgt} SGT\r\nPDPA consent: given\r\nPage: ${row.page}\r\n`;
    const subj = "New checklist lead: " + name.replace(/[\r\n]/g, " ");
    const raw = [`From: newlaunch.rsvp leads <${LEAD_FROM}>`, `To: ${env.LEAD_TO}`, `Reply-To: ${email.replace(/[\r\n<>,]/g, "")}`,
      `Subject: =?UTF-8?B?${b64(subj)}?=`, `Date: ${new Date().toUTCString()}`, `Message-ID: <${crypto.randomUUID()}@newlaunch.rsvp>`,
      "MIME-Version: 1.0", "Content-Type: text/plain; charset=UTF-8", "Content-Transfer-Encoding: base64", "", b64(body).replace(/.{76}/g, "$&\r\n")].join("\r\n");
    // Send in the background so the visitor gets the PDF instantly; a failure is logged with the full lead.
    const send = async () => {
      try { await env.LEAD_MAIL.send(new EmailMessage(LEAD_FROM, env.LEAD_TO, raw)); }
      catch (err) {
        // newer Email Service bindings also accept a plain object
        try { await env.LEAD_MAIL.send({ from: LEAD_FROM, to: env.LEAD_TO, replyTo: email, subject: subj, text: body.replace(/\r\n/g, "\n") }); }
        catch (err2) { console.log("LEAD EMAIL FAILED", String(err), String(err2), JSON.stringify(row)); }
      }
    };
    ctx.waitUntil(send());
  } else console.log("LEAD (no LEAD_MAIL/LEAD_TO set)", JSON.stringify(row));
  return new Response(JSON.stringify({ ok: true, url: BOOK_PDF }), { headers: { "content-type": "application/json", "cache-control": "no-store" } });
}
async function home() {
  try {
    const r = await fetch(HOME_ORIGIN + "index.html", { cf: { cacheTtl: 120, cacheEverything: true } });
    if (!r.ok) return "";
    const html = await r.text();
    return html.includes('id="freebook"') ? html : "";
  } catch { return ""; }
}
// Cloudflare's own Web Analytics counter stays on (zone automatic setup). This small script only BLOCKS its report in browsers that opened a page once with ?notrack=1
// (undo with ?notrack=0) and in automated browsers, so tj's own visits are not counted (25 Dec 2026).
const ANALYTICS = `<script>(function(){try{var q=new URLSearchParams(location.search).get("notrack");if(q==="1")localStorage.setItem("nl_notrack","1");if(q==="0")localStorage.removeItem("nl_notrack");if(!(navigator.webdriver||localStorage.getItem("nl_notrack")))return;var rx=/cdn-cgi\\/rum/,sb=navigator.sendBeacon&&navigator.sendBeacon.bind(navigator),of=window.fetch,xo=XMLHttpRequest.prototype.open;navigator.sendBeacon=function(u,d){return rx.test(String(u))||(sb?sb(u,d):false)};window.fetch=function(u){return rx.test(String(u&&u.url||u))?Promise.resolve(new Response("",{status:204})):of.apply(this,arguments)};XMLHttpRequest.prototype.open=function(m,u){if(rx.test(String(u)))this.send=function(){};return xo.apply(this,arguments)}}catch(e){}})()</script>`;
const handler = {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/robots.txt") return new Response(ROBOTS, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
    if (url.pathname === "/sitemap.xml") return sitemap();
    // The homepage is the articles-first design (tj approved, 24 Dec 2026). Its page lives on GitHub Pages (homepage/).
    // The previous homepage stays at /classic (noindex) and is also what "/" falls back to if the new page can't be fetched.
    if (url.pathname.startsWith("/building")) return Response.redirect(url.origin + "/", 301); // the tower was retired
    if (url.pathname === "/" && request.method !== "POST") {
      const page = await home();
      if (page) return new Response(request.method === "HEAD" ? null : page, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=60" } });
    }
    const preview = /^\/(classic\/?|home-preview)$/.test(url.pathname);
    if (url.pathname !== "/" && !preview) {
      // Everything else on the domain: try the huathappens Worker, then the Worker behind the domain itself
      // (newlaunch-rsvp: the /solanogrand EC Fit Check and its /api). The catch-all route hid that one from 4 to 22 Dec 2026.
      if (request.method === "GET" || request.method === "HEAD") {
        const r = await env.SITE.fetch(request.clone());
        if (r.status !== 404) return r;
      }
      return fetch(request);
    }
    if (request.method === "POST") return lead(request, env, ctx); // no query string: Worker routes skip URLs that have one
    const up = new URL(request.url); up.pathname = "/";
    const res = await env.SITE.fetch(new Request(up.toString(), request));
    if (!(res.headers.get("content-type") || "").includes("text/html")) return res;
    let posts = [];
    try {
      const r = await fetch(FEED, { cf: { cacheTtl: 300, cacheEverything: true } });
      if (r.ok) posts = ((await r.json()).posts || []).slice(0, 3);
    } catch {}
    let bio = "", pill = "", src = "";
    const out = new HTMLRewriter()
      .on("head", { element(e) { e.append(`<style>${CSS}${LAYOUT_CSS}</style>`, { html: true }); e.append(`<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&display=swap"><style>${BOOK_CSS}</style>`, { html: true }); } })
      .on("nav.top-links", { element(e) { e.prepend(`<a class="art-nav" href="/articles/">Articles</a><a href="#approach">My approach</a>`, { html: true }); } })
      .on("section.hero p.role", { element(e) { e.remove(); } })
      // No agency name in the hero (tj, 2 Dec 2026). CEA/agency details stay in the footer.
      .on("section.hero span.pill", { text(t) { pill += t.text; if (t.lastInTextNode) { t.replace(pill.replace(/\s*·\s*ERA\b/, "")); pill = ""; } else t.remove(); } })
      .on("section.hero .sticker.s2", { element(e) { e.remove(); } })
      .on("section.hero a.src", { text(t) { src += t.text; if (t.lastInTextNode) { t.replace(src.replace("my ERA agent profile", "my agent profile")); src = ""; } else t.remove(); } })
      .on("section.hero p.h-bio", { text(t) { bio += t.text; if (t.lastInTextNode) { t.replace(bio.replace("HDB upgraders", "upgraders"), { html: true }); bio = ""; } else t.remove(); } })
      .on("section.hero", { element(e) { e.after(BOOK, { html: true }); } })
      .on("section#reviews", { element(e) { e.before(APPROACH, { html: true }); } })
      .on("section#tiktok", { element(e) { if (posts.length) e.before(section(posts), { html: true }); } })
      .on("body", { element(e) { e.append(FAB, { html: true }); } })
      .transform(res);
    const headers = new Headers(out.headers);
    if (preview) { headers.set("x-robots-tag", "noindex"); headers.set("cache-control", "no-store"); }
    return new Response(out.body, { status: out.status, headers });
  }
};
export default {
  async fetch(request, env, ctx) {
    const res = await handler.fetch(request, env, ctx);
    const path = new URL(request.url).pathname;
    if (request.method !== "GET" || res.status !== 200 || !(res.headers.get("content-type") || "").includes("text/html")) return res;
    if (/^\/(classic\/?|home-preview)$/.test(path)) return res; // tj's preview copies are not counted
    return new HTMLRewriter().on("head", { element(e) { e.append(ANALYTICS, { html: true }); } }).transform(res);
  }
};
