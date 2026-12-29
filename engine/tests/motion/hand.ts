// How the motion demos lay paint: broad blotchy washes, a few rubbed chalks, lines that wander off, paper left bare.
import { blob, curve, makeRng } from "../../src/index.ts";
import type { Hex, Shape, Surface } from "../../src/types.ts";

export const line = "#0d4b8c", coral = "#f4826f", cream = "#fbf6ee";
export interface Ground { x: number; y: number; w: number; h: number; base: Hex[]; lobes: Hex[][]; chalk: Hex[]; lines?: Hex[]; seed: string; lobeCount?: number; within?: Shape }

/** An area of paint worked quickly: one thin wash, broad patches over it wet and dry, chalk dragged across, loose lines. */
export function ground(s: Surface, { x, y, w, h, base, lobes, chalk, lines = [], seed, lobeCount = 9, within }: Ground): Shape {
  const r = makeRng(seed), size = Math.sqrt(w * h), j = (v: number) => (r() - 0.5) * v, all = within ?? blob([[x + j(14), y + j(14), 1], [x + w * 0.4, y + j(16)], [x + w + j(14), y + j(14), 1], [x + w + j(12), y + h * 0.6], [x + w + j(14), y + h + j(14), 1], [x + w * 0.5, y + h + j(16)], [x + j(14), y + h + j(14), 1]]);
  s.wash(all, { color: base, opacity: 1, patches: 0.5, mottle: 1, pooling: 0.45, rough: 0.8, blooms: 4, angle: j(1.2), seed: seed + "base" });
  for (let i = 0; i < lobeCount; i++) {
    const cx = x + r() * w, cy = y + r() * h, a = size * (0.13 + r() * 0.2), b = a * (0.35 + r() * 0.5), turn = j(2.2), wet = i % 3 === 0, dry = i % 3 === 1;
    const lobe = blob(Array.from({ length: 8 }, (_, k) => { const t = (k / 8) * 6.283, q = 0.72 + r() * 0.5, u = Math.cos(t) * a * q, v = Math.sin(t) * b * q; return [cx + u * Math.cos(turn) - v * Math.sin(turn), cy + u * Math.sin(turn) + v * Math.cos(turn)] as const; }));
    s.wash(lobe, { within: all, color: lobes[i % lobes.length]!, opacity: 0.72 + r() * 0.25, patches: 0.6, mottle: 0.9, pooling: wet ? 0 : 0.6, rough: 0.9, soft: wet ? size * 0.03 : 0, dry: dry ? 0.45 : 0, blooms: dry ? 0 : 2, angle: turn, seed: seed + "lobe" + i });
  }
  chalk.forEach((color, i) => {
    const cx = x + w * (0.15 + r() * 0.7), cy = y + h * (0.2 + r() * 0.6), a = size * (0.12 + r() * 0.1), b = a * (0.45 + r() * 0.3), turn = j(1.6);
    s.hatch(blob(Array.from({ length: 7 }, (_, k) => { const t = (k / 7) * 6.283, q = 0.7 + r() * 0.5; return [cx + Math.cos(t) * a * q, cy + Math.sin(t) * b * q] as const; })), { within: all, color, width: size * 0.024, spacing: size * 0.012, angle: turn, pressure: 0.44, tooth: 0.86, bend: 0.2, fade: 0.55, scribble: 0.7, jitter: 1, seed: seed + "chalk" + i });
  });
  lines.forEach((color, i) => { s.stroke(loose(r, x + w * r() * 0.8, y + h * (0.15 + r() * 0.7), size * (0.3 + r() * 0.25)), { color, width: size * 0.009, tooth: 0.55, pressure: 0.85, taper: 0.6, seed: seed + "line" + i }); });
  return all;
}

/** A line drawn from the shoulder: up, over, a turn back, and away. */
export function loose(r: () => number, x: number, y: number, size: number): Shape {
  const f = r() < 0.5 ? 1 : -1, n = 5 + Math.floor(r() * 3), pts: [number, number][] = [];
  for (let i = 0; i < n; i++) { const t = i / (n - 1); pts.push([x + t * size + (r() - 0.5) * size * 0.16, y - Math.sin(t * Math.PI * (1 + r() * 0.5)) * size * 0.36 * f + (r() - 0.5) * size * 0.1]); }
  return curve(pts);
}
