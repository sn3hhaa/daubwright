import { fail } from "./errors.ts";
import { clamp, lerp, wrap } from "./time.ts";
import { inside } from "../shapes.ts";
import type { Layer, Plane, Seed, Shape, Shapes, Sprite, Stage, Surface } from "../types.ts";

/** One picture of an endless zoom, painted for the whole stage. */
export interface ZoomLevel {
  paint(surface: Surface): void;
  /** Where the next picture sits, in this picture's px. Its height follows from the stage's proportions. */
  readonly hole: { readonly x: number; readonly y: number; readonly w: number };
  /** The opening the next picture is seen through; it must hold the whole hole. Paint the next picture past its edges to fill it. Default: the hole. */
  readonly window?: Shape;
  /** Painted after the next picture: a rim, a frame, glass. */
  over?(surface: Surface): void;
}
export interface Zoom {
  /** 0 is the first picture filling the stage; 1 has passed through all of them and is the first again. */
  at(phase: number): void;
  /** How many paintings the whole zoom takes. Each is made when first needed. */
  readonly paintings: number;
  /** Make them all now, so that play never waits for one. */
  ready(): Promise<void>;
}

/** Where a level lies on the stage at a depth: its px times s, moved by x and y. */
interface Lie { readonly level: number; readonly s: number; readonly x: number; readonly y: number }

const HAND: Record<string, Record<string, number>> = { contour: { width: 4.6, wobble: 2.4, slip: 2.2, overshoot: 22 }, stroke: { width: 6, wobble: 1.2 } };
/** Close up, a drawn line grows more slowly than what it surrounds, as if drawn with the same crayon on a larger sheet. */
function thin(surface: Surface, by: number, du: number): Surface {
  if (by === 1) return surface;
  const self: Surface = new Proxy(surface, { get(target, key) {
    const hand = HAND[key as string], value = Reflect.get(target, key) as unknown;
    if (hand) return (shapes: Shapes, o: Record<string, number>) => { const own = { ...o }; for (const k in hand) own[k] = (o[k] ?? hand[k]! * du) * by; (target[key as "stroke"])(shapes, own as never); return self; };
    if (key === "view") return (o: never) => thin(target.view(o), by, du);
    return typeof value === "function" ? (...args: unknown[]) => { const back = value.apply(target, args); return back === target ? self : back; } : value;
  } });
  return self;
}

/**
 * A zoom that never ends and never blurs. The whole nest of pictures is painted again every `ratio` of growth, so brush
 * marks keep their size on screen, and each painting is only ever shown a little larger or smaller than it was made.
 */
export function zoom(stage: Pick<Stage, "width" | "height" | "layer">, levels: readonly ZoomLevel[], { plane, ratio = 1.22, seed = "zoom" }: { plane: Plane; ratio?: number; seed?: Seed }): Zoom {
  const { width: W, height: H } = stage, n = levels.length;
  if (!n) fail("bad-argument", "zoom: needs at least one picture");
  if (!(ratio > 1.02 && ratio <= 2)) fail("bad-argument", "zoom: ratio must be above 1.02 and at most 2, got " + ratio);
  const grow = levels.map(({ hole, window }, i) => {
    const h = (hole.w * H) / W;
    if (!(hole.w > 0 && hole.w <= W / 1.5) || hole.x < 0 || hole.y < 0 || hole.x + hole.w > W || hole.y + h > H) fail("bad-argument", "zoom: the hole in picture " + i + " must lie inside it and be at most two thirds of its width");
    if (window) for (const [x, y] of [[hole.x, hole.y], [hole.x + hole.w, hole.y], [hole.x, hole.y + h], [hole.x + hole.w, hole.y + h]] as const) if (!inside(window, lerp(x, hole.x + hole.w / 2, 0.01), lerp(y, hole.y + h / 2, 0.01))) fail("bad-argument", "zoom: the window of picture " + i + " cuts off a corner of its hole, so the join would show");
    return W / hole.w;
  });
  const starts = [0]; for (const g of grow) starts.push(starts.at(-1)! + Math.log(g));
  const total = starts[n]!, count = Math.max(2, Math.ceil(total / Math.log(ratio))), step = total / count, at = (i: number) => ((i % n) + n) % n;
  // The one point that every deeper picture closes in on, in each picture's own px.
  const centre = levels.map((_, i) => { let x = W / 2, y = H / 2; for (let k = n * 40 - 1; k >= 0; k--) { const j = at(i + k), { hole } = levels[j]!; x = hole.x + x / grow[j]!; y = hole.y + y / grow[j]!; } return [x, y] as const; });
  const look = (depth: number): Lie & { cx: number; cy: number } => {
    const d = wrap(depth, total);
    let i = n - 1; while (starts[i]! > d) i--;
    const s = Math.exp(d - starts[i]!), t = clamp((d - starts[i]!) / Math.log(grow[i]!)), e = t * t * (3 - 2 * t), a = centre[i]!, b = centre[at(i + 1)]!, cx = lerp(a[0], b[0], e), cy = lerp(a[1], b[1], e);
    return { level: i, s, x: cx - a[0] * s, y: cy - a[1] * s, cx, cy };
  };

  let margin = 0;
  const r = Math.exp(step);
  for (let k = 0; k < count; k++) for (let j = 0; j <= 8; j++) { const p = look((k + j / 8) * step), here = look(k * step), next = look((k + 1) * step), g = Math.exp((step * j) / 8), b = g / r;
    for (const [c, a, z, size] of [[p.cx, here.cx, g, W], [p.cy, here.cy, g, H], [p.cx, next.cx, b, W], [p.cy, next.cy, b, H]] as const) margin = Math.max(margin, c / z - a, (size - c) / z - (size - a)); }
  margin = Math.ceil(margin + 2);

  const made = new Array<Layer | undefined>(count);
  const painting = (k: number): Layer => (made[k] ??= paintAt(k));
  const paintAt = (k: number) => {
    const layer = stage.layer({ w: W + margin * 2, h: H + margin * 2, seed: seed + "/step" }), here = look(k * step);
    let lie: Lie = { level: here.level, s: here.s, x: here.x + margin, y: here.y + margin };
    while (lie.x > 0 || lie.y > 0 || lie.x + W * lie.s < layer.width || lie.y + H * lie.s < layer.height) { const up = at(lie.level - 1), { hole } = levels[up]!, s = lie.s * grow[up]!; lie = { level: up, s, x: lie.x - hole.x * s, y: lie.y - hole.y * s }; }
    const nest = (l: Lie, within: Shapes | undefined) => {
      if (W * l.s < 14) return;
      const level = levels[l.level]!, g = grow[l.level]!, s = l.s / g, x = l.x + level.hole.x * l.s, y = l.y + level.hole.y * l.s;
      const view = thin(layer.view({ x: l.x, y: l.y, scale: l.s, seed: "picture" + l.level, ...(within ? { within } : {}) }), Math.max(1, l.s) ** -0.62, Math.min(W, H) / 1000);
      level.paint(view);
      const opening: Shape = level.window ?? { closed: true, pts: [[level.hole.x, level.hole.y], [level.hole.x + level.hole.w, level.hole.y], [level.hole.x + level.hole.w, level.hole.y + H / g], [level.hole.x, level.hole.y + H / g]] };
      nest({ level: at(l.level + 1), s, x, y }, { closed: true, pts: opening.pts.map(([px, py]) => [(px - level.hole.x) * g, (py - level.hole.y) * g] as const) });
      level.over?.(view);
    };
    nest(lie, undefined);
    return layer;
  };
  const sprites: [Sprite, Sprite] = [plane.sprite(painting(0)), plane.sprite(painting(1))];
  const self: Zoom = {
    paintings: count,
    async ready() {
      if ((globalThis as { __daubwrightCapture?: unknown }).__daubwrightCapture) return;
      for (let k = 0; k < count; k++) { painting(k); await new Promise((next) => setTimeout(next)); }
    },
    at(phase) {
      if (!Number.isFinite(phase)) fail("bad-argument", "zoom.at: phase must be a number, got " + phase);
      const f = wrap(phase) * count, k = Math.min(count - 1, Math.floor(f + 1e-9)), t = Math.max(0, f - k), p = look(f * step);
      [k, (k + 1) % count].forEach((i, j) => {
        const then = look(i * step), size = Math.exp((t - j) * step), sprite = sprites[j]!;
        Object.assign(sprite, { layer: painting(i), x: p.cx, y: p.cy, anchor: [then.cx + margin, then.cy + margin], scaleX: size, scaleY: size, opacity: j ? t * t * (3 - 2 * t) : 1, visible: !j || t > 0 });
      });
    },
  };
  self.at(0);
  return self;
}
