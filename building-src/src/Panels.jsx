import React, { useEffect, useRef, useState } from "react";
import { WA, PHONE, BIO, STATS_FALLBACK, STEPS, CHIPS, REVIEWS, BOOK_PDF, CONSENT, SOCIALS, ARTICLES_FALLBACK } from "./data";
import { S } from "./store";
import { goToStop } from "./scroll";

const onSite = typeof location !== "undefined" && /(^|\.)newlaunch\.rsvp$/.test(location.hostname);
export const abs = u => (u && u.startsWith("/") && !onSite ? "https://newlaunch.rsvp" + u : u);
const hide = e => { e.currentTarget.style.visibility = "hidden"; e.currentTarget.parentElement.classList.add("noimg"); };
const FEED = "https://tjchew.github.io/coursera-test/articles/index.json";
const WaIcon = () => <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.6.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3a.5.5 0 0 0 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.6-.3Z"/></svg>;

function useStats() {
  const [s, set] = useState(STATS_FALLBACK);
  useEffect(() => { if (!onSite) return; fetch("/tj/api/stats").then(r => r.json()).then(j => j && j.transactions && set(j)).catch(() => {}); }, []);
  return s;
}
function useArticles() {
  const [a, set] = useState(ARTICLES_FALLBACK);
  useEffect(() => { fetch(FEED).then(r => r.json()).then(j => j.posts && j.posts.length && set(j.posts.slice(0, 3))).catch(() => {}); }, []);
  return a;
}
const Eyebrow = ({ children }) => <div className="eyebrow"><i />{children}</div>;

const IC = {
  "Effective negotiation": <path d="M7 11l3 3 4-4 3 3M3 12l4-4 3 1 3-3 4 1 4 4-7 7-3-1-2 1-3-3-3-3zM2 11l2-2m16 2l2 2" />,
  "High responsiveness": <path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" />,
  "Local market knowledge": <><path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z" /><circle cx="12" cy="10" r="2.6" /></>,
  "Attention to detail": <><circle cx="10.5" cy="10.5" r="6.5" /><path d="M20 20l-4.8-4.8M8 10.5l2 2 3.5-4" /></>,
  "Problem-solving": <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" />
};
const Icon = ({ k }) => <svg className="ico" viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{IC[k]}</svg>;
// ---------- ROOFTOP ----------
function Roof() {
  const st = useStats();
  return (
    <div className="roof">
      <div className="roof-copy" style={{ "--d": "46px" }}>
        <div className="eyebrow"><i />@ASKTJCHEW</div>
        <h1>TJ<span> </span>CHEW</h1>
        <p className="bio">{BIO}</p>
        <dl className="stats">
          <div><dt>{st.transactions}</dt><dd>transactions<br />(past 2 years)</dd></div>
          <div><dt>{st.awards}</dt><dd>awards</dd></div>
          <div><dt>{st.trainings}</dt><dd>trainings<br />attended</dd></div>
          <div><dt>6M+</dt><dd>views online</dd></div>
          <div><dt className="stars">★★★★★</dt><dd>client reviews</dd></div>
        </dl>
        <div className="cta">
          <button className="btn gold" onClick={() => goToStop(1)}>Take the tour ↓</button>
          <a className="btn line" href={WA} target="_blank" rel="noopener"><WaIcon />WhatsApp TJ</a>
          <a className="src" href="https://91805759.eraagent.sg/" target="_blank" rel="noopener">From my agent profile ↗</a>
        </div>
      </div>
      <img className="portrait" src={abs("/tj/tj-chew-tall.webp")} width="900" height="1032" alt="TJ Chew" fetchPriority="high" onError={hide} />
      <div className="hint" aria-hidden="true"><span>SCROLL TO EXPLORE</span><i /></div>
    </div>
  );
}

// ---------- LEVEL 07 ----------
function Articles() {
  const posts = useArticles();
  return (
    <div className="glass wide">
      <div className="head">
        <div><Eyebrow>ARTICLES</Eyebrow><h2>Singapore property, explained straight</h2><p className="lede">Plain-English breakdowns of new launches, resale homes and the market, with the numbers that matter.</p></div>
        <div className="head-r"><form action="/articles/" method="get" role="search" className="search"><input type="search" name="q" placeholder="Search articles" aria-label="Search articles" /><button type="submit" aria-label="Search">↗</button></form><a className="btn line sm" href="/articles/">All articles →</a></div>
      </div>
      <div className="art-grid">
        {posts.map((p, i) => (
          <a className="art" href={p.url} key={p.url} style={{ "--d": 18 + i * 10 + "px" }}>
            <div className="art-img">{p.cover && <img src={abs(p.cover)} alt="" loading="lazy" onError={hide} />}<span>{p.category}</span></div>
            <div className="art-body"><small>{p.dateLabel}</small><h3>{p.title}</h3><p>{p.description}</p><em>Read · {p.readMins} min →</em></div>
          </a>
        ))}
      </div>
    </div>
  );
}

// ---------- LEVEL 06 ----------
function Approach() {
  return (
    <div className="glass wide">
      <div className="head"><div><Eyebrow>MY APPROACH</Eyebrow><h2>Your property journey, with me beside you</h2><p className="lede">Buying or upgrading is a few months of big decisions. Here's how we'll walk through it together, from our first chat to the day you get your keys, and after.</p></div></div>
      <ol className="steps">
        {STEPS.map(([w, h, p], i) => (
          <li key={i} className="step" data-i={i} style={{ "--i": i }}><span className="n">{i + 1}</span><small>{w}</small><h3>{h}</h3><p>{p}</p></li>
        ))}
      </ol>
      <div className="note"><div><strong>We check in, even when you're not buying.</strong><span>New baby, new job, loan lock-in ending? We sit down, rerun the numbers and adjust the plan.</span></div><a className="btn gold sm" href={WA} target="_blank" rel="noopener">Start my journey →</a></div>
    </div>
  );
}

// ---------- LEVEL 05 ----------
function Why() {
  return (
    <div className="glass wide why">
      <div className="why-l">
        <Eyebrow>WHY WORK WITH TJ</Eyebrow>
        <h2>Straight answers, fast replies</h2>
        <p className="lede">What clients count on me for:</p>
        <ul className="plaques">{CHIPS.map(c => <li key={c}><Icon k={c} /><span>{c}</span></li>)}</ul>
      </div>
      <div className="why-r">
        {REVIEWS.map(([q, who], i) => (
          <figure className="frame" key={i} style={{ "--d": 14 + i * 16 + "px" }}><div className="stars" aria-label="5 stars">★★★★★</div><blockquote>“{q}”</blockquote><figcaption>{who}</figcaption></figure>
        ))}
      </div>
    </div>
  );
}

// ---------- LEVEL 04 ----------
function Door({ href, img, badge, time, title, text, go, cls, pixel }) {
  const ref = useRef();
  const move = e => { const r = ref.current.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; ref.current.style.setProperty("--rx", (-y * 6).toFixed(2) + "deg"); ref.current.style.setProperty("--ry", (x * 8).toFixed(2) + "deg"); ref.current.style.setProperty("--mx", (x + 0.5) * 100 + "%"); };
  const leave = () => { ref.current.style.setProperty("--rx", "0deg"); ref.current.style.setProperty("--ry", "0deg"); };
  return (
    <a ref={ref} className={"door " + cls} href={href} onPointerMove={move} onPointerLeave={leave}>
      <div className="door-img"><img className={pixel ? "pixel" : ""} src={abs(img)} alt="" loading="lazy" onError={hide} /><span className="badge">{badge}</span><span className="time">{time}</span></div>
      <div className="door-body"><h3>{title}</h3><p>{text}</p><span className="go">{go} <i>→</i></span></div>
      <u className="sheen" />
    </a>
  );
}
function Start() {
  return (
    <div className="glass wide">
      <div className="head"><div><Eyebrow>START HERE</Eyebrow><h2>Two ways to get started</h2><p className="lede">No property jargon. No hard sell.</p></div></div>
      <div className="doors">
        <Door cls="d1" href="/solanogrand" img="/tj/solano-grand.jpg" badge="New EC · Q4 2026" time="⏱ 45 sec" title="Solano Grand" text="The next EC launch in the west, about 5 minutes' walk to Jelapang LRT. Answer a few quick questions and see if it fits your budget and plans." go="Take the EC Fit Check" />
        <Door cls="d2" href="/huathappens" img="/tj/huathappens-scene.png" pixel badge="🎮 Free game" time="Leaderboard" title="Huat Happens?" text="A Singapore property life game. Buy, sell, hold or rent your way to retirement with real HDB, CPF, ABSD and SSD rules. How rich can you retire?" go="Play now" />
      </div>
    </div>
  );
}

// ---------- LEVEL 03 (same form, same endpoint, same consent wording as the live homepage) ----------
function Book() {
  const [done, setDone] = useState(false), [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  const submit = e => {
    e.preventDefault(); setMsg("");
    const d = Object.fromEntries(new FormData(e.target));
    d.mobile = (d.mobile || "").replace(/[\s-]/g, "").replace(/^\+?65/, "");
    if (!(d.name || "").trim()) return setMsg("Please tell me your name.");
    if (!/^[3689]\d{7}$/.test(d.mobile)) return setMsg("Please enter an 8-digit Singapore mobile number.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email || "")) return setMsg("Please check your email address.");
    if (!d.consent) return setMsg("Please tick the consent box so I can send you the checklist.");
    setBusy(true); d.page = location.pathname;
    fetch(location.pathname, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(d) }).then(r => r.json()).then(j => {
      if (!j.ok) throw new Error(j.error || "x");
      setDone(true); const a = document.createElement("a"); a.href = j.url; a.download = ""; a.target = "_blank"; a.rel = "noopener"; document.body.appendChild(a); a.click(); a.remove();
      if (window.gtag) window.gtag("event", "generate_lead", { form: "free_checklist" }); if (window.fbq) window.fbq("track", "Lead");
    }).catch(() => { setBusy(false); setMsg("Sorry, that didn't go through. Please try again, or WhatsApp me at 9180 5759."); });
  };
  return (
    <div className="glass wide book">
      <div className="book-l" aria-hidden="true">
        <div className="fb-stage"><div className="fb-orbit" /><div className="fb-disc" /><div className="fb-shadow" />
          <div className="fb-book">
            <div className="fb-face fb-front"><div className="fb-c-top"><div className="fb-c-meta"><span>THE SELLER'S CHECKLIST</span><b>E-BOOK</b></div><div className="fb-c-title"><strong>The</strong><br />Seller's<br />Checklist<i /></div></div><div className="fb-c-bot"><div className="fb-c-sub">Sell, settle,<br />move.</div><div className="fb-c-foot"><span>BY TJ CHEW</span><span>FREE E-BOOK</span></div></div></div>
            <div className="fb-face fb-back"><h4>Inside</h4><ul><li>Selling your flat: 7 steps</li><li>After the sale: 7 steps</li><li>Moving: 6 steps</li><li>From Intent to Sell to moving day</li></ul></div>
            <div className="fb-face fb-spine"><span>THE SELLER'S CHECKLIST · TJ CHEW</span></div><div className="fb-face fb-pages" /><div className="fb-face fb-top" />
            <div className="fb-tag">Free<br />check-<br />list</div>
          </div></div>
      </div>
      <div className="book-r">
        <Eyebrow>FREE E-BOOK · DIGITAL EDITION</Eyebrow>
        <h2>Get your <em>free</em> seller's checklist</h2>
        <p className="lede">Selling your flat? Every step from Intent to Sell to moving day, on one page you can tick off.</p>
        <ul className="learn"><li>Selling your flat: 7 steps</li><li>After the sale: 7 steps</li><li>Moving: 6 steps</li></ul>
        {!done ? (
          <form className="lead" onSubmit={submit} noValidate>
            <input type="text" name="name" placeholder="Your name" autoComplete="name" required aria-label="Your name" />
            <input type="tel" name="mobile" placeholder="Mobile, e.g. 9123 4567" autoComplete="tel" inputMode="tel" required aria-label="Mobile number" />
            <input className="full" type="email" name="email" placeholder="Email" autoComplete="email" required aria-label="Email" />
            <div className="hp" aria-hidden="true"><input type="text" name="company" tabIndex={-1} autoComplete="off" /></div>
            <label className="consent full"><input type="checkbox" name="consent" value="yes" required /><span>{CONSENT}</span></label>
            <button className="btn gold full" type="submit" disabled={busy}>{busy ? "Sending…" : "Send me the free checklist ↓"}</button>
            <div className="msg full" role="alert">{msg}</div>
          </form>
        ) : (
          <div className="done" role="status"><strong>It's yours. Happy reading!</strong><span>Your download should start on its own. If it doesn't, tap below.</span><a className="btn gold" href={BOOK_PDF} target="_blank" rel="noopener" download>Download the PDF ↓</a></div>
        )}
      </div>
    </div>
  );
}

// ---------- LEVEL 02 ----------
function Tiktok() {
  const box = useRef();
  useEffect(() => {
    let loaded = false;
    const load = () => { if (loaded) return; loaded = true; const sc = document.createElement("script"); sc.src = "https://www.tiktok.com/embed.js"; sc.async = true; document.body.appendChild(sc); };
    const t = setInterval(() => { if (S.f > 3.6) { load(); clearInterval(t); } }, 600);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="glass wide studio">
      <div className="studio-l">
        <Eyebrow>ON TIKTOK</Eyebrow>
        <h2>Property, explained in 60 seconds</h2>
        <p className="lede">Money maths, new launches and HDB-to-EC upgrade numbers, in plain English.</p>
        <div className="onair"><span className="rec" />@asktjchew</div>
        <a className="btn gold" href="https://www.tiktok.com/@asktjchew" target="_blank" rel="noopener">Follow on TikTok · @asktjchew</a>
      </div>
      <div className="monitor"><div className="screen" ref={box}>
        <div className="fallback" aria-hidden="true"><b>@asktjchew</b><span>TIKTOK · PROPERTY IN 60 SECONDS</span></div>
        <div dangerouslySetInnerHTML={{ __html: '<blockquote class="tiktok-embed" cite="https://www.tiktok.com/@asktjchew" data-unique-id="asktjchew" data-embed-type="creator" style="max-width:780px;min-width:288px;"><section><a target="_blank" rel="noopener" href="https://www.tiktok.com/@asktjchew?refer=creator_embed">@asktjchew</a></section></blockquote>' }} />
      </div><i className="stand" /></div>
    </div>
  );
}

// ---------- GROUND ----------
function Ground() {
  return (
    <div className="glass ground">
      <Eyebrow>Got a property question?</Eyebrow>
      <p className="quote">Every property journey starts somewhere.</p>
      <h2>Let's work out your next move.</h2>
      <div className="cta">
        <a className="btn wa" href={WA} target="_blank" rel="noopener"><WaIcon />WhatsApp TJ</a>
        <a className="btn line" href={PHONE}>Call 9180 5759</a>
      </div>
      <nav className="socials" aria-label="Social links">{SOCIALS.map(([n, u]) => <a key={n} href={u} target="_blank" rel="noopener">{n}</a>)}</nav>
      <div className="cea">TJ Chew · CEA Reg. R067711F<br />ERA Realty Network Pte Ltd · CEA Licence L3002382K</div>
      <button className="up" onClick={() => goToStop(0)}>↑ Back to the rooftop</button>
    </div>
  );
}

export const PANELS = [Roof, Articles, Approach, Why, Start, Book, Tiktok, Ground];
