// The places, painted at page size. Each is painted once and never again.
import { blob, curve, ellipse, limb, makeRng, poly, rect, tint } from "./engine/index.js";
import { sliver } from "./engine/hand.js";
import { TEAS } from "./cast.js";

export const W = 1188, H = 840;
const all = rect(-30, -30, W + 60, H + 60), CREAM = "#fbeccb";
const stars = (s, n, area, seed, color = ["#fff3cf", "#f6dca0"]) => { const r = makeRng(seed), p = Array.from({ length: n }, () => [area[0] + r() * area[2], area[1] + r() * area[3]]).filter(([x, y]) => area[2] < 1000 || x > 540 || y > 390 || y < 28 || x < 30); s.dabs(p, { color, size: [3, 8], squash: 0.85, tooth: 0.3, seed }); };
// Night laid wet, then worked with a wide brush along one big slow curve.
function night(s, h, area, colors, { seed, turn = (x, y) => -0.25 + x * 0.0004, n = 70, glow, soft } = {}) {
  h.ground(s, area, colors, { seed, strokes: 0, busy: 0.3, chalk: 0.5, angle: -0.2 });
  if (glow) s.wash(ellipse(...glow.at), { color: glow.color, soft: 110, opacity: glow.k ?? 0.6, patches: 0, mottle: 1, seed: seed + "glow", within: area });
  h.brush(s, area, [...colors, tint(colors[1], { l: 0.05 }), tint(colors[2], { l: -0.03 })], { seed: seed + "bars", n, len: [120, 330], wid: [12, 38], angle: turn, jitter: 0.1, dry: 0.5, opacity: soft ? 0.4 : 0.62, taper: true, bow: 0.16 });
}
const tufts = (s, seed, area, color, n = 60, tall = 26) => { const r = makeRng(seed); s.wash(Array.from({ length: n }, () => { const x = area[0] + r() * area[2], y = area[1] + r() * area[3], k = tall * r.range(0.5, 1.3); return limb([[x, y], [x + r.range(-4, 8), y - k * 0.6], [x + r.range(-8, 16), y - k]], [5, 4, 1]); }), { color, patches: 0, rough: 0.5, seed }); };

export function cover(s, h) {
  night(s, h, all, ["#173a56", "#1f4d66", "#122c48", "#2f6474"], { seed: "cover sky", n: 90, turn: (x, y) => Math.atan2(y - 350, x - 820) + Math.PI / 2, glow: { at: [820, 330, 400, 360], color: ["#e8a95e", "#d98a56"], k: 0.62 } });
  s.wash(ellipse(820, 330, 300, 280), { color: ["#ffd48a", "#f7b566"], soft: 80, opacity: 0.6, patches: 0, seed: "halo" });
  stars(s, 46, [30, 20, 1130, 480], "cover stars");
  h.sweep(s, curve([[420, 120], [640, 60], [900, 50], [1150, 130]]), ["#8fc0b8", "#f2cf94"], { seed: "wind", count: 6, spread: 80, press: 0.5 });
  const hill = blob([[-30, 690, 1], [300, 640], [700, 610], [1000, 640], [W + 30, 700, 1], [W + 30, H + 30, 1], [-30, H + 30, 1]]);
  h.ground(s, hill, ["#23503f", "#33694a", "#183c3a", "#4c7f4e"], { seed: "cover hill", busy: 0.7, chalk: 0.5, angle: -0.08 });
  h.rub(s, blob([[520, 650], [800, 622], [1080, 660], [1000, 720], [640, 720]]), "#d8c06a", { seed: "hill light", press: 0.5, angle: -0.1 });
  tufts(s, "cover grass", [0, 690, W, 150], ["#5f9058", "#86a85e", "#1c4238"], 110, 34);
}
/** The great cup of the cover, in two halves so that the moon can sit in it. */
const CUP = ["#cf4a34", "#e2684a", "#ad3530"];
export const bigCupBack = { w: 760, h: 520, anchor: [340, 480], paint(s, h) { const v = s.view({ x: 340, y: 480, seed: "in" }); v.wash(ellipse(0, -300, 262, 50), { color: ["#7a2430", "#94303a"], pooling: 0.6, seed: "inside" }); v.wash(ellipse(0, -290, 238, 36), { color: ["#e2a04c", "#c97a34"], pooling: 0.7, seed: "tea" }); } };
export const bigCupFront = { w: 760, h: 520, anchor: [340, 480], paint(s, h) {
  const v = s.view({ x: 340, y: 480, seed: "in" });
  h.thing(v, ellipse(0, -8, 322, 34), ["#e8d3b0", "#f7e6c6", "#cdb18c"], { seed: "saucer", angle: 0.02 });
  h.edge(v, ellipse(0, -8, 322, 34), "#8c6240", { width: 4, breaks: 0.4, seed: "saucer line" });
  h.model(v, limb([[232, -232], [340, -250], [350, -130], [210, -96]], [42, 44, 44, 40]), { coat: CUP, angle: 1.2, n: 14, seed: "handle" });
  h.edge(v, limb([[232, -232], [340, -250], [350, -130], [210, -96]], [42, 44, 44, 40]), "#6e1f26", { width: 4, seed: "handle line" });
  const b = blob([[-264, -300, 1], [-180, -264], [0, -250], [180, -264], [264, -300, 1], [250, -190], [180, -70], [90, -22], [0, -14], [-90, -22], [-180, -70], [-250, -190]]);
  h.model(v, b, { coat: CUP, strokes: ["#e2684a", "#b93a32", "#f0835a", "#cf4a34"], angle: (x, y) => x * 0.0032 + 1.57, n: 60, len: [70, 170], wid: [14, 34], seed: "cup", shade: blob([[90, -256], [262, -296], [240, -170], [150, -50], [40, -16], [120, -120]]), lit: blob([[-230, -270], [-150, -250], [-160, -140], [-210, -170]]), light: "#ffc79a" });
  for (const [x, y, k] of [[-150, -170, 1], [-20, -130, 1.2], [120, -165, 1]]) { v.wash(Array.from({ length: 6 }, (_, i) => { const a = i * Math.PI / 3 + 0.3; return limb([[x + Math.cos(a) * 9 * k, y + Math.sin(a) * 8 * k], [x + Math.cos(a) * 34 * k, y + Math.sin(a) * 30 * k]], [8 * k, 17 * k]); }), { color: [CREAM, "#f7d9a8"], patches: 0, rough: 0.6, dry: 0.2, seed: "star" + x, within: b }); v.dabs([[x, y]], { color: "#efb04a", size: [17, 17], seed: "mid" + x }); }
  h.edge(v, b, "#6e1f26", { width: 5, breaks: 0.35, seed: "cup line" });
  v.stroke(curve([[-262, -300], [-180, -264], [0, -250], [180, -264], [262, -300]]), { color: "#ffd9ae", width: 8, tooth: 0.6, taper: 0.3, seed: "lip" });
} };

// 1. The yard, before and after the moon is up.
export const yard = (lit) => (s, h) => {
  const sky = blob([[-30, -30, 1], [W + 30, -30, 1], [W + 30, 520, 1], [-30, 520, 1]]);
  night(s, h, sky, lit ? ["#33508a", "#4668a0", "#2a4078", "#6f86b0"] : ["#1b2348", "#252f5a", "#141a38", "#323a68"], { seed: "yard sky", n: 60, glow: lit && { at: [830, 420, 330, 300], color: ["#ffd98c", "#f4bd78"], k: 0.75 } });
  stars(s, lit ? 26 : 60, [20, 16, 1150, 380], "yard stars");
  h.ground(s, blob([[-30, 440, 1], [160, 400], [420, 440], [700, 410], [960, 446], [W + 30, 400, 1], [W + 30, 600, 1], [-30, 600, 1]]), lit ? ["#3f6a80", "#54808c", "#345a74"] : ["#1a2a48", "#22365a", "#15213c"], { seed: "far hills", busy: 0.3, angle: -0.1 });
  // her house, one window burning
  h.thing(s, poly([[60, 420], [250, 412], [254, 560], [64, 566]]), lit ? ["#b08a78", "#c9a188", "#94705f"] : ["#4a4460", "#58506c", "#3b3650"], { seed: "house", angle: 1.4 });
  h.thing(s, blob([[30, 430, 1], [90, 330], [220, 322], [284, 420, 1], [160, 414]]), lit ? ["#8f4c44", "#a86050", "#743a3a"] : ["#33284a", "#403258", "#281f3c"], { seed: "thatch", angle: 0.8 });
  s.wash(poly([[106, 462], [150, 460], [152, 508], [108, 510]]), { color: ["#ffc45e", "#ffdf94"], patches: 0, seed: "window" }); s.wash(ellipse(130, 486, 70, 60), { color: "#ffb14a", soft: 40, opacity: 0.35, patches: 0, seed: "window glow" });
  s.stroke([curve([[129, 460], [130, 510]]), curve([[106, 486], [152, 484]])], { color: "#5a3a34", width: 4, tooth: 0.2, seed: "bars" });
  h.thing(s, blob([[194, 562, 1], [194, 486], [216, 468], [238, 484], [240, 560, 1]]), lit ? ["#5f7a5a", "#739068"] : ["#2a3650", "#344262"], { seed: "door", angle: 1.5 });
  const grass = blob([[-30, 560, 1], [260, 548], [600, 566], [900, 552], [W + 30, 568, 1], [W + 30, H + 30, 1], [-30, H + 30, 1]]);
  h.ground(s, grass, lit ? ["#4f8a62", "#6ca56c", "#3a7060", "#94bb74"] : ["#1c3a48", "#254a52", "#152c3e", "#2f5658"], { seed: "grass", busy: 0.7, chalk: 0.5, angle: 0.04 });
  if (lit) { h.rub(s, blob([[560, 680], [760, 640], [1040, 650], [1130, 720], [900, 780], [640, 760]]), "#ffe6a0", { seed: "pool of light", press: 0.6, angle: 0.03, film: 0.4 }); h.touches(s, curve([[60, 690], [300, 760], [560, 800], [900, 810], [1150, 740]]), 16, ["#f6d9e0", "#fff3cf"], { seed: "daisies", size: [5, 12], spread: 40 }); }
  tufts(s, "yard grass", [0, 640, W, 210], lit ? ["#8fc07a", "#3f7a58", "#b9d288"] : ["#33626a", "#1a3444", "#3f6e6c"], 120, 30);
};
// The well, middle of its foot on the anchor; back, front, and roof that hides the ropes' tops.
const STONE = ["#8d8ea0", "#a6a5b0", "#747690"];
export const wellBack = { w: 420, h: 600, anchor: [210, 580], paint(s, h) { const v = s.view({ x: 210, y: 580, seed: "in" });
  h.subject(v, [limb([[-136, -120], [-132, -440]], [26, 22]), limb([[136, -120], [132, -440]], [26, 22])], { color: ["#7a5240", "#946650", "#623f34"], seed: "posts", angle: 1.5, light: "#c79a78" });
  v.wash(ellipse(0, -168, 142, 34), { color: ["#0f1226", "#171b34"], patches: 0, pooling: 0.4, seed: "deep" }); } };
export const wellFront = { w: 420, h: 600, anchor: [210, 580], paint(s, h) { const v = s.view({ x: 210, y: 580, seed: "in" }), r = makeRng("stones");
  const wall = blob([[-164, -172, 1], [-100, -146], [0, -138], [100, -146], [164, -172, 1], [158, -20], [80, 4], [0, 8], [-80, 4], [-158, -20]]);
  h.model(v, wall, { coat: STONE, angle: 0.05, n: 34, seed: "wall", shade: blob([[60, -146], [164, -172], [158, -10], [70, 6]]) });
  const st = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { const x = -136 + i * 54 + (j % 2) * 24 + r.range(-5, 5), y = -124 + j * 34 + r.range(-3, 3) - Math.abs(x) * 0.05; st.push(blob([[x - 22, y - 12], [x + 18, y - 14], [x + 24, y + 8], [x - 18, y + 13]])); }
  for (let k = 0; k < 3; k++) v.wash(st.filter((_, i) => i % 3 === k), { color: [["#a9a6b4", "#bcb6bc"], ["#7f8098", "#8f90a4"], ["#9a8f98", "#b0a3a4"]][k], patches: 0.4, pooling: 0.8, rough: 0.7, within: wall, seed: "stone" + k });
  h.subject(v, limb([[-166, -172], [-90, -148], [0, -140], [90, -148], [166, -172]], 26), { color: ["#b9b4bd", "#cdc6c8", "#9896a8"], line: "#565570", seed: "rim", light: "#f4eee4" });
  h.edge(v, wall, "#4c4b68", { seed: "wall line", width: 4 }); } };
export const wellRoof = { w: 480, h: 220, anchor: [240, 200], paint(s, h) { const v = s.view({ x: 240, y: 200, seed: "in" });
  h.subject(v, blob([[-206, -20, 1], [-120, -128], [0, -176], [120, -128], [206, -20, 1], [110, -34], [0, -40], [-110, -34]]), { color: ["#a5483c", "#c0604a", "#83363a"], seed: "roof", angle: 0.9, light: "#f2a27a" });
  h.brush(v, blob([[-180, -30], [-110, -120], [0, -168], [110, -120], [180, -30], [0, -50]]), ["#c96a50", "#7c323a", "#dd8a68"], { seed: "tiles", n: 34, len: [28, 56], wid: [9, 16], angle: (x) => 1.5 - x * 0.006 });
  h.subject(v, limb([[-150, -16], [150, -16]], 20), { color: ["#7a5240", "#946650"], seed: "beam", light: false, angle: 0 }); } };
/** A rope: twist marks every 24 px, so that it can slide by one mark and seem to run on for ever. */
export const rope = { w: 40, h: 480, anchor: [20, 0], paint(s, h) { s.wash(limb([[20, -10], [20, 490]], 12, { cap: 0 }), { color: ["#d9b98a", "#c49f6c"], patches: 0, seed: "rope" }); s.stroke(Array.from({ length: 22 }, (_, i) => curve([[13, i * 24 - 6], [20, i * 24 + 2], [27, i * 24 + 6]])), { color: "#7a5638", width: 4, tooth: 0.2, taper: 0.2, wobble: 0.3, seed: "twist" }); } };
export const coil = { w: 170, h: 80, anchor: [85, 64], paint(s, h) { for (let i = 0; i < 4; i++) h.subject(s, limb(arcPts(85 + i * 3, 54 - i * 9, 58 - i * 5, 15), 11), { color: ["#d9b98a", "#c49f6c"], line: "#7a5638", seed: "coil" + i, light: false, free: 0.4 }); } };
const arcPts = (x, y, rx, ry) => Array.from({ length: 14 }, (_, i) => [x + Math.cos(i / 13 * 6.2) * rx, y + Math.sin(i / 13 * 6.2) * ry]);

// 2. The doorstep: a wall, an open door on the right, the way in.
export function doorstep(s, h) {
  night(s, h, all, ["#4a5a78", "#5a6b86", "#3c4a68", "#748294"], { seed: "wall", n: 60, turn: 0.05 });
  const r = makeRng("wall stones"), st = Array.from({ length: 15 }, () => { const x = r.range(-20, 860), y = r.range(300, 640), w = r.range(44, 90), k = r.range(24, 38); return blob([[x - w / 2, y - k / 2], [x + w / 2, y - k * 0.6], [x + w * 0.55, y + k * 0.4], [x - w * 0.45, y + k / 2]]); });
  s.wash(st, { color: ["#6d7c92", "#8490a0", "#566680"], pooling: 0.8, patches: 0.4, rough: 0.8, opacity: 0.7, seed: "stones" });
  const door = blob([[884, 640, 1], [880, 260], [930, 130], [1040, 80], [1150, 130], [W + 40, 240, 1], [W + 40, 640, 1]]);
  h.ground(s, door, ["#f2a24a", "#f7bd66", "#e2843c", "#ffd98c"], { seed: "inside light", angle: 1.2, busy: 0.4 });
  h.rub(s, ellipse(1050, 380, 110, 200), "#fff0b8", { seed: "lamp", press: 0.6, film: 0.4, within: door });
  h.thing(s, blob([[1110, 640, 1], [1106, 470], [1150, 440], [W + 30, 450, 1], [W + 30, 640, 1]]), ["#a8553a", "#c06a44"], { seed: "chair inside" });
  h.subject(s, limb([[884, 660], [880, 260], [930, 130], [1040, 80], [1150, 130], [W + 40, 236]], 44, { cap: 0 }), { color: ["#7d4b3a", "#96604a", "#653a30"], seed: "frame", angle: 1.4, light: "#e8a870" });
  h.ground(s, blob([[-30, 650, 1], [500, 634], [W + 30, 640, 1], [W + 30, H + 30, 1], [-30, H + 30, 1]]), ["#8b7f86", "#a2949a", "#756a78", "#bba9a0"], { seed: "step", busy: 0.55, angle: 0.01 });
  h.light(s, blob([[860, 650], [W + 30, 644], [W + 30, 790], [640, 830], [560, 780]]), "#ffc876", { seed: "door light", angle: 0.15, press: 0.55, soft: 24 });
  h.loose(s, [curve([[-10, 742], [300, 734], [620, 742]]), curve([[300, 736], [290, 790], [296, 850]])], "#5a5064", { seed: "slabs", width: 7 });
  const ivy = [curve([[20, 20], [60, 180], [30, 330], [70, 470], [40, 620]])]; s.stroke(ivy, { color: "#3c5c4c", width: 7, seed: "stem" }); h.touches(s, ivy[0], 44, ["#4f8a62", "#77a868", "#35664f"], { size: [12, 30], spread: 34, seed: "ivy" });
  s.wash(ellipse(600, 742, 210, 34), { color: "#2e2440", soft: 14, opacity: 0.8, patches: 0, seed: "moon shadow" }); s.wash(ellipse(250, 786, 130, 22), { color: "#3d3350", soft: 12, opacity: 0.5, patches: 0, seed: "badger shadow" });
}
// 3. The kitchen.
export function kitchen(s, h) {
  h.ground(s, all, ["#d98d52", "#e6a566", "#c97842", "#f0bd7e"], { seed: "kitchen wall", strokes: 0, busy: 0.3, angle: 0.3, chalk: 0.5 });
  h.brush(s, all, ["#e6a566", "#d0824a", "#efb878", "#dc9458"], { seed: "limewash", n: 80, len: [120, 280], wid: [18, 46], angle: (x, y) => 0.6 + x * 0.0007, jitter: 0.35, dry: 0.4, opacity: 0.6 });
  s.wash(ellipse(590, 380, 330, 270), { color: ["#ffd996", "#ffe6b0"], soft: 100, opacity: 0.7, patches: 0, seed: "lamp glow" });
  // night outside, still without a moon
  const pane = poly([[930, 70], [1128, 62], [1134, 268], [934, 276]]); h.ground(s, pane, ["#1f2c54", "#2a3a68", "#161f40"], { seed: "pane", busy: 0.3 }); stars(s, 9, [950, 80, 160, 170], "pane stars");
  h.subject(s, [limb([[930, 60], [928, 284]], 20), limb([[1134, 54], [1138, 276]], 20), limb([[918, 66], [1146, 58]], 20), limb([[916, 278], [1150, 270]], 26), limb([[1031, 66], [1034, 272]], 12)], { color: ["#8a4a34", "#a65e40"], seed: "sash", light: false, angle: 0 });
  // shelf with a few good things
  h.subject(s, limb([[812, 352], [1160, 344]], 18), { color: ["#8a4a34", "#a65e40"], seed: "shelf", light: "#e8a878", angle: 0 });
  h.thing(s, blob([[850, 342, 1], [844, 300], [866, 284], [890, 300], [886, 342, 1]]), ["#4f7f86", "#6a9c9c"], { seed: "jar a" }); h.thing(s, blob([[916, 340, 1], [912, 312], [940, 304], [966, 312], [962, 340, 1]]), ["#efe0c0", "#fff0d4"], { seed: "jar b" }); h.thing(s, limb([[1100, 336], [1100, 296]], [30, 26]), ["#c2483c", "#d8664c"], { seed: "jar c" });
}
export function kitchenTable(s, h) {
  // the table
  const top = blob([[-30, 626, 1], [400, 604], [800, 604], [W + 30, 622, 1], [W + 30, H + 30, 1], [-30, H + 30, 1]]);
  h.ground(s, top, ["#8f4a3c", "#a65c48", "#783a36", "#bd7456"], { seed: "table", busy: 0.6, angle: 0.02 });
  const runner = blob([[90, 634, 1], [600, 616], [1110, 632, 1], [1160, H + 30, 1], [30, H + 30, 1]]); h.ground(s, runner, ["#f3e3c4", "#fbf0d8", "#e4cda8"], { seed: "cloth", angle: 0.05, busy: 0.3 });
  h.brush(s, limb([[80, 664], [600, 646], [1120, 662]], 20), ["#4f8f96", "#6fa8a4"], { seed: "cloth stripe", n: 36, len: [40, 90], wid: [7, 13], angle: (x) => (x - 600) * 0.00006 });
}
export const kitchenChair = { w: 380, h: 420, anchor: [190, 400], paint(s, h) { h.subject(s, [limb([[56, 400], [44, 60]], [28, 30]), limb([[324, 400], [336, 60]], [28, 30]), limb([[40, 74], [190, 34], [340, 74]], [30, 46, 30])], { color: ["#7c4434", "#99583f", "#64332c"], seed: "chair", light: "#d99a6c", angle: 1.2 }); } };
// 4. The window: the wall, then what is outside.
export const WIN = { x: 520, y: 118, w: 580, h: 470 };
export function parlour(s, h) {
  const { x, y, w, h: k } = WIN, hole = poly([[x, y], [x + w, y - 6], [x + w + 4, y + k], [x - 4, y + k + 4]]);
  h.ground(s, all, ["#6f7a4a", "#828c54", "#5b683f", "#98995c"], { seed: "parlour wall", strokes: 0, angle: 0.4, chalk: 0.5, without: hole });
  h.brush(s, all, ["#7d8850", "#667244", "#949a60", "#74804c"], { seed: "parlour strokes", n: 80, len: [100, 260], wid: [16, 42], angle: (px, py) => 1.2 - px * 0.0005, jitter: 0.3, dry: 0.42, opacity: 0.6, without: hole });
  s.wash(ellipse(170, 600, 330, 270), { color: ["#f0c36a", "#e8b05a"], soft: 110, opacity: 0.55, patches: 0, seed: "moonlight in", without: hole });
  h.ground(s, blob([[-30, 716, 1], [600, 700], [W + 30, 712, 1], [W + 30, H + 30, 1], [-30, H + 30, 1]]), ["#7d4a3c", "#965e48", "#673a34", "#ac7656"], { seed: "boards", busy: 0.6, angle: 0.02 });
  h.subject(s, [limb([[x - 14, y - 16], [x - 18, y + k + 10]], 34), limb([[x + w + 14, y - 22], [x + w + 18, y + k + 6]], 34), limb([[x - 34, y - 14], [x + w + 34, y - 22]], 36), limb([[x - 56, y + k + 18], [x + w + 56, y + k + 14]], 42)], { color: ["#b98a58", "#cfa270", "#9a6c42"], seed: "window frame", light: "#f4d6a4", angle: 0.05 });
  s.wash(ellipse(180, 768, 130, 20), { color: "#3b2430", soft: 14, opacity: 0.5, patches: 0, seed: "shade a" }); s.wash(ellipse(394, 790, 110, 18), { color: "#3b2430", soft: 12, opacity: 0.5, patches: 0, seed: "shade b" });
}
export const outside = (lit) => ({ w: WIN.w + 24, h: WIN.h + 24, anchor: [12, 12], paint(s, h) {
  const a = rect(0, 0, WIN.w + 24, WIN.h + 24);
  night(s, h, a, lit ? ["#2f4f78", "#40668a", "#263f68", "#5f8898"] : ["#0f1630", "#161f3e", "#0b1024", "#1d2848"], { seed: "out", n: 34 });
  h.ground(s, blob([[-10, 330, 1], [200, 306], [420, 326], [620, 300, 1], [620, 520, 1], [-10, 520, 1]]), lit ? ["#3f7058", "#558866", "#33604e"] : ["#0f1c2c", "#15283a", "#0b1522"], { seed: "out ground", busy: 0.5 });
  s.wash([limb([[56, 420], [66, 200], [40, -10]], [56, 40, 34]), limb([[64, 210], [130, 130], [180, 40]], [26, 18, 8]), limb([[560, 400], [548, 180], [580, -10]], [40, 32, 24])], { color: lit ? ["#4b4a62", "#5e5a70"] : ["#0a0f20", "#10162a"], rough: 0.7, seed: "trunks" });
  s.wash(limb([[130, 246], [210, 222], [300, 232]], [12, 13, 5]), { color: lit ? ["#4b4a62", "#5e5a70"] : ["#0a0f20", "#10162a"], rough: 0.7, seed: "branch" }); if (lit) h.rub(s, blob([[90, 380], [300, 340], [520, 370], [480, 480], [120, 480]]), "#ffe2a0", { seed: "light on grass", press: 0.55, film: 0.35, angle: 0.02 }); else stars(s, 16, [100, 10, 440, 200], "out stars");
} });
/** The inner edge of the sill, in front of those outside. */
export const sill = { w: WIN.w + 160, h: 60, anchor: [80, 18], paint(s, h) { h.subject(s, limb([[24, 28], [WIN.w + 136, 24]], 40), { color: ["#b98a58", "#cfa270", "#9a6c42"], seed: "sill", light: "#f4d6a4", angle: 0 }); } };
/** Eyes in the dark, one pair for each. */
export const eyes = (r, color) => ({ w: 90, h: 50, anchor: [45, 25], paint(s) { s.wash([ellipse(45 - r * 1.35, 25, r, r * 0.86), ellipse(45 + r * 1.35, 25, r, r * 0.86)], { color, patches: 0, pooling: 0.3, seed: "eyes" }); s.dabs([[45 - r * 1.35, 25], [45 + r * 1.35, 25]], { color: "#0b1024", size: [r, r], squash: 0.95, tooth: 0, seed: "pupils" }); } });
export const shutter = (side) => ({ w: 310, h: 500, anchor: [side > 0 ? 10 : 300, 14], paint(s, h) {
  const b = poly([[10, 12], [300, 10], [300, 488], [10, 490]]), C = ["#b4543c", "#c96a4a", "#963f34"];
  h.model(s, b, { coat: C, strokes: [...C, "#dc8460"], angle: 1.55, n: 46, len: [90, 220], wid: [16, 34], seed: "boards" });
  s.stroke([82, 155, 228].map((x) => curve([[x, 14], [x + 2, 250], [x - 1, 488]])), { color: "#5e2426", width: 5, tooth: 0.5, taper: 0.1, seed: "gaps" });
  h.subject(s, [limb([[14, 90], [296, 88]], 34, { cap: 0 }), limb([[14, 404], [296, 402]], 34, { cap: 0 })], { color: ["#a2483a", "#ba5c44"], seed: "battens", angle: 0, light: "#f0a47c" });
  h.edge(s, b, "#5e2426", { seed: "shutter line", width: 5 }); const kx = side > 0 ? 270 : 40; s.dabs([[kx, 252]], { color: "#e8b85a", size: [26, 26], squash: 0.95, tooth: 0.05, seed: "knob" });
} });
// 5. The hill, as high as she could get.
export function hill(s, h) {
  night(s, h, all, ["#1c4058", "#26536a", "#153048", "#3b6c78"], { seed: "hill sky", n: 90, turn: (x, y) => -0.5 + y * 0.0009 + x * 0.0003 });
  stars(s, 74, [20, 16, 1150, 520], "hill stars");
  h.sweep(s, curve([[600, 330], [800, 210], [980, 170], [1170, 190]]), ["#7fb0b4", "#b8cdb8"], { seed: "high wind", count: 6, spread: 120, press: 0.45 });
  h.ground(s, blob([[-30, 610, 1], [200, 560], [420, 590], [W + 30, 540, 1], [W + 30, 760, 1], [-30, 760, 1]]), ["#1c4650", "#26585c", "#153842"], { seed: "hill far", busy: 0.4 });
  h.ground(s, blob([[-30, 800, 1], [240, 724], [560, 668], [860, 672], [1080, 716], [W + 30, 770, 1], [W + 30, H + 30, 1], [-30, H + 30, 1]]), ["#8a7a3c", "#a8944a", "#6c6434", "#c4ae5c"], { seed: "hill top", busy: 0.7, chalk: 0.6, angle: -0.05 });
  h.rub(s, blob([[440, 710], [700, 676], [960, 704], [900, 780], [560, 784]]), "#f4dc8c", { seed: "hill warm", press: 0.6, film: 0.35, angle: 0 });
  tufts(s, "hill grass", [0, 770, W, 80], ["#cdb867", "#6c6434", "#e6d48a"], 110, 36);
  h.subject(s, blob([[1062, 742, 1], [1058, 640], [1078, 610], [1112, 604], [1142, 622], [1138, 744, 1]]), { color: ["#6a4a44", "#805c50", "#523836"], seed: "stump", angle: 1.5, light: "#c79a78" });
  s.wash(ellipse(1100, 616, 38, 12), { color: ["#c9a07a", "#dcb890"], pooling: 0.7, seed: "stump top" });
}
// 6. The valley from above, dark; then what each colour does to it.
const HILLS = [blob([[-30, 470, 1], [180, 410], [430, 450], [720, 396], [980, 440], [W + 30, 400, 1], [W + 30, 640, 1], [-30, 640, 1]]), blob([[-30, 560, 1], [240, 500], [520, 540], [860, 490], [W + 30, 540, 1], [W + 30, 760, 1], [-30, 760, 1]]), blob([[-30, 690, 1], [260, 640], [470, 600], [650, 588], [830, 604], [1010, 660], [W + 30, 700, 1], [W + 30, H + 30, 1], [-30, H + 30, 1]])];
const RIVER = limb([[1130, 470], [1000, 500], [1060, 540], [930, 570], [960, 610], [1090, 640], [1210, 690]], [8, 14, 20, 28, 38, 52, 70]), ROOFS = [[190, 560, 1], [250, 548, 0.8], [292, 572, 1.1], [150, 590, 0.9], [350, 556, 0.8], [230, 604, 1.15]];
const house = ([x, y, k]) => ({ wall: poly([[x - 20 * k, y - 18 * k], [x + 20 * k, y - 19 * k], [x + 20 * k, y + 12 * k], [x - 20 * k, y + 13 * k]]), roof: blob([[x - 28 * k, y - 16 * k, 1], [x - 12 * k, y - 42 * k], [x + 12 * k, y - 43 * k], [x + 28 * k, y - 17 * k, 1]]) });
export function valley(s, h, c) {
  const C = c ?? { sky: ["#141c3a", "#1c2648", "#0f152c", "#2a3254"], far: ["#1a2440", "#222e4e", "#141c34"], mid: ["#16283c", "#1e344a", "#101e30"], near: ["#1b2f38", "#254046", "#13242e"], river: ["#22304e", "#2c3c5c"], wall: ["#2c3048", "#383c56"], roof: ["#201f38", "#2a2844"] };
  night(s, h, rect(-30, -30, W + 60, 540), C.sky, { seed: "valley sky", n: 74, soft: true, turn: (x, y) => Math.atan2(y - 230, x - 770) + Math.PI / 2, glow: C.glow && { at: [810, 230, 330, 300], color: C.glow, k: 0.8 } });
  stars(s, c ? 34 : 90, [16, 12, 1156, 380], "valley stars");
  h.ground(s, HILLS[0], C.far, { seed: "v far", busy: 0.4, angle: -0.08 }); h.ground(s, HILLS[1], C.mid, { seed: "v mid", busy: 0.55, angle: 0.06, chalk: 0.6 });
  h.brush(s, HILLS[1], C.mid.map((q) => tint(q, { l: 0.04 })), { seed: "fields", n: 40, len: [80, 200], wid: [10, 24], angle: (x) => (x < 600 ? 0.25 : -0.2), dry: 0.4, taper: true });
  s.wash(RIVER, { color: C.river, pooling: 0.5, patches: 0.4, rough: 0.5, seed: "river" }); if (c) h.rub(s, RIVER, "#fff6e0", { seed: "river light", angle: 0, press: 0.6, film: 0.1, width: 8 });
  const v = ROOFS.map(house); h.thing(s, v.map((q) => q.wall), C.wall, { seed: "walls", light: false }); h.thing(s, v.map((q) => q.roof), C.roof, { seed: "roofs", light: false });
  s.wash(ROOFS.map(([x, y, k]) => rect(x - 6 * k, y - 11 * k, 12 * k, 13 * k)), { color: ["#ffc45e", "#ffdf94"], patches: 0, seed: "windows" });
  h.ground(s, HILLS[2], C.near, { seed: "v near", busy: 0.7, chalk: 0.6, angle: -0.04 }); if (c) h.rub(s, blob([[420, 640], [650, 604], [880, 640], [820, 720], [480, 730]]), C.glow[0], { seed: "near light", press: 0.6, film: 0.3, angle: 0 });
  tufts(s, "valley grass", [0, 740, W, 110], [...C.near.map((q) => tint(q, { l: 0.08 }))], 110, 34);
  if (c) h.touches(s, curve([[40, 720], [300, 740], [600, 790], [900, 770], [1160, 740]]), 18, C.flower, { seed: "flowers", size: [7, 17], spread: 46 });
}
export const LIT = {
  rosehip: { sky: ["#613372", "#7a3f7e", "#4c2862", "#98507f"], glow: ["#ffb09a", "#ff9a8c"], far: ["#8f5490", "#ab6c9c", "#744680"], mid: ["#c2647c", "#d98488", "#a24e74"], near: ["#8a3f64", "#a65472", "#6e3258", "#cf7480"], river: ["#ffc9b4", "#ffe0c8"], wall: ["#ffe0c8", "#f6c8b4"], roof: ["#7c2f58", "#94406a"], flower: ["#ffd6c4", "#ff8a7c", "#fff0dc"] },
  mint: { sky: ["#1a4a5e", "#245e6a", "#143a50", "#3a7f7c"], glow: ["#d4f4b8", "#aee6b0"], far: ["#3a8480", "#52a08e", "#2c6c70"], mid: ["#6fb478", "#93cc86", "#529a70"], near: ["#2f7a5c", "#46946a", "#246050", "#7cbc78"], river: ["#d8f6dc", "#f0ffe8"], wall: ["#f0f4d4", "#d8e8c0"], roof: ["#1f5a5c", "#2c7068"], flower: ["#fdfbe0", "#c4f0a4", "#ffe28c"] },
  honey: { sky: ["#74402e", "#8e5230", "#5a3030", "#b06e38"], glow: ["#ffe08a", "#ffc85c"], far: ["#a86a3c", "#c48648", "#8a5434"], mid: ["#dca444", "#eec05e", "#c08638"], near: ["#8c6a2c", "#a88438", "#6e5228", "#d4aa4c"], river: ["#fff0b8", "#fff8dc"], wall: ["#fff0cc", "#f8dca4"], roof: ["#8a3f28", "#a45434"], flower: ["#fff4c4", "#ff9e50", "#ffd968"] },
};
export const glow = (color) => ({ w: 700, h: 700, anchor: [350, 350], paint(s) { s.wash(ellipse(350, 350, 170, 170), { color, soft: 150, patches: 0, mottle: 0.4, opacity: 0.75, seed: "glow" }); } });
