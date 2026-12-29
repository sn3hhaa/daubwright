import { bad } from "../errors.ts";
import { clamp, smooth } from "./math.ts";

export const CHANNELS = ["clear", "bloom", "press", "paint"] as const;
export type Channel = (typeof CHANNELS)[number];
const N = 256;

/** Where the visitor has been: four slow maps over the ground that mist, flowers, grass and colour read. */
export class Trace {
  readonly size = N;
  readonly bytes = new Uint8Array(N * N * 4);
  dirty = true;
  private readonly values = new Float32Array(N * N * 4);
  private readonly fade: Record<Channel, number>;
  private readonly width: number;
  private readonly depth: number;
  constructor(width: number, depth: number, fade: Partial<Record<Channel, number>> = {}) {
    this.width = width; this.depth = depth;
    this.fade = { clear: 0.06, bloom: 0, press: 0.9, paint: 0, ...fade };
  }
  /** Raise a channel round (x, z). The highest value wins, so standing still does not build up. */
  stamp(channel: Channel, x: number, z: number, { radius = 2, amount = 1 }: { radius?: number; amount?: number } = {}): void {
    const c = CHANNELS.indexOf(channel);
    if (c < 0) bad("trace: channel is one of " + CHANNELS.join(", "));
    const sx = this.width / N, sz = this.depth / N, cx = (x / this.width + 0.5) * N - 0.5, cz = (z / this.depth + 0.5) * N - 0.5;
    const x0 = Math.max(0, Math.ceil(cx - radius / sx)), x1 = Math.min(N - 1, Math.floor(cx + radius / sx)), z0 = Math.max(0, Math.ceil(cz - radius / sz)), z1 = Math.min(N - 1, Math.floor(cz + radius / sz));
    for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) {
      const v = clamp(amount) * (1 - smooth(0.35, 1, Math.hypot((i - cx) * sx, (j - cz) * sz) / radius)), o = (j * N + i) * 4 + c;
      if (v > this.values[o]) this.values[o] = v;
    }
    this.dirty = true;
  }
  value(channel: Channel, x: number, z: number): number {
    const i = Math.round((x / this.width + 0.5) * N - 0.5), j = Math.round((z / this.depth + 0.5) * N - 0.5);
    return i < 0 || j < 0 || i >= N || j >= N ? 0 : this.values[(j * N + i) * 4 + CHANNELS.indexOf(channel)];
  }
  fill(channel: Channel, amount: number): void { const c = CHANNELS.indexOf(channel); for (let o = c; o < this.values.length; o += 4) this.values[o] = amount; this.dirty = true; }
  reset(): void { this.values.fill(0); this.dirty = true; }
  step(dt: number): void {
    CHANNELS.forEach((name, c) => {
      const loss = this.fade[name] * dt;
      if (!loss) return;
      for (let o = c; o < this.values.length; o += 4) if (this.values[o] > 0) { this.values[o] = Math.max(0, this.values[o] - loss); this.dirty = true; }
    });
  }
  pack(): Uint8Array { for (let i = 0; i < this.bytes.length; i++) this.bytes[i] = this.values[i] * 255 + 0.5; this.dirty = false; return this.bytes; }
}
