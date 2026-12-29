// Close Enough to Touch: the moon has caught in a tree, and somebody small has climbed up to say hello.
import { arc, blob, createStage, curve, ellipse, limb, makeRng, poly, quadruped, rect, scatter, skins, union } from "./engine/index.js";
import { hand } from "./engine/hand.js";

const W = 1000, H = 1000;
const s = await createStage({ width: W, height: H, seed: "moon-touch", paper: "#f6ead8" }), h = hand(s), bare = h.bare({ amount: 0.9, seed: "torn" });
const line = "#2a0f33";

h.ground(s, rect(-30, -30, W + 60, H + 60), ["#4b2452", "#5b2d5e", "#3d1c48", "#6d3a68"], { seed: "night", angle: -0.3, busy: 0.1, chalk: 0.3, without: bare });
[[470, 0.2], [430, 0.26]].forEach(([r, o], i) => s.wash(ellipse(575, 440, r, r * 0.98), { color: ["#a35a76", "#c27a7c"][i], soft: 34, opacity: o + 0.14, patches: 0, seed: "halo" + i, without: bare }));
const moon = ellipse(575, 440, 368, 360);
s.wash(moon, { color: ["#fdeec6", "#fbe3ae", "#fff6dc"], family: 0, patches: 0.4, pooling: 0.4, wobble: 6, rough: 0.7, angle: -0.5, seed: "moon" });
s.wash([blob([[640, 230], [760, 220], [800, 320], [720, 380], [620, 320]]), blob([[420, 520], [520, 500], [560, 590], [470, 650], [390, 600]]), blob([[700, 560], [780, 530], [800, 620], [730, 650]]), blob([[430, 220], [500, 200], [510, 260], [450, 280]])], { color: ["#f3cf96", "#f0c48c"], soft: 14, opacity: 0.75, patches: 0, family: 0, seed: "seas" });
h.rub(s, blob([[300, 300], [480, 120], [700, 110], [640, 260], [420, 380]]), "#ffffff", { seed: "moon chalk", angle: -0.75, press: 0.8, film: 0.1, width: 13, within: moon });
h.rub(s, blob([[640, 740], [860, 620], [920, 420], [880, 640], [760, 780]]), "#e79a72", { seed: "moon shade", angle: -0.75, press: 0.75, film: 0.25, width: 12, within: moon });
s.contour(moon, { color: "#f6a873", width: 7, breaks: 0.35, tooth: 0.75, slip: 7, seed: "moon line" });

// Where the hand touches, the light rings like water.
const T = [262, 598];
s.stroke([46, 88, 138, 196].map((r) => arc(T[0], T[1], r, r * 0.96, -1.25, 1.1)), { color: ["#ef8a5e"], width: 8, pressure: 0.75, tooth: 0.85, taper: 0.5, wobble: 4, within: moon, seed: "rings" });
s.dabs([[130, 130], [236, 72], [70, 330], [930, 96], [966, 700], [880, 846], [330, 40]], { color: ["#fbe3ae", "#ffffff"], size: [7, 15], tooth: 0.3, seed: "stars" });

// The branch, a big dark arm of a tree.
const bark = ["#2f1438", "#3d1c46", "#241030"], branch = union([limb([[1060, 960], [840, 880], [600, 852], [360, 822], [160, 792], [-40, 800]], [150, 104, 74, 54, 42, 26]), limb([[640, 850], [700, 730], [800, 660], [840, 560]], [46, 32, 20, 7]), limb([[790, 670], [880, 650], [950, 590]], [20, 14, 5]), limb([[430, 834], [410, 910], [330, 970]], [30, 20, 6]), limb([[700, 736], [660, 660], [672, 600]], [20, 12, 4])]);
h.thing(s, branch, bark, { seed: "branch", angle: 0.15, light: false });
h.rub(s, limb([[960, 880], [780, 834], [600, 820], [380, 798], [170, 774]], [26, 24, 18, 14, 10]), "#e58f78", { seed: "moonlight on bark", angle: 0.15, press: 0.45, film: 0.35, width: 7, within: branch });
const leaf = (x, y, a, k) => { const c = Math.cos(a), q = Math.sin(a); return limb([[x, y], [x + c * k * 0.5 - q * 5, y + q * k * 0.5 + c * 5], [x + c * k, y + q * k]], [4, k * 0.42, 3]); };
h.thing(s, [leaf(840, 556, -1.9, 44), leaf(836, 590, -0.5, 40), leaf(954, 588, -0.9, 46), leaf(914, 624, 0.7, 40), leaf(672, 598, -2.1, 40), leaf(330, 966, 2.4, 42), leaf(384, 940, 0.9, 38), leaf(760, 700, 2.6, 38)], ["#ef7a5e", "#f79c74", "#dd5f54"], { seed: "last leaves", light: false });
h.thing(s, [leaf(470, 930, 0.6, 38)], ["#ef7a5e", "#f79c74"], { seed: "falling leaf", light: false });

// On tiptoe.
const pj = ["#bfe0cf", "#d6ecdc"], skin = skins[2].base;
h.subject(s, [limb([[158, 712], [152, 752], [150, 786]], [26, 22, 17]), limb([[186, 712], [196, 750], [200, 784]], [26, 22, 17])], { color: pj, line, seed: "legs", light: false, free: 0.6 });
h.subject(s, limb([[158, 640], [128, 670], [106, 700]], [21, 17, 13]), { color: pj, line, seed: "back arm", light: false, free: 0.6 });
h.subject(s, blob([[144, 628], [172, 616], [200, 630], [208, 722, 1], [172, 732], [138, 722, 1]]), { color: pj, line, seed: "nightshirt", light: "#ffffff", free: 0.7, width: 5.5 });
h.subject(s, limb([[190, 642], [226, 626], [260, 600]], [21, 17, 14]), { color: pj, line, seed: "reaching arm", light: false, free: 0.6 });
s.wash(ellipse(264, 597, 10, 9), { color: skin, patches: 0, seed: "palm" });
h.subject(s, ellipse(176, 578, 37, 36), { color: skin, line, seed: "head", light: false, free: 0.4 });
h.thing(s, union([blob([[196, 552], [172, 534], [140, 548], [130, 586], [146, 616], [160, 590], [172, 560]]), limb([[140, 560], [112, 566], [92, 594]], [22, 17, 6])]), ["#241030", "#3d1c46"], { seed: "hair", light: "#7d4a72" });
s.dabs([[198, 576]], { color: line, size: 7, squash: 0.95, tooth: 0, seed: "eye" });
h.rub(s, ellipse(190, 594, 9, 6), "#e8604e", { seed: "cheek", press: 0.85, width: 4 });
h.rub(s, blob([[-20, 900], [300, 880], [700, 960], [500, 1010], [-20, 1010]]), "#8d4a74", { seed: "low cloud", angle: 0.1, press: 0.6, film: 0.2, width: 14, without: [branch, ...bare] });
s.render();
