// One Breath, wide: at the top of a dark meadow a child blows a dandelion, and its seeds become the Milky Way.
import { arc, blob, createStage, curve, ellipse, limb, makeRng, rect, skins, union } from "./engine/index.js";
import { hand } from "./engine/hand.js";

const W = 1920, H = 820;
const s = await createStage({ width: W, height: H, seed: "one-breath-wide", paper: "#1c2a78" }), h = hand(s);
const line = "#0c1440";

h.ground(s, rect(-60, -60, W + 120, H + 120), ["#1b2670", "#26308a", "#141c5e", "#33308c"], { seed: "still night", angle: -0.25, busy: 0, chalk: 0 });
[[-30, 0.12], [-8, -0.1], [16, 0.05], [40, -0.16], [62, 0.1]].forEach(([dy, angle], i) => s.wash(blob([[-90, 566 + dy, 1], [500, 592 + dy], [1100, 560 + dy], [2010, 474 + dy, 1], [2010, 900, 1], [-90, 900, 1]]), { color: ["#5b4fae", "#7a5fb8"], family: 0, patches: 0, pooling: 0, mottle: 0.2, soft: 34, opacity: 0.36, angle, seed: "last violet" + i }));

// The Milky Way. Every mark in it runs with the current.
const course = [[496, 494], [566, 452], [680, 398], [830, 340], [1000, 296], [1180, 274], [1370, 256], [1560, 208], [1760, 124], [2010, -10]], river = curve(course), P = river.pts, wide = (t) => 10 + 175 * Math.min(1, t * 1.25) ** 0.8 + 30 * t;
const nearest = (x, y) => { let b = 0, d = 1e9; for (let i = 0; i < P.length; i += 2) { const q = (P[i][0] - x) ** 2 + (P[i][1] - y) ** 2; if (q < d) { d = q; b = i; } } return b; };
const heading = (i) => { const a = P[Math.max(0, i - 3)], b = P[Math.min(P.length - 1, i + 3)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); }, flow = (x, y) => heading(nearest(x, y));
const at = (t, v) => { const i = Math.min(P.length - 1, Math.max(0, Math.round(t * (P.length - 1)))), a = heading(i), w = wide(t) * v; return [P[i][0] - Math.sin(a) * w, P[i][1] + Math.cos(a) * w]; };
const lane = (from, to, off, k, n = 9) => { const ts = Array.from({ length: n }, (_, i) => from + (to - from) * i / (n - 1)); return limb(ts.map((t) => at(t, typeof off === "function" ? off(t) : off)), ts.map((t, i) => Math.max(5, wide(t) * k * (from > 0.02 ? Math.sin(Math.PI * (0.12 + 0.76 * i / (n - 1))) : 1)))); };
// Its light is laid in small overlapping puffs, each turned to the current, so that the edges melt.
const pr = makeRng("puffs"), puffs = (id, n, { from = 0, to = 1, off = 0, k, long = 1.5, color, opacity, soft = 0.4, stray = 0.2 }) => { for (let i = 0; i < n; i++) { const t = from + (to - from) * (i + pr.range(-0.4, 0.4)) / (n - 1), u = Math.max(0, Math.min(1, t)), j = Math.round(u * (P.length - 1)), a = heading(j) + pr.range(-0.12, 0.12), ends = from > 0.02 ? 0.45 + 0.55 * Math.sin(Math.PI * i / (n - 1)) : 1, w = wide(u) * k * ends * pr.range(0.8, 1.2), l = w * long, [x, y] = at(u, (typeof off === "function" ? off(u) : off) + pr.range(-1, 1) * stray), c = Math.cos(a), q = Math.sin(a), z = blob(Array.from({ length: 9 }, (_, m) => { const g = m / 9 * Math.PI * 2, e = pr.range(0.82, 1.15), p = Math.cos(g) * l * e, v = Math.sin(g) * w * e; return [x + p * c - v * q, y + p * q + v * c]; })); s.wash(z, { color: color[i % color.length], family: 0, patches: 0, pooling: 0, mottle: 0.2, soft: Math.max(4, w * soft), opacity, angle: a, seed: id + i }); } };
puffs("far glow", 40, { k: 1.3, color: ["#4b49b4", "#5a50ba", "#4540a8"], opacity: 0.26, stray: 0.25 });
puffs("glow", 46, { k: 0.9, color: ["#7468cc", "#8f78d6", "#8268cc"], opacity: 0.3, stray: 0.22 });
puffs("rose", 52, { k: 0.5, color: ["#e79fc4", "#f3b0c4", "#c99be4", "#eea3bb"], opacity: 0.4, stray: 0.26 });
[[0.2, 0.5, -0.5, 0.24], [0.4, 0.76, 0.55, 0.26], [0.6, 1, -0.56, 0.3], [0.74, 1, 0.55, 0.26]].forEach(([from, to, off, k], i) => puffs("bank" + i, 12, { from, to, off, k, color: [["#f6b3c6", "#e9a0cf"], ["#e9a0cf", "#d9a4ea"], ["#f9c3bd", "#f3a9c4"], ["#d9a4ea", "#f0a8cc"]][i], opacity: 0.4, stray: 0.12 }));
puffs("heart", 60, { off: (t) => 0.1 * Math.sin(t * 9), k: 0.24, long: 2, color: ["#ffe9cf", "#ffdccb", "#fff4e0"], opacity: 0.55, stray: 0.09 });
[[0.3, 0.56, 0.24, 0.07], [0.5, 0.82, -0.14, 0.1], [0.74, 1, 0.16, 0.085]].forEach(([from, to, o, k], i) => puffs("dark lane" + i, 30, { from, to, off: (t) => o + 0.09 * Math.sin(t * 24 + i), k: k * 0.8, long: 6, soft: 0.7, color: ["#8a5fb4", "#9a68bc", "#a070bc"], opacity: 0.2, stray: 0.03 }));
const r = makeRng("current"), run = (t, len, v) => curve(Array.from({ length: 7 }, (_, i) => at(Math.min(1, t + len * i / 6), v + 0.05 * Math.sin(i))));
s.stroke(Array.from({ length: 46 }, () => run(r.range(0.06, 0.92), r.range(0.05, 0.15), (r() + r() - 1) * 0.42)), { color: ["#fff6e6", "#ffe3d6", "#ffffff"], width: 9, pressure: 0.6, tooth: 0.95, taper: 0.8, opacity: 0.8, seed: "current chalk" });
s.stroke(Array.from({ length: 26 }, () => run(r.range(0.1, 0.9), r.range(0.06, 0.14), r.pick([-1, 1]) * r.range(0.5, 0.95))), { color: ["#c3a5f0", "#f2a9cc", "#9d97ee"], width: 8, pressure: 0.5, tooth: 1, taper: 0.8, opacity: 0.7, seed: "bank chalk" });

// Stars: thick in the current, thin outside it.
const bell = () => (r() + r() + r() + r() - 2) / 1.1, dust = (n, k) => Array.from({ length: n }, () => at(r() ** 0.85, bell() * k));
s.dabs(dust(900, 1), { color: ["#ffffff", "#fff0c4", "#ffd9e4"], size: [2, 5], squash: 0.9, tooth: 0.1, seed: "fine dust" });
s.dabs(dust(230, 1.25), { color: ["#ffffff", "#fff0c4", "#ffd9d4"], size: [5, 11], squash: 0.88, tooth: 0.15, seed: "star dust" });
s.dabs(Array.from({ length: 130 }, () => [r.range(10, W - 10), r.range(10, 620)]), { color: ["#ffffff", "#cfd4ff", "#fff0c4"], size: [2, 5], squash: 0.9, tooth: 0.1, seed: "small stars" });
s.dabs([[90, 120], [230, 66], [352, 210], [150, 310], [64, 470], [560, 120], [470, 300], [760, 90], [930, 130], [1130, 60], [1330, 90], [1840, 420], [1700, 480], [1500, 520], [1270, 500], [1010, 560], [800, 560]], { color: ["#ffffff", "#fff0c4"], size: [7, 13], squash: 0.88, tooth: 0.2, seed: "other stars" });
[[640, 214, 15], [1236, 226, 20], [1610, 176, 24], [1440, 410, 16], [250, 180, 14], [936, 326, 17]].forEach(([x, y, k], i) => { s.stroke([curve([[x - k, y], [x + k, y]]), curve([[x, y - k * 1.25], [x, y + k * 1.25]])], { color: "#ffffff", width: 4, pressure: 0.8, tooth: 0.5, taper: 1, seed: "glint" + i }); s.dabs([[x, y]], { color: "#ffffff", size: k * 0.62, tooth: 0.1, seed: "glint heart" + i }); });

// Near her they are still seeds.
const seed = (x, y, a, k) => { const c = Math.cos(a), q = Math.sin(a), F = (u, v) => [x + (u * c - v * q) * k, y + (u * q + v * c) * k]; return [curve([F(-20, 0), F(0, 1), F(12, 0)]), curve([F(12, 0), F(24, -13)]), curve([F(12, 0), F(29, -5)]), curve([F(12, 0), F(29, 6)]), curve([F(12, 0), F(23, 14)])]; };
s.stroke([[540, 478, -0.5, 0.85], [578, 500, -0.2, 0.9], [574, 420, -0.8, 0.95], [634, 446, -0.4, 1.05], [622, 376, -0.8, 1], [706, 440, -0.2, 1.05], [700, 340, -0.6, 1.15], [790, 392, -0.3, 1.15], [800, 262, -0.5, 1.1], [890, 420, -0.1, 1.1]].flatMap((v) => seed(...v)), { color: "#fffaf0", width: 4.2, pressure: 0.9, tooth: 0.4, taper: 0.3, seed: "seeds" });

// The meadow, ridge behind ridge.
h.ground(s, blob([[-60, 690, 1], [300, 700], [700, 716], [1060, 676], [1420, 636], [1720, 616], [1990, 588, 1], [1990, 900, 1], [-60, 900, 1]]), ["#33408f", "#3b4798", "#2d3882"], { seed: "far ridge", angle: -0.08, busy: 0.55, chalk: 0.3 });
const g2 = makeRng("far clocks"); s.dabs(Array.from({ length: 70 }, () => { const x = g2.range(860, 1910); return [x, 716 - (x - 860) * 0.1 + g2.range(0, 60)]; }), { color: ["#cdd6ff", "#f0d9f0", "#aebcf4"], size: [4, 10], squash: 0.9, tooth: 0.8, seed: "far clocks" });
const hill = blob([[-60, 734, 1], [150, 694], [370, 666], [580, 688], [840, 742], [1160, 758], [1520, 734], [1990, 700, 1], [1990, 900, 1], [-60, 900, 1]]);
h.ground(s, hill, ["#17306a", "#1f3f7c", "#102456", "#2c5590"], { seed: "meadow", angle: 0.06, busy: 0.55, chalk: 0.5 });
const gr = makeRng("blades");
[[40, 800, 9], [215, 770, 8], [560, 800, 10], [700, 826, 9], [860, 822, 10], [1070, 830, 9], [1290, 824, 10], [1480, 830, 9], [1690, 810, 10], [1870, 826, 9]].forEach(([x, y, n], i) => s.stroke(Array.from({ length: n }, (_, k) => { const t = k / n - 0.5, l = 34 + 46 * gr(); return curve([[x + t * 90, y], [x + t * 104, y - l * 0.6], [x + t * 150 + 10, y - l]]); }), { color: ["#5c86c4", "#3d66aa", "#8fb0e0"][i % 3], width: 6.5, pressure: 0.7, tooth: 0.9, taper: 0.5, seed: "blades" + i }));
const clock = (x, y, k, id) => { s.stroke(curve([[x + 6, y + 170 * k], [x - 4, y + 80 * k], [x, y]]), { color: "#8fb0e0", width: 3 + 2 * k, tooth: 0.5, seed: id + "stem" }); h.rub(s, ellipse(x, y, 34 * k, 33 * k), "#dfe6ff", { seed: id + "fluff", press: 0.55, film: 0.4, width: 7 }); s.stroke(Array.from({ length: 13 }, (_, i) => { const a = i / 13 * Math.PI * 2; return curve([[x + Math.cos(a) * 6 * k, y + Math.sin(a) * 6 * k], [x + Math.cos(a) * 38 * k, y + Math.sin(a) * 37 * k]]); }), { color: "#ffffff", width: 2.4 + 1.6 * k, pressure: 0.8, tooth: 0.6, seed: id + "rays" }); };
[[640, 716, 0.5], [742, 742, 0.72], [985, 736, 0.6], [1108, 764, 0.95], [1236, 738, 0.55], [1370, 742, 0.8], [1450, 708, 0.5], [1590, 722, 1.15], [1700, 690, 0.6], [1812, 730, 0.9], [1890, 672, 0.62], [96, 708, 0.85], [196, 736, 0.55], [30, 756, 0.6], [880, 780, 0.55], [1486, 784, 0.6]].forEach(([x, y, k], i) => clock(x, y, k, "c" + i));

// She has taken the biggest breath she has.
{ const v = s.view({ x: 90, y: -130, seed: "her" }), skin = skins[4].base, dress = ["#f3c65a", "#f9d67c"];
h.subject(v, [limb([[262, 772], [262, 800], [264, 826]], [22, 18, 17]), limb([[296, 772], [302, 800], [308, 826]], [22, 18, 17])], { color: skin, line, seed: "legs", light: false, free: 0.5 });
h.subject(v, blob([[256, 674], [282, 662], [310, 676], [338, 782, 1], [284, 796], [226, 780, 1]]), { color: dress, line, seed: "nightdress", light: "#fff0c0", free: 0.3, width: 5.5 });
v.wash(ellipse(286, 622, 44, 43), { color: skin, patches: 0.2, pooling: 0.2, wobble: 1, rough: 0.2, seed: "head" });
v.contour(ellipse(286, 622, 44, 43), { color: line, width: 4.6, vary: 1.2, breaks: 0.05, tooth: 0.4, slip: 0.6, wobble: 1, seed: "head line" });
h.thing(v, union([ellipse(262, 594, 38, 34), ellipse(238, 624, 34, 36), ellipse(252, 656, 26, 24), ellipse(292, 580, 30, 22)]), ["#241a4e", "#33276a"], { seed: "hair", light: "#5a4c9c" });
v.stroke(arc(307, 613, 9, 6, 0.2, 2.9), { color: "#120b30", width: 5, tooth: 0.1, seed: "eye" });
h.rub(v, ellipse(293, 636, 12, 9), "#e8624e", { seed: "cheek", press: 0.9, width: 5 });
v.dabs([[314, 641]], { color: "#4a1426", size: 7, squash: 0.9, tooth: 0, seed: "small round mouth" });
v.stroke(curve([[372, 742], [380, 690], [394, 640]]), { color: "#a9c86a", width: 6, tooth: 0.3, taper: 0.1, pressure: 1, seed: "stalk" });
h.subject(v, limb([[298, 692], [338, 718], [376, 708]], [20, 16, 14]), { color: dress, line, seed: "arm", light: false, free: 0.5 });
v.wash(ellipse(379, 706, 10, 9), { color: skin, patches: 0, seed: "hand" });
h.rub(v, ellipse(394, 632, 22, 22), "#ffffff", { seed: "what is left", press: 0.7, film: 0.5, width: 6 });
v.stroke(Array.from({ length: 9 }, (_, i) => { const a = 1.2 + i / 9 * 3.9; return curve([[394 + Math.cos(a) * 4, 634 + Math.sin(a) * 4], [394 + Math.cos(a) * 27, 634 + Math.sin(a) * 27]]); }), { color: "#ffffff", width: 4, pressure: 0.85, tooth: 0.5, seed: "left rays" });
h.loose(v, curve([[342, 636], [356, 634], [368, 633]]), "#ffffff", { seed: "breath", width: 4, press: 0.6 }); }
s.render();
