// The Mountain Was Cold: on a snowy night a child wraps a scarf round a sleeping mountain, and it leans its cheek towards her.
import { arc, blob, bounds, createStage, curve, ellipse, limb, makeRng, place, rect, skins, union } from "./engine/index.js";
import { hand } from "./engine/hand.js";

const W = 1000, H = 1000, line = "#1c2f6b";
const s = await createStage({ width: W, height: H, seed: "cold-mountain", paper: "#fbf3e6" }), h = hand(s), bare = h.bare({ amount: 0.8, seed: "torn" });
const pale = (shape, color, seed, angle = 0, o = {}) => {
  const b = bounds(shape), r = makeRng(seed);
  s.wash(shape, { color, family: 0, patches: 0, mottle: 0.08, variation: 1, pooling: 0.15, rough: 0.8, wobble: 7, angle, seed, ...o });
  for (let i = 0; i < 9; i++) { const x = b.x + b.w * (i + r()) / 9, y = b.y + b.h * r(), l = Math.min(b.w, b.h) * r.range(0.3, 0.6); s.wash(blob(Array.from({ length: 9 }, (_, j) => { const t = j / 9 * Math.PI * 2, m = r.range(0.6, 1.2), u = Math.cos(t) * l * m, v = Math.sin(t) * l * 0.42 * m; return [x + u * Math.cos(angle) - v * Math.sin(angle), y + u * Math.sin(angle) + v * Math.cos(angle)]; })), { color: color[i % color.length], family: 0, patches: 0, mottle: 0.08, pooling: 0.2, opacity: 0.7, soft: i % 3 ? 14 : 1, rough: 0.8, wobble: 7, seed: seed + i, within: shape, ...o }); }
};

// Late dusk, pink to the edge of the page, and snow on the way.
pale(rect(-30, -30, W + 60, H + 60), ["#f08aa0", "#f7a3a8", "#e8779a", "#fbb9ae"], "rose dusk", -0.15, { without: bare });
h.rub(s, blob([[30, 150], [260, 80], [420, 110], [300, 190], [80, 220]]), "#ffd9cc", { seed: "cloud", angle: -0.2, press: 0.75, film: 0.15, width: 14 });
h.rub(s, blob([[760, 90], [940, 60], [1010, 150], [860, 190]]), "#ffd9cc", { seed: "cloud 2", angle: -0.2, press: 0.75, film: 0.15, width: 14 });

// The mountain: one big soft shape with its head on one side.
const m = blob([[70, 960], [120, 720], [176, 560], [212, 400], [270, 250], [372, 160], [480, 164], [566, 226], [636, 330], [700, 470], [790, 620], [900, 800], [950, 960]]);
h.subject(s, m, { color: ["#5f86d6", "#7499e0", "#4c72c6"], line, seed: "mountain", light: "#a9c4f4", angle: 1.1, width: 9, free: 0.7 });
h.rub(s, blob([[560, 280], [640, 380], [760, 600], [880, 820], [760, 860], [640, 640]]), "#3a58ae", { seed: "shaded side", angle: 1.05, press: 0.75, film: 0.3, width: 13, within: m });
h.rub(s, blob([[190, 760], [330, 720], [420, 860], [300, 940], [150, 920]]), "#9dbcf2", { seed: "lit foot", angle: 1.2, press: 0.7, film: 0.1, width: 13, within: m });
// Its snow, worn like a nightcap.
const cap = blob([[196, 420], [266, 236], [370, 148], [484, 152], [574, 216], [634, 318], [594, 352], [560, 316], [520, 352], [470, 300], [414, 344], [364, 300], [318, 356], [276, 340], [236, 430]]);
s.wash(cap, { color: ["#ffffff", "#f4f8ff"], family: 0, patches: 0, mottle: 0.1, pooling: 0.1, rough: 0.8, wobble: 5, seed: "cap", within: m });
h.rub(s, blob([[480, 170], [580, 230], [620, 320], [540, 300], [470, 240]]), "#b9cdf4", { seed: "cap shade", angle: 0.9, press: 0.7, film: 0.3, width: 11, within: cap });
s.contour(cap, { color: line, width: 6, breaks: 0.35, tooth: 0.6, slip: 5, seed: "cap line", within: m });
// Asleep, and pleased about something.
s.stroke([arc(326, 440, 40, 27, 0.25, 2.9), arc(500, 446, 40, 27, 0.25, 2.9)], { color: line, width: 12, tooth: 0.25, taper: 0.4, pressure: 1, seed: "lids" });
s.stroke(arc(414, 496, 34, 22, 0.35, 2.8), { color: line, width: 10, tooth: 0.25, taper: 0.4, pressure: 1, seed: "smile" });
h.rub(s, ellipse(272, 496, 42, 28), "#ff8fa0", { seed: "cheek one", press: 0.9, film: 0.4, width: 11 });
h.rub(s, ellipse(560, 502, 42, 28), "#ff8fa0", { seed: "cheek two", press: 0.9, film: 0.4, width: 11 });

// The scarf: longer than she is, by a good deal.
const wool = ["#ffc93c", "#ffd866", "#f7b52c"], band = blob([[60, 540, 1], [180, 606], [290, 640], [440, 656], [600, 640], [720, 596], [850, 520, 1], [900, 600, 1], [760, 668], [620, 722], [440, 742], [270, 722], [160, 688], [40, 630, 1]]), wide = place(m, { ox: 440, oy: 660, scale: 1.035 });
const tail = limb([[640, 672], [690, 770], [724, 850], [782, 884]], [92, 88, 80, 60]);
h.subject(s, band, { color: wool, line, seed: "scarf", light: "#fff0b8", angle: 0.1, width: 7, free: 0.6, within: wide });
s.wash(band, { color: ["#ffd04a", "#ffdc74"], family: 0, patches: 0, mottle: 0.1, pooling: 0, wobble: 3, opacity: 0.72, seed: "clean wool", within: wide });
s.stroke([[190, 612, 176, 694], [262, 636, 252, 716], [340, 648, 336, 732], [420, 656, 420, 740], [500, 654, 506, 738], [580, 644, 592, 726], [660, 620, 680, 700], [724, 598, 748, 672]].map(([a, b, c, d]) => curve([[a, b], [(a + c) / 2 + 6, (b + d) / 2], [c, d]])), { color: "#e4574a", width: 17, tooth: 0.55, taper: 0.1, pressure: 0.95, within: band, seed: "stripes" });
h.subject(s, tail, { color: wool, line, seed: "scarf tail", light: "#fff0b8", angle: 1.1, width: 7, free: 0.6 });
s.wash(tail, { color: ["#ffd04a", "#ffdc74"], family: 0, patches: 0, mottle: 0.1, pooling: 0, wobble: 3, opacity: 0.72, seed: "clean tail" });
s.stroke([[596, 716, 690, 700], [636, 780, 728, 748], [676, 846, 756, 812]].map(([a, b, c, d]) => curve([[a, b], [(a + c) / 2, (b + d) / 2 + 6], [c, d]])), { color: "#e4574a", width: 17, tooth: 0.55, taper: 0.1, pressure: 0.95, within: tail, seed: "tail stripes" });

// Snow, and the small person who noticed.
const snow = blob([[-30, 872, 1], [180, 846], [420, 884], [680, 900], [860, 872], [W + 30, 892, 1], [W + 30, H + 30, 1], [-30, H + 30, 1]]);
pale(snow, ["#ffffff", "#eef3ff", "#fff1ee"], "snow", 0.04, { without: bare });
h.rub(s, blob([[-20, 940], [300, 916], [620, 960], [400, 990], [-20, 990]]), "#b9cdf4", { seed: "blue snow 2", angle: 0.05, press: 0.42, film: 0.4, width: 20, without: bare });
h.rub(s, ellipse(858, 944, 84, 13), "#8fa9e4", { seed: "her shade", angle: 0, press: 0.75, film: 0.4, width: 8 });
const skin = skins[3].base, coat = ["#2f9c86", "#43b098"];
h.subject(s, [limb([[838, 886], [834, 938]], [28, 25]), limb([[874, 886], [882, 938]], [28, 25])], { color: ["#7a3f5c"], line, seed: "boots", light: false, free: 0.5 });
h.subject(s, blob([[826, 790], [856, 776], [886, 792], [908, 896, 1], [856, 910], [802, 896, 1]]), { color: coat, line, seed: "coat", light: "#a4e4d2", width: 6.5, free: 0.6 });
h.subject(s, limb([[838, 806], [804, 830], [770, 868]], [28, 24, 20]), { color: coat, line, seed: "arm", light: false, free: 0.5, width: 5.5 });
h.subject(s, limb([[846, 800], [806, 790], [764, 800]], [28, 24, 20]), { color: coat, line, seed: "arm two", light: false, free: 0.5, width: 5.5 });
h.subject(s, [ellipse(764, 872, 14, 13), ellipse(756, 802, 14, 13)], { color: ["#e4574a"], line, seed: "mittens", light: false, free: 0.4 });
h.subject(s, ellipse(850, 734, 43, 42), { color: skin, line, seed: "head", light: false, free: 0.4, width: 5.5 });
h.thing(s, limb([[886, 744], [914, 780], [908, 826]], [24, 24, 9]), ["#33203c", "#4c3050"], { seed: "plait", light: false });
h.subject(s, blob([[804, 726], [808, 690], [850, 668], [892, 688], [898, 726], [850, 714]]), { color: ["#e4574a", "#ee7260"], line, seed: "hat", light: false, free: 0.5, width: 5.5 });
h.subject(s, ellipse(856, 660, 19, 18), { color: ["#fff6e6"], line, seed: "bobble", light: false, free: 0.9 });
s.dabs([[826, 736]], { color: "#1c1230", size: 8.5, squash: 0.95, tooth: 0, seed: "eye" });
s.stroke(arc(822, 752, 9, 7, 0.3, 2.4), { color: "#1c1230", width: 4, tooth: 0.1, seed: "her smile" });
h.rub(s, ellipse(844, 754, 11, 8), "#ee6a5a", { seed: "her cheek", press: 0.9, width: 5 });
const r = makeRng("flakes");
s.dabs(Array.from({ length: 58 }, () => [r.range(10, 990), r.range(20, 860)]).filter(([x, y]) => !(x > 780 && y > 640) && !(x > 270 && x < 570 && y > 390 && y < 530)), { color: "#ffffff", size: [7, 17], squash: 0.85, tooth: 0.3, seed: "falling snow" });
s.render();
