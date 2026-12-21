import * as THREE from "three";
import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { W, D, H, G, SLAB, SLOT_Y, SLOT_H, ROOF } from "./geo";
import { S } from "./store";
import { B, Cy, Sp, Sofa, Armchair, Table, Chair, Rug, Plant, FloorLamp, Pendant, Art, Books, std, glow, lit } from "./kit";
import * as T from "./tex";

const WARM = "#ffe0b8";
let M; // textures, created once in the browser
const mats = () => M || (M = {
  concrete: T.concrete([4, 1]), wall: T.plaster("#bdb3a5", [3, 1]), wallDark: T.plaster("#4a443d", [3, 1]),
  walnut: T.wood("#6b4630", [5, 3]), oak: T.wood("#b99466", [5, 3], 40), pale: T.wood("#d3b98f", [5, 3], 36), deck: T.wood("#8a6a4a", [6, 3], 22),
  marble: T.marble([3, 2]), slats: T.slats("#6a4a30", [9, 1]), felt: T.felt([10, 2]), fabric: T.fabric("#8a8378"), fabricDk: T.fabric("#4a4540"), leather: T.fabric("#6b4a33")
});

// ---------- one lit floor: slab, back wall, piers, glass front, ceiling lights, light ----------
function Shell({ slot, floorMap, wallMap, wallColor = "#cfc6b8", children, light = [0, 3.0, 1.2], power = 70, fascia = true }) {
  const m = mats();
  const y0 = SLOT_Y[slot], h = SLOT_H[slot], ch = h - SLAB, L = useRef(), dim = useRef();
  useFrame(() => {
    if (L.current) L.current.intensity = power * (0.04 + 0.96 * lit[slot]);
    if (dim.current) dim.current.opacity = 0.02 + (slot === 8 ? 0.3 : 0.78) * (1 - lit[slot]); // unlit rooms look like dark glass
  });
  return (
    <group position={[0, y0, 0]}>
      {/* slab + edge detail */}
      {slot !== 8 && <B p={[0, -SLAB / 2, 0.15]} s={[W + 1.2, SLAB, D + 0.7]} c="#9b9791" map={m.concrete} r={0.9} />}
      {fascia && slot !== 8 && <B p={[0, -SLAB / 2, D / 2 + 0.52]} s={[W + 1.2, 0.07, 0.04]} c="#e8d3aa" glow={slot} ge={1.1} />}
      {/* floor finish */}
      <B p={[0, 0.015, 0]} s={[W, 0.03, D]} c="#ffffff" map={floorMap} r={slot === 8 || slot === 3 ? 0.35 : 0.65} shadow={false} />
      {/* back wall */}
      <B p={[0, ch / 2, -D / 2 - 0.12]} s={[W, ch, 0.25]} c={wallColor} map={wallMap} r={0.9} />
      {/* piers: the side walls of the tower, structure you can see in the cutaway */}
      {[-1, 1].map(s => <group key={s}>
        <B p={[s * (W / 2 + 0.3), ch / 2, 0.15]} s={[0.6, ch, D + 0.7]} c="#5f5d5b" map={m.concrete} r={0.9} />
        <B p={[s * (W / 2 - 0.05), ch / 2, D / 2 - 0.1]} s={[0.1, ch, 0.2]} c="#1a1a1b" m={0.6} r={0.4} />
      </group>)}
      {/* ceiling light strips */}
      {[-1.2, 3.0].map((z, i) => <B key={i} p={[0, ch - 0.04, z]} s={[W - 7, 0.03, 0.1]} c="#fff1d6" glow={slot} ge={2.4} shadow={false} />)}
      {/* glass front: nearly transparent, with mullions, so the room reads through it */}
      <mesh position={[0, ch / 2, D / 2]} renderOrder={5}>
        <planeGeometry args={[W, ch]} />
        <meshPhysicalMaterial color="#9fb6c4" transparent opacity={0.05} roughness={0.04} metalness={0.1} envMapIntensity={2.2} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, ch / 2, D / 2 + 0.02]} renderOrder={6}><planeGeometry args={[W, ch]} /><meshBasicMaterial ref={dim} color="#0a0908" transparent opacity={0.5} depthWrite={false} /></mesh>
      {[-W / 6, W / 6].map((x, i) => <B key={i} p={[x, ch / 2, D / 2]} s={[0.035, ch, 0.05]} c="#3b3d41" m={0.8} r={0.3} shadow={false} />)}
      <pointLight ref={L} position={light} color={WARM} intensity={power * 0.04} distance={16} decay={1.3} />
      {children}
    </group>
  );
}

// ---------- ROOFTOP: sky lounge ----------
function Rooftop() {
  const m = mats(), s = 0;
  const slats = useMemo(() => Array.from({ length: 15 }, (_, i) => -4.2 + i * 0.37), []);
  const lights = useMemo(() => Array.from({ length: 14 }, (_, i) => { const t = i / 13; return [-5.8 + t * 11.8, 3.15 - Math.sin(t * Math.PI) * 0.42, 3.2]; }), []);
  return (
    <group position={[0, ROOF, 0]}>
      <B p={[0, -SLAB / 2, 0.15]} s={[W + 1.2, SLAB, D + 0.7]} c="#9b9791" map={m.concrete} r={0.9} />
      <B p={[0, -SLAB / 2, D / 2 + 0.52]} s={[W + 1.2, 0.07, 0.04]} c="#e8d3aa" glow={0} ge={1.1} />
      <B p={[0, 0.03, 0.1]} s={[W + 0.9, 0.06, D + 0.5]} c="#ffffff" map={m.deck} r={0.75} shadow={false} />
      {/* glass balustrade, front and sides, steel rail */}
      <mesh position={[0, 0.62, D / 2 + 0.28]} renderOrder={5}><planeGeometry args={[W + 1.2, 1.1]} /><meshPhysicalMaterial color="#b4cad6" transparent opacity={0.1} roughness={0.03} envMapIntensity={2.4} depthWrite={false} side={THREE.DoubleSide} /></mesh>
      <B p={[0, 1.18, D / 2 + 0.28]} s={[W + 1.2, 0.05, 0.06]} c="#2b2a29" m={0.8} r={0.3} />
      {[-1, 1].map(sx => <group key={sx}>
        <B p={[sx * (W / 2 + 0.55), 0.6, 0.1]} s={[0.05, 1.1, D + 0.5]} c="#2b2a29" m={0.8} r={0.3} />
        <B p={[sx * (W / 2 + 0.55), 1.18, 0.1]} s={[0.06, 0.05, D + 0.5]} c="#2b2a29" m={0.8} r={0.3} />
      </group>)}
      {/* back planter wall and service core */}
      <B p={[0, 0.65, -D / 2 - 0.2]} s={[W + 0.9, 1.3, 0.5]} c="#bdb3a5" map={m.wall} r={0.9} />
      <B p={[4.9, 1.9, -3.1]} s={[3.4, 3.8, 2.6]} c="#8a8681" map={m.concrete} r={0.9} />
      <B p={[4.9, 3.84, -3.1]} s={[3.6, 0.08, 2.8]} c="#e8d3aa" glow={0} ge={0.8} />
      <Cy p={[6.2, 6.2, -3.3]} r={0.03} h={4.8} c="#1a1a1a" m={0.6} />
      <Sp p={[6.2, 8.65, -3.3]} s={[0.07, 0.07, 0.07]} c="#ff8a6a" glow={0} ge={3} shadow={false} />
      {/* pool */}
      <B p={[-3.9, 0.16, -1.3]} s={[4.6, 0.26, 4.6]} c="#d6d0c4" map={m.marble} r={0.5} />
      <B p={[-3.9, 0.3, -1.3]} s={[4.0, 0.03, 4.0]} c="#3a9fb0" glow={0} ge={0.9} extra={{ roughness: 0.08, metalness: 0.2 }} shadow={false} />
      {/* pergola */}
      {[[0.4, -3.9], [5.7, -3.9], [0.4, 1.3], [5.7, 1.3]].map(([x, z], i) => <B key={i} p={[x, 1.5, z]} s={[0.12, 3.0, 0.12]} c="#2a2724" m={0.5} r={0.5} />)}
      {[-3.9, 1.3].map((z, i) => <B key={i} p={[3.05, 3.05, z]} s={[5.6, 0.16, 0.16]} c="#3b2e24" r={0.6} />)}
      {slats.map((x, i) => <B key={i} p={[x + 4.4, 3.17, -1.3]} s={[0.07, 0.07, 5.5]} c="#5c4331" r={0.6} />)}
      {/* lounge under the pergola */}
      <Rug p={[2.9, 0.06, -1.6]} s={[4.2, 2.8]} c="#c9bfae" map={m.fabric} />
      <Sofa p={[2.9, 0.06, -2.8]} w={3.0} c="#d9d0c1" map={m.fabric} />
      <Table p={[2.9, 0.06, -1.3]} w={1.3} d={0.8} h={0.38} c="#2a2724" />
      <Armchair p={[0.9, 0.06, -1.0]} c="#c8bba6" rotY={0.9} map={m.fabric} />
      {/* loungers */}
      {[-5.6, -2.3].map((x, i) => <group key={i} position={[x, 0.06, 3.0]} rotation={[0, i ? 0.08 : -0.06, 0]}>
        <B p={[0, 0.2, 0]} s={[0.75, 0.32, 1.9]} c="#e7dfd0" r={0.95} map={m.fabric} />
        <B p={[0, 0.5, -0.78]} s={[0.75, 0.14, 0.7]} c="#e7dfd0" rot={[0.8, 0, 0]} r={0.95} map={m.fabric} />
      </group>)}
      <Plant p={[-6.4, 0.06, -3.6]} h={2.0} leaf="#3f6b4a" n={7} seed={2} />
      <Plant p={[-1.4, 0.06, -3.8]} h={1.5} leaf="#4a7a4f" seed={5} />
      <Plant p={[6.2, 0.06, 0.4]} h={1.7} leaf="#3d6647" n={6} seed={8} />
      <FloorLamp p={[0.9, 0.06, -3.2]} slot={0} h={1.5} />
      <pointLight position={[2.9, 2.8, -1.5]} color={WARM} intensity={10} distance={9} decay={1.6} />
    </group>
  );
}

// ---------- LEVEL 07: reading lounge / private library ----------
function Library() {
  const m = mats(), s = 1;
  return (
    <Shell slot={1} floorMap={m.walnut} wallColor="#2b211a" wallMap={null} power={70}>
      <B p={[0, 1.8, -D / 2 + 0.05]} s={[W - 0.2, 3.5, 0.1]} c="#201812" r={0.8} />
      <Books p={[-3.15, 0.06, -D / 2 + 0.35]} w={6.1} rows={7} rowH={0.5} seed={3} />
      <Books p={[3.15, 0.06, -D / 2 + 0.35]} w={6.1} rows={7} rowH={0.5} seed={9} />
      <B p={[0, 0.06 + 1.75, -D / 2 + 0.3]} s={[0.04, 3.5, 0.03]} c="#c9ad82" m={0.8} glow={s} ge={0.6} shadow={false} />
      <Rug p={[0, 0.03, 1.1]} s={[8.5, 4.2]} c="#6a3b32" map={m.fabricDk} />
      <Table p={[0, 0.03, 1.4]} w={3.4} d={1.05} h={0.74} c="#7a5436" map={m.walnut} />
      {[-1.1, 0, 1.1].map((x, i) => <Chair key={i} p={[x, 0.03, 2.4]} rotY={Math.PI} seat="#3b2a22" c="#201915" />)}
      {[-1.0, 1.0].map((x, i) => <group key={i} position={[x, 0.82, 1.4]}><B p={[0, 0, 0]} s={[0.4, 0.04, 0.26]} c="#14382c" glow={s} ge={1.4} shadow={false} /><B p={[0, 0.16, -0.05]} s={[0.36, 0.2, 0.04]} c="#2f8a62" glow={s} ge={1.8} shadow={false} /></group>)}
      <Armchair p={[-5.2, 0.03, 0.2]} c="#7a4e34" rotY={0.7} map={m.leather} />
      <Armchair p={[5.2, 0.03, 0.2]} c="#7a4e34" rotY={-0.7} map={m.leather} />
      <Table p={[-5.6, 0.03, 1.5]} w={0.7} d={0.7} h={0.5} c="#2a2018" round />
      <FloorLamp p={[-6.0, 0.03, -1.2]} slot={s} h={1.7} /><FloorLamp p={[6.0, 0.03, -1.2]} slot={s} h={1.7} />
      <Pendant p={[-3.2, 3.6, 1.0]} slot={s} drop={0.6} /><Pendant p={[0, 3.6, 1.0]} slot={s} drop={0.6} /><Pendant p={[3.2, 3.6, 1.0]} slot={s} drop={0.6} />
      <Cy p={[-4.0, 0.9, 2.6]} r={0.28} h={0.05} c="#1b1a18" m={0.5} /><Sp p={[-4.0, 1.25, 2.6]} s={[0.26, 0.26, 0.26]} c="#2d5a7a" rough={0.4} /><Cy p={[-4.0, 0.5, 2.6]} r={0.02} h={0.9} c="#1b1a18" />
      <Plant p={[6.1, 0.03, 3.0]} h={1.8} n={6} seed={4} />
    </Shell>
  );
}

// ---------- LEVEL 06: residential interior / consultation space ----------
function Residence() {
  const m = mats(), s = 2;
  return (
    <Shell slot={2} floorMap={m.oak} wallColor="#c9bfb0" wallMap={m.wall} power={70}>
      <Art p={[-4.4, 2.0, -D / 2 + 0.03]} s={[1.2, 1.5]} c="#c9ad82" c2="#8a6a4a" />
      <Art p={[-2.9, 1.95, -D / 2 + 0.03]} s={[0.8, 1.0]} c="#2f4a5a" c2="#d8d0c0" />
      <Art p={[4.4, 2.05, -D / 2 + 0.03]} s={[1.5, 1.0]} c="#a9b5a0" c2="#e8e0d0" />
      <Rug p={[-3.7, 0.03, -0.6]} s={[4.6, 3.4]} c="#b9ae9d" map={m.fabric} />
      <Sofa p={[-3.7, 0.03, -2.4]} w={2.9} c="#a69b8a" map={m.fabric} />
      <Table p={[-3.7, 0.03, -0.5]} w={1.5} d={0.85} h={0.38} c="#d6cdbc" round={false} />
      <Armchair p={[-5.8, 0.03, -0.6]} c="#b0a58f" rotY={1.2} map={m.fabric} />
      <Armchair p={[-1.7, 0.03, -0.8]} c="#b0a58f" rotY={-1.1} map={m.fabric} />
      <FloorLamp p={[-6.0, 0.03, -3.4]} slot={s} h={1.8} />
      <Table p={[3.6, 0.03, -0.8]} w={2.2} d={1.0} h={0.75} c="#6b4a33" map={m.walnut} />
      {[[-0.8, -0.6, 0], [0.8, -0.6, 0], [-0.8, 0.6, Math.PI], [0.8, 0.6, Math.PI]].map(([x, z, r], i) => <Chair key={i} p={[3.6 + x, 0.03, -0.8 + z * 1.15]} rotY={r} seat="#cdbfa6" />)}
      <Pendant p={[3.6, 3.55, -0.8]} slot={s} drop={1.1} r={0.3} /><Pendant p={[-3.7, 3.55, -0.5]} slot={s} drop={0.9} r={0.22} />
      <B p={[5.5, 0.5, -3.6]} s={[2.2, 1.0, 0.85]} c="#d8d0c0" r={0.5} /><B p={[5.5, 1.02, -3.6]} s={[2.3, 0.05, 0.95]} c="#ffffff" map={m.marble} r={0.3} />
      <Plant p={[6.2, 0.03, 2.2]} h={1.9} n={7} seed={6} /><Plant p={[-6.2, 0.03, 2.4]} h={1.3} seed={1} />
    </Shell>
  );
}

// ---------- LEVEL 05: client meeting lounge ----------
function Lounge() {
  const m = mats(), s = 3;
  return (
    <Shell slot={3} floorMap={m.marble} wallColor="#ffffff" wallMap={m.slats} power={70}>
      {[-4.2, 0, 4.2].map((x, i) => <B key={i} p={[x, 1.7, -D / 2 + 0.04]} s={[2.4, 2.1, 0.06]} c="#fff1d6" glow={s} ge={0.9} shadow={false} />)}
      {[-1, 1].map(sx => <group key={sx}>
        <Rug p={[sx * 4.2, 0.03, 0.3]} s={[4.4, 3.2]} c={sx < 0 ? "#2d2b29" : "#3a3633"} map={m.fabricDk} />
        <Armchair p={[sx * 4.2 - 1.2, 0.03, -0.6]} c="#5a4a3b" rotY={0.9} map={m.leather} />
        <Armchair p={[sx * 4.2 + 1.2, 0.03, -0.6]} c="#5a4a3b" rotY={-0.9} map={m.leather} />
        <Sofa p={[sx * 4.2, 0.03, 1.5]} w={2.6} c="#2f2d2b" rotY={Math.PI} map={m.fabricDk} />
        <Table p={[sx * 4.2, 0.03, 0.2]} w={1.1} h={0.34} c="#c9ad82" round />
        <FloorLamp p={[sx * 6.0, 0.03, -2.6]} slot={s} h={1.9} c="#ffe0b0" />
        <Pendant p={[sx * 4.2, 3.55, 0.2]} slot={s} drop={1.0} r={0.28} />
      </group>)}
      {[-1.9, 1.9].map((x, i) => <group key={i} position={[x, 0, 1.6]}><mesh position={[0, 1.4, 0]} renderOrder={4}><boxGeometry args={[0.05, 2.7, 1.8]} /><meshPhysicalMaterial color="#b7ccd6" transparent opacity={0.1} roughness={0.05} depthWrite={false} /></mesh><B p={[0, 0.04, 0]} s={[0.12, 0.08, 1.9]} c="#c9ad82" m={0.8} r={0.3} /></group>)}
      <Plant p={[0, 0.03, -3.6]} h={2.0} n={7} seed={3} pot="#262321" />
    </Shell>
  );
}

// ---------- LEVEL 04: property decision centre ----------
function Decision() {
  const m = mats(), s = 4;
  const portal = (x, c) => <group position={[x, 0, -D / 2 + 0.06]}>
    <B p={[0, 1.45, 0]} s={[3.5, 3.0, 0.14]} c="#1b1a19" m={0.4} r={0.5} />
    <B p={[0, 1.4, 0.09]} s={[3.0, 2.7, 0.05]} c={c} glow={s} ge={1.25} shadow={false} />
    <B p={[0, 0.02, 1.3]} s={[2.8, 0.02, 2.4]} c={c} glow={s} ge={0.55} shadow={false} extra={{ transparent: true, opacity: 0.6 }} />
  </group>;
  return (
    <Shell slot={4} floorMap={m.concrete} wallColor="#3a3733" wallMap={m.wallDark} power={70}>
      {portal(-3.6, "#f7d8a2")}{portal(3.6, "#d4e6ea")}
      <B p={[0, 0.35, 0.6]} s={[2.6, 0.7, 0.8]} c="#2b2927" r={0.5} /><B p={[0, 0.72, 0.6]} s={[2.7, 0.04, 0.9]} c="#c9ad82" m={0.8} r={0.3} />
      <Sofa p={[-5.4, 0.03, 1.7]} w={1.7} c="#4a4540" rotY={0.5} map={m.fabricDk} /><Sofa p={[5.4, 0.03, 1.7]} w={1.7} c="#4a4540" rotY={-0.5} map={m.fabricDk} />
      <Plant p={[0, 0.03, -3.5]} h={2.2} n={7} seed={7} pot="#1d1b1a" />
      <FloorLamp p={[-6.1, 0.03, -2.0]} slot={s} h={1.7} /><FloorLamp p={[6.1, 0.03, -2.0]} slot={s} h={1.7} />
    </Shell>
  );
}

// ---------- LEVEL 03: home planning / preparation space ----------
function Planning() {
  const m = mats(), s = 5;
  const notes = useMemo(() => Array.from({ length: 36 }, (_, i) => [-1.85 + (i % 9) * 0.46, 0.5 + Math.floor(i / 9) * 0.5, ["#f3efe6", "#e9dcc2", "#f3efe6", "#cfdccc"][i % 4]]), []);
  return (
    <Shell slot={5} floorMap={m.pale} wallColor="#d8cfc0" wallMap={m.wall} power={70}>
      <B p={[-4.1, 2.0, -D / 2 + 0.04]} s={[4.3, 2.4, 0.05]} c="#6b5a45" r={0.9} />
      {notes.map(([x, y, c], i) => <B key={i} p={[-4.1 + x, 1.0 + y, -D / 2 + 0.08]} s={[0.34, 0.4, 0.01]} c={c} r={0.9} shadow={false} />)}
      <Table p={[-3.2, 0.03, 0.2]} w={3.2} d={1.3} h={0.78} c="#e2d3b8" map={m.pale} />
      {[0, 1, 2].map(i => <B key={i} p={[-4.0 + i * 0.85, 0.83, 0.2]} s={[0.6, 0.012, 0.8]} c="#fbf8f0" r={0.95} rot={[0, 0.08 * i, 0]} shadow={false} />)}
      <FloorLamp p={[-1.7, 0.83, -0.2]} slot={5} h={0.9} shade={0.1} />
      <Chair p={[-3.2, 0.03, 1.3]} rotY={Math.PI} seat="#9a8a6a" />
      <B p={[4.6, 1.5, -D / 2 + 0.35]} s={[3.6, 3.0, 0.5]} c="#e8dfce" r={0.7} />
      {[0, 1, 2].map(r => [0, 1, 2, 3, 4].map(c => <B key={r + "" + c} p={[4.6 - 1.45 + c * 0.72, 0.5 + r * 0.9, -D / 2 + 0.62]} s={[0.6, 0.7, 0.06]} c={["#c9ad82", "#7a8f7a", "#d8d0c0", "#9aa7b0"][(r + c) % 4]} r={0.8} />))}
      <Rug p={[0, 0.03, 1.8]} s={[5.5, 2.6]} c="#d0c5b0" map={m.fabric} />
      <B p={[5.2, 0.28, 2.4]} s={[2.6, 0.56, 0.9]} c="#e0d6c3" r={0.8} /><B p={[5.2, 0.62, 2.4]} s={[2.5, 0.12, 0.85]} c="#7a6a56" map={m.fabric} />
      <Pendant p={[-3.2, 3.55, 0.2]} slot={s} drop={0.9} r={0.24} /><Pendant p={[0.8, 3.55, 0.8]} slot={s} drop={0.9} r={0.24} />
      <Plant p={[0.2, 0.03, -3.5]} h={1.7} n={6} seed={9} /><Plant p={[6.2, 0.03, -2.9]} h={1.5} seed={3} />
    </Shell>
  );
}

// ---------- LEVEL 02: media studio ----------
function Studio() {
  const m = mats(), s = 6;
  return (
    <Shell slot={6} floorMap={m.concrete} wallColor="#1d1f21" wallMap={m.felt} power={60}>
      {[-5.2, -2.6, 2.6, 5.2].map((x, i) => <B key={i} p={[x, 2.5, -D / 2 + 0.07]} s={[0.06, 1.6, 0.04]} c="#c9ad82" glow={s} ge={1.2} shadow={false} />)}
      <B p={[0, 0.02, -1.2]} s={[5.5, 0.02, 3.4]} c="#d8d4cc" r={0.9} shadow={false} />
      {/* ring light + camera */}
      <group position={[-1.5, 0, 1.4]}><Cy p={[0, 0.9, 0]} r={0.02} h={1.8} c="#111" m={0.7} /><Cy p={[0, 1.7, 0]} r={0.36} rt={0.36} h={0.05} c="#fff1d6" glow={s} ge={3.2} rot={[Math.PI / 2, 0, 0]} shadow={false} /><Cy p={[0, 1.7, 0.02]} r={0.2} h={0.08} c="#14171a" rot={[Math.PI / 2, 0, 0]} /></group>
      {[-1, 1].map(sx => <group key={sx} position={[sx * 4.2, 0, 0.3]}>
        <Cy p={[0, 0.9, 0]} r={0.025} h={1.8} c="#111" m={0.7} />
        <B p={[0, 2.0, 0.05]} s={[1.1, 1.4, 0.16]} c="#fff4e0" glow={s} ge={2.4} shadow={false} /><B p={[0, 2.0, -0.04]} s={[1.18, 1.48, 0.06]} c="#111" r={0.5} />
      </group>)}
      {/* desk + monitors */}
      <Table p={[3.2, 0.03, -2.4]} w={3.0} d={0.9} h={0.74} c="#2a2724" map={m.walnut} />
      <B p={[2.5, 1.2, -2.7]} s={[1.05, 0.6, 0.04]} c="#9ac7ff" glow={s} ge={1.5} shadow={false} /><B p={[3.7, 1.2, -2.7]} s={[1.05, 0.6, 0.04]} c="#fff1d6" glow={s} ge={1.5} shadow={false} />
      <Cy p={[3.1, 1.15, -2.05]} r={0.01} h={0.7} c="#111" rot={[0.5, 0, 0]} /><Sp p={[3.1, 1.42, -2.2]} s={[0.07, 0.07, 0.07]} c="#222" m={0.6} />
      <Chair p={[3.2, 0.03, -1.6]} rotY={Math.PI} seat="#26282b" />
      <Sofa p={[-4.7, 0.03, -2.6]} w={2.6} c="#34383c" map={m.fabricDk} />
      <B p={[-1.4, 3.15, -D / 2 + 0.08]} s={[1.6, 0.34, 0.06]} c="#ffb35a" glow={s} ge={1.6} shadow={false} />
      <Plant p={[6.1, 0.03, 2.4]} h={1.6} n={6} seed={5} pot="#1a1a1a" />
    </Shell>
  );
}

// ---------- LEVEL 01: passing floor ----------
function Passing() {
  const m = mats(), s = 7;
  return (
    <Shell slot={7} floorMap={m.oak} wallColor="#b9afa0" wallMap={m.wall} power={60}>
      <Sofa p={[-3.4, 0.03, -2.6]} w={2.8} c="#8d877b" map={m.fabric} /><Rug p={[-3.4, 0.03, -1.0]} s={[4, 2.6]} c="#a49a8a" map={m.fabric} />
      <Table p={[3.6, 0.03, -2.3]} w={2.0} d={0.9} h={0.74} c="#8a6a4a" map={m.oak} /><Chair p={[3.2, 0.03, -1.3]} rotY={Math.PI} /><Chair p={[4.1, 0.03, -1.3]} rotY={Math.PI} />
      <Pendant p={[3.6, 3.55, -2.3]} slot={s} drop={1.0} r={0.25} /><FloorLamp p={[-5.6, 0.03, -3.3]} slot={s} h={1.7} />
      <Plant p={[6.1, 0.03, 2.6]} h={1.7} n={6} seed={4} />
    </Shell>
  );
}

// ---------- GROUND: double-height lobby + entrance ----------
function Lobby() {
  const m = mats(), s = 8, ch = G - SLAB;
  return (
    <Shell slot={8} floorMap={m.marble} wallColor="#9a9186" wallMap={m.wall} power={90} light={[0, 3.6, 1.2]} fascia={false}>
      <B p={[0, ch / 2, -D / 2 + 0.08]} s={[W - 0.2, ch - 0.2, 0.1]} c="#7d7468" map={m.slats} r={0.8} />
      {[-4.8, -2.4, 0, 2.4, 4.8].map((x, i) => <B key={i} p={[x, ch / 2, -D / 2 + 0.15]} s={[0.04, ch - 0.4, 0.04]} c="#e0c590" glow={s} ge={1.2} shadow={false} />)}
      <B p={[-3.2, 0.5, -1.2]} s={[3.6, 1.0, 0.95]} c="#d9d2c6" map={m.marble} r={0.3} /><B p={[-3.2, 1.03, -1.2]} s={[3.7, 0.05, 1.05]} c="#c9ad82" m={0.8} r={0.3} />
      <B p={[-3.2, 0.5, -0.7]} s={[3.5, 0.9, 0.03]} c="#ffe2b0" glow={s} ge={1.2} shadow={false} />
      <Sofa p={[3.8, 0.03, -2.4]} w={2.8} c="#6b655c" map={m.fabric} /><Table p={[3.8, 0.03, -0.9]} w={1.2} h={0.36} c="#2a2724" round /><Armchair p={[5.7, 0.03, -0.7]} c="#6b655c" rotY={-1.2} map={m.fabric} />
      {[[-0.6, 3.5], [0, 3.9], [0.7, 3.3], [-0.2, 3.0], [0.4, 3.7]].map(([x, y], i) => <group key={i} position={[(x < 0.1 ? -1 : 1) * 4.4 + x * 0.8, y + 0.6, -1.0]}><Cy p={[0, (5.2 - y) / 2 - 0.1, 0]} r={0.004} h={5.2 - y - 0.2} c="#222" /><Sp p={[0, 0, 0]} s={[0.17, 0.17, 0.17]} c="#fff0d0" glow={s} ge={3} shadow={false} /></group>)}
      <Plant p={[-6.0, 0.03, 2.7]} h={2.4} n={8} seed={2} /><Plant p={[6.1, 0.03, 2.9]} h={2.4} n={8} seed={6} />
      {/* entrance doors in the glass front + canopy */}
      <B p={[0, 1.2, D / 2 + 0.03]} s={[3.2, 2.5, 0.08]} c="#c9ad82" glow={s} ge={0.35} shadow={false} extra={{ transparent: true, opacity: 0.22 }} />
      {[-1.6, -0.02, 1.6].map((x, i) => <B key={i} p={[x, 1.25, D / 2 + 0.06]} s={[0.07, 2.55, 0.1]} c="#2a2520" m={0.7} r={0.35} />)}
      {[-0.35, 0.35].map((x, i) => <B key={i} p={[x, 1.0, D / 2 + 0.12]} s={[0.03, 0.9, 0.05]} c="#e0c590" m={0.9} r={0.2} />)}
      <B p={[0, 2.95, D / 2 + 1.2]} s={[5.0, 0.2, 2.8]} c="#2a2826" m={0.4} r={0.5} />
      {[-1.6, 0, 1.6].map((x, i) => <B key={i} p={[x, 2.83, D / 2 + 1.9]} s={[0.22, 0.02, 0.22]} c="#fff1d6" glow={s} ge={5} shadow={false} />)}
      <B p={[0, 0.05, D / 2 + 1.2]} s={[4.6, 0.1, 2.6]} c="#a9a49b" map={m.concrete} r={0.9} /><B p={[0, 0.02, D / 2 + 2.9]} s={[5.4, 0.04, 1.0]} c="#a09b92" map={m.concrete} r={0.9} />
    </Shell>
  );
}

export default function Building() {
  return (<group><Rooftop /><Library /><Residence /><Lounge /><Decision /><Planning /><Studio /><Passing /><Lobby /></group>);
}
