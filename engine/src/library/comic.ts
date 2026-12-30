// Comic pages: panels, balloons and hand-drawn capitals.
import { bad } from "../errors.ts";
import { lerp, makeRng } from "../math.ts";
import { bounds, curve, ellipse, poly, union } from "../shapes.ts";
import type { Hex, Point, Rect, Seed, Shape, Surface } from "../types.ts";

type Pt = [number, number];
export interface Panel extends Shape, Rect {}
export interface PanelOptions extends Rect { rows: ReadonlyArray<{ height: number; cells: readonly number[] }>; gutter?: number; slant?: number }
export type BalloonKind = "speech" | "thought" | "caption";
export interface LetteringOptions { x?: number; y?: number; size?: number; width?: number; align?: "left" | "center" | "right"; leading?: number; spacing?: number; seed?: Seed; loose?: number }
export interface SayOptions { x: number; y: number; to?: readonly [number, number] | null; kind?: BalloonKind; size?: number; width?: number; line?: Hex; fill?: Hex; seed?: Seed; /** A panel to keep the balloon inside. */ within?: Rect }

/**
 * Panel shapes for a page. rows: a list of rows, each { height, cells: [shares of the width] }; heights are shares too.
 * slant leans the gutters inside a row by that many px, alternating. Returns shapes in reading order with x, y, w, h.
 */
export function panels({ x, y, w, h, rows, gutter = 18, slant = 0 }: PanelOptions): Panel[] {
  if (!rows?.length || rows.some((r) => !(r.height > 0) || !r.cells?.length || r.cells.some((c) => !(c > 0)))) bad("panels: rows need a height and cells, all above 0");
  const tall = rows.reduce((s, r) => s + r.height, 0), free = h - gutter * (rows.length - 1), out: Panel[] = [];
  let top = y;
  for (const row of rows) {
    const height = (free * row.height) / tall, total = row.cells.reduce((s, c) => s + c, 0), room = w - gutter * (row.cells.length - 1);
    let left = x;
    row.cells.forEach((cell, i) => {
      const width = (room * cell) / total, a = i ? slant * (i % 2 ? 1 : -1) : 0, b = i < row.cells.length - 1 ? slant * (i % 2 ? -1 : 1) : 0;
      out.push({ ...poly([[left + a, top], [left + width + b, top], [left + width - b, top + height], [left - a, top + height]]), x: left, y: top, w: width, h: height });
      left += width + gutter;
    });
    top += height + gutter;
  }
  return out;
}

/** A speech balloon round a text block, with a tail to the speaker's mouth. kind: "speech", "thought" or "caption". */
export function balloon({ x, y, w, h, to, kind = "speech" }: Rect & { to?: readonly [number, number] | null; kind?: BalloonKind }): { shape: Shape; dots: Shape[] } {
  const cx = x + w / 2, cy = y + h / 2;
  if (kind === "caption") return { shape: poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], { round: 4 }), dots: [] };
  const body = curve(Array.from({ length: 16 }, (_, i): Pt => { const a = (i / 16) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), f = (v: number) => Math.sign(v) * Math.abs(v) ** 0.72; return [cx + (f(c) * w) / 2 * 1.08, cy + (f(s) * h) / 2 * 1.12]; }), { closed: true });
  if (!to) return { shape: body, dots: [] };
  to = [lerp(to[0], cx, 0.24), lerp(to[1], cy, 0.24)] as Pt;      // the tail points at the mouth and stops short of the face
  const a = Math.atan2(to[1] - cy, to[0] - cx), root: Pt = [cx + Math.cos(a) * w * 0.3, cy + Math.sin(a) * h * 0.34];
  if (kind === "thought") return { shape: body, dots: [0.5, 0.72, 0.9].map((t, i) => ellipse(lerp(cx + Math.cos(a) * w * 0.5, to[0], t), lerp(cy + Math.sin(a) * h * 0.5, to[1], t), Math.min(11, Math.hypot(to[0] - cx, to[1] - cy) * 0.09) * (1 - i * 0.27), Math.min(9, Math.hypot(to[0] - cx, to[1] - cy) * 0.075) * (1 - i * 0.27))) };
  const n: Pt = [-Math.sin(a), Math.cos(a)], half = Math.min(w, h) * 0.16, mid: Pt = [lerp(root[0], to[0], 0.6) + n[0] * half * 0.7, lerp(root[1], to[1], 0.6) + n[1] * half * 0.7];
  const tail = curve([[root[0] + n[0] * half, root[1] + n[1] * half, 1], mid, [to[0], to[1], 1], [lerp(root[0], to[0], 0.5), lerp(root[1], to[1], 0.5)], [root[0] - n[0] * half, root[1] - n[1] * half, 1]], { closed: true });
  return { shape: union([body, tail], { smooth: 1.5 }), dots: [] };
}

// Capitals as pen strokes in a box 1 tall. A stroke is a list of x, y pairs; "~" in front means a smooth curve. First number: width.
const GLYPHS: Record<string, [number, ...string[]]> = {
  A: [0.62, "0 1 .31 0 .62 1", ".13 .64 .5 .64"], B: [0.56, "0 0 0 1", "~0 0 .42 .05 .44 .38 0 .47", "~0 .47 .54 .55 .52 .95 0 1"], C: [0.6, "~.58 .16 .3 0 .02 .3 .04 .78 .32 1 .6 .84"],
  D: [0.62, "0 0 0 1", "~0 0 .5 .1 .62 .5 .48 .92 0 1"], E: [0.5, ".5 0 0 0 0 1 .5 1", "0 .48 .4 .48"], F: [0.48, ".48 0 0 0 0 1", "0 .48 .38 .48"], G: [0.64, "~.6 .16 .32 0 .02 .3 .05 .8 .34 1 .62 .86", ".62 .9 .62 .54 .36 .54"],
  H: [0.6, "0 0 0 1", ".6 0 .6 1", "0 .5 .6 .5"], I: [0.12, ".06 0 .06 1"], J: [0.44, "~.42 0 .42 .5 .4 .86 .2 1 0 .82"], K: [0.56, "0 0 0 1", ".54 0 0 .56", ".17 .42 .56 1"], L: [0.46, "0 0 0 1 .46 1"],
  M: [0.76, "0 1 .06 0 .38 .66 .7 0 .76 1"], N: [0.62, "0 1 0 0 .62 1 .62 0"], O: [0.66, "~.33 0 .04 .2 0 .55 .1 .9 .36 1 .62 .8 .66 .4 .56 .1 .33 0"], P: [0.54, "0 1 0 0", "~0 0 .48 .06 .52 .4 0 .54"],
  Q: [0.68, "~.33 0 .04 .2 0 .55 .1 .9 .36 1 .62 .8 .66 .4 .56 .1 .33 0", ".42 .72 .7 1.08"], R: [0.58, "0 1 0 0", "~0 0 .48 .06 .5 .4 0 .52", ".2 .52 .58 1"], S: [0.52, "~.5 .14 .26 0 .03 .2 .14 .42 .4 .54 .5 .78 .28 1 0 .86"],
  T: [0.58, "0 0 .58 0", ".29 0 .29 1"], U: [0.6, "~0 0 .01 .6 .1 .92 .32 1 .54 .9 .6 .6 .6 0"], V: [0.6, "0 0 .3 1 .6 0"], W: [0.84, "0 0 .2 1 .42 .34 .64 1 .84 0"], X: [0.58, "0 0 .58 1", ".58 0 0 1"], Y: [0.56, "0 0 .28 .5 .56 0", ".28 .5 .28 1"], Z: [0.56, "0 0 .56 0 0 1 .56 1"],
  0: [0.54, "~.27 0 .02 .3 .04 .8 .27 1 .5 .75 .52 .25 .27 0"], 1: [0.24, "0 .2 .18 0 .18 1"], 2: [0.5, "~.02 .22 .2 0 .46 .14 .42 .42 .02 1", ".02 1 .5 1"], 3: [0.5, "~.02 .1 .3 0 .46 .2 .2 .46", "~.2 .46 .52 .6 .44 .94 .2 1 0 .88"],
  4: [0.54, ".4 1 .4 0 0 .68 .54 .68"], 5: [0.5, ".46 0 .06 0 .04 .42", "~.04 .42 .4 .4 .5 .7 .3 1 0 .9"], 6: [0.5, "~.42 0 .08 .4 .02 .8 .26 1 .5 .8 .36 .52 .04 .66"], 7: [0.5, "0 0 .5 0 .16 1"], 8: [0.5, "~.25 0 .04 .2 .25 .46 .5 .76 .25 1 0 .76 .25 .46 .46 .2 .25 0"], 9: [0.5, "~.48 .34 .22 .5 .02 .26 .24 0 .48 .2 .44 .7 .16 1"],
  ".": [0.1, ".04 .97 .07 1"], ",": [0.12, ".08 .93 .02 1.14"], "!": [0.12, ".06 0 .06 .68", ".05 .97 .07 1"], "?": [0.46, "~.02 .18 .22 0 .45 .18 .24 .46 .22 .68", ".21 .97 .23 1"], "'": [0.14, ".1 -.04 .03 .32"], '"': [0.32, ".1 -.04 .05 .32", ".28 -.04 .23 .32"],
  $: [0.52, "~.5 .14 .26 0 .03 .2 .14 .42 .4 .54 .5 .78 .28 1 0 .86", ".3 -.16 .22 1.16"], "%": [0.78, "~.18 0 .02 .12 .04 .36 .18 .44 .33 .3 .32 .1 .18 0", ".66 0 .12 1", "~.6 .56 .45 .7 .47 .92 .6 1 .75 .86 .74 .66 .6 .56"],
  "-": [0.34, "0 .55 .34 .53"], ":": [0.1, ".04 .4 .06 .43", ".04 .94 .06 .97"], "&": [0.6, "~.58 1 .1 .3 .24 0 .4 .2 .06 .66 .16 1 .42 .9 .58 .56"], "(": [0.22, "~.2 -.05 .02 .5 .2 1.05"], ")": [0.22, "~.02 -.05 .2 .5 .02 1.05"],
};
/** The characters lettering() can draw, besides space. */
export const letters = Object.keys(GLYPHS).join("");

/**
 * Hand-drawn capitals as strokes. size is the capital height; width wraps lines (measured in px); align "left", "center" or "right".
 * Returns { strokes, w, h, lines }. Lay out first with x: 0, y: 0 to size a balloon, then again in place. "\n" breaks a line.
 */
export function lettering(text: string, { x = 0, y = 0, size = 24, width = Infinity, align = "center", leading = 1.5, spacing = 0.2, seed = "letters", loose = 1 }: LetteringOptions = {}): { strokes: Shape[]; w: number; h: number; lines: number } {
  const clean = String(text).normalize("NFC").replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").replace(/…/g, "...").toUpperCase(), missing = [...new Set(clean.replace(/\s/g, ""))].filter((c) => !GLYPHS[c]);
  if (missing.length) bad("lettering: no hand-drawn form for " + missing.join(" ") + ". It has " + letters + ". Set other scripts as HTML or canvas text with a suitable font.");
  const wide = (word: string) => [...word].reduce((s, c) => s + (GLYPHS[c]![0] + spacing) * size, -spacing * size), gap = 0.62 * size, lines: { line: string[]; used: number }[] = [];
  for (const para of clean.split("\n")) {
    let line: string[] = [], used = 0;
    for (const word of para.split(/\s+/).filter(Boolean)) { const n = wide(word); if (line.length && used + gap + n > width) { lines.push({ line, used }); line = []; used = 0; } used += (line.length ? gap : 0) + n; line.push(word); }
    lines.push({ line, used });
  }
  const w = Math.max(...lines.map((l) => l.used)), rng = makeRng(seed + text), strokes: Shape[] = [];
  lines.forEach(({ line, used }, row) => {
    let px = x + (align === "center" ? (w - used) / 2 : align === "right" ? w - used : 0);
    for (const word of line) { for (const ch of word) {
      const [gw, ...marks] = GLYPHS[ch]!, dy = (rng() - 0.5) * 0.07 * size * loose, lean = (rng() - 0.5) * 0.09 * loose, grow = 1 + (rng() - 0.5) * 0.08 * loose;
      for (const m of marks) {
        const smooth = m[0] === "~", v = m.replace("~", "").split(" ").map(Number), pts: Point[] = [];
        for (let i = 0; i < v.length; i += 2) { const gy = v[i + 1] * grow, p: Pt = [px + (v[i] - (gy - 0.5) * lean) * size, y + row * size * leading + dy + gy * size]; pts.push(smooth ? p : [...p, 1]); }
        strokes.push(curve(pts, { steps: smooth ? 6 : 4 }));
      }
      px += (gw + spacing) * size;
    } px += gap - spacing * size; }
  });
  return { strokes, w, h: size + (lines.length - 1) * size * leading, lines: lines.length };
}

/** Letter a line on a sheet, in its balloon, sized to the words. (x, y) is the balloon's top left; to is the speaker's mouth. Returns its { x, y, w, h }. */
export function say(sheet: Surface, text: string, { x, y, to, within, kind = "speech", size = 20, width = size * 13, line = "#43302c", fill = "#fffaf0", seed = text }: SayOptions): Rect {
  const pad = size * 0.8, m = lettering(text, { size, width: Math.min(width, within ? within.w - size * 4 : Infinity) });
  if (within) { const gap = size * 0.7; x = Math.max(within.x + gap, Math.min(within.x + within.w - gap - m.w - pad * 2, x)); y = Math.max(within.y + gap, Math.min(within.y + within.h - gap - m.h - pad * 1.7, y)); }
  const box = { x, y, w: m.w + pad * 2, h: m.h + pad * 1.7 }, b = balloon({ ...box, to: to ?? null, kind });
  sheet.wash([b.shape, ...b.dots], { color: fill, opacity: 1, patches: 0, pooling: 0.1, mottle: 0.25, seed: seed + ":fill" });
  sheet.contour([b.shape, ...b.dots], { color: line, width: size * 0.14, slip: 1, wobble: 1.2, breaks: 0, seed: seed + ":edge" });
  sheet.stroke(lettering(text, { x: x + pad, y: y + pad * 0.85, size, width: m.w + 1, seed }).strokes, { color: line, width: size * 0.145, tooth: 0.15, wobble: 0.3, taper: 0.2, seed: seed + ":words" });
  return box;
}

export interface PanelPaint { /** Size of the picture in its own coordinates; it is scaled to cover the panel. Default: the panel's own size. */ size?: { w: number; h: number }; border?: Hex | null; borderWidth?: number; seed?: Seed }

/** Paint a picture into a panel, clipped to it, then draw the border by hand. Marks inside keep the page's paper. */
export function paintPanel(page: Surface, panel: Panel, paint: (surface: Surface, size: { w: number; h: number }) => void, { size, border = "#0d4b8c", borderWidth, seed = Math.round(panel.x) + "-" + Math.round(panel.y) }: PanelPaint = {}): void {
  const box = bounds(panel), own = size ?? { w: box.w, h: box.h }, scale = Math.max(box.w / own.w, box.h / own.h), x = box.x + (box.w - own.w * scale) / 2, y = box.y + (box.h - own.h * scale) / 2;
  const within: Shape = { closed: true, pts: panel.pts.map(([px, py]) => [(px - x) / scale, (py - y) / scale] as const) };
  paint(page.view({ x, y, scale, within, seed: "panel" + seed }), own);
  if (border) page.contour({ pts: panel.pts, closed: true }, { color: border, ...(borderWidth ? { width: borderWidth } : {}), overshoot: borderWidth ? borderWidth * 3 : 16, breaks: 0.02, seed: "border" + seed });
}
