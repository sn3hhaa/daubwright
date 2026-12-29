// Annual Review: a dog reviews its human.
import { blob, createStage, curve, ellipse, limb, makeRng, panels, poly, rect, union } from "./engine/index.js";
import { hand } from "./engine/hand.js";
import { kit } from "./kit.js";
const W = 1200, H = 1500, word = "#46211a", stage = await createStage({ width: W, height: H, seed: "review", paper: "#fbf0da" }), h = hand(stage), K = kit(stage, h, { word });
const { calm, whole, talk, solid, ink, spot, person } = K;
const honey = ["#e6b45c", "#eec06e", "#d9a34a"], wood = ["#9c5a2c", "#ab6735", "#8b4d25"], wine = ["#7c2338", "#8b2c43", "#6c1c30"], dusk = ["#3d2a3a", "#483245", "#33222f"], cold = ["#dfe9e4", "#eef4ee", "#cfddd8"], coat = ["#2f2a35", "#3a3542", "#26222c"], coatLine = "#0f0c14", grey = "#6d6878";
const at = (f) => (u, v, e) => [f.x + u, f.y + v, ...(e ? [1] : [])], box = (f, x, y, w, hh, o) => rect(f.x + x, f.y + y, w, hh, o);
/** The reviewer: black dog, long muzzle, hanging ears, reading glasses, burgundy tie. (x, y) between the eyes, k half the head. */
function dog(s, { x, y, k, tilt = 0, mood, look = [0, 0], arms = [], id, w = 5, ears = 0, trunk = 4 }) {
  const c = Math.cos(tilt), q = Math.sin(tilt), P = (u, v, e) => [x + (u * c - v * q) * k, y + (u * q + v * c) * k, ...(e ? [1] : [])], B = (u, v, e) => [x + u * k, y + v * k, ...(e ? [1] : [])], own = (sh, n, o) => h.subject(s, sh, { color: coat, line: coatLine, seed: id + n, light: grey, free: 0.5, width: w, ...o }), st = (l, m, n, col = "#d9cbb8") => ink(s, l, col, Math.max(3.2, k * 0.075) * m, id + n);
  own(blob([B(-0.6, 0.8), B(-1.15, 1.7), B(-1.35, trunk), B(1.35, trunk), B(1.15, 1.7), B(0.6, 0.8)]), "body");
  spot(s, blob([B(-0.34, 1.35), B(0, 1.2), B(0.34, 1.35), B(0.42, 2.1), B(0, 2.7), B(-0.42, 2.1)]), "#efe4d2", id + "bib", { rough: 0.8, mottle: 0.2, wobble: 3 });
  solid(s, poly([B(-0.17, 1.42), B(0.17, 1.42), B(0.27, 2.45), B(0, 2.85), B(-0.27, 2.45)]), ["#b32d42", "#c23b50"], id + "tie", { width: 4 }); solid(s, poly([B(-0.24, 1.18), B(0.24, 1.18), B(0.15, 1.5), B(-0.15, 1.5)]), ["#b32d42", "#c23b50"], id + "knot", { width: 4 });
  own(blob([P(-0.72, -0.86), P(-0.3, -1.12), P(0.3, -1.12), P(0.72, -0.86), P(0.92, -0.2), P(0.8, 0.36), P(0.56, 0.9), P(0, 1.12), P(-0.56, 0.9), P(-0.8, 0.36), P(-0.92, -0.2)]), "head", { free: 0.35 });
  own([blob([P(-0.6, -1.0), P(-1.08, -0.86 + ears * 0.2), P(-1.42, 0.1 + ears * 0.3), P(-1.3, 0.78 + ears * 0.3), P(-0.98, 0.66 + ears * 0.2), P(-0.84, 0)]), blob([P(0.6, -1.0), P(1.08, -0.86 + ears * 0.2), P(1.42, 0.1 + ears * 0.3), P(1.3, 0.78 + ears * 0.3), P(0.98, 0.66 + ears * 0.2), P(0.84, 0)])], "ears", { width: w * 0.95 });
  spot(s, blob([P(-0.12, -0.2), P(0.12, -0.2), P(0.3, 0.3), P(0.58, 0.56), P(0.46, 0.92), P(0, 1.06), P(-0.46, 0.92), P(-0.58, 0.56), P(-0.3, 0.3)]), ["#efe4d2", "#e5d7c2"], id + "muzzle", { rough: 0.5, mottle: 0.15, wobble: 2 });
  spot(s, blob([P(-0.25, 0.3), P(0, 0.24), P(0.25, 0.3), P(0.12, 0.5), P(0, 0.55), P(-0.12, 0.5)]), "#17131c", id + "nose"); spot(s, ellipse(...P(-0.07, 0.33), k * 0.065, k * 0.03), "#b9b2c4", id + "shine");
  const M = { fair: [[0.02, 0.06], "line", 0], warm: [[0.08, 0.12], "smile", 0], stern: [[-0.02, -0.1], "line", 0], hurt: [[-0.16, 0.16], "wobble", 1] }[mood];
  [-1, 1].forEach((d) => { const ex = d * 0.42, eye = ellipse(...P(ex, -0.18), k * 0.21, k * (M[2] ? 0.23 : 0.2)); spot(s, eye, "#fffaf0", id + "white" + d); spot(s, ellipse(...P(ex + look[0], -0.18 + look[1]), k * 0.125, k * 0.14), "#5a3014", id + "iris" + d, { within: eye }); spot(s, ellipse(...P(ex + look[0], -0.18 + look[1]), k * 0.08, k * 0.09), "#150e12", id + "pupil" + d, { within: eye }); spot(s, ellipse(...P(ex + look[0] + 0.05, -0.23 + look[1]), k * 0.04, k * 0.04), "#ffffff", id + "glint" + d, { within: eye });
    if (M[2]) { st(curve([P(ex - 0.18, -0.02), P(ex, 0.045), P(ex + 0.18, -0.02)]), 1.1, "tear" + d, "#9fd4ea"); }
    spot(s, limb([P(ex + d * 0.2, -0.58 - M[0][0]), P(ex - d * 0.12, -0.6 - M[0][1])], [k * 0.15, k * 0.2]), "#c98a4a", id + "brow" + d, { rough: 0.4 }); });
  if (mood !== "hurt") { const R = (d) => curve([...Array(17)].map((_, i) => P(d * 0.43 + Math.cos(i / 8 * Math.PI) * 0.31, -0.13 + Math.sin(i / 8 * Math.PI) * 0.29))); ink(s, [R(-1), R(1), curve([P(-0.12, -0.17), P(0, -0.23), P(0.12, -0.17)])], "#e0b03c", Math.max(3.4, k * 0.07), id + "glasses"); }
  const m = { line: [curve([P(0, 0.55), P(0, 0.72)]), curve([P(-0.24, 0.78), P(0, 0.72), P(0.24, 0.78)])], smile: [curve([P(0, 0.55), P(0, 0.7), P(-0.32, 0.66)]), curve([P(0, 0.7), P(0.32, 0.66)])], wobble: [curve([P(0, 0.55), P(0, 0.68)]), curve([P(-0.26, 0.84), P(-0.12, 0.74), P(0, 0.8), P(0.12, 0.74), P(0.26, 0.84)])] }[M[1]]; st(m, 1, "mouth", "#2b222c");
  arms.forEach((a, i) => { const p = a.map((v) => B(...v)); own(limb(p, p.map((_, j) => k * [0.66, 0.56, 0.5][j])), "arm" + i, { open: [ellipse(...p[0], k * 0.4, k * 0.4)] }); const e = p.at(-1); solid(s, ellipse(e[0], e[1], k * 0.34, k * 0.25), ["#efe4d2", "#e5d7c2"], id + "paw" + i, { width: 4 }); ink(s, [curve([[e[0] - k * 0.1, e[1] + k * 0.02], [e[0] - k * 0.1, e[1] + k * 0.2]]), curve([[e[0] + k * 0.1, e[1] + k * 0.02], [e[0] + k * 0.1, e[1] + k * 0.2]])], "#8a7a68", 3, id + "toes" + i); });
}
/** Kevin: tall, thin, thinning hair, green cardigan. */
const kevin = (s, o) => person(s, { skin: ["#eab694", "#f1c3a4"], cloth: ["#5f8a5a", "#6f9a68"], nose: 1.35, body: [[-0.45, 1.25], [0, 1.45], [0.45, 1.25], [1.1, 1.65], [1.25, 4.8], [-1.25, 4.8], [-1.1, 1.65]], ...o,
  over: (s, P, B, k) => { spot(s, blob([B(-0.36, 1.32), B(0, 1.42), B(0.36, 1.32), B(0, 2.4)]), "#fff6e6", o.id + "shirt"); },
  front: (s, P, B, k) => { solid(s, [blob([P(-0.94, 0.02), P(-1.0, -0.5), P(-0.72, -0.94), P(-0.62, -0.6), P(-0.78, -0.2)]), blob([P(0.94, 0.02), P(1.0, -0.5), P(0.72, -0.94), P(0.62, -0.6), P(0.78, -0.2)])], ["#a8542a", "#b96236"], o.id + "sides", { width: 3.4 }); ink(s, [curve([P(-0.1, -1.0), P(-0.2, -1.3), P(0.06, -1.42)]), curve([P(0.1, -1.0), P(0.12, -1.26), P(0.34, -1.3)])], "#a8542a", k * 0.09, o.id + "wisps"); } });
const desk = (s, f, y, id, x0 = -20, x1 = f.w + 20) => { const p = at(f); solid(s, poly([p(x0, y), p(x1, y - 4), p(x1, y + 24), p(x0, y + 28)]), ["#b97a3e", "#c88a4a"], id + "top", { width: 5 }); solid(s, poly([p(x0 + 12, y + 26), p(x1 - 12, y + 22), p(x1 - 14, y + 260), p(x0 + 14, y + 260)]), wood, id + "front", { width: 5 }); };
const sheet = (s, x, y, k, a, id, stars) => { const c = Math.cos(a), q = Math.sin(a), P = (u, v) => [x + (u * c - v * q) * k, y + (u * q + v * c) * k]; solid(s, poly([P(-0.7, -1), P(0.7, -1), P(0.7, 1), P(-0.7, 1)]), ["#fffaf0", "#f7eedc"], id, { width: 4 }); ink(s, [-0.6, -0.2, 0.2, 0.6].map((v, i) => curve([P(-0.45, v), P([0.4, 0.2, 0.42, 0.05][i], v)])), "#b8a58c", 4.4, id + "lines"); };
const tuft = (s, x, y, k, id) => { const r = makeRng(id), H2 = ["#f3b73a", "#ffd062", "#e0a028"]; spot(s, blob([[x - k, y + k * 0.2], [x - k * 0.7, y - k * 0.5], [x, y - k * 0.8], [x + k * 0.8, y - k * 0.45], [x + k * 1.05, y + k * 0.2], [x + k * 0.4, y + k * 0.5], [x - k * 0.5, y + k * 0.5]]), H2, id + "mass", { rough: 1, wobble: 5 }); H2.concat("#b97a16").forEach((c, j) => s.stroke(Array.from({ length: 9 }, () => { const a = r.range(-3.5, 0.35), b = r.range(0.5, 0.9), l = k * r.range(0.9, 1.6); return curve([[x + Math.cos(a) * k * 0.2, y + k * 0.3 + Math.sin(a) * k * 0.1], [x + Math.cos(a) * l * b, y + k * 0.1 + Math.sin(a) * l * 0.5 * b], [x + Math.cos(a + 0.4) * l, y + k * 0.1 + Math.sin(a + 0.4) * l * 0.72]]); }), { color: c, width: k * 0.11, tooth: 0.2, taper: 0.7, pressure: 1, seed: id + j })); };
const cone = (s, f, x, w, y0, y1, id) => s.wash(blob([[f.x + x - 30, f.y + y0, 1], [f.x + x + 30, f.y + y0, 1], [f.x + x + w, f.y + y1, 1], [f.x + x - w, f.y + y1, 1]]), { color: cold, family: 0, patches: 0, opacity: 0.8, soft: 2, mottle: 0.15, rough: 0.9, wobble: 6, angle: 1.4, seed: id });
const art = [
  (s, f) => { const p = at(f); calm(s, whole(f), honey, "w1", { chalk: "#f7d58c", angle: 0.1 }); calm(s, box(f, -20, 330, f.w + 40, 100), wine, "fl1");
    solid(s, poly([p(262, 58), p(362, 54), p(364, 146), p(264, 148)]), ["#fffaf0", "#f4ead6"], "frame", { width: 5 }); spot(s, [ellipse(f.x + 312, f.y + 108, 20, 15), ...[[-22, -4], [-9, -20], [9, -20], [22, -5]].map(([u, v]) => ellipse(f.x + 312 + u, f.y + 102 + v, 7.5, 9.5))], "#7c2338", "pawprint");
    kevin(s, { x: f.x + 962, y: f.y + 230, k: 35, turn: -0.6, tilt: -0.06, mood: "sad", look: [-0.05, -0.05], body: [[-0.45, 1.25], [0, 1.45], [0.45, 1.25], [1.1, 1.65], [1.2, 3.3], [-1.2, 3.3], [-1.1, 1.65]], id: "k1" });
    solid(s, [limb([p(926, 322), p(886, 322), p(884, 396)], [34, 32, 26]), limb([p(962, 324), p(926, 330), p(922, 402)], [34, 32, 26])], ["#4a5a84", "#586a96"], "legs1", { width: 4.4 }); solid(s, poly([p(898, 336), p(1000, 334), p(1000, 350), p(898, 352)]), ["#d99a4a", "#e2a85c"], "stool", { width: 4 }); ink(s, [curve([p(910, 352), p(904, 420)]), curve([p(988, 350), p(994, 420)])], "#8a5218", 9, "stool legs");
    dog(s, { x: f.x + 420, y: f.y + 156, k: 74, tilt: 0.05, mood: "fair", look: [0.05, 0.05], id: "g1", trunk: 3.2, arms: [[[-1.0, 1.7], [-1.35, 2.4], [-0.8, 2.75]], [[1.0, 1.7], [1.5, 2.4], [1.15, 2.75]]] });
    desk(s, f, 350, "d1", 130, 720); sheet(s, f.x + 540, f.y + 318, 50, 0.12, "form1");
    talk(s, f, "DINNER: ON TIME.\nEXCELLENT.", 560, 14, [512, 128], { size: 43 }); },
  (s, f) => { const p = at(f); calm(s, whole(f), ["#f0c878", "#f5d490", "#e8bb64"], "w2", { chalk: "#fbe3ac", angle: -0.2 });
    dog(s, { x: f.x + 128, y: f.y + 246, k: 58, tilt: 0.08, mood: "warm", look: [0.08, 0], id: "g2" });
    kevin(s, { x: f.x + 424, y: f.y + 300, k: 49, turn: -0.5, tilt: 0.12, mood: "beam", id: "k2", arms: [{ pts: [[-0.9, 2.1], [-1.5, 2.6], [-0.4, 2.15]], bend: -0.2 }] });
    desk(s, f, 376, "d2", -20, 262);
    talk(s, f, "BELLY RUBS:\nSUPERB.", 12, 14, [150, 170], { size: 38 }); talk(s, f, "I PRACTICE.", 292, 122, [428, 226], { size: 36 }); },
  (s, f) => { const p = at(f); calm(s, whole(f), dusk, "w3", { angle: 0.2, chalk: "#5a4258" }); cone(s, f, 330, 290, -20, 460, "cone3");
    dog(s, { x: f.x + 150, y: f.y + 226, k: 70, tilt: 0.04, mood: "stern", look: [0.08, 0.02], id: "g3" });
    desk(s, f, 346, "d3"); solid(s, poly([p(290, 350), p(450, 344), p(462, 398), p(278, 404)]), ["#fffaf0", "#f4ead6"], "paper3", { width: 4 }); tuft(s, f.x + 372, f.y + 360, 48, "tuft3");
    h.subject(s, limb([p(176, 318), p(204, 368), p(270, 388)], [46, 42, 38]), { color: coat, line: coatLine, seed: "reach", light: grey, free: 0.5, width: 5 }); solid(s, ellipse(f.x + 280, f.y + 387, 27, 20), ["#efe4d2", "#e5d7c2"], "reachpaw", { width: 4 }); ink(s, [curve([p(284, 380), p(300, 380)]), curve([p(284, 392), p(300, 392)])], "#8a7a68", 3, "reachtoes");
    talk(s, f, "ONE\nCONCERN.", 286, 24, [236, 184], { size: 48 }); },
  (s, f) => { const p = at(f); calm(s, whole(f), dusk, "w4", { angle: -0.2, chalk: "#5a4258" }); cone(s, f, 280, 250, -20, 520, "cone4");
    kevin(s, { x: f.x + 306, y: f.y + 314, k: 60, turn: -0.3, tilt: 0.06, mood: "scream", look: [-0.08, 0.06], sweat: 4, id: "k4", arms: [{ pts: [[-0.95, 2.1], [-1.7, 2.7], [-2.1, 1.7]], spread: 1.9 }, { pts: [[0.95, 2.1], [1.7, 2.7], [2.0, 1.7]], spread: 1.9 }] });
    desk(s, f, 442, "d4"); tuft(s, f.x + 90, f.y + 428, 34, "tuft4");
    talk(s, f, "WHOSE HAIR\nIS THIS?", 10, 12, [-14, 200], { size: 38, from: 0.2 }); talk(s, f, "IT WAS\nONE PAT!", 310, 90, [330, 242], { size: 36 }); },
  (s, f) => { const p = at(f); calm(s, whole(f), wine, "w5", { angle: 0.3, chalk: "#a3475c" }); cone(s, f, 190, 270, -20, 540, "cone5");
    dog(s, { x: f.x + 176, y: f.y + 268, k: 110, tilt: -0.1, mood: "hurt", look: [0.03, -0.02], ears: 1, id: "g5", w: 6 });
    talk(s, f, "THERE\nWERE\nTREATS,\nKEVIN.", 374, 66, [266, 316], { size: 47 }); },
];
stage.pages([(s) => { K.title(s, "ANNUAL REVIEW", { W, y: 32, size: 62, ink: "#8b2c43" });
  panels({ x: 38, y: 116, w: W - 76, h: H - 146, gutter: 20, slant: 3, rows: [{ height: 0.95, cells: [1] }, { height: 1, cells: [1, 1] }, { height: 1.2, cells: [0.86, 1] }] }).forEach((f, i) => { art[i](s.view({ within: f, seed: "panel" + i }), f); s.contour(f, { color: word, width: 5.5, vary: 1, breaks: 0.02, seed: "frame" + i }); });
}]);
