// Under the Edge of the Sea: on a bright morning a child lifts the hem of the sea, and finds who is still asleep there.
import { arc, blob, bounds, createStage, curve, ellipse, limb, makeRng, place, poly, quadruped, rect, scatter, skins, union } from "./engine/index.js";
import { hand } from "./engine/hand.js";

const W = 1000, H = 1000;
const s = await createStage({ width: W, height: H, seed: "sea-hem", paper: "#fbf3e2" }), h = hand(s), bare = h.bare({ amount: 0.8, seed: "torn" });
const line = "#123f7a";

// Pale places stay clean: one family of colour, brushed, with crayon over it.
const pale = (shape, color, seed, angle = 0) => {
  const b = bounds(shape), r = makeRng(seed);
  s.wash(shape, { color, family: 0, patches: 0, mottle: 0.06, variation: 1, pooling: 0.1, rough: 0.8, wobble: 8, angle, seed, without: bare });
  for (let i = 0; i < 9; i++) { const x = b.x + b.w * (i + r()) / 9, y = b.y + b.h * r(), l = Math.min(b.w, b.h) * r.range(0.4, 0.8); s.wash(blob(Array.from({ length: 9 }, (_, j) => { const t = j / 9 * Math.PI * 2, m = r.range(0.6, 1.2), u = Math.cos(t) * l * m, v = Math.sin(t) * l * 0.42 * m; return [x + u * Math.cos(angle) - v * Math.sin(angle), y + u * Math.sin(angle) + v * Math.cos(angle)]; })), { color: color[i % color.length], family: 0, patches: 0, mottle: 0.06, pooling: 0.15, opacity: 0.75, soft: i % 3 ? 16 : 1, rough: 0.8, wobble: 7, seed: seed + i, within: shape, without: bare }); }
};

pale(rect(-30, -30, W + 60, 260), ["#ffe9cf", "#ffdcc4", "#fff3df"], "morning", -0.05);
h.rub(s, blob([[80, 90], [320, 50], [520, 84], [380, 130], [150, 132]]), "#ffffff", { seed: "cloud", angle: -0.2, press: 0.8, film: 0.4, width: 13 });
h.loose(s, curve([[70, 128], [110, 70], [200, 74], [260, 30], [370, 36], [420, 74], [520, 78], [560, 122]]), "#f59a86", { seed: "cloud line", width: 7, press: 0.7 });
pale(rect(-30, 640, W + 60, 400), ["#fbdfae", "#fde9c6", "#f7d29c"], "sand", 0.05);
h.rub(s, blob([[-20, 880], [300, 850], [560, 900], [340, 960], [-20, 960]]), "#f2b987", { seed: "sand warm", angle: 0.08, press: 0.62, film: 0.25, width: 13, without: bare });
h.rub(s, blob([[300, 780], [640, 760], [960, 800], [900, 850], [480, 850]]), "#d9a878", { seed: "wet sand", angle: 0.03, press: 0.6, width: 12 });

// The sea: one cloth, with a hem.
const hem = [[-40, 752], [90, 776], [220, 744], [360, 768], [470, 722], [566, 652], [644, 566], [708, 652], [792, 724], [880, 766], [950, 742], [1040, 770]];
const under = blob([[360, 764, 1], [476, 706], [644, 572, 1], [790, 712], [880, 764, 1], [760, 800], [600, 806], [440, 796]]);
h.ground(s, under, ["#0f5f8c", "#1a749c", "#0b4b78"], { seed: "underside", angle: 0.3, busy: 0.1, chalk: 0.1 });
h.rub(s, blob([[380, 770], [600, 742], [820, 772], [700, 800], [480, 798]]), "#e9c795", { seed: "floor in there", angle: 0.02, press: 0.6, film: 0.7, width: 12, within: under });

// Who is still asleep: a very small whale.
const c0 = (l) => l.map((q) => place(q, { ox: 600, oy: 780, scale: 0.78, x: -6, y: 0 }));
const calf = union(c0([blob([[392, 762], [396, 706], [440, 666], [508, 662], [566, 690], [606, 740], [596, 774], [500, 788], [424, 786]]), limb([[584, 752], [630, 758], [652, 728]], [44, 24, 16]), blob([[652, 734], [628, 712], [626, 690], [650, 700], [674, 686], [680, 708], [664, 730]])]), { smooth: 1 });
h.subject(s, calf, { color: ["#a9cfe0", "#c2deE6", "#8fbcd6"], line, seed: "calf", light: "#eaf6f4", angle: 0.2, width: 6, free: 0.6 });
h.thing(s, c0([blob([[398, 762], [430, 742], [500, 752], [540, 776], [480, 786], [424, 784]])]), ["#f4f4ea", "#e4eeea"], { seed: "belly", light: false });
s.stroke(c0([arc(450, 722, 13, 9, 0.3, 2.85)])[0], { color: line, width: 6, tooth: 0.15, seed: "lid" });
h.rub(s, c0([ellipse(482, 736, 15, 10)])[0], "#f08c7c", { seed: "cheek", press: 0.85, width: 6 });

const sea = blob([[-40, 188, 1], [300, 182], [700, 190], [1040, 184, 1], ...[...hem].reverse().map((p, i, l) => (i === 0 || i === l.length - 1 || (p[0] === 600)) ? [...p, 1] : p)]);
h.ground(s, sea, ["#2fa3bd", "#4bb9c6", "#1f8bb0", "#7fd0cc"], { seed: "sea", angle: 0, busy: 0.55, chalk: 0.6, without: bare });
h.rub(s, blob([[-30, 196], [1030, 190], [1030, 260], [500, 290], [-30, 264]]), "#1c6fa6", { seed: "deep water", angle: 0.01, press: 0.7, film: 0.5, width: 14, within: sea });
h.rub(s, blob([[600, 250], [820, 230], [900, 330], [760, 420], [620, 360]]), "#fff6d6", { seed: "sun on it", angle: 0, press: 0.72, film: 0.1, width: 10, within: sea });
h.loose(s, [curve([[40, 380], [170, 350], [300, 384], [420, 362]]), curve([[120, 520], [240, 492], [380, 520]]), curve([[760, 480], [860, 456], [980, 484]]), curve([[30, 640], [150, 618], [280, 650]])], "#dff6ee", { seed: "waves", width: 11, press: 0.8, within: sea });
// Folds running up from her hand, like any cloth held at one point.
s.wash([limb([[632, 574], [572, 516], [480, 484]], [3, 17, 2]), limb([[644, 560], [636, 480], [604, 400]], [3, 19, 2]), limb([[656, 566], [716, 502], [800, 470]], [3, 17, 2])], { color: ["#1b7fa9", "#2389b0"], soft: 5, opacity: 0.8, patches: 0, family: 0, seed: "folds" });
h.loose(s, [curve([[636, 556], [596, 488], [534, 438]]), curve([[650, 554], [678, 478], [736, 420]])], "#a9e2de", { seed: "fold light", width: 8, press: 0.7, within: sea });
s.wash(limb(hem, [22, 30, 20, 26, 20, 17, 16, 17, 21, 28, 20, 26]), { color: ["#ffffff", "#f3f8ee"], rough: 0.9, crumble: 0.4, patches: 0, seed: "foam" });
h.touches(s, curve([[-10, 730], [220, 720], [340, 730]]), 12, ["#ffffff", "#e9f7ef"], { seed: "spray", size: [7, 18] });
h.touches(s, curve([[880, 730], [1000, 740]]), 7, ["#ffffff", "#e9f7ef"], { seed: "spray 2", size: [7, 16] });

// She has it by one corner.
h.rub(s, blob([[680, 868], [800, 856], [900, 872], [760, 890]]), "#c08a5e", { seed: "her shade", angle: 0.03, press: 0.75 });
const skin = skins[3].base;
h.subject(s, [limb([[722, 790], [716, 832], [712, 874]], [24, 20, 17]), limb([[760, 790], [768, 832], [772, 872]], [24, 20, 17])], { color: skin, line, seed: "legs", light: false, free: 0.5 });
h.subject(s, [limb([[712, 874], [696, 880]], [17, 13]), limb([[772, 872], [756, 880]], [17, 13])], { color: skin, line, seed: "feet", light: false, free: 0.4 });
h.subject(s, blob([[704, 706], [742, 696], [778, 710], [788, 800, 1], [742, 812], [694, 800, 1]]), { color: ["#f4715c", "#f98d72"], line, seed: "swimsuit", light: "#ffc0a4", free: 0.7, width: 5.5 });
s.stroke([curve([[700, 742], [742, 748], [782, 742]]), curve([[696, 774], [742, 780], [786, 774]])], { color: "#fff3e0", width: 9, tooth: 0.5, seed: "stripes" });
h.subject(s, limb([[718, 716], [676, 660], [648, 592]], [21, 18, 15]), { color: skin, line, seed: "lifting arm", light: false, free: 0.5 });
h.subject(s, limb([[772, 722], [800, 756], [786, 786]], [20, 16, 13]), { color: skin, line, seed: "other arm", light: false, free: 0.5 });
h.subject(s, ellipse(738, 656, 39, 38), { color: skin, line, seed: "head", light: false, free: 0.4 });
h.thing(s, union([blob([[720, 624], [744, 610], [776, 624], [788, 658], [770, 694], [756, 670], [744, 640]]), ellipse(786, 616, 21, 20)]), ["#3a2440", "#54345a"], { seed: "hair", light: "#7a527a" });
s.dabs([[714, 658]], { color: "#241433", size: 7, squash: 0.95, tooth: 0, seed: "eye" });
h.rub(s, ellipse(728, 674, 9, 6), "#e0605a", { seed: "her cheek", press: 0.85, width: 4 });
s.render();
