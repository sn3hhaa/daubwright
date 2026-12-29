import type { Vec } from "./rig.ts";

import type { Pixels } from "../../../skills/daubwright/assets/engine/engine-api.d.ts";
export type { Pixels };

/**
 * Bend finished paint. Every pixel of `out` that the moved picture covers is looked up in `source` and laid over
 * what is there, so blotches, pooling and grain travel with the subject. `move` maps source to output pixels.
 */
export function warp(source: Pixels, out: Pixels, move: (p: Vec) => readonly [number, number], { cell = 12 }: { cell?: number } = {}): void {
  const used = bounds(source);
  if (!used) return;
  const cols = Math.max(1, Math.ceil((used.x1 - used.x0) / cell)), rows = Math.max(1, Math.ceil((used.y1 - used.y0) / cell));
  const from: Vec[] = [], to: (readonly [number, number])[] = [];
  for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) { const p: Vec = [used.x0 + ((used.x1 - used.x0) * c) / cols, used.y0 + ((used.y1 - used.y0) * r) / rows]; from.push(p); to.push(move(p)); }
  const layer = new Float32Array(out.width * out.height * 4), filled = new Uint8Array(out.width * out.height);
  const triangle = (i: number, j: number, k: number) => {
    const a = to[i]!, b = to[j]!, c = to[k]!, det = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (Math.abs(det) < 1e-9) return;
    const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]) - 0.5)), x1 = Math.min(out.width - 1, Math.ceil(Math.max(a[0], b[0], c[0]) - 0.5));
    const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]) - 0.5)), y1 = Math.min(out.height - 1, Math.ceil(Math.max(a[1], b[1], c[1]) - 0.5));
    const p = from[i]!, q = from[j]!, s = from[k]!;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const o = y * out.width + x;
      const px = x + 0.5 - a[0], py = y + 0.5 - a[1], v = (px * (c[1] - a[1]) - py * (c[0] - a[0])) / det, w = (py * (b[0] - a[0]) - px * (b[1] - a[1])) / det;
      if (v < -1e-7 || w < -1e-7 || v + w > 1 + 1e-7) continue;
      sample(source, p[0] + (q[0] - p[0]) * v + (s[0] - p[0]) * w, p[1] + (q[1] - p[1]) * v + (s[1] - p[1]) * w, layer, o * 4, filled[o] === 1);
      filled[o] = 1;
    }
  };
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const i = r * (cols + 1) + c; triangle(i, i + 1, i + cols + 1); triangle(i + 1, i + cols + 2, i + cols + 1); }
  for (let o = 0; o < filled.length; o++) {
    const a = layer[o * 4 + 3]!;
    if (!filled[o] || a <= 0) continue;
    const d = out.data, i = o * 4, under = d[i + 3]! / 255, all = a + under * (1 - a);
    for (let k = 0; k < 3; k++) d[i + k] = (layer[i + k]! + d[i + k]! * under * (1 - a)) / all;
    d[i + 3] = all * 255;
  }
}

function bounds({ width, height, data }: Pixels) {
  let x0 = width, y0 = height, x1 = 0, y1 = 0;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (data[(y * width + x) * 4 + 3]) { if (x < x0) x0 = x; if (x >= x1) x1 = x + 1; if (y < y0) y0 = y; if (y >= y1) y1 = y + 1; }
  return x1 > x0 ? { x0, y0, x1, y1 } : null;
}

/** Bilinear, on colour times alpha so that clear pixels never bleed in. A folded mesh keeps the more opaque layer. */
function sample({ width, height, data }: Pixels, x: number, y: number, out: Float32Array, o: number, keepStronger: boolean) {
  const xf = Math.floor(x - 0.5), yf = Math.floor(y - 0.5), fx = x - 0.5 - xf, fy = y - 0.5 - yf;
  let r = 0, g = 0, b = 0, a = 0;
  for (let k = 0; k < 4; k++) {
    const sx = xf + (k & 1), sy = yf + (k >> 1), w = (k & 1 ? fx : 1 - fx) * (k >> 1 ? fy : 1 - fy);
    if (sx < 0 || sy < 0 || sx >= width || sy >= height || w <= 0) continue;
    const i = (sy * width + sx) * 4, wa = (w * data[i + 3]!) / 255;
    r += data[i]! * wa; g += data[i + 1]! * wa; b += data[i + 2]! * wa; a += wa;
  }
  if (keepStronger && a <= out[o + 3]!) return;
  out[o] = r; out[o + 1] = g; out[o + 2] = b; out[o + 3] = a;
}
