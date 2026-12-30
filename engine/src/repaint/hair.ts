// Hair as locks and strands: long tapered strokes that run the way the hair does, in its own lights and darks.
import { clamp, lerp, makeRng, smoothstep } from "../math.ts";
import { blur, grain, soften } from "./see.ts";
import type { Seed } from "../types.ts";
import type { Picture } from "./see.ts";

type Pt = [number, number];
/** wide: full width at its middle, in pixels of the picture. */
export interface Strand { pts: Pt[]; L: number; a: number; b: number; wide: number }

/**
 * Strands over a head of hair: first locks that cover it, then thin hairs where the picture is lighter or darker than the lock it lies in.
 * hair: 0 to 1 at each pixel. size: about how tall a face is, in pixels; the strands are cut to it.
 */
export function strands(p: Picture, hair: Float32Array, size: number, seed: Seed): Strand[] {
  const { w, h } = p, at = (x: number, y: number) => clamp(Math.floor(y), 0, h - 1) * w + clamp(Math.floor(x), 0, w - 1), on = Float32Array.from(hair, (v) => (v > 0.5 ? 1 : 0)), R = Math.max(3, Math.round(size * 0.09)), rng = makeRng(seed + "hair");
  // Its light and dark, drawn a little further apart than the camera saw them.
  const rim = blur(on, w, h, Math.max(1, Math.round(size * 0.02))), own = rim.map((v, i) => on[i]! * (0.02 + smoothstep(0.7, 1, v))),
    near = blur(own, w, h, R), mean = (c: Float32Array) => blur(c.map((v, i) => v * own[i]!), w, h, R).map((v, i) => v / Math.max(1e-4, near[i]!)), local = mean(p.L), A = mean(p.a), B = mean(p.b), sharp = blur(p.L, w, h, 1), sure = rim.map((v) => smoothstep(0.55, 0.95, v)),
    // At its edge the hair is mixed with what is behind it, and takes its colour from further in.
    a = blur(p.a, w, h, 2).map((v, i) => lerp(A[i]!, v, sure[i]!)), b = blur(p.b, w, h, 2).map((v, i) => lerp(B[i]!, v, sure[i]!)), tone = sharp.map((v, i) => clamp(local[i]! + 1.45 * (v - local[i]!) * (0.15 + 0.85 * sure[i]!), 0.03, 0.97));
  const way = grain({ ...soften(p, 1), L: tone.map((v, i) => local[i]! + (v - local[i]!) * on[i]!) }, Math.max(2, Math.round(size * 0.022))), broad = blur(tone, w, h, Math.max(1, Math.round(size * 0.012))), laid = local.slice(), out: Strand[] = [];
  const pass = (wide: number, long: readonly [number, number], see: Float32Array, tol: number, need: number, past: number) => {
    const cell = Math.max(1.2, wide * 0.8), cols = Math.ceil(w / cell) + 1, rows = Math.ceil(h / cell) + 1, taken = new Uint8Array(cols * rows), key = (x: number, y: number) => clamp(Math.floor(y / cell), 0, rows - 1) * cols + clamp(Math.floor(x / cell), 0, cols - 1), seeds: Pt[] = [], step = Math.max(1, wide * 0.5);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const X = (x + rng.range(0.1, 0.9)) * cell, Y = (y + rng.range(0.1, 0.9)) * cell; if (X < w && Y < h && hair[at(X, Y)]! > 0.5) seeds.push([X, Y]); }
    for (let i = seeds.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [seeds[i], seeds[j]] = [seeds[j]!, seeds[i]!]; }
    for (const [x, y] of seeds) {
      const i = at(x, y); if (taken[key(x, y)] || Math.abs(see[i]! - laid[i]!) < need) continue; const L = see[i]!, reach = size * rng.range(long[0], long[1]) * 0.5;
      const half = (sign: number) => {
        const pts: Pt[] = []; let X = x, Y = y, dx = 0, dy = 0, over = 0;
        for (let d = 0; d < reach; d += step) {
          const q = way.angle[at(X, Y)]!; let nx = Math.cos(q), ny = Math.sin(q); if (!pts.length) { nx *= sign; ny *= sign; } else { if (nx * dx + ny * dy < 0) { nx = -nx; ny = -ny; } nx = nx * 0.45 + dx * 0.55; ny = ny * 0.45 + dy * 0.55; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; }
          X += nx * step; Y += ny * step; dx = nx; dy = ny; if (X < 0 || Y < 0 || X >= w || Y >= h) break; const j = at(X, Y);
          // The ends of a few hairs stand out from the head.
          if (hair[j]! < 0.4) { over += step; if (over > past) break; } else if (Math.abs(see[j]! - L) > tol) break; pts.push([X, Y]);
        }
        return pts;
      };
      const pts = [...half(-1).reverse(), [x, y] as Pt, ...half(1)]; if (pts.length < 4) continue; let own = 0; for (const q of pts) if (!taken[key(q[0], q[1])]) own++; if (own < pts.length * 0.5) continue;
      for (const q of pts) taken[key(q[0], q[1])] = 1; const mid = at(...pts[pts.length >> 1]!); out.push({ pts, L, a: a[i]!, b: b[i]!, wide: wide * rng.range(0.7, 1.25) }); if (need === 0) for (const q of pts) laid[at(q[0], q[1])] = L; else laid[mid] = L;
    }
    if (need === 0) { const s = blur(laid, w, h, Math.max(1, Math.round(wide * 0.5))); laid.set(s); }
  };
  pass(Math.max(2, size * 0.034), [0.35, 0.8], broad, 0.11, 0, 0); pass(Math.max(1.1, size * 0.013), [0.25, 0.7], tone, 0.13, 0.035, size * 0.02);
  return out;
}
