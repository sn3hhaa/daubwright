// Looking at a frame: plain arrays in, plain arrays out. Nothing here paints.
import { clamp } from "../math.ts";
import type { Pixels } from "../../../skills/daubwright/assets/engine/engine-api.d.ts";

/** A picture in OKLab, one value a pixel in each plane. */
export interface Picture { readonly w: number; readonly h: number; readonly L: Float32Array; readonly a: Float32Array; readonly b: Float32Array }
export type Recolour = (r: number, g: number, b: number, x: number, y: number) => readonly [number, number, number];
export interface Alpha { readonly width: number; readonly height: number; readonly alpha: Uint8Array | Uint8ClampedArray }

const LIN = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });

/** The part of a w x h frame that fills a box of the given proportions, centred. */
export function cover(w: number, h: number, ratio: number): { x: number; y: number; w: number; h: number } {
  const cw = Math.min(w, h * ratio), ch = Math.min(h, w / ratio);
  return { x: (w - cw) / 2, y: (h - ch) / 2, w: cw, h: ch };
}

/** Crop to fill and average down to w x h, in linear light. Pixels the mask rules out do not lend their colour. */
export function look(frame: Pixels, w: number, h: number, mask: Alpha | null, recolour?: Recolour): { picture: Picture; use: Float32Array } {
  const at = cover(frame.width, frame.height, w / h), sx = at.w / w, sy = at.h / h, n = w * h, d = frame.data;
  const L = new Float32Array(n), A = new Float32Array(n), B = new Float32Array(n), use = new Float32Array(n), taps = Math.max(1, Math.min(4, Math.round(Math.max(sx, sy))));
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    let r = 0, g = 0, b = 0, k = 0, seen = 0;
    for (let v = 0; v < taps; v++) for (let u = 0; u < taps; u++) {
      const px = Math.min(frame.width - 1, Math.floor(at.x + (x + (u + 0.5) / taps) * sx)), py = Math.min(frame.height - 1, Math.floor(at.y + (y + (v + 0.5) / taps) * sy)), o = (py * frame.width + px) * 4;
      const m = mask ? mask.alpha[Math.floor(((py + 0.5) / frame.height) * mask.height) * mask.width + Math.floor(((px + 0.5) / frame.width) * mask.width)]! / 255 : 1;
      seen += m; if (!m) continue;
      let R = d[o]!, G = d[o + 1]!, Q = d[o + 2]!;
      if (recolour) { const c = recolour(R, G, Q, (px + 0.5) / frame.width, (py + 0.5) / frame.height); R = clamp(Math.round(c[0]), 0, 255); G = clamp(Math.round(c[1]), 0, 255); Q = clamp(Math.round(c[2]), 0, 255); }
      r += LIN[R]! * m; g += LIN[G]! * m; b += LIN[Q]! * m; k += m;
    }
    use[i] = seen / (taps * taps);
    if (!k) continue;
    r /= k; g /= k; b /= k;
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    L[i] = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s; A[i] = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s; B[i] = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  }
  return { picture: { w, h, L, a: A, b: B }, use };
}

/** Two box passes, close to a Gaussian of the same reach. */
export function blur(src: Float32Array, w: number, h: number, r: number): Float32Array {
  if (r < 1) return src;
  r = Math.round(r);
  let from = src;
  const k = 1 / (2 * r + 1);
  for (let pass = 0; pass < 2; pass++) {
    const mid = new Float32Array(src.length), out = new Float32Array(src.length);
    for (let y = 0; y < h; y++) { const o = y * w; let s = 0; for (let x = -r; x <= r; x++) s += from[o + clamp(x, 0, w - 1)]!; for (let x = 0; x < w; x++) { mid[o + x] = s * k; s += from[o + Math.min(w - 1, x + r + 1)]! - from[o + Math.max(0, x - r)]!; } }
    const s = new Float32Array(w);
    for (let y = -r; y <= r; y++) { const o = clamp(y, 0, h - 1) * w; for (let x = 0; x < w; x++) s[x]! += mid[o + x]!; }
    for (let y = 0; y < h; y++) { const o = y * w, add = Math.min(h - 1, y + r + 1) * w, cut = Math.max(0, y - r) * w; for (let x = 0; x < w; x++) { out[o + x] = s[x]! * k; s[x]! += mid[add + x]! - mid[cut + x]!; } }
    from = out;
  }
  return from;
}
export const soften = (p: Picture, r: number): Picture => (r < 1 ? p : { w: p.w, h: p.h, L: blur(p.L, p.w, p.h, r), a: blur(p.a, p.w, p.h, r), b: blur(p.b, p.w, p.h, r) });

/** Edge-keeping smoothing: each pixel takes the mean of the calmest of four overlapping quarters around it. */
export function calm(p: Picture, r: number): Picture {
  const { w, h } = p, W = w + 1, sum = (v: (i: number) => number) => { const s = new Float64Array(W * (h + 1)); for (let y = 0; y < h; y++) { let row = 0; for (let x = 0; x < w; x++) { row += v(y * w + x); s[(y + 1) * W + x + 1] = s[y * W + x + 1]! + row; } } return s; };
  const sL = sum((i) => p.L[i]!), sa = sum((i) => p.a[i]!), sb = sum((i) => p.b[i]!), sq = sum((i) => p.L[i]! ** 2 + p.a[i]! ** 2 + p.b[i]! ** 2);
  const L = new Float32Array(w * h), a = new Float32Array(w * h), b = new Float32Array(w * h);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    let tw = 0, l = 0, A = 0, B = 0;
    for (let q = 0; q < 4; q++) {
      const x0 = Math.max(0, q & 1 ? x : x - r), x1 = Math.min(w, (q & 1 ? x + r : x) + 1), y0 = Math.max(0, q & 2 ? y : y - r), y1 = Math.min(h, (q & 2 ? y + r : y) + 1), n = (x1 - x0) * (y1 - y0);
      const box = (s: Float64Array) => (s[y1 * W + x1]! - s[y0 * W + x1]! - s[y1 * W + x0]! + s[y0 * W + x0]!) / n;
      const ml = box(sL), ma = box(sa), mb = box(sb), spread = Math.max(0, box(sq) - ml * ml - ma * ma - mb * mb), k = 1 / (1e-5 + spread) ** 2;
      tw += k; l += ml * k; A += ma * k; B += mb * k;
    }
    L[i] = l / tw; a[i] = A / tw; b[i] = B / tw;
  }
  return { w, h, L, a, b };
}

// The slant a right-handed painter falls into when nothing else decides, as the square of its normal.
const SLANT = -0.42, LEAN_XX = Math.sin(SLANT) ** 2, LEAN_XY = -Math.sin(SLANT) * Math.cos(SLANT), LEAN_YY = Math.cos(SLANT) ** 2;
/** Which way strokes run at each pixel (along edges), how sure that is, and how strong the edge. */
export interface Grain { angle: Float32Array; sure: Float32Array; edge: Float32Array; gx: Float32Array; gy: Float32Array }
/** lean pulls calm places toward one slant. */
export function grain(p: Picture, reach: number, lean = 0): Grain {
  const { w, h } = p, n = w * h, xx = new Float32Array(n), xy = new Float32Array(n), yy = new Float32Array(n), edge = new Float32Array(n), GX = new Float32Array(n), GY = new Float32Array(n);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    const l = x ? -1 : 0, r = x < w - 1 ? 1 : 0, u = y ? -w : 0, d = y < h - 1 ? w : 0; let XX = 0, XY = 0, YY = 0, best = 0;
    for (const [c, k] of [[p.L, 1], [p.a, 1.6], [p.b, 1.6]] as const) {
      const gx = (2 * (c[i + r]! - c[i + l]!) + c[i + r + u]! - c[i + l + u]! + c[i + r + d]! - c[i + l + d]!) * k, gy = (2 * (c[i + d]! - c[i + u]!) + c[i + d + l]! - c[i + u + l]! + c[i + d + r]! - c[i + u + r]!) * k, m = gx * gx + gy * gy;
      XX += gx * gx; XY += gx * gy; YY += gy * gy;
      if (m > best) { best = m; GX[i] = gx; GY[i] = gy; }
    }
    xx[i] = XX; xy[i] = XY; yy[i] = YY; edge[i] = Math.sqrt(XX + YY);
  }
  const X = blur(xx, w, h, reach), M = blur(xy, w, h, reach), Y = blur(yy, w, h, reach), angle = new Float32Array(n), sure = new Float32Array(n);
  // Weak spots borrow their direction from a wider look, so calm areas get long quiet strokes.
  const X2 = blur(X, w, h, reach * 5), M2 = blur(M, w, h, reach * 5), Y2 = blur(Y, w, h, reach * 5);
  for (let i = 0; i < n; i++) {
    let a = X[i]! + X2[i]! * 0.35, m = M[i]! + M2[i]! * 0.35, c = Y[i]! + Y2[i]! * 0.35;
    a += LEAN_XX * lean; m += LEAN_XY * lean; c += LEAN_YY * lean;
    angle[i] = 0.5 * Math.atan2(2 * m, a - c) + Math.PI / 2;
    sure[i] = Math.hypot(a - c, 2 * m) / (a + c + 1e-6);
  }
  return { angle, sure, edge, gx: GX, gy: GY };
}

/** A repeatable k-means over a sparse sample. start carries last frame's colours, so a hue keeps its number. */
export function mixColours(p: Picture, use: Float32Array, count: number, start: Float32Array | null, rounds = start ? 2 : 10): Float32Array {
  const step = Math.max(1, Math.floor(Math.sqrt((p.w * p.h) / 6000))), pts: number[] = [];
  for (let y = step >> 1; y < p.h; y += step) for (let x = step >> 1; x < p.w; x += step) if (use[y * p.w + x]! > 0.5) pts.push(y * p.w + x);
  const out = start ? start.slice() : new Float32Array(count * 3);
  if (!pts.length) return out;
  if (!start) {
    const far = new Float32Array(pts.length).fill(1e9); let pick = pts[pts.length >> 1]!;
    for (let k = 0; k < count; k++) {
      out.set([p.L[pick]!, p.a[pick]!, p.b[pick]!], k * 3);
      let best = -1;
      pts.forEach((i, j) => { const d = (p.L[i]! - out[k * 3]!) ** 2 + 2.5 * ((p.a[i]! - out[k * 3 + 1]!) ** 2 + (p.b[i]! - out[k * 3 + 2]!) ** 2); if (d < far[j]!) far[j] = d; if (far[j]! > best) { best = far[j]!; pick = i; } });
    }
  }
  for (let r = 0; r < rounds; r++) {
    const s = new Float64Array(count * 4);
    for (const i of pts) { const k = nearest(out, count, p.L[i]!, p.a[i]!, p.b[i]!) * 4; s[k]! += p.L[i]!; s[k + 1]! += p.a[i]!; s[k + 2]! += p.b[i]!; s[k + 3]! += 1; }
    const ease = start ? 0.35 : 1;
    for (let k = 0; k < count; k++) { const n = s[k * 4 + 3]!; if (n) for (let c = 0; c < 3; c++) out[k * 3 + c]! += (s[k * 4 + c]! / n - out[k * 3 + c]!) * ease; }
  }
  return out;
}
export function nearest(colours: Float32Array, count: number, L: number, a: number, b: number): number {
  let best = 0, d = 1e9;
  for (let k = 0; k < count; k++) { const q = (L - colours[k * 3]!) ** 2 + 2.5 * ((a - colours[k * 3 + 1]!) ** 2 + (b - colours[k * 3 + 2]!) ** 2); if (q < d) { d = q; best = k; } }
  return best;
}
/** Every cell inside a closed outline. */
export function fill(pts: readonly (readonly [number, number])[], w: number, h: number, each: (i: number) => void): void {
  for (let y = Math.max(0, Math.floor(Math.min(...pts.map((p) => p[1])))); y < Math.min(h, Math.max(...pts.map((p) => p[1]))); y++) {
    const at: number[] = []; pts.forEach(([x0, y0], k) => { const [x1, y1] = pts[(k + 1) % pts.length]!; if (y0 <= y + 0.5 !== y1 <= y + 0.5) at.push(x0 + ((y + 0.5 - y0) / (y1 - y0)) * (x1 - x0)); }); at.sort((a, b) => a - b);
    for (let k = 0; k + 1 < at.length; k += 2) for (let x = Math.max(0, Math.round(at[k]!)); x < Math.min(w, at[k + 1]!); x++) each(y * w + x);
  }
}
