// Titles drawn stroke by stroke in the comic's hand-drawn capitals. Scripts it has no letters for are set in a handwriting font.
import { letters, lettering } from "../library/comic.ts";
import type { Hex, Layer, Seed } from "../types.ts";

const HAND = "'Bradley Hand', 'Segoe Print', 'Chalkboard SE', 'Comic Neue', 'Comic Sans MS', cursive";
const plain = (text: string) => text.normalize("NFC").replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").replace(/…/g, "...").toUpperCase();
/** Write on a canvas, centred on (x, y), at most `most` px tall and `wide` px wide. Long titles take two lines if `lines` allows. */
export function drawTitle(ctx: OffscreenCanvasRenderingContext2D, layer: () => Layer, text: string, o: { x: number; y: number; most: number; wide: number; ink: Hex; lines?: number; seed?: Seed }): void {
  if ([...plain(text).replace(/\s/g, "")].some((c) => !letters.includes(c))) {
    let size = o.most * 1.5; do { ctx.font = `600 ${size}px ${HAND}`; size *= 0.94; } while (ctx.measureText(text).width > o.wide && size > 8);
    ctx.fillStyle = o.ink; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(text, o.x, o.y); return;
  }
  const seed = o.seed ?? "title", most = lettering(text, { size: 1, seed }).w; let size = Math.min(o.most, o.wide / most), width = Infinity;
  if (o.lines === 2 && size < o.most * 0.7) for (let s = o.most * 0.8; s > size; s *= 0.96) { const m = lettering(text, { size: s, width: o.wide, seed }); if (m.lines <= 2 && m.w <= o.wide) { size = s; width = o.wide; break; } }
  const m = lettering(text, { size, width, seed }), l = layer();
  l.stroke(lettering(text, { x: o.x - m.w / 2, y: o.y - m.h / 2, size, width: width === Infinity ? width : m.w + 1, seed }).strokes, { color: o.ink, width: size * 0.15, tooth: 0.3, wobble: size * 0.012, taper: 0.2, seed: "words" });
  ctx.drawImage(l.toCanvas(), 0, 0); l.dispose();
}
