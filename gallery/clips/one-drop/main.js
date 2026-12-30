// One drop: a huge elephant waters one tiny flower, far too carefully.
import { blob, createStage, curve, ellipse, limb, makeRng, poly, puppet, union } from "./engine/index.js";
import { hand } from "./engine/hand.js";
import { FPS, LINKS, LONG, N, ROOT, SECONDS, clamp, ease, hump, mix, moved, poseAt, tipAt } from "./motion.js";

const W = 1200, H = 1500, HZ = 1120, TAU = Math.PI * 2;
const stage = await createStage({ scale: 0.9, width: W, height: H, seed: "one drop", paper: "#f7ead2" }), h = hand(stage), bare = h.bare({ amount: 1, seed: "torn b" });
const single = (poses) => Object.fromEntries(Object.keys(poses).map((n) => [n, { poses: [n], holds: 1, repeat: true }]));
const FX = 986, FY = 1310, SIZE = 1.3, OUT = 280, BX = 834, BY = 1318;

// ---- the evening
{ const s = stage.plane("evening", { depth: 0 });
  h.ground(s, poly([[-30, -30], [W + 30, -30], [W + 30, HZ + 30], [-30, HZ + 30]]), ["#ee7d3a", "#e96a36", "#f2904a", "#df5631"], { seed: "air", angle: -0.3, busy: 0.3, chalk: 0.12, without: bare });
  s.wash(ellipse(990, 330, 430, 400), { color: ["#ffb95c", "#ffae50"], soft: 130, opacity: 0.85, patches: 0, family: 0, mottle: 0.25, seed: "heat" });
  h.brush(s, blob([[-30, -30], [W + 30, -30], [W + 30, 150], [760, 170], [420, 130], [-30, 330]]), ["#d9512c", "#e86a35", "#c9452d", "#f28a42"], { seed: "high", n: 40, len: [190, 520], wid: [24, 70], angle: -0.2, jitter: 0.12, dry: 0.4, opacity: 0.7, taper: true, without: bare });
  h.brush(s, blob([[640, 700], [W + 30, 560], [W + 30, HZ], [600, HZ]]), ["#f8b659", "#ef8a3d", "#fccb78", "#e9703a"], { seed: "low bars", n: 34, len: [200, 520], wid: [16, 52], angle: -0.08, jitter: 0.1, dry: 0.4, opacity: 0.8, taper: true });
  h.sweep(s, curve([[620, 250], [820, 160], [1010, 130], [1190, 60]]), ["#ffd894", "#ffb36a"], { seed: "chalk air", count: 6, spread: 90, press: 0.6 });
  const sun = ellipse(1040, 330, 116, 113);
  s.wash(ellipse(1040, 330, 168, 162), { color: ["#ffd07a", "#ffc868"], patches: 0, family: 0, mottle: 0.2, soft: 14, opacity: 0.8, seed: "blaze coat" });
  h.rub(s, ellipse(1040, 330, 172, 165), "#ffe2a0", { seed: "blaze", angle: -0.4, press: 0.55, width: 18, film: 0.05 });
  s.wash(sun, { color: ["#ffe9ae", "#ffe19a", "#fff0c4"], patches: 0, family: 0, pooling: 0.25, mottle: 0.15, variation: 0.5, wobble: 5, rough: 0.7, seed: "sun" });
  h.rub(s, blob([[960, 300], [1040, 238], [1120, 280], [1090, 330], [990, 350]]), "#fffdf4", { seed: "sun chalk", angle: -0.4, press: 0.7, width: 14, within: sun });
}
// The sun leans on the flower: long dry strokes of light that come and go.
const rays = stage.plane("rays", { depth: 0.2 }), beams = [[1.0, 200, 420], [1.18, 190, 560], [1.36, 205, 690], [1.55, 190, 700], [1.74, 205, 600], [1.95, 192, 470], [2.25, 200, 340], [0.72, 200, 300]];
rays.wash(beams.map(([a, from, to]) => limb([0, 0.5, 1].map((t) => { const d = mix(from, to, t), q = a + 0.02 * Math.sin(t * 3 + a * 9); return [1040 + Math.cos(q) * d, 330 + Math.sin(q) * d]; }), [10, 25, 6])), { color: ["#ffe7a6", "#ffd98c"], patches: 0, family: 0, dry: 0.45, rough: 0.7, opacity: 0.85, seed: "beams" });
beams.forEach(([a, from, to], i) => h.loose(rays, curve([[1040 + Math.cos(a + 0.05) * from, 330 + Math.sin(a + 0.05) * from], [1040 + Math.cos(a + 0.04) * to * 0.8, 330 + Math.sin(a + 0.04) * to * 0.8]]), "#fff4cc", { seed: "ray" + i, width: 9, press: 0.75 }));
const hot = stage.plane("hot", { depth: 0.6 }); hot.wash(ellipse(1030, 1316, 190, 52), { color: ["#ffe09a", "#ffd684"], soft: 22, patches: 0, family: 0, mottle: 0.3, opacity: 0.8, seed: "hot" }); h.rub(hot, ellipse(1036, 1318, 170, 42), "#fff2c4", { seed: "hot chalk", angle: 0.02, press: 0.7, film: 0.05, width: 13 });
const earth = blob([[-60, HZ - 6, 1], [260, HZ + 8], [700, HZ - 8], [W + 60, HZ + 6, 1], [W + 60, H + 40, 1], [-60, H + 40, 1]]);
{ const s = stage.plane("earth", { depth: 0.5 });
  h.ground(s, earth, ["#b8452a", "#c95a30", "#a23a2a", "#d9713a"], { seed: "earth", angle: 0.03, busy: 0.6, chalk: 0.4, without: bare });
  h.brush(s, earth, ["#8f3128", "#d66a36", "#b04028", "#e5894a"], { seed: "earth strokes", n: 46, len: [140, 420], wid: [12, 42], taper: true, angle: 0.02, jitter: 0.08, dry: 0.3, opacity: 0.8, without: bare });
  s.wash(ellipse(1060, 1322, 210, 66), { color: ["#f8b860", "#ffcf80"], soft: 34, opacity: 0.85, patches: 0, family: 0, mottle: 1, seed: "pool" });
  h.rub(s, ellipse(1066, 1318, 170, 44), "#ffe0a0", { seed: "pool chalk", angle: 0.02, press: 0.6, film: 0.15, width: 13 });
  const dark = blob([[-60, 1262], [180, 1236], [470, 1246], [700, 1240], [776, 1290], [690, 1338], [430, 1352], [120, 1362], [-60, 1376]]);
  s.wash(dark, { color: ["#5f2130", "#712a30"], soft: 20, opacity: 0.8, patches: 0.4, mottle: 1, seed: "his shadow" });
  h.rub(s, dark, "#4c1a2a", { seed: "his shadow chalk", angle: 0.04, press: 0.55, film: 0.1, width: 15 });
  h.sweep(s, curve([[60, 1440], [420, 1418], [760, 1436], [1160, 1412]]), ["#f0a058", "#ffca80"], { seed: "near dust", count: 5, spread: 44, press: 0.55 }); }

// ---- him, painted once, standing straight; every movement bends this one painting
const C = { coat: ["#8d7289", "#7c637b", "#a0849a"], far: ["#5d465c", "#6a5068", "#523c52"], st: ["#a68b9e", "#735a72", "#bb9aa4", "#8a6e86", "#96748a"], farSt: ["#6f556c", "#503a50", "#7d6076"], dark: "#4b3148", rose: ["#f2a596", "#eb8f88", "#ffc0a0"], light: "#ffd0b4", line: "#3a2436" };
const line = (s, q, o = {}) => h.edge(s, q, C.line, { width: 5.2, breaks: 0.34, slip: 4, ...o });
const torso = blob([[-200, 540], [-170, 400], [-70, 300], [80, 254], [230, 276], [350, 268], [470, 236], [590, 262], [690, 330], [740, 460], [720, 600], [650, 740], [510, 822], [320, 862], [90, 846], [-120, 800], [-210, 700]]);
const leg = (pts, w) => limb(pts, w, { cap: 0 });
const LEGS = {
  hipN: union([ellipse(50, 660, 190, 210, 0.1), leg([[66, 640], [88, 800], [100, 960], [74, 1130], [70, 1270]], [340, 270, 192, 150, 168]), ellipse(76, 1264, 92, 26)]),
  hipF: union([leg([[220, 640], [240, 860], [244, 1010], [228, 1130], [226, 1238]], [220, 200, 160, 134, 150]), ellipse(230, 1232, 82, 24)]),
  armN: union([ellipse(516, 600, 128, 170), leg([[514, 600], [520, 760], [530, 950], [526, 1100], [520, 1270]], [250, 222, 172, 142, 160]), ellipse(527, 1264, 90, 26)]),
  armF: union([leg([[640, 600], [644, 800], [650, 960], [646, 1100], [640, 1240]], [190, 180, 150, 126, 142]), ellipse(647, 1234, 80, 23)]),
};
const paintLeg = (id, far) => (s) => {
  const q = LEGS[id], [cx, top, foot, w] = { hipN: [84, 620, 1284, 90], hipF: [238, 700, 1250, 76], armN: [524, 600, 1284, 84], armF: [645, 660, 1250, 70] }[id], join = far || id === "hipN" ? blob([[-200, 420], [90, 400], [180, 520], [150, 640], [-200, 700]]) : ellipse(520, 580, 240, 220);
  h.model(s, q, { coat: far ? C.far : C.coat, strokes: far ? C.farSt : C.st, angle: 1.52, n: far ? 22 : 34, len: [90, 210], wid: [20, 42], shade: blob([[cx - w * 1.3, 860], [cx - w * 0.3, 900], [cx - w * 0.25, foot], [cx - w * 1.4, foot]]), dark: far ? "#3c2538" : C.dark, seed: id });
  h.brush(s, blob([[cx + w * 0.3, 800], [cx + w * 1.3, 760], [cx + w * 1.1, foot - 30], [cx + w * 0.42, foot - 40]]), far ? ["#94677a", "#a4707c", "#7d5a6e"] : ["#d9989a", "#eaa79c", "#c08a96"], { seed: id + "rose", n: far ? 9 : 14, len: [70, 170], wid: [10, 24], angle: 1.55, jitter: 0.1, dry: 0.45, opacity: 0.8, taper: true, within: q });
  s.oil(q, { color: far ? ["#523c52", "#6a5068", "#7b5d74"] : (x) => (x > cx + w * 0.35 ? ["#c08e98", "#d9a09f", "#9c7c92"] : x < cx - w * 0.5 ? ["#54394f", "#6d5069"] : ["#7c637b", "#957a90", "#a88a9c"]), flow: 1.52, width: [16, 32], length: [80, 180], cover: 0.14, ridge: 0.5, dry: 0.45, vary: 0.25, opacity: 0.8, light: -0.8, edge: 0, within: q, seed: id + "oil" });
  s.wash([-0.62, -0.08, 0.48].map((k, i) => ellipse(cx + k * w + 4, foot - 10 + (i === 1 ? 5 : 0), w * 0.2, 11)), { color: far ? ["#a98592"] : ["#e3bcae", "#d2a49e"], patches: 0, rough: 0.5, within: q, seed: id + "nails" });
  s.stroke([curve([[cx - w * 0.6, 1040], [cx, 1054], [cx + w * 0.7, 1036]]), curve([[cx - w * 0.5, 1072], [cx + 6, 1084], [cx + w * 0.6, 1070]])], { color: far ? "#38222f" : C.dark, width: 5, tooth: 0.8, taper: 0.8, seed: id + "folds" });
  line(s, q, { seed: id + "line", ...(far ? { width: 4 } : { without: join, breaks: 0.2 }) });
};
const paintTorso = (s) => {
  h.model(s, torso, { coat: C.coat, strokes: C.st, angle: (x, y) => (y < 420 ? (x < 80 ? -0.4 : x < 560 ? -0.05 : 0.6) : x > 560 ? 1.1 : 0.1 + (x < 60 ? -0.3 : 0) - (y > 700 ? (x - 260) * 0.0008 : 0)), n: 120, len: [120, 290], wid: [24, 58], shade: blob([[-200, 700], [60, 768], [330, 786], [540, 742], [660, 640], [690, 760], [500, 850], [100, 880], [-200, 850]]), dark: C.dark, lit: blob([[-120, 350], [80, 262], [260, 290], [470, 246], [600, 280], [560, 320], [320, 322], [80, 312], [-110, 400]]), light: C.rose[0], seed: "torso" });
  h.brush(s, blob([[-190, 420], [-80, 296], [80, 250], [230, 270], [350, 262], [470, 230], [600, 262], [560, 330], [330, 350], [80, 340], [-120, 450]]), ["#e39a96", "#f2ab9c", "#cf8f98", "#ffc0a4"], { seed: "rose back", n: 40, len: [110, 260], wid: [14, 34], angle: (x) => (x < 80 ? -0.4 : x < 320 ? 0.05 : -0.12), jitter: 0.12, dry: 0.42, opacity: 0.8, taper: true, within: torso });
  h.brush(s, blob([[140, 560], [330, 520], [460, 600], [440, 720], [260, 740], [150, 680]]), ["#b98694", "#a87a8e", "#c9949a"], { seed: "rose flank", n: 18, len: [110, 230], wid: [16, 36], angle: 0.12, dry: 0.45, opacity: 0.7, taper: true, within: torso });
  h.brush(s, blob([[-60, 460], [160, 400], [400, 400], [420, 500], [200, 540], [-40, 560]]), ["#6b5069", "#7a5c74", "#5f4660"], { seed: "deep flank", n: 14, len: [120, 250], wid: [16, 38], angle: 0.03, dry: 0.5, opacity: 0.65, taper: true, within: torso });
  s.oil(torso, { color: (x, y) => (y < 330 ? ["#c98f96", "#e0a29c", "#a98399"] : y > 720 ? ["#54394f", "#6b4e66", "#5f4259"] : ["#735a72", "#8d7289", "#a2869a", "#b08f9e"]), flow: (x, y) => (y < 420 ? (x < 80 ? -0.35 : x < 500 ? 0 : 0.5) : 0.08 - (y - 420) * 0.0002 * (x - 240) / 100), width: [22, 44], length: [110, 250], cover: 0.15, ridge: 0.55, dry: 0.45, vary: 0.25, opacity: 0.8, light: -0.8, edge: 0, within: torso, seed: "torso oil" });
  h.rub(s, blob([[-40, 330], [100, 268], [300, 290], [480, 244], [600, 276], [480, 300], [300, 330], [60, 330]]), C.light, { seed: "chalk back", angle: -0.05, press: 0.62, film: 0.04, width: 13, within: torso });
  s.stroke([curve([[196, 640], [214, 720], [200, 800]]), curve([[396, 560], [412, 660], [396, 760]]), curve([[430, 600], [438, 680], [430, 740]])], { color: C.dark, width: 6, tooth: 0.85, taper: 0.8, seed: "skin folds" });
  line(s, torso, { seed: "torso line", without: [LEGS.hipN, LEGS.armN] });
  h.edge(s, curve([[-60, 292], [80, 244], [230, 266], [350, 258], [470, 226], [580, 250]]), C.light, { width: 5, breaks: 0.45, tooth: 0.8, slip: 2, seed: "lit back" });
};
// head and trunk are one shape, so nothing shows where they meet
const tx = (t, d) => [ROOT[0] + d, ROOT[1] + t * LONG], wide = (t) => 74 - 46 * Math.min(1, t * 1.12) ** 0.8;
const trunkShape = blob([...[0, 0.12, 0.25, 0.4, 0.55, 0.7, 0.85, 0.96].map((t) => tx(t, wide(t))), [...tx(1.012, 20), 1], tx(1.0, 0), [...tx(1.012, -22), 1], ...[0.96, 0.85, 0.7, 0.55, 0.4, 0.25, 0.12, 0].map((t) => tx(t, -wide(t)))]);
const skull = blob([[560, 400], [590, 300], [650, 234], [716, 216], [772, 244], [826, 312], [872, 396], [908, 480], [916, 560], [890, 640], [800, 640], [792, 676], [760, 700], [724, 676], [664, 640], [600, 570], [562, 490]]);
const headShape = union([skull, trunkShape]);
const paintHead = (s) => {
  h.model(s, headShape, { coat: C.coat, strokes: C.st, angle: (x, y) => (y > 660 ? 1.5 : x > 780 ? 1.15 : y < 380 ? 0.3 : 0.75), n: 84, len: [70, 170], wid: [18, 42], shade: blob([[590, 560], [690, 650], [764, 704], [800, 650], [786, 800], [800, 1000], [812, 1250], [780, 1250], [740, 900], [700, 720], [560, 600]]), dark: C.dark, seed: "head" });
  h.brush(s, trunkShape, ["#b495a4", "#74596f", "#977890", "#c9a0a6"], { seed: "trunk bands", n: 40, len: [44, 104], wid: [10, 22], angle: 0.08, jitter: 0.16, dry: 0.3, opacity: 0.75, taper: true });
  h.brush(s, blob([[640, 240], [720, 208], [790, 246], [880, 380], [926, 520], [900, 700], [886, 960], [868, 1200], [852, 1200], [856, 900], [850, 660], [846, 500], [780, 340], [700, 290]]), ["#e39a96", "#f4ae9e", "#cd8e98", "#ffc4a8"], { seed: "rose head", n: 46, len: [70, 170], wid: [12, 30], angle: (x, y) => (y > 520 ? 1.6 : x > 760 ? 1.1 : 0.2), jitter: 0.14, dry: 0.38, opacity: 0.85, taper: true, within: headShape });
  s.oil(headShape, { color: (x, y) => { const lit = y > 640 ? x > ROOT[0] + 14 : x > 780 + (y - 300) * 0.25; return lit ? ["#dc9f9c", "#efb1a2", "#bd8b98"] : ["#7c637b", "#957a90", "#a88a9c"]; }, flow: (x, y) => (y > 620 ? 1.55 : x > 770 ? 1.12 : 0.5), width: [12, 24], length: [50, 120], cover: 0.14, ridge: 0.5, dry: 0.45, vary: 0.25, opacity: 0.8, light: -0.8, edge: 0, within: headShape, without: ellipse(800, 462, 46, 44), seed: "head oil" });
  h.rub(s, blob([[720, 226], [790, 262], [880, 400], [914, 520], [900, 680], [878, 900], [862, 900], [876, 640], [860, 460], [790, 320]]), C.light, { seed: "chalk brow", angle: 1.2, press: 0.62, film: 0.05, width: 11, within: headShape });
  const r = makeRng("rings"), rings = []; for (let i = 0; i < 25; i++) { const t = 0.06 + (i / 25) * 0.9 + r.range(-0.008, 0.008), w = wide(t), a = i % 3 === 2 ? -0.1 : -0.96, b = i % 3 === 0 ? 0.35 : i % 3 === 1 ? 0.7 : 0.96; rings.push(curve([tx(t, w * a), tx(t + 0.012, w * (a + b) / 2), tx(t - 0.002, w * b)])); }
  s.stroke(rings, { color: C.dark, width: 5, tooth: 0.8, taper: 0.8, pressure: 0.8, seed: "rings" });
  s.wash(ellipse(...tx(1.003, 0), 17, 7), { color: "#3a2234", patches: 0, seed: "nostril" });
  s.stroke([curve([[778, 646], [752, 652], [722, 636]]), curve([[704, 470], [736, 494], [776, 484]])], { color: C.line, width: 5.5, tooth: 0.5, taper: 0.7, seed: "mouth" });
  line(s, headShape, { seed: "head line", without: blob([[540, 380], [600, 300], [650, 420], [640, 600], [560, 600]]) });
  h.edge(s, curve([[700, 218], [770, 246], [826, 314], [872, 398], [908, 486], [914, 560], [900, 660], [886, 780], [876, 900]]), C.light, { width: 5, breaks: 0.4, tooth: 0.8, slip: 2, seed: "lit brow" });
};
const paintTusk = (s) => { const q = limb([[772, 624], [826, 654], [884, 658], [934, 632]], [44, 40, 28, 7]);
  h.model(s, q, { coat: ["#fbe7c8", "#f4d5b0", "#fff3dc"], seed: "tusk" });
  s.contour(q, { color: "#8a5a4a", width: 4, vary: 1.2, tooth: 0.5, breaks: 0.12, slip: 1, wobble: 1.2, overshoot: 2, seed: "tusk line" }); };
const cheek = ellipse(716, 584, 70, 64, 0.3);
const paintCheek = (s) => {
  h.model(s, cheek, { coat: ["#94778c", "#a5879a", "#8a6e85"], strokes: ["#b792a0", "#8a6e86", "#c79da4"], angle: 0.7, n: 16, len: [40, 90], wid: [12, 24], shade: blob([[640, 590], [700, 630], [780, 610], [760, 660], [690, 660], [640, 630]]), dark: "#5c4058", seed: "cheek" });
  h.brush(s, ellipse(728, 572, 44, 36), ["#eaa098", "#f3b0a0", "#d9929a"], { seed: "blush", n: 12, len: [30, 70], wid: [10, 20], angle: 0.5, dry: 0.4, opacity: 0.8, taper: true, within: cheek });
  h.rub(s, ellipse(732, 562, 32, 22), C.light, { seed: "cheek chalk", angle: 0.4, press: 0.55, film: 0.04, width: 8, within: cheek });
  h.edge(s, curve([[652, 560], [656, 610], [694, 646], [742, 644], [780, 606], [784, 572]]), C.line, { width: 5, breaks: 0.15, slip: 2, seed: "cheek line" });
};
const earShape = blob([[676, 350], [640, 292], [560, 262], [470, 276], [392, 334], [350, 430], [352, 540], [392, 640], [446, 722], [500, 784], [540, 770], [566, 690], [606, 610], [660, 540], [690, 450]]);
const paintEar = (s) => {
  h.model(s, earShape, { coat: ["#8a6c82", "#785d75", "#9c7c90"], strokes: ["#ad8a9a", "#6e536b", "#bd929c", "#836680"], angle: (x, y) => Math.atan2(y - 430, x - 700), n: 60, len: [80, 210], wid: [18, 44], shade: blob([[600, 560], [690, 440], [680, 560], [590, 680], [530, 790], [480, 770], [540, 660]]), dark: C.dark, seed: "ear" });
  h.brush(s, blob([[640, 340], [540, 290], [430, 330], [370, 440], [390, 560], [470, 690], [520, 640], [600, 480]]), ["#d08e98", "#c08294", "#e2a09c", "#b27a8e"], { seed: "ear rose", n: 30, len: [70, 190], wid: [14, 34], angle: (x, y) => Math.atan2(y - 430, x - 700), dry: 0.42, opacity: 0.75, taper: true, within: earShape });
  s.oil(earShape, { color: ["#7d6178", "#a5808f", "#c9929a", "#dca49f"], flow: (x, y) => Math.atan2(y - 430, x - 700), width: [16, 32], length: [70, 160], cover: 0.14, ridge: 0.5, dry: 0.45, vary: 0.25, opacity: 0.8, light: -0.8, edge: 0, within: earShape, seed: "ear oil" });
  h.rub(s, blob([[560, 270], [460, 290], [380, 370], [356, 480], [390, 500], [430, 390], [520, 310]]), C.light, { seed: "ear chalk 3", angle: 2.3, press: 0.6, film: 0.05, width: 12, within: earShape });
  s.stroke([curve([[650, 430], [540, 450], [440, 520]]), curve([[640, 480], [560, 560], [500, 660]]), curve([[640, 380], [560, 350], [470, 370]])], { color: "#5c3f58", width: 6, tooth: 0.85, taper: 0.8, seed: "ear folds" });
  line(s, earShape, { width: 6, seed: "ear line", without: ellipse(690, 440, 40, 90) });
};
const far2 = blob([[704, 350], [660, 262], [580, 216], [500, 236], [476, 306], [520, 370], [620, 410]]);
const paintEar2 = (s) => { h.model(s, far2, { coat: ["#6d4f66", "#7d5b70"], strokes: ["#9a6c7c", "#5c4258", "#b07c84"], angle: 0.6, n: 16, len: [60, 130], wid: [14, 30], seed: "ear2" }); line(s, far2, { width: 4.5, seed: "ear2 line" }); };

// the eye: small, brown, and very busy
const EYES = Object.fromEntries(Array.from({ length: N }, (_, f) => ["f" + f, f >= 91 && f < 106 ? "glad" : (f >= 64 && f < 83) ? "narrow" : (f >= 20 && f < 23) || f === 112 || f === 113 ? "shut" : f >= 83 && f < 91 ? "wide" : "open"]));
const ink = (s, on, _, pose) => { const e = EYES[pose], at = (p) => on("head", curve(p)), X = 800 + OUT, Y = 462;
  s.stroke([at([[X - 30, Y - 24], [X - 4, Y - 32], [X + 22, Y - 20]])], { color: C.line, width: 5, tooth: 0.5, taper: 0.8, seed: "brow" });
  if (e === "glad" || e === "shut") return void s.stroke([at(e === "glad" ? [[X - 20, Y + 5], [X - 2, Y - 11], [X + 17, Y + 5]] : [[X - 20, Y - 2], [X, Y + 7], [X + 18, Y]])], { color: "#2a1622", width: 11, tooth: 0.2, taper: 0.4, seed: "lid" });
  const k = { open: 0.85, narrow: 0.5, wide: 1.08 }[e], ring = Array.from({ length: 12 }, (_, i) => [X + Math.cos(i / 12 * TAU) * 14, Y + Math.sin(i / 12 * TAU) * 15 * k]);
  s.wash(on("head", blob(ring)), { color: "#2a1622", patches: 0, family: 0, seed: "eye" });
  s.dabs([on("head", curve([[X + 4, Y - 5 * k], [X + 5, Y]])).pts[0]], { color: "#ffe6cc", size: 6, squash: 0.95, seed: "spark" });
  s.stroke([at([[X - 21, Y - 1], [X - 8, Y - 17 * k], [X + 8, Y - 16 * k], [X + 20, Y + 2]]), at([[X - 16, Y + 14 * k + 5], [X, Y + 17 * k + 5], [X + 14, Y + 12 * k + 4]])], { color: C.line, width: 5, tooth: 0.4, taper: 0.7, seed: "lids" }); };

const TR = Array.from({ length: LINKS }, (_, i) => "t" + i), aside = (paint) => (s) => paint(s.view({ x: OUT, y: 0 }));
const poses = Object.fromEntries(Array.from({ length: N }, (_, f) => ["f" + f, poseAt(f)]));
const him = stage.actor({ plane: stage.plane("him", { depth: 2 }), at: [0, 0], clips: single(poses), sheet: puppet(stage, { rig: moved(OUT), box: { w: W + OUT, h: 1340 }, anchor: [OUT, 0], boil: 1, seed: "him", ink, poses, parts: {
  ear2: { bones: ["ear2"], fill: aside(paintEar2) },
  hipF: { bones: ["hipF", "kneeF", "footHF"], stiffness: 4, fill: aside(paintLeg("hipF", true)) }, armF: { bones: ["armF", "wristF", "footAF"], stiffness: 4, fill: aside(paintLeg("armF", true)) },
  torso: { bones: ["body", "back", "belly", "neck"], fill: aside(paintTorso) },
  hipN: { bones: ["body", "hipN", "kneeN", "footHN"], stiffness: 4, fill: aside(paintLeg("hipN")) }, armN: { bones: ["body", "armN", "wristN", "footAN"], stiffness: 4, fill: aside(paintLeg("armN")) },
  head: { bones: ["head", "skull", "jaw", "cheek", ...TR], fill: aside(paintHead) },
  tusk: { bones: ["head"], fill: aside(paintTusk) }, cheek: { bones: ["cheek"], fill: aside(paintCheek) }, ear: { bones: ["ear", "rim", "lobe"], stiffness: 2, fill: aside(paintEar) },
} }) });

// ---- the small tin bucket: its far side behind the trunk, its near side in front
const tin = ["#cdbfb0", "#b7a79c", "#ded2c0"], pail = blob([[BX - 62, BY - 126, 1], [BX - 30, BY - 114], [BX + 30, BY - 114], [BX + 62, BY - 126, 1], [BX + 55, BY - 60], [BX + 46, BY + 2, 1], [BX, BY + 12], [BX - 46, BY + 2, 1], [BX - 55, BY - 60]]);
{ const s = stage.plane("bucket back", { depth: 1 }), rim = ellipse(BX, BY - 126, 62, 17);
  h.rub(s, blob([[BX - 130, BY - 4], [BX, BY - 14], [BX + 60, BY], [BX + 40, BY + 24], [BX - 120, BY + 26]]), "#6c2228", { seed: "bucket shade", angle: 0.03, press: 0.7, film: 0.5 });
  s.wash(rim, { color: ["#7d5f58", "#694c4a"], patches: 0, seed: "inside" }); s.wash(ellipse(BX + 2, BY - 121, 50, 10), { color: ["#a9cdc4", "#86b4b0"], patches: 0, family: 0, seed: "water" });
  s.contour(ellipse(BX, BY - 126, 62, 17), { color: "#5b433c", width: 4.5, breaks: 0.15, seed: "rim back" });
  s.stroke(curve([[BX - 60, BY - 124], [BX - 66, BY - 170], [BX - 20, BY - 196], [BX + 40, BY - 186], [BX + 60, BY - 124]]), { color: "#5b433c", width: 5, tooth: 0.4, taper: 0.2, seed: "handle" }); }
{ const s = stage.plane("bucket front", { depth: 3 });
  h.model(s, pail, { coat: tin, strokes: ["#efe4d0", "#a3928a", "#c9b4a0", "#f2b98c"], angle: 1.5, n: 16, len: [40, 100], wid: [9, 20], shade: blob([[BX - 66, BY - 126], [BX - 26, BY - 112], [BX - 22, BY + 10], [BX - 54, BY + 6]]), dark: "#6f5350", lit: blob([[BX + 26, BY - 110], [BX + 52, BY - 116], [BX + 40, BY], [BX + 22, BY]]), light: "#fff3da", seed: "pail" });
  s.stroke([curve([[BX - 56, BY - 78], [BX, BY - 66], [BX + 56, BY - 78]]), curve([[BX - 50, BY - 28], [BX, BY - 17], [BX + 50, BY - 28]])], { color: "#7a5f58", width: 4.5, tooth: 0.6, taper: 0.3, seed: "hoops" });
  h.edge(s, pail, "#5b433c", { width: 4.4, breaks: 0.2, slip: 2, seed: "pail line" }); }

// ---- the tiny flower: [how upright, how open]
const flower = (up, open) => (s) => {
  const X = 130, Y = 250, bow = 1 - up, neck = [X + mix(4, 58, bow), Y - mix(134, 76, bow)], mid = [X + mix(-10, 2, bow), Y - mix(66, 74, bow)], look = mix(-0.25, 2.15, bow), stem = curve([[X, Y], mid, [mix(mid[0], neck[0], 0.6), Math.min(mid[1], neck[1]) + mix(14, -16, bow)], neck]);
  s.wash(limb(stem.pts.filter((_, i, l) => i % 3 === 0 || i === l.length - 1), stem.pts.filter((_, i, l) => i % 3 === 0 || i === l.length - 1).map(() => 9)), { color: ["#3f6a35", "#5a823c"], patches: 0, family: 0, seed: "stem" });
  s.wash([[-1, 0.3], [1, 0.1]].map(([m, l]) => limb([[X, Y - 14], [X + m * 26, Y - mix(20, 46, up) - l * 20], [X + m * 50, Y - mix(6, 52, up) - l * 24]], [6, 20, 3])), { color: ["#5a8a3e", "#7ba347", "#446f36"], patches: 0.2, family: 0, seed: "leaves" });
  const petals = 9, R = mix(34, 50, open), spread = mix(0.5, TAU, open), P = (a, r, lift = 0) => { const flat = mix(1, 0.8, open), q = Math.cos(a) * r, k = Math.sin(a) * r * flat - lift; return [neck[0] + q, neck[1] + k]; };
  const list = Array.from({ length: petals }, (_, i) => { const a = look - Math.PI / 2 + ((i + 0.5) / petals - 0.5) * spread, long = R * (1 + 0.12 * Math.sin(i * 2.3)); return limb([P(a, 4), P(a + 0.06, long * 0.62), P(a, long)], [10, mix(17, 27, open), 11]); });
  s.wash(list.filter((_, i) => i % 2), { color: ["#2f58b4", "#3f6cc8"], patches: 0, family: 0, pooling: 0.4, seed: "petals back" });
  s.wash(list.filter((_, i) => !(i % 2)), { color: ["#4b7cd8", "#6c98e6", "#3a66c4"], patches: 0.2, family: 0, pooling: 0.4, seed: "petals" });
  if (open > 0.45) { s.wash(ellipse(neck[0], neck[1], 17 * open, 14 * open), { color: ["#ffe08a", "#fff0b8"], patches: 0, family: 0, seed: "heart" }); s.stroke(list.filter((_, i) => i % 2 === 0).map((_, i) => { const a = look - Math.PI / 2 + ((i * 2 + 0.5) / petals - 0.5) * spread; return curve([P(a, 22), P(a, R * 0.8)]); }), { color: "#cfe0ff", width: 4, tooth: 0.7, taper: 0.7, seed: "petal chalk" }); }
};
// frame, upright, open: it droops, is startled, overshoots, and the sun bends it again
const LIFE = [[0, 0.12, 0.16], [76, 0, 0.06], [82, 0, 0.06], [83, -0.1, 0.04], [85, 0.5, 0.2], [87, 1.12, 0.7], [89, 1.06, 1.06], [91, 0.96, 1], [93, 1, 1], [106, 1, 1], [112, 0.62, 0.62], [120, 0.12, 0.16]];
const life = (f) => { const i = LIFE.findLastIndex(([t]) => f >= t), a = LIFE[i], b = LIFE[i + 1] ?? a, t = ease((f - a[0]) / (b[0] - a[0] || 1)); return [mix(a[1], b[1], t), mix(a[2], b[2], t)]; };
const blooms = Object.fromEntries(Array.from({ length: N }, (_, f) => ["f" + f, flower(...life(f).map((v) => Math.round(v * 50) / 50))]));
const plant = stage.actor({ plane: stage.plane("flower", { depth: 4 }), at: [FX, FY], sheet: { box: { w: 280, h: 270 }, anchor: [130, 250], boil: 1, poses: blooms }, clips: single(blooms) }); plant.scaleX = plant.scaleY = SIZE;

// ---- the drop
const dropLayer = stage.layer({ w: 80, h: 100, seed: "drop" }); { const q = blob([[40, 14, 1], [54, 42], [60, 62], [40, 82], [20, 62], [26, 42]]); dropLayer.wash(q, { color: ["#e4f6f2", "#a8dcdc", "#c6ecea"], patches: 0, family: 0, pooling: 0.6, seed: "drop" }); dropLayer.contour(q, { color: "#3f8790", width: 4, breaks: 0.1, seed: "drop line" }); dropLayer.dabs([[48, 54]], { color: "#ffffff", size: 10, seed: "glint" }); }
const wet = stage.plane("drop", { depth: 5 }), drop = wet.sprite(dropLayer, { x: 0, y: 0, anchor: [40, 14], opacity: 0 });
const LET = 77, HIT = 82, bits = [-2.4, -1.3, -0.4, 0.6, 1.5, 2.5].map((v, i) => { const l = stage.layer({ w: 30, h: 30, seed: "bit" + i }); l.dabs([[15, 15]], { color: i % 2 ? "#ffffff" : "#c6ecea", size: 13 + (i % 3) * 3, seed: "b" }); return { v, up: [7, 13, 17, 11, 15, 8][i], q: wet.sprite(l, { x: 0, y: 0, anchor: [15, 15], opacity: 0 }) }; });

stage.loop({ seconds: SECONDS, fps: FPS, update({ frame: f }) {
  him.play("f" + f); plant.play("f" + f);
  rays.opacity = 0.16 + 0.84 * hump(f, 96, 105, 109, 119.9); hot.opacity = hump(f, 97, 106, 109, 119.9);
  const tip = tipAt(Math.min(f, LET)), grow = ease((f - 66) / 10), fall = clamp((f - LET) / (HIT - LET)), y = mix(tip[1] + 2, FY - 104, fall * fall);
  drop.x = tip[0] + 4; drop.y = y; drop.opacity = f >= 66 && f < HIT ? 1 : 0; drop.scaleX = 0.3 + 0.8 * grow - 0.12 * fall; drop.scaleY = 0.25 + 0.85 * grow + 0.15 * fall;
  bits.forEach(({ v, up, q }) => { const t = f - HIT; q.x = tip[0] + 6 + v * 6.5 * (t + 0.7); q.y = FY - 100 - up * (t + 0.6) + 2.2 * t * t; q.opacity = t >= 0 && t < 7 ? 1 - ease((t - 4) / 3) : 0; });
} }).play();
