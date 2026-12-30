// The pupils, the teacher and what gets out. A few plain shapes each, one loose bottle-green line. Sizes are texture pixels.
import { blob, curve, ellipse, limb, makeRng, place, poly, skins, union } from "./engine/index.js";
import { h } from "./iso.js";
export const LINE = "#143d35", HOT = "#dc4b33", PAPER = ["#f6efdd", "#e8dec8"];
const ink = { line: LINE, width: 7.5 };
const put = (dx, dy) => (q) => Array.isArray(q) ? q.map((v) => place(v, { x: dx, y: dy })) : place(q, { x: dx, y: dy });

const HAIR = {
  bob: [[56, 84], [50, 44], [76, 14], [116, 10], [146, 36], [148, 82], [134, 78], [128, 48], [96, 42], [72, 54], [68, 86]],
  tuft: [[62, 60], [60, 34], [84, 16], [92, -6], [108, 14], [138, 26], [142, 56], [120, 40], [90, 42]],
  curls: [[54, 72], [40, 52], [54, 32], [60, 10], [86, 8], [104, -6], [126, 8], [148, 14], [150, 40], [164, 58], [148, 76], [138, 54], [104, 40], [70, 52]],
  flat: [[58, 66], [56, 34], [84, 16], [122, 16], [146, 38], [144, 64], [132, 46], [74, 44]],
};
/** A child in a smock. arms: [left, right], each from the shoulder outwards; look: -1 left to 1 right. */
export function child(s, { dx = 0, dy = 0, coat, skin = 3, hair = "bob", tone = "#4a2f2a", look = 0, arms = [[[72, 124], [50, 160], [54, 194]], [[128, 124], [150, 160], [146, 194]]], shut, mouth = "smile", seed = "child", legs = true } = {}) {
  const P = put(dx, dy), k = skins[skin], ex = look * 13;
  if (legs) h.subject(s, P([limb([[84, 216], [84, 250], [92 + look * 6, 256]], [22, 20, 22]), limb([[116, 216], [117, 252], [126 + look * 6, 258]], [22, 20, 22])]), { color: ["#5c5a62", "#6f6a6c"], ...ink, width: 6, light: false, seed: seed + "legs" });
  h.subject(s, P(blob([[78, 104], [122, 104], [140, 150], [156, 226, 1], [100, 236], [46, 226, 1], [60, 150]])), { color: coat, ...ink, seed: seed + "coat", shade: P(blob([[116, 130], [142, 150], [156, 226], [116, 232]])) });
  arms.forEach((a, i) => { h.subject(s, P(limb(a, [28, 28, 24])), { color: coat, ...ink, light: false, open: P(ellipse(a[0][0], a[0][1], 22, 20)), seed: seed + "arm" + i }); const [hx, hy] = a.at(-1), [px, py] = a.at(-2), l = Math.hypot(hx - px, hy - py) || 1; h.subject(s, P(ellipse(hx + (hx - px) / l * 13, hy + (hy - py) / l * 13, 13, 12)), { color: k.base, ...ink, width: 5, light: false, seed: seed + "hand" + i }); });
  h.subject(s, P(union([blob([[62, 62], [70, 30], [100, 20], [132, 32], [140, 64], [130, 94], [100, 106], [70, 94]]), ellipse(61 - ex * 0.2, 68, 9, 11), ellipse(141 - ex * 0.2, 68, 9, 11)], { smooth: 1 })), { color: k.base, ...ink, free: 0.6, light: false, seed: seed + "head" });
  h.thing(s, P(blob(HAIR[hair].map(([x, y]) => [x + ex * 0.4, y]))), [tone, tone], { seed: seed + "hair", angle: 1, light: false });
  const eyes = [[84 + ex, 68], [118 + ex, 68]].map(([x, y]) => [x + dx, y + dy]);
  if (shut) s.stroke(eyes.map(([x, y]) => curve([[x - 8, y - 1], [x, y + 4], [x + 8, y - 1]])), { color: LINE, width: 5, tooth: 0.2, seed: seed + "eyes" }); else s.dabs(eyes, { color: LINE, size: 10, squash: 0.95, tooth: 0, seed: seed + "eyes" });
  const mx = 101 + ex * 1.1 + dx, my = 89 + dy; mouth === "oh" ? s.wash(ellipse(mx, my, 7, 8), { color: "#8c3a34", opacity: 1, seed: seed + "mouth" }) : s.stroke(curve([[mx - 10, my - 2], [mx, my + 4], [mx + 10, my - 3]]), { color: LINE, width: 4.5, tooth: 0.3, seed: seed + "mouth" });
  for (const x of [74, 128]) h.rub(s, ellipse(x + ex + dx, 82 + dy, 11, 8), k.flush, { seed: seed + "cheek" + x, width: 6, press: 0.7 });
}

/** The teacher: young, straight-backed, hair tied high, about to whistle. */
export function teacher(s, awake, open = awake) {
  const k = skins[2], hair = ["#2b2130", "#3a2c3a"], jacket = ["#2f6f6a", "#40857d", "#245853"];
  h.subject(s, [limb([[108, 290], [106, 350], [104, 404], [122, 410]], [34, 28, 22, 20]), limb([[140, 290], [142, 350], [142, 404], [160, 410]], [34, 28, 22, 20])], { color: ["#4a3f5e", "#5d5074"], ...ink, width: 6, light: false, seed: "trousers" });
  h.thing(s, [limb([[104, 398], [112, 408], [134, 410]], [24, 24, 18]), limb([[142, 398], [150, 408], [174, 410]], [24, 24, 18])], [HOT, "#e5674c"], { seed: "shoes", angle: 0, light: false });
  h.thing(s, limb([[92, 44], [62, 48], [46, 82], [54, 122]], [30, 36, 32, 14]), hair, { seed: "tail", angle: 1.2, light: false });
  h.subject(s, blob([[96, 132], [150, 132], [164, 160], [160, 230], [172, 306, 1], [124, 314], [78, 306, 1], [88, 230], [82, 160]]), { color: jacket, ...ink, seed: "jacket", light: "#8fbdb0", shade: blob([[142, 160], [162, 200], [170, 304], [142, 308]]) });
  const arm = awake ? [[148, 158], [184, 152], [176, 106]] : [[148, 158], [170, 206], [160, 256]];
  h.subject(s, limb([[98, 158], [76, 206], [84, 256]], [30, 27, 22]), { color: jacket, ...ink, light: false, open: ellipse(98, 158, 24, 20), seed: "far" }); h.subject(s, ellipse(85, 268, 13, 12), { color: k.base, ...ink, width: 5, light: false, seed: "far hand" });
  h.subject(s, union([blob([[90, 74], [98, 38], [126, 28], [154, 42], [160, 70], [166, 80], [158, 88], [150, 108], [126, 116], [100, 104]]), limb([[122, 104], [122, 140]], [30, 32])], { smooth: 2 }), { color: [k.base[0], k.base[0]], ...ink, free: 0.6, light: false, seed: "teacher face" });
  h.thing(s, blob([[88, 86], [78, 50], [96, 20], [130, 10], [158, 26], [162, 50], [142, 46], [120, 48], [106, 62], [104, 88]]), hair, { seed: "hair", angle: 0.8, light: false });
  s.stroke(curve([[80, 36], [88, 46], [90, 58]]), { color: HOT, width: 11, tooth: 0.25, seed: "ribbon" });
  if (open) s.dabs([[142, 68]], { color: LINE, size: 11, squash: 0.95, tooth: 0, seed: "eye" }); else s.stroke(curve([[133, 68], [141, 73], [150, 68]]), { color: LINE, width: 5, tooth: 0.2, seed: "eye" });
  s.wash(ellipse(126, 86, 13, 10), { color: k.flush, soft: 8, opacity: 0.55, patches: 0, seed: "cheek" });
  if (awake) s.wash(ellipse(157, 96, 6, 7), { color: "#8c3a34", opacity: 1, seed: "mouth" }); else s.stroke(curve([[140, 97], [148, 101], [156, 96]]), { color: LINE, width: 5, seed: "mouth" });
  h.subject(s, limb(arm, [30, 26, 22]), { color: jacket, ...ink, light: false, open: ellipse(148, 160, 24, 20), seed: "near" + awake }); h.subject(s, ellipse(arm[2][0] - (awake ? 4 : 2), arm[2][1] + (awake ? -10 : 12), 14, 13), { color: k.base, ...ink, width: 5, light: false, seed: "hand" + awake });
}

/** A storm the size of a cat, which is also a cat. */
export function storm(s, i) {
  const r = makeRng("storm"), b = union([ellipse(120, 160, 66, 44), ellipse(78, 176, 44, 34), ellipse(160, 172, 44, 34), ellipse(170, 112, 44, 38), poly([[136, 92], [140, 56], [166, 80]]), poly([[180, 78], [204, 54], [206, 94]]), limb([[48, 170], [18, 130], [30 - i * 14, 84], [10 + i * 16, 56]], [30, 26, 22, 12])], { smooth: 3 });
  h.subject(s, b, { color: ["#6d7087", "#878aa0", "#565a74"], ...ink, seed: "storm", light: "#c2c4d4", shade: blob([[50, 180], [120, 196], [200, 190], [170, 214], [80, 212]]) });
  s.dabs([[156, 112], [186, 112]], { color: "#ffe37a", size: 15, squash: 0.95, tooth: 0.05, seed: "eyes" }); s.stroke(curve([[163, 128], [171, 133], [179, 128]]), { color: LINE, width: 5, tooth: 0.2, seed: "mouth" });
  for (const [n, x] of [70, 118, 164].entries()) if ((n + i) % 2) h.subject(s, poly([[x, 206], [x + 20, 206], [x + 10, 228], [x + 24, 228], [x - 4, 268], [x + 4, 238], [x - 10, 238]]), { color: ["#ffd95a", "#fff0a0"], ...ink, width: 4, light: false, seed: "bolt" + n });
  s.stroke(Array.from({ length: 5 }, (_, q) => { const x = 56 + q * 32 + r.range(-6, 6) + i * 9; return curve([[x, 212], [x - 5, 240]]); }), { color: "#8fa6c4", width: 6, tooth: 0.5, seed: "rain" + i });
}

/** A runaway sock that moves like a caterpillar. */
export function sock(s, i) {
  const b = i ? limb([[24, 118], [66, 104], [96, 56], [126, 104], [178, 116]], [38, 40, 38, 40, 34]) : limb([[14, 116], [70, 110], [110, 100], [146, 108], [196, 116]], [36, 40, 38, 40, 34]);
  h.subject(s, b, { color: ["#e4a52e", "#f0bd52", "#cf8c25"], ...ink, seed: "sock" });
  const at = i ? [[62, 104], [98, 56], [130, 104]] : [[60, 110], [104, 100], [146, 108]];
  s.stroke(at.map(([x, y]) => curve([[x - 4, y - 20], [x + 4, y + 19]])), { color: HOT, width: 11, tooth: 0.35, seed: "stripe" });
  const x = i ? 182 : 198; s.dabs([[x - 6, 108], [x + 6, 110]], { color: LINE, size: 8, squash: 0.95, tooth: 0, seed: "eyes" }); h.rub(s, ellipse(x - 14, 122, 12, 8), HOT, { seed: "blush", width: 6, press: 0.8 });
}

/** A coat with nobody in it. step: -1 on its peg, 0 and 1 walking. */
export function coat(s, colors, step, seed) {
  const sway = step < 0 ? 0 : step ? 9 : -9, b = blob([[70, 40], [84, 26], [116, 26], [130, 40], [142, 90], [150 + sway, 190, 1], [100, 200], [50 + sway, 190, 1], [58, 90]]);
  h.subject(s, [limb([[84, 190], [80 - sway, 226], [96 - sway, 234]], [22, 22, 24]), limb([[118, 190], [122 + sway, 226], [138 + sway, 234]], [22, 22, 24])], { color: ["#7a4a3c", "#8f5b48"], ...ink, width: 6, light: false, seed: seed + "boots" });
  h.subject(s, b, { color: colors, ...ink, seed: seed + "coat", shade: blob([[112, 60], [140, 90], [150, 190], [112, 196]]), inner: curve([[100, 48], [98 + sway * 0.4, 110], [100 + sway, 194]]) });
  s.wash(ellipse(100, 33, 24, 10), { color: ["#26443f", "#31544d"], opacity: 1, seed: seed + "collar" });
  for (const d of [-1, 1]) h.subject(s, limb(step < 0 ? [[100 + d * 34, 56], [100 + d * 46, 106], [100 + d * 44, 150]] : [[100 + d * 34, 56], [100 + d * 54, 96], [100 + d * 44 + sway * 1.6, 138]], [28, 26, 22]), { color: colors, ...ink, light: false, open: ellipse(100 + d * 34, 58, 22, 20), seed: seed + "sleeve" + d });
  if (step < 0) s.stroke(curve([[100, 28], [100, 6], [112, 4]]), { color: LINE, width: 9, tooth: 0.2, seed: seed + "peg" });
}

/** The open book that floats, with its reader. mood: 0 asleep on it, 0.5 waking as the mast comes up, 1 and 2 sailing. */
export function reader(s, mood) {
  const half = mood === 0.5; if (mood) h.subject(s, poly(half ? [[214, 118], [218, 118], [222, 214], [212, 214]] : [[214, 26], [218, 26], [222, 214], [212, 214]]), { color: "#8a5b43", ...ink, width: 6, light: false, seed: "mast" });
  if (half) h.subject(s, blob([[222, 122, 1], [268, 138], [282, 164, 1], [250, 170], [222, 172, 1]]), { color: PAPER, ...ink, seed: "sail" }); else if (mood) { const f = mood === 1 ? 0 : 12; h.subject(s, blob([[222, 34, 1], [310 + f, 74], [330 + f, 128, 1], [270, 134], [222, 140, 1]]), { color: PAPER, ...ink, seed: "sail", inner: [curve([[242, 70], [288 + f, 90]]), curve([[242, 92], [300 + f, 106]]), curve([[242, 114], [290, 118]])] }); }
  if (mood) child(s, { dx: 60, dy: half ? 40 : 36, coat: [HOT, "#e5674c", "#c23c2c"], skin: 4, hair: "tuft", tone: "#2f2530", look: half ? 0.3 : 1, shut: half, seed: "boy", legs: false, arms: [[[72, 124], [56, 150], [70, 178]], [[128, 124], [152, 138], [148, mood === 1 ? 104 : 96]]] });
  h.subject(s, [blob([[24, 206, 1], [70, 184], [140, 188], [196, 214, 1], [196, 276, 1], [130, 254], [70, 252], [30, 262, 1]]), blob([[196, 214, 1], [252, 188], [320, 184], [370, 206, 1], [364, 262, 1], [320, 252], [260, 254], [196, 276, 1]])], { color: PAPER, ...ink, seed: "pages", shade: blob([[170, 200], [226, 200], [220, 270], [176, 270]]) });
  s.stroke([[60, 206], [60, 222], [60, 238], [226, 220], [226, 236]].map(([x, y], i) => curve([[x, y], [x + 50, y - 4], [x + 104, y + 8 * (i < 3 ? 1 : -1)]])), { color: "#8b8f8a", width: 5, tooth: 0.6, seed: "words" });
  s.stroke(curve([[26, 266], [70, 262], [130, 264], [196, 288], [262, 264], [320, 262], [368, 266]]), { color: "#3f6b5c", width: 13, tooth: 0.3, seed: "cover" });
  if (!mood) { h.subject(s, blob([[96, 214], [104, 162], [160, 138], [236, 146], [286, 186], [290, 222], [190, 232]]), { color: [HOT, "#e5674c", "#c23c2c"], ...ink, seed: "back", shade: blob([[220, 160], [288, 190], [286, 222], [220, 226]]) }); h.subject(s, blob([[52, 196], [58, 162], [92, 150], [124, 164], [128, 200], [94, 216], [64, 212]]), { color: skins[4].base, ...ink, free: 0.6, light: false, seed: "face" }); h.thing(s, blob([[56, 170], [70, 138], [100, 126], [132, 146], [138, 190], [118, 178], [90, 164]]), ["#2f2530", "#2f2530"], { seed: "hair", light: false }); s.stroke(curve([[70, 188], [79, 193], [88, 188]]), { color: "#f0b48c", width: 5, tooth: 0.1, seed: "lid" }); }
}
