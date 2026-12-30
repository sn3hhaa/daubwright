// The files a finished flipbook can become.
import { drawBook, flipOn, restingPlace } from "./book.ts";
import { toGif, toMp4 } from "./film.ts";
import { printSheets } from "./print.ts";
import type { Leaves } from "./make.ts";

interface Saving { onProgress?: (share: number) => void; signal?: AbortSignal; /** 2 turns the pages twice as fast as the film ran. Default 1. */ speed?: number }
const GROUND = "#f3dcc4", END = 1.2;
const view = ({ plan, leaves }: Leaves) => ({ count: leaves.length, leaf: (i: number) => leaves[i] ?? null, width: plan.width, height: plan.height, bound: plan.bound, ground: GROUND });
/** Leaves a second at the film's own pace. */
export const pace = (l: Leaves) => Math.min(15, Math.max(3, (l.leaves.length - 2) / l.seconds));
/** Canvas for a book: its long side, both sides even, with room for the leaf in the air. */
export function bookSize({ plan }: Pick<Leaves, "plan">, long: number): [number, number] { const top = plan.bound === "top", w = plan.width / (top ? 0.86 : 0.84), h = plan.height / (top ? 0.84 : 0.86), k = long / Math.max(w, h), even = (v: number) => 2 * Math.round((v * k) / 2); return [even(w), even(h)]; }

/** What a moving picture of the book shows: a bare last page is for binding, so it ends on the last picture instead. */
export const shown = <T extends Pick<Leaves, "leaves" | "times" | "ending">>(l: T): T => (l.ending ? l : { ...l, leaves: l.leaves.slice(0, -1), times: l.times.slice(0, -1) });
/** Leaves turn when their moment comes in the film, after a second on the cover, and the last one is held. */
export function bookFilm(made: Leaves, { speed = 1, ...o }: Saving = {}): Promise<{ file: Blob; codec: string }> {
  const l = shown(made), [width, height] = bookSize(l, 1280), book = view(l), fps = 30, seconds = l.times.at(-1)! / speed + END;
  return toMp4({ width, height, fps, frames: Math.round(seconds * fps), draw: (ctx, i) => drawBook(ctx, book, flipOn((i / fps) * speed, l.times)), ...o });
}
/** The film's whole frame beside the book it became, or above it when the film is wide, at the same moment. */
export function bookPair(made: Leaves, { speed = 1, ...o }: Saving = {}): Promise<{ file: Blob; codec: string }> {
  const l = shown(made), film = l.sources[0]!, wide = film.width > film.height, [bw, bh] = bookSize(l, 1080), book = { ...view(l), ground: null }, pad = new OffscreenCanvas(bw, bh), ink = pad.getContext("2d")!, gap = 28, rest = l.plan.bound === "top" ? { w: bw * 0.86 } : restingPlace(bw, bh, l.plan.width, l.plan.height);
  const fw = wide ? rest.w * 0.8 : (bh * 0.94 * film.width) / film.height, fh = (fw * film.height) / film.width, even = (v: number) => 2 * Math.round(v / 2), width = even(wide ? bw : fw + bw + gap), height = even(wide ? fh + bh + gap : bh), fps = 30, seconds = l.times.at(-1)! / speed + END;
  return toMp4({ width, height, fps, frames: Math.round(seconds * fps), draw(ctx, i) {
    const p = flipOn((i / fps) * speed, l.times); drawBook(ink, book, p); ctx.fillStyle = GROUND; ctx.fillRect(0, 0, width, height);
    ctx.drawImage(l.sources[Math.min(l.sources.length - 1, Math.max(0, Math.round(p) - 1))]!, wide ? (width - fw) / 2 : gap, wide ? gap : (height - fh) / 2, fw, fh); ctx.drawImage(pad, wide ? 0 : fw + gap, wide ? fh + gap : 0);
  }, ...o });
}
/** Two pictures a leaf, lying and turning, up to 130 in all, at the film's timing. */
export function bookGif(made: Leaves, { speed = 1, ...o }: Saving = {}): Promise<Blob> {
  const l = shown(made), [width, height] = bookSize(l, 480), book = view(l), n = book.count, spots: { p: number; at: number }[] = [];
  for (let i = 0; i < n; i++) { spots.push({ p: i, at: l.times[i]! }); if (i < n - 1) spots.push({ p: i + 0.55, at: l.times[i + 1]! - Math.min(0.12, (l.times[i + 1]! - l.times[i]!) / 2) }); }
  const tick = (i: number) => Math.round(((i < spots.length ? spots[i]!.at : l.times.at(-1)! + END) * 100) / speed);
  return toGif({ width, height, frames: spots.length, draw: (ctx, i) => drawBook(ctx, book, spots[i]!.p), ...o }, (i) => Math.max(2, tick(i + 1) - tick(i)));
}
/** Every leaf, eight to a sheet, and a sheet that says how to make it. With oneSheet, the eight moments that tell the story, on a single page. */
export function bookPdf(l: Leaves, { paper = "a4", oneSheet = false, onProgress, signal }: Saving & { paper?: "a4" | "letter"; oneSheet?: boolean } = {}): Promise<Blob> {
  const set = oneSheet ? l.best : l.prints.map((_, i) => i);
  return printSheets({ count: set.length, width: l.plan.art.w, height: l.plan.art.h, bound: l.plan.bound, paper, title: l.title, guide: !oneSheet, picture: async (i) => { signal?.throwIfAborted(); onProgress?.((i + 1) / set.length); return l.prints[set[i]!]!; } });
}
