import * as THREE from "three";
import React, { useLayoutEffect, useMemo, useRef } from "react";
import { S } from "./store";

// ---------- shared geometry, material cache, glow registry ----------
export const BOX = new THREE.BoxGeometry(1, 1, 1);
export const CYL = new THREE.CylinderGeometry(1, 1, 1, 28);
export const SPH = new THREE.SphereGeometry(1, 20, 14);
const cache = new Map();
export function std(c = "#888", r = 0.7, m = 0, map = null, extra = {}) {
  const k = [c, r, m, map && map.uuid, JSON.stringify(extra)].join("|");
  if (!cache.has(k)) cache.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, map, ...extra }));
  return cache.get(k);
}
// Glow materials: emissive strength follows the "lit" level of their floor slot (0..1), set once per frame in Scene.
export const glowMats = Array.from({ length: 9 }, () => []);
export const lit = new Float32Array(9).fill(0.06);
const glowCache = new Map();
export function glow(slot, color = "#ffd9a0", base = 2, extra = {}) {
  const k = slot + color + base + JSON.stringify(extra);
  if (!glowCache.has(k)) {
    const m = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: base * 0.1, roughness: 0.5, ...extra });
    glowMats[slot].push({ m, base }); glowCache.set(k, m);
  }
  return glowCache.get(k);
}
if (typeof window !== 'undefined') window.__lit = lit;
export function applyGlow() {
  for (let s = 0; s < 9; s++) { const v = 0.08 + 0.92 * lit[s]; for (const g of glowMats[s]) g.m.emissiveIntensity = g.base * v; }
}

// ---------- primitives ----------
// <B p s c r m map rot glow ge /> : a box. glow={slot} makes it a lamp-like emissive surface.
export function B({ p = [0, 0, 0], s = [1, 1, 1], c = "#888", r = 0.7, m = 0, map, rot, glow: gs, ge = 2, shadow = true, extra, mat, ...rest }) {
  const material = mat || (gs !== undefined ? glow(gs, c, ge, extra) : std(c, r, m, map, extra));
  return <mesh geometry={BOX} material={material} position={p} scale={s} rotation={rot} castShadow={shadow && !S.lowPower} receiveShadow={!S.lowPower} {...rest} />;
}
export function Cy({ p = [0, 0, 0], r = 0.5, h = 1, rt, c = "#888", rough = 0.7, m = 0, map, rot, glow: gs, ge = 2, shadow = true, mat, extra }) {
  const material = mat || (gs !== undefined ? glow(gs, c, ge, extra) : std(c, rough, m, map, extra));
  return <mesh geometry={CYL} material={material} position={p} scale={[r, h, rt ?? r]} rotation={rot} castShadow={shadow && !S.lowPower} receiveShadow={!S.lowPower} />;
}
export function Sp({ p = [0, 0, 0], s = [1, 1, 1], c = "#888", rough = 0.8, m = 0, glow: gs, ge = 2, shadow = true, extra }) {
  const material = gs !== undefined ? glow(gs, c, ge, extra) : std(c, rough, m, null, extra);
  return <mesh geometry={SPH} material={material} position={p} scale={s} castShadow={shadow && !S.lowPower} />;
}

// ---------- furniture ----------
export function Sofa({ p = [0, 0, 0], w = 2.4, c = "#8a8378", rotY = 0, map, leg = "#2a2623" }) {
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <B p={[0, 0.2, 0]} s={[w, 0.18, 0.95]} c={leg} />
      <B p={[0, 0.42, 0.02]} s={[w, 0.3, 0.9]} c={c} r={0.95} map={map} />
      <B p={[0, 0.78, -0.4]} s={[w, 0.62, 0.2]} c={c} r={0.95} map={map} />
      <B p={[-w / 2 + 0.1, 0.6, 0.02]} s={[0.2, 0.5, 0.92]} c={c} r={0.95} map={map} />
      <B p={[w / 2 - 0.1, 0.6, 0.02]} s={[0.2, 0.5, 0.92]} c={c} r={0.95} map={map} />
      <B p={[-w / 4, 0.64, 0.08]} s={[w / 2 - 0.22, 0.14, 0.7]} c={c} r={1} map={map} />
      <B p={[w / 4, 0.64, 0.08]} s={[w / 2 - 0.22, 0.14, 0.7]} c={c} r={1} map={map} />
    </group>
  );
}
export function Armchair({ p = [0, 0, 0], c = "#6b4a33", rotY = 0, map }) {
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <B p={[0, 0.2, 0]} s={[0.9, 0.16, 0.9]} c="#201c19" />
      <B p={[0, 0.42, 0.03]} s={[0.9, 0.28, 0.85]} c={c} r={0.8} map={map} />
      <B p={[0, 0.8, -0.36]} s={[0.9, 0.64, 0.16]} c={c} r={0.8} map={map} />
      <B p={[-0.38, 0.6, 0.03]} s={[0.16, 0.34, 0.85]} c={c} r={0.8} map={map} />
      <B p={[0.38, 0.6, 0.03]} s={[0.16, 0.34, 0.85]} c={c} r={0.8} map={map} />
    </group>
  );
}
export function Table({ p = [0, 0, 0], w = 1.6, d = 0.8, h = 0.42, c = "#3a2d24", map, top = 0.06, legs = "#1d1a18", round }) {
  return (
    <group position={p}>
      {round ? <Cy p={[0, h, 0]} r={w / 2} h={top} c={c} map={map} /> : <B p={[0, h, 0]} s={[w, top, d]} c={c} map={map} r={0.45} />}
      {round ? <Cy p={[0, h / 2, 0]} r={0.08} h={h} c={legs} m={0.6} /> : [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b], i) => <B key={i} p={[a * (w / 2 - 0.06), h / 2, b * (d / 2 - 0.06)]} s={[0.05, h, 0.05]} c={legs} m={0.5} r={0.4} />)}
    </group>
  );
}
export function Chair({ p = [0, 0, 0], rotY = 0, c = "#2d2a28", seat = "#a58d6c" }) {
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <B p={[0, 0.44, 0]} s={[0.46, 0.06, 0.46]} c={seat} r={0.9} />
      <B p={[0, 0.78, -0.21]} s={[0.46, 0.5, 0.05]} c={seat} r={0.9} />
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b], i) => <B key={i} p={[a * 0.2, 0.21, b * 0.2]} s={[0.035, 0.42, 0.035]} c={c} m={0.5} />)}
    </group>
  );
}
export function Rug({ p = [0, 0.01, 0], s = [3, 2], c = "#a39484", map }) { return <B p={[p[0], p[1] + 0.012, p[2]]} s={[s[0], 0.024, s[1]]} c={c} r={1} map={map} shadow={false} />; }
export function Plant({ p = [0, 0, 0], h = 1.4, pot = "#3b3631", leaf = "#3f6b4a", n = 5, seed = 1 }) {
  const bits = useMemo(() => Array.from({ length: n }, (_, i) => { const a = (i + seed) * 2.4, rr = 0.12 + ((i * 37 + seed * 13) % 10) / 70; return [Math.cos(a) * rr, h * (0.55 + ((i * 53 + seed) % 10) / 25), Math.sin(a) * rr, 0.2 + ((i * 29 + seed) % 10) / 60]; }), [n, h, seed]);
  return (
    <group position={p}>
      <Cy p={[0, 0.2, 0]} r={0.2} rt={0.16} h={0.4} c={pot} rough={0.6} />
      <Cy p={[0, h * 0.45 + 0.2, 0]} r={0.018} h={h * 0.9} c="#4d3b2a" />
      {bits.map((b, i) => <Sp key={i} p={[b[0], b[1] + 0.2, b[2]]} s={[b[3], b[3] * 0.8, b[3]]} c={leaf} rough={0.9} />)}
    </group>
  );
}
export function FloorLamp({ p = [0, 0, 0], slot, h = 1.6, c = "#ffd9a0", shade = 0.2 }) {
  return (
    <group position={p}>
      <Cy p={[0, 0.02, 0]} r={0.16} h={0.04} c="#1c1a18" m={0.7} />
      <Cy p={[0, h / 2, 0]} r={0.012} h={h} c="#1c1a18" m={0.7} />
      <Cy p={[0, h, 0]} r={shade} rt={shade * 0.8} h={0.28} c={c} glow={slot} ge={2.2} shadow={false} />
    </group>
  );
}
export function Pendant({ p = [0, 0, 0], slot, drop = 1.2, r = 0.2, c = "#ffe2b0" }) {
  return (
    <group position={p}>
      <Cy p={[0, drop / 2, 0]} r={0.006} h={drop} c="#111" />
      <Sp p={[0, 0, 0]} s={[r, r * 0.8, r]} c={c} glow={slot} ge={3} shadow={false} />
    </group>
  );
}
export function Art({ p = [0, 0, 0], s = [1, 1.3], c = "#c9ad82", frame = "#1b1917", c2 }) {
  return (
    <group position={p}>
      <B p={[0, 0, 0]} s={[s[0] + 0.08, s[1] + 0.08, 0.05]} c={frame} m={0.3} />
      <B p={[0, 0, 0.03]} s={[s[0], s[1], 0.02]} c={c} r={0.9} shadow={false} />
      {c2 && <B p={[0, -s[1] * 0.12, 0.045]} s={[s[0] * 0.7, s[1] * 0.5, 0.01]} c={c2} r={0.9} shadow={false} />}
    </group>
  );
}
// instanced books on shelves
export function Books({ p = [0, 0, 0], w = 2, rows = 5, rowH = 0.42, depth = 0.28, seed = 3 }) {
  const ref = useRef();
  const items = useMemo(() => {
    let s = seed * 9301; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const arr = []; const pal = ["#7b3b2e", "#2f4a5a", "#c9ad82", "#3d5a40", "#d8d0c0", "#8a5a34", "#232a33", "#9a8a6a", "#5a2f3b"];
    for (let row = 0; row < rows; row++) { let x = -w / 2 + 0.05; while (x < w / 2 - 0.12) { const bw = 0.025 + r() * 0.05, bh = rowH * (0.62 + r() * 0.32); if (r() > 0.9) { x += 0.12 + r() * 0.2; continue; } arr.push({ x: x + bw / 2, y: row * rowH + bh / 2 + 0.03, bw, bh, c: pal[(r() * pal.length) | 0] }); x += bw + 0.004; } }
    return arr;
  }, [w, rows, rowH, seed]);
  useLayoutEffect(() => {
    const o = new THREE.Object3D(), col = new THREE.Color();
    items.forEach((b, i) => { o.position.set(b.x, b.y, 0); o.scale.set(b.bw, b.bh, depth * 0.8); o.updateMatrix(); ref.current.setMatrixAt(i, o.matrix); ref.current.setColorAt(i, col.set(b.c)); });
    ref.current.instanceMatrix.needsUpdate = true; if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
  }, [items, depth]);
  return (
    <group position={p}>
      <instancedMesh ref={ref} args={[BOX, std("#ffffff", 0.8), items.length]} castShadow={false} receiveShadow />
      {Array.from({ length: rows + 1 }, (_, i) => <B key={i} p={[0, i * rowH, 0]} s={[w + 0.06, 0.035, depth]} c="#33281f" r={0.6} shadow={false} />)}
      <B p={[-w / 2 - 0.015, (rows * rowH) / 2, 0]} s={[0.04, rows * rowH, depth]} c="#33281f" r={0.6} shadow={false} />
      <B p={[w / 2 + 0.015, (rows * rowH) / 2, 0]} s={[0.04, rows * rowH, depth]} c="#33281f" r={0.6} shadow={false} />
    </group>
  );
}
