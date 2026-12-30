// What goes round and over the pictures: only what the person asked for. Without a design the strip is the photos on plain paper.
import { hexToRgb } from "../colour.ts";
import { makeRng } from "../math.ts";
import { ellipse, rect } from "../shapes.ts";
import { drawTitle } from "../flipbook/title.ts";
import { paintSticker, sets, stickers } from "./stickers.ts";
import type { Hex, Layer, Rect, Shape, Stage } from "../types.ts";
import type { Draw, Pattern, SetName, StickerName, StickerSet } from "./stickers.ts";
import type { World } from "./worlds.ts";

export interface Sticker {
  /** A name from the list, or your own painting. */ draw: StickerName | Draw;
  /** 0 is the first picture; x and y are then shares of that picture, 0 to 1. Without it they are shares of the whole strip. */ picture?: number;
  x: number; y: number; /** Width as a share of the strip's, such as 0.16. */ size?: number; /** Degrees. */ tilt?: number;
}
export interface Design {
  /** A set by name, placed for you round the people, or your own list. */ stickers?: SetName | readonly Sticker[];
  /** The card, then its pattern, then accents for bows, hearts and flowers. */ colours?: readonly Hex[]; pattern?: Pattern;
  /** Paint the card yourself, after its colour. */ card?(m: { layer: Layer; w: number; h: number; pictures: readonly Rect[] }): void;
  /** Written under the pictures. Only if the person asked for words. */ words?: string; ink?: Hex;
  /** Pictures side by side. Default 1. */ across?: 1 | 2;
  /** Take the people out of their photo and put them somewhere else. */ world?: World;
}
export interface Placed extends Rect { /** Faces in px on the strip: middle and radius. */ faces: readonly { x: number; y: number; r: number }[]; /** How much of a person is here, 0 to 1, at px on the strip. */ person(x: number, y: number): number }

const plain: StickerSet = { says: "", large: [], small: [], card: ["#fbf6ea"], pattern: "plain" };
export const setOf = (d: Design): StickerSet => (typeof d.stickers === "string" ? sets[d.stickers] : plain);
export const cardOf = (d: Design): Hex => d.colours?.[0] ?? d.world?.paper ?? setOf(d).card[0]!;
export const patternOf = (d: Design): Pattern => d.pattern ?? (d.colours && d.colours.length < 2 ? "plain" : d.world && !d.stickers ? "plain" : setOf(d).pattern);
export const dressed = (d: Design): boolean => !!(d.stickers?.length || d.card || patternOf(d) !== "plain");
const light = (c: Hex) => { const [r, g, b] = hexToRgb(c); return 0.3 * r! + 0.6 * g! + 0.1 * b!; };

export function paintCard(layer: Layer, d: Design, w: number, h: number, pictures: readonly Rect[]): void {
  const color = cardOf(d), pattern = patternOf(d), second = d.colours?.[1] ?? setOf(d).card[1] ?? (light(color) > 0.5 ? "#e9b9b4" : "#8d9ad0"), wide = w / 15;
  if (dressed(d) || d.colours?.length) layer.wash(rect(-20, -20, w + 40, h + 40), { color, variation: 0.35, patches: 0.4, mottle: 0.4, seed: "card" });
  const bars = (tall: boolean) => { const out: Shape[] = [], n = tall ? w : h; for (let v = wide * 0.25; v < n; v += wide * 1.5) out.push(tall ? rect(v, -20, wide * 0.75, h + 40) : rect(-20, v, w + 40, wide * 0.75)); return out; };
  const o = { color: second, opacity: 0.5, variation: 0.6, patches: 0.2, pooling: 0.1, wobble: 2.5, rough: 0.5 };
  if (pattern === "stripes" || pattern === "gingham") layer.wash(bars(true), { ...o, seed: "down" });
  if (pattern === "gingham") layer.wash(bars(false), { ...o, seed: "across" });
  if (pattern === "dots") { const rng = makeRng("dots"), list: Shape[] = []; for (let y = wide * 0.5, k = 0; y < h; y += wide, k++) for (let x = (k % 2 ? 0.5 : 1) * wide; x < w; x += wide * 1.15) list.push(ellipse(x + rng.range(-4, 4), y + rng.range(-4, 4), wide * rng.range(0.13, 0.19))); layer.wash(list, { ...o, opacity: 0.9, seed: "dot" }); }
  d.card?.({ layer, w, h, pictures });
}
/** A strip of white paper round each picture, as on a print. */
export function paintMounts(layer: Layer, pictures: readonly Rect[]): void { layer.wash(pictures.map((p) => rect(p.x - 13, p.y - 13, p.w + 26, p.h + 26)), { color: "#fffaf0", variation: 0.15, patches: 0, pooling: 0, wobble: 2, rough: 0.4, seed: "mount" }); }

interface Spot { draw: Draw; x: number; y: number; r: number; tilt: number }
/** Where each sticker goes. None covers a face, and those the tool places keep off people where they can. */
export function arrange(d: Design, w: number, h: number, pictures: readonly Placed[], seed: string, notes: string[]): Spot[] {
  const out: Spot[] = [], rng = makeRng(seed + "stickers"), clear = (x: number, y: number, r: number) => pictures.every((p) => p.faces.every((f) => Math.hypot(f.x - x, f.y - y) > f.r + r * 0.92)), room = (x: number, y: number, r: number) => x > r * 0.92 && y > r * 0.92 && x < w - r * 0.92 && y < h - r * 0.92;
  if (typeof d.stickers !== "string") {
    for (const [i, s] of (d.stickers ?? []).entries()) {
      const draw = typeof s.draw === "function" ? s.draw : stickers[s.draw], p = s.picture === undefined ? { x: 0, y: 0, w, h } : pictures[s.picture]; if (!draw) throw new RangeError(`There is no sticker called ${String(s.draw)}. There are ${Object.keys(stickers).join(", ")}, or paint your own.`); if (!p) throw new RangeError(`Sticker ${i + 1} is for picture ${s.picture}, counted from 0, but there are ${pictures.length}.`);
      const r = ((s.size ?? 0.16) * w) / 2, X = p.x + s.x * p.w, Y = p.y + s.y * p.h; let put: readonly [number, number] | null = null;
      for (let step = 0; step < 60 && !put; step++) for (let a = 0; a < 16 && !put; a++) { const q = step * r * 0.2, x = Math.min(w - r * 0.93, Math.max(r * 0.93, X + q * Math.cos((a / 8) * Math.PI))), y = Math.min(h - r * 0.93, Math.max(r * 0.93, Y + q * Math.sin((a / 8) * Math.PI))); if (clear(x, y, r)) put = [x, y]; }
      if (!put) { notes.push(`Sticker ${i + 1} was left out: there is no room for it beside the faces.`); continue; } if (Math.hypot(put[0] - X, put[1] - Y) > r) notes.push(`Sticker ${i + 1} was moved off a face or the edge.`); out.push({ draw, x: put[0], y: put[1], r, tilt: s.tilt ?? 0 });
    }
    return out;
  }
  const set = setOf(d); let big = 0, little = 0;
  for (const p of pictures) {
    const over = (x: number, y: number, r: number) => { let s = 0, n = 0; for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) if (Math.hypot(u, v) < 2.5) { s += p.person(x + u * r * 0.42, y + v * r * 0.42); n++; } return s / n; };
    const add = (names: readonly StickerName[], k: number, r: number, inner: boolean) => {
      let best: Spot | null = null, least = Infinity;
      for (let t = 0; t < 120; t++) {
        const side = rng.range(0, 1), u = rng.range(0, 1), edge = inner ? rng.range(0.04, 0.3) : rng.range(-0.02, 0.04), x = p.x + p.w * (side < 0.35 ? edge : side < 0.7 ? 1 - edge : u), y = p.y + (side < 0.7 ? u * p.h : side < 0.85 ? edge * p.w : p.h - edge * p.w);
        if (!room(x, y, r) || !clear(x, y, r)) continue; const near = Math.min(...out.map((s) => Math.hypot(s.x - x, s.y - y) - s.r - r), 1e9); if (near < r * 0.25) continue;
        const cost = over(x, y, r) * 3 - Math.min(2.2, near / 220) + rng.range(0, 0.25); if (cost < least) { least = cost; best = { draw: stickers[names[k % names.length]!], x, y, r, tilt: rng.range(-14, 14) }; }
      }
      if (best && least < 1.6) out.push(best);
    };
    const count = Math.max(3, Math.round((4 * p.h) / p.w + 1)); for (let k = 0; k < count; k++) add(set.large, big++, w * rng.range(0.066, 0.086), false); for (let k = 0; k < count; k++) add(set.small, little++, w * rng.range(0.022, 0.034), k % 2 === 0);
  }
  return out;
}
/** Each sticker on its own canvas, so it can rock a little when the strip moves. */
export function paintStickers(stage: Stage, spots: readonly Spot[], d: Design, seed: string): (x: OffscreenCanvasRenderingContext2D, phase: number) => void {
  const made = spots.map((s, i) => { const size = Math.ceil(s.r * 2.6), l = stage.layer({ w: size, h: size, seed: seed + "sticker" + i }) as Layer; paintSticker(l, s.draw, s.r, seed + i, d.colours?.slice(2)); const c = l.toCanvas(); l.dispose(); return c; });
  return (x, phase) => spots.forEach((s, i) => { const c = made[i]!; x.save(); x.translate(s.x, s.y); x.rotate(((s.tilt + [0, 2, -2][(phase + i) % 3]!) * Math.PI) / 180); x.drawImage(c, -c.width / 2, -c.height / 2); x.restore(); });
}
export function writeWords(x: OffscreenCanvasRenderingContext2D, stage: Stage, d: Design, at: { w: number; y: number }, seed: string): void {
  if (d.words) drawTitle(x, () => stage.layer({ w: x.canvas.width, h: x.canvas.height, seed }) as Layer, d.words, { x: at.w / 2, y: at.y, most: at.w * 0.075, wide: at.w * 0.84, ink: d.ink ?? d.world?.ink ?? (light(cardOf(d)) > 0.5 ? "#6b2a3a" : "#fff3df"), lines: 2 });
}

