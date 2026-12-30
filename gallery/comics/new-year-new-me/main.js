// New Year, New Me: a raccoon joins a gym for its dumpster.
import { blob, createStage, curve, ellipse, limb, makeRng, panels, poly, rect, union } from "./engine/index.js";
import { hand } from "./engine/hand.js";
import { kit } from "./kit.js";
import { raccoon } from "./raccoon.js";
const W = 1200, H = 1500, word = "#4a1a22", stage = await createStage({ width: W, height: H, seed: "gym", paper: "#fdf3e2" }), h = hand(stage), K = kit(stage, h, { word });
const { calm, whole, talk, solid, ink, spot, person } = K, R = (s, o) => raccoon(s, h, K, o);
const red = ["#e4583f", "#ec6a4c", "#db4a38"], night = ["#45305a", "#523a66", "#3a2850"], bin = ["#c98a1e", "#d99a2a", "#b97a18"], kale = ["#4f9a3c", "#62ad48", "#3f8534"];
const at = (f) => (u, v, e) => [f.x + u, f.y + v, ...(e ? [1] : [])], box = (f, x, y, w, hh, o) => rect(f.x + x, f.y + y, w, hh, o);
/** The guy: headband, moustache, tank top. */
const guy = (s, o) => person(s, { skin: ["#d99a72", "#e2a880"], cloth: ["#3f7fb0", "#4e8fc0"], nose: 1.1, ...o,
  front: (s, P, B, k) => { solid(s, blob([P(-0.94, -0.3), P(-0.98, -0.86), P(-0.5, -1.36), P(0.2, -1.42), P(0.86, -1.12), P(0.96, -0.3), P(0.7, -0.62), P(0, -0.7), P(-0.7, -0.6)]), ["#5a3420", "#6a4028"], o.id + "hair", { width: 4 }); const b = limb([P(-0.92, -0.52), P(0, -0.66), P(0.92, -0.52)], [k * 0.27, k * 0.27, k * 0.27], { cap: 0 }); solid(s, b, ["#ffd34a", "#ffdc6a"], o.id + "band", { width: 3.6 }); } });
const leaf = (s, x, y, k, a, id, limp = 0) => { const c = Math.cos(a), q = Math.sin(a), P = (u, v) => { const w = v + limp * u * u; return [x + (u * c - w * q) * k, y + (u * q + w * c) * k]; }, r = makeRng(id), edge = [], n = 9; for (let i = 0; i <= n; i++) { const t = i / n, w = Math.sin(Math.PI * (0.12 + t * 0.84)) * 0.56; edge.push(P(0.35 + t * 1.3, -w * r.range(1.0, 1.32)), P(0.35 + (t + 0.04) * 1.3, -w * r.range(0.7, 0.85))); } for (let i = n; i >= 0; i--) { const t = i / n, w = Math.sin(Math.PI * (0.12 + t * 0.84)) * 0.56; edge.push(P(0.35 + (t + 0.04) * 1.3, w * r.range(0.7, 0.85)), P(0.35 + t * 1.3, w * r.range(1.0, 1.32))); }
  solid(s, blob(edge), kale, id, { width: 3.8, angle: a }); ink(s, [curve([P(-0.1, 0), P(0.7, 0.01), P(1.5, 0)]), ...[0.6, 0.9, 1.2].flatMap((u) => [curve([P(u, 0), P(u + 0.2, -0.24)]), curve([P(u, 0), P(u + 0.2, 0.24)])])], "#d3e8a0", k * 0.055, id + "veins"); };
const alley = (s, f, id, lamp) => { calm(s, whole(f), night, id + "sky", { angle: 0.1, chalk: "#6a5080" });
  s.wash(blob([[f.x + lamp - 26, f.y + 30, 1], [f.x + lamp + 26, f.y + 30, 1], [f.x + lamp + 250, f.y + f.h + 20, 1], [f.x + lamp - 250, f.y + f.h + 20, 1]]), { color: ["#e98a3c", "#f0a04a"], family: 0, patches: 0, opacity: 0.8, soft: 2, mottle: 0.15, rough: 0.8, wobble: 7, angle: 1.4, seed: id + "lamp" });
  const r = makeRng(id + "brick"); s.stroke(Array.from({ length: 13 }, () => { const x = f.x + r() * f.w, y = f.y + 40 + Math.round(r() * 9) * (f.h / 11); return curve([[x, y], [x + r.range(34, 60), y + r.range(-2, 2)]]); }), { color: "#7d5a80", width: 6, tooth: 0.8, pressure: 0.6, seed: id + "bricks" }); };
/** An open pizza box, lid up behind, seen a little from above. (x, y) is the middle of its front edge. */
const pizza = (s, x, y, k, id, lid = true) => { const P = (u, v, e) => [x + u * k, y + v * k, ...(e ? [1] : [])], card = ["#e2b77c", "#ecc68e"];
  if (lid) solid(s, poly([P(-0.84, -0.5), P(-0.92, -1.42), P(0.92, -1.42), P(0.84, -0.5)]), card, id + "lid", { width: 4.4 });
  solid(s, poly([P(-0.84, -0.52), P(0.84, -0.52), P(1.05, 0), P(-1.05, 0)]), ["#f6dfb4", "#eed29e"], id + "base", { width: 4.4 });
  solid(s, ellipse(x, y - 0.27 * k, k * 0.82, k * 0.23), ["#d98a34", "#e29a44"], id + "crust", { width: 4 }); spot(s, ellipse(x, y - 0.28 * k, k * 0.69, k * 0.175), "#ffd257", id + "cheese", { mottle: 0.2, wobble: 2 });
  spot(s, [[-0.42, -0.3], [-0.12, -0.38], [0.24, -0.33], [0.46, -0.26], [0.08, -0.2], [-0.24, -0.2]].map(([u, v]) => ellipse(...P(u, v), k * 0.105, k * 0.05)), "#c8321f", id + "pepperoni");
  ink(s, [[0.02, -0.28], [0.78, -0.3], [-0.76, -0.24], [0.4, -0.11], [-0.42, -0.1]].slice(1).map(([u, v]) => curve([P(0, -0.28), P(u * 0.86, -0.28 + (v + 0.28) * 0.9)])), "#d98a34", 2.6, id + "cuts");
  solid(s, poly([P(-1.05, 0), P(1.05, 0), P(1.03, 0.22), P(-1.03, 0.22)]), card, id + "front", { width: 4.4 }); };
const art = [
  (s, f) => { const p = at(f); calm(s, whole(f), red, "gym1", { chalk: "#f58a66" });
    calm(s, box(f, -20, 338, f.w + 40, 90), ["#f1c08c", "#f6cc9c", "#e7b07c"], "floor1");
    R(s, { x: f.x + 418, y: f.y + 246, k: 45, mood: "hope", look: [-0.06, -0.03], tilt: -0.08, trunk: 2.35, legs: [[[-0.45, 2.1], [-0.4, 2.5], [-0.5, 2.8]], [[0.45, 2.1], [0.5, 2.5], [0.4, 2.8]]], tail: [[0.7, 2.1], [1.5, 2.2], [2.0, 1.5], [2.1, 0.7], [1.9, 0.2]], arms: [{ pts: [[-0.6, 1.25], [-1.1, 1.35], [-1.5, 1.05]], bend: 0.3 }], id: "r1" });
    person(s, { x: f.x + 142, y: f.y + 248, k: 37, turn: 0.75, tilt: 0.06, skin: ["#9a6044", "#a86c4e"], cloth: ["#fff0d8", "#f6e2c4"], body: [[-0.6, 1.3], [0, 1.45], [0.6, 1.3], [1.4, 1.7], [1.6, 4.4], [-1.6, 4.4], [-1.4, 1.7]], mood: "ask", look: [0.05, 0.05], id: "clerk", back: (s, P, B, k) => solid(s, union([ellipse(...P(-0.15, -0.35), k * 1.05, k * 0.95), ellipse(...P(-1.05, 0.35), k * 0.5, k * 0.6)]), ["#3a2434", "#482f42"], "clerk bun", { width: 4 }), front: (s, P) => spot(s, blob([P(-0.92, 0.1), P(-0.9, -0.7), P(0, -1.12), P(0.8, -0.72), P(0.86, -0.4), P(0.2, -0.66), P(-0.55, -0.5)]), "#3a2434", "clerk fringe") });
    solid(s, poly([p(-20, 316), p(330, 312), p(334, 336), p(-20, 338)]), ["#ffe0a8", "#ffd592"], "counter top", { width: 5 }); solid(s, poly([p(-20, 336), p(318, 334), p(316, 430), p(-20, 430)]), ["#8f2b34", "#9e3540"], "counter", { width: 5 });
    talk(s, f, "JANUARY 1", 8, 8, null, { kind: "caption", size: 29, fill: "#ffd34a" });
    talk(s, f, "WHAT'S\nYOUR GOAL?", 14, 66, [170, 214], { size: 35 }); talk(s, f, "YOUR\nDUMPSTER.", 294, 18, [414, 186], { size: 37 }); },
  (s, f) => { const p = at(f); alley(s, f, "a2", 330);
    R(s, { x: f.x + 316, y: f.y + 210, k: 60, mood: "dismay", look: [0.09, -0.05], tilt: 0.1, arms: [{ pts: [[0.8, 1.3], [1.7, 1.2], [1.9, 0.1]], fist: true }, { pts: [[-0.8, 1.4], [-1.35, 1.8], [-1.75, 1.7]], bend: 0.4 }], id: "r2" });
    leaf(s, f.x + 432, f.y + 212, 92, -1.66, "held", 0.5);
    [[120, 306, 66, -0.7], [250, 306, 52, -2.6], [392, 312, 58, -0.3], [520, 312, 56, -2.2]].forEach(([x, y, k, a], i) => leaf(s, f.x + x, f.y + y, k, a, "pile" + i));
    solid(s, poly([p(40, 306), p(540, 300), p(530, 430), p(54, 430)]), bin, "bin2", { width: 6 }); solid(s, limb([p(28, 306), p(548, 298)], [24, 24]), ["#e3ab42", "#edb954"], "rim2", { width: 5 });
    ink(s, [curve([p(160, 330), p(164, 420)]), curve([p(290, 328), p(292, 420)]), curve([p(420, 326), p(420, 420)])], "#8f5a10", 6, "ribs2");
    talk(s, f, "KALE.\nIT'S ALL\nKALE.", 14, 14, [282, 238], { size: 39 }); },
  (s, f) => { const p = at(f); calm(s, whole(f), red, "gym3", { angle: 0.4, chalk: "#f58a66" });
    calm(s, box(f, -20, 338, f.w + 40, 80), ["#f1c08c", "#f6cc9c", "#e7b07c"], "floor3");
    guy(s, { x: f.x + 94, y: f.y + 254, k: 43, turn: 0.8, tilt: -0.1, mood: "awe", look: [0.08, -0.04], body: [[-0.5, 1.2], [0, 1.4], [0.5, 1.2], [1.1, 1.5], [1.2, 4], [-1.2, 4], [-1.1, 1.5]], arms: [{ pts: [[0.85, 1.75], [1.4, 2.6], [2.1, 2.1]], short: true, bend: -0.2 }], id: "guy3" });
    R(s, { x: f.x + 390, y: f.y + 222, k: 45, buff: true, mood: "starve", look: [0, 0.05], trunk: 3.6, arms: [{ pts: [[-1.35, 1.2], [-2.5, 1.35], [-2.15, 0.1]], fist: true }, { pts: [[1.35, 1.2], [2.5, 1.35], [2.15, 0.1]], fist: true }], id: "r3" });
    talk(s, f, "JANUARY 10", 8, 8, null, { kind: "caption", size: 29, fill: "#ffd34a" });
    talk(s, f, "BRO, YOU'RE\nSHREDDED.", 10, 64, [120, 204], { size: 33 }); talk(s, f, "I'M\nSTARVING.", 306, 14, [392, 166], { size: 36 }); },
  (s, f) => { const p = at(f); alley(s, f, "a4", 370);
    guy(s, { x: f.x + 446, y: f.y + 150, k: 48, turn: -0.7, tilt: -0.16, mood: "shut", body: [[-0.5, 1.2], [0, 1.4], [0.5, 1.2], [1.2, 1.7], [1.5, 6], [-1.1, 6], [-1.0, 1.7]], id: "guy4", arms: [{ pts: [[-0.8, 1.9], [-1.5, 2.7], [-2.0, 2.9]], short: true, hand: false }] });
    pizza(s, f.x + 352, f.y + 352, 104, "pz");
    solid(s, union([ellipse(f.x + 450, f.y + 364, 20, 14, -0.3), limb([p(446, 356), p(420, 354)], [13, 10]), limb([p(448, 366), p(418, 366)], [13, 10])], { smooth: 1 }), ["#d99a72", "#e2a880"], "hold4", { width: 4 });
    solid(s, limb([p(500, 262), p(520, 346), p(460, 368)], [24, 22, 20]), ["#d99a72", "#e2a880"], "fore4", { width: 4.4 }); solid(s, limb([p(492, 236), p(506, 268), p(511, 294)], [32, 32, 32], { cap: 0.3 }), ["#3f7fb0", "#4e8fc0"], "sleeve4", { width: 4.4, open: [ellipse(f.x + 492, f.y + 236, 20, 20)] });
    R(s, { x: f.x + 122, y: f.y + 282, k: 56, mood: "peek", look: [0.08, -0.03], bodyless: true, id: "r4" });
    solid(s, poly([p(-20, 306), p(226, 310), p(220, 430), p(-20, 430)]), bin, "bin4", { width: 6 }); solid(s, limb([p(-20, 307), p(234, 310)], [24, 24]), ["#e3ab42", "#edb954"], "rim4", { width: 5 }); ink(s, [curve([p(60, 334), p(60, 420)]), curve([p(160, 334), p(158, 420)])], "#8f5a10", 6, "ribs4");
    talk(s, f, "JANUARY 17", 8, 8, null, { kind: "caption", size: 29, fill: "#ffd34a" }); talk(s, f, "I QUIT.", 120, 72, [404, 140], { size: 44 }); },
  (s, f) => { const p = at(f); calm(s, whole(f), ["#f0954a", "#f6a95e", "#e7813c"], "glow5", { angle: -0.2, chalk: "#ffc88a" }); calm(s, blob([p(-20, -20, 1), p(440, -20), p(330, 170), p(150, 300), p(-20, 360, 1)]), night, "dark5"); calm(s, blob([p(1140, 170, 1), p(1050, 300), p(1010, 560), p(1140, 560, 1)]), night, "dark5b");
    guy(s, { x: f.x + 880, y: f.y + 204, k: 98, turn: -0.6, tilt: -0.1, mood: "teary", look: [-0.09, 0.0], body: [[-0.5, 1.2], [0, 1.4], [0.5, 1.2], [1.6, 1.7], [2.0, 5], [-1.3, 5], [-1.2, 1.8]], id: "guy5", w: 5.6 });
    spot(s, [[803, 256], [938, 248]].map(([x, y]) => blob([p(x, y - 20, 1), p(x + 9, y + 6), p(x, y + 15), p(x - 9, y + 6)])), "#6fc0e4", "tears5");
    R(s, { x: f.x + 542, y: f.y + 206, k: 92, buff: true, tilt: 0.13, mood: "tender", look: [0.07, -0.02], trunk: 3.9, w: 5.6, id: "r5", arms: [{ pts: [[1.2, 1.3], [2.1, 1.7], [2.66, 1.02]], bend: 0.15, vein: false, size: 0.85, w: [0.95, 0.85, 0.5] }, { pts: [[0.9, 1.9], [2.6, 2.35], [4.2, 1.95], [4.56, 1.2]], bend: -0.25, vein: false, size: 0.85, w: [0.95, 0.95, 0.66, 0.46] }] });
    pizza(s, f.x + 716, f.y + 534, 150, "pz5", false);
    talk(s, f, "I'M SO\nPROUD\nOF YOU.", 34, 60, [428, 268], { size: 61 }); },
];
stage.pages([(s) => { K.title(s, "NEW YEAR, NEW ME", { W, y: 30, size: 62, ink: "#c93a2c" });
  panels({ x: 38, y: 116, w: W - 76, h: H - 146, gutter: 20, slant: 3, rows: [{ height: 1, cells: [1, 1] }, { height: 1, cells: [1, 1] }, { height: 1.42, cells: [1] }] }).forEach((f, i) => { art[i](s.view({ within: f, seed: "panel" + i }), f); s.contour(f, { color: word, width: 5.5, vary: 1, breaks: 0.02, seed: "frame" + i }); });
}]);
