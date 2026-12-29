import { fail } from "./errors.ts";
import { makeRng as random } from "../math.ts";
import type { Seed } from "../types.ts";
import { finite, lerp, wrap } from "./time.ts";

const TAU = Math.PI * 2;
const whole = (n: number, name: string) => { if (!Number.isInteger(n)) fail("bad-argument", name + " must be a whole number or the loop will not close, got " + n); return n; };

/** A sine that closes with the loop. */
export const wave = (phase: number, turns = 1, offset = 0): number => Math.sin((phase * whole(turns, "turns") + offset) * TAU);

/** Wandering motion from -1 to 1 that ends where it began: wind, hover, drifting smoke. */
export function wander(seed: Seed, { detail = 3 }: { detail?: number } = {}): (phase: number, offset?: number) => number {
  const next = random("wander/" + seed), parts = Array.from({ length: whole(detail, "detail") }, (_, i) => ({ turns: i + 1, shift: next(), size: (0.6 + 0.4 * next()) / (i + 1) }));
  const total = parts.reduce((sum, p) => sum + p.size, 0);
  return (phase, offset = 0) => parts.reduce((sum, p) => sum + Math.sin((phase * p.turns + p.shift + offset * p.turns) * TAU) * p.size, 0) / total;
}

/** Position of a thing that crosses from `from` to `to` and re-enters, `turns` times a loop. `alpha` fades both ends. */
export function travel(phase: number, { from, to, turns = 1, offset = 0, fade = 0 }: { from: number; to: number; turns?: number; offset?: number; fade?: number }): { at: number; alpha: number } {
  const t = wrap(phase * whole(turns, "turns") + offset);
  return { at: lerp(from, to, t), alpha: fade > 0 ? Math.min(1, t / fade, (1 - t) / fade) : 1 };
}

/** Left edges at which to draw a strip that repeats every `length` px so that it covers `view` px. */
export function repeats(shift: number, length: number, view: number): number[] {
  if (!(finite(length, "length") > 0)) fail("bad-argument", "length must be above 0");
  const out: number[] = [];
  for (let x = wrap(shift, length) - length; x < view; x += length) if (x + length > 0) out.push(x);
  return out;
}

/** Cyclic motion through a list of values, passing smoothly through each at even steps. */
export function through(values: readonly number[], phase: number): number {
  const n = values.length, f = wrap(phase) * n, i = Math.floor(f), t = f - i, at = (k: number) => values[(k + n) % n]!;
  if (!n) fail("bad-argument", "through: no values");
  const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
}
