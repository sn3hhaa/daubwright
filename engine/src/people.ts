// Construction scaffolds for people. They place joints and landmarks; the drawing stays yours.
import { bad } from "./errors.ts";
import { clamp, lerp } from "./math.ts";
import { blob, limb } from "./shapes.ts";
import type { Shape } from "./types.ts";

type Pt = [number, number];
type Pair = readonly [number, number];
export interface HeadOptions { x: number; y: number; size: number; turn?: number; tilt?: number; nod?: number; jaw?: number; cheeks?: number }
export interface Head {
  size: number; turn: number; tilt: number; at: (u: number, v: number) => Pt; skull: Shape;
  eyes: { left: Pt; right: Pt; width: number; farScale: number; far: "left" | "right" };
  brows: { left: Pt; right: Pt }; nose: { bridge: Pt; tip: Pt; base: Pt }; mouth: { centre: Pt; left: Pt; right: Pt };
  cheeks: { left: Pt; right: Pt }; ears: { left: Pt; right: Pt; hidden: "left" | "right" | null };
  crown: Pt; chin: Pt; nape: Pt; hairline: Pt;
}
type Joint = "neck" | "shL" | "shR" | "elL" | "elR" | "wrL" | "wrR" | "pelvis" | "hipL" | "hipR" | "knL" | "knR" | "anL" | "anR";
export interface FigureOptions {
  x: number; y: number; height: number; heads?: number; build?: number; lean?: number; turn?: number; tilt?: number; nod?: number; shoulders?: number; hips?: number;
  armL?: Pair; armR?: Pair; legL?: Pair; legR?: Pair; seat?: number;
}
export type FigurePart = "neck" | "torso" | "armL" | "armR" | "handL" | "handR" | "legL" | "legR" | "footL" | "footR";
export interface Figure extends Record<FigurePart, Shape> { headSize: number; joints: Record<Joint, Pt>; head: Head }

const rad = (d: number) => (d * Math.PI) / 180;

/**
 * Head landmarks. (x, y) is the head's centre, size its height crown to chin.
 * turn: -0.8 (towards frame left) to 0.8 (right), 0 is front. tilt: degrees, clockwise. nod: -1 up to 1 down.
 */
export function head({ x, y, size, turn = 0, tilt = 0, nod = 0, jaw = 1, cheeks = 1 }: HeadOptions): Head {
  const t = clamp(turn, -0.8, 0.8), a = Math.abs(t), side = t < 0 ? -1 : 1, c = Math.cos(rad(tilt)), s = Math.sin(rad(tilt));
  const at = (px: number, py: number): Pt => [x + (px * c - py * s) * size, y + (px * s + py * c) * size];
  const near = -side, axis = t * 0.27, drop = nod * 0.06;
  const outline: Pt[] = [
    [near * (0.02 + a * 0.05), -0.5], [near * (0.25 + a * 0.07), -0.425], [near * (0.375 + a * 0.05), -0.16], [near * 0.355, 0.1],
    [near * 0.27 * lerp(1, 0.8, a) * jaw, 0.32], [axis * 0.75 + near * 0.12 * jaw, 0.475], [axis * 0.8 + side * 0.1 * jaw, 0.48],
    [side * lerp(0.25, 0.3, a) * jaw, 0.33], [side * lerp(0.35, 0.335, a) * cheeks, 0.12], [side * lerp(0.375, 0.31, a), -0.1], [side * lerp(0.27, 0.25, a), -0.4],
  ];
  const gap = 0.165, eye = (dir: number) => at(axis + dir * gap * (dir === side ? lerp(1, 0.68, a) : 1), 0.03 + drop);
  const L = eye(-1), R = eye(1);
  return {
    size, turn: t, tilt, at,
    skull: blob(outline.map(([px, py]) => at(px, py))),
    eyes: { left: L, right: R, width: 0.13 * size, farScale: lerp(1, 0.72, a), far: side < 0 ? "left" : "right" },
    brows: { left: at(axis - gap, -0.075 + drop), right: at(axis + gap * lerp(1, 0.7, a), -0.075 + drop) },
    nose: { bridge: at(axis * 1.08, -0.01 + drop), tip: at(axis * 1.42, 0.17 + drop), base: at(axis * 1.12, 0.2 + drop) },
    mouth: { centre: at(axis * 1.08, 0.31 + drop * 0.8), left: at(axis - 0.115 * (side < 0 ? lerp(1, 0.7, a) : 1), 0.3 + drop * 0.8), right: at(axis + 0.115 * (side > 0 ? lerp(1, 0.7, a) : 1), 0.3 + drop * 0.8) },
    cheeks: { left: at(axis - 0.2 * (side < 0 ? lerp(1, 0.6, a) : 1), 0.17 + drop), right: at(axis + 0.2 * (side > 0 ? lerp(1, 0.6, a) : 1), 0.17 + drop) },
    ears: { left: at(side > 0 ? -0.37 + a * 0.18 : -0.37, 0.06), right: at(side < 0 ? 0.37 - a * 0.18 : 0.37, 0.06), hidden: a > 0.25 ? (side < 0 ? "left" : "right") : null },
    crown: at(0, -0.5), chin: at(axis * 0.8, 0.49), nape: at(near * 0.16, 0.42), hairline: at(axis * 0.9, -0.3),
  };
}

/**
 * A posed person as joints plus rough limb shapes. (x, y) is the ground point under the hips.
 * Limb angles are absolute degrees from straight down; positive swings towards frame right.
 * seat: hip height above y in px for a seated or perched figure; otherwise the lowest foot rests on y.
 */
export function figure({ x, y, height, heads = 6.5, build = 1, lean = 0, turn = 0, tilt = 0, nod = 0, shoulders = 0, hips = 0,
  armL = [-14, -8], armR = [14, 8], legL = [-5, -2], legR = [5, 2], seat }: FigureOptions): Figure {
  if (![x, y, height].every(Number.isFinite)) bad("figure: x, y and height are required numbers");
  const H = height / heads, legLen = height * 0.47, thigh = legLen * 0.51, shin = legLen * 0.45, torso = height - H * 1.22 - legLen;
  const upper = height * 0.175, fore = height * 0.155, narrow = 1 - Math.abs(turn) * 0.35;
  const step = (p: Pt, d: number, len: number): Pt => [p[0] + Math.sin(rad(d)) * len, p[1] + Math.cos(rad(d)) * len];
  const build2 = (hipY: number): Record<Joint, Pt> => {
    const pelvis: Pt = [x, hipY], neck: Pt = [x + Math.sin(rad(lean)) * torso, hipY - Math.cos(rad(lean)) * torso];
    const sw = H * 0.86 * narrow * build, hw = H * 0.4 * narrow * build, sy = Math.sin(rad(shoulders)) * sw, hy = Math.sin(rad(hips)) * hw;
    const c = Math.cos(rad(lean)), s = Math.sin(rad(lean));
    const shL: Pt = [neck[0] - sw * c, neck[1] - sw * s * 0.6 - sy + H * 0.2], shR: Pt = [neck[0] + sw * c, neck[1] + sw * s * 0.6 + sy + H * 0.2];
    const hipL: Pt = [pelvis[0] - hw, pelvis[1] - hy], hipR: Pt = [pelvis[0] + hw, pelvis[1] + hy];
    const elL = step(shL, armL[0], upper), elR = step(shR, armR[0], upper), wrL = step(elL, armL[1], fore), wrR = step(elR, armR[1], fore);
    const knL = step(hipL, legL[0], thigh), knR = step(hipR, legR[0], thigh), anL = step(knL, legL[1], shin), anR = step(knR, legR[1], shin);
    return { pelvis, neck, shL, shR, hipL, hipR, elL, elR, wrL, wrR, knL, knR, anL, anR };
  };
  let j = build2(y - (seat ?? legLen));
  if (seat === undefined) j = build2(y - legLen + (y - Math.max(j.anL[1], j.anR[1]) - legLen * 0.04));
  const b = H * build, dir = turn < 0 ? -1 : 1;
  const headAt: Pt = [j.neck[0] + Math.sin(rad(lean * 0.7 + tilt * 0.4)) * H * 0.72, j.neck[1] - H * 0.72];
  const hand = (from: Pt, to: Pt) => { const l = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1, d = [(to[0] - from[0]) / l, (to[1] - from[1]) / l]; return limb([to, [to[0] + d[0] * H * 0.2, to[1] + d[1] * H * 0.2], [to[0] + d[0] * H * 0.42, to[1] + d[1] * H * 0.42]], [b * 0.18, b * 0.28, b * 0.15]); };
  const foot = (an: Pt) => limb([[an[0] - dir * H * 0.1, an[1] + H * 0.02], [an[0] + dir * H * 0.22, an[1] + H * 0.08], [an[0] + dir * H * (0.35 + 0.3 * Math.abs(turn)), an[1] + H * 0.12]], [b * 0.26, b * 0.26, b * 0.16]);
  const waist: Pt = [lerp(j.pelvis[0], j.neck[0], 0.42), lerp(j.pelvis[1], j.neck[1], 0.42)];
  return {
    headSize: H, joints: j, head: head({ x: headAt[0], y: headAt[1], size: H, turn, tilt: lean * 0.5 + tilt, nod }),
    neck: limb([[j.neck[0], j.neck[1] + H * 0.18], [headAt[0], headAt[1] + H * 0.25]], [b * 0.44, b * 0.36]),
    torso: blob([[j.shL[0], j.shL[1] - H * 0.12], [j.neck[0], j.neck[1] + H * 0.02], [j.shR[0], j.shR[1] - H * 0.12], [j.shR[0] + b * 0.08, j.shR[1] + H * 0.3], [waist[0] + b * 0.55 * narrow, waist[1]], [j.hipR[0] + b * 0.27, j.hipR[1] + H * 0.12], [j.pelvis[0], j.pelvis[1] + H * 0.3], [j.hipL[0] - b * 0.27, j.hipL[1] + H * 0.12], [waist[0] - b * 0.55 * narrow, waist[1]], [j.shL[0] - b * 0.08, j.shL[1] + H * 0.3]]),
    armL: limb([j.shL, j.elL, j.wrL], [b * 0.44, b * 0.33, b * 0.23]), armR: limb([j.shR, j.elR, j.wrR], [b * 0.44, b * 0.33, b * 0.23]),
    handL: hand(j.elL, j.wrL), handR: hand(j.elR, j.wrR),
    legL: limb([j.hipL, j.knL, j.anL], [b * 0.62, b * 0.45, b * 0.28]), legR: limb([j.hipR, j.knR, j.anR], [b * 0.62, b * 0.45, b * 0.28]),
    footL: foot(j.anL), footR: foot(j.anR),
  };
}
