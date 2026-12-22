// Tower ride. Scroll position picks a rendered frame; every section is ordinary HTML on top.
// Frames: frames/d/001.webp (1600x900) for wide screens, frames/m/001.webp for phones. Made by make_frames.sh.
{
const SETS = { d: 120, m: 60 };                 // frames per set, evenly spaced from rooftop (first) to lobby (last)
const FOCUS = [.735, .56, .74, .68, .74, .7, .68, .66]; // which part of the picture a phone keeps, per floor (0 left, 1 right)
// The render is lit like midday inside, so the time of day is graded on top: [multiply colour] per floor, sunrise to dusk.
const LIGHT = [[255,255,255],[255,240,222],[255,250,242],[255,247,232],[255,232,200],[255,218,182],[240,200,196],[194,176,214]];
const BOARD = [[185,125],[1094,126],[1127,545],[160,544]]; // billboard corners in the first frame, on a 1280x720 grid

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, live = /(^|\.)newlaunch\.rsvp$/.test(location.hostname);
const calm = matchMedia("(prefers-reduced-motion:reduce)").matches || navigator.connection?.saveData;
root.classList.add("js");

// ---------- content ----------
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const POSTS = [
  { url: "/articles/upcoming-new-launches-2027/", cover: "img/new-launches-2027-cover.jpg", dateLabel: "21 December 2026", readMins: 14, title: "Seven new launches by March 2027, and the early birds see the fewest price lists" },
  { url: "/articles/gls-1h2027-land-sales/", cover: "img/gls-1h2027-cover.jpg", dateLabel: "17 December 2026", readMins: 13, title: "4,760 more homes, and no discount in sight: what the 2027 land sales mean for 2028 condo prices" },
  { url: "/articles/solano-grand/", cover: "img/solano-grand-cover.jpg", dateLabel: "14 December 2026", readMins: 21, title: "Solano Grand: Bukit Panjang waited 16 years for a new EC. Is it worth the wait?" }
];
const STEPS = [
  ["Week 1", "A coffee chat", "You tell me your plans, your family and your timeline. I listen first. No showflat, no pitch."],
  ["Week 1 to 2", "Your numbers, in full", "I work out your budget: cash, CPF, loan, and what happens if rates go up. You see the whole picture before we view anything."],
  ["Week 2 to 4", "A shortlist that makes sense", "I compare new launches and resale homes like for like, and tell you which ones I'd skip and why."],
  ["Before you commit", "Sell and buy in the right order", "Upgrading? I plan the timeline so you don't pay two loans at once or end up renting in between."],
  ["Deal day", "Negotiation and paperwork", "I negotiate hard for you and coordinate the OTP, bank loan and lawyers, so nothing slips through."],
  ["Keys and after", "Still here after the keys", "Defects, renting out, or your next move a few years later. Same WhatsApp, same me."]
];
const site = u => (u.startsWith("/") && !live ? "https://newlaunch.rsvp" + u : u);
const showPosts = p => { $("#posts").innerHTML = p.slice(0, 3).map(a => `<a href="${esc(site(a.url))}"><img src="${esc(site(a.cover))}" alt="" loading="lazy" width="132" height="82"><div><small>${esc(a.dateLabel)}, ${esc(a.readMins)} min read</small><h3>${esc(a.title)}</h3></div></a>`).join(""); };
showPosts(POSTS);
$("#steps").innerHTML = STEPS.map(([w, h, p], i) => `<details name="step"${i ? "" : " open"}><summary><span>${w}</span><h3>${h}</h3></summary><p>${p}</p></details>`).join("");
if (live) {
  fetch("https://tjchew.github.io/coursera-test/articles/index.json").then(r => r.json()).then(j => j.posts?.length && showPosts(j.posts)).catch(() => {});
  fetch("/tj/api/stats").then(r => r.json()).then(j => $$("[data-stat]").forEach(b => { if (j[b.dataset.stat]) b.textContent = j[b.dataset.stat]; })).catch(() => {});
} else $$('a[href^="/"]').forEach(a => { a.href = site(a.getAttribute("href")); });

// ---------- floors and lift panel ----------
const floors = $$("main section"), lift = $("#lift"), dock = $("#dock-floor");
lift.innerHTML = floors.map(s => `<a href="#${s.id}">${s.dataset.floor}<span>${s.dataset.name}</span></a>`).join("");
const toggle = o => { lift.classList.toggle("open", o); dock.setAttribute("aria-expanded", o); };
dock.onclick = () => toggle(!lift.classList.contains("open"));
lift.onclick = () => toggle(false);
let here = -1;
const setFloor = i => {
  if (i === here) return; here = i;
  $$("a", lift).forEach((a, k) => { a.classList.toggle("on", k === i); k === i ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"); });
  $$(".bar nav a").forEach(a => a.classList.toggle("on", a.hash === "#" + floors[i].id));
  $("b", dock).textContent = floors[i].dataset.floor; $("span", dock).textContent = floors[i].dataset.name;
};

// ---------- film ----------
const film = $("#film"), ctx = film.getContext("2d"), board = $("#board");
let tall, W, H, dpr, marks = [], pos = 0, goal = 0, set, imgs = [], drawn = "", raf = 0;
const file = i => `frames/${set}/${String(i + 1).padStart(3, "0")}.webp`;
function load(i) {
  if (imgs[i]) return imgs[i].ready;
  const im = new Image(); imgs[i] = im;
  im.ready = new Promise(ok => { im.onload = im.onerror = () => { im.ok = im.naturalWidth > 0; drawn = ""; wake(); ok(); }; });
  im.src = file(i); return im.ready;
}
// Rooftop first, then each floor's stop, then the frames in between from coarse to fine.
async function loadAll() {
  const mine = set, n = SETS[set], stops = floors.map((_, k) => Math.round(k / 7 * (n - 1)));
  await load(0);
  await Promise.all(stops.map(load));
  if (calm) return;
  for (const gap of [8, 4, 2, 1]) {
    const list = []; for (let i = 0; i < n; i += gap) if (!imgs[i]) list.push(i);
    while (list.length) { if (set !== mine) return; await Promise.all(list.splice(0, 6).map(load)); }
  }
}
function measure() {
  const wasTall = tall; tall = innerWidth < 900 || innerWidth / innerHeight < 1.3;
  root.classList.toggle("tall", tall);
  if (tall !== wasTall) { set = tall ? "m" : "d"; imgs = []; loadAll(); }
  const box = $("#stage").getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 2);
  W = box.width; H = box.height; film.width = W * dpr; film.height = H * dpr;
  const vh = innerHeight;
  // A floor holds still while its card is on screen; the lift moves in the gaps.
  marks = floors.map(s => { const y = s.offsetTop, h = s.offsetHeight, lead = tall ? vh * .12 : vh * .08; return [y - lead, Math.max(y + lead, y + h - vh * (tall ? .7 : .92))]; });
  marks[0][0] = 0; marks[7][0] = Math.min(marks[7][0], root.scrollHeight - vh - 30); drawn = ""; scroll();
}
function fit(im, k) { // cover the stage, keeping the chosen part in view
  const s = Math.max(W / im.naturalWidth, H / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s;
  const a = Math.floor(k), f = FOCUS[a] + ((FOCUS[a + 1] ?? FOCUS[a]) - FOCUS[a]) * (k - a);
  return [tall ? Math.min(0, Math.max(W - w, W / 2 - w * f)) : (W - w) / 2, tall ? 0 : (H - h) / 2, w, h];
}
function draw() {
  const n = SETS[set]; let i = Math.round(pos / 7 * (n - 1));
  if (calm) i = Math.round(Math.round(pos) / 7 * (n - 1));
  if (!imgs[i]?.ok) for (let d = 1; d < n; d++) { if (imgs[i - d]?.ok) { i -= d; break; } if (imgs[i + d]?.ok) { i += d; break; } }
  const im = imgs[i]; if (!im?.ok) return;
  const key = i + "|" + pos.toFixed(2); if (key === drawn) return; drawn = key;
  const [x, y, w, h] = fit(im, pos);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.imageSmoothingQuality = "high"; ctx.drawImage(im, x, y, w, h);
  const a = Math.min(6, Math.floor(pos)), c = LIGHT[a].map((v, k) => v + (LIGHT[a + 1][k] - v) * (pos - a));
  ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = `rgb(${c.map(Math.round)})`; ctx.fillRect(0, 0, W, H);
  // On phones the rendered billboard is the hero picture (no HTML photo over it), so lift its brightness.
  if (tall && pos < 1) { ctx.globalCompositeOperation = "color-dodge"; const v = Math.round(58 * (1 - pos)); ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(0, 0, W, H); }
  ctx.globalCompositeOperation = "source-over";
}
// Maps the 902x414 HTML billboard onto the four corners of the rendered one.
function hang() {
  if (tall) return;
  const s = Math.max(W / 1280, H / 720), ox = (W - 1280 * s) / 2, oy = (H - 720 * s) / 2;
  const [p0, p1, p2, p3] = BOARD.map(([x, y]) => [ox + x * s, oy + y * s]), w = 902, h = 414;
  const dx1 = p1[0] - p2[0], dx2 = p3[0] - p2[0], dx3 = p0[0] - p1[0] + p2[0] - p3[0], dy1 = p1[1] - p2[1], dy2 = p3[1] - p2[1], dy3 = p0[1] - p1[1] + p2[1] - p3[1];
  const det = dx1 * dy2 - dx2 * dy1, g = (dx3 * dy2 - dx2 * dy3) / det, q = (dx1 * dy3 - dx3 * dy1) / det;
  const a = p1[0] - p0[0] + g * p1[0], b = p3[0] - p0[0] + q * p3[0], d = p1[1] - p0[1] + g * p1[1], e = p3[1] - p0[1] + q * p3[1];
  board.style.transform = `translateY(${scrollY}px) matrix3d(${a / w},${d / w},0,${g / w},${b / h},${e / h},0,${q / h},0,0,1,0,${p0[0]},${p0[1]},0,1)`;
}
function scroll() {
  const y = scrollY; let k = 0; while (k < 7 && y > marks[k + 1][0]) k++;
  const end = marks[k][1], next = marks[k + 1]?.[0];
  goal = next && y > end ? k + (y - end) / Math.max(1, next - end) : k;
  setFloor(Math.min(7, Math.round(goal)));
  floors.forEach((s, i) => { const r = s.getBoundingClientRect(); s.classList.toggle("in", r.top < innerHeight * (tall ? .75 : .45) && r.bottom > innerHeight * .2); });
  board.classList.toggle("off", goal > .015); hang(); wake();
}
function tick() {
  raf = 0; pos += (goal - pos) * (calm ? 1 : .2); if (Math.abs(goal - pos) < .002) pos = goal;
  draw(); if (pos !== goal) wake();
}
const wake = () => { raf ||= requestAnimationFrame(tick); };
addEventListener("scroll", scroll, { passive: true });
addEventListener("resize", measure);
const grow = new ResizeObserver(measure); grow.observe($("main"));
measure();

// ---------- stat pop-outs ----------
const pop = $("#pop"), INFO = {
  transactions: ["transactions in the past 2 years", "Homes I've helped clients buy, sell and rent. The count comes from my agent profile."],
  awards: ["awards", "The count comes from my agent profile."],
  trainings: ["trainings attended", "Rules, loans and taxes keep changing, so I keep going back to class. The count comes from my agent profile."]
};
$$("[data-pop]").forEach(b => b.onclick = () => {
  const [t, p] = INFO[b.dataset.pop];
  $("#pop-n").textContent = $("b", b).textContent; $("#pop-t").textContent = t; $("#pop-p").textContent = p;
  $("#pop-todo").hidden = live; $("#pop-todo").textContent = "Preview note: the full list with photos goes here once TJ sends it.";
  pop.showModal();
});
$(".x", pop).onclick = () => pop.close();
pop.onclick = e => { if (e.target === pop) pop.close(); };

// ---------- checklist form: same checks, wording and endpoint as the live homepage ----------
const lead = $("#lead"), msg = $(".msg", lead), send = $("button", lead);
lead.onsubmit = e => {
  e.preventDefault(); msg.textContent = "";
  const d = Object.fromEntries(new FormData(lead)), stop = t => { msg.textContent = t; };
  d.mobile = (d.mobile || "").replace(/[\s-]/g, "").replace(/^\+?65(?=\d{8}$)/, "");
  if (!d.name.trim()) return stop("Please tell me your name.");
  if (!/^[3689]\d{7}$/.test(d.mobile)) return stop("Please enter an 8-digit Singapore mobile number.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) return stop("Please check your email address.");
  if (!d.consent) return stop("Please tick the consent box so I can send you the checklist.");
  if (!live) return stop("This is a preview, so nothing was sent. The form works on newlaunch.rsvp.");
  send.disabled = true; d.page = location.pathname;
  fetch(location.pathname, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(d) }).then(r => r.json()).then(j => {
    if (!j.ok) throw 0;
    lead.hidden = true; lead.style.display = "none"; $("#sent").hidden = false;
    const a = document.createElement("a"); a.href = j.url; a.target = "_blank"; a.rel = "noopener"; a.click();
    window.gtag?.("event", "generate_lead", { form: "free_checklist" }); window.fbq?.("track", "Lead");
  }).catch(() => { send.disabled = false; stop("Sorry, that didn't go through. Please try again, or WhatsApp me at 9180 5759."); });
};

// TikTok's own player, only on the real site and only when the visitor gets near that floor
if (live) {
  const near = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return; near.disconnect();
    $("#tt").innerHTML = '<blockquote class="tiktok-embed" cite="https://www.tiktok.com/@asktjchew" data-unique-id="asktjchew" data-embed-type="creator" style="margin:0"><section></section></blockquote>';
    const s = document.createElement("script"); s.src = "https://www.tiktok.com/embed.js"; document.body.append(s);
  }, { rootMargin: "100% 0px" });
  near.observe($("#tiktok"));
}
}
