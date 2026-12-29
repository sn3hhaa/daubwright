// Bringing the Clouds Down: on a clear morning a shepherd leads the clouds home over the pass.
import { arc, blob, bounds, createStage, curve, ellipse, limb, makeRng, place, poly, quadruped, rect, scatter, skins, union } from "./engine/index.js";
import { hand } from "./engine/hand.js";

const W = 1000, H = 1000;
const s = await createStage({ width: W, height: H, seed: "cloud-shepherd", paper: "#fdf8ec" }), h = hand(s), bare = h.bare({ amount: 0.8, seed: "torn" });
const line = "#1d3f94";
// Pale places stay clean: neighbours laid side by side, no grey between them.
const pale = (shape, color, seed, angle = 0) => {
  const b = bounds(shape), r = makeRng(seed);
  s.wash(shape, { color, family: 0, patches: 0, mottle: 0.06, variation: 1, pooling: 0.1, rough: 0.8, wobble: 8, angle, seed, without: bare });
  for (let i = 0; i < 9; i++) { const x = b.x + b.w * (i + r()) / 9, y = b.y + b.h * r(), l = Math.min(b.w, b.h) * r.range(0.4, 0.8); s.wash(blob(Array.from({ length: 9 }, (_, j) => { const t = j / 9 * Math.PI * 2, m = r.range(0.6, 1.2), u = Math.cos(t) * l * m, v = Math.sin(t) * l * 0.42 * m; return [x + u * Math.cos(angle) - v * Math.sin(angle), y + u * Math.sin(angle) + v * Math.cos(angle)]; })), { color: color[i % color.length], family: 0, patches: 0, mottle: 0.06, pooling: 0.15, opacity: 0.75, soft: i % 3 ? 16 : 1, rough: 0.8, wobble: 7, seed: seed + i, within: shape, without: bare }); }
};

pale(rect(-30, -30, W + 60, 700), ["#a9d8f2", "#c4e6f4", "#8fc9ee", "#d9f0f4"], "clear sky", -0.15);
h.rub(s, blob([[560, 40], [820, 20], [1010, 120], [860, 190], [640, 140]]), "#fff6cf", { seed: "sun from the right", angle: -0.5, press: 0.7, film: 0.35, width: 15, without: bare });

// Two ranges: far ones all light, the big one blue with snow.
h.thing(s, blob([[-40, 700, 1], [-40, 400, 1], [90, 310, 1], [180, 390, 1], [260, 340, 1], [420, 520, 1], [560, 420, 1], [700, 330, 1], [800, 410, 1], [900, 300, 1], [1040, 420, 1], [1040, 700, 1]]), ["#8bb8e2", "#9dc6e8", "#7aa9da"], { seed: "far range", angle: 0.9, light: "#e8f4f6" });
const peak = blob([[60, 800, 1], [190, 610, 1], [270, 470, 1], [330, 400, 1], [420, 210, 1], [470, 130, 1], [540, 230, 1], [590, 300, 1], [640, 340, 1], [740, 520, 1], [860, 640, 1], [960, 800, 1]]);
h.ground(s, peak, ["#3f6fc4", "#5584d0", "#3059ae", "#6f9bdc"], { seed: "peak", angle: 1.0, busy: 0.5, chalk: 0.6 });
const snow = blob([[470, 126, 1], [540, 228, 1], [592, 298, 1], [642, 338, 1], [700, 440, 1], [640, 420], [610, 470, 1], [560, 390], [520, 470, 1], [480, 370], [430, 440, 1], [410, 330], [350, 400, 1], [420, 208, 1]]);
s.wash(snow, { color: ["#ffffff", "#f3f8fc"], family: 0, patches: 0, mottle: 0.1, pooling: 0.1, rough: 0.9, wobble: 5, seed: "snow" });
h.rub(s, blob([[410, 230], [466, 140], [470, 330], [430, 420], [370, 390]]), "#8fb4e8", { seed: "snow in shade", angle: 1.1, press: 0.75, film: 0.35, width: 10, within: snow });
h.rub(s, blob([[600, 480], [740, 540], [860, 680], [700, 700], [620, 600]]), "#a8c8f0", { seed: "lit rock", angle: 0.95, press: 0.75, film: 0.1, width: 12, within: peak });
s.contour(peak, { color: line, width: 6, breaks: 0.35, tooth: 0.7, slip: 6, seed: "peak line", within: rect(300, 0, 500, 620) });

// The path down, in spring grass.
h.ground(s, blob([[-30, 720, 1], [160, 690], [380, 740], [620, 700], [840, 650], [W + 30, 600, 1], [W + 30, H + 30, 1], [-30, H + 30, 1]]), ["#a6d68e", "#c3e4a0", "#8cc884", "#e2f0b4"], { seed: "spring slope", angle: -0.12, busy: 0.5, chalk: 0.7, without: bare });
s.wash(limb([[1030, 700], [860, 740], [700, 780], [560, 850], [470, 930], [440, 1030]], [16, 22, 32, 52, 84, 120]), { color: ["#fff6d8", "#fdeec0"], family: 0, patches: 0, mottle: 0.1, rough: 0.8, seed: "path", without: bare });
const gr = makeRng("grass");
[[90, 830, 8], [240, 940, 9], [700, 940, 9], [900, 860, 8], [60, 980, 8]].forEach(([x, y, n], i) => s.stroke(Array.from({ length: n }, (_, k) => { const t = k / n - 0.5, l = 26 + 34 * gr(); return curve([[x + t * 70, y], [x + t * 84, y - l * 0.6], [x + t * 116, y - l]]); }), { color: i % 2 ? "#fffbe0" : "#4f9a68", width: 7, pressure: 0.7, tooth: 0.9, taper: 0.5, seed: "grass" + i }));

// The flock. They keep their shape only loosely.
const cloud = (x, y, k, id, dir = 1) => {
  const X = (u) => x - dir * u * k, Y = (v) => y + v * k, body = union([ellipse(X(0), Y(0), 62 * k, 44 * k), ellipse(X(-46), Y(8), 42 * k, 34 * k), ellipse(X(46), Y(6), 44 * k, 36 * k), ellipse(X(-20), Y(-30), 40 * k, 34 * k), ellipse(X(26), Y(-32), 42 * k, 34 * k)], { smooth: 2 });
  h.rub(s, ellipse(x, y + 74 * k, 90 * k, 13 * k), "#5fa070", { seed: id + "shade", angle: 0, press: 0.6, film: 0.35, width: 8 });
  s.wash([limb([[X(-34), Y(30)], [X(-36), Y(72)]], [11 * k, 9 * k]), limb([[X(-8), Y(34)], [X(-6), Y(74)]], [11 * k, 9 * k]), limb([[X(26), Y(34)], [X(28), Y(74)]], [11 * k, 9 * k]), limb([[X(48), Y(28)], [X(54), Y(70)]], [11 * k, 9 * k])], { color: "#4c74c0", patches: 0, seed: id + "legs" });
  h.subject(s, body, { color: ["#ffffff", "#f6f9fb"], line, seed: id + "wool", light: false, width: Math.max(4.5, 6 * k), free: 0.8 });
  s.wash(body, { color: ["#ffffff", "#fbfcfb"], family: 0, patches: 0, mottle: 0.08, pooling: 0.1, wobble: 3, opacity: 0.8, seed: id + "clean", within: body });
  h.rub(s, blob([[X(-80), Y(10)], [X(0), Y(24)], [X(80), Y(8)], [X(50), Y(40)], [X(-50), Y(40)]]), "#a9cdf0", { seed: id + "under", angle: 0.1, press: 0.7, film: 0.35, width: 9, within: body });
  h.subject(s, union([ellipse(X(88), Y(-8), 25 * k, 20 * k), limb([[X(76), Y(-20)], [X(58), Y(-14)]], [12 * k, 5 * k])], { smooth: 1 }), { color: ["#5b82cc", "#6f95d8"], line, seed: id + "face", light: false, free: 0.4 });
  s.dabs([[X(94), Y(-12)]], { color: "#ffffff", size: 7 * k, squash: 0.95, tooth: 0, seed: id + "eye" });
};
cloud(828, 672, 0.42, "e"); cloud(714, 690, 0.55, "d"); cloud(596, 706, 0.66, "c");
cloud(716, 800, 0.9, "b"); cloud(430, 776, 0.98, "a");
// One that has not quite come down yet.
{ const b = union([ellipse(270, 250, 74, 40), ellipse(214, 262, 46, 28), ellipse(330, 260, 52, 30), ellipse(248, 222, 44, 34), ellipse(296, 224, 38, 30)]); h.subject(s, b, { color: ["#ffffff", "#f6f9fb"], line, seed: "straggler", light: false, width: 5, free: 0.9 }); h.rub(s, blob([[190, 268], [270, 280], [370, 264], [330, 290], [220, 290]]), "#a9cdf0", { seed: "straggler under", angle: 0.05, press: 0.7, film: 0.35, width: 9, within: b }); h.subject(s, union([ellipse(180, 252, 20, 16), limb([[190, 242], [204, 246]], [10, 4])], { smooth: 1 }), { color: ["#5b82cc"], line, seed: "straggler face", light: false, free: 0.4 }); s.dabs([[174, 249]], { color: "#ffffff", size: 6, squash: 0.95, tooth: 0, seed: "straggler eye" }); s.wash([limb([[236, 286], [230, 318]], [9, 7]), limb([[262, 288], [260, 322]], [9, 7]), limb([[304, 288], [312, 318]], [9, 7])], { color: "#4c74c0", patches: 0, seed: "dangling" }); }

// She goes first, and does not look back; they know the way.
h.rub(s, ellipse(246, 912, 80, 12), "#5fa070", { seed: "her shade", angle: 0, press: 0.65, width: 8 });
const skin = skins[2].base;
h.subject(s, [limb([[250, 856], [262, 884], [270, 908]], [20, 17, 15]), limb([[228, 856], [218, 884], [210, 908]], [20, 17, 15])], { color: ["#3b57a6"], line, seed: "legs", light: false, free: 0.5 });
s.stroke(curve([[178, 910], [180, 800], [178, 712], [196, 690], [212, 706]]), { color: "#7a4a2c", width: 9, pressure: 1, tooth: 0.3, taper: 0.1, seed: "crook" });
h.subject(s, blob([[214, 778], [240, 764], [266, 780], [292, 866, 1], [240, 880], [194, 864, 1]]), { color: ["#f08a3e", "#f6a35c"], line, seed: "poncho", light: "#ffd2a0", free: 0.7, width: 5.5 });
s.stroke(curve([[204, 838], [242, 850], [284, 838]]), { color: "#fff3d8", width: 8, tooth: 0.5, seed: "poncho band" });
h.subject(s, limb([[222, 792], [200, 806], [182, 800]], [18, 15, 12]), { color: ["#f08a3e"], line, seed: "arm", light: false, free: 0.5 });
h.subject(s, ellipse(236, 736, 30, 30), { color: skin, line, seed: "head", light: false, free: 0.4 });
h.thing(s, [blob([[206, 730], [212, 700], [240, 690], [266, 706], [270, 734], [250, 720], [226, 722]]), limb([[262, 726], [280, 760], [274, 800]], [15, 13, 5])], ["#3a2436", "#53344c"], { seed: "hair", light: false });
h.subject(s, blob([[192, 716], [216, 706], [222, 680], [254, 676], [262, 704], [286, 712], [240, 722]]), { color: ["#fff1cc", "#f6dda4"], line, seed: "hat", light: false, free: 0.5 });
s.dabs([[220, 740]], { color: "#1b1533", size: 6, squash: 0.95, tooth: 0, seed: "eye" });
h.rub(s, ellipse(228, 750, 8, 5), "#ef6a54", { seed: "cheek", press: 0.85, width: 4 });
s.render();
