import { blob, curve, ellipse, limb, poly } from "../shapes.ts";
import { mix } from "../colour.ts";
import { fail } from "./errors.ts";
import { cycle, quadrupedRig, stepPose, type Gait, type QuadrupedJoint } from "./gait.ts";
import { puppet, type Part } from "./puppet.ts";
import { skeleton, solve, type Pose, type Skeleton, type Solved, type Turn, type Vec } from "./rig.ts";
import type { Clip, Hex, Layer, Point, PoseSheet, Seed, Shape, Surface } from "../types.ts";

export type BeastBuild = "horse" | "capybara";
export type BeastClip = "stand" | "walk" | "trot" | "gallop" | "sit";
export interface BeastOptions {
  readonly build: BeastBuild;
  /** Px from the ground to the top of the back. */
  readonly height: number;
  /** "side" faces right. "front" comes at the viewer; a number turns it that many radians from there, up to 0.9, towards the right. */
  readonly view?: "side" | "front" | number;
  /** Which movements to paint. Fewer is quicker. "sit" is for the side view. */
  readonly clips?: readonly BeastClip[];
  readonly coat?: readonly Hex[];
  /** The colour hatched into the shadows. */
  readonly shade?: Hex;
  /** Chalk rubbed over the lit side. */
  readonly light?: Hex;
  /** Mane and tail of a horse. */
  readonly mane?: readonly Hex[];
  readonly hoof?: readonly Hex[];
  readonly line?: Hex;
  /** Ticks, or frames of a loop, that each drawing is held. */
  readonly holds?: number;
  readonly boil?: number;
  readonly bare?: number | { readonly steps: number; readonly angle?: number };
  readonly seed?: Seed;
}
export interface Beast {
  readonly sheet: PoseSheet;
  readonly clips: Readonly<Record<string, Clip>>;
  /** Px the ground travels in one round of a clip, so that feet do not skate. */
  readonly stride: Readonly<Record<string, number>>;
}
type Studio = { readonly scale: number; layer(options: { w: number; h: number; seed?: Seed }): Layer };

interface Build {
  readonly rig: { length: number; legs: number; neck: number; neckAngle: number; head: number; tail: number; far: number };
  /** How far feet travel, against the rig's own gaits: short legs take short steps. */
  readonly step: number;
  /** Outlines in heights: forward from the middle of the back, up from the ground. */
  readonly torso: readonly Point[]; readonly head: readonly Point[]; readonly ears: readonly (readonly Point[])[]; readonly mane: readonly Point[] | null; readonly tail: readonly Point[] | null;
  readonly neck: { readonly root: readonly Point[]; readonly wide: readonly number[] };
  readonly hind: readonly number[]; readonly fore: readonly number[]; readonly foot: "hoof" | "toes";
  readonly eye: Vec; readonly nostril: Vec; readonly mouth: readonly Point[]; readonly cheek: Vec; readonly sleepy: boolean;
  /** Seen from the front, in heights: half widths, and the face from its top to its nose. */
  readonly front: { readonly body: number; readonly rump: number; readonly stance: number; readonly face: readonly (readonly [down: number, half: number])[]; readonly eye: readonly [down: number, out: number]; readonly nose: readonly [down: number, out: number]; readonly crown: Vec; readonly nosePoint: Vec; readonly ear: readonly [out: number, tall: number, wide: number] };
  readonly coat: readonly Hex[]; readonly shade: Hex; readonly light: Hex; readonly manes: readonly Hex[]; readonly hooves: readonly Hex[]; readonly line: Hex;
}

const BUILDS: Record<BeastBuild, Build> = {
  horse: {
    rig: { length: 0.8, legs: 0.58, neck: 0.62, neckAngle: -0.92, head: 0.46, tail: 0.8, far: 0.07 }, step: 1,
    torso: [[-0.55, 0.76], [-0.5, 0.94], [-0.32, 1.02], [-0.06, 0.95], [0.16, 0.96], [0.34, 1.04], [0.5, 0.9], [0.55, 0.72], [0.45, 0.56], [0.22, 0.49], [-0.06, 0.52], [-0.28, 0.6], [-0.48, 0.62]],
    neck: { root: [[0.3, 0.78], [0.5, 1.02]], wide: [0.46, 0.33, 0.2] },
    head: [[0.67, 1.3], [0.72, 1.4], [0.82, 1.42], [0.93, 1.3], [1.06, 1.12], [1.12, 1.02], [1.09, 0.95], [1.0, 0.95], [0.91, 1.05], [0.83, 1.13], [0.73, 1.16]],
    ears: [[[0.78, 1.38, 1], [0.82, 1.55, 1], [0.87, 1.36, 1]], [[0.7, 1.37, 1], [0.72, 1.55, 1], [0.8, 1.39, 1]]],
    mane: [[0.92, 1.3, 1], [0.84, 1.45], [0.7, 1.43], [0.54, 1.3], [0.34, 1.24, 1], [0.42, 1.19], [0.18, 1.1, 1], [0.3, 1.04], [0.4, 0.98], [0.52, 1.07], [0.62, 1.2], [0.74, 1.32]],
    tail: [[-0.46, 0.92], [-0.62, 0.92], [-0.84, 0.78], [-1.04, 0.6], [-1.16, 0.58]],
    hind: [0.34, 0.23, 0.1, 0.075, 0.08], fore: [0.22, 0.15, 0.088, 0.065, 0.075], foot: "hoof",
    eye: [0.85, 1.28], nostril: [1.07, 1.02], mouth: [[1.06, 0.98], [1.01, 1.0], [0.97, 1.03]], cheek: [0.8, 1.21], sleepy: false,
    front: { body: 0.25, rump: 0.27, stance: 0.13, face: [[0, 0.075], [0.2, 0.105], [0.45, 0.085], [0.75, 0.062], [0.93, 0.07], [1, 0.04]], eye: [0.27, 0.088], nose: [0.9, 0.034], crown: [0.74, 1.42], nosePoint: [1.02, 0.96], ear: [0.055, 0.17, 0.05] },
    coat: ["#b76f4f", "#c98a63", "#a85c48"], shade: "#4a3a7a", light: "#f3c9a0", manes: ["#3d2f52", "#57406a"], hooves: ["#3f3350", "#483a5a"], line: "#1f3f86",
  },
  capybara: {
    rig: { length: 0.98, legs: 0.38, neck: 0.3, neckAngle: -0.3, head: 0.5, tail: 0.1, far: 0.09 }, step: 0.56,
    torso: [[-0.7, 0.5], [-0.69, 0.78], [-0.5, 0.97], [-0.14, 1.03], [0.26, 0.99], [0.56, 0.93], [0.68, 0.7], [0.58, 0.42], [0.28, 0.3], [-0.14, 0.27], [-0.5, 0.33]],
    neck: { root: [[0.36, 0.66], [0.58, 0.77]], wide: [0.6, 0.55, 0.42] },
    head: [[0.6, 0.86], [0.66, 1.03], [0.84, 1.08], [1.08, 1.04], [1.24, 1.0], [1.31, 0.9], [1.29, 0.75], [1.17, 0.67], [0.95, 0.64], [0.74, 0.64], [0.62, 0.73]],
    ears: [[[0.8, 1.05], [0.79, 1.14], [0.85, 1.15], [0.89, 1.06]], [[0.69, 1.02], [0.66, 1.12], [0.73, 1.16], [0.79, 1.06]]],
    mane: null, tail: null,
    hind: [0.38, 0.24, 0.14, 0.12, 0.13], fore: [0.24, 0.18, 0.13, 0.11, 0.12], foot: "toes",
    eye: [0.95, 0.96], nostril: [1.25, 0.93], mouth: [[1.28, 0.8], [1.2, 0.76], [1.12, 0.77]], cheek: [0.97, 0.83], sleepy: true,
    front: { body: 0.36, rump: 0.4, stance: 0.2, face: [[0, 0.13], [0.25, 0.185], [0.55, 0.19], [0.85, 0.175], [1, 0.11]], eye: [0.2, 0.155], nose: [0.45, 0.06], crown: [0.95, 1.08], nosePoint: [1.2, 0.66], ear: [0.12, 0.1, 0.075] },
    coat: ["#a9794f", "#bf9364", "#94684a"], shade: "#5a4270", light: "#ecd0a0", manes: ["#6f4c3c"], hooves: ["#4d3a4c", "#584453"], line: "#2a3f7c",
  },
};

const LEGS = [["thigh", "hock", "hindFoot"], ["arm", "wrist", "foreFoot"]] as const;
type Side = "Near" | "Far";
type Pieces = "hindFar" | "foreFar" | "tail" | "torso" | "mane" | "neck" | "hindNear" | "foreNear" | "head";

function look(b: Build, { coat = b.coat, shade = b.shade, light = b.light, mane = b.manes, hoof = b.hooves, line = b.line }: BeastOptions) {
  return { coat, shade, light, mane, hoof, line, far: coat.map((c) => mix(c, shade, 0.28)) };
}

/** The gaits of a build on its rig, with steps to suit its legs. */
function movements(b: Build, height: number) {
  const q = quadrupedRig({ x: 0, y: 0, height, ...b.rig, length: b.rig.length * height }), short = (g: Gait<QuadrupedJoint>): Gait<QuadrupedJoint> => ({ ...g, stride: g.stride * b.step, lift: g.lift * b.step });
  return { rig: q.rig, gaits: { walk: short(q.walk), trot: short(q.trot), gallop: short(q.gallop) } };
}

const COUNT = 8;
function plan(wanted: readonly BeastClip[], holds: number, H: number, gaits: Record<"walk" | "trot" | "gallop", Gait<QuadrupedJoint>>, rig: Skeleton<QuadrupedJoint>) {
  const poses: Record<string, Pose<QuadrupedJoint>> = {}, clips: Record<string, Clip> = {}, stride: Record<string, number> = {};
  for (const name of wanted) {
    if (name === "stand" || name === "sit") { const still = name === "stand" ? {} : { ...SIT, hips: { ...(SIT.hips as Turn), y: (SIT.hips as Turn).y! * H } }; Object.assign(poses, { [name]: still, [name + "Breath"]: { ...still, neck: ((still as Record<string, number>).neck ?? 0) + 0.03, head: ((still as Record<string, number>).head ?? 0) - 0.02 } }); clips[name] = { poses: [name, name + "Breath"], holds: holds * 6, repeat: true }; stride[name] = 0; continue; }
    const g = gaits[name], c = cycle(name, COUNT, holds, (p) => stepPose(rig, g, p));
    Object.assign(poses, c.poses); clips[name] = c.clip; stride[name] = g.stride / g.planted!;
  }
  return { poses, clips, stride };
}
/** Up on its rump with its front feet free: for baths, boats and tea. */
const SIT: Pose<QuadrupedJoint> = { hips: { rotate: -0.95, y: 0.4 }, neck: 0.34, head: 0.52, thighNear: -0.12, hockNear: -0.35, hindFootNear: 0.95, thighFar: -0.02, hockFar: -0.35, hindFootFar: 0.95, armNear: 0.18, wristNear: -0.75, foreFootNear: 0.5, armFar: -0.02, wristFar: -0.7, foreFootFar: 0.5 };

/**
 * A horse or a capybara, painted and jointed, for `stage.actor`. Its side view walks, trots and gallops; its front view
 * gallops at the viewer. Make it larger with the actor's scale as it comes near, and paint it at the largest size needed.
 */
export function beast(stage: Studio, options: BeastOptions): Beast {
  const { build, height: H, view = "side", holds = 1, clips: asked, seed = options.build } = options, b = BUILDS[build];
  if (!b) fail("bad-argument", "beast: no build \"" + build + "\". Builds: " + Object.keys(BUILDS).join(", "));
  if (!(H > 0) || !Number.isFinite(H)) fail("bad-argument", "beast: height must be a positive number of px, got " + H);
  const turn = view === "front" ? 0 : view, wanted = asked ?? (view === "side" ? ["stand", "walk", "gallop"] as const : ["gallop"] as const);
  if (typeof turn === "number" && !(Math.abs(turn) <= 0.9)) fail("bad-argument", "beast: view must be \"side\", \"front\" or an angle from -0.9 to 0.9, got " + view);
  if (!wanted.length) fail("bad-argument", "beast: name at least one clip");
  for (const name of wanted) if (!["stand", "walk", "trot", "gallop", "sit"].includes(name)) fail("bad-argument", "beast: no clip \"" + name + "\". Clips: stand, walk, trot, gallop, sit");
  if (typeof turn === "number" && wanted.includes("sit")) fail("bad-argument", "beast: \"sit\" is painted from the side only");
  return typeof turn === "number" ? coming(stage, b, turn, wanted, { ...options, holds, seed }) : passing(stage, b, wanted, { ...options, holds, seed, height: H });
}

function passing(stage: Studio, b: Build, wanted: readonly BeastClip[], options: BeastOptions): Beast {
  const H = options.height, c = look(b, options), { rig: flat, gaits } = movements(b, H), made = plan(wanted, options.holds!, H, gaits, flat);
  const reachX = Math.max(1.55, b.rig.length + 0.75) * H, box = { w: Math.ceil(reachX * 2), h: Math.ceil(H * 2.15) }, ox = box.w / 2, oy = Math.round(H * 1.95), w = Math.max(1.6, H * 0.021);
  const rig = skeleton<QuadrupedJoint>(Object.fromEntries(flat.order.map((n) => { const { at, parent } = flat.joints[n], tip = flat.tips[n]; return [n, { at: [at[0] + ox, at[1] + oy], tip: [tip[0] + ox, tip[1] + oy], ...(parent ? { parent } : {}) }]; })) as never);
  const j = rig.joints, P = (list: readonly Point[]): Point[] => list.map(([u, v, k]) => [ox + u * H, oy - v * H, k ?? 0] as const), at = ([u, v]: Vec): Vec => [ox + u * H, oy - v * H];
  const leg = (front: boolean, side: Side) => {
    const [u, l, f] = LEGS[front ? 1 : 0]!, a = j[`${u}${side}`].at, m = j[`${l}${side}`].at, e = j[`${f}${side}`].at, s = (front ? b.fore : b.hind).map((v) => v * H);
    const shape = limb([[a[0], a[1] - H * 0.05], [(a[0] + m[0]) / 2 + (front ? 0 : H * 0.03), (a[1] + m[1]) / 2], m, [(m[0] + e[0]) / 2, (m[1] + e[1]) / 2], [e[0], e[1] + H * 0.02]], s, { cap: 0.3 });
    const [x, y] = e, g = oy + (y - (oy - H * 0.07)), z = s[4]! / 2;
    const foot = b.foot === "hoof" ? poly([[x - z * 0.9, y - H * 0.012], [x + z * 1.05, y - H * 0.012], [x + z * 1.8, g], [x - z * 0.8, g]], { round: H * 0.008 }) : blob([[x - z, y - H * 0.03, 1], [x + z, y - H * 0.03], [x + z * 2.3, y + H * 0.03], [x + z * 2.4, g, 1], [x - z, g, 1]]);
    return { shape, foot, bones: [`${u}${side}`, `${l}${side}`, `${f}${side}`] as QuadrupedJoint[], foot1: `${f}${side}` as QuadrupedJoint };
  };
  const legs = { hindFar: leg(false, "Far"), foreFar: leg(true, "Far"), hindNear: leg(false, "Near"), foreNear: leg(true, "Near") }, torso = blob(P(b.torso)), head = blob(P(b.head)), ears = b.ears.map((e) => blob(P(e)));
  const neck = limb([...P(b.neck.root), j.head.at as Point], b.neck.wide.map((v) => v * H)), mane = b.mane && blob(P(b.mane)), tail = b.tail && limb(P(b.tail), [0.07, 0.13, 0.2, 0.13, 0.02].map((v) => v * H)), over = (l: typeof legs.hindFar): Shape[] => [l.shape, l.foot];
  const paintLeg = (l: typeof legs.hindFar, id: string, far: boolean) => (s: Surface) => {
    s.wash(l.shape, { color: [...(far ? c.far : c.coat)], opacity: 1, pooling: 0.25, patches: 0.5, seed: id }); s.wash(l.foot, { color: [...c.hoof], opacity: 1, pooling: 0.3, seed: id + "foot" });
    if (far) s.hatch(l.shape, { within: l.shape, color: c.shade, width: w * 1.8, spacing: w * 2.3, angle: -1.1, pressure: 0.55, tooth: 0.8, seed: id + "shade" });
  };
  const parts: Partial<Record<Pieces, Part<QuadrupedJoint>>> = {
    hindFar: { bones: legs.hindFar.bones, stiffness: 4, fill: paintLeg(legs.hindFar, "hf", true) }, foreFar: { bones: legs.foreFar.bones, stiffness: 4, fill: paintLeg(legs.foreFar, "ff", true) },
    ...(tail ? { tail: { bones: ["tail", "tailEnd"], stiffness: 2, fill: (s: Surface) => { s.wash(tail, { color: [...c.mane], opacity: 1, rough: 0.7, patches: 0.6, seed: "tail" }); s.hatch(tail, { within: tail, color: c.light, width: w * 1.2, spacing: w * 4, angle: 0.5, pressure: 0.45, tooth: 0.9, seed: "tailchalk" }); } } } : {}),
    torso: { bones: ["hips", "chest"], stiffness: 2, fill: (s) => {
      s.wash(torso, { color: [...c.coat], opacity: 1, patches: 0.4, mottle: 1, pooling: 0.35, seed: "torso" });
      const [x0, x1] = [b.torso[0]![0], b.torso[6]![0]], low = b.torso[9]![1], high = b.torso[3]![1];
      s.hatch(blob(P([[x0 + 0.15, low + 0.16], [0, low + 0.1], [x1 - 0.1, low + 0.16], [x1 - 0.2, low], [0, low - 0.02], [x0 + 0.2, low + 0.02]])), { within: torso, color: c.shade, width: w * 1.4, spacing: w * 2.8, angle: -0.6, pressure: 0.5, tooth: 0.8, seed: "belly" });
      s.hatch(blob(P([[x0 + 0.1, high - 0.08], [-0.1, high - 0.02], [x1 - 0.2, high - 0.02], [x1 - 0.25, high - 0.16], [-0.05, high - 0.2], [x0 + 0.12, high - 0.2]])), { within: torso, color: c.light, width: w * 3.4, spacing: w * 2.9, angle: 0.14, pressure: 0.5, tooth: 0.9, seed: "back" });
      if (b.sleepy) s.stroke(b.torso.slice(1, 6).map(([u, v], i) => curve(P([[u + 0.06, v - 0.12], [u - 0.02, v - 0.17 - (i % 2) * 0.03]]))), { color: c.shade, width: w * 0.9, tooth: 0.6, seed: "hair" });
    } },
    hindNear: { bones: legs.hindNear.bones, stiffness: 4, fill: paintLeg(legs.hindNear, "hn", false) }, foreNear: { bones: legs.foreNear.bones, stiffness: 4, fill: paintLeg(legs.foreNear, "fn", false) },
    neck: { bones: ["chest", "neck", "head"], stiffness: 2, fill: (s) => { s.wash(neck, { color: [...c.coat], opacity: 1, pooling: 0, patches: 0.3, soft: H * 0.012, seed: "neck" }); } },
    ...(mane ? { mane: { bones: ["chest", "neck", "head"], stiffness: 2, fill: (s: Surface) => { s.wash(mane, { color: [...c.mane], opacity: 1, rough: 0.7, patches: 0.6, seed: "mane" }); s.hatch(mane, { within: mane, color: c.light, width: w * 1.1, spacing: w * 4.4, angle: 0.5, pressure: 0.42, tooth: 0.9, seed: "manechalk" }); } } } : {}),
    head: { bones: ["head"], fill: (s) => {
      s.wash(ears, { color: [...c.coat], opacity: 1, pooling: 0.3, seed: "ears" }); s.wash(head, { color: [...c.coat], opacity: 1, pooling: 0.25, patches: 0.5, seed: "head" });
      const [nx, ny] = at(b.nostril), muzzle = ellipse(nx + H * 0.02, ny - H * 0.01 + (b.sleepy ? H * 0.08 : 0), H * (b.sleepy ? 0.12 : 0.1), H * (b.sleepy ? 0.17 : 0.08));
      s.wash(muzzle, { within: head, color: c.far[0]!, opacity: 0.75, soft: H * 0.03, seed: "muzzle" }); const [kx, ky] = at(b.cheek); s.hatch(ellipse(kx, ky, H * 0.06, H * 0.045), { within: head, color: c.light, width: w * 2, spacing: w * 2, angle: 0.5, pressure: 0.6, tooth: 0.9, seed: "cheek" });
    } },
  };
  const sheet = puppet<QuadrupedJoint, Pieces, string>(stage, {
    rig, box, anchor: [ox, oy], poses: made.poses, seed: options.seed!, boil: options.boil ?? 3, ...(options.bare ? { bare: options.bare } : {}), parts: parts as Record<Pieces, Part<QuadrupedJoint>>,
    ink(s, on) {
      const lined = (part: Pieces, shape: Shape | Shape[], without: Shape[], id: string, k = 1) => s.contour(Array.isArray(shape) ? shape.map((o) => on(part, o)) : on(part, shape), { color: c.line, width: w * k, slip: w * 0.6, wobble: w * 0.6, breaks: 0.12, overshoot: w * 3, vary: 1.4, tooth: 0.34, seed: id, ...(without.length ? { without } : {}) });
      const body = on("torso", torso), throat = on("neck", neck), skull = on("head", head), hair = mane ? [on("mane", mane)] : [], near = (["hindNear", "foreNear"] as const).flatMap((n) => over(legs[n]).map((o) => on(n, o)));
      for (const n of ["hindFar", "foreFar"] as const) lined(n, over(legs[n]), [body, ...near], n, 0.92);
      if (tail) lined("tail", tail, [body], "tail", 0.9);
      lined("torso", torso, [throat, skull, ...near, ...hair, ...(tail ? [on("tail", tail)] : [])], "torso");
      for (const n of ["hindNear", "foreNear"] as const) lined(n, legs[n].shape, [body, on(n, legs[n].foot)], n);
      for (const n of ["hindNear", "foreNear"] as const) lined(n, legs[n].foot, [on(n, legs[n].shape)], n + "foot", 0.9);
      lined("neck", neck, [body, skull, ...hair], "neck"); if (mane) lined("mane", mane, [skull, body], "mane", 0.85);
      ears.forEach((e, i) => lined("head", e, [skull], "ear" + i, 0.92)); lined("head", head, [throat, ...ears.map((e) => on("head", e))], "head");
      const [ex, ey] = at(b.eye), th = j.thighNear.at;
      s.stroke(on("hindNear", curve([[th[0] + H * 0.14, th[1] - H * 0.1], [th[0] + H * 0.17, th[1] + H * 0.02], [th[0] + H * 0.1, th[1] + H * 0.12]])), { color: c.line, width: w * 0.9, tooth: 0.3, seed: "haunch" });
      if (b.sleepy) s.stroke(on("head", curve([[ex - H * 0.035, ey - H * 0.004], [ex, ey + H * 0.016], [ex + H * 0.04, ey]])), { color: c.line, width: w * 1.25, tooth: 0.1, seed: "eye" });
      else s.dabs([on("head", ellipse(ex, ey, 1)).pts[0]!], { color: c.line, size: w * 2.1, squash: 0.7, angle: 0.8, tooth: 0.05, seed: "eye" });
      s.dabs([on("head", ellipse(...at(b.nostril), 1)).pts[0]!], { color: c.line, size: w * 1.5, squash: 0.6, tooth: 0.05, seed: "nostril" }); s.stroke(on("head", curve(P(b.mouth))), { color: c.line, width: w * 0.75, tooth: 0.2, seed: "mouth" });
    },
  });
  return { sheet, clips: made.clips, stride: made.stride };
}

type Spot3 = readonly [forward: number, across: number, up: number];
type FrontJoint = "rump" | "chest" | "neck" | "head" | "tail" | `${"thigh" | "hock" | "hindFoot" | "arm" | "wrist" | "foreFoot"}${Side}`;
type FrontPieces = Exclude<Pieces, "mane"> | "rump" | "mane";

/**
 * The same gaits seen from ahead. Every joint of the side view is given a place across the body and looked at in
 * perspective, so a foreleg reaching out grows and a leg folding under shrinks.
 */
function coming(stage: Studio, b: Build, yaw: number, wanted: readonly BeastClip[], options: BeastOptions): Beast {
  const H = options.height, c = look(b, options), { rig: flat, gaits: seen } = movements(b, 1);
  // From ahead a gallop is told by its forelegs alone: they strike further apart and lift higher than the side view needs.
  const gaits = { ...seen, gallop: { ...seen.gallop, lift: seen.gallop.lift * 1.5, legs: seen.gallop.legs.map((l, i) => ({ ...l, offset: [0, 0.4, 0.16, 0.66][i]! })) } }, made = plan(wanted, options.holds!, 1, gaits, flat), F = b.front, w = Math.max(1.6, H * 0.021);
  const box = { w: Math.ceil(H * (1.7 + Math.abs(yaw) * 1.5)), h: Math.ceil(H * 2.35) }, ox = box.w / 2, oy = Math.round(H * 1.95), far = 3.1, eye = 0.75, cy = Math.cos(yaw), sy = Math.sin(yaw);
  const see = ([u, x, v]: Spot3): { at: Vec; size: number } => { const near = u * cy - x * sy, size = far / (far - near); return { at: [ox + (u * sy + x * cy) * size * H, oy - (eye + (v - eye) * size) * H], size }; };
  const side = (s: Side) => (s === "Near" ? -1 : 1), across = (n: string, s: Side) => side(s) * (n.startsWith("arm") || n.startsWith("wrist") || n.startsWith("fore") ? F.stance : F.stance * 1.15);
  const lie = (solved: Solved<QuadrupedJoint>, n: QuadrupedJoint, tip = false): Vec => { const [x, y] = tip ? solved.tip(n) : solved.joint(n), g = n.endsWith("Far") ? b.rig.far : 0; return [x - g, -y - g * 0.5]; };
  /** Where each bone starts and ends on the page, and how near its start is. */
  const bones = (pose: Pose<QuadrupedJoint>) => {
    const solved = solve(flat, pose), out = {} as Record<FrontJoint, { a: Vec; b: Vec; size: number; end: number }>, put = (n: FrontJoint, p: Spot3, q: Spot3) => { const s = see(p), e = see(q); out[n] = { a: s.at, b: e.at, size: s.size, end: e.size }; };
    const sway = 0.035 * Math.sin((typeof pose.tail === "number" ? pose.tail : 0) * 7), hips = lie(solved, "hips"), chest = lie(solved, "chest", true), carry = (n: QuadrupedJoint, [u, v]: Vec): Vec => { const m = solved.transforms[n], x = m[0] * u - m[2] * v + m[4], y = m[1] * u - m[3] * v + m[5]; return [x, -y]; };
    const top = carry("head", F.crown), nose = carry("head", F.nosePoint), root = carry("chest", [b.rig.length / 2 + 0.05, 0.84]);
    put("rump", [hips[0], -sway, hips[1]], [hips[0], -sway, hips[1] - 0.3]); put("chest", [chest[0], sway, chest[1]], [chest[0], sway, chest[1] - 0.3]); put("neck", [root[0], sway, root[1]], [top[0], sway * 0.4, top[1]]); put("head", [top[0], sway * 0.4, top[1]], [nose[0], -sway * 0.4, nose[1]]);
    const tail = lie(solved, "tail"), end = lie(solved, "tailEnd", true); put("tail", [tail[0], 0, tail[1]], [end[0], (((typeof pose.tail === "number" ? pose.tail : 0) || 0) * 0.8), end[1]]);
    for (const names of LEGS) for (const s of ["Near", "Far"] as const) names.forEach((n, i) => { const key = `${n}${s}` as const, x = across(n, s), a = lie(solved, key), z = lie(solved, key, true); put(key, [a[0], x * (i ? 0.92 : 1), a[1]], i === 2 ? [z[0], x * 0.92, Math.min(a[1] - 0.03, z[1])] : [z[0], x * 0.92, z[1]]); });
    return out;
  };
  const rest = bones({}), names = Object.keys(rest) as FrontJoint[], rig = skeleton<FrontJoint>(Object.fromEntries(names.map((n) => [n, { at: rest[n].a, tip: rest[n].b }])) as never);
  const angle = (p: Vec, q: Vec) => Math.atan2(q[1] - p[1], q[0] - p[0]), long = (p: Vec, q: Vec) => Math.hypot(q[0] - p[0], q[1] - p[1]);
  const poses = Object.fromEntries(Object.entries(made.poses).map(([name, pose]) => {
    const now = bones(pose);
    return [name, Object.fromEntries(names.map((n): [FrontJoint, Turn] => {
      const r = rest[n], q = now[n], grow = q.size / r.size, whole = n === "rump" || n === "chest", d = angle(q.a, q.b) - angle(r.a, r.b), stretch = whole ? grow : Math.max(0.25, long(q.a, q.b) / long(r.a, r.b));
      return [n, { x: q.a[0] - r.a[0], y: q.a[1] - r.a[1], rotate: whole ? 0 : Math.atan2(Math.sin(d), Math.cos(d)), sx: grow, sy: stretch }];
    }))];
  })) as Record<string, Pose<FrontJoint>>;

  const spot = (p: Spot3): Point => { const [x, y] = see(p).at; return [x, y]; }, hoofed = b.foot === "hoof";
  const leg = (front: boolean, s: Side) => {
    const [u, l, f] = LEGS[front ? 1 : 0]!, A = rest[`${u}${s}`], M = rest[`${l}${s}`], E = rest[`${f}${s}`], v = (front ? b.fore : b.hind).map((k) => k * H * (front ? 0.92 : 0.72));
    const shape = limb([[A.a[0], A.a[1] - H * 0.03], [(A.a[0] + M.a[0]) / 2, (A.a[1] + M.a[1]) / 2], M.a, [(M.a[0] + E.a[0]) / 2, (M.a[1] + E.a[1]) / 2], E.a].map(([x, y]) => [x!, y!] as const), [v[0]! * A.size, v[1]! * A.size, v[2]! * 1.15 * M.size, v[3]! * M.size, v[4]! * E.size], { cap: 0.3 });
    const [x, y] = E.a, z = v[4]! * E.size * (hoofed ? 0.62 : 0.72), g = E.b[1];
    return { shape, foot: hoofed ? poly([[x - z, y - H * 0.015], [x + z, y - H * 0.015], [x + z * 1.45, g], [x - z * 1.45, g]], { round: H * 0.012 }) : blob([[x - z, y - H * 0.02], [x + z, y - H * 0.02], [x + z * 1.35, g - H * 0.02], [x + z * 0.8, g], [x - z * 0.8, g], [x - z * 1.35, g - H * 0.02]]), bones: [`${u}${s}`, `${l}${s}`, `${f}${s}`] as FrontJoint[] };
  };
  const legs = { hindFar: leg(false, "Far"), hindNear: leg(false, "Near"), foreFar: leg(true, "Far"), foreNear: leg(true, "Near") }, over = (l: typeof legs.hindFar): Shape[] => [l.shape, l.foot];
  const turned = Math.abs(yaw) > 0.25, way = yaw > 0 ? -1 : 1, L = b.rig.length / 2, top = 1.0, low = b.rig.legs - (b.sleepy ? 0.1 : 0.06), mid = (top + low) / 2;
  const slab = (u: number, half: number): Shape => blob(([[-0.55, top], [0.55, top], [0.98, mid + 0.1], [0.92, mid - 0.08], [0.5, low], [-0.5, low], [-0.92, mid - 0.08], [-0.98, mid + 0.1]] as const).map(([k, v]) => spot([u, half * k, v])));
  const rump = slab(-L, F.rump), chest = slab(L + 0.04, F.body), sizeOf = (u: number) => see([u, 0, mid]).size, flank = limb([spot([-L, 0, mid + 0.03]), spot([0, 0, mid]), spot([L, 0, mid + 0.02])], [F.rump * 1.9 * H * sizeOf(-L), F.rump * 1.95 * H * sizeOf(0), F.body * 1.85 * H * sizeOf(L)]);
  const N = rest.neck, K = rest.head, dirX = K.b[0] - K.a[0], dirY = K.b[1] - K.a[1], faceAt = (down: number, out: number): Point => { const size = K.size + (K.end - K.size) * down; return [K.a[0] + dirX * down + out * H * size * cy, K.a[1] + dirY * down]; };
  const neck = limb([[N.a[0], N.a[1] + H * 0.06], [(N.a[0] + N.b[0]) / 2, (N.a[1] + N.b[1]) / 2], [N.b[0], N.b[1] + H * 0.08]], [F.body * 1.45 * H, F.body * 1.2 * H, F.face[1]![1] * 1.9 * H]);
  const face = blob([...F.face.map(([d, h]) => faceAt(d, h)), ...[...F.face].reverse().map(([d, h]) => faceAt(d, -h))]);
  const ear = (s: 1 | -1): Shape => { const [x, y] = faceAt(0.05, F.ear[0] * s), e = F.ear[2] * H * K.size, t = F.ear[1] * H * K.size; return hoofed ? blob([[x - e, y + t * 0.12], [x - e * 0.8, y - t * 0.5], [x + s * e * 0.35, y - t, 1], [x + e * 0.8, y - t * 0.45], [x + e, y + t * 0.12]]) : ellipse(x + s * e * 0.5, y - t * 0.3, e, t * 0.6, s * 0.4); };
  const ears = [ear(-1), ear(1)], mane = b.mane && (() => { const [x, y] = K.a, s = H * K.size; return blob([[x - way * s * 0.02, y - s * 0.05], [x + way * s * 0.1, y + s * 0.02], [x + way * s * 0.24, y + s * 0.1], [x + way * s * 0.4, y + s * 0.1, 1], [x + way * s * 0.27, y + s * 0.22], [x + way * s * 0.38, y + s * 0.3, 1], [x + way * s * 0.2, y + s * 0.36], [x + way * s * 0.22, y + s * 0.5, 1], [x + way * s * 0.02, y + s * 0.4], [x - way * s * 0.08, y + s * 0.14]]); })();
  const lock = b.mane && (() => { const [x, y] = faceAt(0, 0), s = H * K.size; return blob([[x - s * 0.05, y - s * 0.03], [x + s * 0.05, y - s * 0.03], [x + s * 0.055, y + s * 0.07], [x + s * 0.03, y + s * 0.17, 1], [x + s * 0.005, y + s * 0.09], [x - s * 0.03, y + s * 0.13, 1], [x - s * 0.05, y + s * 0.05]]); })();
  const T = rest.tail, tail = b.tail && limb([T.a, [(T.a[0] + T.b[0]) / 2 + way * H * 0.1, (T.a[1] + T.b[1]) / 2 - H * 0.06], [T.b[0] + way * H * 0.26, T.b[1] - H * 0.02], [T.b[0] + way * H * 0.4, T.b[1] + H * 0.05]], [0.08, 0.15, 0.15, 0.02].map((v) => v * H * T.size));
  const wash = (s: Surface, shape: Shape | Shape[], color: readonly Hex[], id: string, extra = {}) => s.wash(shape, { color: [...color], opacity: 1, pooling: 0.28, patches: 0.45, seed: id, ...extra });
  const chalk = (s: Surface, area: Shape, within: Shape, color: Hex, id: string, dark = false) => s.hatch(area, { within, color, width: w * (dark ? 1.5 : 2.8), spacing: w * (dark ? 2.6 : 2.7), angle: dark ? -0.8 : 1.1, pressure: 0.5, tooth: 0.85, seed: id });
  const paintLeg = (l: typeof legs.hindFar, id: string, back: boolean) => (s: Surface) => { wash(s, l.shape, back ? c.far : c.coat, id); wash(s, l.foot, c.hoof, id + "foot"); if (back) chalk(s, l.shape, l.shape, c.shade, id + "shade", true); };
  const part = (bones: FrontJoint[], fill: (s: Surface) => void, stiffness = 4): Part<FrontJoint> => ({ bones, fill, stiffness });
  const [chestX, chestY] = spot([L, 0, mid]), size = sizeOf(L) * H;
  const parts: Partial<Record<FrontPieces, Part<FrontJoint>>> = {
    ...(tail ? { tail: part(["tail"], (s) => { wash(s, tail, c.mane, "tail", { rough: 0.7 }); }) } : {}),
    hindFar: part(legs.hindFar.bones, paintLeg(legs.hindFar, "hf", true)), hindNear: part(legs.hindNear.bones, paintLeg(legs.hindNear, "hn", true)),
    rump: part(["rump"], (s) => { wash(s, rump, turned ? c.coat : c.far, "rump"); }),
    torso: part(["rump", "chest"], (s) => { wash(s, flank, turned ? c.coat : c.far, "flank", { mottle: 1 }); if (!turned) chalk(s, flank, flank, c.shade, "flankshade", true); }, 2),
    foreFar: part(legs.foreFar.bones, paintLeg(legs.foreFar, "ff", false)), foreNear: part(legs.foreNear.bones, paintLeg(legs.foreNear, "fn", false)),
    ...(mane ? { mane: part(["neck", "head"], (s) => { wash(s, mane, c.mane, "mane", { rough: 0.7 }); s.hatch(mane, { within: mane, color: c.light, width: w * 1.1, spacing: w * 4.4, angle: 0.4, pressure: 0.42, tooth: 0.9, seed: "manechalk" }); }, 2) } : {}),
    neck: part(["chest", "neck"], (s) => { wash(s, chest, c.coat, "chest", { mottle: 1 }); chalk(s, ellipse(chestX, chestY + size * 0.12, size * F.body * 0.8, size * 0.1), chest, c.shade, "chestshade", true); wash(s, neck, c.coat, "neck", { pooling: 0.1 }); chalk(s, ellipse(chestX - size * F.body * 0.45, chestY - size * 0.08, size * F.body * 0.4, size * 0.13), chest, c.light, "chestlight"); }, 3),
    head: part(["head"], (s) => { wash(s, ears, c.coat, "ears"); wash(s, face, c.coat, "face", { patches: 0.3 }); const [mx, my] = faceAt(0.92, 0); s.wash(ellipse(mx, my, H * F.face.at(-2)![1] * 1.5 * K.end, H * 0.1 * K.end), { within: face, color: c.far[0]!, opacity: 0.75, soft: H * 0.03, seed: "muzzle" }); const [lx, ly] = faceAt(0.48, 0); chalk(s, ellipse(lx, ly, H * 0.035, H * (hoofed ? 0.13 : 0.06), angle(K.a, K.b) - Math.PI / 2), face, c.light, "blaze"); if (lock) wash(s, lock, c.mane, "lock", { rough: 0.5 }); }),
  };
  const order: FrontPieces[] = ["tail", "hindFar", "hindNear", "rump", "torso", "foreFar", "foreNear", "mane", "neck", "head"];
  const sheet = puppet<FrontJoint, FrontPieces, string>(stage, {
    rig, box, anchor: [ox, oy], poses, seed: options.seed!, boil: options.boil ?? 3, ...(options.bare ? { bare: options.bare } : {}), parts: Object.fromEntries(order.filter((n) => parts[n]).map((n) => [n, parts[n]])) as Record<FrontPieces, Part<FrontJoint>>,
    ink(s, on) {
      const lined = (part: FrontPieces, shape: Shape | Shape[], without: Shape[], id: string, k = 1) => s.contour(Array.isArray(shape) ? shape.map((o) => on(part, o)) : on(part, shape), { color: c.line, width: w * k, slip: w * 0.6, wobble: w * 0.6, breaks: 0.12, overshoot: w * 3, vary: 1.4, tooth: 0.34, seed: id, ...(without.length ? { without } : {}) });
      const breast = on("neck", chest), throat = on("neck", neck), skull = on("head", face), side = on("torso", flank), back = on("rump", rump), hair = mane ? [on("mane", mane)] : [], fore = (["foreNear", "foreFar"] as const).flatMap((n) => over(legs[n]).map((o) => on(n, o))), mass = [breast, throat, skull, ...fore];
      if (tail) lined("tail", tail, [back, side, ...mass, ...hair], "tail", 0.85);
      for (const n of ["hindFar", "hindNear"] as const) lined(n, over(legs[n]), [back, side, ...mass], n, 0.85);
      lined("rump", rump, [side, ...mass, ...hair], "rump", 0.9); lined("torso", flank, [back, ...mass, ...hair], "flank", 0.9);
      for (const n of ["foreFar", "foreNear"] as const) { lined(n, legs[n].shape, [breast, throat, skull, on(n, legs[n].foot)], n); lined(n, legs[n].foot, [skull], n + "foot"); }
      lined("neck", chest, [throat, skull, ...hair, ...(turned ? [side] : [])], "chest"); lined("neck", neck, [breast, skull], "neck"); if (mane) lined("mane", mane, [throat, skull], "mane", 0.85);
      ears.forEach((e, i) => lined("head", e, [skull], "ear" + i, 0.9)); lined("head", face, ears.map((e) => on("head", e)), "face"); if (lock) lined("head", lock, [], "lock", 0.7);
      const dot = (p: Point): readonly [number, number] => { const q = on("head", ellipse(p[0], p[1], 1)).pts[0]!; return [q[0], q[1]]; }, [ed, eo] = F.eye, [nd, no] = F.nose;
      if (b.sleepy) for (const k of [-1, 1]) { const [x, y] = faceAt(ed, eo * k * 0.8); s.stroke(on("head", curve([[x - H * 0.035, y - H * 0.004], [x, y + H * 0.014], [x + H * 0.035, y - H * 0.004]])), { color: c.line, width: w * 1.2, tooth: 0.1, seed: "eye" + k }); }
      else s.dabs([dot(faceAt(ed, eo * 0.86)), dot(faceAt(ed, -eo * 0.86))], { color: c.line, size: w * 2.2, squash: 0.7, angle: 1.4, tooth: 0.05, seed: "eyes" });
      s.dabs([dot(faceAt(nd, no)), dot(faceAt(nd, -no))], { color: c.line, size: w * 1.7, squash: 0.65, angle: 1.2, tooth: 0.05, seed: "nostrils" });
    },
  });
  return { sheet, clips: made.clips, stride: Object.fromEntries(Object.entries(made.stride).map(([n, v]) => [n, v * H])) };
}
