// Shape coverage, drawn by an unaccelerated Canvas 2D so both painters start from the same pixels.
import { DaubwrightError } from "./errors.ts";
import { clamp } from "./math.ts";
import type { Box, Mask } from "./backend/types.ts";
import type { Shape } from "./types.ts";

type Ctx = OffscreenCanvasRenderingContext2D;
export function canvas2d(w: number, h: number): Ctx {
  const ctx = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new DaubwrightError("out-of-memory", "no 2D canvas of " + w + " x " + h + " could be made");
  return ctx;
}
const pool: Record<string, Ctx> = {};
function scratch(name: string, w: number, h: number): Ctx {
  const ctx = (pool[name] ??= canvas2d(1, 1));
  ctx.canvas.width = w; ctx.canvas.height = h;
  return ctx;
}
export type ClipList = { shapes: readonly Shape[]; cut: boolean }[];

function fill(ctx: Ctx, shapes: readonly Shape[], box: Box, origin: readonly [number, number], scale: number): void {
  ctx.setTransform(scale, 0, 0, scale, origin[0] - box.x, origin[1] - box.y);
  ctx.beginPath();
  for (const s of shapes) {
    let turn = 0;
    for (let i = 0, j = s.pts.length - 1; i < s.pts.length; j = i++) turn += s.pts[j]![0] * s.pts[i]![1] - s.pts[i]![0] * s.pts[j]![1];
    const n = s.pts.length;
    for (let i = 0; i < n; i++) { const p = s.pts[turn < 0 ? n - 1 - i : i]!; if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }
    ctx.closePath();
  }
  ctx.fill();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

function boxBlur(src: Float32Array, w: number, h: number, r: number): Float32Array {
  let a = src;
  for (let pass = 0; pass < 2; pass++) {
    const b = new Float32Array(src.length), c = new Float32Array(src.length), k = 1 / (2 * r + 1);
    for (let y = 0; y < h; y++) { const o = y * w; let sum = 0; for (let x = -r; x <= r; x++) sum += a[o + clamp(x, 0, w - 1)]!; for (let x = 0; x < w; x++) { b[o + x] = sum * k; sum += a[o + Math.min(w - 1, x + r + 1)]! - a[o + Math.max(0, x - r)]!; } }
    for (let x = 0; x < w; x++) { let sum = 0; for (let y = -r; y <= r; y++) sum += b[clamp(y, 0, h - 1) * w + x]!; for (let y = 0; y < h; y++) { c[y * w + x] = sum * k; sum += b[Math.min(h - 1, y + r + 1) * w + x]! - b[Math.max(0, y - r) * w + x]!; } }
    a = c;
  }
  return a;
}

export function rasterMask(shapes: readonly Shape[], box: Box, origin: readonly [number, number], scale: number, narrow: number, wide: number): Mask {
  const ctx = scratch("mask", box.w, box.h), small = 4, fw = Math.max(1, Math.ceil(box.w / small)), fh = Math.max(1, Math.ceil(box.h / small));
  fill(ctx, shapes, box, origin, scale);
  const lo = scratch("field", fw, fh);
  lo.imageSmoothingQuality = "medium";
  lo.drawImage(ctx.canvas, 0, 0, box.w, box.h, 0, 0, box.w / small, box.h / small);
  const px = lo.getImageData(0, 0, fw, fh).data, a = new Float32Array(fw * fh), field = new Uint8Array(fw * fh * 2);
  for (let i = 0; i < a.length; i++) a[i] = px[i * 4 + 3]!;
  const n = boxBlur(a, fw, fh, Math.max(1, Math.round(narrow / small))), w = boxBlur(a, fw, fh, Math.max(1, Math.round(wide / small)));
  for (let i = 0; i < a.length; i++) { field[i * 2] = n[i]!; field[i * 2 + 1] = w[i]!; }
  return { canvas: ctx.canvas, field, fw, fh };
}

export function rasterClip(clips: ClipList, box: Box, origin: readonly [number, number], scale: number): OffscreenCanvas | null {
  if (!clips.length) return null;
  const ctx = scratch("clip", box.w, box.h);
  ctx.fillRect(0, 0, box.w, box.h);
  for (const c of clips) { ctx.globalCompositeOperation = c.cut ? "destination-out" : "destination-in"; fill(ctx, c.shapes, box, origin, scale); }
  return ctx.canvas;
}
