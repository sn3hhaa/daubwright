// Reading a film before painting it: where the cuts are, when things happen, and where to point a leaf's wider frame.
import { clamp } from "../math.ts";
import { findFaces } from "../repaint/faces.ts";
import { blur, look } from "../repaint/see.ts";
import { follow } from "../repaint/follow.ts";
import type { Pixels } from "../../../skills/daubwright/assets/engine/engine-api.d.ts";

/** Shares of the film's frame. */
export interface Area { x: number; y: number; w: number; h: number }
/** Point the frame by hand from a moment on: centre as shares of the film's frame, zoom 1 for as wide as it goes. */
export interface Aim { x: number; y: number; zoom?: number; at: number }
export interface Reading { /** Seconds of each small frame looked at. */ at: number[]; cut: boolean[]; /** Movement since the frame before, as a share of the picture's own contrast. */ stir: number[]; /** Best centre for a leaf's frame. */ centre: [number, number][]; ratio: number }

/** frames are small pictures, in order, at even steps. */
export function read(frames: readonly { at: number; picture: Pixels }[], target: number): Reading {
  const first = frames[0]!.picture, w = first.width, h = first.height, ratio = w / h, n = w * h, tall = ratio < target, long = tall ? h : w, span = Math.max(1, Math.round(tall ? w / target : h * target));
  const cut: boolean[] = [], stir: number[] = [], weight: Float32Array[] = []; let before: Float32Array | null = null;
  for (const { picture: px } of frames) {
    const L = blur(look(px, w, h, null).picture.L, w, h, 1), mean = L.reduce((s, v) => s + v, 0) / n, spread = Math.sqrt(L.reduce((s, v) => s + (v - mean) ** 2, 0) / n) + 0.02, wide = blur(L, w, h, Math.round(Math.min(w, h) * 0.12)), row = new Float32Array(long);
    let gone = 0, fresh = false; const flow = before ? follow(before, L, w, h) : null;
    if (flow) { let miss = 0; for (const m of flow.miss) miss += m; fresh = miss / n / spread > 0.42; for (let i = 0; i < n; i++) gone += Math.abs(L[i]! - before![i]!); }
    cut.push(fresh); stir.push(fresh || !before ? 0 : gone / n / spread);
    // What stands out, what moves, and faces most of all; the middle a little.
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) row[tall ? y : x]! += (0.25 * Math.abs(L[i]! - wide[i]!) + (flow && !fresh ? 2.2 * Math.abs(L[i]! - before![i]!) : 0)) * (1 - 0.35 * Math.abs((tall ? y / h : x / w) - 0.5));
    const sum = row.reduce((s, v) => s + v, 0) || 1; for (let i = 0; i < long; i++) row[i]! /= sum;
    for (const f of findFaces(L, w, h, Math.max(20, Math.round(Math.min(w, h) * 0.12)), 6)) for (let q = Math.floor((tall ? f.y : f.x) - f.size / 2); q < (tall ? f.y : f.x) + f.size / 2; q++) if (q >= 0 && q < long) row[q]! += 0.8 / f.size;
    weight.push(row); before = L;
  }
  const shot: number[] = []; cut.forEach((c, i) => shot.push(i ? shot[i - 1]! + (c ? 1 : 0) : 0));
  const best = frames.map((_, i) => {
    const sum = new Float32Array(long); for (let j = Math.max(0, i - 10); j <= Math.min(frames.length - 1, i + 10); j++) if (shot[j] === shot[i]) for (let q = 0; q < long; q++) sum[q]! += weight[j]![q]!;
    const runs: number[] = []; let run = 0; for (let q = 0; q < long; q++) { run += sum[q]!; if (q >= span) run -= sum[q - span]!; if (q >= span - 1) runs.push(run); }
    // Heads are at the top of what moves: of nearly equal places in an upright film take the highest.
    const top = Math.max(...runs), where = tall ? runs.findIndex((v) => v >= top * 0.9) : runs.indexOf(top);
    return (where + span / 2) / long;
  });
  const centre = best.map((_, i): [number, number] => { let s = 0, k = 0; for (let j = Math.max(0, i - 14); j <= Math.min(best.length - 1, i + 14); j++) if (shot[j] === shot[i]) { const m = Math.exp(-((i - j) ** 2) / 72); s += best[j]! * m; k += m; } return tall ? [0.5, s / k] : [s / k, 0.5]; });
  return { at: frames.map((f) => f.at), cut, stir, centre, ratio };
}

/** Moments to paint: even in time, drawn a little closer together where more happens. */
export function moments(r: Reading, from: number, seconds: number, pages: number): number[] {
  const quiet = [...r.stir].sort((a, b) => a - b)[r.stir.length >> 1]! + 1e-3, load = r.stir.map((s) => 0.5 + 0.5 * Math.min(3, s / quiet)), total = load.reduce((s, v) => s + v, 0), step = seconds / load.length, out: number[] = [];
  let i = 0, sum = 0;
  for (let p = 0; p < pages; p++) { const want = ((p + 0.5) / pages) * total; while (i < load.length - 1 && sum + load[i]! < want) sum += load[i++]!; out.push(from + (i + clamp((want - sum) / load[i]!)) * step); }
  return out;
}
/** The part of the film's frame a leaf shows at a moment. */
export function areaAt(r: Reading, at: number, target: number, aims: readonly Aim[] = []): Area {
  let i = 0; while (i < r.at.length - 1 && r.at[i + 1]! <= at + 1e-6) i++;
  const hand = aims.filter((a) => a.at <= at + 1e-6).sort((a, b) => b.at - a.at)[0], zoom = Math.max(1, hand?.zoom ?? 1), w = Math.min(1, target / r.ratio) / zoom, h = Math.min(1, r.ratio / target) / zoom, [cx, cy] = hand ? [hand.x, hand.y] : r.centre[i]!;
  return { x: clamp(cx - w / 2, 0, 1 - w), y: clamp(cy - h / 2, 0, 1 - h), w, h };
}
/** Eight moments that differ most from each other, in order. */
export function highlights(pictures: readonly Float32Array[], count = 8): number[] {
  if (pictures.length <= count) return pictures.map((_, i) => i);
  const picked = [Math.floor(pictures.length / count / 2)], far = pictures.map(() => Infinity), apart = (a: Float32Array, b: Float32Array) => { let s = 0; for (let i = 0; i < a.length; i++) s += (a[i]! - b[i]!) ** 2; return Math.sqrt(s / a.length); };
  while (picked.length < count) { const last = pictures[picked.at(-1)!]!; let top = -1, at = 0; pictures.forEach((p, i) => { far[i] = Math.min(far[i]!, apart(p, last) + 0.01 * Math.min(6, Math.abs(i - picked.at(-1)!))); if (!picked.includes(i) && far[i]! > top) { top = far[i]!; at = i; } }); picked.push(at); }
  return picked.sort((a, b) => a - b);
}
