// Shared by the five strips: clean paint for places, lettering with real stops, tails that reach the speaker, adults who act.
import { blob, bounds, curve, ellipse, lettering, limb, makeRng, mix, panels, poly, rect, tint, union } from "./engine/index.js";
export const deep = (c, l = -0.27) => tint(Array.isArray(c) ? c[0] : c, { l, c: 1.1 });
export function kit(stage, h, { word, paper = "#fffaf0" }) {
  const flat = { patches: 0, mottle: 0, rough: 0, wobble: 0, pooling: 0 };
  /** A calm painted place: broad overlapping patches with edges, then a little chalk. */
  const calm = (s, shape, color, seed, { angle = 0, n = 8, chalk } = {}) => {
    const b = bounds(shape), r = makeRng(seed);
    s.wash(shape, { color, family: 0, patches: 0.15, mottle: 0.12, variation: 1, pooling: 0.2, rough: 0.6, wobble: 5, angle, seed });
    for (let i = 0; i < n; i++) { const x = b.x + b.w * (i + r()) / n, y = b.y + b.h * r(), l = Math.min(b.w, b.h) * r.range(0.35, 0.75); s.wash(blob(Array.from({ length: 9 }, (_, j) => { const t = j / 9 * Math.PI * 2, m = r.range(0.6, 1.2); return [x + Math.cos(t) * l * m, y + Math.sin(t) * l * 0.5 * m]; })), { color: color[i % color.length], family: 0, patches: 0, mottle: 0.14, pooling: 0.35, opacity: 0.75, soft: i % 3 ? 10 : 1, rough: 0.8, wobble: 6, seed: seed + i, within: shape }); }
    if (chalk) for (let i = 0; i < 3; i++) { const x = b.x + b.w * r.range(0.1, 0.9), y = b.y + b.h * r.range(0.1, 0.9), l = Math.min(b.w, b.h) * 0.3; h.rub(s, blob([[x - l, y], [x, y - l * 0.35], [x + l, y - l * 0.1], [x + l * 0.4, y + l * 0.4]]), chalk, { seed: seed + "chalk" + i, angle: angle - 0.4, press: 0.45, film: 0.12, within: shape }); }
  };
  const whole = (f) => rect(f.x - 20, f.y - 20, f.w + 40, f.h + 40);
  const measure = (words, size) => { const m = lettering(words.replace("$", "S"), { size, spacing: 0.15 }), p = size * 0.68; return { w: m.w + p * 2, h: m.h + p * 1.7, p }; };
  /** x, y: top left of the balloon in the panel. to: where the tail ends, just off the mouth. from: where along the balloon the tail starts, 0 to 1. */
  const talk = (s, f, words, x, y, to, { size = 42, kind = "speech", fill = paper, ink = word, from, tail = 0.4, also } = {}) => {
    const m = measure(words, size), X = f.x + Math.max(8, Math.min(x, f.w - m.w - 16)), Y = f.y + y, cx = X + m.w / 2, cy = Y + m.h / 2;
    let shape;
    if (kind === "caption") shape = poly([[X, Y], [X + m.w, Y - 2], [X + m.w - 2, Y + m.h], [X + 2, Y + m.h + 2]], { round: 3 });
    else {
      const body = curve(Array.from({ length: 18 }, (_, i) => { const a = i / 18 * Math.PI * 2, c = Math.cos(a), q = Math.sin(a), g = (v) => Math.sign(v) * Math.abs(v) ** 0.62; return [cx + g(c) * m.w / 2 * 1.05, cy + g(q) * m.h / 2 * 1.06]; }), { closed: true });
      const point = (to, from) => { const T = [f.x + to[0], f.y + to[1]], down = T[1] > cy, side = Math.abs(T[1] - cy) < m.h * 0.5, half = size * tail;
        const root = side ? [cx + Math.sign(T[0] - cx) * m.w * 0.44, cy] : [from != null ? X + m.w * from : Math.max(X + m.w * 0.24, Math.min(X + m.w * 0.76, T[0])), cy + (down ? 1 : -1) * m.h * 0.42];
        const nx = side ? 0 : half, ny = side ? half : 0, bend = [(root[0] + T[0]) / 2 + (side ? 0 : (root[0] - T[0]) * 0.18), (root[1] + T[1]) / 2 + (side ? -half * 0.5 : 0)];
        return curve([[root[0] - nx, root[1] - ny, 1], [bend[0] - nx * 0.42, bend[1] - ny * 0.42], [T[0], T[1], 1], [bend[0] + nx * 0.42, bend[1] + ny * 0.42], [root[0] + nx, root[1] + ny, 1]], { closed: true }); };
      shape = union([body, point(to, from), ...(also ? [point(also)] : [])], { smooth: 1 });
    }
    s.wash(shape, { color: fill, patches: 0, pooling: 0.12, mottle: 0.08, family: 0, seed: words + "fill" });
    s.contour(shape, { color: ink, width: size * 0.115, slip: 0.8, wobble: 1.2, breaks: 0, seed: words + "edge" });
    write(s, words, X + m.p, Y + m.p * 0.85, size, { ink });
  };
  /** Letters are strokes; a stop is a round dot, a comma has a tail. */
  const write = (s, words, x, y, size, { ink = word, width = size * 0.16, seed = words } = {}) => {
    const l = lettering(words.replace("$", "S"), { x, y, size, seed, spacing: 0.15 }).strokes.map((q) => ({ q, b: bounds(q) })), tiny = ({ b }) => Math.max(b.w, b.h) < size * 0.16, tick = ({ b }) => b.w < size * 0.16 && b.h > size * 0.16 && b.h < size * 0.3 && ((b.cy - y) / size) % 1.5 < 0.35, comma = ({ b }) => Math.max(b.w, b.h) < size * 0.3 && ((b.cy - y) / size) % 1.5 > 0.8;
    s.stroke(l.filter((z) => !tiny(z) && !comma(z) && !tick(z)).map(({ q }) => q), { color: ink, width, tooth: 0.1, wobble: 0.3, taper: 0.08, pressure: 1, seed: seed + "words" });
    // The hand has no dollar sign: an S with a bar through it. Only as the first letter.
    if (words[0] === "$") { const b = l[0].b; s.stroke(curve([[b.cx + size * 0.03, b.y - size * 0.17], [b.cx - size * 0.03, b.y + b.h + size * 0.17]]), { color: ink, width: width * 0.8, tooth: 0.1, taper: 0.08, pressure: 1, seed: seed + "dollar" }); }
    const dots = l.filter(tiny).map(({ b }) => ellipse(b.cx, b.cy - size * 0.03, size * 0.11, size * 0.11)), tails = l.filter((z) => !tiny(z) && comma(z)).map(({ b }) => limb([[b.cx + size * 0.04, b.cy - size * 0.1], [b.cx + size * 0.03, b.cy + size * 0.08], [b.cx - size * 0.12, b.cy + size * 0.24]], [size * 0.21, size * 0.17, size * 0.05]));
    const ticks = l.filter(tick).map(({ b }) => limb([[b.cx + size * 0.03, b.cy - size * 0.13], [b.cx - size * 0.03, b.cy + size * 0.19]], [size * 0.2, size * 0.09]));
    if (ticks.length) s.wash(ticks, { color: ink, ...flat, seed: seed + "ticks" });
    if (dots.length) s.wash(dots, { color: ink, ...flat, seed: seed + "stops" });
    if (tails.length) s.wash(tails, { color: ink, ...flat, seed: seed + "commas" });
  };
const title = (s, words, { W, y, size, ink, width = size * 0.19, x }) => write(s, words, x ?? (W - lettering(words, { size, spacing: 0.15 }).w) / 2, y, size, { ink, width, seed: "title" + words });
  /** A solid shape with one loose line in a darker shade of itself. */
  const solid = (s, shape, color, id, o = {}) => h.subject(s, shape, { color, line: deep(color), seed: id, light: false, free: 0.45, width: 5, ...o });
  const ink = (s, lines, color, width, id, o = {}) => s.stroke(lines, { color, width, tooth: 0.12, taper: 0.25, pressure: 1, wobble: 0.6, seed: id, ...o });
  const spot = (s, shapes, color, id, o = {}) => s.wash(shapes, { color, ...flat, seed: id, ...o });

  /** An adult. (x, y) is the middle of the head, k half its width. turn -1 to 1. Body and arms are in units of k from the head. */
  function person(s, { x, y, k, turn = 0, tilt = 0, skin, hair, cloth, body, arms = [], mood = "flat", look = [0, 0], id, back, front, over, nose = 1, w = 4.6, stubble, sweat = 0 }) {
    const c = Math.cos(tilt), q = Math.sin(tilt), P = (u, v, e) => [x + (u * c - v * q) * k, y + (u * q + v * c) * k, ...(e ? [1] : [])], B = (u, v, e) => [x + u * k, y + v * k, ...(e ? [1] : [])], sl = deep(skin, -0.24);
    const arm = (a, i) => { const pts = a.pts.map((p) => B(...p)), g = a.w ?? 0.46, n = pts.length; if (a.sleeve !== false) { const cut = a.short ? 2 : n; solid(s, limb(pts, pts.map((_, j) => k * (g - 0.04 * j))), a.short ? skin : a.cloth ?? cloth, id + "arm" + i, { open: a.open === false ? [] : [ellipse(...pts[0], k * g * 0.62, k * g * 0.62)], width: w }); if (a.short) { const m = [pts[0], [(pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2], [pts[0][0] * 0.25 + pts[1][0] * 0.75, pts[0][1] * 0.25 + pts[1][1] * 0.75]]; solid(s, limb(m, [k * (g + 0.12), k * (g + 0.12), k * (g + 0.12)], { cap: 0.3 }), a.cloth ?? cloth, id + "sleeve" + i, { open: [ellipse(...pts[0], k * g * 0.7, k * g * 0.7)], width: w }); } }
      if (a.hand !== false) { const e = pts[n - 1], d = pts[n - 2], t = Math.atan2(e[1] - d[1], e[0] - d[0]) + (a.bend ?? 0), H = (u, v) => [e[0] + (u * Math.cos(t) - v * Math.sin(t)) * k * (a.size ?? 1), e[1] + (u * Math.sin(t) + v * Math.cos(t)) * k * (a.size ?? 1)], th = a.thumb ?? -1;
        const palm = ellipse(...H(0.22, 0), k * 0.3 * (a.size ?? 1), k * 0.22 * (a.size ?? 1), t), fingers = a.fist ? [] : [-0.13, 0.01, 0.14].map((v, j) => limb([H(0.3, v), H(0.68 - Math.abs(j - 1) * 0.05, v * (a.spread ?? 1.4))], [k * 0.16, k * 0.12]));
        solid(s, union([palm, ...fingers, limb([H(0.12, th * 0.1), H(0.34, th * 0.36)], [k * 0.17, k * 0.13])], { smooth: 1 }), skin, id + "hand" + i, { width: w * 0.85, open: a.short ? [ellipse(...H(-0.02, 0), k * 0.2, k * 0.2)] : [] }); } };
    back?.(s, P, B, k);
    arms.filter((a) => a.behind).forEach((a, i) => arm(a, "b" + i));
    solid(s, limb([P(-0.02, 0.5), B(-turn * 0.12, 1.55)], [k * 0.66, k * 0.72]), tint(skin[0], { l: -0.05 }), id + "neck", { width: w });
    solid(s, blob(body.map((p) => B(...p))), cloth, id + "body", { width: w * 1.1 });
    over?.(s, P, B, k);
    const f = turn * 0.3;
    if (Math.abs(turn) > 0.15) solid(s, ellipse(...P(-Math.sign(turn) * 0.86, 0.1), k * 0.2, k * 0.27), skin, id + "ear", { width: w * 0.8 }); else solid(s, [ellipse(...P(-0.92, 0.1), k * 0.17, k * 0.25), ellipse(...P(0.92, 0.1), k * 0.17, k * 0.25)], skin, id + "ears", { width: w * 0.8 });
    solid(s, blob([P(-0.86, -0.4), P(-0.5, -1.02), P(0.5, -1.02), P(0.86, -0.4), P(0.84 + f * 0.1, 0.3), P(0.5 + f * 0.5, 0.98), P(f * 0.7, 1.12), P(-0.5 + f * 0.5, 0.98), P(-0.84 + f * 0.1, 0.3)]), skin, id + "head", { width: w, free: 0.35 });
    if (stubble) h.rub(s, blob([P(-0.7 + f, 0.45), P(f, 0.36), P(0.7 + f, 0.45), P(0.4 + f, 1.0), P(-0.4 + f, 1.0)]), stubble, { seed: id + "stubble", press: 0.35, film: 0.22, width: 4 });
    front?.(s, P, B, k);
    features(s, P, k, { f, turn, mood, look, id, sl, skin, nose, w });
    for (let i = 0; i < sweat; i++) { const p = [[-1.0, -0.75], [1.1, -0.55], [-1.22, 0.0], [1.26, 0.15], [0.62, -1.3]][i], [a, b] = P(...p); spot(s, blob([[a, b - k * 0.2, 1], [a + k * 0.11, b + k * 0.04], [a, b + k * 0.15], [a - k * 0.11, b + k * 0.04]]), "#5fb0dc", id + "sweat" + i); }
    arms.filter((a) => !a.behind).forEach((a, i) => arm(a, i));
    return P;
  }
  function features(s, P, k, { f, turn, mood, look, id, sl, skin, nose, w }) {
    const e = 0.33, ey = -0.1, dark = deep(skin, -0.5), m = MOODS[mood], far = (d) => (Math.sign(turn) === d ? 1 - Math.abs(turn) * 0.25 : 1), st = (l, o, n) => ink(s, l, dark, Math.max(3, k * 0.075) * (o ?? 1), id + n), lx = f + look[0], X = (d) => f * 1.05 + d * e * far(d);
    [-1, 1].forEach((d) => {
      const ex = X(d);
      if (m.eyes === "wide") { spot(s, ellipse(...P(ex, ey), k * 0.2, k * 0.22), "#fffdf4", id + "white" + d); st(curve([...Array(13)].map((_, i) => P(ex + Math.cos(i / 6 * Math.PI) * 0.2, ey + Math.sin(i / 6 * Math.PI) * 0.22))), 0.6, "rim" + d); spot(s, ellipse(...P(ex + look[0] * 0.7, ey + look[1] * 0.7), k * 0.085, k * 0.095), dark, id + "eye" + d); }
      else if (m.eyes === "shut") st(curve([P(ex - 0.15, ey), P(ex, ey + 0.09), P(ex + 0.15, ey)]), 1, "eye" + d);
      else if (m.eyes === "smile") st(curve([P(ex - 0.15, ey + 0.05), P(ex, ey - 0.09), P(ex + 0.15, ey + 0.05)]), 1, "eye" + d);
      else { spot(s, ellipse(...P(ex + look[0] * 0.5, ey + look[1] * 0.5), k * 0.095, k * (m.eyes === "low" ? 0.085 : 0.125)), dark, id + "eye" + d); if (m.eyes === "low") st(curve([P(ex - 0.17, ey - 0.06), P(ex, ey - 0.1), P(ex + 0.17, ey - 0.05)]), 0.9, "lid" + d); if (m.eyes === "low") st(curve([P(ex - 0.12, ey + 0.17), P(ex, ey + 0.21), P(ex + 0.12, ey + 0.17)]), 0.5, "bag" + d); }
      const [o, n] = Array.isArray(m.brow[0]) ? m.brow[d < 0 ? 0 : 1] : m.brow; st(curve([P(ex + d * 0.2, ey - 0.3 - o), P(ex, ey - 0.36 - (o + n) / 2), P(ex - d * 0.17, ey - 0.3 - n)]), 1.25, "brow" + d);
    });
    const nx = f * 1.35, t = Math.abs(turn) < 0.15 ? 0.5 : turn, tone = mix(skin[0], "#d8604a", 0.24), bulb = union([ellipse(...P(nx + t * 0.2, 0.2), k * 0.2 * nose, k * 0.15 * nose), limb([P(nx, -0.08), P(nx + t * 0.16, 0.16)], [k * 0.15, k * 0.26])], { smooth: 1 });
    spot(s, bulb, tone, id + "nose", { mottle: 0.1 }); ink(s, curve([P(nx + t * 0.12, -0.08), P(nx + t * (0.24 + 0.2 * nose), 0.17), P(nx + t * 0.2, 0.36), P(nx - t * 0.06, 0.32)]), sl, Math.max(3, k * 0.07), id + "noseline");
    const mx = f * 1.15, my = 0.6, mc = mix(dark, "#7a2430", 0.45), mo = { flat: () => st(curve([P(mx - 0.2, my), P(mx + 0.2, my - 0.01)]), 1, "m"), smile: () => st(curve([P(mx - 0.3, my - 0.08), P(mx, my + 0.08), P(mx + 0.3, my - 0.1)]), 1.1, "m"), frown: () => st(curve([P(mx - 0.24, my + 0.09), P(mx, my - 0.05), P(mx + 0.24, my + 0.09)]), 1.1, "m"), wobble: () => st(curve([P(mx - 0.27, my + 0.05), P(mx - 0.12, my - 0.04), P(mx, my + 0.05), P(mx + 0.13, my - 0.04), P(mx + 0.27, my + 0.07)]), 1.1, "m"), talk: () => spot(s, ellipse(...P(mx, my + 0.02), k * 0.17, k * 0.12), mc, id + "m"), oh: () => spot(s, ellipse(...P(mx, my + 0.06), k * 0.14, k * 0.2), mc, id + "m"), scream: () => { const o = blob([P(mx - 0.32, my - 0.12), P(mx, my - 0.2), P(mx + 0.32, my - 0.12), P(mx + 0.26, my + 0.34), P(mx, my + 0.42), P(mx - 0.26, my + 0.34)]); spot(s, o, mc, id + "m"); spot(s, ellipse(...P(mx, my + 0.34), k * 0.18, k * 0.12), "#d86a62", id + "tongue", { within: o }); }, grin: () => { const o = blob([P(mx - 0.38, my - 0.12, 1), P(mx, my - 0.04), P(mx + 0.38, my - 0.14, 1), P(mx + 0.22, my + 0.2), P(mx, my + 0.27), P(mx - 0.22, my + 0.2)]); spot(s, o, mc, id + "m"); spot(s, limb([P(mx - 0.32, my - 0.08), P(mx, my), P(mx + 0.32, my - 0.09)], [k * 0.1, k * 0.13, k * 0.1]), "#fffaf0", id + "teeth", { within: o }); } }[m.mouth];
    mo();
    if (m.cheek !== false) [-1, 1].forEach((d) => h.rub(s, ellipse(...P(X(d) + d * 0.24, 0.3), k * 0.16, k * 0.11), mix(skin[0], "#e8483c", 0.55), { seed: id + "cheek" + d, press: 0.75, width: Math.max(3, k * 0.08) }));
  }
  return { calm, whole, talk, write, title, solid, ink, spot, person, flat, measure };
}
// brow: how far the outer and inner ends are raised.
export const MOODS = {
  flat: { brow: [0, 0], eyes: "dot", mouth: "flat" }, ask: { brow: [[0.02, 0.0], [0.14, 0.12]], eyes: "dot", mouth: "talk" }, talk: { brow: [0.05, 0.05], eyes: "dot", mouth: "talk" },
  glad: { brow: [0.05, 0.1], eyes: "dot", mouth: "smile" }, beam: { brow: [0.08, 0.14], eyes: "smile", mouth: "grin" }, awe: { brow: [0.14, 0.2], eyes: "wide", mouth: "grin" },
  sad: { brow: [-0.14, 0.12], eyes: "dot", mouth: "frown" }, teary: { brow: [-0.14, 0.16], eyes: "wide", mouth: "wobble" }, tired: { brow: [-0.06, 0.0], eyes: "low", mouth: "flat", cheek: false }, dread: { brow: [-0.04, 0.16], eyes: "wide", mouth: "wobble", cheek: false },
  hope: { brow: [0.1, 0.2], eyes: "wide", mouth: "smile" }, hush: { brow: [-0.04, 0.16], eyes: "wide", mouth: "talk", cheek: false }, scream: { brow: [0.02, 0.24], eyes: "wide", mouth: "scream", cheek: false }, dry: { brow: [[-0.05, -0.05], [0.16, 0.08]], eyes: "low", mouth: "flat" }, love: { brow: [-0.08, 0.14], eyes: "shut", mouth: "smile" }, oh: { brow: [0.14, 0.18], eyes: "wide", mouth: "oh" }, shut: { brow: [-0.08, 0.02], eyes: "shut", mouth: "frown", cheek: false },
};
