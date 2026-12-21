import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import { S, emit } from "./store";
import { STOPS } from "./geo";
gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);

export const DW = 0.2; // share of each side of a stop where the camera rests and the content is fully readable
const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * x * (x * (x * 6 - 15) + 10); };
const seg = STOPS.slice(1).map(s => s.w);
const totalW = seg.reduce((a, b) => a + b, 0);
const startW = [0]; seg.forEach((w, i) => startW.push(startW[i] + w));

function ease(t) { return t < DW ? 0 : t > 1 - DW ? 1 : ss(0, 1, (t - DW) / (1 - 2 * DW)); }
export function progressToStop(i) { return startW[i] / totalW; }
export function pos(p) { // p (0..1) -> { f, g }
  const u = Math.min(Math.max(p, 0), 1) * totalW; let i = 0;
  while (i < seg.length - 1 && u >= startW[i + 1]) i++;
  const t = (u - startW[i]) / seg[i];
  return { f: i + t, g: i + (S.reduced ? Math.round(t) : ease(t)) };
}

let killTween = () => {};
export function goToStop(i) {
  const max = document.documentElement.scrollHeight - innerHeight, y = progressToStop(i) * max;
  const dist = Math.abs(scrollY - y) / innerHeight;
  if (S.reduced) { scrollTo(0, y); return; }
  gsap.to(window, { scrollTo: { y, autoKill: true }, duration: Math.min(3.2, 0.9 + dist * 0.28), ease: "power2.inOut", overwrite: true });
}

export function initScroll({ spacer, panels, root }) {
  const vh = () => innerHeight;
  const L = () => (S.mobile ? 1.0 : 1.1);
  const size = () => { spacer.style.height = (totalW * L() * vh() + vh()) + "px"; };
  size(); ScrollTrigger.config({ ignoreMobileResize: true });
  const st = ScrollTrigger.create({ trigger: spacer, start: "top top", end: "bottom bottom", onUpdate: self => { S.target = self.progress; } });
  addEventListener("resize", () => { size(); ScrollTrigger.refresh(); });
  const stopTween = () => gsap.killTweensOf(window);
  ["wheel", "touchstart", "keydown"].forEach(e => addEventListener(e, stopTween, { passive: true }));

  let last = -1, lastStep = -1;
  const tick = (time, dtms) => {
    const dt = Math.min(dtms / 1000, 0.1);
    S.p = S.reduced ? S.target : S.p + (S.target - S.p) * (1 - Math.exp(-dt * 4.2));
    if (Math.abs(S.p - S.target) < 0.00005) S.p = S.target;
    const { f, g } = pos(S.p);
    S.f = f; S.g = g;
    const a = Math.min(STOPS.length - 1, Math.max(0, Math.round(f)));
    S.local = f - a;
    if (a !== S.active) { S.active = a; S.maxVisited = Math.max(S.maxVisited, a); S.slotVisited = Math.max(S.slotVisited || 0, STOPS[a].slot); root.dataset.stop = a; emit(); }
    panels.forEach((el, i) => {
      const d = Math.abs(f - i), o = S.reduced ? (d < 0.5 ? 1 : 0) : 1 - ss(DW, DW + 0.17, d);
      if (o !== +el._o) { el._o = o; el.style.setProperty("--o", o.toFixed(3)); const on = o > 0.04; if (on !== el._on) { el._on = on; el.toggleAttribute("inert", !on); el.dataset.on = on ? "1" : "0"; } }
      if (d < 1) el.style.setProperty("--lp", (f - i).toFixed(3));
    });
    // approach walkthrough: which of the 6 steps is highlighted while resting on level 06
    const step = Math.max(0, Math.min(5, Math.floor(((f - 2 + DW) / (2 * DW)) * 6)));
    if (step !== lastStep) { lastStep = step; root.style.setProperty("--step", step); root.dataset.step = step; }
    root.style.setProperty("--p", S.p.toFixed(4));
  };
  gsap.ticker.lagSmoothing(0); gsap.ticker.add(tick);
  S.slotVisited = 0;
  return () => { gsap.ticker.remove(tick); st.kill(); };
}

if (typeof window !== 'undefined') window.__t = { pos, progressToStop };
