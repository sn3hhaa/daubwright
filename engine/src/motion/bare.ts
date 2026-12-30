import { patches } from "./patches.ts";
import { clamp } from "./time.ts";
import type { Pixels } from "./warp.ts";
import type { PoseSheet, Seed, Surface } from "../types.ts";

export type LineMark = "contour" | "stroke" | "hatch" | "dabs";
/** What a sheet knows about losing its paint: which marks are line, and when each px of a pose's paint leaves, in red. */
export interface Wear { readonly lines: readonly LineMark[]; order(pose: string): Pixels }
export const wear = new WeakMap<PoseSheet, Wear>();

/** From 0 to 1, when each px of paint gives way: in brush-sized patches, or as a ragged front moving along an angle. */
export function leaving(width: number, height: number, scale: number, seed: Seed, angle?: number): Float32Array {
  const map = new Float32Array(width * height), patch = patches(seed, Math.max(30, (Math.min(width, height) / scale) * 0.22)), c = Math.cos(angle ?? 0), s = Math.sin(angle ?? 0), reach = (Math.abs(c) * width + Math.abs(s) * height) / 2 || 1;
  for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i++) {
    const p = patch(x / scale, y / scale), along = (((x - width / 2) * c + (y - height / 2) * s) / reach + 1) / 2;
    map[i] = angle === undefined ? p : clamp(along * 0.76 + p * 0.24);
  }
  return map;
}

const MARKS = ["wash", "scumble", "contour", "stroke", "hatch", "dabs", "oil", "paste"] as const;
/** A surface that takes only some kinds of mark. */
export function only(surface: Surface, wanted: (kind: string) => boolean): Surface {
  const self: Surface = new Proxy(surface, { get(target, key) {
    if ((MARKS as readonly unknown[]).includes(key) && !wanted(key as string)) return () => self;
    if (key === "view") return (options: never) => only(target.view(options), wanted);
    const value = Reflect.get(target, key) as unknown;
    return typeof value === "function" ? (...args: unknown[]) => { const back = value.apply(target, args); return back === target ? self : back; } : value;
  } });
  return self;
}

/** Paint with all of it left whose turn has not come. */
export function thinned({ width, height, data }: Pixels, order: Pixels | Float32Array, amount: number): Pixels {
  const out = new Uint8ClampedArray(data), line = amount * 1.16 - 0.08;
  for (let i = 0; i < width * height; i++) { if (!out[i * 4 + 3]) continue; const at = order instanceof Float32Array ? order[i]! : order.data[i * 4]! / 255, t = clamp((line - at) / 0.12 + 0.5); out[i * 4 + 3] = out[i * 4 + 3]! * t * t * (3 - 2 * t); }
  return { width, height, data: out };
}
