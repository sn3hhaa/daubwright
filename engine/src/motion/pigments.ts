import { grab, order } from "./cover.ts";
import { fail } from "./errors.ts";
import { inner } from "./inner.ts";
import { hexToRgb, toLab } from "../colour.ts";
import { clamp } from "./time.ts";
import type { CorePlane, Hex, Layer, Plane, Seed, Sprite, Stage, StageCore, Time } from "../types.ts";

export interface PigmentOptions {
  /** Where colour drains to and returns from. Without it, colour goes in patches all over. */
  readonly from?: readonly [number, number];
  /** Planes in front that keep their colour: words, a hero, a lamp. */
  readonly except?: readonly Plane[];
  /** The stain a colour leaves on the paper, 0 to 1. */
  readonly stain?: number;
  /** How far from the named colours a colour may be and still belong to them. Default 0.6. */
  readonly reach?: number;
  readonly seed?: Seed;
}
export interface Pigments<N extends string> {
  /** How much of each colour is there: 1 painted, 0 bare paper. Colours not named keep what they had. */
  set(amounts: Readonly<Partial<Record<N, number>>>): void;
  readonly amounts: Readonly<Record<N, number>>;
}

const BINS = 40;

/**
 * Takes colours out of a finished, moving picture one at a time and puts them back. Each part of the picture belongs to
 * the named colour nearest to it; lifting that colour uncovers the paper beneath. Colours near no name always stay.
 */
export function pigments<N extends string>(stage: Pick<Stage, "width" | "height" | "canvas" | "plane" | "layer">, colours: Readonly<Record<N, Hex | readonly Hex[]>>, { from, except = [], stain = 0.07, reach = 0.6, seed = "pigments" }: PigmentOptions = {}): Pigments<N> {
  const core = stage as unknown as StageCore, shared = inner(core), names = Object.keys(colours) as N[], count = names.length;
  if (!count) fail("bad-argument", "pigments: name at least one colour");
  const direction = ([l, a, b]: readonly [number, number, number]) => { const c = Math.hypot(a, b), k = 1 / (c + 0.035); return [l * 0.55, a * k, b * k] as const; };
  const keys = names.flatMap((name, i) => (Array.isArray(colours[name]) ? colours[name] as readonly Hex[] : [colours[name] as Hex]).map((hex) => { hexToRgb(hex); return { i, at: direction(toLab(hex) as [number, number, number]) }; }));
  const depth = except.length ? Math.min(...except.map((p) => (p as CorePlane).depth)) - 1e-6 : 9e5;
  const cover = core.plane("pigments " + String(seed), { depth, parallax: 0 }), amounts = Object.fromEntries(names.map((n) => [n, 1])) as Record<N, number>;
  shared.planes.delete(cover);

  // Which colours a paint belongs to: a share for each name, looked up by its red, green and blue.
  const shares = new Float32Array(BINS ** 3 * count), toBin = Uint8Array.from({ length: 256 }, (_, v) => Math.round((v / 255) * (BINS - 1))), hex = (v: number) => Math.round((v / (BINS - 1)) * 255).toString(16).padStart(2, "0");
  for (let r = 0, o = 0; r < BINS; r++) for (let g = 0; g < BINS; g++) for (let b = 0; b < BINS; b++, o += count) {
    const p = direction(toLab(("#" + hex(r) + hex(g) + hex(b)) as Hex) as [number, number, number]), near = new Float64Array(count).fill(Infinity);
    for (const { i, at } of keys) near[i] = Math.min(near[i]!, Math.hypot(p[0] - at[0], p[1] - at[1], p[2] - at[2]));
    const weights = [...near].map((d) => Math.exp(-((d / 0.13) ** 2) / 2)), none = Math.exp(-((reach / 0.13) ** 2) / 2), sum = weights.reduce((s, w) => s + w, none);
    weights.forEach((w, i) => { shares[o + i] = w / sum; });
  }
  const { width, height } = stage.canvas, map = order("bloom", width, height, seed);
  if (from) {
    const k = width / stage.width, far = Math.max(...[0, width].flatMap((x) => [0, height].map((y) => Math.hypot(x - from[0] * k, y - from[1] * k))));
    for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i++) map[i] = clamp((Math.hypot(x - from[0] * k, y - from[1] * k) / far) * 0.82 + map[i]! * 0.3 - 0.06);
  }

  let layer: Layer | null = null, sprite: Sprite | null = null, paper: Uint8ClampedArray | null = null;
  const soft = (v: number) => { const t = clamp(v); return t * t * (3 - 2 * t); };
  shared.passes.add((time: Time) => {
    if (sprite) sprite.visible = false;
    if (names.every((n) => amounts[n] >= 1)) return;
    const curtains = [...shared.curtains].filter((c) => c.visible), hidden = except.filter((p) => p.visible), planes = [...shared.planes].filter((p) => p.visible);
    for (const c of curtains) c.visible = false;
    if (!paper) { for (const p of planes) p.visible = false; core.render(time); paper = grab(core.canvas).data; for (const p of planes) p.visible = true; }
    for (const p of hidden) p.visible = false;
    core.render(time);
    const { data } = grab(core.canvas);
    for (const p of hidden) p.visible = true;
    for (const c of curtains) c.visible = true;
    const lines = names.map((n) => clamp(amounts[n]) * 1.12 - 0.06), keep = new Float32Array(count);
    for (let i = 0, o = 0; o < data.length; i++, o += 4) {
      const s = (toBin[data[o]!]! * BINS * BINS + toBin[data[o + 1]!]! * BINS + toBin[data[o + 2]!]!) * count;
      let gone = 0;
      for (let c = 0; c < count; c++) { const w = shares[s + c]!; if (w < 0.004) continue; keep[c] = soft((lines[c]! - map[i]!) / 0.1 + 0.5); gone += w * (1 - keep[c]!); }
      if (gone <= 0) continue;
      gone *= 1 - stain;
      for (let j = 0; j < 3; j++) data[o + j] = data[o + j]! + (paper[o + j]! - data[o + j]!) * gone;
    }
    if (!layer) { layer = core.layer({ w: stage.width, h: stage.height, seed: "pigments" }); sprite = cover.sprite(layer); }
    layer.clear(); layer.paste({ width, height, data }); sprite!.visible = true;
  });
  return {
    amounts,
    set(next) { for (const [name, v] of Object.entries(next) as [N, number][]) { if (!(name in amounts)) fail("bad-argument", "pigments: no colour \"" + name + "\". Colours: " + names.join(", ")); if (!Number.isFinite(v)) fail("bad-argument", "pigments: " + name + " must be a number from 0 to 1, got " + v); amounts[name] = clamp(v); } },
  };
}
