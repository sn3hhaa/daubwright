// Rough shapes and landmarks for four-legged animals and birds seen from the side. The drawing stays yours; animals.ts has a painted one.
import { bad } from "../errors.ts";
import { blob, curve, limb } from "../shapes.ts";
import type { Point, Shape } from "../types.ts";

type Pt = [number, number];
type Leg = "frontNear" | "frontFar" | "hindNear" | "hindFar";
const rad = (d: number) => (d * Math.PI) / 180;
export interface QuadrupedBuild { length: number; girth: number; leg: number; neck: number; neckWide: number; head: number; skull: number; muzzle: number; ear: number; tail: number; foot: number; round?: number; trunk?: number }
export interface QuadrupedStance extends Record<Leg, readonly number[]> { pitch: number; neck: number; nose: number }
export interface QuadrupedOptions { x: number; y: number; height: number; build?: string | (Partial<QuadrupedBuild> & { like?: string }); stance?: string | (Partial<QuadrupedStance> & { like?: string }); facing?: 1 | -1; lift?: number }
export interface Quadruped extends Record<Leg | "body" | "neck" | "head" | "earNear" | "earFar" | "tail", Shape> { trunk?: Shape; feet: Record<Leg, Shape>; joints: { shoulder: Pt; hip: Pt; legs: Record<Leg, Pt[]> }; eye: Pt; cheek: Pt; nose: Pt; mouth: Pt[]; headAt: (along: number, up: number) => Pt }
export interface BirdOptions { x: number; y: number; height: number; facing?: 1 | -1; lean?: number; wing?: "folded" | "up" | "down"; leg?: number; neck?: number; beak?: number; tail?: number; plump?: number; look?: number; lift?: number }
export interface Bird extends Record<"body" | "head" | "neck" | "tail" | "wing" | "belly", Shape> { joints: { shoulder: Pt; centre: Pt }; hips: Pt[]; beak: { upper: Shape; lower: Shape }; legs: Shape[]; feet: Pt[]; eye: Pt; cheek: Pt; wingRoot: Pt; headAt: (u: number, v: number) => Pt }

// Proportions as shares of shoulder height: length chest to rump, girth, leg width, neck and head length, muzzle, ear, tail, foot.
const BUILDS: Record<string, QuadrupedBuild> = {
  dog: { length: 1.05, girth: 0.42, leg: 0.13, neck: 0.3, neckWide: 0.27, head: 0.36, skull: 0.25, muzzle: 0.13, ear: 0.2, tail: 0.55, foot: 0.13 },
  cat: { length: 1.25, girth: 0.42, leg: 0.12, neck: 0.18, neckWide: 0.26, head: 0.33, skull: 0.31, muzzle: 0.12, ear: 0.17, tail: 0.95, foot: 0.12 },
  horse: { length: 1.0, girth: 0.42, leg: 0.1, neck: 0.5, neckWide: 0.24, head: 0.44, skull: 0.2, muzzle: 0.13, ear: 0.13, tail: 0.6, foot: 0.11 },
  deer: { length: 0.92, girth: 0.34, leg: 0.075, neck: 0.46, neckWide: 0.15, head: 0.32, skull: 0.17, muzzle: 0.09, ear: 0.2, tail: 0.15, foot: 0.07 },
  goat: { length: 1.0, girth: 0.44, leg: 0.1, neck: 0.32, neckWide: 0.2, head: 0.35, skull: 0.2, muzzle: 0.12, ear: 0.19, tail: 0.16, foot: 0.1 },
  bear: { length: 1.3, girth: 0.66, leg: 0.21, neck: 0.16, neckWide: 0.42, head: 0.44, skull: 0.38, muzzle: 0.17, ear: 0.13, tail: 0.05, foot: 0.17, round: 1 },
  elephant: { length: 1.0, girth: 0.62, leg: 0.2, neck: 0.12, neckWide: 0.42, head: 0.4, skull: 0.46, muzzle: 0.2, ear: 0.44, tail: 0.4, foot: 0.1, trunk: 0.85 },
};
// Leg angles in degrees from straight down, positive forwards. Front leg: upper, lower. Hind leg: thigh, shank, foot.
const STANCES: Record<string, QuadrupedStance> = {
  stand: { frontNear: [4, -2], frontFar: [10, 0], hindNear: [18, -30, 6], hindFar: [8, -34, 2], pitch: 0, neck: 48, nose: -28 },
  walk: { frontNear: [26, 14], frontFar: [-16, -34], hindNear: [-4, -44, -16], hindFar: [36, -16, 14], pitch: 0, neck: 40, nose: -30 },
  stretch: { frontNear: [68, 60], frontFar: [52, 50], hindNear: [-46, -66, -58], hindFar: [-34, -58, -46], pitch: 3, neck: 28, nose: -14 },
  gather: { frontNear: [30, -72], frontFar: [48, -46], hindNear: [44, -8, 30], hindFar: [60, 6, 44], pitch: -4, neck: 38, nose: -30 },
  graze: { frontNear: [12, 4], frontFar: [-8, -12], hindNear: [16, -30, 6], hindFar: [4, -36, 0], pitch: -6, neck: -46, nose: -72 },
};

/**
 * A four-legged animal from the side, as joints plus rough shapes. (x, y) is the ground under its middle, height its shoulder height.
 * build: a name from BUILDS or your own numbers over one: { like: "dog", ear: 0.4 }. stance: a name from STANCES or an object over one.
 * facing: 1 looks towards frame right, -1 left. lift raises it off the ground by that many px.
 */
export function quadruped({ x, y, height, build = "dog", stance = "stand", facing = 1, lift = 0 }: QuadrupedOptions): Quadruped {
  if (![x, y, height].every(Number.isFinite)) bad("quadruped: x, y and height are required numbers");
  const pick = <T extends object>(table: Record<string, T>, v: string | (Partial<T> & { like?: string }), base: string, who: string): T => { const name = typeof v === "string" ? v : v.like ?? base; if (!table[name]) bad("quadruped: unknown " + who + " \"" + name + "\". Known: " + Object.keys(table).join(", ")); return typeof v === "string" ? table[name]! : { ...table[name]!, ...v }; };
  const b = pick(BUILDS, build, "dog", "build"), s = pick(STANCES, stance, "stand", "stance"), H = height, F = facing < 0 ? -1 : 1;
  const go = (p: Pt, d: number, len: number): Pt => [p[0] + Math.sin(rad(d)) * len * F, p[1] + Math.cos(rad(d)) * len], tilt = rad(s.pitch), half = (b.length * H) / 2 - b.girth * H * 0.3;
  const at = (hy: number) => {
    const shoulder: Pt = [x + F * half * Math.cos(tilt), hy - half * Math.sin(tilt)], hip: Pt = [x - F * half * Math.cos(tilt), hy + half * Math.sin(tilt)];
    const drop = b.girth * H * 0.18, reach = H * (1 - b.girth * 0.5) - drop, legs = {} as Record<Leg, Pt[]>;
    for (const [k, off] of [["frontFar", 0.05], ["frontNear", -0.03]] as const) { const top: Pt = [shoulder[0] + F * off * H, shoulder[1] + drop], el = go(top, s[k][0], reach * 0.5), wr = go(el, s[k][1], reach * 0.5); legs[k] = [top, el, wr]; }
    for (const [k, off] of [["hindFar", 0.04], ["hindNear", -0.03]] as const) { const top: Pt = [hip[0] + F * off * H, hip[1] + drop * 0.6], kn = go(top, s[k][0], reach * 0.42), ho = go(kn, s[k][1], reach * 0.4), ft = go(ho, s[k][2], reach * 0.3); legs[k] = [top, kn, ho, ft]; }
    return { shoulder, hip, legs };
  };
  let j = at(y - H * 0.7);
  const low = Math.max(...Object.values(j.legs).map((l) => l[l.length - 1][1]));
  j = at(y - H * 0.7 + (y - low) - H * 0.03 - lift);
  const g = b.girth * H, { shoulder, hip, legs } = j, w = b.leg * H, up = [Math.sin(tilt) * F, -Math.cos(tilt)], along = [Math.cos(tilt) * F, -Math.sin(tilt)];
  const on = (p: Pt, a: number, u: number): Pt => [p[0] + along[0] * a * g + up[0] * u * g, p[1] + along[1] * a * g + up[1] * u * g], mid: Pt = [(shoulder[0] + hip[0]) / 2, (shoulder[1] + hip[1]) / 2];
  const body = blob([on(shoulder, 0.42, -0.05), on(shoulder, 0.2, 0.5), on(mid, 0, 0.42), on(hip, 0, 0.5), on(hip, -0.42, 0.18), on(hip, -0.36, -0.3), on(mid, 0, -0.42), on(shoulder, 0.1, -0.56)]);
  const root = on(shoulder, 0.16, 0.2), dir = (deg: number): Pt => [Math.cos(rad(deg)) * F, -Math.sin(rad(deg))], n = dir(s.neck), poll: Pt = [root[0] + n[0] * b.neck * H, root[1] + n[1] * b.neck * H], f = dir(s.nose), q = [f[1] * F, -f[0] * F];
  const hd = (a: number, u: number): Pt => [poll[0] + f[0] * a * H + q[0] * u * H, poll[1] + f[1] * a * H + q[1] * u * H], L = b.head, K = b.skull, M = b.muzzle;
  const skull = blob([hd(-K * 0.42, 0.02), hd(-K * 0.1, K * 0.5), hd(L * 0.38, K * 0.4), hd(L * 0.62, M * 0.62), hd(L * 0.8, M * 0.42), hd(L * 0.82, -M * 0.35), hd(L * 0.6, -M * 0.62), hd(L * 0.2, -K * 0.55), hd(-K * 0.25, -K * 0.42)]);
  const lobe = (a: number, r: number) => blob([0, 1, 2, 3, 4, 5].map((i) => hd(a + Math.cos(i * 1.047) * r * 0.5, K * 0.42 + b.ear * 0.3 + Math.sin(i * 1.047) * r * 0.55)));
  const flap = (a: number) => blob([hd(a + 0.02, K * 0.42), hd(a - b.ear * 0.45, K * 0.5), hd(a - b.ear * 0.95, K * 0.2), hd(a - b.ear * 0.85, -K * 0.45), hd(a - b.ear * 0.4, -K * 0.85), hd(a - 0.02, -K * 0.3)]);
  const ear = (a: number, lean: number) => b.trunk ? flap(a + lean * 2) : b.round ? lobe(a - K * 0.12 + lean * 3, b.ear) : limb([hd(a, K * 0.36), hd(a - b.ear * 0.1 + lean * 0.5, K * 0.36 + b.ear * 0.6), hd(a - b.ear * 0.3 + lean, K * 0.36 + b.ear * 1.05)], [K * H * 0.32, K * H * 0.36, K * H * 0.06], { cap: 0.3 });
  const foot = (leg: Pt[]) => { const e = leg[leg.length - 1]!; return limb([[e[0] - F * w * 0.25, e[1] - w * 0.05], [e[0] + F * b.foot * H * 0.75, e[1] + w * 0.12]], [w * 0.8, w * 0.62], { cap: 0.35 }); };
  const rump = on(hip, -0.38, 0.3), t = b.tail * H, out = { joints: j, body, neck: limb([on(shoulder, -0.02, 0.02), root, poll], [g * 0.8, (g * 0.8 + b.neckWide * H) / 2, b.neckWide * H * 0.92]), head: skull, earNear: ear(-K * 0.05, 0), earFar: ear(K * 0.18, 0.03), tail: limb([rump, [rump[0] - F * t * 0.4, rump[1] + t * 0.12], [rump[0] - F * t * 0.62, rump[1] + t * 0.75]], [w * 0.7, w * 0.6, w * 0.3]) } as unknown as Quadruped;
  for (const k of ["frontNear", "frontFar"] as const) out[k] = limb(legs[k], [w * 1.75, w * 1.05, w * 0.8]);
  for (const k of ["hindNear", "hindFar"] as const) out[k] = limb(legs[k], [g * 0.72, w * 1.35, w * 0.85, w * 0.8]);
  out.feet = { frontNear: foot(legs.frontNear), frontFar: foot(legs.frontFar), hindNear: foot(legs.hindNear), hindFar: foot(legs.hindFar) };
  if (b.trunk) { const tip = hd(L * 0.7, 0), T = b.trunk * H; out.trunk = limb([hd(L * 0.42, 0), tip, [tip[0] + F * T * 0.12, tip[1] + T * 0.42], [tip[0] + F * T * 0.08, tip[1] + T * 0.74], [tip[0] + F * T * 0.26, tip[1] + T * 0.84]], [K * H * 0.7, M * H * 0.95, M * H * 0.7, M * H * 0.52, M * H * 0.42]); }
  return { ...out, eye: hd(L * 0.24, K * 0.12), cheek: hd(L * 0.2, -K * 0.16), nose: hd(L * 0.8, M * 0.12), mouth: [hd(L * 0.78, -M * 0.2), hd(L * 0.6, -M * 0.28), hd(L * 0.46, -M * 0.16)], headAt: hd };
}

/**
 * A bird from the side. (x, y) is the ground or perch under its feet, height from there to the crown when upright.
 * lean: degrees of the body from upright, towards the beak (40 perching, 75 walking, 90 flying). wing: "folded", "up" or "down".
 * leg, neck, beak and tail are shares of height: a heron is { leg: 0.42, neck: 0.36, beak: 0.2 }, a sparrow the defaults.
 */
export function bird({ x, y, height, facing = 1, lean = 45, wing = "folded", leg = 0.16, neck = 0.08, beak = 0.1, tail = 0.38, plump = 1, look = 0, lift = 0 }: BirdOptions): Bird {
  if (![x, y, height].every(Number.isFinite)) bad("bird: x, y and height are required numbers");
  if (!["folded", "up", "down"].includes(wing)) bad("bird: wing is folded, up or down");
  const F = facing < 0 ? -1 : 1, H = height, size = H * (1 - leg - neck) * 0.72, a = rad(lean), ax = [Math.sin(a) * F, -Math.cos(a)], back = [-Math.cos(a) * F, -Math.sin(a)];
  const c: Pt = [x + ax[0] * size * 0.1, y - lift - leg * H - size * 0.36], on = (u: number, v: number): Pt => [c[0] + ax[0] * u * size + back[0] * v * size, c[1] + ax[1] * u * size + back[1] * v * size], fat = 0.3 * plump;
  const body = blob([on(0.5, 0), on(0.3, fat * 0.8), on(-0.1, fat * 0.92), on(-0.5, fat * 0.42), on(-0.56, 0), on(-0.34, -fat * 0.7), on(0.05, -fat * 1.12), on(0.36, -fat * 0.8)]);
  const r = size * 0.23, base = on(0.42, fat * 0.15), hx = base[0] + ax[0] * neck * H * 0.4 + F * r * 0.25, hy = base[1] - neck * H - r * 0.55, turn = rad(look), h = (u: number, v: number): Pt => [hx + (Math.cos(turn) * u * F + Math.sin(turn) * v * F) * r, hy + (Math.sin(turn) * u - Math.cos(turn) * v) * r], bk = (beak * H) / r;
  const root = on(0.22, fat * 0.35), span = size * 1.15, feather = wing === "folded"
    ? blob([on(0.3, fat * 0.35), on(0.1, fat * 0.72), on(-0.35, fat * 0.7), [...on(-0.78, fat * 0.34), 1] as Point, on(-0.3, -fat * 0.1), on(0.08, -fat * 0.28)])
    : (() => { const d = wing === "up" ? -1 : 1, p = (u: number, v: number): Pt => [root[0] - F * u * span, root[1] + d * v * span]; return blob([[...p(-0.12, 0), 1] as Point, p(-0.1, 0.45), p(0.12, 0.88), [...p(0.42, 1.12), 1] as Point, p(0.46, 0.76), p(0.52, 0.42), [...p(0.42, 0.04), 1] as Point]); })();
  const hip = on(-0.08, -fat * 0.75), legs = [-0.06, 0.08].map((o): [Pt, Pt, Pt] => { const top: Pt = [hip[0] + o * size * F, hip[1]], foot: Pt = [x + F * o * size * 1.5, y - lift], knee: Pt = [(top[0] + foot[0]) / 2 - F * leg * H * 0.16, (top[1] + foot[1]) / 2]; return [top, knee, foot]; });
  return {
    joints: { shoulder: base, centre: c }, hips: legs.map((l) => l[0]), belly: blob([on(0.3, -fat * 0.95), on(0.02, -fat * 0.25), on(-0.45, -fat * 0.1), on(-0.4, -fat * 0.75), on(0.05, -fat * 1.15)]),
    body, head: blob([h(1, 0.05), h(0.55, 0.82), h(-0.35, 0.92), h(-0.98, 0.1), h(-0.6, -0.78), h(0.45, -0.8)]), neck: limb([on(0.28, 0), base, [hx - F * r * 0.2, hy + r * 0.2]], [size * 0.44, size * 0.3, r * 1.35]),
    beak: { upper: blob([[...h(0.86, 0.36), 1] as Point, h(0.9 + bk * 0.5, 0.24), [...h(0.9 + bk, -0.08), 1] as Point, [...h(0.86, -0.06), 1] as Point]), lower: blob([[...h(0.86, -0.06), 1] as Point, [...h(0.9 + bk * 0.82, -0.1), 1] as Point, [...h(0.8, -0.36), 1] as Point]) },
    tail: limb([on(-0.42, fat * 0.18), on(-0.5 - (tail * H) / size, fat * 0.2)], [size * 0.2, size * 0.26], { cap: 0.12 }), wing: feather, legs: legs.map((l) => curve(l)), feet: legs.map((l) => l[2]),
    eye: h(0.36, 0.22), cheek: h(0.12, -0.3), headAt: h, wingRoot: root,
  };
}
