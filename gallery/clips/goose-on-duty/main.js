// Goose on duty, moving: he looks left, he looks right, he moves the cone one centimetre, considers it, and puts it back.
import { flat, drawn, blob, brush, createStage, curve, ellipse, hand, limb, poly, union } from "./shared.js";
import { puppet, skeleton } from "./engine/index.js";

const W = 1200, H = 1500, FPS = 12, SECONDS = 8, TAU = Math.PI * 2;
const stage = await createStage({ scale: 0.9, width: W, height: H, seed: "goose on duty", paper: "#e9e4d8" }), h = hand(stage), bare = h.bare({ amount: 1.2, seed: "torn" }), dusk = "#55303c";
const clamp = (v) => Math.max(0, Math.min(1, v)), ease = (t) => t * t * (3 - 2 * t), hump = (f, a, b, c, d) => ease(clamp((f - a) / (b - a))) * (1 - ease(clamp((f - c) / (d - c)))), single = (poses) => Object.fromEntries(Object.keys(poses).map((n) => [n, { poses: [n], holds: 1, repeat: true }])), full = { w: W, h: H };
const on = (name, depth, paint) => { const s = stage.plane(name, { depth }); paint(s); return s; };

on("road", 0, (s) => {
const all = poly([[-30, -30], [W + 30, -30], [W + 30, H + 30], [-30, H + 30]]);
h.ground(s, all, ["#7f8a9c", "#929aa6", "#6b7690", "#a59fae"], { seed: "road", angle: -0.12, busy: 0.3, chalk: 0, without: bare });
s.wash(blob([[-40, 330], [420, 200], [1240, 60], [1240, 700], [760, 860], [-40, 1010]]), { color: ["#f6b48c", "#f9c9a0", "#e79a94"], soft: 90, opacity: 0.7, patches: 0, family: 0, mottle: 0.3, seed: "early sun", without: bare });
brush(s, blob([[-20, 420], [500, 300], [1220, 160], [1220, 560], [600, 760], [-20, 900]]), ["#f3b795", "#d9a6a0", "#fbd3ab", "#b59aa8"], { seed: "sun strokes", n: 46, len: [200, 460], wid: [20, 58], angle: -0.2, jitter: 0.1, dry: 0.55, opacity: 0.6, taper: true });
brush(s, blob([[-20, 980], [1220, 860], [1220, 1520], [-20, 1520]]), ["#66718c", "#8088a0", "#575f7c", "#98a0b2"], { seed: "near strokes", n: 44, len: [200, 460], wid: [24, 64], angle: -0.12, jitter: 0.1, dry: 0.5, opacity: 0.6, taper: true, without: bare });
h.rub(s, blob([[60, 560], [520, 420], [1160, 260], [1100, 460], [560, 640], [100, 780]]), "#ffe2c0", { seed: "tar catching light", angle: -0.22, press: 0.5, film: 0.05, width: 16 });
// road paint running away
const line = (a, b, c, d) => poly([a, b, c, d]);
s.wash([line([1086, 560], [1114, 560], [1140, 760], [1106, 760]), line([1050, 230], [1070, 230], [1086, 390], [1062, 390]), line([1024, 10], [1038, 10], [1050, 110], [1032, 110])], { color: ["#e8e4d6", "#d9d5c8"], crumble: 0.6, dry: 0.3, patches: 0, seed: "dashes" });
s.wash([poly([[-30, 1010], [150, -30], [176, -30], [-30, 1160]])], { color: ["#e2b23a", "#d6a232"], crumble: 0.7, dry: 0.2, patches: 0, family: 0, seed: "edge line" });
// puddle: the thing being guarded
const pud = blob([[868, 1232], [930, 1206], [1010, 1212], [1090, 1200], [1150, 1226], [1128, 1262], [1040, 1276], [990, 1300], [900, 1286], [880, 1258]]);
s.wash(pud, { color: ["#6f7a84", "#7b8790"], patches: 0, pooling: 0.5, wobble: 4, seed: "puddle" });
});
// The sky and the cone in the puddle, which is never quite still.
const pud = blob([[868, 1232], [930, 1206], [1010, 1212], [1090, 1200], [1150, 1226], [1128, 1262], [1040, 1276], [990, 1300], [900, 1286], [880, 1258]]);
const RIP = 16, reflection = Object.fromEntries(Array.from({ length: RIP }, (_, i) => ["p" + i, (s) => { const p = i / RIP * TAU, D = (l, k) => l.map(([x, y], j) => [x + 6 * Math.sin(p + k + j * 0.9), y + 1.6 * Math.cos(p + k * 2 + j)]);
  s.wash([limb(D([[900, 1262], [980, 1266], [1040, 1258]], 0), [6, 12, 4]), limb(D([[1040, 1234], [1090, 1236], [1124, 1230]], 2), [5, 14, 5])], { color: "#c9d3d6", patches: 0, within: pud, seed: "sky in it" });
  s.wash([limb(D([[930, 1216], [990, 1220], [1050, 1214]], 1), [16, 22, 14]), limb(D([[946, 1238], [986, 1241], [1026, 1236]], 2.4), [6, 11, 5]), limb(D([[960, 1256], [988, 1258], [1010, 1255]], 3.6), [3, 7, 3])], { color: "#b4553a", patches: 0, opacity: 0.85, within: pud, seed: "cone in it" }); }]));
stage.actor({ plane: stage.plane("in the puddle", { depth: 1 }), at: [0, 0], sheet: { box: full, anchor: [0, 0], boil: 1, poses: reflection }, clips: { run: { poses: Object.keys(reflection), holds: 3, repeat: true } } }).play("run");
const ringLayer = stage.layer({ w: 240, h: 90, seed: "ring" }); [[-0.4, 1.1], [1.5, 2.9], [3.2, 4.4], [4.8, 5.7]].forEach(([a, b], i) => ringLayer.stroke(curve(Array.from({ length: 7 }, (_, k) => { const t = a + (b - a) * k / 6; return [120 + 100 * Math.cos(t), 45 + 27 * Math.sin(t)]; })), { color: "#dfe7e8", width: 5, pressure: 0.75, tooth: 0.7, taper: 0.6, seed: "r" + i }));
const ringPlane = stage.plane("rings", { depth: 1.1 }), rings = [[8, 940, 0.5], [31, 1086, 0.42], [43, 1000, 0.8], [47, 1000, 0.8], [70, 1000, 0.8], [74, 1000, 0.8]].map(([f, x, k]) => ({ f, k, q: ringPlane.sprite(ringLayer, { x, y: 1246, anchor: [120, 45], opacity: 0 }) }));
on("his shadow", 2, (s) => {
s.wash(union([blob([[560, 1190], [640, 1210], [500, 1262], [330, 1330], [190, 1372], [90, 1376], [60, 1340], [150, 1282], [320, 1232]]), limb([[150, 1330], [40, 1372], [-60, 1400]], [70, 46, 40])]), { color: ["#454569", "#534a72"], patches: 0.4, pooling: 0.5, dry: 0.2, rough: 0.7, opacity: 0.85, seed: "long shadow" });
h.rub(s, blob([[600, 1200], [400, 1230], [120, 1310], [100, 1350], [420, 1280]]), dusk, { seed: "shadow chalk", angle: -0.25, press: 0.6, film: 0.2, width: 13 });
});
const conePlane = stage.plane("cone", { depth: 3, area: { x: -40, y: 0, w: W + 80, h: H } }); { const s = conePlane;
const cone = blob([[968, 960, 1], [1000, 958, 1], [1046, 1170, 1], [984, 1184], [920, 1172, 1]]);
s.wash(poly([[890, 1172], [1070, 1166], [1096, 1200], [872, 1208]]), { color: ["#c9431f", "#b63a1b"], patches: 0.1, seed: "cone foot" });
s.wash(cone, { color: ["#f0622b", "#e4551f"], angle: 1.4, patches: 0.2, seed: "cone" });
s.wash([blob([[951, 1036, 1], [984, 1044], [1018, 1034, 1], [1030, 1088, 1], [984, 1100], [938, 1090, 1]])], { color: ["#f1ece0", "#dcd8d0"], patches: 0.1, seed: "cone band" });
s.wash(blob([[1000, 960, 1], [1046, 1170, 1], [1010, 1182, 1], [990, 960, 1]]), { color: "#7c1f1e", mode: "glaze", opacity: 0.35, patches: 0, seed: "cone shade" });
s.wash(poly([[880, 1196], [950, 1200], [760, 1262], [640, 1300], [620, 1290], [720, 1240]]), { color: ["#454569", "#534a72"], dry: 0.2, rough: 0.6, patches: 0.3, opacity: 0.8, seed: "cone shadow" });
h.rub(s, blob([[930, 1120], [960, 1000], [980, 980], [976, 1160]]), "#ffb184", { seed: "cone chalk", angle: 1.4, press: 0.7, film: 0.1, width: 9, within: cone });
drawn(s, cone, dusk, { width: 4, breaks: 0.6, tooth: 0.75, seed: "cone line" });
}

on("legs", 4, (s) => {
const leg = "#e8862c";
s.wash([limb([[664, 980], [672, 1080], [668, 1160]], [34, 20, 20]), blob([[652, 1152], [684, 1146], [730, 1156], [786, 1164, 1], [762, 1172], [766, 1184, 1], [734, 1182], [716, 1196, 1], [690, 1184], [652, 1174]])], { color: ["#c96a22", "#d47726"], patches: 0, seed: "far leg" });
s.wash([limb([[588, 990], [580, 1095], [582, 1185]], [40, 23, 23]), blob([[562, 1176], [596, 1164], [650, 1178], [716, 1188, 1], [688, 1198], [694, 1214, 1], [656, 1210], [634, 1228, 1], [606, 1212], [560, 1200], [546, 1190, 1]])], { color: [leg, "#f09a3c"], patches: 0, seed: "leg" });
s.stroke([curve([[604, 1176], [650, 1186], [704, 1190]]), curve([[602, 1182], [650, 1198], [684, 1210]]), curve([[596, 1186], [616, 1204], [634, 1222]])], { color: "#a9521c", width: 4, tooth: 0.2, seed: "toes" });
});
// Behind the vest he is painted in two parts: what stays, and the neck, which has opinions.
const body = blob([[296, 796, 1], [380, 772], [480, 745], [580, 735], [660, 738], [710, 742], [770, 756], [822, 740], [840, 780], [828, 860], [788, 936], [716, 988], [620, 1010], [520, 1004], [430, 966], [372, 908], [336, 850]]);
const white = { color: ["#f6f1e4", "#ece6da"], patches: 0.5, family: 0.08, pooling: 0.5, mottle: 1, rough: 0.4, wobble: 2, seed: "goose" };
on("body", 5, (s) => { const goose = body; s.wash(goose, white);
s.wash(blob([[330, 860], [430, 900], [560, 940], [700, 920], [840, 820], [830, 900], [700, 1030], [430, 1010]]), { color: "#a5a3b6", soft: 22, opacity: 0.75, patches: 0, within: goose, seed: "belly tone" });

s.wash([limb([[470, 880], [380, 850], [300, 800]], [60, 44, 14]), limb([[470, 910], [390, 890], [322, 838]], [50, 36, 12])], { color: ["#e8e2d8", "#d8d3d0"], patches: 0, seed: "tail" });
s.wash([[[520, 838], [410, 818], [286, 782]], [[530, 810], [420, 794], [310, 768]], [[540, 782], [440, 770], [350, 756]]].map((q) => limb(q, [46, 36, 9])), { color: ["#fbf8f0", "#f1ece2"], patches: 0, pooling: 0.3, wobble: 1.4, seed: "wing" });
s.stroke([curve([[500, 852], [400, 834], [290, 786]]), curve([[500, 822], [410, 805], [316, 772]]), curve([[490, 794], [430, 782], [356, 760]]), curve([[480, 900], [390, 876], [326, 842]])], { color: "#8d8a9b", width: 3.6, tooth: 0.4, taper: 0.9, seed: "feather lines" });
});
const goose = blob([[728, 796], [702, 746], [704, 700], [722, 630], [722, 560], [714, 490], [718, 440], [742, 402], [786, 384], [830, 396], [858, 424], [852, 462], [818, 486], [796, 512], [792, 566], [804, 636], [826, 704], [836, 800, 1]]);
const neckPaint = (s) => { s.wash(goose, white);
s.wash(blob([[706, 440], [740, 470], [752, 560], [752, 680], [720, 740], [690, 740], [712, 620]]), { color: "#aeabbb", soft: 12, opacity: 0.7, patches: 0, within: goose, seed: "neck tone" });
s.wash(blob([[770, 480], [820, 486], [850, 470], [850, 500], [800, 530], [770, 520]]), { color: "#aeabbb", soft: 8, opacity: 0.7, patches: 0, within: goose, seed: "chin tone" });
s.stroke([[752, 540], [764, 536], [776, 542]].flatMap(([x, y], i) => [curve([[x, y], [x + 6, y + 70], [x + 14 + i * 5, y + 150]])]), { color: "#c4c0c8", width: 5, tooth: 0.7, pressure: 0.6, seed: "neck furrows" });
brush(s, blob([[720, 420], [860, 400], [800, 520], [800, 640], [840, 760], [700, 760], [730, 600]]), ["#fffaf0", "#ffe3c8", "#e2d8e2", "#fdf0dc"], { seed: "neck feathers", n: 30, len: [40, 100], wid: [10, 22], angle: (x, y) => (y < 470 ? 0.3 : 1.45), jitter: 0.25, dry: 0.45, within: goose });
h.rub(s, blob([[800, 500], [824, 500], [806, 600], [840, 740], [800, 740], [776, 600]]), "#ffd3a8", { seed: "sun on neck", angle: 1.5, press: 0.6, film: 0.3, width: 9, within: goose });

drawn(s, goose, dusk, { width: 5, breaks: 0.35, tooth: 0.75, slip: 5, wobble: 3, seed: "hand line", without: blob([[640, 762], [900, 762], [900, 840], [640, 840]]) });
s.wash(blob([[850, 414, 1], [884, 424], [924, 444], [942, 462], [924, 474], [884, 478], [844, 474, 1], [838, 444]]), { color: ["#ee8a2d", "#f49c3f"], patches: 0, pooling: 0.1, seed: "bill" });
s.stroke(curve([[938, 464], [900, 460], [868, 466], [850, 460]]), { color: "#8f3f17", width: 4.5, tooth: 0.1, wobble: 0.5, seed: "bill line" });
s.dabs([[892, 438]], { color: "#8f3f17", size: 7, squash: 0.4, angle: 0.4, tooth: 0, seed: "nostril" });
flat(s, ellipse(808, 428, 12, 11), "#e8862c", { wobble: 0.2, rough: 0, seed: "eye ring" });
flat(s, ellipse(809, 428, 8, 8), "#1d1a24", { wobble: 0.2, rough: 0, seed: "eye" });
flat(s, ellipse(806, 425, 2, 2), "#f4f1ea", { wobble: 0, rough: 0, seed: "eye light" });
};
const rig = skeleton({ n0: { at: [766, 770], tip: [757, 655] }, n1: { parent: "n0", at: [757, 655], tip: [757, 565] }, n2: { parent: "n1", at: [757, 565], tip: [768, 484] }, head: { parent: "n2", at: [768, 484], tip: [842, 446] }, bill: { parent: "head", at: [842, 446], tip: [942, 462] } });
// down: 0 upright, 1 his bill at the cone. tilt: the look one gives to finished work.
const bow = (d, tilt = 0, stretch = 0) => { const a = ease(clamp(d * 1.25)), b = ease(clamp(d * 1.1)), c = ease(d), e = ease(clamp(d * 1.2 - 0.2)); return { n0: { rotate: 1.02 * a - 0.05 * stretch, sy: 1 }, n1: 1.2 * b + 0.05 * stretch, n2: 0.8 * c + 0.12 * tilt, head: -1.62 * e + 0.22 * tilt, bill: 0 }; };
const DOWN = 9, neckPoses = { ...Object.fromEntries(Array.from({ length: DOWN }, (_, i) => ["d" + i, bow(i / (DOWN - 1))])), t1: bow(0.06, 0.5), t2: bow(0.1, 1), t2b: bow(0.1, 1), up: bow(0, -0.5, 1), upb: bow(0, -0.5, 1), d0b: bow(0) };
const neckSheet = puppet(stage, { rig, box: full, anchor: [766, 0], parts: { neck: { bones: ["n0", "n1", "n2", "head", "bill"], stiffness: 3, fill: neckPaint } }, poses: neckPoses, boil: 1, seed: "neck",
  ink: (s, move, _, pose) => { if (!pose.endsWith("b")) return; flat(s, move("neck", ellipse(808, 428, 13, 12)), "#e9dccb", { wobble: 0.2, rough: 0, seed: "lid" }); s.stroke(move("neck", curve([[796, 430], [808, 435], [820, 430]])), { color: dusk, width: 5, tooth: 0.1, taper: 0.4, seed: "closed" }); } });
const neckPlane = stage.plane("neck", { depth: 6 }), neck = stage.actor({ plane: neckPlane, at: [766, 0], sheet: neckSheet, clips: single(neckPoses) });
// Full face, for the moment he passes us.
const frontNeck = blob([[694, 800, 1], [706, 704], [726, 630], [728, 560], [722, 500], [712, 450], [728, 404], [766, 386], [804, 404], [820, 450], [810, 500], [804, 560], [808, 636], [828, 704], [838, 800, 1]]);
const front = (shut) => (s) => { s.wash(frontNeck, white);
  s.wash(blob([[716, 470], [740, 500], [744, 600], [736, 720], [700, 740], [716, 620]]), { color: "#aeabbb", soft: 12, opacity: 0.7, patches: 0, within: frontNeck, seed: "neck tone" });
  brush(s, blob([[730, 400], [806, 410], [800, 540], [806, 720], [730, 740], [736, 560]]), ["#fffaf0", "#ffe3c8", "#e2d8e2", "#fdf0dc"], { seed: "neck feathers", n: 26, len: [40, 100], wid: [10, 22], angle: 1.5, jitter: 0.25, dry: 0.45, within: frontNeck });
  drawn(s, frontNeck, dusk, { width: 5, breaks: 0.35, tooth: 0.75, slip: 5, wobble: 3, seed: "hand line", without: blob([[640, 730], [900, 730], [900, 840], [640, 840]]) });
  s.wash(blob([[744, 436], [766, 428], [788, 436], [794, 462], [782, 486], [766, 494], [750, 486], [738, 462]]), { color: ["#ee8a2d", "#f49c3f"], patches: 0, pooling: 0.1, seed: "bill" }); s.stroke(curve([[742, 472], [766, 482], [790, 472]]), { color: "#8f3f17", width: 4.5, tooth: 0.1, wobble: 0.5, seed: "bill line" }); s.dabs([[757, 448], [775, 448]], { color: "#8f3f17", size: 6, squash: 0.5, angle: 1.4, tooth: 0, seed: "nostrils" });
  for (const x of [726, 806]) { if (shut) s.stroke(curve([[x - 11, 430], [x, 435], [x + 11, 430]]), { color: dusk, width: 5, tooth: 0.1, taper: 0.4, seed: "closed" + x }); else { flat(s, ellipse(x, 428, 11, 11), "#e8862c", { wobble: 0.2, rough: 0, seed: "eye ring" }); flat(s, ellipse(x, 428, 8, 8), "#1d1a24", { wobble: 0.2, rough: 0, seed: "eye" }); flat(s, ellipse(x - 3, 425, 2, 2), "#f4f1ea", { wobble: 0, rough: 0, seed: "eye light" }); } } };
const facing = stage.actor({ plane: neckPlane, at: [0, 0], sheet: { box: { w: 1000, h: 860 }, anchor: [0, 0], boil: 1, poses: { f: front(false), fb: front(true) } }, clips: single({ f: 0, fb: 0 }) });
on("vest", 7, (s) => {
const vest = blob([[662, 726, 1], [704, 744], [760, 752], [826, 716, 1], [848, 790], [838, 868], [798, 948], [724, 1002], [620, 1026], [524, 1018, 1], [494, 950], [474, 870], [474, 800], [494, 736, 1], [580, 724]]);
s.wash(vest, { color: ["#d8ec2c", "#c9e01f", "#e3f24a"], patches: 0.6, family: 0.06, pooling: 0.7, mottle: 1, variation: 1, angle: 1.3, wobble: 2.6, rough: 0.4, seed: "vest" });
brush(s, blob([[510, 930], [640, 960], [780, 900], [840, 820], [800, 950], [620, 1028], [520, 1018]]), ["#a3b51a", "#b4c61c"], { seed: "vest shade", n: 14, len: [80, 150], wid: [20, 40], angle: 0.1, within: vest });
const silver = ["#dfe3e2", "#c3cacc"];
s.wash([blob([[556, 722, 1], [604, 720, 1], [588, 800], [596, 900], [636, 1030, 1], [586, 1030, 1], [548, 910], [540, 810]])], { color: silver, patches: 0.2, family: 0, within: vest, seed: "band" });
s.wash([blob([[600, 800, 1], [700, 806], [790, 800], [860, 780, 1], [858, 826, 1], [780, 846], [690, 852], [592, 846, 1]])], { color: silver, patches: 0.2, family: 0, within: vest, seed: "band2" });
s.stroke([curve([[662, 728], [704, 746], [760, 754], [826, 718]]), curve([[494, 738], [474, 800], [474, 870], [494, 950], [524, 1016]])], { color: "#e8762a", width: 11, tooth: 0.15, wobble: 1.2, seed: "vest edge" });
s.stroke([curve([[530, 760], [520, 850], [545, 960]]), curve([[720, 880], [740, 930], [720, 980]])], { color: "#8a991c", width: 6, tooth: 0.5, seed: "folds" });
brush(s, blob([[690, 860], [800, 840], [846, 850], [800, 950], [690, 960]]), ["#eefc6a", "#f6ff9a"], { seed: "vest light", n: 9, len: [60, 130], wid: [10, 22], angle: 1.9, jitter: 0.15, dry: 0.55, taper: true, within: vest });
h.rub(s, blob([[480, 760], [560, 740], [560, 960], [520, 1010], [480, 900]]), "#7f8f1c", { seed: "vest dark chalk", angle: 1.2, press: 0.6, film: 0.35, width: 12, within: vest });
drawn(s, union([body, vest]), dusk, { width: 5, breaks: 0.5, tooth: 0.75, slip: 6, wobble: 4, seed: "hand line", without: ellipse(766, 734, 78, 40) });
});

// left, us, right, down, a push; up, a look, down, back; up, good.
const PLAN = [[0, "d0", 1], [7, "f"], [9, "d0", -1], [12, "up", -1], [17, "upb", -1], [18, "up", -1], [23, "d0", -1], [25, "f"], [28, "fb"], [29, "f"], [32, "d0", 1]];
const down = (f) => Math.max(hump(f, 34, 41, 45, 52), hump(f, 62, 68, 72, 79)), last = (l, f) => l.findLast(([a]) => f >= a);
stage.loop({ seconds: SECONDS, fps: FPS, update({ frame }) {
  let name, side = 1; const d = Math.round((DOWN - 1) * down(frame));
  if (frame < 34) [, name, side = 1] = last(PLAN, frame); else if (d) name = "d" + d; else name = frame < 62 ? (frame < 54 ? "t1" : frame === 57 ? "t2b" : "t2") : frame < 82 ? "d0" : frame < 90 ? (frame === 85 ? "upb" : "up") : "d0";
  const us = name[0] === "f"; facing.visible = us; neck.visible = !us; (us ? facing : neck).play(name); neck.scaleX = side;
  conePlane.x = 17 * hump(frame, 42, 45, 69, 72);
  rings.forEach(({ f, k, q }) => { const e = (frame - f) / 16; q.opacity = e >= 0 && e < 1 ? 0.9 * (1 - e) : 0; q.scaleX = q.scaleY = k * (0.2 + 0.8 * clamp(e) ** 0.7); });
} }).play();
