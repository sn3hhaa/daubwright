// The five capybaras and Pip. One way of drawing them all; each is a body, a head and an arm on joints. (0, 0) is the neck, facing right.
import { blob, curve, ellipse, limb, place, poly, union } from "./engine/index.js";
import { COAT, CREAM, GOLD, LINE, WINE } from "./art.js";
const deg = Math.PI / 180, FAT = { ma: 0.9, nana: 1.18, captain: 1.1, waiter: 0.82 };
export const tall = (who) => (who === "ma" ? 34 : who === "pip" ? -10 : 6);
export const SHOULDER = [24, 104], FEET = 272;
const line1 = { line: LINE, free: 0.7 };
const bodyOf = (who) => { const w = FAT[who] ?? 1.04, y = -tall(who); return { w, y, shape: blob([[-52 * w, y + 6], [-86 * w, 70], [-112 * w, 150], [-108 * w, 236], [-60 * w, 270], [30 * w, 272], [86 * w, 240], [96 * w, 160], [74 * w, 84], [52 * w, 30], [30, y + 30]]) }; };
const skull = blob([[-62, 26], [-72, -22], [-50, -72], [-4, -92], [48, -88], [104, -76], [136, -60], [146, -22], [140, 16], [116, 36], [66, 40], [28, 52], [-24, 58]]);
const outline = (s, shape, o) => { s.contour(shape, { color: LINE, width: 4.2, vary: 1.1, tooth: 0.45, breaks: 0.2, slip: 4, wobble: 4, overshoot: 20, seed: "outline", ...o }); s.contour(shape, { color: LINE, width: 2.6, vary: 1.5, pressure: 0.6, tooth: 0.85, breaks: 0.6, slip: 7, wobble: 6, overshoot: 0, seed: "again", ...o }); };

const BODY = { w: 340, h: 340, anchor: [160, 56 + FEET] }, on = (s) => s.view({ x: 160, y: 56 });
export const capybaras = {
  leg: { w: 100, h: 130, anchor: [40, 20], paint(s0, h) { h.subject(s0.view({ x: 40, y: 20 }), limb([[0, 0], [0, 44], [0, 78], [32, 86]], [60, 50, 38, 26]), { color: ["#a97640", "#94653a"], ...line1, seed: "leg", light: false }); } },
  body: { ...BODY, paint(s0, h, { who }) { const s = on(s0), { w, shape } = bodyOf(who);
    h.thing(s, shape, COAT, { seed: "body", angle: 1.25, light: "#f2d9a0" });
    const dark = blob([[-86 * w, 70], [-46 * w, 90], [-54 * w, 240], [-108 * w, 230]]);
    s.wash(dark, { color: LINE, soft: 9, opacity: 0.13, patches: 0, within: shape, seed: "tone" }); s.hatch(dark, { color: LINE, within: shape, width: 8, spacing: 5.4, angle: 1.25, pressure: 0.46, tooth: 1, jitter: 0.9, fade: 0.9, seed: "shade" });
    outline(s, shape, { without: ellipse(20, -tall(who) - 12, 92, 66) });
    s.stroke([[[-60, 110], [-74, 140]], [[-30, 130], [-44, 164]], [[-66, 180], [-76, 212]], [[4, 200], [-4, 232]], [[20, 120], [14, 150]]].map(([a, b]) => curve([a, [(a[0] + b[0]) / 2 - 3, (a[1] + b[1]) / 2], b])), { color: "#7f5632", width: 5, tooth: 0.8, seed: "fur" }); } },
  // lid: 0 asleep, 1 looking. up: the ears fly back.
  head: { w: 290, h: 260, anchor: [110, 175], paint(s0, h, { who, lid, blush, up }) { const s = s0.view({ x: 110, y: 175 }), ear = place(ellipse(-34, -96, 19, 24, -0.35), { rotate: up ? -20 * deg : 0, ox: -34, oy: -80 }), all = union([skull, ear], { smooth: 2 });
    h.subject(s, ellipse(-8, -98, 14, 18, 0.1), { color: ["#94653a"], ...line1, seed: "ear far", light: false });
    h.thing(s, all, [COAT[0], COAT[2], COAT[0], COAT[1]], { seed: "head", angle: 1.15, light: "#f6dfa8" });
    h.rub(s, blob([[20, 50], [100, 36], [70, 26], [-30, 34], [-40, 52]]), "#9a6a3c", { seed: "jaw", angle: 0.1, press: 0.4, film: 0.2, within: skull });
    outline(s, all, { without: blob([[-60, 12], [-20, 26], [40, 26], [64, 60], [30, 84], [-50, 84], [-90, 40]]) });
    h.rub(s, ellipse(-32, -96, 9, 13, -0.35), "#7c4a3a", { seed: "ear in", width: 4, press: 0.8 });
    s.wash(blob([[104, -74], [138, -60], [147, -22], [140, 16], [120, 34], [96, 30], [92, -10], [94, -50]]), { color: ["#6f5a70", "#5d4a62", "#8a7080"], soft: 5, opacity: 0.85, patches: 0.4, pooling: 0.2, within: skull, seed: "muzzle" });
    s.stroke(curve([[118, -52], [126, -50], [130, -42]]), { color: "#33202c", width: 6, tooth: 0.2, taper: 0.4, seed: "nostril" });
    s.stroke(curve(blush ? [[142, 6], [118, 14], [92, 8], [80, -4]] : [[142, 6], [120, 12], [92, 12]]), { color: "#33202c", width: 5, tooth: 0.25, seed: "mouth" });
    if (lid) { s.dabs([[44, -51]], { color: "#231519", size: 24, squash: 0.95, tooth: 0, seed: "eye" }); s.dabs([[48, -55]], { color: "#fff3dc", size: 5, squash: 0.95, tooth: 0, seed: "glint" }); }
    else s.stroke(curve([[30, -52], [42, -45], [58, -50]]), { color: "#33202c", width: 6.5, tooth: 0.15, taper: 0.4, seed: "lid" });
    h.rub(s, ellipse(62, -14, blush ? 27 : 19, blush ? 19 : 13), blush ? "#e4574f" : "#d9705c", { seed: "cheek", width: 6, press: blush ? 0.9 : 0.55, film: blush ? 0.6 : 0.3, within: skull });
    s.stroke(curve([[-10, -88], [2, -106], [16, -100], [10, -90], [0, -96]]), { color: LINE, width: 5, tooth: 0.4, seed: "swirl" });
    if (who === "ma") { h.subject(s, blob([[-54, -86], [-46, -112], [2, -124], [40, -112], [46, -92], [0, -98]]), { color: ["#f6efe0", "#dfe6da"], line: "#7b6a62", seed: "towel", light: "#ffffff", free: 0.6 }); s.stroke(curve([[-44, -98], [0, -110], [40, -100]]), { color: "#c8564e", width: 6, tooth: 0.6, seed: "stripe" }); }
    if (who === "captain") { h.subject(s, blob([[-66, -78], [-58, -128], [6, -146], [62, -124], [66, -92], [0, -92]]), { color: CREAM, line: "#6b5a52", seed: "cap", free: 0.6 }); h.subject(s, blob([[-20, -92], [66, -98], [96, -82], [60, -80]]), { color: ["#1f3b46"], line: "#0f2029", seed: "peak", light: false, free: 0.5 }); s.dabs([[24, -114]], { color: GOLD[0], size: 16, seed: "badge" }); } } },
  // Laid over the head, so that the neck runs up into it without an edge; then what each one wears.
  neck: { ...BODY, paint(s0, h, { who }) { const s = on(s0), { w, shape } = bodyOf(who), y = -tall(who) + 62;
    s.wash(blob([[-60 * w, y - 30], [0, y - 16], [40, y - 22], [62 * w, 84], [40, 120], [-50, 124], [-86 * w, 84]]), { color: [COAT[0], COAT[1], COAT[2]], soft: 24, opacity: 0.9, mottle: 0.3, family: 0.1, patches: 0.5, angle: 1.2, within: shape, seed: "neck" });
    h.rub(s, blob([[-60, 40], [30, 60], [30, 150], [-60, 150]]), "#ecca8c", { seed: "ruff", angle: 1.2, press: 0.5, film: 0.2, within: shape });
    if (who === "ba" || who === "waiter") { const c = who === "ba" ? WINE : ["#23424a", "#2f5a62"]; h.subject(s, [blob([[48, y], [24, y - 22], [18, y + 18]]), blob([[48, y], [76, y - 16], [74, y + 22]])], { color: c, line: who === "ba" ? "#451522" : "#16282d", seed: "bow", light: false, free: 0.5 }); s.dabs([[48, y]], { color: c[1], size: 15, squash: 0.9, seed: "knot" }); }
    if (who === "nana") h.subject(s, blob([[-70, 22], [-116, 110], [-128, 210], [-40, 236], [60, 200], [84, 120], [62, 34], [10, 50]]), { color: ["#2f5b45", "#23483a", "#3f7257"], line: "#152d25", seed: "shawl", inner: [curve([[-40, 60], [-64, 140], [-70, 210]]), curve([[20, 70], [18, 150], [0, 214]])], light: "#7fae86" });
    if (who === "waiter") h.subject(s, blob([[-60, 60], [-88, 160], [-84, 236], [70, 236], [84, 160], [62, 66], [30, 100]]), { color: CREAM, line: "#6b5a52", seed: "coat", light: "#ffffff" }); } },
  // Painted straight, from the shoulder; the story lays it along shoulder, elbow, hand.
  arm: { w: 190, h: 80, anchor: [35, 40], reach: 115, paint(s0, h, { who }) { const s = s0.view({ x: 35, y: 40 });
    h.subject(s, union([limb([[0, 0], [58, 0], [115, 0]], [50, 42, 34]), ellipse(119, -2, 22, 19)]), { color: who === "ma" ? ["#dfae35", "#cf972a", "#edc659"] : who === "waiter" ? CREAM : who === "nana" ? ["#3f7257", "#2f5b45"] : COAT, line: who === "ma" ? "#7d5410" : who === "nana" ? "#152d25" : LINE, free: 0.6, open: ellipse(0, 0, 34, 34), seed: "arm", light: false }); } },
};
/** One capybara at (x, y) of the neck. hand: where the paw is; legs: null or how far they swing; lid 1 looks. */
export function capybara({ t, group, put }, { who, pitch = 0, lid = 0, hand, blush = 0, legs = null, up = 0 }, { x, y, rotation = 0, scale = 1 }) {
  const phase = who.length + who.charCodeAt(0), breath = Math.sin(t * 2.2 + phase), blink = lid && (t + phase * 0.37) % 2.9 < 0.13, face = { who, lid: lid && !blink ? 1 : 0, blush, up };
  group({ x, y, rotation, scale }, () => {
    if (legs !== null) for (const [lx, k] of [[-36, -1], [34, 1]]) put("leg", { x: lx, y: 236, rotation: -Math.atan(legs * k / 80) });
    const full = { y: FEET, scale: [1 - breath * 0.004, 1 + breath * 0.009] }, lift = breath * 2.4;
    put("body", full, { who }); put("head", { y: -tall(who) - lift, rotation: pitch * deg }, face); put("neck", full, { who });
    if (hand) { const [a, b] = SHOULDER; put("arm", { along: [[a, b - lift * 0.6], [(a + hand[0]) / 2 - 4, (b + hand[1]) / 2 + 30], hand] }, { who }); }
  });
}
