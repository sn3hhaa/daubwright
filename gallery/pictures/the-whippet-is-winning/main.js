import { blob, brush, createStage, curve, drawn, ellipse, hand, limb, makeRng, model, poly, union } from "./shared.js";
const W = 1200, H = 1200, s = await createStage({ width: W, height: H, seed: "whippet is winning", paper: "#f8ecd0" }), h = hand(s), bare = h.bare({ amount: 1, seed: "torn b" });
const plum = "#3a1838", red = "#d8352c", cream = "#fff1d2";
// evening over the wheat, everything leaning the way they are going
h.ground(s, poly([[-30, -30], [W + 30, -30], [W + 30, 470], [-30, 430]]), ["#f9d98a", "#fbe6ae", "#f5c566", "#fbd0a0"], { seed: "sky", angle: 0.1, busy: 0.2, chalk: 0.3, without: bare });
s.wash(poly([[-30, -30], [W + 30, -30], [W + 30, 440], [-30, 440]]), { color: ["#fbdc98", "#fdeabb"], family: 0, patches: 0.3, mottle: 0.5, opacity: 0.6, angle: 0.1, seed: "sky glaze", without: bare });
brush(s, poly([[-30, 0], [W + 30, 0], [W + 30, 340], [-30, 340]]), ["#ffe9b4", "#f9c878", "#fff3d2", "#f8b880"], { seed: "sky strokes", n: 46, len: [200, 460], wid: [14, 46], angle: 0.09, jitter: 0.07, dry: 0.5, taper: true, opacity: 0.8, without: bare });
s.wash(ellipse(930, 250, 260, 190), { color: "#fff6da", soft: 70, opacity: 0.8, patches: 0, family: 0, seed: "low sun glow" });
s.wash(ellipse(930, 262, 74, 72), { color: ["#ff7a3c", "#f5572f"], family: 0, patches: 0.4, pooling: 0.8, wobble: 4, rough: 0.6, seed: "sun" });
h.sweep(s, curve([[20, 120], [420, 170], [820, 130], [1200, 190]]), ["#ffffff", "#f7a05c"], { seed: "high wind", count: 7, spread: 80, press: 0.55 });
const field = blob([[-30, 400, 1], [220, 350], [520, 392], [820, 372], [W + 30, 420, 1], [W + 30, 900, 1], [-30, 800, 1]]);
h.ground(s, field, ["#e7a21c", "#f0b52e", "#cf8413", "#f7c850"], { seed: "wheat", angle: 0.08, busy: 0.7, chalk: 0.6, without: bare });
brush(s, field, ["#f9cf5a", "#c9780f", "#ffe08a", "#b5620f", "#e89a18"], { seed: "rows", n: 150, len: [130, 380], wid: [9, 30], angle: (x, y) => 0.06 + (y - 400) / 3600, jitter: 0.06, dry: 0.45, taper: true });
h.sweep(s, curve([[-20, 520], [400, 545], [800, 590], [1220, 640]]), ["#ffeaa6", "#8a3f16"], { seed: "wheat wind", count: 9, spread: 100, press: 0.6 });
// cypresses, blown past
for (const [x, y, k, i] of [[120, 410, 1.1, 0], [205, 396, 0.8, 1], [520, 410, 0.95, 2], [1110, 432, 1.2, 3]]) { const t = blob([[x - 4 * k, y - 190 * k, 1], [x + 22 * k, y - 110 * k], [x + 26 * k, y - 20 * k], [x + 6 * k, y + 14 * k], [x - 24 * k, y - 10 * k], [x - 24 * k, y - 90 * k]]); model(s, h, t, { coat: ["#4a2146", "#5c2b4c", "#371a3a"], strokes: ["#6d3a56", "#371a3a", "#8a4a58"], n: 9, len: [50, 110], wid: [8, 18], angle: -1.5, seed: "cypress" + i }); }
// road
const road = blob([[-30, 760, 1], [400, 806], [800, 850], [W + 30, 906, 1], [W + 30, H + 30, 1], [-30, H + 30, 1]]);
h.ground(s, road, ["#f3cfa8", "#f8dfbd", "#e6b08e", "#f0c0a0"], { seed: "road", angle: 0.1, busy: 0.6, chalk: 0.5, without: bare });
brush(s, road, ["#fff0d4", "#e2a184", "#f7d9b0", "#cf8a78"], { seed: "road strokes", n: 70, len: [160, 420], wid: [10, 34], angle: 0.1, jitter: 0.05, dry: 0.5, taper: true, without: bare });

const v = s.view({ rotate: 0.085, ox: 600, oy: 800, x: -66, y: -26 });
const R = 118, rear = [300, 810], front = [682, 810], bb = [470, 822];
// shadows thrown back along the road
v.wash([blob([[180, 936], [420, 930], [740, 934], [640, 966], [380, 990], [60, 1004], [-60, 996], [90, 962]])], { color: ["#5a2850", "#7a3a5a"], patches: 0.4, pooling: 0.5, dry: 0.25, rough: 0.6, opacity: 0.85, seed: "bike shadow" });
v.wash([limb([[1080, 1052], [880, 1066], [640, 1086]], [10, 50, 12]), limb([[1130, 1046], [1000, 1052]], [6, 16])], { color: ["#5a2850", "#7a3a5a"], dry: 0.25, rough: 0.6, opacity: 0.85, patches: 0, seed: "dog shadow" });
// wheels: a smear of turning, then the rim
for (const [[x, y], i] of [[rear, 0], [front, 1]]) {
  h.rub(v, ellipse(x, y, R - 6, R - 6), "#fff3d8", { seed: "spin" + i, angle: 0.5 + i, press: 0.5, film: 0.35, width: 9 });
  v.stroke(Array.from({ length: 11 }, (_, k) => { const a = k / 11 * Math.PI * 2 + i; return curve([[x, y], [x + Math.cos(a + 0.12) * R * 0.55, y + Math.sin(a + 0.12) * R * 0.55], [x + Math.cos(a) * R, y + Math.sin(a) * R]]); }), { color: "#7d4a5a", width: 2.6, tooth: 0.6, pressure: 0.6, seed: "spokes" + i });
  v.contour(ellipse(x, y, R, R), { color: plum, width: 10, vary: 1, tooth: 0.4, breaks: 0.04, slip: 1.5, wobble: 1.2, seed: "tyre" + i });
  v.stroke([curve([[x - R - 24, y - 60], [x - R - 40, y + 10], [x - R - 20, y + 74]]), curve([[x - R - 54, y - 30], [x - R - 66, y + 20], [x - R - 48, y + 60]])], { color: cream, width: 6, tooth: 0.9, seed: "whirr" + i });
}
const bar = (a, b, w = 11) => limb([a, b], [w, w]);
// far leg
model(v, h, limb([[436, 590], [585, 645], [458, 745]], [78, 56, 30]), { coat: ["#8a4632", "#6f3528"], strokes: ["#6f3528", "#a45a3e"], n: 8, len: [50, 100], wid: [10, 20], angle: 0.4, seed: "far leg" });
v.wash(limb([[446, 752], [500, 766]], [26, 14]), { color: "#e8d8c0", patches: 0, seed: "far shoe" });
v.wash([bar(rear, bb, 9), bar(rear, [438, 662], 8), bar(bb, [424, 606], 12), bar([438, 664], [628, 650], 12), bar(bb, [640, 692], 13), limb([[626, 632], [642, 696], [660, 750], front], [13, 13, 9, 8]), limb([[622, 634], [662, 624], [700, 634], [702, 668], [672, 684]], [11, 11, 10, 10, 9]), bar([462, 772], [478, 872], 10)], { color: ["#1f8f8c", "#167074"], patches: 0.2, pooling: 0.3, wobble: 1, rough: 0.2, seed: "frame" });
v.wash([limb([[386, 604], [424, 598], [462, 606]], [16, 17, 8]), ellipse(...bb, 23, 23)], { color: plum, patches: 0, seed: "saddle" });
// rider
const jersey = union([blob([[384, 596], [400, 540], [450, 486], [530, 446], [596, 436], [632, 462], [628, 506], [580, 540], [520, 580], [470, 622], [410, 630]])]);
model(v, h, jersey, { coat: [red, "#e8492f", "#b92430"], strokes: ["#ef5a38", "#a81e30", "#f77a4a", "#c92c2c"], n: 34, len: [60, 140], wid: [12, 28], angle: -0.55, lit: blob([[410, 540], [470, 480], [590, 440], [580, 470], [470, 520]]), light: "#ffb46a", shade: blob([[430, 620], [540, 560], [625, 500], [600, 560], [480, 640]]), dark: "#6a1238", seed: "jersey" });
const near = limb([[470, 628], [552, 700], [474, 846]], [84, 66, 32]);
model(v, h, near, { coat: ["#a65a3e", "#bd6d48", "#8e4634"], strokes: ["#c97a50", "#8e4634", "#dd9460"], n: 20, len: [60, 130], wid: [10, 22], angle: (x, y) => (y < 700 ? 0.75 : 2.05), seed: "near leg" });
model(v, h, blob([[376, 586], [420, 556], [476, 566], [530, 612], [566, 662, 1], [520, 730, 1], [450, 672], [388, 634]]), { coat: ["#3a1838", "#4c2248"], strokes: ["#5e2c54", "#2c122e"], n: 12, len: [50, 100], wid: [12, 22], angle: 0.75, seed: "shorts" });
v.wash(limb([[462, 856], [492, 870], [524, 878]], [30, 28, 13]), { color: ["#fff1d2", "#ead6b8"], patches: 0.2, seed: "shoe" });
model(v, h, limb([[604, 482], [634, 580], [694, 636]], [52, 36, 26]), { coat: ["#a65a3e", "#bd6d48"], strokes: ["#c97a50", "#8e4634"], n: 9, len: [40, 80], wid: [9, 16], angle: 1.1, seed: "arm" });
model(v, h, blob([[566, 446], [616, 442], [642, 470], [650, 536, 1], [592, 550, 1], [574, 500]]), { coat: [red, "#b92430"], strokes: ["#ef5a38"], n: 4, len: [40, 60], wid: [10, 18], angle: 1.3, seed: "sleeve" });
v.wash(ellipse(699, 641, 17, 14), { color: "#a65a3e", patches: 0, seed: "hand" });
const face = union([limb([[626, 450], [650, 430]], [38, 38], { cap: 0 }), blob([[632, 416], [640, 380], [676, 366], [704, 378], [712, 398], [724, 414], [713, 420], [712, 434], [700, 450], [674, 454], [646, 444]])], { smooth: 1 });
model(v, h, face, { coat: ["#a65a3e", "#bd6d48"], strokes: ["#c97a50", "#8e4634"], n: 7, len: [30, 60], wid: [8, 14], angle: 0.9, seed: "face" });
v.wash(limb([[606, 440], [634, 472]], [16, 15]), { color: ["#ef5a38", red], patches: 0, seed: "collar of the jersey" });
v.stroke(curve([[692, 402], [698, 405], [704, 402]]), { color: plum, width: 4.5, tooth: 0.1, seed: "eye" });
v.stroke(curve([[711, 434], [702, 433], [696, 428]]), { color: "#7a2028", width: 3.6, tooth: 0.1, seed: "mouth" });
v.wash(limb([[646, 420], [560, 392], [470, 404], [380, 372], [322, 384]], [40, 34, 27, 18, 5]), { color: ["#2c122e", "#4c2248"], patches: 0.3, pooling: 0.3, seed: "braid" });
v.stroke([0, 1, 2, 3, 4, 5].map((i) => curve([[596 - i * 44, 382 + (i % 2) * 6], [584 - i * 44, 398], [592 - i * 44, 412 - i]])), { color: "#9a5a78", width: 4, tooth: 0.7, seed: "braid turns" });
v.wash(blob([[626, 416], [630, 372], [664, 344], [704, 352], [722, 378], [744, 384, 1], [722, 390], [676, 388], [646, 404]]), { color: [cream, "#f2d8b0"], patches: 0.4, pooling: 0.5, seed: "cap" });
v.stroke(curve([[640, 368], [676, 372], [714, 370]]), { color: red, width: 9, tooth: 0.4, seed: "cap stripe" });
drawn(v, jersey, plum, { width: 4.5, breaks: 0.5, seed: "jersey line", without: [ellipse(616, 480, 50, 74), ellipse(420, 610, 70, 50)] }); drawn(v, near, plum, { width: 4, breaks: 0.55, seed: "leg line" });

// the whippet, all four feet off the road
const d = v.view({ x: -56, y: 122 }), dog = ["#8d8494", "#a59aa6", "#746a80"], dk = "#4b3f5a";
for (const [q, i] of [[limb([[1040, 785], [1085, 812], [1150, 815], [1196, 804]], [40, 24, 14, 13]), 0], [limb([[830, 775], [800, 812], [735, 806], [672, 820]], [60, 34, 16, 13]), 1]]) model(d, h, q, { coat: ["#5f546c", "#706478"], strokes: [dk, "#7d7286"], n: 7, len: [40, 80], wid: [7, 13], angle: 0.1, seed: "far" + i });
const hound = union([blob([[1062, 748], [1030, 730], [960, 726], [880, 716], [822, 736], [792, 772], [812, 806], [856, 800], [896, 786], [940, 812], [992, 840], [1048, 826], [1074, 786]]), limb([[1040, 768], [1086, 728], [1122, 700]], [70, 44, 36]), blob([[1096, 694], [1118, 674], [1146, 680], [1172, 694], [1200, 704], [1200, 714], [1172, 720], [1138, 722], [1104, 720]]), limb([[1030, 792], [1056, 832], [1126, 852], [1176, 850]], [52, 27, 15, 14]), limb([[826, 772], [790, 828], [714, 836], [656, 864]], [76, 42, 17, 14]), limb([[806, 752], [750, 768], [690, 746], [634, 756]], [16, 10, 7, 3])], { smooth: 1, name: "hound" });
model(d, h, hound, { coat: dog, strokes: ["#bdb0ba", "#746a80", "#9a8e9e", "#5f546c"], n: 60, len: [50, 120], wid: [8, 20], angle: (x) => (x > 1070 ? -0.2 : 0.05), lit: blob([[820, 745], [880, 720], [1020, 730], [1060, 752], [960, 756], [860, 760]]), light: "#ffe2b4", shade: blob([[850, 800], [960, 806], [1050, 812], [1040, 850], [960, 850]]), dark: dk, seed: "hound" });
d.wash(blob([[1050, 770], [1072, 790], [1048, 826], [1000, 838], [1020, 800]]), { color: [cream, "#f0dcc8"], dry: 0.3, patches: 0, within: hound, seed: "white bib" });
d.wash(limb([[1112, 684], [1090, 676], [1064, 682]], [18, 15, 4]), { color: dk, patches: 0, seed: "ear" });
d.stroke(limb([[1080, 716], [1096, 742]], [2, 2]), { color: red, width: 11, tooth: 0.2, seed: "collar" });
d.dabs([[1146, 694]], { color: "#1c1022", size: 8, tooth: 0, squash: 0.8, seed: "dog eye" }); d.dabs([[1199, 708]], { color: "#1c1022", size: 12, tooth: 0, squash: 0.8, seed: "dog nose" });
drawn(d, hound, plum, { width: 4, breaks: 0.5, slip: 4, wobble: 3, seed: "hound line" });
// grit and hurry
h.sweep(v, curve([[-60, 900], [300, 940], [700, 960]]), [cream, "#e8a860"], { seed: "dust b", count: 4, spread: 40, press: 0.5 });
h.touches(d, curve([[560, 900], [640, 880], [720, 900]]), 12, [cream, "#c9785a"], { seed: "grit", size: [5, 14] });
s.render();
