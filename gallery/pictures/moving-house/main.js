import { bend, blob, bounds, brush, createStage, curve, drawn, ellipse, hand, limb, makeRng, mix, model, place, poly, sliver, tint, union } from "./shared.js";
const W = 1200, H = 1500, s = await createStage({ width: W, height: H, seed: "moving house", paper: "#f6e8d2" }), h = hand(s), bare = h.bare({ amount: 1, seed: "torn" });
const wash = (q, color, seed, o = {}) => s.wash(q, { color, patches: 0.3, family: 0.06, pooling: 0.5, mottle: 0.8, rough: 0.5, wobble: 3, seed, ...o });
const soft = (q, color, blur, opacity, seed, o = {}) => s.wash(q, { color, soft: blur, opacity, patches: 0, family: 0, mottle: 0.6, seed, ...o });

// Dawn, from high up. Blue still overhead, fire along the edge.
const HZ = 850, SX = 960;
const sky = poly([[-30, -30], [W + 30, -30], [W + 30, HZ + 20], [-30, HZ + 20]]);
h.ground(s, sky, ["#1f5f86", "#2a7494", "#184a74", "#4a93a4"], { seed: "sky", angle: -0.3, busy: 0.3, chalk: 0.4, without: bare });
brush(s, poly([[-30, -30], [W + 30, -30], [W + 30, 460], [-30, 560]]), ["#17507c", "#2f86a0", "#123f6a", "#4a9ca8"], { seed: "high air", n: 60, len: [200, 460], wid: [26, 64], angle: -0.32, jitter: 0.1, dry: 0.4, opacity: 0.8, without: bare });
soft(blob([[-60, 600], [400, 540], [900, 440], [1260, 380], [1260, 900], [-60, 900]]), ["#f0685a", "#f58a5c"], 70, 0.95, "rose", { within: sky });
brush(s, blob([[-30, 560], [500, 500], [1230, 330], [1230, HZ + 10], [-30, HZ + 10]]), ["#f2664e", "#ff9560", "#e24a58", "#ffb468", "#d8527a"], { seed: "dawn", n: 90, len: [200, 460], wid: [20, 56], angle: -0.13, jitter: 0.08, dry: 0.35, opacity: 0.85, taper: true });
soft(ellipse(SX, HZ - 10, 420, 230), ["#ffc45e", "#ffd98a"], 70, 0.95, "blaze", { within: sky });
brush(s, ellipse(SX, HZ - 40, 430, 170), ["#ffd070", "#ffb04a", "#ffe6a0"], { seed: "blaze strokes", n: 34, len: [160, 360], wid: [14, 36], angle: -0.05, jitter: 0.06, dry: 0.45, taper: true, within: sky });
const sun = ellipse(SX, HZ - 26, 118, 116); wash([sun], ["#fff3cc", "#ffe9ae", "#fffaf0"], "sun", { within: sky }); h.rub(s, ellipse(SX - 20, HZ - 70, 70, 40), "#fffdf4", { seed: "sun chalk", angle: -0.4, press: 0.7, within: sun });
h.sweep(s, curve([[20, 610], [360, 560], [800, 470], [1190, 370]]), ["#ffc890", "#ff9a86"], { seed: "cloud chalk", count: 8, spread: 80, press: 0.6 });
// Far hills
const far = blob([[-30, 800, 1], [90, 760], [220, 786], [350, 742], [500, 790], [640, 772], [760, 812], [900, HZ - 6], [1010, HZ - 4], [1100, 806], [1230, 770, 1], [1230, HZ + 26, 1], [-30, HZ + 26, 1]]);
wash([far], ["#6a4a7c", "#7e5488", "#4f4474"], "far hills"); brush(s, far, ["#9a5c86", "#4f4474", "#c06a7c", "#5c5088"], { seed: "hill strokes", n: 40, len: [80, 220], wid: [10, 26], angle: 0.1, jitter: 0.3, dry: 0.4 });

// The flooded fields, each one holding a piece of the sky.
const fields = poly([[-30, HZ], [W + 30, HZ], [W + 30, H + 30], [-30, H + 30]]);
h.ground(s, fields, ["#2a7f94", "#3b98a0", "#1d6384", "#6ab4a8"], { seed: "water", angle: 0, busy: 0.6, chalk: 0.4, without: bare });
brush(s, fields, ["#1f6c8a", "#4fa8a8", "#185478", "#7cc0b0", "#e07a6a"], { seed: "water strokes", n: 110, len: [160, 420], wid: [12, 36], angle: 0, jitter: 0.04, dry: 0.35, taper: true, without: bare });
const r = makeRng("fields");
brush(s, blob([[SX - 160, HZ], [SX + 160, HZ], [SX + 210, 1100], [SX + 160, H + 20], [SX - 420, H + 20], [SX - 260, 1120]]), ["#ffb45c", "#ff8f58", "#ffd98a", "#f2664e"], { seed: "fire in the water", n: 80, len: [90, 300], wid: [9, 28], angle: 0, jitter: 0.04, dry: 0.35, taper: true });
const glint = Array.from({ length: 46 }, (_, i) => { const t = i / 46; return sliver(SX - t * 90 + (r() + r() - 1) * (90 + t * 190), HZ + 14 + t * 620, r.range(60, 130) * (0.6 + t), r.range(5, 9) * (0.8 + t * 1.6), r); });
s.wash(glint, { color: ["#fff0c0", "#ffe29a", "#fffaf0"], patches: 0, dry: 0.25, rough: 0.5, seed: "glints" });
// Banks: thin far off, thick and grassy near.
const bank = (y, amp, ph, w) => curve(Array.from({ length: 9 }, (_, i) => [-40 + i * 160, y + Math.sin(i * 0.95 + ph) * amp + Math.sin(i * 2.1 + ph * 2) * amp * 0.35]));
const banks = [[880, 5, 0.3, 7], [916, 9, 1.4, 10], [966, 14, 2.6, 14], [1034, 20, 0.6, 20], [1126, 27, 3.9, 27], [1246, 34, 1.9, 36], [1400, 38, 5.2, 50]];
const bl = banks.map(([y, a, p, w]) => bank(y, a, p, w)), solid = bl.map((l, i) => (() => { const q = l.pts.filter((_, k) => k % 6 === 0); return limb(q, q.map((_, k) => banks[i][3] * (1 + 0.24 * Math.sin(k * 1.7 + i)))); })());
const yAt = (i, x) => bl[i].pts.reduce((m, p) => (Math.abs(p[0] - x) < Math.abs(m[0] - x) ? p : m))[1];
const cross = [[0, 300, 260], [0, 700, 720], [1, 130, 60], [1, 520, 500], [2, 340, 260], [2, 760, 790], [3, 110, 10], [3, 600, 560], [4, 330, 210], [4, 900, 960], [5, 700, 690], [5, 1110, 1190]].map(([i, a, b]) => limb([[a, yAt(i, a)], [(a + b) / 2 + 8, (yAt(i, a) + yAt(i + 1, b)) / 2], [b, yAt(i + 1, b)]], [banks[i][3] * 0.8, banks[i][3] * 0.9, banks[i][3]]));
wash([...solid, ...cross], ["#173f3e", "#1f5240", "#10323a"], "banks", { patches: 0.2 });
solid.forEach((q, i) => { brush(s, q, ["#2f7a4c", "#163a3a", "#6a9a4a", "#235c48"], { seed: "grass" + i, n: 30 + i * 7, len: [30 + i * 9, 80 + i * 18], wid: [4 + i, 8 + i * 2], angle: 0, jitter: 0.3, dry: 0.35 }); });
h.loose(s, bl.map((l, i) => ({ closed: false, pts: l.pts.map(([x, y]) => [x, y - banks[i][3] * 0.42]) })), "#ffc07a", { seed: "lit banks", width: 6, press: 0.6 });
const tuft = []; for (let i = 4; i < 7; i++) for (let k = 0; k < 34; k++) { const x = r.range(-10, 1210), y = yAt(i, x) - banks[i][3] * 0.3, l = r.range(12, 24) * (i - 2.6) * 0.8; for (const a of [-0.35, 0, 0.3]) tuft.push(curve([[x, y + 4], [x + a * l * 0.4, y - l * 0.6], [x + a * l, y - l]])); }
s.stroke(tuft, { color: ["#2f7a4c", "#8ab04c", "#1c4f40"], width: 5, tooth: 0.4, taper: 0.7, seed: "tufts" });
// rice, just planted
const rice = []; for (const [i, x0, x1, n, rows] of [[4, 10, 860, 15, 2], [5, 740, 1090, 7, 3], [5, 20, 650, 12, 3]]) for (let q = 1; q <= rows; q++) for (let k = 0; k < n; k++) { const x = x0 + (x1 - x0) * (k + 0.5) / n + r.range(-7, 7), t = q / (rows + 1), y = yAt(i, x) * (1 - t) + yAt(i + 1, x) * t, l = 15 + (i - 4) * 9; for (const a of [-0.5, -0.05, 0.45]) rice.push(curve([[x, y], [x + a * l * 0.5, y - l * 0.7], [x + a * l, y - l]])); }
s.stroke(rice, { color: ["#1d5a40", "#4a8a3e", "#12403c"], width: 4.6, tooth: 0.25, taper: 0.7, seed: "rice" });
// Somebody at work already, waving back.
const fx = 1010, fy = 1336; s.wash([ellipse(fx + 4, fy + 46, 60, 9)], { color: "#143a4c", patches: 0, dry: 0.3, seed: "farmer shade" });
wash([limb([[fx - 9, fy], [fx - 10, fy + 46]], [15, 12]), limb([[fx + 9, fy], [fx + 11, fy + 46]], [15, 12])], ["#22305a", "#1a2444"], "farmer legs"); wash([blob([[fx - 20, fy + 8, 1], [fx - 19, fy - 36], [fx, fy - 50], [fx + 19, fy - 36], [fx + 20, fy + 8, 1]]), limb([[fx - 14, fy - 36], [fx - 40, fy - 62], [fx - 44, fy - 98]], [13, 11, 9]), limb([[fx + 14, fy - 36], [fx + 28, fy - 14], [fx + 20, fy + 4]], [13, 11, 9])], ["#c8363c", "#e04a40"], "farmer"); s.wash([ellipse(fx - 45, fy - 104, 7, 8), ellipse(fx, fy - 60, 13, 15)], { color: "#a35c3c", patches: 0, seed: "farmer skin" }); wash([blob([[fx - 36, fy - 60, 1], [fx - 14, fy - 78], [fx - 3, fy - 92, 1], [fx + 14, fy - 76], [fx + 34, fy - 56, 1], [fx, fy - 62]])], ["#f2c45c", "#ffe09a"], "farmer hat"); 

// What the water sees of all this.
brush(s, blob([[330, 1326], [560, 1290], [800, 1330], [760, 1372], [560, 1384], [360, 1366]]), ["#1a3a5c", "#23506e", "#2a2a58"], { seed: "reflection", n: 34, len: [80, 210], wid: [10, 22], angle: 0, jitter: 0.03, dry: 0.3, taper: true, without: solid }); s.wash(Array.from({ length: 11 }, (_, i) => sliver((i % 2 ? 500 : 630) + r.range(-26, 26), 1302 + i * 8, r.range(34, 76), r.range(6, 10), r)), { color: ["#ffd25a", "#ffe690"], patches: 0, dry: 0.2, without: solid, seed: "windows in water" });
soft(ellipse(560, 960, 330, 190), ["#ffb98a", "#ff9a80"], 70, 0.6, "mist behind"); brush(s, ellipse(520, 1010, 360, 90), ["#ffc89a", "#ff9f88", "#ffdca8"], { seed: "mist strokes", n: 26, len: [140, 340], wid: [10, 26], angle: 0, jitter: 0.05, dry: 0.55, opacity: 0.6, taper: true });

// The crane.
const white = ["#fdf2dd", "#fffaf0", "#f0e2d2"], ws = ["#ffffff", "#d3dfe2", "#ffe2c0", "#b9ced8", "#fff6e6"], blk = ["#1b2440", "#26345a", "#121a30"], bs = ["#2f4a78", "#121a30", "#3f6a8c"], ol = "#2a3550";
const wing = (edge, n, dir, len, wid, dark, id, front) => {
  const L = curve(edge), m = L.pts.length - 1, F = [];
  for (let i = 0; i < n; i++) { const t = i / (n - 1), [x, y] = L.pts[Math.round(m * (0.04 + 0.95 * t))], a = dir(t), l = len(t), q = Math.cos(a), k = Math.sin(a); F.push([limb([[x, y], [x + q * l * 0.55 - k * 7, y + k * l * 0.55 + q * 7], [x + q * l, y + k * l]], [wid * 0.85, wid, wid * 0.16]), t, a, x, y, l]); }
  F.forEach(([f, t, a], i) => { const d = dark(t); wash([f], d ? blk : i % 2 ? white : ["#e8e4de", "#f6ead8", "#d6dfe0"], id + "f" + i, { pooling: 0.7 }); brush(s, f, d ? bs : ws, { seed: id + "fs" + i, n: 5, len: [60, 150], wid: [6, 14], angle: a, jitter: 0.05, dry: 0.4 }); drawn(s, f, d ? "#0c1224" : front ? "#54688a" : "#6f82a0", { width: 3.6, breaks: 0.45, seed: id + "fl" + i }); });
  return { L, F };
};
const farW = wing([[716, 424], [776, 350], [842, 276], [914, 214], [986, 176]], 19, (t) => -2.62 + t * 1.95, (t) => 150 + t * 40, 42, (t) => t < 0.36, "far", false);
const fc = limb([[700, 430], [770, 344], [838, 270], [912, 210], [988, 176]], [60, 66, 58, 44, 20]); model(s, h, fc, { coat: ["#dfe2e0", "#efe6d8", "#c6d3da"], strokes: ["#fff6e6", "#b4c8d4", "#ffd9b4"], n: 22, len: [60, 130], wid: [10, 22], angle: -0.75, seed: "far cover" }); drawn(s, fc, "#6f82a0", { width: 4, breaks: 0.5, seed: "far cover line" });
// tail end and legs
const legs = [limb([[498, 512], [508, 566], [514, 606], [522, 652], [538, 712]], [36, 18, 20, 13, 12]), limb([[546, 520], [554, 570], [556, 610], [558, 654], [560, 712]], [36, 18, 20, 13, 12])]; wash(legs, ["#2a2c48", "#3c3e5c"], "legs", { wobble: 1.2, rough: 0.25 }); s.stroke(legs.map((_, i) => curve(i ? [[546, 540], [556, 600], [560, 700]] : [[502, 540], [512, 590], [538, 700]])), { color: "#ff9c6c", width: 4, tooth: 0.6, seed: "legs lit" });
const body = blob([[380, 500], [440, 452], [540, 414], [640, 396], [706, 392], [752, 408], [742, 450], [690, 492], [610, 524], [520, 536], [440, 526]]);
const plume = [[-0.1, 150], [0.12, 160], [0.34, 140], [0.55, 110]].map(([a, l]) => limb([[470, 480], [470 - Math.cos(a) * l * 0.6, 476 + Math.sin(a) * l * 0.6 - 6], [470 - Math.cos(a) * l, 480 + Math.sin(a) * l + 14]], [40, 36, 8]));
plume.forEach((q, i) => { wash([q], blk, "plume" + i); brush(s, q, bs, { seed: "plume s" + i, n: 5, len: [50, 110], wid: [6, 13], angle: Math.PI - 0.2 * i, jitter: 0.06, dry: 0.4 }); drawn(s, q, "#0c1224", { width: 3.4, breaks: 0.4, seed: "plume l" + i }); });
model(s, h, body, { coat: white, strokes: ws, n: 44, len: [70, 170], wid: [14, 30], angle: -0.2, seed: "body", light: "#ffffff", dark: "#7f9ab4", lit: blob([[540, 420], [700, 396], [740, 416], [600, 450]]), shade: blob([[430, 500], [600, 496], [700, 470], [620, 530], [470, 536]]) });
s.wash(limb([[470, 526], [600, 518], [690, 484], [744, 440]], [6, 15, 15, 5]), { color: ["#ff9a6c", "#ffc08a"], dry: 0.35, patches: 0, within: body, seed: "sun under body" }); drawn(s, body, ol, { width: 5, breaks: 0.35, seed: "body line" });
const neck = limb([[716, 424], [790, 420], [862, 386], [930, 348], [976, 330]], [66, 42, 33, 30, 34]); model(s, h, neck, { coat: blk, strokes: bs, n: 18, len: [50, 120], wid: [8, 18], angle: -0.4, seed: "neck" });
s.wash(limb([[730, 402], [800, 408], [866, 378], [950, 330]], [16, 17, 14, 16]), { color: ["#fdf2dd", "#dfe6e6"], patches: 0, dry: 0.5, rough: 0.7, within: neck, seed: "nape" });
const bill = blob([[1000, 312, 1], [1060, 306], [1126, 306, 1], [1064, 324], [1002, 336, 1]]); wash([bill], ["#d8b064", "#b88a48"], "bill"); s.stroke(curve([[1004, 324], [1060, 316], [1120, 308]]), { color: "#5c4030", width: 3.4, tooth: 0.2, seed: "bill line" });
const head = blob([[930, 352], [944, 318], [970, 298], [1000, 298], [1024, 314], [1014, 334], [984, 344], [956, 362]]); wash([head], white, "head"); wash([blob([[944, 368], [962, 346], [986, 334], [1012, 332], [1000, 346], [972, 358]])], blk, "cheek"); wash([blob([[958, 306], [974, 294], [1000, 294], [1016, 306], [990, 308]])], ["#e02c34", "#f04a3c"], "crown"); drawn(s, head, ol, { width: 3.4, breaks: 0.4, seed: "head line" }); s.dabs([[994, 320]], { color: "#0c1020", size: 11, tooth: 0, seed: "eye" }); s.dabs([[997, 317]], { color: "#ffffff", size: 3.4, tooth: 0, seed: "eye spark" });
const nearW = wing([[694, 430], [690, 350], [650, 262], [574, 186], [470, 128], [350, 96]], 24, (t) => 2.62 + t * 0.62 - (t > 0.8 ? (t - 0.8) * 0.4 : 0), (t) => 256 + Math.sin(t * 3) * 34, 50, (t) => t < 0.36, "near", true);
const nc = blob([[712, 440], [716, 360], [676, 258], [596, 170], [486, 108], [346, 80], [336, 106], [440, 156], [520, 226], [566, 306], [580, 390], [600, 446], [660, 462]]);
model(s, h, nc, { coat: white, strokes: ws, n: 64, len: [60, 150], wid: [12, 28], angle: (x, y) => (y > 300 ? 2.3 : 2.9), seed: "cover", light: "#ffffff", dark: "#8fb0c4", lit: blob([[690, 340], [650, 250], [580, 180], [480, 124], [560, 200], [630, 300]]), shade: blob([[580, 420], [560, 300], [470, 190], [540, 240], [610, 360], [640, 450]]) });
s.stroke(Array.from({ length: 26 }, (_, i) => { const t = r(), x = 400 + t * 250, y = 120 + t * t * 260 + r.range(-6, 60); return curve([[x, y], [x - 16, y + 13], [x - 36, y + 13]]); }), { color: ["#8fa8bc", "#f0a888"], width: 5, tooth: 0.6, taper: 0.4, within: nc, seed: "small feathers" });
drawn(s, nc, ol, { width: 5, breaks: 0.4, seed: "cover line" }); h.loose(s, [curve([[722, 430], [722, 356], [682, 252], [600, 162], [488, 100], [350, 72]])], "#ffd9a8", { seed: "lit leading edge", width: 9, press: 0.7 });

// The house, bodily.
const T = (pts, a = 0.07, cx = 560, cy = 900) => pts.map(([x, y, c]) => { const q = Math.cos(a), k = Math.sin(a), X = x - cx, Y = y - cy; return c ? [cx + X * q - Y * k, cy + X * k + Y * q, c] : [cx + X * q - Y * k, cy + X * k + Y * q]; });
const P = (p) => poly(T(p)), B = (p) => blob(T(p)), C = (p) => curve(T(p)), M = (p, w) => limb(T(p), w);
h.rub(s, blob([[640, 752], [660, 724], [610, 706], [520, 730], [420, 726], [320, 690], [190, 700], [310, 744], [430, 764], [560, 762]]), "#fff2e0", { seed: "smoke", angle: 0.08, press: 0.62, film: 0.5, width: 12, without: legs }); h.loose(s, [curve([[652, 748], [640, 716], [560, 728], [440, 738], [300, 700], [170, 704]])], "#ffffff", { seed: "smoke line", width: 9, press: 0.7, without: legs });
s.stroke([C([[540, 712], [500, 760], [452, 812]]), C([[556, 714], [604, 760], [660, 806]]), C([[548, 714], [550, 760], [552, 806]])], { color: "#3a2a3c", width: 8, tooth: 0.3, taper: 0, pressure: 1, seed: "ropes" });
const claw = (x, y) => [0, 1, 2].map((i) => limb([[x, y - 6], [x - 14 + i * 14, y + 8], [x - 12 + i * 12, y + 22]], [11, 10, 5])); wash([...claw(538, 706), ...claw(562, 706)], ["#2a2c48", "#3c3e5c"], "claws"); wash([ellipse(549, 722, 24, 10)], ["#c79a5a", "#8a5a3c"], "knot");
// earth it took with it
s.stroke([[440, 1100, -12, 50], [492, 1130, 4, 44], [560, 1150, -8, 66], [610, 1126, 12, 52], [668, 1120, 14, 56], [704, 1090, 16, 44]].map(([x, y, a, l]) => C([[x, y - 30], [x + a * 0.3 - 4, y + l * 0.5], [x + a, y + l]])), { color: "#5a3040", width: 6, tooth: 0.3, taper: 0.7, seed: "roots" });
const clod = B([[376, 1040, 1], [560, 1034], [748, 1040, 1], [736, 1078], [690, 1096], [656, 1138], [610, 1118], [566, 1160], [520, 1116], [470, 1134], [440, 1090], [394, 1080]]);
model(s, h, clod, { coat: ["#5a3040", "#74403e", "#40243a"], strokes: ["#8e5040", "#3a2038", "#a8623e", "#5c3444"], n: 40, len: [40, 100], wid: [12, 26], angle: 1.3, seed: "clod", light: "#ff9a62", lit: B([[640, 1050], [740, 1048], [720, 1080], [660, 1110]]) }); drawn(s, clod, "#241428", { width: 5, seed: "clod line" });
brush(s, B([[372, 1046], [560, 1030], [752, 1046], [740, 1062], [560, 1056], [384, 1064]]), ["#5a9a48", "#2f7a4c", "#9cc05a"], { seed: "lawn", n: 30, len: [16, 44], wid: [8, 16], angle: 1.4, jitter: 0.4, clip: false });
const wall = P([[412, 884], [708, 884], [712, 1044], [408, 1044]]);
model(s, h, wall, { coat: ["#352e68", "#2a2658", "#473a7c"], strokes: ["#5a4a92", "#28224e", "#6e4f8e", "#3a3474"], n: 44, len: [60, 140], wid: [12, 28], angle: 1.62, seed: "wall", light: "#ffb680", lit: P([[676, 890], [708, 890], [710, 1040], [684, 1040]]) }); drawn(s, wall, "#10243c", { width: 5, seed: "wall line" });
const roof = P([[366, 896], [446, 794], [676, 792], [756, 894]]);
model(s, h, roof, { coat: ["#c8313a", "#de4a3e", "#a02238"], strokes: ["#f0684a", "#961e36", "#e2504a", "#ff8a58"], n: 54, len: [36, 90], wid: [12, 24], angle: (x) => 1.57 - (x - 560) / 330, seed: "roof", light: "#ffc48a", lit: P([[600, 800], [676, 798], [744, 884], [690, 884]]) });
s.stroke([822, 848, 874].map((y, i) => C([[424 - i * 20, y], [560, y + 4], [700 + i * 20, y]])), { color: "#7a1430", width: 5, tooth: 0.7, taper: 0.2, seed: "tiles" }); drawn(s, roof, "#4a0e24", { width: 6, seed: "roof line" });
const chim = P([[628, 750], [668, 750], [668, 812], [628, 808]]); model(s, h, chim, { coat: ["#7e3a40", "#9a4a44"], strokes: ["#c0604a", "#5c2a3a"], n: 8, len: [20, 50], wid: [8, 14], angle: 1.57, seed: "chimney" }); drawn(s, chim, "#3a1428", { width: 4, seed: "chimney line" });
// windows
const lit = ["#ffd25a", "#ffe690", "#ffb63c"], w1 = P([[436, 922], [508, 922], [508, 994], [436, 994]]), w2 = P([[606, 916], [692, 916], [692, 1000], [606, 1000]]), door = P([[532, 926], [584, 926], [584, 1044], [532, 1044]]);
soft([w1, w2], "#ffb63c", 22, 0.7, "window glow"); [w1, w2].forEach((q, i) => { wash([q], lit, "win" + i); brush(s, q, ["#fff4c0", "#ffc04a", "#ff9e3c"], { seed: "win s" + i, n: 9, len: [26, 60], wid: [8, 16], angle: 1.4, dry: 0.4 }); s.contour(q, { color: "#fdf2dd", width: 8, breaks: 0.03, vary: 0.4, tooth: 0.25, seed: "frame" + i }); });
s.stroke([C([[472, 924], [472, 992]]), C([[438, 957], [506, 957]])], { color: "#fdf2dd", width: 6, tooth: 0.25, taper: 0, seed: "bars" }); wash([door], ["#e8a42c", "#c8841f"], "door"); drawn(s, door, "#5a3418", { width: 4, seed: "door line" }); s.dabs([T([[574, 990]])[0]], { color: "#3a2030", size: 8, tooth: 0, seed: "knob" });
// her, at the window, delighted
wash([B([[622, 1002, 1], [624, 968], [650, 952], [676, 966], [680, 1002, 1]])], ["#d8345c", "#ee5272"], "blouse"); wash([M([[668, 974], [730, 976], [762, 930]], [18, 15, 12])], ["#d8345c", "#ee5272"], "sleeve"); s.wash([ellipse(...T([[767, 914]])[0], 10, 11), ...[[-9, -15], [-2, -19], [5, -18], [12, -12]].map(([a, b]) => M([[767 + a * 0.4, 914 + b * 0.4], [767 + a, 914 + b]], [5, 4])), ellipse(...T([[650, 934]])[0], 16, 19), M([[650, 948], [650, 960]], [12, 14])], { color: "#a35c3c", patches: 0, seed: "skin" }); wash([B([[632, 936], [630, 914], [650, 904], [670, 914], [669, 930], [656, 920], [642, 924], [638, 944]]), ellipse(...T([[650, 902]])[0], 10, 9)], ["#1a1428", "#2c2040"], "hair", { patches: 0 });
s.stroke([C([[641, 936], [645, 933], [649, 936]]), C([[655, 936], [659, 933], [663, 936]]), C([[644, 944], [652, 950], [660, 943]])], { color: "#3a1420", width: 3.2, tooth: 0, seed: "face" }); s.stroke(C([[604, 1004], [650, 1006], [696, 1004]]), { color: "#fdf2dd", width: 12, tooth: 0.2, taper: 0, seed: "sill" });
// Monday's washing, and the post it was tied to.
const ln = curve([[420, 902], [340, 940], [240, 936], [140, 906], [66, 900]]), lp = (t) => ln.pts[Math.round((ln.pts.length - 1) * t)];
const post = limb([[82, 830], [66, 900], [44, 1010], [34, 1070]], [13, 14, 14, 10]); wash([post], ["#7a4a3c", "#94603e"], "post"); drawn(s, post, "#3a1c28", { width: 3.4, seed: "post line" }); wash([blob([[14, 1050], [52, 1046], [60, 1086], [34, 1108], [10, 1086]])], ["#5a3040", "#74403e"], "post clod");
s.stroke(ln, { color: "#2a1c30", width: 5, tooth: 0.2, taper: 0, pressure: 1, seed: "line" });
const hang = (t, shape, coat, strokes, line, id) => { const [x, y] = lp(t), q = blob(shape.map(([a, b, c]) => (c ? [x + a, y + b, c] : [x + a, y + b]))); model(s, h, q, { coat, strokes, n: 12, len: [40, 90], wid: [9, 18], angle: 1.9, seed: id }); drawn(s, q, line, { width: 3.8, seed: id + "l" }); };
hang(0.17, [[-24, 0, 1], [26, -2, 1], [14, 50], [2, 88, 1], [-18, 84], [-12, 40], [-32, 82], [-52, 72, 1], [-36, 36]], ["#1f8a88", "#2ba39a"], ["#4ac0b0", "#14646e"], "#0c3c48", "trousers");
hang(0.42, [[-48, 0, 1], [48, 0, 1], [36, 52], [22, 116, 1], [-26, 104], [-84, 110, 1], [-64, 54]], ["#fff6e6", "#ffffff", "#f0dcc8"], ["#ffffff", "#c8d8e0", "#ffd2b0"], "#7a86a0", "sheet");
hang(0.67, [[-34, 0, 1], [30, 0, 1], [56, 26, 1], [38, 40, 1], [24, 28], [8, 88, 1], [-50, 80, 1], [-30, 26], [-56, 44, 1], [-66, 24, 1]], ["#f2b42c", "#ffcc4a"], ["#ffe07a", "#d88a20"], "#7a4414", "shirt");
hang(0.86, [[-9, 0, 1], [9, 0, 1], [2, 34], [-4, 46], [-26, 50, 1], [-24, 36], [-12, 30]], ["#e0364a"], ["#ff6a5c"], "#5a1024", "sock a"); hang(0.93, [[-9, 0, 1], [9, 0, 1], [2, 34], [-4, 46], [-26, 50, 1], [-24, 36], [-12, 30]], ["#e0364a"], ["#ff6a5c"], "#5a1024", "sock b");
s.render();
