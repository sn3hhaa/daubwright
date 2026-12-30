// The rough version of a drawing: the same calls, filled flat at once. It also takes the drawing's print, so that kept paint is
// used only while the drawing is unchanged.
import { colorList, mix } from "../colour.ts";
import { clamp } from "../math.ts";
import { bounds } from "../shapes.ts";
import { OIL, SIZES, SPANS, View, checkOptions, checkShapes, type Kind } from "../surface.ts";
import type { Color, Hex, Layer, Shape, Shapes, Surface, ViewOptions } from "../types.ts";

type Ctx = OffscreenCanvasRenderingContext2D;
const listOf = (s: Shapes): readonly Shape[] => (Array.isArray(s) ? s : [s]) as readonly Shape[];
const middles = new Map<string, Hex>();
function middle(color: Color): Hex {
  const list = colorList(color), id = list.join();
  let made = middles.get(id);
  if (!made) { made = list.reduce((a, b, i) => mix(a, b, 1 / (i + 1))); middles.set(id, made); }
  return made;
}

/** Everything fed in, as one short name. */
export class Print {
  private a = 2166136261; private b = 0x9747b28c;
  number(v: number): void { const n = Number.isFinite(v) ? Math.round(v * 1000) : 7; this.a = Math.imul(this.a ^ (n | 0), 16777619); this.b = Math.imul((this.b << 13) | (this.b >>> 19), 5) + (n ^ Math.floor(n / 4294967296)) + 0x52dce729 | 0; }
  add(v: unknown, probe: readonly (readonly [number, number])[] = []): void {
    if (typeof v === "number") this.number(v);
    else if (typeof v === "string") { this.number(v.length); for (let i = 0; i < v.length; i++) this.number(v.charCodeAt(i)); }
    else if (typeof v === "function") for (const [x, y] of probe) this.add((v as (x: number, y: number) => unknown)(x, y));
    else if (Array.isArray(v)) { this.number(v.length); for (const q of v) this.add(q, probe); }
    else if (v && typeof v === "object") for (const k of Object.keys(v)) { this.add(k); this.add((v as Record<string, unknown>)[k], probe); }
    else this.number(v === true ? 1 : v === false ? 2 : 3);
  }
  toString(): string { return ((this.a >>> 0).toString(36) + (this.b >>> 0).toString(36)).padStart(13, "0"); }
}

export class Sketch implements Surface, Pick<Layer, "width" | "height"> {
  readonly seed: string; readonly width: number; readonly height: number;
  readonly print = new Print();
  private readonly du: number;
  private readonly ctx: Ctx | null;
  /** Without a ctx only the print is taken. */
  constructor(seed: string, w: number, h: number, du: number, ctx: Ctx | null) { this.seed = seed; this.width = w; this.height = h; this.du = du; this.ctx = ctx; }

  view(options: ViewOptions): Surface { return new View(this, options, this.du); }
  clear(): this { this.print.add("clear"); if (this.ctx) { this.ctx.save(); this.ctx.setTransform(1, 0, 0, 1, 0, 0); this.ctx.clearRect(0, 0, 1e5, 1e5); this.ctx.restore(); } return this; }

  private trace(shapes: Shapes): void { const c = this.ctx!; c.beginPath(); for (const s of listOf(shapes)) { s.pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); if (s.closed) c.closePath(); } }
  private mark(kind: Kind, shapes: unknown, given: any, draw: (c: Ctx, o: any) => void): this {
    const page = globalThis as { __daubwrightMarks?: number }; page.__daubwrightMarks = (page.__daubwrightMarks ?? 0) + 1;   // a page that sketches is at work
    checkOptions(kind, given);
    const list = kind === "dabs" ? [{ pts: shapes as [number, number][], closed: false }] : checkShapes(kind, shapes as Shapes), b = list[0]!.pts.length ? bounds(list) : { x: 0, y: 0, w: 1, h: 1 }, o: any = { ...given };
    this.print.add(kind); for (const s of list) { this.print.number(s.closed ? 1 : 0); for (const [x, y] of s.pts) { this.print.number(x); this.print.number(y); } }
    this.print.add(given, typeof given.flow === "function" || typeof given.color === "function" || typeof given.angle === "function" ? Array.from({ length: 25 }, (_, i) => [b.x + (b.w * (0.5 + (i % 5))) / 5, b.y + (b.h * (0.5 + Math.floor(i / 5))) / 5] as const) : []);
    const c = this.ctx; if (!c || !list[0]!.pts.length) return this;
    for (const k in SIZES[kind]) o[k] ??= SIZES[kind][k]! * this.du;
    if (kind === "oil") o.width ??= OIL.width.map((v) => v * this.du);
    if (SPANS[kind]) o.size ??= SPANS[kind]!.map((v) => v * this.du);
    c.save();
    for (const w of o.within ? ("all" in o.within ? o.within.all : [o.within]) : []) { this.trace(w); c.clip(); }
    for (const s of o.without ? listOf(o.without) : []) { this.trace(s); c.rect(-1e5, -1e5, 2e5, 2e5); c.clip("evenodd"); }
    c.globalAlpha = clamp(o.opacity ?? 1);
    if (typeof o.color !== "function") c.fillStyle = c.strokeStyle = middle(o.color);
    c.lineJoin = c.lineCap = "round";
    draw(c, o); c.restore();
    return this;
  }
  private fill(shapes: Shapes): void { this.trace(shapes); this.ctx!.fill(); }
  private line(shapes: Shapes, width: number): void { this.trace(shapes); this.ctx!.lineWidth = width; this.ctx!.stroke(); }

  wash(shapes: Shapes, o: any): this { return this.mark("wash", shapes, o, (c, q) => { if (q.mode === "glaze") c.globalCompositeOperation = "multiply"; if (q.mode === "light") c.globalCompositeOperation = "screen"; if (q.soft > 4 * this.du) c.filter = "blur(" + (q.soft * 0.5 * c.getTransform().a).toFixed(1) + "px)"; c.globalAlpha *= 1 - 0.4 * clamp(q.dry ?? 0); this.fill(shapes); }); }
  scumble(shapes: Shapes, o: any): this { return this.mark("scumble", shapes, o, (c) => { c.globalAlpha *= 0.12; this.fill(shapes); }); }
  hatch(shapes: Shapes, o: any): this { return this.mark("hatch", shapes, o, (c, q) => { c.globalAlpha *= 0.4 * clamp(q.pressure ?? 0.7); this.fill(shapes); }); }
  stroke(shapes: Shapes, o: any): this { return this.mark("stroke", shapes, o, (c, q) => { c.globalAlpha *= clamp(0.35 + (q.pressure ?? 0.85) * 0.75); const cut = (s: Shape): Shape => { const n = s.pts.length; return { closed: s.closed && !(q.from > 0) && !(q.to < 1), pts: s.pts.slice(Math.floor(n * (q.from ?? 0)), Math.max(2, Math.ceil(n * (q.to ?? 1)))) }; }; this.line(listOf(shapes).map(cut), q.width * 0.8); }); }
  contour(shapes: Shapes, o: any): this { return this.mark("contour", shapes, o, (_, q) => this.line(shapes, q.width * 0.8)); }
  dabs(points: ReadonlyArray<readonly [number, number]>, o: any): this { return this.mark("dabs", points, o, (c, q) => { const r = (typeof q.size === "number" ? q.size : (q.size[0] + q.size[1]) / 2) / 2, all = colorList(q.color); points.forEach(([x, y], i) => { c.fillStyle = all[i % all.length]!; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }); }); }
  oil(shapes: Shapes, o: any): this {
    return this.mark("oil", shapes, o, (c, q) => {
      const list = listOf(shapes), closed = list.filter((s) => s.closed), open = list.filter((s) => !s.closed), width = typeof q.width === "number" ? q.width : (q.width[0] + q.width[1]) / 2;
      if ((q.cover ?? 1) < 0.8) c.globalAlpha *= clamp(q.cover);
      if (typeof q.color !== "function") { if (closed.length) this.fill(closed); if (open.length) this.line(open, width); return; }
      for (const s of open) for (let i = 1; i < s.pts.length; i++) { c.strokeStyle = middle(q.color(s.pts[i]![0], s.pts[i]![1])); this.line({ closed: false, pts: [s.pts[i - 1]!, s.pts[i]!] }, width); }
      if (!closed.length) return;
      this.trace(closed); c.clip();
      const b = bounds(closed), step = Math.max(6 * this.du, Math.sqrt(b.w * b.h) / 28);
      for (let y = b.y; y < b.y + b.h; y += step) for (let x = b.x; x < b.x + b.w; x += step) { c.fillStyle = middle(q.color(x + step / 2, y + step / 2)); c.fillRect(x, y, step + 1, step + 1); }
    });
  }
}
