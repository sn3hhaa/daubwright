import { blob, brush, createStage, curve, drawn, ellipse, hand, limb, makeRng, model, poly, sliver, union } from "./shared.js";
const W = 1200, H = 1500, s = await createStage({ width: W, height: H, seed: "slow lighthouse", paper: "#e9e6d6" }), h = hand(s);
const ink = "#0b1230", gold = "#ffdc7a", all = poly([[-30, -30], [W + 30, -30], [W + 30, H + 30], [-30, H + 30]]);
h.ground(s, all, ["#1b2a5c", "#24386e", "#141e48", "#2f4a80"], { seed: "storm", angle: -0.5, busy: 0.35, chalk: 0.3 });
brush(s, poly([[-30, -30], [W + 30, -30], [W + 30, 900], [-30, 900]]), ["#3a5288", "#131b42", "#51689a", "#22346a", "#0f1638"], { seed: "clouds", n: 110, len: [160, 420], wid: [22, 70], angle: (x, y) => -0.45 + Math.sin(x / 260 + y / 200) * 0.35, jitter: 0.2, dry: 0.4, taper: true, opacity: 0.85, clip: false });
// tower stands on the shell, leaning a little with the walk
const L = [566, 330], tilt = (x, y) => [x + (1000 - y) * 0.06, y];
// the light, in two directions
s.wash(blob([[L[0] - 20, L[1] - 14, 1], [-80, 60, 1], [-80, 470, 1], [L[0] - 20, L[1] + 20, 1]]), { color: ["#f3c04e", "#ffd77a"], soft: 30, opacity: 0.86, patches: 0, family: 0, mottle: 0.5, seed: "beam left" });
s.wash(blob([[L[0] + 20, L[1] - 12, 1], [1290, 300, 1], [1290, 640, 1], [L[0] + 20, L[1] + 22, 1]]), { color: ["#eeb23f", "#fccb66"], soft: 30, opacity: 0.8, patches: 0, family: 0, mottle: 0.5, seed: "beam right" });
h.rub(s, blob([[L[0] - 60, L[1] - 24], [-20, 110], [-20, 420], [L[0] - 60, L[1] + 18]]), "#fff4c8", { seed: "beam chalk left", angle: 0.12, press: 0.5, film: 0, width: 13 });
h.rub(s, blob([[L[0] + 60, L[1] - 10], [1220, 330], [1220, 590], [L[0] + 60, L[1] + 22]]), "#ffe9a0", { seed: "beam chalk right", angle: 0.19, press: 0.5, film: 0, width: 13 });
s.wash(ellipse(L[0], L[1], 190, 180), { color: "#ffd46a", soft: 80, opacity: 0.75, patches: 0, family: 0, seed: "halo" });

// the sea behind
const sea = blob([[-30, 960, 1], [140, 900], [300, 950], [470, 930], [720, 960], [900, 890], [1060, 950], [W + 30, 900, 1], [W + 30, H + 30, 1], [-30, H + 30, 1]]);
h.ground(s, sea, ["#16505e", "#1f6a70", "#0e3448", "#2f8482"], { seed: "sea", angle: 0.05, busy: 0.75, chalk: 0.5 });
brush(s, sea, ["#0c2c42", "#2a7c7c", "#0a2036", "#4a9c92", "#17545f"], { seed: "swell", n: 120, len: [130, 360], wid: [12, 40], angle: (x) => Math.sin(x / 115) * 0.42, jitter: 0.14, dry: 0.35, taper: true });
// a small boat that needs it
const bx = 150, by = 896;
s.wash(blob([[bx - 58, by - 6, 1], [bx, by + 6], [bx + 62, by - 18, 1], [bx + 40, by + 24], [bx - 36, by + 28]]), { color: ["#8c2f34", "#a83e38"], patches: 0.2, seed: "boat" });
s.wash([poly([[bx - 4, by], [bx - 14, by - 92], [bx - 8, by - 92], [bx + 4, by]]), blob([[bx - 6, by - 84, 1], [bx + 46, by - 24, 1], [bx + 2, by - 14, 1]])], { color: ["#ffe9b8", "#f0cf98"], patches: 0.2, seed: "sail" });
s.wash([limb([[60, 918], [150, 926], [240, 912]], [6, 24, 6])], { color: ["#1f6a70", "#4a9c92"], dry: 0.3, patches: 0, seed: "wave over boat" });

// the snail
const skin = ["#c98a72", "#b8745f", "#dba088"], skinS = ["#eab89a", "#9c5a54", "#d49478", "#7c4450", "#f6cda8"];
const foot = blob([[70, 1262, 1], [180, 1210], [300, 1160], [460, 1130], [640, 1120], [760, 1080], [830, 1000], [880, 920], [936, 878], [996, 880], [1036, 916], [1040, 966], [1012, 1010], [980, 1070], [972, 1140], [990, 1200], [1010, 1250], [960, 1274], [700, 1282], [400, 1284], [200, 1280]]);
const stalk = [limb([[968, 900], [990, 820], [1024, 740]], [40, 24, 20]), limb([[934, 896], [928, 806], [908, 730]], [38, 22, 18])];
model(s, h, stalk[1], { coat: skin, strokes: skinS, taper: true, n: 8, len: [40, 80], wid: [6, 12], angle: 1.5, seed: "stalk far" });
model(s, h, foot, { coat: skin, strokes: skinS, taper: true, n: 90, len: [60, 170], wid: [10, 26], angle: (x, y) => (x > 800 && y < 1150 ? 2.05 : -0.08), lit: blob([[860, 940], [940, 884], [1020, 900], [960, 940], [900, 1010]]), light: "#ffe2a8", shade: blob([[80, 1262], [400, 1210], [760, 1180], [1000, 1240], [960, 1284], [200, 1286]]), dark: "#4a2450", seed: "foot" });
model(s, h, stalk[0], { coat: skin, strokes: skinS, taper: true, n: 8, len: [40, 80], wid: [6, 13], angle: 1.9, seed: "stalk near" });
s.wash([ellipse(1028, 730, 21, 21), ellipse(906, 720, 19, 19)], { color: ["#2a1838"], patches: 0, rough: 0.05, wobble: 0.6, seed: "eyes" });
s.dabs([[1021, 723], [900, 714]], { color: "#fff0c0", size: 8, tooth: 0, seed: "eye light" });
s.wash([limb([[1022, 966], [1064, 984], [1080, 1008]], [22, 14, 9]), limb([[1000, 984], [1034, 1010], [1040, 1034]], [20, 13, 8])], { color: skin, patches: 0, seed: "feelers" });
s.stroke(curve([[1030, 948], [1008, 960], [986, 954]]), { color: "#5a2a48", width: 6, tooth: 0.3, seed: "mouth" });
s.stroke(Array.from({ length: 16 }, (_, i) => curve([[180 + i * 50, 1276], [190 + i * 50, 1250 - (i % 3) * 6], [206 + i * 50, 1238 - (i % 3) * 10]])), { color: "#7c4450", width: 6, tooth: 0.7, taper: 0.8, seed: "frill" });
drawn(s, foot, ink, { width: 5, breaks: 0.45, seed: "foot line" }); drawn(s, stalk[0], ink, { width: 4, breaks: 0.45, slip: 3, seed: "stalk line", without: ellipse(968, 900, 40, 40) });

// the tower
const tower = blob([[...tilt(452, 860), 1], [...tilt(466, 640)], [...tilt(484, 440), 1], [...tilt(568, 440), 1], [...tilt(590, 640)], [...tilt(610, 860), 1]]);
model(s, h, tower, { coat: ["#f4ead6", "#e2d4c8", "#fff6e4"], strokes: ["#ffffff", "#cfc2cc", "#fff0d0", "#b8b2c8"], taper: true, n: 40, len: [70, 170], wid: [12, 26], angle: -1.5, seed: "tower" });
[[790, 860], [640, 706], [510, 566]].forEach(([a, b], i) => { const band = poly([tilt(400, b), tilt(660, b - 12), tilt(660, a - 12), tilt(400, a)]); s.wash(band, { color: ["#d6402f", "#b82f34", "#ea5a3c"], patches: 0.6, pooling: 0.6, mottle: 1, family: 0.1, within: tower, seed: "band" + i }); brush(s, band, ["#f4744c", "#a02838"], { seed: "band strokes" + i, n: 9, len: [40, 80], wid: [8, 18], angle: 0, jitter: 0.1, dry: 0.45, taper: true, within: tower }); });
h.rub(s, blob([tilt(448, 860), tilt(462, 640), tilt(482, 440), tilt(506, 440), tilt(500, 860)]), "#2c2a5c", { seed: "tower shade", angle: -1.3, press: 0.6, film: 0.55, width: 13, within: tower });
s.wash([[540, 606], [522, 744]].map(([x, y]) => { const [a, b] = tilt(x, y); return blob([[a - 13, b + 24, 1], [a - 13, b - 8], [a, b - 22], [a + 13, b - 8], [a + 13, b + 24, 1]]); }), { color: [gold, "#ffc44a"], patches: 0, seed: "windows" });
drawn(s, tower, ink, { width: 4.5, breaks: 0.45, slip: 4, seed: "tower line" });
const g = (x, y) => tilt(x, y);
s.wash([poly([g(462, 420), g(592, 414), g(598, 440), g(458, 446)])], { color: ["#2a2f5a", "#3a4272"], patches: 0.3, seed: "gallery" });
s.wash(poly([g(492, 300), g(560, 298), g(564, 416), g(488, 420)]), { color: ["#fff6c0", "#ffe684"], patches: 0.2, family: 0, pooling: 0.4, seed: "lamp room" });
h.rub(s, ellipse(L[0], L[1] + 28, 34, 44), "#ffffff", { seed: "lamp", angle: 0.2, press: 0.85, film: 0.7, width: 9 });
s.stroke([curve([g(492, 300), g(488, 418)]), curve([g(526, 298), g(526, 418)]), curve([g(560, 298), g(564, 416)]), curve([g(452, 384), g(526, 378), g(604, 380)]), curve([g(456, 384), g(460, 420)]), curve([g(600, 380), g(596, 416)])], { color: ink, width: 5, tooth: 0.25, wobble: 1.5, seed: "rails" });
s.wash([blob([[...g(474, 304), 1], [...g(494, 262)], [...g(526, 238)], [...g(558, 262)], [...g(578, 302), 1]]), limb([g(526, 244), g(526, 206)], [9, 5]), ellipse(...g(526, 202), 9, 9)], { color: ["#d6402f", "#b82f34"], patches: 0.4, pooling: 0.5, seed: "dome" });

// the shell, in the turns of a spiral
const cx = 500, cy = 1000, shell = blob([[288, 1130], [270, 1010], [310, 880], [410, 800], [540, 782], [660, 830], [728, 930], [738, 1050], [690, 1140], [560, 1172], [400, 1168]]);
const turn = (t) => { const R = 262 * Math.exp(-0.14 * t); return [cx + 6 + Math.cos(t + 0.9) * R, cy - 8 + Math.sin(t + 0.9) * R * 0.86]; };
model(s, h, shell, { coat: ["#b8602f", "#d07a38", "#984628"], strokes: ["#e89a4c", "#8a3c2c", "#f6bd6c", "#c46a34"], taper: true, n: 110, len: [70, 170], wid: [14, 34], angle: (x, y) => Math.atan2(y - cy, x - cx) + 1.45, seed: "shell" });
const spiral = curve(Array.from({ length: 90 }, (_, i) => turn(i * 0.16)));
s.wash(limb(Array.from({ length: 46 }, (_, i) => turn(i * 0.32 + 0.1)).map(([x, y]) => [x + 5, y + 7]), Array.from({ length: 46 }, (_, i) => 38 * Math.exp(-0.045 * i))), { color: ["#5a2434", "#74302f"], patches: 0, dry: 0.25, opacity: 0.8, within: shell, seed: "groove" });
s.stroke(spiral, { color: "#ffdc98", width: 9, tooth: 0.75, wobble: 3, within: shell, seed: "ridge" });
s.stroke(Array.from({ length: 40 }, (_, i) => { const t = -0.4 + i * 0.27, a = turn(t), b = turn(t + 6.283), k = 0.16, m = (p, q, u) => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]; return curve([m(a, b, k), m(turn(t + 0.12), turn(t + 6.4), 0.5), m(a, b, 0.86)]); }), { color: "#7c3230", width: 6, tooth: 0.8, taper: 0.7, within: shell, seed: "growth lines" });
h.rub(s, blob([[400, 810], [540, 790], [660, 840], [710, 920], [620, 880], [480, 850]]), "#ffe0a0", { seed: "lamplight on shell", angle: 0.4, press: 0.65, film: 0.2, width: 13, within: shell });
h.rub(s, blob([[280, 1000], [330, 1120], [560, 1170], [700, 1130], [560, 1130], [400, 1090]]), "#3a1840", { seed: "shell dark", angle: 0.4, press: 0.6, film: 0.5, width: 14, within: shell });
drawn(s, shell, ink, { width: 5.5, breaks: 0.35, seed: "shell line" });
// how the tower is held on: rope
s.stroke([curve([[452, 846], [540, 872], [648, 846]]), curve([[446, 822], [540, 850], [652, 822]])], { color: "#f0d8a8", width: 12, tooth: 0.55, taper: 0.2, seed: "rope" });

// water at its feet
const front = blob([[-30, 1290, 1], [110, 1250], [240, 1290], [420, 1262], [600, 1296], [800, 1258], [960, 1290], [1100, 1240], [W + 30, 1270, 1], [W + 30, H + 30, 1], [-30, H + 30, 1]]);
h.ground(s, front, ["#1a5a66", "#267a7a", "#103c50", "#3a948c"], { seed: "front water", angle: 0.03, busy: 0.75, chalk: 0.5 });
brush(s, front, ["#0c2c42", "#4aa498", "#0a2036", "#8ccab4", "#17545f"], { seed: "front swell", n: 70, len: [140, 380], wid: [10, 34], angle: (x) => Math.sin(x / 100) * 0.3, jitter: 0.1, dry: 0.35, taper: true });
const f = makeRng("gold on water"); s.wash(Array.from({ length: 22 }, () => sliver(560 + (f() + f() - 1) * 330, 1320 + f() * 160, f.range(50, 150), f.range(6, 14), f)), { color: [gold, "#f6a84a"], patches: 0, dry: 0.35, rough: 0.6, seed: "gold" });
h.loose(s, [curve([[-10, 1284], [110, 1246], [240, 1286], [420, 1258], [600, 1292]]), curve([[600, 1290], [800, 1254], [960, 1286], [1100, 1236], [1210, 1262]]), curve([[60, 1390], [240, 1360], [420, 1394]]), curve([[760, 1420], [940, 1386], [1130, 1420]])], "#eef8e6", { seed: "foam", width: 14, press: 0.8 });
s.stroke([curve([[940, 1282], [1010, 1262], [1050, 1220], [1064, 1180]]), curve([[960, 1290], [1050, 1268], [1096, 1226]]), curve([[980, 1296], [1080, 1284], [1150, 1250]]), curve([[990, 1262], [1026, 1230], [1030, 1196]])], { color: "#f4fbee", width: 12, tooth: 0.85, taper: 0.6, seed: "bow wave" });
s.dabs([[1070, 1150], [1110, 1180], [1130, 1130], [1090, 1100], [1150, 1200], [60, 1220], [100, 1190], [30, 1180], [140, 1210], [1050, 1120]], { color: "#f4fbee", size: [7, 17], tooth: 0.35, seed: "spray" });
// rain, in front of everything but thin
const q = makeRng("rain"), drop = (n, l) => Array.from({ length: n }, () => { const x = q() * 1300 - 20, y = q() * 1240 - 40, k = l * (0.6 + q()); return curve([[x, y], [x - k * 0.17, y + k * 0.5], [x - k * 0.36, y + k]]); });
s.stroke(drop(80, 80), { color: "#9db4d8", width: 3.4, tooth: 0.7, pressure: 0.6, seed: "rain far" });
s.stroke(drop(34, 150), { color: "#e6ecf4", width: 5, tooth: 0.8, pressure: 0.6, without: ellipse(1000, 740, 80, 60), seed: "rain near" });
s.render();
