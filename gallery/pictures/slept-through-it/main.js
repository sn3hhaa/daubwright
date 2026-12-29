import { blob, brush, createStage, curve, drawn, ellipse, hand, limb, makeRng, model, pencil, poly, scatter, union } from "./shared.js";
const W = 1200, H = 1200, hot = "#ffa91c", ink = "#3a1636";
const s = await createStage({ width: W, height: H, seed: "slept through it", paper: hot }), h = hand(s);
s.wash(poly([[-20, -20], [W + 20, -20], [W + 20, H + 20], [-20, H + 20]]), { color: [hot, "#ffb835", "#fb9a18"], patches: 0.35, pooling: 0.4, mottle: 0.55, variation: 1, family: 0, angle: 0.8, seed: "hot" });
h.rub(s, blob([[60, 1000], [240, 1100], [420, 1160], [80, 1150]]), "#ffd873", { seed: "corner chalk", angle: 0.4, press: 0.5, width: 15, film: 0.2 });
h.rub(s, blob([[900, 50], [1150, 60], [1140, 300], [1060, 180]]), "#ff7a2c", { seed: "corner chalk 2", angle: 0.8, press: 0.5, width: 15, film: 0.3 });
const cx = 600, cy = 590, disk = ellipse(cx, cy, 478, 478);
pencil(s, [ellipse(cx, cy, 496, 494), ellipse(cx, cy, 520, 518)], ink, { width: 3.4, seed: "rings" });
pencil(s, Array.from({ length: 28 }, (_, i) => { const a = i / 28 * Math.PI * 2; return curve([[cx + Math.cos(a) * 528, cy + Math.sin(a) * 526], [cx + Math.cos(a) * 556, cy + Math.sin(a) * 554]]); }), ink, { width: 3.2, seed: "ticks" });
// dusk in the canopy
brush(s, disk, ["#4a2a7a", "#5c3790", "#3a2168", "#7448a0", "#51307f"], { seed: "dusk", n: 130, len: [150, 340], wid: [44, 90], angle: (x, y) => -0.35 + (x - 600) / 1800, jitter: 0.2, dry: 0.2 });
s.wash(blob([[120, 560], [420, 480], [800, 520], [1080, 460], [1080, 800], [600, 860], [120, 800]]), { color: ["#e0608c", "#f08a7a"], soft: 80, opacity: 0.65, patches: 0, family: 0, mottle: 0.6, within: disk, seed: "last light" });
brush(s, blob([[130, 620], [1070, 560], [1070, 800], [130, 860]]), ["#f58f7c", "#d8568c", "#ffb07a", "#a8488e"], { seed: "light bars", n: 40, len: [150, 340], wid: [12, 38], angle: -0.1, jitter: 0.1, dry: 0.5, taper: true, within: disk });
s.wash(ellipse(800, 270, 82, 80), { color: ["#fff0c4", "#ffe09a"], family: 0, patches: 0.4, pooling: 0.7, mottle: 1, wobble: 4, rough: 0.5, seed: "moon" });
h.rub(s, ellipse(800, 270, 130, 126), "#f5b8a0", { seed: "moon chalk", angle: -0.4, press: 0.45, film: 0.25, width: 12, within: disk });
// leaves hanging in
const leaf = (x, y, a, l, w) => { const q = Math.cos(a), k = Math.sin(a), P = (u, v) => [x + (u * q - v * k) * l, y + (u * k + v * q) * l]; return blob([[...P(0, 0), 1], P(0.3, -w), P(0.7, -w * 0.8), [...P(1, 0), 1], P(0.7, w * 0.7), P(0.3, w)]); };
const leaves = [[150, 250, 0.5, 210, 0.17], [250, 140, 0.9, 200, 0.18], [390, 90, 1.25, 190, 0.16], [120, 420, 0.1, 170, 0.17], [990, 330, 2.6, 180, 0.17], [1080, 480, 2.9, 200, 0.16], [1010, 900, 3.6, 200, 0.18], [880, 1010, 4.0, 210, 0.17], [190, 880, -0.4, 200, 0.18], [330, 1010, -0.9, 200, 0.17], [560, 1075, -1.4, 170, 0.18]];
leaves.forEach(([x, y, a, l, w], i) => { const f = leaf(x, y, a, l, w); s.wash(f, { color: [["#1d4a4c", "#2a6656"], ["#24324f", "#30506a"], ["#6c2a60", "#8a3a68"]][i % 3], patches: 0.5, pooling: 0.6, mottle: 1, rough: 0.5, wobble: 3, within: disk, seed: "leaf" + i }); brush(s, f, [["#58a07a", "#2f7a66"], ["#5a7fa0", "#3a5a80"], ["#c05a80", "#a04474"]][i % 3], { seed: "leaf strokes" + i, n: 6, len: [50, 110], wid: [6, 13], angle: a, jitter: 0.12, dry: 0.45, taper: true, within: disk }); s.stroke(curve([[x, y], [x + Math.cos(a) * l * 0.9, y + Math.sin(a) * l * 0.9]]), { color: "#ffc36a", width: 4, tooth: 0.8, within: disk, seed: "rib" + i }); });
// branch, running out of the frame both ways
const branch = limb([[20, 700], [240, 640], [520, 618], [840, 626], [1050, 590], [1190, 520]], [120, 104, 92, 96, 78, 54], { cap: 0 }), twig = limb([[930, 610], [1010, 690], [1120, 740]], [54, 32, 14]);
model(s, h, twig, { coat: ["#5a2a34", "#743a38"], strokes: ["#8d4c40", "#451f30"], n: 10, len: [50, 110], wid: [8, 18], angle: 0.6, seed: "twig" });
// far limbs and tail
const fur = ["#eda63a", "#f3b850", "#d98a28"], furS = ["#ffd07a", "#d07f22", "#f7bd58", "#c46c1c", "#ffdf9c"], fark = ["#b0651c", "#c27826"];
const farFore = limb([[410, 580], [372, 690], [392, 790], [380, 836]], [80, 52, 40, 48]), farHind = limb([[930, 570], [976, 690], [944, 780], [962, 830]], [96, 56, 40, 48]);
[farFore, farHind].forEach((q, i) => model(s, h, q, { coat: fark, strokes: ["#d08a34", "#94501a", "#c27826"], n: 14, len: [40, 90], wid: [10, 20], angle: 1.5, seed: "far limb" + i }));
const tail = limb([[950, 500], [1040, 540], [1066, 660], [1034, 790], [1060, 890], [1036, 940]], [46, 36, 30, 28, 28, 18]);
model(s, h, tail, { coat: fur, strokes: furS, n: 16, len: [40, 80], wid: [8, 16], angle: 1.5, seed: "tail" });
model(s, h, branch, { coat: ["#5a2a34", "#743a38", "#451f30"], strokes: ["#8d4c40", "#451f30", "#a86048", "#5a2a34"], n: 70, len: [90, 230], wid: [10, 26], angle: (x) => (x < 400 ? -0.18 : x > 900 ? -0.35 : 0), dry: 0.4, lit: blob([[60, 660], [400, 590], [420, 610], [80, 700]]), light: "#f0a070", seed: "branch" });
// the leopard, poured over it
const back = blob([[418, 590], [404, 520], [440, 462], [520, 432], [620, 440], [720, 430], [820, 410], [910, 436], [964, 500], [972, 580], [930, 640], [800, 652], [640, 640], [500, 646]]);
const foreleg = limb([[486, 540], [466, 660], [488, 780], [476, 850]], [120, 74, 54, 60]), hind = limb([[866, 550], [902, 690], [858, 800], [872, 876]], [190, 92, 54, 62]);
const headS = union([blob([[352, 452], [306, 464], [278, 490], [246, 518], [218, 536], [214, 556], [226, 576], [248, 596], [310, 612], [390, 612], [446, 570], [440, 490], [404, 452]]), blob([[352, 462], [362, 432], [388, 420], [412, 434], [418, 466]])], { smooth: 1 });
const cat = [back, foreleg, hind];
model(s, h, back, { coat: fur, strokes: furS, n: 80, len: [60, 140], wid: [12, 28], angle: 0.03, lit: blob([[440, 470], [540, 430], [820, 412], [930, 450], [800, 470], [520, 480]]), light: "#fff0b8", shade: blob([[430, 600], [640, 600], [960, 590], [920, 660], [480, 660]]), dark: "#8a3a22", seed: "back" });
[foreleg, hind].forEach((q, i) => model(s, h, q, { coat: fur, strokes: furS, n: 34, len: [40, 100], wid: [11, 24], angle: i ? 1.4 : 1.55, shade: i ? limb([[930, 560], [944, 690], [886, 810], [900, 880]], [50, 28, 18, 18]) : limb([[530, 560], [500, 670], [514, 780], [502, 850]], [40, 24, 18, 18]), dark: "#8a3a22", seed: "limb" + i }));
// rosettes: broken rings, larger on the back
const r = makeRng("rosettes"), rings = [], hearts = [];
scatter(union(cat), 120, { gap: 43, seed: "ros" }).forEach(([x, y]) => { const leg = y > 670, k = leg ? 9 : r.range(14, 20), a0 = r() * 6, m = leg ? 1 : 4; if (!leg) hearts.push(ellipse(x, y, k * 0.8, k * 0.7)); for (let i = 0; i < m; i++) { const a = a0 + i * 1.5; const c = leg ? [x, y] : [x + Math.cos(a) * k, y + Math.sin(a) * k * 0.85]; const t = a + Math.PI / 2, l = leg ? 7 : k * 0.62; rings.push(limb([[c[0] - Math.cos(t) * l, c[1] - Math.sin(t) * l], [c[0] + Math.cos(a) * 3, c[1] + Math.sin(a) * 3], [c[0] + Math.cos(t) * l, c[1] + Math.sin(t) * l]], [5, r.range(9, 13), 5])); } });
s.wash(hearts, { color: ["#c46c1c", "#b35a18"], patches: 0, opacity: 0.7, within: cat, rough: 0.4, seed: "hearts" });
s.wash(rings, { color: ["#3a1636", "#4c1f30"], patches: 0, dry: 0.12, rough: 0.5, wobble: 1.5, within: cat, seed: "rosettes" });
s.wash([[1052, 590], [1062, 660], [1046, 740], [1040, 810], [1054, 862]].map(([x, y]) => limb([[x - 16, y], [x + 16, y + 3]], [10, 13])), { color: ink, patches: 0, within: tail, seed: "tail rings" });
s.wash(limb([[1060, 890], [1036, 944]], [30, 18]), { color: ink, patches: 0, seed: "tail tip" });
s.wash([farFore, farHind].flatMap((q, i) => scatter(q, 16, { gap: 25, seed: "fs" + i })).map(([x, y]) => ellipse(x, y, 6, 8)), { color: "#4c1f30", patches: 0, within: [farFore, farHind], seed: "far spots" });
// head: asleep
model(s, h, headS, { coat: fur, strokes: furS, n: 34, len: [30, 80], wid: [8, 18], angle: -0.55, seed: "head" });
s.wash(blob([[212, 548], [250, 552], [296, 570], [320, 600], [290, 612], [240, 596], [218, 574]]), { color: ["#fff2d6", "#f7dfc0"], patches: 0.2, dry: 0.15, within: headS, seed: "chin" });
s.wash(blob([[370, 460], [376, 440], [390, 434], [402, 446], [402, 464]]), { color: "#7a3a2c", patches: 0, seed: "ear in" });
s.wash(blob([[212, 534], [236, 526], [240, 540], [226, 552], [212, 548]]), { color: "#8a3340", patches: 0, seed: "nose" });
s.stroke([curve([[262, 520], [282, 536], [314, 526]])], { color: ink, width: 8, tooth: 0.15, seed: "shut eye" });
s.stroke([curve([[226, 554], [244, 572], [282, 574]]), curve([[272, 530], [258, 546], [256, 562]])], { color: ink, width: 5, tooth: 0.3, seed: "mouth and tear line" });
s.dabs([[326, 470], [346, 484], [332, 500], [356, 508], [376, 490], [398, 500], [346, 534], [372, 534], [398, 526], [418, 548], [376, 560], [344, 562], [404, 578], [368, 588], [430, 520], [306, 476], [424, 494], [320, 548]], { color: ink, size: [7, 13], squash: 0.7, tooth: 0.2, seed: "head spots" });
s.stroke([curve([[244, 562], [200, 566], [160, 590]]), curve([[246, 568], [206, 582], [176, 614]]), curve([[242, 556], [196, 550], [152, 556]])], { color: "#fff6dc", width: 3, tooth: 0.4, seed: "whiskers" });
drawn(s, headS, ink, { width: 4.5, breaks: 0.35, slip: 3, wobble: 2.5, seed: "head line", without: blob([[420, 440], [480, 440], [480, 640], [330, 640], [400, 560]]) });
drawn(s, back, ink, { width: 4.5, breaks: 0.6, seed: "back line", without: [headS, foreleg, hind] });
drawn(s, foreleg, ink, { width: 4.5, breaks: 0.4, seed: "fore line", without: ellipse(486, 540, 90, 90) }); drawn(s, hind, ink, { width: 4.5, breaks: 0.4, seed: "hind line", without: ellipse(866, 540, 130, 100) });
s.stroke([curve([[460, 846], [462, 868], [470, 878]]), curve([[480, 850], [482, 880]]), curve([[856, 872], [858, 896]]), curve([[876, 876], [878, 904]])], { color: ink, width: 4, tooth: 0.3, seed: "toes" });
h.sweep(s, curve([[140, 700], [420, 660], [760, 690], [1060, 640]]), ["#ffcf8a", "#f08a7a"], { seed: "warm air", count: 4, spread: 60, press: 0.4, keep: headS });
s.render();
