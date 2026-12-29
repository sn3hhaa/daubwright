// How the camera moved between frames, and what the scene looks like where the hands are in the way.
import { follow } from "../repaint/follow.ts";
import type { Picture } from "./matte.ts";

/** x' = a x - b y + tx, y' = b x + a y + ty. */
export interface Move { a: number; b: number; tx: number; ty: number }
export const still: Move = { a: 1, b: 0, tx: 0, ty: 0 };
export const apply = (m: Move, x: number, y: number): [number, number] => [m.a * x - m.b * y + m.tx, m.b * x + m.a * y + m.ty];
/** First p, then q. */
export const chain = (p: Move, q: Move): Move => { const [tx, ty] = apply(q, p.tx, p.ty); return { a: q.a * p.a - q.b * p.b, b: q.b * p.a + q.a * p.b, tx, ty }; };
export const undo = (m: Move): Move => { const d = m.a * m.a + m.b * m.b, a = m.a / d, b = -m.b / d; return { a, b, tx: -(a * m.tx - b * m.ty), ty: -(b * m.tx + a * m.ty) }; };

export interface Thumb { w: number; h: number; k: number; light: Float32Array }
/** A small grey copy, enough to see the camera move. k turns its px into the picture's. */
export function thumb(p: Picture, long = 192): Thumb {
  const k = Math.max(p.width, p.height) / long, w = Math.round(p.width / k), h = Math.round(p.height / k), light = new Float32Array(w * h), n = 3;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) { const j = (Math.min(p.height - 1, Math.floor((y + (v + 0.5) / n) * k)) * p.width + Math.min(p.width - 1, Math.floor((x + (u + 0.5) / n) * k))) * 4; s += 0.3 * p.data[j]! + 0.59 * p.data[j + 1]! + 0.11 * p.data[j + 2]!; } light[y * w + x] = s / (n * n * 255); }
  return { w, h, k, light };
}

/** The camera's own move from one frame to the next. skip is true where hands and sleeves are. */
export function cameraMove(from: Thumb, to: Thumb, skip: (x: number, y: number) => boolean): Move {
  const { w, h, k } = from, f = follow(from.light, to.light, w, h), pts: [number, number, number, number, number][] = [];
  for (let y = 4; y < h - 4; y += 4) for (let x = 4; x < w - 4; x += 4) {
    if (skip(x * k, y * k)) continue;
    const i = y * w + x, gx = from.light[i + 2]! - from.light[i - 2]!, gy = from.light[i + 2 * w]! - from.light[i - 2 * w]!, g = Math.hypot(gx, gy);
    if (g > 0.03) pts.push([x - w / 2, y - h / 2, f.u[i]!, f.v[i]!, Math.min(g, 0.25) / (0.01 + f.miss[i]!)]);
  }
  if (pts.length < 12) return still;
  let a = 0, b = 0, tx = 0, ty = 0, scale = 4;
  for (let round = 0; round < 12; round++) {
    let s = 0, sx = 0, sy = 0, su = 0, sv = 0;
    const weigh = pts.map(([x, y, u, v, q]) => { const r = Math.hypot(a * x - b * y + tx - u, b * x + a * y + ty - v), k = round ? q / (1 + (r / scale) ** 2) : q; s += k; sx += k * x; sy += k * y; su += k * u; sv += k * v; return k; });
    sx /= s; sy /= s; su /= s; sv /= s;
    let rr = 1e-6, p = 0, q = 0;
    pts.forEach(([x, y, u, v], i) => { const k = weigh[i]!, X = x - sx, Y = y - sy, U = u - su, V = v - sv; rr += k * (X * X + Y * Y); p += k * (X * U + Y * V); q += k * (X * V - Y * U); });
    a = p / rr; b = q / rr; tx = su - a * sx + b * sy; ty = sv - b * sx - a * sy;
    scale = Math.max(0.25, scale * 0.6);
  }
  const A = 1 + a, cx = (w / 2) * k, cy = (h / 2) * k;
  // From motion about the middle of the thumb to motion of the picture's own px.
  return { a: A, b, tx: tx * k + cx - A * cx + b * cy, ty: ty * k + cy - b * cx - A * cy };
}

export interface Box { x: number; y: number; w: number; h: number }
/** Fill unknown px from known neighbours, near ones first. */
export function spread(rgb: Float32Array, known: Float32Array, w: number, h: number): Uint8ClampedArray {
  type Level = { w: number; h: number; c: Float32Array; k: Float32Array };
  const levels: Level[] = [{ w, h, c: rgb, k: known }];
  while (levels.at(-1)!.w > 2 && levels.at(-1)!.h > 2) {
    const a = levels.at(-1)!, W = (a.w + 1) >> 1, H = (a.h + 1) >> 1, c = new Float32Array(W * H * 3), k = new Float32Array(W * H);
    for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) { const i = y * a.w + x, j = (y >> 1) * W + (x >> 1), q = a.k[i]!; if (!q) continue; k[j]! += q; for (let z = 0; z < 3; z++) c[j * 3 + z]! += a.c[i * 3 + z]! * q; }
    for (let j = 0; j < k.length; j++) if (k[j]) { for (let z = 0; z < 3; z++) c[j * 3 + z]! /= k[j]!; k[j] = 1; }
    levels.push({ w: W, h: H, c, k });
  }
  for (let l = levels.length - 2; l >= 0; l--) {
    const a = levels[l]!, b = levels[l + 1]!, c = l ? a.c : a.c.slice();
    for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) {
      const i = y * a.w + x; if (a.k[i]) continue;
      const fx = Math.max(0, Math.min(b.w - 1, x / 2 - 0.25)), fy = Math.max(0, Math.min(b.h - 1, y / 2 - 0.25)), X = Math.min(b.w - 2, fx | 0), Y = Math.min(b.h - 2, fy | 0), u = fx - Math.max(0, X), v = fy - Math.max(0, Y), o = Math.max(0, Y) * b.w + Math.max(0, X), r = b.w > 1 ? 1 : 0, d = b.h > 1 ? b.w : 0;
      for (let z = 0; z < 3; z++) c[i * 3 + z] = (b.c[o * 3 + z]! * (1 - u) + b.c[(o + r) * 3 + z]! * u) * (1 - v) + (b.c[(o + d) * 3 + z]! * (1 - u) + b.c[(o + d + r) * 3 + z]! * u) * v;
    }
    a.c = c; if (l) a.k.fill(1);
  }
  const out = new Uint8ClampedArray(w * h * 4), c = levels[0]!.c;
  for (let i = 0; i < w * h; i++) { out[i * 4] = c[i * 3]!; out[i * 4 + 1] = c[i * 3 + 1]!; out[i * 4 + 2] = c[i * 3 + 2]!; out[i * 4 + 3] = 255; }
  return out;
}
