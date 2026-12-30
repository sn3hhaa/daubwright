// What a painter needs to know of a face beyond the photo itself: where the rim of a pair of clear glasses really runs, which would be lost in paint, and where a beard is and how it falls.
import { clamp, lerp } from "../math.ts";
import { fill, soften } from "../repaint/see.ts";
import type { FoundFace } from "../people/index.ts";
import type { Picture } from "../repaint/see.ts";
import type { Pt } from "../repaint/trace.ts";

const EYES = [
  { up: [33, 246, 161, 160, 159, 158, 157, 173, 133], down: [33, 7, 163, 144, 145, 153, 154, 155, 133] },
  { up: [362, 398, 384, 385, 386, 387, 388, 466, 263], down: [362, 382, 381, 380, 374, 373, 390, 249, 263] },
] as const;
const LIPS = { top: [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291], low: [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291] } as const;
export type Tone = readonly [number, number, number];
/** One rim, in runs: only where the photo shows it. */
export interface Rim { runs: Pt[][]; wide: number; tone: Tone }
export interface Features { rims: Rim[]; /** Beard in the lower face: places and the way the hair falls there. */ beard: { x: number; y: number; angle: number; size: number }[]; /** 1 where the beard is. */ beardAt: Float32Array; /** The plain lightness of the skin. */ flesh: number; /** 1 along a rim that is drawn, so no other line is. */ taken: Float32Array }

/** Find them on every face whose places are known. worn: how much a pixel belongs to something worn, such as glasses. */
export function features(p: Picture, faces: readonly FoundFace[], skin: Float32Array, hair: Float32Array, worn: Float32Array): Features {
  const { w, h } = p, n = w * h, out: Features = { rims: [], beard: [], beardAt: new Float32Array(n), flesh: 0, taken: new Float32Array(n) }, q = soften(p, 1), at = (x: number, y: number) => clamp(Math.floor(y), 0, h - 1) * w + clamp(Math.floor(x), 0, w - 1), in2 = ([x, y]: Pt) => x >= 1 && y >= 1 && x < w - 1 && y < h - 1;
  const within = (pts: readonly Pt[]) => { const c: number[] = []; fill(pts, w, h, (i) => c.push(i)); return c; };
  const middle = (cells: readonly number[], share: number): Tone => { const s = [...cells].sort((a, b) => q.L[a]! - q.L[b]!), from = Math.floor(s.length * Math.max(0, share - 0.12)), to = Math.max(from + 1, Math.ceil(s.length * Math.min(1, share + 0.12))); let L = 0, a = 0, b = 0; for (let i = from; i < to; i++) { L += q.L[s[i]!]!; a += q.a[s[i]!]!; b += q.b[s[i]!]!; } const m = Math.max(1, to - from); return [L / m, a / m, b / m]; };
  const mark = (pts: readonly Pt[], r: number) => { for (const [x, y] of pts) for (let v = Math.max(0, Math.floor(y - r)); v <= Math.min(h - 1, y + r); v++) for (let u = Math.max(0, Math.floor(x - r)); u <= Math.min(w - 1, x + r); u++) if (Math.hypot(u - x, v - y) < r) out.taken[v * w + u] = 1; };
  for (const f of faces) {
    if (!f.points || f.size * h < 46) continue;
    const P = (i: number): Pt => [f.points![i]![0] * w, f.points![i]![1] * h], size = f.size * h;
    const flesh = middle(within([P(127), P(10), P(356), P(152)]).filter((i) => skin[i]! > 0.6), 0.6), full = EYES.map((e) => Math.hypot(P(e.up[0])[0] - P(e.up[8])[0], P(e.up[0])[1] - P(e.up[8])[1])), most = Math.max(...full);
    out.flesh = Math.max(out.flesh, flesh[0]);
    // A rim is a closed line round the eye, thin, darker or lighter than both its sides.
    const rims: { pts: Pt[]; sure: number[]; cx: number; cy: number }[] = [];
    let glass = 0; { const zone = within([P(127), P(10), P(356), P(152)]); for (const i of zone) if (worn[i]! > 0.5) glass++; glass /= Math.max(1, most * most); }
    if (glass > 0.12) for (const [e, eye] of EYES.entries()) {
      const a = P(eye.up[0]), b = P(eye.up[8]), t = Math.atan2(b[1] - a[1], b[0] - a[0]), wide = Math.max(full[e]!, most * 0.72), N = 72, R = 46, r0 = wide * 0.45, r1 = wide * 1.35, gap = Math.max(2, wide * 0.075); let top: { pts: Pt[]; sure: number[]; cx: number; cy: number; worth: number } | null = null;
      // The middle of a lens is not the middle of the eye, so several are tried.
      for (const U of [-0.35, 0, 0.35]) for (const V of [0, 0.2, 0.4]) { const cx = (a[0] + b[0]) / 2 + (U * Math.cos(t) - V * Math.sin(t)) * wide, cy = (a[1] + b[1]) / 2 + (U * Math.sin(t) + V * Math.cos(t)) * wide;
      const spot = (k: number, j: number): Pt => { const c = (k / N) * Math.PI * 2, r = lerp(r0, r1, j / (R - 1)); return [cx + Math.cos(c) * r, cy + Math.sin(c) * r]; }, ev = new Float32Array(N * R);
      for (let k = 0; k < N; k++) for (let j = 0; j < R; j++) { const o = spot(k, j); if (!in2(o)) continue; const c = (k / N) * Math.PI * 2, L = q.L[at(...o)]!, i2 = q.L[at(o[0] - Math.cos(c) * gap, o[1] - Math.sin(c) * gap)]!, o2 = q.L[at(o[0] + Math.cos(c) * gap, o[1] + Math.sin(c) * gap)]!, ridge = Math.max(Math.min(i2 - L, o2 - L), Math.min(L - i2, L - o2), 0); ev[k * R + j] = Math.min(0.3, ridge) * 2 + 0.55 * worn[at(...o)]! * (1 - 0.6 * Math.min(worn[at(o[0] - Math.cos(c) * gap * 1.6, o[1] - Math.sin(c) * gap * 1.6)]!, worn[at(o[0] + Math.cos(c) * gap * 1.6, o[1] + Math.sin(c) * gap * 1.6)]!)); }
      // The best closed line, found by going round three times and keeping the middle one.
      const T = N * 3, cost = new Float32Array(T * R), from = new Int16Array(T * R); for (let k = 0; k < T; k++) for (let j = 0; j < R; j++) { let best = 0, to = j; if (k) { best = -1e9; for (let d = -3; d <= 3; d++) { const m = j + d; if (m < 0 || m >= R) continue; const v = cost[(k - 1) * R + m]! - 0.035 * d * d; if (v > best) { best = v; to = m; } } } cost[k * R + j] = best + ev[(k % N) * R + j]!; from[k * R + j] = to; }
      let j = 0; for (let m = 1; m < R; m++) if (cost[(T - 1) * R + m]! > cost[(T - 1) * R + j]!) j = m; const pick = new Array<number>(N); for (let k = T - 1; k >= N; k--) { if (k < 2 * N) pick[k - N] = j; j = from[k * R + j]!; }
      const even = pick.map((_, k) => { let s = 0, m = 0; for (let d = -3; d <= 3; d++) { const g = 4 - Math.abs(d); s += pick[(k + d + N) % N]! * g; m += g; } return s / m; }), pts = even.map((v, k) => spot(k, v)), sure = pts.map((_, k) => ev[k * R + Math.round(pick[k]!)]!), inside = pts.filter(in2).length;
      const worth = sure.reduce((s2, v, k) => s2 + (in2(pts[k]!) ? v : 0), 0) / Math.max(1, inside) + 0.12 * (even.reduce((s2, v) => s2 + v, 0) / N / R) - 0.05 * Math.abs(U); if ((!top || worth > top.worth) && inside > N * 0.2 && sure.reduce((s, v, k) => s + (in2(pts[k]!) && v > 0.12 ? 1 : 0), 0) > inside * 0.5) top = { pts, sure, cx: pts.reduce((s2, v) => s2 + v[0], 0) / N, cy: pts.reduce((s2, v) => s2 + v[1], 0) / N, worth }; }
      if (top) rims.push(top);
    }
    if (rims.length) {
      const cells = rims.flatMap((r) => r.pts.filter((e, k) => in2(e) && r.sure[k]! > 0.12).map((e) => at(...e))), tone = middle(cells, 0.45), wide = most * 0.045, runs: Pt[][] = [];
      // A dark frame shows by itself. A clear one is a thin line, left out wherever the photo does not show it.
      if (tone[0] > flesh[0] * 0.62) for (const r of rims) { const N = r.pts.length, show = r.pts.map((e, k) => { let near = 0; for (let d = -2; d <= 2; d++) near += r.sure[(k + d + N) % N]!; return in2(e) && hair[at(...e)]! < 0.6 && near / 5 > 0.13; }), first = Math.max(0, show.findIndex((v, k) => v && !show[(k + N - 1) % N])); let run: Pt[] = []; for (let k = 0; k <= N; k++) { const m = (first + k) % N; if (k < N && show[m]) run.push(r.pts[m]!); else { if (run.length > 6) runs.push(show.every(Boolean) ? [...run, run[0]!, run[1]!] : run); run = []; } } }
      if (runs.length) { out.rims.push({ runs, wide, tone }); for (const r of runs) for (let i = 1; i < r.length; i++) { const a = r[i - 1]!, b = r[i]!, m = Math.max(1, Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 2)); mark(Array.from({ length: m }, (_, t) => [lerp(a[0], b[0], t / m), lerp(a[1], b[1], t / m)] as Pt), wide * 1.8); } }
    }
    const lip = [...LIPS.top, ...LIPS.low].map(P), mouthSkin = lip.filter((o) => in2(o) && skin[at(...o)]! > 0.6).length / lip.length;
    if (mouthSkin > 0.7) {
      const lips = new Uint8Array(n); for (const i of within([...LIPS.top, ...[...LIPS.low].reverse()].map(P))) lips[i] = 1;
      // A beard: dark on the lower face, outside the lips.
      const chin = P(152), under = P(17), down = Math.atan2(chin[1] - under[1], chin[0] - under[0]), oval = within([P(234), P(132), P(172), P(150), P(152), P(379), P(397), P(361), P(454), P(2)]), hairy = oval.filter((i) => q.L[i]! < flesh[0] * 0.56 && skin[i]! > 0.4 && !lips[i] && worn[i]! < 0.4);
      if (hairy.length > oval.length * 0.12) { const s = size * 0.05; for (let c = 0; c < hairy.length; c += Math.max(1, Math.round(s * s * 0.16))) { const i = hairy[c]!, x = i % w, y = (i / w) | 0, side = ((x - under[0]) * Math.cos(down + Math.PI / 2) + (y - under[1]) * Math.sin(down + Math.PI / 2)) / size; out.beard.push({ x, y, angle: down + clamp(side * 1.6, -0.9, 0.9), size: s }); } }
    }
  }
  for (const { x, y, angle, size } of out.beard) for (let t = 0; t <= 1; t += 0.25) { const X = x + Math.cos(angle) * size * t, Y = y + Math.sin(angle) * size * t, r = size * 0.45; for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) if (u * u + v * v < r * r && in2([X + u, Y + v])) out.beardAt[at(X + u, Y + v)] = 1; }
  return out;
}
