// Close Enough to Touch, moving: the moon has caught in a tree, and somebody small has climbed up to say hello.
import { arc, blob, createStage, curve, ellipse, limb, makeRng, poly, quadruped, rect, scatter, skins, union } from "./engine/index.js";
import { hand } from "./engine/hand.js";

const W = 1000, H = 1000;
const stage = await createStage({ width: W, height: H, seed: "moon-touch", paper: "#f6ead8" }), h = hand(stage), bare = h.bare({ amount: 0.9, seed: "torn" });
const line = "#2a0f33", s = stage.plane("sky", { depth: 0 });

h.ground(s, rect(-30, -30, W + 60, H + 60), ["#4b2452", "#5b2d5e", "#3d1c48", "#6d3a68"], { seed: "night", angle: -0.3, busy: 0.1, chalk: 0.3, without: bare });
[[470, 0.2], [430, 0.26]].forEach(([r, o], i) => s.wash(ellipse(575, 440, r, r * 0.98), { color: ["#a35a76", "#c27a7c"][i], soft: 34, opacity: o + 0.14, patches: 0, seed: "halo" + i, without: bare }));
const moon = ellipse(575, 440, 368, 360);
s.wash(moon, { color: ["#fdeec6", "#fbe3ae", "#fff6dc"], family: 0, patches: 0.4, pooling: 0.4, wobble: 6, rough: 0.3, angle: -0.5, seed: "moon" });
s.wash([blob([[640, 230], [760, 220], [800, 320], [720, 380], [620, 320]]), blob([[420, 520], [520, 500], [560, 590], [470, 650], [390, 600]]), blob([[700, 560], [780, 530], [800, 620], [730, 650]]), blob([[430, 220], [500, 200], [510, 260], [450, 280]])], { color: ["#f3cf96", "#f0c48c"], soft: 14, opacity: 0.75, patches: 0, family: 0, seed: "seas" });
h.rub(s, blob([[300, 300], [480, 120], [700, 110], [640, 260], [420, 380]]), "#ffffff", { seed: "moon chalk", angle: -0.75, press: 0.8, film: 0.1, width: 13, within: moon });
h.rub(s, blob([[640, 740], [860, 620], [920, 420], [880, 640], [760, 780]]), "#e79a72", { seed: "moon shade", angle: -0.75, press: 0.75, film: 0.25, width: 12, within: moon });
s.contour(moon, { color: "#f6a873", width: 7, breaks: 0.35, tooth: 0.75, slip: 7, seed: "moon line" });

s.dabs([[130, 130], [236, 72], [70, 330], [930, 96], [966, 700], [880, 846], [330, 40]], { color: ["#fbe3ae", "#ffffff"], size: [7, 15], tooth: 0.3, seed: "stars" });


// The branch and everything on it, in front of the light.
const wood = stage.plane("wood", { depth: 3 });
{ const s = wood;
// The branch, a big dark arm of a tree.
const bark = ["#2f1438", "#3d1c46", "#241030"], branch = union([limb([[1060, 960], [840, 880], [600, 852], [360, 822], [160, 792], [-40, 800]], [150, 104, 74, 54, 42, 26]), limb([[640, 850], [700, 730], [800, 660], [840, 560]], [46, 32, 20, 7]), limb([[790, 670], [880, 650], [950, 590]], [20, 14, 5]), limb([[430, 834], [410, 910], [330, 970]], [30, 20, 6]), limb([[700, 736], [660, 660], [672, 600]], [20, 12, 4])]);
h.thing(s, branch, bark, { seed: "branch", angle: 0.15, light: false });
h.rub(s, limb([[960, 880], [780, 834], [600, 820], [380, 798], [170, 774]], [26, 24, 18, 14, 10]), "#e58f78", { seed: "moonlight on bark", angle: 0.15, press: 0.45, film: 0.35, width: 7, within: branch });
const leaf = (x, y, a, k) => { const c = Math.cos(a), q = Math.sin(a); return limb([[x, y], [x + c * k * 0.5 - q * 5, y + q * k * 0.5 + c * 5], [x + c * k, y + q * k]], [4, k * 0.42, 3]); };
h.thing(s, [leaf(840, 556, -1.9, 44), leaf(836, 590, -0.5, 40), leaf(954, 588, -0.9, 46), leaf(914, 624, 0.7, 40), leaf(672, 598, -2.1, 40), leaf(330, 966, 2.4, 42), leaf(384, 940, 0.9, 38), leaf(760, 700, 2.6, 38)], ["#ef7a5e", "#f79c74", "#dd5f54"], { seed: "last leaves", light: false });

h.rub(s, blob([[-20, 900], [300, 880], [700, 960], [500, 1010], [-20, 1010]]), "#8d4a74", { seed: "low cloud", angle: 0.1, press: 0.6, film: 0.2, width: 14, without: [branch, ...bare] });
}

// Light: the moon answers, and a little of it stays on the hand.
const FPS = 12, SECONDS = 7, N = FPS * SECONDS, T = [262, 598], bright = stage.plane("answer", { depth: 1 });
const glowOf = (rx, ry, soft, color, id) => { const l = stage.layer({ w: rx * 2 + soft * 8, h: ry * 2 + soft * 8, seed: id }); l.wash(ellipse(rx + soft * 4, ry + soft * 4, rx, ry), { color, soft, patches: 0, mottle: 0, pooling: 0, family: 0, seed: id }); return [l, [rx + soft * 4, ry + soft * 4]]; };
const [moonLight, moonAt] = glowOf(410, 402, 60, "#ffb070", "moon light"), answer = bright.sprite(moonLight, { x: 575, y: 440, anchor: moonAt, light: true, opacity: 0 });
const RINGS = 13, ringSheet = { box: { w: W, h: H }, anchor: [0, 0], poses: Object.fromEntries(Array.from({ length: RINGS }, (_, i) => ["r" + i, (q) => { const d = 30 + 300 * (i / (RINGS - 1)); q.stroke(arc(T[0], T[1], d, d * 0.96, -1.25, 1.1), { color: "#ef8a5e", width: 8 + i * 0.5, pressure: 0.78, tooth: 0.85, taper: 0.5, wobble: 4, within: moon, seed: "ring" + i }); }])) };
const water = stage.plane("rings", { depth: 2 }), rings = [13, 20, 27, 34, 41].map((from) => ({ from, a: stage.actor({ plane: water, at: [0, 0], sheet: ringSheet, clips: Object.fromEntries(Object.keys(ringSheet.poses).map((n) => [n, { poses: [n], holds: 1, repeat: true }])) }) }));

// The child. reach: 0 arm down, 1 palm on the moon.
const pj = ["#bfe0cf", "#d6ecdc"], skin = skins[2].base, OX = 40, OY = 500;
const child = ({ reach = 0, eyes = "open", hug = false, hair = 0 }) => (q0) => {
  const s = q0.view({ x: -OX, y: -OY, seed: "child" }), up = 9 * reach, a = 1.28 - 1.83 * reach, R = 76 + 8 * reach, y = (v) => v - up, lean = 5 * reach;
  const H = hug ? [196, y(668)] : [190 + lean + Math.cos(a) * R, y(644) + Math.sin(a) * R], E = hug ? [224, y(676)] : [190 + lean + Math.cos(a + 0.28) * R * 0.5, y(644) + Math.sin(a + 0.28) * R * 0.5];
  h.subject(s, [limb([[158, y(712)], [152, 750 - up * 0.5], [150, 786]], [26, 22, 17]), limb([[186, y(712)], [196, 749 - up * 0.5], [200, 784]], [26, 22, 17])], { color: pj, line, seed: "legs", light: false, free: 0.6 });
  h.subject(s, limb([[158, y(640)], [128 - 4 * reach, y(670)], [106 - 8 * reach, y(700 - 14 * reach)]], [21, 17, 13]), { color: pj, line, seed: "back arm", light: false, free: 0.6 });
  h.subject(s, blob([[144, y(628)], [172 + lean, y(616)], [200 + lean, y(630)], [208, y(722), 1], [172, y(732)], [138, y(722), 1]]), { color: pj, line, seed: "nightshirt", light: "#ffffff", free: 0.7, width: 5.5 });
  h.subject(s, limb([[190 + lean, y(642)], E, H], [21, 17, 14]), { color: pj, line, seed: "reaching arm", light: false, free: 0.6 });
  s.wash(ellipse(H[0] + (hug ? -5 : Math.cos(a) * 5), H[1] + (hug ? -2 : Math.sin(a) * 5), 10, 9), { color: skin, patches: 0, seed: "palm" });
  const hx = lean * 1.4, down = hug ? 4 : 0, X = (v) => v + hx, Y = (v) => y(v) + down;
  h.subject(s, ellipse(X(176), Y(578), 37, 36), { color: skin, line, seed: "head", light: false, free: 0.4 });
  h.thing(s, union([blob([[X(196), Y(552)], [X(172), Y(534)], [X(140), Y(548)], [X(130), Y(586)], [X(146), Y(616)], [X(160), Y(590)], [X(172), Y(560)]]), limb([[X(140), Y(560)], [X(112 - hair * 3), Y(566 - hair * 6)], [X(92 - hair * 8), Y(594 - hair * 16)]], [22, 17, 6])]), ["#241030", "#3d1c46"], { seed: "hair", light: "#7d4a72" });
  if (eyes === "open") s.dabs([[X(198), Y(576)]], { color: line, size: 7, squash: 0.95, tooth: 0, seed: "eye" });
  else s.stroke(arc(X(198), Y(574), 7, 5, 0.2, 2.9), { color: line, width: 4, tooth: 0.1, seed: "lid" });
  if (eyes !== "open") s.stroke(arc(X(202), Y(592), 6, 5, 0.6, 2.6), { color: line, width: 3.4, tooth: 0.1, seed: "smile" });
  h.rub(s, ellipse(X(190), Y(594), 9, 6), "#e8604e", { seed: "cheek", press: 0.85, width: 4 });
};
const front = stage.plane("child", { depth: 4 }), small = stage.actor({ plane: front, at: [OX, OY], sheet: { box: { w: 280, h: 320 }, anchor: [0, 0], boil: 3, poses: {
  rest: child({}), blink: child({ eyes: "shut" }), lift: child({ reach: 0.35, hair: 0.5 }), near: child({ reach: 0.75, hair: 1 }), touch: child({ reach: 1, hair: 0.4 }), joy: child({ reach: 1, eyes: "shut" }), back: child({ reach: 0.5, hair: -0.4 }), keep: child({ hug: true, eyes: "shut", reach: 0.1 }) } },
  clips: { hello: { poses: ["rest", "lift", "near", "touch", "joy", "touch", "near", "back", "keep", "rest", "blink", "rest"], holds: [7, 2, 2, 12, 22, 3, 2, 2, 18, 6, 2, 6], repeat: true } } });
small.play("hello");
const [handLight, handAt] = glowOf(44, 42, 26, "#ffb84a", "hand light"), kept = stage.plane("kept", { depth: 5 }).sprite(handLight, { x: 192, y: 665, anchor: handAt, light: true, opacity: 0 });

// One leaf blows through, from one edge of the page to the other.
const leafLayer = stage.layer({ w: 60, h: 40, seed: "leaf" }); h.thing(leafLayer, limb([[8, 22], [30, 17], [52, 20]], [4, 19, 3]), ["#ef7a5e", "#f79c74"], { seed: "leaf", light: false });
const fall = stage.plane("leaf", { depth: 6 }).sprite(leafLayer, { x: 0, y: 0, anchor: [30, 20] });
const hump = (f, a, b, c, d) => { const g = (t) => t * t * (3 - 2 * t); return f <= a || f >= d ? 0 : f < b ? g((f - a) / (b - a)) : f <= c ? 1 : g((d - f) / (d - c)); };
stage.loop({ seconds: SECONDS, fps: FPS, update({ frame, phase }) {
  answer.opacity = 0.5 * hump(frame, 12, 30, 44, 74);
  kept.opacity = 0.9 * hump(frame, 50, 55, 62, 76);
  for (const { from, a } of rings) { const i = Math.floor((frame - from) / 2); a.visible = i >= 0 && i < RINGS; if (a.visible) { a.play("r" + i); a.opacity = Math.min(1, 1.3 * (1 - i / RINGS)); } }
  const t = phase; fall.x = 1060 - 620 * t + 34 * Math.sin(t * Math.PI * 6); fall.y = 470 + 590 * t + 16 * Math.cos(t * Math.PI * 6); fall.rotation = Math.sin(t * Math.PI * 6) * 0.7;
} }).play();
