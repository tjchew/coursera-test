#!/usr/bin/env node
// Builds newlaunch.rsvp/articles from Markdown. No dependencies: `node articles-src/build.mjs`
// Input:  articles-src/posts/*.md  (frontmatter + Markdown body; see TEMPLATE.md)
// Output: articles/index.html and articles/<slug>/index.html (committed; served by GitHub Pages)
// Only posts with `status: published` appear on the index and get a page.
// `node articles-src/build.mjs --preview <slug>` writes articles-src/preview/<slug>.html for any status.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, existsSync, cpSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(ROOT, "articles-src", "posts");
const OUT = join(ROOT, "articles");
const SITE = "https://newlaunch.rsvp";
const SITE_NAME = "TJ Chew · Singapore new launches explained";
// SEO: GitHub Pages (tjchew.github.io/coursera-test/articles/) serves the same HTML that newlaunch.rsvp/articles proxies.
// Every page already carries <link rel="canonical"> to newlaunch.rsvp. Setting this to true also adds a
// <meta name="robots" content="noindex" data-origin-only> that the articles-page Worker strips on newlaunch.rsvp,
// so only the github.io copy is noindexed. ONLY turn on after the updated cloudflare/articles-page.js is deployed,
// otherwise newlaunch.rsvp itself would be noindexed.
const ORIGIN_NOINDEX = false;

// ---------- frontmatter ----------
function parseFile(text, file) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`${file}: missing --- frontmatter ---`);
  const meta = {};
  for (const line of m[1].split("\n")) {
    const kv = line.match(/^([a-z_]+):\s*(.*)$/);
    if (!kv) continue;
    let v = kv[2].trim();
    if (/^".*"$/.test(v)) v = v.slice(1, -1);
    if (/^\[.*\]$/.test(v)) v = v.slice(1, -1).split(",").map(s => s.trim().replace(/^"|"$/g, "")).filter(Boolean);
    meta[kv[1]] = v;
  }
  for (const k of ["title", "slug", "date", "description", "status"]) if (!meta[k]) throw new Error(`${file}: frontmatter needs "${k}"`);
  if (!/^[a-z0-9-]+$/.test(meta.slug)) throw new Error(`${file}: slug must be lowercase-with-dashes`);
  return { meta, body: m[2] };
}

// ---------- tiny Markdown ----------
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
function inline(s) {
  s = esc(s);
  s = s.replace(/`([^`]+)`/g, "<code>$1</code>");
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => {
    const ext = /^https?:/.test(u);
    return `<a href="${u}"${ext ? ' target="_blank" rel="noopener"' : ""}>${t}</a>`;
  });
  s = s.replace(/\[\^(\d+)\]/g, '<sup class="cite"><a href="#src-$1">[$1]</a></sup>');
  s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>");
  return s;
}
function slugify(s) { return s.toLowerCase().replace(/<[^>]+>/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
function markdown(md) {
  const lines = md.replace(/\r/g, "").split("\n");
  const out = []; const toc = [];
  let i = 0;
  const isBlockStart = l => /^(#{2,4} |[-*] |\d+\. |> |\||:::|!\[|~ |---\s*$)/.test(l);
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    let m;
    if ((m = l.match(/^(#{2,4}) (.*)$/))) {
      const lvl = m[1].length, txt = inline(m[2]), id = slugify(m[2]);
      if (lvl === 2) toc.push({ id, txt });
      out.push(`<h${lvl} id="${id}">${txt}</h${lvl}>`); i++; continue;
    }
    if (/^---\s*$/.test(l)) { out.push("<hr>"); i++; continue; }
    if (/^~ /.test(l)) { out.push(`<p class="fine">${inline(l.slice(2))}</p>`); i++; continue; }
    if ((m = l.match(/^:::\s*(\w+)\s*(.*)$/))) { // ::: note Title ... :::
      const kind = m[1], title = m[2]; const buf = []; i++;
      while (i < lines.length && !/^:::\s*$/.test(lines[i])) buf.push(lines[i++]);
      i++;
      if (kind === "stats") { out.push(statsBlock(buf)); continue; }
      if (kind === "bars") { out.push(barsBlock(title, buf)); continue; }
      out.push(`<aside class="box box-${kind}">${title ? `<p class="box-t">${inline(title)}</p>` : ""}${markdown(buf.join("\n")).html}</aside>`);
      continue;
    }
    if ((m = l.match(/^!\[(.*)\]\(svg:([^)\s]+)\)$/))) { // inline an SVG from articles-src/
      const svg = readFileSync(join(ROOT, "articles-src", m[2]), "utf8").replace(/<\?xml[^>]*>/, "");
      out.push(`<figure class="svgfig" role="img" aria-label="${esc(m[1])}">${svg}<figcaption>${inline(m[1])}</figcaption></figure>`); i++; continue;
    }
    if ((m = l.match(/^!\[(.*)\]\(([^)\s]+)\)$/))) {
      const alt = m[1].replace(/\[\^\d+\]/g, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
      out.push(`<figure class="imgfig"><img src="${imgSrc(m[2])}" alt="${esc(alt)}" loading="lazy"><figcaption>${inline(m[1])}</figcaption></figure>`); i++; continue;
    }
    if (/^> /.test(l)) {
      const buf = []; while (i < lines.length && /^> ?/.test(lines[i])) buf.push(lines[i++].replace(/^> ?/, ""));
      out.push(`<blockquote>${markdown(buf.join("\n")).html}</blockquote>`); continue;
    }
    if (/^\|/.test(l)) {
      const rows = []; while (i < lines.length && /^\|/.test(lines[i])) rows.push(lines[i++]);
      const cells = r => r.replace(/^\||\|$/g, "").split("|").map(c => c.trim());
      const head = cells(rows[0]); const body = rows.slice(/^\|[\s:-]+\|/.test(rows[1] || "") ? 2 : 1);
      out.push(`<div class="tbl"><table><thead><tr>${head.map(c => `<th>${inline(c)}</th>`).join("")}</tr></thead><tbody>${body.map(r => `<tr>${cells(r).map(c => `<td>${inline(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`);
      continue;
    }
    if (/^([-*]|\d+\.) /.test(l)) {
      const ordered = /^\d+\./.test(l); const items = [];
      while (i < lines.length && /^([-*]|\d+\.) /.test(lines[i])) {
        let it = lines[i++].replace(/^([-*]|\d+\.) /, "");
        while (i < lines.length && /^ {2,}\S/.test(lines[i])) it += " " + lines[i++].trim();
        items.push(`<li>${inline(it)}</li>`);
      }
      out.push(`<${ordered ? "ol" : "ul"}>${items.join("")}</${ordered ? "ol" : "ul"}>`); continue;
    }
    const buf = [];
    while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i])) buf.push(lines[i++]);
    if (!buf.length) buf.push(lines[i++]); // never loop on an unrecognised block line
    out.push(`<p>${inline(buf.join(" "))}</p>`);
  }
  return { html: out.join("\n"), toc };
}

// ::: stats            (one per line: "Big number | label")
function statsBlock(rows) {
  const items = rows.filter(r => r.trim()).map(r => r.split("|").map(c => c.trim()));
  return `<div class="stats">${items.map(([n, l]) => `<div class="stat"><b>${inline(n)}</b><span>${inline(l || "")}</span></div>`).join("")}</div>`;
}
// ::: bars Eyebrow | Caption | Note under chart
// Label | value or low-high | shown text | flags (optional): hl (sunset highlight), muted (hatched), c1..c6 (one colour per project)
// A line "--- Group label" draws a divider with an optional label, to separate projects or groups.
function barsBlock(head, rows) {
  const [eyebrow, caption, note] = head.split("|").map(c => (c || "").trim());
  const items = rows.filter(r => r.trim()).map(r => {
    const g = r.match(/^---\s*(.*)$/); if (g) return { divider: true, label: g[1] };
    const [label, v, shown, ...flags] = r.split("|").map(c => c.trim());
    const [lo, hi] = v.includes("-") ? v.split("-").map(Number) : [0, Number(v)];
    const colour = flags.find(f => /^c[1-6]$/.test(f));
    return { label, lo, hi, shown: shown || v, cls: flags.includes("hl") ? "hl" : flags.includes("muted") ? "mu" : colour || "" };
  });
  const max = Math.max(...items.filter(x => !x.divider).map(x => x.hi)) * 1.02;
  const pct = v => (v / max * 100).toFixed(1) + "%";
  const bars = items.map(x => x.divider ? `<div class="bar-div">${x.label ? `<span>${inline(x.label)}</span>` : ""}</div>` : `<div class="bar-row"><span class="bar-l">${inline(x.label)}<b>${inline(x.shown)}</b></span><span class="bar-t">${x.lo ? `<i class="base${x.cls && x.cls !== "hl" && x.cls !== "mu" ? " b" + x.cls : ""}" style="width:${pct(x.lo)}"></i>` : ""}<i class="${x.cls}" style="width:${pct(x.hi - x.lo)}"></i></span></div>`).join("");
  return `<figure class="chart"><p class="eyebrow">${inline(eyebrow)}</p>${caption ? `<p class="chart-c">${inline(caption)}</p>` : ""}<div class="bars">${bars}</div>${note ? `<figcaption>${inline(note)}</figcaption>` : ""}</figure>`;
}
// Sources: a final "## Sources" section whose list items become numbered, anchorable references.
function sourcesIds(html) {
  return html.replace(/(<h2 id="sources">[\s\S]*?<ol>)([\s\S]*?)(<\/ol>)/, (_, a, list, c) => {
    let n = 0; return a + list.replace(/<li>/g, () => `<li id="src-${++n}">`) + c;
  });
}
const fmtDate = d => new Date(d + "T00:00:00+08:00").toLocaleDateString("en-SG", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Singapore" });
const readMins = md => Math.max(1, Math.round(md.split(/\s+/).length / 220));

// ---------- page shell (matches newlaunch.rsvp homepage) ----------
const CSS = `
:root{--bg:#fff6ec;--card:#fff;--ink:#1b1433;--ink-2:#4a4366;--muted:#6f6888;--pink:#ff3d7f;--pink-d:#e0195f;--orange:#ff8a1f;--yellow:#ffd23f;--violet:#7b5cff;--sky:#3db8ff;--mint:#2fd39a;--line:rgba(27,20,51,.1);--sunset:linear-gradient(120deg,#ff3d7f 0%,#ff8a1f 55%,#ffd23f 100%);--shadow:0 1px 2px rgba(27,20,51,.06),0 12px 32px -12px rgba(27,20,51,.18);--head:"Bricolage Grotesque",-apple-system,"Segoe UI",sans-serif;--body:"Plus Jakarta Sans",-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font-family:var(--body);-webkit-font-smoothing:antialiased;overflow-x:hidden;line-height:1.65}
a{color:inherit}img{max-width:100%;height:auto}
.wrap{width:100%;max-width:1160px;margin:0 auto;padding:0 16px}
.narrow{max-width:720px}
.blobs{position:absolute;inset:0 0 auto 0;height:700px;overflow:hidden;pointer-events:none;z-index:0}
.blobs i{position:absolute;border-radius:50%;filter:blur(70px);opacity:.55}
.blobs i:nth-child(1){width:420px;height:420px;background:#ffc2d6;top:-120px;right:-80px}
.blobs i:nth-child(2){width:360px;height:360px;background:#cfe9ff;top:260px;left:-160px}
.top{position:relative;z-index:2;display:flex;align-items:center;justify-content:space-between;padding:18px 0}
.logo{font-family:var(--head);font-weight:800;font-size:22px;letter-spacing:-.02em;text-decoration:none}
.logo span{background:var(--sunset);-webkit-background-clip:text;background-clip:text;color:transparent}
.top-links{display:flex;align-items:center;gap:18px;font-size:14px;font-weight:500}
.top-links a{text-decoration:none;color:var(--ink-2)}.top-links a:hover,.top-links a[aria-current]{color:var(--pink-d)}
main{position:relative;z-index:1}
.pill{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:700;letter-spacing:.04em;padding:6px 11px;border-radius:999px;background:#fff;box-shadow:var(--shadow);text-decoration:none}
.pill .dot{width:8px;height:8px;border-radius:50%;background:var(--mint);box-shadow:0 0 0 3px rgba(47,211,154,.25)}
h1{font-family:var(--head);font-weight:800;font-size:clamp(34px,7vw,60px);line-height:1;letter-spacing:-.035em;margin:16px 0 14px}
h1 .grad{background:var(--sunset);-webkit-background-clip:text;background-clip:text;color:transparent}
h2{font-family:var(--head);font-weight:800;font-size:clamp(24px,4vw,32px);line-height:1.1;letter-spacing:-.025em;margin:44px 0 10px}
h3{font-family:var(--head);font-weight:800;font-size:20px;letter-spacing:-.015em;margin:28px 0 6px}
.lede{font-size:clamp(17px,2.2vw,20px);color:var(--ink-2);margin:0 0 14px}
.meta{font-size:13px;color:var(--muted);display:flex;flex-wrap:wrap;gap:6px 14px}
article p,article li{font-size:17px}
article p{margin:0 0 16px}
article ul,article ol{padding-left:22px;margin:0 0 18px}article li{margin:0 0 8px}
article a{color:var(--pink-d);text-underline-offset:3px}
article strong{color:var(--ink)}
sup.cite a{text-decoration:none;font-size:11px;font-weight:700;color:var(--violet)}
blockquote{margin:22px 0;padding:4px 0 4px 18px;border-left:4px solid var(--orange);color:var(--ink-2);font-size:18px}
.box{background:#fff;border-radius:20px;box-shadow:var(--shadow);padding:18px 20px 4px;margin:24px 0}
.box-t{font-family:var(--head);font-weight:800;font-size:17px;margin:0 0 8px}
.box-warn{border-left:5px solid var(--orange)}.box-note{border-left:5px solid var(--sky)}.box-key{border-left:5px solid var(--mint)}
.tbl{overflow-x:auto;margin:0 0 22px;background:#fff;border-radius:18px;box-shadow:var(--shadow)}
table{border-collapse:collapse;width:100%;font-size:15px}
th,td{text-align:left;padding:11px 14px;border-bottom:1px solid var(--line);vertical-align:top}
th{font-weight:700;background:rgba(255,138,31,.08)}tr:last-child td{border-bottom:0}
figure{margin:24px 0}figure img{border-radius:18px}figcaption{font-size:13px;color:var(--muted);margin-top:6px}
hr{border:0;border-top:1px solid var(--line);margin:36px 0}
#sources+ol li{font-size:14px;color:var(--ink-2)}
.toc{background:#fff;border-radius:20px;box-shadow:var(--shadow);padding:16px 20px;margin:26px 0}
.toc p{font-weight:700;margin:0 0 6px;font-size:14px}.toc ol{margin:0;padding-left:20px}.toc li{font-size:15px;margin:3px 0}.toc a{color:var(--ink-2);text-decoration:none}.toc a:hover{color:var(--pink-d)}
.cta{background:var(--ink);color:#fff;border-radius:26px;padding:26px 22px;margin:40px 0 10px}
.cta h2{margin:0 0 6px;color:#fff}.cta p{color:#d9d4ea;margin:0 0 16px;font-size:16px}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:50px;padding:0 22px;border-radius:999px;text-decoration:none;font-weight:700;font-size:15px;transition:transform .15s}
.btn:hover{transform:translateY(-2px)}.btn.wa{background:#25d366;color:#08331b}
.disc{font-size:12.5px;color:var(--muted);line-height:1.6;margin:28px 0 0}
.cards{display:grid;grid-template-columns:1fr;gap:18px;margin:26px 0 10px}
@media(min-width:720px){.cards{grid-template-columns:1fr 1fr}}
a.card{display:flex;flex-direction:column;gap:8px;text-decoration:none;background:var(--card);border-radius:26px;box-shadow:var(--shadow);padding:22px;transition:transform .15s,box-shadow .15s}
a.card:hover{transform:translateY(-4px)}
a.card .k{font-size:12px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--pink-d)}
a.card h3{margin:0;font-size:22px;line-height:1.15}a.card p{margin:0;color:var(--ink-2);font-size:15px}
a.card .more{margin-top:auto;font-weight:700;font-size:14px}
.chart{background:#fff;border-radius:22px;box-shadow:var(--shadow);padding:18px 18px 14px;margin:26px 0}
.eyebrow{font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--pink-d);margin:0 0 4px!important}
.chart-c{font-family:var(--head);font-weight:800;font-size:18px;line-height:1.25;margin:0 0 14px!important}
.bar-row{display:grid;grid-template-columns:minmax(0,34%) minmax(0,1fr);gap:10px;align-items:center;margin:0 0 10px}
@media(max-width:560px){.bar-row{grid-template-columns:1fr;gap:4px;margin-bottom:12px}}
.bar-l{font-size:14px;color:var(--ink-2);line-height:1.3}.bar-l b{display:block;color:var(--ink);font-size:14px}
.bar-t{display:flex;align-items:center;min-width:0;background:rgba(27,20,51,.04);border-radius:7px}
.bar-t i{display:block;height:22px;border-radius:7px;background:#c9c3dc;flex:none;min-width:4px}
.bar-t i.base{background:#ffe1c4;border-radius:7px 0 0 7px}.bar-t i.base+i{border-radius:0 7px 7px 0}.bar-t i.hl{background:var(--sunset)}.bar-t i.mu{background:repeating-linear-gradient(135deg,#ffd9b0 0 6px,#ffe9d2 6px 12px)}
.bar-t i.c1{background:#e0195f}.bar-t i.c2{background:#7b5cff}.bar-t i.c3{background:#1f9de0}.bar-t i.c4{background:#18a878}.bar-t i.c5{background:#f2a20c}.bar-t i.c6{background:#8a8273}
.bar-t i.base.bc1{background:#f9c4d6}.bar-t i.base.bc2{background:#ddd4ff}.bar-t i.base.bc3{background:#c6e7f8}.bar-t i.base.bc4{background:#c3eedc}.bar-t i.base.bc5{background:#fde5b5}.bar-t i.base.bc6{background:#e2ddd3}
.bar-div{border-top:1px dashed rgba(27,20,51,.22);margin:14px 0 10px;padding-top:8px}.bar-div span{font-size:11.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
.bars>.bar-div:first-child{border-top:0;margin-top:0;padding-top:0}
.chart figcaption{border-top:1px solid var(--line);padding-top:10px;margin-top:6px;font-size:13px;color:var(--muted)}
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin:24px 0}
.stat{background:linear-gradient(120deg,#e0195f 0%,#f2631c 100%);border-radius:20px;box-shadow:var(--shadow);padding:16px 16px 14px}
.stat b{display:block;font-family:var(--head);font-weight:800;font-size:28px;letter-spacing:-.02em;line-height:1.05;color:#fff}
.stat span{display:block;font-size:13.5px;color:#fff;font-weight:500;margin-top:6px;line-height:1.4}
.cta{display:flex;gap:20px;align-items:center}
.cta-face{width:130px;height:170px;object-fit:cover;object-position:50% 8%;border-radius:20px;flex:none;background:#000}
@media(max-width:560px){.cta{flex-direction:column;align-items:flex-start}.cta-face{width:96px;height:120px}}
.fine{font-size:12.5px!important;color:var(--muted);line-height:1.55;margin:8px 0 14px!important}
.svgfig{background:#fff;border-radius:22px;box-shadow:var(--shadow);padding:16px;margin:26px 0}
.svgfig svg{width:100%;height:auto;display:block}
.svgfig figcaption{border-top:1px solid var(--line);padding-top:10px;margin-top:10px}
.cover{margin:6px 0 18px}.cover img{width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:24px;box-shadow:var(--shadow);display:block;background:#e9e3f2}
.cover figcaption{font-size:12px}
.imgfig{background:#fff;border-radius:22px;box-shadow:var(--shadow);padding:10px 10px 12px;margin:26px 0}.imgfig img{border-radius:14px;display:block;width:100%}.imgfig figcaption{padding:0 6px}
a.card .card-img{width:calc(100% + 44px);margin:-22px -22px 6px;aspect-ratio:16/9;object-fit:cover;border-radius:26px 26px 0 0;max-width:none}
a.card{overflow:hidden}
.empty{color:var(--muted)}
footer{position:relative;z-index:1;padding:26px 0 36px;color:var(--muted);font-size:12px;line-height:1.7;text-align:center}
`;
const FONTS = `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,800&family=Plus+Jakarta+Sans:wght@400;500;700&display=swap" rel="stylesheet">`;
const WA = "https://wa.me/6591805759";
function shell({ title, description, url, ogType = "website", body, robots, jsonld, ogImage, extraHead = "" }) {
  const ld = jsonld ? (Array.isArray(jsonld) ? jsonld : [jsonld]) : [];
  return `<!doctype html>
<html lang="en-SG">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${robots ? `<meta name="robots" content="${robots}">\n` : ORIGIN_NOINDEX ? `<meta name="robots" content="noindex, follow" data-origin-only>\n` : ""}<link rel="canonical" href="${url}">
<link rel="alternate" type="application/rss+xml" title="TJ Chew articles" href="${SITE}/articles/feed.xml">
<meta property="og:site_name" content="${esc(SITE_NAME)}">
<meta property="og:locale" content="en_SG">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="${ogType}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${ogImage || SITE + "/tj/og.jpg"}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#fff6ec">
${extraHead}
${FONTS}
<style>${CSS}</style>
${ld.map(j => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, "\\u003c")}</script>\n`).join("")}</head>
<body>
<div class="blobs" aria-hidden="true"><i></i><i></i></div>
<div class="wrap">
<header class="top"><a class="logo" href="/">TJ <span>Chew</span></a>
<nav class="top-links"><a href="/articles/" ${url.endsWith("/articles/") ? 'aria-current="page"' : ""}>Articles</a><a href="${WA}">WhatsApp</a></nav></header>
</div>
<main>${body}</main>
<footer>TJ Chew · CEA Reg. R067711F<br>ERA Realty Network Pte Ltd · CEA Licence L3002382K</footer>
</body>
</html>
`;
}
// TJ's photo: inlined in previews (so the local file shows it), served from /articles/img/ when live.
let FACE = "/articles/img/tj-chew.jpg";
let PREVIEW = false;
// Local images live in articles-src/img/ and are referenced as img/<file>. Live: /articles/img/<file>. Preview: inlined.
function imgSrc(src) {
  if (!src.startsWith("img/")) return src;
  if (!PREVIEW) return "/articles/" + src;
  const ext = src.split(".").pop().toLowerCase();
  return `data:image/${ext === "jpg" ? "jpeg" : ext};base64,` + readFileSync(join(ROOT, "articles-src", src)).toString("base64");
}
const DISCLAIMER = `<p class="disc">This article is general information, not financial, legal or tax advice, and not an offer or invitation to buy. Figures are from the sources cited and may change; prices, availability and timelines are set by the developer and are subject to change. Please verify details with the developer's official materials and get advice for your own situation.</p>`;

function articlePage(meta, md) {
  const url = `${SITE}/articles/${meta.slug}/`;
  const { html, toc } = markdown(md);
  const draft = meta.status !== "published";
  const body = `<div class="wrap narrow"><article>
${draft ? `<p class="pill" style="background:#ffe7a3">DRAFT · not published · for review</p>` : ""}
<p><a class="pill" href="/articles/"><span class="dot"></span>${esc(meta.category || "Articles")}</a></p>
<h1>${inline(meta.title)}</h1>
${meta.cover ? `<figure class="cover"><img src="${imgSrc(meta.cover)}" alt="${esc(meta.cover_alt || "")}" fetchpriority="high"><figcaption>${inline(meta.cover_credit || "")}</figcaption></figure>` : ""}
<p class="lede">${inline(meta.description)}</p>
<p class="meta"><span>By TJ Chew</span><span>${fmtDate(meta.date)}</span>${meta.updated ? `<span>Updated ${fmtDate(meta.updated)}</span>` : ""}<span>${readMins(md)} min read</span></p>
${toc.length > 2 ? `<nav class="toc"><p>In this article</p><ol>${toc.filter(t => t.id !== "sources").map(t => `<li><a href="#${t.id}">${t.txt}</a></li>`).join("")}</ol></nav>` : ""}
${(() => {
  const cta = `<section class="cta"><img class="cta-face" src="${FACE}" alt="TJ Chew, ERA property agent" loading="lazy"><div><h2>Want the numbers for your situation?</h2><p>Tell me your budget and timeline and I'll walk you through whether this launch fits, with no hard sell.</p><a class="btn wa" href="${WA}?text=${encodeURIComponent(`Hi TJ, I read your article on ${meta.project || meta.title}`)}">WhatsApp TJ</a></div></section>`;
  const h = sourcesIds(html);
  return h.includes('<h2 id="sources">') ? h.replace('<h2 id="sources">', cta + '\n<h2 id="sources">') : h + cta;
})()}
${DISCLAIMER}
</article></div>`;
  const image = absImg(meta.cover);
  const person = { "@type": "Person", name: "TJ Chew", url: SITE + "/", jobTitle: "Property agent (CEA Reg. R067711F)", worksFor: { "@type": "RealEstateAgent", name: "ERA Realty Network Pte Ltd" } };
  return shell({
    // seo_title / seo_description (optional frontmatter) let the search snippet lead with the project name.
    title: meta.seo_title || `${meta.title} | TJ Chew`, description: meta.seo_description || meta.description, url, ogType: "article", body,
    ogImage: image, robots: draft ? "noindex,nofollow" : null,
    extraHead: `<meta property="article:published_time" content="${meta.date}T09:00:00+08:00">\n<meta property="article:modified_time" content="${meta.updated || meta.date}T09:00:00+08:00">\n<meta name="author" content="TJ Chew">`,
    jsonld: [
      { "@context": "https://schema.org", "@type": "Article", headline: meta.title.slice(0, 110), description: meta.seo_description || meta.description,
        image: image ? [image] : undefined, datePublished: `${meta.date}T09:00:00+08:00`, dateModified: `${meta.updated || meta.date}T09:00:00+08:00`,
        author: person, publisher: person, mainEntityOfPage: { "@type": "WebPage", "@id": url }, inLanguage: "en-SG",
        articleSection: meta.category, about: meta.project ? { "@type": "Place", name: meta.project, address: { "@type": "PostalAddress", addressCountry: "SG" } } : undefined,
        keywords: meta.keywords || undefined },
      { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE + "/" },
        { "@type": "ListItem", position: 2, name: "Articles", item: SITE + "/articles/" },
        { "@type": "ListItem", position: 3, name: meta.project || meta.title, item: url } ] },
    ],
  });
}
function indexPage(posts) {
  const url = `${SITE}/articles/`;
  const cards = posts.map(({ meta, body }) => `<a class="card" href="/articles/${meta.slug}/">${meta.cover ? `<img class="card-img" src="${imgSrc(meta.cover)}" alt="" loading="lazy">` : ""}<span class="k">${esc(meta.category || "Article")} · ${fmtDate(meta.date)}</span><h3>${inline(meta.title)}</h3><p>${inline(meta.description)}</p><span class="more">Read · ${readMins(body)} min →</span></a>`).join("\n");
  const body = `<div class="wrap"><section style="padding:18px 0 10px">
<span class="pill"><span class="dot"></span>Articles</span>
<h1>New launches, <span class="grad">explained straight.</span></h1>
<p class="lede" style="max-width:640px">Plain-English breakdowns of Singapore new launches and the market: what the numbers say, who a project suits, and what to check before you commit.</p>
<div class="cards">${cards || `<p class="empty">First articles coming soon.</p>`}</div>
${DISCLAIMER}
</section></div>`;
  return shell({ title: "Singapore new launch reviews and market articles | TJ Chew", description: "Plain-English reviews of upcoming Singapore new launch condos and ECs: land prices, likely launch prices, harmonised psf comparisons, schools and who each project suits. By TJ Chew.", url, body,
    jsonld: { "@context": "https://schema.org", "@type": "Blog", name: SITE_NAME, url, inLanguage: "en-SG", author: { "@type": "Person", name: "TJ Chew", url: SITE + "/" },
      blogPost: posts.map(({ meta }) => ({ "@type": "BlogPosting", headline: meta.title.slice(0, 110), url: `${SITE}/articles/${meta.slug}/`, datePublished: meta.date })) } });
}
const absImg = src => !src ? null : /^https?:/.test(src) ? src : SITE + "/articles/" + src;
const xmlEsc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// sitemap.xml lives at /articles/sitemap.xml (the Worker only serves /articles*). Submit it in Google Search Console.
function sitemap(posts) {
  const urls = [{ loc: `${SITE}/articles/`, lastmod: posts.map(p => p.meta.updated || p.meta.date).sort().pop() }]
    .concat(posts.map(({ meta }) => ({ loc: `${SITE}/articles/${meta.slug}/`, lastmod: meta.updated || meta.date, img: absImg(meta.cover) })));
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.map(u => `<url><loc>${u.loc}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ""}${u.img ? `<image:image><image:loc>${xmlEsc(u.img)}</image:loc></image:image>` : ""}</url>`).join("\n")}
</urlset>
`;
}
function feed(posts) {
  const rfc = d => new Date(d + "T09:00:00+08:00").toUTCString();
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>${xmlEsc(SITE_NAME)}</title><link>${SITE}/articles/</link><language>en-sg</language>
<description>Plain-English reviews of Singapore new launches and the property market by TJ Chew.</description>
<atom:link href="${SITE}/articles/feed.xml" rel="self" type="application/rss+xml"/>
${posts.map(({ meta }) => `<item><title>${xmlEsc(meta.title)}</title><link>${SITE}/articles/${meta.slug}/</link><guid>${SITE}/articles/${meta.slug}/</guid><pubDate>${rfc(meta.date)}</pubDate><description>${xmlEsc(meta.description)}</description></item>`).join("\n")}
</channel></rss>
`;
}

// ---------- run ----------
const posts = readdirSync(SRC).filter(f => f.endsWith(".md")).map(f => ({ file: f, ...parseFile(readFileSync(join(SRC, f), "utf8"), f) }));
const pv = process.argv.indexOf("--preview");
if (pv > -1) {
  const slug = process.argv[pv + 1]; const p = posts.find(p => p.meta.slug === slug);
  if (!p) throw new Error(`no post with slug ${slug}`);
  PREVIEW = true;
  FACE = "data:image/jpeg;base64," + readFileSync(join(ROOT, "articles-src", "img", "tj-chew.jpg")).toString("base64");
  const dir = join(ROOT, "articles-src", "preview"); mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `${slug}.html`), articlePage(p.meta, p.body));
  console.log(`preview: articles-src/preview/${slug}.html`);
} else {
  const live = posts.filter(p => p.meta.status === "published").sort((a, b) => b.meta.date.localeCompare(a.meta.date));
  if (existsSync(OUT)) rmSync(OUT, { recursive: true });
  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, "index.html"), indexPage(live));
  cpSync(join(ROOT, "articles-src", "img"), join(OUT, "img"), { recursive: true });
  writeFileSync(join(OUT, "sitemap.xml"), sitemap(live));
  writeFileSync(join(OUT, "feed.xml"), feed(live));
  for (const p of live) { mkdirSync(join(OUT, p.meta.slug), { recursive: true }); writeFileSync(join(OUT, p.meta.slug, "index.html"), articlePage(p.meta, p.body)); }
  console.log(`built ${live.length} published article(s); ${posts.length - live.length} draft(s) skipped`);
}
