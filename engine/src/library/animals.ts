// Four-legged animals as joints and shapes, posed by angles, and one way to paint them in the default look.
import { mix, tint } from "../colour.ts";
import { bad } from "../errors.ts";
import { clamp, lerp } from "../math.ts";
import { blob, curve, limb, poly, union } from "../shapes.ts";
import type { Hex, Point, Shape, Surface } from "../types.ts";

type Pt = [number, number];
/** Upper, middle and lower segment, in degrees from straight down; positive swings towards the head. */
export type LegPose = readonly [upper: number, middle: number, lower: number];
export interface AnimalPose { pitch: number; arch: number; neck: number; head: number; tail: number; foreNear: LegPose; foreFar: LegPose; hindNear: LegPose; hindFar: LegPose }
export interface AnimalBuild {
  /** Shares of the body length. */
  leg: number; girth: number; neck: number; head: number; muzzle: number; bone: number; ear: number; earTurn: number; tail: number; tuft: number; horns: number; hoof: boolean;
}

export const animalPoses = {
  stand: { pitch: 0, arch: 0, neck: 52, head: 12, tail: 60, foreNear: [2, 0, 0], foreFar: [12, 4, 0], hindNear: [22, -26, -2], hindFar: [30, -20, 4] },
  walk: { pitch: 0, arch: 0, neck: 48, head: 14, tail: 50, foreNear: [26, 14, 4], foreFar: [-14, -26, -40], hindNear: [-2, -44, -22], hindFar: [44, -12, 4] },
  leap: { pitch: -20, arch: 0.03, neck: 40, head: 6, tail: 74, foreNear: [84, 52, 20], foreFar: [66, 6, -34], hindNear: [-28, -64, -38], hindFar: [-6, -52, -26] },
  run: { pitch: -4, arch: 0.02, neck: 30, head: 10, tail: 40, foreNear: [62, 34, 14], foreFar: [-6, -48, -74], hindNear: [-24, -66, -44], hindFar: [46, -8, 24] },
  gather: { pitch: 8, arch: 0.1, neck: 34, head: 10, tail: 24, foreNear: [-16, -52, -74], foreFar: [8, -30, -60], hindNear: [58, -14, 22], hindFar: [76, 6, 40] },
  land: { pitch: 24, arch: 0.05, neck: 58, head: -2, tail: 80, foreNear: [18, 10, 4], foreFar: [40, 22, 10], hindNear: [-50, -96, -58], hindFar: [-30, -82, -44] },
} satisfies Record<string, AnimalPose>;

export const animalBuilds = {
  goat: { leg: 0.76, girth: 0.46, neck: 0.36, head: 0.43, muzzle: 0.76, bone: 1.12, ear: 0.135, earTurn: 4, tail: 0.17, tuft: 1, horns: 0.13, hoof: true },
  fox: { leg: 0.7, girth: 0.32, neck: 0.3, head: 0.4, muzzle: 1.12, bone: 0.8, ear: 0.24, earTurn: -10, tail: 0.75, tuft: 2.6, horns: 0, hoof: false },
  deer: { leg: 1.12, girth: 0.38, neck: 0.58, head: 0.36, muzzle: 1, bone: 0.78, ear: 0.24, earTurn: 14, tail: 0.14, tuft: 1, horns: 0, hoof: true },
  dog: { leg: 0.74, girth: 0.36, neck: 0.32, head: 0.38, muzzle: 1, bone: 1.05, ear: 0.2, earTurn: 60, tail: 0.5, tuft: 0.7, horns: 0, hoof: false },
} satisfies Record<string, AnimalBuild>;

export interface AnimalOptions {
  /** Where the middle of the body sits, and shoulder-to-rump length in design px. */
  x: number; y: number; length: number;
  pose?: keyof typeof animalPoses | AnimalPose; build?: keyof typeof animalBuilds | AnimalBuild;
  /** 1 faces frame right, -1 frame left. */
  facing?: 1 | -1;
}
export interface Animal {
  body: Shape; far: Shape[]; hooves: Shape[]; farHooves: Shape[]; tail: Shape; ears: Shape[]; earInner: Shape; horns: Shape[]; folds: Shape[]; underside: Shape; light: Shape;
  eye: Pt; cheek: Pt; nose: Pt; mouth: Shape; length: number; at: (u: number, v: number) => Pt;
}

/** Blend two poses, for in-between frames. */
export function mixPose(a: AnimalPose, b: AnimalPose, t: number): AnimalPose {
  const leg = (p: LegPose, q: LegPose): LegPose => [lerp(p[0], q[0], t), lerp(p[1], q[1], t), lerp(p[2], q[2], t)];
  return { pitch: lerp(a.pitch, b.pitch, t), arch: lerp(a.arch, b.arch, t), neck: lerp(a.neck, b.neck, t), head: lerp(a.head, b.head, t), tail: lerp(a.tail, b.tail, t), foreNear: leg(a.foreNear, b.foreNear), foreFar: leg(a.foreFar, b.foreFar), hindNear: leg(a.hindNear, b.hindNear), hindFar: leg(a.hindFar, b.hindFar) };
}

const rad = (d: number) => (d * Math.PI) / 180;

export function animal({ x, y, length, pose = "stand", build = "goat", facing = 1 }: AnimalOptions): Animal {
  const p: AnimalPose = typeof pose === "string" ? animalPoses[pose] : pose, b: AnimalBuild = typeof build === "string" ? animalBuilds[build] : build;
  if (!p || !b) bad("animal: unknown pose or build");
  if (![x, y, length].every(Number.isFinite) || !(length > 0)) bad("animal: x, y and length are required numbers");
  const cp = Math.cos(rad(p.pitch)), sp = Math.sin(rad(p.pitch)), g = b.girth, thick = b.bone;
  // Body space: the head end is +u, down is +v, one unit is the body length.
  const raw = (u: number, v: number): Pt => [x + (u * cp - v * sp) * length * facing, y + (u * sp + v * cp) * length];
  const free = ([px, py]: Pt, u: number, v: number): Pt => [px + u * length * facing, py + v * length];
  const px = (pts: readonly (readonly [number, number, (0 | 1)?])[]): Point[] => pts.map(([u, v, c]) => [...raw(u, v), c ?? 0] as unknown as Point);
  const a = p.arch;
  const trunk = blob(px([[0.5, -0.12], [0.33, -g * 0.52], [0.05, -g * 0.42 - a], [-0.24, -g * 0.5 - a * 0.7], [-0.44, -g * 0.36], [-0.53, -0.02], [-0.44, g * 0.4], [-0.16, g * 0.36 - a * 0.35], [0.14, g * 0.5 - a * 0.2], [0.4, g * 0.46], [0.53, 0.06]]));
  const leg = (root: Pt, angles: LegPose, hind: boolean) => {
    const l = b.leg, seg = hind ? [0.34 * l, 0.33 * l, 0.27 * l] : [0.32 * l, 0.29 * l, 0.26 * l], pts: Pt[] = [root], dirs: Pt[] = [];
    angles.forEach((d, i) => { const q = pts[i]!, u = Math.sin(rad(d)), v = Math.cos(rad(d)); dirs.push([u, v]); pts.push(free(q, u * seg[i]!, v * seg[i]!)); });
    const w = (hind ? [0.36, 0.235, 0.105, 0.088] : [0.25, 0.165, 0.1, 0.084]).map((v) => v * length * thick), end = pts[3]!, [u, v] = dirs[2]!, mid: Pt = [lerp(pts[1]![0], pts[2]![0], 0.55), lerp(pts[1]![1], pts[2]![1], 0.55)];
    const shape = limb([pts[0]!, pts[1]!, mid, pts[2]!, end], [w[0]!, w[1]!, lerp(w[1]!, w[2]!, 0.75), w[2]!, w[3]!], { cap: 0.35 }), s = 0.05 * thick, n: Pt = [v, -u];
    const back = free(end, -n[0] * s - u * 0.03, -n[1] * s - v * 0.03), front = free(end, n[0] * s - u * 0.03, n[1] * s - v * 0.03);
    const foot = b.hoof
      ? poly([back, front, free(end, n[0] * s * 1.45 + u * 0.1, n[1] * s * 1.45 + v * 0.1), free(end, -n[0] * s * 0.75 + u * 0.085, -n[1] * s * 0.75 + v * 0.085)], { round: 0.012 * length })
      : limb([free(end, -n[0] * 0.02, -n[1] * 0.02), free(end, n[0] * 0.04 + u * 0.04, n[1] * 0.04 + v * 0.04), free(end, n[0] * 0.1 + u * 0.05, n[1] * 0.1 + v * 0.05)], [0.08 * length, 0.095 * length, 0.05 * length]);
    return { shape, foot, joints: pts };
  };
  const shoulder = raw(0.32, g * 0.16), hip = raw(-0.32, g * 0.02);
  const foreNear = leg(shoulder, p.foreNear, false), hindNear = leg(hip, p.hindNear, true), foreFar = leg(raw(0.38, g * 0.16), p.foreFar, false), hindFar = leg(raw(-0.27, g * 0.06), p.hindFar, true);

  const na = rad(90 - p.neck), base = raw(0.36, -g * 0.12), poll = free(base, Math.sin(na) * b.neck, -Math.cos(na) * b.neck);
  const neck = limb([raw(0.24, -0.02), [lerp(base[0], poll[0], 0.42), lerp(base[1], poll[1], 0.42)], poll], [g * 0.98 * length, 0.27 * length, 0.2 * length]);
  const hs = b.head * length, hr = rad(p.head), hc = Math.cos(hr), hq = Math.sin(hr), m = b.muzzle, centre = free(poll, 0.07, -0.015);
  const at = (u: number, v: number): Pt => [centre[0] + (u * hc - v * hq) * hs * facing, centre[1] + (u * hq + v * hc) * hs];
  const skull = blob([at(-0.42, -0.12), at(-0.2, -0.34), at(0.08, -0.31), at(0.34 * m, -0.08), at(0.58 * m, 0.06), at(0.66 * m, 0.17), at(0.56 * m, 0.29), at(0.32 * m, 0.3), at(0.04, 0.3), at(-0.28, 0.24)]);
  const ear = (u: number, v: number, d: number, size: number) => { const r = rad(d + b.earTurn), e = (f: number, k: number): Pt => at(u + (Math.sin(r) * f + Math.cos(r) * k) * size, v + (-Math.cos(r) * f + Math.sin(r) * k) * size); return blob([[...e(-0.1, -0.2), 0], [...e(0.5, -0.36), 0], [...e(1.15, 0.02), 1], [...e(0.55, 0.32), 0], [...e(0, 0.24), 0]] as unknown as Point[]); };
  const es = (b.ear / b.head) * 1.35, near = ear(-0.24, -0.22, -24, es), farEar = ear(-0.02, -0.28, 12, es * 0.85);
  const horns = b.horns ? [limb([at(-0.08, -0.3), at(-0.12, -0.3 - b.horns * 1.6), at(-0.2, -0.3 - b.horns * 2.9)], [hs * 0.13, hs * 0.1, hs * 0.02])] : [];

  const ta = rad(p.tail), root = raw(-0.48, -g * 0.24), tl = b.tail * length, dir = (k: number, w = 0): Pt => [root[0] - (Math.cos(ta + w) * tl * k) * facing, root[1] - Math.sin(ta + w) * tl * k];
  const tail = b.tail > 0.3 ? limb([root, dir(0.35, -0.2), dir(0.75, 0.1), dir(1.05, 0.3)], [0.09 * length, 0.09 * length * b.tuft, 0.1 * length * b.tuft, 0.02 * length])
    : blob([[...raw(-0.44, -g * 0.36), 0], [...dir(0.8, 0.42), 0], [...dir(1.25, 0.3), 1], [...dir(1.0, 0.1), 1], [...dir(1.3, -0.06), 1], [...dir(0.95, -0.22), 1], [...dir(1.05, -0.5), 1], [...raw(-0.5, -g * 0.02), 0]] as unknown as Point[]);
  const body = union([trunk, neck, skull, foreNear.shape, hindNear.shape, foreNear.foot, hindNear.foot], { smooth: 0.008 * length });
  const knee = hindNear.joints[1]!, elbow = foreNear.joints[1]!;
  const side = (from: Pt, to: Pt, k: number, w: number): Pt => { const dx = to[0] - from[0], dy = to[1] - from[1], l = Math.hypot(dx, dy) || 1; return [lerp(from[0], to[0], k) + (dy / l) * w * length * facing, lerp(from[1], to[1], k) - (dx / l) * w * length * facing]; };
  return {
    body, far: [foreFar.shape, hindFar.shape], hooves: [foreNear.foot, hindNear.foot], farHooves: [foreFar.foot, hindFar.foot], tail, ears: [farEar, near], horns, length, at,
    earInner: ear(-0.235, -0.27, -24, es * 0.6),
    folds: [
      curve([side(hip, knee, 0.25, 0.165 * thick), side(hip, knee, 0.75, 0.15 * thick), side(hip, knee, 1.12, 0.1 * thick)]),
      curve([side(shoulder, elbow, 0.2, -0.13 * thick), side(shoulder, elbow, 0.62, -0.115 * thick), side(shoulder, elbow, 1.05, -0.085 * thick)]),
      curve([raw(0.3, -g * 0.36), raw(0.37, -g * 0.12)]),
    ],
    underside: blob(px([[-0.24, g * 0.1], [0.1, g * 0.22], [0.36, g * 0.2], [0.34, g * 0.6], [0, g * 0.6], [-0.3, g * 0.5]])),
    light: blob(px([[0.28, -g * 0.46], [0, -g * 0.36 - a], [-0.3, -g * 0.42 - a * 0.6], [-0.36, -g * 0.16], [0, -g * 0.06 - a * 0.4], [0.24, -g * 0.12]])),
    eye: at(0.12, -0.05), cheek: at(-0.08, 0.1), nose: at(0.6 * m, 0.13), mouth: curve([at(0.63 * m, 0.2), at(0.5 * m, 0.21), at(0.4 * m, 0.17)]),
  };
}

export interface AnimalPaint { coat: readonly Hex[]; line: Hex; shade?: Hex; cheek?: Hex | null; light?: Hex; /** Pale rim left between the animal and the ground; null for none. */ halo?: Hex | null; lineWidth?: number; seed?: string }

/** Pale or strong flat coat, brushed light, far legs hatched in the line's colour, one loose contour. */
export function paintAnimal(s: Surface, a: Animal, { coat, line, shade = mix(line, "#4a86d0", 0.35), cheek = "#e8506a", light = "#fbf8f4", halo = "#f3ecd2", lineWidth = clamp(a.length * 0.019, 1.6, 9), seed = "animal" }: AnimalPaint): void {
  const w = lineWidth, id = (n: string) => seed + "/" + n, ink = [line, tint(line, { l: 0.08, c: 1.2 })], dark = coat.map((c) => tint(c, { l: -0.05, c: 1.2 })), L = a.length;
  const wet = { pooling: 0.12, rough: 0.12, wobble: L * 0.004 };
  if (halo) s.contour([a.body, a.tail, ...a.far, a.ears[1]!], { color: halo, width: w * 3.4, slip: w * 0.8, breaks: 0.16, vary: 0.8, tooth: 0.45, pressure: 0.8, opacity: 0.85, seed: id("halo") });
  s.wash(a.far, { color: dark, ...wet, seed: id("far") });
  a.far.forEach((leg, i) => s.hatch(leg, { color: shade, within: leg, width: w * 1.15, spacing: w * 1.25, angle: 1.15, tooth: 0.45, pressure: 0.85, seed: id("fh" + i) }));
  s.wash(a.farHooves, { color: [line, shade], ...wet, seed: id("fhoof") });
  s.contour(a.far, { color: ink, width: w * 0.9, seed: id("fc") });
  s.wash([a.tail, a.ears[0]!, ...a.horns], { color: coat, ...wet, seed: id("tail") });
  s.hatch(a.ears[0]!, { color: shade, width: w, spacing: w * 1.1, tooth: 0.4, pressure: 0.9, angle: 1.2, seed: id("eh") });
  s.contour([a.tail, a.ears[0]!, ...a.horns], { color: ink, width: w * 0.9, seed: id("tc") });
  s.wash(a.body, { color: coat, ...wet, patches: 0.45, angle: 0.9, seed: id("body") });
  s.hatch(a.light, { color: light, within: a.body, width: w * 3, spacing: w * 1.9, angle: 1.0, tooth: 0.85, pressure: 0.62, seed: id("light") });
  s.hatch(a.underside, { color: shade, within: a.body, width: w * 0.8, spacing: w * 1.15, angle: 1.1, tooth: 0.75, pressure: 0.5, fade: 0.7, seed: id("under") });
  s.wash(a.hooves, { color: [line, shade], ...wet, opacity: 0.92, seed: id("hoof") });
  s.contour(a.body, { color: ink, width: w, slip: w * 0.4, overshoot: w * 4, seed: id("line") });
  s.wash(a.ears[1]!, { color: coat, ...wet, seed: id("ear") });
  s.hatch(a.earInner, { color: shade, width: w * 0.8, spacing: w * 0.8, tooth: 0.4, angle: 1.3, seed: id("inner") });
  s.contour(a.ears[1]!, { color: line, width: w * 0.85, seed: id("ec") });
  s.stroke(a.folds, { color: ink, width: w * 0.95, tooth: 0.3, seed: id("fold") });
  s.stroke(a.mouth, { color: line, width: w * 0.7, tooth: 0.2, seed: id("mouth") });
  s.dabs([a.eye], { color: line, size: [w * 2, w * 2.1], squash: 0.75, angle: 1.4, seed: id("eye") });
  s.dabs([a.nose], { color: line, size: [w * 1.3, w * 1.4], seed: id("nose") });
  if (cheek) { s.dabs([a.cheek], { color: mix(cheek, "#f4a0a0", 0.4), size: L * 0.1, squash: 0.95, tooth: 0.1, seed: id("cheek") }); s.dabs([a.cheek], { color: cheek, size: L * 0.05, squash: 0.95, tooth: 0.1, seed: id("cheek2") }); }
}
