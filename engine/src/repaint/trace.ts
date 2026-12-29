// Shapes and lines found in a frame, as points in frame pixels.
import type { Grain } from "./see.ts";

export type Pt = [number, number];
export interface Patch { label: number; area: number; pts: Pt[]; cx: number; cy: number; box: number }

/** Split a label map into connected patches, folding those under least pixels into the neighbour they touch most, and those under calm where focus is low. */
export function patches(labels: Uint8Array, w: number, h: number, least: number, calm = least, focus: Float32Array | null = null): { patches: Patch[]; of: Int32Array } {
  const n = w * h, of = new Int32Array(n), stack = new Int32Array(n);
  for (let round = 0; round < 3; round++) {
    of.fill(-1);
    let count = 0, folded = 0;
    for (let s = 0; s < n; s++) {
      if (of[s] !== -1 || labels[s] === 255) continue;
      const label = labels[s]!, around = new Map<number, number>(); let top = 0, size = 0, told = 0; stack[top++] = s; of[s] = count; const seen: number[] = [];
      while (top) {
        const i = stack[--top]!, x = i % w; size++; if (seen.length <= calm) seen.push(i); if (focus) told += focus[i]!;
        for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) { if (j < 0 || j >= n) continue; if (labels[j] !== label) { if (labels[j] !== 255) around.set(labels[j]!, (around.get(labels[j]!) ?? 0) + 1); } else if (of[j] === -1) { of[j] = count; stack[top++] = j; } }
      }
      if ((size < least || (focus && size < calm && told < size * 0.3)) && around.size) { let to = 0, most = 0; for (const [l, c] of around) if (c > most) { most = c; to = l; } for (const i of seen) labels[i] = to; folded++; }
      count++;
    }
    if (!folded) break;
  }
  const found = new Map<number, Patch>();
  for (let i = 0; i < n; i++) {
    const id = of[i]!; if (id < 0) continue;
    let p = found.get(id);
    if (!p) { const pts = outline(of, w, h, id, i); let box = 0; for (let k = 0; k < pts.length; k++) { const q = pts[(k + 1) % pts.length]!; box += pts[k]![0] * q[1] - q[0] * pts[k]![1]; } found.set(id, (p = { label: labels[i]!, area: 0, pts, cx: 0, cy: 0, box: Math.abs(box) / 2 })); }
    p.area++; p.cx += i % w; p.cy += (i / w) | 0;
  }
  const list = [...found.values()];
  for (const p of list) { p.cx /= p.area; p.cy /= p.area; }
  return { patches: list.sort((a, b) => b.box - a.box), of };
}

/** The outer edge of one patch, walked along pixel corners from its first pixel in reading order. */
function outline(of: Int32Array, w: number, h: number, id: number, first: number): Pt[] {
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && of[y * w + x] === id, x0 = first % w, y0 = (first / w) | 0, pts: Pt[] = [];
  let x = x0, y = y0, dir = 0;
  // Heading right, down, left, up along the edge with the patch on the right hand.
  const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1], AHEAD_R = [[0, 0], [-1, 0], [-1, -1], [0, -1]], AHEAD_L = [[0, -1], [0, 0], [-1, 0], [-1, -1]];
  for (let guard = 0; guard < 4 * w * h; guard++) {
    pts.push([x, y]); x += DX[dir]!; y += DY[dir]!;
    const r = AHEAD_R[dir]!, l = AHEAD_L[dir]!;
    if (on(x + l[0]!, y + l[1]!)) dir = (dir + 3) % 4; else if (!on(x + r[0]!, y + r[1]!)) dir = (dir + 1) % 4;
    // A patch may touch its own first corner on the way round; only the first heading again is the end.
    if (x === x0 && y === y0 && dir === 0) break;
  }
  return pts;
}

/** Round off the stairs of a pixel outline and keep every few points. */
export function ease(pts: readonly Pt[], reach: number, every: number, closed: boolean): Pt[] {
  const n = pts.length, out: Pt[] = [];
  if (n < 3) return pts.slice();
  for (let i = 0; i < n; i += every) {
    let x = 0, y = 0, k = 0; const r = closed ? Math.min(reach, n >> 2) : Math.min(reach, i, n - 1 - i);
    for (let j = -r; j <= r; j++) { const p = pts[closed ? (i + j + n) % n : i + j]!, m = r + 1 - Math.abs(j); x += p[0] * m; y += p[1] * m; k += m; }
    out.push([x / k, y / k]);
  }
  if (!closed && (n - 1) % every) out.push(pts[n - 1]!);
  return out;
}

export interface Line { pts: Pt[]; strength: number }
/** Follow the crests of the edge map into lines. lift adds weight where a line ran last time, so it stays. */
export function lines(g: Grain, w: number, h: number, high: number, low: number, least: number, weight: Float32Array): Line[] {
  const n = w * h, crest = new Float32Array(n), force = new Float32Array(n);
  for (let i = 0; i < n; i++) force[i] = g.edge[i]! * weight[i]!;
  for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
    const i = y * w + x, m = force[i]!; if (m < low) continue;
    const gx = g.gx[i]!, gy = g.gy[i]!, l = Math.hypot(gx, gy) || 1, dx = Math.round(gx / l), dy = Math.round(gy / l);
    if (m >= force[i + dy * w + dx]! && m > force[i - dy * w - dx]!) crest[i] = m;
  }
  const order: number[] = []; for (let i = 0; i < n; i++) if (crest[i]! >= high) order.push(i);
  order.sort((a, b) => crest[b]! - crest[a]!);
  const used = new Uint8Array(n), out: Line[] = [];
  for (const start of order) {
    if (used[start]) continue;
    const walk = (sign: number): number[] => {
      const path: number[] = []; let i = start, a = g.angle[start]!, dx = Math.cos(a) * sign, dy = Math.sin(a) * sign;
      while (path.length < 4000) {
        let best = -1, score = 0; const x = i % w, y = (i / w) | 0;
        for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) {
          if (!u && !v) continue; const X = x + u, Y = y + v; if (X < 1 || Y < 1 || X >= w - 1 || Y >= h - 1) continue;
          const j = Y * w + X; if (used[j] || !crest[j]) continue;
          const d = Math.hypot(u, v), along = (u * dx + v * dy) / d; if (along < 0.55) continue;
          const s = (crest[j]! * along * along) / (d > 1.5 ? 2.2 : 1); if (s > score) { score = s; best = j; }
        }
        if (best < 0) break;
        const X = best % w, Y = (best / w) | 0, l = Math.hypot(X - x, Y - y); dx = dx * 0.6 + ((X - x) / l) * 0.4; dy = dy * 0.6 + ((Y - y) / l) * 0.4; const q = Math.hypot(dx, dy); dx /= q; dy /= q;
        i = best; path.push(i); used[i] = 1;
      }
      return path;
    };
    used[start] = 1;
    const path = [...walk(-1).reverse(), start, ...walk(1)];
    // Claim the crest's shoulders, so one edge gives one line.
    for (const i of path) for (const j of [i - 1, i + 1, i - w, i + w, i - w - 1, i - w + 1, i + w - 1, i + w + 1]) used[j] = 1;
    if (path.length < least) continue;
    let s = 0; for (const i of path) s += crest[i]!;
    out.push({ pts: path.map((i): Pt => [(i % w) + 0.5, ((i / w) | 0) + 0.5]), strength: s / path.length });
  }
  return out;
}
