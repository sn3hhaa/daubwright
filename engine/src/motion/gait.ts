import { fail } from "./errors.ts";
import { reach, skeleton, solve, type Pose, type Skeleton, type Turn, type Vec } from "./rig.ts";
import { clamp, wrap } from "./time.ts";

const TAU = Math.PI * 2;

export interface Leg<J extends string> {
  readonly bones: readonly [upper: J, lower: J];
  /** A paw, hoof or shoe below the shin. It stays level on the ground and trails in the air. */
  readonly foot?: J;
  /** Which side the knee bends to: 1 or -1. */
  readonly bend: 1 | -1;
  /** Share of the cycle this leg runs ahead of the first. */
  readonly offset: number;
}
export interface Gait<J extends string> {
  readonly legs: readonly Leg<J>[];
  /** Px a planted foot slides back under the body, facing right. */
  readonly stride: number;
  readonly lift: number;
  /** Share of the cycle each foot is planted: about 0.6 walking, 0.35 running. */
  readonly planted?: number;
  /** Extra turns and shifts for the rest of the body, by phase. */
  readonly body?: (phase: number) => Pose<J>;
}

/** Px the ground travels in one cycle, so that planted feet do not skate. */
export const groundPerCycle = (g: { stride: number; planted?: number }): number => g.stride / (g.planted ?? 0.6);

/** Where a foot is at a phase, relative to its rest place. */
export function footPath(phase: number, { stride, lift, planted = 0.6 }: { stride: number; lift: number; planted?: number }): { x: number; y: number; down: boolean; swing: number } {
  if (!(planted > 0 && planted < 1)) fail("bad-argument", "gait: planted must be between 0 and 1, got " + planted);
  const t = wrap(phase);
  if (t < planted) return { x: stride * (0.5 - t / planted), y: 0, down: true, swing: 0 };
  const s = (t - planted) / (1 - planted), ease = s * s * (3 - 2 * s);
  return { x: stride * (ease - 0.5), y: -lift * Math.sin(Math.PI * s), down: false, swing: s };
}

/** One moment of a walk, trot or run: feet follow the ground, knees follow the feet, and the body sinks when a planted leg is at full stretch. */
export function stepPose<J extends string>(rig: Skeleton<J>, gait: Gait<J>, phase: number): Pose<J> {
  let pose: Pose<J> = gait.body ? gait.body(phase) : {} as Pose<J>;
  const root = rig.order[0]!, standing = solve(rig, pose);
  let drop = 0;
  for (const { bones: [upper, lower], offset } of gait.legs) {
    const a = rig.joints[upper].at, b = rig.joints[lower].at, c = rig.tips[lower], f = footPath(phase + offset, gait), hip = standing.joint(upper);
    const length = (Math.hypot(b[0] - a[0], b[1] - a[1]) + Math.hypot(c[0] - b[0], c[1] - b[1])) * 0.998, dx = c[0] + f.x - hip[0];
    if (f.down && Math.abs(dx) < length) drop = Math.max(drop, c[1] - hip[1] - Math.sqrt(length * length - dx * dx));
  }
  if (drop) { const t = pose[root], turn: Turn = typeof t === "number" ? { rotate: t } : t ?? {}; pose = { ...pose, [root]: { ...turn, y: (turn.y ?? 0) + drop } }; }
  for (const leg of gait.legs) {
    const [, lower] = leg.bones, rest = rig.tips[lower], f = footPath(phase + leg.offset, gait);
    pose = reach(rig, pose, leg.bones, [rest[0] + f.x, rest[1] + f.y], leg.bend);
    if (!leg.foot) continue;
    const m = solve(rig, pose).transforms[lower], lean = Math.atan2(m[1], m[0]);
    pose = { ...pose, [leg.foot]: -lean + (f.down ? 0 : Math.sin(Math.PI * f.swing) * 0.55 - Math.max(0, f.swing - 0.6) * 0.7) };
  }
  return pose;
}

/** Evenly spaced poses round a cycle, named prefix0, prefix1 and so on, with the clip that plays them. */
export function cycle<J extends string, N extends string>(prefix: N, count: number, holds: number, pose: (phase: number) => Pose<J>): { poses: Record<`${N}${number}`, Pose<J>>; clip: { poses: `${N}${number}`[]; holds: number; repeat: true } } {
  if (!Number.isInteger(count) || count < 2) fail("bad-argument", "cycle: needs a whole number of at least 2 poses, got " + count);
  const names = Array.from({ length: count }, (_, i) => `${prefix}${i}` as const);
  return { poses: Object.fromEntries(names.map((n, i) => [n, pose(i / count)])) as Record<`${N}${number}`, Pose<J>>, clip: { poses: names, holds, repeat: true } };
}

const wavy = (phase: number, turns: number, shift = 0) => Math.sin((phase * turns + shift) * TAU);

export type PersonJoint = "hips" | "chest" | "head" | "armFar" | "handFar" | "armNear" | "handNear" | "thighFar" | "shinFar" | "footFar" | "thighNear" | "shinNear" | "footNear";
/** A person seen from the side, facing right, standing on (x, y). heads is the height counted in heads. */
export function personRig({ x, y, height, heads = 5 }: { x: number; y: number; height: number; heads?: number }) {
  const head = height / heads, hip = y - height * 0.44, neck = y - height + head * 1.02, knee = y - height * 0.235, ankle = y - height * 0.045, shoulder = neck + height * 0.045, elbow = shoulder + height * 0.15, wrist = elbow + height * 0.14, a = head * 0.06;
  const rig = skeleton<PersonJoint>({
    hips: { at: [x, hip], tip: [x, neck] }, chest: { parent: "hips", at: [x, hip - height * 0.1], tip: [x, neck] }, head: { parent: "chest", at: [x, neck], tip: [x, neck - head * 0.9] },
    armFar: { parent: "chest", at: [x + a, shoulder], tip: [x + a, elbow] }, handFar: { parent: "armFar", at: [x + a, elbow], tip: [x + a, wrist] },
    armNear: { parent: "chest", at: [x - a, shoulder], tip: [x - a, elbow] }, handNear: { parent: "armNear", at: [x - a, elbow], tip: [x - a, wrist] },
    thighFar: { parent: "hips", at: [x + a, hip], tip: [x + a, knee] }, shinFar: { parent: "thighFar", at: [x + a, knee], tip: [x + a, ankle] }, footFar: { parent: "shinFar", at: [x + a, ankle], tip: [x + a + head * 0.45, y] },
    thighNear: { parent: "hips", at: [x - a, hip], tip: [x - a, knee] }, shinNear: { parent: "thighNear", at: [x - a, knee], tip: [x - a, ankle] }, footNear: { parent: "shinNear", at: [x - a, ankle], tip: [x - a + head * 0.45, y] },
  });
  const legs: Leg<PersonJoint>[] = [{ bones: ["thighNear", "shinNear"], foot: "footNear", bend: 1, offset: 0 }, { bones: ["thighFar", "shinFar"], foot: "footFar", bend: 1, offset: 0.5 }];
  const gait = (stride: number, lift: number, planted: number, swing: number, elbowBend: number, lean: number, bob: number): Gait<PersonJoint> => ({
    legs, stride, lift, planted,
    body: (p) => ({ hips: { y: height * bob * (1.2 + Math.cos(p * 2 * TAU)), rotate: 0 }, chest: lean + wavy(p, 2, 0.1) * 0.02, head: -lean * 0.7, armNear: wavy(p, 1, 0.25) * swing, armFar: -wavy(p, 1, 0.25) * swing, handNear: -elbowBend + wavy(p, 1, 0.2) * swing * 0.3, handFar: -elbowBend - wavy(p, 1, 0.2) * swing * 0.3 }),
  });
  return { rig, walk: gait(height * 0.26, height * 0.06, 0.6, 0.5, 0.25, 0.05, 0.012), run: gait(height * 0.32, height * 0.15, 0.36, 0.95, 1.35, 0.18, 0.02) };
}

export type QuadrupedJoint = "hips" | "chest" | "neck" | "head" | "tail" | "tailEnd" | `${"thigh" | "hock" | "hindFoot" | "arm" | "wrist" | "foreFoot"}${"Near" | "Far"}`;
/**
 * A four-legged animal from the side, facing right, standing with its middle over (x, y).
 * height is ground to back; the proportions make it a horse, cat, dog, cow, mouse or something new.
 */
export function quadrupedRig({ x, y, height, length = height * 1.25, legs: legShare = 0.58, neck = 0.5, neckAngle = -0.9, head = 0.4, tail = 0.6, far = 0.07 }: { x: number; y: number; height: number; length?: number; legs?: number; neck?: number; neckAngle?: number; head?: number; tail?: number; far?: number }) {
  const back = y - height, belly = y - height * legShare, hx = x - length / 2, cx = x + length / 2, spine = (back + belly) / 2, ankle = y - height * 0.07, off = height * far;
  const n: Vec = [cx + Math.cos(neckAngle) * height * neck, spine - height * 0.08 + Math.sin(neckAngle) * height * neck];
  const leg = (at: number, side: "Near" | "Far", front: boolean) => {
    const px = at + (side === "Far" ? off : 0), g = side === "Far" ? -off * 0.5 : 0, top = belly - height * 0.1 + g, foot = ankle + g, mid = top + (foot - top) * (front ? 0.52 : 0.5), knee = px + height * (front ? 0.02 : -0.09);
    const [u, l, f] = front ? ["arm", "wrist", "foreFoot"] as const : ["thigh", "hock", "hindFoot"] as const;
    return { [u + side]: { parent: front ? "chest" : "hips", at: [px, top], tip: [knee, mid] }, [l + side]: { parent: u + side, at: [knee, mid], tip: [px, foot] }, [f + side]: { parent: l + side, at: [px, foot], tip: [px + height * 0.09, y + g] } };
  };
  const rig = skeleton<QuadrupedJoint>({
    hips: { at: [hx, spine], tip: [x, spine] }, chest: { parent: "hips", at: [x, spine], tip: [cx, spine] },
    neck: { parent: "chest", at: [cx, spine - height * 0.08], tip: n }, head: { parent: "neck", at: n, tip: [n[0] + height * head, n[1] + height * head * 0.35] },
    tail: { parent: "hips", at: [hx, back + height * 0.08], tip: [hx - height * tail * 0.5, back + height * 0.12] }, tailEnd: { parent: "tail", at: [hx - height * tail * 0.5, back + height * 0.12], tip: [hx - height * tail, back + height * 0.2] },
    ...leg(hx, "Far", false), ...leg(cx, "Far", true), ...leg(hx, "Near", false), ...leg(cx, "Near", true),
  } as never);
  const four = (hn: number, fn: number, hf: number, ff: number): Leg<QuadrupedJoint>[] => [
    { bones: ["thighNear", "hockNear"], foot: "hindFootNear", bend: -1, offset: hn }, { bones: ["armNear", "wristNear"], foot: "foreFootNear", bend: 1, offset: fn },
    { bones: ["thighFar", "hockFar"], foot: "hindFootFar", bend: -1, offset: hf }, { bones: ["armFar", "wristFar"], foot: "foreFootFar", bend: 1, offset: ff },
  ];
  const follow = (p: number, size: number): Pose<QuadrupedJoint> => ({ neck: wavy(p, 2, 0.1) * size * 0.5, head: -wavy(p, 2, 0.02) * size * 0.4, tail: wavy(p, 1) * size, tailEnd: wavy(p, 1, -0.12) * size * 1.4 });
  return {
    rig,
    walk: { legs: four(0, 0.25, 0.5, 0.75), stride: height * 0.42, lift: height * 0.1, planted: 0.64, body: (p) => ({ ...follow(p, 0.09), hips: { y: Math.cos(p * 2 * TAU) * height * 0.012 + height * 0.02 } }) } satisfies Gait<QuadrupedJoint>,
    trot: { legs: four(0, 0.5, 0.5, 0), stride: height * 0.5, lift: height * 0.17, planted: 0.46, body: (p) => ({ ...follow(p, 0.13), hips: { y: Math.cos(p * 2 * TAU) * height * 0.025 + height * 0.01 } }) } satisfies Gait<QuadrupedJoint>,
    /** The back folds and opens, and all four feet leave the ground. */
    gallop: { legs: four(0, 0.42, 0.1, 0.52), stride: height * 0.85, lift: height * 0.24, planted: 0.27, body: (p) => ({ ...follow(p, 0.2), hips: { y: -Math.max(0, wavy(p, 1, 0.3)) * height * 0.1, rotate: -wavy(p, 1, 0.02) * 0.14 }, chest: wavy(p, 1, 0.02) * 0.2 }) } satisfies Gait<QuadrupedJoint>,
  };
}

export type BirdJoint = "body" | "neck" | "head" | "tail" | `${"wing" | "wrist" | "tip" | "leg" | "shank"}${"Near" | "Far"}`;
/** A bird from the side, facing right, its body centred on (x, y). size is the body's length. Wings are drawn raised in the rest pose. */
export function birdRig({ x, y, size, wing = 1.5, neck = 0.35, legs = 0.5 }: { x: number; y: number; size: number; wing?: number; neck?: number; legs?: number }) {
  const w = size * wing, arm = (side: "Near" | "Far") => { const d = side === "Far" ? size * 0.1 : 0; return {
    ["wing" + side]: { parent: "body", at: [x + size * 0.12 + d, y - size * 0.12], tip: [x + size * 0.02 + d, y - size * 0.12 - w * 0.34] },
    ["wrist" + side]: { parent: "wing" + side, at: [x + size * 0.02 + d, y - size * 0.12 - w * 0.34], tip: [x - size * 0.12 + d, y - size * 0.12 - w * 0.68] },
    ["tip" + side]: { parent: "wrist" + side, at: [x - size * 0.12 + d, y - size * 0.12 - w * 0.68], tip: [x - size * 0.34 + d, y - size * 0.12 - w] },
    ["leg" + side]: { parent: "body", at: [x - size * 0.05 + d, y + size * 0.16], tip: [x - size * 0.1 + d, y + size * (0.16 + legs * 0.5)] },
    ["shank" + side]: { parent: "leg" + side, at: [x - size * 0.1 + d, y + size * (0.16 + legs * 0.5)], tip: [x - size * 0.03 + d, y + size * (0.16 + legs)] },
  }; };
  const rig = skeleton<BirdJoint>({
    body: { at: [x, y], tip: [x + size * 0.4, y - size * 0.05] }, neck: { parent: "body", at: [x + size * 0.38, y - size * 0.1], tip: [x + size * (0.38 + neck * 0.75), y - size * (0.1 + neck * 0.65)] },
    head: { parent: "neck", at: [x + size * (0.38 + neck * 0.75), y - size * (0.1 + neck * 0.65)], tip: [x + size * (0.7 + neck * 0.75), y - size * (0.06 + neck * 0.65)] },
    tail: { parent: "body", at: [x - size * 0.42, y - size * 0.02], tip: [x - size * 0.85, y + size * 0.05] }, ...arm("Far"), ...arm("Near"),
  } as never);
  /** Down fast and spread, up slower and folded. The push runs out along the wing: arm, then wrist, then feathers. */
  const flap = (phase: number, { power = 1, tuck = 1.25 }: { power?: number; tuck?: number } = {}): Pose<BirdJoint> => {
    const t = wrap(phase), open = (p: number) => { const u = wrap(p), s = u < 0.42 ? u / 0.42 : 1 - (u - 0.42) / 0.58; return (1 - Math.cos(Math.PI * s)) / 2; }, push = (p: number) => ((open(p + 0.02) - open(p - 0.02)) / 0.04) / 3.7;
    const trail = (p: number, down: number, up: number) => { const v = push(p); return v > 0 ? -v * down : -v * up; };
    const side = (name: "Near" | "Far", late: number, lean: number): Pose<BirdJoint> => ({ ["wing" + name]: -(0.02 + open(t - late) * 2.15 * power) + lean, ["wrist" + name]: trail(t - late - 0.06, 0.5, 1.35) * power, ["tip" + name]: trail(t - late - 0.14, 0.75, 1.15) * power }) as Pose<BirdJoint>;
    const lift = push(t - 0.05);
    return { ...side("Near", 0, 0), ...side("Far", 0.035, 0.08), body: { y: (open(t - 0.08) - 0.5) * -size * 0.2 * power, rotate: -lift * 0.07 * power } as Turn, neck: lift * 0.1, head: -lift * 0.05, tail: -push(t - 0.18) * 0.16, legNear: tuck + push(t - 0.2) * 0.08, shankNear: tuck * 0.25, legFar: tuck + push(t - 0.26) * 0.08, shankFar: tuck * 0.25 };
  };
  const walk: Gait<BirdJoint> = { legs: [{ bones: ["legNear", "shankNear"], bend: -1, offset: 0 }, { bones: ["legFar", "shankFar"], bend: -1, offset: 0.5 }], stride: size * legs * 0.6, lift: size * legs * 0.18, planted: 0.62,
    body: (p) => ({ body: { y: size * legs * 0.03 }, neck: clamp(wavy(p, 2), -0.5, 0.5) * 0.18, head: -clamp(wavy(p, 2), -0.5, 0.5) * 0.18 }) };
  return { rig, flap, walk };
}
