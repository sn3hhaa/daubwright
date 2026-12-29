// The Waterfall's Plait, moving: every morning she climbs up and does the river's hair. One loop is four crossings of the plait.
import { arc, blob, bounds, createStage, curve, ellipse, limb, makeRng, poly, rect, skins, union } from "./engine/index.js";
import { hand } from "./engine/hand.js";

const W = 1000, H = 1000, FPS = 12, SECONDS = 6, N = FPS * SECONDS, TAU = Math.PI * 2;
const stage = await createStage({ scale: 1.08, width: W, height: H, seed: "braid-falls", paper: "#fdf2e4" }), h = hand(stage), bare = h.bare({ amount: 0.9, seed: "torn" }), s = stage.plane("gorge", { depth: 0 });
const line = "#24356f";

// Pale places stay clean: one family of colour, brushed, with crayon over it.
const pale = (shape, color, seed, angle = 0) => s.wash(shape, { color, family: 0, patches: 0.35, mottle: 0.7, variation: 0.8, pooling: 0.3, rough: 0.8, wobble: 8, angle, seed, without: bare });

pale(rect(-30, -30, W + 60, H + 60), ["#ffe6cc", "#fff0dc", "#ffd9bc"], "gorge light", 1.4);
h.rub(s, blob([[360, 420], [430, 340], [440, 800], [350, 820]]), "#ffc79e", { seed: "mist left", angle: 1.4, press: 0.6, film: 0.2, width: 13 });
h.rub(s, blob([[590, 380], [680, 420], [690, 820], [590, 820]]), "#ffffff", { seed: "mist right", angle: 1.4, press: 0.7, film: 0.2, width: 13 });
// Cliffs, warm, stepping down to the pool.
h.ground(s, blob([[-30, -30, 1], [330, -30, 1], [352, 160], [318, 330], [356, 470], [300, 640], [330, 800], [260, 900, 1], [-30, 900, 1]]), ["#e58a72", "#ee9f82", "#d67468", "#f3b494"], { seed: "left cliff", angle: 1.35, busy: 0.55, chalk: 0.7, without: bare });
h.ground(s, blob([[660, -30, 1], [W + 30, -30, 1], [W + 30, 900, 1], [720, 900, 1], [690, 740], [716, 560], [664, 400], [700, 220]]), ["#d67468", "#e58a72", "#c4626a", "#ee9f82"], { seed: "right cliff", angle: 1.75, busy: 0.55, chalk: 0.7, without: bare });
h.loose(s, [curve([[60, 40], [90, 220], [60, 400]]), curve([[220, 120], [200, 300], [230, 420]]), curve([[860, 80], [830, 300], [870, 470]]), curve([[930, 520], [900, 660], [930, 800]])], "#a94a5c", { seed: "cracks", width: 11, press: 0.75 });
h.ground(s, blob([[-30, 850, 1], [260, 830], [500, 846], [760, 828], [W + 30, 850, 1], [W + 30, H + 30, 1], [-30, H + 30, 1]]), ["#6cc3c4", "#8ed4cc", "#4aaebb", "#b4e4d8"], { seed: "pool", angle: 0, busy: 0.5, chalk: 0.6, without: bare });

h.thing(s, poly([[-30, 636], [356, 624], [358, 648], [-30, 662]]), ["#8a4a4e", "#9c5a56"], { seed: "plank", light: "#f3b494" });
h.thing(s, limb([[40, 658], [90, 760]], [15, 13]), ["#7a3f48"], { seed: "prop", light: false });
h.rub(s, blob([[300, 930], [500, 896], [720, 926], [620, 968], [390, 968]]), "#ffffff", { seed: "splash", angle: 0, press: 0.75, film: 0.3, width: 12 });

const water = ["#d5f0ea", "#eefaf2", "#a9dcdc"], one = (n, hold = 1) => ({ run: { poses: Array.from({ length: n }, (_, i) => "p" + i), holds: hold, repeat: true } }), many = (n, paint) => Object.fromEntries(Array.from({ length: n }, (_, i) => ["p" + i, paint(i / n)]));
// Light that runs down a strand: three short lengths of chalk, always the same distance apart.
const running = (s, strands, p, seed, width, within) => strands.forEach((l, j) => { const pts = l.pts, n = pts.length; for (let m = 0; m < 3; m++) { const a = (((m + p + j * 0.37) % 3) / 3) * 1.24 - 0.24, i = Math.max(0, Math.floor(a * n)), k = Math.min(n, Math.floor((a + 0.24) * n)); if (k - i > 3) s.stroke({ closed: false, pts: pts.slice(i, k) }, { color: "#ffffff", width, pressure: 0.85, tooth: 0.8, taper: 0.6, seed: seed + j + "-" + m, within }); } });

// The plait. Four painted links follow each other down, and each comes back as itself four places later.
const linkLayers = [0, 1, 2, 3].map((i) => { const l = stage.layer({ w: 260, h: 200, seed: "link" + i }), side = i % 2 ? 1 : -1, X = (u) => 130 + side * u, y = 90, link = blob([[X(-14), y - 44], [X(50), y - 52], [X(96), y - 14], [X(82), y + 34], [X(20), y + 68], [X(-52), y + 62], [X(-30), y + 20]]);
  h.subject(l, link, { color: water, line, seed: "link" + i, angle: side * 0.9, light: "#ffffff", width: 6, free: 0.6 });
  h.loose(l, curve([[X(66), y - 26], [X(30), y + 14], [X(-26), y + 44]]), "#4aaebb", { seed: "link strand" + i, width: 7, press: 0.75, within: link });
  return l; });
const SLOTS = 11, under = stage.plane("first link", { depth: 1 }), over = stage.plane("plait", { depth: 3 });
const slot = (plane) => linkLayers.map((l) => plane.sprite(l, { x: 0, y: 0, anchor: [130, 90] }));
const first = slot(under), slots = Array.from({ length: SLOTS }, () => slot(over));

// Above it the river is still loose.
const loose = blob([[352, -30, 1], [660, -30, 1], [646, 120], [604, 250], [560, 330], [448, 330], [402, 250], [366, 120]]), strands = [curve([[400, -10], [420, 160], [480, 310]]), curve([[470, -10], [470, 160], [500, 310]]), curve([[540, -10], [530, 160], [510, 310]]), curve([[610, -10], [580, 160], [530, 310]])], lights = [curve([[435, -20], [446, 160], [490, 322]]), curve([[505, -20], [500, 160], [505, 322]]), curve([[576, -20], [556, 160], [520, 322]]), curve([[376, -20], [398, 170], [470, 322]]), curve([[634, -20], [606, 170], [540, 322]])];
const high = stage.plane("loose", { depth: 2 }); h.subject(high, loose, { color: water, line, seed: "loose water", angle: 1.5, light: "#ffffff", width: 6 }); h.loose(high, strands, "#4aaebb", { seed: "strands", width: 9, press: 0.8, within: loose });
stage.actor({ plane: stage.plane("running", { depth: 2.5 }), at: [0, 0], sheet: { box: { w: W, h: 400 }, anchor: [0, 0], poses: many(24, (p) => (q) => running(q, lights, p * 3, "run", 9, loose)) }, clips: one(24) }).play("run");

// The end of the plait, and its ribbon, in the wind of the fall.
const tail = (p) => (s) => {
  const a = Math.sin(p * TAU) * 11, b = Math.sin(p * TAU - 0.9) * 9, D = (x, y) => [x + a * Math.max(0, (y - 786) / 126), y];
  const t = blob([[474, 786, 1], [534, 786, 1], D(566, 850), D(610, 912), D(520, 900), D(500, 930), D(470, 900), D(396, 914), D(446, 850)]);
  h.subject(s, t, { color: water, line, seed: "tail", angle: 1.5, light: "#ffffff", width: 6 });
  h.loose(s, [curve([[490, 800], D(470, 860), D(430, 906)]), curve([[508, 800], D(508, 860), D(500, 920)]), curve([[522, 800], D(540, 860), D(584, 904)])], "#4aaebb", { seed: "tail strands", width: 8, press: 0.8, within: t });
  running(s, [curve([[498, 796], D(486, 860), D(452, 908)]), curve([[514, 796], D(524, 860), D(546, 902)])], p * 3, "tail run", 7, t);
  h.subject(s, [limb([[474, 784], [430, 760 + b], [416, 790 + b], [470, 792]], [12, 24, 22, 10]), limb([[534, 784], [580, 762 - b], [592, 792 - b], [538, 792]], [12, 24, 22, 10]), blob([[470, 772], [504, 762], [538, 772], [536, 796], [504, 804], [472, 796]])], { color: ["#f3b63a", "#f9c95a"], line, seed: "ribbon", light: false, free: 0.6 });
};
stage.actor({ plane: stage.plane("tail", { depth: 4 }), at: [0, 0], sheet: { box: { w: W, h: H }, anchor: [0, 0], poses: many(18, tail) }, clips: one(18, 2) }).play("run");

// The hairdresser. Her hands go round each other, once for every two links, each with a strand in it.
const skin = skins[4].base, dress = ["#3b4fa0", "#4c62b4"];
const girl = (p) => (s) => {
  const lean = 3 * Math.sin(p * TAU * 2), bob = 2 * Math.cos(p * TAU * 2), X = (x) => x + lean, spot = (o) => { const a = (p + o) * TAU; return [440 + 24 * Math.sin(a), 509 - 35 * Math.cos(a)]; }, A = spot(0), B = spot(0.5), blink = p > 0.44 && p < 0.52;
  const strand = (P, id) => { const l = [curve([[500, P[1] - 30], [474, P[1] - 20], [P[0] + 6, P[1]], [472, P[1] + 22], [500, P[1] + 34]])]; s.stroke(l, { color: "#eefaf2", width: 15, pressure: 1, tooth: 0.3, taper: 0.5, seed: "lock" + id }); s.stroke(l, { color: "#4aaebb", width: 6, pressure: 0.8, tooth: 0.6, taper: 0.5, seed: "lock line" + id }); };
  const arm = (from, P, sag, id) => { h.subject(s, limb([from, [(from[0] + P[0]) / 2, (from[1] + P[1]) / 2 + sag], P], [18, 15, 12]), { color: skin, line, seed: id, light: false, free: 0.4 }); s.wash(ellipse(P[0] + 4, P[1], 8, 7.5), { color: skin, patches: 0, seed: id + "hand" }); };
  h.subject(s, [limb([[276, 580], [270, 604], [268, 628]], [19, 16, 15]), limb([[304, 580], [308, 604], [312, 626]], [19, 16, 15])], { color: skin, line, seed: "legs", light: false, free: 0.5 });
  strand(B, "b"); arm([X(300), 506], B, 14, "arm 2");
  h.subject(s, blob([[X(272), 486], [X(294), 476], [X(314), 488], [336 - lean, 588, 1], [292 - lean, 600], [246 - lean, 590, 1]]), { color: dress, line, seed: "dress", light: "#8fa2dc", free: 0.5, width: 5.5 });
  strand(A, "a"); arm([X(306), 496], A, 10, "arm");
  const x = (v) => v + lean * 1.4, y = (v) => v + bob;
  h.subject(s, ellipse(x(296), y(446), 32, 32), { color: skin, line, seed: "head", light: false, free: 0.3 });
  h.thing(s, union([blob([[x(316), y(420)], [x(292), y(406)], [x(264), y(420)], [x(256), y(452)], [x(272), y(474)], [x(280), y(446)], [x(298), y(430)]]), ellipse(x(262) - lean * 0.5, y(408) + bob * 0.5, 20, 19)]), ["#1f1a3a", "#332a56"], { seed: "hair", light: "#5a4c84" });
  if (blink) s.stroke(arc(x(314), y(444), 6, 4, 0.2, 2.9), { color: "#1a1230", width: 4, tooth: 0.1, seed: "eye" }); else s.dabs([[x(314), y(446)]], { color: "#1a1230", size: 6, squash: 0.95, tooth: 0, seed: "eye" });
  h.rub(s, ellipse(x(306), y(460), 8, 5), "#d0503f", { seed: "cheek", press: 0.8, width: 4 });
};
stage.actor({ plane: stage.plane("girl", { depth: 5 }), at: [0, 0], sheet: { box: { w: 620, h: 700 }, anchor: [0, 0], poses: many(36, girl) }, clips: one(36) }).play("run");

// Rings on the pool, mist off it, drops back into it.
const pool = stage.plane("rings", { depth: 1.5 }), ringLayers = [0, 1, 2].map((i) => { const l = stage.layer({ w: 700, h: 170, seed: "ring" + i }); [[-0.2, 1.1], [1.5, 2.9], [3.3, 4.4], [4.9, 5.9]].forEach(([a, b], j) => l.stroke(arc(350, 85, 300, 52, a + i * 0.3, b + i * 0.3), { color: j % 2 ? "#ffffff" : "#e4f8f0", width: 11, pressure: 0.75, tooth: 0.9, taper: 0.7, wobble: 4, seed: "r" + j })); return l; });
const rings = Array.from({ length: 6 }, (_, i) => ({ t: i / 6, q: pool.sprite(ringLayers[i % 3], { x: 506, y: 926, anchor: [350, 85] }) }));
const r = makeRng("spray"), air = stage.plane("air", { depth: 6 }), puff = [0, 1].map((i) => { const l = stage.layer({ w: 420, h: 300, seed: "puff" + i }); l.wash(ellipse(210, 150, 82, 46), { color: "#fffaf0", soft: 40, patches: 0, mottle: 0.15, pooling: 0, family: 0, angle: 0.4 + i, seed: "puff" }); return l; });
const mist = Array.from({ length: 9 }, (_, i) => ({ t: i / 9, x: r.range(300, 710), d: r.range(-70, 70), k: r.range(0.6, 1), q: air.sprite(puff[i % 2], { x: 0, y: 0, anchor: [210, 150], opacity: 0 }) }));
const dot = [6, 9, 12].map((size, i) => { const l = stage.layer({ w: 34, h: 34, seed: "drop" + i }); l.dabs([[17, 17]], { color: i ? "#ffffff" : "#d5f0ea", size, squash: 0.85, tooth: 0.22, seed: "d" }); return l; });
const drops = Array.from({ length: 26 }, (_, i) => ({ t: r(), n: r.pick([3, 4, 5]), x: r.range(420, 590), vx: r.range(-130, 130), up: r.range(25, 105), q: air.sprite(dot[i % 3], { x: 0, y: 0, anchor: [17, 17] }) }));

const kOf = (y) => 1 - ((y - 332) / 50) * 0.045, clamp = (v) => Math.max(0, Math.min(1, v));
const place = (q, y, on, opacity = 1) => { const end = clamp((y - 736) / 46); q.visible = on; q.x = 504; q.y = y + 0; q.scaleX = kOf(y) * (1 - 0.66 * end); q.scaleY = 1 - 0.66 * end; q.opacity = opacity; };
stage.loop({ seconds: SECONDS, fps: FPS, update({ phase }) {
  const go = phase * 4, step = Math.floor(go + 1e-9), part = go - step;
  slots.forEach((set, j) => { const y = 282 + (j + part) * 50, who = (((j - 1 - step) % 4) + 4) % 4; set.forEach((q, i) => place(q, y, i === who && y < 786, j === 0 ? part * part : 1)); if (j === 0) first.forEach((q, i) => place(q, y, i === who)); });
  rings.forEach(({ t, q }) => { const e = (t + phase * 2) % 1; q.scaleX = 0.28 + e * 0.95; q.scaleY = 0.3 + e * 0.8; q.opacity = Math.min(1, e * 5) * (1 - e) ** 1.2; });
  mist.forEach((m) => { const e = (m.t + phase) % 1; m.q.x = m.x + m.d * e + 10 * Math.sin((e + m.t) * TAU); m.q.y = 905 - 230 * e; m.q.scaleX = m.q.scaleY = m.k * (0.7 + 0.8 * e); m.q.opacity = 0.62 * Math.sin(Math.PI * e) ** 1.3; });
  drops.forEach((d) => { const e = (d.t + phase * d.n) % 1; d.q.x = d.x + d.vx * e; d.q.y = 908 - d.up * 4 * e * (1 - e) + 14 * e; d.q.opacity = Math.min(1, e * 8, (1 - e) * 5); });
} }).play();
