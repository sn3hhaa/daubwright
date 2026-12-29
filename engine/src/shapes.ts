// Shapes: pure geometry in design pixels. A Shape is { pts: [[x, y], ...], closed }.
import { bad } from "./errors.ts";
import { TAU, clamp, lerp, makeRng } from "./math.ts";
import type { CameraOptions, PlaceOptions, Point, Seed, Shape, XY } from "./types.ts";

type Pt = [number, number];
/** A limb remembers the line it was built on, so a wash can run its bristles along it. */
export interface LimbShape extends Shape { readonly spine: readonly Pt[]; readonly spread: readonly number[] }

function checkPoints(points: readonly Point[], who: string): void {
  if (!Array.isArray(points) || points.length < 2) bad(who + ": needs at least 2 points");
  for (const p of points) {
    if (!Array.isArray(p) || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) {
      bad(who + ": bad point " + JSON.stringify(p) + ", expected [x, y] or [x, y, 1] for a corner");
    }
  }
}

/** Smooth curve through points. A point written [x, y, 1] is a hard corner. */
export function curve(points: readonly Point[], { closed = false, steps = 14 }: { closed?: boolean; steps?: number } = {}): Shape {
  checkPoints(points, "curve");
  const n = points.length, out: Pt[] = [];
  const at = (i: number) => (closed ? points[(i + n) % n] : points[clamp(i, 0, n - 1)]);
  const spans = closed ? n : n - 1;
  for (let i = 0; i < spans; i++) {
    const p1 = at(i), p2 = at(i + 1);
    const p0 = p1[2] ? p1 : at(i - 1), p3 = p2[2] ? p2 : at(i + 2);
    const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const reach = (a: Point, b: Point) => Math.min(1, len / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1) * 1.6);
    const k1 = reach(p0, p2) / 6, k2 = reach(p1, p3) / 6;
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) * k1, p1[1] + (p2[1] - p0[1]) * k1];
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) * k2, p2[1] - (p3[1] - p1[1]) * k2];
    for (let s = 0; s < steps; s++) {
      const t = s / steps, u = 1 - t;
      out.push([
        u * u * u * p1[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p2[0],
        u * u * u * p1[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p2[1],
      ]);
    }
  }
  if (!closed) out.push([points[n - 1][0], points[n - 1][1]]);
  return { pts: out, closed };
}

/** Closed organic shape through points. */
export const blob = (points: readonly Point[], opts: { steps?: number } = {}): Shape => curve(points, { ...opts, closed: true });

/** Straight-sided closed shape; round > 0 softens every corner by that many px. */
export function poly(points: readonly Point[], { round = 0 }: { round?: number } = {}): Shape {
  checkPoints(points, "poly");
  if (!round) return { pts: points.map((p): Pt => [p[0], p[1]]), closed: true };
  const n = points.length, out: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = points[(i + n - 1) % n], b = points[i], c = points[(i + 1) % n];
    const la = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, lc = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1;
    const ra = Math.min(round, la / 2) / la, rc = Math.min(round, lc / 2) / lc;
    const s: Pt = [lerp(b[0], a[0], ra), lerp(b[1], a[1], ra)], e: Pt = [lerp(b[0], c[0], rc), lerp(b[1], c[1], rc)];
    for (let k = 0; k <= 6; k++) {
      const t = k / 6, u = 1 - t;
      out.push([u * u * s[0] + 2 * u * t * b[0] + t * t * e[0], u * u * s[1] + 2 * u * t * b[1] + t * t * e[1]]);
    }
  }
  return { pts: out, closed: true };
}

export const rect = (x: number, y: number, w: number, h: number, opts?: { round?: number }): Shape => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], opts);

const numbers = (who: string, values: Record<string, number>): void => { for (const [k, v] of Object.entries(values)) if (!Number.isFinite(v)) bad(who + ": " + k + " must be a number, got " + v); };

export function ellipse(cx: number, cy: number, rx: number, ry = rx, rotate = 0): Shape {
  numbers("ellipse", { cx, cy, rx, ry, rotate });
  const n = Math.max(24, Math.ceil(Math.sqrt(Math.max(rx, ry)) * 6)), c = Math.cos(rotate), s = Math.sin(rotate), pts: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, x = Math.cos(a) * rx, y = Math.sin(a) * ry;
    pts.push([cx + x * c - y * s, cy + x * s + y * c]);
  }
  return { pts, closed: true };
}

export function arc(cx: number, cy: number, rx: number, ry: number, from: number, to: number): Shape {
  const n = Math.max(12, Math.ceil(Math.abs(to - from) * 14)), pts: Pt[] = [];
  for (let i = 0; i <= n; i++) { const a = lerp(from, to, i / n); pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); }
  return { pts, closed: false };
}

/** A band with a hole: tyres, rims, cups seen from above, bangles. Use it for washes; contour the two ellipses instead. */
export function ring(cx: number, cy: number, rx: number, ry: number, thickness: number, rotate = 0): Shape {
  const inner = ry / rx, a = ellipse(cx, cy, rx, ry, rotate).pts, b = [...ellipse(cx, cy, rx - thickness, ry - thickness * inner, rotate).pts].reverse();
  return { pts: [...a, a[0], b[b.length - 1], ...b], closed: true };
}

/**
 * True perspective on a flat face. corners: top left, top right, bottom right, bottom left, as drawn in the picture.
 * Returns (u, v) => [x, y], with u and v from 0 to 1 on the real face. Walls, floors, roofs, roads, table tops, signs.
 */
export function face(corners: readonly [Point, Point, Point, Point]): (u: number, v: number) => Pt {
  if (!Array.isArray(corners) || corners.length !== 4) bad("face: pass one list of four corners, from top left clockwise");
  checkPoints(corners, "face");
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = corners;
  const sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, ax = x1 - x2, ay = y1 - y2, bx = x3 - x2, by = y3 - y2, d = ax * by - bx * ay;
  if (Math.abs(d) < 1e-9) bad("face: corners lie on one line");
  const g = (sx * by - bx * sy) / d, h = (ax * sy - sx * ay) / d;
  return (u, v) => { const w = g * u + h * v + 1; return [((x1 - x0 + g * x1) * u + (x3 - x0 + h * x3) * v + x0) / w, ((y1 - y0 + g * y1) * u + (y3 - y0 + h * y3) * v + y0) / w]; };
}

/**
 * A camera for boxy things: returns (x, y, z) => [px, py]. x runs along the thing, y up, z towards the viewer, in its own units.
 * (px, py) in the options is where its origin lands, scale is px per unit. yaw turns it (above 0 shows the +x end), pitch looks down on it (radians); distance in units.
 */
export function camera({ px, py, scale, yaw = 0.6, pitch = 0.2, roll = 0, distance = 12 }: CameraOptions): (x: number, y: number, z: number) => Pt {
  numbers("camera", { px, py, scale, yaw, pitch, roll, distance });
  const cr = Math.cos(roll), sr = Math.sin(roll);
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  return (x, y, z) => { const rx = x * cy - z * sy, rz = x * sy + z * cy, up = y * cp - rz * sp, near = y * sp + rz * cp, k = (scale * distance) / Math.max(0.1, distance - near); const u = rx * k, v = -up * k; return [px + u * cr - v * sr, py + u * sr + v * cr]; };
}

/** Tapered tube along a spine: arms, legs, tails, trunks, necks, pipes, locks of hair. widths are full widths, one per spine point. */
export function limb(spine: readonly Point[], widths: number | readonly number[], { cap = 0.5 }: { cap?: number } = {}): LimbShape {
  checkPoints(spine, "limb");
  const w = typeof widths === "number" ? spine.map(() => widths) : widths;
  if (w.length !== spine.length) bad("limb: " + spine.length + " spine points but " + w.length + " widths");
  const steps = 14, mid = curve(spine, { steps }).pts as Pt[], left: Pt[] = [], right: Pt[] = [], spread: number[] = [];
  const m = mid.length, normal = (i: number): Pt => {
    const a = mid[Math.max(0, i - 1)], b = mid[Math.min(m - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
  };
  for (let i = 0; i < m; i++) {
    const f = (i / (m - 1)) * (w.length - 1), k = Math.min(w.length - 2, Math.floor(f)), t = f - k;
    const hw = lerp(w[k], w[k + 1], t * t * (3 - 2 * t)) / 2, n = normal(i);
    spread.push(hw * 2);
    left.push([mid[i][0] + n[0] * hw, mid[i][1] + n[1] * hw]);
    right.push([mid[i][0] - n[0] * hw, mid[i][1] - n[1] * hw]);
  }
  const round = (i: number, dir: number, hw: number): Pt[] => {
    const n = normal(i), tx = n[1] * dir, ty = -n[0] * dir, pts: Pt[] = [];
    for (let k = 1; k < 8; k++) {
      const a = (k / 8) * Math.PI, c = Math.cos(a) * dir, s = Math.sin(a) * cap * 2;
      pts.push([mid[i][0] + (n[0] * c + tx * s) * hw, mid[i][1] + (n[1] * c + ty * s) * hw]);
    }
    return pts;
  };
  const end = round(m - 1, 1, w[w.length - 1] / 2), start = round(0, -1, w[0] / 2);
  return { pts: [...left, ...end, ...right.reverse(), ...start], closed: true, spine: mid, spread };
}

/** One SVG path string, sampled. Only the first subpath is used. Browser only. */
export function svg(d: string, { step = 4, closed = /z\s*$/i.test(d) }: { step?: number; closed?: boolean } = {}): Shape {
  const first = d.trim().match(/^[Mm][^Mm]*/);
  if (!first) return bad("svg: path must start with M");
  const el = document.createElementNS("http://www.w3.org/2000/svg", "path");
  el.setAttribute("d", first[0]);
  const len = el.getTotalLength();
  if (!len) bad("svg: empty or invalid path: " + d.slice(0, 60));
  const n = Math.max(8, Math.ceil(len / step)), pts: Pt[] = [];
  for (let i = 0; i <= n - (closed ? 1 : 0); i++) { const p = el.getPointAtLength((i / n) * len); pts.push([p.x, p.y]); }
  return { pts, closed };
}

/** One outline round overlapping shapes, so a figure built from parts gets one wash and one contour. Returns the largest outer loop. Browser only. */
export function union(shapes: readonly Shape[], { smooth = 3, detail = 1000, name = "" }: { smooth?: number; detail?: number; name?: string } = {}): Shape {
  if (!shapes.length) bad("union: no shapes given");
  const b = bounds(shapes), k = Math.min(4, detail / Math.max(b.w, b.h, 1)), w = Math.ceil(b.w * k) + 6, h = Math.ceil(b.h * k) + 6;
  const ctx = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true })!;
  ctx.setTransform(k, 0, 0, k, 3 - b.x * k, 3 - b.y * k);
  for (const s of shapes) { ctx.beginPath(); s.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.fill(); }
  const d = ctx.getImageData(0, 0, w, h).data, on = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 127;
  const seen = new Uint8Array(w * h), dirs: Pt[] = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  let best: Pt[] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!on(x, y) || on(x - 1, y) || seen[y * w + x]) continue;
    const loop: Pt[] = [];
    let cx = x, cy = y, from = 4;
    for (let guard = 0; guard < w * h; guard++) {
      loop.push([cx, cy]); seen[cy * w + cx] = 1;
      let turn = -1;
      for (let i = 1; i <= 8; i++) { const q = (from + i) % 8; if (on(cx + dirs[q][0], cy + dirs[q][1])) { turn = q; break; } }
      if (turn < 0) break;
      cx += dirs[turn][0]; cy += dirs[turn][1]; from = (turn + 4) % 8;
      if (cx === x && cy === y) break;
    }
    if (loop.length > best.length) best = loop;
  }
  {
    const edge: Shape = { pts: best.map(([x, y]): Pt => [(x - 3) / k + b.x, (y - 3) / k + b.y]), closed: true }, slack = 3 / k;
    shapes.forEach((s, i) => { const c = s.pts.filter((_, j) => j % 4 === 0); if (!c.some(([x, y]) => inside(edge, x, y) || edge.pts.some((q) => Math.hypot(q[0] - x, q[1] - y) < slack))) console.warn("union" + (name && " " + name) + ": shape " + i + " does not touch the largest piece and was left out (near " + Math.round(s.pts[0]![0]) + "," + Math.round(s.pts[0]![1]) + "); wash and contour it separately"); });
  }
  const n = best.length, r = Math.max(1, Math.round(smooth * k)), pts: Pt[] = [];
  for (let i = 0; i < n; i += Math.max(1, Math.round(k * 1.5))) {
    let sx = 0, sy = 0;
    for (let j = -r; j <= r; j++) { const p = best[(i + j + n * 8) % n]; sx += p[0]; sy += p[1]; }
    pts.push([(sx / (2 * r + 1) - 2.5) / k + b.x, (sy / (2 * r + 1) - 2.5) / k + b.y]);
  }
  return { pts, closed: true };
}

/** Move, turn, scale or flip one Shape, an array of Shapes, or an object of Shapes, about (ox, oy). */
export function place(shape: Shape, options?: PlaceOptions): Shape;
export function place(shape: readonly Shape[], options?: PlaceOptions): Shape[];
export function place<K extends string>(shape: Readonly<Record<K, Shape>>, options?: PlaceOptions): Record<K, Shape>;
export function place(shape: any, { x = 0, y = 0, scale = 1, sx = scale, sy = scale, rotate = 0, ox = 0, oy = 0 }: PlaceOptions = {}): any {
  if (Array.isArray(shape)) return shape.map((s: Shape) => place(s, { x, y, sx, sy, rotate, ox, oy }));
  if (!shape.pts) return Object.fromEntries((Object.entries(shape) as [string, Shape][]).map(([k, s]) => [k, place(s, { x, y, sx, sy, rotate, ox, oy })]));
  const c = Math.cos(rotate), s = Math.sin(rotate);
  const move = ([px, py]: XY): Pt => { const dx = (px - ox) * sx, dy = (py - oy) * sy; return [ox + dx * c - dy * s + x, oy + dx * s + dy * c + y]; };
  const moved = { closed: shape.closed, pts: shape.pts.map(move) }, k = Math.sqrt(Math.abs(sx * sy));
  return shape.spine ? { ...moved, spine: shape.spine.map(move), spread: shape.spread.map((w: number) => w * k) } : moved;
}

export function bounds(shapes: Shape | readonly Shape[]): { x: number; y: number; w: number; h: number; cx: number; cy: number } {
  const list = (Array.isArray(shapes) ? shapes : [shapes]) as readonly Shape[];
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const s of list) for (const [x, y] of s.pts) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
}

export function inside(shape: Shape, x: number, y: number): boolean {
  let hit = false;
  const p = shape.pts;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) hit = !hit;
  }
  return hit;
}

/** Points inside a shape, kept apart by gap px. accept(x, y) may reject a point to leave a clearing. */
export function scatter(shape: Shape, count: number, { gap = 0, seed = "scatter", accept }: { gap?: number; seed?: Seed; accept?: (x: number, y: number) => boolean } = {}): Pt[] {
  const rng = makeRng(seed), b = bounds(shape), out: Pt[] = [];
  for (let tries = 0; out.length < count && tries < count * 60; tries++) {
    const x = b.x + rng() * b.w, y = b.y + rng() * b.h;
    if (!inside(shape, x, y) || (accept && !accept(x, y))) continue;
    if (gap && out.some((q) => Math.hypot(q[0] - x, q[1] - y) < gap)) continue;
    out.push([x, y]);
  }
  return out;
}

/** Points walking along a curve, thrown off it by spread px: drifts of flowers, lights, birds, crowds. */
export function drift(shape: Shape, count: number, { spread = 0, seed = "drift" }: { spread?: number; seed?: Seed } = {}): Pt[] {
  const rng = makeRng(seed), p = resample(shape, 4).pts, out: Pt[] = [];
  for (let i = 0; i < count; i++) {
    const q = p[Math.min(p.length - 1, Math.floor(((i + rng()) / count) * p.length))], a = rng() * TAU, r = spread * Math.sqrt(rng());
    out.push([q[0] + Math.cos(a) * r, q[1] + Math.sin(a) * r]);
  }
  return out;
}

/** A direction field that runs along the given lines, turning smoothly from one to the next with distance. */
export function follow(lines: Shape | readonly Shape[]): (x: number, y: number) => number {
  const parts: [number, number, number, number][] = [];
  for (const s of (Array.isArray(lines) ? lines : [lines]) as Shape[]) { const p = resample(s, 24).pts; for (let i = 1; i < p.length; i++) { const a = Math.atan2(p[i]![1] - p[i - 1]![1], p[i]![0] - p[i - 1]![0]); parts.push([(p[i]![0] + p[i - 1]![0]) / 2, (p[i]![1] + p[i - 1]![1]) / 2, Math.cos(2 * a), Math.sin(2 * a)]); } }
  if (!parts.length) bad("follow: expected at least one line of two points");
  // Doubled angles, so a line drawn left to right and one drawn right to left agree.
  return (x, y) => { let c = 0, q = 0; for (const [px, py, u, v] of parts) { const w = 1 / ((x - px) ** 2 + (y - py) ** 2 + 400) ** 1.5; c += u * w; q += v * w; } return Math.atan2(q, c) / 2; };
}
export function resample(shape: Shape, step: number): Shape {
  const src = (shape.closed ? [...shape.pts, shape.pts[0]] : shape.pts) as readonly Pt[], out: Pt[] = [[src[0][0], src[0][1]]];
  let left = step;
  for (let i = 1; i < src.length; i++) {
    let [ax, ay] = src[i - 1];
    const [bx, by] = src[i];
    let len = Math.hypot(bx - ax, by - ay);
    while (len >= left && len > 0) {
      const t = left / len;
      ax += (bx - ax) * t; ay += (by - ay) * t;
      out.push([ax, ay]);
      len -= left; left = step;
    }
    left -= len;
    const next = src[i + 1] ?? (shape.closed ? src[1] : null);
    if (next && len > 0.05) {
      const px = bx - src[i - 1][0], py = by - src[i - 1][1], qx = next[0] - bx, qy = next[1] - by;
      if (Math.abs(Math.atan2(px * qy - py * qx, px * qx + py * qy)) > 0.6 && (i < src.length - 1 || !shape.closed)) { out.push([bx, by]); left = step; }
    }
  }
  if (!shape.closed) out.push([src[src.length - 1][0], src[src.length - 1][1]]);
  return { pts: out.length > 2 ? out : src.map((p): Pt => [p[0], p[1]]), closed: shape.closed };
}
