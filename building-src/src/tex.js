import * as THREE from "three";
// Small procedural textures (no image downloads). Seeded so the building looks the same every visit.
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
function make(size, draw, rep = [1, 1]) {
  const c = document.createElement("canvas"); c.width = c.height = size;
  const x = c.getContext("2d"); draw(x, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 4;
  return t;
}
const speckle = (x, s, n, a, light) => { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${light ? 255 : 0},${light ? 255 : 0},${light ? 255 : 0},${rnd() * a})`; x.fillRect(rnd() * s, rnd() * s, 1 + rnd() * 2, 1 + rnd() * 2); } };
export const concrete = (rep = [3, 1]) => make(256, (x, s) => { x.fillStyle = "#8d8a85"; x.fillRect(0, 0, s, s); speckle(x, s, 3500, .12, false); speckle(x, s, 2500, .1, true); for (let i = 0; i < 6; i++) { x.fillStyle = `rgba(0,0,0,${.03 + rnd() * .04})`; x.fillRect(0, rnd() * s, s, 1 + rnd() * 3); } }, rep);
export const wood = (base = "#9a6e45", rep = [4, 3], plank = 32) => make(256, (x, s) => { for (let i = 0; i < s; i += plank) { const l = (rnd() - .5) * 28; x.fillStyle = shade(base, l); x.fillRect(0, i, s, plank); x.fillStyle = "rgba(0,0,0,.35)"; x.fillRect(0, i, s, 1.5); for (let k = 0; k < 14; k++) { x.fillStyle = `rgba(${rnd() > .5 ? "0,0,0" : "255,255,255"},${rnd() * .07})`; x.fillRect(rnd() * s, i + rnd() * plank, 20 + rnd() * 90, 1); } const o = rnd() * s; x.fillStyle = "rgba(0,0,0,.3)"; x.fillRect(o, i, 1.5, plank); } }, rep);
export const plaster = (base = "#b9b0a3", rep = [3, 1]) => make(256, (x, s) => { x.fillStyle = base; x.fillRect(0, 0, s, s); speckle(x, s, 4000, .06, false); speckle(x, s, 3000, .06, true); }, rep);
export const marble = (rep = [3, 2]) => make(512, (x, s) => { x.fillStyle = "#d9d4cb"; x.fillRect(0, 0, s, s); for (let i = 0; i < 26; i++) { x.strokeStyle = `rgba(90,85,80,${.05 + rnd() * .12})`; x.lineWidth = .5 + rnd() * 1.6; x.beginPath(); let px = rnd() * s, py = 0; x.moveTo(px, py); for (let y = 0; y < s; y += 24) { px += (rnd() - .5) * 40; x.lineTo(px, y); } x.stroke(); } x.strokeStyle = "rgba(0,0,0,.18)"; x.lineWidth = 1; for (let i = 0; i <= s; i += s / 2) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, s); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(s, i); x.stroke(); } }, rep);
export const fabric = (base = "#7b756b", rep = [2, 2]) => make(128, (x, s) => { x.fillStyle = base; x.fillRect(0, 0, s, s); for (let i = 0; i < s; i += 2) { x.fillStyle = `rgba(0,0,0,${.05 + rnd() * .05})`; x.fillRect(i, 0, 1, s); x.fillStyle = `rgba(255,255,255,${.03 + rnd() * .04})`; x.fillRect(0, i, s, 1); } }, rep);
export const slats = (base = "#6a4a30", rep = [6, 1]) => make(128, (x, s) => { x.fillStyle = "#1a120c"; x.fillRect(0, 0, s, s); for (let i = 0; i < s; i += 16) { x.fillStyle = shade(base, (rnd() - .5) * 18); x.fillRect(i + 1, 0, 13, s); } }, rep);
export const felt = (rep = [5, 2]) => make(128, (x, s) => { x.fillStyle = "#26282b"; x.fillRect(0, 0, s, s); speckle(x, s, 2500, .12, true); x.strokeStyle = "rgba(0,0,0,.6)"; x.lineWidth = 3; x.strokeRect(0, 0, s, s); }, rep);
export const windows = (lit = .42, rep = [1, 1]) => make(128, (x, s) => { x.fillStyle = "#12161d"; x.fillRect(0, 0, s, s); for (let i = 3; i < s; i += 8) for (let j = 3; j < s; j += 10) { if (rnd() < lit) { x.fillStyle = rnd() > .3 ? "#f4c98a" : "#bcd6ff"; x.globalAlpha = .45 + rnd() * .55; x.fillRect(i, j, 4, 5); x.globalAlpha = 1; } else { x.fillStyle = "#1c222c"; x.fillRect(i, j, 4, 5); } } }, rep);
function shade(hex, l) { const n = parseInt(hex.slice(1), 16); const f = v => Math.max(0, Math.min(255, v + l)) | 0; return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; }
