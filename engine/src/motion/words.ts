import { fail } from "./errors.ts";
import { inner } from "./inner.ts";
import { place } from "./overlay.ts";
import { lettering } from "../library/comic.ts";
import type { Pixels } from "./warp.ts";
import type { Hex, Layer, Plane, Seed, Shape, Sprite, Stage, StageCore } from "../types.ts";

type Paper = Pick<Stage, "width" | "height" | "scale" | "canvas" | "layer">;
const inside = (stage: Paper) => stage as unknown as StageCore;
export interface TextOptions {
  readonly plane: Plane;
  readonly at: readonly [x: number, y: number];
  /** Px at which lines wrap. New lines in the text are kept. */
  readonly width?: number;
  readonly size?: number;
  /** A CSS font family, instead of hand-drawn capitals. Load web fonts before calling. */
  readonly font?: string;
  readonly weight?: number;
  readonly color?: Hex;
  readonly align?: "left" | "center" | "right";
  readonly leading?: number;
}
export interface SpeechOptions extends TextOptions {
  /** Where the tail points: the speaker's mouth, in the plane's px. */
  readonly tail?: readonly [x: number, y: number];
  readonly fill?: Hex; readonly line?: Hex;
  readonly kind?: "speech" | "thought" | "caption";
  readonly seed?: Seed;
}
export interface ButtonOptions extends SpeechOptions {
  /** Presses this input code in the running world: give an action the code "button:start" and use id "start". */
  readonly id: string;
  readonly onPress?: () => void;
}
export interface Words {
  readonly sprite: Sprite;
  readonly box: { readonly x: number; readonly y: number; readonly w: number; readonly h: number };
  visible: boolean;
  remove(): void;
}

const FONT = "'Trebuchet MS', 'Segoe UI', system-ui, sans-serif";

/** Break text into lines no wider than `width`. A single word that is too long gets a line of its own. */
export function wrapText(text: string, width: number, measure: (line: string) => number): string[] {
  return text.split("\n").flatMap((paragraph) => {
    const lines: string[] = [];
    let line = "";
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const longer = line ? line + " " + word : word;
      if (line && measure(longer) > width) { lines.push(line); line = word; } else line = longer;
    }
    return [...lines, line];
  });
}

interface Written { readonly w: number; readonly h: number; put(layer: Layer, x: number, y: number): void }
/** Words by hand when the pen knows every character, or in a font when one is asked for or a character needs it. */
function write(words: string, options: Omit<TextOptions, "plane" | "at">, scale: number): Written {
  const { width = Infinity, size = 22, color = "#2b2540", align = "center" } = options;
  if (!words.trim()) fail("bad-argument", "text: there is nothing to write");
  if (!(size > 0 && width > 0 && (options.leading ?? 1) > 0)) fail("bad-argument", "text: size, width and leading must be above 0");
  if (options.font || !byHand(words)) return set(words, { ...options, width, size, color, align }, scale);
  const cap = size * 0.74, pen = cap * (0.145 + ((options.weight ?? 600) - 600) * 0.0002), how = { size: cap, width, align, leading: (options.leading ?? 1.3) / 0.74 * 0.92, seed: words }, m = lettering(words, how), pad = cap * 0.2;
  return { w: m.w + pad * 2, h: m.h + pad * 2, put(layer, x, y) { layer.stroke(lettering(words, { ...how, x: x + pad, y: y + pad }).strokes, { color, width: pen, tooth: 0.15, wobble: pen * 0.12, taper: 0.2, seed: "words" }); } };
}
const byHand = (words: string) => { try { lettering(words); return true; } catch { return false; } };

function set(text: string, { width, size, font = FONT, weight = 600, color, align, leading = 1.3 }: Omit<TextOptions, "plane" | "at"> & { width: number; size: number; color: Hex; align: CanvasTextAlign }, scale: number): Written {
  const face = weight + " " + size * scale + "px " + font, probe = new OffscreenCanvas(1, 1).getContext("2d")!;
  probe.font = face;
  const lines = wrapText(text, width * scale, (l) => probe.measureText(l).width), wide = Math.max(...lines.map((l) => probe.measureText(l).width)), pad = Math.ceil(size * scale * 0.25);
  const canvas = new OffscreenCanvas(Math.ceil(wide) + pad * 2, Math.ceil(lines.length * size * leading * scale) + pad * 2), ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.font = face; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = "middle";
  const at = align === "left" ? pad : align === "right" ? canvas.width - pad : canvas.width / 2;
  lines.forEach((l, i) => ctx.fillText(l, at, pad + (i + 0.5) * size * leading * scale));
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return { w: canvas.width / scale, h: canvas.height / scale, put(layer, x, y) { layer.paste(into(pixels, Math.round(layer.width * scale), Math.round(layer.height * scale), Math.round(x * scale), Math.round(y * scale))); } };
}
const into = (small: Pixels, width: number, height: number, dx: number, dy: number): Pixels => {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < small.height; y++) { const ty = y + dy; if (ty >= 0 && ty < height && dx >= 0 && dx + small.width <= width) data.set(small.data.subarray(y * small.width * 4, (y + 1) * small.width * 4), (ty * width + dx) * 4); }
  return { width, height, data };
};

const spoken = (text: string) => { const p = document.createElement("p"); p.textContent = text; Object.assign(p.style, { overflow: "hidden", opacity: "0", whiteSpace: "pre-wrap" }); return p; };
const wordsOf = (sprite: Sprite, box: Words["box"], element: HTMLElement | null): Words => ({ sprite, box, get visible() { return sprite.visible; }, set visible(on) { sprite.visible = on; if (element) element.style.display = on ? "" : "none"; }, remove() { sprite.remove(); element?.remove(); } });

/** Text painted into the picture, so it is in every export, and mirrored as real text for people who cannot see it. */
export function text(stage: Paper, say: string, options: TextOptions): Words {
  const written = write(say, options, stage.scale), { w, h } = written, layer = stage.layer({ w, h, seed: "text/" + say }), [x, y] = options.at, align = options.align ?? "center", ax = align === "left" ? 0 : align === "right" ? w : w / 2;
  written.put(layer, 0, 0);
  const box = { x: x - ax, y: y - h / 2, w, h }, element = typeof document === "undefined" ? null : spoken(say);
  if (element) place(inside(stage), element, box);
  return wordsOf(options.plane.sprite(layer, { x, y, anchor: [ax, h / 2] }), box, element);
}

const oval = (cx: number, cy: number, rx: number, ry: number, square: number, gap?: { at: number; width: number; tip: readonly [number, number] }): Shape => {
  const pts: [number, number][] = [], n = 96, power = 2 / square;
  const on = (a: number): [number, number] => { const c = Math.cos(a), s = Math.sin(a); return [cx + Math.sign(c) * Math.abs(c) ** power * rx, cy + Math.sign(s) * Math.abs(s) ** power * ry]; };
  if (!gap) { for (let i = 0; i < n; i++) pts.push(on((i / n) * Math.PI * 2)); return { pts, closed: true }; }
  const from = gap.at + gap.width, span = Math.PI * 2 - gap.width * 2;
  for (let i = 0; i <= n; i++) pts.push(on(from + (i / n) * span));
  const [ex, ey] = pts.at(-1)!, [sx, sy] = pts[0]!, [tx, ty] = gap.tip, mx = (ex + sx) / 2, my = (ey + sy) / 2, bow = 0.12;
  const curve = (ax: number, ay: number, bx: number, by: number, side: number) => { for (let i = 1; i < 8; i++) { const t = i / 8, k = Math.sin(t * Math.PI) * bow * side; pts.push([ax + (bx - ax) * t - (ty - my) * k, ay + (by - ay) * t + (tx - mx) * k]); } };
  curve(ex, ey, tx, ty, 1); pts.push([tx, ty]); curve(tx, ty, sx, sy, 1);
  return { pts, closed: true };
};

/** A painted balloon, thought or caption with its words. `at` is the middle of the balloon. */
export function speech(stage: Paper, say: string, options: SpeechOptions): Words {
  const { sprite, box } = paintBalloon(stage, say, options), element = typeof document === "undefined" ? null : spoken(say);
  if (element) place(inside(stage), element, box);
  return wordsOf(sprite, box, element);
}

function paintBalloon(stage: Paper, say: string, options: SpeechOptions): Pick<Words, "sprite" | "box"> {
  const { fill = "#fff8ea", line = "#0d4b8c", kind = "speech", tail, seed = say, size = 22 } = options, words = write(say, { width: Math.min(stage.width * 0.32, 300), color: line, ...options, size }, stage.scale);
  const caption = kind === "caption", rx = words.w / 2 + size * (caption ? 0.5 : 1), ry = words.h / 2 + size * (caption ? 0.25 : 0.75), pad = size * 0.9, [x, y] = options.at, tip = tail && !caption ? ([tail[0] - x, tail[1] - y] as const) : null;
  const left = Math.max(rx, tip ? -tip[0] : 0) + pad, right = Math.max(rx, tip?.[0] ?? 0) + pad, up = Math.max(ry, tip ? -tip[1] : 0) + pad, below = Math.max(ry, tip?.[1] ?? 0) + pad, w = Math.ceil(left + right), h = Math.ceil(up + below), cx = left, cy = up;
  const layer = stage.layer({ w, h, seed: "balloon/" + seed }), at = tip ? Math.atan2(tip[1] * rx, tip[0] * ry) : 0, round = caption ? 8 : 2.5;
  const shapes = kind === "thought" && tip ? [oval(cx, cy, rx, ry, 2), ...[0.62, 0.82, 0.97].map((t, i) => { const ex = Math.cos(at) * rx, ey = Math.sin(at) * ry, s = (t - 0.5) * 2; return oval(cx + ex + (tip[0] - ex) * s, cy + ey + (tip[1] - ey) * s, size * (0.5 - i * 0.14), size * (0.4 - i * 0.11), 2); })] : [oval(cx, cy, rx, ry, round, tip ? { at, width: 0.2, tip: [cx + tip[0], cy + tip[1]] } : undefined)];
  layer.wash(shapes, { color: fill, opacity: 1, pooling: 0.12, mottle: 0.3, patches: 0.1, seed: "fill" });
  layer.contour(shapes, { color: line, width: size * 0.15, slip: size * 0.05, wobble: size * 0.07, overshoot: size * 0.4, breaks: 0.03, seed: "line" });
  words.put(layer, cx - words.w / 2, cy - words.h / 2);
  return { sprite: options.plane.sprite(layer, { x, y, anchor: [cx, cy] }), box: { x: x - rx, y: y - ry, w: rx * 2, h: ry * 2 } };
}

/** A painted button with a real one over it: it takes Tab, Enter, Space, touch and a screen reader's name. */
export function button(stage: Paper, label: string, options: ButtonOptions): Words {
  const { sprite, box } = paintBalloon(stage, label, { ...options, tail: undefined, kind: "speech" });
  if (typeof document === "undefined") return wordsOf(sprite, box, null);
  const element = document.createElement("button");
  element.type = "button"; element.setAttribute("aria-label", label);
  Object.assign(element.style, { background: "transparent", border: "0", padding: "0", borderRadius: "40%", cursor: "pointer", pointerEvents: "auto", touchAction: "manipulation" });
  element.addEventListener("click", () => { const c = inner(stage).controls; c?.key("button:" + options.id, true); c?.key("button:" + options.id, false); options.onPress?.(); });
  for (const type of ["keydown", "keyup"] as const) element.addEventListener(type, (e) => { if (e.code === "Enter" || e.code === "Space") e.stopPropagation(); });
  place(inside(stage), element, box);
  return wordsOf(sprite, box, element);
}
