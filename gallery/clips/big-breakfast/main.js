// Big Breakfast: a rhinoceros waits on the low end of a seesaw; a very small bird outweighs him.
import { blob, createStage, currents, curve, ellipse, limb, makeRng, poly, puppet, reach, skeleton, solve, union } from "./engine/index.js";
import { hand } from "./engine/hand.js";

const W = 1200, H = 1500, FPS = 24, SECONDS = 8, N = FPS * SECONDS, TAU = Math.PI * 2;
const stage = await createStage({ scale: 0.9, width: W, height: H, seed: "big breakfast", paper: "#f8ead4" }), h = hand(stage), bare = h.bare({ amount: 1, seed: "torn" });
const clamp = (v) => Math.max(0, Math.min(1, v)), ease = (t) => t * t * (3 - 2 * t), soft = (t) => t * t * t * (t * (6 * t - 15) + 10), mix = (a, b, t) => a + (b - a) * t;
const span = (f, a, b) => clamp((f - a) / (b - a)), hump = (f, a, b, c, d) => ease(span(f, a, b)) * (1 - ease(span(f, c, d)));
const turn = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
const single = (poses) => Object.fromEntries(Object.keys(poses).map((n) => [n, { poses: [n], holds: 1, repeat: true }]));
const HZ = 1212, PX = 640, PY = 1120, TILT = 0.5, SEAT = -328, PERCH = 432;

{ const s = stage.plane("sky", { depth: 0 });
h.ground(s, poly([[-30, -30], [W + 30, -30], [W + 30, HZ + 30], [-30, HZ + 30]]), ["#ee6a62", "#f58270", "#e4545a", "#f79a80"], { seed: "sky", angle: -0.3, busy: 0.3, chalk: 0.35, without: bare });
s.wash(blob([[-60, 760], [320, 660], [760, 700], [1260, 560], [1260, 1230], [-60, 1230]]), { color: ["#ff8a3a", "#ffa04c", "#f9742e"], soft: 100, opacity: 0.85, patches: 0, mottle: 1, seed: "heat" });
s.wash(blob([[520, 820], [760, 700], [1080, 740], [1180, 960], [1060, 1190], [560, 1190], [470, 1000]]), { color: ["#ffc074", "#ffd292"], soft: 90, opacity: 0.95, patches: 0, family: 0, mottle: 0.6, seed: "low light" });
h.brush(s, blob([[-20, 60], [500, -20], [1220, 40], [1220, 300], [640, 330], [-20, 470]]), ["#f9a28e", "#d9434f", "#f27a5c", "#ffb79a"], { seed: "high strokes", n: 30, len: [220, 460], wid: [26, 66], angle: -0.3, jitter: 0.12, dry: 0.5, opacity: 0.6, taper: true, without: bare });
h.brush(s, blob([[-20, 560], [500, 480], [1220, 330], [1220, 700], [640, 800], [-20, 900]]), ["#ff9f5e", "#f3665a", "#ffb98a", "#e8544a"], { seed: "mid strokes", n: 34, len: [200, 440], wid: [20, 56], angle: -0.2, jitter: 0.12, dry: 0.5, opacity: 0.6, taper: true });
h.brush(s, blob([[-20, 960], [1220, 860], [1220, 1160], [-20, 1170]]), ["#ffb35c", "#ff8440", "#ffd08a", "#f26a3c"], { seed: "low strokes", n: 26, len: [220, 460], wid: [16, 44], angle: -0.06, jitter: 0.07, dry: 0.5, opacity: 0.65, taper: true });
}
{ const s = stage.plane("sky paint", { depth: 0.1 }), glow = blob([[470, 860], [760, 740], [1100, 770], [1230, 960], [1120, 1200], [520, 1200], [430, 1020]]);
s.wash(glow, { color: ["#ffb877", "#ffc68e", "#ffae6c"], soft: 80, patches: 0, family: 0, mottle: 0.15, variation: 0.4, opacity: 1, seed: "glow" });
s.oil(poly([[-30, 30], [W + 30, -30], [W + 30, 640], [-30, 800]]), { color: (x, y) => (y + x * 0.25 < 330 ? ["#d8405a", "#ec5f66", "#f58a80"] : ["#e85a58", "#f57a58", "#ff9a6a"]), flow: currents({ base: -0.26, wave: 0.22, size: 620, seed: "wind" }), width: [18, 42], length: [150, 330], cover: 0.13, ridge: 0.4, dry: 0.75, opacity: 0.5, without: bare, seed: "high paint" });
s.oil(blob([[-60, 800, 1], [300, 760], [800, 720], [W + 60, 640, 1], [W + 60, HZ + 10, 1], [-60, HZ + 10, 1]]), { color: (x, y) => (Math.hypot((x - 820) / 1.2, y - 1000) < 330 ? ["#ffb56c", "#ffc998", "#ffd7ae"] : ["#f9743a", "#ff9142", "#ffa95a"]), flow: currents({ base: -0.07, wave: 0.12, size: 460, seed: "low" }), width: [14, 34], length: [140, 320], cover: 0.17, ridge: 0.4, dry: 0.75, opacity: 0.55, seed: "low paint" }); }
const clouds = [[[[60, 300], [330, 210], [620, 190]], ["#ffd7b0", "#ffb59a"]], [[[700, 470], [930, 380], [1170, 350]], ["#ffe0b4", "#ffc08e"]], [[[640, 150], [860, 100], [1080, 110]], ["#ffc4a6", "#ffdcc0"]]].map(([l, c], i) => { const s = stage.plane("cloud" + i, { depth: 0.2 + i * 0.01 }); h.sweep(s, curve(l), c, { seed: "cloud" + i, count: 6, spread: 70, press: 0.6 }); return s; });

const r = makeRng("meadow");
const blades = (list, lean = 0) => list.map(([x, y, l, w]) => { const b = r.range(-0.35, 0.35) + lean; return limb([[x, y + 8], [x + l * b * 0.4, y - l * 0.55], [x + l * b, y - l]], [w, w * 0.8, w * 0.1]); });
{ const s = stage.plane("meadow", { depth: 1 });
const field = blob([[-60, HZ + 6, 1], [260, HZ - 12], [620, HZ + 2], [960, HZ - 14], [W + 60, HZ + 4, 1], [W + 60, H + 40, 1], [-60, H + 40, 1]]);
s.wash(blades(Array.from({ length: 150 }, () => [r.range(-20, W + 20), HZ + r.range(-4, 14), r.range(18, 52), r.range(6, 13)])), { color: ["#0f5a5a", "#1a7068", "#0c4650"], patches: 0, rough: 0.5, seed: "far blades" });
h.ground(s, field, ["#0f5f60", "#187469", "#0b4752", "#2a8c78"], { seed: "field", angle: -0.05, busy: 0.7, chalk: 0.45, without: bare });
h.brush(s, field, ["#0a3f4a", "#1d7f72", "#0e5558", "#3aa088"], { seed: "field strokes", n: 80, len: [70, 190], wid: [12, 34], taper: true, angle: (x) => -1.25 + 0.5 * Math.sin(x / 210), jitter: 0.35, dry: 0.35, bow: 0.2, opacity: 0.8, without: bare });
s.oil(field, { color: (x, y) => (y < HZ + 60 ? ["#1a7068", "#2a8c78", "#4aa58a"] : y < HZ + 170 ? ["#0f5a5c", "#187469", "#2a8c78"] : ["#0a3f4a", "#0f5a5c", "#1d7f72"]), flow: (x, y) => -1.25 + 0.5 * Math.sin(x / 210) + (y < HZ + 60 ? 1.0 : 0), width: [9, 20], length: [60, 150], cover: 0.3, ridge: 0.45, dry: 0.45, opacity: 0.8, without: bare, seed: "field paint" });
h.brush(s, blob([[480, HZ + 20], [1220, HZ + 10], [1220, HZ + 90], [560, HZ + 110]]), ["#e8a35c", "#7fb48a", "#f0b878"], { seed: "light on grass", n: 14, len: [90, 220], wid: [6, 15], taper: true, angle: -0.03, jitter: 0.08, dry: 0.5, opacity: 0.6 });
h.rub(s, blob([[40, 1400], [330, 1380], [700, 1410], [1100, 1385], [1160, 1450], [500, 1480], [90, 1470]]), "#58b596", { seed: "meadow chalk", angle: -1.2, press: 0.45, film: 0.05, width: 13 });
}
// Shadows are their own pictures, so that they can part from what casts them.
const shadowOf = (w, t, seed) => { const l = stage.layer({ w: w + 160, h: t + 160, seed }); l.wash(ellipse(w / 2 + 80, t / 2 + 80, w / 2, t / 2), { color: "#062c38", soft: 22, patches: 0, pooling: 0, family: 0, seed }); h.rub(l, ellipse(w / 2 + 80, t / 2 + 80, w / 2.1, t / 2.2), "#07323c", { seed: seed + "c", angle: -0.05, press: 0.6, film: 0, width: 12 }); return [l, [w / 2 + 80, t / 2 + 80]]; };
const shadePlane = stage.plane("shade", { depth: 1.2 }), [bigS, bigA] = shadowOf(520, 66, "his shade"), [smallS, smallA] = shadowOf(110, 22, "bird shade");
const hisShade = shadePlane.sprite(bigS, { x: 300, y: 1378, anchor: bigA, opacity: 0.8 }), birdShade = shadePlane.sprite(smallS, { x: 1020, y: 1372, anchor: smallA, opacity: 0 });

// The plank, painted level, and its trestle.
const wood = ["#b9713a", "#cd8848", "#a45d30"], PL = 1040, pl = stage.layer({ w: PL + 60, h: 130, seed: "plank" });
{ const plank = blob([[30, 46, 1], [300, 42], [700, 45], [PL + 28, 42, 1], [PL + 32, 82, 1], [720, 86], [320, 83], [28, 86, 1]]);
h.model(pl, plank, { coat: wood, strokes: ["#e0a462", "#9a5429", "#c67f42", "#d4935a"], n: 26, len: [140, 330], wid: [7, 16], angle: 0, dry: 0.4, shade: poly([[20, 70], [PL + 40, 70], [PL + 40, 96], [20, 96]]), dark: "#6e3820", lit: poly([[20, 38], [PL + 40, 38], [PL + 40, 54], [20, 54]]), light: "#ffdca4", seed: "plank" });
pl.oil(plank, { color: (x, y) => (y < 58 ? ["#d99a58", "#f0bd7c", "#c98246"] : ["#8a4a28", "#b06a38", "#9a5429"]), flow: 0, width: [6, 12], length: [70, 190], cover: 0.8, ridge: 0.6, jitter: 0.05, seed: "plank paint" });
h.edge(pl, plank, "#5e2f1c", { width: 4.4, breaks: 0.35, seed: "plank line" }); }
const plank = stage.plane("plank", { depth: 2.5 }).sprite(pl, { x: PX, y: PY, anchor: [PL / 2 + 30, 64] });
{ const s = stage.plane("trestle", { depth: 2.6 });
h.rub(s, blob([[500, 1370], [780, 1366], [820, 1400], [480, 1404]]), "#062c38", { seed: "trestle shade", angle: 0, press: 0.8, film: 0.7 });
const stand = blob([[612, 1108, 1], [640, 1092], [668, 1108, 1], [716, 1240], [764, 1384, 1], [712, 1392, 1], [676, 1300], [604, 1300], [568, 1392, 1], [516, 1384, 1], [566, 1240]]);
h.model(s, stand, { coat: ["#8c3f2c", "#a24c32", "#74322a"], strokes: ["#c0623c", "#6a2c26", "#a8543a"], n: 22, len: [90, 190], wid: [12, 26], angle: (x) => (x < PX ? -1.22 : 1.22), dry: 0.35, shade: blob([[520, 1390], [600, 1130], [640, 1130], [600, 1390]]), dark: "#4c1f1e", lit: blob([[650, 1100], [690, 1120], [765, 1380], [735, 1384]]), light: "#ffb486", seed: "stand" });
s.oil(stand, { color: (x) => (x < PX ? ["#6a2c26", "#8c3f2c", "#7a352b"] : ["#a24c32", "#c8683e", "#e08a54"]), flow: (x) => (x < PX ? -1.22 : 1.22), width: [8, 17], length: [50, 120], cover: 0.8, ridge: 0.7, seed: "stand paint" });
h.edge(s, stand, "#451b1a", { width: 4.6, breaks: 0.4, seed: "stand line" });
s.dabs([[PX, PY]], { color: "#3f1a18", size: 26, squash: 0.95, tooth: 0.2, seed: "bolt" }); s.stroke(curve([[632, 1112], [641, 1109], [649, 1114]]), { color: "#ffcf9c", width: 4, seed: "bolt light" });
s.wash(blades([[520, 1400, 46, 12], [548, 1404, 34, 10], [585, 1402, 40, 11], [700, 1404, 38, 11], [738, 1402, 52, 12], [768, 1398, 36, 10], [500, 1396, 30, 9]]), { color: ["#1d7f72", "#0e5558"], patches: 0, rough: 0.5, seed: "stand grass" });
}

// The rhinoceros, painted once with the plank level. O is where he sits.
const OX = 470, OY = 770, BOX = { w: 1160, h: 1020 }, P = (l) => l.map(([x, y, c]) => [OX + x, OY + y, ...(c ? [c] : [])]), B = (...l) => blob(P(l)), C = (...l) => curve(P(l));
const HA = 0.4, HS = 1.16, head = ([x, y, c]) => { const q = turn([x * HS, y * HS], HA); return [OX + 84 + q[0], OY - 432 + q[1], ...(c ? [c] : [])]; }, HB = (...l) => blob(l.map(head)), HC = (...l) => curve(l.map(head));
const plum = ["#79616d", "#6a5260", "#8a717a"], line = "#3c2630", light = "#ffd3b4";
const torso = B([-40, 14], [-150, 6], [-222, -50], [-248, -140], [-232, -250], [-176, -368], [-92, -456], [10, -500], [96, -492], [170, -420], [222, -330], [236, -250], [222, -160], [176, -70], [100, 4]);
const skull = HB([-60, -62], [-6, -82], [44, -80], [84, -76], [128, -58], [180, -50], [226, -52], [276, -46], [304, -18], [308, 24], [298, 52], [270, 74], [222, 82], [164, 88], [110, 106], [50, 112], [0, 100], [-70, 60]);
const horn = HB([186, -44, 1], [204, -88], [228, -146], [262, -214, 1], [272, -150], [276, -92], [292, -30, 1], [240, -26]), horn2 = HB([106, -58, 1], [128, -94], [152, -122, 1], [166, -90], [180, -44, 1], [146, -42]);
const around = (cx, cy, k) => (x, y) => Math.atan2((x - OX - cx) * k, -(y - OY - cy)) ;
const whole = union([torso, skull], { smooth: 4, name: "rhino" });
// One light for the whole animal: warm on his back, deep under the belly. Every part takes its colour from it, so that the joints do not show.
const TONES = [["#432635", "#543242", "#613e4d"], ["#5a3d4c", "#6d4d5d", "#795867"], ["#735360", "#866570", "#94727b"], ["#8d6f78", "#a48288", "#b59292"], ["#b38f90", "#cda69d", "#dfb8a5"]];
const tone = (v) => TONES[Math.max(0, Math.min(4, Math.round(v)))], warmed = (list, x, y) => (Math.sin(x / 47 + y / 61) * Math.sin(x / 83 - y / 39) > 0.62 ? [...list, "#a8675f"] : list);
const onBody = (x, y) => { const a = (x - OX + 10) / 250, b = (y - OY + 230) / 270; return 1.95 - 2.0 * b - 0.35 * a; };
const over = around(60, 90, 0.75); // his strokes run up his back and over, as on a barrel, and never close into a ring
const hide = (s, q, light, flow, o = {}) => { s.oil(q, { color: (x, y) => warmed(tone(light(x, y)), x, y), flow, width: [12, 27], length: [55, 150], cover: 0.95, ridge: 0.6, jitter: 0.22, vary: 0.6, dry: 0.25, edge: 3, ...o }); };
const limbOf = (s, q, { light, flow, seed }) => hide(s, q, light, flow, { width: [10, 22], length: [45, 120], seed });
const paintBody = (s) => {
  for (const [q, id] of [[horn, "horn"], [horn2, "horn2"]]) { h.model(s, q, { coat: ["#e6cda6", "#cfae86", "#f2dfbc"], strokes: ["#b98f6c", "#fff0d2", "#d9b98e"], n: 12, len: [40, 90], wid: [7, 15], angle: -1.0, dry: 0.35, seed: id }); h.edge(s, q, "#6e4736", { width: 4, breaks: 0.3, seed: id + " line" }); }
  const flowHead = currents({ base: over, along: [{ line: HC([-40, -20], [80, -10], [200, 0], [320, 10]), reach: 130, pull: 2 }] });
  hide(s, torso, onBody, over, { seed: "hide" });
  hide(s, skull, (x, y) => { const [a, b] = turn([x - OX - 84, y - OY + 432], -HA), m = clamp((a + 40) / 130); return mix(onBody(x, y), 2.5 - 2.4 * (b - 12) / 80, m); }, flowHead, { seed: "head", width: [9, 21], length: [40, 110] });
  // folds: a dark dry stroke with a lit one beside it
  const fold = (pts, w, id) => { s.wash(limb(P(pts), [w * 0.2, w * 1.3, w * 1.1, w * 0.1].slice(0, pts.length)), { color: ["#4a3341", "#553d4b"], patches: 0, dry: 0.3, rough: 0.8, wobble: 4, opacity: 0.85, within: whole, seed: id }); h.loose(s, curve(P(pts.map(([x, y]) => [x - 13, y - 5]))), "#e0b6a8", { seed: id + " lit", width: 7, press: 0.5, within: whole }); };
  fold([[30, -500], [66, -420], [118, -350], [186, -306]], 15, "neck fold"); fold([[-60, -400], [-24, -320], [-18, -230], [16, -160]], 14, "shoulder fold"); fold([[-240, -210], [-160, -232], [-90, -214], [-40, -160]], 14, "rump fold");
  h.rub(s, HB([-20, -84], [60, -84], [130, -60], [156, -54], [120, -44], [60, -52]), light, { seed: "brow chalk", angle: HA, press: 0.65, film: 0.1, width: 11, within: skull });
  h.rub(s, B([-236, -260], [-180, -380], [-90, -470], [-70, -430], [-150, -330], [-196, -230]), "#ffb99c", { seed: "back chalk", angle: -1.0, press: 0.6, film: 0.05, width: 13, within: whole });
  // face
  s.wash(HB([92, -22, 1], [103, -31], [116, -31], [127, -21, 1], [115, -15], [102, -15]), { color: ["#62495a", "#594252"], patches: 0, seed: "socket" });
  s.wash(ellipse(...head([110, -23]), 6.6, 6.2, 0), { color: "#1e1218", patches: 0, wobble: 0.3, rough: 0, seed: "eye" }); s.dabs([head([113, -27])], { color: "#fbeee0", size: 3, squash: 0.95, tooth: 0, seed: "glint" });
  s.stroke([HC([86, -24], [100, -34], [118, -34], [132, -23]), HC([80, -36], [100, -47], [126, -44]), HC([92, -8], [108, -4], [124, -9])], { color: line, width: 3.8, tooth: 0.4, taper: 0.8, seed: "lids" });
  s.wash(HB([262, -8], [274, -16], [284, -6], [276, 4], [264, 4]), { color: line, patches: 0, seed: "nostril" });
  s.stroke([HC([304, 34], [272, 46], [232, 48], [196, 54]), HC([194, 46], [190, 56], [196, 64])], { color: line, width: 6, tooth: 0.4, taper: 0.6, seed: "mouth" });
  h.edge(s, whole, line, { width: 6.4, breaks: 0.32, slip: 5, seed: "outline" });
  h.edge(s, whole, "#ffcaa2", { width: 5, breaks: 0.6, slip: 8, tooth: 0.85, seed: "lit edge", without: B([-260, -170], [-100, -200], [240, -300], [420, -280], [420, 40], [-260, 40]) });
};
const ear = HB([-8, -66, 1], [-24, -98], [-22, -132], [-4, -158, 1], [14, -130], [20, -98], [16, -68, 1]), earFar = HB([24, -66, 1], [16, -96], [24, -126], [42, -144, 1], [52, -120], [52, -92], [44, -68, 1]);
const paintEar = (q, far) => (s) => { h.model(s, q, { coat: far ? ["#5c4553", "#523b49"] : plum, strokes: far ? ["#6b5362"] : ["#957b86", "#5b4453"], n: 6, len: [40, 80], wid: [10, 18], angle: -1.2, seed: "ear" + far }); if (!far) s.wash(HB([0, -82, 1], [-11, -104], [-8, -128], [-1, -144, 1], [7, -124], [10, -102]), { color: ["#b37a7c", "#8f5f68"], dry: 0.2, patches: 0, seed: "inner ear" }); h.edge(s, q, line, { width: 5, breaks: 0.3, seed: "ear line" + far }); };
const nails = (s, x, y, id) => s.wash([[-6, 0], [28, 3], [58, 0]].map(([a, b], i) => B([x + a - 13, y + b + 10], [x + a - 9, y + b - 10], [x + a + 5, y + b - 13], [x + a + 14, y + b - 4], [x + a + 14, y + b + 10])), { color: ["#e2c4a4", "#c9a286"], patches: 0, dry: 0.15, seed: "nails" + id });
const hind = B([-150, -40], [-150, -120], [-90, -186], [0, -190], [90, -146], [146, -80], [162, -20], [160, 40], [158, 78], [178, 104], [176, 130], [120, 138], [62, 136], [46, 118], [54, 70], [44, 26], [-10, 22], [-90, 10]);
const paintHind = (far) => (s) => { const dx = far ? 0 : 0;
  limbOf(s, hind, { light: (x, y) => { const v = 1.9 - 1.5 * (y - OY + 90) / 110, low = 1.1 + 1.4 * (x - OX - 90) / 60, m = clamp((y - OY + 60) / 70), a = mix(mix(onBody(x, y), v, clamp((x - OX + 130) / 90)), low, m); return far ? a * 0.4 - 0.4 : a; }, flow: (x, y) => (y > OY - 10 && x > OX + 30 ? 1.5 : around(30, 130, 0.8)(x, y)), seed: "hind" + far });
  if (!far) { s.stroke([C([64, 84], [104, 94], [150, 84]), C([56, 24], [90, 38], [130, 32])], { color: line, width: 5, tooth: 0.5, taper: 0.8, seed: "ankle" }); }
  nails(s, 98, 124, "hind" + far);
  h.edge(s, hind, line, { width: 5.8, breaks: 0.34, seed: "hind line" + far, without: B([-190, -100], [-120, -110], [-60, -60], [20, 0], [30, 40], [-190, 60]) }); };
const fore = B([-6, -300], [30, -372], [104, -404], [174, -350], [196, -250], [206, -170], [222, -100], [232, -44], [262, -24], [264, 0], [210, 4], [150, 2], [138, -16], [142, -70], [116, -140], [50, -214]);
const paintFore = (far) => (s) => {
  limbOf(s, fore, { light: (x, y) => { const mid = mix(100, 200, clamp((y - OY + 330) / 320)), a = mix(onBody(x, y), 1.7 + 1.5 * (x - OX - mid) / 60, clamp((y - OY + 360) / 150)); return far ? a * 0.4 - 0.3 : a; }, flow: (x, y) => (y < OY - 290 ? mix(over(x, y), 1.2, clamp((y - OY + 400) / 110)) : 1.25), seed: "fore" + far });
  if (!far) s.stroke([C([150, -44], [188, -34], [232, -46]), C([112, -168], [150, -160], [194, -176])], { color: line, width: 5, tooth: 0.5, taper: 0.8, seed: "wrist" });
  nails(s, 186, -10, "fore" + far);
  h.edge(s, fore, line, { width: 5.8, breaks: 0.34, seed: "fore line" + far, without: B([-60, -230], [40, -222], [150, -290], [230, -290], [230, -440], [-60, -440]) }); };
const tail = limb(P([[-226, -70], [-268, -40], [-284, 10], [-280, 52]]), [30, 18, 13, 10]);
const paintTail = (s) => { h.model(s, tail, { coat: ["#6a5260", "#574050"], n: 0, seed: "tail" }); s.wash([limb(P([[-280, 40], [-290, 72], [-286, 100]]), [12, 16, 2]), limb(P([[-279, 40], [-274, 74], [-266, 92]]), [10, 13, 2])], { color: ["#3c2630"], patches: 0, dry: 0.3, seed: "tuft" }); h.edge(s, tail, line, { width: 4.4, breaks: 0.3, seed: "tail line" }); };

const J = (x, y) => [OX + x, OY + y], FAR = [44, -10];
const rig = skeleton({ seat: { at: J(0, 0), tip: J(-10, -200) }, chest: { parent: "seat", at: J(-10, -200), tip: J(40, -380) }, neck: { parent: "chest", at: J(40, -380), tip: J(100, -420) }, head: { parent: "neck", at: J(100, -420), tip: J(390, -300) },
  ear: { parent: "head", at: head([14, -76]), tip: head([6, -180]) }, thigh: { parent: "seat", at: J(-50, -90), tip: J(104, -30) }, shin: { parent: "thigh", at: J(104, -30), tip: J(104, 96) }, foot: { parent: "shin", at: J(104, 96), tip: J(176, 124) },
  arm: { parent: "chest", at: J(110, -310), tip: J(158, -160) }, wrist: { parent: "arm", at: J(158, -160), tip: J(186, -24) }, hoof: { parent: "wrist", at: J(186, -24), tip: J(262, -14) }, tail: { parent: "seat", at: J(-226, -70), tip: J(-284, 10) }, tuft: { parent: "tail", at: J(-284, 10), tip: J(-286, 90) } });

/* ---------- time ---------- */
const LAND = 34, TIP = 48, DOWN = 92, HOP = 124, DROP = 127, BUMP = 143;
const ring = (f, at, amp, speed, fade) => (f < at ? 0 : amp * Math.exp(-(f - at) / fade) * Math.sin((f - at) * speed));
// -1 he is down, 1 the bird is down
const level = (f) => { let v = -1;
  if (f >= LAND) v += 0.05 * ease(span(f, LAND, LAND + 6)) ;
  if (f >= TIP) v = mix(-0.95, 1, soft(span(f, TIP, DOWN)));
  if (f >= DOWN) v -= Math.abs(ring(f, DOWN, 0.05, 0.42, 6));
  if (f >= HOP) v = 1 - 0.03 * span(f, HOP, DROP);
  if (f >= DROP) v = mix(0.97, -1, span(f, DROP, BUMP) ** 2.1);
  if (f >= BUMP) v = -1 + Math.abs(ring(f, BUMP, 0.085, 0.36, 6)) * (1 - ease(span(f, 166, 178)));
  return v; };
const theta = (f) => TILT * level(((f % N) + N) % N), G = (f) => ((f % N) + N) % N;
const up = (f) => (level(G(f)) + 1) / 2;
const hisPose = (f) => { const t = theta(f), u = up(f), air = ease(clamp(u * 4)), hit = f >= BUMP ? Math.exp(-(f - BUMP) / 5) * Math.sin(Math.min(1, (f - BUMP + 1) / 3) * Math.PI / 2) * (1 - ease(span(f, 166, 178))) : 0;
  const lag = (t - theta(f - 3)) * (f < 3 ? 0 : 1), breath = Math.sin(f / N * TAU * 3), body = t * 0.68, look = 0.2 * hump(f, 58, 88, 126, 140), greet = -0.13 * hump(f, 14, 30, 50, 66), sag = 0.16 * hit;
  const swing = air * (0.16 * Math.sin((f - TIP) * 0.26) * hump(f, 60, 80, 112, 128) + 0.1 * Math.sin((f - TIP) * 0.26 + 1) * hump(f, 60, 76, 112, 128)) - lag * 1.6;
  let p = { seat: { rotate: body, sy: 1 - 0.05 * hit }, chest: { rotate: 0.02 * hit, sy: 1 + 0.006 * breath }, neck: 0.4 * (look + greet + sag) + 0.01 * breath, head: 0.6 * (look + greet) + sag - lag * 0.5,
    ear: 0.28 * hump(f, 8, 11, 12, 16) - 0.35 * hump(f, 180, 183, 184, 188) - lag * 2.2 + 0.4 * hit, thigh: 0.05 * air, shin: -body - 0.05 * air + swing, foot: 0.42 * air + swing * 0.6, tail: -body * 0.8 + 0.1 * Math.sin(f / N * TAU * 2) + swing * 0.5, tuft: 0.14 * Math.sin(f / N * TAU * 2 - 0.9) + swing };
  const goal = turn([190, -30], t); p = reach(rig, p, ["arm", "wrist"], J(...goal), -1);
  const at = solve(rig, p).transforms.wrist, have = Math.atan2(at[1], at[0]); return { ...p, hoof: t - have }; };
const poses = {}, called = Array.from({ length: N }, (_, f) => { const p = hisPose(f), key = JSON.stringify(p, (k, v) => (typeof v === "number" ? Math.round(v * 400) / 400 : v)); const old = Object.keys(poses).find((n) => poses[n].key === key); if (old) return old; poses["f" + f] = Object.assign({ ...p }); Object.defineProperty(poses["f" + f], "key", { value: key, enumerable: false }); return "f" + f; });
const part = (bones, fill, stiffness = 3) => ({ bones, stiffness, fill });
const farSheet = puppet(stage, { rig, box: BOX, anchor: [OX, OY], parts: { tail: part(["tail", "tuft"], paintTail), hind: part(["thigh", "shin", "foot"], paintHind(true)), }, poses, boil: 1, seed: "far" });
const foreFarSheet = puppet(stage, { rig, box: BOX, anchor: [OX, OY], parts: { earFar: part(["ear"], paintEar(earFar, true)), fore: part(["arm", "wrist", "hoof"], (s) => { const v = s.view({ x: 48, y: -4 }); paintFore(true)(v); }) }, poses, boil: 1, seed: "far fore" });
const nearSheet = puppet(stage, { rig, box: BOX, anchor: [OX, OY], parts: { body: part(["seat", "chest", "neck", "head"], paintBody), ear: part(["ear"], paintEar(ear, false)), hind: part(["thigh", "shin", "foot"], paintHind(false)), fore: part(["arm", "wrist", "hoof"], paintFore(false)) }, poses, boil: 1, seed: "near" });
const far = stage.actor({ plane: stage.plane("far legs", { depth: 2 }), at: [0, 0], sheet: farSheet, clips: single(poses) }), foreFar = stage.actor({ plane: stage.plane("far fore", { depth: 2.9 }), at: [0, 0], sheet: foreFarSheet, clips: single(poses) }), near = stage.actor({ plane: stage.plane("near", { depth: 3 }), at: [0, 0], sheet: nearSheet, clips: single(poses) });

// The bird: facing left, feet at (150, 214).
const puffy = (k) => blob(Array.from({ length: 26 }, (_, i) => { const a = i / 26 * TAU, m = i % 2 ? 1 + 0.13 * k : 1 - 0.02 * k, w = (a > 2.4 && a < 4 ? 1 : 1.04); return [150 + 52 * (1 + 0.24 * k) * m * w * Math.cos(a), 152 + 50 * (1 + 0.2 * k) * m * Math.sin(a)]; }));
const paintBird = ({ wing = null, puff = 0, look = 0, shut = false }) => (s) => {
  const body = puffy(puff), q = ([x, y, c]) => { const [a, b] = turn([x - 150, y - 152], look); return [150 + a, 152 + b, ...(c ? [c] : [])]; }, out = 1 + 0.12 * puff, fly = wing !== null;
  if (fly) s.wash(limb([[158, 130], [176, 130 + wing * 46], [200, 130 + wing * 84]], [20, 34, 5]), { color: ["#d98a14", "#c87a10"], patches: 0, seed: "far wing" });
  s.wash([limb([[190, 150], [222, 144 - 8 * puff], [246, 134 - 12 * puff]], [30, 24, 16])], { color: ["#e59a18", "#c9800f"], patches: 0, dry: 0.15, seed: "tail" });
  s.stroke((fly ? [[[140, 196], [150, 212], [160, 218]], [[160, 196], [170, 210], [180, 215]]] : [[[138, 194], [137, 216]], [[162, 194], [163, 216]], [[122, 219], [137, 215], [149, 219]], [[148, 220], [163, 215], [175, 219]]]).map((l) => curve(l)), { color: "#a8481c", width: 5.5, tooth: 0.1, wobble: 0.6, taper: 0.1, seed: "legs" });
  h.model(s, body, { coat: ["#ffd21f", "#ffdd3c", "#fbc414"], strokes: ["#fff07a", "#f7b50e", "#ffe04a"], n: 16, len: [24, 52], wid: [8, 17], angle: 0.9, dry: 0.3, shade: blob([[110, 180], [150, 196], [200, 170], [206, 200], [150, 214], [104, 204]]), dark: "#d98a14", lit: blob([[112, 116], [150, 100], [180, 112], [150, 126], [116, 140]]), light: "#fffbd0", seed: "bird" });
  s.oil(body, { color: (x, y) => (y < 128 ? ["#ffe85a", "#fff3a0", "#ffdd30"] : y > 176 ? ["#e59a14", "#f5b71a", "#ffcc22"] : ["#ffcf18", "#ffdd3c", "#ffe75c"]), flow: (x, y) => Math.atan2(x - 150, -(y - 152)), width: [6, 12], length: [16, 38], cover: 0.9, ridge: 0.8, edge: 2, seed: "bird paint" });
  s.wash(blob([q([106, 138, 1]), q([78 - 6 * (out - 1), 150, 1]), q([104, 160, 1])]), { color: ["#f0601e", "#d94a18"], patches: 0, wobble: 0.6, seed: "beak" });
  if (shut) s.stroke(curve([q([116, 134]), q([123, 138]), q([131, 134])]), { color: "#5a2c10", width: 4.4, tooth: 0.1, seed: "shut" }); else s.dabs([q([123, 135])], { color: "#2c160c", size: 11, squash: 0.95, tooth: 0, seed: "eye" });
  const w = fly ? limb([[152, 142], [168, 142 + wing * 48], [188, 142 + wing * 92]], [28, 42, 5]) : blob([[148, 142], [172, 134 - 8 * puff], [198, 146 - 10 * puff], [214 + 8 * puff, 168 - 14 * puff, 1], [186, 178], [158, 168]]);
  h.model(s, w, { coat: ["#f3a716", "#e6930f"], strokes: ["#ffca3a", "#d07f0c"], n: 7, len: [24, 46], wid: [6, 12], angle: fly ? 1.2 * Math.sign(wing || 1) : 0.4, seed: "wing" });
  h.edge(s, w, "#9a5608", { width: 3.4, breaks: 0.35, seed: "wing line" }); h.edge(s, body, "#a8620a", { width: 4, breaks: 0.35, slip: 3, seed: "bird line" });
};
const birdPoses = { sit: paintBird({}), see: paintBird({ look: 0.45 }), blink: paintBird({ look: 0.45, shut: true }), p1: paintBird({ puff: 0.45, look: 0.2, shut: true }), p2: paintBird({ puff: 1, look: 0.1, shut: true }), p3: paintBird({ puff: 0.8, look: -0.1, shut: true }), w0: paintBird({ wing: -1 }), w1: paintBird({ wing: -0.3 }), w2: paintBird({ wing: 0.7 }) };
const birdSheet = { box: { w: 300, h: 270 }, anchor: [150, 219], boil: 1, poses: birdPoses }, bird = stage.actor({ plane: stage.plane("bird", { depth: 3.2 }), at: [0, 0], sheet: birdSheet, clips: single(birdPoses) });

// Dust from under him.
const puffs = [0, 1, 2].map((i) => { const l = stage.layer({ w: 280, h: 240, seed: "puff" + i }), rr = makeRng("puff" + i), q = blob(Array.from({ length: 11 }, (_, k) => { const a = k / 11 * TAU, m = rr.range(0.82, 1.12); return [140 + 92 * m * Math.cos(a), 120 + 74 * m * Math.sin(a)]; }));
  l.wash(q, { color: ["#e9b68c", "#f5cfa4", "#dca27e"], soft: 34, patches: 0, pooling: 0, family: 0, mottle: 1, opacity: 0.85, seed: "haze" });
  l.oil(q, { color: (x, y) => (y < 105 ? ["#ffe6c0", "#fbd6ac"] : y < 145 ? ["#f3c499", "#fbd6ac"] : ["#d89c78", "#e6b08a"]), flow: currents({ base: 0, swirls: [{ x: 140, y: 120, r: 90, turn: i % 2 ? 1 : -1, draw: 0.3 }] }), width: [12, 26], length: [40, 90], cover: 0.4, ridge: 0.3, dry: 0.6, edge: 14, opacity: 0.25, seed: "curl" });
  h.rub(l, blob([[70, 90], [140, 56], [210, 88], [190, 118], [100, 122]]), "#fff0d6", { seed: "chalk", angle: -0.5, press: 0.35, film: 0.05, width: 12, within: q }); return l; });
const dustPlane = stage.plane("dust", { depth: 4 }), dust = [[-1, 235, 62, 0.95, 0], [-1, 170, 105, 0.75, 1], [-1, 95, 40, 0.8, 0], [-1, 300, 26, 0.6, 3], [1, 150, 48, 0.85, 0], [1, 215, 88, 0.7, 1], [1, 290, 34, 0.62, 2], [1, 50, 30, 0.7, 1]].map(([side, x, y, k, late], i) => ({ side, x, y, k, late, q: dustPlane.sprite(puffs[i % 3], { x: 0, y: 0, anchor: [140, 120], opacity: 0 }) }));

// Tufts in front.
const tuftPlane = stage.plane("tufts", { depth: 5 }), tufts = [[60, 1452, 1.05], [220, 1500, 1.25], [430, 1478, 0.9], [880, 1492, 1.15], [1120, 1470, 1.2], [1010, 1510, 0.9]].map(([x, y, k], i) => { const l = stage.layer({ w: 260, h: 210, seed: "tuft" + i }); const b = blades(Array.from({ length: 13 }, (_, j) => [70 + j * 10 + r.range(-6, 6), 176 + r.range(-6, 6), r.range(60, 140), r.range(9, 17)])); l.wash(b.slice(0, 7), { color: ["#0a3f4a", "#0e5558"], patches: 0, rough: 0.5, seed: "a" }); l.wash(b.slice(7), { color: ["#2a8c78", "#1a7068", "#4aa88c"], patches: 0, dry: 0.15, rough: 0.5, seed: "b" }); return { q: tuftPlane.sprite(l, { x, y, anchor: [130, 180] }), k, i, x }; });

stage.loop({ seconds: SECONDS, fps: FPS, update({ frame: f, phase }) {
  const t = theta(f), [sx, sy] = turn([SEAT, -20], t), u = up(f);
  plank.rotation = t;
  for (const a of [far, foreFar, near]) { a.x = PX + sx; a.y = PY + sy; a.play(called[f]); }
  far.x += 46 * Math.cos(t); far.y += 46 * Math.sin(t) - 8; far.play(called[(f + N - 2) % N]);
  hisShade.opacity = mix(0.85, 0.42, u); hisShade.scaleX = mix(1, 0.72, u); hisShade.x = mix(320, 340, u);
  const [px, py] = turn([PERCH, -20], t), perch = [PX + px, PY + py], GX = 1084, GY = 1398; let x, y, rot = 0, name = "sit", sq = 1, seen = true, flap = ["w0", "w1", "w2", "w1"][Math.floor(f / 2) % 4];
  const land0 = turn([PERCH, -20], theta(0));
  if (f < 8) seen = false;
  else if (f < LAND) { const e = span(f, 8, LAND), k = 1 - (1 - e) ** 1.7; x = mix(1300, PX + land0[0], k); y = mix(470, PY + land0[1], e ** 0.9) - 70 * Math.sin(e * Math.PI) * (1 - e); name = flap; rot = 0.12 * (1 - e); }
  else if (f < HOP) { [x, y] = perch; rot = t * 0.45; sq = 1 - 0.2 * hump(f, LAND, LAND + 2, LAND + 3, LAND + 9) - 0.14 * hump(f, DOWN, DOWN + 2, DOWN + 3, DOWN + 8) - 0.2 * hump(f, HOP - 5, HOP - 1, HOP + 1, HOP + 2); name = f < 62 ? "sit" : f < 104 ? (f >= 84 && f < 87 ? "blink" : "see") : f < 106 ? "p1" : f < 116 ? (Math.floor((f - 106) / 2) % 2 ? "p3" : "p2") : f < 118 ? "p1" : "see"; if (f >= 106 && f < 116) rot += 0.09 * (Math.floor((f - 106) / 2) % 2 ? 1 : -1); }
  else if (f < 134) { const e = span(f, HOP, 134), a = turn([PERCH, -20], theta(HOP)); x = mix(PX + a[0], GX, e); y = mix(PY + a[1], GY, e) - 4 * 105 * e * (1 - e); name = e < 0.8 ? flap : "see"; }
  else if (f < 158) { x = GX; y = GY - 26 * Math.sin(Math.PI * span(f, BUMP + 1, BUMP + 8)); sq = 1 - 0.18 * hump(f, 133, 135, 136, 141) - 0.12 * hump(f, 151, 152, 153, 156) - 0.2 * hump(f, 154, 157, 158, 159); name = f < 146 ? "see" : "sit"; }
  else if (f < 176) { const e = span(f, 158, 176); x = GX + 210 * e ** 1.5; y = GY - 420 * e ** 1.15; name = flap; rot = 0; }
  else seen = false;
  bird.visible = seen; if (seen) { bird.x = x; bird.y = y; bird.rotation = rot; bird.scaleY = sq; bird.scaleX = (f >= 158 ? -1 : 1) * (1 + (1 - sq) * 0.6); bird.play(name); }
  birdShade.x = seen ? x : 1100; birdShade.y = 1400; birdShade.opacity = seen ? 0.75 * clamp(1 - (1400 - y) / 190) : 0;
  dust.forEach(({ side, x: dx, y: dy, k, late, q }) => { const e = (f - BUMP - late) / 32, go = 1 - (1 - clamp(e)) ** 2.6; q.opacity = e >= 0 && e < 1 ? Math.min(1, 0.5 + e * 6) * (1 - ease(clamp((e - 0.3) / 0.7))) : 0; q.x = 300 + side * (70 + dx * go); q.y = 1386 - dy * (0.25 + 1.0 * go); q.scaleX = q.scaleY = k * (0.4 + 0.85 * go); q.rotation = side * 0.5 * go; });
  clouds.forEach((c, i) => { c.x = [16, -20, 13][i] * Math.sin((phase + i * 0.3) * TAU); });
  tufts.forEach(({ q, k, i, x: tx }) => { q.scaleX = q.scaleY = k; q.rotation = 0.05 * Math.sin((phase * 2 + i * 0.21) * TAU) + ring(f, BUMP + 1 + Math.abs(tx - 300) / 160, 0.1 * (tx < 300 ? -1 : 1), 0.5, 7) * (1 - span(f, 176, 190)); });
} }).play();
