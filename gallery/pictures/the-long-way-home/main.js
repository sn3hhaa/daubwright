import { blob, brush, createStage, curve, drawn, ellipse, hand, limb, makeRng, model, poly, union } from "./shared.js";
const W = 1200, H = 1500, s = await createStage({ width: W, height: H, seed: "ostrich, open car", paper: "#f9e9d6" }), h = hand(s), bare = h.bare({ amount: 0.7, seed: "torn o" });
const ink = "#34122e", cream = "#fff0d8", r = makeRng("dust");
// the last ten minutes of a very hot day
h.ground(s, poly([[-30, -30], [W + 30, -30], [W + 30, 900], [-30, 900]]), ["#b8397c", "#d1508a", "#94307a", "#e87a94"], { seed: "sky", angle: 0.12, busy: 0.3, chalk: 0.3, without: bare });
s.wash(blob([[-60, 480, 1], [400, 420], [800, 470], [1260, 400, 1], [1260, 920, 1], [-60, 920, 1]]), { color: ["#ff9a7a", "#ffb48a"], family: 0, soft: 90, opacity: 0.85, patches: 0, mottle: 0.5, seed: "afterglow" });
brush(s, blob([[-20, 330], [600, 260], [1220, 330], [1220, 780], [-20, 800]]), ["#ffc39a", "#f0688a", "#ffab84", "#c84a86", "#ffd8ae"], { seed: "sky bars", n: 70, len: [180, 460], wid: [10, 40], angle: 0.06, jitter: 0.07, dry: 0.5, taper: true, opacity: 0.8 });
const sun = ellipse(300, 720, 150, 146);
h.rub(s, ellipse(300, 720, 215, 205), "#ffe2a0", { seed: "blaze", angle: 0.3, press: 0.55, width: 17, film: 0.4 });
s.wash(sun, { color: ["#fff0b8", "#ffe08a", "#ffd070"], family: 0, patches: 0.4, pooling: 0.8, mottle: 1, wobble: 5, rough: 0.6, seed: "sun" });
// red dunes, one behind the other
const far = blob([[-30, 770, 1], [200, 742], [430, 790], [680, 700], [860, 640], [980, 690], [W + 30, 760, 1], [W + 30, 1000, 1], [-30, 1000, 1]]);
model(s, h, far, { coat: ["#a82a4c", "#8c2348", "#c23a50"], strokes: ["#d8505a", "#7c1e46", "#e8706a", "#a82a4c"], taper: true, n: 60, len: [110, 300], wid: [12, 38], angle: (x) => (x < 430 ? 0.1 : x < 860 ? -0.38 : 0.42), seed: "far dune" });
const mid = blob([[-30, 900, 1], [220, 870], [520, 910], [820, 860], [W + 30, 880, 1], [W + 30, 1200, 1], [-30, 1200, 1]]);
h.ground(s, mid, ["#d8432f", "#e85c3a", "#b8302f", "#f07c4c"], { seed: "mid dune", angle: 0.05, busy: 0.7, chalk: 0.6 });
brush(s, mid, ["#ff9a62", "#a82438", "#f0683e", "#ffb87c"], { seed: "mid strokes", n: 60, len: [150, 380], wid: [8, 28], angle: 0.03, jitter: 0.1, dry: 0.45, taper: true });
const road = blob([[-30, 1150, 1], [600, 1130], [W + 30, 1160, 1], [W + 30, H + 30, 1], [-30, H + 30, 1]]);
h.ground(s, road, ["#7a2450", "#92305a", "#5e1c48", "#b04a62"], { seed: "road", angle: 0.01, busy: 0.6, chalk: 0.5, without: bare });
brush(s, road, ["#c45a68", "#5a1a48", "#e08a7a", "#84285a"], { seed: "road strokes", n: 70, len: [170, 480], wid: [8, 30], angle: 0.01, jitter: 0.05, dry: 0.5, taper: true, without: bare });
s.wash([[90, 1392], [420, 1384], [760, 1392], [1080, 1386]].map(([x, y], i) => poly([[x, y], [x + 170, y + 2], [x + 160, y + 24], [x - 14, y + 22]])), { color: ["#ffe0a8", "#ffc98a"], dry: 0.35, rough: 0.6, patches: 0, without: bare, seed: "road paint" });

// the car, driving left
const v = s.view({ sx: -1, sy: 1, x: W, ox: 0, oy: 0 });
v.wash(blob([[90, 1262], [600, 1246], [1110, 1258], [1080, 1296], [600, 1312], [140, 1296]]), { color: ["#38103a", "#4a1844"], patches: 0.3, pooling: 0.4, rough: 0.7, wobble: 5, dry: 0.1, seed: "car shadow" });
// the egg, belted in
const egg = blob([[330, 850], [368, 880], [384, 940], [372, 1000], [290, 1000], [278, 940], [294, 880]]);
model(v, h, egg, { coat: ["#fff2da", "#f8e0c0"], strokes: ["#ffffff", "#f2d0b0", "#ffe8c8"], taper: true, n: 14, len: [40, 90], wid: [9, 20], angle: 1.3, lit: blob([[330, 860], [362, 890], [350, 930], [322, 900]]), light: "#ffffff", shade: blob([[280, 900], [300, 1000], [330, 1000], [300, 920]]), dark: "#a0587a", seed: "egg" });
v.wash(limb([[288, 892], [330, 930], [384, 984]], [20, 21, 20]), { color: ["#2c2a52", "#403a6a"], patches: 0, within: egg, seed: "belt" });
v.wash(poly([[322, 916], [346, 938], [332, 954], [308, 932]]), { color: "#ffd070", patches: 0, seed: "buckle" });
drawn(v, egg, ink, { width: 4, breaks: 0.4, slip: 3, wobble: 2.5, seed: "egg line" });
v.wash(blob([[222, 900], [256, 890], [272, 960], [276, 1010], [230, 1010]]), { color: ["#a4342c", "#c04a34"], patches: 0.3, pooling: 0.4, seed: "rear seat" });
v.wash(blob([[408, 860], [446, 850], [462, 930], [470, 1010], [420, 1010]]), { color: ["#a4342c", "#c04a34"], patches: 0.3, pooling: 0.4, seed: "front seat" });

// the driver
const feathers = blob([[446, 1000], [430, 900], [450, 820], [510, 772], [580, 768], [640, 800], [668, 870], [676, 960], [664, 1010]]);
model(v, h, feathers, { coat: ["#2b1a34", "#3c2444", "#1f1228"], strokes: ["#4e3258", "#1a0e24", "#6b4568", "#35203e"], taper: true, n: 50, len: [70, 150], wid: [13, 28], angle: (x) => 2.0 - (x - 430) / 260, lit: blob([[560, 780], [640, 810], [664, 890], [620, 860]]), light: "#ff9a7a", seed: "feathers" });
v.stroke([[446, 850, 420, 846], [440, 890, 412, 896], [436, 930, 410, 944], [470, 806, 448, 790], [520, 772, 506, 748]].map(([a, b, c, d]) => curve([[a + 20, b + 6], [(a + c) / 2, (b + d) / 2 - 6], [c, d]])), { color: "#4e3258", width: 13, tooth: 0.6, taper: 0.8, seed: "loose feathers" });
const neck = limb([[586, 810], [640, 700], [628, 580], [652, 470], [676, 420]], [96, 56, 44, 40, 46]);
const skull = union([limb([[652, 470], [672, 418]], [40, 46]), ellipse(690, 402, 54, 42, 0.1), blob([[712, 372], [760, 392], [812, 414], [822, 426], [806, 436], [756, 440], [712, 436]])], { smooth: 1 });
const bareSkin = union([neck, skull], { smooth: 1 });
model(v, h, bareSkin, { coat: ["#eab09a", "#dc9486", "#f4c4a8"], strokes: ["#f9d4b8", "#c87878", "#eab09a", "#ffe2c8"], taper: true, n: 60, len: [40, 100], wid: [8, 18], angle: (x, y) => (y > 700 ? -1.1 : y > 440 ? 1.65 : 0.2), shade: limb([[560, 820], [616, 710], [606, 580], [634, 470]], [30, 18, 14, 12]), dark: "#7c2c5a", seed: "neck" });
v.wash(blob([[738, 382], [786, 402], [818, 420], [820, 428], [800, 436], [752, 438], [734, 420]]), { color: ["#c98a62", "#e0a674"], patches: 0.2, pooling: 0.4, seed: "bill" });
v.stroke([curve([[820, 427], [778, 424], [732, 426], [716, 418]])], { color: ink, width: 5, tooth: 0.2, wobble: 1, seed: "bill line" });
v.dabs([[766, 406]], { color: ink, size: 9, squash: 0.45, angle: 0.4, tooth: 0, seed: "nostril" });
v.wash(ellipse(702, 394, 19, 18), { color: "#fff0d8", patches: 0, rough: 0, wobble: 0.5, seed: "eye white" });
v.wash(ellipse(706, 396, 14, 15), { color: "#2a1428", patches: 0, rough: 0, wobble: 0.4, seed: "eye" });
v.wash(blob([[680, 392], [690, 374], [714, 374], [724, 392], [702, 388]]), { color: "#c87878", patches: 0, wobble: 0.6, seed: "lid" });
v.stroke([curve([[682, 391], [702, 386], [724, 392]]), curve([[716, 388], [728, 380], [734, 370]]), curve([[708, 386], [718, 374], [720, 362]]), curve([[699, 385], [704, 372], [704, 360]])], { color: ink, width: 5, tooth: 0.15, seed: "lashes" });
v.stroke([[670, 366, 640, 340], [684, 362, 666, 326], [660, 376, 624, 362], [698, 360, 692, 324], [652, 394, 616, 390]].map(([a, b, c, d]) => curve([[a, b], [(a + c) / 2 - 3, (b + d) / 2 - 6], [c, d]])), { color: "#4e3258", width: 5, tooth: 0.5, taper: 0.7, seed: "tuft" });
drawn(v, bareSkin, ink, { width: 4, breaks: 0.45, slip: 3.5, wobble: 2.5, seed: "neck line", without: ellipse(586, 820, 90, 50) });
// scarf
const tail = (d, w) => limb([[606, 622 + d], [500, 600 + d], [390, 650 + d * 1.6], [270, 600 + d * 2.2], [150, 640 + d * 3], [40, 590 + d * 3.4]], [34, 46, 54, 58, 56, 40].map((q) => q * w), { cap: 0 });
for (const [q, i] of [[tail(26, 0.8), 0], [tail(-4, 1), 1]]) {
  model(v, h, q, { coat: i ? ["#f6b62c", "#ffcb4a", "#e89a1c"] : ["#c8761c", "#dd8c20"], strokes: ["#ffdf7a", "#e0901a", "#ffc93f", "#c8761c"], taper: true, n: 34, len: [70, 170], wid: [8, 18], angle: (x) => Math.sin(x / 62) * 0.32, seed: "scarf" + i });
  drawn(v, q, ink, { width: 4, breaks: 0.55, seed: "scarf line" + i, without: poly([[-20, 500], [74, 500], [74, 800], [-20, 800]]) });
}
v.wash(limb([[596, 640], [630, 622], [664, 612]], [40, 48, 36]), { color: ["#f6b62c", "#ffcb4a", "#e89a1c"], patches: 0.5, pooling: 0.6, seed: "knot" });
v.stroke([curve([[606, 626], [630, 634], [658, 626]]), curve([[612, 648], [634, 644], [660, 634]])], { color: "#b4621a", width: 5, tooth: 0.5, seed: "knot folds" });
v.stroke([[44, 676], [44, 696], [48, 714], [60, 580], [48, 590], [52, 606]].map(([x, y]) => curve([[x + 16, y], [x - 6, y - 4], [x - 30, y + 4]])), { color: "#ffcb4a", width: 6, tooth: 0.6, seed: "fringe" });

// windscreen and wheel, then the wing that is driving
v.wash(poly([[648, 960], [744, 962], [716, 838], [640, 834]]), { color: ["#ffd9b8", "#ffc6b0"], opacity: 0.45, patches: 0, seed: "glass" });
v.wash([limb([[748, 966], [716, 834]], [11, 9]), limb([[716, 836], [642, 832]], [9, 8])], { color: ["#f4ead8", "#cdbfc0"], patches: 0, wobble: 1, seed: "screen frame" });
v.contour(ellipse(690, 910, 20, 56, 0.35), { color: ink, width: 9, vary: 0.4, tooth: 0.2, breaks: 0, slip: 1, wobble: 1, seed: "steering wheel" });
const plume = [[[500, 900], [570, 960], [640, 972], [668, 1000]], [[500, 886], [580, 940], [660, 940], [700, 960]], [[506, 872], [590, 916], [670, 910], [716, 928]], [[512, 858], [600, 890], [680, 882], [722, 896]], [[520, 846], [600, 860], [670, 854], [712, 864]]].map((p) => limb(p, [50, 54, 34, 7])), wing = union([...plume, ellipse(520, 872, 58, 46, 0.3)], { smooth: 1 });
model(v, h, wing, { coat: ["#f7e8e0", "#ead2d4", "#fff6ea"], strokes: ["#ffffff", "#e0c4d0", "#ffe6d6"], taper: true, n: 18, len: [60, 130], wid: [9, 18], angle: 0.3, seed: "wing" });
v.wash(limb([[500, 912], [570, 950], [630, 962]], [22, 20, 4]), { color: "#a05a88", soft: 10, opacity: 0.5, patches: 0, within: wing, seed: "under wing" });
v.stroke([curve([[560, 940], [640, 956], [690, 962]]), curve([[560, 916], [650, 926], [708, 930]]), curve([[570, 890], [660, 896], [716, 898]]), curve([[570, 866], [650, 868], [706, 866]])], { color: "#8a4a7c", width: 4, tooth: 0.5, taper: 0.8, seed: "between feathers" });
drawn(v, wing, ink, { width: 4, breaks: 0.45, slip: 3, wobble: 2.5, seed: "wing line", without: ellipse(490, 870, 60, 70) });

// coachwork
const shell = blob([[128, 1130], [122, 1060], [160, 1004], [250, 980], [400, 976], [520, 978], [640, 972], [748, 960], [900, 972], [1010, 1000], [1072, 1050], [1082, 1130], [1070, 1180, 1], [980, 1192], [440, 1196], [140, 1184, 1]]);
model(v, h, shell, { coat: ["#1f9e98", "#2cb4a8", "#167c80"], strokes: ["#5cccb8", "#14707a", "#36bcae", "#0f5e6c"], taper: true, n: 90, len: [120, 330], wid: [14, 36], angle: (x) => (x > 960 ? 0.5 : x < 200 ? -0.4 : 0.01), lit: blob([[180, 1000], [500, 984], [900, 976], [1000, 1010], [700, 1010], [260, 1020]]), light: "#d8f6dc", shade: blob([[130, 1140], [600, 1140], [1080, 1130], [1070, 1190], [140, 1190]]), dark: "#0c3a56", seed: "shell" });
v.wash(limb([[150, 1078], [480, 1062], [820, 1056], [1070, 1078]], [5, 13, 13, 5]), { color: ["#fff0d8", "#ffd8b0"], patches: 0, dry: 0.25, seed: "trim" });
v.stroke([curve([[500, 984], [494, 1080], [506, 1180]]), curve([[738, 972], [744, 1080], [736, 1184]]), curve([[520, 1016], [560, 1014]])], { color: "#0c3a56", width: 5, tooth: 0.4, seed: "door" });
// reflections of the sky on the bonnet
brush(v, blob([[760, 976], [960, 988], [1040, 1040], [800, 1020]]), ["#ff9a8a", "#ffc3a0"], { seed: "sky on bonnet", n: 9, len: [90, 200], wid: [7, 15], angle: 0.14, jitter: 0.08, dry: 0.5, taper: true, within: shell });
for (const [x, i] of [[320, 0], [900, 1]]) {
  v.wash(ellipse(x, 1186, 116, 108), { color: "#0c2c44", patches: 0, within: blob([[x - 130, 1070], [x + 130, 1070], [x + 130, 1206], [x - 130, 1206]]), seed: "arch" + i });
  v.wash(ellipse(x, 1196, 92, 90), { color: ["#2a1230", "#3c1c3e"], patches: 0.3, pooling: 0.4, seed: "tyre" + i });
  v.wash(ellipse(x, 1196, 56, 55), { color: ["#fff0d8", "#e8cdbc"], patches: 0.3, pooling: 0.4, seed: "hub" + i });
  v.stroke(Array.from({ length: 9 }, (_, k) => { const a = k / 9 * 6.283 + i; return curve([[x + Math.cos(a) * 14, 1196 + Math.sin(a) * 14], [x + Math.cos(a + 0.2) * 52, 1196 + Math.sin(a + 0.2) * 52]]); }), { color: "#b4506a", width: 5, tooth: 0.5, seed: "spin" + i });
  v.wash(ellipse(x, 1196, 15, 15), { color: "#c03a34", patches: 0, seed: "cap" + i });
  h.rub(v, limb([[x - 70, 1140], [x, 1112], [x + 66, 1138]], [10, 16, 10]), "#8a5a80", { seed: "tyre chalk" + i, angle: 0, press: 0.6, film: 0, width: 8 });
}
v.wash([limb([[1040, 1150], [1096, 1146], [1112, 1160]], [18, 22, 16]), limb([[150, 1160], [100, 1158]], [20, 16])], { color: ["#fff0d8", "#d8c0c0"], patches: 0.2, seed: "bumpers" });
v.wash(ellipse(1066, 1050, 28, 34), { color: ["#fff6c8", "#ffe28a"], patches: 0, seed: "headlamp" });
v.wash(blob([[1080, 1030], [1230, 980], [1230, 1200], [1080, 1076]]), { color: "#ffe28a", soft: 26, opacity: 0.5, patches: 0, family: 0, seed: "lamplight" });
drawn(v, shell, ink, { width: 5, breaks: 0.4, slip: 4, wobble: 3.5, seed: "shell line", without: [ellipse(320, 1200, 112, 90), ellipse(900, 1200, 112, 90)] });
// what it leaves behind
h.rub(v, blob([[-20, 1120], [120, 1160], [240, 1230], [230, 1290], [-20, 1300]]), "#ffb88c", { seed: "dust", angle: -0.2, press: 0.65, film: 0.55, width: 15 });
h.sweep(v, curve([[-40, 1210], [160, 1240], [420, 1290], [700, 1300]]), ["#ffd9ae", "#e8806a"], { seed: "dust lines", count: 6, spread: 40, press: 0.6 });
v.dabs([[60, 1090], [30, 1130], [96, 1130], [130, 1100], [20, 1060], [160, 1286], [220, 1306], [80, 1310]], { color: ["#ffd9ae", "#e8806a"], size: [6, 16], tooth: 0.3, seed: "grit" });
s.render();
