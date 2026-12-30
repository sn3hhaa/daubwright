// Painted worlds to be photographed in. Each has four moments, one for each picture on the strip.
import { curve, ellipse, limb, poly, rect } from "../shapes.ts";
import { makeRng } from "../math.ts";
import type { Hex, Layer, Point, Shape } from "../types.ts";

/** One picture being painted. x and y run from 0 to 1; phase is 0, 1 or 2 for the three drawings that make a picture move. */
export interface Moment { layer: Layer; w: number; h: number; /** The short side. */ u: number; i: number; phase: number; seed: string }
export interface Spot { /** Middle of the figure, 0 to 1 across. */ x: number; /** Height of the figure as a share of the picture. */ size: number; /** Its top, 0 to 1 down. */ top: number; /** Degrees. */ tilt: number; flip: boolean }
export interface World {
  title: string; /** Shown on the page. */ says: string;
  paper: Hex; ink: Hex;
  /** Light falling on the figure, mixed into its colours, and how much: 0 to 0.4. */
  light: Hex; much: number;
  behind(m: Moment): void; before(m: Moment): void;
  /** How far down each picture, 0 to 1, what is in front begins: feet and faces stay above it. Default 0.88. */
  floor?: readonly number[];
  /** How much of each side is covered in front, as a share of the width. Default 0. */
  side?: number;
  /** Where the figure is in each of the four. */
  spots?: readonly Spot[];
}
export const SPOTS: readonly Spot[] = [
  { x: 0.46, size: 0.86, top: 0.17, tilt: 0, flip: false }, { x: 0.56, size: 1.35, top: 0.1, tilt: 4, flip: false },
  { x: 0.36, size: 0.95, top: 0.2, tilt: -9, flip: true }, { x: 0.5, size: 1.1, top: 0.14, tilt: 3, flip: false },
];

const at = (m: Moment) => { const p = (x: number, y: number): [number, number] => [x * m.w, y * m.h]; return { p, c: (...q: number[]) => curve(q.reduce<Point[]>((s, v, i) => (i % 2 ? (s.push(p(q[i - 1]!, v)), s) : s), []), { closed: true }), l: (...q: number[]) => curve(q.reduce<Point[]>((s, v, i) => (i % 2 ? (s.push(p(q[i - 1]!, v)), s) : s), [])), o: (x: number, y: number, r: number, k = 1, turn = 0) => ellipse(x * m.w, y * m.h, r * m.u, r * k * m.u, turn) }; };
const bob = (m: Moment, k = 1) => Math.sin((m.phase / 3) * Math.PI * 2 + m.i) * 0.008 * k;
const all = (m: Moment) => rect(-20, -20, m.w + 40, m.h + 40);
/** Loose parallel chalk, laid as one sweep. */
const sweep = (m: Moment, x: number, y: number, long: number, n: number, color: Hex, turn = -0.4) => { const r = makeRng(m.seed + x + y), out: Shape[] = []; for (let k = 0; k < n; k++) { const X = (x + r.range(-0.02, 0.02)) * m.w + k * 0.012 * m.u, Y = y * m.h + k * 0.026 * m.u, l = long * m.u * r.range(0.6, 1.1); out.push(curve([[X, Y], [X + Math.cos(turn) * l * 0.5, Y + Math.sin(turn) * l * 0.5 - 0.01 * m.u], [X + Math.cos(turn) * l, Y + Math.sin(turn) * l]])); } m.layer.stroke(out, { color, width: 0.013 * m.u, tooth: 1, pressure: 0.65, taper: 0.8, seed: m.seed + "sweep" + x }); };
const fish = (m: Moment, x: number, y: number, s: number, way: 1 | -1, body: Hex, line: Hex) => { const X = x * m.w, Y = y * m.h, r = s * m.u, b = curve([[X + way * r, Y], [X + way * r * 0.3, Y - r * 0.42], [X - way * r * 0.6, Y - r * 0.12], [X - way * r * 1.05, Y - r * 0.4], [X - way * r * 0.95, Y + r * 0.35], [X - way * r * 0.6, Y + r * 0.1], [X + way * r * 0.3, Y + r * 0.4]], { closed: true }); m.layer.wash(b, { color: body, rough: 0.3 }).contour(b, { color: line, width: Math.max(3, r * 0.06) }).dabs([[X + way * r * 0.6, Y - r * 0.08]], { color: line, size: Math.max(5, r * 0.14) }); };

const moon: World = {
  floor: [0.84, 0.9, 0.82, 0.86],
  title: "Tea with the Moon", says: "A giant teacup, floating at night", paper: "#fff3df", ink: "#17306e", light: "#c9d3ff", much: 0.16,
  behind(m) {
    const { o, l } = at(m), L = m.layer, R = [0.17, 0.26, 0.4, 0.62][m.i]!, x = [0.8, 0.2, 0.74, 0.5][m.i]!, y = [0.24, 0.32, 0.4, 0.44][m.i]! + bob(m), r = makeRng("stars" + m.i);
    L.wash(all(m), { color: ["#1b2a66", "#27418c", "#3b2d6d"], variation: 1, patches: 0.8, blooms: 2, seed: m.seed });
    L.wash(o(x, y, R * 1.28), { color: "#5a6cc0", soft: 0.09 * m.u, opacity: 0.55, seed: "glow" });
    L.wash(o(x, y, R), { color: ["#fff0c4", "#ffe3a0", "#fff8e6"], variation: 0.9, blooms: 1, seed: m.seed + "moon" });
    L.wash([o(x - 0.07, y - 0.06, R * 0.18, 0.8), o(x + 0.06, y + 0.12, R * 0.13, 0.8), o(x + 0.09, y - 0.13, R * 0.1)], { color: "#f0c987", opacity: 0.6, soft: 4, seed: "crater" });
    L.contour(o(x, y, R), { color: "#fff8e6", width: 0.008 * m.u, breaks: 0.12 });
    if (m.i === 2 || m.i === 3) { const e = R * 0.16; L.contour([l(x - 0.13, y - 0.02, x - 0.1, y + 0.02, x - 0.06, y - 0.01), l(x + 0.05, y - 0.02, x + 0.09, y + 0.02, x + 0.12, y - 0.01)], { color: "#17306e", width: 0.011 * m.u }).dabs([[(x - 0.16) * m.w, (y + 0.09) * m.h], [(x + 0.16) * m.w, (y + 0.09) * m.h]], { color: "#f08a7a", size: e * m.u, squash: 0.7 }); }
    L.dabs(Array.from({ length: 15 }, (): [number, number] => [r() * m.w, r() * 0.7 * m.h]), { color: "#fff0c4", size: [0.008 * m.u, 0.02 * m.u], tooth: 0.7, seed: "star" + (m.phase % 2) });
    sweep(m, 0.06, 0.62, 0.42, 6, "#7f93e0"); sweep(m, 0.62, 0.8, 0.3, 5, "#a08bd8");
  },
  before(m) {
    const { c, l } = at(m), L = m.layer, y = [0.8, 0.86, 0.78, 0.82][m.i]! + bob(m, 1.2), cup = c(0.08, y, 0.3, y + 0.045, 0.5, y + 0.055, 0.7, y + 0.045, 0.9, y, 0.84, 1.0, 0.68, 1.2, 0.32, 1.2, 0.15, 1.0);
    L.stroke(l(0.9, y + 0.07, 1.0, y + 0.04, 1.03, y + 0.13, 0.87, y + 0.2), { color: "#f2705f", width: 0.05 * m.u, tooth: 0.2, pressure: 1, taper: 0.1 });
    L.wash(cup, { color: ["#ff8f7a", "#ffb199", "#f2705f"], variation: 0.9, blooms: 1, seed: m.seed + "cup" }).contour(l(0.08, y, 0.3, y + 0.045, 0.5, y + 0.055, 0.7, y + 0.045, 0.9, y), { color: "#17306e", width: 0.013 * m.u }).contour(l(0.08, y, 0.1, 0.92, 0.17, 1.05), { color: "#17306e", width: 0.011 * m.u }).contour(l(0.9, y, 0.88, 0.92, 0.81, 1.05), { color: "#17306e", width: 0.011 * m.u });
    L.stroke([l(0.14, y + 0.07, 0.5, y + 0.125, 0.84, y + 0.07)], { color: "#fff3df", width: 0.018 * m.u, tooth: 0.9, pressure: 0.8 });
    const s = bob(m, 3); L.stroke([l(0.1, y - 0.04, 0.07 + s, y - 0.16, 0.12 - s, y - 0.28), l(0.9, y - 0.05, 0.94 - s, y - 0.18, 0.89 + s, y - 0.33)], { color: "#fff8e6", width: 0.016 * m.u, tooth: 1, pressure: 0.6, taper: 1 });
  },
};

const deep: World = {
  floor: [0.97, 0.97, 0.97, 0.97],
  title: "The Deep End", says: "Under the sea, where somebody very large lives", paper: "#fff3df", ink: "#0b4c66", light: "#b6f0e4", much: 0.2,
  behind(m) {
    const { c, l, o, p } = at(m), L = m.layer, b = bob(m);
    L.wash(all(m), { color: [["#0f7c86", "#1fa39a", "#0c5f7a"], ["#0d6b80", "#158c8f", "#0b4c66"], ["#0b567a", "#12758c", "#0a3f5e"], ["#083a58", "#0d5872", "#072c47"]][m.i] as Hex[], variation: 1, patches: 0.8, blooms: 2, seed: m.seed });
    L.wash([c(0.2, -0.1, 0.34, -0.1, 0.3, 0.8, 0.08, 0.86), c(0.62, -0.1, 0.72, -0.1, 0.86, 0.7, 0.68, 0.74)], { color: "#a9f0d8", opacity: 0.22, soft: 0.05 * m.u, seed: "shaft" });
    if (m.i === 0) for (let k = 0; k < 7; k++) fish(m, 0.12 + ((k * 0.37) % 0.8), 0.12 + ((k * 0.23) % 0.5) + b, 0.045 + (k % 3) * 0.012, 1, (["#ffb35c", "#ff7f66", "#ffe08a"] as Hex[])[k % 3]!, "#0b4c66");
    if (m.i === 1) for (const [x, y, s] of [[0.17, 0.26, 0.17], [0.88, 0.42, 0.12], [0.72, 0.12, 0.07]] as const) { const bell = c(x - s * 0.75, y + b, x - s * 0.6, y - s * 0.95 + b, x + s * 0.6, y - s * 0.95 + b, x + s * 0.75, y + b, x, y + s * 0.2 + b); L.wash(bell, { color: ["#ff9db0", "#ffd0c2"], blooms: 1, seed: "jelly" + x }).contour(bell, { color: "#fff3df", width: 0.008 * m.u }).stroke([-0.45, -0.15, 0.15, 0.45].map((d, k) => l(x + d * s, y + 0.03, x + d * s + 0.02 + b * (k % 2 ? 3 : -3), y + s * 1.1, x + d * s - 0.01, y + s * 2)), { color: "#ffd0c2", width: 0.012 * m.u, tooth: 0.9 }); }
    if (m.i === 2) { const w = c(-0.1, 0.32 + b, 0.2, 0.1 + b, 0.62, 0.08 + b, 0.9, 0.26 + b, 1.12, 0.1, 1.1, 0.36, 0.9, 0.36 + b, 0.6, 0.5 + b, 0.2, 0.52 + b); L.wash(w, { color: ["#6fb3c9", "#8fd0d6", "#4f93b5"], variation: 0.9, blooms: 1, seed: "whale" }).contour(w, { color: "#fff3df", width: 0.011 * m.u }).dabs([p(0.12, 0.3 + b)], { color: "#072c47", size: 0.035 * m.u }).stroke([0, 1, 2, 3].map((k) => l(-0.02, 0.4 + k * 0.03 + b, 0.2, 0.44 + k * 0.022 + b, 0.38 - k * 0.04, 0.46 + k * 0.014 + b)), { color: "#fff3df", width: 0.008 * m.u, tooth: 1 }); }
    if (m.i === 3) { L.wash(c(-0.2, 0.1, 0.4, -0.12, 1.2, 0, 1.2, 0.9, 0.5, 1, -0.2, 0.9), { color: ["#4a86a8", "#6fa9c0", "#34688c"], variation: 1, blooms: 2, seed: "skin" }); L.wash(o(0.84, 0.3, 0.19, 0.78), { color: "#fff3df", seed: "eye" }).wash(o(0.83, 0.31 + b, 0.125, 0.9), { color: ["#e58a2e", "#ffb35c"], seed: "iris" }).wash(o(0.82, 0.31 + b, 0.066), { color: "#072c47" }).dabs([p(0.85, 0.27 + b)], { color: "#ffffff", size: 0.035 * m.u }).contour([l(0.66, 0.3, 0.74, 0.13, 0.86, 0.08, 0.99, 0.16), l(0.68, 0.36, 0.78, 0.5, 0.92, 0.5), l(0.66, 0.2, 0.74, 0.06, 0.88, 0.005)], { color: "#072c47", width: 0.012 * m.u }); }
    sweep(m, 0.05, 0.72, 0.36, 6, "#8fe0cc"); sweep(m, 0.7, 0.86, 0.26, 4, "#5cc0bd");
  },
  before(m) {
    const { l, o } = at(m), L = m.layer, b = bob(m, 2), r = makeRng("weed" + m.i);
    L.stroke([0.03, 0.08, 0.13, 0.86, 0.92, 0.97].map((x) => { const t = r.range(0.45, 0.75); return l(x, 1.05, x + 0.02 + b, (1 + t) / 2, x - 0.01 - b, t); }), { color: "#0a5a4a", width: 0.05 * m.u, tooth: 0.35, pressure: 0.9, taper: 0.9, seed: "weed" });
    L.stroke([0.05, 0.11, 0.89, 0.95].map((x) => l(x, 1.05, x - 0.02 - b, 0.86, x + 0.015 + b, 0.68)), { color: "#c9e265", width: 0.016 * m.u, tooth: 1, taper: 0.8, seed: "blade" });
    L.contour(Array.from({ length: 8 }, (_, k) => o(0.2 + ((k * 0.29) % 0.65), 0.9 - k * 0.1 - m.phase * 0.03, 0.012 + (k % 3) * 0.009)), { color: "#eafff6", width: 0.006 * m.u });
    if (m.i === 0 || m.i === 2) fish(m, m.i ? 0.82 : 0.86, 0.84 + b, 0.13, -1, "#ff7f66", "#0b4c66");
  },
};

const garden: World = {
  floor: [0.82, 0.88, 0.76, 0.84],
  title: "Small Today", says: "Shrunk to the size of a bee, in a very tall garden", paper: "#fff3df", ink: "#1f4d2e", light: "#fff0b8", much: 0.12,
  behind(m) {
    const { c, l, o, p } = at(m), L = m.layer, b = bob(m);
    L.wash(all(m), { color: [["#ffc7a1", "#ffe0b5", "#ffa98f"], ["#ffd58a", "#ffe9b8", "#ffb978"], ["#f7b6c6", "#ffd9c9", "#e79ab5"], ["#ffcf7d", "#ffe7ad", "#ff9f7a"]][m.i] as Hex[], variation: 1, patches: 0.8, blooms: 2, seed: m.seed });
    const petal = (x: number, y: number, s: number, n: number, color: Hex, heart: Hex) => { const q = Array.from({ length: n }, (_, k) => { const a = (k / n) * Math.PI * 2 + b * 6; return ellipse(x * m.w + Math.cos(a) * s * 0.72 * m.u, y * m.h + Math.sin(a) * s * 0.72 * m.u, s * 0.5 * m.u, s * 0.27 * m.u, a); }); L.wash(q, { color: [color, "#fff3df"], variation: 0.7, seed: "petal" + x }).contour(q, { color: "#8b2d4f", width: 0.007 * m.u, breaks: 0.1 }).wash(o(x, y, s * 0.36), { color: heart, blooms: 1, seed: "heart" + x }); };
    if (m.i !== 3) L.stroke([l(0.14, 1.1, 0.17, 0.6, 0.13, 0.2), l(0.88, 1.1, 0.84, 0.7, 0.88, 0.36)], { color: "#3f7d3a", width: 0.045 * m.u, tooth: 0.3, pressure: 0.95, taper: 0.2 });
    if (m.i === 0) { petal(0.13, 0.2, 0.24, 9, "#ff7f8f", "#e5a020"); petal(0.88, 0.34, 0.16, 8, "#fff3df", "#f2b92e"); }
    if (m.i === 1) { petal(0.88, 0.2, 0.26, 10, "#8d7be0", "#ffd45c"); const q = c(0.02, 0.75 + b, 0.06, 0.52 + b, 0.19, 0.5 + b, 0.27, 0.66 + b, 0.22, 0.8 + b); L.wash(q, { color: ["#c9785a", "#e8a57f"], blooms: 1 }).contour([q, l(0.2, 0.7 + b, 0.13, 0.58 + b, 0.08, 0.68 + b, 0.14, 0.74 + b, 0.16, 0.66 + b)], { color: "#5a2a2a", width: 0.01 * m.u }).wash(c(0.0, 0.8 + b, 0.2, 0.77 + b, 0.3, 0.66 + b, 0.35, 0.68 + b, 0.31, 0.82 + b, 0.1, 0.86 + b), { color: "#f0d7a8" }).contour([l(0.32, 0.68 + b, 0.33, 0.57), l(0.345, 0.68 + b, 0.38, 0.58)], { color: "#5a2a2a", width: 0.008 * m.u }); }
    if (m.i === 2) { petal(0.1, 0.32, 0.2, 9, "#ffd45c", "#b5562f"); const x = 0.82, y = 0.27 + b * 2; L.wash([o(x - 0.03, y - 0.13, 0.12, 0.6, -0.9 + b * 12), o(x + 0.07, y - 0.13, 0.12, 0.6, -2.2 - b * 12)], { color: "#eaf6ff", opacity: 0.8, seed: "wing" }).wash(o(x, y, 0.15, 0.72), { color: ["#ffc93c", "#ffdd77"], seed: "bee" }).stroke([l(x - 0.02, y - 0.12, x - 0.035, y, x - 0.02, y + 0.12), l(x + 0.045, y - 0.12, x + 0.035, y, x + 0.045, y + 0.12)], { color: "#3a2a26", width: 0.032 * m.u, tooth: 0.3 }).contour(o(x, y, 0.15, 0.72), { color: "#3a2a26", width: 0.01 * m.u }).dabs([p(x - 0.08, y - 0.02)], { color: "#3a2a26", size: 0.022 * m.u }); }
    if (m.i === 3) petal(0.5, 0.5, 0.86, 13, "#ff6f83", "#f2a93a");
    sweep(m, 0.4, 0.3, 0.3, 5, "#fff3df"); sweep(m, 0.05, 0.9, 0.3, 5, "#ffe08a");
  },
  before(m) {
    const { c, l } = at(m), L = m.layer, b = bob(m, 2), leaf = (q: Shape, vein: Shape, k: number) => L.wash(q, { color: ["#4f8f3e", "#7fb04a", "#2f6a3a"], variation: 0.9, blooms: 1, seed: "leaf" + k }).contour(q, { color: "#1f4d2e", width: 0.011 * m.u }).stroke(vein, { color: "#d8ea8a", width: 0.013 * m.u, tooth: 1 });
    leaf(c(-0.1, 1.1, -0.05, 0.8, 0.14, 0.7 + b, 0.36, 0.84 + b, 0.3, 1.02), l(-0.05, 1, 0.12, 0.86, 0.33, 0.86 + b), 1); leaf(c(1.1, 1.1, 1.02, 0.78, 0.84, 0.74 - b, 0.62, 0.9 - b, 0.72, 1.1), l(1.03, 1, 0.86, 0.88, 0.65, 0.91 - b), 2);
    L.stroke(Array.from({ length: 9 }, (_, k) => { const x = 0.3 + k * 0.048; return l(x, 1.05, x + 0.01 + b, 0.95, x + (k % 2 ? 0.03 : -0.02), 0.87 + (k % 3) * 0.02); }), { color: "#2f6a3a", width: 0.018 * m.u, tooth: 0.6, taper: 0.9, seed: "grass" });
  },
};

const bus: World = {
  side: 0.05,
  title: "The Number 9 to Nowhere", says: "By the window of a bus that has left the road", paper: "#fff3df", ink: "#7a2340", light: "#ffe0d0", much: 0.12,
  behind(m) {
    const { c, l, o, p } = at(m), L = m.layer, b = bob(m), sky = [["#8fd0ee", "#c9ecf5", "#6fb8e0"], ["#ffb7a0", "#ffd9b8", "#f490a0"], ["#7d8fe0", "#b3b8f0", "#5a6cc8"], ["#1f2f6e", "#3a4a9a", "#54307a"]][m.i] as Hex[];
    L.wash(all(m), { color: sky, variation: 1, patches: 0.8, blooms: 2, seed: m.seed });
    const cloud = (x: number, y: number, s: number, k: number) => { const q = c(x - s, y + s * 0.3, x - s * 0.7, y - s * 0.2, x - s * 0.2, y - s * 0.5, x + s * 0.4, y - s * 0.35, x + s, y + s * 0.2, x + s * 0.3, y + s * 0.42); L.wash(q, { color: m.i === 3 ? ["#7f7fd0", "#a59be0"] : ["#ffffff", "#ffeede"], variation: 0.7, soft: 3, seed: "cloud" + k }).stroke(l(x - s * 0.7, y - s * 0.1, x - s * 0.1, y - s * 0.4, x + s * 0.5, y - s * 0.24), { color: m.i === 3 ? "#d8d0ff" : "#f3a7a0", width: 0.012 * m.u, tooth: 1 }); };
    const go = m.phase * 0.02; cloud(0.2 - go, 0.62, 0.2, 1); cloud(0.86 - go, 0.7, 0.24, 2); cloud(0.66 - go, 0.2, 0.13, 3);
    if (m.i === 1) for (const [x, y, s] of [[0.17, 0.28, 0.12], [0.84, 0.4, 0.09]] as const) { const Y = y + b, q = c(x - s, Y - s * 0.12, x - s * 0.3, Y - s * 0.3, x + s * 0.32, Y - s * 0.24, x + s * 0.62, Y - s * 0.85, x + s * 0.8, Y - s * 1.12, x + s * 1.02, Y - s * 1.0, x + s * 0.9, Y - s * 0.8, x + s * 0.72, Y - s * 0.1, x + s * 0.3, Y + s * 0.36, x - s * 0.4, Y + s * 0.3), up = [-1, 0.2, 0.8][m.phase]!, w = c(x - s * 0.3, Y - s * 0.1, x - s * 0.55, Y + s * up, x + s * 0.3, Y - s * 0.05); L.wash(q, { color: "#fff8ee" }).contour(q, { color: "#24477a", width: 0.009 * m.u }).wash(w, { color: "#dfe8f5" }).contour(w, { color: "#24477a", width: 0.009 * m.u }).wash(poly([p(x + s * 0.98, Y - s * 1.05), p(x + s * 1.3, Y - s * 0.9), p(x + s * 0.94, Y - s * 0.86)]), { color: "#f0803c" }).dabs([p(x + s * 0.86, Y - s * 0.99)], { color: "#24477a", size: 0.012 * m.u }); }
    if (m.i === 2) { const x = 0.82, y = 0.4 + b * 2, wall = poly([p(x - 0.09, y), p(x + 0.09, y), p(x + 0.08, y + 0.17), p(x - 0.08, y + 0.17)]), roof = poly([p(x - 0.12, y + 0.01), p(x, y - 0.12), p(x + 0.12, y + 0.01)]); L.wash([o(x - 0.05, y - 0.28, 0.09), o(x + 0.06, y - 0.3, 0.08)], { color: ["#ff8f7a", "#ffd45c"], variation: 1 }).contour([l(x - 0.05, y - 0.18, x, y - 0.12), l(x + 0.06, y - 0.2, x, y - 0.12), o(x - 0.05, y - 0.28, 0.09), o(x + 0.06, y - 0.3, 0.08)], { color: "#2a2f6e", width: 0.007 * m.u }).wash(wall, { color: "#fff0cf" }).wash(roof, { color: "#d8504a" }).contour([wall, roof], { color: "#2a2f6e", width: 0.01 * m.u }).wash(rect((x - 0.03) * m.w, (y + 0.05) * m.h, 0.06 * m.w, 0.07 * m.h), { color: "#ffc93c" }); }
    if (m.i === 3) { const r = makeRng("city"); for (let k = 0; k < 9; k++) { const x = k * 0.115 - 0.02, H = r.range(0.16, 0.36), q = rect(x * m.w, -10, 0.1 * m.w, H * m.h); L.wash(q, { color: (["#f08a7a", "#ffc07a", "#8a6fd0"] as Hex[])[k % 3]!, seed: "tower" + k }).contour(q, { color: "#141c4a", width: 0.008 * m.u }); L.dabs([0.3, 0.6, 0.8].map((v) => p(x + 0.05, H * v)), { color: "#fff0a8", size: 0.026 * m.u, tooth: 0.2 }); } }
    sweep(m, 0.36, 0.46, 0.34, 6, m.i === 3 ? "#8f86e0" : "#ffffff", -0.12);
  },
  before(m) {
    const { l, p } = at(m), L = m.layer, red: Hex[] = ["#d8504a", "#ee7a62", "#b83a48"], t = 0.055 * m.h, s = 0.06 * m.w;
    const bars = [rect(-10, -10, m.w + 20, t), rect(-10, -10, s, m.h + 20), rect(m.w - s + 10, -10, s, m.h + 20), rect(-10, 0.9 * m.h, m.w + 20, 0.13 * m.h)];
    L.wash(bars, { color: red, variation: 0.8, rough: 0.2, seed: "frame" }).contour([l(0.052, 0.05, 0.05, 0.5, 0.052, 0.9), l(0.952, 0.05, 0.95, 0.5, 0.952, 0.9), l(0.05, 0.9, 0.5, 0.895, 0.95, 0.9), l(0.05, 0.05, 0.5, 0.048, 0.95, 0.05)], { color: "#5a1630", width: 0.012 * m.u });
    L.stroke([l(0.08, 0.945, 0.5, 0.94, 0.92, 0.945)], { color: "#ffd9b8", width: 0.014 * m.u, tooth: 1 }); L.dabs([p(0.026, 0.12), p(0.026, 0.8), p(0.975, 0.12), p(0.975, 0.8)], { color: "#ffd45c", size: 0.024 * m.u });
    const x = 0.88 + bob(m, 2); L.stroke([l(0.88, 0.04, x, 0.2)], { color: "#5a1630", width: 0.012 * m.u }).contour(limb([p(x - 0.03, 0.29), p(x, 0.2), p(x + 0.03, 0.29), p(x - 0.03, 0.29)], 0.01 * m.u), { color: "#fff3df", width: 0.02 * m.u });
  },
};

export const worlds = { moon, deep, garden, bus } as const;
export type WorldName = keyof typeof worlds;
