import { bad } from "../errors.ts";
import { swellAt, type Swell } from "./frame.ts";
import { clamp, type Vec3 } from "./math.ts";

/** Heights on a regular grid centred on the origin, sampled the same way on the CPU and in the shaders. */
export class Terrain {
  readonly width: number; readonly depth: number; readonly nx: number; readonly nz: number; readonly heights: Float32Array;
  /** Slow waves through the ground, changed by the owner at any time. */
  swell: Swell[] = [];
  /** Set when heights change, until they are drawn. */
  dirty = true;
  /** Half way between the lowest and highest point, and the distance between them. */
  readonly middle: number; readonly tall: number;
  private readonly base: Float32Array;
  private readonly inside: ((x: number, z: number) => boolean) | undefined;
  constructor(size: readonly [number, number], height: (x: number, z: number) => number, cell: number, inside?: (x: number, z: number) => boolean) {
    this.inside = inside;
    [this.width, this.depth] = size;
    this.nx = Math.max(2, Math.round(this.width / cell) + 1); this.nz = Math.max(2, Math.round(this.depth / cell) + 1);
    this.heights = new Float32Array(this.nx * this.nz);
    for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) {
      const y = height((i / (this.nx - 1) - 0.5) * this.width, (j / (this.nz - 1) - 0.5) * this.depth);
      if (!Number.isFinite(y)) bad("ground: height(x, z) must return a finite number");
      this.heights[j * this.nx + i] = y;
    }
    this.base = this.heights.slice();
    let low = Infinity, high = -Infinity;
    for (const y of this.heights) { if (y < low) low = y; if (y > high) high = y; }
    this.middle = (low + high) / 2; this.tall = high - low;
  }
  at(x: number, z: number): number {
    const gx = clamp(x / this.width + 0.5) * (this.nx - 1), gz = clamp(z / this.depth + 0.5) * (this.nz - 1);
    const i = Math.min(this.nx - 2, Math.floor(gx)), j = Math.min(this.nz - 2, Math.floor(gz)), u = gx - i, v = gz - j, o = j * this.nx + i, h = this.heights;
    return (h[o] * (1 - u) + h[o + 1] * u) * (1 - v) + (h[o + this.nx] * (1 - u) + h[o + this.nx + 1] * u) * v + (this.swell.length ? swellAt(this.swell, x, z) : 0);
  }
  /** Push the ground up, or down with a negative amount, in metres. It never passes the limit. */
  raise(x: number, z: number, { radius = 3, amount = 0.1, limit = 4 }: { radius?: number; amount?: number; limit?: number } = {}): void {
    if (![x, z, radius, amount, limit].every(Number.isFinite) || radius <= 0) bad("raise: needs finite numbers and a radius above 0");
    this.each(x, z, radius, (o, d) => { const k = 1 - d * d; this.heights[o] = this.base[o]! + clamp(this.heights[o]! - this.base[o]! + amount * k * k, -limit, limit); });
  }
  /** Let raised ground sink back. rate is how fast: 0.5 halves it in about 1.4 seconds. */
  relax(dt: number, rate = 0.5): void {
    const keep = Math.exp(-rate * dt);
    for (let o = 0; o < this.heights.length; o++) { const over = this.heights[o]! - this.base[o]!; if (over) { this.heights[o] = Math.abs(over) < 1e-3 ? this.base[o]! : this.base[o]! + over * keep; this.dirty = true; } }
  }
  private each(x: number, z: number, radius: number, f: (o: number, d: number) => void): void {
    const cx = this.width / (this.nx - 1), cz = this.depth / (this.nz - 1), gx = (x + this.width / 2) / cx, gz = (z + this.depth / 2) / cz;
    for (let j = Math.max(0, Math.ceil(gz - radius / cz)); j <= Math.min(this.nz - 1, gz + radius / cz); j++) for (let i = Math.max(0, Math.ceil(gx - radius / cx)); i <= Math.min(this.nx - 1, gx + radius / cx); i++) { const d = Math.hypot((i - gx) * cx, (j - gz) * cz) / radius; if (d < 1) f(j * this.nx + i, d); }
    this.dirty = true;
  }
  normal(x: number, z: number): Vec3 {
    const e = this.width / (this.nx - 1), dx = (this.at(x + e, z) - this.at(x - e, z)) / (2 * e), dz = (this.at(x, z + e) - this.at(x, z - e)) / (2 * e), l = Math.hypot(dx, 1, dz);
    return [-dx / l, 1 / l, -dz / l];
  }
  /** The same at a grid point, from the heights alone. */
  slope(i: number, j: number): Vec3 {
    const h = this.heights, n = this.nx, a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), c = Math.max(0, j - 1), d = Math.min(this.nz - 1, j + 1), dx = (h[j * n + b]! - h[j * n + a]!) / ((b - a) * this.width / (n - 1)), dz = (h[d * n + i]! - h[c * n + i]!) / ((d - c) * this.depth / (this.nz - 1)), l = Math.hypot(dx, 1, dz);
    return [-dx / l, 1 / l, -dz / l];
  }
  contains(x: number, z: number): boolean { return Math.abs(x) <= this.width / 2 && Math.abs(z) <= this.depth / 2 && (!this.inside || this.inside(x, z)); }
  /** First point where a ray comes down on the ground, or null. From below it passes through. */
  hit(from: Vec3, dir: Vec3, far: number): Vec3 | null {
    let last = 0, over = false;
    for (let t = 0; t < far; ) {
      const x = from[0] + dir[0] * t, y = from[1] + dir[1] * t, z = from[2] + dir[2] * t;
      const above = y > this.at(x, z);
      if (over && !above && this.contains(x, z)) {
        let a = last, b = t;
        for (let k = 0; k < 24; k++) { const m = (a + b) / 2; if (from[1] + dir[1] * m <= this.at(from[0] + dir[0] * m, from[2] + dir[2] * m)) b = m; else a = m; }
        const px = from[0] + dir[0] * b, pz = from[2] + dir[2] * b;
        return [px, this.at(px, pz), pz];
      }
      over = above; last = t; t += Math.max(0.1, t * 0.01);
    }
    return null;
  }
}
