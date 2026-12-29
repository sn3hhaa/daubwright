// The guests. Each is a few plain shapes and one loose line, facing right unless it looks at us. Sizes are texture pixels.
import { arc, blob, curve, ellipse, limb, place, poly, union } from "./engine/index.js";
import { hand } from "./engine/hand.js";

export const LINE = "#4d1b20", FUR = ["#d3a26b", "#e0b783", "#bd8957"], CLOTH = ["#f4ecdd", "#e6d9c6"], CORAL = "#e2573f";
export const PX = 130;                                                  // texture pixels to a metre
export const h = hand({ width: 1500, height: 1500, seed: "bathhouse" });  // marks sized for how small the pictures are shown
/** Fur has no outline of another colour: only a thin, broken line in a darker shade of itself. */
const own = (fur) => ({ line: fur === FUR ? "#a0713f" : "#8d7460", width: 4 });
const ink = { line: LINE, width: 8 }, at = (dx, dy) => (list) => list.map((q) => place(q, { x: dx, y: dy }));

const eye = (s, x, y, shut, seed) => shut ? s.stroke(curve([[x - 10, y - 2], [x, y + 5], [x + 11, y - 1]]), { color: LINE, width: 5.5, tooth: 0.2, seed }) : s.dabs([[x, y]], { color: LINE, size: 11, squash: 0.95, tooth: 0, seed });
export function towel(s, x, y, w = 74, seed = "towel") {
  const t = poly([[x - w / 2, y], [x - w / 2 + 3, y - 24], [x + w / 2 - 2, y - 28], [x + w / 2 + 2, y - 3]], { round: 6 });
  h.subject(s, t, { color: CLOTH, ...ink, width: 5.5, seed, light: false });
  s.stroke(curve([[x + w * 0.2, y - 25], [x + w * 0.22, y - 3]]), { color: CORAL, width: 9, tooth: 0.4, seed: seed + "stripe" });
}

/** The head in profile: long, deep and blunt, with the eye high and the ear small. That is what makes it a capybara. */
function profile(s, { hx, hy, turn = 0, shut, seed, fur, hat }) {
  const o = { x: hx, y: hy, rotate: turn, ox: 130, oy: 120 }, p = (x, y) => { const c = Math.cos(turn), q = Math.sin(turn); return [130 + (x - 130) * c - (y - 120) * q + hx, 120 + (x - 130) * q + (y - 120) * c + hy]; };
  h.subject(s, place(union([blob([[92, 130], [92, 86], [112, 52], [160, 42], [226, 48], [280, 56], [300, 76], [303, 116], [288, 142], [236, 148], [176, 152], [120, 166]]), ellipse(118, 44, 15, 17, -0.3)], { smooth: 2 }), o), { color: fur, ...own(fur), free: 0.7, seed: seed + "head", open: ellipse(...p(112, 150), 40, 26) });
  h.rub(s, place(ellipse(272, 100, 26, 34), o), "#8d5f41", { seed: seed + "muzzle", width: 8, press: 0.4, film: 0.3 });
  eye(s, ...p(182, 76), shut, seed + "eye");
  s.dabs([p(290, 78)], { color: LINE, size: 12, seed: seed + "nose" }).stroke(curve([p(300, 116), p(272, 126), p(246, 114)]), { color: LINE, width: 6, tooth: 0.3, seed: seed + "mouth" });
  h.rub(s, ellipse(...p(216, 110), 19, 14), CORAL, { seed: seed + "cheek", width: 8, press: 0.75 });
  if (hat) towel(s, ...p(168, 46), 80, seed + "towel");
}

/** Sitting up, in profile. turn: how far the head tips down; arm: where the front paw goes. */
export function sitter(s, { dx = 0, dy = 0, shut = true, turn = 0, arm = [[176, 200], [192, 254], [204, 292]], seed = "sit", fur = FUR, hat } = {}) {
  const m = at(dx, dy), [body, foot] = m([blob([[62, 300], [30, 262], [26, 196], [58, 130], [116, 98], [172, 116], [204, 176], [204, 250], [198, 300], [130, 306]]), limb([[92, 296], [134, 298], [166, 296]], [28, 32, 24])]);
  h.subject(s, body, { color: fur, ...own(fur), seed: seed + "body", shade: m([blob([[34, 210], [76, 240], [110, 300], [60, 300], [26, 260]])]), open: ellipse(dx + 140, dy + 124, 62, 40) });
  h.subject(s, foot, { color: fur, ...own(fur), seed: seed + "foot", light: false });
  h.subject(s, limb(arm.map(([x, y]) => [x + dx, y + dy]), [46, 36, 30]), { color: fur, ...own(fur), seed: seed + "arm", open: ellipse(dx + arm[0][0], dy + arm[0][1], 36, 32), light: false });
  s.stroke(m([curve([[50, 238], [84, 210], [130, 218], [150, 256], [142, 284]])]), { color: own(fur).line, width: 4, tooth: 0.4, seed: seed + "haunch" });
  profile(s, { hx: dx, hy: dy, turn, shut, seed, fur, hat });
}

/** In the water: head up and a low back behind it. The water hides the rest. */
export function swimmer(s, { dx = 0, dy = 0, shut = true, turn = -0.1, seed = "swim", fur = FUR, hat = true } = {}) {
  h.subject(s, place(blob([[6, 172], [30, 136], [80, 112], [150, 108], [206, 134], [232, 172], [202, 192], [120, 202]]), { x: dx, y: dy }), { color: fur, ...own(fur), seed: seed + "body", light: false, open: ellipse(dx + 150, dy + 130, 66, 34) });
  profile(s, { hx: dx, hy: dy, turn, shut, seed, fur, hat });
}

/** Facing us, chest deep: a head like a loaf, wider at the muzzle. */
export function bather(s, { dx = 0, dy = 0, shut = true, seed = "bath", fur = FUR, hat = true, tilt = 0 } = {}) {
  const o = { x: dx, y: dy }, turn = { ...o, rotate: tilt, ox: 110, oy: 160 };
  h.subject(s, place(blob([[2, 194], [34, 162], [110, 150], [186, 162], [218, 194], [186, 214], [110, 222]]), o), { color: fur, ...own(fur), seed: seed + "body", light: false, open: ellipse(dx + 110, dy + 160, 60, 22) });
  h.subject(s, place(union([blob([[56, 104], [64, 62], [86, 46], [110, 44], [134, 46], [156, 62], [164, 104], [174, 148], [158, 186], [110, 194], [62, 186], [46, 148]]), ellipse(64, 48, 14, 15), ellipse(156, 48, 14, 15)], { smooth: 2 }), turn), { color: fur, ...own(fur), free: 0.7, seed: seed + "head" });
  const p = (x, y) => { const c = Math.cos(tilt), q = Math.sin(tilt); return [110 + (x - 110) * c - (y - 160) * q + dx, 160 + (x - 110) * q + (y - 160) * c + dy]; };
  h.rub(s, place(ellipse(110, 134, 44, 22), turn), "#8d5f41", { seed: seed + "muzzle", width: 8, press: 0.4, film: 0.3 });
  eye(s, ...p(70, 90), shut, seed + "l"); eye(s, ...p(150, 90), shut, seed + "r");
  s.stroke([curve([p(86, 126), p(94, 130), p(96, 138)]), curve([p(134, 126), p(126, 130), p(124, 138)])], { color: LINE, width: 9, tooth: 0.2, seed: seed + "nose" }).stroke(curve([p(80, 158), p(96, 168), p(110, 162), p(124, 168), p(140, 158)]), { color: LINE, width: 6, tooth: 0.3, seed: seed + "mouth" });
  for (const x of [62, 158]) h.rub(s, ellipse(...p(x, 124), 15, 12), CORAL, { seed: seed + "cheek" + x, width: 7, press: 0.7 });
  if (hat) towel(s, ...p(110, 48), 80, seed + "towel");
}

/** A small volcano with a temper. mood: 0 asleep, 1 and 2 yawning, 3 and 4 glowing, looking either way. */
export function volcano(s, mood) {
  const m = mood === 1 ? 0.5 : mood === 2 ? 1 : 0, hot = mood > 0, cone = blob([[14, 330, 1], [60, 230], [104, 122], [130, 92, 1], [176, 104], [226, 90, 1], [252, 130], [300, 236], [344, 330, 1], [180, 342]]);
  if (hot) s.wash(ellipse(178, 90, 120, 74), { color: "#ffb356", soft: 34, opacity: 0.6, patches: 0, seed: "halo" });
  h.subject(s, cone, { color: hot ? ["#7c3a3a", "#95483f", "#663039"] : ["#6e4a50", "#83595a", "#5c3e49"], ...ink, seed: "cone", light: hot ? "#d98058" : "#a58083", shade: blob([[236, 130], [300, 230], [340, 330], [250, 330]]) });
  const lava = blob([[126, 92], [178, 78], [230, 90], [224, 112], [206, 118], [200, 158], [184, 160], [176, 120], [150, 118], [144, 140], [132, 136]]);
  s.wash(lava, { color: hot ? ["#ff8a3a", "#ffc45c", "#f4642f"] : ["#8d5650", "#a56a5c"], opacity: 1, seed: "lava" });
  if (hot) h.loose(s, [curve([[150, 78], [142, 52], [160, 30], [150, 8]]), curve([[204, 76], [216, 50], [200, 26]])], "#ffd27a", { seed: "sparks" + mood, width: 9, press: 0.9 });
  const cy = 216;
  for (const [i, x] of [138, 214].entries()) mood < 3 ? s.stroke(curve([[x - 17, cy], [x, cy + 8], [x + 17, cy]]), { color: "#f6d9b4", width: 7, tooth: 0.3, seed: "lid" + i }) : s.dabs([[x, cy]], { color: "#fff0cf", size: 24, squash: 0.95, tooth: 0.1, seed: "eye" + i }).dabs([[x + (mood === 3 ? 4 : -4), cy + 2]], { color: LINE, size: 11, squash: 0.95, tooth: 0, seed: "pupil" + i });
  if (m) s.wash(ellipse(176, 264, 27 * (0.5 + m / 2), 34 * m), { color: ["#ff9a45", "#ffc968"], opacity: 1, seed: "yawn" });
  else s.stroke(curve(mood > 2 ? [[152, 258], [176, 270], [200, 256]] : [[156, 266], [176, 256], [198, 267]]), { color: "#f6d9b4", width: 7, tooth: 0.3, seed: "mouth" });
}

/** The heron at the desk, with the key in its bill. up: 0 asleep, 1 half way, 2 awake. */
export function heron(s, up) {
  const pale = ["#dfe2e2", "#c5cdd3", "#eceae2"], leg = { color: "#c9743a", width: 11, tooth: 0.2, taper: 0.2 };
  s.stroke([curve([[112, 300], [116, 352], [110, 408], [128, 410]]), curve(up === 2 ? [[134, 300], [160, 340], [130, 368]] : up ? [[134, 300], [150, 350], [140, 392]] : [[134, 300], [136, 352], [140, 408], [158, 410]])], { ...leg, seed: "legs" });
  const body = blob([[52, 322], [66, 244], [104, 196], [146, 204], [164, 252], [150, 300], [108, 322]]);
  const [neck, w, hx, hy, tilt, bill, ring] = [
    [[[132, 226], [156, 200], [142, 172]], [56, 42, 36], 146, 172, 0.5, [[158, 164], [212, 232], [202, 240], [146, 188]], [207, 252]],
    [[[134, 226], [158, 188], [152, 148], [164, 108]], [55, 38, 34, 36], 164, 106, 0.3, [[186, 96], [262, 150], [256, 162], [178, 122]], [252, 174]],
    [[[136, 226], [166, 180], [136, 128], [150, 78]], [54, 30, 24, 26], 160, 66, 0.1, [[186, 54], [282, 72], [280, 84], [186, 84]], [258, 98]]][up];
  h.subject(s, union([body, limb(neck, w), ellipse(hx, hy, 32, 23, tilt)], { smooth: 2 }), { color: pale, ...ink, seed: "body", shade: blob([[60, 260], [96, 250], [110, 316], [56, 320]]) });
  s.wash(poly(bill, { round: 3 }), { color: ["#e6a04f", "#d9853f"], opacity: 1, seed: "bill" }).contour(poly(bill, { round: 3 }), { color: LINE, width: 5, seed: "bill line" }).stroke(curve([[hx - 26, hy - 12], [hx - 52, hy - 18], [hx - 76, hy - 4]]), { color: "#50617c", width: 11, tooth: 0.4, seed: "crest" });
  if (up) s.dabs([[hx + 6, hy - 6]], { color: LINE, size: 10, squash: 0.95, tooth: 0, seed: "eye" }); else s.stroke(curve([[hx - 6, hy - 6], [hx + 4, hy], [hx + 14, hy - 4]]), { color: LINE, width: 5, tooth: 0.2, seed: "eye" });
  const [rx, ry] = ring, key = [[[0, 21], [1, 104]], [[0, 78], [28, 78]], [[1, 103], [32, 103]]].map((q) => curve(q.map(([x, y]) => [rx + x, ry + y]))); for (const [k, wide] of [[LINE, 21], ["#ffd069", 11]]) s.contour(ellipse(rx, ry, 20, 21), { color: k, width: wide, slip: 0, breaks: 0, seed: "ring" }).stroke(key, { color: k, width: wide, tooth: 0.1, taper: 0, seed: "key" });
}
export { arc };
