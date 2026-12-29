// Finds faces looking at the camera, so they get finer strokes. A port of picojs by Nenad Markus (MIT, see NOTICE) with its cascade.
import { CASCADE } from "./faces-data.ts";

/** Centre and full height, in pixels of the picture that was searched. */
export interface Face { x: number; y: number; size: number; score: number }
type Cascade = { depth: number; trees: number; codes: Int8Array; leaves: Float32Array; stop: Float32Array };
let cascade: Cascade | null = null;

function load(): Cascade {
  const text = atob(CASCADE), bytes = Uint8Array.from(text, (c) => c.charCodeAt(0)), view = new DataView(bytes.buffer), depth = view.getInt32(8, true), trees = view.getInt32(12, true), n = 2 ** depth;
  const codes = new Int8Array(trees * 4 * n), leaves = new Float32Array(trees * n), stop = new Float32Array(trees);
  for (let t = 0, p = 16; t < trees; t++) {
    codes.set(new Int8Array(bytes.buffer, p, 4 * n - 4), t * 4 * n + 4); p += 4 * n - 4;
    for (let i = 0; i < n; i++, p += 4) leaves[t * n + i] = view.getFloat32(p, true);
    stop[t] = view.getFloat32(p, true); p += 4;
  }
  return { depth, trees, codes, leaves, stop };
}

/** light: brightness 0 to 1. Faces from least (px) up; sure is the score a group of finds must reach. */
export function findFaces(light: Float32Array, w: number, h: number, least = 28, sure = 12): Face[] {
  const { depth, trees, codes, leaves, stop } = (cascade ??= load()), n = 2 ** depth, px = new Uint8Array(w * h);
  for (let i = 0; i < px.length; i++) px[i] = Math.max(0, Math.min(255, light[i]! * 255));
  const judge = (r: number, c: number, s: number): number => {
    r *= 256; c *= 256; let sum = 0;
    for (let t = 0; t < trees; t++) {
      let k = 1; const o = t * 4 * n;
      for (let j = 0; j < depth; j++) { const q = o + 4 * k; k = 2 * k + (px[((r + codes[q]! * s) >> 8) * w + ((c + codes[q + 1]! * s) >> 8)]! <= px[((r + codes[q + 2]! * s) >> 8) * w + ((c + codes[q + 3]! * s) >> 8)]! ? 1 : 0); }
      sum += leaves[t * n + k - n]!; if (sum <= stop[t]!) return -1;
    }
    return sum - stop[trees - 1]!;
  };
  const hits: Face[] = [];
  for (let s = least; s <= Math.min(w, h); s *= 1.12) { const step = Math.max(1, Math.floor(s * 0.1)), edge = Math.floor(s / 2 + 1), S = Math.floor(s); for (let y = edge; y <= h - edge; y += step) for (let x = edge; x <= w - edge; x += step) { const score = judge(y, x, S); if (score > 0) hits.push({ x, y, size: s, score }); } }
  hits.sort((a, b) => b.score - a.score);
  const used = new Uint8Array(hits.length), out: Face[] = [];
  hits.forEach((a, i) => {
    if (used[i]) return; let x = 0, y = 0, size = 0, score = 0, m = 0;
    for (let j = i; j < hits.length; j++) {
      const b = hits[j]!, ow = Math.max(0, Math.min(a.x + a.size / 2, b.x + b.size / 2) - Math.max(a.x - a.size / 2, b.x - b.size / 2)), oh = Math.max(0, Math.min(a.y + a.size / 2, b.y + b.size / 2) - Math.max(a.y - a.size / 2, b.y - b.size / 2));
      if (used[j] || (ow * oh) / (a.size ** 2 + b.size ** 2 - ow * oh) < 0.2) continue;
      used[j] = 1; x += b.x; y += b.y; size += b.size; score += b.score; m++;
    }
    if (score >= sure) out.push({ x: x / m, y: y / m, size: size / m, score });
  });
  return out;
}
