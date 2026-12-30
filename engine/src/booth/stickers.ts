// Stickers painted by hand: a few washes on a scrap of pale paper, one loose line in each thing's own colour, and a little chalk.
import { tint } from "../colour.ts";
import { makeRng } from "../math.ts";
import { curve, ellipse, limb, poly } from "../shapes.ts";
import type { Hex, Layer, Point, Shape } from "../types.ts";

/** Paints one sticker. Places run from -1 to 1 across and down it; everything should stay inside that. */
export interface Pen {
  layer: Layer; /** Pixels in one unit. */ unit: number;
  /** The colours chosen for the strip, if any, or this one. */ accent(own: Hex, n?: number): Hex;
  /** A closed soft shape through these places: x, y, x, y ... */ blob(...xy: number[]): Shape;
  /** The same with corners. */ shape(...xy: number[]): Shape; round(x: number, y: number, rx: number, ry?: number, turn?: number): Shape;
  /** Paint it, with a line round it unless line is false. */ fill(shape: Shape, color: Hex, line?: boolean): void;
  /** A line through these places. */ line(xy: readonly number[], color: Hex, width?: number): void;
  dot(x: number, y: number, r: number, color: Hex): void;
  /** Two eyes, a small mouth and pink cheeks. */ face(x: number, y: number, size?: number): void;
}
export type Draw = (p: Pen) => void;

const DARK: Hex = "#4a2f33", pairs = (xy: readonly number[]): Point[] => xy.reduce<Point[]>((s, v, i) => (i % 2 ? (s.push([xy[i - 1]!, v]), s) : s), []);
export function paintSticker(layer: Layer, draw: Draw, r: number, seed: string, colours: readonly Hex[] = []): void {
  const c = layer.width / 2, pt = ([x, y]: Point): Point => [c + x * r, c + y * r], under: Shape[] = []; let n = 0, looking = true;
  const pen: Pen = {
    layer, unit: r, accent: (own, k = 0) => colours[k] ?? own,
    blob: (...xy) => curve(pairs(xy).map(pt), { closed: true }), shape: (...xy) => poly(pairs(xy).map(pt), { round: r * 0.08 }), round: (x, y, rx, ry = rx, turn = 0) => { const [X, Y] = pt([x, y]); return ellipse(X, Y, rx * r, ry * r, turn); },
    fill(shape, color, line = true) {
      if (looking) { under.push(shape); return; } const s = seed + n++, rng = makeRng(s), a = rng.range(-0.9, -0.5);
      layer.wash(shape, { color: [tint(color, { l: -0.06, c: 1.1 }), color, tint(color, { l: 0.05, c: 0.9 })], variation: 1, patches: 0.6, pooling: 0.35, mottle: 0.5, wobble: r * 0.012, rough: 0.35, seed: s });
      const xs = shape.pts.map((q) => q[0]), ys = shape.pts.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), w = x1 - x0, h = y1 - y0;
      if (Math.min(w, h) > r * 0.45) for (let k = 0; k < 2; k++) { const X = x0 + w * rng.range(0.22, 0.42), Y = y0 + h * (0.3 + 0.16 * k), long = w * rng.range(0.16, 0.28); layer.stroke(curve([[X, Y], [X + long * 0.5, Y + long * 0.5 * Math.sin(a)], [X + long, Y + long * Math.sin(a) * 0.8]]), { color: tint(color, { l: 0.13, c: 0.6 }), width: r * 0.09, tooth: 1, pressure: 0.6, taper: 0.6, opacity: 0.8, within: shape, seed: s + "chalk" + k }); }
      if (line) layer.contour(shape, { color: tint(color, { l: -0.27, c: 1.15 }), width: r * 0.048, opacity: 0.92, wobble: r * 0.012, breaks: 0.05, overshoot: 0, vary: 0.6, seed: s + "line" });
    },
    line(xy, color, width = 0.05) { if (looking) return; layer.contour(curve(pairs(xy).map(pt)), { color, width: r * width, wobble: r * 0.008, overshoot: 0, breaks: 0, seed: seed + n++ }); },
    dot(x, y, q, color) { if (looking) return; layer.wash(pen.round(x, y, q, q * 1.1), { color, variation: 0.2, patches: 0, pooling: 0, rough: 0.2, wobble: r * 0.006, seed: seed + n++ }); },
    face(x, y, z = 1) { for (const d of [-1, 1]) { pen.dot(x + d * 0.26 * z, y, 0.06 * z, DARK); if (!looking) layer.wash(pen.round(x + d * 0.42 * z, y + 0.15 * z, 0.11 * z, 0.07 * z), { color: "#f28a96", opacity: 0.75, soft: r * 0.03, seed: seed + n++ }); } pen.line([x - 0.09 * z, y + 0.09 * z, x - 0.045 * z, y + 0.14 * z, x, y + 0.09 * z, x + 0.045 * z, y + 0.14 * z, x + 0.09 * z, y + 0.09 * z], DARK, 0.042 * z); },
  };
  draw(pen); looking = false;
  if (under.length) layer.wash([...under, ...under.map((s) => limb([...s.pts, s.pts[0]!, s.pts[1] ?? s.pts[0]!], r * 0.2))], { color: "#fffaf0", variation: 0.15, patches: 0, pooling: 0, mottle: 0.2, wobble: r * 0.02, rough: 0.5, seed: seed + "scrap" });
  draw(pen);
}

const PINK: Hex = "#f07f97", petal = (p: Pen, x: number, y: number, r: number, color: Hex) => { for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2 - Math.PI / 2; p.fill(p.round(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.42, r * 0.36, a), color); } p.fill(p.round(x, y, r * 0.3), "#f6c344"); };
const love = (p: Pen, x: number, y: number, s: number, color: Hex) => p.fill(p.blob(x, y + s * 0.85, x - s * 0.62, y + s * 0.3, x - s * 0.92, y - s * 0.22, x - s * 0.66, y - s * 0.68, x - s * 0.24, y - s * 0.62, x, y - s * 0.3, x + s * 0.24, y - s * 0.62, x + s * 0.66, y - s * 0.68, x + s * 0.92, y - s * 0.22, x + s * 0.62, y + s * 0.3), color);
const ribbon = (p: Pen, x: number, y: number, s: number, color: Hex) => { p.fill(p.blob(x, y, x - s * 0.4, y - s * 0.52, x - s * 0.95, y - s * 0.5, x - s * 0.9, y + s * 0.42, x - s * 0.4, y + s * 0.36), color); p.fill(p.blob(x, y, x + s * 0.4, y - s * 0.52, x + s * 0.95, y - s * 0.5, x + s * 0.9, y + s * 0.42, x + s * 0.4, y + s * 0.36), color); p.fill(p.round(x, y, s * 0.2, s * 0.24), color); };
const spikes = (n: number, deep: number) => Array.from({ length: n * 2 }, (_, k) => { const a = (k / (n * 2)) * Math.PI * 2 - Math.PI / 2, r = k % 2 ? deep : 0.95; return [Math.cos(a) * r, Math.sin(a) * r]; }).flat();
const CATS: Hex = "#f4c58a";
export const stickers = {
  bunny(p) { for (const d of [-1, 1]) { p.fill(p.round(d * 0.3, -0.52, 0.18, 0.44, d * 0.14), "#fbeee6"); p.fill(p.round(d * 0.3, -0.5, 0.08, 0.28, d * 0.14), "#f7a8b4", false); } p.fill(p.blob(0, -0.24, 0.52, -0.1, 0.74, 0.32, 0.5, 0.78, 0, 0.88, -0.5, 0.78, -0.74, 0.32, -0.52, -0.1), "#fbeee6"); p.face(0, 0.34, 1.05); ribbon(p, 0.44, -0.14, 0.3, p.accent(PINK)); },
  bear(p) { for (const d of [-1, 1]) { p.fill(p.round(d * 0.56, -0.5, 0.28), "#c98d5c"); p.fill(p.round(d * 0.56, -0.48, 0.14), "#eebd98", false); } p.fill(p.blob(0, -0.62, 0.6, -0.42, 0.84, 0.1, 0.6, 0.66, 0, 0.82, -0.6, 0.66, -0.84, 0.1, -0.6, -0.42), "#c98d5c"); p.fill(p.round(0, 0.3, 0.32, 0.24), "#f3d9bb", false); p.face(0, 0.1, 1.15); p.dot(0, 0.18, 0.075, DARK); },
  cat(p) { p.fill(p.blob(0, -0.46, 0.34, -0.5, 0.66, -0.88, 0.76, -0.3, 0.86, 0.2, 0.56, 0.68, 0, 0.8, -0.56, 0.68, -0.86, 0.2, -0.76, -0.3, -0.66, -0.88, -0.34, -0.5), CATS); for (const x of [-0.14, 0, 0.14]) p.line([x, -0.42, x * 0.8, -0.2], "#a8662c", 0.07); p.face(0, 0.12, 1.15); for (const d of [-1, 1]) for (const y of [0.24, 0.38]) p.line([d * 0.6, y, d * 0.95, y + (y - 0.3) * 0.7], "#a8662c", 0.03); },
  boba(p) { p.line([0.1, -0.5, 0.3, -0.95], p.accent(PINK), 0.13); p.fill(p.shape(-0.52, -0.42, 0.52, -0.42, 0.38, 0.9, -0.38, 0.9), "#d9a878"); for (const [x, y] of [[-0.24, 0.72], [0.02, 0.76], [0.25, 0.7], [-0.12, 0.54], [0.14, 0.55], [-0.3, 0.52], [0.32, 0.5]] as const) p.dot(x, y, 0.085, "#4c2c26"); p.fill(p.shape(-0.62, -0.58, 0.62, -0.58, 0.58, -0.36, -0.58, -0.36), "#fbeee6"); p.face(0, 0.06, 0.85); },
  strawberry(p) { p.fill(p.blob(0, 0.92, -0.5, 0.45, -0.74, -0.12, -0.46, -0.5, 0, -0.42, 0.46, -0.5, 0.74, -0.12, 0.5, 0.45), "#e9505a"); p.fill(p.shape(0, -0.92, 0.12, -0.6, 0.55, -0.66, 0.3, -0.36, 0.1, -0.22, 0, -0.36, -0.1, -0.22, -0.3, -0.36, -0.55, -0.66, -0.12, -0.6), "#6fae5b"); for (const [x, y] of [[-0.44, -0.14], [0.44, -0.14], [-0.3, 0.42], [0.3, 0.42], [0, 0.62], [0, -0.1]] as const) p.dot(x, y, 0.035, "#ffe3a0"); p.face(0, 0.12, 0.9); },
  cherries(p) { p.line([-0.42, 0.2, -0.24, -0.4, 0.2, -0.85], "#6c8f45", 0.07); p.line([0.42, 0.26, 0.38, -0.3, 0.2, -0.85], "#6c8f45", 0.07); p.fill(p.blob(0.2, -0.82, 0.56, -0.98, 0.94, -0.72, 0.58, -0.56), "#7dba63"); p.fill(p.round(-0.42, 0.46, 0.42), "#d93f52"); p.fill(p.round(0.44, 0.5, 0.4), "#e0485a"); p.face(-0.42, 0.44, 0.62); p.face(0.44, 0.48, 0.6); },
  cloud(p) { p.fill(p.blob(-0.8, 0.4, -0.96, 0.05, -0.62, -0.2, -0.42, -0.55, 0.02, -0.6, 0.32, -0.36, 0.72, -0.3, 0.95, 0.08, 0.78, 0.42, 0, 0.5), p.accent("#cfe6f5", 1)); p.face(0, 0.02, 1); },
  star(p) { p.fill(p.shape(...spikes(5, 0.52)), "#f8cf57"); p.face(0, 0.04, 0.9); },
  heart(p) { love(p, 0, 0, 0.98, p.accent(PINK)); },
  bow(p) { p.fill(p.shape(-0.08, 0.1, -0.5, 0.86, -0.2, 0.8, 0.02, 0.3), p.accent(PINK)); p.fill(p.shape(0.08, 0.1, 0.5, 0.86, 0.2, 0.8, -0.02, 0.3), p.accent(PINK)); ribbon(p, 0, -0.08, 0.98, p.accent(PINK)); },
  flower(p) { petal(p, 0, 0, 0.9, p.accent("#f6a5b6")); },
  daisy(p) { for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; p.fill(p.round(Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0.34, 0.17, a), "#fdf4e3"); } p.fill(p.round(0, 0, 0.3), "#f2b83c"); },
  leaf(p) { p.fill(p.blob(-0.8, 0.7, -0.66, -0.1, 0.1, -0.72, 0.86, -0.78, 0.7, 0, 0, 0.62), "#7fae6a"); p.line([-0.9, 0.84, -0.2, 0.14, 0.6, -0.54], "#4d7a42", 0.05); },
  tulip(p) { p.line([0, 0.05, 0.03, 0.95], "#5f9150", 0.09); p.fill(p.blob(0.03, 0.85, 0.3, 0.3, 0.62, 0.14, 0.5, 0.6), "#7fae6a"); p.fill(p.blob(0, 0.2, -0.42, 0, -0.46, -0.78, -0.2, -0.46, 0, -0.92, 0.2, -0.46, 0.46, -0.78, 0.42, 0), p.accent("#ee7f6d")); },
  moon(p) { p.fill(p.blob(0.24, -0.92, -0.52, -0.66, -0.86, 0.02, -0.5, 0.7, 0.24, 0.9, 0.6, 0.66, 0.02, 0.44, -0.16, 0, 0, -0.5), "#f6d778"); },
  planet(p) { p.fill(p.round(0, 0, 0.6), p.accent("#e98f7a")); p.line([-0.42, -0.14, 0, -0.06, 0.46, -0.2], "#fbe0c8", 0.09); p.line([-0.6, 0.2, -0.96, 0.4, -0.5, 0.42, 0.3, 0.1, 0.92, -0.38, 0.86, -0.5, 0.56, -0.38], "#7d6bb0", 0.09); },
  sparkle(p) { p.fill(p.shape(0, -0.95, 0.2, -0.2, 0.8, 0, 0.2, 0.2, 0, 0.95, -0.2, 0.2, -0.8, 0, -0.2, -0.2), "#fff0b0"); },
} satisfies Record<string, Draw>;
export type StickerName = keyof typeof stickers;

/** What a set brings when nothing else is said. Its card can be changed. */
export interface StickerSet { says: string; large: readonly StickerName[]; small: readonly StickerName[]; card: readonly Hex[]; pattern: Pattern }
export type Pattern = "plain" | "gingham" | "stripes" | "dots";
export const sets = {
  kawaii: { says: "Bunny, bear, cat, bubble tea, hearts and bows", large: ["bunny", "boba", "bear", "bow", "cat", "strawberry", "star", "cloud", "cherries", "flower"], small: ["heart", "sparkle", "heart", "flower"], card: ["#fbd3dd", "#f6a9bd"], pattern: "gingham" },
  hearts: { says: "Hearts and bows", large: ["heart", "bow", "heart"], small: ["heart", "heart", "sparkle"], card: ["#f9dcd8", "#ee9a9f"], pattern: "stripes" },
  flowers: { says: "Daisies, tulips and leaves", large: ["daisy", "tulip", "flower", "leaf"], small: ["daisy", "flower"], card: ["#dbe8cf", "#b5cf9f"], pattern: "gingham" },
  stars: { says: "Moon, planet, stars", large: ["moon", "star", "planet", "cloud"], small: ["sparkle", "star"], card: ["#34406f", "#7d8fcc"], pattern: "dots" },
} satisfies Record<string, StickerSet>;
export type SetName = keyof typeof sets;
