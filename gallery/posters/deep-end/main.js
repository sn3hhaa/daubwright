import { blob, brush, createStage, curve, drawn, ellipse, hand, limb, makeRng, mix, model, poly, sliver, union } from "./shared.js";
import { paintLetter } from "./brush.js";
const W = 1200, H = 1800;
const s = await createStage({ width: W, height: H, seed: "deep end", paper: "#f8ead2" }), h = hand(s), bare = h.bare({ amount: 1.1, seed: "torn b" });
const line = "#2a1150", rect = (x, y, w, q) => poly([[x, y], [x + w, y], [x + w, y + q], [x, y + q]]);

// Early light, gold running into pink while it was wet.
h.ground(s, rect(-30, -30, W + 60, 560), ["#ffb98c", "#ff9c80", "#ffcfa0", "#f98591"], { seed: "morning", angle: -.18, busy: .35, chalk: .35, without: bare });
s.wash(blob([[420, -40], [900, -40], [W + 40, 40], [W + 40, 330], [980, 420], [720, 300], [520, 140]]), { color: ["#f4688a", "#ee5a84", "#fb8a86"], soft: 60, opacity: .75, patches: .3, mottle: 1, seed: "pink run" });
brush(s, blob([[-20, 250], [380, 180], [820, 230], [W + 20, 130], [W + 20, 300], [760, 380], [260, 330], [-20, 390]]), ["#ffe3a4", "#ff9a86", "#ffc07a", "#e96a92"], { seed: "cloud bars", n: 30, len: [170, 400], wid: [14, 42], angle: -.1, jitter: .1, dry: .45, opacity: .75, without: bare });
h.sweep(s, curve([[20, 150], [420, 90], [800, 120], [1000, 60]]), ["#fff0c4", "#ffb79a"], { seed: "high cloud", count: 6, spread: 80, press: .6 });

// The sea from inside: thick strokes, cobalt going down to violet.
const surf = [[-30, 470], [90, 452], [230, 468], [380, 446], [540, 464], [700, 444], [860, 462], [1010, 440], [1110, 456], [W + 30, 446]];
const sea = blob([...surf.map((p, i) => (i === 0 || i === surf.length - 1 ? [...p, 1] : p)), [W + 30, H + 30, 1], [-30, H + 30, 1]]);
h.ground(s, sea, ["#2c78cf", "#3f9bdc", "#2560bd", "#67bfe0"], { seed: "shallows", angle: .05, busy: .65, chalk: .5, without: bare });
const deeper = (y, c, soft, op, seed) => s.wash(blob([[-60, y + 60, 1], [200, y - 20], [480, y + 50], [760, y - 30], [1020, y + 40], [W + 60, y - 10, 1], [W + 60, H + 60, 1], [-60, H + 60, 1]]), { color: c, soft, opacity: op, patches: .5, family: .2, mottle: 1, variation: 1, angle: .05, seed, without: bare });
deeper(840, ["#1f4fb0", "#2a5cc0", "#1c419c"], 110, .85, "middle water");
deeper(1160, ["#23309a", "#2b2c92", "#1b3a9c"], 110, .9, "deep water");
deeper(1400, ["#1d1462", "#2a1868", "#15165c"], 80, .95, "bottom water");
brush(s, poly([[-20, 500], [W + 20, 500], [W + 20, 820], [-20, 820]]), ["#1f5cb8", "#58b4e2", "#2f86d6", "#8fd8e6"], { seed: "swell high", n: 62, len: [130, 360], wid: [9, 32], taper: true, angle: .02, jitter: .09, bow: .06, dry: .35, opacity: .85, within: sea });
brush(s, poly([[-20, 820], [W + 20, 820], [W + 20, 1380], [-20, 1380]]), ["#1a3a96", "#2f62c4", "#241f7c", "#3f48b0"], { seed: "swell mid", clip: false, n: 90, len: [140, 380], wid: [12, 40], taper: true, angle: .03, jitter: .1, bow: .07, dry: .35, opacity: .85 });
brush(s, poly([[-20, 1380], [W + 20, 1380], [W + 20, H + 20], [-20, H + 20]]), ["#160f4e", "#2b1f7e", "#1b1a6a", "#3a2684"], { seed: "swell low", clip: false, n: 60, len: [160, 400], wid: [14, 44], taper: true, angle: 0, jitter: .08, bow: .06, dry: .35, opacity: .8, without: bare });
const shaft = (x, w, x2, w2, y2, op, seed) => s.wash(poly([[x, 462], [x + w, 458], [x2 + w2, y2], [x2, y2 + 30]]), { color: "#a8e6f0", soft: 34, opacity: op, patches: 0, family: 0, mode: "light", seed, within: sea });
shaft(120, 90, -40, 200, 1000, .5, "shaft a"); shaft(400, 130, 330, 240, 1300, .4, "shaft b"); shaft(1090, 80, 1150, 150, 1250, .45, "shaft d");
h.rub(s, poly([[130, 480], [215, 478], [130, 900], [-10, 960]]), "#c4f1f2", { seed: "shaft chalk a", angle: 1.8, press: .45, film: 0, width: 15, within: sea });

// The elephant swims nose up. B turns points drawn level into the body's tilt.
const c0 = Math.cos(.17), s0 = Math.sin(.17), B = (l) => l.map(([x, y, k]) => { const a = x - 790, b = y - 780, p = [790 + a * c0 + b * s0, 780 - a * s0 + b * c0]; return k ? [...p, k] : p; });
const coat = ["#b0718c", "#c68a90", "#905c82"], strokesC = ["#c98d92", "#9c5f86", "#744478", "#d8a198", "#8a5284", "#b0748e"], shade = "#3f2478", lightC = "#ffe6bf", edge = "#ffdca0";
const hindFar = limb([[430, 1040], [474, 1172], [430, 1268], [372, 1344]], [170, 128, 98, 106], { cap: .25 });
const frontFar = limb([[676, 960], [690, 1100], [630, 1180], [590, 1266]], [150, 124, 94, 104], { cap: .25 });
for (const [i, l] of [hindFar, frontFar].entries()) {
  model(s, h, l, { coat: ["#5a3f98", "#4a3a98", "#6a4aa0"], strokes: ["#7455a8", "#43348e", "#5a50b0"], n: 16, len: [60, 120], wid: [16, 32], angle: (x, y) => (y < 1140 ? 1.5 : 2.3), dark: "#241a74", shade: i ? blob([[530, 1190], [700, 1160], [720, 1330], [500, 1330]]) : blob([[330, 1250], [520, 1230], [520, 1420], [300, 1420]]), seed: "far" + i });
}
const head = union([blob([[716, 700], [764, 606], [850, 562], [940, 580], [1000, 650], [1010, 740], [980, 820], [900, 868], [800, 870], [730, 800]]), limb([[930, 730], [1010, 712], [1062, 620], [1050, 500], [1014, 390], [1012, 280], [1060, 214]], [190, 160, 116, 90, 76, 66, 58], { cap: .5 }), blob([[850, 830], [930, 820], [1000, 800], [1022, 822], [990, 872], [920, 912], [850, 900]])]);
const body = blob(B([[160, 900], [176, 780], [270, 690], [420, 640], [580, 632], [740, 660], [850, 760], [840, 890], [760, 1010], [620, 1080], [440, 1092], [280, 1060], [190, 990]]));
const hind = union([ellipse(338, 1010, 134, 138), limb([[318, 1030], [292, 1170], [184, 1236], [92, 1312]], [224, 158, 108, 118], { cap: .25 })]);
const front = union([ellipse(738, 930, 106, 112, -.5), limb([[744, 940], [842, 1064], [962, 1084], [1056, 1164]], [178, 142, 104, 116], { cap: .25 })]);
const ear = blob([[806, 640], [742, 566], [636, 548], [548, 600], [520, 716], [548, 846], [622, 944], [694, 938], [742, 850], [800, 770]]);
const tail = limb([[214, 900], [146, 940], [104, 1010], [60, 1046]], [38, 20, 14, 12]);
s.wash([body, head, hind], { color: "#8fd8ea", soft: 60, opacity: .4, patches: 0, family: 0, seed: "light around" });
model(s, h, tail, { coat, strokes: null, seed: "tail" });
model(s, h, body, { coat, strokes: strokesC, n: 110, len: [120, 280], wid: [14, 40], dry: .42, angle: (x, y) => -.62 + (x - 220) / 700, dark: shade, shade: blob(B([[180, 990], [400, 1000], [640, 960], [860, 900], [860, 1120], [180, 1120]])), light: lightC, lit: blob(B([[190, 780], [290, 690], [430, 640], [580, 634], [560, 730], [380, 750], [230, 850]])), press: .78, seed: "body" });
s.wash(blob([[470, 1000], [500, 1100], [430, 1160], [380, 1130]]), { color: shade, mode: "glaze", soft: 16, opacity: .6, patches: 0, within: body, seed: "behind thigh" });
model(s, h, hind, { coat, strokes: strokesC, n: 60, len: [90, 210], wid: [13, 34], dry: .42, angle: (x, y) => (y < 1130 ? 1.15 : 2.5), dark: shade, shade: blob([[60, 1230], [240, 1200], [390, 1080], [430, 1160], [200, 1400], [20, 1400]]), light: lightC, lit: blob([[230, 930], [320, 884], [400, 920], [360, 1000], [260, 1030]]), press: .55, seed: "hind" });
s.wash(blob([[600, 880], [660, 900], [720, 1060], [680, 1100], [600, 1040]]), { color: shade, mode: "glaze", soft: 16, opacity: .6, patches: 0, within: body, without: front, seed: "behind arm" });
model(s, h, front, { coat, strokes: strokesC, n: 54, len: [90, 200], wid: [13, 32], dry: .42, angle: (x, y) => (x < 840 ? 1.0 : .5), dark: shade, shade: blob([[660, 1010], [760, 1060], [900, 1130], [1120, 1200], [1000, 1280], [640, 1160]]), light: lightC, lit: blob([[830, 960], [900, 1020], [990, 1050], [960, 1080], [850, 1050]]), press: .6, seed: "front" });
model(s, h, head, { coat, strokes: strokesC, n: 84, len: [80, 180], wid: [12, 32], dry: .42, angle: (x, y) => (y < 540 ? 1.4 : x > 980 ? 2.0 : -.5 + (y - 700) / 500), dark: shade, shade: blob([[720, 800], [860, 830], [990, 780], [1050, 840], [920, 940], [740, 900]]), light: lightC, lit: blob([[780, 620], [860, 566], [950, 590], [970, 660], [850, 670]]), press: .78, seed: "head" });
s.wash(blob([[1062, 210], [1096, 220], [1056, 300], [1060, 400], [1112, 520], [1130, 620], [1090, 720], [1050, 740], [1086, 620], [1062, 500], [1030, 390], [1030, 290]]), { color: shade, mode: "glaze", soft: 12, opacity: .55, patches: 0, within: head, seed: "trunk shade" });
h.rub(s, blob([[976, 250], [1024, 200], [1046, 230], [1010, 330], [1020, 450], [1000, 480], [982, 400]]), "#fff0d0", { seed: "trunk chalk", angle: 1.4, press: .8, film: .3, width: 10, within: head });
s.wash(blob([[812, 660], [740, 600], [600, 600], [510, 720], [540, 880], [640, 984], [740, 940], [800, 820]]), { color: shade, mode: "glaze", soft: 18, opacity: .6, patches: 0, seed: "ear shadow", within: union([body, head, front]) });
model(s, h, ear, { coat: ["#cf8f98", "#e0a69c", "#b87594"], strokes: ["#f0a79a", "#d98494", "#b46c92", "#f3c3a4"], n: 50, len: [110, 230], wid: [14, 36], dry: .42, angle: (x, y) => Math.atan2(y - 700, x - 830), dark: "#6a3486", shade: blob([[560, 850], [640, 900], [760, 800], [740, 960], [600, 980]]), light: "#fff0d2", lit: blob([[540, 620], [630, 556], [740, 576], [690, 640], [570, 690]]), press: .8, seed: "ear b" });

const draw = (l, seed, width = 7, press = .85, color = line) => s.stroke(l.map((p) => curve(p)), { color, width, pressure: press, tooth: .55, taper: .75, wobble: 3, seed });
draw([[[806, 646], [742, 570], [660, 546]], [[522, 690], [542, 846], [622, 950], [696, 944], [746, 852], [802, 768]], [[790, 868], [880, 878], [960, 842]], [[870, 914], [950, 908], [1016, 850], [1024, 820]], [[1010, 750], [1090, 700], [1122, 610], [1098, 490]], [[1052, 400], [1046, 300], [1084, 236]]], "head lines");
drawn(s, hind, line, { width: 7, breaks: .3, slip: 4, without: blob([[60, 860], [500, 840], [470, 1000], [330, 1120], [180, 1190], [60, 1260]]), seed: "hind line" });
drawn(s, front, line, { width: 7, breaks: .3, slip: 4, without: blob([[560, 800], [900, 760], [1180, 1000], [1160, 1130], [1060, 1110], [900, 1030], [760, 1020], [690, 1000], [600, 960]]), seed: "front line" });
drawn(s, body, line, { width: 6, breaks: .25, slip: 4, without: [hind, front, ear, head, rect(0, 500, 900, 520)], seed: "belly line" });
draw([[[1012, 560], [1058, 552], [1100, 562]], [[1004, 500], [1046, 490], [1084, 498]], [[988, 440], [1022, 430], [1052, 436]], [[980, 380], [1010, 372], [1040, 378]], [[984, 320], [1012, 312], [1036, 318]], [[980, 640], [1030, 632], [1090, 646]], [[694, 620], [646, 700], [636, 800]], [[752, 660], [706, 740], [690, 836]], [[216, 1170], [252, 1204], [290, 1204]], [[900, 1040], [930, 1080], [920, 1116]]], "folds", 5, .65);
// the light catches every upper edge
const lower = { body: rect(0, 960, W, 500), hind: rect(0, 0, W, H), front: blob([[600, 900], [780, 1010], [900, 1090], [1060, 1140], [1100, 1300], [600, 1300]]), head: [rect(700, 690, 500, 400), rect(1060, 240, 140, 500)] };
drawn(s, body, edge, { width: 7, breaks: .3, slip: 3, tooth: .85, without: [lower.body, head, ear, hind], seed: "lit back" });
drawn(s, head, edge, { width: 7, breaks: .3, slip: 3, tooth: .85, without: [...lower.head, ear, body], seed: "lit head" });
drawn(s, front, edge, { width: 6, breaks: .3, slip: 3, tooth: .85, without: [lower.front, body, head, ear], seed: "lit arm" });
drawn(s, ear, edge, { width: 6, breaks: .3, slip: 3, tooth: .85, without: [rect(500, 700, 340, 300), rect(740, 540, 90, 420)], seed: "lit ear" });
s.wash([ellipse(58, 1304, 13, 15, .8), ellipse(82, 1334, 14, 15, .8), ellipse(112, 1354, 14, 14, .8), ellipse(1034, 1206, 14, 13, -.6), ellipse(1066, 1190, 14, 14, -.6), ellipse(1090, 1164, 13, 14, -.6)], { color: ["#f3cdb8", "#dba9b0"], pooling: .5, patches: 0, family: 0, rough: .6, seed: "nails" });
s.wash(limb([[962, 800], [1028, 818], [1088, 790], [1120, 736]], [36, 30, 20, 6]), { color: ["#fff3da", "#f6dcb4"], pooling: .8, rough: .5, patches: .2, family: 0, seed: "tusk" });
draw([[[974, 822], [1034, 836], [1096, 802], [1122, 740]]], "tusk line", 5, .7);
s.wash(ellipse(912, 712, 46, 28, .05), { color: shade, soft: 10, opacity: .45, patches: 0, within: head, seed: "socket" });
s.wash(blob([[892, 702], [906, 694], [928, 694], [938, 703], [924, 718], [902, 717]]), { color: "#1c0b38", patches: 0, family: 0, rough: .5, seed: "eye" });
s.dabs([[921, 701]], { color: "#ffd9a0", size: 8, squash: .95, tooth: 0, seed: "eye light" });
draw([[[874, 700], [904, 690], [950, 694]]], "lid", 9, .95); draw([[[890, 732], [914, 738], [936, 732]]], "bag", 5, .6); draw([[[910, 858], [956, 850], [992, 830]]], "mouth", 7);

// Who has taken the trunk for a post.
const bx = 1066, by = 186;
s.stroke([curve([[bx - 4, by + 4], [bx - 6, by - 26]]), curve([[bx + 10, by + 6], [bx + 8, by - 26]])], { color: line, width: 5, tooth: .2, seed: "bird legs" });
s.wash(union([blob([[bx - 58, by - 34], [bx - 34, by - 66], [bx + 4, by - 84], [bx + 34, by - 66], [bx + 30, by - 36], [bx - 4, by - 22]]), limb([[bx + 18, by - 62], [bx + 34, by - 92], [bx + 18, by - 116], [bx + 28, by - 136]], [30, 17, 14, 20]), ellipse(bx + 30, by - 138, 16, 13)]), { color: ["#fffaf0", "#fbeedd"], pooling: .5, rough: .5, wobble: 2, mottle: .4, patches: 0, family: 0, seed: "bird" });
s.wash(limb([[bx + 42, by - 138], [bx + 78, by - 132]], [10, 2]), { color: "#2a1150", patches: 0, family: 0, seed: "beak" });
s.dabs([[bx + 34, by - 141]], { color: line, size: 5, squash: .95, tooth: 0, seed: "bird eye" });
draw([[[bx - 58, by - 34], [bx - 20, by - 26], [bx + 18, by - 32]], [[bx - 30, by - 52], [bx - 4, by - 44], [bx + 16, by - 54]]], "bird line", 4, .75);

// the surface, thick and broken, and rings where the trunk goes through
s.wash(limb(surf.map(([x, y], i) => [x, y + (i % 2 ? 3 : -3)]), [12, 22, 13, 24, 12, 22, 14, 20, 16, 22]), { color: ["#fff6de", "#dff3f4"], rough: .9, crumble: .6, patches: 0, family: 0, seed: "surface", without: blob([[1000, 400], [1080, 400], [1090, 446], [1004, 446]]) });
const g = makeRng("glints"), gl = []; for (let i = 0; i < 22; i++) gl.push(sliver(g.range(30, 860), 484 + g() ** 1.6 * 110, g.range(50, 150), g.range(6, 14), g));
s.wash(gl, { color: ["#ffd48e", "#ff9d86", "#fff0c8"], patches: 0, dry: .3, rough: .5, family: 0, seed: "sky on water" });
h.loose(s, [curve([[920, 470], [1040, 540], [1180, 500]]), curve([[950, 486], [1040, 512], [1150, 482]])], "#e6fbfb", { seed: "rings", width: 11, press: .8, within: sea });

const r = makeRng("title");
s.wash(blob([[-60, 1450], [200, 1400], [520, 1450], [860, 1390], [1260, 1430], [1260, 1760], [-60, 1760]]), { color: "#120b48", soft: 70, opacity: .5, patches: 0, family: 0, seed: "dark for the words" });
const word = [["D", 86, 1424, 100, 262, -.03], ["E", 250, 1414, 72, 262, .025], ["E", 376, 1428, 72, 256, -.02], ["P", 496, 1416, 88, 268, .03], ["E", 738, 1426, 76, 258, .02], ["N", 868, 1416, 92, 262, -.02], ["D", 1016, 1424, 98, 258, .025]];
word.forEach(([c, x, y, w, hh, turn], i) => paintLetter(s, r, c, { x, y, w, h: hh, turn }, { width: 54, colors: [["#ffb878", "#ff9d66", "#ffa96e"], ["#ff8f7a", "#ffa27a", "#f9708a"], ["#ffad74", "#ff8a74", "#ffbc88"]][i % 3], light: "#ffe6ae", chalk: "#fff8e4", under: "#0b0638", seed: "t" + i }));
h.sweep(s, curve([[-20, 1650], [320, 1680], [700, 1660], [1220, 1690]]), ["#6f8fe0"], { seed: "drift", count: 3, spread: 45, press: .45 });
s.stroke([[1090, 900, 17], [1118, 850, 11], [1076, 960, 9], [1130, 960, 7], [84, 700, 12], [110, 660, 8]].map(([x, y, q]) => curve([[x - q, y], [x, y - q], [x + q, y], [x, y + q], [x - q * .9, y + 3]])), { color: "#e6fbfb", width: 5, pressure: .8, tooth: .7, seed: "bubbles" });
s.render();
