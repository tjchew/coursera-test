// Tower ride. Scroll position picks a rendered frame; every section is ordinary HTML on top.
// Frames: frames/d/001.webp (1600x900) for wide screens, frames/m/001.webp for phones. Made by make_frames.sh.
{
const BASE = new URL(".", document.currentScript.src).href; // the page itself may be served from another path (the homepage)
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
  { url: "/articles/upcoming-new-launches-2027/", cover: BASE + "img/new-launches-2027-cover.jpg", dateLabel: "21 December 2026", readMins: 14, title: "Seven new launches by March 2027, and the early birds see the fewest price lists" },
  { url: "/articles/gls-1h2027-land-sales/", cover: BASE + "img/gls-1h2027-cover.jpg", dateLabel: "17 December 2026", readMins: 13, title: "4,760 more homes, and no discount in sight: what the 2027 land sales mean for 2028 condo prices" },
  { url: "/articles/solano-grand/", cover: BASE + "img/solano-grand-cover.jpg", dateLabel: "14 December 2026", readMins: 21, title: "Solano Grand: Bukit Panjang waited 16 years for a new EC. Is it worth the wait?" }
];
const STEPS = [ // [title, one line, icon drawn on a 24x24 grid]
  ["A coffee chat", "Your plans, your family, your timeline. I listen first. No showflat, no pitch.", "M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 3v2.500M12 3v2.500"],
  ["Your numbers, in full", "Cash, CPF, loan, and what happens if rates go up, before we view anything.", "M6 3h12v18H6zM9 7h6M9 12h.010M12 12h.010M15 12h.010M9 16h.010M12 16h.010M15 16h.010"],
  ["A shortlist that makes sense", "New launch and resale compared like for like, and which ones I'd skip.", "M4 6l1.500 1.500L8 5M4 12l1.500 1.500L8 11M4 18l1.500 1.500L8 17M11.500 6.500H20M11.500 12.500H20M11.500 18.500H20"],
  ["Sell and buy in the right order", "So you don't pay two loans at once or end up renting in between.", "M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4"],
  ["Negotiation and paperwork", "I negotiate hard, and coordinate the OTP, bank loan and lawyers.", "M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16c1.500-2 2.500 1.500 3.500 0s1.500 0 2.500 0"],
  ["Still here after the keys", "Defects, renting out, or your next move. Same WhatsApp, same me.", "M8 12a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM11 13l8-9M16 7.500l2.500 2.200M14 10l1.800 1.600"]
];
// Recent TikTok videos, newest first: [video id, title]. Covers are saved as img/tt/<id>.jpg
const VIDEOS = [
  ["7719478390205566216", "$616 a month just for maintenance?"],
  ["7719138929043049746", "Same block, same floor, same layout. Three very different results"],
  ["7714504126243114246", "Two landed houses, same street, $1.24 million difference"],
  ["7712065924815260929", "I'm a property agent, and I'm building a property game"],
  ["7710917958607834376", "Developers just paid $1,355 psf ppr for this land"],
  ["7710469423492025618", "Think a $1.5M home only costs you $1.5M?"],
  ["7603694140844461320", "Selling a Prime BTO isn't as straightforward as you think"]
];
const site = u => (u.startsWith("/") && !live ? "https://newlaunch.rsvp" + u : u);
const showPosts = p => { $("#posts").innerHTML = p.slice(0, 3).map(a => `<a href="${esc(site(a.url))}"><img src="${esc(site(a.cover))}" alt="" loading="lazy" width="132" height="82"><div><small>${esc(a.dateLabel)}, ${esc(a.readMins)} min read</small><h3>${esc(a.title)}</h3></div></a>`).join(""); };
showPosts(POSTS);
$("#steps").innerHTML = STEPS.map(([t, p, d]) => `<li><i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="${d}"/></svg></i><h3>${t}</h3><p>${p}</p></li>`).join("");
if (live) {
  fetch("https://tjchew.github.io/coursera-test/articles/index.json").then(r => r.json()).then(j => j.posts?.length && showPosts(j.posts)).catch(() => {});
  fetch("/tj/api/stats").then(r => r.json()).then(j => $$("[data-stat]").forEach(b => { if (j[b.dataset.stat]) b.textContent = j[b.dataset.stat]; })).catch(() => {});
} else $$('a[href^="/"]').forEach(a => { a.href = site(a.getAttribute("href")); });

if (location.hash === "#freebook") location.replace("#checklist"); // old homepage link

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
  const n = floors[i + 1]?.dataset;
  down.innerHTML = !n ? "Back to the rooftop <span>↑</span>" : i ? `${n.floor === "G" ? "Down to the lobby" : `Down to level ${n.floor}: ${n.name}`} <span aria-hidden="true">↓</span>` : 'Take the lift down <span aria-hidden="true">↓</span>';
  up.hidden = !i; dockNext.textContent = n ? "↓" : "↑"; dockNext.setAttribute("aria-label", n ? "Down one level" : "Back to the rooftop");
};
// One press moves one level. The scroll is animated here so the lift ride can be seen on the way.
const down = $("#next .down"), up = $("#next .up"), dockNext = $("#dock-next");
let riding = 0, glide = 0, quiet = 0;
const stopRide = () => { cancelAnimationFrame(riding); riding = 0; root.classList.remove("riding"); };
function rideTo(i) {
  stopRide(); skipIntro(); root.classList.add("riding");
  const from = scrollY, to = floors[i].offsetTop, far = Math.abs(i - here), t0 = performance.now(), ms = Math.min(3200, 1300 + 320 * Math.max(0, far - 1));
  const done = () => { riding = 0; root.classList.remove("riding"); if (glide) { glide = 0; quiet = performance.now() + 500; } floors[i].focus({ preventScroll: true }); };
  if (calm) { scrollTo({ top: to, behavior: "instant" }); return done(); }
  const step = now => {
    const t = Math.min(1, (now - t0) / ms), e = t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
    scrollTo({ top: from + (to - from) * e, behavior: "instant" });
    t < 1 ? riding = requestAnimationFrame(step) : done();
  };
  riding = requestAnimationFrame(step);
}
floors.forEach(s => { s.tabIndex = -1; });
down.onclick = dockNext.onclick = () => rideTo((here + 1) % 8);
up.onclick = () => rideTo(Math.max(0, here - 1));
document.addEventListener("click", e => {
  const a = e.target.closest('a[href^="#"]'), i = a ? floors.findIndex(s => "#" + s.id === a.hash) : -1;
  if (i >= 0 && !e.ctrlKey && !e.metaKey) { e.preventDefault(); rideTo(i); }
});
for (const t of ["wheel", "touchstart", "pointerdown", "keydown"]) addEventListener(t, () => { if (riding && !(glide && t === "wheel")) stopRide(); }, { passive: true, capture: true });
// On wide screens one scroll rides one level, and the rest of that flick is swallowed. Without this, scroll snapping pulls a mouse wheel back to the same floor.
addEventListener("wheel", e => {
  if (tall || e.ctrlKey || $("#pop").open || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
  if ((riding && glide) || performance.now() < quiet) return e.preventDefault();
  const dir = Math.sign(e.deltaY), r = floors[here].getBoundingClientRect(), to = here + dir;
  if (dir > 0 ? r.bottom > innerHeight + 5 : r.top < -5) return; // a card taller than the window scrolls normally first
  if (!floors[to]) return;
  e.preventDefault(); rideTo(to); glide = 1;
}, { passive: false });

// ---------- opening shot: the bay at sunrise, then in to the billboard ----------
let intro = null;
const skipIntro = () => { if (!intro) return; intro = null; document.body.classList.remove("intro"); drawn = ""; wake(); };
async function playIntro() {
  if (calm || scrollY > 20 || location.hash) return;
  const names = ["skyline", "floors", "roof", "roof-soft"], pics = names.map(n => { const im = new Image(); im.src = `${BASE}img/${n}.webp`; return im; });
  intro = { pics, t: 0 }; document.body.classList.add("intro");
  const late = new Promise((_, no) => setTimeout(no, 5000));
  try { await Promise.race([Promise.all([...pics.map(p => p.decode()), load(0)]), late]); } catch { return skipIntro(); }
  if (!intro) return;
  const t0 = performance.now(), run = now => {
    if (!intro) return;
    intro.t = Math.min(1, Math.max(0, now - t0 - 700) / 2900); intro.go = true; draw();
    intro.t < 1 ? requestAnimationFrame(run) : skipIntro();
  };
  requestAnimationFrame(run);
}
function drawIntro() {
  if (!intro.go) return;
  const [sky, body, roof, soft] = intro.pics, t = intro.t, e = t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2, [x, y, w, h] = fit(0);
  const k0 = tall ? .24 : .23, k = k0 * (1 / k0) ** e, m = (k - k0) / (1 - k0); // k is the tower's size against its final size
  const cx = W * .36 + (x + w / 2 - W * .36) * m, cy = H * .36 + (y + h / 2 - H * .36) * m;
  const rx = cx - w * k / 2, ry = cy - h * k / 2, rw = w * k, rh = h * k, show = (im, a, ...r) => { ctx.globalAlpha = Math.min(1, Math.max(0, a)); if (a > 0) ctx.drawImage(im, ...r); };
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.imageSmoothingQuality = "high";
  const z = Math.max(W / 1920, H / 1080) * (1 + .55 * m), sw = 1920 * z, sh = 1080 * z;
  show(sky, 1, (W - sw) * (tall ? .54 : .5), (H - sh) * .92, sw, sh);
  const bw = rw * .86; show(body, 1, cx - bw / 2, ry + rh * .985, bw, bw * 1.9);
  show(roof, 1, rx, ry, rw, rh);
  show(soft, (k - .55) / .3, rx, ry, rw, rh);
  if (imgs[0]?.ok) show(imgs[0], (k - .93) / .07, x, y, w, h);
  ctx.globalAlpha = 1;
  if (tall) { ctx.globalCompositeOperation = "color-dodge"; const v = Math.round(58 * m); ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = "source-over"; }
}
for (const t of ["wheel", "touchstart", "pointerdown", "keydown"]) addEventListener(t, skipIntro, { passive: true });

// ---------- journey road: one line through the six stops, with arrows ----------
function drawRoad() {
  const box = $(".road"), R = box.getBoundingClientRect(), k = box.offsetWidth / R.width || 1, p = $$("#steps i").map(i => { const r = i.getBoundingClientRect(); return [(r.left + r.width / 2 - R.left) * k, (r.top + r.height / 2 - R.top) * k]; });
  if (!R.width) return;
  const one = p[1][1] - p[0][1] > 20, w = box.offsetWidth, h = box.offsetHeight; let d = `M${p[0]}`;
  if (one) d += `L${p[5]}`;
  else {
    const gap = p[3][1] - $("#steps i").offsetHeight / 2 - 21, r = 20, x1 = w - 8, x0 = 8, y0 = p[2][1], y1 = p[3][1];
    d += `L${x1 - r},${y0}Q${x1},${y0} ${x1},${y0 + r}V${gap - r}Q${x1},${gap} ${x1 - r},${gap}H${x0 + r}Q${x0},${gap} ${x0},${gap + r}V${y1 - r}Q${x0},${y1} ${x0 + r},${y1}H${w - 22}`;
  }
  const line = $(".road .line"), grad = $("#sun"); line.setAttribute("d", d); line.setAttribute("pathLength", 1);
  grad.setAttribute("x2", one ? 0 : w); grad.setAttribute("y2", h);
  const head = (x, y, a, tip) => `<path${tip ? ' class="tip"' : ""} d="${tip ? "M-4,-17L22,0L-4,17z" : "M-4,-6L3,0L-4,6"}" transform="translate(${x},${y}) rotate(${a})"/>`;
  let g = ""; const mid = (a, b) => g += head((p[a][0] + p[b][0]) / 2, (p[a][1] + p[b][1]) / 2, one ? 90 : 0);
  mid(0, 1); mid(1, 2); mid(3, 4); mid(4, 5);
  if (one) mid(2, 3); else { const gap = p[3][1] - $("#steps i").offsetHeight / 2 - 21; for (const f of [.75, .5, .25]) g += head(w * f, gap, 180); g += head(w - 26, p[5][1], 0, true); }
  $(".road .heads").innerHTML = g;
}

// ---------- film ----------
const film = $("#film"), ctx = film.getContext("2d"), board = $("#board");
let tall, W, H, dpr, marks = [], pos = 0, goal = 0, set, imgs = [], drawn = "", raf = 0;
const file = i => `${BASE}frames/${set}/${String(i + 1).padStart(3, "0")}.webp`;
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
  W = box.width; H = box.height; const fw = Math.round(W * dpr), fh = Math.round(H * dpr); if (film.width !== fw || film.height !== fh) { film.width = fw; film.height = fh; }
  const vh = innerHeight;
  // A floor holds still while its card is on screen; the lift moves in the gaps.
  marks = floors.map(s => { const y = s.offsetTop, h = s.offsetHeight, lead = tall ? vh * .12 : vh * .08; return [y - lead, Math.max(y + lead, y + h - vh * (tall ? .7 : .92))]; });
  marks[0][0] = 0; marks[7][0] = Math.min(marks[7][0], root.scrollHeight - vh - 30); drawn = ""; drawRoad(); scroll();
}
// Wide, short windows crop the picture. On the roof keep the top (his head) in view; on the floors keep the middle.
const lift0 = s => { const mid = (H - 720 * s) / 2, top = Math.min(0, Math.max(H - 720 * s, $(".bar").offsetHeight + 6 - 60 * s)); return [Math.max(mid, top), mid]; };
function fit(k) { // cover the stage, keeping the chosen part in view
  const s = Math.max(W / 1280, H / 720) * 1.012, w = 1280 * s, h = 720 * s;
  const a = Math.floor(k), f = FOCUS[a] + ((FOCUS[a + 1] ?? FOCUS[a]) - FOCUS[a]) * (k - a), [roof, mid] = lift0(s);
  return [tall ? Math.min(0, Math.max(W - w, W / 2 - w * f)) : (W - w) / 2, tall ? 0 : roof + (mid - roof) * Math.min(1, k), w, h];
}
function draw() {
  if (intro) return drawIntro();
  const n = SETS[set]; let i = Math.round(pos / 7 * (n - 1));
  if (calm) i = Math.round(Math.round(pos) / 7 * (n - 1));
  if (!imgs[i]?.ok) for (let d = 1; d < n; d++) { if (imgs[i - d]?.ok) { i -= d; break; } if (imgs[i + d]?.ok) { i += d; break; } }
  const im = imgs[i]; if (!im?.ok) return;
  const key = i + "|" + pos.toFixed(2); if (key === drawn) return; drawn = key;
  const [x, y, w, h] = fit(pos);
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
  const s = Math.max(W / 1280, H / 720) * 1.012, ox = (W - 1280 * s) / 2, oy = lift0(s)[0];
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
measure(); playIntro();
document.fonts?.ready.then(measure);

// ---------- stat pop-outs ----------
const pop = $("#pop"), INFO = {
  transactions: ["transactions in the past 2 years", "Homes I've helped clients buy, sell and rent. The count comes from my agent profile."],
  awards: ["awards", "The count comes from my agent profile."],
  trainings: ["trainings attended", "Rules, loans and taxes keep changing, so I keep going back to class. The count comes from my agent profile."]
};
$$("[data-pop]").forEach(b => b.onclick = () => {
  const [t, p] = INFO[b.dataset.pop];
  $("#pop-n").textContent = $("b", b).textContent; $("#pop-t").textContent = t; $("#pop-p").textContent = p;
  $("#pop-pics").innerHTML = b.dataset.pop === "awards" ? $$(".wall img").map(i => `<img src="${i.getAttribute("src")}" alt="${i.alt}" width="900" height="720">`).join("") : "";
  $("#pop-todo").hidden = live; $("#pop-todo").textContent = "Preview note: the full list goes here once TJ sends it.";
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

// ---------- TikTok slider: covers first, and TikTok's own player only after a tap ----------
const tt = $("#tt"), profile = "https://www.tiktok.com/@asktjchew";
tt.innerHTML = VIDEOS.map(([id, t]) => `<li><a href="${profile}/video/${id}" target="_blank" rel="noopener" data-id="${id}"><img src="${BASE}img/tt/${id}.jpg" alt="" loading="lazy"><i aria-hidden="true"></i><b>${esc(t)}</b></a></li>`).join("");
tt.onclick = e => {
  const a = e.target.closest("a[data-id]"); if (!a || !live) return; // the preview cannot load TikTok's player, so there it opens TikTok
  e.preventDefault(); $$("iframe", tt).forEach(f => f.remove());
  a.insertAdjacentHTML("afterend", `<iframe src="https://www.tiktok.com/player/v1/${a.dataset.id}?autoplay=1&rel=0" title="${a.textContent}" allow="autoplay; fullscreen; encrypted-media" allowfullscreen></iframe>`);
};
$$("[data-slide]").forEach(b => b.onclick = () => tt.scrollBy({ left: b.dataset.slide * tt.clientWidth * .8, behavior: calm ? "instant" : "smooth" }));
}
