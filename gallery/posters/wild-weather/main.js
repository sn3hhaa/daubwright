import { blob, brush, createStage, curve, drawn, ellipse, hand, limb, makeRng, model, poly, scatter, sliver, union } from "./shared.js";
import { paintLetter } from "./brush.js";
const W = 1200, H = 1800;
const s = await createStage({ width: W, height: H, seed: "wild weather", paper: "#f4ead6" }), h = hand(s), bare = h.bare({ amount: 1, seed: "torn h4" });
const line = "#140a22", rect = (x, y, w, q) => poly([[x, y], [x + w, y], [x + w, y + q], [x, y + q]]);
const D = 96, T = (p) => p.map(([x, y, k]) => (k ? [x, y + D, k] : [x, y + D])), HZ = 1500;

// Storm light: the last yellow along the ground, everything above it bruised.
s.wash(bare, { color: ["#f4ead6", "#efe2cb"], patches: 0, family: 0, seed: "paper" });
h.ground(s, rect(-30, 500, W + 60, 1030), ["#c2608c", "#a94f8e", "#e07a86", "#8f4590"], { seed: "bruise", angle: -.2, busy: .4, chalk: .3 });
s.wash(blob([[-40, 1080], [300, 1010], [640, 1060], [960, 980], [W + 40, 1040], [W + 40, 1530, 1], [-40, 1530, 1]]), { color: ["#ffae4e", "#ff9560"], soft: 70, opacity: .9, patches: .3, mottle: .5, family: 0, seed: "orange" });
s.wash(blob([[-40, 1270], [340, 1200], [700, 1250], [1000, 1180], [W + 40, 1230], [W + 40, 1530, 1], [-40, 1530, 1]]), { color: ["#ffe04f", "#ffd23c", "#fff07e"], soft: 46, opacity: .95, patches: .3, mottle: .5, family: 0, seed: "yellow" });
brush(s, rect(-20, 900, W + 40, 560), ["#ffcf57", "#ff8f66", "#ffe98a", "#d9628c"], { seed: "light bars", n: 60, len: [180, 440], wid: [10, 38], taper: true, angle: -.08, jitter: .09, bow: .06, dry: .45, opacity: .7, clip: false });

// The cloud, which is also the mane.
const cloud = blob([[-60, -60, 1], [W + 60, -60, 1], [W + 60, 560, 1], [1090, 610], [980, 560], [880, 630], [740, 580], [640, 690], [500, 650], [380, 750], [240, 690], [120, 780], [-60, 720, 1]]);
h.ground(s, cloud, ["#2b1a52", "#3a2168", "#1f1440", "#523080"], { seed: "cloud", angle: -.35, busy: .55, chalk: .4, without: bare });
brush(s, cloud, ["#1a1036", "#4a2c80", "#6b3f98", "#2a1c5a", "#8a56ac"], { seed: "cloud strokes", n: 120, len: [140, 380], wid: [16, 56], taper: true, angle: (x, y) => -.55 + x / 2400 + Math.sin(x / 170 + y / 120) * .4, jitter: .2, bow: .22, dry: .4, opacity: .75, without: bare });
s.wash(blob([[40, 40], [600, 10], [1180, 40], [1180, 560], [620, 600], [60, 580]]), { color: "#1c1140", soft: 90, opacity: .5, patches: 0, family: 0, seed: "dark for the words", without: bare });
h.rub(s, blob([[-20, 660], [240, 610], [480, 580], [660, 600], [620, 670], [380, 730], [120, 760], [-20, 720]]), "#d987b4", { seed: "lit belly", angle: -.2, press: .55, film: .2, width: 16, within: cloud });

// lightning, once
const bolt = poly([[176, 690], [204, 688], [168, 822], [226, 806], [150, 962], [198, 950], [112, 1140], [150, 1132], [40, 1480], [98, 1160], [66, 1168], [132, 978], [90, 990], [148, 838], [104, 850]]);
s.wash(bolt, { color: "#fff3a8", soft: 26, opacity: .6, patches: 0, family: 0, angle: 1.9, seed: "bolt glow" });
s.wash(bolt, { color: ["#fffbe0", "#fff2a0"], pooling: .2, patches: 0, family: 0, rough: .5, wobble: 3, seed: "bolt" });

// wet ground, holding the light
const ground = blob([[-40, HZ, 1], [260, HZ - 12], [640, HZ + 6], [980, HZ - 10], [W + 40, HZ + 2, 1], [W + 40, H + 40, 1], [-40, H + 40, 1]]);
h.ground(s, ground, ["#3a2060", "#4b2a72", "#2a184c", "#6a3a80"], { seed: "plain", angle: .02, busy: .65, chalk: .4, without: bare });
const g = makeRng("puddles"), pud = []; for (let i = 0; i < 46; i++) { const t = g() ** 1.3, y = HZ + 12 + t * 280; pud.push(sliver(g.range(-20, W + 20), y, g.range(90, 230) * (.6 + t), g.range(6, 13) * (.6 + t * 1.6), g)); }
brush(s, ground, ["#241446", "#5c3486", "#7c4490", "#1c1038"], { seed: "plain strokes", n: 54, len: [160, 420], wid: [10, 34], taper: true, angle: 0, jitter: .07, dry: .4, opacity: .8 });
s.wash(pud.slice(0, 26), { color: ["#ffb052", "#ff8a6a"], patches: 0, dry: .3, rough: .5, family: 0, seed: "puddles low" }); s.wash(pud.slice(26), { color: ["#ffe25a", "#fff3a0"], patches: 0, dry: .25, rough: .5, family: 0, seed: "puddles" });
h.rub(s, blob([[120, 1600], [500, 1580], [980, 1590], [1060, 1630], [600, 1660], [160, 1646]]), "#150b2a", { seed: "horse shadow", angle: 0, press: .75, film: .6, width: 15 });

// The horse: big wet shapes, then loaded strokes along the muscle.
const coat = ["#2c1a48", "#3a2258", "#1e1236"], hide = ["#4a2c6c", "#1a0f30", "#5f3a80", "#38215a", "#26163f", "#7a4a90"], dark = "#0c0618", light = "#ffd66a", hot = "#ff9a70";
const legs = {
  farHind: [[400, 1090], [432, 1200], [338, 1300], [262, 1408], [220, 1440]], farFore: [[740, 1150], [890, 1236], [846, 1326], [784, 1374], [756, 1380]],
  hind: [[330, 1080], [372, 1200], [226, 1290], [124, 1398], [80, 1436]], fore: [[760, 1130], [920, 1172], [1042, 1262], [1098, 1290]],
};
const wide = { farHind: [180, 112, 54, 34, 34], hind: [150, 124, 60, 37, 36], farFore: [120, 62, 40, 34, 34], fore: [130, 68, 38, 36] };
const leg = Object.fromEntries(Object.entries(legs).map(([k, p]) => [k, limb(T(p), wide[k], { cap: .25 })]));
const hoof = (x, y, a, seed, c) => { const q = Math.cos(a), k = Math.sin(a), P = ([u, v]) => [x + u * q - v * k, y + D + u * k + v * q, 1]; s.wash(poly([[-18, -20], [18, -18], [30, 26], [-24, 28]].map(P)), { color: c, pooling: .5, patches: 0, rough: .5, wobble: 2, seed }); };
for (const k of ["farHind", "farFore"]) model(s, h, leg[k], { coat: ["#24153e", "#1a0f30"], strokes: ["#3a2258", "#140a24", "#4a2a62"], n: 22, len: [60, 140], wid: [10, 24], angle: k === "farHind" ? 2.1 : .8, seed: k });
hoof(212, 1450, .9, "hoof a", "#0e0719"); hoof(738, 1384, 1.2, "hoof b", "#0e0719");
const torso = blob(T([[236, 1070], [262, 1006], [330, 968], [410, 976], [500, 1002], [580, 998], [650, 968], [730, 960], [820, 1010], [846, 1090], [826, 1160], [770, 1206], [670, 1226], [560, 1206], [470, 1190], [400, 1250], [330, 1262], [280, 1212], [242, 1130]]));
const neck = blob(T([[600, 1000], [690, 900], [780, 806], [852, 742], [912, 744], [936, 800], [900, 880], [868, 980], [848, 1090], [760, 1140], [650, 1100]]));
const head = blob(T([[866, 742], [902, 716], [950, 728], [1000, 778], [1052, 834], [1092, 876], [1104, 908], [1090, 934], [1064, 944], [1036, 938], [1000, 918], [960, 912], [914, 904], [874, 862], [858, 792]]));
const tail = [[[300, 1056], [150, 960], [40, 990], [-60, 940]], [[296, 1060], [140, 1020], [40, 1070], [-60, 1050]], [[300, 1070], [170, 910], [60, 890], [-60, 830]], [[296, 1060], [150, 1080], [70, 1150], [-30, 1160]]].map((p, i) => limb(T(p), [[40, 74, 60, 30], [40, 62, 44, 20], [34, 56, 48, 26], [30, 40, 26, 6]][i]));
s.wash(tail, { color: ["#2b1a52", "#3a2168", "#1f1440"], pooling: .6, patches: .5, mottle: 1, rough: .8, dry: .15, seed: "tail" });
model(s, h, union([torso, leg.hind]), { coat, strokes: hide, n: 120, len: [80, 210], wid: [12, 36], angle: (x, y) => (y > 1330 ? 2.35 : x < 420 ? 1.2 - (x - 240) / 400 : x > 700 ? -.9 : .15), dry: .4, dark, shade: blob(T([[260, 1160], [400, 1130], [600, 1150], [800, 1130], [860, 1180], [700, 1260], [380, 1240], [280, 1240]])), light: "#b67ac0", lit: blob(T([[260, 1010], [330, 974], [420, 984], [560, 1008], [640, 980], [620, 1030], [440, 1040], [300, 1060]])), press: .62, seed: "torso" });
model(s, h, leg.fore, { coat, strokes: hide, n: 36, len: [70, 160], wid: [10, 26], angle: .45, dry: .4, dark, shade: blob(T([[700, 1190], [900, 1200], [1040, 1290], [1000, 1330], [700, 1260]])), light: "#b67ac0", lit: blob(T([[780, 1090], [900, 1130], [960, 1160], [860, 1150]])), press: .5, seed: "fore" });
hoof(70, 1452, .85, "hoof c", "#120a20"); hoof(1112, 1302, -.95, "hoof d", "#120a20");
model(s, h, neck, { coat, strokes: hide, n: 60, len: [90, 200], wid: [12, 34], angle: -.85, dry: .4, dark, shade: blob(T([[860, 860], [940, 800], [900, 960], [860, 1100], [760, 1150], [800, 1000]])), light: "#b67ac0", lit: blob(T([[760, 860], [830, 790], [860, 820], [780, 960], [720, 1000]])), press: .5, seed: "neck" });
s.wash(blob(T([[800, 1010], [850, 1000], [860, 1090], [820, 1170], [780, 1180]])), { color: dark, soft: 14, opacity: .5, patches: 0, within: union([torso, neck]), seed: "chest hollow" });
const earF = blob(T([[900, 730], [906, 680], [926, 652, 1], [938, 694], [930, 736]])), ear = blob(T([[866, 748], [856, 700], [866, 656, 1], [892, 688], [902, 730]]));
s.wash(earF, { color: ["#1a0f30"], patches: 0, seed: "far ear" });
model(s, h, head, { coat, strokes: hide, n: 34, len: [60, 130], wid: [9, 24], angle: .75, dry: .4, dark, shade: blob(T([[880, 840], [960, 850], [1040, 900], [1060, 960], [900, 900]])), light: "#c98ac8", lit: blob(T([[920, 740], [970, 760], [1060, 850], [1040, 870], [960, 800]])), press: .6, seed: "head" });
model(s, h, ear, { coat, strokes: null, seed: "ear" });
s.wash(blob(T([[1000, 800], [1046, 838], [1086, 878], [1076, 890], [1030, 856], [990, 818]])), { color: ["#f3e4e4", "#e6c9dc"], patches: 0, dry: .25, rough: .7, within: head, seed: "blaze" });
s.wash(ellipse(956, 792 + D, 34, 22, .5), { color: dark, soft: 8, opacity: .6, patches: 0, within: head, seed: "socket" });
s.wash(blob(T([[938, 788], [952, 780], [968, 786], [976, 800], [960, 802], [946, 798]])), { color: "#080310", patches: 0, family: 0, rough: .3, wobble: 1, seed: "eye" }); s.dabs([[960, 789 + D]], { color: "#ffe58a", size: 6, squash: 1, tooth: 0, seed: "eye light" });
s.stroke(curve(T([[944, 804], [960, 809], [978, 804]])), { color: "#c98ac8", width: 4, pressure: .7, tooth: .5, taper: .8, seed: "under eye" });
const draw = (l, seed, width = 7, color = line, press = .85) => s.stroke(l.map((q) => curve(T(q))), { color, width, pressure: press, tooth: .55, taper: .75, wobble: 3, seed });
draw([[[1072, 890], [1086, 892], [1088, 906]]], "nostril", 11); draw([[[1092, 924], [1062, 920], [1040, 910]]], "mouth", 5, "#7a4a90"); draw([[[926, 784], [948, 774], [972, 780], [986, 796]]], "lid", 10);
draw([[[900, 868], [886, 820], [880, 780]], [[700, 1010], [760, 1080], [780, 1150]], [[640, 1000], [690, 1090], [700, 1180]], [[420, 1000], [440, 1080], [410, 1160]], [[340, 1050], [390, 1110], [380, 1180]], [[560, 1190], [500, 1150], [450, 1140]]], "muscle", 7, "#9a62ac", .6);
// the yellow comes from low and in front: chalk along every under-edge
drawn(s, union([torso, leg.hind]), light, { width: 8, breaks: .3, slip: 3, tooth: .8, without: [rect(0, 900, W, 330), leg.fore, neck], seed: "lit belly line" });
drawn(s, leg.fore, light, { width: 8, breaks: .25, slip: 3, tooth: .8, without: [torso, neck], seed: "lit fore" });
drawn(s, head, light, { width: 8, breaks: .2, slip: 3, tooth: .8, without: [neck, rect(840, 780, 80, 80)], seed: "lit head" });
drawn(s, neck, hot, { width: 7, breaks: .3, slip: 3, tooth: .8, without: [head, torso, rect(500, 700, 330, 400)], seed: "lit throat" });
for (const k of ["farHind", "farFore"]) drawn(s, leg[k], hot, { width: 6, breaks: .4, slip: 3, tooth: .85, without: [torso, leg.hind, leg.fore], seed: "lit " + k });

// the mane: it starts as hair and ends as weather
const M = [[[872, 742], [800, 640], [640, 610], [430, 520]], [[850, 756], [760, 690], [590, 700], [330, 610]], [[820, 786], [720, 750], [540, 780], [250, 660]], [[790, 816], [680, 800], [500, 850], [220, 760]], [[756, 850], [650, 850], [480, 900], [260, 850]], [[720, 886], [620, 900], [470, 950], [330, 930]], [[684, 924], [590, 940], [480, 976], [400, 970]], [[890, 730], [850, 640], [760, 560], [640, 440]], [[886, 726], [900, 650], [860, 560], [800, 440]]];
const Mw = [[46, 92, 150, 190], [44, 88, 140, 170], [42, 84, 120, 130], [40, 76, 100, 80], [38, 66, 74, 40], [36, 54, 50, 16], [30, 42, 34, 8], [42, 86, 140, 180], [34, 66, 110, 150]];
const locks = M.map((p, i) => limb(T(p), Mw[i], { cap: .6 }));
s.wash(locks, { color: ["#2b1a52", "#3a2168", "#1f1440"], pooling: .5, patches: .5, mottle: 1, rough: .8, wobble: 5, dry: .12, seed: "mane" });
const mr = makeRng("mane strokes"), hair = [[], [], [], []];
M.forEach((p, i) => { for (let j = 0; j < 9; j++) { const o = mr.range(-.42, .42), a = mr.range(0, .3), pts = T(p).map(([x, y], k) => [x + mr.range(-6, 6), y + o * Mw[i][k]]); hair[Math.floor(mr() * 4)].push(limb(pts.slice(a > .2 ? 1 : 0), pts.slice(a > .2 ? 1 : 0).map((_, k, l) => (k === 0 ? 5 : k === l.length - 1 ? 4 : mr.range(8, 24))))); } });
hair.forEach((l, i) => s.wash(l, { color: [["#6b3f98", "#7a4aa6"], ["#1a1036", "#140a2a"], ["#a660b0", "#8a56ac"], ["#d07ab0", "#c46aa8"]][i], patches: 0, dry: .42, rough: .7, opacity: i === 3 ? .7 : .85, family: .05, seed: "hair" + i }));
s.stroke(M.slice(0, 7).map((p, i) => curve(T(p).map(([x, y], k) => [x, y + Mw[i][k] * .36]))), { color: "#ffc68a", width: 8, pressure: .6, tooth: .95, taper: .8, wobble: 6, seed: "mane light" });
s.stroke(tail.map((_, i) => curve(T([[[240, 1040], [140, 976], [40, 1006], [-40, 960]], [[240, 1056], [140, 1040], [30, 1086]], [[240, 1030], [160, 930], [40, 900]], [[236, 1060], [150, 1096], [60, 1160]]][i]))), { color: i0(), width: 8, pressure: .6, tooth: .9, taper: .7, wobble: 5, seed: "tail light" });
function i0() { return "#c46aa8"; }

// rain out of the mane, blown behind her
const rr = makeRng("rain"), rain = [[], []];
for (let i = 0; i < 150; i++) { const x = rr.range(-60, W + 60), y = rr.range(620, 1640), l = rr.range(50, 170) * (x < 640 ? 1.2 : .8); if (x > 850 && x < 1130 && y < 1060 && y > 700) continue; if (x > 700 && rr() < .45) continue; rain[i % 2].push(curve([[x, y], [x - l * .2, y + l * .5], [x - l * .42, y + l]])); }
s.stroke(rain[0], { color: "#f6e6f4", width: 6, pressure: .62, tooth: .85, taper: .7, wobble: 1, seed: "rain a" }); s.stroke(rain[1], { color: "#b9a0e0", width: 8, pressure: .5, tooth: .9, taper: .7, wobble: 1, seed: "rain b" });
// where the hooves have just been
const sp = (x, y, k, seed) => {
  const q = makeRng(seed), l = [], c = [];
  for (let i = 0; i < 16; i++) { const a = q.range(-3.0, -.5), d = q.range(50, 170) * k * (a < -1.6 ? 1.25 : .8), P = [[x + q.range(-26, 26), y + 6], [x + Math.cos(a) * d * .55, y + Math.sin(a) * d * .75], [x + Math.cos(a) * d, y + Math.sin(a) * d * .8 + q.range(0, 24)]]; i % 2 ? l.push(limb(P, [16 * k, 11 * k, 2])) : c.push(curve(P)); }
  s.wash(l, { color: ["#fff3b0", "#ffd9c0", "#f6e6f4"], patches: 0, dry: .45, rough: .8, wobble: 4, family: 0, seed });
  s.stroke(c, { color: "#fffbe6", width: 9 * k, pressure: .7, tooth: .95, taper: .7, wobble: 4, seed: seed + "c" });
  h.rub(s, blob([[x - 110 * k, y + 8], [x, y - 22 * k], [x + 100 * k, y + 8], [x, y + 24 * k]]), "#fff6da", { seed: seed + "foam", angle: -.05, press: .75, film: .4, width: 11 });
  s.dabs(scatter(ellipse(x - 30 * k, y - 90 * k, 150 * k, 70 * k), 13, { gap: 24, seed }), { color: ["#fff3b0", "#f6e6f4"], size: [5, 15], tooth: .3, seed: seed + "d" });
};
sp(76, 1578, 1, "splash a"); sp(226, 1584, .85, "splash b");

// words, lit from inside the cloud
const q = makeRng("title"), yel = [["#ffd23c", "#ffe25a", "#ffb93c"], ["#ffc23a", "#ffe066", "#ff9f4a"]];
const word = (list, wd, id) => list.forEach(([c, x, y, w, hh, t], i) => paintLetter(s, q, c, { x, y, w, h: hh, turn: t }, { width: wd, colors: yel[i % 2], light: "#fff2a6", chalk: "#fffbe6", under: "#0d0622", seed: id + i }));
word([["W", 96, 84, 330, 246, -.02], ["I", 512, 92, 50, 238, .02], ["L", 660, 84, 150, 246, -.015], ["D", 890, 90, 200, 240, .02]], 64, "a");
word([["W", 88, 400, 180, 176, .015], ["E", 328, 394, 74, 178, -.02], ["A", 448, 400, 122, 172, .015], ["T", 610, 394, 112, 178, -.015], ["H", 766, 398, 86, 174, .02], ["E", 904, 394, 74, 178, -.02], ["R", 1032, 398, 90, 174, .02]], 46, "b");
s.render();
