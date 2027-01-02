#!/usr/bin/env node
// Builds newlaunch.rsvp/articles from Markdown. No dependencies: `node articles-src/build.mjs`
// Input:  articles-src/posts/*.md  (frontmatter + Markdown body; see TEMPLATE.md)
// Output: articles/index.html and articles/<slug>/index.html (committed; served by GitHub Pages)
// Only posts with `status: published` appear on the index and get a page.
// `node articles-src/build.mjs --preview <slug>` writes articles-src/preview/<slug>.html for any status.
import { readFileSync, writeFileSync as rawWrite, mkdirSync, readdirSync, rmSync, existsSync, cpSync } from "node:fs";
import { join, dirname } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { redTheme } from "./palette.mjs";

// Site colours: red, pink and gold on cream (25 Dec 2026, palette.mjs). Posts and templates still hold the olive hexes of 24 Dec; palette.mjs converts them on write.
// Safety net: any old-palette colour (pink, violet, orange, cream) that sneaks in from a branch written before the recolour is converted on every build.
const LEGACY_COLOURS = {"#fff6ec": "#e9e6e0", "#1b1433": "#1f2c25", "#4a4366": "#3a4540", "#6f6888": "#5b6560", "#6b6680": "#5b6560", "#ff3d7f": "#837538", "#e0195f": "#6b5f2a", "#ff8a1f": "#9b8e5c", "#ffd23f": "#cfc59a", "#7b5cff": "#4a615b", "#3db8ff": "#6f8a82", "#2fd39a": "#2f4838", "#18a878": "#3d5a4e", "#1f9de0": "#4a615b", "#1566a8": "#2f4838", "#8fcdf0": "#a9bdb7", "#f2a20c": "#9b8e5c", "#fa7e1e": "#837538", "#f2631c": "#837538", "#b4560a": "#5a4d17", "#fff1f5": "#f1eedf", "#fff3ea": "#f1eedf", "#fff1e3": "#efeadb", "#ffe9d2": "#ece6cf", "#ffe7a3": "#e6dfc0", "#ffe1e6": "#ebe6d3", "#ffe1c4": "#e6dfc0", "#ffd9b0": "#dcd3a8", "#ffc2d6": "#dcd3a8", "#fde5b5": "#e6dfc0", "#f9c4d6": "#dcd3a8", "#cfe9ff": "#d5ddd9", "#c6e7f8": "#cfdad6", "#e6f9f1": "#e1e8e3", "#d6f5e7": "#dfe6e1", "#c3eedc": "#cfdad6", "#ddd4ff": "#dcd8cf", "#d9d3e6": "#d0ccc3", "#e9e3f2": "#e1ddd4", "#c9c3dc": "#c9c5ba", "#d9d4ea": "#d0ccc3", "#d9d1e6": "#d0ccc3", "#cfc9e6": "#d0ccc3", "#b9b2c9": "#c9c5ba", "#1d1530": "#17231c", "#12875f": "#2f4838", "#0f7a54": "#2f4838", "#0d6e4c": "#2f4838", "#08331b": "#14221a"};
const theme = html => redTheme(html.replace(/#[0-9a-fA-F]{6}\b/g, m => LEGACY_COLOURS[m.toLowerCase()] || m).replace(/rgba\(27,20,51/g, "rgba(31,44,37").replace(/rgba\(47,211,154/g, "rgba(47,72,56").replace(/rgba\(255,138,31/g, "rgba(155,142,92"));
const writeFileSync = (file, data) => rawWrite(file, /\.html$/.test(String(file)) ? theme(data) : data);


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
const ORIGIN_NOINDEX = true; // on since 2026-12-01 (live articles-page Worker checked to strip the marker)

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
    // A link to one of our articles that is not live yet shows as plain text on the live site;
    // it turns into a link on the next build after that article is published.
    const own = u.match(/^\/articles\/([a-z0-9-]+)\/?(#.*)?$/);
    if (own && !PREVIEW && typeof posts !== "undefined" && !posts.some(p => p.meta.slug === own[1] && p.meta.status === "published")) return t;
    return `<a href="${u}"${ext ? ' target="_blank" rel="noopener"' : ""}>${t}</a>`;
  });
  s = s.replace(/\[\^(\d+)\]/g, '<sup class="cite"><a href="#src-$1">[$1]</a></sup>');
  s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>");
  // colour marks: {red}text{/red}, {green}text{/green}; highlighted + bold: {hl-red}text{/hl-red}, {hl-green}text{/hl-green}
  s = s.replace(/\{(red|green|hl-red|hl-green)\}([\s\S]*?)\{\/\1\}/g, '<span class="t-$1">$2</span>');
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
      if (kind === "range") { out.push(rangeBlock(title, buf)); continue; }
      if (kind === "line") { out.push(lineBlock(title, buf)); continue; }
      if (kind === "split") { out.push(splitBlock(title, buf)); continue; }
      if (kind === "pie") { out.push(pieBlock(title, buf)); continue; }
      if (kind === "score") { out.push(scoreBlock(title, buf)); continue; }
      if (kind === "cols") { out.push(colsBlock(title, buf)); continue; }
      if (kind === "tiles") { out.push(tilesBlock(title, buf)); continue; }
      if (kind === "projects") { out.push(projectsBlock(title)); continue; }
      if (kind === "finder") { out.push(finderBlock(title)); continue; }
      if (kind === "calc") { out.push(calcBlock(title)); continue; }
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

const COLS = { hl: "#837538", c1: "#837538", c2: "#2f4838", c3: "#6f8a82", c4: "#b5a566", c5: "#4a615b", c6: "#8a8273", muted: "#c9c5ba" };
// ::: line Eyebrow | Caption | Note under chart
// x | 2015 | 2016 | ...                 (x-axis labels; the first line)
// format | {v}%                         (optional; {v} is the value, e.g. S${v} or {v}%)
// gap | Label for the shaded area       (optional; shades the space between the first two series)
// Series name | colour flag | 37 | 26 | ...   (blank cell = no data that year)
let lineId = 0;
function lineBlock(head, rows) {
  const [eyebrow, caption, note] = head.split("|").map(c => (c || "").trim());
  let xs = [], fmt = "{v}", gap = "", series = [];
  for (const r of rows.filter(r => r.trim())) {
    const c = r.split("|").map(x => x.trim());
    if (c[0] === "x") xs = c.slice(1);
    else if (c[0] === "format") fmt = c[1];
    else if (c[0] === "gap") gap = c[1] || "Gap";
    else series.push({ name: c[0], col: COLS[c[1]] || COLS.c2, v: c.slice(2).map(x => x === "" ? null : Number(x)) });
  }
  const all = series.flatMap(s => s.v).filter(v => v != null), dec = all.some(v => v % 1) && Math.max(...all) < 1000 ? 1 : 0;
  const f = (v, d = dec) => fmt.replace("{v}", v.toLocaleString("en-SG", { minimumFractionDigits: d, maximumFractionDigits: d }));
  const W = 420, H = 250, m = { l: 14 + 6.6 * f(Math.max(...all), 0).length, r: 14, t: 24, b: 30 };
  const span = Math.max(...all) - Math.min(...all), raw = span / 4, p10 = Math.pow(10, Math.floor(Math.log10(raw))), st = [1, 2, 2.5, 5, 10].map(k => k * p10).find(k => k >= raw);
  const lo = Math.max(0, Math.floor((Math.min(...all) - st * 0.3) / st) * st), hi = Math.ceil(Math.max(...all) / st) * st + (Math.max(...all) % st === 0 ? st * 0.5 : 0);
  const X = i => m.l + (xs.length < 2 ? 0 : i / (xs.length - 1) * (W - m.l - m.r)), Y = v => m.t + (1 - (v - lo) / (hi - lo)) * (H - m.t - m.b);
  let g = "";
  for (let t = lo; t <= hi + 1e-9; t += st) g += `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(t).toFixed(1)}" y2="${Y(t).toFixed(1)}" class="lg"/><text x="${m.l - 6}" y="${(Y(t) + 4).toFixed(1)}" text-anchor="end">${f(t, 0)}</text>`;
  const every = xs.length > 8 ? 2 : 1;
  xs.forEach((x, i) => { if ((xs.length - 1 - i) % every === 0) g += `<text x="${X(i).toFixed(1)}" y="${H - 8}" text-anchor="middle">${esc(/^\d{4}$/.test(x) && xs.length > 6 ? "'" + x.slice(2) : x)}</text>`; });
  if (gap && series.length >= 2) {
    const [a, b] = series, idx = xs.map((_, i) => i).filter(i => a.v[i] != null && b.v[i] != null);
    const d = idx.map((i, k) => `${k ? "L" : "M"}${X(i).toFixed(1)},${Y(a.v[i]).toFixed(1)}`).join("") + idx.slice().reverse().map(i => `L${X(i).toFixed(1)},${Y(b.v[i]).toFixed(1)}`).join("") + "Z";
    g += `<path d="${d}" fill="${a.col}" opacity=".12"/>`;
    // two-sided arrows: the latest gap, and the smallest gap (if it is a different year)
    const mk = "ah" + (++lineId), li = idx[idx.length - 1], mi = idx.reduce((p, i) => (a.v[i] - b.v[i]) < (a.v[p] - b.v[p]) ? i : p, idx[0]);
    g += `<defs><marker id="${mk}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill="#6b5f2a"/></marker></defs>`;
    const arrow = (i, label) => {
      const y1 = Y(a.v[i]) + 4.5, y2 = Y(b.v[i]) - 4.5, mid = (Y(a.v[i]) + Y(b.v[i])) / 2, right = X(i) > W * 0.6, small = Y(b.v[i]) - Y(a.v[i]) < 26;
      if (small) { g += `<text x="${X(i).toFixed(1)}" y="${(Y(a.v[i]) - 10).toFixed(1)}" text-anchor="middle" class="lgap">${esc(label)} ${f(a.v[i] - b.v[i])}</text>`; if (y2 - y1 > 2) g += `<line x1="${X(i).toFixed(1)}" x2="${X(i).toFixed(1)}" y1="${y1.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#6b5f2a" stroke-width="1.6" marker-start="url(#${mk})" marker-end="url(#${mk})"/>`; return; }
      if (y2 - y1 > 6) g += `<line x1="${X(i).toFixed(1)}" x2="${X(i).toFixed(1)}" y1="${y1.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#6b5f2a" stroke-width="1.6" marker-start="url(#${mk})" marker-end="url(#${mk})"/>`;
      g += `<text x="${(X(i) + (right ? -7 : 7)).toFixed(1)}" y="${(mid + 3.5).toFixed(1)}" text-anchor="${right ? "end" : "start"}" class="lgap">${esc(label)} ${f(a.v[i] - b.v[i])}</text>`;
    };
    arrow(li, gap);
  }
  for (const s of series) {
    const pts = s.v.map((v, i) => v == null ? null : [X(i), Y(v), v]);
    let d = "", pen = false; pts.forEach(p => { if (!p) { pen = false; return; } d += `${pen ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`; pen = true; });
    g += `<path d="${d}" fill="none" stroke="${s.col}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
    const ok = pts.filter(Boolean), last = ok[ok.length - 1], peak = ok.reduce((a, b) => b[2] > a[2] ? b : a, ok[0]), low = ok.reduce((a, b) => b[2] < a[2] ? b : a, ok[0]);
    for (const p of ok) g += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.5" fill="#fff" stroke="${s.col}" stroke-width="2"/>`;
    const near = p => p !== last && Math.abs(p[0] - last[0]) < 60;
    const lab = new Set([ok[0], last, ...(near(peak) ? [] : [peak]), ...(series.length < 2 && !near(low) && low !== ok[0] ? [low] : [])]);
    for (const p of lab) { const up = (series.length < 2 && p !== low) || (series.length > 1 && s === series[0]); g += `<text x="${p[0].toFixed(1)}" y="${(p[1] + (up ? -9 : 17)).toFixed(1)}" text-anchor="${p === ok[0] ? "start" : p === ok[ok.length - 1] ? "end" : "middle"}" class="lv" fill="${s.col}">${f(p[2])}</text>`; }
  }
  const keys = series.map(s => `<span><i style="background:${s.col}"></i>${inline(s.name)}</span>`).join("");
  return `<figure class="chart"><p class="eyebrow">${inline(eyebrow)}</p>${caption ? `<p class="chart-c">${inline(caption)}</p>` : ""}${series.length > 1 ? `<p class="lkeys">${keys}</p>` : ""}<svg class="lchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(caption || eyebrow)}">${g}</svg>${note ? `<figcaption>${inline(note)}</figcaption>` : ""}</figure>`;
}
// ::: split Eyebrow | Caption | Note
// Label | value | shown text | colour flag      (one stacked bar showing what a total is made of)
function splitBlock(head, rows) {
  const [eyebrow, caption, note] = head.split("|").map(c => (c || "").trim());
  const it = rows.filter(r => r.trim()).map(r => { const [l, v, sh, fl] = r.split("|").map(x => x.trim()); return { l, v: Number(v), sh: sh || v, col: COLS[fl] || COLS.c2 }; });
  const tot = it.reduce((a, b) => a + b.v, 0);
  const seg = it.map(x => `<i style="width:${Math.max(x.v / tot * 100, 1.2).toFixed(1)}%;background:${x.col}"></i>`).join("");
  const leg = it.map(x => `<li><i style="background:${x.col}"></i><span>${inline(x.l)}</span><b>${inline(x.sh)}</b><em>${Math.round(x.v / tot * 100)}%</em></li>`).join("");
  return `<figure class="chart"><p class="eyebrow">${inline(eyebrow)}</p>${caption ? `<p class="chart-c">${inline(caption)}</p>` : ""}<div class="split">${seg}</div><ul class="split-l">${leg}</ul>${note ? `<figcaption>${inline(note)}</figcaption>` : ""}</figure>`;
}
// ::: pie Eyebrow | Caption | Note | Centre text (optional)
// Label | value | shown text | colour flag      (a donut showing what a total is made of)
function pieBlock(head, rows) {
  const [eyebrow, caption, note, centre] = head.split("|").map(c => (c || "").trim());
  const it = rows.filter(r => r.trim()).map(r => { const [l, v, sh, fl] = r.split("|").map(x => x.trim()); return { l, v: Number(v), sh: sh || v, col: fl === "hl" ? "#837538" : COLS[fl] || COLS.c2 }; });
  const tot = it.reduce((a, b) => a + b.v, 0); let acc = 0;
  const stops = it.map(x => { const a0 = acc; acc += x.v / tot * 100; return `${x.col} ${a0.toFixed(2)}% ${acc.toFixed(2)}%`; }).join(",");
  const leg = it.map(x => `<li><i style="background:${x.col}"></i><span>${inline(x.l)}</span><b>${inline(x.sh)}</b><em>${Math.round(x.v / tot * 100)}%</em></li>`).join("");
  return `<figure class="chart"><p class="eyebrow">${inline(eyebrow)}</p>${caption ? `<p class="chart-c">${inline(caption)}</p>` : ""}<div class="pie" role="img" aria-label="${esc(caption || eyebrow)}" style="background:conic-gradient(${stops})">${centre ? `<span>${inline(centre)}</span>` : ""}</div><ul class="split-l">${leg}</ul>${note ? `<figcaption>${inline(note)}</figcaption>` : ""}</figure>`;
}
// ::: stats            (one per line: "Big number | label")
function statsBlock(rows) {
  const items = rows.filter(r => r.trim()).map(r => r.split("|").map(c => c.trim()));
  return `<div class="stats">${items.map(([n, l]) => `<div class="stat"><b>${inline(n)}</b><span>${inline(l || "")}</span></div>`).join("")}</div>`;
}
// ::: range Eyebrow | Caption | Note
// Lines: scale | min | max ; low | value | label ; high | value | label ; avg | lo-hi | label ; walk | value | label
// Draws one price track: the lowest-to-highest span, the expected average band, and a walk-away marker.
function rangeBlock(head, rows) {
  const [eyebrow, caption, note] = head.split("|").map(c => (c || "").trim());
  const d = {};
  rows.filter(r => r.trim()).forEach(r => { const [k, v, l] = r.split("|").map(c => c.trim()); d[k] = { v, l }; });
  const [min, max] = [Number(d.scale.v), Number(d.scale.l)];
  const pos = v => ((Number(v) - min) / (max - min) * 100).toFixed(2);
  // `avg | 3140` (one number, e.g. a real launch average) draws a thin marker instead of a band
  const [alo0, ahi0] = d.avg.v.split("-").map(Number); const single = !Number.isFinite(ahi0);
  const [alo, ahi] = single ? [alo0 - (max - min) * 0.004, alo0 + (max - min) * 0.004] : [alo0, ahi0];
  const fmt = v => "S$" + Number(v).toLocaleString("en-SG");
  const core = d.core ? d.core.v.split("-").map(Number) : null;
  const legend = [["lo", "low", fmt(d.low.v)], ["av", "avg", single ? fmt(alo0) : `${fmt(alo)} to ${fmt(ahi)}`], ...(core ? [["co", "core", `${fmt(core[0])} to ${fmt(core[1])}`]] : []), ["hi", "high", fmt(d.high.v)], ["wk", "walk", fmt(d.walk.v)]]
    .map(([c, k, val]) => `<div class="rg-i ${c}"><i></i><span>${inline(d[k].l)}</span><b>${val}</b></div>`).join("");
  return `<figure class="chart rg"><p class="eyebrow">${inline(eyebrow)}</p>${caption ? `<p class="chart-c">${inline(caption)}</p>` : ""}<div class="rg-t"><span class="rg-span" style="left:${pos(d.low.v)}%;width:${(pos(d.high.v) - pos(d.low.v)).toFixed(2)}%"></span><span class="rg-avg" style="left:${pos(alo)}%;width:${(pos(ahi) - pos(alo)).toFixed(2)}%"></span>${core ? `<span class="rg-core" style="left:${pos(core[0])}%;width:${(pos(core[1]) - pos(core[0])).toFixed(2)}%"></span>` : ""}<span class="rg-dot lo" style="left:${pos(d.low.v)}%"></span><span class="rg-dot hi" style="left:${pos(d.high.v)}%"></span><span class="rg-walk" style="left:${pos(d.walk.v)}%"><em>${fmt(d.walk.v)}</em></span></div><div class="rg-ax"><span>${fmt(min)}</span><span>psf</span><span>${fmt(max)}</span></div><div class="rg-l">${legend}</div>${note ? `<figcaption>${inline(note)}</figcaption>` : ""}</figure>`;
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
// ::: cols Eyebrow | Caption | Note under chart        (vertical column chart)
// Label | value | shown text | colour flag (c1..c6, hl, muted). "--- Group label" starts a new group.
function colsBlock(head, rows) {
  const [eyebrow, caption, note] = head.split("|").map(c => (c || "").trim());
  const groups = []; let g = null;
  for (const r of rows.filter(r => r.trim())) {
    const d = r.match(/^---\s*(.*)$/); if (d) { groups.push(g = { label: d[1], items: [] }); continue; }
    if (!g) groups.push(g = { label: "", items: [] });
    const [label, v, shown, fl] = r.split("|").map(c => (c || "").trim());
    g.items.push({ label, v: Number(v), shown: shown || v, col: COLS[fl] || COLS.c2 });
  }
  const max = Math.max(...groups.flatMap(x => x.items.map(i => i.v))) * 1.08;
  const html = groups.map(x => `<div class="colg" style="flex:${x.items.length}"><div class="cols">${x.items.map(i => `<div class="col"><b>${inline(i.shown)}</b><i style="height:${(i.v / max * 100).toFixed(1)}%;background:${i.col}"></i></div>`).join("")}</div><div class="colg-n">${x.items.map(i => `<span>${inline(i.label)}</span>`).join("")}</div>${x.label ? `<p class="colg-l">${inline(x.label)}</p>` : ""}</div>`).join("");
  return `<figure class="chart"><p class="eyebrow">${inline(eyebrow)}</p>${caption ? `<p class="chart-c">${inline(caption)}</p>` : ""}<div class="colw">${html}</div>${note ? `<figcaption>${inline(note)}</figcaption>` : ""}</figure>`;
}
// ::: tiles Heading (optional)                          (icon cards in a grid)
// icon | colour flag | small label | big title | text   icons: ec, family, train, city, river, calendar, tag, key, lock, coins, home, leaf
// Price guide: `::: projects data/file.json OCR` renders one region's project table from a JSON data file;
// `::: finder data/file.json` renders a filterable unit finder (one row per unit type). All article tables are sortable (script in shell()).
const dataCache = {};
const loadData = f => dataCache[f] || (dataCache[f] = JSON.parse(readFileSync(join(ROOT, "articles-src", f), "utf8")));
const money = v => v == null ? "–" : v >= 1e7 ? `S$${(v / 1e6).toFixed(1)}m` : `S$${(v / 1e6).toFixed(2)}m`;
const num = v => v == null ? "–" : v.toLocaleString("en-SG");
const tdv = (txt, sortVal) => `<td data-v="${sortVal ?? ""}">${txt}</td>`;

// Progressive payment calculator: `::: calc pay` (price slider, ten payments, monthly bill staircase)
// and `::: calc premium` (live new-launch premium illustration). All calc blocks on a page share one price.
const CALC_JS = String.raw`(()=>{if(window.__calcInit)return;window.__calcInit=1;
const R=0.02/12,N=360,LTV=0.75,PREM=1.45;let PR=45,CP=2000000;const BG=[0.027,0.023,0.017],BV=["Worth a closer look","Think harder","Hard to justify"],BC=["#3d7a52","#c28a2e","#a8402f"];
const ST=[["Booking fee",0,5],["Sign the agreement",2,15],["Foundation",6,10],["Concrete frame",13,10],["Walls",19,5],["Roof and ceiling",24,5],["Doors and windows",29,5],["Car park and roads",34,5],["Keys (TOP)",39,25],["Legal completion (CSC)",51,15]];
const MON=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const lbl=m=>{const t=2+m;return MON[t%12]+" "+(2027+Math.floor(t/12))};
const fmt=v=>"S$"+Math.round(v).toLocaleString("en-SG");const fk=v=>fmt(Math.round(v/1000)*1000);
const bsd=p=>{let t=0,lo=0;for(const[h,r]of[[180000,.01],[360000,.02],[1e6,.03],[1.5e6,.04],[3e6,.05],[1e12,.06]]){t+=Math.max(0,Math.min(p,h)-lo)*r;lo=h}return Math.floor(t)};
const pm=(P,n)=>P*R/(1-Math.pow(1+R,-n));
const sim=(sch,months)=>{let bal=0,ti=0;for(let m=0;m<months;m++){sch.forEach(([dm,a])=>{if(dm===m)bal+=a});if(bal>0){const i=bal*R,inst=pm(bal,N-m);ti+=i;bal-=inst-i}}return ti};
function calc(price){let paid=0,bank=0;const rows=ST.map(([n,m,pc])=>{const amt=price*pc/100,own=Math.min(amt,Math.max(0,(1-LTV)*price-paid)),b=amt-own;paid+=own;bank+=b;return{n:n,m:m,pc:pc,own:own,b:b,drawn:bank,inst:bank>0?pm(bank,N):0}});
const loan=price*LTV,draws=rows.filter(r=>r.b>0&&r.m>0).map(r=>[r.m,r.b]);
const first=rows.find(r=>r.inst>0);
const intNew=sim(draws,51),intRes=sim([[0,loan]],51);
const resale=price/PREM;
return{rows:rows,loan:loan,bsd:bsd(price),cash:(1-LTV)*price+bsd(price),full:pm(loan,N),first:first,intNew:intNew,intRes:intRes,saved:intRes-intNew,resale:resale,prem:price-resale}}
function render(price){document.querySelectorAll(".calc").forEach(el=>{const c=calc(price),mode=el.dataset.mode;
el.querySelectorAll(".cv").forEach(x=>x.textContent=fmt(price));
const sl=el.querySelector("input[data-p=price]");if(sl&&+sl.value!==price)sl.value=price;
if(mode==="pay"){
el.querySelector(".o-cash").textContent=fmt(c.cash);el.querySelector(".o-first").textContent=fmt(c.first.inst)+" from about "+lbl(c.first.m);el.querySelector(".o-full").textContent=fmt(c.full);el.querySelector(".o-bsd").textContent=fmt(c.bsd);
const mx=c.full;el.querySelector(".o-rows").innerHTML=c.rows.map(r=>{const w=Math.max(r.inst/mx*100,r.inst>0?1.5:0);return '<div class="bar-row"><div class="bar-l">'+lbl(r.m)+', '+r.n+'<b>'+(r.own>0?'You pay '+fmt(r.own)+(r.b>0?', bank '+fmt(r.b):''):'Bank pays '+fmt(r.b))+' &middot; mortgage: '+fmt(r.inst)+'</b></div><div class="bar-t"><i class="bar-f" style="width:'+w+'%;background:'+(r.m>=39?'linear-gradient(90deg,#ff3d7f,#ff8a1f)':'#e0195f')+'"></i></div></div>'}).join("")}
if(mode==="verdict"){const rs=Math.round(price/(1+PR/100)/10000)*10000,b0=(price/rs-1)*100,b=b0<24?0:b0<40?1:2,g=BG[b],v10=price*Math.pow(1+g,10),best=price*Math.pow(1+BG[0],10);
const rsl=el.querySelector("input[data-p=resale]");rsl.value=rs;el.querySelector(".rv").textContent=fk(rs);const pr=b0;el.querySelector(".vd-gap").innerHTML="The new launch costs <b>"+Math.abs(Math.round(pr))+"% "+(pr>=0?"more":"less")+"</b> than the same home as a resale.";el.querySelector(".vd-m").style.left=Math.min(100,Math.max(0,pr/80*100))+"%";el.querySelector(".vd-m").style.background=BC[b];
const t=el.querySelector(".o-verdict");t.textContent=BV[b];t.style.color=BC[b];
el.querySelector(".o-l1").innerHTML="The same home as a resale: <b>"+fk(rs)+"</b>. "+(price>=rs?"You pay <b>"+fk(price-rs)+"</b> extra to be the first owner.":"The new launch is <b>"+fk(rs-price)+"</b> cheaper than the resale.");
el.querySelector(".o-l2").innerHTML="Past launches priced like this rose about <b>"+(g*100).toFixed(1)+"% a year</b>. After 10 years that is about <b>"+fk(v10)+"</b>"+(b>0?", which is <b>"+fk(best-v10)+"</b> less than a launch priced close to resale.":".")}
if(mode==="premium"){const price=2000000,c=calc(price),mx=price;const pct=v=>(v/mx*100).toFixed(1)+"%";
el.querySelector(".o-resale").textContent=fk(c.resale);el.querySelector(".o-new").textContent=fmt(price);el.querySelector(".o-prem").textContent=fk(c.prem);el.querySelector(".o-saved").textContent=fk(c.saved);el.querySelector(".o-left").textContent=fk(c.prem-c.saved);el.querySelector(".o-share").textContent=Math.round(c.saved/c.prem*100)+"%";
el.querySelector(".k-res").style.height=pct(c.resale);el.querySelector(".k-sav").style.height=pct(c.saved);el.querySelector(".k-prem").style.height=pct(c.prem-c.saved);el.querySelector(".k-new").style.height="100%"}
})}
document.addEventListener("input",e=>{const t=e.target;if(!t.matches(".calc input[type=range]"))return;if(t.dataset.p==="resale")PR=(CP/(+t.value)-1)*100;else CP=+t.value;render(CP)});
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>render(2000000));else render(2000000)})();`;
function calcBlock(arg) {
  const mode = (arg.trim().split(/\s+/)[0] || "pay");
  const slider = `<div class="calc-in"><label>${mode === "verdict" ? "New launch purchase price" : "Purchase price"}: <b class="cv">S$2,000,000</b></label><input type="range" data-p="price" min="1000000" max="5000000" step="50000" value="2000000" aria-label="Purchase price"><div class="calc-ticks"><span>S$1m</span><span>S$2m</span><span>S$3m</span><span>S$4m</span><span>S$5m</span></div></div>`;
  const note = `Assumes a first private home bought by a Singapore citizen, a 75% loan over 30 years at 2.0% a year, and a March 2027 booking. Stage dates are estimates. Our calculation, not a bank quote.`;
  if (mode === "verdict") return `<figure class="chart calc" data-mode="verdict"><p class="eyebrow">Is the premium worth it?</p><p class="chart-c">Set both prices to see how big the premium is, and what past launches did at that level</p>${slider}
<div class="calc-in"><label>Resale purchase price, same home nearby: <b class="rv">S$1,379,000</b></label><input type="range" data-p="resale" min="1000000" max="5000000" step="10000" value="1380000" aria-label="Resale purchase price"><div class="calc-ticks"><span>S$1m</span><span>S$2m</span><span>S$3m</span><span>S$4m</span><span>S$5m</span></div></div>
<p class="vd-gap"></p>
<div class="vd-track"><i class="z1"></i><i class="z2"></i><i class="z3"></i><b class="vd-m"></b></div><div class="vd-lbl"><span>New launch near or below resale</span><span>Far above resale</span></div>
<div class="vd-card"><p class="vd-t o-verdict"></p><p class="o-l1"></p><p class="o-l2"></p></div>
<figcaption>Yearly rise is the typical project in each group of 104 past private launches, from launch to today: under 24% over resale 2.7%, 24% to 39% 2.3%, 40% or more 1.7%. A pattern, not a rule, and not a forecast. Ten years is simple compounding, before costs.</figcaption></figure>`;
  if (mode === "premium") return `<figure class="chart calc" data-mode="premium"><p class="eyebrow">Same home, two prices</p><p class="chart-c">What the new-launch premium looks like next to the interest staging saves</p>
<div class="pm"><div class="pm-col"><div class="pm-bar"><i class="k-res"></i></div><p><b class="o-resale"></b>A resale home of the same size, nearby</p></div>
<div class="pm-col"><div class="pm-bar pm-new"><i class="k-res2"></i><i class="k-sav"></i><i class="k-prem"></i></div><p><b class="o-new"></b>The new launch</p></div></div>
<div class="pm-leg"><p><span class="sw s-prem"></span>Extra you pay to be the first owner: <b class="o-prem"></b></p><p><span class="sw s-sav"></span>Interest staging saves you: <b class="o-saved"></b> (<span class="o-share"></span> of the extra)</p><p><span class="sw s-left"></span>Still extra after that: <b class="o-left"></b></p></div>
<figcaption>S$2m new launch. If the 45% gap between new launch and nearby resale in our premium article holds for the project. ${note}</figcaption><span class="k-new" hidden></span></figure>`;
  return `<figure class="chart calc" data-mode="pay"><p class="eyebrow">Try your own price</p><p class="chart-c">Move the slider to see your ten payments</p>${slider}
<div class="calc-st"><div><span>Cash and CPF before the first instalment</span><b class="o-cash"></b></div><div><span>Of which stamp duty</span><b class="o-bsd"></b></div><div><span>First monthly mortgage</span><b class="o-first"></b></div><div><span>Full monthly mortgage at legal completion</span><b class="o-full"></b></div></div>
<div class="o-rows"></div><figcaption>${note}</figcaption></figure>
<script>${CALC_JS}</script>`;
}
function projectsBlock(arg) {
  const [file, region] = arg.trim().split(/\s+/);
  const ps = loadData(file).projects.filter(p => p.region === region).sort((a, b) => a.fromPsf - b.fromPsf);
  const rows = ps.map(p => {
    const bits = [`D${p.d}`];
    if (!/^99 yrs|^—/.test(p.tenure)) bits.push(p.tenure.toLowerCase());
    bits.push(p.top === "Completed" ? "completed" : p.top && p.top !== "—" ? `TOP ${p.top}` : "TOP not announced");
    return `<tr>${tdv(`<strong>${esc(p.name)}</strong> <span class="sub">(${bits.join(", ")})</span>`, esc(p.name.toLowerCase()))}${tdv(p.left == null ? "Last few" : num(p.left), p.left)}${tdv(p.sold == null ? "–" : Math.round(p.sold) + "%", p.sold)}${tdv(money(p.from), p.from)}${tdv("S$" + num(p.fromPsf), p.fromPsf)}</tr>`;
  }).join("");
  return `<div class="tbl"><table class="sortable"><thead><tr><th>Project</th><th>Left</th><th>Sold</th><th>From</th><th>From psf</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}
function finderBlock(arg) {
  const d = loadData(arg.trim());
  const rows = [];
  for (const p of d.projects) for (const u of p.units) {
    const size = u.sqftMin == null ? "–" : u.sqftMin === u.sqftMax ? num(u.sqftMin) : `${num(u.sqftMin)}–${num(u.sqftMax)}`;
    const price = u.priceMin == null ? "Not listed" : u.priceMax && u.priceMax !== u.priceMin ? `${money(u.priceMin)}–${money(u.priceMax).replace("S$", "")}` : money(u.priceMin);
    const psf = u.psfMin == null ? "–" : `S$${num(u.psfMin)}`;
    const k = /^\d$/.test(u.k) ? (+u.k >= 5 ? "5" : u.k) : u.k === "PH" ? "PH" : /STUDIO|SUITE/.test(u.k) && u.k !== "SKY SUITE" ? "1" : "other";
    const typeOrder = { STUDIO: 0, SUITE: 0, PH: 7, "SKY SUITE": 8 }[u.k] ?? (+u.k || 6);
    rows.push(`<tr data-r="${p.region}" data-k="${k}" data-q="${esc((p.name + " d" + p.d + " " + p.region).toLowerCase())}">${tdv(`<strong>${esc(p.name)}</strong><br><span class="sub">${esc(u.type.replace(/-bedroom/, "-bed"))} · ${p.region === "EC" ? "EC" : p.region} D${p.d}</span>`, esc(p.name.toLowerCase()))}${tdv(size, u.sqftMin)}${tdv(price, u.priceMin)}${tdv(psf, u.psfMin)}${tdv(u.left == null ? "–" : num(u.left), u.left)}</tr>`);
  }
  const chip = (g, v, l, on) => `<button type="button" class="chip${on ? " on" : ""}" data-g="${g}" data-v="${v}">${l}</button>`;
  return `<div class="finder" id="finder"><div class="fchips"><span>Region</span>${chip("r", "", "All", 1)}${chip("r", "CCR", "CCR")}${chip("r", "RCR", "RCR")}${chip("r", "OCR", "OCR")}${chip("r", "EC", "EC")}</div>
<div class="fchips"><span>Type</span>${chip("k", "", "All", 1)}${chip("k", "1", "Studio / 1-bed")}${chip("k", "2", "2-bed")}${chip("k", "3", "3-bed")}${chip("k", "4", "4-bed")}${chip("k", "5", "5-bed +")}${chip("k", "PH", "Penthouse")}</div>
<div class="frow"><input type="search" id="fq" placeholder="Search a project or district, e.g. Sora or D15" aria-label="Search projects"><label>Budget up to <select id="fmax"><option value="">Any</option><option value="1500000">S$1.5m</option><option value="2000000">S$2m</option><option value="2500000">S$2.5m</option><option value="3000000">S$3m</option><option value="4000000">S$4m</option></select></label></div>
<p class="fcount" id="fcount"></p>
<div class="tbl tall"><table class="sortable" id="ftable"><thead><tr><th>Unit</th><th>Sq ft</th><th>Price</th><th>psf</th><th>Left</th></tr></thead><tbody>${rows.join("")}</tbody></table></div></div>
<script>(()=>{const f=document.getElementById("finder"),rows=[...f.querySelectorAll("tbody tr")],q=f.querySelector("#fq"),mx=f.querySelector("#fmax"),c=f.querySelector("#fcount"),st={r:"",k:""};
const run=()=>{const w=q.value.toLowerCase().trim(),m=+mx.value||0;let n=0;rows.forEach(r=>{const p=+r.children[2].dataset.v||0;const ok=(!st.r||r.dataset.r===st.r)&&(!st.k||r.dataset.k===st.k)&&(!w||r.dataset.q.includes(w))&&(!m||(p>0&&p<=m));r.hidden=!ok;if(ok)n++});c.textContent=n+" unit type"+(n===1?"":"s")+" shown. Tap a column heading to sort."};
f.addEventListener("click",e=>{const b=e.target.closest(".chip");if(!b)return;st[b.dataset.g]=b.dataset.v;f.querySelectorAll('.chip[data-g="'+b.dataset.g+'"]').forEach(x=>x.classList.toggle("on",x===b));run()});
q.addEventListener("input",run);mx.addEventListener("change",run);run()})()</script>`;
}

const ICONS = {
  ec: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/>',
  home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>',
  family: '<circle cx="8" cy="7" r="3"/><circle cx="17" cy="9" r="2.3"/><path d="M2.5 20c0-3.6 2.5-6 5.5-6s5.5 2.4 5.5 6"/><path d="M14 20c0-2.8 1.4-4.6 3-4.6s3.5 1.8 3.5 4.6"/>',
  train: '<rect x="5" y="3" width="14" height="13" rx="3"/><path d="M5 10h14"/><circle cx="9" cy="13" r=".8"/><circle cx="15" cy="13" r=".8"/><path d="M8 20l2-4M16 20l-2-4"/>',
  city: '<path d="M3 21V9l6-3v15"/><path d="M9 21V4l8 3v14"/><path d="M17 21v-9l4 2v7"/><path d="M2 21h20"/>',
  river: '<path d="M2 8c2.5-2 5-2 7.5 0s5 2 7.5 0 3.5-1.5 5 0"/><path d="M2 13c2.5-2 5-2 7.5 0s5 2 7.5 0 3.5-1.5 5 0"/><path d="M2 18c2.5-2 5-2 7.5 0s5 2 7.5 0 3.5-1.5 5 0"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M15 8l2 2"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="3"/><path d="M8 10V7a4 4 0 018 0v3"/>',
  coins: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6"/><path d="M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/>',
  leaf: '<path d="M5 19c0-9 6-14 15-15-1 9-6 15-15 15z"/><path d="M5 19l8-8"/>',
};
const icon = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ICONS.home}</svg>`;
function tilesBlock(heading, rows) {
  const t = rows.filter(r => r.trim()).map(r => { const [ic, fl, small, big, text] = r.split("|").map(c => (c || "").trim()); return { ic, col: COLS[fl] || COLS.c2, small, big, text }; });
  return `<section class="tiles">${heading ? `<p class="tiles-h">${inline(heading)}</p>` : ""}<div class="tiles-g">${t.map(x => `<div class="tile" style="--tc:${x.col}"><span class="tile-i">${icon(x.ic)}</span><div>${x.small ? `<p class="tile-s">${inline(x.small)}</p>` : ""}<p class="tile-b">${inline(x.big)}</p>${x.text ? `<p class="tile-t">${inline(x.text)}</p>` : ""}</div></div>`).join("")}</div></section>`;
}
// Backlinks: a hub post (frontmatter `hub: true`) that links to /articles/<slug>/ gets a link back from that article,
// once the hub is published (or in previews).
function backlinks(meta) {
  const hubs = (typeof posts === "undefined" ? [] : posts).filter(p => p.meta.hub && p.meta.slug !== meta.slug
    && (p.meta.status === "published" || PREVIEW) && p.body.includes(`/articles/${meta.slug}/`));
  return hubs.map(h => `<aside class="box box-note related"><p class="box-t">Comparing launches?</p><p>See how ${esc(meta.project || "this project")} lines up against the other launches on our calendar: <a href="/articles/${h.meta.slug}/">${inline(h.meta.title)}</a>.</p></aside>`).join("");
}
// "Keep reading": every article links to the newest other published articles, so Google (and readers) can reach
// each article from every other one, not only from /articles/. Older articles pick up new ones on each rebuild.
function keepReading(meta) {
  const others = (typeof posts === "undefined" ? [] : posts).filter(p => p.meta.status === "published" && p.meta.slug !== meta.slug)
    .sort((a, b) => b.meta.date.localeCompare(a.meta.date)).slice(0, 3);
  if (!others.length) return "";
  return `<nav class="keep" aria-label="More articles"><p class="keep-h">Keep reading</p><ul>${others.map(({ meta: m }) => `<li><a href="/articles/${m.slug}/"><span class="k">${esc(m.category || "Article")} · ${fmtDate(m.date)}</span><strong>${inline(m.title)}</strong></a></li>`).join("")}</ul><a class="keep-all" href="/articles/">All articles →</a></nav>`;
}
// ::: score Status note (optional, e.g. "Provisional: price list due 14 Jan 2027")
// Criterion | score 1-5 | evidence with numbers | what would change the score (optional)
// + Suits | who it suits          - Think harder if | who should pause
// Criteria and thresholds are fixed in SCORE_RUBRIC so every article is scored the same way (see SCORECARD.md).
const SCORE_RUBRIC = [
  ["Price vs similar land", "Launch psf against launches that paid about the same for their land (condo, integrated or EC, like for like). 5: more than 5% below their range. 4: below it. 3: within it. 2: up to 5% above. 1: more than 5% above."],
  ["Price vs older homes nearby", "Condo: location premium over a rebuilt-equivalent of the nearest older condo. 5: below -5%. 4: -5% to +5%. 3: +5% to +10%. 2: +10% to +15%. 1: above +15%. EC: new-building premium for each year of the older EC's age, after harmonisation and lease top-up. 5: under S$25 psf. 4: S$25 to S$40. 3: S$40 to S$55. 2: S$55 to S$70. 1: above S$70."],
  ["MRT and transport", "Walk to the nearest MRT. 5: up to 400m. 4: up to 600m. 3: up to 900m. 2: up to 1.2km. 1: further. An LRT station counts one point lower. One point more, up to 5, for a bus interchange or MRT link on site."],
  ["Schools", "Choice of primary schools within 1km, plus any of MOE's 12 two-track schools within 2km, and their latest Phase 2C result. Only ballots among residents within 1km count, so a two-track school beyond 1km can raise the score but never lower it. 5: three or more, at most one balloted for residents within 1km. 4: two, or three or more with two or more balloted. 3: two, both balloted. 2: only one. 1: none."],
  ["Daily living", "Food, groceries and healthcare within a short walk, against noise sources near the blocks (expressway, air base, rail viaduct, bus interchange). 5: on site or within 300m, no major noise source. 4: close by, one manageable noise source. 3: within 1km, or a noise source that affects many stacks. 2 and 1: weaker on both."],
  ["Holding and exit", "Resale rules (MOP, privatisation), competing supply nearby and who you will sell to. 5: no restriction, little competing supply. 4: a short restriction or modest supply. 3: a long restriction or large supply, including new HDB flats. 2 and 1: both."],
];
function scoreBlock(note, rows) {
  const crit = [], verdict = [];
  for (const r of rows.filter(r => r.trim())) {
    const v = r.match(/^([+-])\s*(.*)$/);
    if (v) { const [label, text] = v[2].split("|").map(c => c.trim()); verdict.push({ good: v[1] === "+", label, text }); continue; }
    const [label, score, why, change] = r.split("|").map(c => (c || "").trim());
    crit.push({ label, n: Math.max(1, Math.min(5, Math.round(Number(score)))), why, change });
  }
  const total = crit.reduce((a, c) => a + c.n, 0), max = crit.length * 5;
  const row = c => `<li class="sc-row"><div class="sc-h"><span class="sc-l">${inline(c.label)}</span><span class="sc-pips" role="img" aria-label="${c.n} out of 5">${[1, 2, 3, 4, 5].map(k => `<i${k <= c.n ? ' class="on"' : ""}></i>`).join("")}</span><b class="sc-n">${c.n}</b></div><p class="sc-why">${inline(c.why)}</p>${c.change ? `<p class="sc-if">${inline(c.change)}</p>` : ""}</li>`;
  return `<section class="score" aria-label="TJ's scorecard"><div class="sc-top"><div><p class="eyebrow">TJ's scorecard</p>${note ? `<p class="sc-note">${inline(note)}</p>` : ""}</div><p class="sc-total"><b>${total}</b><span>/${max}</span><em class="sc-pct" aria-label="${Math.round(total / max * 100)} percent">(${Math.round(total / max * 100)}%)</em></p></div>
<ul class="sc-list">${crit.map(row).join("")}</ul>${verdict.length ? `<div class="sc-verdict">${verdict.map(v => `<p class="${v.good ? "sc-good" : "sc-pause"}"><b>${inline(v.label)}</b>${inline(v.text || "")}</p>`).join("")}</div>` : ""}
<details class="sc-how"><summary>How the scores work</summary><ul>${SCORE_RUBRIC.filter(([k]) => crit.some(c => c.label === k)).map(([k, d]) => `<li><b>${esc(k)}.</b> ${esc(d)}</li>`).join("")}</ul><p>Every article uses the same thresholds. Scores before the price list are provisional and use my estimate; I re-score when prices are out.</p></details></section>`;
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
:root{--bg:#e9e6e0;--card:#fff;--ink:#1f2c25;--ink-2:#3a4540;--muted:#5b6560;--pink:#837538;--pink-d:#6b5f2a;--orange:#9b8e5c;--yellow:#cfc59a;--violet:#4a615b;--sky:#6f8a82;--mint:#2f4838;--line:rgba(31,44,37,.1);--sunset:linear-gradient(120deg,#6b5f2a 0%,#837538 55%,#2f4838 100%);--shadow:0 1px 2px rgba(31,44,37,.06),0 12px 32px -12px rgba(31,44,37,.18);--head:Fraunces,Georgia,serif;--body:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font-family:var(--body);-webkit-font-smoothing:antialiased;overflow-x:hidden;line-height:1.65}
a{color:inherit}img{max-width:100%;height:auto}
.wrap{width:100%;max-width:1160px;margin:0 auto;padding:0 16px}
.narrow{max-width:720px}
.blobs{position:absolute;inset:0 0 auto 0;height:700px;overflow:hidden;pointer-events:none;z-index:0}
.blobs i{position:absolute;border-radius:50%;filter:blur(70px);opacity:.55}
.blobs i:nth-child(1){width:420px;height:420px;background:#dcd3a8;top:-120px;right:-80px}
.blobs i:nth-child(2){width:360px;height:360px;background:#d5ddd9;top:260px;left:-160px}
.top{position:relative;z-index:2;display:flex;align-items:center;justify-content:space-between;padding:18px 0}
.logo{font-family:var(--head);font-weight:800;font-size:22px;letter-spacing:-.02em;text-decoration:none}
.logo span{background:var(--sunset);-webkit-background-clip:text;background-clip:text;color:transparent}
.top-links{display:flex;align-items:center;gap:18px;font-size:14px;font-weight:500}
.top-links a{text-decoration:none;color:var(--ink-2)}.top-links a:hover,.top-links a[aria-current]{color:var(--pink-d)}
.top-links a.art-nav{font-weight:700;color:var(--ink)}.top-links a.art-nav[aria-current]{color:var(--pink-d)}
.top-links .hide-sm{display:none}@media(min-width:720px){.top-links .hide-sm{display:inline}}
.top-links .wa-link{display:inline-flex;align-items:center;gap:6px}.top-links .wa-link svg{width:18px;height:18px;color:#25d366;flex:0 0 auto}
.soc{position:relative}
.soc summary{list-style:none;cursor:pointer;display:inline-flex;align-items:center;gap:5px;padding:7px 12px;border-radius:999px;color:var(--ink-2);background:rgba(255,255,255,.7);box-shadow:0 0 0 1px var(--line) inset;user-select:none}
.soc summary::-webkit-details-marker{display:none}
.soc summary:hover,.soc[open] summary{color:var(--pink-d);background:#fff}
.soc summary:focus-visible{outline:2px solid var(--violet);outline-offset:2px}
.soc .chev{width:12px;height:12px;transition:transform .2s}.soc[open] .chev{transform:rotate(180deg)}
.soc-menu{position:absolute;right:0;top:calc(100% + 8px);min-width:230px;padding:8px;border-radius:20px;background:#fff;box-shadow:0 2px 6px rgba(31,44,37,.08),0 24px 48px -16px rgba(31,44,37,.3);z-index:20}
.top-links .soc-menu a{display:grid;grid-template-columns:36px 1fr;grid-template-rows:auto auto;column-gap:10px;align-items:center;padding:8px 10px;border-radius:14px;color:var(--ink);font-weight:700;font-size:15px;line-height:1.3}
.top-links .soc-menu a:hover{background:#f1eedf;color:var(--ink)}
.soc-menu .ic{grid-row:1/span 2;width:36px;height:36px;border-radius:11px;display:grid;place-items:center;color:#fff}.soc-menu .ic svg{width:19px;height:19px}
.soc-menu small{grid-column:2;font-weight:500;font-size:12px;color:var(--muted)}
.ic.ig{background:linear-gradient(45deg,#feda75,#837538 30%,#d62976 60%,#962fbf 85%)}.ic.tt{background:#111}.ic.fb{background:#1877f2}.ic.li{background:#0a66c2}
.logo,.top-links a,.soc summary{white-space:nowrap}@media(max-width:420px){.top-links{gap:10px;font-size:13px}.soc summary{padding:6px 10px}}
main{position:relative;z-index:1}
.pill{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:700;letter-spacing:.04em;padding:6px 11px;border-radius:999px;background:#fff;box-shadow:var(--shadow);text-decoration:none}
.pill .dot{width:8px;height:8px;border-radius:50%;background:var(--mint);box-shadow:0 0 0 3px rgba(47,72,56,.25)}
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
.box-warn{border-left:5px solid #b5603a}.box-note{border-left:5px solid var(--sky)}.box-key{border-left:5px solid var(--mint)}
.tbl{overflow-x:auto;margin:0 0 22px;background:#fff;border-radius:18px;box-shadow:var(--shadow)}
table{border-collapse:collapse;width:100%;font-size:15px}
table.sortable th{cursor:pointer;user-select:none;white-space:nowrap}table.sortable th::after{content:" ↕";opacity:.35;font-size:.85em}table.sortable th[data-dir=asc]::after{content:" ↑";opacity:1}table.sortable th[data-dir=desc]::after{content:" ↓";opacity:1}
td .sub{color:#5b6560;font-size:.88em}.tbl.tall{max-height:75vh;overflow:auto}.tbl.tall thead th{position:sticky;top:0;background:#fff;z-index:1}
.finder{margin:18px 0}.fchips{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0}.fchips span{font-size:13px;color:#5b6560;width:52px}.chip{border:1px solid #d0ccc3;background:#fff;border-radius:999px;padding:6px 12px;font:inherit;font-size:13px;cursor:pointer;color:inherit}.chip.on{background:#17231c;color:#fff;border-color:#17231c}.frow{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:10px 0}.frow input{flex:1 1 220px;min-width:0;font:inherit;font-size:15px;padding:9px 12px;border:1px solid #d0ccc3;border-radius:12px}.frow select{font:inherit;padding:7px;border-radius:10px;border:1px solid #d0ccc3;margin-left:4px}.frow label{font-size:14px}.fcount{font-size:13px;color:#5b6560;margin:4px 0}#ftable{font-size:13.5px}#ftable td,#ftable th{padding:8px 6px}#ftable td:first-child{min-width:120px}
th,td{text-align:left;padding:11px 14px;border-bottom:1px solid var(--line);vertical-align:top}
th{font-weight:700;background:rgba(155,142,92,.08)}tr:last-child td{border-bottom:0}
figure{margin:24px 0}figure img{border-radius:18px}figcaption{font-size:13px;color:var(--muted);margin-top:6px}
hr{border:0;border-top:1px solid var(--line);margin:36px 0}
#sources+ol li{font-size:14px;color:var(--ink-2)}
.toc{background:#fff;border-radius:20px;box-shadow:var(--shadow);padding:16px 20px;margin:26px 0}
.toc p{font-weight:700;margin:0 0 6px;font-size:14px}.toc ol{margin:0;padding-left:20px}.toc li{font-size:15px;margin:3px 0}.toc a{color:var(--ink-2);text-decoration:none}.toc a:hover{color:var(--pink-d)}
h2[id]{scroll-margin-top:20px}
.toc-side{position:fixed;z-index:40;top:96px;left:max(16px,calc(50% - 360px - 260px));width:228px;max-height:calc(100vh - 120px);overflow:auto;background:#fff;border-radius:20px;box-shadow:var(--shadow);padding:16px 18px;transition:opacity .2s,transform .2s,visibility .2s}
@media(min-width:1240px){#toc-top{display:none}}
.toc-side p{font-weight:700;margin:0 0 8px;font-size:13px;text-transform:uppercase;letter-spacing:.06em;color:var(--muted)}
.toc-side ol{list-style:none;margin:0;padding:0}.toc-side li{margin:0}
.toc-side a{display:block;padding:6px 10px;border-left:3px solid transparent;border-radius:0 8px 8px 0;font-size:14px;line-height:1.35;color:var(--ink-2);text-decoration:none}
.toc-side a:hover{color:var(--pink-d)}.toc-side a.on{border-left-color:var(--pink);background:#f1eedf;color:var(--ink);font-weight:600}
.toc-side .toc-up{border:0;margin-top:8px;font-size:13px;color:var(--muted)}
.toc-btn{display:none;position:fixed;z-index:41;left:16px;bottom:16px;font:inherit;font-size:14px;font-weight:700;padding:11px 16px;border:0;border-radius:999px;background:var(--ink);color:#fff;box-shadow:var(--shadow);cursor:pointer;}
@media(max-width:1239px){.toc-btn{display:block}.toc-side{top:auto;bottom:72px;left:16px;right:16px;width:auto;max-width:420px;max-height:60vh;opacity:0;visibility:hidden;transform:translateY(6px)}.toc-side.open{opacity:1;visibility:visible;transform:none}}
@media print{.toc-side,.toc-btn{display:none}}
.cta{background:var(--ink);color:#fff;border-radius:26px;padding:26px 22px;margin:40px 0 10px}
.cta h2{margin:0 0 6px;color:#fff}.cta p{color:#d0ccc3;margin:0 0 16px;font-size:16px}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:50px;padding:0 22px;border-radius:999px;text-decoration:none;font-weight:700;font-size:15px;transition:transform .15s}
.btn:hover{transform:translateY(-2px)}.btn.wa{background:#25d366;color:#14221a}
.disc{font-size:12.5px;color:var(--muted);line-height:1.6;margin:28px 0 0}
.keep{margin:34px 0 8px;padding:18px 22px;border-radius:22px;background:var(--card);box-shadow:var(--shadow)}.keep-h{font-weight:800;margin:0 0 8px}.keep ul{list-style:none;margin:0;padding:0}.keep li{border-top:1px solid rgba(0,0,0,.07)}.keep li:first-child{border-top:0}.keep li a{display:block;padding:10px 0;text-decoration:none;color:inherit}.keep li a:hover strong{text-decoration:underline}.keep .k{display:block;font-size:.8em;opacity:.7}.keep-all{display:inline-block;margin-top:8px;font-weight:700}
.cards{display:grid;grid-template-columns:1fr;gap:18px;margin:26px 0 10px}
@media(min-width:720px){.cards{grid-template-columns:1fr 1fr}}
a.card{display:flex;flex-direction:column;gap:8px;text-decoration:none;background:var(--card);border-radius:26px;box-shadow:var(--shadow);padding:22px;transition:transform .15s,box-shadow .15s}
a.card:hover{transform:translateY(-4px)}
a.card .k{font-size:12px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--pink-d)}
a.card h3{margin:0;font-size:22px;line-height:1.15}a.card p{margin:0;color:var(--ink-2);font-size:15px}
a.card .more{margin-top:auto;font-weight:700;font-size:14px}
.colw{display:flex;gap:18px;align-items:stretch}.colg+.colg{border-left:3px solid var(--ink);padding-left:16px;margin-left:-2px}.colg{min-width:0}.cols{display:flex;gap:8px;height:230px;align-items:stretch;border-bottom:2px solid #e1ddd4}
.col{flex:1;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;min-width:0;text-align:center}
.col b{font-size:13px;margin-bottom:4px;white-space:nowrap}.col i{display:block;width:100%;max-width:56px;border-radius:10px 10px 0 0}
.col span{display:none}.colg .cols + .colg-l{margin:0}
.colg-n{display:flex;gap:8px;min-height:2.7em}.colg-n span{flex:1;font-size:12px;line-height:1.25;text-align:center;color:var(--muted);margin-top:6px;min-width:0}
.colg-l{font-size:11px;letter-spacing:1.5px;text-transform:uppercase;font-weight:700;color:var(--muted);text-align:center;margin:6px 0 0!important;border-top:1px dashed #d0ccc3;padding-top:6px}
@media(max-width:520px){.colw{gap:8px}.colg+.colg{padding-left:7px}.cols,.colg-n{gap:4px}.colg-n span{font-size:10px}.col b{font-size:10.5px}.chart .colg-l{font-size:9.5px;letter-spacing:.8px}}
.tiles{margin:26px 0}.tiles-h{font-family:var(--head);font-weight:800;font-size:17px;margin:0 0 10px!important}
.tiles-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px}
.tile{background:#fff;border-radius:20px;box-shadow:var(--shadow);padding:16px;display:flex;flex-direction:column;gap:10px;border-top:4px solid var(--tc)}
.tile-i{flex:none;width:46px;height:46px;border-radius:14px;background:color-mix(in srgb,var(--tc) 14%,#fff);display:grid;place-items:center}
.tile-i svg{width:26px;height:26px;fill:none;stroke:var(--tc);stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.tile p{margin:0!important}.tile-s{font-size:12px;color:var(--muted);font-weight:600}.tile-b{font-family:var(--head);font-weight:800;font-size:18px;line-height:1.25;margin:2px 0 4px!important}.tile-t{font-size:14.5px;line-height:1.5}
.calc-in{margin:0 0 14px}.calc-in label{display:block;font-size:15px;margin-bottom:6px}.calc-in .cv{font-family:var(--head);font-size:22px;color:var(--pink-d)}
.calc-in input[type=range]{width:100%;accent-color:var(--pink-d);height:28px}.calc-ticks{display:flex;justify-content:space-between;font-size:12px;color:var(--muted)}
.calc-st{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin:0 0 16px}.calc-st div{background:#fff6ec;border-radius:14px;padding:10px 12px}.calc-st span{display:block;font-size:12px;color:var(--muted);line-height:1.3}.calc-st b{font-family:var(--head);font-size:19px}
.calc .bar-f{display:block;height:14px;border-radius:7px}
.vd-track{position:relative;display:flex;height:18px;border-radius:9px;overflow:visible;margin:8px 0 4px}.vd-track i{display:block;height:100%}.vd-track .z1{width:30%;background:#3d7a52;border-radius:9px 0 0 9px}.vd-track .z2{width:20%;background:#c28a2e}.vd-track .z3{width:50%;background:#a8402f;border-radius:0 9px 9px 0}
.vd-m{position:absolute;top:-6px;width:8px;height:30px;margin-left:-4px;border-radius:4px;border:2px solid #fff;box-shadow:0 1px 6px rgba(0,0,0,.4)}
.vd-lbl{display:flex;justify-content:space-between;font-size:12px;color:var(--muted);margin-bottom:12px}
.vd-card{background:#fff6ec;border-radius:14px;padding:12px 14px}.vd-card p{margin:4px 0!important;font-size:15px}.vd-card .vd-t{font-family:var(--head);font-weight:800;font-size:22px}
.pm{display:flex;gap:28px;align-items:flex-start;justify-content:center;margin:6px 0 12px}.pm-col{width:42%;max-width:170px;text-align:center}.pm-col p{font-size:13px;line-height:1.3;margin:8px 0 0!important}.pm-col b{display:block;font-family:var(--head);font-size:18px}
.pm-bar{height:210px;border-radius:10px;background:rgba(27,20,51,.04);display:flex;flex-direction:column-reverse;overflow:hidden}.pm-bar>i{display:block;width:100%}
.pm-bar .k-res{background:#3d8bff}.pm-new .k-res2{background:#3d8bff;flex:1}.pm-new .k-sav{background:#2fd39a}.pm-new .k-prem{background:#ff8a1f}
.pm-leg p{margin:4px 0!important;font-size:14px}.sw{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:8px}.s-prem{background:linear-gradient(90deg,#ff8a1f 50%,#2fd39a 50%)}.s-sav{background:#2fd39a}.s-left{background:#ff8a1f}
.chart{background:#fff;border-radius:22px;box-shadow:var(--shadow);padding:18px 18px 14px;margin:26px 0}
.eyebrow{font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--pink-d);margin:0 0 4px!important}
.chart-c{font-family:var(--head);font-weight:800;font-size:18px;line-height:1.25;margin:0 0 14px!important}
.bar-row{display:grid;grid-template-columns:minmax(0,34%) minmax(0,1fr);gap:10px;align-items:center;margin:0 0 10px}
@media(max-width:560px){.bar-row{grid-template-columns:1fr;gap:4px;margin-bottom:12px}}
.bar-l{font-size:14px;color:var(--ink-2);line-height:1.3}.bar-l b{display:block;color:var(--ink);font-size:14px}
.bar-t{display:flex;align-items:center;min-width:0;background:rgba(31,44,37,.04);border-radius:7px}
.bar-t i{display:block;height:22px;border-radius:7px;background:#c9c5ba;flex:none;min-width:4px}
.bar-t i.base{background:#e6dfc0;border-radius:7px 0 0 7px}.bar-t i.base+i{border-radius:0 7px 7px 0}.bar-t i.hl{background:var(--sunset)}.bar-t i.mu{background:repeating-linear-gradient(135deg,#dcd3a8 0 6px,#ece6cf 6px 12px)}
.bar-t i.c1{background:#837538}.bar-t i.c2{background:#2f4838}.bar-t i.c3{background:#6f8a82}.bar-t i.c4{background:#b5a566}.bar-t i.c5{background:#4a615b}.bar-t i.c6{background:#8a8273}
.bar-t i.base.bc1{background:#dcd3a8}.bar-t i.base.bc2{background:#b9c7bd}.bar-t i.base.bc3{background:#cfdad6}.bar-t i.base.bc4{background:#e6dfc0}.bar-t i.base.bc5{background:#c3d0cc}.bar-t i.base.bc6{background:#e2ddd3}
.rg-t{position:relative;height:30px;margin:34px 0 4px;background:rgba(31,44,37,.05);border-radius:9px}
.rg-span{position:absolute;top:11px;height:8px;border-radius:4px;background:#c9c5ba}
.rg-avg{position:absolute;top:4px;height:22px;border-radius:6px;background:#a9bdb7}
.rg-core{position:absolute;top:4px;height:22px;border-radius:6px;background:#2f4838}
.rg-dot{position:absolute;top:7px;width:16px;height:16px;margin-left:-8px;border-radius:50%;background:#3d5a4e;border:3px solid #fff;box-shadow:0 0 0 1px rgba(31,44,37,.25)}
.rg-dot.hi{background:#4a615b}
.rg-walk{position:absolute;top:-8px;bottom:-8px;width:3px;margin-left:-1.5px;background:#a8402f;border-radius:2px}
.rg-walk em{position:absolute;bottom:100%;left:50%;transform:translateX(-50%);margin-bottom:4px;white-space:nowrap;font-style:normal;font-size:12px;font-weight:700;color:#a8402f}
.rg-ax{display:flex;justify-content:space-between;font-size:11.5px;color:var(--muted);margin:0 0 14px}
.rg-l{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}
.rg-i{display:grid;grid-template-columns:14px 1fr;column-gap:8px;align-items:center;font-size:13px;color:var(--ink-2);line-height:1.3}
.rg-i i{width:12px;height:12px;border-radius:50%;background:#3d5a4e;grid-row:span 2}.rg-i.av i{background:#a9bdb7;border-radius:3px}.rg-i.co i{background:#2f4838;border-radius:3px}.rg-i.hi i{background:#4a615b}.rg-i.wk i{background:#a8402f;border-radius:2px;width:4px;height:14px;justify-self:center}
.rg-i b{color:var(--ink);font-size:14px}
.bar-div{border-top:1px dashed rgba(31,44,37,.22);margin:14px 0 10px;padding-top:8px}.bar-div span{font-size:11.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
.bars>.bar-div:first-child{border-top:0;margin-top:0;padding-top:0}
.lchart{width:100%;height:auto;display:block;margin:4px 0 6px}.lchart text{font-size:11.5px;fill:var(--muted);font-family:var(--body)}.lchart .lv{font-weight:800;font-size:12.5px}.lchart .lgap{font-weight:800;fill:#6b5f2a;font-size:10px}.lchart .lg{stroke:rgba(31,44,37,.08)}
.lkeys{display:flex;flex-wrap:wrap;gap:4px 16px;font-size:13.5px!important;color:var(--ink-2);margin:0 0 4px!important}.lkeys i{display:inline-block;width:18px;height:4px;border-radius:2px;margin-right:7px;vertical-align:middle}
.split{display:flex;height:30px;border-radius:9px;overflow:hidden;margin:6px 0 12px}.split i{display:block;height:100%}
.split-l{list-style:none;padding:0!important;margin:0 0 6px!important}.split-l li{display:grid;grid-template-columns:14px 1fr auto auto;gap:10px;align-items:center;font-size:15px!important;margin:0 0 6px!important}.split-l li i{width:12px;height:12px;border-radius:3px}.split-l em{font-style:normal;color:var(--muted);font-size:13px;min-width:34px;text-align:right}
.pie{width:190px;height:190px;border-radius:50%;margin:8px auto 16px;position:relative;display:grid;place-items:center}.pie::before{content:"";position:absolute;inset:34px;border-radius:50%;background:#fff}.pie span{position:relative;font-family:var(--head);font-weight:800;font-size:17px;text-align:center;line-height:1.2;max-width:110px}
.t-red{color:#d1173f}.t-green{color:#2f4838}.t-hl-red{color:#b3122f;background:#ebe6d3;font-weight:800;padding:2px 7px;border-radius:6px}.t-hl-green{color:#2f4838;background:#dfe6e1;font-weight:800;padding:2px 7px;border-radius:6px}
.chart figcaption{border-top:1px solid var(--line);padding-top:10px;margin-top:6px;font-size:13px;color:var(--muted)}
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin:24px 0}
.stat{background:linear-gradient(120deg,#6b5f2a 0%,#837538 100%);border-radius:20px;box-shadow:var(--shadow);padding:16px 16px 14px}
.stat b{display:block;font-family:var(--head);font-weight:800;font-size:28px;letter-spacing:-.02em;line-height:1.05;color:#fff}
.stat span{display:block;font-size:13.5px;color:#fff;font-weight:500;margin-top:6px;line-height:1.4}
.cta{display:flex;gap:20px;align-items:center}
.cta-face{width:130px;height:170px;object-fit:cover;object-position:50% 8%;border-radius:20px;flex:none;background:#000}
@media(max-width:560px){.cta{flex-direction:column;align-items:flex-start}.cta-face{width:96px;height:120px}}
.fine{font-size:12.5px!important;color:var(--muted);line-height:1.55;margin:8px 0 14px!important}
.svgfig{background:#fff;border-radius:22px;box-shadow:var(--shadow);padding:16px;margin:26px 0}
.svgfig svg{width:100%;height:auto;display:block}
.svgfig figcaption{border-top:1px solid var(--line);padding-top:10px;margin-top:10px}
.cover{margin:6px 0 18px}.cover img{width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:24px;box-shadow:var(--shadow);display:block;background:#e1ddd4}
.cover figcaption{font-size:12px}
.imgfig{background:#fff;border-radius:22px;box-shadow:var(--shadow);padding:10px 10px 12px;margin:26px 0}.imgfig img{border-radius:14px;display:block;width:100%}.imgfig figcaption{padding:0 6px}
a.card .card-img{width:calc(100% + 44px);margin:-22px -22px 6px;aspect-ratio:16/9;object-fit:cover;border-radius:26px 26px 0 0;max-width:none}
a.card{overflow:hidden}
.search{margin:22px 0 4px}.search input{width:100%;font:inherit;font-size:16px;padding:14px 18px;border-radius:999px;border:1px solid var(--line);background:#fff;box-shadow:var(--shadow);color:var(--ink)}.search input:focus{outline:2px solid var(--pink);outline-offset:2px}.search p{margin:12px 4px 0}
a.card[hidden]{display:none}
.search.big{position:relative}.search.big svg{position:absolute;left:20px;top:50%;width:22px;height:22px;transform:translateY(-50%);color:var(--muted);pointer-events:none}.search.big input{padding:18px 22px 18px 54px;font-size:17px}
.tabs{display:flex;gap:8px;overflow-x:auto;padding:4px 2px 10px;margin-top:14px;-webkit-overflow-scrolling:touch;scrollbar-width:none}.tabs::-webkit-scrollbar{display:none}
.tabs a{flex:none;text-decoration:none;font-weight:700;font-size:14px;padding:9px 16px;border-radius:999px;background:#fff;border:1px solid var(--line);color:var(--ink-2);white-space:nowrap}
.tabs a small{margin-left:7px;font-size:12px;color:var(--muted)}.tabs a:hover{border-color:var(--pink)}.tabs a[aria-current=page]{background:var(--ink);border-color:var(--ink);color:#fff}.tabs a[aria-current=page] small{color:#d0ccc3}
.lbl{font-size:12px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--muted);margin-right:4px}
.chip{font:inherit;font-size:13px;font-weight:700;text-decoration:none;padding:6px 13px;border-radius:999px;background:#fff;border:1px solid var(--line);color:var(--ink-2);cursor:pointer}.chip:hover{border-color:var(--pink)}.chip[aria-pressed=true],.chip[aria-current=page]{background:var(--pink);border-color:var(--pink);color:#fff}
.tx{display:flex;flex-direction:column;gap:8px;flex:1}.count{margin:14px 4px 0;font-size:14px;color:var(--muted);min-height:1px}
@media(min-width:720px){a.card.feat{grid-column:1/-1;flex-direction:row;align-items:stretch;gap:26px;padding:0}a.card.feat .card-img{width:46%;margin:0;aspect-ratio:auto;min-height:260px;object-fit:cover;border-radius:26px 0 0 26px;flex:none}a.card.feat .tx{padding:26px 26px 26px 0;justify-content:center}a.card.feat h3{font-size:30px}}
.browse{display:block;margin-top:6px}.filter-btn{margin:16px 0 4px;font:inherit;font-weight:700;font-size:14px;padding:10px 18px;border-radius:999px;border:2px solid #2a1a1d;background:#fff;color:#2a1a1d;cursor:pointer}
.side{display:none;background:#fff;border:2px solid #2a1a1d;border-radius:22px;padding:16px 18px;margin:12px 0}.side.open{display:block}
.side-h{margin:0 0 6px;font-size:12px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#E43D12}
.side ul{list-style:none;margin:0;padding:0}.side li[hidden]{display:none}
.side .grp{border-top:1px solid var(--line);padding:10px 0 4px;margin-top:8px}.side summary{cursor:pointer;font-weight:800;font-size:13px;letter-spacing:.04em;text-transform:uppercase;color:#2a1a1d;padding:2px 0 6px;list-style:none;display:flex;justify-content:space-between}.side summary::-webkit-details-marker{display:none}.side summary:after{content:"–";font-weight:700}.side details:not([open]) summary:after{content:"+"}
.cat a,.cat button{display:flex;width:100%;justify-content:space-between;align-items:center;gap:10px;font:inherit;font-size:15px;font-weight:600;text-decoration:none;text-align:left;color:#2a1a1d;background:none;border:0;border-radius:10px;padding:7px 10px;cursor:pointer}
.cat a:hover,.cat button:hover{background:#fde1e8}.cat small{font-size:12px;font-weight:700;color:var(--muted);flex:none}
.cat a[aria-current=page],.cat button[aria-pressed=true]{background:#E43D12;color:#fff}.cat a[aria-current=page] small,.cat button[aria-pressed=true] small{color:#fff}
.pf{width:100%;font:inherit;font-size:14px;padding:8px 12px;border-radius:999px;border:1px solid var(--line);margin:0 0 6px;background:#fff}
.showall,.morebtn{font:inherit;font-weight:700;font-size:14px;color:#2a1a1d;background:none;border:0;text-decoration:underline;cursor:pointer;padding:6px 10px}
.morebtn{display:block;margin:22px auto 6px;border:2px solid #2a1a1d;border-radius:999px;padding:12px 26px;text-decoration:none;background:#fff}.morebtn:hover{background:#FFA2B6}.morebtn[hidden]{display:none}
@media(min-width:960px){.filter-btn{display:none}.side,.side.open{display:block}.browse{display:grid;grid-template-columns:240px minmax(0,1fr);gap:28px;align-items:start}.side{position:sticky;top:14px;max-height:calc(100vh - 28px);overflow:auto;margin:14px 0}.results .count{margin-top:18px}.results .cards{margin-top:14px}}
@media(min-width:960px){.results .cards{grid-template-columns:1fr 1fr}}
@media(min-width:1180px){.results .cards{grid-template-columns:1fr 1fr}}
.empty{color:var(--muted)}
.score{position:relative;overflow:hidden;background:#fff;border-radius:24px;box-shadow:var(--shadow);padding:22px 18px 8px;margin:26px 0}.score:before{content:"";position:absolute;left:0;right:0;top:0;height:6px;background:var(--sunset)}
.sc-top{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;padding-bottom:12px;border-bottom:1px solid var(--line)}
.sc-note{font-size:13px!important;color:var(--muted);margin:2px 0 0!important;line-height:1.4}
.sc-total{margin:0!important;font-family:var(--head);line-height:1;white-space:nowrap}.sc-pct{font-style:normal;font-weight:700;font-size:17px;margin-left:8px;color:var(--ink-2);font-family:var(--body);letter-spacing:0}.sc-total b{font-size:40px;font-weight:800;letter-spacing:-.02em;background:var(--sunset);-webkit-background-clip:text;background-clip:text;color:transparent}.sc-total span{font-size:18px;font-weight:800;color:var(--muted)}
.sc-list{list-style:none;margin:0!important;padding:0!important}
.sc-row{margin:0!important;padding:12px 0;border-bottom:1px solid var(--line)}
.sc-h{display:flex;align-items:center;gap:10px}.sc-l{flex:1;font-weight:700;font-size:15.5px;color:var(--ink)}
.sc-pips{display:flex;gap:4px}.sc-pips i{width:16px;height:8px;border-radius:4px;background:rgba(31,44,37,.1)}.sc-pips i.on{background:var(--pink-d)}
.sc-n{font-family:var(--head);font-size:18px;min-width:12px;text-align:right}
.sc-why{font-size:14.5px!important;color:var(--ink-2);margin:5px 0 0!important;line-height:1.5}
.sc-if{font-size:13px!important;color:var(--muted);margin:4px 0 0!important}.sc-if:before{content:"→ "}
.sc-verdict{display:grid;gap:8px;padding:12px 0 6px}@media(min-width:620px){.sc-verdict{grid-template-columns:1fr 1fr}}
.sc-verdict p{margin:0!important;font-size:14.5px!important;line-height:1.45;border-radius:14px;padding:10px 12px}.sc-verdict b{display:block;font-size:12px;letter-spacing:.06em;text-transform:uppercase;margin-bottom:2px}
.sc-good{background:#e1e8e3}.sc-good b{color:#2f4838}.sc-pause{background:#efeadb}.sc-pause b{color:#5a4d17}
.sc-how{font-size:13.5px;color:var(--ink-2);padding:6px 0 8px}.sc-how summary{cursor:pointer;font-weight:700;color:var(--pink-d);padding:6px 0}.sc-how ul{padding-left:18px;margin:6px 0}.sc-how li{font-size:13.5px!important;margin:0 0 6px}.sc-how p{font-size:13px!important;color:var(--muted)}
footer{position:relative;z-index:1;padding:26px 0 36px;color:var(--muted);font-size:12px;line-height:1.7;text-align:center}
`;
const FONTS = `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">`;
const WA = "https://wa.me/6591805759";
// Same top-right menu as the homepage (copied from newlaunch.rsvp; "Start here"/"Reviews" point back to the homepage).
function topNav(onIndex) {
  const current = onIndex ? ' aria-current="page"' : "";
  return `<nav class="top-links" aria-label="Page"><a class="art-nav" href="/articles/"${current}>Articles</a> <a class="hide-sm" href="/#start">Start here</a> <a class="hide-sm" href="/#reviews">Reviews</a> <details class="soc" id="soc"> <summary aria-label="Social media links">Socials <svg class="chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></path></svg></summary> <div class="soc-menu"> <a href="https://instagram.com/asktjchew" target="_blank" rel="noopener"><span class="ic ig"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"></rect><circle cx="12" cy="12" r="4"></circle><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"></circle></svg></span>Instagram<small>@asktjchew</small></a> <a href="https://tiktok.com/@asktjchew" target="_blank" rel="noopener"><span class="ic tt"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.6 3h-3.1v12.2a2.9 2.9 0 1 1-2.9-2.9c.3 0 .6 0 .9.1V9.3a6 6 0 1 0 5.1 5.9V9.1a7.4 7.4 0 0 0 4.4 1.4V7.4a4.4 4.4 0 0 1-4.4-4.4Z"></path></svg></span>TikTok<small>@asktjchew</small></a> <a href="https://facebook.com/asktjchew" target="_blank" rel="noopener"><span class="ic fb"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 21v-7.5H16l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4a21 21 0 0 0-2.3-.1c-2.3 0-3.9 1.4-3.9 4v2.2H8v3h2.4V21h3.1Z"></path></svg></span>Facebook<small>asktjchew</small></a> <a href="https://linkedin.com/in/tj-chew" target="_blank" rel="noopener"><span class="ic li"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M6.9 8.8H3.6V20h3.3V8.8ZM5.2 3.5a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8ZM20.4 13.6c0-3-.6-5.1-4.1-5.1-1.7 0-2.8.9-3.2 1.8h-.1V8.8H9.8V20h3.3v-5.5c0-1.5.3-2.9 2.1-2.9 1.8 0 1.8 1.6 1.8 3V20h3.4v-6.4Z"></path></svg></span>LinkedIn<small>tj-chew</small></a> </div> </details> <a class="wa-link" href="https://wa.me/6591805759" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35m-5.42 7.4h-.01a9.87 9.87 0 0 1-5.03-1.37l-.36-.22-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.83 9.83 0 0 1 2.89 6.99c0 5.45-4.44 9.89-9.88 9.89m8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.9a11.82 11.82 0 0 0-3.48-8.4Z"></path></svg><b>WhatsApp me</b></a> </nav>`;
}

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
<meta name="theme-color" content="#e9e6e0">
${extraHead}
${FONTS}
<style>${CSS}</style>
${ld.map(j => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, "\\u003c")}</script>\n`).join("")}</head>
<body>
<div class="blobs" aria-hidden="true"><i></i><i></i></div>
<div class="wrap">
<header class="top"><a class="logo" href="/">TJ <span>Chew</span></a>
${topNav(url.endsWith("/articles/"))}</header>
</div>
<main>${body}</main>
<footer>TJ Chew · CEA Reg. R067711F<br>ERA Realty Network Pte Ltd · CEA Licence L3002382K</footer>
<script>(()=>{const side=document.getElementById("toc-side");if(!side)return;const btn=document.getElementById("toc-btn"),links=[...side.querySelectorAll("ol a")],heads=links.map(a=>document.getElementById(a.getAttribute("href").slice(1))).filter(Boolean);
const close=()=>{side.classList.remove("open");btn.setAttribute("aria-expanded","false")};
btn.addEventListener("click",()=>{const o=side.classList.toggle("open");btn.setAttribute("aria-expanded",String(o))});
side.addEventListener("click",e=>{if(e.target.closest("a"))close()});
side.querySelector(".toc-up").addEventListener("click",e=>{e.preventDefault();scrollTo({top:0,behavior:"smooth"})});
document.addEventListener("click",e=>{if(!side.contains(e.target)&&e.target!==btn)close()});
const tick=()=>{let cur=-1;heads.forEach((h,i)=>{if(h.getBoundingClientRect().top<innerHeight*.3)cur=i});links.forEach((a,i)=>a.classList.toggle("on",i===cur))};
addEventListener("scroll",tick,{passive:true});addEventListener("resize",tick);tick()})()</script>
<script>(()=>{const val=c=>{const d=c.dataset.v;if(d!==undefined)return d===""?null:isNaN(+d)?d:+d;const t=c.textContent.trim();if(!t||t==="–")return null;const m=t.replace(/,/g,"").match(/-?\\d+(\\.\\d+)?/);if(!m||!/^(S\\$|-?\\d)/.test(t))return t.toLowerCase();let v=+m[0];if(/^S\\$[\\d.]+m/.test(t))v*=1e6;return v};
document.querySelectorAll("article .tbl table").forEach(tb=>{const body=tb.tBodies[0];if(!body||body.rows.length<3||!tb.tHead)return;tb.classList.add("sortable");const ths=[...tb.tHead.rows[0].cells];ths.forEach((th,i)=>{th.tabIndex=0;const go=()=>{const dir=th.dataset.dir==="asc"?"desc":"asc";ths.forEach(x=>{delete x.dataset.dir;x.removeAttribute("aria-sort")});th.dataset.dir=dir;th.setAttribute("aria-sort",dir==="asc"?"ascending":"descending");const rs=[...body.rows];rs.sort((a,b)=>{const x=val(a.cells[i]),y=val(b.cells[i]);if((x===null)!==(y===null))return x===null?1:-1;return(x<y?-1:x>y?1:0)*(dir==="asc"?1:-1)});rs.forEach(r=>body.appendChild(r))};th.addEventListener("click",go);th.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();go()}})})})})()</script>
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

const articleTopicHref = meta => { const t = facets(meta).topic; return TOPICS.some(([k]) => k === t) ? `/articles/topic/${t}/` : "/articles/"; };
function articlePage(meta, md) {
  const url = `${SITE}/articles/${meta.slug}/`;
  const { html, toc } = markdown(md);
  const draft = meta.status !== "published";
  const body = `<div class="wrap narrow"><article>
${draft ? `<p class="pill" style="background:#e6dfc0">DRAFT · not published · for review</p>` : ""}
<p><a class="pill" href="${articleTopicHref(meta)}"><span class="dot"></span>${esc(meta.category || "Articles")}</a></p>
<h1>${inline(meta.title)}</h1>
${meta.cover ? `<figure class="cover"><img src="${imgSrc(meta.cover)}" alt="${esc(meta.cover_alt || "")}" fetchpriority="high"><figcaption>${inline(meta.cover_credit || "")}</figcaption></figure>` : ""}
<p class="lede">${inline(meta.description)}</p>
<p class="meta"><span>By TJ Chew</span><span>${fmtDate(meta.date)}</span>${meta.updated ? `<span><em>Updated ${fmtDate(meta.updated)}</em></span>` : ""}<span>${readMins(md)} min read</span></p>
${toc.length > 2 ? (() => {
  // Inline contents box near the top, plus a side panel that follows the reader (wide screens) or a "Contents" button (phones).
  const items = toc.filter(t => t.id !== "sources").map(t => `<li><a href="#${t.id}">${t.txt}</a></li>`).join("");
  return `<nav class="toc" id="toc-top"><p>In this article</p><ol>${items}</ol></nav>
<nav class="toc-side" id="toc-side" aria-label="Contents"><p>Contents</p><ol>${items}</ol><a class="toc-up" href="#">Back to top</a></nav>
<button class="toc-btn" id="toc-btn" type="button" aria-controls="toc-side" aria-expanded="false">Contents</button>`;
})() : ""}
${(() => {
  const cta = `<section class="cta"><img class="cta-face" src="${FACE}" alt="TJ Chew, property agent" loading="lazy"><div><h2>Want the numbers for your situation?</h2><p>Tell me your budget and timeline and I'll walk you through whether this launch fits, with no hard sell.</p><a class="btn wa" href="${WA}?text=${encodeURIComponent(`Hi TJ, I read your article on ${meta.project || meta.title}`)}">WhatsApp TJ</a></div></section>`;
  const h = sourcesIds(html);
  const bl = backlinks(meta);
  return h.includes('<h2 id="sources">') ? h.replace('<h2 id="sources">', bl + cta + '\n<h2 id="sources">') : h + bl + cta;
})()}
${keepReading(meta)}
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
// ---------- browse taxonomy (topic / region / project) ----------
const TOPICS = [["new-launch", "New launch"], ["ec", "EC"], ["resale", "Resale"], ["market", "Market"], ["guides", "Guides"]];
const TOPIC_BLURB = { "new-launch": "Reviews of condo launches: land cost, likely launch prices and who each one suits.", ec: "Executive condominium launches and rules, with resale and harmonisation comparisons.", resale: "Older condos and resale homes: what to pay and what to check.", market: "Prices, premiums and trends across the Singapore property market.", guides: "Reference pages you can come back to, such as the monthly new launch price guide." };
const REGION_NOTE = { CCR: "Core Central Region: prime districts 9, 10, 11 and the city centre", RCR: "Rest of Central Region: city fringe", OCR: "Outside Central Region: suburban estates" };
let TAXO = {};
try { TAXO = JSON.parse(readFileSync(join(ROOT, "articles-src", "data", "taxonomy.json"), "utf8")); } catch {}
const catTopic = c => ({ "new launch": "new-launch", ec: "ec", resale: "resale", market: "market", guide: "guides", guides: "guides" })[String(c || "").toLowerCase()] || "market";
function facets(meta) {
  const t = TAXO[meta.slug] || {};
  const region = String(meta.region || t.region || "").toUpperCase();
  return { topic: meta.topic || t.topic || catTopic(meta.category), region: REGION_NOTE[region] ? region : "", project: meta.project || t.project || "" };
}
const projSlug = p => slugify(p);
function indexPage(allPosts, view = {}) {
  // view: {} = all articles | {topic} = one topic | {project} = one project
  const fx = new Map(allPosts.map(p => [p.meta.slug, facets(p.meta)]));
  const posts = allPosts.filter(p => (!view.topic || fx.get(p.meta.slug).topic === view.topic) && (!view.project || projSlug(fx.get(p.meta.slug).project) === view.project));
  const path = view.topic ? `/articles/topic/${view.topic}/` : view.project ? `/articles/project/${view.project}/` : "/articles/";
  const url = SITE + path;
  const topicName = Object.fromEntries(TOPICS);
  const usedTopics = TOPICS.filter(([k]) => allPosts.some(p => fx.get(p.meta.slug).topic === k));
  const count = k => allPosts.filter(p => fx.get(p.meta.slug).topic === k).length;
  const regions = ["CCR", "RCR", "OCR"].filter(r => posts.some(p => fx.get(p.meta.slug).region === r));
  // Every project gets a page; ones with a single article are noindex (thin) and left out of the sitemap.
  const projMap = new Map();
  for (const p of allPosts) { const n = fx.get(p.meta.slug).project; if (n) (projMap.get(n) || projMap.set(n, []).get(n)).push(p); }
  const card = ({ meta, body }, big) => { const f = fx.get(meta.slug); return `<a class="card${big ? " feat" : ""}" href="/articles/${meta.slug}/" data-region="${f.region}" data-search="${esc(searchText(meta, body))}">${meta.cover ? `<img class="card-img" src="${imgSrc(meta.cover)}" alt="" loading="${big ? "eager" : "lazy"}">` : ""}<div class="tx"><span class="k">${esc(topicName[f.topic] || "Article")}${f.region ? ` · ${f.region}` : ""} · ${fmtDate(meta.date)}</span><h3>${inline(meta.title)}</h3><p>${inline(meta.description)}</p><span class="more">Read · ${readMins(body)} min →</span></div></a>`; };
  const head = view.topic ? topicName[view.topic] : view.project ? (projMap.get([...projMap.keys()].find(n => projSlug(n) === view.project)) ? [...projMap.keys()].find(n => projSlug(n) === view.project) : "Project") : "";
  const h1 = view.topic ? `${head}: <span class="grad">articles</span>` : view.project ? `${esc(head)}: <span class="grad">everything we have written</span>` : `Singapore property, <span class="grad">explained straight.</span>`;
  const lede = view.topic ? TOPIC_BLURB[view.topic] : view.project ? "All our articles on this project, newest first." : "Plain-English breakdowns of new launches, resale homes and the wider market: what the numbers say, who a home suits, and what to check before you sign anything.";
  // Left menu, organised like a shop's category list: Topic and Project are real pages (links), Region narrows the current page.
  const regionCount = r => posts.filter(p => fx.get(p.meta.slug).region === r).length;
  const regionList = ["CCR", "RCR", "OCR"].filter(r => regionCount(r) > 0);
  const projSorted = [...projMap].map(([n, ps]) => ({ n, c: ps.length })).sort((x, y) => y.c - x.c || x.n.localeCompare(y.n));
  const projLi = ({ n, c }, i) => `<li${i >= 6 ? ' class="more" hidden' : ""} data-n="${esc(n.toLowerCase())}"><a href="/articles/project/${projSlug(n)}/"${view.project === projSlug(n) ? ' aria-current="page"' : ""}>${esc(n)}<small>${c}</small></a></li>`;
  const sideNav = `<nav class="side" id="side" aria-label="Browse articles">
<p class="side-h">Browse</p>
<ul class="cat"><li><a href="/articles/"${!view.topic && !view.project ? ' aria-current="page"' : ""}>All articles<small>${allPosts.length}</small></a></li></ul>
<details class="grp" open><summary>Topic</summary><ul class="cat">${usedTopics.map(([k, n]) => `<li><a href="/articles/topic/${k}/"${view.topic === k ? ' aria-current="page"' : ""}>${n}<small>${count(k)}</small></a></li>`).join("")}</ul></details>
${regionList.length ? `<details class="grp" open><summary>Region</summary><ul class="cat regions">${regionList.map(r => `<li><button type="button" data-r="${r}" aria-pressed="false" title="${REGION_NOTE[r]}">${r}<small>${regionCount(r)}</small></button></li>`).join("")}</ul></details>` : ""}
${projSorted.length ? `<details class="grp" open><summary>Project</summary>${projSorted.length > 8 ? `<input class="pf" type="search" placeholder="Find a project" aria-label="Find a project" autocomplete="off">` : ""}<ul class="cat projs">${projSorted.map(projLi).join("")}</ul>${projSorted.length > 6 ? `<button type="button" class="showall" id="showall">Show all ${projSorted.length} projects</button>` : ""}</details>` : ""}
</nav>`;
  const list = view.topic || view.project ? posts.map(p => card(p, false)).join("\n") : posts.map((p, i) => card(p, i === 0)).join("\n");
  const body = `<div class="wrap"><section style="padding:18px 0 10px">
<span class="pill"><span class="dot"></span>${view.topic ? `<a href="/articles/" style="text-decoration:none">Articles</a> · ${esc(head)}` : view.project ? `<a href="/articles/" style="text-decoration:none">Articles</a> · Project` : "Articles"}</span>
<h1>${h1}</h1>
<p class="lede" style="max-width:640px">${lede}</p>
${allPosts.length ? `<form class="search big" role="search" onsubmit="return false"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="m20 20-3.5-3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><input id="q" type="search" placeholder="Search ${view.topic ? esc(head) + " articles" : "articles"}, e.g. Lorong Chuan, harmonisation, schools" aria-label="Search articles" autocomplete="off"></form>` : ""}
<button type="button" class="filter-btn" id="filter-btn" aria-controls="side" aria-expanded="false">Browse and filter</button>
<div class="browse">
${sideNav}
<div class="results">
<p id="q-count" class="count" aria-live="polite"></p>
<p id="q-none" class="empty" hidden>No articles match that yet. Try another word, clear the region, or <a href="${WA}">ask TJ on WhatsApp</a>.</p>
<div class="cards" id="cards">${list || `<p class="empty">First articles coming soon.</p>`}</div>
<button type="button" class="morebtn" id="morebtn" hidden></button>
</div></div>
<script>
(function(){var q=document.getElementById("q");if(!q)return;var PAGE=12,pages=1,cards=[].slice.call(document.querySelectorAll("#cards .card")),none=document.getElementById("q-none"),cnt=document.getElementById("q-count"),more=document.getElementById("morebtn"),btns=[].slice.call(document.querySelectorAll(".regions button")),reg="",FEAT=${view.topic || view.project ? "false" : "true"};
function run(reset){if(reset===true)pages=1;var words=q.value.toLowerCase().trim().split(/\s+/).filter(Boolean),hits=[];cards.forEach(function(c){var t=c.getAttribute("data-search");var ok=words.every(function(w){return t.indexOf(w)>-1})&&(!reg||c.getAttribute("data-region")===reg);c.classList.remove("feat");c._ok=ok;if(ok)hits.push(c)});
var filtering=!!(q.value||reg),limit=filtering?hits.length:pages*PAGE;cards.forEach(function(c){c.hidden=!(c._ok&&hits.indexOf(c)<limit)});
if(!filtering&&FEAT&&hits[0])hits[0].classList.add("feat");
none.hidden=hits.length>0;cnt.textContent=filtering?hits.length+(hits.length===1?" article":" articles"):"";
var left=hits.length-limit;more.hidden=left<=0;more.textContent="Show "+Math.min(PAGE,left)+" more ("+left+" left)";
try{var u=new URL(location.href);q.value?u.searchParams.set("q",q.value):u.searchParams.delete("q");reg?u.searchParams.set("region",reg):u.searchParams.delete("region");history.replaceState(null,"",u)}catch(e){}}
q.addEventListener("input",function(){run(true)});more.addEventListener("click",function(){pages++;run()});
btns.forEach(function(b){b.addEventListener("click",function(){reg=reg===b.dataset.r?"":b.dataset.r;btns.forEach(function(x){x.setAttribute("aria-pressed",String(x.dataset.r===reg))});run(true)})});
var side=document.getElementById("side"),fb=document.getElementById("filter-btn");fb.addEventListener("click",function(){var o=side.classList.toggle("open");fb.setAttribute("aria-expanded",String(o))});
var sa=document.getElementById("showall"),pf=side.querySelector(".pf"),pli=[].slice.call(side.querySelectorAll(".projs li"));
function pj(){var t=pf?pf.value.toLowerCase().trim():"",all=sa&&sa.dataset.open==="1";pli.forEach(function(li){var m=!t||li.dataset.n.indexOf(t)>-1;li.hidden=!m||(!t&&!all&&li.classList.contains("more"))})}
if(sa)sa.addEventListener("click",function(){var o=sa.dataset.open==="1";sa.dataset.open=o?"0":"1";sa.textContent=o?"Show all "+pli.length+" projects":"Show fewer";pj()});if(pf)pf.addEventListener("input",pj);
try{var p=new URLSearchParams(location.search),v=p.get("q"),r=p.get("region");if(r){var m=btns.filter(function(b){return b.dataset.r===r.toUpperCase()})[0];if(m){reg=m.dataset.r;m.setAttribute("aria-pressed","true")}}if(v)q.value=v}catch(e){}run(true)})();
</script>
${DISCLAIMER}
</section></div>`;
  const title = view.topic ? `${head} articles: Singapore property | TJ Chew` : view.project ? `${head}: all articles | TJ Chew` : "Singapore new launch reviews and property articles | TJ Chew";
  const desc = view.topic || view.project ? lede : "Plain-English reviews of Singapore new launches, resale homes and the property market: land prices, likely launch prices, harmonised psf comparisons, schools and who each home suits. By TJ Chew.";
  const crumbs = [{ "@type": "ListItem", position: 1, name: "Home", item: SITE + "/" }, { "@type": "ListItem", position: 2, name: "Articles", item: SITE + "/articles/" }].concat(view.topic || view.project ? [{ "@type": "ListItem", position: 3, name: head, item: url }] : []);
  return shell({ title, description: desc, url, body, robots: view.project && posts.length < 2 ? "noindex,follow" : undefined,
    jsonld: [{ "@context": "https://schema.org", "@type": "Blog", name: SITE_NAME, url, inLanguage: "en-SG", author: { "@type": "Person", name: "TJ Chew", url: SITE + "/" },
      blogPost: posts.map(({ meta }) => ({ "@type": "BlogPosting", headline: meta.title.slice(0, 110), url: `${SITE}/articles/${meta.slug}/`, datePublished: meta.date })) },
      { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: crumbs }] });
}
const absImg = src => !src ? null : /^https?:/.test(src) ? src : SITE + "/articles/" + src;
const xmlEsc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// sitemap.xml lives at /articles/sitemap.xml (the Worker only serves /articles*). Submit it in Google Search Console.
function sitemap(posts) {
  const lm = posts.map(p => p.meta.updated || p.meta.date).sort().pop();
  const pc = {}; for (const p of posts) { const n = facets(p.meta).project; if (n) pc[projSlug(n)] = (pc[projSlug(n)] || 0) + 1; }
  const urls = [{ loc: `${SITE}/articles/`, lastmod: lm }]
    .concat([...new Set(posts.map(p => facets(p.meta).topic))].map(t => ({ loc: `${SITE}/articles/topic/${t}/`, lastmod: lm })))
    .concat(Object.keys(pc).filter(k => pc[k] > 1).map(k => ({ loc: `${SITE}/articles/project/${k}/`, lastmod: lm })))
    .concat(posts.map(({ meta }) => ({ loc: `${SITE}/articles/${meta.slug}/`, lastmod: meta.updated || meta.date, img: absImg(meta.cover) })));
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.map(u => `<url><loc>${u.loc}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ""}${u.img ? `<image:image><image:loc>${xmlEsc(u.img)}</image:loc></image:image>` : ""}</url>`).join("\n")}
</urlset>
`;
}
function rssFeed(posts) {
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

// Lowercased plain text used by the index search (title, description, category, body).
function searchText(meta, body) {
  const plain = body.replace(/^:::.*$/gm, " ").replace(/!\[[^\]]*\]\([^)]*\)/g, " ").replace(/\[\^\d+\]/g, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/[#*|>~`_-]/g, " ");
  return [meta.title, meta.description, meta.category, meta.project, plain].join(" ").toLowerCase().replace(/\s+/g, " ").slice(0, 20000);
}
// Feed for the homepage's "latest articles" row (read by the home-page Worker).
// Price estimate for the homepage slider: read from the post's own `::: range` block (avg and walk lines). Posts without both get none.
function estimateOf(body, meta = {}) {
  // Launched projects: a real launch average (one number) plus a walk-away. Frontmatter launch_avg/walk_away works where the article has no range block.
  if (meta.launch_avg && meta.walk_away) return { avgLow: Number(meta.launch_avg), avgHigh: Number(meta.launch_avg), walkAway: Number(meta.walk_away), launched: true };
  const m = body.match(/^::: range[^\n]*\n([\s\S]*?)^:::\s*$/m);
  if (!m) return null;
  const d = {};
  m[1].split("\n").filter(r => r.trim()).forEach(r => { const [k, v] = r.split("|").map(c => c.trim()); d[k] = v; });
  const avg = (d.avg || "").split("-").map(Number), walk = Number(d.walk);
  if (avg.length === 1 && avg[0] && walk) return { avgLow: avg[0], avgHigh: avg[0], walkAway: walk, launched: true };
  if (avg.length !== 2 || avg.some(n => !n) || !walk) return null;
  return { avgLow: avg[0], avgHigh: avg[1], walkAway: walk };
}
function feed(posts) {
  return JSON.stringify({ updated: new Date().toISOString(), posts: posts.map(({ meta, body }) => {
    const f = facets(meta), est = estimateOf(body, meta);
    return {
      title: meta.title, description: meta.description, category: meta.category || "Article", date: meta.date, dateLabel: fmtDate(meta.date),
      url: `/articles/${meta.slug}/`, cover: meta.cover ? (meta.cover.startsWith("img/") ? `/articles/${meta.cover}` : meta.cover) : null, readMins: readMins(body),
      slug: meta.slug, project: f.project || meta.project || "", kind: f.topic === "ec" ? "EC" : f.region, ...(est ? { estimate: est } : {}),
    };
  }) }, null, 1);
}
// ---------- run ----------
const posts = readdirSync(SRC).filter(f => f.endsWith(".md")).map(f => {
  const raw = readFileSync(join(SRC, f), "utf8");
  // Fail the build if a merge left conflict markers in a source file, so they can never go live.
  const bad = raw.split("\n").findIndex(l => /^(<{7}( |$)|={7}$|>{7}( |$))/.test(l));
  if (bad >= 0) { console.error(`Merge conflict marker in articles-src/posts/${f} line ${bad + 1}. Resolve it before building.`); process.exit(1); }
  return { file: f, ...parseFile(raw, f) };
});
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
  const used = new Set(live.map(p => facets(p.meta).topic));
  for (const [k] of TOPICS) if (used.has(k)) { mkdirSync(join(OUT, "topic", k), { recursive: true }); writeFileSync(join(OUT, "topic", k, "index.html"), indexPage(live, { topic: k })); }
  const projCount = {};
  for (const p of live) { const n = facets(p.meta).project; if (n) projCount[projSlug(n)] = (projCount[projSlug(n)] || 0) + 1; }
  for (const [k, n] of Object.entries(projCount)) { mkdirSync(join(OUT, "project", k), { recursive: true }); writeFileSync(join(OUT, "project", k, "index.html"), indexPage(live, { project: k })); }
  writeFileSync(join(OUT, "index.json"), feed(live));
  cpSync(join(ROOT, "articles-src", "img"), join(OUT, "img"), { recursive: true });
  // Compress the live copies (articles-src/img stays untouched, so open article PRs never conflict over image bytes).
  const opt = spawnSync("python3", [join(ROOT, "articles-src", "optimize-images.py"), join(OUT, "img")], { encoding: "utf8" });
  if (opt.status === 0) process.stdout.write(opt.stdout), process.stderr.write(opt.stderr);
  else console.warn("WARNING: images not compressed (needs python3 + Pillow: pip install pillow).\n" + (opt.stderr || opt.error || ""));
  writeFileSync(join(OUT, "sitemap.xml"), sitemap(live));
  writeFileSync(join(OUT, "feed.xml"), rssFeed(live));
  for (const p of live) { mkdirSync(join(OUT, p.meta.slug), { recursive: true }); writeFileSync(join(OUT, p.meta.slug, "index.html"), articlePage(p.meta, p.body)); }
  console.log(`built ${live.length} published article(s); ${posts.length - live.length} draft(s) skipped`);
}
