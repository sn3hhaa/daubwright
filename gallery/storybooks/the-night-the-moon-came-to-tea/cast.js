// Everybody and everything in the book, each painted once in its own box. Feet, hooks and handles sit on the anchor.
import { arc, blob, curve, ellipse, limb, makeRng, tint, union } from "./engine/index.js";

export const TEAS = {
  silver: { coat: ["#f1e8d2", "#ddd6c6", "#fbf4e2"], deep: "#b9b0a4", glow: "#ffe9b8" },
  rosehip: { coat: ["#f08278", "#e0606a", "#f7a898"], deep: "#b83a58", glow: "#ff8a7c" },
  mint: { coat: ["#9fd3a2", "#74b893", "#c9e6b0"], deep: "#3f8a74", glow: "#9ff0b4" },
  honey: { coat: ["#f5bd4e", "#e79a36", "#fbdc86"], deep: "#b96a26", glow: "#ffc04e" },
};
const INK = "#3a2430", CREAM = "#f8eddb";
const eye = (s, x, y, size, seed) => { s.dabs([[x, y]], { color: "#1d1218", size: [size, size], squash: 0.95, tooth: 0.05, seed }); s.dabs([[x + size * 0.16, y - size * 0.18]], { color: "#fff6e4", size: size * 0.3, squash: 0.95, tooth: 0, seed: seed + "glint" }); };

// ---- the moon: a body in each tea, and faces that go over it. Radius 100, middle at (130, 130).
export const moonBody = (tea) => ({ w: 260, h: 260, anchor: [130, 130], paint(s, h) {
  const { coat, deep } = TEAS[tea], c = [130, 130], round = (x, y) => Math.atan2(y - c[1], x - c[0]) + Math.PI / 2;
  const disc = blob([[130, 31], [176, 41], [216, 78], [229, 128], [217, 178], [180, 216], [131, 229], [82, 217], [44, 181], [31, 131], [43, 79], [83, 42]]);
  h.model(s, disc, { coat, strokes: [coat[0], coat[2], tint(coat[0], { l: 0.03 }), tint(coat[1], { l: 0.02 })], angle: round, n: 46, len: [40, 95], wid: [10, 24], dry: 0.3, seed: "moon" });
  s.wash([ellipse(74, 96, 19, 15, 0.4), ellipse(188, 176, 21, 15, -0.5), ellipse(176, 66, 12, 9), ellipse(96, 200, 13, 8, 0.4), ellipse(60, 150, 8, 7)], { color: [deep, coat[1]], opacity: 0.42, patches: 0, pooling: 0.8, rough: 0.6, seed: "craters", within: disc });
  s.wash(blob([[196, 60], [236, 120], [222, 190], [170, 232], [120, 236], [176, 200], [204, 140]]), { color: deep, opacity: 0.3, soft: 18, patches: 0, seed: "far side", within: disc });
  h.rub(s, blob([[50, 90], [90, 46], [150, 38], [160, 56], [100, 72], [64, 122]]), "#fffaf0", { seed: "moon light", press: 0.7, film: 0.2, width: 9, angle: -0.7, within: disc });
  h.edge(s, disc, tint(deep, { l: -0.12 }), { width: 3.4, breaks: 0.35, seed: "moon edge" });
} });
export const face = (look) => ({ w: 260, h: 260, anchor: [130, 130], paint(s, h) {
  h.rub(s, ellipse(84, 152, 17, 12), "#f0745c", { seed: "cheek l", press: 0.75, width: 5 }); h.rub(s, ellipse(176, 152, 17, 12), "#f0745c", { seed: "cheek r", press: 0.75, width: 5 });
  if (look === "open") { eye(s, 98, 127, 19, "eye l"); eye(s, 162, 127, 19, "eye r"); }
  else s.stroke(look === "glad" ? [arc(98, 132, 13, 11, Math.PI * 1.08, Math.PI * 1.92), arc(162, 132, 13, 11, Math.PI * 1.08, Math.PI * 1.92)] : [arc(98, 122, 13, 9, 0.2, Math.PI - 0.2), arc(162, 122, 13, 9, 0.2, Math.PI - 0.2)], { color: INK, width: 5.4, tooth: 0.2, taper: 0.4, seed: "lids" });
  s.stroke([curve([[88, 100], [98, 96], [108, 99]]), curve([[152, 99], [162, 96], [172, 100]])], { color: INK, width: 3.4, tooth: 0.4, taper: 0.7, seed: "brows" });
  if (look === "sip") s.wash(ellipse(130, 163, 7, 8), { color: "#7c3340", patches: 0, seed: "sip" });
  else s.stroke(look === "glad" ? curve([[108, 154], [130, 172], [152, 154]]) : curve([[115, 158], [130, 167], [145, 158]]), { color: INK, width: 4.6, tooth: 0.2, taper: 0.4, seed: "mouth" });
} });

// ---- Badger, facing right, 300 tall. Anchor between the feet. She always wears the red scarf.
const FUR = ["#6d6470", "#857a82", "#574e5c"], DARK = ["#2c232c", "#3b3038"], WHITE = ["#f6ecda", "#fff8ea", "#e6d6c0"], SCARF = ["#d8432f", "#ea6040", "#b83028"];
const arm = (s, h, pts, seed, wide = [40, 34, 32]) => h.subject(s, limb(pts, wide), { color: DARK, line: "#75636c", seed, light: "#7a6a74", free: 0.6 });
function headSide(s, h, ox = 0, oy = 0, shut = false) {
  const m = (l) => l.map(([x, y, c]) => (c ? [x + ox, y + oy, c] : [x + ox, y + oy]));
  h.subject(s, blob(m([[-42, -300], [-30, -318], [-12, -312], [-8, -292], [-26, -280]])), { color: DARK, line: "#75636c", seed: "ear", light: CREAM, free: 0.5 });
  const skull = blob(m([[-46, -262], [-34, -296], [2, -312], [44, -300], [82, -272], [114, -252], [120, -238], [106, -226], [70, -218], [28, -204], [-22, -208], [-44, -230]]));
  h.subject(s, skull, { color: WHITE, line: "#8b6a5c", seed: "head", light: "#fffdf4", free: 0.5, angle: 0.3 });
  h.brush(s, limb(m([[-40, -270], [0, -282], [46, -270], [98, -246]]), [26, 40, 34, 8]), DARK, { seed: "stripe", n: 26, len: [30, 66], wid: [10, 18], angle: (x) => (x < ox + 10 ? -0.2 : 0.45), dry: 0.12, within: skull });
  s.wash(limb(m([[-40, -268], [0, -280], [46, -269], [96, -246]]), [18, 32, 26, 5]), { color: DARK, patches: 0.4, rough: 0.6, within: skull, seed: "stripe coat" });
  s.wash(limb(m([[22, -312], [60, -294], [94, -266]]), [5, 9, 4]), { color: DARK, patches: 0, rough: 0.6, within: skull, seed: "far stripe" });
  if (shut) s.stroke(arc(48 + ox, -272 + oy, 9, 6, 0.1, Math.PI - 0.1), { color: CREAM, width: 3.6, tooth: 0.1, seed: "badger lid" });
  else { s.wash(ellipse(48 + ox, -270 + oy, 9, 9), { color: "#f4d9a8", patches: 0, seed: "badger eye" }); s.dabs([[50 + ox, -270 + oy]], { color: "#120c10", size: [12, 12], squash: 0.95, tooth: 0, seed: "badger pupil" }); s.dabs([[53 + ox, -273 + oy]], { color: "#fffaf0", size: 4, squash: 0.95, tooth: 0, seed: "badger glint" }); }
  s.dabs(m([[116, -246]]), { color: "#1d1218", size: [22, 22], squash: 0.85, tooth: 0.05, angle: 0.3, seed: "badger nose" });
  s.stroke(curve(m([[108, -230], [92, -224], [74, -228]])), { color: "#6b4840", width: 3.6, tooth: 0.3, taper: 0.7, seed: "badger mouth" });
}
const coat = (s, h) => {
  h.subject(s, [limb([[-34, -40], [-38, -14], [-14, -8]], [46, 34, 24]), limb([[34, -40], [34, -14], [62, -8]], [46, 34, 24])], { color: DARK, line: "#75636c", seed: "feet", light: false, free: 0.6 });
  const b = blob([[-10, -226], [40, -214], [70, -168], [86, -100], [78, -40], [36, -16], [-30, -16], [-78, -38], [-90, -100], [-74, -164], [-44, -212]]);
  h.subject(s, b, { color: FUR, line: "#3d3240", seed: "body", free: 0.55, angle: -1.35, light: "#b0a2a8", shade: blob([[-90, -110], [-40, -70], [30, -40], [70, -30], [20, -10], [-60, -20]]) });
  h.brush(s, b, ["#8f828a", "#5d5262", "#a5979c", "#4b4250"], { seed: "hair", n: 60, len: [26, 58], wid: [4, 10], taper: true, angle: (x, y) => 1.5 + x * 0.004, dry: 0.4, jitter: 0.2 });
};
const scarf = (s, h) => {
  h.subject(s, limb([[-30, -178], [-52, -140], [-46, -104]], [22, 28, 30], { cap: 0 }), { color: SCARF, seed: "scarf end", light: "#ff9a70", free: 0.6 });
  h.subject(s, limb([[-46, -206], [-4, -188], [42, -196], [58, -210]], [26, 36, 32, 20]), { color: SCARF, seed: "scarf", light: "#ff9a70", free: 0.7 });
};
const BOX = { w: 490, h: 420, anchor: [170, 390] }, inside = (paint) => (s, h) => paint(s.view({ x: BOX.anchor[0], y: BOX.anchor[1], seed: "in" }), h);
export const teapot = (s, h, x, y, k = 1, turn = 0) => {
  const v = s.view({ x, y, scale: k, rotate: turn, seed: "pot" }), P = ["#2f7f86", "#46a09c", "#1f5d6c"];
  h.subject(v, limb([[-42, -30], [-76, -24], [-74, 10], [-40, 16]], [11, 12, 12, 11]), { color: P, seed: "handle", light: false, free: 0.5 });
  h.subject(v, limb([[36, 12], [66, -4], [84, -36]], [26, 17, 12]), { color: P, seed: "spout", light: false, free: 0.5 });
  h.subject(v, blob([[0, -44], [40, -28], [54, 6], [34, 36], [0, 42], [-34, 36], [-54, 6], [-40, -28]]), { color: P, seed: "pot", light: "#bfe6d8", free: 0.6, inner: [curve([[-30, -34], [0, -28], [30, -34]])] });
  v.dabs([[0, -52]], { color: P[1], size: 17, tooth: 0.05, seed: "knob" });
  v.dabs([[-22, 8], [-2, 14], [20, 8], [-10, -8], [10, -8]], { color: CREAM, size: 8, tooth: 0.3, seed: "spots" });
};
export const badger = (pose) => ({ ...BOX, paint: inside((s, h) => {
  if (pose === "pull") arm(s, h, [[46, -186], [104, -196], [146, -226]], "far arm");
  if (pose === "wipe") arm(s, h, [[46, -176], [96, -150], [128, -128]], "far arm");
  if (pose === "pour") arm(s, h, [[46, -176], [96, -160], [128, -168]], "far arm");
  coat(s, h); scarf(s, h); headSide(s, h, 0, 0, pose === "listen");
  if (pose === "pull") arm(s, h, [[8, -170], [70, -140], [146, -172]], "near arm");
  if (pose === "wipe") { arm(s, h, [[6, -168], [34, -118], [96, -112]], "near arm"); }
  if (pose === "pour") { teapot(s, h, 186, -168, 1, 0.12); arm(s, h, [[8, -166], [60, -126], [122, -150]], "near arm"); }
  if (pose === "stand" || pose === "listen") arm(s, h, [[4, -166], [30, -118], [62, -96]], "near arm");
}) });
// From the front, holding everybody up.
const headFront = (s, h, y = 0) => {
  const m = (l) => l.map(([a, b]) => [a, b + y]);
  h.subject(s, [ellipse(-44, -286 + y, 16, 17), ellipse(44, -286 + y, 16, 17)], { color: DARK, line: "#75636c", light: CREAM, seed: "ears", free: 0.5 });
  const skull = blob(m([[-24, -306], [24, -306], [54, -284], [58, -254], [38, -222], [20, -200], [0, -194], [-20, -200], [-38, -222], [-58, -254], [-54, -284]]));
  h.subject(s, skull, { color: WHITE, line: "#8b6a5c", seed: "head", light: "#fffdf4", free: 0.4 });
  s.wash([limb(m([[-32, -302], [-33, -262], [-17, -218]]), [16, 28, 7]), limb(m([[32, -302], [33, -262], [17, -218]]), [16, 28, 7])], { color: DARK, patches: 0.3, rough: 0.6, within: skull, seed: "stripes" });
  for (const x of [-31, 31]) { s.wash(ellipse(x, -260 + y, 8, 8), { color: "#f4d9a8", patches: 0, seed: "eye" + x }); s.dabs([[x, -261 + y]], { color: "#120c10", size: [11, 11], squash: 0.95, tooth: 0, seed: "pupil" + x }); }
  s.dabs(m([[0, -206]]), { color: "#1d1218", size: [22, 22], squash: 0.75, tooth: 0.05, angle: 0, seed: "nose" });
};
export const badgerUp = { ...BOX, w: 340, paint: inside((s, h) => {
  arm(s, h, [[-56, -170], [-104, -220], [-74, -302]], "arm l"); arm(s, h, [[56, -170], [104, -220], [74, -302]], "arm r");
  coat(s, h); scarf(s, h); headFront(s, h);
}) };

// ---- the four who wait. All from the front, feet on the anchor, flat enough on top to be stood on.
export const HEIGHT = { badger: 300, fox: 168, hare: 134, hedgehog: 82, owl: 104 };
const AT = [130, 250], animalBox = (paint) => ({ w: 260, h: 264, anchor: AT, paint: (s, h) => paint(s.view({ x: AT[0], y: AT[1], seed: "in" }), h) });
export const fox = animalBox((s, h) => {
  const C = ["#d96a2c", "#ea8a42", "#bd4f22"], line = "#7a2f1a";
  h.subject(s, limb([[40, -20], [88, -26], [104, -70], [92, -108]], [30, 44, 40, 14]), { color: C, line, seed: "tail", light: false });
  s.wash(limb([[104, -78], [98, -98], [91, -112]], [36, 26, 8]), { color: WHITE, patches: 0, rough: 0.7, seed: "tail tip" });
  h.subject(s, blob([[-22, -112], [22, -112], [46, -60], [54, -14], [36, -2], [-36, -2], [-54, -14], [-46, -60]]), { color: C, line, seed: "body", angle: 1.4 });
  h.brush(s, blob([[-16, -100], [16, -100], [24, -60], [8, -26], [-8, -26], [-24, -60]]), WHITE, { seed: "bib", n: 24, len: [18, 40], wid: [6, 12], angle: 1.5, taper: true });
  h.subject(s, [limb([[-16, -56], [-17, -6]], [20, 20]), limb([[16, -56], [17, -6]], [20, 20])], { color: ["#5a2c26", "#6e3a2e"], seed: "paws", light: false, free: 0.5 });
  h.subject(s, [blob([[-56, -156], [-58, -200, 1], [-22, -176]]), blob([[56, -156], [58, -200, 1], [22, -176]])], { color: ["#8a3a22", "#a64a28"], line, seed: "ears", light: false, free: 0.5 });
  const f = blob([[0, -180], [44, -170], [66, -136], [36, -112], [12, -88], [0, -84], [-12, -88], [-36, -112], [-66, -136], [-44, -170]]);
  h.subject(s, f, { color: C, line, seed: "head", free: 0.4 });
  s.wash([blob([[-62, -134], [-30, -132], [-6, -100], [-10, -88], [-36, -110]]), blob([[62, -134], [30, -132], [6, -100], [10, -88], [36, -110]])], { color: WHITE, patches: 0, rough: 0.6, within: f, seed: "cheeks" });
  eye(s, -24, -138, 12, "l"); eye(s, 24, -138, 12, "r"); s.dabs([[0, -92]], { color: "#1d1218", size: [17, 17], squash: 0.8, angle: 0, tooth: 0.05, seed: "nose" });
});
export const hare = animalBox((s, h) => {
  const C = ["#b48a62", "#cfa67a", "#94704e"], line = "#5e3f2c";
  h.subject(s, [limb([[-18, -120], [-40, -168], [-62, -222]], [18, 28, 10]), limb([[18, -120], [44, -164], [78, -210]], [18, 28, 10])], { color: C, line, seed: "ears", free: 0.5, light: "#e9cba6", inner: [curve([[-26, -134], [-42, -170], [-56, -206]]), curve([[26, -132], [48, -166], [70, -198]])] });
  h.subject(s, blob([[-20, -84], [20, -84], [44, -48], [50, -12], [30, -2], [-30, -2], [-50, -12], [-44, -48]]), { color: C, line, seed: "body", angle: 1.4 });
  h.brush(s, blob([[-14, -74], [14, -74], [20, -40], [0, -20], [-20, -40]]), WHITE, { seed: "bib", n: 18, len: [16, 32], wid: [5, 11], angle: 1.5, taper: true });
  h.subject(s, [ellipse(-28, -8, 26, 10, 0.05), ellipse(28, -8, 26, 10, -0.05)], { color: C, line, seed: "feet", light: false, free: 0.5 });
  const f = blob([[0, -140], [32, -130], [42, -104], [30, -80], [0, -70], [-30, -80], [-42, -104], [-32, -130]]);
  h.subject(s, f, { color: C, line, seed: "head", free: 0.4 });
  s.wash(blob([[-20, -92], [0, -98], [20, -92], [14, -76], [0, -71], [-14, -76]]), { color: WHITE, patches: 0, rough: 0.6, within: f, seed: "muzzle" });
  eye(s, -23, -108, 13, "l"); eye(s, 23, -108, 13, "r"); s.dabs([[0, -94]], { color: "#7c3a3a", size: [11, 11], squash: 0.7, angle: 0, tooth: 0.05, seed: "nose" });
  s.stroke([curve([[0, -89], [-3, -84], [-9, -82]]), curve([[0, -89], [3, -84], [9, -82]])], { color: line, width: 2.8, tooth: 0.2, seed: "lip" });
});
export const hedgehog = animalBox((s, h) => {
  const Q = ["#6a4a3c", "#835e48", "#4e3530"], r = makeRng("quills"), body = blob([[-62, -10], [-66, -42], [-44, -76], [0, -90], [44, -76], [66, -42], [62, -10], [30, -2], [-30, -2]]);
  h.subject(s, body, { color: Q, line: "#38231f", seed: "coat", light: false });
  const q = [], p = []; for (let i = 0; i < 64; i++) { const a = -Math.PI * (0.02 + 0.96 * ((i + r()) / 64)), k = r.range(0.45, 1), x = Math.cos(a) * 58 * k, y = -34 + Math.sin(a) * 50 * k; (i % 3 ? q : p).push(limb([[x, y], [x + Math.cos(a) * 16, y + Math.sin(a) * 16]], [6, 1.5])); }
  s.wash(q, { color: ["#3b2622", "#553a30"], patches: 0, seed: "quills" }); s.wash(p, { color: ["#d9b183", "#c2946a"], patches: 0, seed: "pale quills" });
  h.subject(s, blob([[0, -58], [28, -48], [32, -24], [16, -8], [0, -4], [-16, -8], [-32, -24], [-28, -48]]), { color: ["#e8c79c", "#f3dab4"], line: "#8a5c40", seed: "face", light: false, free: 0.4, plain: true });
  eye(s, -14, -36, 10, "l"); eye(s, 14, -36, 10, "r"); s.dabs([[0, -22]], { color: "#1d1218", size: 14, squash: 0.85, angle: 0, tooth: 0.05, seed: "nose" });
  h.subject(s, [ellipse(-20, -4, 12, 6), ellipse(20, -4, 12, 6)], { color: ["#c99a70"], line: "#8a5c40", seed: "feet", light: false, plain: true, free: 0.4 });
});
export const owl = animalBox((s, h) => {
  const C = ["#8d7a9a", "#a896b0", "#6f5f80"], line = "#43344f", b = blob([[-30, -110], [0, -104], [30, -110], [42, -80], [42, -36], [24, -6], [-24, -6], [-42, -36], [-42, -80]]);
  h.subject(s, b, { color: C, line, seed: "body", angle: 1.4 });
  const bib = blob([[-22, -58], [22, -58], [26, -30], [0, -8], [-26, -30]]); s.wash(bib, { color: ["#eadfd6", "#f6efe2"], patches: 0.3, rough: 0.6, seed: "bib" });
  s.dabs([[-12, -46], [2, -48], [14, -44], [-6, -34], [9, -32], [0, -22]], { color: "#6f5f80", size: 8, tooth: 0.3, angle: 1.5, squash: 0.5, seed: "flecks" });
  h.subject(s, [blob([[-42, -78], [-54, -48], [-44, -16], [-32, -34]]), blob([[42, -78], [54, -48], [44, -16], [32, -34]])], { color: ["#6f5f80", "#5b4c6c"], line, seed: "wings", light: false });
  s.wash([ellipse(-18, -80, 19, 19), ellipse(18, -80, 19, 19)], { color: ["#f6e7c6", "#fff4d8"], patches: 0, pooling: 0.4, seed: "discs" });
  eye(s, -17, -80, 17, "l"); eye(s, 17, -80, 17, "r"); s.wash(blob([[-6, -70], [6, -70], [0, -56, 1]]), { color: "#e08a34", patches: 0, seed: "beak" });
  h.subject(s, [ellipse(-13, -4, 9, 5), ellipse(13, -4, 9, 5)], { color: ["#e08a34"], seed: "feet", light: false, plain: true, free: 0.4 });
});

// ---- things
const TEA = { rosehip: "#c23a4a", mint: "#5fa86a", honey: "#dc9430" }, CUPS = { rosehip: ["#f4e4d4", "#fff4e6", "#e2cbbb"], mint: ["#3f7f96", "#5b9caa", "#2f6680"], honey: ["#a8456a", "#c2627e", "#8a3357"] };
export const cup = (tea, empty) => ({ w: 200, h: 190, anchor: [92, 160], paint(s, h) {
  const C = CUPS[tea], v = s.view({ x: 92, y: 160, seed: "in" });
  h.subject(v, limb([[50, -70], [84, -72], [82, -34], [44, -28]], [11, 12, 12, 11]), { color: C, seed: "handle", light: false, free: 0.5 });
  h.subject(v, blob([[-58, -92, 1], [58, -92, 1], [54, -44], [32, -10], [0, -4], [-32, -10], [-54, -44]]), { color: C, seed: "cup", light: "#fff8ea", free: 0.6 });
  v.wash(ellipse(0, -92, 58, 15), { color: tint(C[2], { l: -0.06 }), patches: 0, seed: "rim" }); if (!empty) v.wash(ellipse(0, -90, 50, 11), { color: [TEA[tea], tint(TEA[tea], { l: 0.06 })], patches: 0.3, pooling: 0.7, seed: "tea" });
  if (tea === "rosehip") v.dabs([[-28, -52], [0, -44], [28, -52]], { color: "#d8432f", size: 17, tooth: 0.2, seed: "berries" });
  if (tea === "mint") h.loose(v, [curve([[-44, -56], [-16, -46], [16, -56], [46, -48]]), curve([[-36, -34], [0, -26], [36, -34]])], "#d8f0d0", { seed: "waves", width: 6 });
  if (tea === "honey") v.stroke([-34, -12, 12, 34].map((x) => curve([[x, -74], [x * 0.86, -40], [x * 0.6, -14]])), { color: "#ffd98a", width: 6, tooth: 0.5, seed: "stripes" });
} });
export const steam = { w: 120, h: 190, anchor: [60, 185], paint(s, h) { h.loose(s, [curve([[40, 182], [24, 140], [52, 100], [34, 50], [48, 14]]), curve([[72, 182], [92, 146], [66, 104], [90, 60], [78, 26]])], "#fff6e6", { seed: "steam", width: 9, press: 0.5 }); } };
export const cloth = { w: 190, h: 170, anchor: [95, 85], paint(s, h) {
  h.subject(s, blob([[24, 50], [60, 20], [104, 30], [150, 18], [172, 70], [158, 128], [112, 150], [70, 138], [26, 146], [14, 96]]), { color: ["#f0e0c4", "#fff3dc", "#dcc6a6"], line: "#9a6f4c", seed: "towel", light: "#fffdf6", inner: [curve([[50, 50], [84, 78], [74, 122]]), curve([[132, 44], [116, 84], [134, 124]])] });
  h.brush(s, blob([[24, 54], [160, 28], [168, 60], [22, 90]]), ["#d8432f", "#e8694a"], { seed: "towel stripe", n: 14, len: [30, 60], wid: [6, 10], angle: -0.15 });
} };
/** Mud: n is which patch, r its size. */
export const mud = (n) => ({ w: 200, h: 180, anchor: [100, 90], paint(s, h) {
  const r = makeRng("mud" + n), m = blob(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2, k = r.range(0.72, 1.08); return [100 + Math.cos(a) * 78 * k, 90 + Math.sin(a) * 66 * k]; }));
  s.wash(m, { color: ["#5e4334", "#6f5140", "#48332b"], patches: 0.5, pooling: 0.8, rough: 0.9, wobble: 4, seed: "mud" });
  h.brush(s, m, ["#7d5d48", "#4a342c", "#8f6d54"], { seed: "smears", n: 16, len: [30, 70], wid: [6, 14], angle: r.range(-0.6, 0.6), dry: 0.4 });
  s.dabs([[r.range(20, 40), r.range(20, 50)], [r.range(150, 180), r.range(120, 150)], [r.range(30, 60), r.range(140, 160)]], { color: ["#5e4334", "#48332b"], size: [8, 16], seed: "spats" });
} });
export const bucketBack = { w: 260, h: 220, anchor: [130, 200], paint(s, h) { s.stroke(arc(130, 96, 92, 84, Math.PI, Math.PI * 2), { color: "#8b8f94", width: 7, tooth: 0.3, taper: 0, seed: "bail" }); s.wash(ellipse(130, 92, 94, 20), { color: ["#3a2620", "#4b332a"], patches: 0, seed: "inside" }); } };
export const bucketFront = { w: 260, h: 220, anchor: [130, 200], paint(s, h) {
  h.subject(s, blob([[36, 92, 1], [80, 108], [130, 112], [180, 108], [224, 92, 1], [208, 190, 1], [170, 200], [130, 203], [90, 200], [52, 190, 1]]), { color: ["#a8683c", "#c08050", "#86502e"], seed: "staves", angle: 1.5, inner: [88, 130, 172].map((x) => curve([[x, 112], [130 + (x - 130) * 0.9, 200]])) });
  h.brush(s, [limb([[40, 122], [130, 142], [220, 122]], 13, { cap: 0 }), limb([[50, 168], [130, 184], [210, 168]], 13, { cap: 0 })], ["#8b8f94", "#6a6e76", "#b4b6b6"], { seed: "hoops", n: 26, len: [30, 60], wid: [5, 9], angle: (x) => (130 - x) * 0.004 });
} };
