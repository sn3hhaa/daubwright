// Where things went between two frames: patches matched from coarse to fine, then spread over every pixel.
import { blur } from "./see.ts";

export interface Flow { readonly w: number; readonly h: number; readonly u: Float32Array; readonly v: Float32Array; /** How badly the picture fits after moving, 0 good. */ readonly miss: Float32Array }

const half = (p: Float32Array, w: number, h: number): [Float32Array, number, number] => {
  const W = w >> 1, H = h >> 1, out = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = 2 * y * w + 2 * x; out[y * W + x] = (p[i]! + p[i + 1]! + p[i + w]! + p[i + w + 1]!) / 4; }
  return [out, W, H];
};
export function sample(p: Float32Array, w: number, h: number, x: number, y: number): number {
  x = x < 0 ? 0 : x > w - 1.001 ? w - 1.001 : x; y = y < 0 ? 0 : y > h - 1.001 ? h - 1.001 : y;
  const X = x | 0, Y = y | 0, fx = x - X, fy = y - Y, i = Y * w + X;
  return (p[i]! * (1 - fx) + p[i + 1]! * fx) * (1 - fy) + (p[i + w]! * (1 - fx) + p[i + w + 1]! * fx) * fy;
}

/** Movement from before to after, in pixels: what was at (x, y) is now at (x + u, y + v). */
export function follow(before: Float32Array, after: Float32Array, w: number, h: number): Flow {
  const A: [Float32Array, number, number][] = [[before, w, h]], B: [Float32Array, number, number][] = [[after, w, h]];
  while (A.at(-1)![1] > 40 && A.at(-1)![2] > 40 && A.length < 6) { A.push(half(...A.at(-1)!)); B.push(half(...B.at(-1)!)); }
  let u = new Float32Array(1), v = new Float32Array(1), pw = 0, ph = 0;
  const P = 8, S = 4;
  // The last halving is not worth its time: strokes are wider than what it would add.
  const finest = A.length > 2 ? 1 : 0;
  for (let level = A.length - 1; level >= finest; level--) {
    const [a, W, H] = A[level]!, b = B[level]![0], n = W * H, su = new Float32Array(n), sv = new Float32Array(n), sw = new Float32Array(n);
    let U = new Float32Array(n), V = new Float32Array(n);
    if (pw) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { U[y * W + x] = 2 * sample(u, pw, ph, x / 2 - 0.25, y / 2 - 0.25); V[y * W + x] = 2 * sample(v, pw, ph, x / 2 - 0.25, y / 2 - 0.25); }
    for (let py = 0; py <= H - P; py += S) for (let px = 0; px <= W - P; px += S) {
      let xx = 1e-4, xy = 0, yy = 1e-4;
      const gx: number[] = [], gy: number[] = [];
      for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) { const X = px + x, Y = py + y, i = Y * W + X, dx = (a[i + (X < W - 1 ? 1 : 0)]! - a[i - (X ? 1 : 0)]!) / 2, dy = (a[i + (Y < H - 1 ? W : 0)]! - a[i - (Y ? W : 0)]!) / 2; gx.push(dx); gy.push(dy); xx += dx * dx; xy += dx * dy; yy += dy * dy; }
      const c = (py + 4) * W + px + 4, u0 = U[c]!, v0 = V[c]!, det = xx * yy - xy * xy;
      const cost = (du: number, dv: number, out?: number[]) => { let mean = 0; const e: number[] = out ?? []; e.length = 0; for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) { const d = sample(b, W, H, px + x + du, py + y + dv) - a[(py + y) * W + px + x]!; e.push(d); mean += d; } mean /= P * P; let s = 0; for (let k = 0; k < e.length; k++) { e[k]! -= mean; s += e[k]! * e[k]!; } return s + mean * mean * 6; };
      // A neighbour or a standstill may explain this patch better than what came from the coarser look.
      let du = u0, dv = v0, best = cost(du, dv);
      for (const [cu, cv] of [[0, 0], px >= S ? [su[c - S]! / (sw[c - S]! || 1), sv[c - S]! / (sw[c - S]! || 1)] : null, py >= S ? [su[c - S * W]! / (sw[c - S * W]! || 1), sv[c - S * W]! / (sw[c - S * W]! || 1)] : null].filter(Boolean) as [number, number][]) { const q = cost(cu, cv); if (q < best * 0.9) { best = q; du = cu; dv = cv; } }
      const e: number[] = [], bu = du, bv = dv;
      for (let it = 0; it < 6; it++) {
        cost(du, dv, e);
        let ex = 0, ey = 0;
        for (let k = 0; k < e.length; k++) { ex += gx[k]! * e[k]!; ey += gy[k]! * e[k]!; }
        const mu = (yy * ex - xy * ey) / det, mv = (xx * ey - xy * ex) / det;
        du -= mu; dv -= mv;
        if (mu * mu + mv * mv < 0.0025) break;
      }
      const q = Math.hypot(du - bu, dv - bv) > P ? 1e9 : cost(du, dv);
      if (q > best) { du = bu; dv = bv; } else best = q;
      for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) { const i = (py + y) * W + px + x, d = Math.abs(sample(b, W, H, px + x + du, py + y + dv) - a[i]!), k = 1 / (0.004 + d * d * 20 + best * 0.05); su[i]! += du * k; sv[i]! += dv * k; sw[i]! += k; }
    }
    for (let i = 0; i < n; i++) if (sw[i]) { U[i] = su[i]! / sw[i]!; V[i] = sv[i]! / sw[i]!; }
    U = blur(U, W, H, 1) as typeof U; V = blur(V, W, H, 1) as typeof V;
    u = U; v = V; pw = W; ph = H;
  }
  if (finest) { const U = new Float32Array(w * h), V = new Float32Array(w * h); for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { U[i] = 2 * sample(u, pw, ph, x / 2 - 0.25, y / 2 - 0.25); V[i] = 2 * sample(v, pw, ph, x / 2 - 0.25, y / 2 - 0.25); } u = U; v = V; }
  const miss = new Float32Array(w * h);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) miss[i] = Math.abs(sample(after, w, h, x + u[i]!, y + v[i]!) - before[i]!);
  return { w, h, u, v, miss: blur(miss, w, h, 2) };
}
