// Turns a mark call into drawing: hand wobble, line weight, brush touches. Geometry only; no pixels.
import { bad } from "./errors.ts";
import { TAU, clamp, lerp, lineNoise, makeRng, smoothstep } from "./math.ts";
import { blob, bounds, inside, resample } from "./shapes.ts";
import { RIBBON_FLOATS } from "./backend/types.ts";
import type { LimbShape } from "./shapes.ts";
import type { Rng } from "./math.ts";
import { KIN, tint } from "./colour.ts";
import type { ContourOptions, DabOptions, HatchOptions, Hex, ScumbleOptions, Shape, StrokeOptions, WashOptions } from "./types.ts";

type Pt = [number, number];
/** One pass of the hand. width is the full width in design px; tone and shade pick the pigment. */
export interface Path { pts: readonly Pt[]; width: number[]; press: number[]; tone: number; shade: number; /** Set on part of a line: how far along the whole one each point lies, and how long the whole one is. */ whole?: { at: number[]; length: number }; /** A second pass over part of an earlier path: which one, and between which shares of it. */ over?: { path: number; from: number; to: number } }
export interface Bristles { paths: Path[]; opacity: number; dry: number }

/** Move a line the way a hand drifts: slow wander plus a little tremor. The join of a closed shape stays closed. */
export function wander(shape: Shape, amount: number, seed: string, du: number, step = 4): Shape {
  if (!amount) return shape;
  const s = resample(shape, step * du), n = s.pts.length, len = n * step, slow = Math.max(3, Math.round(len / 90)), quick = Math.max(5, Math.round(len / 26));
  const p = s.closed, a = lineNoise(seed + "a", p ? slow : 0), b = lineNoise(seed + "b", p ? slow : 0), c = lineNoise(seed + "c", p ? quick : 0), d = lineNoise(seed + "d", p ? quick : 0);
  return { closed: s.closed, pts: s.pts.map(([x, y], i): Pt => { const t = i / n; return [x + (a(t * slow) + 0.32 * c(t * quick)) * amount, y + (b(t * slow) + 0.32 * d(t * quick)) * amount]; }) };
}

const lengths = (pts: readonly (readonly [number, number])[]): number[] => { let l = 0; return pts.map((p, i) => (i ? (l += Math.hypot(p[0] - pts[i - 1]![0], p[1] - pts[i - 1]![1])) : 0)); };

/** Weight along a line: slow swell from the arm, taper where the tool lands and lifts. */
function weigh(pts: readonly Pt[], width: number, pressure: number, taper: number, seed: string, du: number, lean: ((i: number) => number) | null = null, vary = 0.7, crayon = 0): Path {
  const at = lengths(pts), len = at[at.length - 1]! || 1, swell = lineNoise(seed + "s"), push = lineNoise(seed + "p"), rng = makeRng(seed + "t");
  const inn = rng.range(0.35, 1), out = rng.range(0.6, 1.25), reach = Math.min(len * 0.45, width * 7);
  const w: number[] = [], press: number[] = [];
  for (let i = 0; i < pts.length; i++) {
    const l = at[i]!, z = l / (95 * du), k = 1 - 0.14 * vary + vary * (0.74 * swell(z) + 0.3 * swell(z * 2.7 + 40)) + (lean ? lean(i) : 0);
    const ends = Math.min(1, smoothstep(-0.3 * reach, reach * inn, l) * 1.02) * Math.min(1, smoothstep(-0.12 * reach, reach * out, len - l) * 1.02);
    const blunt = 0.42 + 0.3 * crayon, lift = crayon ? crayon * (0.34 * push(z * 0.8 + 90) + 0.2 * push(z * 3.1 + 170)) : 0;
    w.push(Math.max(0.05, width * clamp(k + lift * 0.5, 0.3, 1.8) * lerp(1, blunt + (1 - blunt) * ends, taper)));
    press.push(clamp(pressure * (0.96 + 0.16 * push(z * 1.4) + 0.1 * (k - 0.92) + lift) * lerp(1, 0.45 + 0.55 * ends, taper), 0, 1.25));
  }
  return { pts, width: w, press, tone: rng(), shade: rng.range(-0.12, 0.12) };
}

export interface Settled<O> { o: O; seed: string; du: number }

export function strokePaths(shapes: readonly Shape[], { o, seed, du }: Settled<StrokeOptions>): Path[] {
  const width = o.width!, wobble = o.wobble!, smudge = clamp(o.smudge ?? 0), crayon = clamp(((o.tooth ?? 0.7) - 0.3) / 0.35) * (1 - smudge), paths: Path[] = [];
  shapes.forEach((s, i) => {
    const first = paths.length, id = seed + ":" + i, line = wander(resample(s, 3 * du), wobble, id, du, 3).pts as Pt[], pts = s.closed ? [...line, line[0]!] : line, n = pts.length;
    paths.push(weigh(pts, width, o.pressure ?? 0.85, o.taper ?? 0.7, id, du, null, (0.4 + 0.15 * crayon) * (1 - 0.65 * smudge), crayon));
    // A crayon goes back over part of a long line, never quite on it.
    const rng = makeRng(id + "again"), long = n * 3;
    if (crayon < 0.4 || long < 190) return;
    for (let k = 0, times = Math.min(3, Math.round(long / 420 + rng() * 0.8)); k < times; k++) {
      const from = Math.floor(rng() * n * 0.7), to = Math.min(n, from + Math.floor((rng.range(70, 210)) / 3)), dx = rng.range(-0.42, 0.42) * width, dy = rng.range(-0.42, 0.42) * width;
      if (to - from > 8) paths.push({ ...weigh(wander({ closed: false, pts: pts.slice(from, to).map(([x, y]): Pt => [x + dx, y + dy]) }, wobble, id + "again" + k, du, 3).pts as Pt[], width * rng.range(0.5, 0.85), (o.pressure ?? 0.85) * 0.9, 0.9, id + "again" + k, du, null, 1, crayon), over: { path: first, from: from / n, to: to / n } });
    }
  });
  return widen(paths, width, seed, du);
}

/** Lays every path of a wide mark in passes, and keeps second passes pointing at the line they go over. */
function widen(paths: readonly Path[], width: number, seed: string, du: number): Path[] {
  const out: Path[] = [], at: number[] = [];
  paths.forEach((p, i) => {
    const start = out.length;
    at.push(start);
    const [first, ...rest] = passes(p.over ? { ...p, over: { ...p.over, path: at[p.over.path]! } } : p, width, seed + i, du);
    out.push(first!, ...rest.map((q) => ({ ...q, over: { ...q.over!, path: start } })));
  });
  return out;
}

/** A wide mark is several narrow passes laid side by side, each landing, lifting and pressing a little differently. */
function passes(path: Path, width: number, seed: string, du: number): Path[] {
  const n = Math.min(9, Math.round(width / (6.4 * du)));
  if (width < 13 * du || n < 2) return [path];
  const rng = makeRng(seed + "side"), { pts } = path, at = lengths(pts), len = at[at.length - 1]!, each = (width / n) * 1.45;
  // The side of the stick smears a film first; the passes sit on it. Under a line it is nearly the whole mark, so that a brow or a mouth stays one line from far off.
  const body = lerp(0.9, 0.36, smoothstep(20, 60, width / du)), film: Path = { ...path, press: path.press.map((p) => p * body) };
  return [film, ...Array.from({ length: n }, (_, k) => {
    const off = ((k + 0.5) / n - 0.5) * (width - each * 0.3), lift = lineNoise(seed + "lift" + k), late = rng() * width * 0.9, early = rng() * width * 1.5, hard = rng.range(0.72, 1.16), out: Path = { pts: [], width: [], press: [], tone: path.tone, shade: path.shade + rng.range(-0.05, 0.05), over: { path: 0, from: late / (len || 1), to: Math.max(0, 1 - early / (len || 1)) } }, line = out.pts as Pt[];
    for (let i = 0; i < pts.length; i++) {
      if (at[i]! < late || at[i]! > len - early) continue;
      const p = pts[Math.max(0, i - 1)]!, q = pts[Math.min(pts.length - 1, i + 1)]!, l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, d = off + lift(at[i]! / (46 * du)) * each * 0.55;
      line.push([pts[i]![0] - ((q[1] - p[1]) / l) * d, pts[i]![1] + ((q[0] - p[0]) / l) * d]);
      out.width.push(each * clamp(path.width[i]! / width, 0.4, 1.3)); out.press.push(clamp(path.press[i]! * hard * (1 + 0.4 * lift(at[i]! / (70 * du) + 60)), 0, 1.25));
    }
    return out;
  }).filter((p) => p.pts.length > 1)];
}

/** Where a drawn line turns so hard that a hand would stop and start again. */
function corners(pts: readonly Pt[], closed: boolean): number[] {
  const n = pts.length, turn = (i: number) => {
    if (!closed && (i < 3 || i > n - 4)) return 0;
    const a = pts[(i - 3 + n) % n]!, b = pts[i]!, c = pts[(i + 3) % n]!, ux = b[0] - a[0], uy = b[1] - a[1], vx = c[0] - b[0], vy = c[1] - b[1];
    return Math.abs(Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy));
  };
  const t = pts.map((_, i) => turn(i)), out: number[] = [];
  for (let i = 0; i < n; i++) if (t[i]! > 0.75 && [-3, -2, -1, 1, 2, 3].every((d) => t[(i + d + n) % n]! < t[i]! || (t[(i + d + n) % n] === t[i] && d > 0))) out.push(i);
  return out;
}

export function contourPaths(shapes: readonly Shape[], { o, seed, du }: Settled<ContourOptions>): Path[] {
  // Worn edges and lighter stretches take about a third off a line, so it starts wider than it is meant to look.
  const width = o.width! * 1.4, slip = o.slip!, overshoot = o.overshoot!, breaks = o.breaks ?? 0.05, vary = o.vary ?? 0.75, passes = o.passes ?? 1, restate = slip > 0 && vary > 0.3, step = 3 * du, paths: Path[] = [];
  shapes.forEach((shape, index) => {
    for (let pass = 0; pass < passes; pass++) {
      const id = seed + ":" + index + ":" + pass, rng = makeRng(id), dir = rng() * TAU, by = slip * rng.range(0.4, 0.9) * (1 + pass);
      const line = wander(shape, o.wobble! * (1 + pass * 0.7), id, du, 3).pts as Pt[], n = line.length, closed = shape.closed;
      if (n < 3) continue;
      const hard = corners(line, closed), cuts = [...hard];
      if (closed && !cuts.length) cuts.push(Math.floor(rng() * n));
      if (!closed) cuts.unshift(0);
      const parts: { from: number; to: number }[] = [];
      cuts.forEach((from, i) => {
        const last = i === cuts.length - 1, to = last ? (closed ? cuts[0]! + n : n - 1) : cuts[i + 1]!, long = ((to - from) * step) / (rng.range(330, 620) * du), k = Math.max(1, Math.round(long));
        for (let j = 0; j < k; j++) parts.push({ from: Math.round(lerp(from, to, j / k + (j ? rng.range(-0.12, 0.12) / k : 0))), to: Math.round(lerp(from, to, (j + 1) / k)) });
      });
      for (const [i, part] of parts.entries()) {
        const at = (j: number): Pt => line[closed ? ((j % n) + n) % n : clamp(j, 0, n - 1)]!;
        const gap = (limit: number) => (rng() < breaks * 3.2 ? -Math.round((rng.range(1.2, 4.5) * width) / step) : Math.round((rng.range(0.1, 0.8) * limit) / step));
        const whole = parts.length === 1 && !closed, runIn = whole ? 0 : gap(overshoot * 0.7), runOut = whole ? 0 : gap(overshoot);
        const a = part.from - (runIn < 0 ? runIn : Math.min(1, runIn)), b = part.to + (runOut < 0 ? runOut : 0);
        if (b - a < 2) continue;
        const ox = Math.cos(dir) * by + rng.range(-0.45, 0.45) * slip, oy = Math.sin(dir) * by + rng.range(-0.45, 0.45) * slip, pts: Pt[] = [];
        for (let j = a; j <= b; j++) { const p = at(j); pts.push([p[0] + ox, p[1] + oy]); }
        if (runOut > 0) {
          const corner = hard.includes(((part.to % n) + n) % n), p = pts[pts.length - 1]!, q = pts[Math.max(0, pts.length - 4)]!, l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1;
          for (let j = 1; j <= (corner ? Math.min(runOut, 3) : runOut); j++) pts.push(corner ? [p[0] + ((p[0] - q[0]) / l) * j * step * 0.7, p[1] + ((p[1] - q[1]) / l) * j * step * 0.7] : ((r) => [r[0] + ox, r[1] + oy] as Pt)(at(part.to + j)));
        }
        const box = closed ? bounds(shape) : null;
        const lean = box ? (j: number) => { const p = pts[j]!; return 0.14 * (((p[1] - box.cy) / (box.h || 1)) * 0.8 + ((p[0] - box.cx) / (box.w || 1)) * 0.35); } : null;
        paths.push(weigh(pts, width * (pass ? 0.6 : 1), o.pressure ?? 0.95, 0.72, id + ":" + i, du, vary ? lean : null, vary));
        // Now and then the hand goes over part of a line again, thinner and not quite on top.
        if (restate && pts.length > 14 && rng() < 0.28) {
          const start = Math.floor(rng.range(0.05, 0.5) * pts.length), end = Math.min(pts.length, start + Math.floor(rng.range(0.3, 0.6) * pts.length)), dx = rng.range(-0.8, 0.8) * width, dy = rng.range(-0.8, 0.8) * width;
          const again = pts.slice(start, end).map(([x, y], j, all): Pt => [x + dx * (j / all.length), y + dy * (j / all.length)]);
          if (again.length > 6) paths.push({ ...weigh(again, width * 0.5, (o.pressure ?? 0.95) * 0.85, 0.9, id + ":r" + i, du, null, vary), over: { path: paths.length - 1, from: start / pts.length, to: end / pts.length } });
        }
      }
    }
  });
  return paths;
}

const crossings = (pts: readonly Pt[], y: number): number[] => {
  const hits: number[] = [];
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const p = pts[i]!, q = pts[j]!; if (p[1] > y !== q[1] > y) hits.push(((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]) + p[0]); }
  return hits.sort((a, b) => a - b);
};
const turner = (angle: number) => { const c = Math.cos(angle), s = Math.sin(angle); return { to: ([x, y]: readonly [number, number]): Pt => [x * c + y * s, -x * s + y * c], back: ([x, y]: Pt): Pt => [x * c - y * s, x * s + y * c] }; };

export function hatchPaths(shapes: readonly Shape[], { o, seed, du }: Settled<HatchOptions>): Path[] {
  const width = o.width!, spacing = o.spacing!, overshoot = o.overshoot!, rng = makeRng(seed), { angle = -0.9, pressure = 0.74, jitter = 0.35, bend = 0.06, fade = 0.3, scribble = 0 } = o, paths: Path[] = [];
  const side = smoothstep(8, 16, width / du);
  // The side of a stick mostly brushes the paper; now and then the hand leans on it.
  const add = (pts: Pt[]) => paths.push(weigh(pts, width, pressure * lerp(rng.range(0.78, 1.14), rng.range(0.66, 1.05), side), 0.62, seed + ":" + paths.length, du, null, 0.7, lerp(0.5, 1, side)));
  for (const shape of shapes) {
    if (o.flow) { flowPaths(shape, o.flow, spacing, fade, rng, du, add); continue; }
    const { to, back } = turner(angle), turned = shape.pts.map(to), b = bounds({ pts: turned, closed: true });
    let carry: Pt[] | null = null, flip = false;
    for (let y = b.y + spacing * rng(); y < b.y + b.h; y += spacing * (1 + (rng() - 0.5) * jitter * 1.6)) {
      const hits = crossings(turned, y);
      for (let i = 0; i + 1 < hits.length; i += 2) {
        const span = hits[i + 1]! - hits[i]!;
        if (span < width * 0.6) continue;
        const x0 = hits[i]! + (rng() - 0.6) * overshoot * 2 + span * fade * rng() * 0.45, x1 = hits[i + 1]! - (rng() - 0.6) * overshoot * 2 - span * fade * rng() * 0.65;
        if (x1 - x0 < width) continue;
        const steps = Math.max(5, Math.ceil((x1 - x0) / (6 * du))), sag = (x1 - x0) * bend * (rng() * 1.5 - 0.35), tilt = (rng() - 0.5) * spacing * jitter * 2.6, shake = lineNoise(seed + "h" + paths.length + ":" + i), pts: Pt[] = [];
        for (let k = 0; k <= steps; k++) { const t = k / steps, x = lerp(x0, x1, t); pts.push(back([x, y + Math.sin(t * Math.PI) * sag + tilt * (t - 0.5) + shake((x - x0) / (55 * du)) * 1.6 * du])); }
        if (flip) pts.reverse();
        const joined = hits.length === 2 && rng() < scribble;
        if (carry) {
          const a = carry[carry.length - 1]!, z = pts[0]!, c = carry[Math.max(0, carry.length - 3)]!, l = Math.hypot(a[0] - c[0], a[1] - c[1]) || 1, r = spacing * 0.8, m: Pt = [(a[0] + z[0]) / 2 + ((a[0] - c[0]) / l) * r, (a[1] + z[1]) / 2 + ((a[1] - c[1]) / l) * r];
          for (let k = 1; k < 6; k++) { const t = k / 6, u = 1 - t; carry.push([u * u * a[0] + 2 * u * t * m[0] + t * t * z[0], u * u * a[1] + 2 * u * t * m[1] + t * t * z[1]]); }
          carry.push(...pts);
        } else carry = pts;
        flip = !flip;
        if (!joined || carry.length > 900) { add(carry); carry = null; if (!scribble) flip = false; }
      }
    }
    if (carry) add(carry);
  }
  return widen(paths, width, seed, du);
}

function flowPaths(shape: Shape, flow: (x: number, y: number) => number, spacing: number, fade: number, rng: Rng, du: number, add: (pts: Pt[]) => void): void {
  const b = bounds(shape), cell = spacing * 0.85, cols = Math.ceil(b.w / cell) + 1, taken = new Set<number>(), step = 4 * du;
  const key = (x: number, y: number) => Math.floor((y - b.y) / cell) * cols + Math.floor((x - b.x) / cell);
  const rows = new Map<number, number[]>();
  const has = (x: number, y: number) => { const r = Math.round(y / du); if (!rows.has(r)) rows.set(r, crossings(shape.pts as readonly Pt[] as Pt[], r * du + 1e-4)); let odd = false; for (const h of rows.get(r)!) { if (h > x) break; odd = !odd; } return odd; };
  const starts: Pt[] = [];
  for (let y = b.y + cell / 2; y < b.y + b.h; y += cell) for (let x = b.x + cell / 2; x < b.x + b.w; x += cell * 3) starts.push([x + (rng() - 0.5) * cell * 2.4, y + (rng() - 0.5) * cell]);
  for (let i = starts.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [starts[i], starts[j]] = [starts[j]!, starts[i]!]; }
  for (const start of starts) {
    if (!has(start[0], start[1]) || taken.has(key(start[0], start[1]))) continue;
    const half = (sign: number) => {
      const pts: Pt[] = []; let [x, y] = start, shared = 0; const limit = (Math.max(b.w, b.h) / step) * rng.range(1 - fade * 1.4, 1) * 0.6;
      for (let i = 0; i < limit; i++) { const a = flow(x, y); if (!Number.isFinite(a)) bad("hatch: flow must return an angle in radians"); x += Math.cos(a) * step * sign; y += Math.sin(a) * step * sign; shared = taken.has(key(x, y)) ? shared + 1 : 0; if (!has(x, y) || shared * step > spacing * 5) break; pts.push([x, y]); }
      return pts;
    };
    const pts = [...half(-1).reverse(), start, ...half(1)];
    if (pts.length < 5) continue;
    for (const p of pts) taken.add(key(p[0], p[1]));
    add(pts);
  }
}

/** The brush touches that lie inside a wash. They follow the shape's upper edge, or a limb's own spine. */
export function washTouches(shapes: readonly Shape[], { o, seed, du }: Settled<WashOptions>): Path[] {
  const rng = makeRng(seed + "touch"), mood = lineNoise(seed + "mood"), patches = o.patches ?? 0.4, colors = Array.isArray(o.color) ? o.color.length : 1, paths: Path[] = [];
  const paint = (pts: Pt[], width: number, press: number) => {
    const p = weigh(pts, width, press, 0.12, seed + "t" + paths.length, du, null, 0.35);
    const m = pts[pts.length >> 1]!, u = (m[0] + m[1] * 0.35) / (150 * du), v = (m[1] - m[0] * 0.2) / (110 * du), field = 0.6 * mood(u + 3 * mood(v * 0.6 + 50)) + 0.6 * mood(v + 90);
    // Which of the given colours is loaded drifts across the area; which of its kin, in smaller groups.
    const pick = Math.min(colors - 1, Math.floor(clamp(0.5 + field * 1.1 + rng.range(-0.2, 0.2)) * colors)), kin = 0.42 + 0.95 * mood(u * 1.9 + 300 + 2 * mood(v * 1.7 + 400)) + rng.range(-0.24, 0.24);
    p.tone = (pick * KIN + Math.floor(clamp(kin) * (KIN - 0.01))) / (colors * KIN - 1);
    p.shade = (mood(v * 1.3 + 200 + u * 0.4) * 0.3 + rng.range(-0.14, 0.14)) * lerp(0.45, 1, smoothstep(10, 50, width / du));
    paths.push(p);
  };
  for (const shape of shapes) {
    const limb = shape as Partial<LimbShape> & Shape;
    if (limb.spine && limb.spread) {
      const wide = Math.max(...limb.spread), len = lengths(limb.spine).at(-1)!, n = wide < 14 * du ? 0 : Math.round(patches * clamp(len / wide, 1, 6) * 1.6);
      for (let i = 0; i < n; i++) {
        const a = rng() * 0.6, z = Math.min(1, a + rng.range(0.3, 0.8)), side = rng.range(-0.3, 0.3), from = Math.floor(a * (limb.spine.length - 1)), to = Math.ceil(z * (limb.spine.length - 1)), pts: Pt[] = [];
        for (let k = from; k <= to; k++) { const p = limb.spine[k]!, q = limb.spine[Math.min(limb.spine.length - 1, k + 1)]!, r = limb.spine[Math.max(0, k - 1)]!, l = Math.hypot(q[0] - r[0], q[1] - r[1]) || 1, w = limb.spread[k]! * side; pts.push([p[0] - ((q[1] - r[1]) / l) * w, p[1] + ((q[0] - r[0]) / l) * w]); }
        if (pts.length > 2) paint(pts, wide * rng.range(0.35, 0.7), rng.range(0.4, 0.85));
      }
      continue;
    }
    const { to, back } = turner(o.angle ?? 0.12), turned = shape.pts.map(to), b = bounds({ pts: turned, closed: true });
    if (Math.min(b.w, b.h) < 26 * du) continue;
    const base = clamp(Math.min(b.w, b.h) * 0.28, 9 * du, 96 * du), area = Math.abs(turned.reduce((s, p, i) => { const q = turned[(i + 1) % turned.length]!; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
    const n = Math.min(420, Math.round((patches * (area > 60000 * du * du ? 4 : 6) * area) / (base * base * 3.6))), flipped = turned.map(([x, y]): Pt => [y, x]), edge = new Map<number, number | null>();
    const top = (x: number) => { const k = Math.round(x / (12 * du)); if (!edge.has(k)) { const h = crossings(flipped, k * 12 * du + 1e-4); edge.set(k, h.length ? h[0]! : null); } return edge.get(k)!; };
    for (let i = 0; i < n; i++) {
      const w = base * rng.range(0.45, 1.35), len = w * rng.range(1.9, 5), y = b.y + b.h * rng(), hits = crossings(turned, y);
      if (hits.length < 2) continue;
      const k = 2 * Math.floor(rng() * Math.floor(hits.length / 2)), mid = lerp(hits[k]!, hits[k + 1]!, rng()), first = top(mid), follow = first === null ? 0 : lerp(1, 0.25, clamp((y - first) / (b.h || 1))), sag = len * rng.range(-0.09, 0.09), steps = Math.max(6, Math.ceil(len / (4 * du))), pts: Pt[] = [];
      for (let j = 0; j <= steps; j++) { const t = j / steps, x = mid + (t - 0.5) * len, e = top(x); pts.push([x, y + Math.sin(t * Math.PI) * sag + (e === null || first === null ? 0 : clamp(e - first, -len * 0.4, len * 0.4) * follow)]); }
      // Where the edge above jumps, the hand glides on instead of jumping with it.
      const slope = (len / steps) * 0.4;
      for (let j = 1; j < pts.length; j++) pts[j]![1] = pts[j - 1]![1] + clamp(pts[j]![1] - pts[j - 1]![1], -slope, slope);
      const lean = rng.range(-0.5, 0.5), lc = Math.cos(lean), ls = Math.sin(lean);
      for (const p of pts) { const px = p[0] - mid, py = p[1] - y; p[0] = mid + px * lc - py * ls; p[1] = y + px * ls + py * lc; }
      for (let pass = 0; pass < 24; pass++) for (let j = 1; j < pts.length - 1; j++) pts[j]![1] = (pts[j - 1]![1] + 2 * pts[j]![1] + pts[j + 1]![1]) / 4;
      if (o.flow) {
        // The stroke goes where the field sends it, both ways from its middle.
        const step = len / steps, go = (sign: number) => { const line: Pt[] = []; let [px, py] = back([mid, y]); for (let j = 0; j < steps / 2; j++) { const a = o.flow!(px, py); if (!Number.isFinite(a)) bad("wash: flow must return an angle in radians"); px += Math.cos(a) * step * sign; py += Math.sin(a) * step * sign; line.push([px, py]); } return line; };
        paint([...go(-1).reverse(), back([mid, y]), ...go(1)], w, rng.range(0.55, 1));
        continue;
      }
      paint(pts.map(back), w, rng.range(0.55, 1));
    }
  }
  return paths;
}

/** The patches of a scumble: loose brush-shaped pieces, each a small wash of its own, and the crayon rubbed over some of them. */
export function scumblePatches(shapes: readonly Shape[], { o, seed, du }: Settled<ScumbleOptions>): { patches: { shape: Shape; o: WashOptions }[]; rubs: { shape: Shape; o: HatchOptions }[] } {
  const rng = makeRng(seed), colors = (Array.isArray(o.color) ? o.color : [o.color]) as Hex[], b = bounds(shapes), { angle = -0.1, spread = 0.35, softness = 0.25, dry = 0.45, glaze = 0.12, crayon = 0.25, opacity = 0.92 } = o, rubs: { shape: Shape; o: HatchOptions }[] = [], size = o.size!, out: { shape: Shape; o: WashOptions }[] = [];
  const [lo, hi] = typeof size === "number" ? [size * 0.45, size * 1.35] : size, covered = shapes.reduce((sum, s) => sum + Math.abs(s.pts.reduce((a, p, i) => { const q = s.pts[(i + 1) % s.pts.length]!; return a + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2, 0);
  const count = o.count ?? Math.min(90, Math.round((covered / (((lo + hi) / 2) ** 2 * 0.25)) * 0.95)), steps = 9;
  // Work gathers in a few places and leaves the rest quiet.
  const foci = o.focus?.length ? o.focus : Array.from({ length: 2 }, () => [b.x + b.w * rng.range(0.1, 0.9), b.y + b.h * rng.range(0.15, 0.9)] as const), near = Math.sqrt(b.w * b.h) * 0.27;
  for (let tries = 0; out.length < count && tries < count * 60; tries++) {
    const x = b.x + rng() * b.w, y = b.y + rng() * b.h;
    if (!shapes.some((s) => inside(s, x, y))) continue;
    const busy = Math.max(...foci.map((f) => Math.exp(-(((x - f[0]!) ** 2 + (y - f[1]!) ** 2) / near ** 2))));
    if (rng() > 0.14 + busy) continue;
    const long = lerp(lo, hi, rng() ** 1.4) * lerp(1.2, 0.75, busy), wide = long * rng.range(0.2, 0.52), turn = (typeof angle === "function" ? angle(x, y) : angle) + (rng() - 0.5) * 2 * spread, c = Math.cos(turn), q = Math.sin(turn), bow = (rng() - 0.5) * wide * 0.7, pts: Pt[] = [];
    if (!Number.isFinite(turn)) bad("scumble: angle must give a number in radians");
    for (let i = 0; i < steps * 2; i++) {
      const top = i < steps, t = (top ? i : steps * 2 - 1 - i) / (steps - 1), half = (wide / 2) * Math.sin(Math.PI * clamp(t * 0.86 + 0.08)) ** 0.55 * rng.range(0.86, 1.12), u = (t - 0.5) * long + (rng() - 0.5) * wide * 0.12, v = (top ? -half : half) + Math.sin(t * Math.PI) * bow;
      pts.push([x + u * c - v * q, y + u * q + v * c]);
    }
    const melt = rng() < softness, drag = !melt && rng() < dry, base = tint(rng.pick(colors), { l: busy * rng.range(-0.12, 0.07) });
    out.push({ shape: blob(pts, { steps: 5 }), o: { color: [tint(base, { l: -0.045, h: -4 }), base, tint(base, { l: 0.04, h: 5 })], opacity: opacity * rng.range(0.7, 1), variation: 0.9, mottle: 0.75, patches: 0.35, pooling: melt ? 0 : rng.range(0, 0.35), wobble: 5 * du, rough: 0.55, soft: melt ? wide * rng.range(0.2, 0.42) : drag ? 0 : wide * rng.range(0.03, 0.12), dry: drag ? rng.range(0.3, 0.6) : 0.1, angle: turn, mode: rng() < glaze ? "glaze" : "gouache" } });
    if (rng() < crayon * lerp(0.4, 2.2, busy)) {
      const up = rng() < 0.6, w = clamp(wide * 0.09, 4 * du, 10 * du), h = rng.range(0.22, 0.42), bar = [[-0.42, -h], [0.1, -h * 1.2], [0.46, -h * 0.5], [0.4, h], [-0.2, h * 1.1], [-0.5, h * 0.4]].map(([a, d]): Pt => { const u = a! * long, v = d! * wide; return [x + u * c - v * q, y + u * q + v * c]; });
      rubs.push({ shape: blob(bar, { steps: 4 }), o: { color: tint(rng.pick(colors), { l: up ? rng.range(0.07, 0.15) : -rng.range(0.07, 0.13), c: up ? 1.05 : 1 }), width: w, spacing: w * rng.range(0.9, 1.9), angle: turn, pressure: rng.range(0.42, 0.62), tooth: 0.86, bend: 0.1, jitter: 0.7, overshoot: long * 0.08 } });
    }
  }
  return { patches: out, rubs };
}

/** Whole brush touches for a dry wash made only of limbs. */
export function limbPaths(shapes: readonly Shape[], seed: string, du: number): Path[] | null {
  if (!shapes.every((s) => (s as Partial<LimbShape>).spine)) return null;
  return (shapes as readonly LimbShape[]).map((s, i) => {
    const line = wander({ pts: s.spine, closed: false }, 1.4 * du, seed + "l" + i, du), n = line.pts.length, rng = makeRng(seed + "l" + i);
    const spread = (t: number) => { const f = t * (s.spread.length - 1), k = Math.floor(f); return lerp(s.spread[k]!, s.spread[Math.min(s.spread.length - 1, k + 1)]!, f - k); };
    return { pts: line.pts as Pt[], width: line.pts.map((_, j) => spread(j / Math.max(1, n - 1)) * 1.12), press: line.pts.map(() => 1), tone: rng.range(0.25, 0.75), shade: rng.range(-0.1, 0.1) };
  });
}

/** Touches of thick paint: part round, part squared off by the brush, with a few flicked specks. */
export function dabShapes(points: readonly (readonly [number, number])[], { o, seed, du }: Settled<DabOptions>): Shape[][] {
  const rng = makeRng(seed), size = o.size!, [lo, hi] = typeof size === "number" ? [size * 0.7, size * 1.2] : size, squash = o.squash ?? 0.66, colors = Array.isArray(o.color) ? o.color.length : 1, groups: Shape[][] = Array.from({ length: colors }, () => []);
  for (const [x, y] of points) {
    const r = lerp(lo, hi, rng() ** 1.3) / 2, turn = o.angle ?? rng() * TAU, flat = squash * rng.range(0.8, 1.2), tooth = o.tooth ?? 0.32, c = Math.cos(turn), s = Math.sin(turn);
    const n = 6 + Math.floor(rng() * 3), loose = 0.1 + tooth * 0.75, first = rng() * TAU;
    const knots = Array.from({ length: n }, (_, i): [number, number, 0 | 1] => {
      const t = first + ((i + rng.range(-0.25, 0.25)) / n) * TAU, k = r * 1.06 * (1 + rng.range(-loose, loose)), px = Math.cos(t) * k, py = Math.sin(t) * k * flat;
      return [x + px * c - py * s, y + px * s + py * c, rng() < tooth * 1.5 ? 1 : 0];
    });
    const pts = blob(knots, { steps: 5 }).pts as Pt[];
    const group = groups[Math.floor(rng() * colors)]!;
    group.push({ pts, closed: true });
    if (r > 4 * du && rng() < tooth * 1.6) {
      const t = turn + (rng() < 0.5 ? 0 : Math.PI) + rng.range(-0.5, 0.5), d = r * rng.range(1.15, 1.6), q = r * rng.range(0.1, 0.22);
      group.push({ closed: true, pts: Array.from({ length: 8 }, (_, i): Pt => [x + Math.cos(t) * d + Math.cos((i / 8) * TAU) * q * 1.5, y + Math.sin(t) * d + Math.sin((i / 8) * TAU) * q]) });
    }
  }
  return groups;
}

/**
 * The part of a drawn line between two shares of its length. Weight, pressure and grain were settled for the whole line
 * and stay where they are, so a line can grow without its texture moving. Emptied paths keep their place in the list.
 */
export function part(paths: readonly Path[], from: number, to: number): Path[] {
  const measured = paths.map((p) => lengths(p.pts)), sizes = measured.map((l) => l[l.length - 1] ?? 0), total = paths.reduce((s, p, i) => s + (p.over ? 0 : sizes[i]!), 0), starts: number[] = [];
  let before = 0;
  return paths.map((p, i) => {
    const at = measured[i]!, length = sizes[i]!, o = p.over;
    const start = o ? starts[o.path]! + sizes[o.path]! * o.from : before, long = o ? sizes[o.path]! * (o.to - o.from) || 1 : length || 1, a = Math.max(0, ((from * total - start) / long) * length), b = Math.min(length, ((to * total - start) / long) * length);
    starts.push(start);
    if (!o) before += length;
    const out: Path = { ...p, pts: [], width: [], press: [], whole: { at: [], length } };
    if (!(b > a)) return out;
    const add = (l: number) => {
      let k = 1;
      while (k < at.length - 1 && at[k]! < l) k++;
      const t = clamp((l - at[k - 1]!) / (at[k]! - at[k - 1]! || 1)), w = lerp(p.width[k - 1]!, p.width[k]!, t), tip = Math.min(a > 0 ? (l - a) / (w * 0.7) : 1, b < length ? (b - l) / (w * 0.7) : 1, 1);
      (out.pts as Pt[]).push([lerp(p.pts[k - 1]![0], p.pts[k]![0], t), lerp(p.pts[k - 1]![1], p.pts[k]![1], t)]);
      out.width.push(w * Math.sqrt(Math.max(0.06, 1 - (1 - tip) ** 2))); out.press.push(lerp(p.press[k - 1]!, p.press[k]!, t)); out.whole!.at.push(l);
    };
    add(a);
    for (const l of at) if (l > a && l < b) add(l);
    add(b);
    return out;
  });
}

/** Paths to triangles: a strip per path, a little wider than the line so its edge can fade over a pixel. */
export function ribbonMesh(paths: readonly Path[], scale: number, unit: number, origin: readonly [number, number], seed: string): { vertices: Float32Array; indices: Uint32Array } {
  let count = 0;
  for (const p of paths) if (p.pts.length > 1) count += p.pts.length;
  const vertices = new Float32Array(count * 2 * RIBBON_FLOATS), indices: number[] = [], rng = makeRng(seed + "mesh");
  let v = 0;
  for (const p of paths) {
    const n = p.pts.length;
    if (n < 2) { if (p.whole) { rng(); rng(); } continue; }
    const at = p.whole?.at ?? lengths(p.pts), k = scale / unit, total = (p.whole?.length ?? at[n - 1]!) * k, sa = rng(), sb = rng();
    for (let i = 0; i < n; i++) {
      // A wide stick turns as one piece, so its angle comes from a stretch of line, not from one short step.
      let from = Math.max(0, i - 1), to = Math.min(n - 1, i + 1);
      for (const reach = p.width[i]! * 0.45; from > 0 && at[i]! - at[from]! < reach; from--); for (const reach = p.width[i]! * 0.45; to < n - 1 && at[to]! - at[i]! < reach; to++);
      const a = p.pts[from]!, b = p.pts[to]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l;
      const half = Math.max(0.4, (p.width[i]! * scale) / 2), wide = half + 0.8, x = p.pts[i]![0] * scale + origin[0], y = p.pts[i]![1] * scale + origin[1];
      for (const side of [-1, 1]) vertices.set([x + nx * wide * side, y + ny * wide * side, at[i]! * k, total, (side * wide) / half, half / unit, p.press[i]!, p.tone, p.shade, sa, sb], (v + i * 2 + (side > 0 ? 1 : 0)) * RIBBON_FLOATS);
      if (i) { const q = v + i * 2; indices.push(q - 2, q - 1, q, q, q - 1, q + 1); }
    }
    v += n * 2;
  }
  return { vertices, indices: new Uint32Array(indices) };
}
