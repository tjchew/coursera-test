// newlaunch.rsvp/ homepage wrapper. The homepage itself is still served by the "huathappens" Worker (static assets);
// this Worker calls it through a service binding (SITE) and adds:
//   1) an "Articles" link at the top right, 2) a "Latest articles" row just above the TikTok section.
// Articles come from articles/index.json on GitHub Pages, so new articles appear here automatically.
// Routes: newlaunch.rsvp/ (live) and newlaunch.rsvp/home-preview (preview, noindex),
//         newlaunch.rsvp/robots.txt and newlaunch.rsvp/sitemap.xml (SEO, see below).
// Rollback: point the newlaunch.rsvp/ route back to the "huathappens" Worker.
const FEED = "https://tjchew.github.io/coursera-test/articles/index.json";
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
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/robots.txt") return new Response(ROBOTS, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
    if (url.pathname === "/sitemap.xml") return sitemap();
    const preview = url.pathname === "/home-preview";
    if (url.pathname !== "/" && !preview) return env.SITE.fetch(request);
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
      .on("head", { element(e) { e.append(`<style>${CSS}</style>`, { html: true }); } })
      .on("nav.top-links", { element(e) { e.prepend(`<a class="art-nav" href="/articles/">Articles</a>`, { html: true }); } })
      .on("section.hero p.role", { element(e) { e.remove(); } })
      // No agency name in the hero (tj, 2 Dec 2026). CEA/agency details stay in the footer.
      .on("section.hero span.pill", { text(t) { pill += t.text; if (t.lastInTextNode) { t.replace(pill.replace(/\s*·\s*ERA\b/, "")); pill = ""; } else t.remove(); } })
      .on("section.hero .sticker.s2", { element(e) { e.remove(); } })
      .on("section.hero a.src", { text(t) { src += t.text; if (t.lastInTextNode) { t.replace(src.replace("my ERA agent profile", "my agent profile")); src = ""; } else t.remove(); } })
      .on("section.hero p.h-bio", { text(t) { bio += t.text; if (t.lastInTextNode) { t.replace(bio.replace("HDB upgraders", "upgraders"), { html: true }); bio = ""; } else t.remove(); } })
      .on("section#reviews", { element(e) { e.before(APPROACH, { html: true }); } })
      .on("section#tiktok", { element(e) { if (posts.length) e.before(section(posts), { html: true }); } })
      .transform(res);
    const headers = new Headers(out.headers);
    if (preview) { headers.set("x-robots-tag", "noindex"); headers.set("cache-control", "no-store"); }
    return new Response(out.body, { status: out.status, headers });
  }
};
