// Painting people over the head and figure constructions: enough to look like someone, with every colour and feature open to change.
import { mix, tint } from "../colour.ts";
import { lerp } from "../math.ts";
import { blob, curve, ellipse, limb } from "../shapes.ts";
import type { Figure, Head } from "../people.ts";
import type { Skin } from "../palettes.ts";
import type { Hex, Point, Shape, Surface } from "../types.ts";

export interface FacePaint {
  skin: Skin; line: Hex; iris?: Hex; lips?: Hex; brow?: Hex;
  /** -1 sad to 1 smiling. */ smile?: number;
  /** 0 closed to 1 wide open. */ open?: number;
  /** Where the eyes look, -1 to 1 across. */ gaze?: number;
  /** 0 young to 1 old: creases at the eyes, mouth and brow. */ age?: number;
  /** Side the light comes from. */ light?: "left" | "right";
  lineWidth?: number; seed?: string;
}

/** Skin, shade, features and jaw line of one head. Paint the neck before and hair after. */
export function paintFace(s: Surface, h: Head, { skin, line, iris = "#4a3426", lips = mix(skin.flush, line, 0.18), brow = line, smile = 0.2, open = 0.7, gaze = h.turn, age = 0, light = h.turn > 0 ? "left" : "right", lineWidth = h.size * 0.013, seed = "face" }: FacePaint): void {
  const id = (n: string) => seed + "/" + n, w = lineWidth, S = h.size, at = h.at, axis = h.turn * 0.27, drop = (h.nose.base[1] - at(axis * 1.12, 0.2)[1]) / S, side = light === "left" ? 1 : -1;
  const wide = 0.09, P = (u: number, v: number, c: 0 | 1 = 0): Point => [...at(u, v + drop), c] as unknown as Point, face = { all: [h.skull] };
  for (const e of ["left", "right"] as const) if (h.ears.hidden !== e) {
    const [ex, ey] = h.ears[e], d = e === "left" ? -1 : 1, ear = blob([[ex, ey - S * 0.09], [ex + d * S * 0.055, ey - S * 0.08], [ex + d * S * 0.06, ey + S * 0.01], [ex + d * S * 0.025, ey + S * 0.09], [ex - d * S * 0.01, ey + S * 0.07]]);
    s.wash(ear, { color: [skin.flush, ...skin.base], pooling: 0.2, rough: 0.1, patches: 0.2, seed: id("ear" + e) });
    s.contour(ear, { color: line, width: w * 0.8, seed: id("earline" + e) });
  }
  s.wash(h.skull, { color: skin.base, patches: 0.32, pooling: 0.12, rough: 0.12, mottle: 0.5, angle: 1.1, seed: id("skin") });
  // Planes turned from the light: a warm half-tone, then the cooler shade, both cut like brush touches.
  const cool = mix(skin.base[0]!, skin.shadow, 0.55), warm = mix(skin.base[0]!, skin.flush, 0.45);
  s.wash(blob([P(side * 0.4, -0.3), P(side * 0.27 + axis * 0.2, -0.16), P(side * 0.27 + axis * 0.3, 0.06), P(side * 0.2 + axis * 0.4, 0.22), P(side * 0.12 + axis * 0.5, 0.4), P(side * 0.2, 0.56), P(side * 0.46, 0.4), P(side * 0.5, 0)]), { color: [cool, warm], within: face, opacity: 0.72, patches: 0.5, rough: 0.7, angle: 1.2, seed: id("shade") });
  s.wash(blob([P(axis * 0.8 - 0.13, 0.4), P(axis * 0.8, 0.375), P(axis * 0.8 + 0.14, 0.4), P(axis * 0.8 + 0.09, 0.44), P(axis * 0.8 - 0.09, 0.44)]), { color: [cool, warm], within: face, opacity: 0.4, soft: S * 0.012, seed: id("underlip") });
  s.wash([h.eyes.left, h.eyes.right].map(([x, y], i) => ellipse(x, y - S * 0.012, S * wide * 1.25 * ((i ? "right" : "left") === h.eyes.far ? h.eyes.farScale : 1), S * 0.062)), { color: [cool, warm], within: face, opacity: 0.5, soft: S * 0.012, seed: id("sockets") });
  for (const c of ["left", "right"] as const) {
    const [x, y] = h.cheeks[c], k = c === h.eyes.far ? h.eyes.farScale : 1;
    s.wash(ellipse(x, y, S * 0.1 * k, S * 0.07), { color: [skin.flush, warm], within: face, soft: S * 0.024, opacity: 0.62, seed: id("cheek" + c) });
    s.hatch(ellipse(x, y, S * 0.1 * k, S * 0.062), { color: skin.flush, within: face, width: w * 2.6, spacing: w * 2.4, angle: -0.7, pressure: 0.42, tooth: 0.9, seed: id("rouge" + c) });
  }
  s.hatch(blob([P(side * 0.36, -0.12), P(side * 0.27 + axis * 0.3, 0.1), P(side * 0.16 + axis * 0.4, 0.36), P(side * 0.3, 0.42), P(side * 0.44, 0.1)]), { color: skin.shadow, within: face, width: w * 1.6, spacing: w * 2.8, angle: -1.05, pressure: 0.6, tooth: 0.62, seed: id("hatch") });
  // Light on the forehead, nose and near cheekbone.
  const pale = tint(skin.base[skin.base.length - 1]!, { l: 0.055, c: 0.8 });
  s.wash([limb([P(axis - side * 0.17, -0.27), P(axis - side * 0.02, -0.29)], [S * 0.035, S * 0.05]), limb([P(axis * 1.1 - side * 0.012, -0.03), P(axis * 1.35 - side * 0.018, 0.12)], [S * 0.02, S * 0.034]), limb([P(axis - side * 0.27, 0.07), P(axis - side * 0.17, 0.1)], [S * 0.03, S * 0.02])], { color: pale, dry: 0.3, opacity: 0.75, seed: id("light") });

  for (const e of ["left", "right"] as const) {
    const d = e === "left" ? -1 : 1, k = (e === h.eyes.far ? h.eyes.farScale : 1) * S, [ex, ey] = h.eyes[e], c = Math.cos((h.tilt * Math.PI) / 180), q = Math.sin((h.tilt * Math.PI) / 180);
    const E = (u: number, v: number, corner: 0 | 1 = 0): Point => { const x = u * k * wide * d, y = v * S * wide; return [ex + x * c - y * q, ey + x * q + y * c, corner] as unknown as Point; }, up = 0.12 + 0.52 * open, low = 0.3 * Math.min(1, open * 1.4);
    if (open > 0.12) {
      const white = blob([E(-0.95, 0.14, 1), E(-0.4, -up * 0.85), E(0.2, -up), E(0.75, -up * 0.45), E(1.0, 0.02, 1), E(0.45, low), E(-0.3, low * 1.05)]);
      s.wash(white, { color: ["#fbf4ea", "#e6dfe2"], patches: 0, pooling: 0.2, rough: 0.05, wobble: 0, seed: id("white" + e) });
      const gx = gaze * 0.34 * d, pupil = E(gx, -up * 0.3);
      s.wash(ellipse(pupil[0], pupil[1], S * wide * 0.43, S * wide * 0.46), { color: [iris, tint(iris, { l: 0.1 })], within: white, patches: 0, rough: 0, wobble: 0, pooling: 0.6, opacity: 1, seed: id("iris" + e) });
      s.wash(ellipse(pupil[0], pupil[1], S * wide * 0.2, S * wide * 0.22), { color: tint(line, { l: -0.12 }), within: white, patches: 0, rough: 0, wobble: 0, mottle: 0.1, opacity: 1, seed: id("pupil" + e) });
      s.wash(ellipse(pupil[0] - side * S * 0.014, pupil[1] - S * 0.014, S * 0.0085), { color: "#fffaf2", patches: 0, rough: 0, wobble: 0, mottle: 0, opacity: 1, seed: id("glint" + e) });
      s.stroke(curve([E(-0.5, low * 1.2), E(0.3, low * 1.2), E(0.85, 0.12)]), { color: skin.shadow, width: w * 0.7, tooth: 0.45, seed: id("lower" + e) });
      s.stroke(curve([E(-0.8, -up * 0.95), E(0.1, -up * 1.55), E(1.0, -up * 0.75)]), { color: skin.shadow, width: w * 0.8, tooth: 0.5, seed: id("fold" + e) });
    }
    const lid = open > 0.12 ? curve([E(-1.0, 0.18), E(-0.45, -up * 0.85), E(0.2, -up * 1.04), E(0.8, -up * 0.42), E(1.22, -0.06)]) : curve([E(-1.0, 0), E(-0.3, 0.3), E(0.4, 0.3), E(1.15, -0.02)]);
    s.stroke(lid, { color: line, width: w * 1.5, tooth: 0.2, taper: 0.8, wobble: 0.3, seed: id("lid" + e) });
    const b = -0.1 - open * 0.012, bu = axis + d * 0.165 * (e === h.eyes.far ? h.eyes.farScale : 1), bw = 0.115 * (k / S);
    s.wash(limb([P(bu - d * bw * 0.85, b + 0.01), P(bu + d * bw * 0.1, b - 0.026), P(bu + d * bw * 1.05, b + 0.012)], [S * 0.03, S * 0.028, S * 0.007]), { color: [brow, tint(brow, { l: 0.08 })], dry: 0.25, opacity: 0.92, seed: id("brow" + e) });
    if (age > 0.25) for (let i = 0; i < Math.round(age * 3); i++) s.stroke(curve([E(1.25, -0.1 + i * 0.35), E(1.75, -0.2 + i * 0.55)]), { color: skin.shadow, width: w * 0.7, tooth: 0.5, seed: id("crow" + e + i) });
  }

  const n = (u: number, v: number) => P(axis * 1.2 + u, v), far = h.turn >= 0 ? 1 : -1;
  s.stroke(curve([n(far * 0.035 - axis * 0.12, -0.05), n(far * 0.04 + axis * 0.05, 0.05), n(far * 0.045 + axis * 0.32, 0.15), n(far * 0.012 + axis * 0.2, 0.196)]), { color: mix(line, skin.shadow, 0.35), width: w * 0.95, tooth: 0.3, seed: id("nose") });
  s.stroke([curve([n(-0.052, 0.185), n(-0.06, 0.16), n(-0.046, 0.142)]), curve([n(0.05, 0.188), n(0.062, 0.165), n(0.052, 0.147)])], { color: line, width: w * 0.8, tooth: 0.3, seed: id("wings") });
  s.wash([ellipse(...(n(-0.026, 0.196).slice(0, 2) as [number, number]), S * 0.013, S * 0.006), ellipse(...(n(0.03, 0.196).slice(0, 2) as [number, number]), S * 0.012, S * 0.006)], { color: mix(line, skin.flush, 0.3), patches: 0, rough: 0.05, wobble: 0, opacity: 0.8, seed: id("nostrils") });
  const m = axis * 1.08, lift = -smile * 0.03, mw = 0.108 * lerp(1, 0.88, Math.abs(h.turn)) * (1 + Math.max(0, smile) * 0.14), farIn = 1 - Math.abs(h.turn) * 0.25, L = far > 0 ? 1 : farIn, R = far > 0 ? farIn : 1;
  const upper = blob([P(m - mw * L, 0.312 + lift, 1), P(m - mw * 0.4 * L, 0.29), P(m - 0.018, 0.279), P(m, 0.286), P(m + 0.018, 0.279), P(m + mw * 0.4 * R, 0.29), P(m + mw * R, 0.312 + lift, 1), P(m, 0.314)]);
  const lower = blob([P(m - mw * 0.92 * L, 0.312 + lift, 1), P(m, 0.314), P(m + mw * 0.92 * R, 0.312 + lift, 1), P(m + mw * 0.45 * R, 0.35), P(m, 0.362), P(m - mw * 0.45 * L, 0.35)]);
  s.wash(lower, { color: [lips, tint(lips, { l: 0.08 })], patches: 0.2, pooling: 0.2, rough: 0.08, wobble: 0, seed: id("lower") });
  s.wash(upper, { color: [tint(lips, { l: -0.07 }), lips], patches: 0, pooling: 0.2, rough: 0.08, wobble: 0, seed: id("upper") });
  s.stroke(curve([P(m - mw * 1.08 * L, 0.306 + lift * 1.3), P(m - mw * 0.4 * L, 0.318 + lift * 0.1), P(m, 0.313), P(m + mw * 0.4 * R, 0.318 + lift * 0.1), P(m + mw * 1.08 * R, 0.306 + lift * 1.3)]), { color: line, width: w * 1.05, tooth: 0.25, wobble: 0.3, seed: id("mouth") });
  if (age > 0.2) for (const d of [-1, 1]) s.stroke(curve([n(d * 0.07, 0.17), n(d * 0.115, 0.24), P(m + d * (mw + 0.035), 0.32)]), { color: skin.shadow, width: w * (0.6 + age * 0.6), tooth: 0.5, seed: id("smile" + d) });
  if (age > 0.4) for (let i = 0; i < 2; i++) s.stroke(curve([P(axis - 0.16, -0.21 - i * 0.055), P(axis, -0.225 - i * 0.055), P(axis + 0.15, -0.205 - i * 0.055)]), { color: skin.shadow, width: w * 0.7, tooth: 0.55, seed: id("brow" + i) });
  s.contour(h.skull, { color: [line, tint(line, { l: 0.07, c: 1.15 })], width: w * 1.25, breaks: 0.03, slip: w * 0.4, seed: id("jaw") });
}

export interface FigurePaint { skin: Skin; line: Hex; top: readonly Hex[]; bottom: readonly Hex[]; hair: Hex; shoes?: Hex; lineWidth?: number; seed?: string }

/** A small whole person for scenes, back limbs first. Add hats, bags and skirts over it. */
export function paintFigure(s: Surface, f: Figure, { skin, line, top, bottom, hair, shoes = line, lineWidth = f.headSize * 0.05, seed = "figure" }: FigurePaint): void {
  const id = (n: string) => seed + "/" + n, w = lineWidth, H = f.headSize, calm = { pooling: 0.15, rough: 0.12, patches: 0.35, wobble: H * 0.012 };
  const dress = (shapes: Shape[], color: readonly Hex[], n: string) => s.wash(shapes, { color, ...calm, seed: id(n) }).contour(shapes, { color: line, width: w, slip: w * 0.35, overshoot: w * 3, seed: id(n + "line") });
  dress([f.armL], top.map((c) => tint(c, { l: -0.05 })), "armL"); dress([f.handL], skin.base, "handL");
  dress([f.legL], bottom.map((c) => tint(c, { l: -0.05 })), "legL"); dress([f.footL], [shoes], "footL"); dress([f.legR], bottom, "legR"); dress([f.footR], [shoes], "footR");
  s.wash(f.neck, { color: [mix(skin.base[0]!, skin.shadow, 0.3)], ...calm, seed: id("neck") });
  dress([f.torso], top, "torso");
  s.hatch(f.torso, { color: line, within: f.torso, width: w * 1.2, spacing: w * 3.4, angle: 1.1, pressure: 0.45, tooth: 0.75, seed: id("fold") });
  dress([f.armR], top, "armR"); dress([f.handR], skin.base, "handR");
  const h = f.head, a = h.at, t = h.turn * 0.27, eye = (d: -1 | 1) => h.eyes[d < 0 ? "left" : "right"];
  s.wash(h.skull, { color: skin.base, ...calm, seed: id("face") });
  s.wash([ellipse(...h.cheeks.left, H * 0.09), ellipse(...h.cheeks.right, H * 0.09)], { color: skin.flush, within: h.skull, soft: H * 0.03, opacity: 0.6, seed: id("cheeks") });
  s.contour(h.skull, { color: line, width: w * 0.85, slip: w * 0.3, seed: id("faceline") });
  s.wash(blob([a(-0.42 + t * 0.2, 0.05), a(-0.44, -0.3), a(-0.1, -0.58), a(0.3, -0.5), a(0.45, -0.2), a(0.4 + t * 0.2, 0.02), a(0.3 + t * 0.5, -0.2), a(t, -0.27), a(-0.28 + t * 0.5, -0.17)]), { color: [hair, tint(hair, { l: 0.08 })], ...calm, seed: id("hair") });
  s.dabs([eye(-1), eye(1)], { color: line, size: H * 0.075, squash: 0.9, tooth: 0, seed: id("eyes") });
  s.stroke(curve([h.mouth.left, h.mouth.centre, h.mouth.right]), { color: line, width: w * 0.6, tooth: 0.2, seed: id("mouth") });
}
