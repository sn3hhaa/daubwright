// Noon in the river, moving: nothing happens, very slowly. Then his tail does.
import { blob, brush, drawn, createStage, curve, ellipse, hand, limb, makeRng, pencil, poly, union } from "./shared.js";

const W = 1200, H = 1500, FPS = 12, SECONDS = 8, TAU = Math.PI * 2, hot = "#fb3a72", plum = "#3d1230";
const stage = await createStage({ scale: 0.9, width: W, height: H, seed: "noon in the river", paper: hot }), h = hand(stage), r = makeRng("noon drops");
const clamp = (v) => Math.max(0, Math.min(1, v)), ease = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t, hump = (f, a, b, c, d) => ease(clamp((f - a) / (b - a))) * (1 - ease(clamp((f - c) / (d - c)))), single = (poses) => Object.fromEntries(Object.keys(poses).map((n) => [n, { poses: [n], holds: 1, repeat: true }]));
const turned = (l, [ox, oy], a) => l.map(([x, y, c]) => [ox + (x - ox) * Math.cos(a) - (y - oy) * Math.sin(a), oy + (x - ox) * Math.sin(a) + (y - oy) * Math.cos(a), ...(c ? [c] : [])]);
const arch = (d) => { const R = 455 - d, p = []; for (let i = 0; i <= 40; i++) { const a = Math.PI + (i / 40) * Math.PI; p.push([600 + Math.cos(a) * R, 590 + Math.sin(a) * R]); } return [[600 - R, 1370 - d], ...p, [600 + R, 1370 - d]]; };
const inner = poly(arch(0));
const HZ = 700, WL = 1085;
const sky = poly([[100, 100], [1100, 100], [1100, HZ + 20], [100, HZ + 20]]), bank = blob([[90, 640], [220, 600], [330, 622], [480, 580], [640, 610], [800, 560], [930, 600], [1110, 560], [1110, 760], [90, 770]]), water = poly([[90, 745], [1110, 745], [1110, 1400], [90, 1400]]);
{ const s = stage.plane("noon", { depth: 0 });
s.wash(poly([[-20, -20], [W + 20, -20], [W + 20, H + 20], [-20, H + 20]]), { color: [hot, "#ff5a78", "#ee2466"], patches: 0.3, pooling: 0.5, mottle: 1, variation: 1, family: 0.12, angle: 1.2, seed: "hot" });
// frame, only drawn
pencil(s, [poly(arch(-14)), poly(arch(-34)), poly([[62, 62], [1138, 60], [1140, 1440], [60, 1442]]), poly([[82, 84], [1118, 80], [1120, 1420], [82, 1420]])], plum, { width: 3.6, seed: "frame" });
for (const m of [1, -1]) pencil(s, [curve([[600 + m * 520, 84], [600 + m * 370, 220]]), curve([[600 + m * 520, 120], [600 + m * 392, 244]]), curve([[600 + m * 490, 84], [600 + m * 350, 200]])], plum, { width: 3.2, seed: "corner" + m });
h.rub(s, blob([[1150, 1460], [820, 1455], [900, 1425], [1140, 1400]]), "#ff9a7e", { seed: "hot chalk b", angle: -0.1, press: 0.5, width: 14, film: 0.3 });
h.rub(s, blob([[70, 110], [300, 100], [190, 260], [90, 420]]), "#ff8aa0", { seed: "hot chalk c", angle: -0.9, press: 0.42, width: 16, film: 0.2 });
brush(s, sky, ["#f7e7b4", "#fbeec6", "#f3dca0", "#f9e2b4"], { seed: "sky", n: 105, len: [170, 340], wid: [54, 96], angle: 0.12, jitter: 0.3, dry: 0.25, within: inner });
s.wash(blob([[160, 480], [420, 500], [760, 470], [1060, 520], [1060, 650], [140, 650]]), { color: ["#ffb36a", "#ff9c80"], soft: 50, opacity: 0.55, patches: 0, mottle: 1, within: inner, seed: "haze" });
brush(s, sky, ["#f9d27a", "#ffe9b8", "#f7b98a", "#fff3d0"], { seed: "sky dry", n: 38, len: [120, 300], wid: [16, 40], angle: 0.1, jitter: 0.25, dry: 0.55, within: inner });
brush(s, blob([[300, 330], [420, 260], [560, 280], [640, 230], [800, 270], [900, 350], [700, 380], [420, 385]]), ["#fff7e2", "#fdf0d0"], { seed: "cloud", n: 26, len: [80, 170], wid: [36, 66], angle: -0.2, dry: 0.3, within: inner });
h.rub(s, blob([[340, 330], [500, 270], [660, 250], [840, 290], [700, 340], [480, 360]]), "#ffffff", { seed: "cloud chalk", angle: -0.2, press: 0.7, width: 16, within: inner });
brush(s, blob([[90, 690], [1110, 680], [1110, 760], [90, 770]]), ["#17443c", "#1f5a45"], { seed: "bank foot", n: 34, len: [120, 240], wid: [30, 54], angle: 0.03, jitter: 0.12, within: inner });
brush(s, bank, ["#1f5a45", "#2f7350", "#17443c", "#5a8f4c"], { seed: "bank", n: 90, len: [70, 150], wid: [34, 66], angle: (x) => -0.6 + Math.sin(x / 70) * 0.8, jitter: 0.4, bow: 0.25, within: inner });
brush(s, water, ["#3aa394", "#58b8a0", "#2b8a86", "#8fd0ad", "#45aa9c"], { seed: "water", n: 125, len: [140, 340], wid: [18, 46], angle: 0.02, jitter: 0.07, dry: 0.25, taper: true, within: inner });
}
// The river: most of it stays, some strokes slide over it.
const reach = poly([[172, 775], [1028, 775], [1028, 1348], [172, 1348]]), slides = Array.from({ length: 5 }, (_, i) => { const s = stage.plane("slide" + i, { depth: 0.1 + i * 0.01 }); brush(s, reach, ["#3aa394", "#58b8a0", "#2b8a86", "#8fd0ad", "#45aa9c"], { seed: "slide" + i, n: 17, len: [120, 280], wid: [16, 38], angle: 0.02, jitter: 0.05, dry: 0.25, taper: true, groups: 2 }); return { s, x: [20, -17, 22, -20, 15][i], y: [3, 4, 2, 4, 3][i], n: [1, 2, 1, 1, 2][i], t: i * 0.21 }; });
const glitter = [0, 1].map((i) => { const s = stage.plane("glitter" + i, { depth: 0.2 }); h.rub(s, blob([[150, 770], [1050, 770], [1050, 880], [150, 920]]), "#f4f3c4", { seed: "far glitter" + (i || ""), angle: 0, press: 0.55, width: 12, film: 0.12, within: inner }); return s; });
const refl = [0, 1, 2].map((i) => { const s = stage.plane("reflection" + i, { depth: 0.3 + i * 0.01 }); brush(s, blob([[280, WL + 10], [950, WL + 10], [910, WL + 110], [770, WL + 190], [560, WL + 210], [400, WL + 120]]), ["#2c3a4c", "#3b2c46", "#2a5c66", "#4c3a58"], { seed: "refl" + i, n: 15, len: [90, 260], wid: [12, 26], angle: 0, jitter: 0.05, groups: 2, within: inner }); return s; });
const ripples = [[[190, 1200], [340, 1188], [470, 1206]], [[620, 1318], [820, 1300], [1000, 1322]], [[760, 1180], [900, 1172], [1020, 1186]]].map((l, i) => { const s = stage.plane("ripple" + i, { depth: 2.2 }); h.loose(s, curve(l), "#e6f7d4", { seed: "ripples" + i, width: 9, press: 0.65 }); return s; });
const wakes = [0, 1].map((i) => { const s = stage.plane("wake" + i, { depth: 2 + i * 0.1 }); brush(s, blob([[240, WL - 14], [1000, WL - 14], [1010, WL + 30], [230, WL + 30]]), ["#d9f0cf", "#8fd0ad", "#3aa394"], { seed: "wake" + i, n: 17, len: [60, 200], wid: [7, 15], angle: 0, jitter: 0.04, groups: 2, within: inner }); h.rub(s, blob([[260, WL - 4], [980, WL - 10], [1000, WL + 26], [300, WL + 34]]), "#fffbe0", { seed: "wake chalk" + i, angle: 0, press: 0.6, film: 0.05, width: 10, within: inner }); return s; });

// The buffalo: a body that breathes, a head that nods, an ear and a tail with their own ideas.
const flow = (x, y) => (x < 420 ? 1.0 : x > 860 ? 1.2 : 0.15 + (y - 700) / 600);
const body = blob([[420, 700], [500, 668], [620, 694], [760, 690], [870, 672], [950, 712], [990, 800], [1000, 940], [996, WL + 10, 1], [350, WL + 10, 1], [336, 960], [372, 850], [372, 760]]);
const head = blob([[330, 632], [280, 656], [240, 720], [196, 790], [160, 836], [152, 876], [176, 906], [222, 908], [268, 880], [330, 856], [396, 838], [430, 770], [400, 676]]);
const farHorn = limb([[318, 640], [372, 574], [440, 540], [500, 490], [518, 424]], [48, 46, 36, 22, 4]);
const horn = limb([[322, 664], [392, 640], [474, 622], [548, 572], [586, 488]], [66, 62, 46, 28, 4]);
const bodyActor = stage.actor({ plane: stage.plane("body", { depth: 1 }), at: [600, WL], sheet: { box: { w: W, h: H }, anchor: [600, WL], boil: 1, poses: { still: (s) => { const a = s.view({ x: -52 });
a.wash(body, { color: ["#33283c", "#2b2434"], patches: 0.5, family: 0.35, pooling: 0.7, mottle: 1, rough: 0.4, wobble: 3, seed: "body" });
brush(a, body, ["#3b3046", "#4a3c52", "#2a2130", "#54455a"], { seed: "hide", n: 60, len: [110, 220], wid: [34, 62], angle: flow, jitter: 0.18, dry: 0.3 });
brush(a, blob([[430, 706], [520, 682], [640, 704], [780, 700], [880, 686], [940, 730], [860, 760], [700, 762], [520, 750]]), ["#8d7f98", "#a596a6", "#766a86"], { seed: "back light", n: 26, len: [90, 190], wid: [18, 36], angle: 0.05, jitter: 0.15, dry: 0.3, within: body });
brush(a, blob([[430, 700], [520, 676], [640, 698], [780, 694], [900, 680], [950, 720], [780, 726], [560, 720]]), ["#ffc9a0", "#ff9f8c", "#f4dcc8"], { seed: "sun on the back", n: 13, len: [70, 170], wid: [8, 18], angle: 0.05, jitter: 0.12, dry: 0.45, within: body });
brush(a, blob([[860, 760], [930, 760], [960, 900], [940, 1040], [880, 1000]]), ["#6c5c74", "#7d6c80"], { seed: "thigh", n: 9, len: [90, 180], wid: [20, 36], angle: 1.35, jitter: 0.15, within: body });
brush(a, blob([[480, 800], [620, 840], [760, 850], [800, 980], [620, 1040], [470, 980]]), ["#4d3f57", "#463850"], { seed: "ribs", n: 9, len: [150, 240], wid: [26, 40], angle: 1.3, jitter: 0.08, within: body });
brush(a, blob([[480, 740], [700, 740], [920, 740], [960, 900], [880, 1000], [640, 960]]), ["#8f7c98", "#6c5a76", "#a78f9f"], { seed: "hide dry", n: 22, len: [90, 200], wid: [14, 34], angle: 1.25, jitter: 0.14, dry: 0.6, opacity: 0.8, taper: true, within: body });
h.rub(a, blob([[380, 860], [560, 940], [780, 1000], [980, 980], [980, 1090], [360, 1090]]), "#1b1026", { seed: "belly dark", angle: 0.2, press: 0.6, film: 0.5, width: 14, within: body });
h.rub(a, blob([[330, 900], [420, 860], [450, 1000], [380, 1080], [340, 1040]]), "#3aa394", { seed: "river light", angle: 1.2, press: 0.5, film: 0.15, width: 11, within: body });
drawn(a, body, "#ff8a6a", { width: 5, breaks: 0.6, tooth: 0.85, seed: "hot edge", without: [head, horn, blob([[300, WL - 20], [1060, WL - 20], [1060, WL + 60], [300, WL + 60]])] });
pencil(a, [curve([[430, 694], [510, 660], [630, 686], [760, 682]]), curve([[1000, 830], [1012, 950], [1004, 1070]])], plum, { width: 3, seed: "drawing" });
} } }, clips: single({ still: 0 }) });
const NECK = [400, 770], headBox = { w: 640, h: 640 }, headAt = [NECK[0] - 52, NECK[1]], onHead = (q) => q.view({ x: 340 - NECK[0], y: 420 - NECK[1] });
const paintHead = (shut) => (q) => { const a = onHead(q);
a.wash(farHorn, { color: ["#4a3a48"], patches: 0, pooling: 0, rough: 0.15, wobble: 1.5, seed: "far horn" });
a.wash(head, { color: ["#3a2f42", "#2f2738"], patches: 0.15, family: 0.1, pooling: 0, rough: 0.2, wobble: 1.6, seed: "head" });
brush(a, blob([[320, 650], [280, 670], [230, 750], [180, 830], [210, 850], [290, 770], [350, 700]]), ["#8d7f98", "#a596a6", "#6f6280"], { seed: "nose light", n: 13, len: [60, 120], wid: [16, 30], angle: 2.2, jitter: 0.15, within: head });
brush(a, blob([[150, 840], [200, 826], [232, 870], [210, 912], [160, 904]]), ["#1f1a26", "#4b4050"], { seed: "muzzle", n: 8, len: [30, 60], wid: [14, 24], angle: 0.6, within: head });
brush(a, blob([[290, 800], [400, 760], [420, 830], [330, 862], [270, 872]]), ["#231b2b", "#2b2232"], { seed: "jaw", n: 8, len: [70, 120], wid: [20, 36], angle: -0.35, within: head });
a.wash(horn, { color: ["#5a4a50", "#6b5a5c"], patches: 0.2, family: 0.05, pooling: 0, rough: 0.15, wobble: 1.5, seed: "horn" });
a.wash([limb([[340, 646], [410, 622], [480, 602], [540, 556], [574, 500]], [14, 18, 13, 8, 2])], { color: "#d9c3b0", patches: 0, dry: 0.15, seed: "horn light" });
a.wash([[352, .9], [384, .8], [416, .7], [446, .6]].map(([x, k]) => limb([[x, 632 - (x - 352) * .15], [x + 10, 662 - (x - 352) * .2]], [5 * k, 4 * k])), { color: "#2b2030", patches: 0, seed: "horn rings" });
a.dabs([[176, 850]], { color: "#0f0a12", size: 18, squash: 0.6, angle: -0.7, tooth: 0, seed: "nostril" });
a.stroke(curve([[164, 888], [200, 886], [236, 872]]), { color: "#120d16", width: 5, tooth: 0.1, seed: "mouth" });
h.rub(a, blob([[290, 660], [340, 700], [240, 800], [180, 850], [190, 790]]), "#ffd2ac", { seed: "face chalk", angle: 2.2, press: 0.6, film: 0, width: 9, within: head });
brush(a, horn, ["#8b7672", "#b59d8c", "#4b3b46"], { seed: "horn strokes", n: 16, len: [60, 130], wid: [7, 16], angle: (x) => (x < 480 ? -0.18 : -0.8), jitter: 0.1, dry: 0.4, taper: true });
brush(a, farHorn, ["#6a5560", "#35283a"], { seed: "far horn strokes", n: 10, len: [50, 110], wid: [7, 14], angle: -0.7, jitter: 0.15, dry: 0.4, taper: true });
drawn(a, horn, plum, { width: 4, breaks: 0.45, tooth: 0.6, slip: 3, wobble: 2.5, seed: "horn line" });
if (shut) { a.wash(ellipse(273, 731, 16, 11, 0.75), { color: "#6f6280", patches: 0, rough: 0.1, wobble: 0.6, seed: "lid" }); a.stroke(curve([[256, 726], [270, 740], [288, 742]]), { color: "#120d16", width: 6, tooth: 0.2, seed: "lash" }); } else {
a.wash(ellipse(273, 731, 13, 8.5, 0.75), { color: "#120d16", patches: 0, rough: 0, wobble: 0.4, seed: "eye again" });
a.stroke([curve([[254, 726], [272, 716], [292, 730]]), curve([[262, 748], [280, 746], [294, 738]])], { color: "#241a2c", width: 5, tooth: 0.3, seed: "lids" });
}
drawn(a, head, plum, { width: 5, breaks: 0.45, seed: "head line", without: horn });
pencil(a, curve([[196, 782], [236, 714], [274, 650]]), plum, { width: 3, seed: "drawing" });
};
const headPoses = { open: paintHead(false), shut: paintHead(true) }, headActor = stage.actor({ plane: stage.plane("head", { depth: 1.4 }), at: headAt, sheet: { box: headBox, anchor: [340, 420], boil: 1, poses: headPoses }, clips: single(headPoses) });
const EAR = [366, 706], ANGLES = [0, -0.3, -0.62, 0.22], earPoses = Object.fromEntries(ANGLES.map((k, i) => ["e" + i, (q) => { const a = onHead(q), T = (l) => blob(turned(l, EAR, k));
  a.wash(T([[352, 700], [400, 690], [470, 712], [506, 742, 1], [440, 752], [380, 740]]), { color: ["#4c3d50", "#5d4c5e"], patches: 0.1, pooling: 0, rough: 0.2, wobble: 1.5, seed: "ear" });
  a.wash(T([[384, 710], [430, 712], [486, 738, 1], [420, 734]]), { color: "#b0707e", patches: 0, seed: "ear in" });
  drawn(a, T([[352, 700], [400, 690], [470, 712], [506, 742, 1], [440, 752], [380, 740]]), plum, { width: 4, breaks: 0.5, tooth: 0.6, slip: 3, wobble: 2, seed: "ear line" }); }]));
const ear = stage.actor({ plane: stage.plane("ear", { depth: 1.5 }), at: headAt, sheet: { box: headBox, anchor: [340, 420], boil: 1, poses: earPoses }, clips: single(earPoses) });

// The tail hangs in the river, swings out, comes over, lands beside the egret, and goes back as if nothing had happened.
const REST = [[962, 722], [1004, 786], [1013, 872], [1010, 955], [1005, 1030]], OUT = [[962, 722], [1016, 762], [1056, 830], [1078, 905], [1080, 980]], SIDE = [[962, 722], [1012, 716], [1064, 728], [1108, 706], [1130, 640]], UP = [[962, 722], [1010, 690], [1044, 636], [1050, 570], [1020, 506]], OVER = [[962, 722], [978, 664], [950, 628], [896, 634], [850, 684]], BACK = [[962, 722], [998, 786], [998, 872], [987, 950], [974, 1022]];
const KEYS = [[44, REST], [49, OUT], [53, SIDE], [57, UP], [61, OVER], [65, OVER], [70, UP], [74, SIDE], [78, OUT], [83, BACK], [88, REST]], T0 = 44, T1 = 92;
const tailPoint = (i, f) => { const g = f - i * 0.6; let k = KEYS.findLastIndex(([t]) => g >= t); if (k < 0) return REST[i]; if (k === KEYS.length - 1) return REST[i]; const [a, p] = KEYS[k], [b, q] = KEYS[k + 1], t = ease((g - a) / (b - a)); return [mix(p[i][0], q[i][0], t), mix(p[i][1], q[i][1], t)]; };
const tailPaint = (f) => (q) => { const a = q.view({ x: -760, y: -420 }), p = REST.map((_, i) => tailPoint(i, f)), [x, y] = p[4], [u, v] = p[3], l = Math.hypot(x - u, y - v), dx = (x - u) / l, dy = (y - v) / l, on = (d, side) => [x + dx * d - dy * side, y + dy * d + dx * side];
  const cord = limb(p, [30, 19, 14, 12, 13]), tuft = blob([on(-34, -8), on(-4, -19), on(30, -14), on(62, -2, 1), on(34, 13), on(0, 18), on(-34, 8)]);
  a.wash([cord], { color: ["#3b3046", "#33283c"], patches: 0.2, pooling: 0.3, rough: 0.3, wobble: 1.6, seed: "tail" });
  a.wash(limb(p.map(([m, n]) => [m - 2, n - 2]), [5, 6, 5, 4, 2]), { color: "#8d7f98", patches: 0, dry: 0.4, seed: "tail light" });
  a.wash(tuft, { color: ["#1f1a26", "#2b2434"], patches: 0.2, pooling: 0.2, rough: 0.5, wobble: 2, seed: "tuft" });
  a.stroke([-9, -1, 8].map((m) => curve([on(-20, m * 0.7), on(16, m), on(56, m * 0.8)])), { color: "#6c5c74", width: 4, tooth: 0.7, taper: 0.5, seed: "hairs" });
  drawn(a, cord, "#ff8a6a", { width: 3.5, breaks: 0.65, tooth: 0.85, slip: 3, wobble: 2, seed: "tail edge" }); };
const tailPoses = Object.fromEntries([["rest", tailPaint(0)], ...Array.from({ length: T1 - T0 }, (_, i) => ["t" + (T0 + i), tailPaint(T0 + i)])]);
const tail = stage.actor({ plane: stage.plane("tail", { depth: 1.1 }), at: [708, 420], sheet: { box: { w: 480, h: 760 }, anchor: [0, 0], boil: 1, poses: tailPoses }, clips: single(tailPoses) });

// The egret, looking the other way until there is a reason not to.
const eg = blob([[668, 636], [700, 590], [752, 556], [800, 552], [826, 580], [812, 622], [768, 654], [712, 664], [640, 668, 1]]);
const egret = ({ face = 1, tip = 0, lift = 0, lean = 0 } = {}) => (q) => { const a = q.view({ x: -600, y: -360 }), side = Math.sign(face), C = [820 + 18 * face + lean, 418 - lift], neck = limb([[806, 590], [838 + lean * 0.2, 540 - lift * 0.2], [812 + lean * 0.6, 490 - lift * 0.6], [806 + lean * 0.9 + 6 * (1 - face), 446 - lift], [C[0] - 6 * face, C[1] + 2]], [46, 30, 20, 17, 22]), on = (l) => turned(l.map(([x, y, c]) => [C[0] + x * face, C[1] + y, ...(c ? [c] : [])]), C, tip * side);
a.wash([limb([[752, 650], [748, 700]], [7, 6]), limb([[776, 646], [780, 698]], [7, 6])], { color: "#231b20", patches: 0, seed: "legs" });
a.wash([eg, neck, ellipse(C[0], C[1], 17 + 6 * Math.abs(face), 15, 0.1 * side)], { color: ["#fffaf0", "#fbf1e2"], patches: 0.1, pooling: 0, family: 0, seed: "egret" });
brush(a, blob([[660, 650], [720, 622], [800, 610], [790, 640], [720, 662]]), ["#c9bfd0", "#dcd2da"], { seed: "egret shade", n: 7, len: [50, 90], wid: [10, 18], angle: -0.3, within: eg });
a.wash(blob(on([[16, -10], [62, 2], [90, 12, 1], [52, 14], [18, 8]])), { color: "#ffb524", patches: 0, seed: "bill" });
a.dabs(on([[12, -4]]), { color: "#1a1016", size: 6, tooth: 0, seed: "egret eye" });
h.rub(a, blob([[690, 610], [760, 566], [820, 570], [790, 620]]), "#ffffff", { seed: "egret chalk", angle: -0.5, press: 0.8, width: 9, film: 0.2, within: eg });
drawn(a, union([eg, neck], { smooth: 1 }), "#7a4a62", { width: 3.6, breaks: 0.55, tooth: 0.7, slip: 3, wobble: 2.5, seed: "egret line" }); };
const egretPoses = Object.fromEntries(Object.entries({ rest: {}, r1: { face: 0.4 }, l1: { face: -0.4 }, left: { face: -1 }, down1: { face: -1, tip: 0.3, lean: -8 }, down2: { face: -1, tip: 0.6, lean: -16, lift: -8 }, tall: { face: 1, lift: 22, lean: -10 }, stare1: { face: 1, tip: 0.45, lift: 14, lean: -8 }, stare: { face: 1, tip: 0.85, lift: 4, lean: 2 } }).map(([n, o]) => [n, egret(o)]));
const bird = stage.actor({ plane: stage.plane("egret", { depth: 1.2 }), at: [752 - 52, 698], sheet: { box: { w: 380, h: 380 }, anchor: [152, 338], boil: 1, poses: egretPoses }, clips: single(egretPoses) });

const dropLayer = stage.layer({ w: 40, h: 40, seed: "drop" }); dropLayer.dabs([[20, 20]], { color: "#fffbe0", size: 12, squash: 0.75, tooth: 0.3, seed: "d" });
const wet = stage.plane("drops", { depth: 3 }), G = 2.6, drops = Array.from({ length: 26 }, (_, i) => { const f = 49 + r.range(0, 9), p = tailPoint(4, f), n = tailPoint(4, f + 1); return { f, x: p[0] - 52, y: p[1], vx: (n[0] - p[0]) * 0.2 + r.range(-3, 2), vy: Math.max(-9, (n[1] - p[1]) * 0.15) - r.range(0, 6), q: wet.sprite(dropLayer, { x: 0, y: 0, anchor: [20, 20], opacity: 0 }) }; });

const now = (l, f) => l.findLast(([a]) => f >= a)[1];
const EARS = [[0, 0], [11, 1], [12, 2], [13, 1], [14, 3], [15, 1], [16, 2], [17, 1], [18, 3], [19, 0], [70, 1], [71, 2], [72, 1], [73, 3], [74, 0]], EYES = [[0, "open"], [33, "shut"], [35, "open"], [64, "shut"], [69, "open"]];
const LOOK = [[0, "rest"], [20, "r1"], [21, "l1"], [22, "left"], [27, "down1"], [28, "down2"], [40, "down1"], [41, "left"], [44, "l1"], [45, "r1"], [46, "rest"], [60, "tall"], [65, "stare1"], [66, "stare"], [75, "stare1"], [76, "tall"], [80, "rest"]], HOP = { 60: -10, 61: -22, 62: -20, 63: -8 };
stage.loop({ seconds: SECONDS, fps: FPS, update({ frame, phase }) {
  const wave = (n, t = 0) => Math.sin((phase * n + t) * TAU), breath = wave(2);
  slides.forEach((w) => { w.s.x = w.x * wave(w.n, w.t); w.s.y = w.y * wave(w.n, w.t + 0.25); });
  glitter.forEach((s, i) => { s.opacity = 0.55 + 0.45 * wave(2, i / 2); });
  refl.forEach((s, i) => { s.x = 14 * wave(1 + (i & 1), i / 3); s.y = 3 * wave(2, i / 3 + 0.2); });
  ripples.forEach((s, i) => { s.x = 14 * wave(1, i * 0.3); s.opacity = 0.7 + 0.3 * wave(2, i * 0.3); });
  wakes.forEach((s, i) => { s.x = 13 * wave(1, i / 2); s.y = 2 * wave(2, i / 2 + 0.1); });
  bodyActor.scaleY = 1 + 0.005 * breath;
  const nod = 0.014 * wave(1, 0.1) - 0.014 * Math.sin(0.1 * TAU) + 0.035 * hump(frame, 9, 14, 20, 32) + 0.045 * hump(frame, 58, 63, 72, 90);
  headActor.play(now(EYES, frame)); ear.play("e" + now(EARS, frame));
  for (const q of [headActor, ear]) { q.rotation = nod; q.y = headAt[1] - 1.6 * breath; }
  tail.play(frame >= T0 && frame < T1 ? "t" + frame : "rest"); tail.y = 420 - 1.9 * breath;
  bird.play(now(LOOK, frame)); bird.y = 698 - 2 * breath + (HOP[frame] ?? 0);
  drops.forEach((d) => { const t = frame - d.f, y = d.y + d.vy * t + G * t * t / 2; d.q.x = d.x + d.vx * t; d.q.y = y; d.q.opacity = t > 0 && y < WL + 10 && d.q.x < 1090 ? 1 : 0; });
} }).play();
