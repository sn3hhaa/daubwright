// Hot Air: a meeting, from the office plant's side.
import { blob, createStage, curve, ellipse, limb, makeRng, panels, poly, rect, union } from "./engine/index.js";
import { hand } from "./engine/hand.js";
import { kit } from "./kit.js";
const W = 1200, H = 1500, word = "#1f3d2a", stage = await createStage({ width: W, height: H, seed: "hotair", paper: "#f7f3e4" }), h = hand(stage), K = kit(stage, h, { word, paper: "#fffdf4" });
const { calm, whole, talk, solid, ink, spot, person } = K;
const oat = ["#e6dcc3", "#ede5d0", "#dccfb2"], floor = ["#b9aa8a", "#c5b797", "#ab9b7b"], greens = [["#3f8f46", "#52a354"], ["#2f7a45", "#3f8c52"], ["#6aa83c", "#7ebb4c"], ["#25663f", "#327a4b"]], table = ["#f7efdc", "#efe4ca"];
const at = (f) => (u, v, e) => [f.x + u, f.y + v, ...(e ? [1] : [])], box = (f, x, y, w, hh, o) => rect(f.x + x, f.y + y, w, hh, o);
/** One big leaf with cuts in its edge. (x, y) where the stem meets it, k its length, a its direction. */
function leaf(s, x, y, k, a, id, g = 0, wide = 0.42) {
  const c = Math.cos(a), q = Math.sin(a), P = (u, v, e) => [x + (u * c - v * q) * k, y + (u * q + v * c) * k, ...(e ? [1] : [])], side = (d) => [P(-0.1, d * wide * 0.62), P(0.12, d * wide * 1.05), P(0.3, d * wide * 1.12), P(0.28, d * wide * 0.52, 1), P(0.4, d * wide * 1.08), P(0.55, d * wide * 0.98), P(0.5, d * wide * 0.42, 1), P(0.64, d * wide * 0.86), P(0.8, d * wide * 0.56)];
  const sh = k > 60 ? blob([P(0, 0), ...side(-1), P(1, 0, 1), ...side(1).reverse()]) : blob([P(0, 0), P(0.2, -wide), P(0.65, -wide * 0.8), P(1, 0, 1), P(0.65, wide * 0.8), P(0.2, wide)]);
  solid(s, sh, greens[g % 4], id, { width: Math.min(5, 3 + k * 0.012), angle: a, free: 0.6 }); ink(s, [curve([P(0.02, 0), P(0.5, 0.012), P(0.93, 0)]), ...(k > 60 ? [0.2, 0.42, 0.62].flatMap((u) => [curve([P(u, 0), P(u + 0.12, -wide * 0.62)]), curve([P(u, 0), P(u + 0.12, wide * 0.62)])]) : [])], "#b9dc8a", Math.max(2.6, k * 0.022), id + "rib");
}
/** The plant. (x, y) middle of the pot's rim, k half its width. leaves: [direction, stem, length, green]. */
function plant(s, { x, y, k, leaves, mood, look = [0, 0], id }) {
  leaves.forEach(([a, st, len, g], i) => { const e = [x + Math.cos(a) * st, y + Math.sin(a) * st]; s.stroke(curve([[x + Math.cos(a) * k * 0.2, y + 4], [x + Math.cos(a) * st * 0.4, y + Math.sin(a) * st * 0.66], e]), { color: "#4d8a3a", width: Math.max(5, len * 0.055), tooth: 0.2, taper: 0, pressure: 1, seed: id + "stem" + i }); leaf(s, ...e, len, a + (Math.cos(a) > 0 ? 0.22 : -0.22), id + "leaf" + i, g); });
  const P = (u, v, e) => [x + u * k, y + v * k, ...(e ? [1] : [])]; solid(s, poly([P(-0.86, 0.2), P(0.86, 0.2), P(0.62, 1.66), P(-0.62, 1.66)], { round: k * 0.12 }), ["#d2703f", "#de8050"], id + "pot", { width: Math.max(3.6, k * 0.075) }); solid(s, poly([P(-1.02, -0.1), P(1.02, -0.1), P(0.98, 0.32), P(-0.98, 0.32)], { round: k * 0.1 }), ["#e08a58", "#ea9a68"], id + "rim", { width: Math.max(3.6, k * 0.075) });
  const st = (l, m, n) => ink(s, l, "#4c1f14", Math.max(3, k * 0.085) * m, id + n), L = (u, v) => P(u + look[0], v + look[1]);
  if (mood === "dot") { spot(s, [ellipse(...L(-0.27, 0.72), k * 0.09, k * 0.12), ellipse(...L(0.27, 0.72), k * 0.09, k * 0.12)], "#4c1f14", id + "eyes"); st(curve([L(-0.12, 1.02), L(0, 1.07), L(0.12, 1.02)]), 1, "mouth"); }
  if (mood === "bliss") { st([curve([L(-0.42, 0.7), L(-0.27, 0.8), L(-0.12, 0.7)]), curve([L(0.12, 0.7), L(0.27, 0.8), L(0.42, 0.7)])], 1.1, "eyes"); st(curve([L(-0.24, 1.0), L(0, 1.16), L(0.24, 1.0)]), 1.2, "mouth"); }
  if (mood === "greed") { [-1, 1].forEach((d) => { spot(s, ellipse(...L(d * 0.28, 0.68), k * 0.17, k * 0.19), "#fffaf0", id + "w" + d); spot(s, ellipse(...L(d * 0.28 - 0.05, 0.68), k * 0.09, k * 0.1), "#4c1f14", id + "p" + d); }); const o = blob([L(-0.36, 0.98, 1), L(0, 1.04), L(0.36, 0.98, 1), L(0.2, 1.34), L(-0.2, 1.34)]); spot(s, o, "#6a1f1c", id + "mouth"); spot(s, ellipse(...L(0, 1.34), k * 0.16, k * 0.1), "#e58a7a", id + "tongue", { within: o }); }
  if (mood === "bright") { [-1, 1].forEach((d) => { spot(s, ellipse(...L(d * 0.28, 0.68), k * 0.16, k * 0.19), "#fffaf0", id + "w" + d); spot(s, ellipse(...L(d * 0.28 - 0.03, 0.66), k * 0.085, k * 0.1), "#4c1f14", id + "p" + d); }); st([curve([L(-0.46, 0.4), L(-0.28, 0.34), L(-0.12, 0.4)]), curve([L(0.12, 0.4), L(0.28, 0.34), L(0.46, 0.4)])], 0.9, "brows"); st(curve([L(-0.26, 1.02), L(0, 1.18), L(0.28, 1.0)]), 1.2, "mouth"); }
  [-1, 1].forEach((d) => h.rub(s, ellipse(...L(d * 0.52, 0.98), k * 0.13, k * 0.08), "#f2b08a", { seed: id + "cheek" + d, press: 0.7, width: 4 }));
}
const suit = [[-0.5, 1.2], [0, 1.4], [0.5, 1.2], [1.3, 1.65], [1.4, 5], [-1.4, 5], [-1.3, 1.65]];
const boss = (s, o) => person(s, { skin: ["#e8b090", "#efbd9e"], cloth: ["#b8482f", "#c6573c"], body: suit, nose: 1.2, ...o,
  back: (s, P, B, k) => solid(s, blob([P(-1.12, 0.6), P(-1.16, -0.4), P(-0.6, -1.24), P(0.5, -1.26), P(1.12, -0.5), P(1.1, 0.6)]), ["#8d8f96", "#9d9fa6"], o.id + "bob", { width: 4 }),
  front: (s, P, B, k) => solid(s, blob([P(-1.0, 0.1), P(-0.98, -0.7), P(-0.2, -1.26), P(0.8, -0.98), P(1.0, -0.2), P(0.4, -0.6), P(-0.4, -0.5), P(-0.74, -0.2)]), ["#8d8f96", "#9d9fa6"], o.id + "fringe", { width: 3.6 }), over: (s, P, B) => spot(s, blob([B(-0.34, 1.3), B(0, 1.4), B(0.34, 1.3), B(0, 2.3)]), "#fff8ea", o.id + "shirt") });
const omar = (s, o) => person(s, { skin: ["#a96f4c", "#b67c58"], cloth: ["#7d8fb8", "#8d9ec4"], body: suit, stubble: "#3a2420", ...o,
  front: (s, P, B, k) => solid(s, blob([P(-0.94, -0.1), P(-0.98, -0.78), P(-0.3, -1.3), P(0.6, -1.2), P(0.98, -0.7), P(0.94, -0.1), P(0.72, -0.58), P(-0.7, -0.58)]), ["#33222a", "#422d36"], o.id + "hair", { width: 3.8 }) });
const june = (s, o) => person(s, { skin: ["#f0c4a4", "#f6d0b4"], cloth: ["#d98fa0", "#e29fae"], body: suit, nose: 0.85, ...o,
  back: (s, P, B, k) => solid(s, ellipse(...P(0, -1.36), k * 0.46, k * 0.4), ["#c98a2e", "#d79a3e"], o.id + "bun", { width: 3.8 }),
  front: (s, P, B, k) => solid(s, blob([P(-0.96, 0.0), P(-0.94, -0.74), P(0, -1.18), P(0.94, -0.74), P(0.96, 0.0), P(0.7, -0.5), P(0.1, -0.74), P(-0.7, -0.5)]), ["#c98a2e", "#d79a3e"], o.id + "hair", { width: 3.6 }) });
const top = (s, f, y, id, x0 = -20, x1 = f.w + 20) => { const p = at(f); solid(s, poly([p(x0, y), p(x1, y), p(x1, y + 26), p(x0, y + 26)]), table, id + "top", { width: 5 }); solid(s, poly([p(x0 + 20, y + 26), p(x1 - 20, y + 26), p(x1 - 26, y + 260), p(x0 + 26, y + 260)]), ["#d8c8a4", "#cdbb94"], id + "front", { width: 4.6 }); };
const jungle = (s, f, list, id) => list.forEach(([x, y, k, a, g], i) => leaf(s, f.x + x, f.y + y, k, a, id + i, g, 0.46));
const art = [
  (s, f) => { const p = at(f); calm(s, whole(f), oat, "w1", { chalk: "#fbf6e6", angle: 0.1 });
    boss(s, { x: f.x + 104, y: f.y + 202, k: 42, turn: 0.6, tilt: -0.06, mood: "talk", look: [0.06, 0.04], id: "b1", arms: [{ pts: [[0.9, 2.1], [1.5, 2.9], [2.1, 2.0]], bend: 0.2 }] });
    june(s, { x: f.x + 268, y: f.y + 238, k: 34, turn: -0.5, mood: "flat", look: [-0.06, 0], id: "j1" }); omar(s, { x: f.x + 366, y: f.y + 240, k: 34, turn: -0.5, mood: "flat", look: [-0.06, 0], id: "o1" });
    plant(s, { x: f.x + 480, y: f.y + 266, k: 27, mood: "dot", look: [-0.06, 0], id: "p1", leaves: [[-2.1, 26, 34, 0], [-1.0, 26, 34, 2]] });
    top(s, f, 312, "t1");
    talk(s, f, "THIS WILL\nBE QUICK.", 150, 14, [128, 150], { size: 44, from: 0.16 }); },
  (s, f) => { const p = at(f); calm(s, whole(f), ["#dfdcba", "#e8e5c8", "#d3cfa8"], "w2", { chalk: "#f4f3dc", angle: -0.2 });
    boss(s, { x: f.x + 96, y: f.y + 236, k: 46, turn: 0.6, tilt: 0.08, mood: "talk", look: [0.06, 0], id: "b2", arms: [{ pts: [[0.9, 2.1], [1.6, 2.6], [2.0, 1.5]], bend: 0.3 }] });
    plant(s, { x: f.x + 396, y: f.y + 280, k: 44, mood: "bliss", id: "p2", leaves: [[-2.95, 58, 78, 1], [-0.2, 58, 78, 3], [-2.5, 40, 66, 0], [-0.65, 42, 66, 2]] });
    top(s, f, 336, "t2");
    talk(s, f, "LET'S\nCIRCLE BACK.", 8, 10, [104, 180], { size: 36 }); talk(s, f, "DELICIOUS.", 300, 116, [396, 268], { size: 36 }); },
  (s, f) => { const p = at(f); calm(s, whole(f), ["#d3dba6", "#dfe5b8", "#c5cf92"], "w3", { chalk: "#eff2cf", angle: 0.2 });
    boss(s, { x: f.x + 116, y: f.y + 212, k: 48, turn: 0.6, tilt: -0.1, mood: "talk", look: [0.06, -0.04], id: "b3", arms: [{ pts: [[0.9, 2.1], [1.7, 2.7], [2.2, 1.7]], bend: 0.2 }] });
    jungle(s, f, [[1010, 220, 190, -2.5, 3], [1090, 330, 200, -2.0, 1], [820, 330, 170, -2.7, 1], [960, 200, 170, -1.7, 0], [840, 260, 160, -1.9, 2], [1060, 180, 150, -0.6, 2]], "j3");
    june(s, { x: f.x + 356, y: f.y + 304, k: 42, turn: -0.2, tilt: -0.75, mood: "shut", id: "j3p", body: [[0.1, 0.95], [0.7, 0.0], [1.7, -0.25], [2.7, 0.3], [3.1, 1.2], [3.1, 3], [-0.3, 3]] }); omar(s, { x: f.x + 566, y: f.y + 276, k: 42, turn: 0.2, tilt: 0.35, mood: "tired", look: [0, 0.06], id: "o3", arms: [{ pts: [[-1.0, 2.0], [-1.5, 2.6], [-0.75, 1.1]], bend: 0.2 }] });
    plant(s, { x: f.x + 912, y: f.y + 246, k: 62, mood: "greed", look: [-0.06, 0], id: "p3", leaves: [[-2.9, 90, 130, 0], [-0.25, 90, 120, 3], [-2.3, 70, 110, 2], [-0.85, 70, 110, 1]] });
    top(s, f, 344, "t3");
    talk(s, f, "LET'S UNPACK THAT.", 150, 14, [140, 152], { size: 46, from: 0.12 }); talk(s, f, "MORE.", 600, 106, [858, 296], { size: 62, from: 0.8 }); },
  (s, f) => { const p = at(f); calm(s, whole(f), ["#a9c27a", "#b9cf8c", "#97b266"], "w4", { chalk: "#d6e6ac", angle: 0.4 });
    jungle(s, f, [[60, 190, 190, -0.9, 3], [420, 200, 190, -2.3, 1], [250, 210, 150, -1.5, 3], [470, 330, 170, -2.8, 0], [-20, 330, 170, -0.3, 1]], "j4b");
    boss(s, { x: f.x + 240, y: f.y + 240, k: 40, mood: "talk", id: "b4" });
    june(s, { x: f.x + 112, y: f.y + 336, k: 46, turn: 0.3, tilt: -0.1, mood: "hope", look: [0.06, -0.06], id: "j4", arms: [{ pts: [[-0.9, 2.1], [-1.5, 2.3], [-1.6, 1.2]], spread: 1.8 }] }); omar(s, { x: f.x + 356, y: f.y + 340, k: 46, turn: -0.3, tilt: 0.1, mood: "hope", look: [-0.06, -0.06], id: "o4", arms: [{ pts: [[0.9, 2.1], [1.5, 2.3], [1.6, 1.2]], spread: 1.8 }] });
    top(s, f, 446, "t4"); jungle(s, f, [[-30, 560, 190, -1.0, 2], [490, 560, 180, -2.2, 2]], "j4f");
    talk(s, f, "OKAY, I THINK\nWE'RE DONE.", 26, 14, [240, 184], { size: 42 }); },
  (s, f) => { const p = at(f); calm(s, whole(f), ["#4d8a4a", "#5d9a56", "#3f7a40"], "w5", { chalk: "#7fb56c", angle: -0.3 });
    jungle(s, f, [[30, 330, 200, -1.2, 3], [200, 330, 190, -1.8, 1], [660, 420, 220, -2.0, 3], [560, 520, 200, -2.6, 1], [330, 300, 160, -2.6, 3]], "j5b");
    s.stroke(curve([p(470, 400), p(486, 300), p(478, 214)]), { color: "#86b84e", width: 20, tooth: 0.2, taper: 0, pressure: 1, seed: "raised stem" }); leaf(s, f.x + 478, f.y + 226, 214, -1.52, "raised", 2, 0.44);
    june(s, { x: f.x + 94, y: f.y + 336, k: 50, turn: 0.5, tilt: 0.1, mood: "dread", look: [0.09, -0.03], id: "j5" }); boss(s, { x: f.x + 210, y: f.y + 306, k: 42, turn: 0.5, mood: "dread", look: [0.09, -0.03], id: "b5" }); omar(s, { x: f.x + 316, y: f.y + 356, k: 48, turn: 0.5, tilt: -0.05, mood: "shut", id: "o5", arms: [{ pts: [[-1.0, 2.0], [-1.4, 1.9], [-0.7, 0.3]], bend: 0.3 }] });
    plant(s, { x: f.x + 480, y: f.y + 374, k: 66, mood: "bright", look: [-0.05, 0], id: "p5", leaves: [[-0.3, 60, 100, 0]] });
    top(s, f, 470, "t5");
    talk(s, f, "QUICK\nQUESTION.", 18, 18, [404, 402], { size: 54, from: 0.86 }); },
];
stage.pages([(s) => { K.title(s, "HOT AIR", { W, y: 32, size: 64, ink: "#2f7a45" });
  panels({ x: 38, y: 116, w: W - 76, h: H - 146, gutter: 20, slant: 3, rows: [{ height: 0.95, cells: [1, 1] }, { height: 1, cells: [1] }, { height: 1.36, cells: [0.76, 1] }] }).forEach((f, i) => { art[i](s.view({ within: f, seed: "panel" + i }), f); s.contour(f, { color: word, width: 5.5, vary: 1, breaks: 0.02, seed: "frame" + i }); });
}]);
