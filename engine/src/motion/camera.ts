import { fail } from "./errors.ts";
import { clamp } from "./time.ts";
import type { Camera, Rect } from "../types.ts";

export interface Follower {
  follow: Camera["follow"];
  /** One 60 Hz tick towards the target. */
  tick(): void;
  /** Go to the target at once. */
  snap(): void;
}

/** Moves a camera's x and y, the world point at the view's top left, to keep a target centred. */
export function follower(at: { x: number; y: number }, view: { width: number; height: number }): Follower {
  let target: { x: number; y: number } | null = null, share = 0.12, limits: Rect | undefined;
  const hold = (v: number, lo: number, room: number) => (room <= 0 ? lo + room / 2 : clamp(v, lo, lo + room));
  const go = (k: number) => {
    if (!target) return;
    let x = target.x - view.width / 2, y = target.y - view.height / 2;
    if (limits) { x = hold(x, limits.x, limits.w - view.width); y = hold(y, limits.y, limits.h - view.height); }
    at.x += (x - at.x) * k; at.y += (y - at.y) * k;
  };
  return {
    follow(next, { ease = 0.12, bounds } = {}) {
      if (!(ease > 0 && ease <= 1)) fail("bad-argument", "camera.follow: ease must be above 0 and at most 1, got " + ease);
      target = next; share = ease; limits = bounds;
    },
    tick: () => go(share), snap: () => go(1),
  };
}
