import { colorList, family, hexToRgb, pigmentRamp, tint } from "./colour.ts";
import { DaubwrightError, bad } from "./errors.ts";
import { clamp, makeRng, smoothstep } from "./math.ts";
import { contourPaths, dabShapes, hatchPaths, limbPaths, part, ribbonMesh, scumblePatches, strokePaths, wander, washTouches } from "./marks.ts";
import { oilCoat, oilMesh, oilStrokes } from "./oil.ts";
import { rasterClip, rasterMask } from "./raster.ts";
import { bounds, place } from "./shapes.ts";
import type { Path, Settled } from "./marks.ts";
import type { OilStroke } from "./oil.ts";
import type { ClipList } from "./raster.ts";
import type { Box, Mask, MarkJob, Painter, Target } from "./backend/types.ts";
import type { ContourOptions, DabOptions, HatchOptions, MarkOptions, OilOptions, PlaceOptions, Rect, ScumbleOptions, Shape, Shapes, StrokeOptions, Surface, ViewOptions, WashOptions } from "./types.ts";

/** What every surface of a stage shares: one painter, one paper, one scale. */
export interface Paper { painter: Painter; seed: string; scale: number; /** Design px per thousandth of the short side. */ du: number; unit: number; tooth: number; /** The way the whole picture moves, from the stage options. */ flow?: ((x: number, y: number) => number) | undefined; check(): void }

const PLAIN = pigmentRamp("#ffffff");
const COMMON = ["color", "opacity", "seed", "within", "without"];
const KNOWN = {
  wash: ["variation", "mottle", "patches", "pooling", "blooms", "wobble", "rough", "soft", "dry", "crumble", "angle", "mode", "wet", "flow", "family"],
  scumble: ["count", "size", "angle", "spread", "softness", "dry", "glaze", "crayon", "focus"],
  stroke: ["width", "pressure", "tooth", "smudge", "taper", "wobble", "from", "to"],
  contour: ["width", "vary", "halo", "pressure", "tooth", "taper", "wobble", "slip", "breaks", "overshoot", "passes", "from", "to"],
  hatch: ["width", "spacing", "angle", "pressure", "tooth", "overshoot", "jitter", "bend", "fade", "flow", "scribble", "smudge"],
  dabs: ["size", "squash", "angle", "tooth"],
  oil: ["width", "length", "flow", "cover", "ridge", "load", "dry", "jitter", "vary", "edge", "light", "under", "phase", "travel", "turns"],
} as const;
export type Kind = keyof typeof KNOWN;
/** Options measured in design px, with defaults for a short side of 1000. */
export const SIZES: Record<Kind, Record<string, number>> = {
  wash: { wobble: 2.2, soft: 0 }, stroke: { width: 6, wobble: 1.2 }, contour: { width: 7.4 / 1.4, wobble: 2.4, slip: 2.2, overshoot: 22 }, hatch: { width: 5, overshoot: 4 }, dabs: {}, scumble: {}, oil: { travel: 70, edge: 4 },
};
/** Sizes that may be a number or a [low, high] pair, in design px for a short side of 1000. */
export const SPANS: Partial<Record<Kind, readonly [number, number]>> = { dabs: [10, 20], scumble: [150, 420] };
/** The same for oil, which has two. */
export const OIL = { width: [11, 21], length: [56, 140] } as const;
const listOf = (shapes: Shapes): readonly Shape[] => (Array.isArray(shapes) ? shapes : [shapes]) as readonly Shape[];

export function checkShapes(kind: string, shapes: Shapes): readonly Shape[] {
  const list = listOf(shapes);
  if (!list.length) bad(kind + ": no shape given");
  for (const s of list) {
    if (!s || !Array.isArray(s.pts) || s.pts.length < 2) bad(kind + ": expected a Shape, got " + JSON.stringify(s)?.slice(0, 80));
    for (const p of s.pts) if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) bad(kind + ": a shape has a point that is not a finite number");
  }
  return list;
}
export function checkOptions(kind: Kind, o: MarkOptions): void {
  if (!o || typeof o !== "object") bad(kind + ": options are required");
  const known: readonly string[] = [...COMMON, ...KNOWN[kind]];
  for (const [k, v] of Object.entries(o)) {
    if (!known.includes(k)) throw new DaubwrightError("unknown-option", kind + ': unknown option "' + k + '". Options: ' + known.join(", "));
    if (typeof v === "number" && !Number.isFinite(v) && k !== "seed") bad(kind + ": " + k + " is not a finite number");
    if (v !== undefined && typeof v !== "number" && !["color", "under", "seed", "within", "without", "mode", "flow", "focus", "size", "halo", ...(kind === "oil" ? ["width", "length"] : []), ...(kind === "scumble" ? ["angle"] : [])].includes(k)) bad(kind + ": " + k + " must be a number");
  }
  if (!o.color) bad(kind + ": color is required");
  if (kind === "oil" && typeof o.color === "function") return;
  const colors = colorList(o.color);
  if (!colors.length) bad(kind + ": color is an empty list");
  colors.forEach(hexToRgb);
  if ("halo" in o && o.halo) hexToRgb(o.halo as string);
}
const clipsOf = (o: MarkOptions): ClipList => {
  const out: ClipList = [];
  if (o.within) { if ("all" in o.within) for (const s of o.within.all) out.push({ shapes: checkShapes("within", s), cut: false }); else out.push({ shapes: checkShapes("within", o.within as Shapes), cut: false }); }
  if (o.without) { if ("all" in o.without) bad("without: { all } works with within only"); out.push({ shapes: checkShapes("without", o.without), cut: true }); }
  return out;
};

type Entry = { kind: Kind; shapes: unknown; o: any; seed: string } | { kind: "paste"; data: Uint8ClampedArray };

/** Paint on one target. Marks are remembered, so a lost graphics context can be painted again. */
export class PaintSurface implements Surface {
  protected readonly paperOf: Paper;
  readonly area: Rect;
  get seed(): string { return this.paperOf.seed; }
  target: Target;
  private readonly origin: readonly [number, number];
  private readonly space: string;
  private readonly ground: { ramp: Float32Array } | null;
  private count = 0;
  private marks: Entry[] = [];

  constructor(paper: Paper, area: Rect, space: string, ground: { ramp: Float32Array } | null = null) {
    this.paperOf = paper; this.area = area; this.space = space; this.ground = ground;
    this.origin = [-Math.round(area.x * paper.scale), -Math.round(area.y * paper.scale)];
    this.target = paper.painter.create(Math.max(1, Math.round(area.w * paper.scale)), Math.max(1, Math.round(area.h * paper.scale)));
    if (ground) this.blank();
  }
  private blank(): void { const p = this.paperOf; if (this.ground) p.painter.paper(this.target, { origin: this.origin, unit: p.unit, tooth: p.tooth, ramp: this.ground.ramp }); else p.painter.clear(this.target); }

  clear(): this { this.paperOf.check(); this.marks = []; this.count = 0; this.blank(); return this; }
  /** Paint everything again after the graphics context came back empty. */
  replay(): void { this.blank(); for (const m of this.marks) if (m.kind === "paste") this.paperOf.painter.paste(this.target, m.data); else this.draw(m.kind, m.shapes, m.o, m.seed); }
  paste(source: { width: number; height: number; data: Uint8ClampedArray }): this {
    this.paperOf.check();
    if (source.width !== this.target.w || source.height !== this.target.h) bad("paste: pixels are " + source.width + " x " + source.height + ", this surface is " + this.target.w + " x " + this.target.h);
    const data = new Uint8ClampedArray(source.data);
    this.marks.push({ kind: "paste", data });
    this.paperOf.painter.paste(this.target, data);
    return this;
  }
  view(options: ViewOptions): Surface { return new View(this, options, this.paperOf.du); }

  wash(shapes: Shapes, o: WashOptions): this { return this.mark("wash", shapes, o); }
  scumble(shapes: Shapes, o: ScumbleOptions): this { return this.mark("scumble", shapes, o); }
  stroke(shapes: Shapes, o: StrokeOptions): this { return this.mark("stroke", shapes, o); }
  contour(shapes: Shapes, o: ContourOptions): this { return this.mark("contour", shapes, o); }
  hatch(shapes: Shapes, o: HatchOptions): this { return this.mark("hatch", shapes, o); }
  dabs(points: ReadonlyArray<readonly [number, number]>, o: DabOptions): this { return this.mark("dabs", points, o); }

  oil(shapes: Shapes, o: OilOptions): this { return this.mark("oil", shapes, o); }

  private mark(kind: Kind, shapes: unknown, given: MarkOptions | OilOptions): this {
    this.paperOf.check();
    checkOptions(kind, given as MarkOptions);
    if (kind !== "dabs") checkShapes(kind, shapes as Shapes);
    else if (!Array.isArray(shapes) || shapes.some((p) => !Number.isFinite(p?.[0]) || !Number.isFinite(p?.[1]))) bad("dabs: expected a list of [x, y] points");
    const du = this.paperOf.du, o: any = { ...given };
    for (const k in SIZES[kind]) o[k] ??= SIZES[kind][k]! * du;
    if (this.paperOf.flow && o.angle === undefined && !o.flow) { if (kind === "wash" || kind === "hatch" || kind === "oil") o.flow = this.paperOf.flow; else if (kind === "scumble") o.angle = this.paperOf.flow; }
    if (kind === "hatch" || kind === "stroke") o.smudge ??= 0.25 * smoothstep(14, 40, o.width / du);
    if (kind === "hatch") { o.spacing ??= o.width * (1.3 - 0.35 * smoothstep(7, 18, o.width / du)); if (!(o.spacing > 0)) bad("hatch: spacing must be above 0"); }
    if (kind === "oil") for (const k of ["width", "length"] as const) { o[k] ??= OIL[k].map((v) => v * du); if ((typeof o[k] === "number" ? [o[k]] : o[k]).some((v: number) => !(v > 0))) bad("oil: " + k + " must be above 0"); }
    const span = SPANS[kind];
    if (span) o.size ??= [span[0] * du, span[1] * du];
    if (kind === "wash" && !["gouache", "glaze", "light", undefined].includes(o.mode)) bad('wash: mode is "gouache", "glaze" or "light"');
    clipsOf(o);
    // Scripts read this to tell a page that is still painting from one that is stuck.
    const page = globalThis as { __daubwrightMarks?: number }; page.__daubwrightMarks = (page.__daubwrightMarks ?? 0) + 1;
    const seed = this.paperOf.seed + "/" + (o.seed !== undefined ? "=" + o.seed + "/" + kind : this.space + "#" + this.count++);
    this.marks.push({ kind, shapes, o, seed });
    this.draw(kind, shapes, o, seed);
    return this;
  }

  private draw(kind: Kind, shapes: unknown, o: any, seed: string): void {
    const du = this.paperOf.du, settled: Settled<any> = { o, seed, du }, list = shapes as readonly Shape[];
    if (kind === "wash") this.drawWash(listOf(shapes as Shapes), o, seed);
    else if (kind === "stroke") this.drawSticks(strokePaths(listOf(shapes as Shapes), settled), o, o.tooth ?? 0.7, seed);
    else if (kind === "oil") this.drawOil(listOf(shapes as Shapes), settled);
    else if (kind === "scumble") {
      const within = o.within ?? shapes;
      const { patches, rubs } = scumblePatches(listOf(shapes as Shapes), settled), clip = { within, ...(o.without ? { without: o.without } : {}) };
      patches.forEach((p, i) => this.drawWash([p.shape], { ...p.o, ...clip }, seed + ":" + i));
      rubs.forEach((r, i) => this.drawSticks(hatchPaths([r.shape], { o: r.o, seed: seed + ":rub" + i, du }), { color: r.o.color, ...clip }, r.o.tooth!, seed + ":rub" + i));
    } else if (kind === "contour") {
      const list = listOf(shapes as Shapes), color = colorList(o.color);
      if (o.halo) this.drawSticks(contourPaths(list, { o: { ...o, width: o.width * 1.7, slip: o.slip * 1.6, breaks: 0.18, pressure: 0.8, passes: 1 }, seed: seed + ":halo", du }), { color: o.halo, opacity: 0.88, within: o.within, without: o.without, from: o.from, to: o.to } as StrokeOptions, 0.5, seed + ":halo");
      this.drawSticks(contourPaths(list, settled), { ...o, color: color.length > 1 ? color : [tint(color[0]!, { l: -0.09, c: 0.9 }), color[0]!, tint(color[0]!, { l: 0.07, c: 1.12 })] }, o.tooth ?? 0.34, seed);
    }
    else if (kind === "hatch") this.drawSticks(hatchPaths(listOf(shapes as Shapes), settled), o, o.tooth ?? 0.62, seed);
    else if (list.length) {
      const tooth = o.tooth ?? 0.32;
      dabShapes(shapes as [number, number][], settled).forEach((group, i) => {
        const c = colorList(o.color)[i]!, grade = (s: Shape) => { const b = bounds(s), least = Math.min(b.w, b.h); return least < 8 * du ? 2 : least < 21 * du ? 1 : 0; };
        // Paper tooth breaks up a broad dab. A speck is one touch: it keeps its paint and only its edge is uneven.
        // Some dabs are dragged off to one side with the stick after they are set down.
        const hand = makeRng(seed + ":rub" + i), rubbed = tooth > 0.2 ? group.filter((s) => grade(s) < 2 && hand() < 0.45) : [];
        if (rubbed.length) {
          const paths = rubbed.flatMap((s) => { const b = bounds(s), least = Math.min(b.w, b.h), long = Math.max(b.w, b.h), lean = (b.w > b.h ? 0 : Math.PI / 2) + hand.range(-0.6, 0.6); return Array.from({ length: hand() < 0.3 ? 2 : 1 }, (_, n) => { const l = long * hand.range(0.3, 0.55), x = b.cx + hand.range(-0.4, 0.4) * long, y = b.cy + hand.range(-0.35, 0.35) * least, a = lean + n * hand.range(-0.5, 0.5); return { closed: false, pts: [[x - Math.cos(a) * l, y - Math.sin(a) * l], [x + hand.range(-1, 1) * du, y + hand.range(-2, 2) * du], [x + Math.cos(a) * l, y + Math.sin(a) * l]] as [number, number][] , width: least * hand.range(0.4, 0.75) }; }); });
          paths.forEach((q, n) => this.drawSticks(strokePaths([q], { o: { ...o, width: q.width, wobble: du, pressure: hand.range(0.55, 1) } as any, seed: seed + ":rub" + i + ":" + n, du }), { ...o, color: c, smudge: 0 } as MarkOptions, 0.5 + tooth * 0.4, seed + ":rub" + i + ":" + n));
        }
        for (const [k, set] of [0, 1, 2].map((q) => group.filter((s) => grade(s) === q)).entries()) if (set.length) this.drawWash(set, { color: [tint(c, { l: -0.03 }), c, tint(c, { l: 0.025 })], opacity: o.opacity ?? hand.range(0.86, 1), variation: 0.7, mottle: 0.28, patches: 0, pooling: 0.05, wobble: k > 1 ? 0 : 0.5 * du, rough: k > 1 ? 0.05 : k ? 0.1 + tooth * 0.4 : 0.12 + tooth * 1.1, crumble: k ? 0 : tooth * 0.85, dry: 0, soft: 0, within: o.within, without: o.without }, seed + ":g" + i + ["", "s", "t"][k], true);
      });
    }
  }

  private boxOf(b: Rect, margin: number): Box | null {
    const k = this.paperOf.scale, [ox, oy] = this.origin, { w, h } = this.target;
    const x = Math.max(0, Math.floor((b.x - margin) * k + ox)), y = Math.max(0, Math.floor((b.y - margin) * k + oy)), x1 = Math.min(w, Math.ceil((b.x + b.w + margin) * k + ox)), y1 = Math.min(h, Math.ceil((b.y + b.h + margin) * k + oy));
    return x1 > x && y1 > y ? { x, y, w: x1 - x, h: y1 - y } : null;
  }
  private job(box: Box, o: MarkOptions, seed: string, opacity: number, ramp: Float32Array): MarkJob {
    const p = this.paperOf, rng = makeRng(seed + "o");
    return { box, origin: this.origin, unit: p.unit, tooth: p.tooth, ramp, opacity: clamp(o.opacity ?? opacity), clip: rasterClip(clipsOf(o), box, this.origin, p.scale), offsets: [rng(), rng(), rng(), rng()] };
  }

  private drawWash(shapes: readonly Shape[], o: WashOptions, seed: string, thick = false): void {
    const p = this.paperOf, du = p.du, dry = clamp(o.dry ?? 0), soft = o.soft ?? 0, glaze = o.mode === "glaze", light = o.mode === "light", relief = light ? 0 : thick ? 0.05 : 0.12, settled = { o, seed, du };
    const touches = dry > 0 && !glaze && !light && !soft ? limbPaths(shapes, seed, du) : null;
    if (touches) { this.drawBristles(touches, o, seed, dry, 0.98, null, 0); return; }
    const loose = shapes.map((s, i) => wander(s, o.wobble ?? 0, seed + ":w" + i, du)), whole = bounds(loose), box = this.boxOf(whole, soft * 2.2 + 12 * du);
    if (!box) return;
    const unit = p.unit, mask = rasterMask(loose, box, this.origin, p.scale, Math.max(soft * p.scale, 2.4 * unit), 15 * unit), rng = makeRng(seed + "b");
    const b = bounds(loose), size = Math.sqrt(b.w * b.h) / du, count = Math.round(o.blooms ?? 0);
    const blooms = Array.from({ length: count }, (): [number, number, number, number] => [(b.x + rng() * b.w) / du, (b.y + rng() * b.h) / du, size * rng.range(0.1, 0.24), rng()]);
    const job = this.job(box, o, seed, 0.96, pigmentRamp(o.color)), rough = o.rough ?? 0.35, patches = o.patches ?? 0.4;
    p.painter.wash(this.target, {
      ...job, mask, cloud: 1 / clamp(size * 1.7, 170, 1500), angle: o.angle ?? 0.12, variation: o.variation ?? 0.6, mottle: o.mottle ?? 0.5, patches, pooling: o.pooling ?? 0.4, rough, dry, wet: clamp(o.wet ?? 0), crumble: clamp(o.crumble ?? 0), relief, lose: thick ? 0 : clamp(rough * 1.6 - 0.75),
      soft: soft > 0, glaze, light, blooms,
    });
    if (glaze || light || soft > 45 * du || !patches || o.mottle === 0) return;
    // The picture's own movement carries the large areas; a thing in it is brushed along its own form.
    const own = !soft && size < 430 && o.flow === p.flow, strokes = washTouches(loose.map((s, i) => ("spine" in shapes[i]! ? shapes[i]! : s)), own ? { ...settled, o: { ...o, flow: undefined } } : settled);
    if (!strokes.length) return;
    // Opaque strokes lead. Each is loaded from a small family of colours around the given ones; a small or limb-shaped thing keeps closer to its own.
    const quiet = shapes.every((q) => "spine" in q) ? 0.45 : 1, reach = clamp(o.family ?? quiet * (0.14 + 0.86 * smoothstep(130, 480, size)));
    const ramp = pigmentRamp(family(o.color, reach));
    // A soft wash has no drawn edge, so its strokes make the edge themselves.
    this.drawBristles(strokes, o, seed, Math.max(0.08, dry), 0.94, soft ? null : { mask, box }, rough, soft ? this.job(this.boxOf(whole, 170 * du)!, o, seed, 0.96, ramp) : { ...job, ramp });
  }

  private drawBristles(paths: Path[], o: WashOptions, seed: string, dry: number, opacity: number, inside: { mask: Mask; box: Box } | null, rough: number, base?: MarkJob): void {
    const p = this.paperOf, box = base?.box ?? this.boxOf(bounds(paths.map((q) => ({ pts: q.pts, closed: false }))), Math.max(...paths.flatMap((q) => q.width)) + 4 * p.du);
    if (!box) return;
    const job = base ?? this.job(box, o, seed, 0.96, pigmentRamp(o.color));
    p.painter.ribbons(this.target, { ...job, opacity: job.opacity * opacity, ...ribbonMesh(paths, p.scale, p.unit, this.origin, seed), kind: "bristle", grain: dry, smudge: 0, mask: inside?.mask ?? null, rough });
  }

  private drawSticks(paths: Path[], o: MarkOptions, tooth: number, seed: string): void {
    if (!paths.length) return;
    const p = this.paperOf, box = this.boxOf(bounds(paths.map((q) => ({ pts: q.pts, closed: false }))), Math.max(...paths.map((q) => Math.max(...q.width))) + 2 * p.du);
    if (!box) return;
    const { from = 0, to = 1 } = o as StrokeOptions, shown = from > 0 || to < 1 ? part(paths, clamp(from), clamp(to)) : paths;
    if (shown.every((q) => q.pts.length < 2)) return;
    p.painter.ribbons(this.target, { ...this.job(box, o, seed, 0.95, pigmentRamp(colorList(o.color).length > 1 ? o.color : [tint(colorList(o.color)[0]!, { l: -0.035, h: -5 }), colorList(o.color)[0]!, tint(colorList(o.color)[0]!, { l: 0.03, h: 5 })])), ...ribbonMesh(shown, p.scale, p.unit, this.origin, seed), kind: "stick", grain: clamp(tooth), smudge: clamp((o as StrokeOptions).smudge ?? 0), mask: null, rough: 0 });
  }
  private drawOil(shapes: readonly Shape[], { o, seed, du }: Settled<OilOptions>): void {
    const p = this.paperOf, filled = shapes.filter((s) => s.closed), lines = shapes.filter((s) => !s.closed), a = o.light ?? -2.2, ridge = Math.max(0, o.ridge ?? 0.8);
    const lay = (strokes: OilStroke[], where: Rect, keep: OilOptions, high: number, dry: number) => {
      const box = strokes.length ? this.boxOf(where, 6 * du) : null; if (!box) return;
      p.painter.ribbons(this.target, { ...this.job(box, keep as MarkOptions, seed, 1, PLAIN), ...oilMesh(strokes, p.scale, p.unit, this.origin), kind: "oil", grain: clamp(dry), smudge: 0, mask: null, rough: 0, ridge: high, lamp: [Math.cos(a), Math.sin(a)] });
    };
    if (filled.length) {
      // Strokes may lap over the edge by a hair, so that it never looks cut out.
      const b = bounds(filled), keep: OilOptions = { ...o, within: { all: [filled.map((s, i) => wander(s, o.edge ?? 0, seed + ":e" + i, du)), ...(o.within ? ("all" in o.within ? o.within.all : [o.within]) : [])] } };
      if (o.under ?? (o.cover ?? 1) >= 0.8) {
        // What shows between the strokes is paint too: one brushed coat, then broad strokes that lie still while those above them move.
        const big = (v: number | readonly [number, number], k: number) => (typeof v === "number" ? v * k : [v[0] * k, v[1] * k] as const), quiet = { ...o, width: big(o.width!, 2.3), length: big(o.length!, 1.8), cover: 1.5, vary: (o.vary ?? 0.5) * 0.7, phase: undefined };
        lay([...oilCoat(b, o, seed), ...oilStrokes(filled, { o: quiet, seed: seed + "under", du })], b, keep, ridge * 0.6, 0.05);
      }
      lay(oilStrokes(filled, { o, seed, du }), b, keep, ridge, o.dry ?? 0.18);
    }
    if (lines.length) { const strokes = oilStrokes(lines, { o, seed, du }); if (strokes.length) lay(strokes, bounds(strokes.map((s) => ({ pts: s.pts, closed: false }))), o, ridge, o.dry ?? 0.18); }
  }
  free(): void { this.marks = []; this.paperOf.painter.free(this.target); }
}

/** A surface seen through a move, turn, scale or flip, and optionally a cut-out: for placing objects and panels made of many marks. */
/** A surface seen moved, turned or scaled. */
export class View implements Surface {
  private readonly onto: Surface;
  private readonly at: PlaceOptions;
  private readonly k: number;
  private readonly du: number;
  private readonly frame: readonly Shape[] | null;
  private readonly own: string | null;
  readonly seed: string;
  private count = 0;
  constructor(onto: Surface, { within, seed, ...at }: ViewOptions, du: number) {
    this.onto = onto; this.at = at; this.du = du;
    this.k = Math.sqrt(Math.abs((at.sx ?? at.scale ?? 1) * (at.sy ?? at.scale ?? 1)));
    if (!(this.k > 0) || !Number.isFinite(this.k)) bad("view: scale must be a number other than 0");
    this.frame = within ? this.move(within) : null;
    this.own = seed === undefined ? null : String(seed);
    this.seed = onto.seed + (this.own === null ? "" : "/" + this.own);
  }
  private move(shapes: Shapes): Shape[] { return place(checkShapes("view", shapes), this.at); }
  /** A direction field given in the view's coordinates, as seen by the surface behind it. */
  private bent(field: (x: number, y: number) => number): (x: number, y: number) => number {
    const at = this.at, turn = at.rotate ?? 0, sx = at.sx ?? at.scale ?? 1, sy = at.sy ?? at.scale ?? 1, back = this.back();
    return (x, y) => { const a = field(...back(x, y)); return Math.atan2(Math.sin(a) * sy, Math.cos(a) * sx) + turn; };
  }
  /** Where a point of the surface behind lies in the view's coordinates. */
  private back(): (x: number, y: number) => [number, number] {
    const at = this.at, turn = at.rotate ?? 0, sx = at.sx ?? at.scale ?? 1, sy = at.sy ?? at.scale ?? 1, c = Math.cos(-turn), s = Math.sin(-turn), ox = at.ox ?? 0, oy = at.oy ?? 0;
    return (x, y) => { const dx = x - ox - (at.x ?? 0), dy = y - oy - (at.y ?? 0); return [(dx * c - dy * s) / sx + ox, (dx * s + dy * c) / sy + oy]; };
  }
  private set(kind: Kind, o: any): any {
    checkOptions(kind, o);
    const { k, du, at } = this, out: any = { ...o }, turn = at.rotate ?? 0, sx = at.sx ?? at.scale ?? 1, sy = at.sy ?? at.scale ?? 1, mirrored = sx * sy < 0;
    for (const name in SIZES[kind]) out[name] = (o[name] ?? SIZES[kind][name]! * du) * k;
    if (kind === "hatch" && o.spacing !== undefined) out.spacing = o.spacing * k;
    if (kind === "oil") { for (const name of ["width", "length"] as const) { const s = o[name] ?? OIL[name].map((v) => v * du); out[name] = typeof s === "number" ? s * k : s.map((v: number) => v * k); } const f = o.flow ?? 0; out.flow = this.bent(typeof f === "function" ? f : () => f); if (typeof o.color === "function") { const back = this.back(); out.color = (x: number, y: number) => o.color(...back(x, y)); } }
    const span = SPANS[kind];
    if (span) { const s = o.size ?? [span[0] * du, span[1] * du]; out.size = typeof s === "number" ? s * k : [s[0] * k, s[1] * k]; }
    if (typeof o.angle === "function") { const f = this.bent(o.angle); out.angle = f; }
    else if (o.angle !== undefined || (kind !== "dabs" && kind !== "oil" && (turn || mirrored))) { const a = o.angle ?? (kind === "hatch" ? -0.9 : kind === "scumble" ? -0.1 : 0.12); out.angle = (mirrored ? -a : a) + turn; if (kind === "stroke" || kind === "contour") delete out.angle; }
    if (o.flow && kind !== "oil") out.flow = this.bent(o.flow);
    if (o.focus) out.focus = place({ pts: o.focus.map((p: readonly number[]) => [p[0]!, p[1]!] as const), closed: false }, at).pts;
    const within: Shape[][] = this.frame ? [[...this.frame]] : [];
    if (o.within) { if ("all" in o.within) for (const s of o.within.all) within.push(this.move(s)); else within.push(this.move(o.within)); }
    if (within.length) out.within = { all: within };
    if (o.without) out.without = this.move(o.without);
    if (this.own !== null) out.seed = this.own + "/" + (o.seed ?? "#" + this.count++);
    return out;
  }
  scumble(shapes: Shapes, o: ScumbleOptions): this { const moved = this.move(shapes), set = this.set("scumble", o); if (this.frame && !o.within) set.within = { all: [moved, this.frame] }; this.onto.scumble(moved, set); return this; }
  wash(shapes: Shapes, o: WashOptions): this { this.onto.wash(this.move(shapes), this.set("wash", o)); return this; }
  stroke(shapes: Shapes, o: StrokeOptions): this { this.onto.stroke(this.move(shapes), this.set("stroke", o)); return this; }
  contour(shapes: Shapes, o: ContourOptions): this { this.onto.contour(this.move(shapes), this.set("contour", o)); return this; }
  hatch(shapes: Shapes, o: HatchOptions): this { this.onto.hatch(this.move(shapes), this.set("hatch", o)); return this; }
  dabs(points: ReadonlyArray<readonly [number, number]>, o: DabOptions): this { this.onto.dabs(points.length ? this.move({ pts: points.length > 1 ? points : [points[0]!, points[0]!], closed: false })[0]!.pts.slice(0, points.length) : [], this.set("dabs", o)); return this; }
  oil(shapes: Shapes, o: OilOptions): this { this.onto.oil(this.move(shapes), this.set("oil", o)); return this; }
  view(options: ViewOptions): Surface { return new View(this, options, this.du); }
  clear(): this { return bad("view: clear the surface itself, not a view of it"); }
}
