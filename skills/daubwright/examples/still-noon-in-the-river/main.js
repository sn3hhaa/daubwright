// Noon in the River: a buffalo up to its chest in green water at midday, an egret on its back, in a hot pink frame.
import { blob, createStage, curve, ellipse, limb, poly, union } from "./engine/index.js";
import { hand } from "./engine/hand.js";

const pencil = (s, lines, color, o = {}) => { s.stroke(lines, { color, width: 2.4, tooth: 0.35, wobble: 1.6, taper: 0.2, pressure: 0.85, ...o }); return s; };
const W = 1200, H = 1500, hot = "#fb3a72", plum = "#3d1230";
const s = await createStage({ width: W, height: H, seed: "noon in the river", paper: hot }), h = hand(s);
s.wash(poly([[-20, -20], [W + 20, -20], [W + 20, H + 20], [-20, H + 20]]), { color: [hot, "#ff5a78", "#ee2466"], patches: 0.3, pooling: 0.5, mottle: 1, variation: 1, family: 0.12, angle: 1.2, seed: "hot" });
const arch = (d) => { const R = 455 - d, p = []; for (let i = 0; i <= 40; i++) { const a = Math.PI + (i / 40) * Math.PI; p.push([600 + Math.cos(a) * R, 590 + Math.sin(a) * R]); } return [[600 - R, 1370 - d], ...p, [600 + R, 1370 - d]]; };
const inner = poly(arch(0));
// frame, only drawn
pencil(s, [poly(arch(-14)), poly(arch(-34)), poly([[62, 62], [1138, 60], [1140, 1440], [60, 1442]]), poly([[82, 84], [1118, 80], [1120, 1420], [82, 1420]])], plum, { width: 3.6, seed: "frame" });
for (const m of [1, -1]) pencil(s, [curve([[600 + m * 520, 84], [600 + m * 370, 220]]), curve([[600 + m * 520, 120], [600 + m * 392, 244]]), curve([[600 + m * 490, 84], [600 + m * 350, 200]])], plum, { width: 3.2, seed: "corner" + m });
h.rub(s, blob([[1150, 1460], [820, 1455], [900, 1425], [1140, 1400]]), "#ff9a7e", { seed: "hot chalk b", angle: -0.1, press: 0.5, width: 14, film: 0.3 });
h.rub(s, blob([[70, 110], [300, 100], [190, 260], [90, 420]]), "#ff8aa0", { seed: "hot chalk c", angle: -0.9, press: 0.42, width: 16, film: 0.2 });
const HZ = 700, WL = 1085;
const sky = poly([[100, 100], [1100, 100], [1100, HZ + 20], [100, HZ + 20]]), bank = blob([[90, 640], [220, 600], [330, 622], [480, 580], [640, 610], [800, 560], [930, 600], [1110, 560], [1110, 760], [90, 770]]), water = poly([[90, 745], [1110, 745], [1110, 1400], [90, 1400]]);
h.brush(s, sky, ["#f7e7b4", "#fbeec6", "#f3dca0", "#f9e2b4"], { seed: "sky", n: 105, len: [170, 340], wid: [54, 96], angle: 0.12, jitter: 0.3, dry: 0.25, within: inner });
s.wash(blob([[160, 480], [420, 500], [760, 470], [1060, 520], [1060, 650], [140, 650]]), { color: ["#ffb36a", "#ff9c80"], soft: 50, opacity: 0.55, patches: 0, mottle: 1, within: inner, seed: "haze" });
h.brush(s, sky, ["#f9d27a", "#ffe9b8", "#f7b98a", "#fff3d0"], { seed: "sky dry", n: 38, len: [120, 300], wid: [16, 40], angle: 0.1, jitter: 0.25, dry: 0.55, within: inner });
h.brush(s, blob([[300, 330], [420, 260], [560, 280], [640, 230], [800, 270], [900, 350], [700, 380], [420, 385]]), ["#fff7e2", "#fdf0d0"], { seed: "cloud", n: 26, len: [80, 170], wid: [36, 66], angle: -0.2, dry: 0.3, within: inner });
h.rub(s, blob([[340, 330], [500, 270], [660, 250], [840, 290], [700, 340], [480, 360]]), "#ffffff", { seed: "cloud chalk", angle: -0.2, press: 0.7, width: 16, within: inner });
h.brush(s, blob([[90, 690], [1110, 680], [1110, 760], [90, 770]]), ["#17443c", "#1f5a45"], { seed: "bank foot", n: 34, len: [120, 240], wid: [30, 54], angle: 0.03, jitter: 0.12, within: inner });
h.brush(s, bank, ["#1f5a45", "#2f7350", "#17443c", "#5a8f4c"], { seed: "bank", n: 90, len: [70, 150], wid: [34, 66], angle: (x) => -0.6 + Math.sin(x / 70) * 0.8, jitter: 0.4, bow: 0.25, within: inner });
h.brush(s, water, ["#3aa394", "#58b8a0", "#2b8a86", "#8fd0ad", "#45aa9c"], { seed: "water", n: 200, len: [140, 340], wid: [18, 46], angle: 0.02, jitter: 0.07, dry: 0.25, taper: true, within: inner });
h.rub(s, blob([[150, 770], [1050, 770], [1050, 880], [150, 920]]), "#f4f3c4", { seed: "far glitter", angle: 0, press: 0.55, width: 12, film: 0.12, within: inner });

const flow = (x, y) => (x < 420 ? 1.0 : x > 860 ? 1.2 : 0.15 + (y - 700) / 600);
const body = blob([[420, 700], [500, 668], [620, 694], [760, 690], [870, 672], [950, 712], [990, 800], [1000, 940], [996, WL + 10, 1], [350, WL + 10, 1], [336, 960], [372, 850], [372, 760]]);
const head = blob([[330, 632], [280, 656], [240, 720], [196, 790], [160, 836], [152, 876], [176, 906], [222, 908], [268, 880], [330, 856], [396, 838], [430, 770], [400, 676]]);
const farHorn = limb([[318, 640], [372, 574], [440, 540], [500, 490], [518, 424]], [48, 46, 36, 22, 4]);
// reflection
h.brush(s, blob([[280, WL + 10], [950, WL + 10], [910, WL + 110], [770, WL + 190], [560, WL + 210], [400, WL + 120]]), ["#2c3a4c", "#3b2c46", "#2a5c66", "#4c3a58"], { seed: "refl", n: 42, len: [90, 260], wid: [12, 26], angle: 0, jitter: 0.05, within: inner });
const a = s.view({ x: -52 });
a.wash(farHorn, { color: ["#4a3a48"], patches: 0, pooling: 0, rough: 0.15, wobble: 1.5, seed: "far horn" });
a.wash(body, { color: ["#33283c", "#2b2434"], patches: 0.5, family: 0.35, pooling: 0.7, mottle: 1, rough: 0.4, wobble: 3, seed: "body" });
h.brush(a, body, ["#3b3046", "#4a3c52", "#2a2130", "#54455a"], { seed: "hide", n: 60, len: [110, 220], wid: [34, 62], angle: flow, jitter: 0.18, dry: 0.3 });
h.brush(a, blob([[430, 706], [520, 682], [640, 704], [780, 700], [880, 686], [940, 730], [860, 760], [700, 762], [520, 750]]), ["#8d7f98", "#a596a6", "#766a86"], { seed: "back light", n: 26, len: [90, 190], wid: [18, 36], angle: 0.05, jitter: 0.15, dry: 0.3, within: body });
h.brush(a, blob([[430, 700], [520, 676], [640, 698], [780, 694], [900, 680], [950, 720], [780, 726], [560, 720]]), ["#ffc9a0", "#ff9f8c", "#f4dcc8"], { seed: "sun on the back", n: 13, len: [70, 170], wid: [8, 18], angle: 0.05, jitter: 0.12, dry: 0.45, within: body });
h.brush(a, blob([[860, 760], [930, 760], [960, 900], [940, 1040], [880, 1000]]), ["#6c5c74", "#7d6c80"], { seed: "thigh", n: 9, len: [90, 180], wid: [20, 36], angle: 1.35, jitter: 0.15, within: body });
h.brush(a, blob([[480, 800], [620, 840], [760, 850], [800, 980], [620, 1040], [470, 980]]), ["#4d3f57", "#463850"], { seed: "ribs", n: 9, len: [150, 240], wid: [26, 40], angle: 1.3, jitter: 0.08, within: body });
a.wash(head, { color: ["#3a2f42", "#2f2738"], patches: 0.15, family: 0.1, pooling: 0, rough: 0.2, wobble: 1.6, seed: "head" });
h.brush(a, blob([[320, 650], [280, 670], [230, 750], [180, 830], [210, 850], [290, 770], [350, 700]]), ["#8d7f98", "#a596a6", "#6f6280"], { seed: "nose light", n: 13, len: [60, 120], wid: [16, 30], angle: 2.2, jitter: 0.15, within: head });
h.brush(a, blob([[150, 840], [200, 826], [232, 870], [210, 912], [160, 904]]), ["#1f1a26", "#4b4050"], { seed: "muzzle", n: 8, len: [30, 60], wid: [14, 24], angle: 0.6, within: head });
h.brush(a, blob([[290, 800], [400, 760], [420, 830], [330, 862], [270, 872]]), ["#231b2b", "#2b2232"], { seed: "jaw", n: 8, len: [70, 120], wid: [20, 36], angle: -0.35, within: head });
const horn = limb([[322, 664], [392, 640], [474, 622], [548, 572], [586, 488]], [66, 62, 46, 28, 4]);
a.wash(horn, { color: ["#5a4a50", "#6b5a5c"], patches: 0.2, family: 0.05, pooling: 0, rough: 0.15, wobble: 1.5, seed: "horn" });
a.wash([limb([[340, 646], [410, 622], [480, 602], [540, 556], [574, 500]], [14, 18, 13, 8, 2])], { color: "#d9c3b0", patches: 0, dry: 0.15, seed: "horn light" });
a.wash([[352, .9], [384, .8], [416, .7], [446, .6]].map(([x, k]) => limb([[x, 632 - (x - 352) * .15], [x + 10, 662 - (x - 352) * .2]], [5 * k, 4 * k])), { color: "#2b2030", patches: 0, seed: "horn rings" });
a.wash(blob([[352, 700], [400, 690], [470, 712], [506, 742, 1], [440, 752], [380, 740]]), { color: ["#4c3d50", "#5d4c5e"], patches: 0.1, pooling: 0, rough: 0.2, wobble: 1.5, seed: "ear" });
a.wash(blob([[384, 710], [430, 712], [486, 738, 1], [420, 734]]), { color: "#b0707e", patches: 0, seed: "ear in" });
a.dabs([[176, 850]], { color: "#0f0a12", size: 18, squash: 0.6, angle: -0.7, tooth: 0, seed: "nostril" });
a.stroke(curve([[164, 888], [200, 886], [236, 872]]), { color: "#120d16", width: 5, tooth: 0.1, seed: "mouth" });
h.brush(a, blob([[480, 740], [700, 740], [920, 740], [960, 900], [880, 1000], [640, 960]]), ["#8f7c98", "#6c5a76", "#a78f9f"], { seed: "hide dry", n: 22, len: [90, 200], wid: [14, 34], angle: 1.25, jitter: 0.14, dry: 0.6, opacity: 0.8, taper: true, within: body });
h.rub(a, blob([[380, 860], [560, 940], [780, 1000], [980, 980], [980, 1090], [360, 1090]]), "#1b1026", { seed: "belly dark", angle: 0.2, press: 0.6, film: 0.5, width: 14, within: body });
h.rub(a, blob([[330, 900], [420, 860], [450, 1000], [380, 1080], [340, 1040]]), "#3aa394", { seed: "river light", angle: 1.2, press: 0.5, film: 0.15, width: 11, within: body });
h.rub(a, blob([[290, 660], [340, 700], [240, 800], [180, 850], [190, 790]]), "#ffd2ac", { seed: "face chalk", angle: 2.2, press: 0.6, film: 0, width: 9, within: head });
h.edge(a, body, "#ff8a6a", { width: 5, breaks: 0.6, tooth: 0.85, seed: "hot edge", without: [head, horn, blob([[300, WL - 20], [1060, WL - 20], [1060, WL + 60], [300, WL + 60]])] });
h.brush(a, horn, ["#8b7672", "#b59d8c", "#4b3b46"], { seed: "horn strokes", n: 16, len: [60, 130], wid: [7, 16], angle: (x) => (x < 480 ? -0.18 : -0.8), jitter: 0.1, dry: 0.4, taper: true });
h.brush(a, farHorn, ["#6a5560", "#35283a"], { seed: "far horn strokes", n: 10, len: [50, 110], wid: [7, 14], angle: -0.7, jitter: 0.15, dry: 0.4, taper: true });
h.edge(a, horn, plum, { width: 4, breaks: 0.45, tooth: 0.6, slip: 3, wobble: 2.5, seed: "horn line" });
a.wash(ellipse(273, 731, 13, 8.5, 0.75), { color: "#120d16", patches: 0, rough: 0, wobble: 0.4, seed: "eye again" });
a.stroke([curve([[254, 726], [272, 716], [292, 730]]), curve([[262, 748], [280, 746], [294, 738]])], { color: "#241a2c", width: 5, tooth: 0.3, seed: "lids" });
h.edge(a, head, plum, { width: 5, breaks: 0.45, seed: "head line", without: horn });
// water closing round it
h.brush(s, blob([[240, WL - 14], [1000, WL - 14], [1010, WL + 30], [230, WL + 30]]), ["#d9f0cf", "#8fd0ad", "#3aa394"], { seed: "wake", n: 26, len: [60, 200], wid: [7, 15], angle: 0, jitter: 0.04, within: inner });
h.rub(s, blob([[260, WL - 4], [980, WL - 10], [1000, WL + 26], [300, WL + 34]]), "#fffbe0", { seed: "wake chalk", angle: 0, press: 0.75, film: 0.1, width: 10, within: inner });
h.loose(s, [curve([[190, 1200], [340, 1188], [470, 1206]]), curve([[620, 1318], [820, 1300], [1000, 1322]]), curve([[760, 1180], [900, 1172], [1020, 1186]])], "#e6f7d4", { seed: "ripples", width: 9, press: 0.65 });
// the egret, looking the other way
const eg = blob([[668, 636], [700, 590], [752, 556], [800, 552], [826, 580], [812, 622], [768, 654], [712, 664], [640, 668, 1]]);
a.wash([limb([[752, 650], [748, 700]], [7, 6]), limb([[776, 646], [780, 698]], [7, 6])], { color: "#231b20", patches: 0, seed: "legs" });
a.wash([eg, limb([[806, 590], [838, 540], [812, 490], [806, 446], [832, 420]], [46, 30, 20, 17, 22]), ellipse(838, 418, 23, 15, 0.1)], { color: ["#fffaf0", "#fbf1e2"], patches: 0.1, pooling: 0, family: 0, seed: "egret" });
h.brush(a, blob([[660, 650], [720, 622], [800, 610], [790, 640], [720, 662]]), ["#c9bfd0", "#dcd2da"], { seed: "egret shade", n: 7, len: [50, 90], wid: [10, 18], angle: -0.3, within: eg });
a.wash(blob([[854, 408], [900, 420], [928, 430, 1], [890, 432], [856, 426]]), { color: "#ffb524", patches: 0, seed: "bill" });
a.dabs([[850, 414]], { color: "#1a1016", size: 6, tooth: 0, seed: "egret eye" });
h.rub(a, blob([[690, 610], [760, 566], [820, 570], [790, 620]]), "#ffffff", { seed: "egret chalk", angle: -0.5, press: 0.8, width: 9, film: 0.2, within: eg });
h.edge(a, union([eg, limb([[806, 590], [838, 540], [812, 490], [806, 446], [832, 420]], [46, 30, 20, 17, 22])], { smooth: 1 }), "#7a4a62", { width: 3.6, breaks: 0.55, tooth: 0.7, slip: 3, wobble: 2.5, seed: "egret line" });
pencil(a, [curve([[430, 694], [510, 660], [630, 686], [760, 682]]), curve([[196, 782], [236, 714], [274, 650]]), curve([[1000, 830], [1012, 950], [1004, 1070]])], plum, { width: 3, seed: "drawing" });
s.render();
