// The Fireflies Walked Him Home: a small bear is lost in the night wood, and the fireflies take the shape he knows best.
import { arc, blob, createStage, curve, ellipse, limb, makeRng, poly, quadruped, rect, scatter, skins, union } from "./engine/index.js";
import { hand } from "./engine/hand.js";

const W = 1000, H = 1000;
const s = await createStage({ width: W, height: H, seed: "firefly-bear", paper: "#efe9cf" }), h = hand(s), bare = h.bare({ amount: 0.9, seed: "torn" });
const line = "#06231f";

h.ground(s, rect(-30, -30, W + 60, H + 60), ["#12463c", "#18564a", "#0d3831"], { seed: "night wood", angle: 1.3, busy: 0.05, chalk: 0.1, without: bare });
s.wash(ellipse(470, 560, 420, 330), { color: "#2f7d5c", soft: 90, opacity: 0.7, patches: 0, seed: "their light" });
const trunk = (x, w, lean, c, id, foot) => h.thing(s, limb([[x + lean, -40], [x + lean * 0.4, foot / 2], [x, foot - 50], [x + w * 0.1, foot]], [w * 0.75, w * 0.85, w, w * 1.7], { cap: 0 }), c, { seed: "trunk" + id, angle: 1.5, light: false, without: bare });
[[90, 34], [236, 24], [404, 30], [560, 22], [726, 32], [842, 24]].forEach(([x, w], i) => trunk(x, w, (i % 3 - 1) * 16, ["#1d6553", "#236f5b"], "far" + i, 790));
h.ground(s, blob([[-30, 800, 1], [300, 776], [640, 800], [W + 30, 770, 1], [W + 30, H + 30, 1], [-30, H + 30, 1]]), ["#1b5a42", "#26704e", "#114636", "#3a8558"], { seed: "forest floor", angle: 0.03, busy: 0.55, chalk: 0.6, without: bare });

// Hundreds of them, holding one big shape.
const m = quadruped({ x: 380, y: 850, height: 410, build: { like: "bear" }, stance: "walk", facing: 1 }), her = union([m.body, m.neck, m.head, m.earNear, m.earFar, m.frontNear, m.hindNear, m.feet.frontNear, m.feet.hindNear]), farLegs = [union([m.frontFar, m.feet.frontFar]), union([m.hindFar, m.feet.hindFar])];
farLegs.forEach((l, i) => { s.wash(l, { color: "#b98435", soft: 14, opacity: 0.6, patches: 0, family: 0, seed: "far glow" + i }); s.dabs(scatter(l, 18, { gap: 15, seed: "far flies" + i }), { color: "#f0c04a", size: [6, 12], squash: 0.85, tooth: 0.2, seed: "far flies" + i }); });
s.wash([her], { color: "#e8a23a", soft: 40, opacity: 0.55, patches: 0, family: 0, seed: "glow of her" });
s.wash([her], { color: ["#f0b23c", "#e39a34", "#f7c654"], soft: 12, opacity: 0.8, patches: 0, family: 0, seed: "warmth of her" });
h.rub(s, her, "#f6cf52", { seed: "her side", angle: 0.35, press: 0.62, film: 0.12, width: 13, within: her });
s.contour(her, { color: "#ffe27a", width: 8, breaks: 0.35, tooth: 0.9, slip: 8, wobble: 7, seed: "her outline" });
const gold = ["#ffe27a", "#fff3b8", "#fbc944"];
s.dabs(scatter(her, 150, { gap: 17, seed: "flies" }), { color: gold, size: [6, 15], squash: 0.85, tooth: 0.2, seed: "flies" });
s.stroke(curve([[m.eye[0] - 14, m.eye[1] - 2], [m.eye[0], m.eye[1] + 9], [m.eye[0] + 14, m.eye[1] - 1]]), { color: "#7a4a10", width: 8, tooth: 0.2, seed: "her kind eye" });
s.dabs([[m.nose[0] - 6, m.nose[1]]], { color: "#7a4a10", size: 26, squash: 0.75, tooth: 0.1, seed: "her nose" });
s.dabs([[70, 470], [120, 440], [190, 420], [250, 446], [330, 452], [420, 430], [500, 410], [590, 380], [650, 350], [30, 560], [22, 660], [790, 420], [830, 500], [820, 600], [700, 700], [760, 660], [716, 780], [330, 760], [420, 740], [520, 750], [30, 760], [250, 800], [500, 860]], { color: gold, size: [6, 14], squash: 0.85, tooth: 0.2, seed: "edge flies" });
// The late ones, hurrying to take their places.
s.dabs([[60, 420], [110, 520], [40, 640], [180, 330], [300, 250], [420, 210], [560, 260], [860, 330], [930, 470], [900, 620], [960, 250], [760, 210], [84, 250], [650, 130], [350, 120]], { color: gold, size: [7, 15], squash: 0.85, tooth: 0.2, seed: "late flies" });
h.loose(s, [curve([[60, 420], [90, 460], [170, 440]]), curve([[300, 250], [330, 300], [310, 360]]), curve([[930, 470], [880, 500], [850, 470]])], "#e9c04a", { seed: "flight", width: 5, press: 0.6 });

// The small bear, looking up.
h.rub(s, blob([[690, 912], [830, 898], [960, 912], [930, 936], [710, 936]]), "#06231f", { seed: "his shadow", angle: 0, press: 0.75 });
const c = quadruped({ x: 800, y: 920, height: 142, build: { like: "bear", head: 0.62 }, stance: "walk", facing: 1 });
h.subject(s, [union([c.frontFar, c.feet.frontFar]), union([c.hindFar, c.feet.hindFar])], { color: ["#4a2a22"], line, seed: "cub far", light: false });
h.subject(s, union([c.body, c.neck, c.head, c.earNear, c.earFar, c.frontNear, c.hindNear, c.feet.frontNear, c.feet.hindNear, c.tail]), { color: ["#7c4630", "#8f5638", "#683828"], line, seed: "cub", light: "#f2b45a", free: 0.6, width: 6 });
s.dabs([[...c.eye]], { color: "#120a08", size: 9, squash: 0.95, tooth: 0, seed: "cub eye" });
s.dabs([[c.nose[0] - 3, c.nose[1]]], { color: "#120a08", size: 13, squash: 0.8, tooth: 0, seed: "cub nose" });
const gr = makeRng("ferns");
[[70, 980, 9], [250, 960, 7], [470, 990, 9], [930, 984, 9]].forEach(([x, y, n], i) => s.stroke(Array.from({ length: n }, (_, k) => { const t = k / n - 0.5, l = 40 + 44 * gr(); return curve([[x + t * 60, y], [x + t * 90, y - l * 0.6], [x + t * 150, y - l]]); }), { color: i % 2 ? "#6fb27a" : "#3f9468", width: 8, pressure: 0.7, tooth: 0.9, taper: 0.5, seed: "ferns" + i }));
s.render();
