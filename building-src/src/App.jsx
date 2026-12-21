import React, { Suspense, lazy, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { S, subscribe, getActive } from "./store";
import { STOPS } from "./geo";
import { PANELS } from "./Panels";
import { initScroll, goToStop } from "./scroll";
import { WA } from "./data";

const Scene = lazy(() => import("./Scene"));
const hasGL = () => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; } };
const q = new URLSearchParams(location.search);
S.reduced = q.has("calm"); // the OS setting only softens autonomous motion (see styles.css); camera follows the scroll smoothly either way
S.osReduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
S.mobile = matchMedia("(max-width: 760px)").matches || q.has("mobile");
S.lowPower = S.mobile || q.has("lite");
const gl = hasGL() && !q.has("static");

function Indicator() {
  const a = useSyncExternalStore(subscribe, getActive);
  return (
    <nav className="floors" aria-label="Floors of the building">
      <div className="track"><i /></div>
      <ol>{STOPS.map((s, i) => (
        <li key={s.id}><button className={i === a ? "on" : i < a ? "seen" : ""} aria-current={i === a ? "true" : undefined} aria-label={s.label === "ROOFTOP" || s.label === "GROUND" ? s.label.toLowerCase() : "level " + s.num} onClick={() => goToStop(i)}><span className="lbl">{i === 0 || i === STOPS.length - 1 ? (S.mobile ? s.num : s.label) : s.num}</span><i /></button></li>
      ))}</ol>
    </nav>
  );
}

export default function App() {
  const root = useRef(), spacer = useRef(), hud = useRef();
  const [booted, setBooted] = useState(false);
  useEffect(() => {
    document.documentElement.classList.toggle("static", !gl);
    if (!gl) { setBooted(true); return; }
    const panels = [...hud.current.querySelectorAll(":scope > .panel")];
    const off = initScroll({ spacer: spacer.current, panels, root: root.current });
    const hash = location.hash.replace("#", ""); const k = STOPS.findIndex(s => s.id === hash); if (k > 0) setTimeout(() => goToStop(k), 600);
    const t = setInterval(() => { if (S.ready) { setBooted(true); clearInterval(t); } }, 120);
    return () => { off(); clearInterval(t); };
  }, []);
  return (
    <div className={"app" + (booted ? " booted" : "")} ref={root} data-stop="0">
      {gl && <Suspense fallback={null}><Scene /></Suspense>}
      <div className="veil" aria-hidden="true" />
      <header className="bar">
        <a className="brand" href="#" onClick={e => { e.preventDefault(); goToStop(0); }}>TJ <span>CHEW</span></a>
        <nav><a href="/articles/">Articles</a><a href="/" className="hide-sm">Classic site</a><a className="pill" href={WA} target="_blank" rel="noopener">WhatsApp</a></nav>
      </header>
      <div className="hud" ref={hud}>
        {PANELS.map((P, i) => <section key={i} className={"panel p" + i} id={STOPS[i].id} aria-label={STOPS[i].label} style={gl ? { "--o": i ? 0 : 1 } : null}><P /></section>)}
      </div>
      {gl && <Indicator />}
      <div className="spacer" ref={spacer} aria-hidden="true" />
      <div className="loader" aria-hidden="true"><div><b>TJ CHEW</b><span>Entering the building…</span></div></div>
      <noscript><p style={{ position: "fixed", bottom: 20, left: 20, color: "#fff" }}>This page needs JavaScript. Visit <a href="/">newlaunch.rsvp</a>.</p></noscript>
    </div>
  );
}
