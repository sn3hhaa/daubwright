// One painted sheet soaks through another. The engine paints the wet colour, its dark lip and the thin stain that runs ahead;
// this decides how far they have got.
import { mix, tint } from "../colour.ts";
import { bad } from "../errors.ts";
import { clamp, smoothstep } from "../math.ts";
import { rect, resample } from "../shapes.ts";
import type { Hex, Layer, Pixels, Seed, Shape, Surface, XY } from "../types.ts";

export interface SoakOptions {
  /** Where the colour comes in: a point it spreads from through the painted thing, round corners and along limbs; an angle in radians it runs across at; or a line it runs along. Default: from the left. */
  readonly from?: XY | number | Shape;
  /** Width of the strokes that make its edge, [low, high] in px. Default: by the size of the sheet. */
  readonly brush?: readonly [number, number];
  /** How far behind the front it is still wet, in px. */
  readonly wet?: number;
  /** How ragged the front is: 0 even, 1 as a loaded brush leaves it. Default 1. */
  readonly ragged?: number;
  readonly seed?: Seed;
}
export type Sheets = Record<"late" | "wet" | "lip" | "stain", Pixels>;
type Studio = { readonly scale: number; layer(options: { w: number; h: number; seed?: Seed }): Layer };
const FAR = 1e6;

export function pixelsOf(layer: Layer): Pixels {
  const c = layer.toCanvas(), x = c.getContext("2d")!;
  return x.getImageData(0, 0, c.width, c.height);
}

/** How far the colour has to run to each pixel, in design px, and the way it runs there. */
export function paths(sheets: readonly Pixels[], scale: number, from: SoakOptions["from"]): { far: Float32Array; most: number; way: (x: number, y: number) => number } {
  const { width: w, height: h } = sheets[0]!, far = new Float32Array(w * h).fill(FAR), solid = (i: number) => sheets.some((s) => s.data[i * 4 + 3]! > 8); let most = 0;
  const each = (at: (x: number, y: number) => number) => { let least = Infinity; for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) if (solid(i)) { const v = at(x / scale, y / scale); far[i] = v; if (v < least) least = v; if (v > most) most = v; } if (least < Infinity) { for (let i = 0; i < far.length; i++) if (far[i] !== FAR) far[i]! -= least; most -= least; } };
  if (from === undefined || typeof from === "number") { const a = from ?? 0, c = Math.cos(a), s = Math.sin(a); most = -Infinity; each((x, y) => x * c + y * s); return { far, most, way: () => a }; }
  if ("pts" in from) {
    const line = resample(from, 6).pts; if (line.length < 2) bad("soak: the line to run along needs two points");
    const run = [0]; for (let i = 1; i < line.length; i++) run.push(run[i - 1]! + Math.hypot(line[i]![0] - line[i - 1]![0], line[i]![1] - line[i - 1]![1]));
    const near = (x: number, y: number) => { let best = Infinity, at = 0; for (let i = 0; i < line.length; i++) { const d = (line[i]![0] - x) ** 2 + (line[i]![1] - y) ** 2; if (d < best) { best = d; at = i; } } return at; };
    const steps = Math.max(1, Math.round(4 * scale)), gw = Math.ceil(w / steps) + 1, grid = new Float32Array(gw * (Math.ceil(h / steps) + 1));
    for (let j = 0; j * gw < grid.length; j++) for (let i = 0; i < gw; i++) grid[j * gw + i] = run[near((i * steps) / scale, (j * steps) / scale)]!;
    most = -Infinity; each((x, y) => { const u = (x * scale) / steps, v = (y * scale) / steps, i = Math.floor(u), j = Math.floor(v), p = u - i, q = v - j, k = j * gw + i; return (grid[k]! * (1 - p) + grid[k + 1]! * p) * (1 - q) + (grid[k + gw]! * (1 - p) + grid[k + gw + 1]! * p) * q; });
    return { far, most, way: (x, y) => { const i = near(x, y), a = line[Math.max(0, i - 1)]!, b = line[Math.min(line.length - 1, i + 1)]!; return Math.atan2(b[1] - a[1], b[0] - a[0]); } };
  }
  // Through the thing itself: shortest ways inside it, on a coarse grid.
  const C = Math.max(2, Math.round(3.3 * scale)), gw = Math.ceil(w / C), gh = Math.ceil(h / C), inside = new Uint8Array(gw * gh); let d = new Float32Array(gw * gh).fill(1e9);
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { const i = Math.min(h - 1, y * C + (C >> 1)) * w + Math.min(w - 1, x * C + (C >> 1)); inside[y * gw + x] = sheets.some((s) => s.data[i * 4 + 3]! > 90) ? 1 : 0; }
  const [sx, sy] = [(from[0] * scale) / C, (from[1] * scale) / C]; let start = -1, best = Infinity;
  for (let i = 0; i < inside.length; i++) if (inside[i]) { const k = ((i % gw) - sx) ** 2 + (Math.floor(i / gw) - sy) ** 2; if (k < best) { best = k; start = i; } }
  if (start < 0) return { far, most: 0, way: () => 0 };
  const STEPS = [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]].flatMap(([a, b]) => [[a!, b!], [-a!, b!], [a!, -b!], [-a!, -b!]]).map(([a, b]) => [a!, b!, Math.hypot(a!, b!)] as const), buckets: number[][] = [];
  const spread = (seed: number, at: number) => { d[seed] = at; (buckets[Math.floor(at)] ??= []).push(seed); for (let b = Math.floor(at); b < buckets.length; b++) for (const i of buckets[b] ?? []) { if (Math.floor(d[i]!) !== b) continue; const x = i % gw, y = Math.floor(i / gw); for (const [dx, dy, l] of STEPS) { const X = x + dx, Y = y + dy, j = Y * gw + X; if (X < 0 || Y < 0 || X >= gw || Y >= gh || !inside[j]) continue; const n = d[i]! + l; if (n < d[j]! - 1e-4) { d[j] = n; (buckets[Math.floor(n)] ??= []).push(j); } } } };
  spread(start, 0);
  // Parts that do not touch: the colour jumps to them from the nearest part it has reached.
  for (let guard = 0; guard < 40; guard++) { const lost = inside.findIndex((v, i) => v === 1 && d[i]! > 1e8); if (lost < 0) break; const x = lost % gw, y = Math.floor(lost / gw); let gap = Infinity, at = 0; for (let i = 0; i < d.length; i += 3) if (d[i]! < 1e8) { const k = Math.hypot((i % gw) - x, Math.floor(i / gw) - y); if (k < gap) { gap = k; at = d[i]!; } } buckets.length = 0; spread(lost, at + gap); }
  const smooth = (times: number, grow: boolean) => { for (let t = 0; t < times; t++) { const o = d.slice(); for (let y = 1; y < gh - 1; y++) for (let x = 1; x < gw - 1; x++) { const i = y * gw + x, out = d[i]! > 1e8; if (out !== grow) continue; let s = grow ? 0 : d[i]! * 2, n = grow ? 0 : 2; for (const j of [i - 1, i + 1, i - gw, i + gw]) if (d[j]! < 1e8 && (grow || Math.abs(d[j]! - d[i]!) < 14)) { s += d[j]!; n++; } if (n) o[i] = s / n; } d = o; } };
  smooth(6, true); smooth(14, false);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const o = y * w + x; if (!solid(o)) continue;
    const u = clamp((x - C / 2) / C, 0, gw - 1.01), v = clamp((y - C / 2) / C, 0, gh - 1.01), i = Math.floor(u), j = Math.floor(v), p = u - i, q = v - j, m = j * gw + i, A = d[m]!, B = d[m + 1]!, D = d[m + gw]!, E = d[m + gw + 1]!, base = Math.min(A, B, D, E); if (base > 1e8) continue;
    const f = (t: number) => (t > base + 12 ? base : t), z = (((f(A) * (1 - p) + f(B) * p) * (1 - q) + (f(D) * (1 - p) + f(E) * p) * q) * C) / scale; far[o] = z; if (z > most) most = z;
  }
  return { far, most, way: (x, y) => { const i = clamp(Math.round((x * scale) / C), 3, gw - 4), j = clamp(Math.round((y * scale) / C), 3, gh - 4), m = d[j * gw + i]!; if (!(m < 1e8)) return 0; const g = (a: number, b: number) => (Math.abs(a - m) < 20 ? a : m) - (Math.abs(b - m) < 20 ? b : m); return Math.atan2(g(d[(j + 3) * gw + i]!, d[(j - 3) * gw + i]!), g(d[j * gw + i + 3]!, d[j * gw + i - 3]!)); } };
}

const brushOf = (o: SoakOptions, w: number, h: number): readonly [number, number] => o.brush ?? [Math.min(w, h) * 0.0125, Math.min(w, h) * 0.03];

/** The sheets of wet paint, made once for each colour that comes in. */
export function wetSheets(stage: Studio, to: Pixels, w: number, h: number, way: (x: number, y: number) => number, o: SoakOptions): Sheets {
  const [lo, hi] = brushOf(o, w, h), k = stage.scale, id = String(o.seed ?? "soak"), all = rect(-hi, -hi, w + 2 * hi, h + 2 * hi), hex = (i: number) => ("#" + [0, 1, 2].map((q) => to.data[i + q]!.toString(16).padStart(2, "0")).join("")) as Hex;
  // The colour of a wet stroke is read a little way back, so it is dragged on.
  const back = (by: number) => (x: number, y: number): Hex | null => { const a = way(x, y); for (const l of [by, by / 2, 0, -by]) { const X = Math.round((x - Math.cos(a) * l) * k), Y = Math.round((y - Math.sin(a) * l) * k); if (X < 0 || Y < 0 || X >= to.width || Y >= to.height) continue; const i = (Y * to.width + X) * 4; if (to.data[i + 3]! > 200) return hex(i); } return null; };
  let sum = [0, 0, 0], n = 0; for (let i = 0; i < to.data.length; i += 4 * 97) if (to.data[i + 3]! > 200) { for (let q = 0; q < 3; q++) sum[q]! += to.data[i + q]!; n++; }
  const mean = ("#" + sum.map((v) => Math.round(n ? v / n : 128).toString(16).padStart(2, "0")).join("")) as Hex, near = back(hi), deep = back(hi * 1.7);
  const paint = (name: string, make: (s: Surface) => void): Pixels => { const l = stage.layer({ w, h, seed: id + name }); make(l); const p = pixelsOf(l); l.dispose(); return p; };
  return {
    late: paint("late", (s) => s.oil(all, { color: ["#101010", "#707070", "#f0f0f0", "#404040", "#c0c0c0"], flow: way, width: [hi * 0.67, hi * 1.67], length: [hi * 3.6, hi * 9.2], ridge: 0, vary: 1, jitter: 0.1, dry: 0, edge: 0, seed: "late" })),
    wet: paint("wet", (s) => { s.oil(all, { color: (x, y) => near(x, y) ?? mean, flow: way, width: [lo, hi], length: [hi * 3, hi * 7.2], ridge: 0.45, dry: 0, vary: 0.15, jitter: 0.06, edge: 0, seed: "wet" }); s.oil(all, { color: (x, y) => mix(near(x, y) ?? mean, "#fffdf2", 0.82), flow: way, width: [lo * 0.35, hi * 0.4], length: [hi * 1.7, hi * 4.7], cover: 0.07, under: false, jitter: 0.05, dry: 0.15, ridge: 0.3, opacity: 0.9, seed: "shine" }); }),
    lip: paint("lip", (s) => s.oil(all, { color: (x, y) => tint(deep(x, y) ?? mean, { l: -0.12, c: 1.15 }), flow: way, width: [lo, hi], length: [hi * 2.5, hi * 5.6], ridge: 0.5, dry: 0, vary: 0.15, jitter: 0.06, edge: 0, seed: "lip" })),
    stain: paint("stain", (s) => s.oil(all, { color: (x, y) => near(x, y) ?? mean, flow: way, width: [lo, hi * 1.25], length: [hi * 3.3, hi * 8.3], cover: 0.5, under: false, ridge: 0.25, dry: 0.35, edge: 0, opacity: 0.8, seed: "stain" })),
  };
}

/** Where strokes are dark the colour comes late: read from a painted sheet, softened so that wet edges are round. */
function delay(late: Pixels, radius: number): Float32Array {
  const { width: w, height: h, data } = late; let a = new Float32Array(w * h), b = new Float32Array(w * h);
  for (let i = 0; i < a.length; i++) a[i] = (data[i * 4]! + data[i * 4 + 1]! + data[i * 4 + 2]!) / 765;
  const r = Math.max(1, Math.round(radius)), pass = (n: number, m: number, by: number, next: number) => { for (let l = 0; l < m; l++) { const o = l * next; let sum = 0; for (let j = -r; j <= r; j++) sum += a[o + clamp(j, 0, n - 1) * by]!; for (let i = 0; i < n; i++) { b[o + i * by] = sum / (2 * r + 1); sum += a[o + Math.min(n - 1, i + r + 1) * by]! - a[o + Math.max(0, i - r) * by]!; } } [a, b] = [b, a]; };
  for (let t = 0; t < 2; t++) { pass(w, h, 1, w); pass(h, w, w, 1); }
  return a;
}

export interface Soaker { /** The picture at a share of the way, 0 the old sheet, 1 the new one. Even steps give an even front. */ at(from: Pixels, share: number): Pixels }
export function soaker(to: Pixels, sheets: Sheets, reach: { far: Float32Array; most: number }, w: number, h: number, scale: number, o: SoakOptions): Soaker {
  const [, hi] = brushOf(o, w, h), u = hi / 36, ragged = (o.ragged ?? 1) * 175 * u, dry = Math.max(1, o.wet ?? 400 * u), late = delay(sheets.late, 4 * u * scale), { far, most } = reach, ahead = 170 * u, { wet, lip, stain } = sheets;
  for (let i = 0; i < late.length; i++) late[i] = (late[i]! - 0.42) * ragged;
  let out: Pixels | null = null;
  return { at(from, share) {
    if (share <= 0) return from; if (share >= 1) return to;
    out ??= { width: to.width, height: to.height, data: new Uint8ClampedArray(to.data.length) };
    const O = out.data, F = from.data, T = to.data, W = wet.data, L = lip.data, S = stain.data, front = -ragged * 0.58 - ahead + (most + ahead + dry + ragged * 1.2) * share;
    for (let i = 0, p = 0; i < far.length; i++, p += 4) {
      if (far[i]! >= FAR) { O[p + 3] = 0; continue; }
      const d = front - far[i]! + late[i]!, src = d <= -ahead ? F : d >= dry ? T : null;
      if (src) { O[p] = src[p]!; O[p + 1] = src[p + 1]!; O[p + 2] = src[p + 2]!; O[p + 3] = src[p + 3]!; continue; }
      const fa = F[p + 3]!, ta = T[p + 3]!, cover = smoothstep(-5 * u, 6 * u, d), set = smoothstep(dry * 0.27, dry, d), rim = 1 - smoothstep(12 * u, 44 * u, d), thin = (S[p + 3]! / 255) * smoothstep(-ahead, -20 * u, d) * 0.9;
      for (let q = 0; q < 3; q++) { const old = fa ? F[p + q]! : T[p + q]!, under = old + (S[p + q]! - old) * thin; let now = W[p + q]!; now += (L[p + q]! - now) * rim * (L[p + 3]! / 255); now += (T[p + q]! - now) * set; O[p + q] = under + (now - under) * cover; }
      O[p + 3] = fa + (ta - fa) * cover;
    }
    return out;
  } };
}

export interface Soak {
  /** Put it on a plane with `plane.sprite(soak.layer, at)`. */ readonly layer: Layer;
  /** 0 shows the first sheet, 1 the second; between them the front has got that share of the way. */ show(share: number): void;
  /** The same as pixels, to bend with `warp` before showing. The buffer is used again by the next call. */ pixels(share: number): Pixels;
}
/**
 * Painted sheet `a` turns into `b` as if the new colour soaked through wet paint: a thin stain runs ahead, a ragged front follows
 * the brush, and behind it the paint is wet, then dry. Both are painted once, in the same box, and their strokes never move.
 * In a film use `put(name, { soak })`.
 */
export function soak(stage: Studio, { w, h, a, b, ...o }: SoakOptions & { w: number; h: number; a: (surface: Surface) => void; b: (surface: Surface) => void }): Soak {
  if (!(w > 0 && h > 0) || typeof a !== "function" || typeof b !== "function") bad("soak: give w, h and two functions, a and b, that paint the two sheets");
  const id = String(o.seed ?? "soak"), sheet = (paint: (s: Surface) => void) => { const l = stage.layer({ w, h, seed: id }); paint(l); const p = pixelsOf(l); l.dispose(); return p; }, from = sheet(a), to = sheet(b), reach = paths([from, to], stage.scale, o.from), run = soaker(to, wetSheets(stage, to, w, h, reach.way, o), reach, w, h, stage.scale, o), layer = stage.layer({ w, h, seed: id + "show" });
  const pixels = (share: number) => run.at(from, share), show = (share: number) => { layer.clear(); layer.paste(pixels(share)); };
  show(0);
  return { layer, show, pixels };
}
