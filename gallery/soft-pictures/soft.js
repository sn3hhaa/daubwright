// The gentle half of the hand: wet washes that melt, fur laid in short strokes, edges that breathe.
import { blob, bounds, brush, curve, drawn, ellipse, limb, makeRng, resample, scatter, tint, union, inside } from "./shared.js";
export * from "./shared.js";
const list = (v) => (Array.isArray(v) ? v : [v]);
export const page = (W, H) => blob([[-40, -40, 1], [W + 40, -40, 1], [W + 40, H + 40, 1], [-40, H + 40, 1]]);

/** Pools of wet colour dropped beside each other: [x, y, rx, ry, colour, opacity, rotate]. */
export function melt(s, pools, { soft = 70, seed = "melt", ...o } = {}) {
  pools.forEach(([x, y, rx, ry, c, op = 0.7, rot = 0], i) => s.wash(ellipse(x, y, rx, ry, rot), { color: list(c), soft, opacity: op, patches: 0, mottle: 0.25, variation: 0.8, family: 0, pooling: 0, wobble: 14, seed: seed + i, ...o }));
}
/** Wide strokes of thin, wet paint, with the brush still showing. */
export const veil = (s, shape, colors, o = {}) => brush(s, shape, colors, { n: 26, len: [220, 480], wid: [40, 100], angle: -0.06, jitter: 0.12, dry: 0.3, opacity: 0.45, taper: true, ...o });

/** Direction of the nearest piece of a line, so that hair can follow a form. */
export function along(...lines) {
  const p = lines.flatMap((l) => { const q = resample(curve(l), 14).pts; return q.slice(0, -1).map((a, i) => [a[0], a[1], Math.atan2(q[i + 1][1] - a[1], q[i + 1][0] - a[0])]); });
  return (x, y) => { let b = 1e9, r = 0; for (const [u, v, a] of p) { const d = (u - x) ** 2 + (v - y) ** 2; if (d < b) { b = d; r = a; } } return r; };
}
/** Tufts of the coat crossing the edge, so that it is soft without being blurred. */
export function fringe(s, shape, colors, { seed = "fringe", step = 11, len = [14, 30], wid = [4, 9], lean = 0.9, flow, without, within, skip = 0.15, dry = 0.2, opacity = 1 } = {}) {
  const r = makeRng(s.seed + "/fringe/" + seed), sets = list(colors).map(() => []);
  for (const sh of list(shape)) {
    const p = resample(sh, step).pts, n = p.length; let area = 0; p.forEach((a, i) => { const b = p[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }); const o = area > 0 ? 1 : -1;
    p.forEach((a, i) => {
      if (r() < skip) return; const b = p[(i + 1) % n], z = p[(i + n - 1) % n], t = Math.atan2(b[1] - z[1], b[0] - z[0]), out = t - (Math.PI / 2) * o;
      let k; if (flow) { k = flow(a[0], a[1]); const d = Math.cos(k - out); if (d < -0.35) return; k = Math.atan2(Math.sin(k) + Math.sin(out) * (1 - lean), Math.cos(k) + Math.cos(out) * (1 - lean)); } else k = out + lean * o;
      k += r.range(-0.25, 0.25); const l = r.range(...len), w = r.range(...wid), q = Math.cos(k), m = Math.sin(k), x = a[0] - q * l * 0.55, y = a[1] - m * l * 0.55;
      sets[Math.floor(r() * sets.length)].push(limb([[x, y], [x + q * l * 0.5, y + m * l * 0.5], [x + q * l, y + m * l]], [w, w * 0.8, w * 0.15], { cap: 0 }));
    });
  }
  sets.forEach((g, i) => g.length && s.wash(g, { color: [list(colors)[i], tint(list(colors)[i], { l: 0.02 })], patches: 0, family: 0, pooling: 0, rough: 0.4, wobble: 1, dry, opacity, seed: seed + i, ...(without && { without }), ...(within && { within }) }));
}
/** A soft animal's coat: pooled paint, tufts over the edge, hair in layers, a melted shadow, chalk where light rests. */
export function coat(s, h, shape, { base, hair, tuft = hair, flow = 0, n = 90, len = [36, 80], wid = [8, 18], shade, dark, lit, light, rim, seed, press = 0.5, film = 0.12, edge = {}, without, dry = 0.3, soft = 26, op = 0.8, shadeOp = 0.6 }) {
  const f = typeof flow === "function" ? flow : () => flow;
  const clip = without ? { without } : {};
  s.wash(shape, { color: base, patches: 0.3, pooling: 0.5, mottle: 0.55, variation: 1, family: 0.1, rough: 0.5, wobble: 2.4, seed: seed + "base", ...clip });
  if (edge) fringe(s, shape, tuft, { flow: f, seed: seed + "tufts", ...clip, ...edge });
  brush(s, shape, hair, { seed: seed + "hair", n, len, wid, angle: f, jitter: 0.24, dry, taper: true, opacity: op, ...clip });
  if (shade) list(shade).forEach((q, i) => s.wash(q, { color: dark, soft, opacity: shadeOp, patches: 0, mottle: 0.4, family: 0, within: shape, seed: seed + "shade" + i, ...clip }));
  if (shade) list(shade).forEach((q, i) => brush(s, q, [].concat(dark), { seed: seed + "shade hair" + i, n: Math.round(n * 0.3), len: [len[0] * 0.7, len[1] * 0.8], wid: [wid[0] * 0.5, wid[1] * 0.6], angle: f, jitter: 0.25, dry: 0.5, taper: true, opacity: 0.4, within: shape, ...clip }));
  if (lit) list(lit).forEach((q, i) => h.rub(s, q, light, { seed: seed + "lit" + i, press, film, width: 11, within: shape, angle: f(...mid(q)), ...clip }));
  return s;
}
const mid = (q) => { const b = q.pts; return [b.reduce((a, p) => a + p[0], 0) / b.length, b.reduce((a, p) => a + p[1], 0) / b.length]; };
/** A shut eye: one short thick-and-thin curve. */
export const shut = (s, x, y, w, color, { sag = 0.35, tilt = 0, width = 7, seed = "shut" } = {}) => { const q = Math.cos(tilt), k = Math.sin(tilt), P = (u, v) => [x + u * q - v * k, y + u * k + v * q]; return s.stroke(curve([P(-w / 2, 0), P(-w * 0.1, w * sag), P(w / 2, -w * 0.04)]), { color, width, tooth: 0.12, taper: 0.5, wobble: 0.6, pressure: 1, seed }); };
/** Small tender chalk marks along a line. */
export const chalk = (s, lines, color, o = {}) => s.stroke(list(lines), { color, width: 7, tooth: 0.85, pressure: 0.6, taper: 0.7, wobble: 2.5, ...o });
export const line = (s, shape, color, o = {}) => drawn(s, shape, color, { width: 4, breaks: 0.5, slip: 3, wobble: 2.4, tooth: 0.6, overshoot: 14, ...o });
/** The place: a thin wet coat, then broad loaded strokes in neighbouring milk colours, some of them melted. */
export function place0(s, shape, colors, { seed, angle = -0.2, n = 60, len = [220, 520], wid = [40, 110], jitter = 0.22, dry = 0.25, op = 0.6, without, soft = 0, bow = 0.12 } = {}) {
  const w = without ? { without } : {};
  s.wash(shape, { color: colors, patches: 0.35, mottle: 0.3, variation: 1, family: 0.05, pooling: 0.1, soft, wobble: 8, angle: typeof angle === "number" ? angle : 0, seed: seed + "coat", ...w });
  brush(s, shape, colors, { seed: seed + "broad", n, len, wid, angle, jitter, dry, bow, opacity: op, clip: !soft, ...w });
  brush(s, shape, colors.map((c) => tint(c, { l: 0.03 })), { seed: seed + "thin", n: Math.round(n * 0.7), len, wid: [wid[0] * 0.3, wid[1] * 0.35], angle, jitter, dry: 0.5, bow, taper: true, opacity: op * 0.9, clip: !soft, ...w });
}
/** One drop of dew: a darker rim below, a light above. */
export const dew = (s, pts, dark, light, seed = "dew") => { s.wash(pts.map(([x, y, r]) => ellipse(x, y, r, r * 1.15, 0.2)), { color: dark, patches: 0, opacity: 0.6, pooling: 0.9, seed }); s.wash(pts.map(([x, y, r]) => ellipse(x + r * 0.12, y + r * 0.25, r * 0.62, r * 0.66, 0.2)), { color: light, patches: 0, opacity: 0.7, soft: 1.5, seed: seed + "in" }); s.dabs(pts.map(([x, y, r]) => [x - r * 0.35, y - r * 0.4]), { color: "#fffdf4", size: 6, squash: 0.8, tooth: 0, seed: seed + "glint" }); };
