// Lays finished paintings on one canvas: moved, bent, seen through shapes, with their shadows.
import { compose, type Affine } from "../motion/rig.ts";
import { warp } from "../motion/warp.ts";
import { resample } from "../shapes.ts";
import type { Pixels, Shape, Shapes, XY } from "../types.ts";
import type { Drawn, Grouped, Item } from "./show.ts";

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
/** A finished painting: its size and anchor in design px. `reach` is the part, from the anchor on, that a line it is laid along stretches. */
export interface Picture { source: CanvasImageSource & { width: number; height: number }; w: number; h: number; anchor: XY; reach: number; pixels?: Pixels }
type Loose = { source: CanvasImageSource; x: number; y: number; w: number; h: number };

export const canvasFor = (w: number, h: number): OffscreenCanvasRenderingContext2D => new OffscreenCanvas(Math.max(1, Math.ceil(w)), Math.max(1, Math.ceil(h))).getContext("2d", { willReadFrequently: true })!;
export function pixelsFrom(p: Picture): Pixels {
  if (p.pixels) return p.pixels;
  const c = canvasFor(p.source.width, p.source.height); c.drawImage(p.source, 0, 0);
  return (p.pixels = c.getImageData(0, 0, p.source.width, p.source.height));
}
const size = (m: Affine) => Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]));

/** Bent paint as a picture of its own. move takes and gives design px. */
function bent(from: Pixels, density: number, w: number, h: number, move: (p: XY) => readonly [number, number], tiles: readonly ((p: XY) => readonly [number, number])[] = [move]): Loose | null {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const f of tiles) for (let j = 0; j <= 16; j++) for (let i = 0; i <= 24; i++) { const [x, y] = f([(w * i) / 24, (h * j) / 16]); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (!(x1 > x0 && y1 > y0)) return null;
  x0 = Math.floor(x0) - 4; y0 = Math.floor(y0) - 4; x1 = Math.ceil(x1) + 4; y1 = Math.ceil(y1) + 4;
  const c = canvasFor((x1 - x0) * density, (y1 - y0) * density), out = c.createImageData(c.canvas.width, c.canvas.height);
  for (const f of tiles) warp(from, out as Pixels, ([x, y]) => { const q = f([x / density, y / density]); return [(q[0] - x0) * density, (q[1] - y0) * density]; }, { cell: Math.max(5, Math.min(w, h) * density / 24) });
  c.putImageData(out, 0, 0);
  return { source: c.canvas, x: x0, y: y0, w: c.canvas.width / density, h: c.canvas.height / density };
}

/** x along the drawing to a place along the line, y to the side of it. Beyond both ends it goes straight on. */
function onLine(line: Shape, stretch: (length: number) => number, anchor: XY): { length: number; move: (p: XY) => [number, number] } {
  const p = resample(line, 3).pts, at = [0]; for (let i = 1; i < p.length; i++) at.push(at[i - 1]! + Math.hypot(p[i]![0] - p[i - 1]![0], p[i]![1] - p[i - 1]![1]));
  const length = at.at(-1)!, k = stretch(length), way = (i: number): [number, number] => { const a = p[Math.max(0, i - 3)]!, b = p[Math.min(p.length - 1, i + 3)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  return { length, move([x, y]) {
    const s = (x - anchor[0]) * k, u = Math.min(length, Math.max(0, s)); let lo = 0, hi = p.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (at[m]! <= u) lo = m; else hi = m; }
    const q = (u - at[lo]!) / (at[hi]! - at[lo]! || 1), a = way(lo), b = way(hi), tx = a[0] + (b[0] - a[0]) * q, ty = a[1] + (b[1] - a[1]) * q, l = Math.hypot(tx, ty) || 1, side = y - anchor[1];
    return [p[lo]![0] + (p[hi]![0] - p[lo]![0]) * q + (tx / l) * (s - u) - (ty / l) * side, p[lo]![1] + (p[hi]![1] - p[lo]![1]) * q + (ty / l) * (s - u) + (tx / l) * side];
  } };
}

export interface Desk { picture(id: string): Picture; soaked(item: Drawn): Pixels }
/** Draws lists of items. base takes design px to the canvas. */
export function layer(desk: Desk, width: number, height: number, base: Affine): (ctx: Ctx, items: readonly Item[]) => void {
  const spare: OffscreenCanvasRenderingContext2D[] = []; let deep = 0;
  /** An empty sheet as large as the canvas, given back after use. */
  const sheet = <T>(ctx: Ctx, use: (c: OffscreenCanvasRenderingContext2D) => T): T => {
    const { width: w, height: h } = ctx.canvas, i = deep++; let c = spare[i];
    if (!c || c.canvas.width !== w || c.canvas.height !== h) c = spare[i] = canvasFor(w, h);
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; c.clearRect(0, 0, w, h); c.imageSmoothingQuality = "high";
    try { return use(c); } finally { deep--; }
  };
  const trace = (ctx: Ctx, shapes: Shapes) => { ctx.beginPath(); for (const s of (Array.isArray(shapes) ? shapes : [shapes]) as readonly Shape[]) { s.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); } };

  /** The painting of an item, bent if it is, and where it lies in the item's own space. */
  const bends = new WeakMap<Item, Loose | null>(), looseOf = (item: Drawn): Loose | null => { let l = bends.get(item); if (l === undefined) bends.set(item, (l = shapeOf(item))); return l; };
  const shapeOf = (item: Drawn): Loose | null => {
    const p = desk.picture(item.id), [ax, ay] = p.anchor;
    if (!item.along && !item.bend && !item.soak) return { source: p.source, x: -ax, y: -ay, w: p.w, h: p.h };
    const from = item.soak ? desk.soaked(item) : pixelsFrom(p), k = from.width / p.w;
    if (item.along) {
      if (!item.repeat) { const { move } = onLine(item.along, (l) => l / p.reach, p.anchor); return bent(from, k, p.w, p.h, move); }
      const { length, move } = onLine(item.along, () => 1, [0, ay]), n = Math.ceil(length / p.w), last = length - (n - 1) * p.w;
      return bent(from, k, p.w, p.h, move, Array.from({ length: n }, (_, i) => ([x, y]: XY) => move([Math.min(x, i === n - 1 ? last : Infinity) + i * p.w, y])));
    }
    if (item.bend) { const f = item.bend, out = bent(from, k, p.w, p.h, f); return out && { ...out, x: out.x - ax, y: out.y - ay }; }
    const c = canvasFor(from.width, from.height); c.putImageData(new ImageData(from.data as Uint8ClampedArray<ArrayBuffer>, from.width, from.height), 0, 0);
    return { source: c.canvas, x: -ax, y: -ay, w: p.w, h: p.h };
  };
  const bentGroup = (item: Grouped, to: Affine): Loose | null => {
    const [x, y, w, h] = item.box, k = Math.min(2 * base[0], Math.max(0.25, size(compose(to, item.m)))), c = canvasFor(w * k, h * k); c.imageSmoothingQuality = "high";
    layer(desk, w, h, [k, 0, 0, k, -x * k, -y * k])(c, item.items);
    const f = item.bend!, out = bent(c.getImageData(0, 0, c.canvas.width, c.canvas.height) as Pixels, k, w, h, ([a, b]) => { const q = f([a + x, b + y]); return [q[0] - x, q[1] - y]; });
    return out && { ...out, x: out.x + x, y: out.y + y };
  };
  const lay = (ctx: Ctx, l: Loose | null, m: Affine) => { if (l) { ctx.setTransform(...m); ctx.drawImage(l.source, l.x, l.y, l.w, l.h); } };

  /** Every thing that casts, drawn where its shadow falls. */
  const cast = (ctx: Ctx, items: readonly Item[], lean: number, fall: number) => {
    for (const item of items) {
      if (item.kind !== "put" && item.kind !== "group") continue;
      if (item.kind === "group" && !item.bend) { cast(ctx, item.items, lean, fall); continue; }
      if (!item.cast) continue;
      const { cam, ground: g } = item.cast, inv: Affine = [1 / cam[0], 0, 0, 1 / cam[3], -cam[4] / cam[0], -cam[5] / cam[3]], m = compose(base, compose(compose(cam, [1, 0, -lean, -fall, lean * g, g * (1 + fall)]), compose(inv, item.m)));
      ctx.globalAlpha = item.opacity; lay(ctx, item.kind === "put" ? looseOf(item) : bentGroup(item, base), m); ctx.globalAlpha = 1;
    }
  };

  return function draw(ctx, items) {
    ctx.imageSmoothingQuality = "high";
    for (const item of items) {
      if (item.kind === "shadows") {
        const { o } = item;
        sheet(ctx, (c) => {
          cast(c, items, o.lean, o.fall);
          c.globalCompositeOperation = "source-in"; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = o.color;
          if (item.paint) { const p = desk.picture(item.paint), tile = c.createPattern(p.source, "repeat")!, k = p.w / p.source.width; tile.setTransform(new DOMMatrix([...compose(compose(base, item.m), [k, 0, 0, k, 0, 0])])); c.fillStyle = tile; }
          c.fillRect(0, 0, c.canvas.width, c.canvas.height);
          ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = o.opacity; ctx.globalCompositeOperation = "multiply"; if (o.soft > 0) ctx.filter = "blur(" + o.soft * base[0] + "px)"; ctx.drawImage(c.canvas, 0, 0); ctx.restore();
        });
        continue;
      }
      if (item.kind === "dark") {
        const { o } = item;
        sheet(ctx, (c) => {
          c.fillStyle = o.color; c.globalAlpha = Math.min(1, Math.max(0, o.opacity)); c.fillRect(0, 0, c.canvas.width, c.canvas.height); c.globalAlpha = 1;
          c.globalCompositeOperation = "destination-out"; c.setTransform(...compose(base, item.m));
          for (const [x, y, r, strength = 1] of o.lights) { if (!(r > 0)) continue; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, "rgba(0,0,0," + strength + ")"); g.addColorStop(0.45, "rgba(0,0,0," + strength * 0.55 + ")"); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
          ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(c.canvas, 0, 0);
        });
        continue;
      }
      ctx.save();
      for (const { m, shapes } of item.clips) { ctx.setTransform(...compose(base, m)); trace(ctx, shapes); ctx.clip(); }
      const finish = () => { ctx.globalAlpha = item.opacity; if (item.blend) ctx.globalCompositeOperation = item.blend; };
      if (item.kind === "put") { const l = looseOf(item); finish(); lay(ctx, l, compose(base, item.m)); }
      else if (item.bend) { const l = bentGroup(item, base); finish(); lay(ctx, l, compose(base, item.m)); }
      else sheet(ctx, (c) => { draw(c, item.items); finish(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(c.canvas, 0, 0); });
      ctx.restore();
    }
  };
}
