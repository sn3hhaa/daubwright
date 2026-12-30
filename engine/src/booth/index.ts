// A painted photobooth: photos in, the same photos painted on a strip out, with whatever the person asked for round them and nothing else.
import { highlights } from "../flipbook/aim.ts";
import { toMp4 } from "../flipbook/film.ts";
import { MM, SIZES, writePdf } from "../flipbook/print.ts";
import { createPeopleFinder } from "../people/index.ts";
import { createFinder, createRepainter } from "../repaint/index.ts";
import { hexToRgb } from "../colour.ts";
import { rect } from "../shapes.ts";
import { arrange, cardOf, dressed, paintCard, paintMounts, paintStickers, patternOf, writeWords } from "./design.ts";
import { heads, smallFaces, smallNotes } from "./closer.ts";
import { paintHeads, paintPhoto } from "./reveal.ts";
import { SPOTS } from "./worlds.ts";
import type { Clip } from "../flipbook/clip.ts";
import type { FoundFace, Mark, PeopleFinder } from "../people/index.ts";
import type { Alpha, Finder, RepaintOptions } from "../repaint/index.ts";
import type { Hex, Layer, Rect, Stage, StageOptions } from "../types.ts";
import type { Design, Placed } from "./design.ts";
import type { Spot } from "./worlds.ts";

export { movePhoto } from "./moving.ts";
export type { Moving, MovingOptions } from "./moving.ts";
export { SPOTS, worlds } from "./worlds.ts";
export { sets, stickers } from "./stickers.ts";
export type { Design, Sticker } from "./design.ts";
export type { Draw, Pattern, Pen, SetName, StickerName } from "./stickers.ts";
export type { Mark } from "../people/index.ts";
export type { Moment, Spot, World, WorldName } from "./worlds.ts";

/** A picture of someone. With drawings of the same moment a little apart, taken from a film, the figure moves by itself. */
export interface Sitting { width: number; height: number; frames: readonly CanvasImageSource[]; /** Faces pointed out by hand, for when one is missed. */ marks?: readonly Mark[] }
export interface BoothOptions extends Pick<RepaintOptions, "colours" | "detail" | "line"> { seed?: string; /** Every picture close to its photo, as photo-clip paints a realistic one. */ realistic?: boolean; /** Paint faces too small for the brush closer to the photo. Default true. */ closer?: boolean; signal?: AbortSignal; /** Called after each painting. */ onPicture?: (picture: OffscreenCanvas, done: number, of: number) => void }
/** pictures[i][k] is picture i, drawing k of three. */
export interface Strip { /** What to tell the person: a face or a figure that could not be found, and what to do. */ notes: string[]; title: string; card: Hex; width: number; height: number; /** Where each picture is on the strip. */ frames: Rect[]; pictures: OffscreenCanvas[][]; /** The strip in its k-th drawing. */ strips: OffscreenCanvas[] }

/** One picture across is 1200 px wide, 2 inches at 600 dpi. In a painted world every picture has the same shape. */
export const STRIP = { width: 1200, most: 8, world: { width: 1080, height: 780 } } as const;
const PHASES = 3, breath = () => new Promise((r) => setTimeout(r));

/** Who is in a picture: a mask, their faces, and the box they fill with the edges of the photo they run off. notes: what the person should know. */
interface Found { mask: OffscreenCanvas; skin: OffscreenCanvas | null; hair: OffscreenCanvas | null; worn: OffscreenCanvas | null; faces: FoundFace[]; box: { x0: number; x1: number; y0: number; y1: number }; cut: { left: boolean; right: boolean; top: boolean; foot: boolean; /** The sides cut across at the height of the faces, not only at the shoulders. */ beside: boolean }; people: boolean }
export function find(tools: { people: PeopleFinder; any: () => Finder }, image: CanvasImageSource, width: number, height: number, marks: readonly Mark[] = [], name: string | null = ""): Found {
  const k = Math.min(1, 1200 / Math.max(width, height)), w = Math.max(8, Math.round(width * k)), h = Math.max(8, Math.round(height * k)), c = new OffscreenCanvas(w, h), ctx = c.getContext("2d", { willReadFrequently: true })!; ctx.imageSmoothingQuality = "high"; ctx.drawImage(image, 0, 0, w, h);
  // People first, whatever else is in the picture. Without any, whatever stands out: a dog, a teapot.
  const px = ctx.getImageData(0, 0, w, h), rough = tools.any().find(px), seen = tools.people.find(px, marks, rough), m: Alpha = seen?.alpha ?? rough, n = m.width, N = m.height, cols = new Array<number>(n).fill(0), rows = new Array<number>(N).fill(0); const chin = seen?.faces.length ? Math.max(...seen.faces.map((f) => f.low)) * N : N; let beside = 0, sum = 0, west = 0, east = 0, north = 0, south = 0;
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < n; x++, i++) if (m.alpha[i]! > 128) { cols[x]!++; rows[y]!++; sum++; if (y < 2) north++; if (y > N - 3) south++; if (x < 2) west++; if (x > n - 3) east++; if (y < chin && (x < 2 || x > n - 3)) beside++; }
  if (name !== null && sum < n * N * (seen ? 0.004 : 0.02)) throw new Error(name + "The booth cannot tell who this picture is of. Mark the face, or use a picture where a person or a pet stands out from the background.");
  const span = (a: number[], across: number): [number, number] => { const on = a.map((v) => v > across * 0.012), from = Math.max(0, on.indexOf(true)), to = on.lastIndexOf(true); return [from / a.length, (to < 0 ? a.length : to + 1) / a.length]; }, [x0, x1] = span(cols, N), [y0, y1] = span(rows, n);
  return { mask: canvasOfMask(m), skin: seen && canvasOfMask(seen.skin), hair: seen && canvasOfMask(seen.hair), worn: seen && canvasOfMask(seen.worn), faces: seen?.faces ?? [], people: !!seen, box: { x0, x1, y0, y1 }, cut: { left: west > N * 0.12, right: east > N * 0.12, top: north > n * 0.1, foot: south > n * 0.06, beside: beside > N * 0.2 } };
}
function canvasOfMask(m: Alpha): OffscreenCanvas { const c = new OffscreenCanvas(m.width, m.height), x = c.getContext("2d")!, px = x.createImageData(m.width, m.height); for (let i = 0; i < m.width * m.height; i++) { px.data[i * 4] = px.data[i * 4 + 1] = px.data[i * 4 + 2] = 255; px.data[i * 4 + 3] = m.alpha[i]!; } x.putImageData(px, 0, 0); return c; }

/** Every photo whole and in its order, on a strip as long as they need. Two across, the photos of a row share a height. */
function layOut(shapes: readonly number[], d: Design): { width: number; height: number; frames: Rect[] } {
  const edge = dressed(d) ? 88 : 60, gap = dressed(d) ? 64 : 40, long = (across: number) => { const width = across === 2 ? 1900 : STRIP.width, frames: Rect[] = []; let y = edge; for (let i = 0; i < shapes.length; i += across) { const row = shapes.slice(i, i + across), free = width - 2 * edge - gap * (row.length - 1), h = Math.min(Math.round(free / row.reduce((s, v) => s + v, 0)), across === 2 && row.length < 2 ? 1000 : Infinity); let x = (width - gap * (row.length - 1) - h * row.reduce((s, v) => s + v, 0)) / 2; for (const v of row) { frames.push({ x: Math.round(x), y, w: Math.round(h * v), h }); x += h * v + gap; } y += h + gap; } return { width, height: Math.round(y - gap + (d.words ? width * 0.2 : edge)), frames }; };
  const one = long(d.across ?? 1); return one.height > 8000 ? long(2) : one;
}

/** What the person asked for decides the strip. With no design it is their photos, painted, on plain paper. */
export async function makeStrip(createStage: (o: StageOptions) => Promise<Stage>, sittings: readonly Sitting[], design: Design = {}, o: BoothOptions = {}): Promise<Strip> {
  const world = design.world, several = sittings.length > 1, count = world ? Math.max(4, sittings.length) : sittings.length; if (!sittings.length || sittings.length > STRIP.most) throw new RangeError(`Give the booth one to ${STRIP.most} pictures.`);
  const people = createPeopleFinder(), any = lazy(createFinder), notes: string[] = [], seed = o.seed ?? "booth", tone = world && hexToRgb(world.light), much = world ? Math.max(0, Math.min(0.4, world.much)) : 0, plan = layOut(Array.from({ length: count }, (_, i) => { const s = sittings[i % sittings.length]!; return world ? STRIP.world.width / STRIP.world.height : s.width / s.height; }), design);
  const recolour = (r: number, g: number, b: number) => { const l = (r * 0.3 + g * 0.6 + b * 0.1) / 200; return [r + (tone![0]! * 255 * l - r) * much, g + (tone![1]! * 255 * l - g) * much, b + (tone![2]! * 255 * l - b) * much] as const; };
  const pictures: OffscreenCanvas[][] = [], placed: Placed[] = [], known = new Map<CanvasImageSource, Found>();
  for (const [i, frame] of plan.frames.entries()) {
    const { w: W, h: H } = frame, s = sittings[i % sittings.length]!, spot = (world?.spots ?? SPOTS)[i % 4]!, drawings: OffscreenCanvas[] = [], stage = await createStage({ width: W, height: H, seed, paper: world?.paper ?? "#fbf6ea" }), plane = stage.plane("booth", { depth: 1 });
    try {
      const back = world && stage.layer({ w: W, h: H, seed: seed + "back" }), front = world && stage.layer({ w: W, h: H, seed: seed + "front" }); type Placing = ReturnType<typeof plane.sprite> | null; let figure: Placing = null, over: Placing = null, near: Placing = null, set: Layer | null = null, still: CanvasImageSource | null = null; if (back) plane.sprite(back);
      const painter = createRepainter(stage, { width: W, height: H, colours: o.colours, detail: o.detail ?? 0.75, line: o.line ?? "own", seed: seed + i, sight: 700, ...(world && { recolour }) });
      // The place behind them is painted once, as closely as they are but calmer, and the people over it in colours of their own.
      const place = world || o.realistic ? null : createRepainter(stage, { width: W, height: H, colours: o.colours, detail: (o.detail ?? 0.75) * 0.8, line: false, seed: seed + i + "place", sight: 700 }), whole: Alpha = { width: 1, height: 1, alpha: new Uint8Array([255]) };
      for (let phase = 0; phase < PHASES; phase++) {
        o.signal?.throwIfAborted();
        const image = s.frames[Math.min(phase, s.frames.length - 1)]!, name = several ? `Picture ${(i % sittings.length) + 1}` : "Your picture"; let seen = known.get(image);
        if (!seen) { seen = find({ people, any }, image, s.width, s.height, s.marks, world ? name + ": " : null); known.set(image, seen); }
        const at = world ? placing(seen, s, spot, W, H, world.floor?.[i % 4] ?? 0.88, world.side ?? 0, several) : { x: W / 2, y: H / 2, w: W, h: H, turn: 0, flip: false }, sheet = (src: CanvasImageSource, z = 1) => { const c = new OffscreenCanvas(Math.round(W * z), Math.round(H * z)), x = c.getContext("2d", { willReadFrequently: true })!; x.scale(c.width / W, c.height / H); x.translate(at.x, at.y); x.rotate(at.turn); x.scale(at.flip ? -1 : 1, 1); x.imageSmoothingQuality = "high"; x.drawImage(src, -at.w / 2, -at.h / 2, at.w, at.h); return c; }, lay = (src: CanvasImageSource) => sheet(src).getContext("2d")!.getImageData(0, 0, W, H);
        if (!phase && i < sittings.length) notes.push(...remarks(seen, name, !!world));
        const px = lay(image), cover = (c: OffscreenCanvas): Alpha => { const d = lay(c).data, alpha = new Uint8Array(W * H); for (let q = 0; q < alpha.length; q++) alpha[q] = d[q * 4 + 3]!; return { width: W, height: H, alpha }; }, mask = cover(seen.mask);
        const move = ([x, y]: readonly [number, number]): readonly [number, number] => { const u = (x - 0.5) * at.w * (at.flip ? -1 : 1), v = (y - 0.5) * at.h, c = Math.cos(at.turn), q = Math.sin(at.turn); return [(at.x + u * c - v * q) / W, (at.y + u * q + v * c) / H]; }, faces = seen.faces.map((f) => { const [x, y] = move([f.x, f.y]); return { x, y, eyes: f.eyes, size: (f.size * at.h) / H, points: f.points && f.points.map(move) }; });
        if (place && (!phase || s.frames.length > 1)) { const all = place.paint(px, { figure: whole, ground: false, fresh: true }); if (!phase) plane.sprite(all); }
        // Small faces, and with realistic the whole picture, are painted as photo-clip paints them: once for each photo, so they hold still.
        const placedFaces = faces.map((f, q) => ({ ...f, turn: (at.flip ? -1 : 1) * seen!.faces[q]!.turn + at.turn, low: f.y + ((seen!.faces[q]!.low - seen!.faces[q]!.y) * at.h) / H })), small = smallFaces(placedFaces, W, H);
        if (!phase && i < sittings.length) notes.push(...smallNotes(seen.faces.filter((_, q) => small.includes(placedFaces[q]!)).sort((a, b) => b.size - a.size), s.height, o.closer !== false, name + ": "));
        if (still !== image) {
          still = image; set = null; const tint = world ? recolour : undefined, list = o.closer === false || !small.length ? [] : heads(sheet(image, Math.max(1, Math.min(3, s.width / at.w))), W, H, small, (c, m) => find({ people, any }, c, c.width, c.height, m, null), tint), how = { detail: o.detail ?? 0.85, seed: seed + i + "close", close: !!o.realistic }, c = new OffscreenCanvas(W, H), x = c.getContext("2d")!;
          if (o.realistic) { const own = new ImageData(new Uint8ClampedArray(px.data), W, H); if (tint) for (let q = 0; q < own.data.length; q += 4) own.data.set(tint(own.data[q]!, own.data[q + 1]!, own.data[q + 2]!), q); x.drawImage(paintPhoto(stage, own, { ...seen, faces: placedFaces, mask: sheet(seen.mask), skin: seen.skin && sheet(seen.skin), hair: seen.hair && sheet(seen.hair), worn: seen.worn && sheet(seen.worn) }, "gouache", { ...how, near: list }).canvas, 0, 0); if (world) { x.globalCompositeOperation = "destination-in"; x.drawImage(sheet(seen.mask), 0, 0); } }
          else for (const coat of paintHeads(stage, W, H, list, "gouache", how)) x.drawImage(coat.canvas, 0, 0);
          if (o.realistic || list.length) { set = stage.layer({ w: W, h: H, seed: seed + i + "near" }); set.paste(x.getImageData(0, 0, W, H)); }
        }
        const layer = o.realistic ? null : painter.paint(px, { figure: mask, ...(seen.skin && { fine: cover(seen.skin), faces }), ...(seen.hair && { hair: cover(seen.hair) }), ground: false, fresh: s.frames.length === 1 }), moment = { w: W, h: H, u: Math.min(W, H), i: i % 4, phase, seed: seed + i + "-" + phase };
        figure?.remove(); over?.remove(); if (world) { back!.clear(); world.behind({ ...moment, layer: back! }); } if (layer) figure = plane.sprite(layer); near?.remove(); near = set && plane.sprite(set); if (world) { front!.clear(); world.before({ ...moment, layer: front! }); over = plane.sprite(front!); }
        stage.render(); const c = new OffscreenCanvas(W, H); c.getContext("2d")!.drawImage(stage.canvas, 0, 0, W, H); drawings.push(c); o.onPicture?.(c, i * PHASES + phase + 1, count * PHASES); await breath();
        if (!phase) placed.push({ ...frame, faces: faces.map((f) => ({ x: frame.x + f.x * W, y: frame.y + f.y * H, r: f.size * H * 0.62 })), person: (x, y) => { const X = Math.round(x - frame.x), Y = Math.round(y - frame.y); return X < 0 || Y < 0 || X >= W || Y >= H ? 0 : mask.alpha[Y * W + X]! / 255; } });
      }
      painter.dispose(); place?.dispose(); pictures.push(drawings);
    } finally { stage.dispose(); }
  }
  return { notes, title: design.words ?? "Photo strip", card: cardOf(design), ...plan, pictures, strips: await mount(createStage, pictures, plan, placed, design, seed, notes) };
}
const lazy = <T>(make: () => T) => { let it: T | null = null; return () => (it ??= make()); };
function remarks(f: Found, name: string, world: boolean): string[] {
  if (!f.people) return [`${name}: no person was found${world ? ", so what stands out most was painted" : ""}. If someone is in it, mark their face.`];
  if (!f.faces.length) return [`${name}: no face was found. If one shows, mark it.`];
  const bare = f.faces.filter((q) => !q.points && q.size > 0.06).length, odd = f.faces.filter((q) => q.points && !q.eyes && q.size > 0.12).length, out = bare ? [`${name}: the eyes and mouth of ${bare === 1 ? "one face" : bare + " faces"} could not be made out. If they show, mark the face.`] : [];
  if (odd) out.push(`${name}: the eyes of ${odd === 1 ? "one face" : odd + " faces"} were hard to place, so they are kept close to the photo. Look at them.`); return out;
}
/**
 * Where the photo goes in the picture. Everyone is shown whole if the photo has them whole, standing above what is in front;
 * whoever the photo cuts off stays cut off by the picture's own edge, so no one floats without legs; and faces are kept in sight.
 */
function placing({ box, cut, faces, people }: Found, s: Sitting, spot: Spot, W: number, H: number, floor: number, side0: number, several: boolean) {
  const tall = (box.y1 - box.y0) * s.height, wide = (box.x1 - box.x0) * s.width, flip = several ? false : spot.flip, roomy = 0.07, both = cut.left && cut.right && cut.beside;
  const fit = Math.min(((floor - roomy) * H) / tall, (0.9 * W) / wide); let k: number;
  if (!cut.foot) k = several || people ? fit * (several ? 1 : Math.min(1, 0.86 + spot.size * 0.12)) : Math.min((spot.size * H) / tall, (0.9 * W) / wide);
  else k = Math.min(several ? Infinity : (Math.max(1.03 - spot.top, spot.size) * H) / tall, Math.max(((1.03 - roomy) * H) / tall, (0.86 * W) / wide));
  if (cut.top && cut.foot) k = Math.max(k, (1.06 * H) / tall); const over = (1.04 - 2 * side0) * W; if (both) k = Math.max(k, over / wide);
  // Faces fill at most two thirds of the way down, and are never pushed out at the top.
  const rim = faces.length ? { top: Math.min(...faces.map((f) => f.points && cut.top && cut.foot ? Math.max(f.y - f.size * 0.75, Math.min(...[105, 334, 159, 386].map((i) => f.points![i]!).filter(([x, y]) => x > 0 && x < 1 && y > 0).map(([, y]) => y - f.size * 0.03))) : f.y - f.size * 0.75)) * s.height, foot: Math.max(...faces.map((f) => Math.max(f.low + f.size * 0.08, Math.min(f.y + f.size * 0.5, f.low + f.size * 0.25)))) * s.height } : null, least = both ? over / wide : 0;
  if (rim) k = Math.max(least, Math.min(k, ((floor - 0.02) * H) / Math.max(1, rim.foot - Math.max(box.y0 * s.height, rim.top))));
  const w = s.width * k, h = s.height * k, bx = (box.x0 + box.x1) / 2 - 0.5, side = flip ? -1 : 1, bw = wide * k, bh = tall * k; let x = several ? 0.5 * W : spot.x * W, y: number;
  if (!cut.foot) y = (cut.top ? -0.02 * H : (floor - 0.005) * H - bh) + bh / 2; else y = Math.max((cut.top ? -0.02 : roomy) * H + bh / 2, 1.03 * H - bh / 2);
  if (cut.foot && cut.top && rim) { const up = (v: number) => y + v * k - (box.y0 * s.height + tall / 2) * k, low = up(rim.foot) - floor * H, high = 0.02 * H - up(rim.top); y -= Math.max(0, low); y += Math.max(0, high + Math.max(0, low)); y = Math.min(bh / 2 - 0.02 * H, Math.max(1.03 * H - bh / 2, y)); }
  const left = flip ? cut.right : cut.left, right = flip ? cut.left : cut.right; if (left !== right) x = left ? bw / 2 - 0.02 * W : W - bw / 2 + 0.02 * W; else if (both) x = W / 2; else x = Math.min(Math.max(x, bw / 2 + 0.03 * W), W - bw / 2 - 0.03 * W);
  if (bw > W * 0.96) x = left && !right ? x : W / 2;
  const turn = (left || right || cut.top ? 0 : several ? 0.25 : 0.7) * spot.tilt * (Math.PI / 180), by = (box.y0 + box.y1) / 2 - 0.5, dx = -bx * w * side, dy = -by * h;
  return { x: x + dx * Math.cos(turn) - dy * Math.sin(turn), y: y + dx * Math.sin(turn) + dy * Math.cos(turn), w, h, turn, flip };
}

async function mount(createStage: (o: StageOptions) => Promise<Stage>, pictures: OffscreenCanvas[][], { width, height, frames }: { width: number; height: number; frames: Rect[] }, placed: readonly Placed[], d: Design, seed: string, notes: string[]): Promise<OffscreenCanvas[]> {
  const stage = await createStage({ width, height, seed, paper: d.world?.paper ?? "#fbf6ea" }), out: OffscreenCanvas[] = [];
  try {
    const paper = stage.layer({ w: width, h: height, seed: seed + "card" }) as Layer; paintCard(paper, d, width, height, frames); if (patternOf(d) !== "plain" || d.card) paintMounts(paper, frames);
    stage.render(); const card = new OffscreenCanvas(width, height), base = card.getContext("2d")!; base.drawImage(stage.canvas, 0, 0, width, height); base.drawImage(paper.toCanvas(), 0, 0); paper.dispose(); writeWords(base, stage, d, { w: width, y: height - width * 0.1 - 8 }, seed + "words");
    const stick = paintStickers(stage, arrange(d, width, height, placed, seed, notes), d, seed), edges = pictures.map((_, i) => { const { w: W, h: H } = frames[i]!, l = stage.layer({ w: W, h: H, seed: seed + "edge" + i }), o = { color: "#000000" as Hex, opacity: 1, mottle: 0, variation: 0, patches: 0, pooling: 0 }; l.wash(rect(9, 9, W - 18, H - 18), { ...o, wobble: 5, rough: 0.9 }).wash(rect(20, 20, W - 40, H - 40), { ...o, wobble: 2, rough: 0.3, seed: "in" }); const c = l.toCanvas(); l.dispose(); return c; });
    for (let phase = 0; phase < PHASES; phase++) {
      const c = new OffscreenCanvas(width, height), x = c.getContext("2d")!; x.drawImage(card, 0, 0);
      frames.forEach((f, i) => { const cut = new OffscreenCanvas(f.w, f.h), q = cut.getContext("2d")!; q.drawImage(edges[i]!, 0, 0); q.globalCompositeOperation = "source-in"; q.drawImage(pictures[i]![phase]!, 0, 0); x.drawImage(cut, f.x, f.y); });
      stick(x, phase); out.push(c);
    }
  } finally { stage.dispose(); }
  return out;
}

export interface Look { at: number; picture: OffscreenCanvas; /** One of the four the booth would choose. */ chosen: boolean }
type Film = Pick<Clip, "width" | "height" | "seconds" | "grab">;
/** Moments of a film to choose from, in order. The booth's own four show someone clearly, whole and sharp, and differ most. */
export async function filmLooks(clip: Film): Promise<Look[]> {
  const w = 192, h = Math.max(32, Math.round((w * clip.height) / clip.width)), finder = createFinder(), count = Math.min(24, Math.max(8, Math.round(clip.seconds * 3))), looks: { at: number; sure: number; sharp: number; thumb: Float32Array; picture: OffscreenCanvas }[] = [];
  for (let i = 0; i < count; i++) {
    const at = ((i + 0.5) / count) * Math.max(0.1, clip.seconds - 0.3), px = await clip.grab(at, w, h), { alpha: m, width: n } = finder.find(px), picture = canvasOf(px); let on = 0, firm = 0, edge = 0, sharp = 0;
    m.forEach((v, q) => { if (v > 30) firm++; if (v <= 128) return; on++; if (q < n || q % n === 0 || q % n === n - 1) edge++; const X = Math.min(w - 2, Math.max(1, ((q % n) * w / n) | 0)), Y = Math.min(h - 2, Math.max(1, (((q / n) | 0) * h * n / m.length) | 0)), p = (Y * w + X) * 4 + 1, d = px.data; sharp += Math.abs(4 * d[p]! - d[p - 4]! - d[p + 4]! - d[p - w * 4]! - d[p + w * 4]!); });
    const share = on / m.length, small = new OffscreenCanvas(16, 16), x = small.getContext("2d", { willReadFrequently: true })!; x.drawImage(picture, 0, 0, 16, 16);
    looks.push({ at, picture, sharp: sharp / Math.max(1, on), sure: share < 0.03 || share > 0.8 ? 0 : (on / Math.max(1, firm)) * Math.max(0.05, 1 - (2 * edge) / n), thumb: Float32Array.from(x.getImageData(0, 0, 16, 16).data, (v) => v / 255) });
  }
  const crisp = Math.max(1e-6, ...looks.map((l) => l.sharp)); for (const l of looks) l.sure *= Math.sqrt(l.sharp / crisp);
  const best = Math.max(...looks.map((l) => l.sure)), good = looks.filter((l) => l.sure >= best * 0.75), chosen = new Set(highlights(good.map((l) => l.thumb), 4).map((i) => good[i]!));
  return looks.map((l) => ({ at: l.at, picture: l.picture, chosen: chosen.has(l) }));
}
/** The sittings at these seconds, each with a little of its movement. */
export async function filmSittings(clip: Film, times: readonly number[]): Promise<Sitting[]> {
  const k = Math.min(1, 1400 / Math.max(clip.width, clip.height)), width = Math.round(clip.width * k), height = Math.round(clip.height * k), out: Sitting[] = [];
  for (const at of times) { const frames: OffscreenCanvas[] = []; for (const later of [0, 0.125, 0.25]) frames.push(canvasOf(await clip.grab(Math.min(at + later, Math.max(0, clip.seconds - 0.05)), width, height))); out.push({ width, height, frames }); }
  return out;
}
function canvasOf(d: ImageData): OffscreenCanvas { const c = new OffscreenCanvas(d.width, d.height); c.getContext("2d")!.putImageData(d, 0, 0); return c; }

export const stripPng = (s: Strip): Promise<Blob> => s.strips[0]!.convertToBlob({ type: "image/png" });
/** As many copies as fit side by side, 2 inches wide for one picture across, with lines to cut along. A strip longer than the paper is made smaller. */
export async function stripPdf(s: Strip, paper: "a4" | "letter" = "a4"): Promise<Blob> {
  const [pw, ph] = SIZES[paper], full = s.width > STRIP.width ? 288 : 144, k = Math.min(1, (ph - 30 * MM) / ((full * s.height) / s.width)), w = full * k, h = (w * s.height) / s.width, n = Math.max(1, Math.min(3, Math.floor((pw - 20 * MM) / w))), x0 = (pw - n * w) / 2, y0 = (ph - h) / 2, jpeg = await s.strips[0]!.convertToBlob({ type: "image/jpeg", quality: 0.94 }), inch = (v: number) => (v / 72).toFixed(1).replace(".0", ""), mm = (v: number) => Math.round(v / MM); let draw = "";
  for (let i = 0; i < n; i++) draw += `q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${(x0 + i * w).toFixed(2)} ${y0.toFixed(2)} cm /L0 Do Q\n`;
  draw += "q 0.5 G 0.35 w [4 3] 0 d "; for (let i = 0; i <= n; i++) draw += `${(x0 + i * w).toFixed(2)} ${(y0 - 5 * MM).toFixed(2)} m ${(x0 + i * w).toFixed(2)} ${(y0 + h + 5 * MM).toFixed(2)} l `; for (const y of [y0, y0 + h]) draw += `${(x0 - 5 * MM).toFixed(2)} ${y.toFixed(2)} m ${(x0 + n * w + 5 * MM).toFixed(2)} ${y.toFixed(2)} l `;
  draw += `S Q\n0.4 g BT /F 8 Tf ${x0.toFixed(2)} ${(y0 - 9 * MM).toFixed(2)} Td (Print at 100%, "Actual size": ${inch(w)} x ${inch(h)} inches, ${mm(w)} x ${mm(h)} mm.) Tj ET\n`;
  return writePdf({ count: 1, width: s.width, height: s.height, get: async () => jpeg }, [{ size: [pw, ph], draw, uses: [0] }], s.title);
}
/** Each picture in turn with a flash between, then the whole strip. Eight seconds for four pictures, no sound. */
export function stripFilm(s: Strip, { onProgress, signal }: { onProgress?: (share: number) => void; signal?: AbortSignal } = {}): Promise<{ file: Blob; codec: string }> {
  const width = 1080, height = 1350, fps = 24, each = 30, end = 72, n = s.frames.length;
  return toMp4({ width, height, fps, frames: n * each + end, onProgress, signal, draw(x, f) {
    const phase = Math.floor(f / 4) % PHASES, i = Math.floor(f / each), strip = s.strips[phase]!; x.fillStyle = s.card; x.fillRect(0, 0, width, height); x.imageSmoothingQuality = "high";
    if (i < n) {
      // The picture cut from its strip, so its brushed edge and its stickers come along.
      const q = s.frames[i]!, m = 34, X = Math.max(0, q.x - m), Y = Math.max(0, q.y - m), w = Math.min(s.width - X, q.w + 2 * m), h = Math.min(s.height - Y, q.h + 2 * m), k = Math.min(width / w, height / h); x.drawImage(strip, X, Y, w, h, (width - w * k) / 2, (height - h * k) / 2, w * k, h * k);
      const lit = 1 - (f % each) / 5; if (lit > 0) { x.fillStyle = `rgba(255,255,255,${lit})`; x.fillRect(0, 0, width, height); }
    } else { const t = Math.min(1, (f - n * each) / 14), k = 1 - (1 - t) ** 3, h = Math.min(1270, (1000 * s.height) / s.width), w = (h * s.width) / s.height; x.save(); x.shadowColor = "rgba(60,45,40,.35)"; x.shadowBlur = 30; x.shadowOffsetY = 10; x.translate(width / 2, height / 2 - (1 - k) * height); x.rotate((1 - k) * 0.12); x.drawImage(strip, -w / 2, -h / 2, w, h); x.restore(); }
  } });
}
