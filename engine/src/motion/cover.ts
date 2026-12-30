import { fail } from "./errors.ts";
import { draw, inner } from "./inner.ts";
import { makeRng as random } from "../math.ts";
import { clamp } from "./time.ts";
import type { Pixels } from "./warp.ts";
import type { Layer, Seed, Shape, Shapes, Stage, Time } from "../types.ts";

/** wipe: broad brush strokes sweep across. bloom: the next scene soaks through like wet paint. */
export type Transition = "cut" | "fade" | "wipe" | "bloom";
/** Any moving shape as the edge between two scenes: the next one shows inside it. Given how far the change is, 0 to 1, in stage px. */
export type Opening = (progress: number) => Shapes;
type Painted = Pick<Stage, "width" | "height" | "scale" | "canvas" | "plane" | "layer" | "render">;

export const soft = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

function noise(seed: Seed, cols: number, rows: number): (u: number, v: number) => number {
  const next = random(seed), grid = Float32Array.from({ length: (cols + 1) * (rows + 1) }, () => next());
  return (u, v) => {
    const x = Math.min(cols - 1e-6, u * cols), y = Math.min(rows - 1e-6, v * rows), i = Math.floor(x), j = Math.floor(y), fx = soft(0, 1, x - i), fy = soft(0, 1, y - j), o = j * (cols + 1) + i;
    return (grid[o]! * (1 - fx) + grid[o + 1]! * fx) * (1 - fy) + (grid[o + cols + 1]! * (1 - fx) + grid[o + cols + 2]! * fx) * fy;
  };
}

/** When each pixel changes hands, from 0 to 1. */
export function order(by: Transition, width: number, height: number, seed: Seed): Float32Array {
  const map = new Float32Array(width * height), n = (key: string, c: number, r: number) => noise(seed + "/" + by + "/" + key, c, r);
  const lanes = 7, reach = n("reach", 1, lanes * 3), bristle = n("bristle", 5, 150), broad = n("broad", 4, 3), blot = n("blot", 13, 9), fine = n("fine", 60, 42), pushX = n("pushX", 22, 15), pushY = n("pushY", 22, 15), hair = n("hair", 140, 98);
  for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i++) {
    const u = x / width, v = y / height;
    if (by === "wipe") map[i] = u * 0.72 + (1 - Math.abs(((v * lanes + u * 0.5) % 1) - 0.5) * 2) * -0.08 + reach(0, v) * 0.16 + bristle(u, v) * 0.17 + 0.05;
    else if (by === "bloom") {
      const f = 0.02, p = clamp(u + (pushX(u, v) - 0.5) * 0.1 + (hair(u, v) - 0.5) * f), q = clamp(v + (pushY(u, v) - 0.5) * 0.14 + (hair(v, u) - 0.5) * f);
      map[i] = broad(p, q) * 0.6 + blot(p, q) * 0.32 + fine(p, q) * 0.08;
    }
  }
  let lo = Infinity, hi = -Infinity;
  for (const v of map) { if (v < lo) lo = v; if (v > hi) hi = v; }
  if (hi > lo) for (let i = 0; i < map.length; i++) map[i] = (map[i]! - lo) / (hi - lo);
  return map;
}

export function grab(canvas: HTMLCanvasElement | OffscreenCanvas): Pixels {
  const { width, height } = canvas, copy = new OffscreenCanvas(width, height).getContext("2d", { willReadFrequently: true })!;
  copy.drawImage(canvas, 0, 0);
  return { width, height, data: copy.getImageData(0, 0, width, height).data };
}

/** 1 inside the shapes, 0 outside, with an edge as uneven as a brush leaves. */
export function opening(shapes: Shapes, width: number, height: number, scale: number, grit: (i: number) => number): Float32Array {
  const list = (Array.isArray(shapes) ? shapes : [shapes]) as readonly Shape[], w = Math.ceil(width / 3), h = Math.ceil(height / 3), small = new OffscreenCanvas(w, h).getContext("2d")!, full = new OffscreenCanvas(width, height).getContext("2d", { willReadFrequently: true })!, k = scale / 3;
  small.beginPath();
  for (const s of list) { s.pts.forEach(([x, y], i) => (i ? small.lineTo(x * k, y * k) : small.moveTo(x * k, y * k))); small.closePath(); }
  small.fill();
  full.imageSmoothingQuality = "high"; full.drawImage(small.canvas, 0, 0, w * 3, h * 3);
  const { data } = full.getImageData(0, 0, width, height), out = new Float32Array(width * height);
  for (let i = 0; i < out.length; i++) { const a = data[i * 4 + 3]! / 255; out[i] = a <= 0 || a >= 1 ? a : soft(0.3, 0.7, a + (grit(i) - 0.5) * 0.7); }
  return out;
}

/** Lays the picture being left over the one arriving. `leave` and `arrive` set the stage up for each. */
export function mixer(stage: Painted, seed: Seed, name: string) {
  const top = stage.plane(name, { depth: 1e6, parallax: 0 }), maps = new Map<Transition, Float32Array>();
  let cover: { layer: Layer; sprite: { visible: boolean } } | null = null, kept: ({ key: string } & Pixels) | null = null, rough: Float32Array | null = null;
  return {
    clear() { kept = null; if (cover) cover.sprite.visible = false; },
    /** The picture being left is painted once per key, or for every frame when `moving`. */
    mix({ key, moving, by, progress, time, leave, arrive }: { key: string; moving: boolean; by: Exclude<Transition, "cut"> | Opening; progress: number; time: Time; leave: () => void; arrive: () => void }) {
      if (cover) cover.sprite.visible = false;
      if (kept?.key !== key || moving) { leave(); draw(stage as never, time); kept = { key, ...grab(stage.canvas) }; }
      arrive();
      const { width, height, data } = kept, masked = new Uint8ClampedArray(data), t = clamp(progress);
      if (typeof by === "function") {
        const grit = (rough ??= order("bloom", width, height, seed + "/edge")), seen = opening(by(t), width, height, stage.scale, (i) => (grit[i]! * 9) % 1);
        for (let i = 0; i < width * height; i++) masked[i * 4 + 3] = 255 * (1 - seen[i]!);
      }
      if (typeof by === "string" && by !== "fade" && !maps.has(by)) maps.set(by, order(by, width, height, seed));
      const map = typeof by === "string" ? maps.get(by) : undefined, edge = by === "wipe" ? 0.02 : 0.05, line = t * (1 + edge * 2) - edge;
      if (typeof by === "string") for (let i = 0; i < width * height; i++) masked[i * 4 + 3] = 255 * (map ? soft(line - edge, line + edge, map[i]!) : 1 - t);
      if (!cover) { const layer = stage.layer({ w: stage.width, h: stage.height, seed: name }); cover = { layer, sprite: top.sprite(layer) }; inner(stage).curtains.add(cover.sprite); }
      cover.layer.clear(); cover.layer.paste({ width, height, data: masked }); cover.sprite.visible = true;
    },
  };
}

/** Where each shot of a film starts, in frames, when shots overlap by their transitions. */
export function schedule<T>(what: string, fps: number, shots: readonly { readonly shot: T; readonly seconds: number; readonly over: number }[]) {
  if (!shots.length) fail("bad-argument", what + ": needs at least one shot");
  let end = 0;
  const plan = shots.map(({ shot, seconds, over: wanted }, i) => {
    const frames = Math.round(seconds * fps), over = i ? Math.round(wanted * fps) : 0, before = i ? Math.round(shots[i - 1]!.seconds * fps) : 0;
    if (!(frames >= 1) || Math.abs(seconds * fps - frames) > 1e-6) fail("bad-argument", what + ": shot " + i + " lasts " + seconds + " s, which is not a whole number of frames at " + fps + " fps");
    if (!(over >= 0) || over >= frames || (i && over >= before)) fail("bad-argument", what + ": the transition into shot " + i + " is as long as a shot beside it");
    const start = end - over; end = start + frames;
    return { shot, frames, over, start };
  });
  plan.forEach((p, i) => { const next = plan[i + 1]; if (next && i && p.over + next.over > p.frames) fail("bad-argument", what + ": the transitions at both ends of shot " + i + " overlap"); });
  return { frames: end, joins: plan.slice(1).map((p) => p.start + Math.floor(p.over / 2)), at(frame: number) { let i = plan.length - 1; while (plan[i]!.start > frame) i--; const here = plan[i]!; return { here, last: i > 0 && frame < here.start + here.over ? plan[i - 1]! : null, progress: (frame - here.start + 1) / (here.over + 1) }; } };
}
