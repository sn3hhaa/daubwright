// The night people. A bell of a coat, a plain head and one loose ochre line. Sizes are texture pixels.
import { blob, curve, ellipse, limb, place, poly, union } from "./engine/index.js";
import { h } from "./iso.js";
export const LINE = "#efc67c", DARK = "#1b2440", HOT = "#e4566f", MILK = ["#f3efe0", "#dfe3e6"];
export const ink = { line: LINE, width: 7 };

const HEAD = blob([[60, 66], [68, 32], [100, 20], [134, 32], [142, 66], [130, 96], [100, 108], [70, 96]]);
const KIND = {
  badger: { color: ["#f1ebdc", "#dcd8d0"], shape: () => [HEAD, ellipse(68, 30, 13, 13), ellipse(134, 30, 13, 13)] },
  mouse: { color: ["#a7a3ae", "#bdb8bf"], shape: () => [HEAD, ellipse(60, 28, 25, 25), ellipse(142, 28, 25, 25)] },
  hare: { color: ["#cfa377", "#dfba90"], shape: () => [HEAD, limb([[82, 36], [72, -10], [76, -52]], [26, 30, 16]), limb([[118, 36], [130, -8], [150, -38]], [26, 30, 16])] },
  fox: { color: ["#d9743a", "#e88f52"], shape: () => [blob([[58, 58], [72, 30], [100, 24], [130, 30], [144, 58], [128, 90], [101, 110], [74, 90]]), poly([[62, 48], [58, -2], [94, 28]], { round: 6 }), poly([[140, 48], [144, -2], [108, 28]], { round: 6 })] },
  toad: { color: ["#8c9a4a", "#a5b160"], shape: () => [blob([[44, 74], [58, 42], [100, 32], [144, 42], [158, 74], [136, 104], [100, 110], [66, 104]]), ellipse(70, 38, 20, 19), ellipse(132, 38, 20, 19)] },
  mole: { color: ["#6d5a78", "#806c89"], shape: () => [HEAD] },
  hedgehog: { color: ["#e8cfa6", "#f2dfbd"], shape: () => [blob([[66, 70], [74, 44], [100, 38], [128, 44], [136, 70], [126, 96], [100, 108], [74, 96]])] },
};
/** arms: [left, right] from the shoulder outwards. mouth: smile, oh, yawn, up. look: -1 to 1. lift: eyes and face turned up. */
export function folk(s, { kind, dx = 0, dy = 0, coat, look = 0, lift = 0, tilt = 0, arms = [[[74, 128], [54, 160], [58, 192]], [[126, 128], [148, 160], [144, 192]]], shut, mouth = "smile", seed = kind, apron, size: S = 1 } = {}) {
  const K = KIND[kind], P = (q) => Array.isArray(q) ? q.map(P) : place(q, { x: dx, y: dy, scale: S, ox: 0, oy: 0 }), T = (q) => Array.isArray(q) ? q.map(T) : P(place(q, { rotate: tilt, ox: 100, oy: 106 })), X = look * 12, Y = -lift * 10;
  const c = Math.cos(tilt), k = Math.sin(tilt), pt = (x, y) => [(100 + (x - 100) * c - (y - 106) * k) * S + dx, (106 + (x - 100) * k + (y - 106) * c) * S + dy];
  if (kind === "hedgehog") h.subject(s, P(blob(Array.from({ length: 26 }, (_, i) => { const a = Math.PI * (0.78 + 1.44 * i / 25), r = i % 2 ? 1 : 1.24; return [100 + Math.cos(a) * 58 * r, 92 + Math.sin(a) * 72 * r, 1]; }))), { color: ["#7a5140", "#916450", "#653f33"], ...ink, light: false, seed: seed + "bristles" });
  h.subject(s, P([ellipse(82, 234, 17, 10), ellipse(122, 235, 17, 10)]), { color: K.color, ...ink, width: 5, light: false, seed: seed + "feet" });
  h.subject(s, P(blob([[76, 106], [126, 106], [142, 150], [158, 226, 1], [100, 238], [44, 226, 1], [58, 150]])), { color: coat, ...ink, seed: seed + "coat", shade: P(blob([[118, 126], [142, 150], [156, 226], [118, 234]])) });
  if (apron) h.rub(s, P(blob([[78, 142], [122, 142], [134, 222], [66, 222]])), apron, { seed: seed + "apron", angle: 1.4, press: 0.8, width: 14 });
  arms.forEach((a, i) => { h.subject(s, P(limb(a, [30, 28, 24])), { color: coat, ...ink, light: false, open: P(ellipse(a[0][0], a[0][1], 23, 20)), seed: seed + "arm" + i }); const [hx, hy] = a.at(-1), [px, py] = a.at(-2), l = Math.hypot(hx - px, hy - py) || 1; h.subject(s, P(ellipse(hx + (hx - px) / l * 12, hy + (hy - py) / l * 12, 13, 12)), { color: K.color, ...ink, width: 5, light: false, seed: seed + "hand" + i }); });
  h.subject(s, T(union(K.shape(), { smooth: 1 })), { color: K.color, ...ink, free: 0.6, light: false, seed: seed + "head" });
  const eyes = kind === "toad" ? [[70 + X * 0.4, 38 + Y * 0.5], [132 + X * 0.4, 38 + Y * 0.5]] : [[82 + X, 66 + Y], [120 + X, 66 + Y]];
  if (kind === "badger") for (const [x, d] of [[82, -1], [120, 1]]) s.wash(T(blob([[x + X - 9, 100 + Y], [x + X - 12, 60 + Y], [x + d * 4 - 8, 28], [x + d * 4 + 8, 28], [x + X + 12, 60 + Y], [x + X + 9, 100 + Y]])), { color: ["#2c2f45", "#3a3b52"], opacity: 1, seed: seed + "stripe" + d });
  if (kind === "fox") s.wash(T([blob([[62, 76], [92, 78], [100, 108], [76, 94]]), blob([[140, 76], [110, 78], [101, 108], [126, 94]])]), { color: "#f6e6cc", opacity: 1, seed: seed + "cheeks" });
  if (kind === "mouse") h.rub(s, T([ellipse(60, 28, 12, 13), ellipse(142, 28, 12, 13)]), "#e79a95", { seed: seed + "ears", width: 7, press: 0.7 });
  if (kind === "hare") h.rub(s, T([limb([[78, 14], [75, -36]], 9), limb([[127, 14], [144, -28]], 9)]), "#eba48d", { seed: seed + "ears", width: 7, press: 0.7 });
  const pale = kind === "badger" || kind === "mole", eye = pale ? "#fff3cf" : DARK, E = eyes.map(([x, y]) => pt(x, y));
  if (kind === "mole") { h.subject(s, T(ellipse(101 + X * 1.6, 84 + Y, 17, 14)), { color: ["#eb9d95", "#f3b3a6"], ...ink, width: 5, light: false, seed: seed + "snout" }); s.contour(T(ellipse(eyes[0][0], eyes[0][1], 15, 15)), { color: LINE, width: 4.5, seed: seed + "g1" }).contour(T(ellipse(eyes[1][0], eyes[1][1], 15, 15)), { color: LINE, width: 4.5, seed: seed + "g2" }); }
  if (shut) s.stroke(E.map(([x, y]) => curve([[x - 8, y - 1], [x, y + 4], [x + 8, y - 1]])), { color: eye, width: 5, tooth: 0.15, seed: seed + "eyes" }); else s.dabs(E, { color: eye, size: 11 * (S + 1) / 2, squash: 0.95, tooth: 0, seed: seed + "eyes" });
  const [mx, my] = pt(101 + X * 1.2, (kind === "toad" ? 80 : kind === "mole" ? 101 : 90) + Y);
  if (kind !== "toad" && kind !== "mole") s.dabs([pt(101 + X * 1.3, 78 + Y)], { color: kind === "mouse" ? "#d8686c" : DARK, size: 11, squash: 0.8, tooth: 0, seed: seed + "nose" });
  if (mouth === "yawn") s.wash(ellipse(mx, my + 4, 13, 16, tilt), { color: "#7d2f3c", opacity: 1, seed: seed + "mouth" }).wash(ellipse(mx, my + 13, 8, 6, tilt), { color: "#e98a83", opacity: 1, seed: seed + "tongue" });
  else if (mouth === "oh") s.wash(ellipse(mx, my + 1, 8, 9), { color: "#7d2f3c", opacity: 1, seed: seed + "mouth" });
  else { const w = (kind === "toad" ? 34 : 10) * S; s.stroke(curve([[mx - w, my - 2], [mx, my + (kind === "toad" ? 10 : 4)], [mx + w, my - 3]]), { color: kind === "mole" ? LINE : DARK, width: 4.5, tooth: 0.25, seed: seed + "mouth" }); }
  for (const x of kind === "toad" ? [60, 142] : [70, 132]) h.rub(s, ellipse(...pt(x + X * 0.6, 84 + Y), 11, 8), HOT, { seed: seed + "cheek" + x, width: 6, press: 0.6 });
}

/** An umbrella on its hook. open: 0 folded, 1 half, 2 open. */
export function umbrella(s, open, colors, seed) {
  s.stroke(curve([[150, 10], [150, 40]]), { color: LINE, width: 6, seed: seed + "hook" });
  if (open === 0) h.subject(s, blob([[150, 34, 1], [172, 70], [178, 130], [164, 196], [150, 222, 1], [136, 196], [122, 130], [128, 70]]), { color: colors, ...ink, seed: seed + "fold", inner: [curve([[150, 50], [140, 120], [148, 206]]), curve([[156, 56], [164, 120], [154, 200]])] });
  else { const w = open === 1 ? 70 : 132, top = 30, low = open === 1 ? 158 : 136, rim = [-1, -0.5, 0, 0.5, 1].map((q) => [150 + q * w, low - (1 - q * q) * -8]), scallop = []; for (let i = 4; i > 0; i--) { const [a, b] = [rim[i], rim[i - 1]]; scallop.push([a[0], a[1], 1], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 17]); }
    s.stroke(curve([[150, low - 12], [150, 214], [160, 228], [174, 216]]), { color: LINE, width: 9, tooth: 0.2, seed: seed + "stick" });
    h.subject(s, blob([[150 - w * 0.82, top + (low - top) * 0.46], [150 - w * 0.42, top + 8], [150, top - 4], [150 + w * 0.42, top + 8], [150 + w * 0.82, top + (low - top) * 0.46], ...scallop, [rim[0][0], rim[0][1], 1]]), { color: colors, ...ink, seed: seed + "open", inner: [1, 2, 3].map((i) => curve([[150, top], [150 + (rim[i][0] - 150) * 0.75, top + (low - top) * 0.4], rim[i]])) }); }
}
/** A bat, which hangs exactly like a folded umbrella. pose: 0 folded, 1 looking, 2 wings up, 3 wings down. */
export function bat(s, pose, colors, seed) {
  if (pose < 2) { umbrella(s, 0, colors, seed); if (pose) { h.subject(s, union([ellipse(150, 196, 25, 23), poly([[134, 208], [128, 240], [150, 216]]), poly([[166, 208], [172, 240], [150, 216]])], { smooth: 1 }), { color: colors, ...ink, light: false, seed: seed + "face" }); s.dabs([[141, 194], [159, 194]], { color: "#fff0b8", size: 10, squash: 0.95, tooth: 0, seed: seed + "eyes" }); } return; }
  const up = pose === 2 ? -58 : 34, wing = (d) => blob([[150 + d * 14, 110, 1], [150 + d * 70, 96 + up * 0.7], [150 + d * 134, 104 + up, 1], [150 + d * 104, 130 + up * 0.5, 1], [150 + d * 84, 122 + up * 0.4], [150 + d * 62, 146 + up * 0.2, 1], [150 + d * 40, 136], [150 + d * 16, 156, 1]]);
  h.subject(s, [wing(-1), wing(1)], { color: colors, ...ink, seed: seed + "wings" });
  h.subject(s, union([ellipse(150, 132, 24, 32), ellipse(150, 100, 26, 24), poly([[130, 92], [126, 58], [150, 80]]), poly([[170, 92], [174, 58], [150, 80]])], { smooth: 1 }), { color: colors, ...ink, light: false, seed: seed + "body" });
  s.dabs([[141, 100], [160, 100]], { color: "#fff0b8", size: 11, squash: 0.95, tooth: 0, seed: seed + "eyes" }).stroke(curve([[142, 113], [150, 117], [158, 113]]), { color: "#fff0b8", width: 4.5, tooth: 0.1, seed: seed + "mouth" });
}

/** A great shell with somebody small in it. out: 0 nobody to be seen, 1 looking out, 2 shouting back. */
export function shell(s, out, colors, seed) {
  h.subject(s, blob([[60, 222, 1], [36, 150], [70, 78], [150, 44], [232, 74], [262, 150], [238, 222, 1], [150, 236]]), { color: colors, ...ink, seed: seed + "shell", inner: [curve([[150, 48], [96, 84], [70, 150]]), curve([[150, 48], [206, 82], [230, 150]]), curve([[150, 48], [130, 74], [118, 104]]), curve([[150, 48], [172, 74], [184, 104]])] });
  s.wash(ellipse(150, 176, 66, 54), { color: ["#3a2340", "#4c2d4d"], opacity: 1, seed: seed + "mouth" });
  if (out) folk(s, { kind: "hedgehog", size: out === 1 ? 0.6 : 0.68, dx: out === 1 ? 90 : 82, dy: out === 1 ? 96 : 74, coat: ["#f0b03f", "#f8c763"], mouth: out === 2 ? "oh" : "smile", seed: seed + "small", arms: out === 2 ? [[[74, 128], [48, 112], [64, 92]], [[126, 128], [152, 112], [138, 92]]] : undefined });
}
