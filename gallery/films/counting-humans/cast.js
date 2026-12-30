// Who they are and what they wear. Each is painted once, standing, and that painting is bent.
import { blob, brush, curve, drawn, ellipse, limb, mix, union } from "./shared.js";
import { puppet, skeleton } from "./engine/index.js";
import { figure } from "./motion.js";

const REST = figure({ lean: 0, head: 0, la: [0.5, 0], ra: [-0.5, 0], ll: [0.16, 0], rl: [-0.16, 0] }, 0, 0), BOX = 540, C = BOX / 2;
const at = (p) => [p[0] - REST.hip[0] + C, p[1] - REST.hip[1] + C], J = Object.fromEntries(Object.entries(REST).filter(([, v]) => Array.isArray(v)).map(([n, p]) => [n, Array.isArray(p[0]) ? p.map(at) : at(p)]));
const dark = (c, k = 0.55) => mix(Array.isArray(c) ? c[0] : c, "#2c1236", k);
/** Thick paint in one shape: a pooled coat, strokes along it, light from the lamp on the left, its own darker line. */
export const thick = (s, shape, colors, { seed, angle = 1.4, n = 12, len = [26, 64], wid = [7, 16], line, lit = true, width = 4 } = {}) => {
  s.wash(shape, { color: colors, patches: 0.4, pooling: 0.6, mottle: 0.5, variation: 1, family: 0.05, rough: 0.4, wobble: 1.6, seed: seed + "coat" });
  brush(s, shape, [mix(colors[0], "#fff3d2", 0.35), mix(colors[0], "#2c1236", 0.22), colors.at(-1)], { seed: seed + "strokes", n, len, wid, angle, jitter: 0.25, dry: 0.35, taper: true, opacity: lit ? 0.8 : 0.5 });
  if (line !== false) drawn(s, shape, line ?? dark(colors), { width, breaks: 0.28, slip: 2, wobble: 1.4, tooth: 0.6, overshoot: 8, seed: seed + "line" });
};
const SK = { a: ["#eab796", "#e0a582", "#f3c9aa"], b: ["#9a6244", "#87523a", "#b07552"], c: ["#c98d66", "#b97b56", "#dba37d"], d: ["#6f4433", "#5f392b", "#855542"] };
const red = ["#c8402f", "#b23329", "#dc5a40"], white = ["#f7efe2", "#ece1d6", "#fffaf0"], ink = ["#2f3350", "#262a44", "#434968"];
export const WEAR = {
  suit: { top: ["#3d568f", "#334a80", "#5570a8"], legs: ["#3d568f", "#334a80", "#4d669c"], shoe: ["#3a2430", "#2c1a26"], skin: SK.a, hair: ["#5b3527", "#6d4230"] },
  bride: { top: white, legs: white, shoe: white, skin: SK.c, hair: ["#4a2a25", "#5d382e"], skirt: white, long: 1 },
  keeper: { top: ["#f0a723", "#e39216", "#f9c04c"], legs: ["#f7efe2", "#e9dccb"], shorts: ["#2e3f3a", "#24332f"], shoe: ["#2c2430", "#1f1924"], skin: SK.d, hair: ["#241a20", "#33262b"], hand: ["#f7efe2", "#d9d2de"] },
  mover: { top: ["#f3dfb4", "#e6cd98", "#fbeecb"], legs: ["#2f8078", "#266c66", "#469a90"], bib: ["#2f8078", "#266c66", "#469a90"], shoe: ["#8a4a2c", "#733b23"], skin: SK.a, hair: ["#b9542b", "#a14522"] },
  neat: { top: ["#d8b04a", "#c79d38", "#e9c86e"], legs: ["#5a4a52", "#4b3d46"], coat: ["#d8b04a", "#c79d38", "#e9c86e"], shoe: ["#4a2d28", "#3a221f"], skin: SK.a, hair: ["#6b5348", "#5a453c"] },
  chef: { top: white, legs: ["#8d93b5", "#7b81a5"], shoe: ["#463546", "#362836"], skin: SK.c, hair: ["#3a2622", "#4b322b"] },
  ballerina: { top: ["#ef93a8", "#e57f97", "#f8b1bf"], legs: ["#f6d3cf", "#edc0bf"], shoe: ["#e57f97", "#d86b86"], skin: SK.b, hair: ["#2e1c20", "#3e282a"], skirt: ["#f7b3c0", "#ef9bb0", "#fdd0d4"], sleeve: 0 },
  diver: { top: ["#3a4668", "#2f3a5a", "#526089"], legs: ["#3a4668", "#2f3a5a", "#526089"], shoe: ["#f0b53a", "#e0a127"], flip: 1, skin: SK.a, hair: ["#3a4668", "#2f3a5a"] },
  postman: { top: ["#c9503a", "#b5422f", "#dc6b50"], legs: ["#4c4a6b", "#3f3d5c"], shoe: ["#35252c", "#281b22"], skin: SK.b, hair: ["#2b1d20", "#3a282a"] },
  nightcap: { top: ["#bcd0ea", "#a9c0df", "#d3e2f3"], legs: SK.a, coat: ["#bcd0ea", "#a9c0df", "#d3e2f3"], shoe: SK.a, skin: SK.a, hair: ["#c8763a", "#b4652d"] },
  boxer: { top: SK.d, legs: SK.d, shorts: ["#3a7f9c", "#2f6c87", "#5499b3"], shoe: ["#f7efe2", "#e2d6cd"], skin: SK.d, hair: ["#1f171b", "#2d2226"], sleeve: 0, hand: red },
  painter: { top: ["#7f9fd0", "#6d8dc0", "#9cb8e0"], legs: ["#8a6b58", "#775b4a"], coat: ["#7f9fd0", "#6d8dc0", "#9cb8e0"], shoe: ["#5a3b30", "#4a2f26"], skin: SK.a, hair: ["#c66a2a", "#b05a20"] },
  swimmer: { top: ["#2f9fa8", "#268a94", "#55b8bd"], legs: SK.c, shorts: ["#2f9fa8", "#268a94", "#55b8bd"], shoe: SK.c, skin: SK.c, hair: ["#f0cd52", "#e3ba3a"], sleeve: 0 },
  waiter: { top: ["#3b3346", "#302939", "#544a62"], legs: ["#3b3346", "#302939"], shoe: ["#251c27", "#1b141d"], skin: SK.a, hair: ["#33232a", "#443037"], arms: white },
};
const [hx, hy] = J.head;
function limbPart(s, p, w, c, seed) { thick(s, limb(p, w), c, { seed, n: 9, len: [22, 50], wid: [6, 13], angle: Math.atan2(p.at(-1)[1] - p[0][1], p.at(-1)[0] - p[0][0]) }); }
function arm(s, p, w, id) { const sleeve = w.arms ?? w.top, bareArm = w.sleeve === 0; limbPart(s, p, [30, 26, 23], bareArm ? w.skin : sleeve, id); const big = w.hand ? 21 : 14, e = p[2], d = [(e[0] - p[1][0]) / 56, (e[1] - p[1][1]) / 56]; thick(s, ellipse(e[0] + d[0] * 8, e[1] + d[1] * 8, big, big * 1.05), w.hand ?? w.skin, { seed: id + "hand", n: 3, len: [10, 22], wid: [5, 9], width: 3.4 }); }
function leg(s, p, w, id) { limbPart(s, p.slice(0, 3), [38, 32, 25], w.legs, id); if (w.shorts) thick(s, limb([p[0], [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2], p[1]], [46, 46, 44]), w.shorts, { seed: id + "shorts", n: 6 }); const [a, b] = p.slice(2), f = w.flip ? 2.2 : 1; thick(s, blob([[a[0] - 13, a[1] - 8], [a[0] + 8, a[1] - 12], [b[0] * f - a[0] * (f - 1) + 6, b[1] - 4], [b[0] * f - a[0] * (f - 1) + 6, b[1] + 10], [a[0] - 13, a[1] + 14]]), w.shoe, { seed: id + "shoe", n: 3, len: [12, 26], wid: [5, 9], angle: 0, width: 3.4 }); }
const torsoShape = blob([[C - 27, J.neck[1] + 6], [C + 2, J.neck[1] - 4], [C + 30, J.neck[1] + 8], [C + 39, J.neck[1] + 48], [C + 37, C + 8], [C + 24, C + 24], [C - 24, C + 24], [C - 37, C + 8], [C - 38, J.neck[1] + 48]]);
function torso(s, w, kind) {
  const n = J.neck[1]; s.wash(limb([[C, n + 12], [hx, hy + 20]], [26, 24]), { color: w.skin, patches: 0, seed: "neck" }); thick(s, torsoShape, w.top, { seed: "top", n: 20 });
  const line = (p, c, wd = 5, seed = "mark") => s.stroke(p.map((l) => curve(l)), { color: c, width: wd, tooth: 0.5, taper: 0.4, wobble: 1, seed });
  if (kind === "suit") { s.wash(blob([[C - 2, n + 4, 1], [C + 26, n + 6, 1], [C + 14, n + 58, 1]]), { color: "#fbf1e0", patches: 0, seed: "shirt" }); s.wash(blob([[C + 10, n + 8], [C + 19, n + 8], [C + 22, n + 56], [C + 15, n + 70, 1], [C + 9, n + 54]]), { color: red, patches: 0, seed: "tie" }); line([[[C - 2, n + 6], [C + 13, n + 66]], [[C + 28, n + 8], [C + 18, n + 66]]], "#22305c", 5, "lapel"); }
  if (kind === "chef") { line([[[C + 6, n + 24], [C + 8, C + 16]]], "#b7aab8", 5); s.dabs([[C - 6, n + 36], [C - 5, n + 62], [C + 20, n + 36], [C + 20, n + 62]], { color: "#8d7f98", size: 7, seed: "buttons" }); s.wash(blob([[C - 22, n + 2], [C + 26, n + 2], [C + 16, n + 22], [C + 4, n + 32, 1], [C - 8, n + 20]]), { color: red, patches: 0, seed: "scarf" }); }
  if (w.bib) { s.wash(blob([[C - 18, n + 36, 1], [C + 26, n + 36, 1], [C + 36, C + 22, 1], [C - 34, C + 22, 1]]), { color: w.bib, patches: 0.3, seed: "bib" }); line([[[C - 16, n + 38], [C - 22, n + 4]], [[C + 24, n + 38], [C + 24, n + 4]]], w.bib[1], 11, "straps"); }
  if (kind === "diver") line([[[C - 20, n + 14], [C + 4, n + 60], [C - 8, C + 18]]], "#46b5b0", 11, "stripe");
  if (kind === "postman") { line([[[C - 24, n + 10], [C + 30, C + 4]]], "#6b4030", 10, "strap"); s.dabs([[C + 14, n + 24], [C + 14, n + 48], [C + 12, n + 72]], { color: "#f3cf6a", size: 8, seed: "brass" }); }
  if (kind === "swimmer") line([0, 1, 2, 3].map((i) => [[C - 34, n + 24 + i * 24], [C, n + 29 + i * 24], [C + 35, n + 24 + i * 24]]), "#f7efe2", 8, "stripes");
  if (kind === "waiter") { s.wash(blob([[C - 4, n + 2, 1], [C + 28, n + 4, 1], [C + 14, n + 62, 1]]), { color: "#fbf1e0", patches: 0, seed: "shirt" }); s.wash(blob([[C, n + 4], [C + 13, n + 10], [C + 28, n + 4], [C + 28, n + 20], [C + 13, n + 14], [C, n + 20]]), { color: red, patches: 0, seed: "bow" }); }
  if (kind === "keeper") line([[[C - 20, n + 8], [C + 2, n + 24], [C + 26, n + 10]]], "#2e3f3a", 9, "collar");
  if (kind === "painter") s.dabs([[C - 14, n + 40], [C + 12, n + 56], [C - 4, n + 80], [C + 22, n + 30]], { color: ["#e4574a", "#f3cf6a", "#5aa27c"], size: 12, seed: "splats" });
  if (kind === "bride") line([[[C - 22, n + 16], [C + 4, n + 26], [C + 28, n + 14]]], "#d9c7d2", 5, "lace");
  if (kind === "neat") { line([[[C + 8, n + 14], [C + 10, C + 20]]], "#8a6a22", 5, "placket"); s.dabs([[C + 18, n + 30], [C + 18, n + 56], [C + 18, n + 82]], { color: "#7b4f28", size: 8, seed: "toggles" }); line([[[C - 24, n + 12], [C + 4, n + 22], [C + 28, n + 8]]], "#8a6a22", 6, "collar"); }
}
const hemOf = (w, kind) => { const len = w.long ? 128 : w.skirt ? 46 : 62, wide = w.long ? 74 : w.skirt ? 88 : 46; return blob([[C - 30, C - 16], [C + 30, C - 16], [C + wide * 0.8, C + len * 0.5], [C + wide, C + len, 1], [C + wide * 0.4, C + len + 8], [C - wide * 0.4, C + len + 6], [C - wide, C + len, 1], [C - wide * 0.8, C + len * 0.5]]); };
function skirt(s, w, kind) { const c = w.skirt ?? w.coat; thick(s, hemOf(w, kind), c, { seed: "skirt", n: 26, len: [30, 80], angle: (x) => 1.57 - (x - C) / 120 }); if (w.skirt && !w.long) s.stroke([curve([[C - 80, C + 38], [C, C + 54], [C + 80, C + 38]]), curve([[C - 58, C + 18], [C, C + 32], [C + 58, C + 18]])], { color: "#fff1ea", width: 7, tooth: 0.8, seed: "net" }); }
function headOf(s, w, kind) {
  const X = (u, v) => [hx + u, hy + v], B = (l) => blob(l.map(([u, v, c]) => [...X(u, v), ...(c ? [c] : [])])), hair = w.hair, hat = (l, c, seed, o = {}) => thick(s, B(l), c, { seed, n: 8, len: [16, 40], wid: [6, 13], angle: 0.1, ...o });
  if (kind === "bride") { s.wash(B([[-26, -34], [-52, 0], [-66, 60], [-58, 96], [-24, 80], [-10, 20]]), { color: ["#fffaf2", "#e9dfee"], patches: 0.2, opacity: 0.8, dry: 0.2, seed: "veil" }); thick(s, ellipse(...X(-32, -30), 18, 18), hair, { seed: "bun", n: 4, len: [10, 24] }); }
  if (kind === "ballerina") thick(s, ellipse(...X(-20, -44), 18, 17), hair, { seed: "bun", n: 4, len: [10, 24] });
  const skull = union([ellipse(hx, hy, 38, 41), ellipse(hx + 38, hy + 6, 11, 9)], { smooth: 1 }); thick(s, skull, w.skin, { seed: "face", n: 8, len: [16, 40], wid: [7, 15], angle: 1.2 });
  if (kind !== "diver" && kind !== "swimmer") thick(s, ellipse(...X(-20, 6), 8, 11), w.skin, { seed: "ear", n: 0, width: 3 });
  s.wash(ellipse(...X(20, 14), 10, 7), { color: "#e0675c", soft: 5, opacity: 0.45, patches: 0, seed: "cheek" });
  const mop = [[-36, 10], [-41, -14], [-26, -40], [4, -48], [30, -36], [36, -20], [14, -24], [-8, -22], [-18, -4], [-26, 14]];
  if (["suit", "waiter", "painter", "bride", "ballerina", "keeper", "boxer", "neat", "chef", "postman", "mover", "nightcap"].includes(kind)) hat(mop, hair, "hair", { angle: 0.4 });
  if (kind === "suit") s.stroke(curve([X(16, 14), X(28, 12), X(38, 17)]), { color: hair[0], width: 9, tooth: 0.4, taper: 0.5, seed: "moustache" });
  if (kind === "mover") { hat([[-40, -18], [-34, -42], [0, -54], [30, -42], [34, -24], [60, -18], [56, -10], [20, -16]], ["#e98a3a", "#d97726"], "cap"); s.stroke(curve([X(12, 15), X(26, 11), X(42, 20)]), { color: hair[0], width: 12, tooth: 0.4, taper: 0.4, seed: "moustache" }); }
  if (kind === "neat") { hat([[-32, -22], [-30, -50], [0, -62], [28, -50], [30, -22]], ["#6b4a3e", "#5a3c32"], "bowler"); hat([[-50, -20], [0, -30], [48, -22], [50, -14], [0, -18], [-50, -11]], ["#5a3c32", "#4b3029"], "brim"); }
  if (kind === "chef") { hat([[-34, -20], [-36, -60], [-52, -84], [-30, -108], [4, -112], [36, -104], [46, -80], [32, -58], [34, -22], [0, -30]], white, "toque", { angle: 1.5 }); }
  if (kind === "ballerina") s.stroke(curve([X(-16, -36), X(8, -44), X(30, -32)]), { color: "#f6d873", width: 7, tooth: 0.5, seed: "tiara" });
  if (kind === "diver") { hat([[-38, 30], [-43, -8], [-30, -38], [4, -46], [30, -34], [22, -22], [-2, -22], [-14, 0], [-10, 34]], w.hair, "hood"); hat([[-14, -44], [12, -52], [36, -36], [32, -18], [4, -26]], ["#f0b53a", "#e0a127"], "mask"); s.wash(B([[-4, -40], [12, -44], [28, -34], [26, -26], [6, -32]]), { color: "#a9dfe0", patches: 0, seed: "glass" }); }
  if (kind === "postman") hat([[-38, -20], [-40, -44], [0, -58], [34, -44], [32, -24], [56, -16], [50, -8], [14, -18]], w.top, "cap");
  if (kind === "nightcap") { hat([[-36, -14], [-30, -40], [-6, -62], [-40, -84], [-76, -70], [-84, -50, 1], [-60, -56], [-36, -48], [4, -52], [28, -40], [34, -20], [0, -28]], ["#d6607a", "#c44d69", "#e98499"], "nightcap"); thick(s, ellipse(...X(-84, -44), 13, 13), white, { seed: "pompom", n: 3, len: [8, 16] }); s.stroke(curve([X(-36, -16), X(0, -30), X(34, -20)]), { color: "#fff6ea", width: 11, tooth: 0.7, seed: "cuff" }); }
  if (kind === "painter") hat([[-42, -22], [-52, -42], [-20, -60], [20, -56], [40, -36], [34, -22], [0, -30]], ["#8c3f5c", "#7a334e"], "beret");
  if (kind === "swimmer") { hat([[-39, 2], [-40, -20], [-24, -42], [4, -48], [30, -36], [38, -16], [0, -20], [-26, -6]], w.hair, "swim cap"); s.stroke(curve([X(-38, -12), X(0, -30), X(36, -22)]), { color: "#c8503a", width: 7, tooth: 0.4, seed: "goggles" }); }
}
const DARK = "#3a1d2c";
function faceInk(s, on, st) {
  const P = (l) => on("head", curve(l.map(([u, v]) => [hx + u, hy + v]))), S = (l, w = 4.5, c = DARK) => s.stroke(l.map(P), { color: c, width: w, tooth: 0.12, taper: 0.45, wobble: 0.4, seed: "ink" }), E = (u, v, a, b, c, seed) => s.wash(on("head", ellipse(hx + u, hy + v, a, b)), { color: c, patches: 0, pooling: 0, rough: 0, wobble: 0.3, seed });
  const a = st === "us" ? -4 : 8, b = st === "us" ? 18 : 27;
  if (st === "yawn") { S([[[a - 6, -2], [a, 3], [a + 6, -2]], [[b - 5, -2], [b + 1, 3], [b + 6, -2]]]); S([[[a - 7, -15], [a, -19], [a + 6, -17]], [[b - 5, -17], [b + 1, -19], [b + 6, -15]]], 3.6); E(20, 20, 12, 15, "#6b2030", "mouth"); E(20, 28, 8, 5, "#dd7378", "tongue"); return; }
  if (st === "asleep") { S([[[a - 7, 0], [a, 5], [a + 6, 0]], [[b - 5, 0], [b + 1, 5], [b + 6, 0]]], 5); S([[[14, 19], [21, 23], [28, 19]]], 4); return; }
  if (st === "sleepy") { S([[[a - 6, -1], [a, 2], [a + 6, 0]], [[b - 5, -1], [b, 2], [b + 6, 0]]], 5); S([[[14, 20], [21, 20], [27, 21]]], 4); return; }
  const wide = st === "air" || st === "cross"; for (const [u, i] of [[a, 0], [b, 1]]) { if (wide) { E(u, -2, 7.5, 9, "#fffaf0", "white" + i); E(u + 2, -1, 4, 5, DARK, "pupil" + i); } else E(u, -1, 4.2, 5.6, DARK, "eye" + i); }
  if (st === "cross") { S([[[a - 9, -18], [a + 6, -11]], [[b - 5, -11], [b + 8, -18]]], 6); E(20, 20, 9, 9, "#6b2030", "mouth"); } else if (st === "air") { S([[[a - 7, -18], [a, -21], [a + 6, -19]], [[b - 5, -19], [b + 1, -21], [b + 6, -18]]], 3.6); E(20, 20, 6, 7, "#6b2030", "mouth"); } else if (st === "us") S([[[2, 21], [10, 22], [18, 19]]]); else S([[[13, 18], [20, 23], [28, 18]]]);
  if (st === "gaze" || st === "us") S([[[a - 6, -15], [a, -17], [a + 6, -15]], [[b - 5, -15], [b + 1, -17], [b + 6, -15]]], 3.4);
}
const BONES = { torso: ["hip", "neck"], head: ["neck", "head"], la0: [["la", 0], ["la", 1]], la1: [["la", 1], ["la", 2]], ra0: [["ra", 0], ["ra", 1]], ra1: [["ra", 1], ["ra", 2]], ll0: [["ll", 0], ["ll", 1]], ll1: [["ll", 1], ["ll", 2]], ll2: [["ll", 2], ["ll", 3]], rl0: [["rl", 0], ["rl", 1]], rl1: [["rl", 1], ["rl", 2]], rl2: [["rl", 2], ["rl", 3]] };
const PARENT = { torso: "base", head: "torso", la0: "torso", la1: "la0", ra0: "torso", ra1: "ra0", ll0: "base", ll1: "ll0", ll2: "ll1", rl0: "base", rl1: "rl0", rl2: "rl1" };
const get = (q, k) => (Array.isArray(k) ? q[k[0]][k[1]] : q[k]), way = (q, [a, b]) => { const p = get(q, a), r = get(q, b); return Math.atan2(r[1] - p[1], r[0] - p[0]); }, near = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const rig = skeleton({ base: { at: [C, C], tip: [C, C + 10] }, ...Object.fromEntries(Object.entries(BONES).map(([n, [a, b]]) => [n, { parent: PARENT[n], at: get(J, a), tip: get(J, b) }])) });
/** Turns the joints of a figure into turns of the painted bones. */
export const poseOf = (q) => { const d = { base: 0 }, out = {}; for (const n of Object.keys(BONES)) { const w = way(q, BONES[n]); d[n] = (q.flip === -1 ? Math.PI - w : w) - way(REST, BONES[n]); out[n] = near(d[n] - d[PARENT[n]]); } return out; };
export const stateOf = (q) => (q.yawn ? "yawn" : q.asleep ? "asleep" : q.sleepy ? "sleepy" : q.us ? "us" : q.cross ? "cross" : q.air ? "air" : q.gaze ? "gaze" : "run");
/** A pose sheet for one person: frames is { name: figure }. */
export function sheetOf(stage, kind, frames) {
  const w = WEAR[kind], S = 4, parts = {}; const add = (n, bones, fill, stiffness = S) => { parts[n] = { bones, stiffness, fill }; };
  add("ra", ["ra0", "ra1"], (s) => arm(s, J.ra, w, "ra"));
  if (kind === "suit") add("case", ["ra1"], (s) => { const [x, y] = J.ra[2]; thick(s, blob([[x - 44, y + 18, 1], [x + 40, y + 18, 1], [x + 42, y + 72, 1], [x - 46, y + 72, 1]]), ["#a35a33", "#8d4a28", "#bd7246"], { seed: "case", n: 12, angle: 0 }); s.stroke(curve([[x - 14, y + 18], [x - 10, y + 4], [x + 10, y + 4], [x + 14, y + 18]]), { color: "#5d2c1c", width: 7, tooth: 0.3, seed: "handle" }); s.dabs([[x - 22, y + 32], [x + 18, y + 32]], { color: "#f3cf6a", size: 9, seed: "locks" }); }, 8);
  add("rl", ["rl0", "rl1", "rl2"], (s) => leg(s, J.rl, w, "rl")); add("ll", ["ll0", "ll1", "ll2"], (s) => leg(s, J.ll, w, "ll"));
  add("torso", ["base", "torso"], (s) => torso(s, w, kind), 2);
  if (w.skirt || w.coat) add("skirt", ["base", "ll0", "rl0"], (s) => skirt(s, w, kind), 1.5);
  add("head", ["head"], (s) => headOf(s, w, kind), 8); add("la", ["la0", "la1"], (s) => arm(s, J.la, w, "la"));
  return puppet(stage, { rig, box: { w: BOX, h: BOX }, anchor: [C, C], parts, poses: Object.fromEntries(Object.entries(frames).map(([n, q]) => [n, poseOf(q)])), boil: 1, seed: "cast " + kind, ink: (s, on, _, n) => faceInk(s, on, stateOf(frames[n])) });
}
