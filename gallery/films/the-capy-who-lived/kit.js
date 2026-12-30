// Shared shapes, colours and brush habits for every drawing in the film.
import { blob, curve, ellipse, limb, makeRng, place, poly, rect, tint, union } from "./engine/index.js";
export { arc, blob, curve, ellipse, lettering, limb, makeRng, place, poly, rect, tint, union } from "./engine/index.js";
export const box = (x, y, w, h, r = 0) => (r ? rect(x, y, w, h, { round: r }) : poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]));
export const list = (v) => (Array.isArray(v) ? v : [v]);
export const at = (s, x, y, o = {}) => s.view({ x, y, ...o });
export const COAT = ["#d4964a", "#c07f3a", "#e6b065", "#a8682e"], FUR = "#55301a", FAR = ["#8a552c", "#774625"];
export const PLUM = ["#3b1c3f", "#4d2650", "#2b142f", "#5f3160"], GOLD = ["#f2b84b", "#f7d27a", "#dd9434"], CREAM = ["#f4e6c8", "#e7d3ad", "#fff6df"];
export const TEAL = ["#17474f", "#1f5d63", "#0f333c", "#2f7a7a"], PINK = ["#e9a1a6", "#f3bdb6", "#d97f92"], WOOD = ["#8a4f30", "#a5643a", "#6d3a26", "#bf8048"];
/** One solid form in thick paint: pooled coat, strokes you can count along the form, a dark side, chalk light, one thin broken line in its own darker colour. */
export function form(s, h, shapes, { coat, line, angle = -0.9, n = 22, len, wid, dry = 0.25, shade, dark, lit, light, seed, open, w = 4, breaks = 0.28, again = true, hair = false }) {
  const all = list(shapes); h.model(s, all, { coat, angle, n: hair ? Math.round(n * 0.3) : n, dry, seed, ...(len && { len }), ...(wid && { wid }), ...(shade && { shade }), ...(dark && { dark }), ...(lit && { lit }), ...(light && { light }) });
  if (hair) { const L = len ?? [50, 120], q = wid ?? [12, 28]; h.brush(s, all, [...coat, tint(coat[1], { l: -0.06 }), tint(coat[2] ?? coat[0], { l: 0.05 })], { seed: seed + "hair", n: Math.round(n * 1.9), len: L, wid: [q[0] * 0.55, q[1] * 0.6], angle, taper: true, jitter: 0.2, bow: 0.16, dry: 0.3, opacity: 0.8 }); }
  const o = { ...(open && { without: open }) }; h.edge(s, all, line, { width: w, breaks, tooth: 0.5, slip: 3, wobble: 3, seed: seed + "edge", ...o }); if (again) h.edge(s, all, line, { width: w * 0.55, breaks: 0.6, tooth: 0.8, slip: 7, wobble: 5, seed: seed + "again", ...o });
}
/** A large place in thick paint: wet ground, then wide, middle and dragged strokes, so that no part of it is a flat fill. */
export function field(s, h, sh, c, { angle = 0, n = 60, big = [160, 420], w = [26, 70], seed, busy = 0.4, dry = 0.35, light, within, without, bow = 0.12, chalk = 0.35 }) {
  const o = { ...(within && { within }), ...(without && { without }) };
  h.ground(s, sh, c, { seed, angle: typeof angle === "number" ? angle : 0.1, busy, chalk, strokes: 0.3, ...o });
  h.brush(s, sh, [...c, tint(c[0], { l: 0.035 }), tint(c.at(-1), { l: -0.03 })], { seed: seed + " wide", n: Math.round(n * 0.5), len: big, wid: w, angle, dry: 0.15, opacity: 0.7, bow, jitter: 0.2, ...o });
  h.brush(s, sh, [tint(c[0], { l: 0.06 }), tint(c[1] ?? c[0], { l: -0.05 }), ...(light ? [light] : [])], { seed: seed + " thin", n, len: [big[0] * 0.5, big[1] * 0.7], wid: [w[0] * 0.25, w[1] * 0.32], taper: true, angle, dry, opacity: 0.75, bow, jitter: 0.25, ...o });
}
/** Soft light, to be laid over the picture as light. */
export function halo(s, rx, ry, c, seed) { s.wash(ellipse(0, 0, rx * 0.62, ry * 0.62), { color: c, soft: rx * 0.36, patches: 0, mottle: 0.25, variation: 0.1, family: 0, pooling: 0, opacity: 0.62, seed: seed + "a" }); s.wash(ellipse(0, 0, rx * 0.26, ry * 0.26), { color: c, soft: rx * 0.2, patches: 0, mottle: 0.2, variation: 0.1, family: 0, pooling: 0, opacity: 0.6, seed: seed + "b" }); }
/** A short thick touch of opaque paint along a line, for brows, mouths and whiskers that must read from far away. */
export function bar(s, pts, w, color, seed) { const c = curve(pts).pts, n = c.length - 1; s.wash(limb(c.filter((_, i) => i % 3 === 0 || i === n), c.filter((_, i) => i % 3 === 0 || i === n).map((_, i, a) => w * (0.35 + 0.65 * Math.sin(Math.PI * (0.12 + 0.76 * i / (a.length - 1)))))), { color, patches: 0, family: 0, rough: 0.5, wobble: 1, seed }); }
