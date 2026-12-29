// Things a scene needs more than one of. Each is a paint function: give another seed for another individual.
import { mix, tint } from "../colour.ts";
import { TAU, lerp, makeRng } from "../math.ts";
import { blob, curve, drift, face, limb, poly } from "../shapes.ts";
import type { Color, Hex, Point, Seed, Shape, Surface } from "../types.ts";

type Pt = [number, number];

export interface TreeOptions { x: number; y: number; height: number; leaf: readonly Hex[]; bark?: readonly Hex[]; light?: Hex; line?: Hex | null; /** "round" crown of clumps, "tall" cypress, "bare" branches. */ kind?: "round" | "tall" | "bare"; lean?: number; seed?: Seed }
/** (x, y) is the foot of the trunk. */
export function paintTree(s: Surface, { x, y, height: H, leaf, bark = ["#6b4a3a", "#8a6248"], light = tint(leaf[leaf.length - 1]!, { l: 0.12 }), line = null, kind = "round", lean = 0, seed = "tree@" + Math.round(x) + "," + Math.round(y) }: TreeOptions): void {
  const id = (n: string | number) => seed + "/" + n, r = makeRng(s.seed + "/" + id("r")), dx = lean * H;
  if (kind === "tall") {
    const crown = blob([[x, y], [x - H * 0.1, y - H * 0.12], [x - H * r.range(0.1, 0.14), y - H * 0.4], [x - H * 0.07 + dx * 0.6, y - H * 0.75], [x + dx, y - H], [x + H * 0.06 + dx * 0.6, y - H * 0.72], [x + H * r.range(0.1, 0.14), y - H * 0.38], [x + H * 0.09, y - H * 0.1]]);
    s.wash(crown, { color: leaf, patches: 0.6, rough: 0.7, wobble: H * 0.015, angle: 1.5, seed: id("crown") });
    s.hatch(crown, { color: light, within: crown, width: H * 0.03, spacing: H * 0.045, angle: 1.35, pressure: 0.42, tooth: 0.9, fade: 0.8, seed: id("light") });
    if (line) s.contour(crown, { color: line, breaks: 0.25, width: H * 0.012, seed: id("line") });
    return;
  }
  const top: Pt = [x + dx, y - H * 0.62], forks = Array.from({ length: kind === "bare" ? 7 : 4 }, (_, i): Point[] => { const t = r.range(0.45, 0.95), side = i % 2 ? 1 : -1, a = r.range(0.35, 0.95), l = H * r.range(0.2, 0.38), sx = lerp(x, top[0], t), sy = lerp(y, top[1], t); return [[sx, sy], [sx + side * l * a * 0.6, sy - l * 0.45], [sx + side * l * a, sy - l]]; });
  s.wash([limb([[x, y], [lerp(x, top[0], 0.5) + H * 0.02, y - H * 0.32], top], [H * 0.085, H * 0.055, H * 0.03]), ...forks.map((f) => limb(f, [H * 0.034, H * 0.022, H * 0.008]))], { color: bark, dry: 0.12, seed: id("wood") });
  if (kind === "bare") { if (line) s.stroke(forks.map((f) => curve(f)), { color: line, width: H * 0.008, seed: id("line") }); return; }
  const clumps: { at: Pt; r: number }[] = Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * TAU + r.range(-0.3, 0.3), q = i % 3 ? 1 : 0.45; return { at: [x + dx + Math.cos(a) * H * 0.24 * q, y - H * 0.7 + Math.sin(a) * H * 0.17 * q], r: H * r.range(0.12, 0.19) }; });
  clumps.sort((a, b) => b.at[1] - a.at[1]);
  clumps.forEach((c, i) => {
    const n = 8, start = r() * TAU, shape = blob(Array.from({ length: n }, (_, k): Pt => { const a = start + (k / n) * TAU, q = c.r * r.range(0.8, 1.2); return [c.at[0] + Math.cos(a) * q * 1.15, c.at[1] + Math.sin(a) * q * 0.85]; })), k = i / 8;
    s.wash(shape, { color: leaf.map((hex) => tint(hex, { l: lerp(-0.05, 0.05, k) })), patches: 0.6, rough: 0.8, seed: id("clump" + i) });
    if (i > 2) s.hatch(shape, { color: light, within: shape, width: H * 0.035, spacing: H * 0.04, angle: -0.7 + r.range(-0.3, 0.3), pressure: 0.36, tooth: 0.95, fade: 0.9, seed: id("chalk" + i) });
  });
  s.dabs(clumps.flatMap((c, i) => drift(blob(Array.from({ length: 6 }, (_, k): Pt => [c.at[0] + Math.cos(k) * c.r, c.at[1] + Math.sin(k) * c.r * 0.7])), 3, { spread: c.r * 0.5, seed: s.seed + id("d" + i) })), { color: [light, leaf[0]!], size: [H * 0.018, H * 0.04], squash: 0.55, seed: id("leaves") });
  if (line) s.stroke(clumps.filter((_, i) => i % 2 === 0).map((c) => curve(Array.from({ length: 5 }, (_, k): Pt => { const a = -2.6 + k * 0.5; return [c.at[0] + Math.cos(a) * c.r * 1.1, c.at[1] + Math.sin(a) * c.r * 0.85]; }))), { color: line, width: H * 0.012, tooth: 0.4, seed: id("line") });
}

export interface HouseOptions { /** Bottom left of the front. */ x: number; y: number; w: number; h: number; wall: readonly Hex[]; roof: readonly Hex[]; line: Hex; glass?: Color; floors?: number; bays?: number; /** "gable", "hip" or "flat". */ top?: "gable" | "hip" | "flat"; /** Width of a visible side wall, as a share of w; negative puts it on the left. */ side?: number; door?: Hex | null; shutters?: Hex | null; seed?: Seed; lineWidth?: number }
/** A drawn house, never quite square. Returns the window centres, for lamps, cats and washing lines. */
export function paintHouse(s: Surface, { x, y, w, h, wall, roof, line, glass = ["#3f5f8a", "#6f93b0"], floors = 2, bays = 2, top = "gable", side = 0.3, door = "#8a3f5c", shutters = null, seed = "house@" + Math.round(x) + "," + Math.round(y), lineWidth = Math.min(w, h) * 0.022 }: HouseOptions): Pt[] {
  const id = (n: string | number) => seed + "/" + n, r = makeRng(s.seed + "/" + id("r")), j = () => r.range(-0.02, 0.02) * w, W = lineWidth, d = side * w, ox = side < 0 ? 0 : w;
  const tl: Pt = [x + j(), y - h + j()], tr: Pt = [x + w + j(), y - h + j()], front = poly([[x, y], tl, tr, [x + w, y]]), on = face([tl, tr, [x + w, y], [x, y]]);
  const calm = { patches: 0.6, rough: 0.35, wobble: w * 0.008 };
  if (side) {
    const wallSide = poly([[x + ox, y], [x + ox, y - h], [x + ox + d, y - h * 0.94], [x + ox + d, y - h * 0.04]]);
    s.wash(wallSide, { color: wall.map((c) => mix(tint(c, { l: -0.12 }), line, 0.2)), ...calm, seed: id("side") });
    s.hatch(wallSide, { color: line, within: wallSide, width: W * 1.4, spacing: W * 3.2, angle: -1.2, pressure: 0.5, tooth: 0.75, seed: id("shade") });
    s.contour(wallSide, { color: line, width: W * 0.8, breaks: 0.2, seed: id("sideline") });
  }
  s.wash(front, { color: wall, ...calm, angle: 1.45, seed: id("wall") });
  s.hatch(poly([on(0.04, 0.55), on(0.9, 0.62), on(0.96, 0.98), on(0.04, 0.98)]), { color: tint(wall[0]!, { l: 0.09 }), within: front, width: w * 0.11, spacing: w * 0.1, angle: -0.5, pressure: 0.36, tooth: 0.95, seed: id("plaster") });
  const over = w * 0.06, rise = top === "flat" ? h * 0.05 : Math.min(h * 0.45, w * 0.42), roofs: Shape[] = [];
  if (top === "gable") {
    const peak: Pt = [x + w / 2 + j(), y - h - rise];
    s.wash(poly([tl, peak, tr]), { color: wall, ...calm, seed: id("gable") });
    if (side) roofs.push(poly([peak, [peak[0] + d * 1.05, peak[1] + h * 0.05], [x + ox + d + Math.sign(d) * over, y - h * 0.92], side > 0 ? [tr[0] + over, tr[1] + over] : [tl[0] - over, tl[1] + over]]));
    roofs.push(limb([[tl[0] - over, tl[1] + over * 0.7], peak], [h * 0.055, h * 0.06], { cap: 0.1 }), limb([peak, [tr[0] + over, tr[1] + over * 0.7]], [h * 0.06, h * 0.055], { cap: 0.1 }));
  } else if (top === "hip") roofs.push(poly([[tl[0] - over + Math.min(0, d), tl[1] + over * 0.4], [x + w * 0.2, y - h - rise * 0.8], [x + w * 0.85 + d * 0.5, y - h - rise * 0.8], [tr[0] + over + Math.max(0, d), tr[1] + over * 0.4]]));
  else roofs.push(poly([[tl[0] - over, tl[1] + over * 0.5], [tl[0] - over, tl[1] - rise], [tr[0] + over + Math.max(0, d), tr[1] - rise], [tr[0] + over + Math.max(0, d), tr[1] + over * 0.5]]));
  roofs.forEach((shape, i) => {
    s.wash({ pts: shape.pts, closed: true }, { color: roof, ...calm, angle: 0.4, seed: id("roof" + i) });
    s.hatch(shape, { color: tint(roof[0]!, { l: -0.14 }), within: shape, width: W * 1.3, spacing: h * 0.05, angle: 0.12, pressure: 0.55, tooth: 0.7, seed: id("tiles" + i) });
    s.contour(shape, { color: line, width: W, seed: id("roofline" + i) });
  });
  const centres: Pt[] = [], ww = 0.5 / bays, hh = 0.5 / floors, doorAt = door ? Math.floor(r() * bays) : -1;
  for (let f = 0; f < floors; f++) for (let b = 0; b < bays; b++) {
    const ground = f === floors - 1, isDoor = ground && b === doorAt, u = (b + 0.5) / bays + r.range(-0.015, 0.015), v = (f + 0.5) / floors + 0.03, half = ww / 2, vt = v - hh / 2, vb = isDoor ? 0.995 : v + hh / 2, k = id("w" + f + b);
    const hole = poly([on(u - half, vt), on(u + half, vt), on(u + half, vb), on(u - half, vb)]);
    s.wash(hole, { color: isDoor ? [door!, tint(door!, { l: 0.08 })] : glass, patches: 0.5, rough: 0.2, wobble: w * 0.004, seed: k });
    if (shutters && !isDoor) for (const q of [-1, 1]) { const leafShape = poly([on(u + q * half * 1.05, vt), on(u + q * half * 1.6, vt - 0.005), on(u + q * half * 1.6, vb + 0.005), on(u + q * half * 1.05, vb)]); s.wash(leafShape, { color: [shutters, tint(shutters, { l: 0.08 })], patches: 0.3, rough: 0.2, seed: k + "s" + q }).contour(leafShape, { color: line, width: W * 0.6, seed: k + "sl" + q }); }
    s.contour(hole, { color: line, width: W * 0.8, breaks: 0.04, seed: k + "l" });
    if (!isDoor) s.stroke([curve([on(u, vt), on(u + 0.004, vb)]), curve([on(u - half, v), on(u + half, v + 0.004)])], { color: tint(wall[wall.length - 1]!, { l: 0.08 }), width: W * 0.75, tooth: 0.3, seed: k + "b" });
    centres.push(on(u, v));
  }
  s.contour(front, { color: line, width: W, breaks: 0.12, seed: id("line") });
  return centres;
}

/** Fans of blades from one root; roots at the given points. */
export function paintGrass(s: Surface, roots: readonly (readonly [number, number])[], { height, color, width = height * 0.06, seed = "grass" }: { height: number; color: Color; width?: number; seed?: Seed }): void {
  const r = makeRng(s.seed + "/" + seed + "/r"), blades: Shape[] = [];
  for (const [x, y] of roots) { const n = 3 + Math.floor(r() * 5), lean = r.range(-0.3, 0.3); for (let i = 0; i < n; i++) { const a = lean + (i / (n - 1) - 0.5) * 1.1, l = height * r.range(0.5, 1.1); blades.push(curve([[x + (i - n / 2) * width * 0.6, y], [x + Math.sin(a) * l * 0.45, y - l * 0.6], [x + Math.sin(a) * l, y - l * Math.cos(a * 0.8)]])); } }
  if (blades.length) s.stroke(blades, { color, width, tooth: 0.5, pressure: 0.85, taper: 0.9, seed });
}
