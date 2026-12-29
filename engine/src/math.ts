export const TAU = Math.PI * 2;
export const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const smoothstep = (a: number, b: number, v: number): number => { const t = clamp((v - a) / (b - a || 1e-9)); return t * t * (3 - 2 * t); };

export function hashSeed(value: string | number): number {
  const s = String(value);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13;
  return h >>> 0;
}

export interface Rng { (): number; range(lo: number, hi: number): number; pick<T>(list: readonly T[]): T; sign(): 1 | -1 }

export function makeRng(seed: string | number): Rng {
  let a = hashSeed(seed);
  const next = (() => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }) as Rng;
  next.range = (lo, hi) => lo + (hi - lo) * next();
  next.pick = (list) => list[Math.floor(next() * list.length)]!;
  next.sign = () => (next() < 0.5 ? -1 : 1);
  return next;
}

/** Smooth noise along a line, -1 to 1, one knot per unit of t. With a period it joins up after that many units. */
export function lineNoise(seed: string | number, period = 0): (t: number) => number {
  const h = hashSeed(seed);
  const at = (n: number) => { const i = period ? ((n % period) + period) % period : n; let v = Math.imul(i ^ h, 0x27d4eb2d); v ^= v >>> 15; v = Math.imul(v, 0x85ebca6b); v ^= v >>> 13; v = Math.imul(v, 0xc2b2ae35); return ((v ^ (v >>> 16)) >>> 0) / 2147483648 - 1; };
  return (t) => {
    const i = Math.floor(t), f = t - i, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    return clamp(b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))), -1, 1);
  };
}
