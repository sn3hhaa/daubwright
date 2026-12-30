// One journey to the right, from a river at dawn to the sea at night. This file says what is where; main.js paints it.
// World: X runs along the way, p is nearness (0 at the horizon, 1 at the river bank, above 1 closer than that).
import { blob, clamp, curve, ellipse, lerp, limb, makeRng, mix, smoothstep, tint } from "./engine/index.js";
export const W = 1920, H = 1080, LEN = 26, FPS = 24;
const { sin, cos, PI, max, min, abs, floor } = Math, ez = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const key = (t, l) => { if (t <= l[0][0]) return l[0][1]; for (let i = 1; i < l.length; i++) if (t < l[i][0]) { const [a, u] = l[i - 1], [b, v] = l[i]; return u + (v - u) * ez((t - a) / (b - a)); } return l.at(-1)[1]; };
const keyC = (t, l) => { if (t <= l[0][0]) return l[0][1]; for (let i = 1; i < l.length; i++) if (t < l[i][0]) return mix(l[i - 1][1], l[i][1], ez((t - l[i - 1][0]) / (l[i][0] - l[i - 1][0]))); return l.at(-1)[1]; };
const win = (t, a, b, c, d) => ez((t - a) / (b - a)) * (1 - ez((t - c) / (d - c)));

// ---------- the way: how far along, how high the eye, where the horizon sits ----------
const speed = (t) => key(t, [[0, 520], [2, 600], [14.5, 600], [17, 330], [19.5, 360], [21.5, 470], [23.5, 380], [26, 60]]);
const TRAVEL = [0]; for (let i = 1; i <= (LEN + 6) * 60; i++) TRAVEL.push(TRAVEL[i - 1] + speed((i - 0.5) / 60) / 60);
export const X = (t) => { if (t < 0) return t * 520; const k = t * 60, i = min(TRAVEL.length - 2, floor(k)); return lerp(TRAVEL[i], TRAVEL[i + 1], k - i); };
export const eye = (t) => key(t, [[0, 400], [5, 470], [8, 600], [11, 520], [15.3, 540], [19.6, -300], [26, -330]]);
export const hor = (t) => key(t, [[0, 470], [5, 450], [8, 390], [12, 500], [15.5, 440], [19.6, 500], [23.5, 696]]);
const SEA = 760; // how far the sea lies below the river's land
const G = (t, x, p, Y = 0) => [W / 2 + (x - X(t)) * p, hor(t) + (eye(t) + Y) * p];
const wx = (t, sx, p) => X(t) + (sx - W / 2) / p; // the place on plane p that stands at screen sx at time t

// ---------- still pieces: each painted once, in px of its own plane, y 0 on that plane's ground ----------
export const PIECES = [];
const piece = (id, p, x, shapes, o = {}) => PIECES.push({ id, p, x, y: 0, shapes, show: () => 1, ...o });
/** The same thing in another light: one shape, two paintings, so that the hour can change while nothing moves. */
function twin(id, to, grade, show) { const q = PIECES.find((o) => o.id === id), old = q.show; PIECES.push({ ...q, id: to, of: id, near: 0, grade, show: (t) => old(t) * show(t) }); }
/** A line of land: from world a to b on plane p, up to h high, running down to nothing at its ends. */
function land(id, p, a, b, h, c, o = {}) {
  const r = makeRng(id), w = (b - a) * p, step = o.step ?? max(90, h * 0.9), n = max(5, Math.round(w / step)), taper = o.taper ?? 0.12, pts = [];
  const f = [r.range(0.7, 1.3), r.range(2, 3.4), r.range(4.5, 7)], q = [r() * 6, r() * 6, r() * 6];
  for (let i = 0; i <= n; i++) { const u = i / n, e = ez(u / taper) * ez((1 - u) / (o.taperR ?? taper)), k = 0.6 + 0.28 * sin(u * w / 900 * f[0] + q[0]) + 0.16 * sin(u * w / 900 * f[1] + q[1]) + 0.08 * sin(u * w / 900 * f[2] + q[2]) + r.range(-0.5, 0.5) * (o.rough ?? 0.04); pts.push([u * w, -h * max(0, k) * e + (1 - e) * (o.sink ?? 10), o.sharp && i % 2 ? 1 : 0]); }
  const deep = o.deep ?? 560; o.top = pts; piece(id, p, a, [{ id: "land", top: pts, sh: blob([...pts, [w, deep, 1], [0, deep, 1]]), c, role: o.role ?? "land" }, ...(o.more?.(pts, w, r) ?? [])], o); return pts;
}
/** A mountain with a lit and a shaded side that meet along a broken ridge. */
const peak = (r, x, h, w, c, lit) => { const L = [[x - w, 20, 1]], R = [], M = []; for (let i = 1; i < 6; i++) L.push([x - w * (1 - i / 6) ** 1.15 + r.range(-20, 20), -h * i / 6 * r.range(0.86, 1.06), 1]); L.push([x, -h, 1]); for (let i = 5; i > 0; i--) R.push([x + w * 1.15 * (1 - i / 6) ** 1.1 + r.range(-20, 20), -h * i / 6 * r.range(0.86, 1.06), 1]); for (let i = 1; i < 7; i++) M.push([x + w * (0.05 * i + (i % 2 ? 0.1 : -0.03)), -h * (1 - i / 7), 1]);
  return [{ id: "m" + Math.round(x), sh: blob([...L, ...R, [x + w * 1.15, 20, 1], [x + w * 1.15, 150, 1], [x - w, 150, 1]]), at: [x, h, w], c, role: "mountain" }, { id: "l" + Math.round(x), sh: blob([[x, -h, 1], ...R, [x + w * 1.15, 20, 1], ...M.slice().reverse()]), at: [x, h, w], c: lit, role: "lit" }]; };
const crown = (r, x, y, w, h) => blob(Array.from({ length: 9 }, (_, i) => { const a = i / 9 * PI * 2; return [x + cos(a) * w * r.range(0.82, 1.12), y + sin(a) * h * r.range(0.8, 1.15)]; }));
const fir = (r, x, y, h) => { const w = h * r.range(0.2, 0.28), l = [], q = []; for (let i = 0; i < 5; i++) { const k = i / 5; l.push([x - w * k * 0.7 - 2, y - h * (1 - k), 1], [x - w * (k + 0.2), y - h * (0.86 - k), 1]); q.push([x + w * k * 0.7 + 2, y - h * (1 - k), 1], [x + w * (k + 0.2), y - h * (0.86 - k), 1]); } return blob([...l, ...q.reverse()]); };
const stem = (x, y, l, lean, w) => limb([[x, y], [x + lean * 0.35, y - l * 0.55], [x + lean, y - l]], [w, w * 0.75, w * 0.2]);

// 1. a river at dawn, in mist
const till = (a, b) => (t) => 1 - ez((t - a) / (b - a));
const day = (t) => ez((t - 3.6) / 3.2);
land("far range", 0.1, -19000, X(9) + 9000, 170, ["#6fa3c8", "#86b6cf", "#5b8fbf"], { show: (t) => 1 - ez((t - 14.05) / 0.3), role: "far", deep: 260, taperR: 0.2 });
twin("far range", "far range dawn", (c) => tint(mix(c, "#b49ae0", 0.7), { c: 1.35 }), (t) => 1 - day(t));
land("hills", 0.27, -4600, wx(9.6, 1330, 0.27), 230, ["#9fbf5a", "#c0cc62", "#7fae62"], { role: "hill", deep: 260, step: 170, taper: 0.05, taperR: 0.24 });
twin("hills", "hills dawn", (c) => tint(mix(c, "#7f8fd0", 0.6), { c: 1.5 }), (t) => 1 - day(t));
land("far bank", 0.4, -2600, 3300, 40, ["#7d9c9c", "#8fac9f", "#6c8b93"], { deep: 44, sink: 48, more: (pts, w, r) => Array.from({ length: 22 }, (_, i) => { const x = w * (i + r.range(0.1, 0.9)) / 22 * 0.92, tall = r() < 0.4, h = r.range(70, 120) * (tall ? 1.7 : 1); return { id: "tree" + i, sh: tall ? crown(r, x, -h * 0.55, h * 0.16, h * 0.55) : crown(r, x, -h * 0.45, h * 0.62, h * 0.5), c: r.pick([["#4f8f7c", "#79b08a"], ["#5a8a9c", "#83b0a4"], ["#6a9a5c", "#a0b868"]]), role: "tree" }; }) });
land("near bank", 1.22, -1500, 2900, 70, ["#2f5a58", "#3f6f5c", "#24484f"], { taperR: 0.3 });
// 2. a valley of flowers in the wind
const from = (a, b, c = 99, d = 100) => (t) => win(t, a, b, c, d);
land("valley fields", 0.37, X(3.6), X(10.6), 110, ["#d8b83e", "#e9cc58", "#b9b64a"], { role: "hill", deep: 88, sink: 92, taper: 0.2, taperR: 0.3 });
const bloom = (n, cs, s) => (pts, w, r) => Array.from({ length: n }, (_, i) => { const x = r.range(0.13, 0.87) * w, y0 = pts[Math.round(x / w * (pts.length - 1))][1], y = y0 + 12 + r() ** 1.3 * 170, l = r.range(60, 210) * s, k = r.range(12, 34) * s; return { id: "bloom" + i, sh: blob([[x - l, y], [x - l * 0.3, y - k], [x + l * 0.6, y - k * 0.8], [x + l, y + 4], [x + l * 0.2, y + k * 0.7]]), c: r.pick(cs), role: "bloom" }; });
const RED = [["#e2324a", "#f0505a"], ["#f26a3c", "#f98a4e"], ["#c4235f", "#dd3f78"]], MIX = [...RED, ["#f7c23c", "#fbd968"], ["#7a4fc0", "#9a6fd6"]];
land("meadow 1", 0.64, X(4.6), X(10.2), 90, ["#5f9a4a", "#86b04c", "#468a5a"], { more: bloom(32, RED, 0.8), role: "meadow", sink: 460, taper: 0.3 });
land("meadow 2", 0.84, X(4.9), X(9.7), 80, ["#4b8a4e", "#6fa348", "#35785a"], { more: bloom(36, MIX, 1), role: "meadow", sink: 440, taper: 0.28 });
land("meadow 3", 1.12, X(4.6), X(10.4), 70, ["#357a50", "#558f45", "#256857"], { more: bloom(40, MIX, 1.2), role: "meadow", sink: 400, taper: 0.26 });
{ const r = makeRng("old tree"); piece("old tree", 0.8, wx(7.7, 1080, 0.8), [{ id: "trunk", sh: limb([[0, 30], [-14, -120], [20, -250], [70, -360]], [62, 44, 36, 14]), c: ["#5a3a3a", "#6f4a40"], role: "trunk" }, { id: "bough", sh: limb([[0, -190], [-70, -280], [-140, -330]], [32, 24, 10]), c: ["#5a3a3a", "#6f4a40"], role: "trunk" }, ...[[-150, -350, 130, 80], [30, -420, 170, 105], [170, -360, 130, 82], [70, -310, 150, 70]].map(([x, y, a, b], i) => ({ id: "crown" + i, sh: crown(r, x, y, a, b), c: [["#1f7a68", "#2f9478"], ["#38a07a", "#57b884"], ["#186a66", "#23806f"], ["#2a8a70", "#46a67c"]][i], role: "tree" }))], { sway: 0.012 }); }
// 3. a mountain lake, and rain crossing it
{ const r = makeRng("mountains"), a = X(10.5), S = ["#3f5f8f", "#4d6fa0", "#345080"], T = ["#5d86ad", "#79a0bd", "#4c78a4"];
  piece("great mountain", 0.12, wx(12.6, 1120, 0.12), [...peak(r, -720, 300, 460, S, T), ...peak(r, 640, 330, 520, S, T), ...peak(r, 0, 500, 620, ["#33508a", "#41619c", "#294476"], ["#6d97bd", "#8db4c9", "#5a86b2"]), ...[[14, -470, 60, 120], [70, -390, 90, 150], [-40, -400, 40, 90]].map(([x, y, w, h], i) => ({ id: "snow" + i, sh: blob([[x - w * 0.5, y, 1], [x + w * 0.2, y - 26, 1], [x + w, y + h * 0.7, 1], [x + w * 0.4, y + h * 0.4, 1], [x + w * 0.1, y + h, 1], [x - w * 0.2, y + h * 0.4, 1]]), c: i ? ["#e9f2ee", "#d3e4ea"] : ["#fff3d8", "#ffe6c4"], role: "snow" }))], { show: (t) => key(t, [[4.5, 0], [7.2, 0.6], [10.6, 1]]) * (1 - ez((t - 14.05) / 0.3)), y: 26, role: "mountain" });
  piece("near range", 0.21, wx(12.6, 700, 0.21), [...peak(r, -900, 290, 520, ["#27506e", "#336280", "#1f4260"], ["#3f7d8c", "#56939a"]), ...peak(r, -250, 190, 420, ["#27506e", "#336280"], ["#3f7d8c", "#56939a"]), ...peak(r, 860, 330, 620, ["#234a68", "#2f5c7a", "#1b3c58"], ["#3a7686", "#4f8c94"])], { show: (t) => key(t, [[5, 0], [7.4, 0.7], [10.4, 1]]) * (1 - ez((t - 14.05) / 0.3)), y: 14 }); }
land("fir shore", 0.32, X(9.2), X(15) + 1500, 34, ["#1d4a4c", "#2a5f58"], { show: (t) => 1 - ez((t - 14.05) / 0.3), taper: 0.16, sink: 34, deep: 30, more: (pts, w, r) => Array.from({ length: 60 }, (_, i) => ({ id: "fir" + i, sh: fir(r, w * (0.05 + 0.9 * (i + r()) / 60), r.range(-14, 2), r.range(40, 104)), c: r.pick([["#17413f", "#20524c"], ["#1f5358", "#2b676a"], ["#245a48", "#357055"]]), role: "tree" })) });
land("lake stones", 1.25, X(10.6), X(15.6), 60, ["#3d4a68", "#53607e", "#2c3a58"], { rough: 0.5, taper: 0.2 });
// 4. sunset cliffs: the river falls to the sea
const ROCK = [["#c2412f", "#d95a36", "#a93440"], ["#d8562f", "#ec7a3c", "#b83d3c"], ["#8f2c4a", "#a93a4c", "#742548"]];
export const FALL = { x: X(17.75), p: 0.7 };
function cliff(id, p, a, b, c, o = {}) { const r = makeRng(id), w = (b - a) * p, d = SEA * p + 30, top = Array.from({ length: 12 }, (_, i) => [w * i / 12, -16 * p - r.range(0, 34) * p * ez(i / 3), 0]), side = [[w, -30 * p, 1]]; for (let i = 1; i < 8; i++) side.push([w + 60 * p * i / 2 * r.range(0.3, 1.5), d * (i - (i % 2 ? 0.35 : 0)) / 8, 1]); side.push([w + 190 * p, d, 1]);
  const more = []; for (let i = 0, n = Math.round(w / (95 * p)); i < n; i++) { const x = w * (i + r.range(0.1, 0.9)) / n, k = r.range(24, 74) * p, y = r.range(10, 60) * p, l = d * r.range(0.4, 0.98); more.push({ id: "rib" + i, sh: blob([[x, y, 1], [x + k, y + 14, 1], [x + k * 1.5, y + l * 0.45, 1], [x + k * 1.1, y + l * 0.9, 1], [x + k * 0.1, y + l * 0.8, 1], [x + k * 0.3, y + l * 0.4, 1]]), c: r.pick([["#f59a4a", "#ffba62"], ["#ef7a45", "#f8964f"], ["#7a2650", "#8f3052"], ["#6a2450", "#5a1f4c"]]), role: "rib" }); }
  piece(id, p, a, [{ id: "land", sh: blob([[-430 * p, d, 1], [-300 * p, d * 0.5, 1], [-170 * p, d * 0.3, 1], [-70 * p, d * 0.07, 1], ...top, ...side]), c, role: "cliff" }, ...more, { id: "turf", sh: blob([...top, [w, -30 * p, 1], [w + 6, 4, 1], ...top.slice().reverse().map(([x, y], i) => [x, y + r.range(18, 40) * p, 0])]), c: ["#b7a23c", "#d8bd4c", "#8f8f46"], role: "turf" }], { fallback: 1, ...o }); }
cliff("cliff far", 0.34, X(14.6), X(19.6), ["#d98a6a", "#e8a274", "#c9707a"], { show: (t) => ez((t - 14.05) / 0.3) });
cliff("cliff middle", 0.5, X(14.2), X(19.1), ROCK[1], { show: (t) => ez((t - 13.6) / 0.7) });
cliff("cliff of the fall", 0.7, X(15.1), X(18.7), ROCK[0]);
cliff("cliff near", 1.02, X(14.9), X(16.75), ROCK[2]);
// 5. the sea, into the night
const stack = (id, p, x, w, h, c) => { const r = makeRng(id); piece(id, p, x, [{ id: "land", sh: blob([[-w, 20, 1], [-w * 0.8, -h * 0.5, 1], [-w * 0.5, -h * r.range(0.8, 0.95), 1], [w * 0.1, -h, 1], [w * 0.5, -h * 0.7, 1], [w * 0.62, -h * 0.3, 1], [w, 20, 1]]), c, role: "stack" }, { id: "lit", sh: blob([[-w, 14, 1], [-w * 0.8, -h * 0.5, 1], [-w * 0.5, -h * 0.84, 1], [-w * 0.3, -h * 0.5, 1], [-w * 0.45, 14, 1]]), c: [mix(c[0], "#f08a5a", 0.4), mix(c[0], "#f08a5a", 0.25)], role: "rib" }], { sea: true }); };
stack("stack far", 0.3, wx(20.6, 1380, 0.3), 90, 190, ["#5c3a6c", "#6d4578"]); stack("stack", 0.46, wx(20.9, 1020, 0.46), 120, 300, ["#43305f", "#54396e"]); stack("low rock", 1.15, wx(22.2, 960, 1.15), 330, 110, ["#1d2a4c", "#28375c"]);

const late = (t) => ez((t - 19.6) / 2.8), blue = (c) => tint(mix(c, "#22347c", 0.7), { c: 1.25 });
for (const id of ["cliff far", "cliff middle", "cliff of the fall", "stack far", "stack", "low rock"]) twin(id, id + " night", blue, late);

// near things that pass quickly: reeds, a willow, flowers, pines, grass on the edge
const near = (id, p, t, sx, make, o = {}) => piece(id, p, wx(t, sx, p), make(makeRng(id)), { sway: 0.05, near: 1, ...o });
const reeds = (n, spread, l, cs, heads) => (r) => Array.from({ length: n }, (_, i) => { const x = r.range(-1, 1) * spread, h = l * r.range(0.55, 1.1), lean = r.range(0.02, 0.34) * h; return [{ id: "r" + i, sh: stem(x, 60, h, lean, r.range(12, 24)), c: r.pick(cs), role: "blade" }, ...(heads && i % 3 === 0 ? [{ id: "h" + i, sh: limb([[x + lean * 0.96, 60 - h * 1.02], [x + lean * 1.12, 60 - h * 1.2]], [20, 15]), c: heads, role: "blade" }] : [])]; }).flat();
const flowers = (n, spread, l) => (r) => [...reeds(n * 2, spread, l * 0.8, [["#1f6a4c", "#2f8052"], ["#2a7a48", "#4a9350"]])(r), ...Array.from({ length: n }, (_, i) => { const x = r.range(-1, 1) * spread, h = l * r.range(0.6, 1.1), lean = r.range(0.1, 0.4) * h, c = r.pick(MIX), k = r.range(30, 52); return [{ id: "s" + i, sh: stem(x, 60, h, lean, 11), c: ["#2a7a48", "#3a8a4a"], role: "blade" }, { id: "f" + i, sh: blob([[x + lean - k, 56 - h], [x + lean - k * 0.5, 50 - h - k * 0.9], [x + lean + k * 0.3, 50 - h - k], [x + lean + k, 58 - h - k * 0.2], [x + lean + k * 0.4, 58 - h + k * 0.45], [x + lean - k * 0.5, 60 - h + k * 0.35]]), c, role: "flower" }, { id: "c" + i, sh: ellipse(x + lean, 52 - h - k * 0.15, k * 0.26, k * 0.22), c: ["#3a1838", "#4a2040"], role: "flower" }]; }).flat()];
const DAWN = [["#1f4a4e", "#2c5f58"], ["#28545f", "#38706a"], ["#3a6a50", "#548460"]];
[[0.2, 260, 1.6], [1.7, 900, 2.0], [3.0, 900, 1.5], [4.1, 900, 1.9]].forEach(([t, sx, p], i) => near("reeds " + i, p, t, sx, reeds(17, 210, 330 + 60 * (i % 2), DAWN, ["#6a3f4a", "#7d4c50"])));
[[5.0, 1.7], [5.75, 2.2], [6.5, 1.6], [7.15, 2.0], [8.3, 1.7], [8.95, 2.3], [9.6, 1.6]].forEach(([t, p], i) => near("flowers " + i, p, t, 960, flowers(9, 230, 290 + 70 * (i % 3))));
near("willow", 1.7, 2.35, 960, (r) => [{ id: "bough", sh: limb([[-1000, -1290], [-620, -1090], [-260, -1050], [120, -900], [400, -790], [640, -740]], [54, 44, 36, 26, 15, 6]), c: ["#2c3f4c", "#3a5058"], role: "trunk" }, ...Array.from({ length: 34 }, (_, i) => { const u = (i + r.range(-0.6, 0.6)) / 34, x = -640 + u * 1250, y = -1085 + 345 * max(0, u) ** 0.95, l = r.range(130, 420) * (0.6 + 0.55 * abs(sin(i * 0.55))); return { id: "w" + i, sh: limb([[x, y], [x + 26, y + l * 0.5], [x + 10 + r.range(0, 50), y + l]], [22, 20, 4]), c: r.pick([["#5f8f74", "#79a884"], ["#3f7468", "#548a76"], ["#8fb58a", "#a9c79a"]]), role: "blade" }; })], { hang: 1, sway: 0.02 });
const pine = (h) => (r) => [{ id: "trunk", sh: limb([[0, 80], [10, -h * 0.5], [-6, -h]], [64, 44, 20]), c: ["#2b2f45", "#3a3d52"], role: "trunk" }, ...Array.from({ length: 15 }, (_, i) => { const y = -h * (0.16 + i * 0.056), s = i % 2 ? 1 : -1, l = r.range(150, 300) * (1.15 - i / 22); return { id: "b" + i, sh: blob([[0, y - 16], [s * l * 0.5, y - 26], [s * l, y + 34], [s * l * 0.6, y + 44], [s * l * 0.25, y + 34], [0, y + 24]]), c: r.pick([["#123a42", "#1c4c50"], ["#1b4f4a", "#286258"], ["#0f3140", "#18424c"]]), role: "tree" }; })];
near("pine 1", 1.65, 10.9, 960, pine(1150), { sway: 0.008 }); near("pine 2", 1.4, 14.2, 960, pine(980), { sway: 0.008 });
[[15.7, 1.6], [16.3, 1.35]].forEach(([t, p], i) => near("edge grass " + i, p, t, 960, reeds(20, 240, 260, [["#5a2448", "#6f2c4c"], ["#8f3a40", "#a94a3e"], ["#b8763a", "#cf9244"]])));
PIECES.forEach((q) => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const s of q.shapes) for (const [x, y] of s.sh.pts) { a = min(a, x); b = max(b, x); c = min(c, y); d = max(d, y); } q.box = [a, c, b - a, d - c]; });
const byId = Object.fromEntries(PIECES.map((q) => [q.id, q]));

// ---------- skies: colours from the top down; the light sits at [x, height above the horizon, radius] ----------
export const TRAIL = 1330; // where the light stands over the water, first the sun, then the stars
export const SKIES = [
  { id: "dawn", at: [-2, -1, 3.8, 6.2], c: [["#8f7cc4", "#a58bcb", "#7f86c6"], ["#b99ad0", "#9fb0b8", "#cfa6cf"], ["#a9cba4", "#c4d8a6", "#e8b8b8"], ["#f7e29a", "#fbd0a0", "#e6e8a8"], ["#ffdf9a", "#fbb59a", "#fff0b8"]], sun: [1290, 96, 62, "#fffbe0", "#ffe07a"] },
  { id: "morning", at: [3.8, 6.2, 9.2, 11.2], c: [["#1f93b8", "#3aa9c0", "#2f7fb4"], ["#4fb8c4", "#7fd0c8", "#3fa0c0"], ["#94d8c8", "#bfe6cc", "#7cc4d0"], ["#d8ecc4", "#fdf0b8", "#b4e0cf"], ["#fff0b0", "#ffdca0", "#e4f0c4"]], sun: null },
  { id: "storm", at: [9.2, 11.2, 13.6, 14.6], c: [["#2a3568", "#3f3a70", "#24446e"], ["#3a5480", "#4f4f84", "#2f6480"], ["#56809a", "#6f7aa0", "#4a8c94"], ["#8fb0a4", "#b9bc8c", "#7fa0ac"], ["#d8c98c", "#a8c0a4", "#e6b878"]], sun: null },
  { id: "sunset", at: [13.9, 14.6, 19.2, 21.8], c: [["#1f7f8f", "#3a9a94", "#5a5a9c"], ["#7fb894", "#4fa09c", "#b9b478"], ["#e8c468", "#f4a85a", "#b8c07c"], ["#ff9a4a", "#ffb84e", "#f4705a"], ["#ff7a50", "#ffcf6a", "#f04e62"]], sun: [TRAIL, 40, 84, "#fffbd8", "#ffd95a"] },
  { id: "night", at: [19.2, 22.4, 98, 99], c: [["#141a50", "#1c2a68", "#2a1c5c"], ["#1c3478", "#2c2c78", "#173f7c"], ["#24508c", "#3a3f90", "#1f6690"], ["#2f7a9c", "#3f6aa4", "#2a8c98"], ["#5ab0a8", "#4a8fb4", "#8ac4a0"]], sun: null },
];
export const skyShow = (s, t) => { const i = SKIES.indexOf(s), [a, b] = s.at; return i === 0 ? (t < 6.2 ? 1 : 0) : t < a ? 0 : (SKIES[i + 1] && t > SKIES[i + 1].at[1] ? 0 : ez((t - a) / (b - a))); };
export const BAND = (u) => [TRAIL - 60 - u * 1250, 20 + u ** 0.86 * 830]; // the milky way, u from the horizon up: x, height above the horizon
export const STARS = (() => { const r = makeRng("stars"), l = []; for (let i = 0; i < 620; i++) { const v = r.range(-1, 1); let x, y; if (i % 5 < 3) { const u = r(), [a, b] = BAND(u), d = v * abs(v) * (60 + 190 * u); x = a + d * 0.55; y = b + d * 0.8; } else { x = r.range(-60, W + 60); y = 40 + r() * 760; } l.push([x, y, r() ** 4 * 13 + 2.6, r() < 0.16 ? "#ffd08a" : r() < 0.22 ? "#9af0e4" : r() < 0.1 ? "#ffb0c4" : "#fff9e2", r() * 6]); } return l; })();
export const CLOUDS = [[1.2, 1500, 0.05, -300, 1.0], [4.6, 500, 0.06, -250, 1.3], [7.4, 1500, 0.07, -262, 1.5], [10.4, 1500, 0.09, -330, 2.3], [11.6, 640, 0.1, -370, 2.6], [12.8, 1500, 0.09, -340, 2.5], [16.6, 640, 0.06, -235, 1.5], [18.6, 1560, 0.05, -190, 1.2]].map(([tc, sx, p, y, k], i) => ({ id: "cloud " + i, tc, sx, p, y, k, seed: i }));

// ---------- water: level bands of paint, each at its own distance, so that near strokes pass faster than far ones ----------
const POOL = [[0, ["#efbfc6", "#cfaedd", "#fbe3a8", "#a8c4ac", "#9a92d0"]], [4.6, ["#a3d2cc", "#cfe4c4", "#74b4c8", "#f6e2ac", "#8f9fd4"]], [6, ["#2a9fb8", "#54c2bc", "#1c7fa8", "#a4e2c4", "#e8bf52"]], [10.5, ["#2a7c88", "#4c9f96", "#22587c", "#c8894c", "#8ac8b4"]], [13, ["#357884", "#27547a", "#6aa89e", "#b87a4a", "#a0c4b4"]], [15, ["#58a898", "#eab054", "#35868f", "#f8d070", "#c8704c"]], [17, ["#f4a452", "#ffd884", "#d86a58", "#4f9a9a", "#fff2ac"]]];
export const poolAt = (t) => { for (let i = 1; i < POOL.length; i++) if (t < POOL[i][0]) { const k = clamp((t - POOL[i - 1][0]) / (POOL[i][0] - POOL[i - 1][0])); return POOL[i - 1][1].map((c, j) => mix(c, POOL[i][1][j], k)); } return POOL.at(-1)[1]; };
export const when = (x) => { if (x < 0) return x / 520; let a = 0, b = TRAVEL.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (TRAVEL[m] < x) a = m; else b = m; } return a / 60; };
const EDGE = [0.33, 0.4, 0.48, 0.57, 0.68, 0.82, 0.98, 1.16, 1.42], REACH = [14.9, 15.3, 15.9, 17.95, 17.6, 15.5, 15.5, 15.5];
export const RIVER = REACH.map((e, i) => { const p = EDGE[i], a = -1000 / p - 150, b = X(e); return { id: "river " + i, p, x: a, w: (b - a) * p, h: (EDGE[i + 1] - p) * 600 }; });
const DEEP = [0.0, 0.035, 0.07, 0.12, 0.19, 0.29, 0.43, 0.62, 0.88, 1.24, 1.8];
export const SWELL = DEEP.slice(0, -1).map((p, i) => ({ id: "sea " + i, i, p: max(0.012, p), y0: p, w: 3300, h: (DEEP[i + 1] - p) * 720 }));

// Each moving stroke has dice of its own and always keeps its place in the list, even while it cannot be seen: otherwise one stroke that goes out would change all the others.
const dice = (name, n) => Array.from({ length: n }, (_, i) => { const r = makeRng(name + i); return Array.from({ length: 8 }, () => r()); }), between = (u, a, b) => a + (b - a) * u, GONE = limb([[900, 20], [900.5, 20], [901, 20]], [0.05, 0.05, 0.05]);
const TRAILS = dice("trail", 560), RIPPLES = dice("river", 260), DROPS = dice("fall", 120);
// ---------- the moving parts, frame by frame, far to near ----------
export function frame(t) {
  const ops = [], h0 = hor(t), e = eye(t), x0 = X(t), sea = e + SEA;
  const fill = (id, sh, c, o = {}) => ops.push({ type: "fill", id, sh, c: [c].flat(), ...o }), line = (id, sh, c, w, o = {}) => ops.push({ type: "line", id, sh, c, w, ...o }), dots = (id, pts, c, o = {}) => ops.push({ type: "dots", id, pts, c, ...o });
  const show = (id, x, y, o = 1, more = {}) => { if (o > 0.015) ops.push({ type: "sprite", id, x, y, o: min(1, o), rot: 0, sx: 1, sy: 1, ...more }); };
  for (const s of SKIES) show("sky " + s.id, 0, h0, skyShow(s, t));
  const night = ez((t - 20.4) / 2.4); if (night > 0.02) { const l = [[], [], []]; STARS.forEach(([x, y, r, , f], i) => { if (r > 6.4) l[i % 3].push([x, h0 - y, r * (0.72 + 0.4 * sin(t * (1.2 + f * 0.25) + f))]); }); ["#fffbe6", "#ffd79a", "#b4f4ea"].forEach((c, i) => dots("twinkle" + i, l[i], c, { o: night })); }
  for (const c of CLOUDS) show(c.id, c.sx + (t - c.tc) * 24 - (x0 - X(c.tc)) * c.p, h0 + c.y, win(t, c.tc - 3.6, c.tc - 2, c.tc + 2.4, c.tc + 4));
  const put = (id) => { const q = byId[id], o = q.show(t); if (o < 0.02) return; const [x, y] = G(t, q.x, q.p, q.sea ? SEA : 0), b = q.box; if (x + b[0] + b[2] < -120 || x + b[0] > W + 120) return; const wind = q.sway ? q.sway * (sin(t * 2.1 - x * 0.004) + 0.5 * sin(t * 5.3 + q.x)) * key(t, [[0, 0.35], [4.5, 0.6], [6, 1.5], [12, 1.7], [16, 0.9]]) + q.sway * key(t, [[4, 0], [6, 0.8], [11, 1.3], [15, 0.5]]) : 0; show(id, x, y + q.y, o, { rot: q.hang ? wind * 0.6 : wind }); };

  put("great mountain"); put("far range"); put("far range dawn");
  { const g = (t - 10.4) / 3.2; if (g > 0 && g < 1) show("beam", lerp(560, 1500, g), h0, 0.85 * sin(g * PI), { light: true }); }
  put("near range"); put("hills"); put("hills dawn");
  // the sea, once the land runs out: it rolls, and the light lies on it in one trail
  if (t > 14.05) { const o = ez((t - 14.05) / 0.3), nt = ez((t - 19.4) / 3);
    for (const b of SWELL) { const y = h0 + sea * b.y0 + (b.i ? sin(t * 1.25 - b.i * 1.1) * (2 + 15 * b.p) : 0), sway = sin(t * 0.8 + b.i * 0.7) * 26 * b.p, px = ((x0 - X(14)) * b.p - sway) % b.w, sy = max(0.35, sea / 720) * (1 + 0.1 * sin(t * 1.25 - b.i * 1.1 + 1)); for (let x = -px - (px < 0 ? b.w : 0); x < W + 60; x += b.w) { show(b.id, x, y, nt < 0.99 ? o : 0, { sy }); show(b.id + " night", x, y, o * nt, { sy }); } }
    const rows = [[], [], [], []]; for (let i = 0; i < 560; i++) { const u = TRAILS[i], free = i >= 400, row = rows[free ? 2 + i % 2 : i % 5 < 2 ? 0 : i % 5 < 4 ? 1 : 2], p = 0.008 + u[0] ** 2.1 * (free ? 0.9 : 1.2), wide = 20 + p * lerp(330, 400, nt), span = free ? 2700 : wide * 2.4, sx = ((((u[1] * 5400 - (x0 - X(14)) * p * 0.6 + sin(t * 0.8 + p * 6) * 26 * p) % span) + span) % span) + (free ? -350 : TRAIL - span / 2), y = h0 + sea * p + sin(t * 1.25 - p * 9) * (2 + 13 * p), off = abs(sx - TRAIL) / wide, roll = 0.5 + 0.5 * sin(t * 1.9 - p * 22 + (sx - TRAIL) * 0.005 + (i % 7) * 0.4), fade = clamp((sx + 340) / 200) * clamp((2330 - sx) / 200), k = free ? 0.7 * nt * max(0, roll - 0.35) * fade : clamp(1 - off * off) * (0.4 + 0.6 * roll); if (k < 0.02 || y > H + 20) { row.push(GONE); continue; } const l = (20 + 150 * p) * (0.4 + 0.6 * k) * between(u[2], 0.6, 1.3), w = (2.8 + 24 * p) * k; row.push(limb([[sx - l, y + 2], [sx, y - w * 0.3], [sx + l, y + 1]], [w * 0.15, w, w * 0.15])); }
    [[[19, "#fff2b0"], [22.5, "#fdf6d0"]], [[19, "#ffd060"], [22.5, "#bff4e4"]], [[19, "#ff9a5a"], [22.5, "#6fd8d0"]], [[19, "#ffb878"], [22.5, "#8fb4f0"]]].forEach((c, i) => rows[i].length && fill("trail" + i, rows[i], keyC(t, c), { o: o * 0.95, role: "stroke" })); }
  put("cliff far"); put("cliff far night"); put("fir shore");
  const band = (i) => { const b = RIVER[i]; if (e < 12) return; const [x, y] = G(t, b.x, b.p); for (let j = 0; j * 3000 < b.w; j++) if (x + j * 3000 < W + 160 && x + min(b.w, j * 3000 + 3000) > -160) show(b.id + "/" + j, x + j * 3000 + sin(t * 0.7 + i) * 7 * b.p, y + (i > 0 ? sin(t * 1.4 + i * 1.3) * 2.4 * b.p : 0), 1, { sy: e / 600 }); };
  [0, 1, 2].forEach(band); put("valley fields"); put("far bank"); put("cliff middle"); put("cliff middle night"); [3, 4, 5, 6, 7].forEach(band);
  // light that runs on the river and the lake
  if (e > 40 && t < 18.4) { const rows = [[], [], []], ring = [], wet = win(t, 10.8, 11.8, 14.2, 15.2), shore = (x) => key(x, [[X(3.4), 0.5], [X(9.6), 0.54], [X(11), 0.36], [X(14.6), 0.36], [X(15.8), 0.58]]);
    for (let i = 0; i < 260; i++) { const u = RIPPLES[i], p = 0.35 + u[0] * 0.85, span = W / p + 900, flow = 70 * t * between(u[1], 0.6, 1.2), xx = x0 - span / 2 + ((((u[2] * 9 * span + flow - x0) % span) + span) % span), [sx, y] = G(t, xx, p); if (i % 2) ring.push([sx, y, p, i, p >= shore(xx) && xx < X(15.2) ? 1 : 0]); const here = clamp((p - shore(xx)) / 0.02) * clamp((X(p > 0.7 ? 15.4 : 17.8) - xx) / 120); const edge = min(1, (sx + 450 * p) / 200, (W + 450 * p - sx) / 200), roll = 0.5 + 0.5 * sin(t * 2.3 + i * 1.7 - xx * 0.004), l = between(u[3], 40, 170) * p * (0.5 + 0.5 * roll), q = between(u[4], 5, 14) * p * roll * clamp(edge) * here; rows[i % 3].push(q < 0.3 ? GONE : limb([[sx - l, y + 1], [sx, y - q * 0.3], [sx + l, y + 1]], [q * 0.2, q, q * 0.2])); }
    const c = poolAt(t); [mix(c[2], "#ffffff", 0.35), mix(c[3], "#ffffff", 0.25), keyC(t, [[0, "#fff3c8"], [6, "#fffbe0"], [11, "#c4e8dc"], [14, "#e0eee0"], [15, "#ffe6a0"]])].forEach((q, i) => rows[i].length && fill("ripple" + i, rows[i], q, { o: 0.8, role: "stroke" }));
    if (wet > 0.05) for (const n of [0, 1, 2]) { const l = ring.filter((q) => q[3] % 3 === n && q[4]).map(([x, y, p, i]) => { const k = (t * 1.5 + i * 0.37) % 1; return ellipse(x, y, (6 + 36 * k) * p, (2 + 10 * k) * p); }); if (l.length) line("ring" + n, l, "#e2f2ea", 3.4, { o: wet * 0.55 }); } }
  // the rain wall: slanting paint that hides the mountains and lets the gold through
  { const v = win(t, 12.9, 14.0, 14.35, 16.1), go = (t - 14) * 210 + ez((t - 14.2) / 1.9) * 1500; show("rain wall", go * 0.9 + 1000, h0, min(1, v * 1.25)); show("rain wall far", go * 0.55 + 1250, h0, v * 0.8); show("gold", lerp(-250, 1500, (t - 13.2) / 2.4), h0, win(t, 13.2, 14.1, 14.7, 16.2)); }
  put("meadow 1"); put("old tree"); put("meadow 2");
  put("cliff of the fall"); put("cliff of the fall night");
  { const [fx, y0] = G(t, FALL.x, FALL.p), y1 = h0 + sea * FALL.p; if (fx > -300 && fx < W + 300 && t > 14) { const w = 92, c = keyC(t, [[16, "#ffe9b0"], [19, "#ffc8a4"], [21, "#a99ae0"]]), rows = [[], [], [], []];
      for (let i = 0; i < 120; i++) { const v = DROPS[i], u = between(v[0], -0.8, 0.8), k = ((t * between(v[1], 0.42, 0.6) + v[2]) % 1) * 1.3 - 0.3, l = between(v[3], 0.12, 0.3), a = clamp(k), b = clamp(k + l); if (b - a < 0.01) { rows[i % 4].push(GONE); continue; } const s = (q) => w * (0.92 + q * q * 0.42), P = (q) => [fx + u * s(q) + sin(q * 9 + i) * 3, lerp(y0 - 10, y1 + 4, q)], m = between(v[4], 9, 24); rows[i % 4].push(limb([P(a), P((a + b) / 2), P(b)], [m * 0.5, m, m * 0.4])); }
      fill("fall", blob([[fx - w * 0.8, y0 - 14, 1], [fx + w * 0.8, y0 - 14, 1], [fx + w * 0.86, lerp(y0, y1, 0.5)], [fx + w * 1.2, y1 + 6, 1], [fx - w * 1.15, y1 + 6, 1], [fx - w * 0.82, lerp(y0, y1, 0.5)]]), [mix(c, "#4f98a8", 0.55), mix(c, "#6fb0b0", 0.4)], { role: "fall" });
      [mix(c, "#3f8aa0", 0.6), c, mix(c, "#8a6ac0", 0.35), "#fffbe8"].forEach((q, i) => rows[i].length && fill("falling" + i, rows[i], q, { role: "stroke", o: 0.9 }));
      for (let i = 0; i < 7; i++) { const k = (t * 0.3 + i / 7) % 1; show("spray", fx + (i - 3) * 44 + k * 46, y1 - 6 - k * 120, 0.75 * sin(k * PI), { sx: 0.5 + k * 0.6, sy: 0.5 + k * 0.6 }); } } }
  ["stack far", "stack far night", "stack", "stack night"].forEach(put);
  if (t > 6.2 && t < 11.4) show("cloud shadow", lerp(-900, 2700, (t - 6.2) / 4.6), h0 + 340, 0.5 * win(t, 6.2, 7, 10.6, 11.4));
  ["near bank", "meadow 3", "lake stones", "cliff near"].forEach(put);
  const m = 1 - ez((t - 3.2) / 3); if (m > 0.02) [[0.3, 0.75, 0], [0.42, 0.95, 700], [0.55, 0.85, 1500], [0.8, 0.7, 400], [1.1, 0.55, 1300]].forEach(([p, o, s], i) => [0, 1].forEach((j) => { const span = 3600, x = ((s + j * 1800 - x0 * p + t * 30 + span * 9) % span) - 840; show("mist " + (i + j) % 3, x, h0 + e * p - 20 - 70 * (1 - m), o * m * clamp((x + 840) / 120) * clamp((2760 - x) / 120), { sx: 1, sy: 0.6 + p * 0.6 }); }));
  const rain = win(t, 10.6, 11.6, 14.4, 15.6); if (rain > 0.02) { [0, 1, 2, 3].forEach((i) => show("curtain " + (i % 2), lerp(-900, 2500, (t - 10.4 - i * 0.55) / 3.4), h0, 0.75 * rain));
    const r = makeRng("rain"), l = [[], [], []]; for (let i = 0; i < 190; i++) { const z = r.range(0.4, 1.5), k = (r() + t * r.range(1.5, 2.1)) % 1, x = r.range(-100, W + 400) - k * 230 * z, y = -120 + k * (H + 240), n = 80 * z; l[z > 1.1 ? 2 : i % 2].push(curve([[x, y], [x - n * 0.2, y + n]])); } line("rain0", l[0], "#e3f0ec", 4, { o: rain * 0.6, role: "rain" }); line("rain1", l[1], keyC(t, [[13.4, "#9fc0c8"], [14.4, "#ffd98a"]]), 6, { o: rain * 0.55, role: "rain" }); line("rain2", l[2], keyC(t, [[13.4, "#c8e0dc"], [14.4, "#fff0b8"]]), 9, { o: rain * 0.5, role: "rain" }); }
  const pw = win(t, 5, 6, 9.6, 11); if (pw > 0.05) { const r = makeRng("petals"); [0, 1, 2].forEach((c) => { const l = []; for (let i = 0; i < 18; i++) { const p = r.range(0.7, 1.8), sx = (((r() * 2600 + t * 330 * r.range(0.7, 1.2) - x0 * p * 0.35) % 2600) + 2600) % 2600 - 300, y = h0 + r.range(-60, 480) + sin(t * 3 + i * 2) * 40, a = t * 4 + i, q = 11 * p; l.push(limb([[sx - q * cos(a), y - q * 0.7 * sin(a)], [sx, y + 2], [sx + q * cos(a), y + q * 0.7 * sin(a)]], [q * 0.4, q, q * 0.3])); } fill("petals" + c, l, ["#ee3f55", "#fbd050", "#f79ab8"][c], { o: pw, role: "stroke" }); }); }
  const bird = win(t, 15.6, 16.6, 20.2, 21.6); if (bird > 0.03) { const r = makeRng("birds"), l = []; for (let i = 0; i < 9; i++) { const s = 1 - i * 0.05, x = 560 + (t - 15.6) * 175 - i * 44 * (i % 2 ? 1 : 0.9), y = h0 - 170 - (t - 15.6) * 14 + (i % 2 ? i * 13 : -i * 9) + sin(t * 1.3 + i) * 8, f = sin(t * 8 + i * 1.3) * 11, w = 21 * s; l.push(curve([[x - w, y - f], [x - w * 0.4, y - 5 - f * 0.2], [x, y + 3], [x + w * 0.4, y - 5 - f * 0.2], [x + w, y - f]])); } line("birds", l, "#5a2448", 6, { o: bird, role: "bird" }); }
  for (const q of PIECES) if (q.near) put(q.id);
  return ops;
}
