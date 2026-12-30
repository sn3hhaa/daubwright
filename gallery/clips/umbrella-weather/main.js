// Umbrella weather, moving: a whale leaps right over a small boat, and somebody small is prepared for it.
import { blob, brush, createStage, curve, drawn, ellipse, hand, limb, makeRng, model, poly, resample, sliver, union } from "./shared.js";
import { puppet, skeleton } from "./engine/index.js";

const W = 1200, H = 1500, FPS = 15, SECONDS = 8, N = FPS * SECONDS, TAU = Math.PI * 2;
const stage = await createStage({ scale: 0.9, width: W, height: H, seed: "orca over umbrella", paper: "#f7ead2" }), h = hand(stage), bare = h.bare({ amount: 1.1, seed: "torn two" });
const cream = "#fdeccb", ink = "#101c2c", HZ = 1020, r = makeRng("orca waves");
const clamp = (v) => Math.max(0, Math.min(1, v)), ease = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t, hump = (f, a, b, c, d) => ease(clamp((f - a) / (b - a))) * (1 - ease(clamp((f - c) / (d - c)))), single = (poses) => Object.fromEntries(Object.keys(poses).map((n) => [n, { poses: [n], holds: 1, repeat: true }]));

{ const s = stage.plane("sky", { depth: 0 });
// a sky on fire, laid wet, with the brush still in it
h.ground(s, poly([[-30, -30], [W + 30, -30], [W + 30, HZ + 20], [-30, HZ + 20]]), ["#ea4f32", "#f2683c", "#d93a34", "#f58a4c"], { seed: "sky", angle: -0.35, busy: 0.3, chalk: 0.4, without: bare });
s.wash(ellipse(625, 830, 520, 430), { color: ["#ff9a4a", "#ffb45e"], soft: 120, opacity: 0.75, patches: 0, mottle: 1, seed: "heat" });
brush(s, blob([[-20, 560], [300, 470], [700, 520], [1220, 420], [1220, 620], [800, 660], [300, 640], [-20, 700]]), ["#ffb070", "#f77a4a", "#ff9c86", "#e2503e"], { seed: "cloud bars", n: 34, len: [180, 420], wid: [16, 46], angle: -0.07, jitter: 0.08, dry: 0.45, opacity: 0.7 });
h.sweep(s, curve([[40, 330], [420, 200], [820, 170], [1180, 90]]), ["#ffc890", "#ff9270"], { seed: "high cloud", count: 7, spread: 110, press: 0.6 });
const sun = ellipse(625, 862, 268, 262);
h.rub(s, ellipse(625, 862, 345, 330), "#ffdf96", { seed: "blaze", angle: -0.4, press: 0.6, width: 20, film: 0.4 });
s.wash(sun, { color: ["#ffe7b4", "#fff3d6", "#ffd592"], patches: 0.35, family: 0, pooling: 0.8, mottle: 1, wobble: 6, rough: 0.7, angle: -0.35, seed: "sun" });
h.rub(s, blob([[430, 760], [560, 640], [720, 640], [820, 740], [660, 800], [500, 880]]), "#fffaf0", { seed: "sun light", angle: -0.4, press: 0.7, width: 18, within: sun });
h.rub(s, blob([[420, 940], [640, 1000], [860, 930], [820, 1030], [430, 1030]]), "#ffab62", { seed: "sun low", angle: -0.1, press: 0.6, width: 16, within: sun });

}

// The sea stays where it is; the strokes on it slide past each other.
const sea = blob([[-60, HZ, 1], [300, HZ + 5], [700, HZ - 3], [W + 60, HZ + 3, 1], [W + 60, H + 30, 1], [-60, H + 30, 1]]), waves = [];
{ const s = stage.plane("sea", { depth: 2 });
h.ground(s, sea, ["#0f5964", "#17707a", "#0b3f52", "#2a8a8a"], { seed: "sea", angle: 0.02, busy: 0.75, chalk: 0.5, without: bare });
h.rub(s, blob([[610 - 150, 1052 + 30], [610 + 150, 1052 + 26], [610 + 120, 1052 + 74], [610 - 110, 1052 + 78]]), "#082334", { seed: "under the boat", angle: 0, press: 0.8, film: 0.6 }); }
for (let i = 0; i < 5; i++) { const s = stage.plane("swell" + i, { depth: 2.05 + i * 0.01, area: { x: -60, y: 980, w: W + 120, h: 580 } }); brush(s, sea, ["#0b3346", "#14636e", "#0a2a3c", "#2f9190"], { seed: "swell" + i, n: 27, len: [130, 380], wid: [9, 32], taper: true, angle: 0, jitter: 0.07, bow: 0.05, dry: 0.3, groups: 2, without: bare }); waves.push({ s, x: [16, -20, 13, -15, 22][i], y: [3, 4, 2, 5, 3][i], n: [1, 2, 1, 1, 2][i], t: i * 0.23 }); }
const path = []; for (let i = 0; i < 60; i++) { const t = r() ** 1.2, y = HZ + 10 + t * 460; path.push(sliver(625 + (r() + r() - 1) * (250 - t * 60), y, r.range(50, 130) * (0.6 + t * 1.3), r.range(5, 11) * (0.6 + t * 2), r)); }
const glints = []; for (let i = 0; i < 6; i++) { const s = stage.plane("glint" + i, { depth: 2.2 + i * 0.01 }), mine = (q) => q.filter((_, k) => k % 6 === i); s.wash(mine(path.slice(0, 34)), { color: ["#ff8a50", "#ffb068"], patches: 0, dry: 0.3, rough: 0.5, seed: "sun on water low" }); s.wash(mine(path.slice(34)), { color: [cream, "#ffd592"], patches: 0, dry: 0.2, rough: 0.5, seed: "sun on water" }); glints.push({ s, t: i / 6 }); }
const chalks = [0, 1].map((i) => { const s = stage.plane("glitter" + i, { depth: 2.3 }); h.rub(s, blob([[470, 1060], [780, 1060], [740, 1280], [700, 1480], [540, 1480], [520, 1270]]), "#ffd9a0", { seed: "glitter " + i, angle: 0, press: 0.6, film: 0.05, width: 11 }); return s; });
const crests = [[[20, 1236], [240, 1216], [470, 1240]], [[760, 1176], [960, 1160], [1190, 1182]], [[120, 1372], [330, 1354], [520, 1376]], [[800, 1330], [980, 1312], [1160, 1336]]].map((l, i) => { const s = stage.plane("crest" + i, { depth: 2.4, area: { x: -60, y: 1080, w: W + 120, h: 420 } }); h.loose(s, curve(l), "#8fd0c4", { seed: "crests" + i, width: 10, press: 0.6 }); return { s, t: i * 0.27 }; });

// The whale is painted once, lying straight, and that one painting is bent along the way it goes.
const SPAN = 1270, X0 = 95, Y0 = 420, BONES = 13, at = (l) => l.map(([x, y, c]) => [X0 + x * SPAN / 1000, Y0 + y, ...(c ? [c] : [])]), L = (...p) => blob(at(p));
const run = (list, wid) => list.map(([a, b, y0, y1, k = 1]) => limb(at([[a, y0], [(a + b) / 2, (y0 + y1) / 2 - 6], [b, y1]]), [wid * 0.5 * k, wid * k, wid * 0.4 * k]));
const paintWhale = (s) => {
const body = L([30, -13], [110, -24], [220, -46], [360, -80], [500, -108], [640, -119], [760, -113], [860, -97], [935, -70], [982, -36], [1000, 0], [994, 26], [962, 50], [900, 78], [800, 103], [680, 115], [520, 110], [360, 86], [220, 50], [110, 24], [30, 13]);
const fin = L([660, -100, 1], [590, -165], [520, -232], [482, -262, 1], [494, -200], [500, -150], [482, -96, 1]);
const fluke = L([80, -17], [44, -36], [16, -92], [-34, -156, 1], [-40, -96], [-22, -40], [-8, -3, 1], [-26, 44], [-56, 96], [-62, 146, 1], [2, 92], [40, 38], [80, 17]);
const dark = ["#13233a", "#0d1a2a", "#1c3148"];
const angle = 0;
for (const [q, id] of [[fluke, "fluke"], [fin, "fin"]]) model(s, h, q, { coat: dark, strokes: ["#1c3a50", "#0d1a2a", "#245468"], n: 12, len: [60, 130], wid: [14, 28], angle: id === "fin" ? -2.15 : 1.75, seed: id });
model(s, h, body, { coat: dark, strokes: ["#172c44", "#0d1828", "#1f4358", "#11263a"], n: 70, len: [110, 230], wid: [20, 44], angle, seed: "body" });
s.wash(run([[240, 420, -36, -62], [330, 520, -58, -86], [560, 760, -92, -96], [700, 880, -98, -72], [820, 950, -84, -46], [440, 600, -72, -84]], 20), { color: ["#2f7f8c", "#4aa0a2", "#27667a"], patches: 0, dry: 0.5, rough: 0.6, within: body, seed: "wet back" });
s.wash(run([[600, 800, -108, -106], [780, 930, -102, -62], [300, 460, -70, -98]], 9), { color: ["#ffb27a", "#ff8f62"], patches: 0, dry: 0.4, within: body, seed: "sky on the back" });
s.wash(limb(at([[640, -112], [575, -168], [506, -232]]), [8, 15, 4]), { color: ["#ff9c6c"], dry: 0.35, patches: 0, within: fin, seed: "sky on the fin" });
const belly = L([996, 20, 1], [950, 32], [890, 40], [840, 52], [800, 74], [760, 84], [690, 82], [600, 72], [520, 48], [440, 4], [360, -14, 1], [392, 24], [372, 50], [300, 62], [200, 46, 1], [360, 90], [520, 116], [680, 120], [800, 108], [900, 82], [962, 54], [996, 30]);
s.wash(belly, { color: ["#fff0d6", "#f8dcc0", "#fff8ea"], patches: 0.4, pooling: 0.5, mottle: 1, rough: 0.5, wobble: 2.5, within: body, seed: "belly" });
s.wash(run([[260, 420, 66, 92], [400, 600, 96, 112], [580, 780, 114, 112], [780, 960, 106, 54]], 22), { color: ["#ffb07a", "#f59a86"], patches: 0, dry: 0.4, within: belly, seed: "warm under" });
s.wash(run([[380, 480, 0, 26], [520, 660, 66, 80], [820, 940, 66, 44]], 13), { color: ["#b9c3cc", "#d8cdc8"], patches: 0, dry: 0.4, within: belly, seed: "cool upper" });
s.wash(L([900, -40, 1], [870, -56], [820, -60], [776, -46], [764, -30], [800, -22], [860, -24]), { color: ["#fff4de", "#f3dcc8"], pooling: 0.5, patches: 0.3, rough: 0.4, seed: "eye patch" });
s.wash(ellipse(...at([[922, -8]])[0], 8, 6, 0.9), { color: "#4f8590", patches: 0, seed: "eye" });
s.wash(L([560, -104, 1], [500, -74], [420, -50], [350, -48, 1], [400, -76], [470, -96]), { color: ["#7f9ca4", "#5d8590"], dry: 0.45, patches: 0, rough: 0.6, within: body, seed: "saddle" });
const pec = L([800, 62], [770, 110], [716, 176], [660, 210], [634, 196], [650, 140], [690, 84], [730, 50]);
model(s, h, pec, { coat: dark, strokes: ["#1c3a50", "#0d1a2a", "#2f7f8c"], n: 12, len: [60, 120], wid: [12, 24], angle: -0.5, seed: "flipper" });
h.rub(s, L([420, -90], [560, -112], [760, -108], [900, -80], [900, -50], [740, -78], [560, -82], [430, -60]), "#8fc4c0", { seed: "chalk on wet skin", angle: 0, press: 0.62, film: 0.04, width: 11, within: body });
drawn(s, union([body, fin, fluke]), "#ffd9a8", { width: 5.5, breaks: 0.55, tooth: 0.85, slip: 7, wobble: 5, seed: "lit edge" });
drawn(s, pec, "#ffd9a8", { width: 4, breaks: 0.6, tooth: 0.85, seed: "flipper edge" });

};
const way = resample(curve([[178, 2600], [176, 1900], [178, 1400], [182, 1100], [196, 900], [232, 735], [350, 555], [590, 440], [840, 470], [1010, 610], [1085, 800], [1096, 1000], [1084, 1250], [1070, 1700], [1064, 2600]]), 3).pts, along = [0];
for (let i = 1; i < way.length; i++) along.push(along[i - 1] + Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]));
const place = (d) => { let i = along.findIndex((v) => v > d); i = i < 1 ? (d <= 0 ? 1 : along.length - 1) : i; const t = (d - along[i - 1]) / (along[i] - along[i - 1]); return [mix(way[i - 1][0], way[i][0], t), mix(way[i - 1][1], way[i][1], t)]; };
const meets = (left) => along[left ? way.findIndex((p) => p[1] < HZ) : way.findLastIndex((p) => p[1] < HZ)], IN = 18, OUT = 82, from = meets(true) - SPAN - 40, to = meets(false) + 90;
const tailAt = (f) => { const w = clamp((f - IN) / (OUT - IN)); return mix(from, to, w + 0.34 * Math.sin(w * TAU) / TAU); };
const bone = (i) => "b" + i, step = SPAN / BONES, rig = skeleton(Object.fromEntries(Array.from({ length: BONES }, (_, i) => [bone(i), { at: [X0 + i * step, Y0], tip: [X0 + (i + 1) * step, Y0], ...(i && { parent: bone(i - 1) }) }])));
const whalePoses = Object.fromEntries(Array.from({ length: OUT - IN - 1 }, (_, k) => { const f = IN + 1 + k, d = tailAt(f), p = Array.from({ length: BONES + 1 }, (_, i) => place(d + i * step)); let last = 0; const pose = {}; for (let i = 0; i < BONES; i++) { let a = Math.atan2(p[i + 1][1] - p[i][1], p[i + 1][0] - p[i][0]); while (a - last > Math.PI) a -= TAU; while (a - last < -Math.PI) a += TAU; pose[bone(i)] = i ? a - last : { rotate: a, x: p[0][0] - X0, y: p[0][1] - Y0 }; last = a; } return ["f" + f, pose]; }));
const whale = stage.actor({ plane: stage.plane("whale", { depth: 1 }), at: [0, 0], sheet: puppet(stage, { rig, box: { w: 1400, h: 1090 }, anchor: [0, 0], parts: { whale: { bones: Object.keys(rig.joints), stiffness: 3, fill: paintWhale } }, poses: whalePoses, boil: 1, seed: "whale" }), clips: single(whalePoses) });
const under = stage.layer({ w: 900, h: 260, seed: "under" }); under.wash(ellipse(450, 130, 250, 34), { color: "#06202e", soft: 40, patches: 0, pooling: 0, family: 0, seed: "under" });
const shade = stage.plane("whale shade", { depth: 2.35 }).sprite(under, { x: 600, y: 1130, anchor: [450, 130], opacity: 0 });

// Water that he throws up: it shoots, opens, and falls back.
const jets = [[-40, -40, -170, -70], [-34, -80, -120, -170], [-10, -100, -60, -210], [10, -110, 6, -250], [40, -110, 70, -220], [70, -80, 140, -190], [90, -50, 210, -110], [60, -60, 176, -40], [-60, -30, -200, -20], [24, -90, 40, -160], [-20, -60, -90, -110]];
const STEPS = 16, throwUp = (e) => (s) => {
  const up = Math.sin(Math.PI * clamp(e * 0.93 + 0.07)) ** 0.8, out = 0.35 + 0.95 * e ** 0.6, X = 290, Y = 420, tip = (x, y, k = 1) => [X + x * out * k, Y - 20 + y * up * k * 1.25], mid = (x, y) => [X + x * out, Y - 30 + y * up * 1.1];
  s.wash(jets.map(([mx, my, x, y]) => limb([[X + mx * 0.4, Y], mid(mx, my), tip(x, y)], [30 * (0.5 + up / 2), 17 * (0.4 + 0.6 * up), 3])), { color: [cream, "#ffd9b8", "#cfe4dc"], patches: 0, dry: 0.3 + 0.35 * e, rough: 0.7, wobble: 4, seed: "jets" });
  s.stroke(jets.flatMap(([mx, my, x, y]) => [curve([[X + mx * 0.7, Y - 20], mid(mx * 1.1, my * 1.1), tip(x, y, 1.12)]), curve([[X + mx * 0.5, Y - 20], mid(mx * 0.8, my * 0.9), tip(x, y, 0.9)])]), { color: "#fffaf0", width: 9, tooth: 0.95, pressure: 0.7, taper: 0.6, wobble: 4, seed: "spray chalk" });
  h.rub(s, blob([[X - 210 * out, Y + 8], [X - 110 * out, Y - 40 * up], [X, Y - 72 * up], [X + 110 * out, Y - 42 * up], [X + 210 * out, Y + 8], [X + 90 * out, Y + 26], [X - 90 * out, Y + 26]]), "#fffaf0", { seed: "foam", angle: -0.1, press: 0.88, film: 0.7, width: 13 });
};
const splashPoses = Object.fromEntries(Array.from({ length: STEPS }, (_, i) => ["s" + i, throwUp(i / (STEPS - 1))])), wet = stage.plane("splash", { depth: 4 }), LX = 196, RX = 1088;
const splashes = [[16, LX, 0.72, 1], [43, LX, 1, 1], [52, RX, 1, -1], [77, RX, 0.8, -1]].map(([f, x, k, side]) => ({ f, k, side, q: stage.actor({ plane: wet, at: [x, 1066], sheet: { box: { w: 580, h: 470 }, anchor: [290, 420], boil: 1, poses: splashPoses }, clips: single(splashPoses) }) }));
const ringLayer = stage.layer({ w: 640, h: 200, seed: "ring" }); h.rub(ringLayer, blob([[80, 96], [200, 66], [330, 60], [460, 70], [560, 98], [430, 128], [220, 126]]), "#fffaf0", { seed: "foam", angle: -0.05, press: 0.75, film: 0.35, width: 13 }); ringLayer.wash([limb([[60, 104], [200, 128], [350, 126], [570, 102]], [4, 18, 20, 3]), limb([[150, 146], [300, 158], [470, 142]], [3, 11, 3]), limb([[110, 76], [300, 50], [520, 74]], [3, 9, 3])], { color: [cream, "#cfe4dc"], patches: 0, dry: 0.4, rough: 0.7, seed: "ring" });
const ringPlane = stage.plane("rings", { depth: 2.5 }), rings = splashes.flatMap(({ f, q, k }) => [0, 9].map((late) => ({ f: f + late, k, q: ringPlane.sprite(ringLayer, { x: q.x, y: 1072, anchor: [320, 104], opacity: 0 }) })));
const dropLayers = [9, 13, 18].map((size, i) => { const l = stage.layer({ w: 40, h: 40, seed: "drop" + i }); l.dabs([[20, 20]], { color: i === 1 ? cream : "#ffffff", size, squash: 0.75, tooth: 0.3, seed: "d" }); return l; }), rain = stage.plane("drops", { depth: 5 }), G = 1.5;
const thrown = splashes.flatMap(({ f, q, k }) => Array.from({ length: 20 }, () => ({ f: f + r.range(0, 5), x: q.x + r.range(-40, 40), vx: r.range(-9, 9) * k, vy: -r.range(12, 29) * k, q: rain.sprite(dropLayers[Math.floor(r() * 3)], { x: 0, y: 0, anchor: [20, 20], opacity: 0 }) })));

// Somebody small, prepared for this.
const bx = 610, by = 1052, line = "#141c30", T = [610, 1082];
const boat = stage.plane("boat", { depth: 3 }), tilt = (l, [ox, oy], a) => l.map(([x, y, c]) => [ox + (x - ox) * Math.cos(a) - (y - oy) * Math.sin(a), oy + (x - ox) * Math.sin(a) + (y - oy) * Math.cos(a), ...(c ? [c] : [])]);
const OPEN = [[-88, -140, 1], [-60, -190], [18, -220], [92, -180], [120, -122, 1], [84, -138], [66, -126, 1], [30, -144], [12, -132, 1], [-22, -148], [-40, -136, 1], [-66, -148]], SHUT = [[16, -128, 1], [12, -170], [18, -220], [28, -170], [35, -126, 1], [31, -120], [30, -112, 1], [27, -108], [25, -102, 1], [22, -106], [20, -112, 1], [17, -120]];
const scene = (raise, open) => (s) => {
  const P = (l) => l.map(([x, y, c]) => [bx + x, by + y, ...(c ? [c] : [])]), grip = [bx + 34, by - 86], up = (l) => tilt(l, grip, 1.5 * (1 - raise)), ribs = [[[18, -219], [-20, -180], [-40, -136]], [[18, -219], [22, -176], [12, -132]], [[18, -219], [56, -176], [66, -126]]];
  const shape = up(P(OPEN.map(([x, y, c], i) => [mix(SHUT[i][0], x, open), mix(SHUT[i][1], y, open), ...(c ? [c] : [])])));
  s.stroke(curve(up(P([[34, -84], [22, -205]]))), { color: line, width: 5, tooth: 0.1, wobble: 0.6, taper: 0, seed: "stick" });
  h.subject(s, blob(shape), { color: ["#1f8a88", "#2ba39a", "#14646e"], line, light: "#a6ded0", angle: 1.1, free: 0.4, seed: "umbrella", ...(open > 0.3 && { inner: ribs.map((q) => curve(up(P(q.map(([x, y]) => [mix(22, x, open), y]))))) }) });
h.subject(s, blob([[bx - 150, by - 22, 1], [bx - 60, by - 4], [bx + 60, by - 4], [bx + 156, by - 26, 1], [bx + 112, by + 28], [bx + 60, by + 42, 1], [bx - 70, by + 42, 1], [bx - 118, by + 26]]), { color: ["#7e2a2c", "#96352e", "#5f2230"], line, light: "#ff9a62", angle: 0, free: 0.5, seed: "boat" });
h.thing(s, [blob([[bx - 44, by + 2, 1], [bx - 40, by - 44], [bx - 30, by - 76], [bx - 8, by - 86], [bx + 10, by - 72], [bx + 16, by - 40], [bx + 48, by - 20], [bx + 50, by + 2, 1]]), limb([[bx - 4, by - 68], [bx + 24, by - 54], [bx + 33, by - 88]], [16, 12, 9])], ["#22305a", "#2f4272", "#1a2444"], { seed: "coat", light: "#8b86b8" });
s.wash([limb([[bx - 9, by - 80], [bx - 6, by - 98]], [13, 13]), ellipse(bx - 5, by - 108, 14, 17, 0.1), ellipse(bx + 34, by - 92, 6, 7)], { color: "#a35c3c", patches: 0, seed: "face" });
s.wash([blob([[bx - 20, by - 102], [bx - 23, by - 122], [bx - 6, by - 131], [bx + 9, by - 121], [bx + 1, by - 114], [bx - 9, by - 112], [bx - 13, by - 98]]), ellipse(bx - 23, by - 121, 9, 9)], { color: "#1a1428", patches: 0, seed: "hair" });
};
const states = [[0, 0], [0.35, 0], [0.75, 0], [1, 0.08], [1, 0.4], [1, 0.8], [1, 1.07], [1, 1]], boatPoses = Object.fromEntries(states.map(([a, b], i) => ["u" + i, (q) => scene(a, b)(q.view({ x: 260 - T[0], y: 330 - T[1] }))]));
const crew = stage.actor({ plane: boat, at: T, sheet: { box: { w: 560, h: 420 }, anchor: [260, 330], boil: 1, poses: boatPoses }, clips: single(boatPoses) });
const dx = bx - 92, dy = by - 6, dog = (look) => (q) => { const s = q.view({ x: 260 - T[0], y: 330 - T[1] }), neck = [dx - 1, dy - 36], m = look > 1 ? -1 : 1, a = [0, 0.75, 0.75, 0][look], headPts = tilt([[9, 2], [7, -18], [-1, -32, 1], [-9, -22], [-27, -14], [-28, -7], [-9, 0]], [0, 0], a).map(([x, y, c]) => [neck[0] + x * m, neck[1] + y, ...(c ? [c] : [])]);
  h.thing(s, [union([blob([[dx - 20, dy + 8, 1], [dx - 22, dy - 14], [dx - 10, dy - 36], [dx + 6, dy - 40], [dx + 14, dy - 20], [dx + 18, dy + 8, 1]]), blob(headPts)], { smooth: 1 })], ["#4a2a26", "#5c352c"], { seed: "dog", light: false }); };
const dogPoses = Object.fromEntries([0, 1, 2, 3].map((i) => ["d" + i, dog(i)])), pup = stage.actor({ plane: stage.plane("dog", { depth: 2.9 }), at: T, sheet: { box: { w: 560, h: 420 }, anchor: [260, 330], boil: 1, poses: dogPoses }, clips: single(dogPoses) });
const LOOKS = [[0, 0], [30, 1], [44, 2], [56, 3], [98, 0]], UMB = [[0, 0], [25, 1], [27, 2], [29, 3], [31, 4], [32, 5], [33, 6], [35, 7], [99, 5], [100, 4], [101, 3], [104, 2], [107, 1], [110, 0]];
// What drips off him as he goes over.
const drips = Array.from({ length: 54 }, () => { const f = r.range(34, 66), p = place(tailAt(f) + SPAN * r.range(0.15, 0.95)), x = p[0] + r.range(-20, 20), dome = Math.abs(x - 626) < 104, stop = dome ? by - 214 + ((x - 626) / 104) ** 2 * 78 : 1062 + r.range(0, 30); return { f, x, y: p[1] + 70, stop, dome, ok: p[1] < 760, q: rain.sprite(dropLayers[Math.floor(r() * 2)], { x, y: 0, anchor: [20, 20], opacity: 0 }), pats: [-1, 1].map((m) => ({ m, q: rain.sprite(dropLayers[0], { x, y: 0, anchor: [20, 20], opacity: 0, scaleX: 0.7, scaleY: 0.7 }) })) }; });

stage.loop({ seconds: SECONDS, fps: FPS, update({ frame, phase }) {
  waves.forEach((w) => { w.s.x = w.x * Math.sin((phase * w.n + w.t) * TAU); w.s.y = w.y * (1 + Math.cos((phase * w.n + w.t) * TAU)) / 2; });
  glints.forEach((g) => { g.s.x = 9 * Math.sin((phase * 2 + g.t) * TAU); g.s.opacity = 0.66 + 0.34 * Math.sin((phase * 4 + g.t) * TAU); });
  chalks.forEach((s, i) => { s.opacity = 0.5 + 0.5 * Math.sin((phase * 3 + i / 2) * TAU); });
  crests.forEach((c) => { c.s.x = 26 * Math.sin((phase + c.t) * TAU); c.s.opacity = 0.7 + 0.3 * Math.cos((phase * 2 + c.t) * TAU); });
  whale.visible = frame > IN && frame < OUT; if (whale.visible) whale.play("f" + frame);
  shade.x = mix(180, 1080, clamp((frame - 26) / 44)); shade.opacity = 0.5 * hump(frame, 26, 42, 52, 72);
  splashes.forEach(({ f, k, side, q }) => { const e = (frame - f) / 25; q.visible = e >= 0 && e < 1; if (!q.visible) return; q.play("s" + Math.min(STEPS - 1, Math.floor(e * STEPS))); q.scaleX = k * side; q.scaleY = k; q.opacity = 1 - ease(clamp((e - 0.72) / 0.28)); });
  rings.forEach(({ f, k, q }) => { const e = (frame - f) / 32; q.opacity = e >= 0 && e < 1 ? Math.min(1, e * 6) * (1 - e) : 0; q.scaleX = k * (0.4 + 0.9 * clamp(e) ** 0.7); q.scaleY = k * (0.45 + 0.7 * clamp(e) ** 0.7); });
  thrown.forEach((d) => { const t = frame - d.f, y = 1040 + d.vy * t + G * t * t / 2; d.q.x = d.x + d.vx * t; d.q.y = y; d.q.opacity = t > 0 && y < 1062 ? 1 : 0; });
  drips.forEach((d) => { const t = frame - d.f, y = d.y + 3 * t + G * t * t / 2, on = d.ok && t > 0, hit = Math.ceil((-3 + Math.sqrt(9 + 2 * G * Math.max(0, d.stop - d.y))) / G), k = t - hit; d.q.y = y; d.q.scaleY = 1.35; d.q.opacity = on && t < hit ? 0.95 : 0; d.pats.forEach(({ m, q }) => { q.x = d.x + m * 7 * k; q.y = d.stop - 9 * k + 2.2 * k * k; q.opacity = on && k >= 0 && k < 5 ? 1 - k / 5 : 0; }); });
  const swing = 0.014 * Math.sin(phase * TAU * 3) + 0.075 * Math.sin((frame - 54) * 0.42) * hump(frame, 54, 60, 66, 106) + 0.04 * Math.sin((frame - 18) * 0.42) * hump(frame, 18, 24, 28, 50), y = T[1] + 4 * Math.sin(phase * TAU * 3 + 1) + 7 * Math.sin((frame - 54) * 0.42 + 1) * hump(frame, 54, 60, 66, 106);
  for (const q of [crew, pup]) { q.rotation = swing; q.y = y; }
  const now = (l) => l.findLast(([f]) => frame >= f)[1]; crew.play("u" + now(UMB)); pup.play("d" + now(LOOKS));
} }).play();
