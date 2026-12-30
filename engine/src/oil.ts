// Thick paint: loaded strokes that run along a direction field, each with its own height, laid in a fixed order. Geometry and colour only; no pixels.
import { labToRgb, toLab } from "./colour.ts";
import { bad } from "./errors.ts";
import { TAU, clamp, lerp, lineNoise, makeRng, smoothstep } from "./math.ts";
import { bounds, inside, resample } from "./shapes.ts";
import { RIBBON_FLOATS } from "./backend/types.ts";
import type { Triple } from "./colour.ts";
import type { Settled } from "./marks.ts";
import type { Hex, OilOptions, Shape } from "./types.ts";

type Pt = readonly [number, number];
/** load: 0 to 1, how much paint the brush carried. */
export interface OilStroke { pts: Pt[]; width: number[]; rgb: Triple; seed: number; load: number }
/** The share of a mesh's half width that is paint; the rest is room for the shadow it throws. */
export const BODY = 0.8;
const MOST = 9000;

const span = (v: number | readonly [number, number]): readonly [number, number] => (typeof v === "number" ? [v * 0.7, v * 1.3] : v);
const areaOf = (s: Shape) => Math.abs(s.pts.reduce((a, p, i) => { const q = s.pts[(i + 1) % s.pts.length]!; return a + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;

/** Points this far apart along the field, both ways from a start; index `half` is the start. */
function run(x: number, y: number, flow: (x: number, y: number) => number, step: number, half: number): Pt[] {
  const go = (sign: number): Pt[] => {
    const out: Pt[] = [];
    for (let i = 0, px = x, py = y; i < half; i++) {
      const a = flow(px, py), b = flow(px + (Math.cos(a) * step * sign) / 2, py + (Math.sin(a) * step * sign) / 2);
      if (!Number.isFinite(b)) bad("oil: flow must return an angle in radians");
      out.push([(px += Math.cos(b) * step * sign), (py += Math.sin(b) * step * sign)]);
    }
    return out;
  };
  return [...go(-1).reverse(), [x, y], ...go(1)];
}

/**
 * Closed shapes are filled with strokes; an open one is a line painted in a few loaded touches.
 * With `phase` every stroke wells up, glides `travel` px along the field and thins away, `turns` times from 0 to 1, each at its own
 * moment. The order, the colours and the ridges stay with their stroke, so nothing jumps, and phase 1 is phase 0.
 */
export function oilStrokes(shapes: readonly Shape[], { o, seed, du }: Settled<OilOptions>): OilStroke[] {
  const rng = makeRng(seed + "oil"), mood = lineNoise(seed + "mood"), [w0, w1] = span(o.width!), [l0, l1] = span(o.length!), given = o.flow ?? 0, flow = typeof given === "function" ? given : () => given;
  const cover = o.cover ?? 1, jitter = o.jitter ?? 0.18, vary = o.vary ?? 0.5, moving = o.phase !== undefined, travel = moving ? o.travel! : 0, turns = o.turns ?? 2, load = o.load ?? 0.85, out: OilStroke[] = [];
  if (moving && !Number.isInteger(turns)) bad("oil: turns must be a whole number or the loop will not close, got " + turns);
  const list = typeof o.color === "function" ? null : (Array.isArray(o.color) ? o.color : [o.color]) as readonly Hex[], labs = new Map<string, Triple>(), lab = (hex: string): Triple => { let v = labs.get(hex); if (!v) labs.set(hex, (v = toLab(hex))); return v; };
  const add = (line: (from: number, to: number) => Pt[], home: Pt, at: number, long: number, width: number, hue: number, r: () => number) => {
    const u = moving ? (((o.phase! * turns + at) % 1) + 1) % 1 : 0.5, env = moving ? smoothstep(0, 0.2, u) * (1 - smoothstep(0.76, 1, u)) : 1;
    const own = r(), tone = r(), warm = r(), one = r(), full = r();
    if (env < 0.03) return;
    const mid = (u - 0.5) * travel, l = long * Math.sqrt(env), pts = line(mid - l / 2, mid + l / 2), n = pts.length - 1;
    if (n < 2) return;
    const c = pts[n >> 1]!, seen = list ? null : (o.color as (x: number, y: number) => Hex | readonly Hex[])(c[0], c[1]), some = list ?? (Array.isArray(seen) ? seen as readonly Hex[] : [seen as Hex]);
    // Neighbouring strokes mostly take neighbouring colours, with one now and then from further away.
    const field = (home[0] + home[1] * 0.35) / (190 * du), pick = list ? clamp(0.5 + 0.62 * mood(field + 3 * mood(home[1] / (230 * du) + 50)) + (hue - 0.5) * 0.62) : hue, [L, a, b] = lab(some[Math.min(some.length - 1, Math.floor(pick * some.length))]!), k = 1 + (one - 0.5) * 0.3 * vary, turn = (warm - 0.5) * 0.3 * vary, q = Math.cos(turn), s = Math.sin(turn);
    out.push({ pts, width: pts.map((_, i) => { const t = i / n; return width * Math.sqrt(env) * (0.86 + 0.14 * smoothstep(0, 0.2, t)) * (1 - 0.34 * smoothstep(0.55, 1, t)); }), rgb: labToRgb([clamp(L + (tone - 0.5) * 0.15 * vary), (a * q - b * s) * k, (a * s + b * q) * k]), seed: own, load: clamp(load * lerp(0.72, 1.12, full), 0, 1) });
  };
  for (const [n, shape] of shapes.entries()) {
    if (shape.closed) continue;
    const step = 5 * du, pts = resample(shape, step).pts, long = pts.length * step, pieces = Math.max(1, Math.round(long / ((l0 + l1) * 0.42))), ends = pts.length - 1;
    for (let i = 0; i < pieces; i++) {
      const id = makeRng(seed + n + "/" + i), each = (long / pieces) * (pieces > 1 ? id.range(1.05, 1.45) : 1), middle = ((i + 0.5) / pieces) * long + (pieces > 1 ? id.range(-0.12, 0.12) * each : 0), off = id.range(-0.14, 0.14) * w1;
      const line = (from: number, to: number) => { const m = Math.max(4, Math.min(40, Math.ceil((to - from) / step))), piece: Pt[] = []; for (let j = 0; j <= m; j++) { const f = (middle + lerp(from, to, j / m)) / step; if (f < 0 || f > ends) continue; const k = Math.min(ends - 1, Math.floor(f)), a = pts[k]!, b = pts[k + 1]!; piece.push([lerp(a[0], b[0], f - k), lerp(a[1], b[1], f - k) + off]); } return piece; };
      add(line, pts[Math.min(ends, Math.floor(middle / step))]!, id(), each, id.range(w0, w1), id(), id);
    }
  }
  const closed = shapes.filter((s) => s.closed); if (!closed.length) return out;
  const b = bounds(closed), wide = (w0 + w1) / 2, mean = (l0 + l1) / 2, cell = Math.sqrt((wide * mean) / (2.1 * Math.max(0.05, cover))), full = closed.reduce((s, q) => s + areaOf(q), 0) / (cell * cell);
  if (full > MOST) bad("oil: that is " + Math.round(full) + " strokes; the most is " + MOST + ". Give a larger width or length, a lower cover, or paint a smaller shape");
  const starts: [number, number, number][] = [], cols = Math.ceil(b.w / cell), rows = Math.ceil(b.h / cell), near = wide * 0.45;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const px = b.x + (x + rng()) * cell, py = b.y + (y + rng()) * cell; if (closed.some((s) => inside(s, px, py) || inside(s, px + near, py) || inside(s, px - near, py) || inside(s, px, py + near) || inside(s, px, py - near))) starts.push([px, py, y * cols + x]); }
  for (let i = starts.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [starts[i], starts[j]] = [starts[j]!, starts[i]!]; }
  for (const [x, y, id] of starts) {
    const r = makeRng(seed + "s" + id), long = r.range(l0, l1), width = r.range(w0, w1), lean = r.range(-jitter, jitter), reach = long / 2 + travel / 2, half = Math.max(3, Math.min(26, Math.ceil(reach / Math.max(5 * du, long / 14)))), step = reach / half;
    let path: Pt[] | null = null;
    const line = (from: number, to: number) => {
      path ??= run(x, y, lean ? (u, v) => flow(u, v) + lean : flow, step, half);
      const m = Math.max(4, Math.min(16, Math.ceil((to - from) / (6 * du)))); return Array.from({ length: m + 1 }, (_, j): Pt => { const f = clamp(lerp(from, to, j / m) / step + half, 0, half * 2), k = Math.min(half * 2 - 1, Math.floor(f)), a = path![k]!, c = path![k + 1]!; return [lerp(a[0], c[0], f - k), lerp(a[1], c[1], f - k)]; });
    };
    add(line, [x, y], r(), long, width, r(), r);
  }
  return out;
}

/** One brushed coat over a whole box, in the middle of the colours given: a stroke so wide that the shape it is kept inside shows only its bristles. */
export function oilCoat(b: { x: number; y: number; w: number; h: number; cx: number; cy: number }, o: OilOptions, seed: string): OilStroke[] {
  const spots = Array.from({ length: 9 }, (_, i) => [b.x + (b.w * ((i % 3) + 1)) / 4, b.y + (b.h * (Math.floor(i / 3) + 1)) / 4] as const), given = typeof o.color === "function" ? spots.flatMap(([x, y]) => { const c = (o.color as (x: number, y: number) => Hex | readonly Hex[])(x, y); return Array.isArray(c) ? c : [c as Hex]; }) : (Array.isArray(o.color) ? o.color : [o.color]) as readonly Hex[];
  const mean = given.map(toLab).reduce((s, c) => [s[0] + c[0] / given.length, s[1] + c[1] / given.length, s[2] + c[2] / given.length] as Triple, [0, 0, 0] as Triple), side = Math.max(b.w, b.h) * 2;
  return [{ pts: Array.from({ length: 9 }, (_, i): Pt => [b.cx + (i / 8 - 0.5) * side * 2.4, b.cy]), width: new Array(9).fill(side) as number[], rgb: labToRgb([mean[0] * 0.92, mean[1], mean[2]]), seed: makeRng(seed + "coat")(), load: 0.5 }];
}

/** Strokes to triangles. Same vertex layout as a ribbon: place; along, length, across, half width; red, green, blue; seed, load. */
export function oilMesh(strokes: readonly OilStroke[], scale: number, unit: number, origin: readonly [number, number]): { vertices: Float32Array; indices: Uint32Array } {
  const count = strokes.reduce((n, s) => n + s.pts.length, 0), vertices = new Float32Array(count * 2 * RIBBON_FLOATS), indices = new Uint32Array(Math.max(0, count - strokes.length) * 6), k = scale / unit; let v = 0, o = 0;
  for (const { pts, width, rgb, seed, load } of strokes) {
    const n = pts.length; let along = 0, total = 0; for (let i = 1; i < n; i++) total += Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]);
    for (let i = 0; i < n; i++) {
      if (i) along += Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]);
      const a = pts[Math.max(0, i - 1)]!, b = pts[Math.min(n - 1, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, half = Math.max(0.6, (width[i]! * scale) / 2 / BODY), x = pts[i]![0] * scale + origin[0], y = pts[i]![1] * scale + origin[1];
      for (let side = -1; side < 2; side += 2) { const q = (v + i * 2 + (side > 0 ? 1 : 0)) * RIBBON_FLOATS; vertices[q] = x + nx * half * side; vertices[q + 1] = y + ny * half * side; vertices[q + 2] = along * k; vertices[q + 3] = total * k; vertices[q + 4] = side; vertices[q + 5] = half / unit; vertices[q + 6] = rgb[0]; vertices[q + 7] = rgb[1]; vertices[q + 8] = rgb[2]; vertices[q + 9] = seed; vertices[q + 10] = load; }
      if (i) { const q = v + i * 2; indices[o++] = q - 2; indices[o++] = q - 1; indices[o++] = q; indices[o++] = q; indices[o++] = q - 1; indices[o++] = q + 1; }
    }
    v += n * 2;
  }
  return { vertices, indices };
}

export interface CurrentOptions {
  /** The way everything runs where nothing else pulls: radians, or a field. */ base?: number | ((x: number, y: number) => number);
  /** Whirls: centre, radius of their pull, and which way they turn. draw: 0 runs round, towards 1 it spirals in, below 0 out. */ swirls?: readonly { x: number; y: number; r: number; turn?: 1 | -1; draw?: number; pull?: number }[];
  /** Lines the flow runs along, in the direction they are drawn: a shore, a road, a back, a wisp. reach: px. */ along?: readonly { line: Shape; reach: number; pull?: number }[];
  /** How far the base wanders, in radians, and the size of its waves in px. */ wave?: number; size?: number; seed?: string | number;
}
/** One direction field from everything that moves the paint: a base, whirls and lines to run along. Use it as `flow` of oil, wash and hatch, or as `angle` of h.brush. */
export function currents({ base = 0, swirls = [], along = [], wave = 0.35, size = 420, seed = "currents" }: CurrentOptions = {}): (x: number, y: number) => number {
  const r = makeRng("currents/" + seed), waves = Array.from({ length: 4 }, (_, i) => { const a = r() * TAU, k = (TAU / size) * (0.6 + i * 0.45); return { x: Math.cos(a) * k, y: Math.sin(a) * k, at: r() * TAU, size: 1 / (1 + i * 0.6) }; }), most = waves.reduce((s, w) => s + w.size, 0);
  const lines = along.map(({ line, reach, pull = 1.6 }) => { const p = resample(line, Math.max(8, reach / 6)).pts; if (p.length < 2) bad("currents: a line needs two points"); return { reach, pull, parts: p.slice(1).map((b, i) => { const a = p[i]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (b[0] - a[0]) / l, (b[1] - a[1]) / l] as const; }) }; });
  for (const s of swirls) if (!(s.r > 0)) bad("currents: every swirl needs a radius r above 0");
  return (x, y) => {
    const a = (typeof base === "function" ? base(x, y) : base) + (wave ? (wave * waves.reduce((s, w) => s + Math.sin(x * w.x + y * w.y + w.at) * w.size, 0)) / most : 0); let u = Math.cos(a), v = Math.sin(a);
    for (const { x: cx, y: cy, r, turn = 1, draw = 0.12, pull = 3 } of swirls) { const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy) || 1e-6, w = pull * Math.exp(-((d / r) ** 2) * 1.6); u += w * ((-dy / d) * turn - (dx / d) * draw); v += w * ((dx / d) * turn - (dy / d) * draw); }
    for (const { parts, reach, pull } of lines) { let near = Infinity, p = 1, q = 0; for (const [px, py, cu, cv] of parts) { const d = (x - px) ** 2 + (y - py) ** 2; if (d < near) { near = d; p = cu; q = cv; } } const w = pull * Math.exp(-near / (reach * reach)); u += w * p; v += w * q; }
    return Math.atan2(v, u);
  };
}
