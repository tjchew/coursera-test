// Shared mutable scroll/camera state. Read every frame by the 3D scene and the DOM layer (no React re-renders).
export const S = {
  target: 0,   // raw scroll progress 0..1 (from ScrollTrigger)
  p: 0,        // damped progress
  f: 0,        // fractional stop index (linear in scroll)
  g: 0,        // eased stop index (camera follows this; has dwell plateaus)
  local: 0,    // f - nearest stop
  active: 0,   // nearest stop index
  maxVisited: 0,
  reduced: false,
  mobile: false,
  lowPower: false,
  ready: false
};
const subs = new Set();
export const subscribe = fn => (subs.add(fn), () => subs.delete(fn));
export const emit = () => subs.forEach(f => f());
export const getActive = () => S.active;
