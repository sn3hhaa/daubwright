import { fail } from "./errors.ts";
import { clamp, lerp } from "../math.ts";
import type { Time } from "../types.ts";
export type { Time };
export { clamp, lerp };

export const wrap = (value: number, length = 1): number => { const v = value % length; return v < 0 ? v + length : v === 0 ? 0 : v; };

export function finite(value: number, name: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) fail("bad-argument", name + " must be a finite number, got " + value);
  return value;
}

export function frameCount(seconds: number, fps: number): number {
  finite(seconds, "seconds"); finite(fps, "fps");
  const frames = Math.round(seconds * fps);
  if (frames < 2 || Math.abs(seconds * fps - frames) > 1e-6) fail("bad-argument", "a loop needs a whole number of at least 2 frames; " + seconds + " s at " + fps + " fps gives " + seconds * fps);
  return frames;
}

export function timeAt(frame: number, frames: number, fps: number): Time {
  const f = wrap(Math.floor(frame), frames);
  return { frame: f, seconds: f / fps, phase: f / frames };
}
