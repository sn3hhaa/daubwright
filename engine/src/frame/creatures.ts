// The small surprises. Each is a few pale shapes and one loose line, painted fresh for every drawing.
// Coordinates are the creature's own: one unit is its size, y down, the origin named in each comment.
import { blob, curve, ellipse, limb, place, poly, union } from "../shapes.ts";
import { tint } from "../colour.ts";
import type { Hex, Point, Shape, Shapes, Surface, ViewOptions } from "../types.ts";

export interface Coat { body: readonly Hex[]; shade: Hex; line: Hex; chalk: Hex; warm: Hex }
/** t runs in seconds. u is the size in px, dir 1 faces right. */
export type Painter = (s: Surface, x: number, y: number, u: number, t: number, coat: Coat, dir?: 1 | -1) => void;

const wave = (t: number, rate: number, shift = 0) => Math.sin((t * rate + shift) * Math.PI * 2);
const bend = (pts: readonly Point[], f: (x: number, y: number) => [number, number]): Point[] => pts.map(([x, y, c]) => [...f(x, y), c ?? 0] as unknown as Point);

/** union() works on a grid of whole units, and these shapes are about one unit across. */
const join = (parts: Shape[], smooth: number): Shape => place(union(place(parts, { scale: 1000 }), { smooth: smooth * 1000, detail: 500 }), { scale: 0.001 });

const K = 1000, SIZED = ["width", "spacing", "wobble", "slip", "overshoot", "soft", "size"] as const;
type Brush = Pick<Surface, "wash" | "stroke" | "contour" | "hatch" | "dabs">;
/** A view whose shapes and brush sizes are both given in creature units, with every size left out falling back to something creature-sized. */
function unit(s: Surface, { sx = 1, sy = 1, scale = 1, ...at }: ViewOptions): Brush {
  const v = s.view({ ...at, sx: (sx * scale) / K, sy: (sy * scale) / K });
  const up = <T extends object>(o: T): T => { const out = { ...o } as Record<string, unknown>; for (const k of SIZED) { const n = out[k]; if (typeof n === "number") out[k] = n * K; else if (Array.isArray(n)) out[k] = n.map((q) => q * K); } for (const k of ["within", "without"]) if (out[k]) out[k] = place(out[k] as Shape[], { scale: K }); return out as T; };
  const grow = (shape: Shapes) => place(shape as Shape[], { scale: K }) as Shapes, b: Brush = {
    wash(q, o) { v.wash(grow(q), up(o)); return b as Surface; }, stroke(q, o) { v.stroke(grow(q), up(o)); return b as Surface; }, contour(q, o) { v.contour(grow(q), up(o)); return b as Surface; }, hatch(q, o) { v.hatch(grow(q), up(o)); return b as Surface; },
    dabs(q, o) { v.dabs(q.map(([x, y]) => [x * K, y * K] as const), up(o)); return b as Surface; },
  };
  return b;
}

/** One loose dry line, restated once, that misses the shape a little. */
function line(s: Brush, shape: Shape | Shape[], color: Hex, w: number, seed: string): void {
  s.contour(shape, { color, width: w, slip: w * 0.7, wobble: w * 0.55, overshoot: w * 3, breaks: 0.16, tooth: 0.62, pressure: 0.86, seed });
}
/** Chalk dragged over dry paint with the side of the stick. */
function rub(s: Brush, over: Shape, within: Shape | Shape[], color: Hex, w: number, angle: number, seed: string): void {
  s.hatch(over, { color, within, width: w, spacing: w * 0.72, angle, tooth: 0.96, pressure: 0.5, jitter: 0.9, bend: 0.12, fade: 0.55, overshoot: w, scribble: 0.7, smudge: 0.25, seed });
}

/** Origin: middle of the body. Length about 1. */
export const whale: Painter = (s, x, y, u, t, c, dir = 1) => {
  const v = unit(s, { x, y, sx: u * dir, sy: u, rotate: dir * 0.05 * wave(t, 0.22), seed: "whale" }), w = 0.017;
  const sway = (X: number, Y: number): [number, number] => { const k = Math.max(0, -X - 0.02); return [X, Y + 0.34 * k * k * 4 * wave(t, 0.42) * 0.5 + 0.012 * wave(t, 0.42, 0.2)]; };
  const body = blob(bend([[0.5, 0.02], [0.44, -0.1], [0.25, -0.17], [0, -0.16], [-0.24, -0.08], [-0.42, -0.03], [-0.43, 0.025], [-0.22, 0.07], [0.02, 0.15], [0.26, 0.16], [0.45, 0.11]], sway));
  const flip = 0.05 * wave(t, 0.42, 0.12), [rx, ry] = sway(-0.42, 0), fluke = blob([[rx + 0.02, ry + 0.01], [rx - 0.08, ry - 0.09 + flip], [rx - 0.19, ry - 0.12 + flip * 2.4], [rx - 0.13, ry - 0.02 + flip], [rx - 0.17, ry + 0.07 + flip * 2.2], [rx - 0.05, ry + 0.05 + flip]]);
  const fin = blob([[0.17, 0.1], [0.08, 0.2 + 0.03 * wave(t, 0.42)], [-0.03, 0.27 + 0.05 * wave(t, 0.42)], [0.02, 0.17], [0.09, 0.09]]);
  v.wash([body, fluke], { color: c.body, variation: 0.9, mottle: 0.7, patches: 0.5, pooling: 0.5, blooms: 2, rough: 0.35, wobble: 0.008, dry: 0.12, seed: "b" });
  v.wash(blob(bend([[0.47, 0.05], [0.2, 0.06], [-0.1, 0.045], [-0.22, 0.07], [0.02, 0.15], [0.26, 0.16], [0.44, 0.11]], sway)), { color: [c.shade, tint(c.shade, { l: 0.06 })], within: body, opacity: 0.55, dry: 0.4, rough: 0.6, pooling: 0.1, seed: "under" });
  rub(v, blob([[0.4, -0.09], [0.1, -0.14], [-0.3, -0.05], [-0.1, 0], [0.3, -0.01]]), body, c.chalk, 0.034, 0.12, "chalk");
  line(v, body, c.line, w, "l"); line(v, fluke, c.line, w * 0.9, "f");
  v.wash(fin, { color: c.body, rough: 0.3, seed: "fin" }); line(v, fin, c.line, w * 0.9, "fl");
  v.stroke([curve([[0.44, 0.045], [0.33, 0.07], [0.24, 0.055]]), curve([[0.3, 0.105], [0.18, 0.115], [0.09, 0.1]])], { color: c.line, width: w * 0.75, tooth: 0.6, seed: "mouth" });
  v.dabs([[0.33, 0.015]], { color: c.line, size: [0.024, 0.026], seed: "eye" });
};

/** Something rising from behind an edge. Origin: the middle of the edge; up is how far out it is, 0 to 1. */
export type Peeker = (s: Surface, x: number, y: number, u: number, t: number, up: number, coat: Coat, dir?: 1 | -1) => void;

/** A shy round seal. */
export const seal: Peeker = (s, x, y, u, t, up, c, dir = 1) => {
  const v = unit(s, { x, y: y + u * (0.95 - 0.95 * up), sx: u * dir, sy: u, rotate: dir * 0.09 * wave(t, 0.3), seed: "seal" }), w = 0.036;
  const head = blob([[0.02, -0.72], [0.24, -0.66], [0.38, -0.47], [0.4, -0.28], [0.36, 0], [0.42, 0.4], [-0.4, 0.4], [-0.33, 0], [-0.34, -0.32], [-0.22, -0.62]]);
  v.wash(head, { color: c.body, variation: 0.9, mottle: 0.7, patches: 0.4, pooling: 0.5, blooms: 1, rough: 0.3, wobble: 0.015, seed: "b" });
  v.wash(blob([[-0.34, -0.25], [-0.16, -0.18], [-0.1, 0.4], [-0.4, 0.4]]), { color: c.shade, within: head, opacity: 0.5, dry: 0.45, rough: 0.6, seed: "sh" });
  rub(v, blob([[0, -0.68], [0.3, -0.5], [0.3, -0.1], [-0.05, -0.3]]), head, c.chalk, 0.07, 0.9, "ch");
  line(v, { pts: head.pts, closed: true }, c.line, w, "l");
  const shut = (t % 2.7) < 0.2;
  if (shut) v.stroke([curve([[0.02, -0.4], [0.06, -0.385], [0.1, -0.4]]), curve([[0.24, -0.4], [0.28, -0.385], [0.32, -0.4]])], { color: c.line, width: w * 0.8, tooth: 0.4, seed: "shut" });
  else v.dabs([[0.06, -0.41], [0.28, -0.41]], { color: c.line, size: 0.062, seed: "eyes" });
  v.dabs([[0.175, -0.32]], { color: c.line, size: 0.07, squash: 0.65, seed: "nose" });
  v.dabs([[-0.06, -0.29]], { color: c.warm, size: 0.13, tooth: 0.5, seed: "cheek" });
  v.stroke([curve([[0.24, -0.28], [0.4, -0.3], [0.52, -0.27]]), curve([[0.24, -0.26], [0.38, -0.24], [0.5, -0.18]])], { color: c.chalk, width: w * 0.5, tooth: 0.7, seed: "wh" });
};

/** A hare: the ears come first. */
export const hare: Peeker = (s, x, y, u, t, up, c, dir = 1) => {
  const v = unit(s, { x, y: y + u * (1.2 - 1.2 * up), sx: u * dir, sy: u, rotate: dir * 0.05 * wave(t, 0.24), seed: "hare" }), w = 0.034, flick = 0.09 * Math.max(0, wave(t, 0.7)) ** 6;
  const ear = (X: number, lean: number) => limb([[X, -0.55], [X + lean * 0.5, -0.86], [X + lean * 1.1, -1.17]], [0.11, 0.17, 0.05], { cap: 1 });
  const far = ear(0.1, 0.13 + flick), near = ear(-0.07, -0.1 - flick * 1.6), head = blob([[0.02, -0.62], [0.2, -0.52], [0.34, -0.3], [0.33, -0.18], [0.22, -0.1], [0.3, 0.4], [-0.32, 0.4], [-0.24, -0.08], [-0.22, -0.36], [-0.12, -0.56]]);
  v.wash(far, { color: [c.shade, ...c.body.slice(0, 1)], rough: 0.3, dry: 0.2, seed: "e1" }); line(v, far, c.line, w * 0.9, "e1l");
  v.wash(join([head, near], 0.02), { color: c.body, variation: 0.9, mottle: 0.7, patches: 0.4, pooling: 0.5, blooms: 1, rough: 0.3, wobble: 0.014, seed: "b" });
  v.stroke(limb([[-0.09, -0.62], [-0.13, -0.85], [-0.16, -1.05]], 0.03), { color: c.warm, width: 0.05, tooth: 0.85, pressure: 0.6, seed: "in" });
  rub(v, blob([[-0.2, -0.3], [0, -0.55], [0.1, -0.2], [-0.05, 0.35], [-0.3, 0.35]]), head, c.chalk, 0.065, 1.1, "ch");
  line(v, join([head, near], 0.02), c.line, w, "l");
  if ((t % 3.1) < 0.2) v.stroke(curve([[0.1, -0.375], [0.14, -0.36], [0.19, -0.375]]), { color: c.line, width: w * 0.8, tooth: 0.4, seed: "shut" }); else v.dabs([[0.14, -0.39]], { color: c.line, size: 0.066, seed: "eye" });
  v.dabs([[0.33, -0.27]], { color: c.warm, size: 0.055, seed: "nose" }); v.dabs([[0.04, -0.24]], { color: c.warm, size: 0.12, tooth: 0.5, opacity: 0.8, seed: "cheek" });
};

/** A goose who is mostly neck. */
export const goose: Peeker = (s, x, y, u, t, up, c, dir = 1) => {
  const look = 0.12 * wave(t, 0.2), rise = 1.45 * up, v = unit(s, { x, y, sx: u * dir, sy: u, seed: "goose" }), w = 0.036;
  const hx = 0.06 + look, hy = 0.35 - rise, neck = limb([[-0.08, 0.6], [-0.1 - look * 0.4, 0.2 - rise * 0.35], [0.0 + look * 0.3, 0.32 - rise * 0.8], [hx, hy]], [0.36, 0.24, 0.19, 0.2], { cap: 1 }), head = ellipse(hx + 0.05, hy, 0.155, 0.12, 0.12);
  const all = join([neck, head], 0.03), open = 0.035 * Math.max(0, wave(t, 0.55)) ** 3;
  v.wash(poly([[hx + 0.15, hy - 0.06], [hx + 0.38, hy + 0.03 - open], [hx + 0.37, hy + 0.065], [hx + 0.16, hy + 0.08]], { round: 0.02 }), { color: [c.warm, tint(c.warm, { l: 0.05 })], rough: 0.25, seed: "beak" });
  v.wash(all, { color: c.body, variation: 0.9, mottle: 0.7, patches: 0.4, pooling: 0.5, rough: 0.3, wobble: 0.014, seed: "b" });
  rub(v, blob([[hx - 0.12, hy - 0.08], [hx + 0.02, hy], [0, 0.6], [-0.28, 0.6]]), all, c.chalk, 0.06, 1.3, "ch");
  v.stroke(curve([[0.06, 0.3 - rise * 0.5], [0.05, 0.38 - rise * 0.25], [0.1, 0.55]]), { color: c.shade, width: 0.05, tooth: 0.9, pressure: 0.6, seed: "sh" });
  line(v, all, c.line, w, "l"); v.stroke(curve([[hx + 0.17, hy + 0.02], [hx + 0.28, hy + 0.045], [hx + 0.37, hy + 0.05]]), { color: c.line, width: w * 0.7, tooth: 0.4, seed: "bill" });
  v.dabs([[hx + 0.075, hy - 0.03]], { color: c.line, size: 0.058, seed: "eye" });
};

/** A moth towing the moon on a thread. Origin: the moon. Reaches about 1 ahead. */
export const moonTow: Painter = (s, x, y, u, t, c, dir = 1) => {
  const v = unit(s, { x, y: y + u * 0.03 * wave(t, 0.3), sx: u * dir, sy: u, seed: "moon" }), w = 0.02, moon = ellipse(0, 0, 0.27, 0.26, 0.2), mx = 0.86, my = -0.3 + 0.05 * wave(t, 0.9), beat = wave(t, 2.6);
  v.hatch(ellipse(0, 0, 0.46, 0.44), { color: c.chalk, without: moon, width: 0.045, spacing: 0.075, angle: 0.5, tooth: 0.98, pressure: 0.34, jitter: 1, fade: 0.8, opacity: 0.6, seed: "halo" });
  v.wash(moon, { color: ["#f0c987", "#fbe6b8", "#fff3d8"], variation: 1, mottle: 0.9, patches: 0.6, pooling: 0.6, blooms: 3, rough: 0.35, wobble: 0.012, seed: "m" });
  rub(v, blob([[-0.18, -0.12], [0.1, -0.2], [0.2, 0], [-0.05, 0.1]]), moon, "#fffaf0", 0.05, 0.6, "mc"); line(v, moon, c.line, w * 0.9, "ml");
  v.stroke(curve([[0.24, -0.09], [0.5, -0.08 + 0.05 * wave(t, 0.5)], [mx - 0.05, my + 0.02]]), { color: c.chalk, width: w * 0.65, tooth: 0.8, pressure: 0.75, seed: "thread" });
  // Two wings opening from one shoulder, one leaning back and one forward, like a dropped book.
  const wing = (lean: number, size: number): Shape => { const p = (along: number, across: number): Point => { const q = lean, X = Math.sin(q) * along + Math.cos(q) * across, Y = -Math.cos(q) * along + Math.sin(q) * across; return [mx + X * size, my + Y * size]; }; return blob([p(0, 0), p(0.13, -0.09), p(0.29, -0.13), p(0.34, -0.03), p(0.25, 0.07), p(0.1, 0.05)]); }, lift = 0.5 + 0.5 * beat;
  const far = wing(0.25 + 0.75 * (1 - lift), 0.85), near = wing(-0.35 - 0.95 * (1 - lift), 1), body = limb([[mx - 0.1, my + 0.05], [mx, my + 0.01], [mx + 0.09, my - 0.025]], [0.03, 0.06, 0.045], { cap: 1 }), spot = place({ closed: true, pts: near.pts }, {}).pts.reduce((q, r) => [q[0] + r[0] / near.pts.length, q[1] + r[1] / near.pts.length] as [number, number], [0, 0] as [number, number]);
  v.wash(far, { color: [c.shade], dry: 0.3, seed: "w1" }); line(v, far, c.line, w * 0.8, "w1l");
  v.wash(body, { color: c.body, seed: "mb" }); v.wash(near, { color: c.body, rough: 0.3, mottle: 0.7, seed: "w2" }); v.dabs([spot], { color: c.warm, size: 0.05, seed: "spot" });
  line(v, [near, body], c.line, w * 0.9, "w2l"); v.stroke(curve([[mx + 0.09, my - 0.03], [mx + 0.15, my - 0.09], [mx + 0.2, my - 0.08]]), { color: c.line, width: w * 0.5, tooth: 0.5, seed: "feel" });
};

/** A snail with a garden on its back, going somewhere slowly. Origin: under the foot. */
export const snail: Painter = (s, x, y, u, t, c, dir = 1) => {
  const g = 0.03 * wave(t, 0.8), v = unit(s, { x, y, sx: u * dir, sy: u, seed: "snail" }), w = 0.022;
  const foot = limb([[-0.56 - g, 0], [-0.2, -0.05], [0.25, -0.05], [0.42 + g, -0.14], [0.5 + g, -0.32]], [0.03, 0.12, 0.13, 0.13, 0.12], { cap: 1 }), shell = blob([[-0.3, -0.08], [-0.36, -0.3], [-0.2, -0.52], [0.05, -0.54], [0.22, -0.36], [0.22, -0.12], [0, -0.06]]);
  const stems = [[-0.2, -0.5, -0.27, 0.2], [-0.07, -0.54, -0.05, 0.3], [0.05, -0.53, 0.1, 0.23], [0.13, -0.45, 0.2, 0.16]].map(([X, Y, l, h], i) => ({ base: [X!, Y!] as const, tip: [X! + (l! - X!) * 0.6 + 0.02 * wave(t, 0.4, i * 0.2), Y! - h!] as const }));
  v.stroke(stems.map(({ base, tip }) => curve([[...base], [(base[0] + tip[0]) / 2 + 0.015, (base[1] + tip[1]) / 2], [...tip]])), { color: "#55692d", width: w * 1.1, tooth: 0.75, pressure: 0.85, seed: "stem" });
  v.wash(foot, { color: c.body, variation: 0.9, mottle: 0.6, pooling: 0.5, rough: 0.3, seed: "b" }); line(v, foot, c.line, w * 0.9, "bl");
  v.wash(shell, { color: [c.shade, ...c.body], variation: 1, mottle: 0.9, patches: 0.6, pooling: 0.6, blooms: 2, rough: 0.35, wobble: 0.012, seed: "s" });
  rub(v, blob([[-0.25, -0.4], [0, -0.5], [0.12, -0.3], [-0.1, -0.2]]), shell, c.chalk, 0.05, 0.4, "sc"); line(v, shell, c.line, w, "sl");
  v.stroke(curve([[0.2, -0.13], [-0.08, -0.12], [-0.25, -0.28], [-0.1, -0.44], [0.07, -0.36], [0.02, -0.24], [-0.09, -0.28]]), { color: c.line, width: w, tooth: 0.6, pressure: 0.85, taper: 0.8, seed: "spiral" });
  v.dabs(stems.map((q) => q.tip), { color: [c.warm, tint(c.warm, { l: 0.08 })], size: [0.06, 0.1], tooth: 0.35, seed: "bloom" });
  v.stroke([curve([[0.49 + g, -0.36], [0.52 + g, -0.46], [0.57 + g, -0.52]]), curve([[0.46 + g, -0.36], [0.45 + g, -0.46], [0.47 + g, -0.54]])], { color: c.line, width: w * 0.8, tooth: 0.4, seed: "horn" }); v.dabs([[0.58 + g, -0.53], [0.47 + g, -0.55]], { color: c.line, size: 0.038, seed: "eyes" });
};

/** Little pale fish in a loose shoal. Origin: the middle. */
export const shoal: Painter = (s, x, y, u, t, c, dir = 1) => {
  const at = [[0, 0], [-0.32, 0.12], [-0.26, -0.15], [-0.62, 0], [0.22, 0.17]];
  at.forEach(([X, Y], i) => { const v = unit(s, { x: x + dir * u * (X! + 0.03 * wave(t, 0.5, i * 0.3)), y: y + u * (Y! + 0.03 * wave(t, 0.4, i * 0.37)), sx: u * dir * 0.24, sy: u * 0.24, seed: "fish" + i }), k = 0.16 * wave(t, 1.6, i * 0.21), f = blob([[0.5, 0], [0.2, -0.2], [-0.2, -0.13], [-0.42, k * 0.5], [-0.72, -0.2 + k, 1], [-0.68, 0.18 + k, 1], [-0.42, 0.04 + k * 0.5], [-0.2, 0.15], [0.2, 0.18]]);
    v.wash(f, { color: i % 2 ? [c.warm, tint(c.warm, { l: 0.07 })] : c.body, rough: 0.3, mottle: 0.6, seed: "b" }); line(v, f, c.line, 0.07, "l"); v.dabs([[0.27, -0.03]], { color: c.line, size: 0.09, seed: "e" }); });
};

/** Seeds on the wind. Origin: the middle. */
export const seeds: Painter = (s, x, y, u, t, c, dir = 1) => {
  for (let i = 0; i < 4; i++) { const X = x + dir * u * (((i * 0.37 + 0.1) % 1) - 0.5) * 1.5, Y = y + u * (0.3 * Math.sin(i * 2.4) + 0.05 * wave(t, 0.3, i * 0.3)), v = unit(s, { x: X, y: Y, scale: u * 0.2, rotate: 0.3 * wave(t, 0.25, i * 0.23), seed: "seed" + i });
    v.stroke([-0.9, -0.5, -0.1, 0.3, 0.7].map((a) => curve([[0, 0], [Math.sin(a) * 0.25, -Math.cos(a) * 0.3], [Math.sin(a) * 0.5, -Math.cos(a) * 0.52]])).concat(curve([[0, 0], [0.02, 0.3], [0, 0.5]])), { color: c.chalk, width: 0.06, tooth: 0.8, pressure: 0.8, seed: "p" }); v.dabs([[0, 0.52]], { color: c.line, size: 0.12, seed: "d" }); }
};

/** Chalk stars that come and go. Origin: the middle. */
export const stars: Painter = (s, x, y, u, t, c) => {
  for (let i = 0; i < 7; i++) { const k = 0.5 + 0.5 * wave(t, 0.35, i * 0.29), X = x + u * (((i * 0.618) % 1) - 0.5) * 1.9, Y = y + u * (((i * 0.381 + 0.2) % 1) - 0.5) * 0.9, r = u * (0.028 + 0.034 * k) * (i % 3 ? 1 : 1.5); if (k < 0.2) continue; s.stroke([curve([[X - r, Y], [X, Y + r * 0.1], [X + r, Y]]), curve([[X, Y - r * 1.2], [X - r * 0.1, Y], [X, Y + r * 1.2]])], { color: c.chalk, width: Math.max(1.2, u * 0.014), tooth: 0.75, pressure: 0.85, wobble: r * 0.1, seed: "star" + i }); }
};
