import { fail } from "./errors.ts";
import { wrap } from "./time.ts";

import type { Clip } from "../types.ts";
export type { Clip };

const holdOf = (clip: Clip, i: number) => (typeof clip.holds === "number" ? clip.holds : clip.holds[i]!);

export function clipLength(clip: Clip, name = "clip"): number {
  if (!clip.poses.length) fail("bad-argument", "clip \"" + name + "\" has no poses");
  if (typeof clip.holds !== "number" && clip.holds.length !== clip.poses.length) fail("bad-argument", "clip \"" + name + "\" has " + clip.poses.length + " poses but " + clip.holds.length + " holds");
  let total = 0;
  for (let i = 0; i < clip.poses.length; i++) { const h = holdOf(clip, i); if (!Number.isInteger(h) || h < 1) fail("bad-argument", "clip \"" + name + "\": holds must be whole numbers of at least 1, got " + h); total += h; }
  return total;
}

/** The pose a clip shows `tick` ticks after it started. A clip that does not repeat stays on its last pose. */
export function poseAt(clip: Clip, tick: number): string {
  const total = clipLength(clip);
  let t = clip.repeat ? wrap(tick, total) : Math.min(Math.max(0, tick), total - 1), i = 0;
  while (t >= holdOf(clip, i)) t -= holdOf(clip, i++);
  return clip.poses[i]!;
}

/** Throws unless a repeating clip fits a whole number of times into a loop. */
export function assertCloses(name: string, clip: Clip, frames: number): void {
  const length = clipLength(clip, name);
  if (clip.repeat && frames % length) fail("bad-argument", "clip \"" + name + "\" lasts " + length + " frames and does not divide the loop's " + frames);
}
