// What Was the Rent? A ghost meets something scarier.
import { blob, createStage, curve, ellipse, limb, makeRng, mix, panels, poly, rect, union } from "./engine/index.js";
import { hand } from "./engine/hand.js";
import { kit } from "./kit.js";
const W = 1200, H = 1500, word = "#2c2152", stage = await createStage({ width: W, height: H, seed: "rent", paper: "#efe9f7" }), h = hand(stage), K = kit(stage, h, { word });
const { calm, whole, talk, solid, ink, spot, person } = K;
const wall = ["#5d4a9c", "#6b57ab", "#52408f"], low = ["#3b2d70", "#46367e", "#332663"], glow = ["#f6cf5a", "#fbdc7c", "#f0bf44"], couch = ["#c2477a", "#cf5888", "#b13b6c"];
const at = (f) => (u, v, e) => [f.x + u, f.y + v, ...(e ? [1] : [])], box = (f, x, y, w, hh, o) => rect(f.x + x, f.y + y, w, hh, o);
/** The ghost: a sheet with a cowlick. (x, y) middle of the face, k half its width. pale: how much it has fainted. */
function ghost(s, { x, y, k, tilt = 0, mood, look = [0, 0], arms = [], hem, id, pale = 0, lean = 0, w = 5.4, tuck }) {
  const c = Math.cos(tilt), q = Math.sin(tilt), P = (u, v, e) => [x + (u * c - v * q) * k, y + (u * q + v * c) * k, ...(e ? [1] : [])], col = ["#d5efe4", "#e4f6ee", "#c0e2d6"].map((v) => mix(v, "#fbfbff", pale)), line = mix("#3f8078", "#a5a9c4", pale), L = hem ?? 2.9, B = (u, v) => { const t = Math.max(0, v) / L; return P(u + lean * t * t, v); };
  const sheet = tuck ? blob([P(-1.0, 1.0), P(-0.92, -0.2), P(-0.6, -0.95), P(0, -1.16), P(0.6, -0.95), P(0.92, -0.2), P(1.0, 1.0), P(1.1, 3), P(-1.1, 3)]) : blob([B(-1.3, L * 0.86), B(-1.02, 0.9), P(-0.94, -0.2), P(-0.6, -0.95), P(0, -1.16), P(0.6, -0.95), P(0.94, -0.2), B(1.02, 0.9), B(1.32, L * 0.84), B(1.02, L * 1.0), B(0.7, L * 0.88), B(0.36, L * 1.04), B(0, L * 0.9), B(-0.36, L * 1.05), B(-0.7, L * 0.89), B(-1.04, L * 1.0)]);
  const sleeves = arms.map((a) => { const p = a.map((v) => P(...v)); return limb(p, p.map((_, i) => k * [0.8, 0.62, 0.44][i])); });
  h.subject(s, sleeves.length ? union([sheet, ...sleeves], { smooth: 1.5 }) : sheet, { color: col, line, seed: id + "sheet", light: "#ffffff", free: 0.7, width: w, shade: blob([P(0.5, 0.5), P(1.1, 0.7), B(1.2, L * 0.8), B(0.62, L * 0.85)]) });
  if (!tuck) ink(s, [curve([B(-0.4, L * 0.52), B(-0.5, L * 0.8)]), curve([B(0.12, L * 0.6), B(0.1, L * 0.84)])], line, w * 0.8, id + "folds");
  const dark = mix("#1f3b46", "#5d6388", pale), st = (l, m, n) => ink(s, l, dark, Math.max(3.4, k * 0.085) * m, id + n);
  const eye = (d, a, b) => ellipse(...P(d * 0.36 + look[0], -0.12 + look[1]), k * a, k * b);
  if (mood === "boo") { spot(s, [eye(-1, 0.17, 0.24), eye(1, 0.17, 0.24)], dark, id + "eyes"); st([curve([P(-0.66, -0.62), P(-0.24, -0.42)]), curve([P(0.66, -0.62), P(0.24, -0.42)])], 1.2, "brows"); const o = ellipse(...P(look[0], 0.5 + look[1]), k * 0.32, k * 0.38); spot(s, o, "#5a2350", id + "mouth"); spot(s, ellipse(...P(look[0], 0.78 + look[1]), k * 0.22, k * 0.16), "#d86a8a", id + "tongue", { within: o }); }
  if (mood === "proud") { st([curve([P(-0.52 + look[0], -0.1), P(-0.36 + look[0], -0.24), P(-0.2 + look[0], -0.1)]), curve([P(0.52 + look[0], -0.1), P(0.36 + look[0], -0.24), P(0.2 + look[0], -0.1)])], 1.1, "eyes"); st([curve([P(-0.6, -0.48), P(-0.24, -0.54)]), curve([P(0.6, -0.5), P(0.24, -0.54)])], 1.1, "brows"); st(curve([P(-0.24 + look[0], 0.32), P(look[0], 0.44), P(0.26 + look[0], 0.3)]), 1.1, "mouth"); }
  if (mood === "horror") { spot(s, [eye(-1, 0.26, 0.32), eye(1, 0.26, 0.32)], "#ffffff", id + "whites"); st([-1, 1].map((d) => curve([...Array(13)].map((_, i) => P(d * 0.36 + look[0] + Math.cos(i / 6 * Math.PI) * 0.26, -0.12 + look[1] + Math.sin(i / 6 * Math.PI) * 0.32)))), 0.55, "rims"); spot(s, [-1, 1].map((d) => ellipse(...P(d * 0.36 + look[0] * 1.5, -0.12 + look[1] * 2), k * 0.075, k * 0.085)), dark, id + "pupils"); st([curve([P(-0.7, -0.5), P(-0.26, -0.74)]), curve([P(0.7, -0.5), P(0.26, -0.74)])], 1.1, "brows"); st(curve([P(-0.3, 0.56), P(-0.16, 0.46), P(0, 0.56), P(0.15, 0.46), P(0.3, 0.57)]), 1.1, "mouth"); }
  if (mood === "faint") { st([-1, 1].flatMap((d) => [curve([P(d * 0.36 - 0.15, -0.26), P(d * 0.36 + 0.15, 0.02)]), curve([P(d * 0.36 + 0.15, -0.26), P(d * 0.36 - 0.15, 0.02)])]), 1.1, "eyes"); spot(s, ellipse(...P(0, 0.46), k * 0.15, k * 0.2), dark, id + "mouth"); }
  if (pale < 0.5) [-1, 1].forEach((d) => h.rub(s, ellipse(...P(d * 0.64 + look[0], 0.24), k * 0.14, k * 0.09), "#e78fb0", { seed: id + "cheek" + d, press: 0.7, width: 4 }));
}
const mari = (s, o) => person(s, { skin: ["#c98a64", "#d49872"], cloth: ["#f0a92e", "#f6b84a"], body: [[-0.5, 1.2], [0, 1.4], [0.5, 1.2], [1.25, 1.7], [1.35, 4.6], [-1.35, 4.6], [-1.25, 1.7]], ...o,
  back: (s, P, B, k) => solid(s, blob([P(-0.7, -0.9), P(0.7, -0.9), P(1.22, -0.1), P(1.34, 1.2), P(1.1, 1.9), P(-1.1, 1.9), P(-1.34, 1.2), P(-1.22, -0.1)]), ["#6a2a3a", "#7a3446"], o.id + "hair", { width: 4 }),
  front: (s, P, B, k) => solid(s, blob([P(-0.98, 0.0), P(-0.96, -0.7), P(-0.3, -1.22), P(0.5, -1.18), P(0.98, -0.66), P(0.98, 0.0), P(0.76, -0.46), P(0.1, -0.52), P(-0.7, -0.44)]), ["#6a2a3a", "#7a3446"], o.id + "fringe", { width: 3.6 }) });
const dev = (s, o) => person(s, { skin: ["#7d4c34", "#8b583e"], cloth: ["#4fa79a", "#61b6a8"], body: [[-0.5, 1.2], [0, 1.4], [0.5, 1.2], [1.4, 1.65], [1.5, 4.6], [-1.5, 4.6], [-1.4, 1.65]], nose: 1.15, ...o,
  front: (s, P, B, k) => { solid(s, union([[-0.7, -0.75, 0.42], [-0.3, -1.12, 0.46], [0.24, -1.16, 0.48], [0.7, -0.8, 0.42], [0, -0.78, 0.5], [-0.9, -0.42, 0.24], [0.9, -0.42, 0.24]].map(([u, v, r]) => ellipse(...P(u, v), k * r, k * r * 0.92)), { smooth: 1 }), ["#2b1c38", "#38274a"], o.id + "hair", { width: 4 }); } ,
  });
const envelope = (s, x, y, k, a, id) => { const c = Math.cos(a), q = Math.sin(a), P = (u, v) => [x + (u * c - v * q) * k, y + (u * q + v * c) * k]; solid(s, poly([P(-1, -0.62), P(1, -0.62), P(1, 0.62), P(-1, 0.62)]), ["#fff6e2", "#f6e8c8"], id, { width: 4.4 }); ink(s, [curve([P(-0.96, -0.58), [...P(0, 0.14), 1], P(0.96, -0.58)])], "#b99a62", 4, id + "flap"); spot(s, ellipse(...P(0, 0.12), k * 0.16, k * 0.16), "#d8323c", id + "seal"); };
const sofa = (s, f, x, y, w, id) => { const p = at(f); solid(s, poly([p(x, y), p(x + w, y - 3), p(x + w + 6, y + 200), p(x - 6, y + 200)], { round: 34 }), couch, id + "back", { width: 5.4 }); };
const arm = (s, f, x, y, id) => { const p = at(f); solid(s, poly([p(x, y), p(x + 56, y), p(x + 60, y + 200), p(x - 4, y + 200)], { round: 24 }), ["#d15c8c", "#dc6c9a"], id, { width: 5 }); };
const lamplight = (s, f, x, y, r, id) => s.wash(ellipse(f.x + x, f.y + y, r, r * 0.86), { color: glow, family: 0, patches: 0, opacity: 0.88, soft: 3, mottle: 0.15, rough: 0.9, wobble: 9, seed: id });
const lamp = (s, f, x, y, k, id) => { const p = at(f); s.stroke(curve([p(x, y), p(x + 2, y + k * 4)]), { color: "#7a4a1c", width: 8, tooth: 0.2, taper: 0, pressure: 1, seed: id + "pole" }); solid(s, poly([p(x - k * 0.55, y - k), p(x + k * 0.55, y - k), p(x + k, y + k * 0.3), p(x - k, y + k * 0.3)]), ["#fff0b0", "#ffe78c"], id + "shade", { width: 4.6 }); };
const art = [
  // wide: the couch, the envelope, the ghost out of the wall
  (s, f) => { const p = at(f); calm(s, whole(f), wall, "w1", { chalk: "#8a78c4", angle: 0.2 }); lamplight(s, f, 940, 230, 330, "glow1"); calm(s, box(f, -20, 330, f.w + 40, 90), low, "fl1");
    lamp(s, f, 1068, 176, 44, "lamp1");
    s.wash(blob([p(150, 60), p(330, 40), p(450, 130), p(440, 300), p(330, 350), p(160, 330), p(90, 200)]), { color: ["#2c2158", "#352868"], patches: 0, rough: 1, wobble: 12, seed: "hole" });
    ghost(s, { x: f.x + 300, y: f.y + 170, k: 84, tilt: 0.12, mood: "boo", look: [0.1, 0], arms: [[[-0.7, 0.8], [-1.35, 0.2], [-1.5, -0.7]], [[0.7, 0.8], [1.45, 0.3], [1.75, -0.55]]], id: "g1", hem: 2.3, lean: -0.7 });
    sofa(s, f, 640, 250, 372, "s1");
    dev(s, { x: f.x + 742, y: f.y + 208, k: 47, turn: 0.55, tilt: 0.16, mood: "dread", look: [0.05, 0.12], id: "d1" }); mari(s, { x: f.x + 906, y: f.y + 214, k: 46, turn: -0.55, tilt: -0.14, mood: "dread", look: [-0.05, 0.12], id: "m1" });
    arm(s, f, 612, 296, "sa1"); arm(s, f, 984, 294, "sa2");
    envelope(s, f.x + 824, f.y + 332, 58, -0.05, "e1");
    talk(s, f, "BOO!", 474, 24, [402, 186], { size: 60 }); talk(s, f, "NOT NOW.", 872, 18, [898, 146], { size: 46 }); },
  // the ghost, twice as big
  (s, f) => { const p = at(f); calm(s, whole(f), low, "w2", { chalk: "#5a4894", angle: 0.6 }); lamplight(s, f, 60, 420, 230, "glow2");
    ghost(s, { x: f.x + 420, y: f.y + 268, k: 102, tilt: -0.06, mood: "boo", look: [-0.14, 0.05], arms: [[[-0.7, 0.8], [-1.5, 0.7], [-1.75, -0.1]], [[0.7, 0.8], [1.5, 0.5], [1.65, -0.5]]], id: "g2", hem: 3 });
    dev(s, { x: f.x + 104, y: f.y + 386, k: 46, turn: 0.6, tilt: -0.2, mood: "ask", look: [0.08, -0.06], id: "d2" });
    talk(s, f, "I DIED HERE\nIN 1974!", 200, 12, [420, 152], { size: 40 }); talk(s, f, "WHAT WAS\nTHE RENT?", 10, 166, [108, 322], { size: 34 }); },
  // $140.
  (s, f) => { const p = at(f); calm(s, whole(f), glow, "w3", { chalk: "#fff0b0", angle: 0.3 }); 
    ghost(s, { x: f.x + 118, y: f.y + 260, k: 62, tilt: -0.08, mood: "proud", look: [0.08, 0], arms: [[[-0.7, 0.9], [-1.1, 1.5], [-0.8, 1.9]], [[0.7, 0.9], [1.1, 1.5], [0.8, 1.9]]], id: "g3", hem: 3.4 });
    dev(s, { x: f.x + 316, y: f.y + 318, k: 52, turn: -0.3, tilt: -0.1, mood: "scream", look: [-0.06, 0], id: "d3", arms: [{ pts: [[-1.0, 2.1], [-1.55, 2.0], [-1.1, 0.95]], size: 0.9, bend: 0.1 }] }); mari(s, { x: f.x + 456, y: f.y + 306, k: 52, turn: -0.3, tilt: 0.1, mood: "scream", look: [-0.06, 0], id: "m3", arms: [{ pts: [[1.0, 2.1], [1.5, 2.0], [1.1, 0.95]], size: 0.9, bend: -0.1 }] });
    talk(s, f, "$140.", 14, 20, [112, 178], { size: 50 }); talk(s, f, "AAAAH!", 262, 72, [322, 236], { size: 58, also: [452, 230] }); },
  // the envelope, and the faint
  (s, f) => { const p = at(f); calm(s, whole(f), wall, "w4", { chalk: "#8a78c4", angle: -0.3 }); calm(s, box(f, -20, 404, f.w + 40, 110), low, "fl4");
    s.wash(ellipse(f.x + 186, f.y + 440, 160, 20), { color: "#2a1f58", patches: 0, soft: 5, seed: "falling shadow" });
    ghost(s, { x: f.x + 128, y: f.y + 240, k: 80, tilt: -1.0, mood: "faint", pale: 0.95, arms: [[[-0.7, 0.8], [-1.3, 0.7], [-1.7, 1.2]], [[0.7, 0.8], [1.3, 0.2], [1.5, -0.6]]], id: "g4", hem: 3.0, lean: 0.3 });
    ink(s, [curve([p(38, 150), p(66, 84), p(124, 40)]), curve([p(76, 156), p(98, 112), p(138, 80)]), curve([p(12, 118), p(34, 60), p(74, 20)])], "#e8e2fb", 7, "tip");
    solid(s, limb([p(460, 176), p(420, 166), p(392, 156)], [56, 50, 42]), ["#4fa79a", "#61b6a8"], "sleeve4", { width: 5 });
    envelope(s, f.x + 318, f.y + 112, 72, 0.1, "e4"); solid(s, union([ellipse(f.x + 376, f.y + 148, 24, 19, 0.5), limb([p(370, 142), p(346, 132)], [15, 12])], { smooth: 1 }), ["#7d4c34", "#8b583e"], "thumb4", { width: 4 }); },
  // under the blanket
  (s, f) => { const p = at(f); calm(s, whole(f), ["#241a4c", "#2c2058", "#1f1642"], "w5", { angle: 0.1, chalk: "#41327a" });
    solid(s, blob([p(116, 520, 1), p(136, 400), p(200, 250), p(330, 178), p(440, 172), p(556, 236), p(628, 390), p(652, 520, 1)]), couch, "blanket", { width: 6.4 });
    s.wash(blob([p(158, 520, 1), p(180, 412), p(236, 284), p(346, 216), p(430, 212), p(524, 272), p(586, 402), p(606, 520, 1)]), { color: glow, family: 0, patches: 0.2, mottle: 0.2, rough: 0.6, wobble: 5, seed: "torchlight" });
    ghost(s, { x: f.x + 386, y: f.y + 306, k: 62, mood: "horror", look: [-0.03, 0.03], id: "g5", tuck: true });
    dev(s, { x: f.x + 262, y: f.y + 378, k: 54, turn: 0.3, tilt: 0.12, mood: "hush", look: [0.05, 0], id: "d5" }); mari(s, { x: f.x + 510, y: f.y + 380, k: 53, turn: -0.3, tilt: -0.1, mood: "dread", look: [-0.05, 0], id: "m5" });
    s.wash(poly([p(368, 424), p(404, 424), p(434, 376), p(338, 376)]), { color: "#fffbe0", patches: 0, opacity: 0.45, soft: 8, seed: "beam" });
    solid(s, union([limb([p(386, 450), p(386, 520)], [27, 27], { cap: 0 }), poly([p(358, 420), p(414, 420), p(400, 456), p(372, 456)])], { smooth: 1 }), ["#4a5a9a", "#5a6aac"], "torch", { width: 4.6 }); spot(s, ellipse(f.x + 386, f.y + 420, 28, 8), "#fffbe0", "torchend"); spot(s, ellipse(f.x + 386, f.y + 474, 5, 7), "#d8323c", "torchbutton");
    envelope(s, f.x + 66, f.y + 446, 50, -0.14, "e5");
    talk(s, f, "IT COMES BACK\nEVERY MONTH.", 96, 16, [236, 312], { size: 46, from: 0.3 }); },
];
stage.pages([(s) => { K.title(s, "WHAT WAS THE RENT?", { W, y: 32, size: 60, ink: "#5a3fb0" });
  panels({ x: 38, y: 116, w: W - 76, h: H - 146, gutter: 20, slant: 3, rows: [{ height: 0.9, cells: [1] }, { height: 1, cells: [1, 1] }, { height: 1.15, cells: [0.62, 1] }] }).forEach((f, i) => { art[i](s.view({ within: f, seed: "panel" + i }), f); s.contour(f, { color: word, width: 5.5, vary: 1, breaks: 0.02, seed: "frame" + i }); });
}]);
