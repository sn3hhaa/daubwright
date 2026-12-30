import { blob, brush, createStage, curve, drawn, ellipse, hand, limb, makeRng, model, poly, scatter, union } from "./shared.js";
const W = 1200, H = 1500, s = await createStage({ width: W, height: H, seed: "passport alpaca", paper: "#f6ecd8" }), h = hand(s), bare = h.bare({ amount: 0.8, seed: "torn a" });
const ink = "#4a2a34", r = makeRng("wool");
// a back room painted mustard, and the only pale thing in it
h.ground(s, poly([[-30, -30], [W + 30, -30], [W + 30, H + 30], [-30, H + 30]]), ["#c98a1e", "#dda032", "#a86c18", "#e8b84e"], { seed: "room", angle: 1.4, busy: 0.4, chalk: 0.5, without: bare });
brush(s, poly([[-30, -30], [W + 30, -30], [W + 30, H + 30], [-30, H + 30]]), ["#e8b84e", "#a4641a", "#f2cc72", "#bc7c1c"], { seed: "room strokes", n: 60, len: [180, 460], wid: [20, 60], angle: 1.45, jitter: 0.1, dry: 0.5, taper: true, opacity: 0.7, without: bare });
s.wash(poly([[212, 118], [1040, 96], [1064, 1510], [200, 1510]]), { color: "#5a3414", soft: 26, opacity: 0.6, patches: 0, seed: "sheet shadow" });
const sheet = blob([[186, 96, 1], [600, 84], [1010, 78, 1], [1022, 700], [1016, 1510, 1], [180, 1510, 1], [192, 700]]);
h.ground(s, sheet, ["#a8cfe0", "#bddcea", "#8fbcd4", "#cfe6ee"], { seed: "sheet", angle: 1.3, busy: 0.3, chalk: 0.5 });
brush(s, sheet, ["#d8edf4", "#94c0d8", "#b4d6e6", "#7eb0cc", "#eaf5f6"], { seed: "sheet strokes", n: 60, len: [180, 460], wid: [20, 64], angle: 1.4, jitter: 0.16, dry: 0.45, taper: true, opacity: 0.7, within: sheet });
s.wash(ellipse(640, 480, 330, 360), { color: "#f4fbf6", soft: 100, opacity: 0.65, patches: 0, family: 0, seed: "flash" });
s.wash(blob([[720, 330], [860, 380], [900, 700], [900, 1500], [700, 1500], [740, 800]]), { color: "#5a86aa", soft: 46, opacity: 0.4, patches: 0, family: 0, within: sheet, seed: "its shadow" });
s.wash([[250, 88], [600, 78], [950, 72]].map(([x, y]) => poly([[x - 13, y - 26], [x + 13, y - 26], [x + 16, y + 26], [x - 16, y + 26]])), { color: ["#d8402c", "#b83026"], patches: 0.2, pooling: 0.4, seed: "clips" });

// blazer
const blazer = blob([[250, 1520, 1], [262, 1340], [300, 1210], [390, 1140], [500, 1096], [600, 1090], [700, 1096], [812, 1138], [902, 1208], [944, 1340], [958, 1520, 1]]);
model(s, h, blazer, { coat: ["#26386e", "#304684", "#1c2a58"], strokes: ["#40589a", "#182450", "#36508e", "#5a6eac"], taper: true, n: 70, len: [90, 230], wid: [14, 36], angle: (x) => 1.57 + (600 - x) / 900, lit: blob([[300, 1230], [400, 1150], [480, 1130], [420, 1260], [330, 1340]]), light: "#a4b6e0", shade: blob([[820, 1160], [940, 1300], [950, 1510], [800, 1510], [840, 1320]]), dark: "#101840", seed: "blazer" });
s.wash(blob([[488, 1086, 1], [600, 1070], [712, 1086, 1], [660, 1300], [612, 1430, 1], [540, 1300]]), { color: ["#fffaf0", "#ece6e2"], patches: 0.4, pooling: 0.5, seed: "shirt" });
// neck: a column of wool
const page = s, lump = (cx, cy, rx, ry, n, k, a0 = 0) => blob(Array.from({ length: n * 2 }, (_, i) => { const a = a0 + (i / (n * 2)) * Math.PI * 2, q = i % 2 ? 1 : 1 + k; return [cx + Math.cos(a) * rx * q, cy + Math.sin(a) * ry * q]; }));
const wool = ["#f4e4c8", "#fff2dc", "#e4cca8"], woolS = ["#fffaf0", "#dcbf98", "#f8e6c6", "#cfa982", "#ffeed0"];
const neck = blob([[460, 1130], [436, 1060], [460, 1000], [441, 930], [467, 860], [454, 790], [480, 720], [500, 650], [540, 600], [660, 600], [700, 650], [746, 790], [733, 860], [759, 930], [740, 1000], [764, 1060], [740, 1130], [600, 1160]]);
const curls = (shape, n, seed, s = page) => { const pts = scatter(shape, n, { gap: 34, seed }); s.stroke(pts.map(([x, y]) => { const t = r() * 6, k = r.range(12, 22); return curve([[x + Math.cos(t) * k, y + Math.sin(t) * k], ...[0.7, 1.4, 2.1, 2.8, 3.5, 4.2, 4.9].map((q) => [x + Math.cos(t + q) * k * (1 - q * 0.13), y + Math.sin(t + q) * k * (1 - q * 0.13)])]); }), { color: "#b98c66", width: 4.4, tooth: 0.8, pressure: 0.65, taper: 0.6, seed: seed + "curls" }); };
model(s, h, neck, { coat: wool, strokes: woolS, n: 90, len: [28, 70], wid: [14, 30], angle: (x, y) => 1.57 + Math.sin(x / 24 + y / 30) * 0.8, shade: blob([[640, 640], [710, 660], [726, 1100], [650, 1140], [670, 900]]), dark: "#8a5a6a", lit: blob([[500, 720], [560, 720], [550, 1060], [490, 1060]]), light: "#ffffff", dry: 0.35, seed: "neck" });
curls(neck, 70, "neck"); drawn(s, neck, ink, { width: 4.5, breaks: 0.5, seed: "neck line", without: [ellipse(600, 640, 150, 60), poly([[430, 1100], [770, 1100], [770, 1200], [430, 1200]])] });
s.wash(blob([[470, 760], [600, 800], [730, 760], [710, 850], [600, 880], [490, 850]]), { color: "#8a5a6a", soft: 18, opacity: 0.5, patches: 0, within: neck, seed: "under chin" });
// collar, tie, lapels
s.wash([blob([[478, 1084, 1], [512, 1060], [600, 1120, 1], [548, 1186, 1]]), blob([[722, 1084, 1], [690, 1060], [600, 1120, 1], [654, 1186, 1]])], { color: ["#fffaf0", "#e4dee0"], patches: 0.3, pooling: 0.5, seed: "collar" });
const tie = union([blob([[574, 1118, 1], [628, 1118, 1], [616, 1166, 1], [586, 1166, 1]]), blob([[588, 1160, 1], [614, 1160, 1], [644, 1370], [604, 1430, 1], [566, 1370]])], { smooth: 1 });
model(s, h, tie, { coat: ["#d8382a", "#ee5434", "#b42828"], strokes: ["#ff7a50", "#9c2028"], taper: true, n: 14, len: [40, 110], wid: [8, 16], angle: 1.5, seed: "tie" });
s.stroke([0, 1, 2, 3].map((i) => curve([[572 + i, 1230 + i * 44], [604, 1214 + i * 44], [640, 1196 + i * 44]])), { color: "#ffd9a0", width: 8, tooth: 0.5, within: tie, seed: "tie stripe" });
for (const m of [-1, 1]) { const X = (x) => 600 + m * x, l = blob([[X(118), 1090, 1], [X(196), 1130], [X(236), 1230, 1], [X(196), 1246, 1], [X(214), 1290, 1], [X(20), 1480, 1], [X(66), 1290]]); model(s, h, l, { coat: ["#304684", "#26386e"], strokes: ["#4c64a8", "#182450"], taper: true, n: 14, len: [70, 160], wid: [10, 22], angle: 1.57 + m * 0.5, seed: "lapel" + m }); drawn(s, l, "#101840", { width: 4.5, breaks: 0.35, slip: 3, seed: "lapel line" + m }); }
// the head sits a little nearer than the rest
const v = s.view({ scale: 1.17, ox: 600, oy: 700, y: 84 });
// ears, one with its own opinion
const earL = blob([[520, 380], [478, 330], [458, 250], [472, 160], [500, 128], [526, 180], [548, 270], [562, 350]]), earR = blob([[664, 356], [672, 270], [704, 196], [762, 142], [796, 132], [790, 190], [752, 290], [700, 384]]);
[[earL, 1.4], [earR, -1.0]].forEach(([q, a], i) => { model(v, h, q, { coat: wool, strokes: woolS, taper: true, n: 14, len: [40, 100], wid: [9, 18], angle: a, seed: "ear" + i }); drawn(v, q, ink, { width: 4.5, breaks: 0.4, slip: 3.5, seed: "ear line" + i }); });
v.wash([blob([[504, 340], [486, 260], [494, 176], [514, 220], [530, 310]]), blob([[692, 330], [706, 260], [764, 176], [752, 230], [712, 330]])], { color: ["#dc9a90", "#c87c80"], patches: 0.2, dry: 0.2, seed: "ear in" });
// face
const face = blob([[504, 420], [492, 500], [512, 590], [540, 660], [572, 702], [600, 712], [628, 702], [660, 660], [688, 590], [708, 500], [696, 420], [600, 380]]);
model(v, h, face, { coat: ["#f8e8cc", "#ecd4b0", "#fff4e0"], strokes: ["#fffaf0", "#e0c49c", "#f8e2c4"], taper: true, n: 34, len: [40, 100], wid: [10, 22], angle: (x) => 1.57 + (x - 600) / 420, shade: blob([[660, 440], [704, 500], [664, 650], [624, 706], [648, 600]]), dark: "#9a6470", seed: "face" });
v.wash(blob([[540, 610], [570, 588], [600, 584], [630, 588], [660, 610], [662, 660], [632, 700], [600, 710], [568, 700], [538, 660]]), { color: ["#fff6e8", "#f2dccb"], patches: 0.3, pooling: 0.4, seed: "muzzle" });
v.stroke([curve([[570, 618], [584, 630], [596, 634]]), curve([[630, 618], [616, 630], [604, 634]]), curve([[600, 634], [600, 662]]), curve([[556, 672], [580, 668], [600, 664], [620, 668], [646, 672]])], { color: "#5a3038", width: 7, tooth: 0.2, wobble: 1.2, seed: "nose and mouth" });
// eyes, level, as instructed
[[532, 1], [668, -1]].forEach(([x, m], i) => {
  v.wash(blob([[x - 36, 512], [x - 14, 486], [x + 16, 486], [x + 36, 512], [x + 14, 534], [x - 16, 534]]), { color: "#c89a7c", patches: 0, opacity: 0.7, seed: "socket" + i });
  v.wash(ellipse(x, 510, 27, 23), { color: ["#2a1620", "#3c2028"], patches: 0, rough: 0, wobble: 0.6, seed: "eye" + i });
  v.wash(ellipse(x - 9, 502, 6, 5), { color: "#eef8fa", patches: 0, rough: 0, wobble: 0.3, seed: "eye light" + i });
  v.wash(blob([[x - 38, 508], [x - 18, 482], [x + 18, 482], [x + 38, 508], [x + 16, 500], [x - 16, 500]]), { color: ["#ecd4b0", "#d8b48e"], patches: 0, wobble: 1, seed: "lid" + i });
  v.stroke([curve([[x - 36, 508], [x, 499], [x + 36, 508]]), ...[-32, -20, -8].map((d, j) => curve([[x + d * m, 505 - j * 2], [x + (d - 10) * m, 494 - j * 3], [x + (d - 17) * m, 492 - j * 4]]))], { color: "#3c2028", width: 5, tooth: 0.15, wobble: 0.8, seed: "lashes" + i });
});
// the haircut
const top = union([lump(600, 372, 128, 82, 11, 0.13), lump(560, 330, 74, 62, 8, 0.15, 0.3), lump(652, 336, 78, 60, 8, 0.15), blob([[500, 390], [520, 452], [552, 428], [578, 470], [606, 430], [636, 466], [660, 426], [690, 444], [706, 380]])], { smooth: 1 });
model(v, h, top, { coat: wool, strokes: woolS, n: 60, len: [26, 62], wid: [13, 26], angle: (x, y) => 1.57 + (x - 600) / 130, lit: blob([[500, 350], [560, 284], [640, 290], [600, 340], [540, 380]]), light: "#ffffff", dry: 0.35, seed: "top" });
curls(top, 30, "top", v); drawn(v, top, ink, { width: 5, breaks: 0.45, seed: "top line" });
drawn(v, face, ink, { width: 4.5, breaks: 0.5, slip: 3, wobble: 2.5, seed: "face line", without: [top] });
v.stroke(curve([[650, 670], [712, 690], [768, 676]]), { color: "#c8962c", width: 7, tooth: 0.4, taper: 0.5, seed: "the straw" });
v.stroke([curve([[768, 676], [786, 662]]), curve([[764, 678], [788, 682]])], { color: "#c8962c", width: 5, tooth: 0.4, seed: "straw end" });
// the camera, which sees the same thing
s.wash([limb([[270, 1330], [230, 1530]], [22, 20]), limb([[290, 1330], [340, 1530]], [22, 20])], { color: ["#3a2830", "#54383c"], patches: 0.2, seed: "tripod" });
const cam = union([poly([[130, 1158], [412, 1150], [420, 1338], [134, 1346]], { round: 22 }), poly([[222, 1112], [328, 1108], [340, 1166], [212, 1168]], { round: 12 })], { smooth: 2 });
model(s, h, cam, { coat: ["#3a2830", "#4c343a", "#2a1c24"], strokes: ["#6a4a4c", "#241820", "#54383c"], taper: true, n: 30, len: [60, 150], wid: [10, 22], angle: 0.02, lit: blob([[140, 1160], [400, 1154], [400, 1180], [140, 1186]]), light: "#d8a888", seed: "camera" });
s.wash(poly([[164, 1198], [344, 1192], [348, 1312], [166, 1318]]), { color: ["#c4e2ee", "#a8d0e2"], patches: 0.3, pooling: 0.4, seed: "screen" });
s.wash([ellipse(256, 1226, 22, 17), ellipse(256, 1246, 15, 21), limb([[256, 1250], [256, 1290]], [24, 28]), limb([[242, 1218], [236, 1200]], [9, 5]), limb([[270, 1218], [280, 1202]], [9, 5])], { color: ["#fff2dc", "#f0dcbc"], patches: 0, wobble: 1, seed: "small alpaca" });
s.wash(blob([[216, 1314], [226, 1290], [256, 1280], [288, 1290], [298, 1312]]), { color: "#26386e", patches: 0, seed: "small blazer" });
s.dabs([[248, 1242], [264, 1242]], { color: "#2a1620", size: 5, tooth: 0, seed: "small eyes" });
s.wash(ellipse(382, 1218, 11, 11), { color: "#ee5434", patches: 0, seed: "button" }); s.wash([ellipse(382, 1262, 14, 14)], { color: "#8a6a68", patches: 0, seed: "dial" });
drawn(s, cam, "#1c1018", { width: 5, breaks: 0.45, seed: "camera line" });
s.render();
