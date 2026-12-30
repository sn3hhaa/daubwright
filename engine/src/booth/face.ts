// The features of a face as a painter draws them: a lid, an iris, a brow, two lips with a line between, and one whole rim for a pair of glasses. Where they are comes from the photo; how they are drawn is always the same simple way.
import { clamp, lerp, smoothstep } from "../math.ts";
import { blur, calm, fill, soften } from "../repaint/see.ts";
import type { FoundFace } from "../people/index.ts";
import type { Picture } from "../repaint/see.ts";
import type { Pt } from "../repaint/trace.ts";

const EYES = [
  { up: [33, 246, 161, 160, 159, 158, 157, 173, 133], down: [33, 7, 163, 144, 145, 153, 154, 155, 133], brow: [70, 63, 105, 66, 107, 55, 65, 52, 53, 46] },
  { up: [362, 398, 384, 385, 386, 387, 388, 466, 263], down: [362, 382, 381, 380, 374, 373, 390, 249, 263], brow: [336, 296, 334, 293, 300, 276, 283, 282, 295, 285] },
] as const;
const LIPS = { top: [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291], topIn: [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308], lowIn: [78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308], low: [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291] } as const;
export type Tone = readonly [number, number, number];
export interface Eye { up: Pt[]; down: Pt[]; iris: { x: number; y: number; r: number } | null; tone: Tone; brow: Pt[] | null; browTone: Tone; wide: number; angle: number }
export interface Lips { top: Pt[]; low: Pt[]; line: Pt[]; open: Pt[] | null; tone: Tone; inside: Tone; wide: number }
/** One rim, in runs: where the photo's edge or a hand hides it, it is not drawn. */
export interface Rim { runs: Pt[][]; wide: number; tone: Tone; clear: boolean }
export interface Features { eyes: Eye[]; lips: Lips[]; rims: Rim[]; /** Beard in the lower face: places and the way the hair falls there. */ beard: { x: number; y: number; angle: number; size: number; bridge?: boolean }[]; beardTone: Tone; /** 1 where the beard is, 2 where it is joined to a patch under the lip. */ beardAt: Float32Array; /** The plain lightness of the skin. */ flesh: number; /** 1 where one of these is drawn, so nothing else is. */ taken: Float32Array }

/** Find them on every face whose places are known. worn: how much a pixel belongs to something worn, such as glasses. */
export function features(p: Picture, faces: readonly FoundFace[], skin: Float32Array, hair: Float32Array, worn: Float32Array): Features {
  const { w, h } = p, n = w * h, out: Features = { eyes: [], lips: [], rims: [], beard: [], beardTone: [0.2, 0.01, 0.02], beardAt: new Float32Array(n), flesh: 0, taken: new Float32Array(n) }, q = soften(p, 1), at = (x: number, y: number) => clamp(Math.floor(y), 0, h - 1) * w + clamp(Math.floor(x), 0, w - 1), in2 = ([x, y]: Pt) => x >= 1 && y >= 1 && x < w - 1 && y < h - 1;
  const within = (pts: readonly Pt[]) => { const c: number[] = []; fill(pts, w, h, (i) => c.push(i)); return c; };
  const middle = (cells: readonly number[], share: number): Tone => { const s = [...cells].sort((a, b) => q.L[a]! - q.L[b]!), from = Math.floor(s.length * Math.max(0, share - 0.12)), to = Math.max(from + 1, Math.ceil(s.length * Math.min(1, share + 0.12))); let L = 0, a = 0, b = 0; for (let i = from; i < to; i++) { L += q.L[s[i]!]!; a += q.a[s[i]!]!; b += q.b[s[i]!]!; } const m = Math.max(1, to - from); return [L / m, a / m, b / m]; };
  const mark = (pts: readonly Pt[], r: number, much = 1) => { for (const [x, y] of pts) for (let v = Math.max(0, Math.floor(y - r)); v <= Math.min(h - 1, y + r); v++) for (let u = Math.max(0, Math.floor(x - r)); u <= Math.min(w - 1, x + r); u++) { const d = Math.hypot(u - x, v - y) / r; if (d < 1) out.taken[v * w + u] = Math.max(out.taken[v * w + u]!, much * (1 - smoothstep(0.75, 1, d))); } };
  for (const f of faces) {
    if (!f.points || f.size * h < 46) continue;
    const P = (i: number): Pt => [f.points![i]![0] * w, f.points![i]![1] * h], size = f.size * h, seen = (pts: readonly Pt[]) => { let on = 0; for (const e of pts) if (in2(e) && Math.max(skin[at(...e)]!, worn[at(...e)]!) > 0.35) on++; return on / pts.length; };
    const flesh = middle(within([P(127), P(10), P(356), P(152)]).filter((i) => skin[i]! > 0.6), 0.6), full = EYES.map((e) => Math.hypot(P(e.up[0])[0] - P(e.up[8])[0], P(e.up[0])[1] - P(e.up[8])[1])), most = Math.max(...full);
    out.flesh = Math.max(out.flesh, flesh[0]);
    // Glasses first: the rims say where not to look for an eye. A rim is a closed line round the eye, thin, darker or lighter than both its sides.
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
      const cells = rims.flatMap((r) => r.pts.filter((e, k) => in2(e) && r.sure[k]! > 0.12).map((e) => at(...e))), tone = middle(cells, 0.45), clear = tone[0] > flesh[0] * 0.62, wide = most * (clear ? 0.075 : 0.115), runs: Pt[][] = [];
      for (const r of rims) { const show = r.pts.map((e) => in2(e) && hair[at(...e)]! < 0.7); if (show.every(Boolean)) { runs.push([...r.pts, r.pts[0]!, r.pts[1]!]); continue; } const first = show.findIndex((v, k) => v && !show[(k + show.length - 1) % show.length]); let run: Pt[] = []; for (let k = 0; k <= show.length; k++) { const m = (first + k) % show.length; if (k < show.length && show[m]) run.push(r.pts[m]!); else { if (run.length > 4) runs.push(run); run = []; } } }
      if (rims.length === 2) { let best = 1e9, a: Pt = [0, 0], b: Pt = [0, 0]; const [l, r] = rims as [typeof rims[0], typeof rims[0]], up = Math.atan2(r.cy - l.cy, r.cx - l.cx) - Math.PI / 2; for (const x of l.pts) for (const y of r.pts) { const lift = (Math.cos(up) * (x[0] - l.cx + y[0] - r.cx) + Math.sin(up) * (x[1] - l.cy + y[1] - r.cy)) * 0.5, d = Math.hypot(x[0] - y[0], x[1] - y[1]) + Math.abs(lift - most * 0.22) * 0.9; if (d < best) { best = d; a = x; b = y; } } const bow = most * 0.07; if (in2(a) || in2(b)) runs.push([a, [(a[0] + b[0]) / 2 + Math.cos(up) * bow, (a[1] + b[1]) / 2 + Math.sin(up) * bow], b]); }
      // The arms run from the outer edge of each rim, as far as something worn shows.
      for (const [k, r] of rims.entries()) { const other = rims[1 - k], c = P(k ? 263 : 33), o = P(k ? 362 : 133), dir = Math.atan2(c[1] - (other ? other.cy : o[1]), c[0] - (other ? other.cx : o[0])); let far = 0, end: Pt | null = null; for (let d = -0.6; d <= 0.6; d += 0.05) for (let v = most * 0.9; v < most * 3; v += 2) { const e: Pt = [r.cx + Math.cos(dir + d) * v, r.cy + Math.sin(dir + d) * v]; if (!in2(e)) break; if (worn[at(...e)]! > 0.4 && hair[at(...e)]! < 0.6 && v > far) { far = v; end = e; } } if (!end) continue; const from2 = r.pts.reduce((a, b) => (Math.hypot(a[0] - end![0], a[1] - end![1]) < Math.hypot(b[0] - end![0], b[1] - end![1]) ? a : b)), long = Math.hypot(from2[0] - end[0], from2[1] - end[1]); if (long < most * 0.15) continue; let on = 0; for (let t = 0; t <= 10; t++) if (worn[at(lerp(from2[0], end[0], t / 10), lerp(from2[1], end[1], t / 10))]! > 0.35) on++; const ax = (from2[0] + end[0]) / 2, ay = (from2[1] + end[1]) / 2, sx = ((end[1] - from2[1]) / long) * most * 0.28, sy = ((from2[0] - end[0]) / long) * most * 0.28; if (on >= 5 && Math.min(worn[at(ax + sx, ay + sy)]!, worn[at(ax - sx, ay - sy)]!) < 0.3 && Math.max(worn[at(ax + sx, ay + sy)]!, worn[at(ax - sx, ay - sy)]!) < 0.7) runs.push([from2, [(from2[0] + end[0]) / 2, (from2[1] + end[1]) / 2], end]); }
      out.rims.push({ runs, wide, tone, clear }); for (const r of runs) for (let i = 1; i < r.length; i++) { const a = r[i - 1]!, b = r[i]!, m = Math.max(1, Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 2)); mark(Array.from({ length: m }, (_, t) => [lerp(a[0], b[0], t / m), lerp(a[1], b[1], t / m)] as Pt), wide * (clear ? 1.5 : 1.25)); }
    }
    const frame = out.taken.slice();
    // What a lens mirrors is not part of the face: dark patches, glare and strange colours in it go.
    const mirrored: number[] = []; for (const r of rims) for (const i of within(r.pts)) { const L = q.L[i]!; if (L < flesh[0] * 0.62 || L > flesh[0] + 0.2 || Math.hypot(q.a[i]! - flesh[1], q.b[i]! - flesh[2]) > 0.075) mirrored.push(i); }
    for (const [e, eye] of EYES.entries()) {
      const wide = full[e]!; if (wide < 9) continue; let up = eye.up.map(P), down = eye.down.map(P); const a = up[0]!, b = up[8]!, t = Math.atan2(b[1] - a[1], b[0] - a[0]), ux = Math.cos(t), uy = Math.sin(t), cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, tall = Math.max(...up.map((u, i) => Math.hypot(u[0] - down[i]![0], u[1] - down[i]![1]))), r = clamp(tall * 0.62, wide * 0.19, wide * 0.25);
      // The iris is a dark disc with lighter eye on both its sides. The places found can lie off it, most of all behind glasses and on the far side of a turned face.
      const score = (X: number, Y: number): number => { let I = 0, i = 0, S = [0, 0], s = [0, 0]; for (let v = -r * 1.1; v <= r * 1.1; v += 1.5) for (let u = -r * 2.1; u <= r * 2.1; u += 1.5) { const x = X + u * ux - v * uy, y = Y + u * uy + v * ux; if (!in2([x, y])) return -1; const m = at(x, y); if (frame[m]! > 0.3) continue; const d = Math.hypot(u, v); if (d < r) { I += p.L[m]!; i++; } else if (d > r * 1.15 && Math.abs(v) < r * 0.6) { const k = u > 0 ? 1 : 0; S[k]! += p.L[m]!; s[k]!++; } } if (i < r * r * 0.7) return -1; const sides = [0, 1].map((k) => (s[k]! > 3 ? S[k]! / s[k]! - I / i : 0)); return Math.min(...sides) * 0.6 + Math.max(...sides) * 0.4 + 0.25 * (flesh[0] * 0.6 - I / i); };
      let best = { x: cx, y: cy, v: -1 }; const roam = rims.length ? 0.6 : 0.3; for (let v = -roam; v <= roam * 0.6; v += 0.04) for (let u = -0.32; u <= 0.33; u += 0.04) { const x = cx + (u * ux - v * uy) * wide, y = cy + (u * uy + v * ux) * wide, g = score(x, y) - 0.1 * Math.abs(u) - 0.16 * Math.abs(v); if (g > best.v) best = { x, y, v: g }; }
      const du = (best.x - cx) * ux + (best.y - cy) * uy, dv = -(best.x - cx) * uy + (best.y - cy) * ux, found = best.v > 0.04, off = found && Math.abs(dv) > tall * 0.6 ? 1 : 0;
      if (off) { const mx = -dv * uy + du * ux * 0.6, my = dv * ux + du * uy * 0.6, move = ([x, y]: Pt): Pt => [x + mx, y + my]; up = up.map(move); down = down.map(move); }
      const rim = [...up, ...[...down].reverse()]; if (rim.filter(in2).length < 9 || seen(rim) < 0.45 || rim.filter((o) => in2(o) && hair[at(...o)]! > 0.6).length > 9) continue;
      const disc = within(Array.from({ length: 12 }, (_, i) => [best.x + Math.cos(i * 0.5236) * r, best.y + Math.sin(i * 0.5236) * r] as Pt)).filter((i) => frame[i]! < 0.3), shut = tall < wide * 0.14;
      const brow = eye.brow.map(P), bc = within(brow).filter((i) => hair[i]! < 0.6 && frame[i]! < 0.3), dark = middle(bc, 0.2), show = !off && bc.length > 30 && dark[0] < flesh[0] * 0.8;
      out.eyes.push({ up, down, iris: shut ? null : { x: found ? best.x : cx, y: found ? best.y : cy, r }, tone: disc.length ? middle(disc, 0.3) : [0.25, 0.01, 0.02], brow: show ? brow : null, browTone: dark, wide, angle: t });
      const mid: Pt[] = rim.map(([x, y]) => [lerp(cx + (off ? -dv * uy : 0), x, 0.5), lerp(cy + (off ? dv * ux : 0), y, 0.5)]); mark([...rim, ...mid], wide * 0.17); if (show) { mark(brow, wide * 0.1); for (const i of within(brow)) out.taken[i] = 1; }
    }
    for (const i of mirrored) out.taken[i] = 1;
    const lip = [...LIPS.top, ...LIPS.low].map(P), mouthSkin = lip.filter((o) => in2(o) && skin[at(...o)]! > 0.6).length / lip.length;
    if (mouthSkin > 0.7) {
      const top = LIPS.top.map(P), topIn = LIPS.topIn.map(P), lowIn = LIPS.lowIn.map(P), low = LIPS.low.map(P), wide = Math.hypot(top[0]![0] - top[10]![0], top[0]![1] - top[10]![1]), gape = Math.hypot(topIn[5]![0] - lowIn[5]![0], topIn[5]![1] - lowIn[5]![1]), line = topIn.map((v, i): Pt => [(v[0] + lowIn[i]![0]) / 2, (v[1] + lowIn[i]![1]) / 2]), cells = [...within([...top, ...[...topIn].reverse()]), ...within([...low, ...[...lowIn].reverse()])], open = gape > wide * 0.09;
      if (cells.length > 12) { out.lips.push({ top: [...top, ...[...(open ? topIn : line)].reverse()], low: [...low, ...[...(open ? lowIn : line)].reverse()], line, open: open ? [...topIn, ...[...lowIn].reverse()] : null, tone: middle(cells, 0.6), inside: middle(within([...topIn, ...[...lowIn].reverse()]), 0.6), wide }); mark([...top, ...low, ...line], wide * 0.09); for (const i of within([...top, ...[...low].reverse()])) out.taken[i] = 1; }
      // A beard: dark on the lower face, outside the lips. A patch under the lip belongs to it, and is joined to it.
      const chin = P(152), under = P(17), down = Math.atan2(chin[1] - under[1], chin[0] - under[0]), oval = within([P(234), P(132), P(172), P(150), P(152), P(379), P(397), P(361), P(454), P(2)]), hairy = oval.filter((i) => q.L[i]! < flesh[0] * 0.56 && skin[i]! > 0.4 && out.taken[i]! < 0.5 && worn[i]! < 0.4);
      if (hairy.length > oval.length * 0.12) { out.beardTone = middle(hairy, 0.4); const s = size * 0.05, far = Math.hypot(chin[0] - under[0], chin[1] - under[1]); for (let c = 0; c < hairy.length; c += Math.max(1, Math.round(s * s * 0.16))) { const i = hairy[c]!, x = i % w, y = (i / w) | 0, side = ((x - under[0]) * Math.cos(down + Math.PI / 2) + (y - under[1]) * Math.sin(down + Math.PI / 2)) / size; out.beard.push({ x, y, angle: down + clamp(side * 1.6, -0.9, 0.9), size: s }); }
        for (let u = -0.07; u <= 0.071; u += 0.02) { const X = under[0] + Math.cos(down + Math.PI / 2) * u * size, Y = under[1] + Math.sin(down + Math.PI / 2) * u * size; let on = 0; for (let t = 1; t <= 10; t++) if (q.L[at(X + Math.cos(down) * far * t * 0.1, Y + Math.sin(down) * far * t * 0.1)]! < flesh[0] * 0.6) on++; if (on >= 5) for (let t = 0.14; t < 1; t += 0.09) out.beard.push({ x: X + Math.cos(down) * far * t, y: Y + Math.sin(down) * far * t, angle: down + u * 3, size: s * 1.15, bridge: true }); } }
    }
  }
  for (const { x, y, angle, size, bridge } of out.beard) for (let t = 0; t <= 1; t += 0.25) { const X = x + Math.cos(angle) * size * t, Y = y + Math.sin(angle) * size * t, r = size * 0.45; for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) if (u * u + v * v < r * r && in2([X + u, Y + v])) { const i = at(X + u, Y + v); if (out.taken[i]! < 0.5) out.beardAt[i] = Math.max(out.beardAt[i]!, bridge ? 2 : 1); } }
  return out;
}

/** The picture without its features: what is round them, spread over them, so the paint below is clean. */
export function cleared(p: Picture, taken: Float32Array, reach: number): Picture {
  const { w, h } = p, n = w * h, open = Float32Array.from(taken, (v) => (v > 0.02 ? 0 : 1)); let L = p.L.map((v, i) => v * open[i]!), a = p.a.map((v, i) => v * open[i]!), b = p.b.map((v, i) => v * open[i]!), k: Float32Array = open; const out: Picture = { w, h, L: p.L.slice(), a: p.a.slice(), b: p.b.slice() }, done = open.slice();
  for (let r = Math.max(2, Math.round(reach * 0.4)); r < reach * 9; r *= 2) { const K = blur(k, w, h, r), l = blur(L, w, h, r), A = blur(a, w, h, r), B = blur(b, w, h, r); for (let i = 0; i < n; i++) if (done[i]! < 1 && K[i]! > 0.06) { out.L[i] = l[i]! / K[i]!; out.a[i] = A[i]! / K[i]!; out.b[i] = B[i]! / K[i]!; done[i] = 1; } }
  return calm(out, 2);
}
