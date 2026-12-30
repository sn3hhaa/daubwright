// What a story puts in a frame, as a flat list with every place worked out.
import { bad } from "../errors.ts";
import { compose, type Affine } from "../motion/rig.ts";
import { curve } from "../shapes.ts";
import type { Hex, Point, Shape, Shapes, XY } from "../types.ts";
import type { SoakOptions } from "./soak.ts";

export type Params = Readonly<Record<string, unknown>>;
export type Blend = "multiply" | "screen" | "overlay" | "soft-light";
export interface At {
  /** Where its anchor goes, in the space of the group it is in. */ x?: number; y?: number;
  /** Radians, clockwise. */ rotation?: number;
  /** One number, or [across, down]; -1 flips. */ scale?: number | readonly [number, number];
  opacity?: number;
  /** Brighten what is behind instead of covering it: a beam, a glow, dust in light. */ light?: boolean; blend?: Blend;
  /** Seen only inside these shapes, given in the space it is put in. */ clip?: Shapes;
  /** Throws a long shadow where `shadows()` is called, from the ground at its own y, or at the y given here. */ casts?: boolean | number;
}
export interface PutAt extends At {
  /** Lay it along a line, as an arm, a neck, a tail or a rope: a shape, or points to pass through. Paint it straight, from its anchor to the right. */ along?: Shape | readonly Point[];
  /** With `along`: repeat the drawing instead of stretching it. */ repeat?: boolean;
  /** Bend it: where each point of the drawing goes, in the drawing's own px. `skin(rig, solve(rig, pose), { bones })` bends it by joints. */ bend?: (p: XY) => readonly [number, number];
  /** Turn into another drawing of the same size as colour soaks through: `at` runs from 0 to 1. */ soak?: SoakOptions & { readonly at: number; /** The other drawing. Default: the same one. */ readonly name?: string; readonly params?: Params };
}
export interface GroupAt extends At {
  /** Share of the camera's movement: below 1 far away, 0 fixed to the screen, above 1 nearer than the scene. For a group that is in no other. */ parallax?: number;
  /** Bend everything in the group as one picture, in the group's own space. */ bend?: (p: XY) => readonly [number, number];
  /** With `bend`: the part of the group's space it fills, [x, y, w, h]. Default: the frame. */ box?: readonly [number, number, number, number];
}
export interface ShadowOptions { /** How far a shadow leans sideways and falls forwards for each px of height. Below 0 it leans left, or lies behind. */ lean?: number; fall?: number; color?: Hex; opacity?: number; /** Blur of its edge in px. */ soft?: number; /** A drawing to fill it with instead of the colour, repeated. */ paint?: string }
export interface DarkOptions { color?: Hex; opacity?: number; /** Where something gives light: x, y, radius, and 0 to 1 how far it clears the dark. */ lights?: readonly (readonly [x: number, y: number, r: number, strength?: number])[] }

export interface Tell<N extends string> {
  /** Seconds, stepped to `poses` a second: use it for what is drawn. */ readonly t: number;
  /** The exact seconds: for the camera and for what glides. */ readonly now: number;
  readonly frame: number;
  /** Put a drawing in the picture, over what is there already. `params` are handed to its paint function; each new set of them is another painting. */
  put(name: N, at?: PutAt, params?: Params): void;
  /** Everything put inside moves, turns and grows with it. Groups in groups are joints. */
  group(at: GroupAt, fill: () => void): void;
  /** Where a point of the group being filled lies in the scene: a hand, a mouth, to put something else there. */
  where(point: XY): [number, number];
  /** The long shadows of everything that casts, wherever it is put, laid here. */
  shadows(options?: ShadowOptions): void;
  /** Darkness over all that is there already, with soft holes round the lights. */
  dark(options?: DarkOptions): void;
}

export interface Clipped { m: Affine; shapes: Shapes }
interface Common { m: Affine; opacity: number; blend: GlobalCompositeOperation | null; clips: readonly Clipped[]; /** The camera it is seen by and the height of the ground in its world, for its shadow. */ cast?: { cam: Affine; ground: number } }
export interface Drawn extends Common { kind: "put"; id: string; along?: Shape; repeat: boolean; bend?: PutAt["bend"]; soak?: { to: string; options: SoakOptions; at: number } }
export interface Grouped extends Common { kind: "group"; items: Item[]; bend?: GroupAt["bend"]; box: readonly [number, number, number, number] }
export type Item = Drawn | Grouped | { kind: "shadows"; m: Affine; o: Required<Omit<ShadowOptions, "paint">>; paint?: string } | { kind: "dark"; m: Affine; o: Required<DarkOptions> };

export const idOf = (name: string, params?: Params): string => name + JSON.stringify(params ?? {});
const KNOWN = { put: ["x", "y", "rotation", "scale", "opacity", "light", "blend", "clip", "casts", "along", "repeat", "bend", "soak"], group: ["x", "y", "rotation", "scale", "opacity", "light", "blend", "clip", "casts", "parallax", "bend", "box"], shadows: ["lean", "fall", "color", "opacity", "soft", "paint"], dark: ["color", "opacity", "lights"] };
function check(kind: keyof typeof KNOWN, o: object, what: string): void {
  for (const [k, v] of Object.entries(o)) {
    if (!KNOWN[kind].includes(k)) bad(what + ': unknown option "' + k + '". Options: ' + KNOWN[kind].join(", ") + (kind === "put" ? ". What the drawing itself needs goes third: put(name, at, params)" : ""));
    if (typeof v === "number" && !Number.isFinite(v)) bad(what + ": " + k + " is not a finite number");
  }
}
function placed({ x = 0, y = 0, rotation = 0, scale = 1 }: At): Affine { const [sx, sy] = typeof scale === "number" ? [scale, scale] : scale, c = Math.cos(rotation), s = Math.sin(rotation); return [c * sx, s * sx, -s * sy, c * sy, x, y]; }

/** The list for one frame. see(p) is the camera at a parallax. */
export function tell<N extends string>(story: (tell: Tell<N>) => void, time: { t: number; now: number; frame: number }, width: number, height: number, see: (parallax: number) => Affine, note: (id: string, name: string, params: Params) => void): Item[] {
  const list: Item[] = []; let into = list, stack = see(1), cam = stack, clips: readonly Clipped[] = [], shade: { ground: number; cam: Affine } | null = null, deep = 0;
  const groundOf = (at: At): number => { const y = typeof at.casts === "number" ? at.casts : at.y ?? 0, x = at.x ?? 0, m = stack, screen = m[1] * x + m[3] * y + m[5]; return (screen - cam[5]) / cam[3]; };
  const common = (at: At): Common => {
    const cast = at.casts !== undefined && at.casts !== false ? { cam, ground: groundOf(at) } : shade;
    return { m: compose(stack, placed(at)), opacity: Math.min(1, Math.max(0, at.opacity ?? 1)), blend: at.blend ?? (at.light ? "screen" : null), clips: at.clip ? [...clips, { m: stack, shapes: at.clip }] : clips, ...(cast ? { cast } : {}) };
  };
  const put: Tell<N>["put"] = (name, at = {}, params = {}) => {
    check("put", at, 'put "' + name + '"');
    if ((at.opacity ?? 1) <= 0.003) return;
    const id = idOf(name, params); note(id, name, params);
    let soak: Drawn["soak"];
    if (at.soak) { const { at: share, name: other = name, params: next = other === name ? params : {}, ...options } = at.soak, to = idOf(other, next); note(to, other, next); soak = { to, at: share, options }; }
    const line = at.along && ("pts" in at.along ? at.along : curve(at.along));
    into.push({ kind: "put", id, ...common(at), repeat: at.repeat ?? false, ...(line ? { along: line } : {}), ...(at.bend ? { bend: at.bend } : {}), ...(soak ? { soak } : {}) });
  };
  const group: Tell<N>["group"] = (at, fill) => {
    check("group", at, "group");
    if ((at.opacity ?? 1) <= 0.003) return;
    if (at.parallax !== undefined && deep) bad("group: parallax works for a group that is in no other");
    const old = { into, stack, cam, clips, shade }, whole = at.bend || (at.opacity ?? 1) < 1 || at.light || at.blend;
    if (at.parallax !== undefined) stack = cam = see(at.parallax);
    const own = common(at); deep++;
    try {
      if (whole) {
        const items: Item[] = []; into.push({ kind: "group", items, box: at.box ?? [0, 0, width, height], ...(at.bend ? { bend: at.bend } : {}), ...own }); into = items; clips = [];
        if (at.bend) { stack = [1, 0, 0, 1, 0, 0]; cam = stack; shade = null; } else { stack = own.m; shade = own.cast ?? null; }
      } else { stack = own.m; clips = own.clips; shade = own.cast ?? null; }
      fill();
    } finally { deep--; ({ into, stack, cam, clips, shade } = old); }
  };
  story({
    ...time, put, group,
    where(p) { const m = compose([1 / cam[0], 0, 0, 1 / cam[3], -cam[4] / cam[0], -cam[5] / cam[3]], stack); return [m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5]]; },
    shadows(o = {}) { check("shadows", o, "shadows"); const { paint, ...rest } = o; if (paint) note(idOf(paint), paint, {}); into.push({ kind: "shadows", m: cam, o: { lean: 0.9, fall: 0.36, color: "#4b3f63", opacity: 0.55, soft: 1.2, ...rest }, ...(paint ? { paint: idOf(paint) } : {}) }); },
    dark(o = {}) { check("dark", o, "dark"); into.push({ kind: "dark", m: stack, o: { color: "#0b0812", opacity: 0.7, lights: [], ...o } }); },
  });
  return list;
}
