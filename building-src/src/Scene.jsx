import * as THREE from "three";
import React, { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { W, D, H, G, STOPS, ROOF, floorTop } from "./geo";
import { S } from "./store";
import Building from "./Building";
import { applyGlow, lit, B } from "./kit";
import * as T from "./tex";

// ---- backdrop: dusk sky as a far plane whose colour depends on WORLD height, so descending the tower changes the sky ----
const skyMat = new THREE.ShaderMaterial({
  depthWrite: false, fog: false,
  vertexShader: "varying float vY; void main(){ vec4 w = modelMatrix*vec4(position,1.); vY = w.y; gl_Position = projectionMatrix*viewMatrix*w; }",
  fragmentShader: `varying float vY; void main(){
    vec3 c0=vec3(.93,.62,.42), c1=vec3(.66,.44,.52), c2=vec3(.27,.28,.47), c3=vec3(.07,.09,.19);
    float y=max(vY,0.);
    vec3 c = mix(c0,c1,smoothstep(0.,22.,y)); c = mix(c,c2,smoothstep(18.,70.,y)); c = mix(c,c3,smoothstep(60.,190.,y));
    gl_FragColor = vec4(c,1.); }`
});
const FOG = new THREE.Color(0.93, 0.62, 0.42).multiplyScalar(0.9);

function Surroundings() {
  const { towers, dots } = useMemo(() => {
    let s = 11; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const towers = [];
    for (let i = 0; i < 46; i++) {
      const side = i % 2 ? 1 : -1, w = 8 + r() * 16, d = 8 + r() * 14, h = 18 + Math.pow(r(), 1.6) * 70;
      const z = -40 - r() * 130, x = side * (14 + r() * 110) + (i < 4 ? side * 6 : 0);
      towers.push({ x, z, w, d, h, tint: 0.55 + r() * 0.4 });
    }
    // two close neighbours flanking the tower, so it reads as a building and not a floating box
    towers.push({ x: -W / 2 - 15, z: -6, w: 14, d: 13, h: 52, tint: 0.9 }, { x: W / 2 + 17, z: -10, w: 16, d: 14, h: 41, tint: 0.8 });
    return { towers, dots: T.windows(0.34, [1, 1]) };
  }, []);
  const city = useMemo(() => { const t = T.windows(0.5, [150, 150]); t.minFilter = THREE.LinearMipmapLinearFilter; return t; }, []);
  return (
    <group>
      <mesh position={[0, 120, -330]} material={skyMat}><planeGeometry args={[1400, 520]} /></mesh>
      {/* ground / city floor seen from above: lit street grid fading into haze */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, -140]}><planeGeometry args={[700, 700]} /><meshStandardMaterial color="#202026" map={city} emissiveMap={city} emissive="#ffcf94" emissiveIntensity={0.32} roughness={1} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0, 14]}><planeGeometry args={[60, 40]} /><meshStandardMaterial color="#4b4845" map={T.concrete([14, 8])} roughness={0.9} /></mesh>
      {towers.map((t, i) => {
        const map = dots.clone(); map.needsUpdate = true; map.repeat.set(Math.max(1, Math.round(t.w / 6)), Math.max(1, Math.round(t.h / 8)));
        return <mesh key={i} position={[t.x, t.h / 2, t.z]}><boxGeometry args={[t.w, t.h, t.d]} /><meshStandardMaterial color={new THREE.Color(0.1 * t.tint, 0.11 * t.tint, 0.15 * t.tint)} map={map} emissiveMap={map} emissive="#ffd9a0" emissiveIntensity={0.3} roughness={0.5} metalness={0.3} /></mesh>;
      })}
      {/* trees and bollards at street level */}
      {[-9, -5.8, 5.8, 9].map((x, i) => <group key={i} position={[x, 0, 12.4 + (i % 2) * 1.6]}><mesh position={[0, 1.2, 0]}><cylinderGeometry args={[0.08, 0.12, 2.4, 8]} /><meshStandardMaterial color="#3b2f26" /></mesh><mesh position={[0, 3.1, 0]} scale={[1.3, 1.5, 1.3]}><icosahedronGeometry args={[1, 1]} /><meshStandardMaterial color="#2f5a3b" roughness={1} /></mesh></group>)}
      {[-2.4, 2.4].map((x, i) => <group key={i} position={[x, 0, D / 2 + 4.6]}><B p={[0, 0.35, 0]} s={[0.14, 0.7, 0.14]} c="#2a2724" m={0.6} /><B p={[0, 0.66, 0]} s={[0.12, 0.04, 0.12]} c="#ffe2b0" glow={8} ge={4} shadow={false} /></group>)}
    </group>
  );
}

function Rig() {
  const { camera, gl, scene, size } = useThree();
  const mouse = useRef({ x: 0, y: 0, sx: 0, sy: 0 });
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.3;
    scene.background = new THREE.Color("#2a2030"); scene.fog = new THREE.Fog(FOG, 45, 300);
    const mv = e => { mouse.current.x = (e.clientX / innerWidth - 0.5) * 2; mouse.current.y = (e.clientY / innerHeight - 0.5) * 2; };
    if (!S.mobile && !S.reduced && !S.osReduced) addEventListener("pointermove", mv);
    window.__gl = gl; S.ready = true; document.documentElement.classList.add("gl-ready");
    return () => removeEventListener("pointermove", mv);
  }, [gl, scene]);
  useFrame((_, dt) => {
    dt = Math.min(dt, 0.1);
    const m = mouse.current; m.sx += (m.x - m.sx) * Math.min(1, dt * 2.2); m.sy += (m.y - m.sy) * Math.min(1, dt * 2.2);
    // camera height: linear between stops by the eased coordinate g
    const g = S.g, i = Math.min(Math.floor(g), STOPS.length - 2), t = Math.min(Math.max(g - i, 0), 1);
    const y = STOPS[i].y + (STOPS[i + 1].y - STOPS[i].y) * t;
    const aspect = size.width / size.height, fov = camera.fov * Math.PI / 180, th = Math.tan(fov / 2);
    const portrait = aspect < 1;
    const dFitW = ((W * 1.12) / 2) / (th * aspect * (portrait ? 1 : 1));
    const dCapH = (H * (portrait ? 3.1 : 2.15)) / 2 / th;
    let d = Math.min(dFitW, dCapH);
    // dolly back a little while travelling between floors (never on the stops)
    const travel = Math.sin(Math.PI * Math.min(Math.max(t, 0), 1)); d *= 1 + 0.16 * travel * travel;
    const visH = 2 * d * th;
    const drift = S.reduced || S.osReduced ? 0 : Math.sin(S.p * 9) * 0.35;
    const px = S.mobile ? Math.sin(S.f * 2.2) * 1.4 : m.sx * 0.6 + drift;
    const py = S.mobile ? 0 : -m.sy * 0.18;
    // on phones the content sheet covers the lower half: push the floor up the screen
    const gg = Math.min(Math.max(g, 0), 1), lift = portrait ? (3.3 + 0.04 * visH) * (1 - gg) + visH * 0.27 * gg : 0;
    camera.position.set(px, y + py - lift, d + 3);
    camera.lookAt(px * 0.4, y - lift + py, 0);
    camera.updateProjectionMatrix();
    S.camY = y; S.camD = d; S.visH = visH;
    if (S.f < 1.2) { const v = new THREE.Vector3(3.2, ROOF + 0.06, 1.5).project(camera); document.documentElement.style.setProperty("--deck", ((1 - v.y) / 2 * size.height).toFixed(1) + "px"); }
    // floor lighting: active floor fully lit, visited floors stay softly lit, the rest stay dim
    const act = STOPS[S.active].slot;
    for (let s = 0; s < 9; s++) {
      let target = s <= S.slotVisited ? 0.3 : 0.0;
      if (s === act) target = 1;
      if (s === 7 && y < floorTop(2) && y > floorTop(1) - 1) target = 1; // level 01 lights up while the camera passes it
      lit[s] += (target - lit[s]) * (S.reduced ? 1 : 1 - Math.exp(-dt * (target > lit[s] ? 2.4 : 1.4)));
    }
    applyGlow();
  });
  return null;
}

export default function Scene() {
  const lowPower = S.lowPower;
  return (
    <Canvas
      className="stage"
      shadows={!lowPower}
      dpr={[1, S.mobile ? 1.5 : 1.5]}
      camera={{ fov: 32, near: 0.5, far: 900, position: [0, ROOF + 1.7, 20] }}
      gl={{ antialias: !lowPower, powerPreference: "high-performance", toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.1 }}
      onCreated={({ gl }) => { gl.shadowMap.type = THREE.PCFSoftShadowMap; }}
    >
      <Rig />
      <hemisphereLight args={["#8f98b8", "#2e2723", 0.5]} />
      <SunWithShadow />
      <Surroundings />
      <Building />
    </Canvas>
  );
}

// a soft key light from the front-left; its shadow box follows the camera so interiors keep contact shadows
function SunWithShadow() {
  const l = useRef();
  useFrame(() => {
    if (!l.current) return;
    const y = S.camY || 30;
    l.current.position.set(-9, y + 9, 22); l.current.target.position.set(0, y - 1, 0); l.current.target.updateMatrixWorld();
  });
  return (
    <directionalLight ref={l} color="#ffe0bd" intensity={0.9} castShadow={!S.lowPower} shadow-mapSize={[1024, 1024]} shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={8} shadow-camera-bottom={-8} shadow-camera-near={1} shadow-camera-far={70} shadow-bias={-0.0004} shadow-normalBias={0.03} />
  );
}
