import { basis, type Vec3 } from "./math.ts";

type Axes = [Vec3, Vec3, Vec3];
const sum = (a: Axes, p: readonly number[]): Vec3 => [0, 1, 2].map((i) => a[0][i]! * p[0]! + a[1][i]! * p[1]! + a[2][i]! * p[2]!) as Vec3;
const unsum = (a: Axes, p: readonly number[]): Vec3 => a.map((v) => v[0] * p[0]! + v[1] * p[1]! + v[2] * p[2]!) as Vec3;

/** Where a place sits, in the world or on another place. Change the fields in your step; everything standing on it goes too. */
export class Frame {
  x = 0; y = 0; z = 0;
  /** Turn right, nose up, and lean to the right, about the place's origin. A roll of pi hangs it upside down. */
  yaw = 0; pitch = 0; roll = 0;
  readonly on: Frame | null;
  constructor(on: Frame | null = null) { this.on = on; }
  /** Local axes as seen from the world. */
  axes(): Axes { const { right, up, forward } = basis(this.yaw, this.pitch, this.roll), own: Axes = [right, up, [-forward[0], -forward[1], -forward[2]]], under = this.on?.axes(); return under ? own.map((v) => sum(under, v)) as Axes : own; }
  origin(): Vec3 { return this.on ? this.on.toWorld([this.x, this.y, this.z]) : [this.x, this.y, this.z]; }
  toWorld(p: readonly number[]): Vec3 { const o = this.origin(); return this.turnToWorld(p).map((v, i) => v + o[i]!) as Vec3; }
  toLocal(p: readonly number[]): Vec3 { const o = this.origin(); return this.turnToLocal([p[0]! - o[0], p[1]! - o[1], p[2]! - o[2]]); }
  turnToWorld(v: readonly number[]): Vec3 { return sum(this.axes(), v); }
  turnToLocal(v: readonly number[]): Vec3 { return unsum(this.axes(), v); }
  /** Column-major local to world, or world to local. */
  matrix(inverse = false): Float32Array<ArrayBuffer> {
    const [a, b, c] = this.axes(), o = inverse ? this.toLocal([0, 0, 0]) : this.origin();
    return new Float32Array(inverse ? [a[0], b[0], c[0], 0, a[1], b[1], c[1], 0, a[2], b[2], c[2], 0, ...o, 1] : [...a, 0, ...b, 0, ...c, 0, ...o, 1]);
  }
}
export function multiply(a: Float32Array, b: Float32Array): Float32Array<ArrayBuffer> {
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) out[c * 4 + r]! += a[k * 4 + r]! * b[c * 4 + k]!;
  return out;
}

/** One slow wave through the ground: amount in metres, length in metres along angle, phase in turns. Up to three add together. */
export interface Swell { amount: number; length: number; angle?: number; phase?: number }
export const swellAt = (waves: readonly Swell[], x: number, z: number): number => {
  let y = 0;
  for (const w of waves) y += w.amount * Math.sin(((x * Math.cos(w.angle ?? 0) + z * Math.sin(w.angle ?? 0)) / w.length + (w.phase ?? 0)) * Math.PI * 2);
  return y;
};
