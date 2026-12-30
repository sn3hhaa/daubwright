// A photo that turns into its painting: the real picture, lines drawing on, then each coat of paint arriving stroke by stroke from the faces outward. Also the painting alone, as a still.
import { createPeopleFinder } from "../people/index.ts";
import { createFinder, createRepainter } from "../repaint/index.ts";
import { hexToRgb, toLab } from "../colour.ts";
import { bad } from "../errors.ts";
import { TAU, clamp, makeRng, smoothstep } from "../math.ts";
import { PAPERS, accents, drawn, study, traced } from "./drawn.ts";
import { heads, smallFaces, smallNotes } from "./closer.ts";
import { find } from "./index.ts";
import type { Head } from "./closer.ts";
import type { Sitting } from "./index.ts";
import type { Moving, MovingOptions } from "./moving.ts";
import type { Coat, Look, Study } from "./drawn.ts";
import type { Alpha } from "../repaint/index.ts";
import type { Hex, Layer, Stage, StageOptions } from "../types.ts";

const canvas = (w: number, h: number) => { const x = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true })!; x.imageSmoothingQuality = "high"; return x; };
type Found = ReturnType<typeof find>;
export const paperOf = (p: string | undefined, look: Look): Hex => { const v = PAPERS[p ?? (look === "mixed" || look === "pastel" ? "dark" : "light")] ?? (p as Hex); hexToRgb(v); return v; };
export const inkOf = (o: string): Hex => { const v = ({ chalk: "#fbf6ea", pencil: "#3b3633" } as Record<string, Hex>)[o] ?? (o as Hex); hexToRgb(v); return v; };
export interface Art { study: Study; coats: Coat[]; paper: Hex; canvas: OffscreenCanvas; paint(seed: string, draw: (l: Layer) => void): OffscreenCanvas }

const coverOf = (c: OffscreenCanvas | null, w: number, h: number): Alpha | null => { if (!c) return null; const x = canvas(w, h); x.drawImage(c, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data, alpha = new Uint8Array(w * h); for (let i = 0; i < alpha.length; i++) alpha[i] = d[i * 4 + 3]!; return { width: w, height: h, alpha }; };
interface PaintOptions { paper?: string | undefined; detail: number; seed: string; close: boolean }

/** Heads painted close to the photo in the look of the picture, in coats of its size, joined to four at most so a film of them stays light. whole: the study of the picture, which says when each place is painted. */
export function paintHeads(stage: Stage, W: number, H: number, list: readonly Head[], look: Look, o: Omit<PaintOptions, "close">, whole?: Study): Coat[] {
  const sw = whole?.w ?? W, sh = whole?.h ?? H, joined: Coat[] = [];
  for (const [n, p] of list.entries()) {
    const { width: w, height: h } = p.photo, seed = o.seed + "head" + n, { box } = p, art = paintPhoto(stage, p.photo, p.seen, look, { paper: o.paper, detail: o.detail, close: true, part: true, seed, ...(whole && { due: (x, y) => whole.order[clamp(Math.floor(((box.y + (y / h) * box.h) / H) * sh), 0, sh - 1) * sw + clamp(Math.floor(((box.x + (x / w) * box.w) / W) * sw), 0, sw - 1)]! }) }), st = art.study;
    for (const name of ["wash", "strokes", "fine", "lines"] as const) {
      const some = art.coats.filter((c) => c.name === name); if (!some.length) continue; const all = canvas(w, h), when = new Float32Array(st.w * st.h).fill(9); for (const c of some) { all.drawImage(c.canvas, 0, 0); for (let i = 0; i < when.length; i++) when[i] = Math.min(when[i]!, c.when[i]!); } all.globalCompositeOperation = "destination-in"; all.drawImage(p.mask, 0, 0);
      let to = joined.find((c) => c.name === name); if (!to) joined.push((to = { name, canvas: canvas(W, H).canvas, when: new Float32Array(sw * sh).fill(2) })); to.canvas.getContext("2d")!.drawImage(all.canvas, box.x, box.y, box.w, box.h);
      for (let y = Math.floor((box.y / H) * sh); y < Math.min(sh, ((box.y + box.h) / H) * sh); y++) for (let x = Math.floor((box.x / W) * sw); x < Math.min(sw, ((box.x + box.w) / W) * sw); x++) { const X = clamp(Math.floor(((((x + 0.5) / sw) * W - box.x) / box.w) * st.w), 0, st.w - 1), Y = clamp(Math.floor(((((y + 0.5) / sh) * H - box.y) / box.h) * st.h), 0, st.h - 1), i = y * sw + x; to.when[i] = Math.min(to.when[i]!, when[Y * st.w + X]!); }
    }
  }
  return joined;
}

/** The whole photo painted in one look, and its coats one by one. near: heads to paint from closer. */
export function paintPhoto(stage: Stage, photo: ImageData, seen: Found, look: Look, o: PaintOptions & { near?: readonly Head[]; part?: boolean; due?: (x: number, y: number) => number }): Art {
  const { width: W, height: H } = photo, cover = (c: OffscreenCanvas | null) => coverOf(c, W, H);
  const mask = cover(seen.mask)!, skin = cover(seen.skin), hair = cover(seen.hair), s = study(photo, { mask, skin, hair, worn: cover(seen.worn), faces: seen.faces }, o.seed, o.due), paper = paperOf(o.paper, look);
  const paint = (seed: string, draw: (l: Layer) => void) => { const l = stage.layer({ w: W, h: H, seed: o.seed + seed }); try { draw(l); return l.toCanvas(); } finally { l.dispose(); } };
  let coats: Coat[];
  if (look === "oil" && o.close) { const p = createRepainter(stage, { width: W, height: H, sight: 700, seed: o.seed, detail: o.detail, line: "own" }); coats = [{ name: "strokes", canvas: p.paint(photo, { figure: mask, fresh: true, ...(skin && { fine: skin, faces: seen.faces }), ...(hair && { hair }) }).toCanvas(), when: brushed(s, o.seed) }]; p.dispose(); }
  else coats = drawn(s, W, H, paint, { look, paper, detail: o.detail, seed: o.seed, line: "own", close: o.close, part: !!o.part });
  if (o.near?.length) coats.push(...paintHeads(stage, W, H, o.near, look, o, s));
  const all = canvas(W, H); all.drawImage(paint("sheet", (l) => { l.wash({ closed: true, pts: [[-60, -60], [W + 60, -60], [W + 60, H + 60], [-60, H + 60]] }, { color: paper, patches: 0, mottle: 0.35, variation: 0.3, pooling: 0, rough: 0, opacity: 1, seed: "sheet" }); }), 0, 0); const sheet = canvas(W, H); sheet.fillStyle = paper; sheet.fillRect(0, 0, W, H); sheet.drawImage(all.canvas, 0, 0); all.drawImage(sheet.canvas, 0, 0);
  for (const c of coats) all.drawImage(c.canvas, 0, 0);
  return { study: s, coats: [{ name: "wash", canvas: sheet.canvas, when: coats[0]!.when }, ...coats], paper, canvas: all.canvas, paint };
}
/** Broad strokes along the form uncover a painting that was made in one go. */
function brushed(s: Study, seed: string): Float32Array {
  const { w, h, order, picture } = s, r = makeRng(seed + "brushed"), out = new Float32Array(w * h).fill(2), R = Math.min(w, h) * 0.016, at = (x: number, y: number) => clamp(y | 0, 0, h - 1) * w + clamp(x | 0, 0, w - 1);
  for (let i = 0; i < (w * h) / (R * R * 3); i++) { let x = r() * w, y = r() * h; const t = order[at(x, y)]! * 0.93, d = Math.round(R); let dx = Math.cos(-0.6), dy = Math.sin(-0.6); for (let j = 0; j < 40; j++) { const gx = picture.L[at(x + d, y)]! - picture.L[at(x - d, y)]!, gy = picture.L[at(x, y + d)]! - picture.L[at(x, y - d)]!, m = Math.hypot(gx, gy); if (m > 0.02) { let u = -gy / m, v = gx / m; if (u * dx + v * dy < 0) { u = -u; v = -v; } dx = dx * 0.8 + u * 0.2; dy = dy * 0.8 + v * 0.2; } x += dx * R * 0.3; y += dy * R * 0.3; for (let v = -R; v <= R; v++) for (let u = -R; u <= R; u++) if (u * u + v * v < R * R) { const X = (x + u) | 0, Y = (y + v) | 0; if (X >= 0 && Y >= 0 && X < w && Y < h) out[Y * w + X] = Math.min(out[Y * w + X]!, t + (j / 40) * 0.07); } } }
  for (let i = 0; i < out.length; i++) if (out[i]! > 1) out[i] = Math.min(1, order[i]! + 0.04); return out;
}

type Lay = (onto: OffscreenCanvasRenderingContext2D, seconds: number, much: number) => void;
/** Specks of chalk dust adrift in the light. Each lives as long as the clip and is unseen when it starts again, so a loop closes. */
export function floating(stage: Stage, W: number, H: number, seconds: number, seed: string): Lay {
  const u = Math.min(W, H) / 1000, side = 40 * u, r = makeRng(seed + "dust"), motes = [2.4, 3.4, 5, 7.5].map((d, i) => { const l = stage.layer({ w: side, h: side, seed: seed + "mote" + i }); l.dabs([[side / 2, side / 2]], { color: ["#fffaf0", "#fff3d8", "#ffe9bd", "#fff6e4"][i] as Hex, size: d * u, squash: 0.95, tooth: 0.1, seed: "m" + i }); const c = canvas(Math.ceil(side), Math.ceil(side)); c.filter = "blur(" + (0.5 + i * 0.35) * u + "px)"; c.drawImage(l.toCanvas(), 0, 0); l.dispose(); return c.canvas; });
  const specks = Array.from({ length: 110 }, () => ({ mote: motes[Math.min(3, Math.floor(r() ** 1.8 * 4))]!, x: r() * W, y: r() * H, vx: r.range(-9, 12) * u, vy: r.range(-24, -6) * u, sway: r.range(4, 15) * u, turns: Math.max(1, Math.round(seconds * r.range(0.1, 0.3))), at: r(), o: r.range(0.4, 1) }));
  return (onto, sec, much) => { onto.save(); onto.globalCompositeOperation = "lighter"; for (const d of specks) { const p = (sec / seconds + d.at) % 1; onto.globalAlpha = clamp(d.o * much * Math.sin(p * Math.PI) ** 0.7); onto.drawImage(d.mote, d.x + d.vx * (p - 0.5) * seconds + Math.sin(p * d.turns * TAU) * d.sway - side / 2, d.y + d.vy * (p - 0.5) * seconds - side / 2); } onto.restore(); };
}
/** The lights of a picture, spread and warmed, laid back over it. */
export function glowing(of: OffscreenCanvas): (onto: OffscreenCanvasRenderingContext2D, much: number) => void {
  const { width: W, height: H } = of, small = canvas(Math.ceil(W / 8), Math.ceil(H / 8)), bloom = canvas(W, H); small.filter = "blur(" + Math.max(1, Math.min(W, H) / 200) + "px) brightness(0.85) contrast(1.6) saturate(1.1)"; small.drawImage(of, 0, 0, small.canvas.width, small.canvas.height); bloom.drawImage(small.canvas, 0, 0, W, H); bloom.globalCompositeOperation = "multiply"; bloom.fillStyle = "#ffdfae"; bloom.fillRect(0, 0, W, H);
  return (onto, much) => { if (much <= 0) return; onto.save(); onto.globalCompositeOperation = "screen"; onto.globalAlpha = clamp(0.32 * much); onto.drawImage(bloom.canvas, 0, 0, W, H); onto.restore(); };
}

/** When each part of the film happens, as shares of its length. */
const PLAN = { trace: [0.08, 0.36], paper: [0.28, 0.68], wash: [0.28, 0.68], strokes: [0.3, 0.72], fine: [0.31, 0.73], lines: [0.34, 0.73], accents: [0.6, 0.78], glow: [0.8, 0.97] } as const;

/** Without lines to wait for, the paint begins early and takes its time. */
const early = ([a, b]: readonly [number, number]): readonly [number, number] => { const f = (v: number) => (0.07 + (v - 0.28) * 1.66); return [f(a), f(b)]; };

export async function revealPhoto(createStage: (o: StageOptions) => Promise<Stage>, s: Sitting, o: MovingOptions): Promise<Moving> {
  const { seconds = 9, fps = 12, size = 1280, camera = "still", keep = "none", detail = 0.85, seed = "moving", look = "gouache", realistic: close = false, reveal = false, outline, dust = false, glow = false } = o;
  const k = Math.min(1.5, size / Math.max(s.width, s.height)), W = Math.round((s.width * k) / 2) * 2, H = Math.round((s.height * k) / 2) * 2, u = Math.min(W, H) / 1000, frames = reveal ? Math.max(2, Math.round(seconds * fps)) : 1, notes: string[] = [];
  if (o.film || o.blink || o.loop) bad("film, blink and loop are for a photo that moves, not for one that turns into its painting");
  const photo = canvas(W, H); photo.drawImage(s.frames[0]!, 0, 0, W, H); const px = photo.getImageData(0, 0, W, H), tools = { people: createPeopleFinder(), any: () => createFinder() }, seen = find(tools, s.frames[0]!, s.width, s.height, s.marks, null);
  const small = keep === "none" ? smallFaces(seen.faces, W, H) : [], near = o.closer === false ? [] : heads(s.frames[0]!, W, H, small, (c, marks) => find(tools, c, c.width, c.height, marks, null)); notes.push(...smallNotes(small, s.height, o.closer !== false));
  if (keep === "none" && seen.people && !seen.faces.length) notes.push("someone is in the photo, but no face was found. If one shows, mark it with --face");
  const stage = await createStage({ width: W, height: H, seed, paper: paperOf(o.paper, look) }), art = paintPhoto(stage, px, seen, look, { paper: o.paper, detail, seed, close, near }), st = art.study;
  const line = outline ? traced(st, art.paint, inkOf(outline), seed) : null, gold = o.accents ? accents(st, art.paint, o.accents, seed) : null;
  // What is kept as the photo has it lies over the paint, with soft edges.
  let kept: OffscreenCanvas | null = null;
  if (keep !== "none") { const own = canvas(W, H), where = canvas(W, H); if (keep === "photo") where.fillRect(0, 0, W, H); else if (keep === "person") { where.filter = "blur(" + 2 * u + "px)"; where.drawImage(seen.mask, 0, 0, W, H); } else for (const f of seen.faces) { const r = f.size * H * 0.62, g = where.createRadialGradient(0, 0, r * 0.7, 0, 0, r); g.addColorStop(0, "#000"); g.addColorStop(1, "#0000"); where.setTransform(0.86, 0, 0, 1, f.x * W, f.y * H); where.fillStyle = g; where.fillRect(-r, -r, r * 2, r * 2); } own.drawImage(photo.canvas, 0, 0); own.globalCompositeOperation = "destination-in"; own.drawImage(where.canvas, 0, 0); kept = own.canvas; if (keep === "face" && !seen.faces.length) notes.push("no face was found to keep. Mark it with --face"); }
  const air = dust ? floating(stage, W, H, seconds, seed) : null;
  stage.dispose();
  // Everything the coats need to arrive, spread from the study to the film once.
  const wide = (from: Float32Array): Float32Array => { const { w, h } = st, out = new Float32Array(W * H); for (let y = 0, i = 0; y < H; y++) { const Y = clamp(((y + 0.5) / H) * h - 0.5, 0, h - 1), b = Y | 0, d = Math.min(h - 1, b + 1), t = Y - b; for (let x = 0; x < W; x++, i++) { const X = clamp(((x + 0.5) / W) * w - 0.5, 0, w - 1), a = X | 0, c = Math.min(w - 1, a + 1), q = X - a; out[i] = (from[b * w + a]! * (1 - q) + from[b * w + c]! * q) * (1 - t) + (from[d * w + a]! * (1 - q) + from[d * w + c]! * q) * t; } } return out; };
  const film = canvas(W, H), out = canvas(W, H), veil = canvas(W, H), sheets = reveal ? [...(line ? [{ c: line, from: PLAN.trace, soft: 0.012, ink: true }] : []), ...art.coats.map((c, i) => ({ c, from: line ? (i === 0 ? PLAN.paper : PLAN[c.name]) : early(i === 0 ? PLAN.paper : PLAN[c.name]), soft: c.name === "wash" ? 0.22 : 0.04, ink: false })), ...(gold ? [{ c: gold, from: PLAN.accents, soft: 0.03, ink: false }] : [])].map((q) => ({ ...q, data: q.c.canvas.getContext("2d")!.getImageData(0, 0, q.c.canvas.width, q.c.canvas.height), when: wide(q.c.when), done: null as OffscreenCanvas | null })) : [];
  const finished = canvas(W, H); finished.drawImage(art.canvas, 0, 0); if (kept) finished.drawImage(kept, 0, 0); if (line) { finished.globalAlpha = reveal ? 0.42 : 1; finished.drawImage(line.canvas, 0, 0); finished.globalAlpha = 1; } if (gold) finished.drawImage(gold.canvas, 0, 0);
  const shine = glow ? glowing(finished.canvas) : null;
  /** One coat as far as it has come. */
  const part = (q: (typeof sheets)[number], t: number): OffscreenCanvas | null => {
    const go = clamp((t - q.from[0]) / (q.from[1] - q.from[0])); if (go <= 0) return null; if (go >= 1) return q.c.canvas; const d = q.data, id = new ImageData(new Uint8ClampedArray(d.data), W, H), edge = go * (1 + q.soft), a = id.data;
    for (let i = 0, j = 3; i < q.when.length; i++, j += 4) { if (!a[j]) continue; const v = (edge - q.when[i]!) / q.soft; if (v <= 0) a[j] = 0; else if (v < 1) a[j] = a[j]! * v * v * (3 - 2 * v); } veil.putImageData(id, 0, 0); return veil.canvas;
  };
  return { width: W, height: H, frames, fps, notes, draw(i) {
    const t = reveal ? i / Math.max(1, frames - 1) : 1, sec = i / fps; film.globalAlpha = 1; film.globalCompositeOperation = "source-over";
    if (!reveal || t >= (line ? PLAN.accents[1] : 0.82)) film.drawImage(finished.canvas, 0, 0);
    else {
      film.drawImage(photo.canvas, 0, 0);
      // Behind the drawing the photo grows a little quieter, so the lines can be read.
      if (line) { film.globalAlpha = (toLab(inkOf(outline!))[0] > 0.5 ? 0.34 : 0.3) * smoothstep(0.06, 0.3, t); film.fillStyle = toLab(inkOf(outline!))[0] > 0.5 ? "#1c1a20" : "#f5efe4"; film.fillRect(0, 0, W, H); film.globalAlpha = 1; }
      const [first, ...rest] = line ? sheets : [null, ...sheets]; for (const q of rest) { if (!q) continue; if (kept && q.c === gold) film.drawImage(kept, 0, 0); const c = part(q, t); if (c) film.drawImage(c, 0, 0); } if (kept && !gold) film.drawImage(kept, 0, 0);
      if (first) { const c = part(first, t); if (c) { film.globalAlpha = 1 - 0.58 * smoothstep(0.52, 0.76, t); film.drawImage(c, 0, 0); film.globalAlpha = 1; } }
    }
    if (shine) shine(film, reveal ? smoothstep(PLAN.glow[0], PLAN.glow[1], t) * (0.94 + 0.06 * Math.sin(sec * 2.2)) : 1);
    // One slow move, never past the edge of the picture.
    const go = smoothstep(0, 1, t), hand = camera === "hand" ? 1 : 0, z = camera === "still" ? 1 : 1 + (camera === "out" ? 0.06 * (1 - go) : 0.06 * go) + 0.012 * hand, room = ((z - 1) / 2) * 0.85, X = hand * Math.min(room * W, 9 * u) * Math.sin(sec * 0.62), Y = hand * Math.min(room * H, 7 * u) * Math.sin(sec * 0.47 + 0.8);
    out.setTransform(1, 0, 0, 1, 0, 0); out.globalAlpha = 1; out.globalCompositeOperation = "source-over"; out.setTransform(z, 0, 0, z, W / 2 + X, H / 2 + Y); out.drawImage(film.canvas, -W / 2, -H / 2); out.setTransform(1, 0, 0, 1, 0, 0);
    air?.(out, sec, reveal ? smoothstep(0.12, 0.4, t) : 1);
    out.globalAlpha = 1; out.globalCompositeOperation = "source-over"; return out.canvas;
  } };
}
