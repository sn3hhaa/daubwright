import { blob, brush, createStage, curve, drawn, ellipse, hand, limb, makeRng, model, poly, scatter, union } from "./shared.js";
import { paintLetter } from "./brush.js";
const W = 1200, H = 1800, CX = 600;
const s = await createStage({ width: W, height: H, seed: "table for one", paper: "#f3e6cc" }), h = hand(s), bare = h.bare({ amount: 1, seed: "torn t2" });
const line = "#1f1420", rect = (x, y, w, q) => poly([[x, y], [x + w, y], [x + w, y + q], [x, y + q]]), flip = (p) => p.map(([x, y, k]) => (k ? [2 * CX - x, y, k] : [2 * CX - x, y])), both = (p) => [p, flip(p)];

// A green room late in the evening, one lamp left on.
h.ground(s, rect(-30, -30, W + 60, 1300), ["#0f4a40", "#17594a", "#0b3b38", "#246b54"], { seed: "wall", angle: 1.35, busy: .4, chalk: .3, without: bare });
brush(s, rect(-20, -20, W + 40, 1240), ["#0a3634", "#1c6350", "#0f473f", "#2c7a5c"], { seed: "wall strokes", n: 90, len: [140, 360], wid: [16, 48], angle: 1.4, jitter: .22, dry: .42, opacity: .6, clip: false, without: bare });
s.wash(blob([[600, 150], [860, 330], [1090, 760], [1180, 1240], [20, 1240], [110, 760], [340, 330]]), { color: ["#d98f34", "#c07a34"], soft: 100, opacity: .5, patches: 0, mottle: 1, family: 0, angle: 1.5, seed: "lamp air" });
s.wash(ellipse(600, 440, 360, 300), { color: ["#ffcf6a", "#f2b04a"], soft: 100, opacity: .85, patches: 0, mottle: .8, family: 0, angle: 1.5, seed: "lamp heart" });
const ray = makeRng("rays"); s.stroke(Array.from({ length: 26 }, () => { const a = ray.range(.25, 2.9), d = ray.range(60, 300), l = ray.range(60, 220); return curve([[600 + Math.cos(a) * d * 1.3, 290 + Math.sin(a) * d], [600 + Math.cos(a) * (d + l) * 1.3, 290 + Math.sin(a) * (d + l)]]); }), { color: "#ffe39a", width: 15, pressure: .42, tooth: 1, taper: .8, wobble: 3, seed: "lamp rays" });
// the other tables have gone home
for (const [x, y, k] of [[118, 1010, 1], [1092, 960, .86]]) {
  s.wash(ellipse(x, y - 60 * k, 90 * k, 80 * k), { color: "#e9a748", soft: 34, opacity: .5, patches: 0, family: 0, angle: 1.5, seed: "far glow" + x });
  h.thing(s, blob([[x - 78 * k, y, 1], [x + 78 * k, y - 4, 1], [x + 96 * k, y + 150 * k, 1], [x + 20 * k, y + 142 * k], [x - 96 * k, y + 154 * k, 1]]), ["#6d8f78", "#86a488", "#587d6c"], { seed: "far cloth" + x, angle: 1.4 });
  s.wash(limb([[x, y], [x, y - 34 * k]], [9 * k, 8 * k]), { color: "#f3dfb0", patches: 0, seed: "far candle" + x }); s.dabs([[x, y - 46 * k]], { color: "#ffd76e", size: 16 * k, squash: 1, tooth: .1, seed: "far flame" + x });
}
// lamp
s.stroke(curve([[604, -20], [601, 80], [600, 150]]), { color: line, width: 7, tooth: .3, taper: 0, seed: "cord" });
const shadeL = blob([[560, 150, 1], [640, 150, 1], [690, 190], [742, 262, 1], [600, 280], [458, 262, 1], [510, 190]]);
model(s, h, shadeL, { coat: ["#c5472f", "#d95a36", "#a5362c"], strokes: ["#ee7a45", "#b93c2e", "#8f2a2c"], n: 18, len: [60, 120], wid: [12, 26], angle: (x) => 1.57 - (x - 600) / 260, light: "#ffd9a0", lit: blob([[500, 210], [560, 165], [580, 240], [500, 255]]), dark: "#4a1428", shade: blob([[650, 150], [750, 260], [660, 280]]), seed: "lampshade" });
s.wash(ellipse(600, 268, 134, 19), { color: ["#fff6d2", "#ffe7a0"], pooling: .3, patches: 0, family: 0, seed: "bulb light" });
drawn(s, shadeL, line, { width: 5, breaks: .4, slip: 3, seed: "lamp line" });

// The guest.
const coat = ["#a5654c", "#b87659", "#8a4e44"], hide = ["#c98a66", "#94543f", "#74403e", "#dba078", "#a96a50"], dark = "#2a2340", light = "#ffe0a4", edge = "#ffd987";
const body = blob([[228, 1260, 1], [230, 1080], [276, 900], [316, 750], [384, 620], [600, 560], [816, 620], [884, 750], [924, 900], [970, 1080], [972, 1260, 1]]);
s.wash(blob([[180, 1250], [250, 900], [420, 600], [800, 600], [960, 900], [1030, 1250]]), { color: "#08282c", soft: 40, opacity: .6, patches: 0, family: 0, angle: 1.5, seed: "his bulk behind" });
model(s, h, body, { coat, strokes: hide, n: 130, len: [110, 250], wid: [16, 44], angle: (x, y) => (x < CX ? 1 : -1) * (y < 760 ? .5 : .35) + (x < CX ? -.95 : .95) * Math.min(1, Math.abs(x - CX) / 260), dry: .4, dark, shade: blob([[210, 1270], [240, 1040], [330, 960], [440, 1120], [760, 1120], [870, 960], [960, 1040], [990, 1270]]), light, lit: blob([[380, 720], [440, 620], [520, 600], [470, 720], [370, 850]]), press: .6, seed: "body" });
const arc = (y, a, b, sag) => curve([[CX - a, y], [CX - a * .6, y + sag * .8], [CX - b, y + sag]]);
s.stroke([[800, 236, 90, 90], [868, 262, 110, 110], [940, 290, 140, 120], [1020, 322, 180, 120]].flatMap(([y, a, b, g]) => { const c = arc(y, a, b, g); return [c, { closed: false, pts: flip(c.pts) }]; }), { color: "#4a2440", width: 11, pressure: .75, tooth: .7, taper: .8, wobble: 5, within: body, seed: "neck folds" });
s.stroke([[814, 232, 100, 90], [882, 258, 120, 108], [954, 286, 150, 118]].flatMap(([y, a, b, g]) => { const c = arc(y, a, b, g); return [c, { closed: false, pts: flip(c.pts) }]; }), { color: "#f0b884", width: 10, pressure: .6, tooth: .9, taper: .8, wobble: 6, within: body, seed: "fold light" });
// napkin, tucked in properly
const bib = blob([[410, 806, 1], [500, 850], [600, 866], [700, 850], [790, 806, 1], [772, 930], [704, 1050], [606, 1160, 1], [500, 1052], [430, 930]]);
s.wash(bib, { color: dark, soft: 18, opacity: .5, patches: 0, family: 0, within: body, seed: "bib shade" });
model(s, h, bib, { coat: ["#2f7f86", "#3e9698", "#22676f"], strokes: ["#57adA8".toLowerCase(), "#1f5f6a", "#3a8d90"], n: 34, len: [80, 170], wid: [14, 32], angle: (x) => 1.57 - (x - CX) / 330, dark: "#10283f", shade: blob([[620, 860], [800, 800], [770, 960], [610, 1170], [640, 1000]]), light: "#d8f0dc", lit: blob([[430, 830], [520, 860], [520, 980], [450, 930]]), press: .6, seed: "bib" });
s.stroke([curve([[470, 850], [520, 960], [596, 1090]]), curve([[560, 880], [580, 980], [604, 1080]]), curve([[724, 852], [680, 970], [616, 1090]])], { color: "#123440", width: 7, pressure: .7, tooth: .6, taper: .8, seed: "bib folds" });
drawn(s, bib, line, { width: 6, breaks: .35, slip: 3, without: rect(0, 0, W, 880), seed: "bib line" });
// head
const head = blob([[600, 420], [692, 432], [764, 486], [800, 570], [828, 680], [796, 780], [700, 828], [600, 840], [500, 828], [404, 780], [372, 680], [400, 570], [436, 486], [508, 432]]);
s.wash(blob([[380, 700], [600, 860], [820, 700], [800, 860], [600, 920], [400, 860]]), { color: dark, soft: 24, opacity: .55, patches: 0, family: 0, within: union([body, bib]), seed: "under the head" });
model(s, h, head, { coat, strokes: hide, n: 74, len: [70, 160], wid: [13, 34], angle: (x, y) => (y < 540 ? (x - CX) / 220 : (x < CX ? 1.2 : -1.2)), dry: .4, dark, shade: blob([[390, 640], [450, 660], [480, 800], [600, 850], [720, 800], [750, 660], [810, 640], [800, 860], [400, 860]]), light, lit: blob([[470, 480], [520, 432], [600, 418], [690, 432], [736, 486], [600, 510]]), press: .85, seed: "head" });
s.stroke([curve([[490, 500], [600, 478], [712, 502]]), curve([[512, 534], [600, 516], [690, 536]]), curve([[540, 566], [600, 554], [662, 568]]), curve([[430, 540], [470, 528], [510, 552]]), curve([[770, 540], [730, 528], [690, 552]])], { color: "#4a2440", width: 7, pressure: .7, tooth: .65, taper: .8, seed: "brow folds" });
// eyes, on the fish
for (const k of [-1, 1]) {
  const x = CX + k * 132;
  s.wash(ellipse(x, 606, 50, 36, k * .2), { color: "#3a1c38", soft: 12, opacity: .55, patches: 0, within: head, seed: "socket" + k });
  s.wash(blob([[x - 22, 606], [x, 602], [x + 22, 606], [x + 11, 620], [x - 10, 620]]), { color: ["#f4dcb8", "#e8c89c"], patches: 0, family: 0, seed: "white" + k });
  s.wash(ellipse(x - k * 3, 610, 15, 10), { color: "#1a0d18", patches: 0, family: 0, seed: "iris" + k });
  s.dabs([[x - k * 4 - 4, 606]], { color: "#ffe9b8", size: 6, squash: 1, tooth: 0, seed: "wet" + k });
  s.stroke([curve([[x - 34, 610], [x, 598], [x + 34, 610]]), curve([[x - 30, 588], [x, 578], [x + 30, 588]])], { color: line, width: 13, pressure: .95, tooth: .4, taper: .6, seed: "lid" + k });
  s.stroke([curve([[x - 28, 632], [x, 642], [x + 28, 632]]), curve([[x - 22, 654], [x + 2, 662], [x + 24, 654]])], { color: "#4a2440", width: 6, pressure: .7, tooth: .6, taper: .8, seed: "bags" + k });
}
// tusks under the whiskers
const tuskL = limb([[514, 790], [496, 910], [506, 1020], [536, 1104]], [68, 60, 42, 8]), tuskR = limb(flip([[514, 790], [496, 910], [506, 1020], [536, 1104]]), [68, 60, 42, 8]);
for (const [i, t] of [tuskL, tuskR].entries()) { const dx = i ? 14 : 14; s.wash({ closed: true, pts: t.pts.map(([x, y]) => [x + dx, y + 8]) }, { color: "#0e2438", soft: 9, opacity: .55, patches: 0, family: 0, within: union([bib, body]), seed: "tusk shadow" + i }); model(s, h, t, { coat: ["#fbeccb", "#f3d9a6", "#fff6e0"], strokes: ["#fff7e2", "#e9c68c", "#f6e0b4"], n: 12, len: [80, 160], wid: [6, 14], angle: 1.57, dark: "#a8703c", shade: i ? blob([[690, 800], [740, 800], [712, 1020], [660, 1100], [690, 930]]) : blob([[524, 800], [570, 800], [548, 1020], [526, 1100], [526, 930]]), seed: "tusk" + i }); drawn(s, t, line, { width: 5, breaks: .4, slip: 2, wobble: 2, seed: "tusk line" + i }); }
s.wash(blob([[552, 810], [648, 810], [638, 872], [600, 890], [562, 872]]), { color: ["#5c2f38", "#70383c"], pooling: .6, patches: 0, seed: "chin" });
const padL = blob([[602, 672], [530, 644], [434, 656], [364, 716], [362, 796], [434, 852], [540, 850], [604, 800]]), padR = { closed: true, pts: flip(padL.pts) };
for (const [i, q] of [padL, padR].entries()) { const X = (x) => (i ? 2 * CX - x : x); model(s, h, q, { coat: ["#c98d6c", "#dba57e", "#b57858"], strokes: ["#e8b890", "#c08060", "#a86a52", "#f0c8a0"], n: 26, len: [50, 110], wid: [10, 24], angle: i ? .5 : -.5 + 3.14, dark, shade: blob([[430, 790], [500, 800], [600, 770], [610, 850], [430, 850]].map(([x, y]) => [X(x), y])), light, lit: blob([[470, 690], [540, 664], [580, 690], [500, 730]].map(([x, y]) => [X(x), y])), press: .7, seed: "pad" + i }); drawn(s, q, line, { width: 6, breaks: .3, slip: 3, without: rect(0, 0, W, 730), seed: "pad line" + i }); }
s.wash(blob([[540, 668], [560, 640], [600, 630], [640, 640], [660, 668], [630, 694], [600, 700], [570, 694]]), { color: ["#4a2432", "#5e2f38", "#38192c"], pooling: .6, patches: .3, rough: .5, seed: "nose" });
s.stroke([curve([[560, 676], [570, 662], [586, 672]]), curve([[614, 672], [630, 662], [640, 676]])], { color: "#150a14", width: 11, tooth: .1, seed: "nostrils" });
h.rub(s, blob([[566, 646], [600, 634], [634, 646], [600, 656]]), "#e8b08c", { seed: "nose light", angle: 0, press: .7, film: 0, width: 7 });
// a moustache like a broom
const r = makeRng("whiskers"), wh = [], w2 = [];
for (const k of [-1, 1]) for (let i = 0; i < 62; i++) { const x = r.range(34, 214), y = 716 + r.range(0, 96) - Math.abs(x - 110) * .16, l = r.range(66, 150), a = .4 + (214 - x) / 214 * .95 + r.range(-.14, .14); (i % 3 ? wh : w2).push(curve([[CX + k * x, y], [CX + k * (x + Math.cos(a) * l * .5), y + Math.sin(a) * l * .42], [CX + k * (x + Math.cos(a) * l * .86), y + Math.sin(a) * l]])); }
s.stroke(w2, { color: "#5a2f38", width: 6, pressure: .85, tooth: .4, taper: .8, wobble: 1.5, seed: "whisk dark" });
s.stroke(wh, { color: "#fff0cc", width: 6.5, pressure: .9, tooth: .45, taper: .8, wobble: 1.5, seed: "whisk light" });
drawn(s, head, edge, { width: 8, breaks: .25, slip: 3, tooth: .85, without: rect(0, 600, W, 600), seed: "lit head" });
drawn(s, body, edge, { width: 7, breaks: .4, slip: 4, tooth: .85, without: [head, rect(0, 960, W, 400)], seed: "lit shoulders" });
drawn(s, body, line, { width: 7, breaks: .35, slip: 4, without: [head, rect(0, 0, W, 900), rect(260, 1200, 680, 100)], seed: "body line" });

// The table: a white cloth with all the light on it.
const topE = blob([[-40, 1218, 1], [200, 1176], [600, 1160], [1000, 1176], [W + 40, 1218, 1], [W + 40, 1320, 1], [-40, 1320, 1]]);
s.wash(topE, { color: ["#fff1cf", "#f7dfae", "#fff8e4"], family: 0, patches: .4, mottle: .3, pooling: .5, rough: .6, wobble: 6, seed: "table top" });
brush(s, topE, ["#fff9e8", "#f2d49c", "#fbe6bc"], { seed: "top strokes", n: 26, len: [160, 360], wid: [10, 28], angle: 0, jitter: .08, dry: .45, opacity: .7 });
h.rub(s, blob([[210, 1180], [420, 1170], [600, 1186], [800, 1170], [990, 1180], [900, 1216], [300, 1216]]), "#8c6a66", { seed: "his shadow", angle: 0, press: .6, film: .45, width: 13, within: topE });
const drape = blob([[-40, 1290, 1], [300, 1306], [600, 1298], [900, 1308], [W + 40, 1288, 1], [W + 40, H + 40, 1], [-40, H + 40, 1]]);
s.wash(drape, { color: ["#efdcb4", "#e4cb9e", "#f6e8c8"], family: 0, patches: .5, mottle: .3, pooling: .5, rough: .6, wobble: 6, angle: 1.5, seed: "cloth", without: bare });
brush(s, drape, ["#fff4d8", "#d9bd92", "#f3dfb8", "#cdb59a"], { seed: "cloth strokes", n: 64, len: [180, 420], wid: [14, 44], angle: 1.55, jitter: .1, dry: .45, opacity: .6, without: bare });
s.wash([[40, 30], [352, 24], [660, 20], [930, 26], [1168, 34]].map(([x, w]) => limb([[x, 1310], [x - 14, 1540], [x + 10, 1840]], [w * .4, w, w * 1.8])), { color: ["#a98f8c", "#b89c8e"], soft: 14, opacity: .5, patches: 0, family: 0, seed: "deep folds", within: drape });
h.loose(s, curve([[-20, 1296], [300, 1312], [600, 1304], [900, 1314], [1220, 1294]]), "#8a5f5a", { seed: "hem of light", width: 8, press: .7 });
// flippers, politely on the table
for (const k of [0, 1]) {
  const F = (p) => (k ? flip(p) : p), fl = blob(F([[236, 1040], [330, 1030], [360, 1110], [420, 1164], [486, 1196], [492, 1232], [430, 1250], [330, 1252], [226, 1238], [186, 1160], [200, 1090]]));
  model(s, h, fl, { coat: ["#94573f", "#a5654c", "#7a4440"], strokes: hide, n: 30, len: [70, 160], wid: [12, 30], angle: k ? -.75 : .75, dry: .4, dark, shade: blob(F([[180, 1180], [320, 1210], [500, 1220], [480, 1270], [180, 1270]])), light, lit: blob(F([[250, 1050], [330, 1050], [400, 1150], [470, 1196], [380, 1190], [290, 1120]])), press: .62, seed: "flipper" + k });
  s.stroke([[[486, 1214], [430, 1206], [390, 1184]], [[462, 1240], [400, 1230], [356, 1208]], [[410, 1250], [360, 1242], [322, 1222]]].map((p) => curve(F(p))), { color: line, width: 6, pressure: .8, tooth: .55, taper: .7, seed: "toes" + k });
  drawn(s, fl, line, { width: 6.5, breaks: .3, slip: 3, without: blob(F([[150, 1000], [360, 1000], [420, 1130], [300, 1130], [240, 1110], [150, 1120]])), seed: "flipper line" + k });
}
// one plate, one fish
h.rub(s, ellipse(604, 1262, 150, 22), "#8c6a66", { seed: "plate shade", angle: 0, press: .7, film: .5, width: 11 });
s.wash(ellipse(600, 1240, 138, 32), { color: ["#ffffff", "#e6eef0"], pooling: .6, patches: .2, family: 0, mottle: .2, rough: .4, seed: "plate" });
s.stroke(ellipse(600, 1238, 100, 20), { color: "#7fa8b0", width: 5, pressure: .7, tooth: .6, seed: "plate ring" }); drawn(s, ellipse(600, 1240, 138, 32), line, { width: 5, breaks: .35, slip: 2, wobble: 2, seed: "plate line" });
const fish = blob([[520, 1232], [552, 1214], [600, 1208], [642, 1220], [662, 1226], [690, 1208, 1], [684, 1230], [694, 1250, 1], [660, 1236], [630, 1244], [580, 1248], [540, 1244]]);
s.wash(fish, { color: ["#5f93b8", "#7fb0c8", "#3f6f9c"], pooling: .7, patches: .3, rough: .4, wobble: 1.5, seed: "fish" });
s.stroke([curve([[560, 1238], [600, 1242], [640, 1236]]), curve([[554, 1222], [560, 1232], [554, 1240]])], { color: "#eaf6f4", width: 5, pressure: .8, tooth: .6, seed: "fish light" }); s.dabs([[538, 1228]], { color: line, size: 7, squash: 1, tooth: 0, seed: "fish eye" }); drawn(s, fish, line, { width: 4, breaks: .3, slip: 1.5, wobble: 1.5, seed: "fish line" });

// the words are the pattern on the cloth
const q = makeRng("title"), wine = [["#8e1f3a", "#a82a40", "#741634"], ["#a5283a", "#c03a42", "#8a1c38"]];
const word = (list, wd, id) => list.forEach(([c, x, y, w, hh, t], i) => paintLetter(s, q, c, { x, y, w, h: hh, turn: t }, { width: wd, colors: wine[i % 2], light: "#d85a50", chalk: "#ffdcb8", under: "#c4a184", seed: id + i }));
word([["T", 90, 1346, 176, 190, -.02], ["A", 304, 1352, 170, 186, .015], ["B", 544, 1346, 132, 190, -.015], ["L", 760, 1350, 112, 186, .02], ["E", 948, 1346, 146, 190, -.02]], 52, "a");
word([["F", 90, 1592, 104, 160, .015], ["O", 246, 1588, 124, 164, -.02], ["R", 430, 1594, 116, 160, .015], ["O", 676, 1588, 126, 164, .02], ["N", 864, 1592, 104, 160, -.015], ["E", 1026, 1588, 88, 164, .02]], 46, "b");
s.render();
