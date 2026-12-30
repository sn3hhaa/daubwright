// Two invented best friends in four moments, modelled in light and shade. main.js repaints them and puts them on the strip.
import { blob, curve, ellipse, limb, makeRng, mix, rect, tint, union } from "./engine/index.js";

export const W = 1200, H = 880;
let s;
const calm = { patches: 0, pooling: 0, mottle: 0.15, variation: 0.25, family: 0, rough: 0.1 };
const at = (x, y, z, tilt = 0) => { const q = Math.cos(tilt), k = Math.sin(tilt); return (u, v) => [x + (u * q - v * k) * z, y + (u * k + v * q) * z]; };

// Imani: deep brown skin, round cheeks, a cloud of coils, gold hoops. Rory: pale and freckled, long face, big nose, ginger mop.
const IMANI = { skin: "#9a5f3f", lit: "#c98b62", dark: "#5f3226", flush: "#b4513f", lip: "#a34545", hair: "#2c1d22", iris: "#4a2a1c", brow: "#2a1a1c", wide: 0.385, jaw: 0.255, nose: 0.1 };
const RORY = { skin: "#eab899", lit: "#fbdcc2", dark: "#b06a55", flush: "#e2705c", lip: "#cc6458", hair: "#c4592a", iris: "#5b8a86", brow: "#a5512c", wide: 0.345, jaw: 0.195, nose: 0.085, freckles: true };

function head(x, y, z, who, { tilt = 0, look = [0, 0], eyes = "open", mouth = "grin", turn = 0, brow = 0, cross = 0, id }) {
  const P = at(x, y, z, tilt), S = z, w = who.wide, open = mouth === "grin" ? 0.07 : mouth === "tongue" ? 0.1 : mouth === "oh" ? 0.06 : 0, wash = (sh, color, o = {}) => s.wash(sh, { ...calm, color, seed: id + (wash.n = (wash.n ?? 0) + 1), ...o });
  const skull = blob([P(-w * 0.86, -0.28), P(-w * 0.45, -0.49), P(0, -0.53), P(w * 0.45, -0.49), P(w * 0.86, -0.28), P(w, 0), P(w * 0.9, 0.17), P(who.jaw, 0.36 + open), P(who.jaw * 0.45, 0.48 + open), P(0, 0.5 + open), P(-who.jaw * 0.45, 0.48 + open), P(-who.jaw, 0.36 + open), P(-w * 0.9, 0.17), P(-w, 0)]);
  for (const d of [-1, 1]) { const ear = blob([P(d * w * 0.95, -0.08), P(d * (w + 0.07), -0.11), P(d * (w + 0.085), 0), P(d * (w + 0.05), 0.12), P(d * w * 0.94, 0.14)]); wash(ear, d < 0 ? who.skin : mix(who.skin, who.dark, 0.4)); wash(blob([P(d * (w + 0.01), -0.05), P(d * (w + 0.055), -0.06), P(d * (w + 0.045), 0.05), P(d * (w + 0.01), 0.07)]), who.dark, { soft: S * 0.012, opacity: 0.6 }); }
  wash(skull, who.skin);
  const on = { within: skull };
  wash(blob([P(w * 0.45, -0.5), P(w * 0.62, -0.1), P(w * 0.6, 0.14), P(who.jaw * 0.75, 0.34), P(0.02, 0.56 + open), P(0.5, 0.6), P(0.55, -0.4)]), mix(who.skin, who.dark, 0.6), { ...on, soft: S * 0.07, opacity: 0.85 });
  wash(blob([P(-0.3, 0.42 + open), P(0, 0.47 + open), P(0.3, 0.42 + open), P(0.3, 0.6 + open), P(-0.3, 0.6 + open)]), who.dark, { ...on, soft: S * 0.04, opacity: 0.6 });
  wash(ellipse(...P(-w * 0.3, -0.32), S * 0.2, S * 0.1, tilt - 0.2), who.lit, { ...on, soft: S * 0.06, opacity: 0.9 });
  wash(ellipse(...P(-w * 0.56, 0.1), S * 0.12, S * 0.075, tilt), who.lit, { ...on, soft: S * 0.04, opacity: 0.9 });
  for (const d of [-1, 1]) wash(ellipse(...P(d * w * 0.55 + turn, 0.15), S * 0.12, S * 0.085, tilt), who.flush, { ...on, soft: S * 0.05, opacity: d < 0 ? 0.42 : 0.5 });
  if (mouth === "puff") for (const d of [-1, 1]) wash(ellipse(...P(d * w * 0.62, 0.23), S * 0.15, S * 0.13, tilt), d < 0 ? who.lit : who.skin, { soft: S * 0.03, opacity: 0.9 });
  const jaw = curve([P(-w, 0.02), P(-w * 0.9, 0.17), P(-who.jaw, 0.36 + open), P(-who.jaw * 0.45, 0.48 + open), P(0, 0.5 + open), P(who.jaw * 0.45, 0.48 + open), P(who.jaw, 0.36 + open), P(w * 0.9, 0.17), P(w, 0.02)]); s.contour(jaw, { color: mix(who.dark, "#2a1218", 0.35), width: S * 0.013, seed: id + "jaw" });
  // Eyes
  const ey = -0.03, ex = w * 0.47;
  for (const d of [-1, 1]) {
    const E = (u, v) => P(turn + d * ex + u * 0.1, ey + v * 0.1);
    wash(ellipse(...E(0, -0.35), S * 0.12, S * 0.085, tilt), mix(who.skin, who.dark, 0.75), { ...on, soft: S * 0.035, opacity: 0.7 });
    if (eyes === "shut") { wash(limb([E(-1, 0.15), E(-0.5, -0.3), E(0, -0.45), E(0.5, -0.3), E(1, 0.15)], [S * 0.012, S * 0.022, S * 0.026, S * 0.022, S * 0.012]), who.brow); wash(limb([E(-0.8, 0.55), E(0, 0.32), E(0.8, 0.55)], S * 0.014), who.dark, { soft: S * 0.008, opacity: 0.7 }); }
    else {
      const k = eyes === "wide" ? 0.62 : 0.42, white = blob([E(-1, 0.05), E(-0.5, -k * 0.85), E(0, -k), E(0.55, -k * 0.8), E(1, 0.05), E(0.5, 0.36), E(0, 0.42), E(-0.5, 0.36)]);
      wash(white, "#f4ebe2"); wash(limb([E(-0.95, -0.2), E(0, -k * 0.8), E(0.95, -0.2)], S * 0.028), "#a98d86", { within: white, soft: S * 0.008, opacity: 0.6 });
      const gx = look[0] * 0.4 - d * cross * 0.5, gy = look[1] * 0.25, c = E(gx, gy - 0.05); wash(ellipse(...c, S * 0.046, S * 0.048), who.iris, { within: white }); wash(ellipse(...c, S * 0.024, S * 0.025), "#1c1216", { within: white }); wash(ellipse(c[0] - S * 0.015, c[1] - S * 0.016, S * 0.009), "#ffffff");
      wash(limb([E(-1.05, 0.08), E(-0.5, -k * 0.95), E(0, -k * 1.12), E(0.55, -k * 0.92), E(1.08, 0)], [S * 0.008, S * 0.017, S * 0.02, S * 0.019, S * 0.009]), who.brow); wash(limb([E(-0.8, -0.5), E(0, -k * 1.65), E(0.9, -0.45)], S * 0.009), who.dark, { opacity: 0.7, soft: S * 0.004 }); wash(limb([E(-0.7, 0.42), E(0, 0.55), E(0.8, 0.36)], S * 0.01), who.dark, { opacity: 0.5, soft: S * 0.005 });
    }
    const b = -1.35 - (eyes === "wide" ? 0.45 : 0) - (d > 0 ? brow : 0); wash(limb([E(-d * 1.05, b + 0.25), E(-d * 0.2, b - 0.12), E(d * 0.5, b - 0.18), E(d * 1.25, b + 0.28)], [S * 0.03, S * 0.036, S * 0.028, S * 0.01]), who.brow, { rough: 0.5, dry: 0.25 });
  }
  // Nose, lit from the left
  const n = who.nose, N = (u, v) => P(turn * 1.5 + u, v);
  wash(blob([N(0.02, -0.1), N(0.045, 0.02), N(n * 0.95, 0.14), N(n * 0.8, 0.185), N(0.01, 0.15), N(0.015, 0)]), mix(who.skin, who.dark, 0.7), { soft: S * 0.014, opacity: 0.85 });
  wash(limb([N(-0.012, -0.08), N(-0.016, 0.06), N(-0.012, 0.13)], [S * 0.022, S * 0.03, S * 0.05]), who.lit, { soft: S * 0.012, opacity: 0.95 });
  wash(limb([N(-n, 0.17), N(-0.035, 0.2), N(0.035, 0.2), N(n, 0.17)], [S * 0.012, S * 0.02, S * 0.02, S * 0.012]), who.dark, { soft: S * 0.007, opacity: 0.85 }); for (const d of [-1, 1]) wash(ellipse(...N(d * n * 0.48, 0.186), S * 0.017, S * 0.0095, tilt - d * 0.3), mix(who.dark, "#1c1216", 0.6));
  wash(limb([N(-n * 0.95, 0.12), N(-n * 1.12, 0.16), N(-n * 0.85, 0.19)], S * 0.009), who.dark, { opacity: 0.75, soft: S * 0.003 }); wash(ellipse(...N(-0.015, 0.125), S * 0.014, S * 0.011), "#fff4e6", { soft: S * 0.005, opacity: 0.8 });
  // Mouth
  const M = (u, v) => P(turn * 1.2 + u, 0.3 + v), lip = who.lip;
  if (mouth === "grin" || mouth === "tongue" || mouth === "oh") {
    const a = mouth === "oh" ? 0.075 : 0.17, deep = mouth === "tongue" ? 0.15 : mouth === "oh" ? 0.13 : 0.14, up = mouth === "oh" ? -0.05 : -0.035, hole = blob([M(-a, up), M(-a * 0.5, up + 0.004), M(0, up + 0.012), M(a * 0.5, up + 0.004), M(a, up), M(a * 0.82, deep * 0.55), M(a * 0.4, deep * 0.92), M(0, deep), M(-a * 0.4, deep * 0.92), M(-a * 0.82, deep * 0.55)]);
    wash(limb([...hole.pts, hole.pts[0]], S * 0.034), lip); wash(limb([M(-a * 0.7, deep * 0.8), M(0, deep + 0.02), M(a * 0.5, deep * 0.85)], S * 0.014), tint(lip, { l: 0.13 }), { soft: S * 0.006, opacity: 0.8 });
    wash(hole, "#3a1520"); if (mouth !== "oh") wash(blob([M(-a * 0.9, up), M(0, up + 0.012), M(a * 0.9, up), M(a * 0.74, up + 0.045), M(0, up + 0.06), M(-a * 0.74, up + 0.045)]), "#f8f0e4", { within: hole });
    if (mouth === "tongue") { const t = blob([M(-0.085, 0.075), M(0, 0.06), M(0.085, 0.075), M(0.1, 0.17), M(0.06, 0.255), M(0, 0.275), M(-0.06, 0.255), M(-0.1, 0.17)]); wash(t, "#dd6f70"); wash(limb([M(0.002, 0.09), M(0.004, 0.22)], S * 0.013), "#a8404c", { soft: S * 0.006, opacity: 0.8 }); wash(ellipse(...M(-0.045, 0.19), S * 0.025, S * 0.04), "#f3a59c", { soft: S * 0.012, opacity: 0.8 }); wash(limb([M(0.07, 0.24), M(0, 0.285), M(-0.06, 0.262)], S * 0.012), who.dark, { soft: S * 0.008, opacity: 0.7 }); }
    else wash(ellipse(...M(0, deep * 0.9), S * a * 0.55, S * deep * 0.3, tilt), "#cc5f62", { within: hole, soft: S * 0.008 });
    if (mouth !== "oh") for (const d of [-1, 1]) wash(limb([N(d * (n + 0.02), 0.15), M(d * (a + 0.045), -0.06), M(d * (a + 0.05), 0.02)], [S * 0.008, S * 0.018, S * 0.01]), who.dark, { soft: S * 0.009, opacity: 0.65 });
  }
  if (mouth === "puff" || mouth === "suck") { wash(blob([M(-0.07, 0), M(-0.03, -0.028), M(0, -0.018), M(0.03, -0.028), M(0.07, 0), M(0.035, 0.035), M(0, 0.042), M(-0.035, 0.035)]), lip); wash(limb([M(-0.07, 0), M(0, 0.008), M(0.07, 0)], S * 0.011), who.dark); wash(ellipse(...M(-0.015, 0.024), S * 0.022, S * 0.008), tint(lip, { l: 0.16 }), { soft: S * 0.005 }); }
  if (who.freckles) { const r = makeRng(id); s.wash(Array.from({ length: 26 }, () => { const d = r() < 0.5 ? -1 : 1; return ellipse(...P(d * r.range(0.05, 0.25) + turn, r.range(0.04, 0.17)), S * r.range(0.004, 0.0075)); }), { ...calm, color: "#c27a54", opacity: 0.75, seed: id + "freckles" }); }
  return { P, skull };
}
const neck = (P, who, to, z, id) => { s.wash(limb([P(0, 0.25), to], [z * 0.42, z * 0.5]), { ...calm, color: mix(who.skin, who.dark, 0.35), seed: id + "neck" }).wash(limb([P(0.03, 0.42), P(0.05, 0.6)], [z * 0.46, z * 0.36]), { ...calm, color: who.dark, soft: z * 0.05, opacity: 0.75, seed: id + "under" }); };

/** Hair as a mass of curls, lit from the left. */
function curls(P, z, spots, size, color, id) {
  const r = makeRng(id), [dark, mid, lit] = [tint(color, { l: -0.07 }), color, tint(color, { l: 0.13, c: 1.1 })];
  s.wash(spots.map(([u, v, k = 1]) => ellipse(...P(u, v), z * size * k, z * size * k * 0.94)), { ...calm, color: mid, rough: 0.5, seed: id });
  const ring = (n, c, shift, wide) => s.stroke(Array.from({ length: n }, () => { const [u, v, k = 1] = spots[Math.floor(r() * spots.length)], a = r.range(0, 6.28), q = Math.sqrt(r()) * size * k, U = u + Math.cos(a) * q + shift, V = v + Math.sin(a) * q + shift, e = size * r.range(0.16, 0.3), t = r.range(0, 6.28); return curve([0, 1, 2, 3, 4].map((i) => P(U + Math.cos(t + i * 1.15) * e, V + Math.sin(t + i * 1.15) * e))); }), { color: c, width: z * wide, tooth: 0.25, taper: 0.4, seed: id + c });
  ring(spots.length * 5, dark, 0.01, 0.02); ring(spots.length * 4, lit, -0.025, 0.013);
}
const cloud = [[-0.42, 0.05, 0.9], [-0.5, -0.18], [-0.46, -0.42], [-0.28, -0.62], [-0.05, -0.7], [0.2, -0.66], [0.42, -0.48], [0.52, -0.22], [0.46, 0.04, 0.9], [-0.2, -0.5], [0.1, -0.52], [0.32, -0.38], [-0.36, -0.28], [0.42, -0.1, 0.8]];
const front = [[-0.3, -0.4, 0.62], [-0.15, -0.46, 0.62], [0.02, -0.48, 0.62], [0.18, -0.45, 0.62], [0.31, -0.38, 0.62], [-0.38, -0.26, 0.5], [0.39, -0.24, 0.5]];
const mop = [[-0.34, -0.28, 0.6], [-0.3, -0.44], [-0.14, -0.54], [0.06, -0.57], [0.24, -0.5], [0.34, -0.36, 0.8], [-0.2, -0.4, 0.8], [0.02, -0.42, 0.75], [0.16, -0.38, 0.6], [0.37, -0.22, 0.5], [-0.37, -0.16, 0.42]];
function imani(x, y, z, o) { const P = at(x, y, z, o.tilt); if (!o.towel) curls(P, z, cloud, 0.19, IMANI.hair, o.id + "back"); if (o.to) neck(P, IMANI, o.to, z, o.id); o.dress?.(); head(x, y, z, IMANI, o); if (!o.towel) { curls(P, z, front, 0.16, IMANI.hair, o.id + "front"); s.wash(limb([P(-0.55, -0.2), P(-0.4, -0.42), P(-0.2, -0.55), P(0, -0.59), P(0.2, -0.55), P(0.4, -0.42), P(0.55, -0.2)], z * 0.085), { ...calm, color: ["#f0b32e", "#f7cb58"], variation: 0.8, seed: o.id + "band" }); curls(P, z, [[-0.54, -0.2, 0.7], [-0.5, -0.05, 0.8], [0.54, -0.2, 0.7], [0.5, -0.05, 0.8]], 0.15, IMANI.hair, o.id + "ends"); } for (const d of [-1, 1]) s.contour(ellipse(...P(d * 0.46, 0.25), z * 0.065, z * 0.08), { color: "#e8b445", width: z * 0.018, seed: o.id + "hoop" + d }); return P; }
function rory(x, y, z, o) { const P = at(x, y, z, o.tilt); if (o.to) neck(P, RORY, o.to, z, o.id); o.dress?.(); head(x, y, z, RORY, o); curls(P, z, mop, 0.13, RORY.hair, o.id + "mop"); return P; }
const plain = (sh, color, seed, o = {}) => s.wash(sh, { ...calm, variation: 0.6, color, seed, ...o });

const scenes = [
  // 1. Squeezed far too close to the camera, on the sofa by the lamp.
  (Y) => {
    plain(rect(0, Y, W, H), ["#5d7f86", "#6d9094", "#4f7079"], "wall1"); plain(ellipse(610, Y + 130, 330, 260), "#f6cf8a", "glow", { soft: 120, opacity: 0.8 });
    plain(blob([[520, Y + 30], [690, Y + 30], [740, Y + 170], [470, Y + 170]]), ["#fbe3a8", "#f4c878"], "lamp"); plain(rect(596, Y + 170, 18, 140), "#6b4632", "stem");
    for (const [x, c] of [[70, "#c9543f"], [120, "#e2b04a"], [165, "#3e5a7a"], [1010, "#dcc9a5"], [1060, "#a94a55"], [1105, "#4d7c63"]]) plain(rect(x, Y + 40, 40, 150), c, "book" + x); plain([rect(40, Y + 190, 200, 16), rect(985, Y + 190, 190, 16)], "#7a5238", "shelf");
    plain(blob([[-40, Y + 420], [300, Y + 330], [900, Y + 330], [1240, Y + 420], [1240, Y + 900], [-40, Y + 900]]), ["#b9603f", "#c97350", "#a5523a"], "sofa");
    return () => {
    plain(blob([[600, Y + 900], [660, Y + 760], [900, Y + 700], [1200, Y + 760], [1240, Y + 900]]), ["#3f8f8c", "#56a5a0", "#2f7a7c"], "tee1");
    plain(blob([[-40, Y + 900], [0, Y + 800], [220, Y + 740], [560, Y + 800], [620, Y + 900]]), ["#e98f7b", "#f0a792", "#d97b6a"], "top1");
    rory(865, Y + 455, 640, { id: "r1", tilt: -0.17, eyes: "wide", cross: 1, mouth: "tongue", brow: 0.5, look: [0, 0.3] });
    imani(325, Y + 500, 610, { id: "i1", tilt: 0.16, eyes: "shut", mouth: "grin" });
    };
  },
  // 2. Noodles, and no manners.
  (Y) => {
    plain(rect(0, Y, W, H), ["#7c2f2f", "#8f3a34", "#6d2830"], "wall2"); plain([rect(0, Y + 60, W, 14), rect(0, Y + 330, W, 14)], "#4c1f26", "beam"); for (const [i, x] of [110, 600, 1090].entries()) { plain(ellipse(x, Y + 110, 150, 140), "#f7a24a", "halo" + i, { soft: 60, opacity: 0.6 }); plain(ellipse(x, Y + 120, 78, 64), ["#f05c38", "#f98a4c"], "lantern" + i, { variation: 1 }); plain([rect(x - 30, Y + 52, 60, 12), rect(x - 30, Y + 178, 60, 12)], "#e9b84c", "rim" + i); }
    return () => {
    const shirt = blob([[640, Y + 880], [660, Y + 620], [780, Y + 560], [960, Y + 560], [1090, Y + 630], [1130, Y + 880]]), knit = blob([[90, Y + 880], [110, Y + 640], [230, Y + 580], [420, Y + 580], [540, Y + 640], [570, Y + 880]]);
    const b = rory(860, Y + 350, 400, { id: "r2", tilt: 0.13, eyes: "shut", mouth: "grin", to: [870, Y + 610], dress() { plain(shirt, ["#f3e6cf", "#e6d3b6"], "shirt"); s.contour(shirt, { color: "#8a5a44", width: 6, seed: "shirtline" }); for (let i = 0; i < 6; i++) plain(rect(620, Y + 625 + i * 44, 540, 17), "#d2574a", "stripe" + i, { within: shirt }); } });
    const a = imani(335, Y + 370, 390, { id: "i2", tilt: -0.1, eyes: "wide", mouth: "oh", look: [0.9, 0.3], to: [330, Y + 630], dress() { plain(knit, ["#4f8f5f", "#64a572", "#3f7a52"], "knit"); s.contour(knit, { color: "#1f4a34", width: 6, seed: "knitline" }); } });
    plain(rect(-10, Y + 760, W + 20, 140), ["#c98a4e", "#d99c60", "#b87840"], "table");
    for (const [i, [P, x, c]] of [[a, 350, "#e8eef0"], [b, 850, "#4f86a6"]].entries()) { plain(ellipse(x + 10, Y + 850, 230, 40), "#6b3a26", "cast" + i, { soft: 20, opacity: 0.7 }); plain(blob([[x - 190, Y + 716], [x + 190, Y + 716], [x + 150, Y + 830], [x + 70, Y + 866], [x - 70, Y + 866], [x - 150, Y + 830]]), [c, tint(c, { l: -0.06 })], "bowl" + i); plain(ellipse(x, Y + 716, 190, 44), "#8a4a26", "soup" + i); s.stroke(Array.from({ length: 16 }, (_, k) => curve([[x - 150 + k * 19, Y + 712], [x - 130 + k * 19, Y + 696 + (k % 3) * 9], [x - 104 + k * 17, Y + 722]])), { color: "#f6d891", width: 13, tooth: 0.1, seed: "pile" + i });
      const [mx, my] = P(0, i ? 0.38 : 0.35); s.stroke(Array.from({ length: 5 }, (_, k) => curve([[mx - 20 + k * 10, my], [mx - 34 + k * 17, my + 90], [mx - 18 + k * 9, my + 190], [x - 44 + k * 22, Y + 712]])), { color: "#c99a4c", width: 14, tooth: 0, taper: 0, seed: "under" + i }); s.stroke(Array.from({ length: 5 }, (_, k) => curve([[mx - 22 + k * 10, my], [mx - 37 + k * 17, my + 90], [mx - 21 + k * 9, my + 190], [x - 47 + k * 22, Y + 712]])), { color: "#fae3a4", width: 9, tooth: 0, taper: 0, seed: "noodle" + i }); }
    };
  },
  // 3. Faces in the bathroom mirror.
  (Y) => {
    plain(rect(0, Y, W, H), ["#4f8f92", "#5d9d9d", "#437f86"], "tiles"); for (let x = 0; x <= W; x += 120) plain(rect(x, Y, 5, H), "#9cc6c0", "v" + x); for (let y = 60; y < H; y += 120) plain(rect(0, Y + y, W, 5), "#9cc6c0", "h" + y);
    plain(rect(880, Y + 40, 280, 250), ["#fdf3cf", "#f9e3a2"], "window", { variation: 1 }); plain([rect(870, Y + 30, 300, 14), rect(870, Y + 286, 300, 16), rect(870, Y + 30, 14, 270), rect(1156, Y + 30, 14, 270), rect(1013, Y + 30, 12, 270)], "#f7f3ea", "frame");
    plain(rect(20, Y + 300, 190, 14), "#8c6144", "ledge"); plain(blob([[60, Y + 300], [50, Y + 230], [130, Y + 230], [120, Y + 300]]), "#d9694a", "pot"); plain([0, 1, 2, 3, 4].map((k) => limb([[90, Y + 235], [60 + k * 16, Y + 160], [10 + k * 40, Y + 110 + Math.abs(k - 2) * 24]], [8, 22, 4])), ["#4e8f58", "#69a865"], "plant");
    return () => {
    const robe = blob([[640, Y + 880], [670, Y + 720], [800, Y + 640], [980, Y + 640], [1110, Y + 720], [1140, Y + 880]]), tee = blob([[80, Y + 880], [110, Y + 730], [230, Y + 660], [430, Y + 660], [550, Y + 730], [590, Y + 880]]);
    const P = rory(880, Y + 400, 450, { id: "r3", tilt: 0.1, eyes: "wide", mouth: "puff", brow: 0.6, look: [-0.7, 0.1], to: [885, Y + 690], dress() { plain(robe, ["#5a6fae", "#7084c0", "#495c98"], "robe"); s.contour(robe, { color: "#27315f", width: 6, seed: "robeline" }); plain(blob([[820, Y + 640], [880, Y + 860], [950, Y + 640]]), RORY.skin, "chest"); } });
    // A shaving-foam moustache and beard, which he does not need.
    plain(union([ellipse(...P(-0.13, 0.245), 38, 23), ellipse(...P(0.13, 0.245), 38, 23), ellipse(...P(-0.2, 0.33), 40, 42), ellipse(...P(0.2, 0.33), 40, 42), ellipse(...P(-0.12, 0.45), 46, 38), ellipse(...P(0.12, 0.45), 46, 38), ellipse(...P(0, 0.5), 52, 38)]), ["#ffffff", "#eef4f6"], "foam", { rough: 0.4 }); plain([ellipse(...P(0.18, 0.4), 34, 26), ellipse(...P(0.03, 0.55), 44, 14)], "#b9ccd6", "foamshade", { soft: 12, opacity: 0.8 });
    plain(blob([P(-0.07, 0.29), P(0, 0.275), P(0.07, 0.29), P(0.04, 0.335), P(-0.04, 0.335)]), RORY.lip, "pout");
    const Q = imani(335, Y + 440, 430, { id: "i3", tilt: -0.12, eyes: "open", cross: 1, mouth: "tongue", towel: true, to: [330, Y + 720], dress() { plain(tee, ["#f4c04a", "#f9d272", "#e4a936"], "tee3"); s.contour(tee, { color: "#8f5a1c", width: 6, seed: "teeline" }); } });
    plain(blob([Q(-0.42, -0.2), Q(-0.47, -0.42), Q(-0.4, -0.72), Q(-0.1, -0.92), Q(0.22, -0.9), Q(0.45, -0.64), Q(0.46, -0.36), Q(0.41, -0.2), Q(0.2, -0.33), Q(0, -0.37), Q(-0.2, -0.33)]), ["#e98a9a", "#f3a5b0", "#d87388"], "towel"); plain([limb([Q(-0.4, -0.3), Q(-0.1, -0.52), Q(0.3, -0.86)], 16), limb([Q(-0.1, -0.38), Q(0.16, -0.56), Q(0.42, -0.62)], 14), limb([Q(0.1, -0.36), Q(0.3, -0.42), Q(0.45, -0.42)], 12)], "#b9566e", "folds", { soft: 7, opacity: 0.8 }); plain(limb([Q(-0.38, -0.45), Q(-0.2, -0.68), Q(0.05, -0.85)], 22), "#fbc9ce", "towellight", { soft: 9, opacity: 0.8 });
    };
  },
  // 4. One umbrella, far too small, and a great deal of rain.
  (Y) => {
    plain(rect(0, Y, W, H), ["#3f6c96", "#5585ab", "#335a84"], "storm", { variation: 1 }); plain(rect(0, Y + 520, W, 360), ["#2f5077", "#3f668d"], "street", { soft: 60 });
    for (const [i, [x, w, top]] of [[-20, 190, 150], [185, 130, 240], [900, 150, 210], [1060, 170, 110]].entries()) { plain(rect(x, Y + top, w, 420), ["#2b4a70", "#35587f"], "house" + i, { soft: 6 }); plain([rect(x + w * 0.2, Y + top + 60, w * 0.22, 60), rect(x + w * 0.6, Y + top + 60, w * 0.22, 60), rect(x + w * 0.6, Y + top + 170, w * 0.22, 60)], "#f3c870", "lit" + i, { soft: 5, opacity: 0.9 }); }
    return () => {
    const pink = blob([[20, Y + 900], [60, Y + 750], [190, Y + 680], [400, Y + 670], [560, Y + 730], [625, Y + 900]]), yellow = blob([[575, Y + 900], [640, Y + 725], [790, Y + 665], [1000, Y + 675], [1130, Y + 750], [1175, Y + 900]]);
    plain(limb([[602, Y + 90], [604, Y + 500], [606, Y + 890]], 15), "#6b3f2a", "pole");
    const R = rory(825, Y + 465, 455, { id: "r5", tilt: -0.13, eyes: "shut", mouth: "grin", to: [840, Y + 715], dress() { plain(yellow, ["#f7c531", "#fbd75e", "#e6ab1f"], "mac"); s.contour(yellow, { color: "#8f5a1c", width: 6, seed: "macline" }); plain(blob([[745, Y + 676], [835, Y + 770], [930, Y + 672], [975, Y + 720], [850, Y + 830], [705, Y + 722]]), "#e09d1c", "collar"); } });
    const I = imani(365, Y + 490, 435, { id: "i5", tilt: 0.12, eyes: "open", mouth: "grin", look: [0.8, -0.3], to: [350, Y + 725], dress() { plain(pink, ["#e0457f", "#ee6a99", "#c93470"], "coat"); s.contour(pink, { color: "#7c1f48", width: 6, seed: "coatline" }); plain(blob([[255, Y + 690], [345, Y + 785], [440, Y + 685], [485, Y + 735], [355, Y + 842], [212, Y + 735]]), "#b92c64", "lapel"); } });
    // Wet hair stuck to his forehead.
    for (const [i, u] of [-0.22, -0.11, 0.01, 0.12, 0.22].entries()) plain(limb([R(u, -0.42), R(u - 0.02, -0.31), R(u + 0.015, -0.2 - (i % 2) * 0.05)], [30, 19, 5]), i % 2 ? "#a94820" : "#c4592a", "wet" + i);
    // The umbrella: it covers the middle of both of them and nobody's shoulders.
    const top = [600, Y + 22], rim = [[395, Y + 168], [463, Y + 142], [532, Y + 160], [600, Y + 140], [668, Y + 160], [737, Y + 142], [805, Y + 168]], dome = blob([[395, Y + 168], [425, Y + 95], [500, Y + 42], [600, Y + 22], [700, Y + 42], [775, Y + 95], [805, Y + 168], [737, Y + 144], [668, Y + 162], [600, Y + 142], [532, Y + 162], [463, Y + 144]]);
    plain(dome, ["#e8483a", "#f26552", "#d2362f"], "dome"); plain([blob([top, [540, Y + 60], [463, Y + 144], [532, Y + 162], [575, Y + 80]]), blob([top, [625, Y + 80], [668, Y + 162], [737, Y + 144], [660, Y + 60]])], "#fbe9d2", "panels", { within: dome }); s.contour(dome, { color: "#7a1d1d", width: 6, seed: "domeline" }); plain(limb([[600, Y + 26], [600, Y + 4]], 10), "#6b3f2a", "tip");
    // Drops running down their cheeks.
    for (const [i, [P, u, v]] of [[I, -0.27, 0.14], [I, 0.25, 0.17], [R, 0.24, 0.12], [R, -0.2, 0.2]].entries()) { plain(blob([P(u, v - 0.05), P(u + 0.02, v), P(u, v + 0.025), P(u - 0.02, v)]), "#d7ecf6", "drop" + i); }
    };
  },
];
/** Paint moment i on two layers: the place, and the friends with what is in front of them. */
export function model(i, place, friends) { s = place; const people = scenes[i](0); s = friends; people(); }

/** Rain over the finished picture: long dry strokes that pass the faces by, water pouring off the umbrella, and splashes on their shoulders. */
export function rain(layer, w, h, faces) {
  const r = makeRng("rain"), k = w / W, clear = (x, y) => faces.every(([fx, fy, size]) => Math.hypot((x - fx * w) / 0.8, y - fy * h) > size * h * 0.56), fall = [], bounce = [];
  for (let i = 0; i < 330; i++) { const x = r.range(-20, w + 60), y = r.range(-30, h), long = r.range(50, 130) * k; if (clear(x, y) && clear(x - long * 0.1, y + long / 2) && clear(x - long * 0.2, y + long)) fall.push(curve([[x, y], [x - long * 0.1, y + long / 2], [x - long * 0.2, y + long]])); }
  layer.stroke(fall, { color: "#cfe6f5", width: 6 * k, tooth: 0.7, taper: 0.6, opacity: 0.85, seed: "fall" });
  for (const [x, y] of [[395, 170], [805, 170]]) layer.stroke([0, 1, 2].map((i) => curve([[(x + i * 9 - 9) * k, y * k], [(x + i * 9 - 12) * k, (y + 75) * k], [(x + i * 10 - 14) * k, (y + 130 + i * 16) * k]])), { color: "#e9f5fb", width: 6 * k, tooth: 0.4, taper: 0.5, seed: "pour" + x });
  for (const [x, y] of [[75, 745], [140, 705], [215, 680], [1010, 678], [1075, 712], [1130, 752]]) for (const a of [-2.4, -1.9, -1.3, -0.8]) bounce.push(curve([[(x + Math.cos(a) * 10) * k, (y + Math.sin(a) * 10) * k], [(x + Math.cos(a) * 34) * k, (y + Math.sin(a) * 34) * k]]));
  layer.stroke(bounce, { color: "#f2fafd", width: 6 * k, tooth: 0.5, taper: 0.5, seed: "bounce" });
}
