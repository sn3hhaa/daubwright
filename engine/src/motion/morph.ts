import { fail } from "./errors.ts";
import { readPixels } from "./puppet.ts";
import { mix } from "../colour.ts";
import { patches } from "./patches.ts";
import { clamp, lerp } from "./time.ts";
import type { Vec } from "./rig.ts";
import type { Pixels } from "./warp.ts";
import type { Clip, Hex, Layer, PoseSheet, Seed, Shape, Surface } from "../types.ts";

type XY = [number, number];
/** One of the two things: its closed outline, its paint, and the lines inside it. */
export interface MorphSide {
  readonly shape: Shape;
  readonly fill: (surface: Surface) => void;
  readonly line?: Hex;
  /** Drawn inside. The first thing's lines are taken back as the second thing's draw themselves. */
  readonly lines?: readonly Shape[];
}
export interface MorphOptions {
  readonly box: { readonly w: number; readonly h: number };
  readonly anchor: readonly [number, number];
  readonly from: MorphSide; readonly to: MorphSide;
  /** Drawings from one to the other, both ends included. */
  readonly steps?: number;
  /** Points that must become each other: [on the first outline, on the second]. Use them when a mouth must become a door. */
  readonly pins?: readonly (readonly [Vec, Vec])[];
  readonly width?: number;
  readonly boil?: number;
  readonly seed?: Seed;
}

const area = (p: readonly Vec[]) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]!; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;

/** A closed outline by distance along it. */
function walk(pts: readonly Vec[]) {
  const at = [0];
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]!; at.push(at[i]! + Math.hypot(q[0] - p[0], q[1] - p[1])); });
  const total = at[pts.length]!;
  return {
    point(share: number): XY { const l = (share - Math.floor(share)) * total; let i = 0; while (i < pts.length - 1 && at[i + 1]! < l) i++; const a = pts[i]!, b = pts[(i + 1) % pts.length]!, t = clamp((l - at[i]!) / (at[i + 1]! - at[i]! || 1)); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; },
    nearest([x, y]: Vec): number { let best = Infinity, share = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i]!, b = pts[(i + 1) % pts.length]!, dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)), d = Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y); if (d < best) { best = d; share = lerp(at[i]!, at[i + 1]!, t) / total; } } return share; },
  };
}

/** Two closed outlines cut into the same number of points, each beside the point it becomes. */
export function outlines(a: Shape, b: Shape, { count = 120, pins = [] }: { count?: number; pins?: readonly (readonly [Vec, Vec])[] } = {}): [XY[], XY[]] {
  for (const s of [a, b]) if (!s.closed || s.pts.length < 3) fail("bad-argument", "morph: both outlines must be closed shapes");
  const pa = a.pts.map(([x, y]): XY => [x, y]), pb = b.pts.map(([x, y]): XY => [x, y]);
  if (area(pa) * area(pb) < 0) pb.reverse();
  const wa = walk(pa), wb = walk(pb), wrapped = (v: number) => v - Math.floor(v);
  if (pins.length) {
    const marks = pins.map(([p, q]) => [wa.nearest(p), wb.nearest(q)] as const).sort((p, q) => p[0] - q[0]), one: XY[] = [], two: XY[] = [];
    const gaps = marks.map(([u, v], i) => { const [u1, v1] = marks[(i + 1) % marks.length]!, single = marks.length === 1; return { u, v, du: single ? 1 : wrapped(u1 - u), dv: single ? 1 : wrapped(v1 - v) }; });
    if (Math.abs(gaps.reduce((s, g) => s + g.dv, 0) - 1) > 1e-6) fail("bad-argument", "morph: the pins run round the two outlines in a different order");
    for (const g of gaps) { const n = Math.max(2, Math.round((count * (g.du + g.dv)) / 2)); for (let i = 0; i < n; i++) { one.push(wa.point(g.u + (g.du * i) / n)); two.push(wb.point(g.v + (g.dv * i) / n)); } }
    return [one, two];
  }
  const round = (w: ReturnType<typeof walk>) => Array.from({ length: count }, (_, i) => w.point(i / count)), even = (p: XY[]) => { const cx = p.reduce((s, q) => s + q[0], 0) / count, cy = p.reduce((s, q) => s + q[1], 0) / count, r = Math.sqrt(p.reduce((s, q) => s + (q[0] - cx) ** 2 + (q[1] - cy) ** 2, 0) / count) || 1; return p.map((q): XY => [(q[0] - cx) / r, (q[1] - cy) / r]); };
  const one = round(wa), two = round(wb), na = even(one), nb = even(two);
  let best = Infinity, turn = 0;
  for (let s = 0; s < count; s++) { let d = 0; for (let i = 0; i < count; i++) { const p = na[i]!, q = nb[(i + s) % count]!; d += (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2; } if (d < best) { best = d; turn = s; } }
  return [one, one.map((_, i) => two[(i + turn) % count]!)];
}

/** How much each corner of an outline has to say about a point: mean value coordinates, which bend smoothly even in hollow shapes. */
function shares(outline: readonly XY[], x: number, y: number, out: Float64Array): void {
  const n = outline.length;
  out.fill(0);
  let before = 0, sum = 0;
  for (let i = -1; i < n; i++) {
    const p = outline[(i + n) % n]!, q = outline[(i + 1) % n]!, px = p[0] - x, py = p[1] - y, qx = q[0] - x, qy = q[1] - y, rp = Math.hypot(px, py), rq = Math.hypot(qx, qy);
    if (rp < 1e-6) { out.fill(0); out[(i + n) % n] = 1; return; }
    const cross = px * qy - py * qx, dot = px * qx + py * qy;
    if (Math.abs(cross) < 1e-7 * rp * rq && dot < 0) { out.fill(0); out[(i + n) % n] = rq / (rp + rq); out[(i + 1) % n] = rp / (rp + rq); return; }
    const half = Math.abs(cross) < 1e-12 ? 0 : (rp * rq - dot) / cross;
    if (i >= 0) { const w = (before + half) / rp; out[i] = w; sum += w; }
    before = half;
  }
  if (Math.abs(sum) < 1e-12) { out.fill(1 / n); return; }
  for (let i = 0; i < n; i++) out[i]! /= sum;
}
const blend = (outline: readonly XY[], w: Float64Array): XY => { let x = 0, y = 0; for (let i = 0; i < w.length; i++) { x += outline[i]![0] * w[i]!; y += outline[i]![1] * w[i]!; } return [x, y]; };

/** Where a shape is, with a margin for the ragged edge of its paint. */
function silhouette(outline: readonly XY[], width: number, height: number, scale: number, margin: number): Uint8Array {
  const ctx = new OffscreenCanvas(width, height).getContext("2d", { willReadFrequently: true })!, out = new Uint8Array(width * height);
  ctx.beginPath();
  for (const [x, y] of outline) ctx.lineTo(x * scale, y * scale);
  ctx.closePath(); ctx.fill(); ctx.lineWidth = margin * 2 * scale; ctx.lineJoin = "round"; ctx.stroke();
  const { data } = ctx.getImageData(0, 0, width, height);
  for (let i = 0; i < out.length; i++) out[i] = data[i * 4 + 3]! > 100 ? 1 : 0;
  return out;
}

function sample({ width, height, data }: Pixels, x: number, y: number, out: Float32Array): void {
  const xf = Math.floor(x - 0.5), yf = Math.floor(y - 0.5), fx = x - 0.5 - xf, fy = y - 0.5 - yf;
  out.fill(0);
  for (let k = 0; k < 4; k++) {
    const sx = xf + (k & 1), sy = yf + (k >> 1), w = (k & 1 ? fx : 1 - fx) * (k >> 1 ? fy : 1 - fy);
    if (sx < 0 || sy < 0 || sx >= width || sy >= height || w <= 0) continue;
    const i = (sy * width + sx) * 4, a = (w * data[i + 3]!) / 255;
    out[0]! += data[i]! * a; out[1]! += data[i + 1]! * a; out[2]! += data[i + 2]! * a; out[3]! += a;
  }
}

/**
 * One painted thing turning into another, as poses for `stage.actor`. Both are painted once, at rest. In between, each
 * keeps its own paint, bent to the outline of the moment, and the second shows through the first patch by patch;
 * the contour is drawn afresh for every drawing.
 */
export function morph(stage: { readonly scale: number; layer(options: { w: number; h: number; seed?: Seed }): Layer }, { box, anchor, from, to, steps = 10, pins, width, boil = 3, seed = "morph" }: MorphOptions): { sheet: PoseSheet; clips: { change: Clip; back: Clip }; pose(t: number): string } {
  if (!Number.isInteger(steps) || steps < 3) fail("bad-argument", "morph: steps must be a whole number of at least 3, got " + steps);
  const [a, b] = outlines(from.shape, to.shape, pins ? { pins } : {}), n = a.length, k = stage.scale, first = patches(seed, Math.max(40, Math.sqrt(Math.abs(area(a))) * 0.34));
  let paint: [Pixels, Pixels] | null = null;
  const paints = () => (paint ??= [from, to].map((side, i) => { const layer = stage.layer({ ...box, seed: seed + "/" + i }); side.fill(layer); const pixels = readPixels(layer); layer.dispose(); return pixels; }) as [Pixels, Pixels]);
  const middle = (t: number) => a.map((p, i): XY => [lerp(p[0], b[i]![0], t), lerp(p[1], b[i]![1], t)]);

  const picture = (t: number): Pixels => {
    const [pa, pb] = paints(), { width: w, height: h } = pa, now = middle(t), data = new Uint8ClampedArray(w * h * 4), cell = Math.max(4, Math.round(8 * k)), weights = new Float64Array(n), pad = 14;
    const xs = now.map((p) => p[0]), ys = now.map((p) => p[1]), x0 = Math.max(0, Math.floor((Math.min(...xs) - pad) * k)), y0 = Math.max(0, Math.floor((Math.min(...ys) - pad) * k)), x1 = Math.min(w, Math.ceil((Math.max(...xs) + pad) * k)), y1 = Math.min(h, Math.ceil((Math.max(...ys) + pad) * k));
    const cols = Math.ceil((x1 - x0) / cell) + 1, rows = Math.ceil((y1 - y0) / cell) + 1, map = new Float64Array(cols * rows * 4);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { shares(now, (x0 + c * cell) / k + 0.013, (y0 + r * cell) / k + 0.017, weights); const p = blend(a, weights), q = blend(b, weights); map.set([p[0], p[1], q[0], q[1]], (r * cols + c) * 4); }
    const half = Math.ceil(w / 2) + 1, within = silhouette(now, half, Math.ceil(h / 2) + 1, k / 2, 5);
    const one = new Float32Array(4), two = new Float32Array(4), at = [0, 0, 0, 0], line = t * 1.24 - 0.12;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const gx = (x + 0.5 - x0) / cell, gy = (y + 0.5 - y0) / cell, c = Math.min(cols - 2, Math.floor(gx)), r = Math.min(rows - 2, Math.floor(gy)), fx = gx - c, fy = gy - r, g = (r * cols + c) * 4, d = g + cols * 4;
      for (let i = 0; i < 4; i++) at[i] = (map[g + i]! * (1 - fx) + map[g + 4 + i]! * fx) * (1 - fy) + (map[d + i]! * (1 - fx) + map[d + 4 + i]! * fx) * fy;
      if (!within[Math.floor((y * 0.5)) * half + Math.floor(x * 0.5)]) continue;
      const s = clamp((line - first(at[0]!, at[1]!)) / 0.16 + 0.5);
      if (s < 1) sample(pa, at[0]! * k, at[1]! * k, one); else one.fill(0);
      if (s > 0) sample(pb, at[2]! * k, at[3]! * k, two); else two.fill(0);
      const alpha = one[3]! * (1 - s) + two[3]! * s, o = (y * w + x) * 4;
      if (alpha <= 0) continue;
      for (let i = 0; i < 3; i++) data[o + i] = (one[i]! * (1 - s) + two[i]! * s) / alpha;
      data[o + 3] = alpha * 255;
    }
    return { width: w, height: h, data };
  };
  const carried = (lines: readonly Shape[], rest: readonly XY[], now: readonly XY[]) => { const weights = new Float64Array(n); return lines.map((l): Shape => ({ closed: l.closed, pts: l.pts.map(([x, y]) => { shares(rest, x, y, weights); return blend(now, weights); }) })); };

  const names = Array.from({ length: steps }, (_, i) => "m" + i), ready = new Map<string, Pixels>(), size = width === undefined ? {} : { width };
  const poses = Object.fromEntries(names.map((name, i) => {
    const t = i / (steps - 1);
    return [name, (surface: Surface) => {
      if (!ready.has(name)) ready.set(name, picture(t));
      (surface as Layer).paste(ready.get(name)!);
      const now = middle(t), old = clamp(1 - t * 1.6), fresh = clamp((t - 0.4) / 0.6), thin = width === undefined ? {} : { width: width * 0.8 };
      if (from.lines?.length && old > 0 && from.line) surface.stroke(carried(from.lines, a, now), { color: from.line, tooth: 0.25, seed: "old", ...thin, to: old });
      if (to.lines?.length && fresh > 0 && to.line) surface.stroke(carried(to.lines, b, now), { color: to.line, tooth: 0.25, seed: "new", ...thin, to: fresh });
      const color = from.line && to.line ? mix(from.line, to.line, t) : from.line ?? to.line;
      if (color) surface.contour({ closed: true, pts: now }, { color, seed: "outline", ...size });
    }];
  }));
  return { sheet: { poses, box, anchor, boil }, clips: { change: { poses: names, holds: 1 }, back: { poses: [...names].reverse(), holds: 1 } }, pose: (t) => names[Math.round(clamp(t) * (steps - 1))]! };
}
