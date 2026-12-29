// A painted photobooth: one to four pictures in, a strip of four painted ones out, each in a moment of the same painted world.
import { highlights } from "../flipbook/aim.ts";
import { toMp4 } from "../flipbook/film.ts";
import { MM, SIZES, writePdf } from "../flipbook/print.ts";
import { createFinder, createRepainter } from "../repaint/index.ts";
import { hexToRgb } from "../colour.ts";
import { rect } from "../shapes.ts";
import { SPOTS } from "./worlds.ts";
import type { Clip } from "../flipbook/clip.ts";
import type { Finder, RepaintOptions } from "../repaint/index.ts";
import type { Hex, Stage, StageOptions } from "../types.ts";
import type { Spot, World } from "./worlds.ts";

export { SPOTS, worlds } from "./worlds.ts";
export type { Moment, Spot, World, WorldName } from "./worlds.ts";

/** A picture of someone. With drawings of the same moment a little apart, taken from a film, the figure moves by itself. */
export interface Sitting { width: number; height: number; frames: readonly CanvasImageSource[] }
export interface BoothOptions extends Pick<RepaintOptions, "colours" | "detail" | "line"> { title?: string; seed?: string; signal?: AbortSignal; /** Called after each painting. */ onPicture?: (picture: OffscreenCanvas, done: number, of: number) => void }
/** pictures[i][k] is picture i, drawing k of three. */
export interface Strip { world: World; title: string; pictures: OffscreenCanvas[][]; /** The strip in its k-th drawing. */ strips: OffscreenCanvas[] }

/** 2 x 6 inches at 600 dpi. */
export const STRIP = { width: 1200, height: 3600, picture: { width: 1080, height: 780 }, edge: 60, step: 820 } as const;
const PHASES = 3, breath = () => new Promise((r) => setTimeout(r));

/** Where the figure is in a picture: a mask, and its box with the edges of the photo it runs off. */
function find(finder: Finder, image: CanvasImageSource, width: number, height: number) {
  const k = Math.min(1, 900 / Math.max(width, height)), w = Math.max(8, Math.round(width * k)), h = Math.max(8, Math.round(height * k)), c = new OffscreenCanvas(w, h), ctx = c.getContext("2d", { willReadFrequently: true })!; ctx.drawImage(image, 0, 0, w, h);
  const m = finder.find(ctx.getImageData(0, 0, w, h)), n = m.width, cols = new Array<number>(n).fill(0), rows = new Array<number>(n).fill(0); let sum = 0;
  let west = 0, east = 0, north = 0; m.alpha.forEach((v, i) => { if (v > 128) { if (i < n * 3) north++; if (i % n < 3) west++; if (i % n > n - 4) east++; cols[i % n]!++; rows[(i / n) | 0]!++; sum++; } });
  const span = (a: number[]): [number, number] => { const on = a.map((v) => v > n * 0.012), from = on.indexOf(true), to = on.lastIndexOf(true); return from < 0 ? [0, 1] : [from / n, (to + 1) / n]; }, [x0, x1] = span(cols), [y0, y1] = span(rows), clear = sum > n * n * 0.02;
  const mask = new OffscreenCanvas(n, n), px = mask.getContext("2d")!.createImageData(n, n); m.alpha.forEach((v, i) => { px.data[i * 4] = px.data[i * 4 + 1] = px.data[i * 4 + 2] = 255; px.data[i * 4 + 3] = v; }); mask.getContext("2d")!.putImageData(px, 0, 0);
  if (!clear) throw new Error("The booth cannot tell who this picture is of. Use one where a person or a pet stands out from the background, not too blurred and not in a crowd.");
  return { mask, box: { x0, x1, y0, y1 }, cut: { left: west > n * 0.6, right: east > n * 0.6, top: north > n * 0.5, foot: y1 > 0.97 } };
}

export async function makeStrip(createStage: (o: StageOptions) => Promise<Stage>, sittings: readonly Sitting[], world: World, o: BoothOptions = {}): Promise<Strip> {
  if (!sittings.length || sittings.length > 4) throw new RangeError("Give the booth one to four pictures.");
  const { width: W, height: H } = STRIP.picture, finder = createFinder(), seed = o.seed ?? "booth", spots = world.spots ?? SPOTS, title = o.title?.trim() || world.title, tone = hexToRgb(world.light), much = Math.max(0, Math.min(0.4, world.much));
  const stage = await createStage({ width: W, height: H, seed, paper: world.paper }), back = stage.layer({ w: W, h: H, seed: seed + "back" }), front = stage.layer({ w: W, h: H, seed: seed + "front" }), plane = stage.plane("booth", { depth: 1 }), pictures: OffscreenCanvas[][] = [];
  plane.sprite(back);
  const recolour = (r: number, g: number, b: number) => { const l = (r * 0.3 + g * 0.6 + b * 0.1) / 200; return [r + (tone[0]! * 255 * l - r) * much, g + (tone[1]! * 255 * l - g) * much, b + (tone[2]! * 255 * l - b) * much] as const; };
  let figure: ReturnType<typeof plane.sprite> | null = null, over: ReturnType<typeof plane.sprite> | null = null;
  try {
    for (let i = 0; i < 4; i++) {
      const s = sittings[i % sittings.length]!, spot = spots[i % spots.length]!, drawings: OffscreenCanvas[] = [];
      const painter = createRepainter(stage, { width: W, height: H, colours: o.colours, detail: o.detail ?? 0.75, line: o.line ?? "#0d4b8c", seed: seed + i, recolour });
      for (let phase = 0; phase < PHASES; phase++) {
        o.signal?.throwIfAborted();
        const image = s.frames[Math.min(phase, s.frames.length - 1)]!, seen = find(finder, image, s.width, s.height), moment = { w: W, h: H, u: Math.min(W, H), i, phase, seed: seed + i + "-" + phase };
        back.clear(); world.behind({ ...moment, layer: back });
        const at = placing(seen, s, spot, W, H), lay = (src: CanvasImageSource) => { const c = new OffscreenCanvas(W, H), x = c.getContext("2d", { willReadFrequently: true })!; x.translate(at.x, at.y); x.rotate(at.turn); x.scale(at.flip ? -1 : 1, 1); x.imageSmoothingQuality = "high"; x.drawImage(src, -at.w / 2, -at.h / 2, at.w, at.h); return x.getImageData(0, 0, W, H); };
        const px = lay(image), hole = lay(seen.mask), alpha = new Uint8Array(W * H); for (let q = 0; q < alpha.length; q++) alpha[q] = hole.data[q * 4 + 3]!;
        const layer = painter.paint(px, { figure: { width: W, height: H, alpha }, ground: false, fresh: s.frames.length === 1 });
        figure?.remove(); over?.remove(); figure = plane.sprite(layer); front.clear(); world.before({ ...moment, layer: front }); over = plane.sprite(front);
        stage.render(); const c = new OffscreenCanvas(W, H); c.getContext("2d")!.drawImage(stage.canvas, 0, 0, W, H); drawings.push(c); o.onPicture?.(c, i * PHASES + phase + 1, 4 * PHASES); await breath();
      }
      painter.dispose(); figure?.remove(); figure = null; pictures.push(drawings);
    }
  } finally { stage.dispose(); }
  return { world, title, pictures, strips: await mount(createStage, pictures, world, title, seed) };
}
/** A figure cut off by the edge of its photo stays cut off by the edge of the picture, so no one floats without legs. */
function placing({ box, cut }: ReturnType<typeof find>, s: Sitting, spot: Spot, W: number, H: number) {
  const tall = (box.y1 - box.y0) * s.height, wide = (box.x1 - box.x0) * s.width; let k = Math.min((spot.size * H) / tall, (spot.size * 1.15 * W) / wide);
  if (cut.foot) k = Math.max(k, ((1.03 - spot.top) * H) / tall);
  if (cut.top) k = Math.max(k, ((cut.foot ? 1.06 : 0.8) * H) / tall);
  const w = s.width * k, h = s.height * k, bx = (box.x0 + box.x1) / 2 - 0.5, side = spot.flip ? -1 : 1, bw = wide * k;
  let x = spot.x * W, y = spot.top * H + (tall * k) / 2; if (cut.foot) y = Math.max(y, 1.03 * H - (tall * k) / 2);
  if (cut.top) y = Math.min(y, (tall * k) / 2 - 0.03 * H);
  const left = spot.flip ? cut.right : cut.left, right = spot.flip ? cut.left : cut.right; if (left !== right) x = left ? Math.min(x, bw / 2 - 0.02 * W) : Math.max(x, W - bw / 2 + 0.02 * W);
  const turn = (left || right ? 0.3 : 1) * spot.tilt * (Math.PI / 180), by = (box.y0 + box.y1) / 2 - 0.5, dx = -bx * w * side, dy = -by * h;
  return { x: x + dx * Math.cos(turn) - dy * Math.sin(turn), y: y + dx * Math.sin(turn) + dy * Math.cos(turn), w, h, turn, flip: spot.flip };
}

const HAND = "'Bradley Hand', 'Segoe Print', 'Chalkboard SE', 'Comic Neue', 'Comic Sans MS', cursive";
async function mount(createStage: (o: StageOptions) => Promise<Stage>, pictures: OffscreenCanvas[][], world: World, title: string, seed: string): Promise<OffscreenCanvas[]> {
  const { width, height, picture: { width: W, height: H }, edge, step } = STRIP, stage = await createStage({ width, height, seed, paper: world.paper }), out: OffscreenCanvas[] = [];
  try {
    stage.render(); const card = new OffscreenCanvas(width, height); card.getContext("2d")!.drawImage(stage.canvas, 0, 0, width, height);
    for (let phase = 0; phase < PHASES; phase++) {
      const c = new OffscreenCanvas(width, height), x = c.getContext("2d")!; x.drawImage(card, 0, 0);
      for (let i = 0; i < 4; i++) {
        const l = stage.layer({ w: W, h: H, seed: seed + "edge" + i + phase }), o = { color: "#000000" as Hex, opacity: 1, mottle: 0, variation: 0, patches: 0, pooling: 0 }; l.wash(rect(9, 9, W - 18, H - 18), { ...o, wobble: 5, rough: 0.9 }).wash(rect(20, 20, W - 40, H - 40), { ...o, wobble: 2, rough: 0.3, seed: "in" });
        const cut = l.toCanvas(), q = cut.getContext("2d")!; q.globalCompositeOperation = "source-in"; q.drawImage(pictures[i]![phase]!, 0, 0); x.drawImage(cut, edge, edge + i * step); l.dispose();
      }
      let size = 118; do { x.font = `600 ${size}px ${HAND}`; size *= 0.94; } while (x.measureText(title).width > width - 160 && size > 20);
      x.fillStyle = world.ink; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(title, width / 2, (4 * step + edge + height) / 2 - 24); out.push(c);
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
/** Three strips at their true size, 2 x 6 inches, side by side with lines to cut along. */
export async function stripPdf(s: Strip, paper: "a4" | "letter" = "a4"): Promise<Blob> {
  const [pw, ph] = SIZES[paper], w = 144, h = 432, x0 = (pw - 3 * w) / 2, y0 = (ph - h) / 2, jpeg = await s.strips[0]!.convertToBlob({ type: "image/jpeg", quality: 0.94 }); let draw = "";
  for (let i = 0; i < 3; i++) draw += `q ${w} 0 0 ${h} ${(x0 + i * w).toFixed(2)} ${y0.toFixed(2)} cm /L0 Do Q\n`;
  draw += "q 0.5 G 0.35 w [4 3] 0 d "; for (let i = 0; i <= 3; i++) draw += `${(x0 + i * w).toFixed(2)} ${(y0 - 5 * MM).toFixed(2)} m ${(x0 + i * w).toFixed(2)} ${(y0 + h + 5 * MM).toFixed(2)} l `; for (const y of [y0, y0 + h]) draw += `${(x0 - 5 * MM).toFixed(2)} ${y.toFixed(2)} m ${(x0 + 3 * w + 5 * MM).toFixed(2)} ${y.toFixed(2)} l `;
  draw += `S Q\n0.4 g BT /F 8 Tf ${x0.toFixed(2)} ${(y0 - 9 * MM).toFixed(2)} Td (Print at 100%, "Actual size". Each strip is 2 x 6 inches, 51 x 152 mm.) Tj ET\n`;
  return writePdf({ count: 1, width: STRIP.width, height: STRIP.height, get: async () => jpeg }, [{ size: [pw, ph], draw, uses: [0] }], s.title);
}
/** Each picture in turn with a flash between, then the whole strip. Eight seconds, no sound. */
export function stripFilm(s: Strip, { onProgress, signal }: { onProgress?: (share: number) => void; signal?: AbortSignal } = {}): Promise<{ file: Blob; codec: string }> {
  const width = 1080, height = 1350, fps = 24, each = 30, end = 72, W = 1000, H = (W * STRIP.picture.height) / STRIP.picture.width;
  return toMp4({ width, height, fps, frames: 4 * each + end, onProgress, signal, draw(x, f) {
    const phase = Math.floor(f / 4) % PHASES, i = Math.floor(f / each); x.fillStyle = s.world.paper; x.fillRect(0, 0, width, height); x.imageSmoothingQuality = "high";
    if (i < 4) {
      // The picture cut from its strip, so its brushed edge comes along.
      x.drawImage(s.strips[phase]!, 40, STRIP.edge - 20 + i * STRIP.step, 1120, 820, (width - W * 1.037) / 2, (height - H * 1.037) / 2, W * 1.037, (W * 1.037 * 820) / 1120);
      const lit = 1 - (f % each) / 5; if (lit > 0) { x.fillStyle = `rgba(255,255,255,${lit})`; x.fillRect(0, 0, width, height); }
    } else { const t = Math.min(1, (f - 4 * each) / 14), k = 1 - (1 - t) ** 3, h = 1270, w = h / 3; x.save(); x.shadowColor = "rgba(60,45,40,.35)"; x.shadowBlur = 30; x.shadowOffsetY = 10; x.translate(width / 2, 40 + h / 2 - (1 - k) * height); x.rotate((1 - k) * 0.12); x.drawImage(s.strips[phase]!, -w / 2, -h / 2, w, h); x.restore(); }
  } });
}
