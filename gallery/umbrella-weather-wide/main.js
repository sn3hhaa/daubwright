import { bend, blob, brush, createStage, curve, drawn, ellipse, hand, limb, makeRng, model, poly, sliver, union } from "./shared.js";
const W = 1920, H = 820, s = await createStage({ width: W, height: H, seed: "umbrella weather, wide", paper: "#f7ead2" }), h = hand(s), bare = h.bare({ amount: 1, seed: "torn wide" });
const cream = "#fdeccb", ink = "#101c2c", HZ = 610, r = makeRng("wide waves");

// a sky on fire, laid wet, with the brush still in it
h.ground(s, poly([[-30, -30], [W + 30, -30], [W + 30, HZ + 20], [-30, HZ + 20]]), ["#ea4f32", "#f2683c", "#d93a34", "#f58a4c"], { seed: "sky", angle: -0.2, busy: 0.3, chalk: 0.3, without: bare });
s.wash(ellipse(905, 510, 620, 330), { color: ["#ff9a4a", "#ffb45e"], soft: 110, opacity: 0.75, patches: 0, mottle: 1, seed: "heat" });
brush(s, blob([[-20, 420], [500, 330], [1000, 380], [1940, 260], [1940, 470], [1200, 520], [500, 500], [-20, 560]]), ["#ffb070", "#f77a4a", "#ff9c86", "#e2503e"], { seed: "cloud bars", n: 60, len: [180, 460], wid: [10, 34], angle: -0.05, jitter: 0.07, dry: 0.45, opacity: 0.7, taper: true });
h.sweep(s, curve([[40, 250], [320, 170], [560, 150]]), ["#ffc890", "#ff9270"], { seed: "high cloud", count: 5, spread: 80, press: 0.6 });
h.sweep(s, curve([[1360, 210], [1600, 120], [1900, 80]]), ["#ffc890", "#ff9270"], { seed: "high cloud right", count: 6, spread: 80, press: 0.6 });
const sun = ellipse(905, 528, 178, 172);
h.rub(s, ellipse(905, 528, 240, 226), "#ffdf96", { seed: "blaze", angle: -0.4, press: 0.6, width: 15, film: 0.4 });
s.wash(sun, { color: ["#ffe7b4", "#fff3d6", "#ffd592"], patches: 0.35, family: 0, pooling: 0.8, mottle: 1, wobble: 5, rough: 0.7, angle: -0.35, seed: "sun" });
h.rub(s, blob([[770, 460], [860, 390], [970, 390], [1040, 450], [930, 490], [820, 540]]), "#fffaf0", { seed: "sun light", angle: -0.4, press: 0.7, width: 13, within: sun });

// sea in thick strokes
const sea = blob([[-30, HZ, 1], [500, HZ + 4], [1200, HZ - 2], [W + 30, HZ + 3, 1], [W + 30, H + 30, 1], [-30, H + 30, 1]]);
h.ground(s, sea, ["#0f5964", "#17707a", "#0b3f52", "#2a8a8a"], { seed: "sea", angle: 0.02, busy: 0.75, chalk: 0.5, without: bare });
brush(s, sea, ["#0b3346", "#14636e", "#0a2a3c", "#2f9190"], { seed: "swell", n: 120, len: [130, 400], wid: [7, 24], taper: true, angle: 0, jitter: 0.06, bow: 0.05, dry: 0.3, without: bare });
const path = []; for (let i = 0; i < 40; i++) { const t = r() ** 1.1, y = HZ + 8 + t * 200; path.push(sliver(905 + (r() + r() - 1) * (190 - t * 40), y, r.range(50, 120) * (0.6 + t), r.range(4, 9) * (0.6 + t * 1.6), r)); }
s.wash(path.slice(0, 22), { color: ["#ff8a50", "#ffb068"], patches: 0, dry: 0.3, rough: 0.5, seed: "sun on water low" });
s.wash(path.slice(22), { color: [cream, "#ffd592"], patches: 0, dry: 0.2, rough: 0.5, seed: "sun on water" });
h.rub(s, blob([[790, 650], [1020, 650], [1000, 740], [960, 810], [850, 810], [820, 740]]), "#ffd9a0", { seed: "glitter two", angle: 0, press: 0.6, film: 0.05, width: 9 });

// the leap
const spine = curve([[508, 520], [545, 405], [672, 312], [880, 262], [1100, 280], [1262, 362], [1345, 490]]), along = bend(spine, 1000), k = 0.88, at = (p) => along(p.map(([x, y, c]) => (c ? [x, y * k, c] : [x, y * k]))), L = (...p) => blob(at(p));
const run = (list, wid) => list.map(([a, b, y0, y1, k = 1]) => limb(at([[a, y0], [(a + b) / 2, (y0 + y1) / 2 - 6], [b, y1]]), [wid * 0.5 * k, wid * k, wid * 0.4 * k]));
const body = L([30, -13], [110, -24], [220, -46], [360, -80], [500, -108], [640, -119], [760, -113], [860, -97], [935, -70], [982, -36], [1000, 0], [994, 26], [962, 50], [900, 78], [800, 103], [680, 115], [520, 110], [360, 86], [220, 50], [110, 24], [30, 13]);
const fin = L([660, -100, 1], [590, -165], [520, -232], [482, -262, 1], [494, -200], [500, -150], [482, -96, 1]);
const fluke = L([80, -17], [44, -36], [16, -92], [-34, -156, 1], [-40, -96], [-22, -40], [-8, -3, 1], [-26, 44], [-56, 96], [-62, 146, 1], [2, 92], [40, 38], [80, 17]);
const dark = ["#13233a", "#0d1a2a", "#1c3148"];
const angle = (x) => (x < 600 ? -1 : x < 780 ? -0.4 : x < 1120 ? 0.05 : x < 1270 ? 0.5 : 1.05);
for (const [q, id] of [[fluke, "fluke"], [fin, "fin"]]) model(s, h, q, { coat: dark, strokes: ["#1c3a50", "#0d1a2a", "#245468"], n: 12, len: [60, 130], wid: [14, 28], angle: id === "fin" ? -2.35 : 0.3, seed: id });
model(s, h, body, { coat: dark, strokes: ["#172c44", "#0d1828", "#1f4358", "#11263a"], n: 70, len: [110, 230], wid: [20, 44], angle, seed: "body" });
s.wash(run([[240, 420, -36, -62], [330, 520, -58, -86], [560, 760, -92, -96], [700, 880, -98, -72], [820, 950, -84, -46], [440, 600, -72, -84]], 20), { color: ["#2f7f8c", "#4aa0a2", "#27667a"], patches: 0, dry: 0.5, rough: 0.6, within: body, seed: "wet back" });
s.wash(run([[600, 800, -108, -106], [780, 930, -102, -62], [300, 460, -70, -98]], 9), { color: ["#ffb27a", "#ff8f62"], patches: 0, dry: 0.4, within: body, seed: "sky on the back" });
s.wash(limb(at([[640, -112], [575, -168], [506, -232]]), [8, 15, 4]), { color: ["#ff9c6c"], dry: 0.35, patches: 0, within: fin, seed: "sky on the fin" });
const belly = L([996, 20, 1], [950, 32], [890, 40], [840, 52], [800, 74], [760, 84], [690, 82], [600, 72], [520, 48], [440, 4], [360, -14, 1], [392, 24], [372, 50], [300, 62], [200, 46, 1], [360, 90], [520, 116], [680, 120], [800, 108], [900, 82], [962, 54], [996, 30]);
s.wash(belly, { color: ["#fff0d6", "#f8dcc0", "#fff8ea"], patches: 0.4, pooling: 0.5, mottle: 1, rough: 0.5, wobble: 2.5, within: body, seed: "belly" });
s.wash(run([[260, 420, 66, 92], [400, 600, 96, 112], [580, 780, 114, 112], [780, 960, 106, 54]], 22), { color: ["#ffb07a", "#f59a86"], patches: 0, dry: 0.4, within: belly, seed: "warm under" });
s.wash(run([[380, 480, 0, 26], [520, 660, 66, 80], [820, 940, 66, 44]], 13), { color: ["#b9c3cc", "#d8cdc8"], patches: 0, dry: 0.4, within: belly, seed: "cool upper" });
s.wash(L([900, -40, 1], [870, -56], [820, -60], [776, -46], [764, -30], [800, -22], [860, -24]), { color: ["#fff4de", "#f3dcc8"], pooling: 0.5, patches: 0.3, rough: 0.4, seed: "eye patch" });
s.wash(ellipse(...at([[922, -8]])[0], 8, 6, 0.9), { color: "#2c5a6a", patches: 0, seed: "eye" });
s.wash(L([560, -104, 1], [500, -74], [420, -50], [350, -48, 1], [400, -76], [470, -96]), { color: ["#7f9ca4", "#5d8590"], dry: 0.45, patches: 0, rough: 0.6, within: body, seed: "saddle" });
const pec = L([800, 62], [770, 110], [716, 176], [660, 210], [634, 196], [650, 140], [690, 84], [730, 50]);
model(s, h, pec, { coat: dark, strokes: ["#1c3a50", "#0d1a2a", "#2f7f8c"], n: 12, len: [60, 120], wid: [12, 24], angle: -0.5, seed: "flipper" });
h.rub(s, L([420, -90], [560, -112], [760, -108], [900, -80], [900, -50], [740, -78], [560, -82], [430, -60]), "#8fc4c0", { seed: "chalk on wet skin", angle: 0.25, press: 0.62, film: 0.04, width: 11, within: body });
drawn(s, union([body, fin, fluke]), "#ffd9a8", { width: 5.5, breaks: 0.55, tooth: 0.85, slip: 7, wobble: 5, seed: "lit edge" });
drawn(s, pec, "#ffd9a8", { width: 4, breaks: 0.6, tooth: 0.85, seed: "flipper edge" });

const p = s.view({ scale: 0.8, ox: 205, oy: 1060, x: 306, y: -432 });
// water coming off it
const jets = [[-40, -40, -170, -70], [-34, -80, -120, -170], [-10, -100, -60, -210], [10, -110, 6, -250], [40, -110, 70, -220], [70, -80, 140, -190], [90, -50, 210, -110], [60, -60, 176, -40], [-60, -30, -200, -20], [24, -90, 40, -160], [-20, -60, -90, -110]];
p.wash(jets.map(([mx, my, x, y]) => limb([[205 + mx * 0.4, 1060], [205 + mx, 1030 + my], [205 + x, 1040 + y]], [30, 17, 3])), { color: [cream, "#ffd9b8", "#cfe4dc"], patches: 0, dry: 0.45, rough: 0.7, wobble: 4, seed: "jets" });
p.stroke(jets.flatMap(([mx, my, x, y], i) => [curve([[205 + mx * 0.7, 1040], [215 + mx, 1010 + my], [205 + x * 1.12, 1026 + y * 1.1]]), curve([[195 + mx * 0.5, 1040], [190 + mx, 1020 + my], [190 + x * 0.94, 1040 + y * 0.86]])]), { color: "#fffaf0", width: 9, tooth: 0.95, pressure: 0.7, taper: 0.6, wobble: 4, seed: "spray chalk" });
h.rub(p, blob([[0, 1062], [80, 1010], [200, 984], [320, 1008], [420, 1062], [300, 1096], [120, 1094]]), "#fffaf0", { seed: "foam", angle: -0.1, press: 0.85, film: 0.6, width: 13 });
p.wash([limb([[-10, 1072], [120, 1090], [260, 1088], [440, 1068]], [4, 18, 20, 3]), limb([[60, 1106], [200, 1118], [360, 1102]], [3, 11, 3])], { color: [cream, "#cfe4dc"], patches: 0, dry: 0.4, rough: 0.7, seed: "ring" });
p.dabs([[60, 860], [40, 930], [112, 830], [306, 850], [336, 896], [364, 850], [292, 806], [92, 780], [396, 948], [22, 990], [150, 800], [270, 760], [424, 900], [330, 790], [70, 740], [380, 1000], [10, 900]], { color: [cream, "#ffffff"], size: [7, 18], squash: 0.75, tooth: 0.3, seed: "drops" });

// somebody small, prepared for this
const q = s.view({ scale: 0.8, ox: 610, oy: 1052, x: 295, y: -420 });
const bx = 610, by = 1052, line = "#141c30";
h.rub(q, blob([[bx - 150, by + 30], [bx + 150, by + 26], [bx + 120, by + 74], [bx - 110, by + 78]]), "#082334", { seed: "under the boat", angle: 0, press: 0.8, film: 0.6 });
h.subject(q, blob([[bx - 150, by - 22, 1], [bx - 60, by - 4], [bx + 60, by - 4], [bx + 156, by - 26, 1], [bx + 112, by + 28], [bx + 60, by + 42, 1], [bx - 70, by + 42, 1], [bx - 118, by + 26]]), { color: ["#7e2a2c", "#96352e", "#5f2230"], line, light: "#ff9a62", angle: 0, free: 0.5, seed: "boat" });
h.thing(q, [blob([[bx - 44, by + 2, 1], [bx - 40, by - 44], [bx - 30, by - 76], [bx - 8, by - 86], [bx + 10, by - 72], [bx + 16, by - 40], [bx + 48, by - 20], [bx + 50, by + 2, 1]]), limb([[bx - 4, by - 68], [bx + 24, by - 54], [bx + 33, by - 88]], [16, 12, 9])], ["#22305a", "#2f4272", "#1a2444"], { seed: "coat", light: "#8b86b8" });
q.wash([limb([[bx - 9, by - 80], [bx - 6, by - 98]], [13, 13]), ellipse(bx - 5, by - 108, 14, 17, 0.1), ellipse(bx + 34, by - 92, 6, 7)], { color: "#a35c3c", patches: 0, seed: "face" });
q.wash([blob([[bx - 20, by - 102], [bx - 23, by - 122], [bx - 6, by - 131], [bx + 9, by - 121], [bx + 1, by - 114], [bx - 9, by - 112], [bx - 13, by - 98]]), ellipse(bx - 23, by - 121, 9, 9)], { color: "#1a1428", patches: 0, seed: "hair" });
q.stroke(curve([[bx + 34, by - 84], [bx + 22, by - 205]]), { color: line, width: 5, tooth: 0.1, wobble: 0.6, taper: 0, seed: "stick" });
const U = blob([[bx - 88, by - 140, 1], [bx - 60, by - 190], [bx + 18, by - 220], [bx + 92, by - 180], [bx + 120, by - 122, 1], [bx + 84, by - 138], [bx + 66, by - 126, 1], [bx + 30, by - 144], [bx + 12, by - 132, 1], [bx - 22, by - 148], [bx - 40, by - 136, 1], [bx - 66, by - 148]]);
h.subject(q, U, { color: ["#1f8a88", "#2ba39a", "#14646e"], line, light: "#a6ded0", angle: 1.1, free: 0.5, seed: "umbrella", inner: [curve([[bx + 18, by - 219], [bx - 20, by - 180], [bx - 40, by - 136]]), curve([[bx + 18, by - 219], [bx + 22, by - 176], [bx + 12, by - 132]]), curve([[bx + 18, by - 219], [bx + 56, by - 176], [bx + 66, by - 126]])] });
const dx = bx - 92, dy = by - 6;
h.thing(q, [union([blob([[dx - 20, dy + 8, 1], [dx - 22, dy - 14], [dx - 10, dy - 36], [dx + 6, dy - 40], [dx + 14, dy - 20], [dx + 18, dy + 8, 1]]), blob([[dx + 8, dy - 34], [dx + 6, dy - 54], [dx - 2, dy - 68, 1], [dx - 10, dy - 58], [dx - 28, dy - 50], [dx - 29, dy - 43], [dx - 10, dy - 36]])], { smooth: 1 })], ["#4a2a26", "#5c352c"], { seed: "dog", light: false });
h.loose(s, [curve([[60, 720], [300, 706], [520, 724]]), curve([[1180, 690], [1420, 680], [1660, 696]]), curve([[1480, 770], [1660, 762], [1860, 776]])], "#8fd0c4", { seed: "crests", width: 8, press: 0.6 });
s.render();
