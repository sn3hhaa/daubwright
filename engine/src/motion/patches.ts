import { makeRng } from "../math.ts";
import { clamp } from "./time.ts";
import type { Seed } from "../types.ts";

/** Soft brush-sized patches from 0 to 1: which paint gives way first. */
export function patches(seed: Seed, size: number): (x: number, y: number) => number {
  const rng = makeRng(seed + "/patches"), n = 64, grid = Float32Array.from({ length: n * n }, () => rng());
  const at = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), s = (v: number) => v * v * (3 - 2 * v), fx = s(x - i), fy = s(y - j), g = (a: number, b: number) => grid[(((b % n) + n) % n) * n + (((a % n) + n) % n)]!; return (g(i, j) * (1 - fx) + g(i + 1, j) * fx) * (1 - fy) + (g(i, j + 1) * (1 - fx) + g(i + 1, j + 1) * fx) * fy; };
  return (x, y) => clamp((at(x / size, y / (size * 0.5)) * 0.62 + at(x / (size * 0.3) + 9, y / (size * 0.12) + 5) * 0.28 + at(x / 3 + 3, y / 2) * 0.1 - 0.2) / 0.6);
}
