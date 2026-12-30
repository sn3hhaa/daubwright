import { blob, brush, createStage, curve, drawn, ellipse, hand, limb, makeRng, model, poly, sliver, union } from "./shared.js";
const W = 1200, H = 1500, s = await createStage({ width: W, height: H, seed: "next lane", paper: "#f2ead8" }), h = hand(s);
const ink = "#1c2450", WL = 420, r = makeRng("light");
// above: a warm pool hall. below: all that water
h.ground(s, poly([[-30, -30], [W + 30, -30], [W + 30, WL + 30], [-30, WL + 30]]), ["#f6d8b0", "#fbe6c6", "#f0c49a", "#ffe9d0"], { seed: "hall", angle: 0.05, busy: 0.3, chalk: 0.4 });
s.wash(poly([[-30, -30], [W + 30, -30], [W + 30, WL + 30], [-30, WL + 30]]), { color: ["#fbdcb4", "#ffeacc", "#f7cda4"], family: 0, patches: 0.5, pooling: 0.3, mottle: 0.6, opacity: 0.75, angle: 0.05, seed: "hall glaze" });
s.wash([90, 360, 630, 900].map((x) => poly([[x, 40], [x + 200, 34], [x + 204, 250], [x + 2, 256]])), { color: ["#fffdf0", "#fff0b4", "#ffe08a"], patches: 0.4, family: 0, pooling: 0.6, mottle: 0.5, wobble: 4, rough: 0.5, seed: "windows" });
s.stroke([90, 360, 630, 900].flatMap((x) => [curve([[x + 100, 38], [x + 102, 252]]), curve([[x + 2, 144], [x + 202, 140]])]), { color: "#e8a878", width: 9, tooth: 0.5, taper: 0.1, seed: "glazing bars" });
h.rub(s, poly([[60, 60], [1140, 40], [1140, 330], [60, 340]]), "#fff8dc", { seed: "steam", angle: -0.5, press: 0.42, film: 0.1, width: 17 });
const water = blob([[-30, WL, 1], [180, WL - 12], [420, WL + 8], [700, WL - 8], [960, WL + 8], [W + 30, WL - 6, 1], [W + 30, H + 30, 1], [-30, H + 30, 1]]);
h.ground(s, water, ["#2fb4c0", "#4cc8cc", "#1f98b0", "#7adcd4"], { seed: "water", angle: 0.05, busy: 0.4, chalk: 0.3 });
s.wash(poly([[-30, 900], [W + 30, 900], [W + 30, H + 30], [-30, H + 30]]), { color: ["#1478a0", "#1a88a8"], soft: 120, opacity: 0.6, patches: 0, family: 0, seed: "deeper" });
// far wall tiles, barely
s.stroke([...[620, 780, 940, 1100].map((y) => curve([[-20, y], [600, y + 4], [1220, y - 2]])), ...[100, 300, 500, 700, 900, 1100].map((x) => curve([[x, 520], [x + 4, 860], [x, 1230]]))], { color: "#a8ece4", width: 4, tooth: 0.9, pressure: 0.5, seed: "tiles" });
// shafts of light
s.wash([[80, 330], [380, 560], [640, 900], [900, 1240]].map(([a, b]) => poly([[a + 40, WL + 10], [a + 150, WL + 10], [b - 160, 1260], [b - 420, 1260]])), { color: ["#c8f8e4", "#a4f0e0"], soft: 26, opacity: 0.4, patches: 0, family: 0, seed: "shafts" });
brush(s, water, ["#8ae6dc", "#1c8cac", "#5ad0d0", "#b8f4e6"], { seed: "strokes", n: 100, len: [120, 330], wid: [9, 32], angle: 0.04, jitter: 0.14, dry: 0.5, taper: true, opacity: 0.7 });
// floor
const floor = blob([[-30, 1246, 1], [600, 1236], [W + 30, 1250, 1], [W + 30, H + 30, 1], [-30, H + 30, 1]]);
h.ground(s, floor, ["#8adcd2", "#a8e8da", "#5cc0c4", "#c4f2e2"], { seed: "floor", angle: 0.01, busy: 0.5, chalk: 0.4 });
s.wash(poly([[-30, 1352], [W + 30, 1344], [W + 30, 1400], [-30, 1412]]), { color: ["#1f4f8c", "#2c62a0"], patches: 0.5, pooling: 0.5, dry: 0.15, wobble: 5, seed: "lane line" });
s.stroke(Array.from({ length: 16 }, () => { const x = r() * 1200, y = 1262 + r() * 220, w = r.range(50, 110); return curve([[x - w, y], [x - w * 0.4, y - 16], [x, y + 6], [x + w * 0.5, y - 14], [x + w, y + 2]]); }), { color: "#fffbe0", width: 9, tooth: 0.8, pressure: 0.7, taper: 0.6, seed: "caustics" });

// the hippo, in its own lane, on foot
s.wash(blob([[190, 1290], [500, 1268], [900, 1276], [860, 1322], [500, 1334], [230, 1320]]), { color: ["#1c6a90", "#1f5a88"], soft: 14, opacity: 0.8, patches: 0, seed: "shadow" });
const hide = ["#8c6c86", "#a07c92", "#745674"], hS = ["#a88496", "#755879", "#9a7890", "#bc969e", "#83648a"], hd = "#3c2c5c";
const farF = union([limb([[690, 980], [800, 1100], [900, 1130]], [140, 106, 84]), limb([[886, 1128], [946, 1150]], [88, 78])]), farH = union([limb([[380, 980], [300, 1110], [190, 1140]], [170, 108, 80]), limb([[200, 1136], [150, 1170]], [78, 70])]);
[farF, farH].forEach((q, i) => model(s, h, q, { coat: ["#644a6a", "#74587a"], strokes: ["#523c60", "#846684", "#644a6a"], taper: true, n: 20, len: [60, 130], wid: [12, 26], angle: i ? 2.2 : 0.7, seed: "far" + i }));
const body = blob([[160, 900], [172, 790], [250, 706], [380, 664], [530, 652], [680, 668], [780, 710], [840, 800], [830, 930], [770, 1040], [640, 1100], [480, 1112], [320, 1080], [210, 1010]]);
model(s, h, body, { coat: hide, strokes: hS, taper: true, n: 80, len: [120, 280], wid: [24, 56], angle: (x, y) => (y - 880) / 700 * Math.sign(500 - x) * 0.8 + 0.05, lit: blob([[250, 730], [420, 676], [640, 672], [740, 710], [560, 740], [340, 780]]), light: "#ffe0c8", shade: blob([[200, 980], [420, 1060], [640, 1070], [800, 980], [700, 1100], [460, 1118], [260, 1060]]), dark: hd, seed: "body" });
const tail = limb([[176, 800], [120, 810], [92, 850]], [26, 18, 14]); s.wash(tail, { color: hide, patches: 0.2, seed: "tail" }); s.stroke([curve([[92, 846], [76, 872]]), curve([[94, 852], [92, 880]]), curve([[86, 842], [62, 856]])], { color: hd, width: 5, tooth: 0.4, seed: "tail hairs" });
const nearH = union([limb([[320, 960], [360, 1120], [330, 1210]], [210, 130, 100]), limb([[330, 1230], [380, 1246]], [92, 74])]), nearF = union([limb([[700, 960], [660, 1090], [570, 1180]], [180, 122, 94]), limb([[580, 1184], [560, 1226]], [94, 82])]);
[nearH, nearF].forEach((q, i) => { model(s, h, q, { coat: hide, strokes: hS, taper: true, n: 34, len: [70, 160], wid: [13, 30], angle: i ? 2.1 : 1.5, shade: i ? blob([[720, 1000], [700, 1110], [600, 1220], [640, 1220], [760, 1080]]) : blob([[380, 1000], [430, 1120], [380, 1250], [420, 1240]]), dark: hd, seed: "near" + i }); drawn(s, q, ink, { width: 5, breaks: 0.45, seed: "leg line" + i, without: i ? ellipse(700, 960, 130, 110) : ellipse(320, 960, 150, 120) }); });
s.stroke([[346, 1258], [370, 1262], [394, 1254], [536, 1238], [560, 1246], [584, 1240]].map(([x, y]) => curve([[x, y - 8], [x + 10, y - 18], [x + 20, y - 6]])), { color: "#e8c4b8", width: 6, tooth: 0.3, seed: "toenails" });
const head = union([blob([[770, 760], [800, 690], [870, 650], [930, 664], [980, 712], [1040, 744], [1100, 752], [1140, 792], [1150, 860], [1134, 930], [1080, 972], [1000, 984], [920, 970], [850, 960], [790, 900]]), ellipse(1112, 762, 34, 26)], { smooth: 2 });
model(s, h, head, { coat: ["#a07c92", "#b48c9a", "#86667e"], strokes: hS, taper: true, n: 60, len: [60, 150], wid: [12, 28], angle: (x) => (x < 940 ? 0.5 : 0.9), lit: blob([[960, 720], [1100, 760], [1130, 810], [1040, 800], [960, 770]]), light: "#ffe0c8", shade: blob([[800, 900], [920, 950], [1080, 950], [1130, 920], [1080, 980], [900, 980]]), dark: hd, seed: "head" });
s.wash(blob([[1040, 830], [1110, 810], [1146, 860], [1130, 928], [1070, 964], [1010, 940]]), { color: ["#dca4a4", "#c88c98"], dry: 0.35, patches: 0.3, opacity: 0.8, within: head, seed: "pink muzzle" });
s.wash(ellipse(1118, 764, 11, 8, -0.4), { color: "#3c2444", patches: 0, seed: "nostril" });
s.stroke([curve([[1138, 912], [1080, 920], [1000, 906], [940, 870], [916, 836]]), curve([[916, 836], [904, 820], [908, 806]])], { color: "#4a2c50", width: 8, tooth: 0.25, seed: "mouth" });
s.dabs([[1060, 860], [1084, 846], [1090, 876], [1040, 880], [1066, 892]], { color: "#6c4462", size: 7, tooth: 0.1, seed: "whisker spots" });
// cap and goggles, regulation
const cap = blob([[776, 772], [778, 704], [826, 646], [890, 626], [946, 652], [964, 700], [920, 722], [860, 760], [806, 800]]);
model(s, h, cap, { coat: ["#e23c2c", "#f45a38", "#bc2a2c"], strokes: ["#ff8a5c", "#a82430", "#f45a38"], taper: true, n: 26, len: [50, 130], wid: [10, 22], angle: -0.5, lit: blob([[820, 680], [890, 644], [930, 664], [860, 700]]), light: "#ffd8b8", seed: "cap" });
s.wash([limb([[812, 680], [788, 640], [796, 612]], [44, 40, 20]), limb([[904, 640], [914, 602], [934, 588]], [34, 30, 16])], { color: ["#a07c92", "#b48c9a"], patches: 0.2, pooling: 0.4, seed: "ears" }); s.wash(limb([[806, 664], [794, 640], [797, 624]], [18, 16, 8]), { color: "#e0a4a4", patches: 0, seed: "ear in" });
s.stroke(curve([[790, 792], [870, 756], [968, 716]]), { color: "#fff0dc", width: 9, tooth: 0.3, seed: "cap edge" });
s.wash(limb([[800, 830], [880, 790], [930, 772]], [13, 13, 13]), { color: ink, patches: 0, seed: "strap" });
s.wash(ellipse(950, 766, 42, 32, 0.25), { color: ink, patches: 0, wobble: 1, seed: "goggle rim" }); s.wash(ellipse(952, 766, 32, 23, 0.25), { color: ["#ffd45c", "#ffe89a"], patches: 0.2, pooling: 0.4, seed: "lens" });
s.wash(ellipse(958, 768, 10, 11), { color: "#241630", patches: 0, wobble: 0.4, rough: 0, seed: "eye, level with hers" }); s.stroke(curve([[930, 754], [944, 748]]), { color: "#ffffff", width: 6, tooth: 0.2, seed: "lens glint" });
drawn(s, head, ink, { width: 5, breaks: 0.45, seed: "head line", without: cap }); drawn(s, cap, "#6a1830", { width: 4.5, breaks: 0.45, slip: 4, seed: "cap line" });
drawn(s, body, ink, { width: 5, breaks: 0.5, seed: "body line", without: [head, cap, nearF, nearH] });
const bub = [[1160, 700, 14], [1130, 650, 20], [1168, 600, 11], [1120, 560, 15], [1150, 510, 22], [1100, 480, 10], [430, 1240, 10], [470, 1200, 14], [660, 1230, 10], [120, 1220, 12], [96, 1170, 16]];
s.wash(bub.map(([x, y, k]) => ellipse(x, y, k, k * 0.95)), { color: "#e4fcf4", opacity: 0.5, patches: 0, seed: "bubbles" }); s.stroke(bub.map(([x, y, k]) => ellipse(x, y, k, k * 0.95)), { color: "#ffffff", width: 4, tooth: 0.5, seed: "bubble rims" });

// the swimmer, half in the air
const skin = ["#a8613f", "#b9704a", "#985438"], kS = ["#c8825a", "#935036", "#bd744c"];
const fl = []; for (let x = -10; x < 1220; x += 46) fl.push(x);
s.wash(fl.map((x, i) => ellipse(x, 412 + Math.sin(x / 130) * 6, 20, 11)).filter((_, i) => i % 2), { color: ["#e23c2c", "#f45a38"], patches: 0, pooling: 0.3, seed: "rope red" }); s.wash(fl.map((x) => ellipse(x, 412 + Math.sin(x / 130) * 6, 20, 11)).filter((_, i) => !(i % 2)), { color: ["#fff8ea", "#ecdcd4"], patches: 0, pooling: 0.3, seed: "rope white" });
const v = s.view({ scale: 1.14, ox: 520, oy: 455, x: -6, y: 4 });
const sw = [["far arm", limb([[640, 470], [560, 540], [480, 560]], [38, 30, 20])], ["far leg", limb([[330, 476], [200, 520], [90, 506]], [52, 36, 20])]];
sw.forEach(([id, q]) => model(v, h, q, { coat: ["#7c4848", "#8a5450"], strokes: ["#744044", "#965e56"], taper: true, n: 9, len: [50, 110], wid: [8, 16], angle: 0.1, seed: id }));
const leg = limb([[340, 462], [210, 462], [70, 440]], [64, 42, 22]), torso = blob([[318, 438], [420, 424], [560, 418], [660, 424], [690, 450], [660, 486], [560, 502], [420, 500], [330, 492]]);
model(v, h, leg, { coat: skin, strokes: kS, taper: true, n: 14, len: [60, 130], wid: [8, 18], angle: 0.05, seed: "leg" });
model(v, h, torso, { coat: ["#f4b82a", "#ffd050", "#e09a1c"], strokes: ["#ffe48c", "#d8881c", "#ffc83c"], taper: true, n: 28, len: [70, 160], wid: [10, 22], angle: 0.03, shade: blob([[330, 480], [560, 490], [680, 466], [640, 500], [420, 508]]), dark: "#a0502c", seed: "suit" });
model(v, h, limb([[640, 456], [700, 456], [748, 462], [800, 474]], [72, 58, 46, 48]), { coat: skin, strokes: kS, n: 5, len: [30, 60], wid: [9, 16], angle: 0.1, seed: "neck" });
const P = (u, w) => { const z = 142, c = Math.cos(0.62), q = Math.sin(0.62); return [806 + (u * c - w * q) * z, 468 + (u * q + w * c) * z]; };
const hd2 = blob([P(-0.4, -0.08), P(-0.3, -0.4), P(0.02, -0.5), P(0.27, -0.38), P(0.33, -0.14), P(0.31, -0.05), P(0.44, 0.11), P(0.35, 0.16), P(0.38, 0.23), P(0.34, 0.28), P(0.36, 0.34), P(0.28, 0.45), P(0.16, 0.48), P(-0.04, 0.3), P(-0.3, 0.24)]);
v.wash(hd2, { color: skin, patches: 0.25, pooling: 0.4, family: 0.05, mottle: 0.6, wobble: 1, rough: 0.2, seed: "her head" });
v.wash(blob([P(-0.02, 0.1), P(0.16, 0.06), P(0.24, 0.24), P(0.1, 0.36)]), { color: "#d08058", soft: 7, opacity: 0.6, patches: 0, within: hd2, seed: "her cheek" });
v.wash(blob([P(-0.46, 0.02), P(-0.42, -0.34), P(-0.16, -0.56), P(0.14, -0.55), P(0.33, -0.36), P(0.34, -0.2), P(0.1, -0.17), P(-0.06, 0.02), P(-0.12, 0.2), P(-0.34, 0.22)]), { color: ["#fff4e0", "#ecdcd4"], patches: 0.4, pooling: 0.5, wobble: 1.4, seed: "her cap" });
v.stroke(curve([P(0.14, -0.05), P(-0.1, -0.1), P(-0.42, -0.12)]), { color: ink, width: 5, tooth: 0.15, taper: 0.1, wobble: 0.6, seed: "her strap" });
v.wash(ellipse(...P(0.22, -0.04), 19, 13, 0.75), { color: ["#24508c", "#3468a8"], patches: 0, wobble: 0.5, rough: 0, seed: "her goggles" });
v.stroke(curve([P(0.35, 0.27), P(0.27, 0.27), P(0.21, 0.24)]), { color: "#6a2c2c", width: 4, tooth: 0.1, wobble: 0.6, seed: "her mouth" });
const armUp = limb([[640, 440], [700, 330], [830, 330], [960, 400]], [50, 40, 30, 22]), hnd = blob([[940, 384], [972, 386], [1004, 404], [1030, 430], [1022, 440], [1000, 430], [1012, 450], [1000, 454], [976, 432], [950, 414]]);
model(v, h, union([armUp, hnd], { smooth: 1 }), { coat: skin, strokes: kS, taper: true, n: 18, len: [50, 110], wid: [8, 16], angle: (x) => (x < 700 ? -1.05 : x < 830 ? 0 : 0.5), lit: limb([[690, 330], [830, 316], [950, 390]], [14, 14, 8]), light: "#ffd8a8", seed: "arm" });
drawn(v, union([armUp, hnd], { smooth: 1 }), "#5a2c28", { width: 4, breaks: 0.5, slip: 3, seed: "arm line", without: ellipse(640, 440, 50, 40) });
// surface, lane rope, splash
h.loose(s, [curve([[-10, WL], [180, WL - 12], [340, WL + 6]]), curve([[680, WL - 8], [960, WL + 8], [1210, WL - 6]])], "#ffffff", { seed: "surface", width: 13, press: 0.85 });
s.stroke([[70, 430, 20, 360], [90, 430, 70, 340], [110, 430, 130, 350], [80, 440, 0, 400], [130, 436, 180, 380], [996, 420, 1040, 370], [1004, 424, 1070, 400], [990, 416, 1000, 366], [1000, 430, 1090, 432]].map(([a, b, c, d]) => curve([[a, b], [(a + c) / 2 + 5, (b + d) / 2 - 8], [c, d]])), { color: "#ffffff", width: 12, tooth: 0.85, taper: 0.7, seed: "splash" });
s.dabs([[20, 340], [60, 316], [120, 326], [180, 356], [1050, 350], [1086, 380], [1010, 340], [1110, 410], [-4, 376]], { color: "#ffffff", size: [7, 15], tooth: 0.3, seed: "drops" });
h.rub(s, blob([[0, 440], [160, 432], [260, 470], [120, 500], [0, 490]]), "#ffffff", { seed: "churn", angle: 0.1, press: 0.6, film: 0.3, width: 11 });
s.render();
