import { fail } from "./errors.ts";
import { bend, skin, solve, type Bind, type Pose, type Skeleton, type Solved } from "./rig.ts";
import { warp, type Pixels } from "./warp.ts";
import { leaving, wear } from "./bare.ts";
import type { Shape } from "./boil.ts";
import type { Layer, PoseSheet, Seed, Surface } from "../types.ts";

export interface Part<J extends string> extends Bind<J> {
  /** Paint this part as it stands in the rest pose. Done once; poses bend the finished paint. */
  readonly fill: (surface: Surface) => void;
}
export interface PuppetOptions<J extends string, P extends string, N extends string> {
  readonly rig: Skeleton<J>;
  readonly box: { w: number; h: number };
  readonly anchor: readonly [number, number];
  /** Back to front. */
  readonly parts: Readonly<Record<P, Part<J>>>;
  readonly poses: Readonly<Record<N, Pose<J>>>;
  /** Draw lines and small marks for one pose, over the bent paint. `on(part, shape)` carries a rest-pose shape along with a part. */
  readonly ink?: (surface: Surface, on: (part: P, shape: Shape) => Shape, solved: Solved<J>, pose: N) => void;
  readonly boil?: number;
  readonly seed?: Seed;
  /** Lets `actor.paint` take the paint off and leave the lines: how many steps that takes, and the way it leaves, in radians. Default way: in patches all over. */
  readonly bare?: number | { readonly steps: number; readonly angle?: number };
}

export function readPixels(layer: Layer): Pixels {
  const canvas = layer.toCanvas(), ctx = canvas.getContext("2d") as CanvasRenderingContext2D | null;
  if (!ctx) return fail("no-backend", "puppet: a layer's canvas could not be read");
  const { width, height, data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return { width, height, data };
}

/** The paint of one part, recoloured by when it leaves. */
function ordered(paint: Pixels, scale: number, seed: Seed, angle?: number): Pixels {
  const map = leaving(paint.width, paint.height, scale, seed, angle), data = new Uint8ClampedArray(paint.data);
  for (let i = 0; i < map.length; i++) { data[i * 4] = map[i]! * 255; }
  return { width: paint.width, height: paint.height, data };
}

/**
 * A jointed character as a pose sheet for `stage.actor`. The paint of each part is made once and bent, so its
 * blotches stay on the subject in every pose; the contour is drawn afresh for each pose, as a hand would.
 */
export function puppet<J extends string, P extends string, N extends string>(stage: { readonly scale: number; layer(options: { w: number; h: number; seed?: Seed }): Layer }, { rig, box, anchor, parts, poses, ink, boil = 3, seed = "puppet", bare }: PuppetOptions<J, P, N>): PoseSheet {
  const names = Object.keys(parts) as P[], k = stage.scale;
  let paint: Record<P, Pixels> | null = null;
  const bent = new Map<N, Pixels>();
  const fills = () => (paint ??= Object.fromEntries(names.map((name) => {
    const layer = stage.layer({ ...box, seed: seed + "/" + name });
    parts[name].fill(layer);
    const pixels = readPixels(layer);
    layer.dispose();
    return [name, pixels];
  })) as Record<P, Pixels>);
  const sheet = Object.fromEntries((Object.keys(poses) as N[]).map((name) => {
    const solved = solve(rig, poses[name]), moves = Object.fromEntries(names.map((p) => [p, skin(rig, solved, parts[p])])) as Record<P, ReturnType<typeof skin>>;
    return [name, (surface: Surface) => {
      let picture = bent.get(name);
      if (!picture) {
        const source = fills(), { width, height } = source[names[0]!];
        picture = { width, height, data: new Uint8ClampedArray(width * height * 4) };
        for (const part of names) warp(source[part], picture, ([x, y]) => { const [mx, my] = moves[part]([x / k, y / k]); return [mx * k, my * k]; }, { cell: Math.max(4, 8 * k) });
        bent.set(name, picture);
      }
      (surface as Layer).paste(picture);
      ink?.(surface, (part, shape) => bend(shape, moves[part]), solved, name);
    }];
  }));
  const made: PoseSheet = { poses: sheet, box, anchor, boil, ...(bare ? { bare: typeof bare === "number" ? bare : bare.steps } : {}) };
  if (bare) {
    // The order in which paint leaves is fixed to each part at rest and bent with it, so it never slides over the character.
    const rest = Object.fromEntries(names.map((name) => [name, null])) as Record<P, Pixels | null>, angle = typeof bare === "number" ? undefined : bare.angle;
    wear.set(made, { lines: ["contour", "stroke", "hatch", "dabs"], order(pose) {
      const solved = solve(rig, poses[pose as N]), source = fills(), { width, height } = source[names[0]!], out: Pixels = { width, height, data: new Uint8ClampedArray(width * height * 4) };
      for (const part of names) { const move = skin(rig, solved, parts[part]), from = (rest[part] ??= ordered(source[part], k, seed, angle)); warp(from, out, ([x, y]) => { const [mx, my] = move([x / k, y / k]); return [mx * k, my * k]; }, { cell: Math.max(4, 8 * k) }); }
      return out;
    } });
  }
  return made;
}
