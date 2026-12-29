// Second pass: everything becomes paint, and the view between the fingers becomes somewhere else.
import { fillLoop, boxBlur, regionOf } from "./matte.ts";
import { apply, chain, still, undo } from "./camera.ts";
import { segment } from "./geometry.ts";
import { mixSkin, paintHand } from "./painted-hands.ts";
import { paintSurroundings } from "./surroundings.ts";
import type { Box, Move } from "./camera.ts";
import type { Opening } from "./geometry.ts";
import type { Matte } from "./matte.ts";
import type { Skin } from "./painted-hands.ts";
import type { Surroundings } from "./surroundings.ts";
import type { World } from "./worlds.ts";
import type { Study } from "./study.ts";
import type { Hex, Layer, Stage } from "../types.ts";
import { createStage } from "../index.ts";

type Pt = [number, number];
export type ShapeName = "vertical" | "square" | "landscape" | "original";
export const shapes: Record<Exclude<ShapeName, "original">, readonly [number, number]> = { vertical: [1080, 1920], square: [1080, 1080], landscape: [1920, 1080] };

export interface FilmOptions {
  world: World;
  /** "painted" (default): hands, scene and sky are paint too. "filmed": they stay as they were filmed. */
  around?: "painted" | "filmed";
  /** New drawings a second. Default 15 when all is painted, 10 inside filmed surroundings, where the hands move at the clip's own rate. */
  drawings?: number;
  /** Longer side of the painting, px. Default 1600. */
  detail?: number;
  seed?: string;
}
/** One run of the frame being open. middle and lean are per frame, picture px: the opening's centre, and how far the world lags behind it. */
interface Visit { from: number; to: number; since: Move[]; middle: Pt[]; at: Pt[]; size: Pt }

const ease = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

/** Bounds of the open part of the frame, in picture px. */
function openBox(m: Matte): { x: number; y: number; w: number; h: number; cx: number; cy: number } {
  const { region: r, hand, inside } = m; let x0 = r.w, x1 = 0, y0 = r.h, y1 = 0, sx = 0, sy = 0, n = 0;
  for (let y = 0; y < r.h; y += 2) for (let x = 0; x < r.w; x += 2) { const i = y * r.w + x; if (inside[i]! * (1 - hand[i]!) < 0.5) continue; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; sx += x; sy += y; n++; }
  return n ? { x: r.x + x0, y: r.y + y0, w: x1 - x0 + 1, h: y1 - y0 + 1, cx: r.x + sx / n, cy: r.y + sy / n } : { x: r.x, y: r.y, w: r.w, h: r.h, cx: r.x + r.w / 2, cy: r.y + r.h / 2 };
}

export interface Film {
  /** Paint frame n onto a canvas already holding frame n of the clip at any size. Call in order. */
  over(ctx: OffscreenCanvasRenderingContext2D, n: number): Promise<void>;
  dispose(): void;
}

export async function makeFilm(study: Study, options: FilmOptions): Promise<Film> {
  const { world, around = "painted", detail = 1600, seed = "frame" } = options, { looks, fps, width, height } = study, whole = around === "painted", hold = Math.max(1, Math.round(fps / (options.drawings ?? (whole ? 15 : 10)))), visits = findVisits(study);
  const sharp = Math.min(3, detail / Math.max(width, height)), W = Math.round(width * sharp), H = Math.round(height * sharp), stage: Stage = await createStage({ width: W, height: H, seed });
  // The world is painted once, large enough for wherever the frame goes.
  const u = Math.max(8, ...visits.map((v) => Math.max(v.size[1], v.size[0] / 1.75))), U = u * sharp, reach: Pt = [1.1, 0.75];
  for (const v of visits) for (let n = v.from; n <= v.to; n++) { const o = openBox(looks[n]!.matte!), [x, y] = v.at[n - v.from]!; reach[0] = Math.max(reach[0], (Math.max(x - o.x, o.x + o.w - x) / u) * 1.12 + 0.1); reach[1] = Math.max(reach[1], (Math.max(y - o.y, o.y + o.h - y) / u) * 1.12 + 0.1); }
  const sheet = (): Layer => stage.layer({ w: Math.ceil(2 * reach[0] * U), h: Math.ceil(2 * reach[1] * U), seed: seed + "world" }), spot = { x: reach[0] * U, y: reach[1] * U, u: U, wide: reach[0], tall: reach[1] };
  let place: OffscreenCanvas | null = null, cast: Layer | null = null, life: { frame: number; art: OffscreenCanvas } | null = null;
  if (visits.length) { const l = sheet(); world.set(l, spot); place = l.toCanvas(); l.dispose(); cast = sheet(); }

  let scene: Surroundings | null = null, skin: Skin | null = null, page: Layer | null = null, held: { frame: number; canvas: OffscreenCanvas } | null = null;
  if (whole) {
    scene = await paintSurroundings(stage, study, sharp, seed);
    const clear = looks.map((l, i) => [i, l.opening?.sure ?? 0] as const).filter(([i, q]) => q > 0.5 && looks[i]!.pair), few = [0.1, 0.3, 0.5, 0.7, 0.9].map((q) => clear[Math.floor(q * clear.length)]?.[0]).filter((i) => i !== undefined), views = [];
    for (const i of few) { const picture = await study.picture(i); for (const hand of looks[i]!.pair!) views.push({ picture, hand }); }
    if (views.length) { skin = mixSkin(views); page = stage.layer({ w: W, h: H, seed: seed + "hands" }); }
  }

  const mask = new OffscreenCanvas(8, 8), mg = mask.getContext("2d")!, shade = new OffscreenCanvas(8, 8), sg = shade.getContext("2d")!, inner = new OffscreenCanvas(8, 8), ig = inner.getContext("2d")!;
  const fit = (c: OffscreenCanvas, w: number, h: number) => { if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } };

  /** The other place, cut to the opening. m says where that is. k: canvas px to a picture px. */
  function inside(ctx: OffscreenCanvasRenderingContext2D, n: number, m: Matte, k: number): void {
    const v = visits.find((q) => n >= q.from && n <= q.to); if (!v || !place || !cast) return;
    if (!life || life.frame > n || n - life.frame >= hold) { cast.clear(); world.cast(cast, spot, (n - visits[0]!.from) / fps); life = { frame: n, art: cast.toCanvas() }; }
    let wet: ReturnType<typeof spreadPaint>; const { region: r } = m, iw = Math.round(r.w * k), ih = Math.round(r.h * k), [x, y] = v.at[n - v.from]!, q = k / sharp;
    wet = spreadPaint(m, looks[n]!.opening!, looks[n]!.bloom.grow, v, v.since[n - v.from]!, world.rim); fit(mask, r.w, r.h); mg.putImageData(wet.paint, 0, 0); fit(inner, iw, ih);
    ig.globalCompositeOperation = "source-over"; ig.imageSmoothingQuality = "high"; ig.clearRect(0, 0, iw, ih);
    for (const a of [place, life.art]) ig.drawImage(a, (x - r.x) * k - spot.x * q, (y - r.y) * k - spot.y * q, a.width * q, a.height * q);
    // Fingers in front let less light onto the paper beside them.
    if (!whole) { fit(shade, r.w, r.h); sg.putImageData(shadow(m, looks[n]!.opening!.size), 0, 0); ig.drawImage(shade, 0, 0, iw, ih); }
    // The colour runs ahead of the picture.
    if (looks[n]!.bloom.grow < 1) { fit(shade, r.w, r.h); sg.putImageData(wet.edge, 0, 0); ig.drawImage(shade, 0, 0, iw, ih); }
    ig.globalCompositeOperation = "destination-in"; ig.drawImage(mask, 0, 0, iw, ih);
    ctx.drawImage(inner, Math.round(r.x * k), Math.round(r.y * k));
  }

  /** One drawing of the whole picture. */
  async function compose(n: number): Promise<OffscreenCanvas> {
    const c = held?.canvas ?? new OffscreenCanvas(W, H), g = c.getContext("2d")!, look = looks[n]!, o = look.opening;
    await scene!.under(g, n, sharp);
    if (look.matte && o && look.bloom.grow > 0) { const region = regionOf(o, width, height); inside(g, n, { region, inside: fillLoop(o.loop, region, 1), hand: new Float32Array(region.w * region.h), clear: 1 }, sharp); }
    if (page && skin && look.hands.length) { page.clear(); look.hands.forEach((h) => paintHand(page!, h, skin!, sharp, Math.hypot(width, height), "hand" + h.slot)); g.drawImage(page.toCanvas(), 0, 0); }
    return c;
  }

  return {
    async over(ctx, n) {
      if (!whole) { const m = looks[n]!.matte; if (m && looks[n]!.bloom.grow > 0) inside(ctx, n, m, ctx.canvas.width / width); return; }
      const d = n - (n % hold); if (held?.frame !== d) held = { canvas: await compose(d), frame: d };
      ctx.drawImage(held.canvas, 0, 0, ctx.canvas.width, ctx.canvas.height);
    },
    dispose() { scene?.dispose(); page?.dispose(); cast?.dispose(); stage.dispose(); },
  };
}

const lattice = (x: number, y: number) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const noise = (x: number, y: number) => { const X = Math.floor(x), Y = Math.floor(y), u = ease(x - X), v = ease(y - Y); return (lattice(X, Y) * (1 - u) + lattice(X + 1, Y) * u) * (1 - v) + (lattice(X, Y + 1) * (1 - u) + lattice(X + 1, Y + 1) * u) * v; };

/**
 * Opening, less the fingers, less what the paint has not reached. It runs in from the fingers' own edges, in lobes that stay put on the scene.
 * edge is the plain wet colour that runs ahead of the picture.
 */
function spreadPaint(m: Matte, o: Opening, grow: number, v: Visit, since: Move, rim: Hex): { paint: ImageData; edge: ImageData } {
  const { region: r, hand, inside } = m, paint = new ImageData(r.w, r.h), edge = new ImageData(r.w, r.h), n = r.w * r.h;
  if (grow >= 1) { for (let i = 0; i < n; i++) paint.data[i * 4 + 3] = Math.round(inside[i]! * (1 - hand[i]!) * 255); return { paint, edge }; }
  const half = o.loop.length / 2, lines = o.loop.flatMap((a, i) => (i % half === half - 1 ? [] : [[a, o.loop[i + 1]!] as const])), away = new Float32Array(n), back = undo(since), s = 1 / Math.max(40, v.size[1]), skin = o.size * 0.1; let deep = 1;
  for (let y = 0, i = 0; y < r.h; y++) for (let x = 0; x < r.w; x++, i++) if (inside[i]! > 0) { let d = Infinity; for (const [a, b] of lines) d = Math.min(d, segment([x + r.x, y + r.y], a, b)); away[i] = Math.max(0, d - skin); if (away[i]! > deep) deep = away[i]!; }
  const c = [1, 3, 5].map((i) => parseInt(rim.slice(i, i + 2), 16));
  for (let y = 0, i = 0; y < r.h; y++) for (let x = 0; x < r.w; x++, i++) {
    const a = inside[i]! * (1 - hand[i]!); if (a <= 0) continue;
    const [X, Y] = apply(back, x + r.x, y + r.y), u = X * s, w = Y * s, bend = noise(u * 2.6 + 31, w * 2.6) - 0.5, lobe = noise(u * 3.4 + bend * 1.6, w * 3.4 - bend * 1.6), fine = noise(u * 11 + bend * 3, w * 11), grit = noise(u * 46, w * 46);
    // Two washes, each with its own edge, then the place itself comes up through the colour. The span is chosen so that nothing shows at 0 and nothing is missing at 1.
    const next = noise(u * 3.1 + 57 + bend, w * 3.1 + 9), way = grow * 1.95 - away[i]! / deep, first = way - 0.5 * lobe - 0.05 * fine, second = way - 0.14 - 0.5 * (0.6 * lobe + 0.4 * next) - 0.06 * fine, drop = ease((noise(u * 9 + 80, w * 9 + bend) - 0.8) / 0.03) * ease((first + 0.2) / 0.06), up = (v: number) => ease((v + 0.012) / 0.024), one = Math.max(up(first), drop), two = up(second), all = ease((second - 0.05) / 0.2);
    const rimmed = Math.max(0, 1 - Math.abs(first - 0.012) / 0.016) * 0.22 + Math.max(0, 1 - Math.abs(second - 0.012) / 0.016) * 0.3;
    paint.data[i * 4 + 3] = Math.round(255 * a * Math.min(1, 0.4 * one + 0.32 * two * one + 0.28 * all + rimmed * 0.5));
    for (let q = 0; q < 3; q++) edge.data[i * 4 + q] = c[q]! * (1 - rimmed * 0.7) + 12 * (grit - 0.5); edge.data[i * 4 + 3] = Math.round(255 * Math.max(rimmed, 1 - ease((second + 0.02) / 0.34)));
  }
  return { paint, edge };
}

function shadow(m: Matte, size: number): ImageData {
  const { region: r } = m, soft = boxBlur(boxBlur(m.hand, r.w, r.h, Math.max(2, Math.round(size * 0.05))), r.w, r.h, Math.max(2, Math.round(size * 0.05))), out = new ImageData(r.w, r.h), down = Math.round(size * 0.03);
  for (let y = 0, i = 0; y < r.h; y++) for (let x = 0; x < r.w; x++, i++) { out.data[i * 4] = 30; out.data[i * 4 + 1] = 28; out.data[i * 4 + 2] = 60; out.data[i * 4 + 3] = soft[Math.max(0, y - down) * r.w + x]! * 110; }
  return out;
}

function findVisits(study: Study): Visit[] {
  const { looks, fps } = study, out: Visit[] = [];
  for (let i = 0; i < looks.length; i++) {
    if (!looks[i]!.matte) continue;
    let j = i; while (j + 1 < looks.length && looks[j + 1]!.matte && looks[j + 1]!.bloom.visit === looks[i]!.bloom.visit) j++;
    const boxes = looks.slice(i, j + 1).map((l) => openBox(l.matte!)), sorted = (k: "w" | "h") => boxes.map((b) => b[k]).sort((a, b) => a - b)[Math.floor(boxes.length * 0.6)]!, since = [still];
    for (let q = i + 1; q <= j; q++) since.push(chain(since.at(-1)!, looks[q]!.move));
    const reach = Math.round(fps * 0.5), size: Pt = [sorted("w"), sorted("h")], middle = boxes.map((_, q): Pt => { let sx = 0, sy = 0, n = 0; for (let e = Math.max(0, q - reach); e <= Math.min(boxes.length - 1, q + reach); e++) { sx += boxes[e]!.x + boxes[e]!.w / 2; sy += boxes[e]!.y + boxes[e]!.h / 2; n++; } return [sx / n, sy / n]; });
    // The world stays partly where it was as the frame moves over it, like a view through a window, but never slips out of sight.
    const lag = (d: number, most: number) => most * Math.tanh((d * 0.45) / most), at = middle.map(([x, y], q): Pt => { const [X, Y] = apply(since[q]!, ...middle[0]!); return [x + lag(X - x, size[1] * 0.3), y + lag(Y - y, size[1] * 0.14)]; });
    out.push({ from: i, to: j, since, middle, at, size });
    i = j;
  }
  return out;
}

/**
 * Which part of each frame to show in a post of the given proportions: still where it can be, following the hands gently where it cannot.
 * A frame of fingers too wide for the shape is never cut: the part shown is then wider than the post, to be mounted on paper.
 */
export function reframe(study: Study, ratio: number): Box[] {
  const { width: W, height: H, looks, fps } = study, span = (k: 0 | 1) => { const all = looks.filter((l) => l.matte).map((l) => { const b = openBox(l.matte!), s = l.opening!.size; return (k ? b.h : b.w) + s * 0.55; }).sort((a, b) => a - b); return all.length ? all[Math.floor(all.length * 0.95)]! : 0; };
  const w = Math.min(W, Math.max(H * ratio, span(0))), h = Math.min(H, Math.max(W / ratio, span(1)));
  const want = looks.map((l) => { if (l.matte) { const b = openBox(l.matte); return [b.x + b.w / 2, b.y + b.h / 2]; } return null; }), known = want.filter((p) => !!p), mean = known.length ? [0, 1].map((k) => known.map((p) => p![k]!).sort((a, b) => a - b)[known.length >> 1]!) : [W / 2, H / 2];
  let last = want.find((p) => !!p) ?? mean; const filled = want.map((p) => (last = p ?? last)), reach = Math.round(fps * 1.2);
  return filled.map((_, i) => {
    let sx = 0, sy = 0, s = 0; for (let j = Math.max(0, i - reach); j <= Math.min(filled.length - 1, i + reach); j++) { const q = Math.exp(-3 * ((j - i) / reach) ** 2); s += q; sx += q * filled[j]![0]!; sy += q * filled[j]![1]!; }
    return { x: Math.max(0, Math.min(W - w, sx / s - w / 2)), y: Math.max(0, Math.min(H - h, sy / s - h / 2)), w, h };
  });
}
