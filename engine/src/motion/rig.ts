import { fail } from "./errors.ts";
import type { Shape } from "./boil.ts";
import { clamp, finite, lerp } from "./time.ts";
import { through } from "./loop.ts";

export type Vec = readonly [x: number, y: number];
/** Maps [x, y] to [a x + c y + e, b x + d y + f]. */
export type Affine = readonly [a: number, b: number, c: number, d: number, e: number, f: number];

export interface JointSpec { readonly at: Vec; readonly parent?: string; /** Far end of the bone. Default: the first child, or the joint itself. */ readonly tip?: Vec }
export interface Turn { readonly rotate?: number; readonly x?: number; readonly y?: number; readonly sx?: number; readonly sy?: number }
/** Change from the painted pose: radians for a turn alone, or a turn with a shift or stretch. */
export type Pose<J extends string = string> = Readonly<Partial<Record<J, number | Turn>>>;

export interface Skeleton<J extends string = string> {
  readonly joints: Readonly<Record<J, JointSpec>>;
  readonly order: readonly J[];
  readonly tips: Readonly<Record<J, Vec>>;
}
export interface Solved<J extends string = string> {
  readonly transforms: Readonly<Record<J, Affine>>;
  /** Where a joint has moved to. */
  joint(name: J): Vec;
  /** Where a bone's far end has moved to. */
  tip(name: J): Vec;
}

const SOLID: Affine = [1, 0, 0, 1, 0, 0];
export const apply = (m: Affine, [x, y]: Vec): [number, number] => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
export const compose = (m: Affine, n: Affine): Affine => [
  m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5],
];
const turnOf = (t: number | Turn | undefined): Required<Turn> => (typeof t === "number" ? { rotate: t, x: 0, y: 0, sx: 1, sy: 1 } : { rotate: 0, x: 0, y: 0, sx: 1, sy: 1, ...t });

/** Joints as they stand in the painted rest pose. A child names its parent. */
export function skeleton<const J extends string>(joints: Readonly<Record<J, Omit<JointSpec, "parent"> & { readonly parent?: NoInfer<J> }>>): Skeleton<J> {
  const names = Object.keys(joints) as J[], order: J[] = [], state = new Map<J, 1 | 2>();
  const visit = (name: J, from?: string) => {
    if (!joints[name]) fail("bad-argument", "skeleton: \"" + from + "\" has an unknown parent \"" + name + "\"");
    if (state.get(name) === 2) return;
    if (state.get(name) === 1) fail("bad-argument", "skeleton: \"" + name + "\" is its own ancestor");
    state.set(name, 1);
    const { parent, at } = joints[name]; finite(at[0], name + " x"); finite(at[1], name + " y");
    if (parent !== undefined) visit(parent as J, name);
    state.set(name, 2); order.push(name);
  };
  names.forEach((n) => visit(n));
  const tips = Object.fromEntries(names.map((n) => [n, joints[n].tip ?? joints[names.find((c) => joints[c].parent === n) ?? n].at])) as unknown as Record<J, Vec>;
  return { joints, order, tips };
}

export function solve<J extends string>(rig: Skeleton<J>, pose: Pose<J>): Solved<J> {
  for (const name of Object.keys(pose)) if (!(name in rig.joints)) fail("bad-argument", "pose: no joint \"" + name + "\". Joints: " + rig.order.join(", "));
  const transforms = {} as Record<J, Affine>;
  for (const name of rig.order) {
    const { at, parent } = rig.joints[name], t = turnOf(pose[name]), c = Math.cos(t.rotate), s = Math.sin(t.rotate);
    const linear: Affine = [c * t.sx, s * t.sx, -s * t.sy, c * t.sy, 0, 0], [px, py] = apply(linear, at);
    const own: Affine = [linear[0], linear[1], linear[2], linear[3], at[0] + t.x - px, at[1] + t.y - py];
    transforms[name] = parent === undefined ? own : compose(transforms[parent as J], own);
  }
  return { transforms, joint: (n) => apply(transforms[n], rig.joints[n].at), tip: (n) => apply(transforms[n], rig.tips[n]) };
}

/** A pose between two others. */
export function mixPoses<J extends string>(a: Pose<J>, b: Pose<J>, t: number): Pose<J> {
  const out: Partial<Record<J, Turn>> = {};
  for (const name of new Set([...Object.keys(a), ...Object.keys(b)]) as Set<J>) {
    const p = turnOf(a[name]), q = turnOf(b[name]);
    out[name] = { rotate: lerp(p.rotate, q.rotate, t), x: lerp(p.x, q.x, t), y: lerp(p.y, q.y, t), sx: lerp(p.sx, q.sx, t), sy: lerp(p.sy, q.sy, t) };
  }
  return out;
}

/** A gait: key poses at even steps round a cycle, passed through smoothly. */
export function cyclePoses<J extends string>(poses: readonly Pose<J>[], phase: number): Pose<J> {
  const out: Partial<Record<J, Turn>> = {}, names = new Set(poses.flatMap((p) => Object.keys(p) as J[]));
  for (const name of names) {
    const all = poses.map((p) => turnOf(p[name])), along = (k: keyof Turn) => through(all.map((t) => t[k]), phase);
    out[name] = { rotate: along("rotate"), x: along("x"), y: along("y"), sx: along("sx"), sy: along("sy") };
  }
  return out;
}

/**
 * Bend a two-bone limb so its tip lands on a target, as far as it can reach. `bend` is the side the middle joint
 * goes to: 1 or -1. Bones above it keep their pose; stretch on the limb itself is not taken into account.
 */
export function reach<J extends string>(rig: Skeleton<J>, pose: Pose<J>, [upper, lower]: readonly [J, J], target: Vec, bend: 1 | -1 = 1): Pose<J> {
  if (rig.joints[lower].parent !== upper) fail("bad-argument", "reach: \"" + lower + "\" is not a child of \"" + upper + "\"");
  const a = rig.joints[upper].at, b = rig.joints[lower].at, c = rig.tips[lower], l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]);
  if (!(l1 > 0 && l2 > 0)) fail("bad-argument", "reach: both bones need a length; give \"" + lower + "\" a tip");
  const straight = solve(rig, { ...pose, [upper]: { ...turnOf(pose[upper]), rotate: 0 }, [lower]: 0 }), from = straight.joint(upper), flat = straight.joint(lower);
  const dx = target[0] - from[0], dy = target[1] - from[1], d = clamp(Math.hypot(dx, dy), Math.abs(l1 - l2) + 1e-6, l1 + l2 - 1e-6);
  const inner = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), aim = Math.atan2(dy, dx) - bend * inner;
  const elbow: Vec = [from[0] + Math.cos(aim) * l1, from[1] + Math.sin(aim) * l1], end: Vec = [from[0] + Math.cos(Math.atan2(dy, dx)) * d, from[1] + Math.sin(Math.atan2(dy, dx)) * d];
  const near = (r: number) => Math.atan2(Math.sin(r), Math.cos(r)), tip = straight.tip(lower);
  const r1 = near(aim - Math.atan2(flat[1] - from[1], flat[0] - from[0])), r2 = near(Math.atan2(end[1] - elbow[1], end[0] - elbow[0]) - Math.atan2(tip[1] - flat[1], tip[0] - flat[0]) - r1);
  return { ...pose, [upper]: { ...turnOf(pose[upper]), rotate: r1 }, [lower]: r2 };
}

export interface Bind<J extends string = string> { readonly bones: readonly J[]; /** 1 bends like cloth, 8 like a hinge. Default 3. */ readonly stiffness?: number }

function toBone([x, y]: Vec, a: Vec, b: Vec): number {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? clamp(((x - a[0]) * dx + (y - a[1]) * dy) / l) : 0;
  return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t);
}

/** Carries a point of the painted rest pose to where the pose puts it. */
export function skin<J extends string>(rig: Skeleton<J>, solved: Solved<J>, { bones, stiffness = 3 }: Bind<J>): (p: Vec) => [number, number] {
  if (!bones.length) fail("bad-argument", "skin: name at least one bone");
  for (const b of bones) if (!(b in rig.joints)) fail("bad-argument", "skin: no joint \"" + b + "\". Joints: " + rig.order.join(", "));
  const parts = bones.map((b) => ({ m: solved.transforms[b] ?? SOLID, a: rig.joints[b].at, b: rig.tips[b] }));
  if (parts.length === 1) return (p) => apply(parts[0]!.m, p);
  return (p) => {
    let x = 0, y = 0, sum = 0;
    for (const { m, a, b } of parts) { const w = 1 / (toBone(p, a, b) + 1) ** stiffness, q = apply(m, p); x += q[0] * w; y += q[1] * w; sum += w; }
    return [x / sum, y / sum];
  };
}
export const bend = (shape: Shape, move: (p: Vec) => readonly [number, number]): Shape => ({ closed: shape.closed, pts: shape.pts.map((p) => move(p)) });
