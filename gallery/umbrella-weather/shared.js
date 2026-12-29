// The set's own handling. Flat pieces: hard-edged opaque shapes. Loose pieces: separate brush strokes with the ground left between them.
import { blob, bounds, createStage, curve, ellipse, limb, makeRng, mix, poly, resample, scatter, tint, union, inside, place } from "./engine/index.js";
import { hand } from "./engine/hand.js";
export { blob, bounds, createStage, curve, ellipse, limb, makeRng, mix, poly, resample, scatter, tint, union, inside, place, hand };
const list = (v) => (Array.isArray(v) ? v : [v]);

export const flat = (s, shapes, color, o = {}) => { const how = { color, variation: 0.12, mottle: 0.1, patches: 0, pooling: 0, family: 0, blooms: 0, wobble: 0.5, rough: 0.06, ...o }; s.wash(shapes, how); return s.wash(shapes, how); };   // two coats, so nothing shows through
/** An outline that shoots up into points and drops back in round valleys: spray, grass, flame. tips: [x, y] in order, base: y of the valleys. */
export const crest = (tips, base, lean = 0) => { const p = [[tips[0][0] - 30, base, 1]]; tips.forEach(([x, y, b], i) => { p.push([x, y, 1]); const n = tips[i + 1]; if (n) p.push([(x + n[0]) / 2 + lean, b ?? base - (base - Math.max(y, n[1])) * 0.35]); }); p.push([tips.at(-1)[0] + 30, base, 1]); return blob(p); };
export const cut = (pts) => blob(pts);

/** Local coordinates along a spine: x runs 0..length along it, y is the distance to its right-hand side. */
export function bend(spine, length) {
  const p = resample(spine, 2).pts, n = p.length - 1;
  return (pts) => pts.map(([x, y, c]) => {
    const t = (x / length) * n, i = Math.max(0, Math.min(n - 1, Math.floor(t))), a = p[Math.max(0, i - 6)], b = p[Math.min(n, i + 7)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l, f = t - i, step = Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]);
    const q = [p[i][0] + dx * f * step - dy * y, p[i][1] + dy * f * step + dx * y];
    return c ? [...q, c] : q;
  });
}

/** A long sliver with pointed ends: wave, shadow, glint. */
export function sliver(x, y, w, h, r, lean = 0) {
  const k = r.range(0.25, 0.7), a = r.range(0.5, 1), b = r.range(0.2, 0.8);
  return blob([[x - w / 2, y + lean, 1], [x - w * 0.22, y - h * a * 0.6], [x + w * (k - 0.5), y - h * 0.5], [x + w / 2, y - lean, 1], [x + w * 0.2, y + h * b * 0.6], [x - w * 0.15, y + h * 0.4]]);
}

/** Separate loaded brush strokes that stay in a shape, some paint missing between them. */
export function brush(s, shape, colors, { seed = "brush", n = 40, len = [60, 140], wid = [18, 40], angle = 0, jitter = 0.25, dry = 0.1, bow = 0.12, within, without, clip = true, gap = 0, groups = 6, opacity = 1, taper = false } = {}) {
  const r = makeRng(s.seed + "/brush/" + seed), pts = scatter(shape, n, { gap, seed: s.seed + seed }), c = list(colors), sets = Array.from({ length: groups * c.length }, () => []);
  pts.forEach(([x, y], i) => {
    const a = (typeof angle === "function" ? angle(x, y) : angle) + r.range(-jitter, jitter), l = r.range(...len) / 2, w = r.range(...wid), q = Math.cos(a), k = Math.sin(a), b = r.range(-bow, bow) * l * 2;
    sets[Math.floor(r() * groups) * c.length + Math.floor(r() * c.length)].push(limb([[x - q * l, y - k * l], [x - k * b, y + q * b], [x + q * l, y + k * l]], taper ? [w * r.range(0.05, 0.4), w, w * r.range(0.05, 0.3)] : [w * r.range(0.8, 1), w, w * r.range(0.6, 1)], { cap: 0 }));
  });
  sets.forEach((g, i) => g.length && s.wash(g, { color: [c[i % c.length], tint(c[i % c.length], { l: 0.025 })], variation: 0.8, mottle: 0.35, patches: 0, family: 0.05, pooling: 0.12, rough: 0.5, wobble: 2, dry, opacity, seed: seed + i, ...(clip && { within: within ? { all: [list(shape), list(within)] } : shape }), ...(without && { without }) }));
  return s;
}
/** Thin drawn line, gone over once: construction lines of a frame. */
export const pencil = (s, lines, color, o = {}) => { s.stroke(lines, { color, width: 2.4, tooth: 0.35, wobble: 1.6, taper: 0.2, pressure: 0.85, ...o }); return s; };
/** Paint inside one shape, in layers: a pooled coat, loaded strokes in neighbouring colours along the form, then chalk where the light falls. */
export function model(s, h, shape, { coat, strokes, light, dark, angle = 0, n = 30, len = [70, 160], wid = [16, 36], lit, shade, seed, press = 0.6, dry = 0.25 }) {
  s.wash(shape, { color: coat, patches: 0.6, pooling: 0.7, mottle: 1, variation: 1, family: 0.3, rough: 0.5, wobble: 2.6, angle: typeof angle === "number" ? angle : 0.2, seed: seed + "coat" });
  if (strokes) brush(s, shape, strokes, { seed: seed + "strokes", n, len, wid, angle, jitter: 0.2, dry, opacity: 0.85 });
  if (shade) { s.wash(shade, { color: dark, soft: 16, opacity: 0.55, patches: 0, mottle: 1, within: shape, seed: seed + "shade" }); h.rub(s, shade, dark, { seed: seed + "shade chalk", press: 0.5, film: 0.1, within: shape, angle: typeof angle === "number" ? angle + 0.3 : -0.7 }); }
  if (lit) h.rub(s, lit, light, { seed: seed + "light chalk", press, film: 0.2, within: shape, angle: typeof angle === "number" ? angle : 0.1 });
  return s;
}
/** One hand-drawn line round a thing: broken, heavier and lighter, missing the paint a little. */
export const drawn = (s, shape, color, o = {}) => s.contour(shape, { color, width: 5, vary: 1.5, tooth: 0.6, breaks: 0.3, slip: 5, wobble: 4, overshoot: 30, ...o });
