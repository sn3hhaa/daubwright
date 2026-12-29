import { blob, brush, createStage, curve, drawn, ellipse, hand, limb, makeRng, model, poly, scatter, union, bend } from "./shared.js";
import { paintLetter } from "./brush.js";
const W = 1200, H = 1800;
const s = await createStage({ width: W, height: H, seed: "long winter", paper: "#f6efe4" }), h = hand(s), bare = h.bare({ amount: 1.1, seed: "torn w3" });
const line = "#2b1836", rect = (x, y, w, q) => poly([[x, y], [x + w, y], [x + w, y + q], [x, y + q]]);

// Snow light: a blue afternoon laid wet, with the storm driven across it.
h.ground(s, rect(-30, -30, W + 60, 1500), ["#4f78b4", "#6690c6", "#3f62a2", "#86acd4"], { seed: "storm", angle: .32, busy: .4, chalk: .35, without: bare });
s.wash(blob([[-40, 60], [380, -40], [760, 40], [980, 260], [700, 560], [260, 520], [-40, 420]]), { color: ["#a9c6e4", "#c4d6ec"], soft: 90, opacity: .6, patches: .3, mottle: 1, seed: "pale break" });
s.wash(blob([[-40, 900], [400, 1040], [800, 980], [1240, 1100], [1240, 1460], [-40, 1460]]), { color: ["#6a6fb4", "#7f88c4"], soft: 80, opacity: .6, patches: .3, mottle: 1, seed: "lilac low" });
brush(s, rect(-20, 0, W + 40, 1380), ["#3d5f9e", "#8fb4da", "#5a82bc", "#b9d0e8", "#6f74b8"], { seed: "wind", n: 95, len: [160, 420], wid: [10, 42], taper: true, angle: .34, jitter: .1, bow: .08, dry: .42, opacity: .7, clip: false, without: bare });
h.sweep(s, curve([[-20, 60], [380, 210], [800, 330], [1220, 500]]), ["#eef5fb", "#c6daee"], { seed: "gust a", count: 8, spread: 190, press: .55 });

const spine = curve([[884, 330], [900, 500], [874, 750], [868, 1000], [890, 1230], [940, 1480]]);
const neck = limb(spine.pts.filter((_, i) => i % 4 === 0), spine.pts.filter((_, i) => i % 4 === 0).map(([, y]) => 128 + Math.max(0, y - 330) * .13 + Math.max(0, y - 1080) ** 1.35 * .1), { cap: 0 });
const body = blob([[790, 1180], [762, 1300], [750, 1500], [1260, 1520], [1260, 1226], [1130, 1196], [1030, 1110], [900, 1100]]);
const trunk = union([neck, body]);
const coat = ["#e2a24e", "#edb766", "#cf8a3e"], hide = ["#f0c27a", "#d8944a", "#e8ae62", "#c67e3c"], shade = "#5b2f6e", light = "#fff0cc";
s.wash(trunk, { color: "#dce9f6", soft: 50, opacity: .45, patches: 0, family: 0, seed: "snow light" });
// mane, blown back
const m = makeRng("mane"), mane = []; for (const [x, y] of spine.pts) if (y < 1250 && m() < .8) mane.push(limb([[x + 40 + (y - 330) * .05, y - 8], [x + 78 + (y - 330) * .07, y + m.range(-6, 6)], [x + 98 + (y - 330) * .075 + m.range(0, 26), y + m.range(2, 26)]], [22, 16, 4]));
s.wash(mane, { color: ["#8a3c2c", "#6d2a30", "#a8502f"], patches: 0, dry: .3, rough: .6, seed: "mane" });
model(s, h, trunk, { coat, strokes: hide, n: 120, len: [90, 210], wid: [14, 38], angle: (x, y) => 1.5 - Math.max(0, y - 1150) / 500, dry: .4, dark: shade, shade: blob([[950, 300], [1010, 500], [1000, 1080], [1100, 1240], [1260, 1300], [1260, 1540], [980, 1540], [920, 1200], [930, 760]]), light, lit: blob([[800, 480], [850, 480], [820, 1000], [830, 1400], [760, 1400], [770, 1000]]), press: .7, seed: "neck" });
const p = makeRng("patches"), patch = (x, y, q, sq = 1.25) => { const n = 6 + Math.floor(p() * 2), a0 = p() * 6; return blob(Array.from({ length: n }, (_, i) => { const a = a0 + (i / n) * 6.283, d = q * p.range(.78, 1.12); return [x + Math.cos(a) * d, y + Math.sin(a) * d * sq, 1]; })); };
const pts = [...scatter(trunk, 90, { gap: 84, seed: "giraffe patches" })];
s.wash(pts.map(([x, y]) => patch(x, y, 24 + Math.max(0, y - 300) * .012)), { color: ["#8d3f24", "#a5522b", "#7a3226"], pooling: .8, patches: .4, mottle: 1, family: .1, rough: .7, wobble: 3, dry: .1, within: trunk, seed: "patches" });
h.rub(s, blob([[790, 1180], [860, 1160], [900, 1300], [850, 1430], [770, 1420]]), "#ffd999", { seed: "chest chalk", angle: 1.2, press: .5, film: 0, width: 12, within: trunk });

// far ear, horns, head, near ear
const earFar = blob([[812, 262], [776, 222], [742, 180, 1], [796, 190], [836, 236]]);
model(s, h, earFar, { coat: ["#b8743c", "#a2602f"], strokes: null, seed: "far ear" });
const horn = (pts) => limb(pts, [36, 27, 25, 31], { cap: .5 });
const hornFar = horn([[838, 262], [836, 214], [828, 172], [824, 146]]), hornNear = horn([[886, 262], [894, 212], [896, 166], [898, 138]]);
for (const [i, o] of [hornFar, hornNear].entries()) { model(s, h, o, { coat: i ? coat : ["#c07c3e", "#ab6a36"], strokes: hide, n: 6, len: [40, 80], wid: [8, 16], angle: 1.5, seed: "horn" + i }); s.wash(ellipse(i ? 898 : 824, i ? 136 : 144, 20, 19), { color: ["#4a1f2c", "#6d2a30"], pooling: .5, patches: 0, rough: .8, seed: "tuft" + i }); }
const head = blob([[934, 262], [884, 232], [824, 230], [776, 254], [716, 300], [644, 350], [584, 378], [546, 408], [538, 446], [556, 480], [600, 496], [660, 492], [740, 482], [820, 482], [894, 470], [946, 420], [960, 340]]);
model(s, h, head, { coat, strokes: hide, n: 60, len: [70, 160], wid: [12, 30], angle: -.5, dry: .4, dark: shade, shade: blob([[620, 480], [740, 450], [860, 430], [950, 360], [980, 470], [820, 540], [600, 530]]), light, lit: blob([[640, 350], [716, 290], [780, 246], [850, 226], [840, 270], [740, 330], [650, 380]]), press: .8, seed: "head" });
s.wash(blob([[640, 356], [584, 380], [546, 408], [538, 446], [556, 480], [606, 494], [652, 470], [660, 410]]), { color: ["#f7dcae", "#efc894"], soft: 8, pooling: .5, patches: .3, within: head, seed: "muzzle" });
s.wash([patch(868, 392, 26, 1), patch(812, 430, 21, .9), patch(920, 330, 22, 1.1), patch(906, 440, 18, 1), patch(756, 420, 15, .9), patch(852, 290, 14, .9)], { color: ["#a5522b", "#8d3f24"], pooling: .7, patches: .3, mottle: 1, rough: .7, opacity: .85, within: head, seed: "cheek patches" });
const ear = blob([[916, 282], [960, 238], [1030, 214], [1096, 226, 1], [1060, 272], [1000, 304], [940, 312]]);
model(s, h, ear, { coat, strokes: hide, n: 12, len: [60, 120], wid: [10, 22], angle: -.2, dark: shade, shade: blob([[930, 300], [1010, 280], [1090, 230], [1060, 320], [940, 330]]), seed: "near ear" });
s.wash(blob([[948, 286], [990, 252], [1060, 234], [1030, 262], [980, 290]]), { color: ["#e88f7c", "#d9786e"], patches: 0, pooling: .5, rough: .6, seed: "ear inside" });
// a long-suffering eye
s.wash(ellipse(782, 336, 42, 32, -.3), { color: shade, soft: 10, opacity: .4, patches: 0, within: head, seed: "socket" });
s.wash(blob([[752, 344], [764, 322], [790, 314], [814, 326], [810, 346], [786, 358], [764, 356]]), { color: "#200d2a", patches: 0, family: 0, rough: .5, seed: "eye" });
s.dabs([[780, 347]], { color: "#cfe4f6", size: 6, squash: .95, tooth: 0, seed: "eye light" });
const draw = (l, seed, width = 7, press = .85, color = line) => s.stroke(l.map((q) => curve(q)), { color, width, pressure: press, tooth: .55, taper: .75, wobble: 3, seed });
s.wash(blob([[744, 340], [762, 314], [792, 304], [822, 320], [818, 336], [788, 334], [764, 341]]), { color: ["#c98a44", "#b87638"], patches: 0, family: 0, pooling: .5, rough: .4, wobble: 1.5, seed: "heavy lid" });
draw([[[742, 344], [766, 339], [792, 333], [822, 338]]], "lid", 11, .95); draw([[[746, 326], [774, 304], [806, 300]]], "fold", 5, .6);
draw([[[746, 343], [730, 352], [716, 352]], [[758, 341], [744, 354], [732, 360]]], "lashes", 5, .8);
draw([[[762, 366], [788, 370], [812, 360]]], "bag", 5, .6);
draw([[[566, 408], [578, 398], [592, 404]]], "nostril", 9); draw([[[544, 452], [580, 460], [640, 452], [690, 458]]], "mouth", 7);
drawn(s, head, line, { width: 7, breaks: .3, slip: 4, without: blob([[500, 180], [960, 180], [950, 330], [820, 330], [640, 420], [500, 440]]), seed: "head line" });
drawn(s, head, light, { width: 7, breaks: .35, slip: 3, tooth: .85, without: blob([[500, 460], [660, 420], [860, 320], [1000, 200], [1000, 560], [500, 560]]), seed: "head lit" });
drawn(s, trunk, line, { width: 7, breaks: .35, slip: 4, without: [rect(700, 0, 180, H), head, ear], seed: "back line" });

// One scarf. Ten turns, and it has not finished.
const reds = [["#d8262c", "#e83f34", "#b81a30"], ["#e8432f", "#f25c3c", "#cc2a30"], ["#c51f34", "#dc3036", "#a31636"]], q = makeRng("scarf");
const turn = (y, i) => { const j = spine.pts.reduce((a, b) => (Math.abs(b[1] - y) < Math.abs(a[1] - y) ? b : a)), w = (128 + (y - 330) * .13 + Math.max(0, y - 1080) ** 1.35 * .1) / 2 + 17, t = q.range(8, 26) * (i % 3 === 1 ? -.4 : 1), x = j[0]; return limb([[x - w, y - 6 - t], [x - w * .55, y + 18 - t * .4], [x, y + 28], [x + w * .55, y + 20 + t * .4], [x + w, y - 2 + t]], [54, 78, 84, 78, 56], { cap: .7 }); };
const knit = (shape, center, i, n = 26) => {
  const lo = shape.pts.map((a) => a[1]), y0 = Math.min(...lo), y1 = Math.max(...lo);
  s.wash(shape, { color: "#3a1440", soft: 14, opacity: .5, patches: 0, family: 0, seed: "under turn" + i, within: union([trunk, shape]) });
  s.wash(shape, { color: reds[i % 3], pooling: .8, patches: .5, mottle: 1, variation: 1, family: .1, rough: .7, wobble: 4, seed: "turn" + i });
  brush(s, shape, ["#f4644a", "#b3172f", "#e2352f", "#8f1236"], { seed: "wool" + i, n: 14, len: [60, 150], wid: [8, 22], angle: center, jitter: .15, dry: .45, opacity: .8 });
  const ribs = scatter(shape, n, { gap: 15, seed: "rib" + i }).map(([x, y]) => curve([[x - 5, y - 15], [x + 3, y], [x - 3, y + 15]]));
  s.stroke(ribs, { color: i % 2 ? "#ffb08c" : "#7e0f34", width: 6, pressure: .65, tooth: .85, taper: .6, within: shape, seed: "ribs" + i });
  drawn(s, shape, line, { width: 5.5, breaks: .4, slip: 3, without: rect(0, 0, W, (y0 + y1) / 2), seed: "turn line" + i });
};
// the free end flies out behind; the other end goes down and away over the snow
const fly = limb([[930, 1168], [1030, 1120], [1120, 1140], [1230, 1090]], [70, 84, 74, 80], { cap: 0 });
knit(fly, -.15, 0, 30);
for (let i = 10; i >= 0; i--) knit(turn(510 + i * 67, i), .1, i);
h.rub(s, blob([[786, 520], [838, 500], [820, 800], [812, 1190], [762, 1190], [770, 820]]), "#ff9a84", { seed: "wool chalk c", angle: .12, press: .45, film: .12, width: 15, within: union([...Array.from({ length: 11 }, (_, i) => turn(510 + i * 67, i))]) });

// deep snow
const bank = blob([[-40, 1390, 1], [160, 1352], [420, 1384], [660, 1358], [900, 1392], [1100, 1350], [W + 40, 1370, 1], [W + 40, H + 40, 1], [-40, H + 40, 1]]);
h.ground(s, bank, ["#eef2f6", "#dbe5f2", "#f8f4ee", "#c9d6ec"], { seed: "snow", angle: -.04, busy: .4, chalk: .15, without: bare });
s.wash(bank, { color: ["#f3f6fb", "#dde7f6", "#fbf7f1"], family: 0, patches: .3, mottle: .12, pooling: .3, rough: .7, wobble: 8, opacity: .82, seed: "clean snow", without: bare });
brush(s, bank, ["#b9c8e6", "#ffffff", "#d3def0", "#c6bfe2"], { seed: "drifts", n: 46, len: [170, 420], wid: [12, 40], taper: true, angle: -.05, jitter: .1, bow: .1, dry: .45, opacity: .7 });
h.rub(s, blob([[700, 1380], [900, 1410], [1220, 1370], [1220, 1440], [860, 1470], [680, 1430]]), "#7f8cc8", { seed: "blue foot", angle: -.05, press: .6, film: .4, width: 14, within: bank });
const trail = limb([[1240, 1716], [1010, 1748], [780, 1712], [540, 1750], [300, 1716], [110, 1752], [-50, 1722]], [66, 74, 66, 76, 66, 74, 66], { cap: 0 });
h.rub(s, blob([[-30, 1760], [300, 1748], [700, 1778], [1230, 1750], [1230, 1800], [-30, 1800]]), "#8f9cd0", { seed: "trail shadow", angle: 0, press: .7, film: .5, width: 13 });
knit(trail, 0, 21, 90);

// words: the first made of snow and stretched by the wait, the second pressed into the drift
const r = makeRng("title");
const snowy = { colors: ["#f4f7fb", "#dfe9f5", "#fbf6ee"], light: "#ffffff", chalk: "#ffffff", under: "#22386e" };
[["L", 84, 640, 92, 640, -.012], ["O", 214, 652, 96, 622, .01], ["N", 366, 636, 104, 640, -.008], ["G", 520, 650, 116, 624, .012]].forEach(([c, x, y, w, hh, t], i) => paintLetter(s, r, c, { x, y, w, h: hh, turn: t }, { width: 54, ...snowy, seed: "l" + i }));
const ink = [["#27337e", "#34449a", "#1e2466"], ["#3a3f98", "#2b3586", "#4d4aa4"]];
[["W", 84, 1428, 196, 226, -.02], ["I", 330, 1436, 40, 218, .02], ["N", 428, 1426, 124, 226, -.015], ["T", 610, 1434, 128, 220, .015], ["E", 790, 1428, 96, 224, -.015], ["R", 954, 1434, 142, 222, .02]].forEach(([c, x, y, w, hh, t], i) => paintLetter(s, r, c, { x, y, w, h: hh, turn: t }, { width: 52, colors: ink[i % 2], light: "#5a6cc0", chalk: "#dfe8f6", under: "#a9b8de", seed: "w" + i }));

// what has settled on it, and what is still arriving
s.wash([blob([[776, 256], [800, 226], [840, 214], [880, 222], [910, 240], [870, 244], [820, 244]]), blob([[600, 372], [630, 346], [668, 330], [676, 340], [640, 362]]), blob([[806, 132], [824, 116], [842, 132], [826, 138]]), blob([[880, 124], [898, 106], [918, 124], [900, 131]])], { color: ["#ffffff", "#e6eef8"], pooling: .4, rough: .9, crumble: .4, patches: 0, family: 0, seed: "settled" });
s.dabs(scatter(rect(0, 0, W, 1700), 120, { gap: 40, seed: "flakes" }).filter(([x, y]) => !(x > 730 && x < 850 && y > 280 && y < 380)), { color: ["#ffffff", "#eaf2fb"], size: [6, 20], squash: .8, tooth: .35, seed: "flakes" });
s.stroke(scatter(rect(0, 0, W, 1340), 34, { gap: 90, seed: "fast flakes" }).filter(([x, y]) => !(x > 640 && x < 900 && y > 260 && y < 420)).map(([x, y]) => curve([[x, y], [x + 30, y + 9], [x + 58, y + 20]])), { color: "#ffffff", width: 7, pressure: .65, tooth: .9, taper: .6, seed: "fast flakes" });
s.render();
