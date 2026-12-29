// Four repeating textures every mark is made from, built once from fixed seeds and packed as RGBA:
// r paper tooth, g broad cloud, b edge grit, a brush bristles (long in x, fine in y). Each is spread evenly over 0 to 1.
import { makeRng } from "./math.ts";

export const TILE = 512;
const MASK = TILE - 1, N = TILE * TILE;

function white(seed: string): Float32Array { const r = makeRng(seed), out = new Float32Array(N); for (let i = 0; i < N; i++) out[i] = r(); return out; }

function gauss(src: Float32Array, sx: number, sy: number): Float32Array {
  const pass = (from: Float32Array, sigma: number, across: boolean) => {
    if (sigma <= 0) return from;
    if (sigma > 8) {
      // Three running averages stand in for a wide bell curve at a cost that does not grow with its width.
      const r = Math.round((Math.sqrt(4 * sigma * sigma + 1) - 1) / 2), step = across ? 1 : TILE, line = across ? TILE : 1;
      let a = from;
      for (let go = 0; go < 3; go++) {
        const b = new Float32Array(N);
        for (let l = 0; l < TILE; l++) { const o = l * line; let sum = 0; for (let i = -r; i <= r; i++) sum += a[o + (i & MASK) * step]!; for (let x = 0; x < TILE; x++) { b[o + x * step] = sum / (2 * r + 1); sum += a[o + ((x + r + 1) & MASK) * step]! - a[o + ((x - r) & MASK) * step]!; } }
        a = b;
      }
      return a;
    }
    const r = Math.min(255, Math.ceil(sigma * 2.6)), k: number[] = [], out = new Float32Array(N);
    let sum = 0;
    for (let i = -r; i <= r; i++) { const v = Math.exp((-i * i) / (2 * sigma * sigma)); k.push(v); sum += v; }
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
      let v = 0;
      if (across) { const o = y * TILE; for (let i = -r; i <= r; i++) v += from[o + ((x + i) & MASK)]! * k[i + r]!; }
      else for (let i = -r; i <= r; i++) v += from[((y + i) & MASK) * TILE + x]! * k[i + r]!;
      out[y * TILE + x] = v / sum;
    }
    return out;
  };
  return pass(pass(src, sx, true), sy, false);
}
function normal(src: Float32Array): Float32Array {
  let m = 0, v = 0;
  for (const x of src) m += x;
  m /= N;
  for (const x of src) v += (x - m) ** 2;
  const d = Math.sqrt(v / N) || 1;
  return src.map((x) => (x - m) / d);
}
function blend(...parts: [Float32Array, number][]): Float32Array {
  const out = new Float32Array(N);
  for (const [t, k] of parts) for (let i = 0; i < N; i++) out[i]! += t[i]! * k;
  return out;
}
/** Spread values evenly over 0 to 1, so a threshold of 0.3 always covers 30 % of the paper. */
function level(src: Float32Array): Float32Array {
  const n = normal(src), bins = 8192, count = new Float64Array(bins + 1), out = new Float32Array(N), at = (v: number) => Math.min(bins - 1e-3, Math.max(0, (v / 8 + 0.5) * bins));
  for (const v of n) count[Math.floor(at(v)) + 1]! += 1 / N;
  for (let i = 1; i <= bins; i++) count[i]! += count[i - 1]!;
  for (let i = 0; i < N; i++) { const p = at(n[i]!), k = Math.floor(p); out[i] = count[k]! + (count[k + 1]! - count[k]!) * (p - k); }
  return out;
}
/** Smooth periodic noise at a feature size in texels, made small and enlarged so wide blurs stay cheap. */
function lumps(seed: string, cells: number): Float32Array {
  const r = makeRng(seed), g = new Float32Array(cells * cells).map(() => r()), out = new Float32Array(N), f = cells / TILE;
  const w = (t: number) => [(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t * t + 4) / 6, (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, t ** 3 / 6];
  for (let y = 0; y < TILE; y++) {
    const gy = y * f, y0 = Math.floor(gy), wy = w(gy - y0);
    for (let x = 0; x < TILE; x++) {
      const gx = x * f, x0 = Math.floor(gx), wx = w(gx - x0);
      let v = 0;
      for (let j = 0; j < 4; j++) { const row = ((y0 + j - 1 + cells) % cells) * cells; for (let i = 0; i < 4; i++) v += g[row + ((x0 + i - 1 + cells) % cells)]! * wx[i]! * wy[j]!; }
      out[y * TILE + x] = v;
    }
  }
  return normal(out);
}
function octaves(seed: string, cells: number, count: number, gain: number): Float32Array {
  return blend(...Array.from({ length: count }, (_, o): [Float32Array, number] => [lumps(seed + o, Math.min(TILE / 2, cells << o)), gain ** o]));
}

let packed: Float32Array | undefined;
export function tiles(): Float32Array {
  if (packed) return packed;
  const grain = white("tooth"), fine = normal(gauss(grain, 0.72, 0.72)), broad = gauss(grain, 2, 2);
  const felt = normal(gauss(white("felt"), 5, 0.8)), weave = normal(gauss(white("weave"), 0.8, 5));
  const tooth = level(blend([normal(blend([fine, 1], [normal(broad), -0.6])), 1], [felt, 0.16], [weave, 0.16], [lumps("hollow", 52), 0.1]));
  const cloud = level(octaves("cloud", 4, 5, 0.46)), grit = level(octaves("grit", 24, 4, 0.62));
  const hair = white("hair"), bristle = level(blend([normal(gauss(hair, 46, 0.9)), 1], [normal(gauss(white("clump"), 70, 3.4)), 0.85], [normal(gauss(white("skip"), 9, 0.8)), 0.35]));
  packed = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) { packed[i * 4] = tooth[i]!; packed[i * 4 + 1] = cloud[i]!; packed[i * 4 + 2] = grit[i]!; packed[i * 4 + 3] = bristle[i]!; }
  return packed;
}
