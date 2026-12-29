import { blob, brush, createStage, curve, drawn, ellipse, hand, limb, makeRng, model, poly, union } from "./shared.js";
const W = 1200, H = 1500, s = await createStage({ width: W, height: H, seed: "bear and small fan", paper: "#f6efdc" }), h = hand(s), bare = h.bare({ amount: 1.1, seed: "torn g" });
const ink = "#3d3148", cream = "#fffaf0";
// one very large lawn, mown in stripes, at noon
const all = poly([[-30, -30], [W + 30, -30], [W + 30, H + 30], [-30, H + 30]]);
h.ground(s, all, ["#5da35a", "#79b865", "#468f55", "#9ccb70"], { seed: "lawn", angle: -0.12, busy: 0.55, chalk: 0.5, without: bare });
[0, 2, 4, 6].forEach((i) => { const a = -300 + i * 230, b = 120 + i * 130; s.wash(poly([[a, H + 30], [a + 240, H + 30], [b + 130, -30], [b, -30]]), { color: ["#b4d978", "#a3cf72"], opacity: 0.45, dry: 0.3, patches: 0.5, rough: 0.7, mottle: 1, family: 0.1, angle: -1.2, without: bare, seed: "stripe" + i }); });
brush(s, all, ["#3f8a50", "#a9d574", "#6cb060", "#cfe58a", "#35794c"], { seed: "grass", n: 240, len: [30, 100], wid: [5, 14], angle: -1.35, jitter: 0.22, dry: 0.5, taper: true, opacity: 0.8, without: bare });
s.wash(ellipse(620, 420, 560, 330), { color: "#f4f0a0", soft: 120, opacity: 0.35, patches: 0, family: 0, mottle: 0.4, seed: "noon" });
// shadow
s.wash(union([ellipse(520, 1236, 330, 62), limb([[300, 1240], [160, 1262]], [90, 30])]), { color: ["#1f5a50", "#2a5470"], patches: 0.5, pooling: 0.5, rough: 0.8, wobble: 6, dry: 0.15, opacity: 0.9, seed: "shade" });
s.wash(ellipse(1000, 1250, 120, 24), { color: ["#1f5a50", "#2a5470"], patches: 0, rough: 0.8, wobble: 5, opacity: 0.9, seed: "fan shade" });
h.rub(s, blob([[230, 1220], [760, 1200], [860, 1244], [640, 1296], [300, 1290]]), "#173f4c", { seed: "shade chalk", angle: -0.1, press: 0.6, film: 0.1, width: 13 });
// folding chair
const tube = (p, w = 13) => limb(p, p.map(() => w));
s.wash([tube([[296, 690], [350, 860], [398, 1036]]), tube([[330, 1230], [470, 1060], [560, 1010]]), tube([[640, 1236], [500, 1080], [380, 1020]]), tube([[376, 1030], [560, 1030], [690, 1016]])], { color: ["#dfe6e6", "#b7c6cc"], patches: 0.3, wobble: 1.4, seed: "chair" });
s.wash([[300, 706, 330, 792], [336, 808, 362, 890], [366, 906, 392, 990]].map(([a, b, c, d]) => blob([[a - 8, b, 1], [a + 90, b - 14, 1], [c + 90, d - 14, 1], [c - 8, d, 1]])), { color: ["#ef5b3a", "#d9432f"], patches: 0.4, pooling: 0.5, mottle: 1, seed: "webbing" });
s.wash([[316, 750, 324, 772], [348, 848, 354, 868]].map(([a, b, c, d]) => blob([[a - 6, b, 1], [a + 90, b - 12, 1], [c + 90, d - 12, 1], [c - 6, d, 1]])), { color: "#ffe9c4", patches: 0, dry: 0.2, seed: "webbing stripe" });
// the bear
const white = ["#f7f1e2", "#fffaf0", "#e6dfd8"], wS = ["#ffffff", "#e3dce2", "#fbefd6", "#d3cfde", "#f7ecd6"], cool = "#8d8fb4";
const farLeg = union([limb([[600, 960], [770, 930], [784, 1120]], [150, 124, 88]), limb([[780, 1146], [878, 1160]], [76, 58])]);
model(s, h, farLeg, { coat: ["#c4c0d2", "#d6d0d8"], strokes: ["#aaa8c4", "#ddd6dc", "#b8b4cc"], n: 26, len: [50, 110], wid: [12, 26], angle: 1.4, seed: "far leg" });
const farArm = limb([[640, 720], [730, 830], [800, 872]], [110, 82, 66]);
model(s, h, farArm, { coat: ["#c4c0d2", "#d6d0d8"], strokes: ["#aaa8c4", "#ddd6dc"], n: 14, len: [50, 100], wid: [12, 24], angle: 0.8, seed: "far arm" });
const torso = blob([[500, 566], [434, 620], [384, 720], [352, 850], [350, 960], [384, 1030], [500, 1050], [630, 1032], [712, 960], [724, 860], [694, 740], [650, 650], [630, 590]]);
model(s, h, torso, { coat: white, strokes: wS, taper: true, n: 90, len: [80, 190], wid: [14, 34], angle: (x) => 1.9 - (x - 350) / 420, lit: blob([[560, 600], [650, 640], [710, 800], [700, 900], [640, 780]]), light: "#fff3c8", shade: blob([[430, 630], [350, 850], [350, 980], [420, 1040], [600, 1050], [430, 940], [420, 780]]), dark: cool, press: 0.6, seed: "torso" });
const headS = union([blob([[486, 600], [474, 530], [492, 470], [536, 432], [596, 420], [648, 436], [700, 474], [744, 498], [764, 512], [764, 534], [744, 552], [706, 566], [660, 590], [628, 640], [540, 660]]), ellipse(520, 434, 28, 27)], { smooth: 1 });
model(s, h, headS, { coat: white, strokes: wS, taper: true, n: 46, len: [50, 120], wid: [10, 22], angle: (x) => (x > 640 ? 0.55 : 2.3), lit: blob([[600, 430], [700, 480], [750, 510], [660, 490], [590, 460]]), light: "#fff3c8", shade: blob([[640, 590], [720, 560], [700, 580], [630, 650], [560, 660], [590, 610]]), dark: cool, seed: "head" });
s.wash(ellipse(522, 436, 13, 13), { color: "#8a7f98", patches: 0, seed: "ear in" });
s.wash(blob([[738, 494], [764, 504], [772, 520], [760, 534], [742, 524]]), { color: "#2a2230", patches: 0, wobble: 1, seed: "nose" });
s.stroke([curve([[648, 482], [662, 490], [678, 486]])], { color: "#2a2230", width: 8, tooth: 0.1, seed: "contented eye" });
s.stroke([curve([[756, 538], [724, 546], [688, 540], [672, 530]])], { color: "#4a3c50", width: 5, tooth: 0.25, seed: "mouth" });
const leg = union([limb([[510, 960], [710, 960], [724, 1150]], [180, 146, 100]), limb([[716, 1180], [830, 1196]], [84, 64])]);
model(s, h, leg, { coat: white, strokes: wS, taper: true, n: 60, len: [70, 160], wid: [13, 30], angle: (x, y) => (y < 1030 && x < 680 ? 0.05 : 1.45), lit: blob([[560, 890], [740, 890], [780, 960], [600, 920]]), light: "#fff3c8", shade: blob([[430, 1000], [650, 1030], [680, 1180], [640, 1210], [600, 1050]]), dark: cool, seed: "leg" });
const arm = limb([[516, 700], [566, 850], [706, 900]], [146, 112, 86]);
model(s, h, arm, { coat: white, strokes: wS, taper: true, n: 44, len: [70, 160], wid: [13, 28], angle: (x, y) => (y < 830 ? 1.25 : 0.35), shade: blob([[450, 700], [500, 860], [600, 930], [700, 950], [560, 960], [450, 860]]), dark: cool, seed: "arm" });
s.stroke([[724, 884], [736, 898], [738, 914], [728, 928]].map(([x, y]) => curve([[x, y], [x + 16, y + 6]])).concat([[846, 1180], [856, 1194], [854, 1210]].map(([x, y]) => curve([[x, y], [x + 16, y + 5]]))), { color: ink, width: 7, tooth: 0.2, seed: "claws" });
for (const [q, id, o] of [[torso, "torso", [headS, arm, leg]], [headS, "head", [blob([[480, 590], [640, 600], [640, 680], [480, 680]])]], [arm, "arm", [ellipse(520, 700, 100, 90)]], [leg, "leg", [ellipse(510, 960, 130, 110), arm]]]) drawn(s, q, ink, { width: 4.8, breaks: 0.45, tooth: 0.7, slip: 4, wobble: 3.5, seed: id + " line", without: o });
// fur going the way of the wind
s.stroke([[500, 480], [486, 520], [480, 560], [560, 428], [540, 440], [610, 600], [590, 630]].map(([x, y]) => curve([[x + 20, y - 4], [x - 6, y - 6], [x - 34, y + 6]])), { color: cream, width: 8, tooth: 0.8, taper: 0.8, seed: "blown fur" });
// the fan: small, doing its best
s.wash([limb([[1012, 1066], [1014, 1160], [1010, 1236]], [16, 16, 18]), blob([[930, 1246], [960, 1226], [1060, 1226], [1092, 1246], [1060, 1262], [960, 1262]])], { color: ["#1f8fa0", "#2ba8b0", "#17707f"], patches: 0.4, pooling: 0.6, seed: "stand" });
s.wash(blob([[1000, 960], [1046, 966], [1070, 1000], [1060, 1040], [1012, 1052]]), { color: ["#17707f", "#1f8fa0"], patches: 0.3, seed: "motor" });
const cage = ellipse(986, 1004, 54, 92, 0.08);
s.wash(cage, { color: ["#e4f2ea", "#bfe0dc"], patches: 0.3, mottle: 1, opacity: 0.9, seed: "cage" });
s.wash([limb([[986, 1004], [966, 960], [980, 926]], [12, 34, 10]), limb([[986, 1004], [1016, 1030], [1012, 1076]], [12, 34, 10]), limb([[986, 1004], [956, 1024], [952, 1056]], [12, 30, 10])], { color: ["#ef5b3a", "#d9432f"], patches: 0, dry: 0.35, within: cage, seed: "blades" });
s.stroke([0.35, 0.7, 1].map((k) => ellipse(986, 1004, 54 * k, 92 * k, 0.08)).concat([curve([[934, 1000], [1040, 1010]]), curve([[978, 912], [994, 1096]]), curve([[948, 940], [1024, 1070]]), curve([[1018, 936], [954, 1074]])]), { color: "#17606e", width: 4.4, tooth: 0.35, wobble: 1.4, seed: "wires" });
s.wash(ellipse(986, 1004, 13, 15), { color: "#17606e", patches: 0, seed: "hub" });
s.stroke(curve([[1060, 1250], [1110, 1290], [1050, 1340], [1090, 1390], [1230, 1400]]), { color: "#e9512f", width: 9, tooth: 0.2, taper: 0, seed: "cord" });
h.loose(s, [curve([[930, 940], [880, 850], [850, 720], [800, 600], [700, 470]]), curve([[926, 980], [870, 930], [820, 830], [770, 700], [690, 610]]), curve([[940, 900], [900, 780], [870, 640], [800, 500], [680, 400], [560, 380]])], cream, { seed: "breeze", width: 9, press: 0.7 });
const g = makeRng("tufts");
[[300, 1262, 9], [560, 1276, 10], [820, 1262, 9], [950, 1276, 8], [120, 1420, 10], [420, 1440, 10], [780, 1450, 10], [1080, 1470, 9]].forEach(([x, y, n], i) => s.stroke(Array.from({ length: n }, (_, k) => { const t = k / n - 0.5, l = 26 + 34 * g(); return curve([[x + t * 90, y], [x + t * 100, y - l * 0.6], [x + t * 134, y - l]]); }), { color: ["#d6ec92", "#2f7a4c", "#8cc868"][i % 3], width: 7, tooth: 0.85, taper: 0.5, seed: "tuft" + i }));
s.render();
