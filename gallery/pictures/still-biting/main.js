import { blob, brush, createStage, curve, drawn, ellipse, hand, limb, makeRng, model, pencil, poly, sliver, union } from "./shared.js";
const W = 1200, H = 1500, hot = "#ff5a26", ink = "#3c1a3a";
const s = await createStage({ width: W, height: H, seed: "still biting", paper: hot }), h = hand(s), page = poly([[-20, -20], [W + 20, -20], [W + 20, H + 20], [-20, H + 20]]);
s.wash(page, { color: [hot, "#ff6e34", "#f4481e"], patches: 0.35, pooling: 0.45, mottle: 0.7, variation: 1, family: 0.05, angle: 1.2, seed: "hot" });
h.rub(s, blob([[40, 60], [200, 50], [120, 300], [50, 380]]), "#ff9a5e", { seed: "hot chalk", angle: -1, press: 0.5, width: 15, film: 0.2 });
// an uneven window of morning
const pane = blob([[110, 130, 1], [420, 112], [800, 126], [1088, 108, 1], [1096, 500], [1082, 900], [1098, 1386, 1], [700, 1396], [360, 1380], [102, 1398, 1], [116, 900], [100, 500]]);
pencil(s, [poly([[74, 84], [1128, 74], [1132, 1430], [70, 1436]]), poly([[54, 62], [1148, 54], [1152, 1452], [50, 1456]]), curve([[54, 62], [110, 130]]), curve([[1148, 54], [1088, 108]]), curve([[1152, 1452], [1098, 1386]]), curve([[50, 1456], [102, 1398]])], ink, { width: 3.6, seed: "frame" });
const HZ = 960;
brush(s, poly([[90, 100], [1110, 100], [1110, HZ + 20], [90, HZ + 20]]), ["#bfe0d8", "#d8ecd8", "#a4d2d4", "#e8f2d8", "#f8ecc4"], { seed: "sky", n: 118, len: [170, 360], wid: [50, 100], angle: (x, y) => -0.12 + (y - 500) / 3600, jitter: 0.2, dry: 0.25, within: pane });
brush(s, blob([[560, 180], [760, 140], [960, 170], [1080, 250], [1000, 330], [820, 300], [660, 320]]), ["#fffaf0", "#ffe6cc", "#fff2dc"], { seed: "cloud", n: 26, len: [90, 210], wid: [34, 66], angle: -0.1, jitter: 0.3, dry: 0.3, within: pane });
h.rub(s, blob([[620, 200], [800, 160], [980, 200], [900, 270], [720, 270]]), "#ffffff", { seed: "cloud chalk", angle: -0.2, press: 0.65, width: 15, within: pane });
brush(s, blob([[90, 880], [300, 850], [520, 890], [820, 870], [1110, 840], [1110, 990], [90, 990]]), ["#5a7aa8", "#7a94b8", "#46648e"], { seed: "far shore", n: 34, len: [90, 220], wid: [20, 42], angle: -0.05, jitter: 0.15, dry: 0.3, within: pane });
brush(s, poly([[90, HZ], [1110, HZ], [1110, 1410], [90, 1410]]), ["#2a9aa0", "#46b4ac", "#1c7c8c", "#7accb8", "#35a6a4"], { seed: "sea", n: 170, len: [140, 340], wid: [16, 46], angle: 0.01, jitter: 0.08, dry: 0.28, taper: true, within: pane });
h.rub(s, poly([[120, 975], [1080, 975], [1080, 1080], [120, 1120]]), "#fff4cc", { seed: "glitter", angle: 0, press: 0.55, width: 12, film: 0.08, within: pane });
// post
const post = blob([[640, 1090, 1], [780, 1084, 1], [792, 1300], [800, 1520, 1], [622, 1520, 1], [630, 1300]]);
model(s, h, post, { coat: ["#5a3444", "#74464a", "#44283a"], strokes: ["#94605a", "#3a2234", "#b07c68", "#5a3444"], n: 40, len: [90, 220], wid: [10, 26], angle: 1.55, dry: 0.45, taper: true, lit: blob([[644, 1100], [680, 1096], [676, 1480], [640, 1480]]), light: "#ffb08a", seed: "post" });
s.wash([limb([[616, 1236], [706, 1254], [800, 1230]], [26, 28, 26]), limb([[616, 1270], [706, 1288], [800, 1264]], [26, 28, 26])], { color: ["#f0dcac", "#d4b880"], patches: 0.3, pooling: 0.5, dry: 0.15, seed: "rope" });
s.wash(blob([[626, 1420], [700, 1404], [800, 1420], [800, 1520], [624, 1520]]), { color: ["#2c5a50", "#3a7460"], patches: 0.4, dry: 0.35, rough: 0.8, wobble: 6, within: post, seed: "weed" });
// feet
s.wash([limb([[716, 1000], [712, 1060], [700, 1086]], [34, 28, 24]), blob([[716, 1064], [736, 1086], [730, 1112, 1], [700, 1098], [672, 1120, 1], [660, 1096], [626, 1104, 1], [664, 1074]]), limb([[786, 1000], [776, 1050], [764, 1080]], [32, 26, 22]), blob([[776, 1060], [796, 1082], [788, 1108, 1], [764, 1094], [742, 1112, 1], [742, 1088]])], { color: ["#f08a3a", "#d86a2c"], patches: 0.2, pooling: 0.4, seed: "feet" });
// the bird
const white = ["#fff6e8", "#f2e0d8", "#ffffff"], wS = ["#ffffff", "#e6ccd0", "#ffeedc", "#c8bcd4", "#ffe0cc"];
const bird = union([blob([[604, 800], [600, 880], [640, 970], [720, 1022], [810, 1016], [890, 980], [960, 950], [1040, 952, 1], [1000, 900], [950, 830], [880, 750], [790, 706], [690, 706], [630, 740]]), limb([[660, 800], [606, 716], [632, 610], [664, 530], [640, 452]], [150, 112, 84, 74, 82]), ellipse(622, 436, 66, 52, -0.1)], { smooth: 2 });
model(s, h, bird, { coat: white, strokes: wS, n: 100, len: [60, 150], wid: [12, 30], angle: (x, y) => (y < 700 ? 1.5 : 0.45), taper: true, lit: blob([[620, 740], [660, 720], [670, 860], [640, 940], [604, 860]]), light: "#fff0b8", shade: blob([[660, 960], [780, 990], [940, 940], [860, 1010], [720, 1026]]), dark: "#8a78ac", seed: "bird" });
const wing = blob([[690, 772], [760, 736], [850, 762], [930, 836], [1000, 910], [1060, 976, 1], [980, 962], [1000, 1000, 1], [920, 968], [920, 1000, 1], [840, 960], [740, 900], [694, 840]]);
model(s, h, wing, { coat: ["#efe2e0", "#fff4e8", "#dcc8d0"], strokes: ["#ffffff", "#c0acc4", "#fff0dc", "#a894b8"], n: 46, len: [80, 180], wid: [11, 24], angle: 0.68, taper: true, seed: "wing" });
s.wash([limb([[880, 880], [960, 940], [1056, 980]], [22, 26, 5]), limb([[850, 900], [920, 956], [998, 1002]], [20, 24, 5]), limb([[820, 912], [870, 960], [922, 1000]], [18, 22, 5])], { color: ["#3c2c4c", "#54406a"], patches: 0.3, dry: 0.25, seed: "dark feathers" });
drawn(s, wing, ink, { width: 4, breaks: 0.5, seed: "wing line" });
s.stroke([[664, 392, 704, 372], [676, 412, 722, 402], [682, 434, 726, 436], [650, 380, 678, 350]].map(([a, b, c, d]) => curve([[a, b], [(a + c) / 2, (b + d) / 2 - 5], [c, d]])), { color: "#fff6e8", width: 11, tooth: 0.5, taper: 0.8, seed: "crest" });
// upper bill, thrown open
const upper = blob([[606, 396], [570, 407], [440, 334], [300, 246], [196, 175], [178, 183], [172, 203, 1], [186, 213], [300, 290], [430, 377], [560, 450], [610, 456]]);
model(s, h, upper, { coat: ["#f4b04a", "#ffc870", "#e09038"], strokes: ["#ffe0a0", "#d87c34", "#ffbc58"], taper: true, n: 22, len: [70, 170], wid: [8, 18], angle: 0.58, seed: "upper" });
s.wash(limb([[590, 422], [440, 354], [300, 264], [192, 192]], [10, 12, 10, 5]), { color: "#e0603a", patches: 0, dry: 0.3, within: upper, seed: "bill ridge" });
// pouch, holding a piece of the sea
const lip = [[600, 474], [480, 500], [330, 512], [170, 494]];
const pouch = blob([[614, 470, 1], [480, 498], [330, 512], [160, 492, 1], [186, 556], [262, 650], [360, 706], [460, 700], [548, 640], [610, 560]]);
model(s, h, pouch, { coat: ["#f69a5a", "#ffb878", "#e87c4c"], strokes: ["#ffd29a", "#e4704a", "#ffc284", "#d85c44"], n: 48, len: [70, 180], wid: [9, 22], angle: (x, y) => 0.5 - (x - 170) / 420, taper: true, lit: blob([[220, 560], [330, 610], [420, 640], [330, 660], [240, 610]]), light: "#fff0c0", shade: blob([[300, 670], [460, 670], [600, 560], [560, 640], [440, 712], [340, 706]]), dark: "#a03850", seed: "pouch" });
s.stroke([curve([[300, 540], [340, 620], [350, 690]]), curve([[400, 536], [430, 620], [430, 690]]), curve([[500, 524], [510, 590], [500, 650]])], { color: "#c44c44", width: 5, tooth: 0.7, taper: 0.7, seed: "pouch folds" });
const water = blob([[176, 494, 1], [260, 478], [380, 482], [500, 474], [598, 472, 1], [480, 504], [330, 520]]);
s.wash(water, { color: ["#35a6a4", "#7accb8", "#1c7c8c"], patches: 0.4, pooling: 0.4, seed: "its water" });
drawn(s, pouch, ink, { width: 5, breaks: 0.35, slip: 4, seed: "pouch line" }); drawn(s, upper, ink, { width: 4.5, breaks: 0.4, slip: 3, seed: "upper line" });
drawn(s, bird, ink, { width: 5, breaks: 0.5, seed: "bird line", without: [wing, pouch, upper] });
s.wash(ellipse(622, 420, 22, 21), { color: ["#f6b06a", "#ee8e50"], patches: 0, seed: "eye skin" });
s.wash(ellipse(620, 420, 10, 10), { color: "#1e1226", patches: 0, rough: 0, wobble: 0.4, seed: "eye" }); s.wash(ellipse(617, 416, 3, 3), { color: "#ffffff", patches: 0, rough: 0, wobble: 0, seed: "eye light" });
s.stroke(curve([[600, 408], [620, 403], [642, 412]]), { color: ink, width: 6, tooth: 0.2, seed: "brow, unbothered" });
// the boat, and the man who has not looked up
const bx = 356, by = 478, b = s.view({ scale: 1.3, ox: bx, oy: by });
b.wash(blob([[bx - 82, by - 26, 1], [bx, by - 10], [bx + 84, by - 30, 1], [bx + 62, by + 16], [bx - 56, by + 18]]), { color: ["#24508c", "#3468a8", "#1c3c70"], patches: 0.4, pooling: 0.5, seed: "boat" });
b.wash(limb([[bx - 78, by - 21], [bx, by - 7], [bx + 80, by - 25]], [6, 8, 6]), { color: "#fff2d8", patches: 0, seed: "gunwale" });
b.wash([blob([[bx + 4, by - 14, 1], [bx + 6, by - 46], [bx + 20, by - 62], [bx + 38, by - 54], [bx + 44, by - 16, 1]]), limb([[bx + 18, by - 50], [bx - 4, by - 36], [bx - 20, by - 40]], [11, 9, 7])], { color: ["#b8203c", "#d03448"], patches: 0.2, seed: "oilskin" });
b.wash(ellipse(bx + 20, by - 72, 10, 11), { color: "#8a4e36", patches: 0, seed: "face" });
b.wash([blob([[bx + 6, by - 74], [bx + 10, by - 88], [bx + 24, by - 92], [bx + 34, by - 82], [bx + 42, by - 70, 1], [bx + 26, by - 76]])], { color: "#ffd23c", patches: 0, seed: "sou'wester" });
s.stroke(curve([[bx - 18, by - 52], [bx - 110, by - 92], [122, by - 96]]), { color: ink, width: 6, tooth: 0.15, taper: 0.4, wobble: 1, seed: "rod" });
s.stroke(curve([[122, by - 96], [116, 700], [126, 900], [122, 1106]]), { color: ink, width: 3.4, tooth: 0.15, taper: 0, pressure: 1, wobble: 1, seed: "line" });
s.wash([ellipse(122, 1112, 10, 9)], { color: "#d8322c", patches: 0, seed: "float" });
h.loose(s, [curve([[84, 1122], [122, 1130], [170, 1120]]), curve([[540, 1330], [640, 1318], [830, 1332], [960, 1320]]), curve([[220, 1240], [360, 1230], [500, 1244]])], "#fffbe8", { seed: "rings", width: 8, press: 0.7 });
s.render();
