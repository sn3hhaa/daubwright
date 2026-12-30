// From film to painted leaves, or to a painted film.
import { createFinder, createRepainter } from "../repaint/index.ts";
import { areaAt, highlights, moments, read } from "./aim.ts";
import { toMp4 } from "./film.ts";
import { createLeafMaker, planLeaf } from "./leaf.ts";
import type { RepaintOptions } from "../repaint/index.ts";
import type { Aim, Area } from "./aim.ts";
import type { Clip } from "./clip.ts";
import type { Leaf, LeafPlan } from "./leaf.ts";
import type { Stage, StageOptions } from "../types.ts";

/** Something to keep clear besides the faces it finds: centre as shares of the film's frame, size as a share of its height, from a moment of the film on. It is followed until the next cut. */
export interface Keep { x: number; y: number; size: number; at: number; /** Let go of it after this many seconds. Default: at the next cut. */ seconds?: number }
type Source = Pick<Clip, "width" | "height" | "grab">;
interface Shared extends Pick<RepaintOptions, "colours" | "line" | "detail" | "seed" | "light"> { from: number; seconds: number; keep?: readonly Keep[]; signal?: AbortSignal }
export interface MakeOptions extends Shared {
  /** Painted pages, without the cover and the last page. */
  pages: number;
  /** Long side of each painting in px. Default 1016, which prints at 300 dpi. */
  size?: number;
  /** Edge to bind. By default upright films are bound at the top, on upright leaves, and others at the left. */
  bound?: "left" | "top";
  /** On the cover. Default: none. */ title?: string; /** On the last page. Default: none. */ ending?: string; aims?: readonly Aim[];
  /** Numbers of up to eight painted pages for the one sheet, the first of them also for the cover. Default: those that differ most. */ best?: readonly number[];
  onLeaf?: (leaf: OffscreenCanvas, source: ImageData, i: number) => void;
}
export interface Leaves {
  plan: LeafPlan;
  /** Cover, pages, last page. */
  leaves: OffscreenCanvas[]; prints: Blob[];
  /** When each leaf comes to lie on top, in seconds. */
  times: number[]; seconds: number;
  /** The whole frame of the film for each painted page, small. */
  sources: OffscreenCanvas[]; /** Painted pages, by number of leaf, that tell the story in eight. */ best: number[]; title: string; /** Words on the last page, or none. */ ending: string;
}

/** Whole sheets of eight, with cover and last page counted: about ten pages for each second of a short film, 62 for a long one. */
export const fitPages = (seconds: number) => 8 * Math.max(2, Math.min(8, Math.round((seconds * 10 + 2) / 8))) - 2;
const breath = () => new Promise((r) => setTimeout(r));
const due = (keep: readonly Keep[] | undefined, after: number, to: number, pages: (from: number, to: number) => number) => (keep ?? []).filter((k) => k.at > after && k.at <= to).map((k) => ({ ...k, frames: k.seconds === undefined ? undefined : Math.max(1, pages(to, k.at + k.seconds)) }));

/** createStage is the engine's own, passed in so a page holds one copy. */
export async function makeLeaves(createStage: (o: StageOptions) => Promise<Stage>, clip: Source, o: MakeOptions): Promise<Leaves> {
  const plan = planLeaf(o.size, o.bound ?? (clip.width < clip.height * 0.9 ? "top" : "left")), { w, h } = plan.art, ratio = w / h, title = o.title?.trim() ?? "", ending = o.ending?.trim() ?? "", small = 160 / Math.max(clip.width, clip.height), sw = Math.max(24, Math.round(clip.width * small)), sh = Math.max(24, Math.round(clip.height * small));
  const looks: { at: number; picture: ImageData }[] = [], count = Math.max(o.pages, Math.min(300, Math.ceil(o.seconds * 10)));
  for (let i = 0; i < count; i++) { o.signal?.throwIfAborted(); const at = o.from + ((i + 0.5) * o.seconds) / count; looks.push({ at, picture: await clip.grab(at, sw, sh) }); }
  const story = read(looks, ratio), when = moments(story, o.from, o.seconds, o.pages);
  const stage = await createStage({ width: plan.width, height: plan.height, seed: o.seed ?? "flipbook", paper: "#fff3df" }), maker = createLeafMaker(stage, plan), painter = createRepainter(stage, { width: w, height: h, colours: o.colours, line: o.line, detail: o.detail, seed: o.seed, light: o.light });
  const finder = createFinder(), made: Leaf[] = [], sources: OffscreenCanvas[] = [], kept = 720 / Math.max(clip.width, clip.height), kw = Math.round(clip.width * Math.min(1, kept)), kh = Math.round(clip.height * Math.min(1, kept));
  try {
    for (const [i, at] of when.entries()) {
      o.signal?.throwIfAborted();
      const area = areaAt(story, at, ratio, o.aims), source = await clip.grab(at, w, h, area), whole = canvasOf(await clip.grab(at, kw, kh));
      const inside = due(o.keep, i ? when[i - 1]! : -Infinity, at, (a, b) => when.filter((t) => t >= a && t < b).length).map((k) => within(k, area)), leaf = await maker.finish(painter.paint(source, { keep: inside, figure: finder.find(source) }), i);
      made.push(leaf); sources.push(whole); o.onLeaf?.(leaf.page, source, i); await breath();
    }
    const own = (o.best ?? []).filter((n) => Number.isInteger(n) && n >= 1 && n <= made.length).slice(0, 8), best = own.length ? [...own].sort((a, b) => a - b) : highlights(made.map((l) => thumb(l.page))).map((i) => i + 1), all = [await maker.cover(title, made[(own[0] ?? best[Math.floor(best.length / 2)]!) - 1]!.page), ...made, await maker.ending(ending)];
    return { plan, leaves: all.map((l) => l.page), prints: all.map((l) => l.print), times: [0, ...when.map((t, i) => (i ? t - o.from : 0) + 1), o.seconds + 1], sources, best, seconds: o.seconds, title, ending };
  } finally { painter.dispose(); stage.dispose(); }
}
const within = (k: Keep & { frames?: number }, a: Area) => ({ frames: k.frames, x: (k.x - a.x) / a.w, y: (k.y - a.y) / a.h, size: k.size / a.h });
function canvasOf(d: ImageData): OffscreenCanvas { const c = new OffscreenCanvas(d.width, d.height); c.getContext("2d")!.putImageData(d, 0, 0); return c; }
function thumb(c: OffscreenCanvas): Float32Array { const s = new OffscreenCanvas(24, 18), x = s.getContext("2d", { willReadFrequently: true })!; x.imageSmoothingQuality = "high"; x.drawImage(c, 0, 0, 24, 18); return Float32Array.from(x.getImageData(0, 0, 24, 18).data, (v) => v / 255); }

export interface FilmMakeOptions extends Shared {
  /** Paintings a second, each held still until the next: 6, 8 or 12. Default 12. */
  drawings?: number;
  /** Long side in px. Default 1280. */
  size?: number;
  onDrawing?: (painting: OffscreenCanvas, source: ImageData, i: number, of: number) => void;
}
/** The whole film repainted: same framing, same timing, same length to the nearest 24th of a second. Written as it is painted, so length costs time and not memory. */
export async function makeFilm(createStage: (o: StageOptions) => Promise<Stage>, clip: Source, o: FilmMakeOptions): Promise<{ file: Blob; codec: string; drawings: number }> {
  const rate = o.drawings ?? 12, fps = 24, hold = fps / rate; if (!Number.isInteger(hold)) throw new RangeError("makeFilm: drawings must divide 24");
  const k = (o.size ?? 1280) / Math.max(clip.width, clip.height), even = (v: number) => Math.max(2, 2 * Math.round((v * k) / 2)), width = even(clip.width), height = even(clip.height), frames = Math.max(hold, Math.round(o.seconds * fps)), of = Math.ceil(frames / hold);
  const stage = await createStage({ width, height, seed: o.seed ?? "film", paper: "#fff3df" }), plane = stage.plane("film", { depth: 1 }), painter = createRepainter(stage, { width, height, colours: o.colours, line: o.line, detail: o.detail, seed: o.seed, light: o.light });
  const finder = createFinder(); let shown = false, last = -Infinity;
  try {
    const { file, codec } = await toMp4({ width, height, fps, frames, signal: o.signal, async draw(ctx, i) {
      if (i % hold) return;
      const d = i / hold, at = o.from + i / fps + 0.02, source = await clip.grab(at, width, height), layer = painter.paint(source, { keep: due(o.keep, last, at, (a, b) => Math.ceil((b - a) * rate)), figure: finder.find(source) }); last = at;
      if (!shown) { plane.sprite(layer); shown = true; }
      stage.render(); ctx.drawImage(stage.canvas, 0, 0); o.onDrawing?.(ctx.canvas, source, d, of); await breath();
    } });
    return { file, codec, drawings: of };
  } finally { painter.dispose(); stage.dispose(); }
}
