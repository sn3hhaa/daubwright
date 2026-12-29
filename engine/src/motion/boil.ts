import { makeRng as random } from "../math.ts";
import type { Seed } from "../types.ts";
import type { Shape } from "../types.ts";
import { wrap } from "./time.ts";

export type { Shape };

const TAU = Math.PI * 2;

/**
 * The same line drawn again by the same hand. Points move by at most `amount` px along a slow, smooth offset,
 * so pressure, breaks and grain can keep their seed while the line itself breathes. Variant 0 is the original.
 */
export function redraw(shape: Shape, variant: number, { amount = 1, seed = "line", span = 90 }: { amount?: number; seed?: Seed; span?: number } = {}): Shape {
  if (!variant || !amount) return shape;
  const { pts, closed } = shape, along = [0];
  for (let i = 1; i < pts.length + (closed ? 1 : 0); i++) { const a = pts[i - 1]!, b = pts[i % pts.length]!; along.push(along[i - 1]! + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const total = along.at(-1)! || 1, next = random(seed + "/redraw/" + variant), turns = Math.max(1, Math.round(total / span));
  const parts = [0, 1].map(() => [0, 1, 2].map((k) => ({ turns: Math.max(1, turns - k), shift: next(), size: 0.4 + next() * 0.6 })));
  const push = (axis: number, t: number) => { const p = parts[axis]!; return p.reduce((s, q) => s + Math.sin((t * q.turns + q.shift) * TAU) * q.size, 0) / p.reduce((s, q) => s + q.size, 0); };
  const k = amount / Math.SQRT2;
  return { closed, pts: pts.map(([x, y], i) => { const t = along[i]! / total; return [x + push(0, t) * k, y + push(1, t) * k] as const; }) };
}

export interface BoilOptions { states?: number; /** Redraws a second. */ rate?: number; fps?: number; offset?: number }

/**
 * Which redraw each frame of a loop shows. Holds divide the loop evenly, and the last hold never shows the
 * same line as the first, so the join is as lively as any other change.
 */
export function boilPlan(frames: number, { states = 3, rate = 4, fps = 12, offset = 0 }: BoilOptions = {}): number[] {
  if (states < 2) return new Array(frames).fill(0);
  const wanted = Math.max(1, fps / rate), options: number[] = [];
  for (let h = 1; h <= frames / 2; h++) if (frames % h === 0) options.push(h);
  const hold = options.reduce((best, h) => (Math.abs(h - wanted) < Math.abs(best - wanted) ? h : best), options[0] ?? 1), holds = frames / hold;
  const order = Array.from({ length: holds }, (_, i) => i % states);
  if (holds > 1 && order[holds - 1] === order[0] && states > 2) order[holds - 1] = order.findIndex((_, s) => s !== order[0] && s !== order[holds - 2]);
  return Array.from({ length: frames }, (_, f) => order[Math.floor(wrap(f + offset, frames) / hold)]!);
}

/** The redraw to show at a tick of a 60 Hz world. */
export const boilAt = (tick: number, { states = 3, rate = 4, offset = 0 }: BoilOptions = {}): number => (states < 2 ? 0 : wrap(Math.floor(((tick + offset) * rate) / 60 + 1e-9), states));
