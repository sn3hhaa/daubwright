// Paints one page of the flipbook with Daubwright's own brushes, from the shapes read off the film.
import { blob, createStage, currents, curve, ellipse, limb, makeRng, mix, rect, tint } from "./engine/index.js";
import { hand } from "./engine/hand.js";
const W = 1440, H = 1080, closed = (p) => ({ pts: p, closed: true }), line = (p) => curve(p, { steps: 3 });
const night = ["#281c23", "#2b1f26", "#251a21", "#30232a"], boards = ["#3c2c2b", "#422f2d", "#372827", "#49362f"];
// silk colours: ember gold, ember, rose, violet, turquoise; each from deep shade to pale light
const KEYS = [-0.45, 0, 0.36, 0.66, 1], TONES = [["#5b2a10", "#b0561a", "#e58a2c", "#f8b557", "#ffe3ae"], ["#561a14", "#a92f1c", "#df5228", "#f68748", "#ffcfa2"], ["#521832", "#a02a56", "#d94a7b", "#f284a2", "#fdd0d2"], ["#2f1d50", "#5b3992", "#8960c1", "#b796dd", "#e6d6f2"], ["#0f3a43", "#17707a", "#2aa5a3", "#73cfc3", "#d5f1e3"]];
const known = new Map();
function silk(u, t) {
  u = Math.round(Math.max(-0.45, Math.min(1, u)) * 40) / 40; t = Math.round(Math.max(0, Math.min(1, t)) * 24) / 24; const id = u + "," + t; if (known.has(id)) return known.get(id);
  let k = 0; while (k < 3 && u > KEYS[k + 1]) k++; const f = (u - KEYS[k]) / (KEYS[k + 1] - KEYS[k]), j = Math.min(3, Math.floor(t * 4)), tone = (r) => mix(r[j], r[j + 1], t * 4 - j), c = mix(tone(TONES[k]), tone(TONES[k + 1]), f); known.set(id, c); return c;
}
const s_dark = (l, shape, color, flow, seed) => l.oil(shape, { color, flow, width: [30, 70], length: [220, 520], cover: 1.1, ridge: 0.28, dry: 0.65, vary: 0.1, seed });
let stage, h, back;
async function start() {
  stage = await createStage({ width: W, height: H, seed: "serpentine", paper: "#2a1e24" }); h = hand(stage);
  const l = stage.layer({ w: W, h: H, seed: "stage" });
  s_dark(l, rect(-40, -40, W + 80, H + 80), night, currents({ base: -0.25, wave: 0.5, size: 520, swirls: [{ x: 830, y: 470, r: 520, pull: 0.6 }] }), "dark");
  s_dark(l, blob([[-40, 978, 1], [420, 968], [980, 974], [W + 40, 964, 1], [W + 40, H + 40, 1], [-40, H + 40, 1]]), boards, 0.02, "boards");
  h.loose(l, curve([[-20, 976], [500, 969], [1000, 975], [W + 20, 964]]), "#7a5a4c", { seed: "boards edge", width: 5, press: 0.35 });
  back = l.toCanvas(); l.dispose(); stage.render();
}
async function paint(page, seed) {
  const d = await (await fetch("./data/" + String(page).padStart(2, "0") + ".json")).json(), id = "p" + page + seed, s = stage.layer({ w: W, h: H, seed: id }), F = d.fields;
  const at = (f, x, y) => f[Math.max(0, Math.min(134, Math.floor(y / 8)))][Math.max(0, Math.min(179, Math.floor(x / 8)))], flow = (x, y) => Math.atan2(at(F.s2, x, y), at(F.c2, x, y)) / 2;
  const colour = (lift, spread) => (x, y) => { const u = at(F.u, x, y), t = at(F.tone, x, y) + lift; return [silk(u, t), silk(u + 0.05, t + spread), silk(u - 0.06, t - spread), silk(u + 0.02, t + spread * 0.4)]; };
  s.paste(back.getContext("2d").getImageData(0, 0, back.width, back.height));
  h.rub(s, ellipse(840, 1022, 430, 26), mix(d.glow, "#40302e", 0.45), { seed: "glow", angle: 0.03, press: 0.4, film: 0.25 });
  figure(s, d.figure, id, false);
  const all = d.silk.map(closed), lit = d.lit.map(closed), pale = d.pale.map(closed), gaps = d.holes.length ? { without: d.holes.map(closed) } : {}, litGaps = d.lit_holes.length ? { without: d.lit_holes.map(closed) } : {};
  // thin silk with the stage showing through: a wet glaze, then loose half-dry strokes; the lit silk in thick paint
  s.oil(all, { color: colour(0.0, 0.05), flow, width: [22, 46], length: [110, 280], cover: 1, ridge: 0.3, dry: 0.3, vary: 0.35, edge: 6, opacity: 0.62, seed: id + "veil", ...gaps });
  s.oil(all, { color: colour(0.12, 0.06), flow, width: [8, 24], length: [90, 260], cover: 0.4, ridge: 0.6, dry: 0.6, vary: 0.4, edge: 0, under: false, opacity: 0.75, seed: id + "veil strokes", ...gaps });
  if (lit.length) s.oil(lit, { color: colour(-0.03, 0.12), flow, width: [22, 52], length: [90, 270], cover: 1.05, ridge: 0.75, dry: 0.25, vary: 0.5, edge: 4, seed: id + "lit", ...litGaps });
  if (pale.length) s.oil(pale, { color: colour(0.2, 0.05), flow, width: [10, 26], length: [70, 210], cover: 0.3, ridge: 1.1, dry: 0.45, edge: 0, under: false, seed: id + "pale" });
  const r = makeRng(id + "lines"), marks = (list, name, how, share = 1) => list.filter(() => r() < share).forEach((k, i) => s.stroke(line(k.p), { color: k.c, seed: id + name + i, wobble: 2, tooth: 0.55, taper: 0.8, ...how, width: how.width * r.range(0.6, 1.3) }));
  marks(d.lines, "line", { width: 5, pressure: 0.8 }, 0.75);
  marks(d.folds, "fold", { width: 6.5, pressure: 0.8 });
  marks(d.rims.filter((k) => k.lit), "rim", { width: 8, pressure: 0.75, tooth: 0.95 }, 0.72);
  marks(d.rims.filter((k) => !k.lit), "dim rim", { width: 5, pressure: 0.5, tooth: 0.95 }, 0.6);
  marks(d.glints, "glint", { width: 9, pressure: 0.7, tooth: 0.95 }, 0.8);
  figure(s, d.figure, id, true, lit);
  const c = s.toCanvas(); s.dispose(); return c;
}
/** Her legs go under the silk, her head over it. Simple shapes, a line in a darker shade of their own colour. */
function figure(s, f, id, over, lit) {
  const skin = ["#efbf9d", "#e3a784"], shade = "#a8694c", dim = ["#74453a", "#824f41"], own = "#8a4a34", hair = ["#5a2a1c", "#7a3b22", "#48201a"];
  if (!over) for (const [i, [x, y, foot, w, hem]] of (f.legs ?? []).entries()) {
    const leg = (a, b) => { const at = (t) => x + (foot - x) * t, n = 12; return limb(Array.from({ length: n }, (_, j) => { const Y = a + (b - a) * j / (n - 1); return [at(Math.max(0, (Y - y) / (1080 - y))), Y]; }), Array.from({ length: n }, (_, j) => { const Y = a + (b - a) * j / (n - 1), t = (Y - 850) / 230, bone = [[-1, 1.25], [-0.4, 1.06], [0, 0.9], [0.18, 0.92], [0.42, 1.04], [0.75, 0.8], [1.2, 0.56]]; let q = 1; while (q < 6 && t > bone[q][0]) q++; const [t0, w0] = bone[q - 1], [t1, w1] = bone[q]; return Math.min(w, 56) * (w0 + (w1 - w0) * Math.max(0, Math.min(1, (t - t0) / (t1 - t0)))); }), { cap: 0.4 }); };
    const top = Math.min(hem - 30, y), l = leg(top, 1110), ramp = [...dim, "#a06a52", "#c58c6e", ...skin.slice(1), skin[0]];   // out of the shade of the robe into the light
    const tone = (_, Y) => { const k = Math.max(0, Math.min(ramp.length - 2, Math.round((Y - y + 60) / 22))); return [ramp[k], ramp[k + 1]]; };
    s.oil(l, { color: tone, flow: 1.55, width: [10, 20], length: [30, 70], cover: 1.2, ridge: 0.25, edge: 1, vary: 0.2, seed: id + "leg paint" + i });
    s.wash(limb([[x + w * 0.3, y + 16], [(x + foot) / 2 + w * 0.32, (y + 1080) / 2], [foot + w * 0.28, 1110]], [w * 0.14, w * 0.3, w * 0.2]), { color: shade, opacity: 0.45, patches: 0, soft: 4, within: l, seed: id + "leg side" + i });
    s.contour(l, { color: own, width: 4, breaks: 0.25, vary: 1.2, seed: id + "leg line" + i });
  }
  if (!over || !f.head) return;
  const [x, y, turn, tilt, hide] = f.head, c = Math.cos(tilt / 57.3), k = Math.sin(tilt / 57.3), at = (u, v) => [x + u * c - v * k, y + u * k + v * c], clip = hide && lit?.length ? { without: lit } : {}, dir = Math.sign(turn) || 1, side = Math.min(1, Math.abs(turn));
  const mop = blob([[-40, 26], [-50, -4], [-49, -34], [-34, -60], [-8, -72], [22, -69], [42, -50], [51, -22], [49, 8], [40, 28], [18, 6], [-16, 6]].map(([u, v]) => at(u - dir * side * 8, v)));
  s.wash(mop, { color: hair, patches: 0.2, family: 0, rough: 0.8, wobble: 4, seed: id + "hair", ...clip });
  if (hide === 2) { s.oil(mop, { color: hair, flow: currents({ swirls: [{ x: x - 24, y: y - 30, r: 40 }, { x: x + 26, y: y - 26, r: 40, turn: -1 }] }), width: [6, 11], length: [16, 38], ridge: 0.8, edge: 2, seed: id + "curls", ...clip }); return; }
  const cx = dir * side * 15, face = blob([[-31, -20], [-33, 6], [-27, 34], [-13, 56], [2, 62], [17, 55], [30, 33], [34, 5], [31, -20], [16, -37], [-14, -37]].map(([u, v]) => at(cx + u * (1 - side * 0.12) + (v > 30 ? dir * side * 5 : 0), v)));
  s.oil(mop, { color: hair, flow: currents({ swirls: [{ x: x - 24, y: y - 30, r: 40 }, { x: x + 26, y: y - 26, r: 40, turn: -1 }] }), width: [6, 11], length: [16, 38], ridge: 0.8, edge: 2, seed: id + "curls", ...clip });
  s.wash(face, { color: skin, patches: 0, family: 0, mottle: 0.3, variation: 0.4, pooling: 0.25, wobble: 1.5, seed: id + "face", ...clip });
  s.wash(blob([[dir > 0 ? -34 : 34, -26], [dir > 0 ? -18 : 18, -10], [dir > 0 ? -16 : 16, 30], [0, 62], [dir > 0 ? -22 : 22, 52], [dir > 0 ? -38 : 38, 10]].map(([u, v]) => at(cx + u, v))), { color: shade, opacity: 0.32, soft: 5, patches: 0, within: face, seed: id + "face side", ...clip });
  s.contour(face, { color: own, width: 3, breaks: 0.2, slip: 1, wobble: 1, vary: 0.9, overshoot: 4, seed: id + "face line", ...clip });
  // a fringe of curls over the brow
  s.oil(limb([at(-42, 2), at(-34, -30), at(-6, -44), at(24, -40), at(43, -20), at(44, 6)].map(([a, b]) => [a - cx * 0.35, b]), [18, 24, 26, 26, 22, 16]), { color: hair, flow: currents({ swirls: [{ x: x - 20, y: y - 32, r: 34 }, { x: x + 22, y: y - 32, r: 34, turn: -1 }] }), width: [6, 10], length: [14, 30], ridge: 0.8, edge: 3, seed: id + "fringe", ...clip });
  const e = cx + dir * side * 9, gap = 13.5 * (1 - side * 0.22), ink = "#4a241a";
  s.dabs([at(e - gap, 4), at(e + gap, 4)], { color: ink, size: 9, squash: 0.95, tooth: 0.05, seed: id + "eyes", ...clip });
  s.stroke([curve([at(e - gap - 9, -7), at(e - gap, -11), at(e - gap + 7, -8)]), curve([at(e + gap - 7, -8), at(e + gap, -11), at(e + gap + 9, -7)])], { color: "#6d3524", width: 3.6, tooth: 0.2, seed: id + "brows", ...clip });
  s.stroke(curve([at(e + dir * 1, 8), at(e + dir * 5, 21), at(e - dir * 1, 23)]), { color: "#b8704f", width: 3.2, tooth: 0.2, seed: id + "nose", ...clip });
  s.wash([ellipse(...at(e - gap - 7, 23), 8, 6), ellipse(...at(e + gap + 7, 23), 8, 6)], { color: "#dd7358", opacity: 0.45, soft: 4, patches: 0, within: face, seed: id + "cheeks", ...clip });
  s.stroke(curve([at(e - 11, 35), at(e, 41), at(e + 11, 35)]), { color: "#a83a35", width: 5.4, tooth: 0.15, taper: 0.5, seed: id + "mouth", ...clip });
  s.dabs([[-30, -44], [-12, -55], [8, -57], [27, -46], [38, -28]].map(([u, v]) => at(u, v)), { color: ["#f3c774", "#e79a4c"], size: [5, 8], tooth: 0.2, seed: id + "band", ...clip });
}
await start();
window.paint = async (page, seed) => { const c = await paint(page, seed), b = await c.convertToBlob({ type: "image/png" }), u = new Uint8Array(await b.arrayBuffer()); let t = ""; for (let i = 0; i < u.length; i += 32768) t += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(t); };
window.ready = true;
