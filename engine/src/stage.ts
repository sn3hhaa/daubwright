import { hexToRgb, pigmentRamp, tint } from "./colour.ts";
import { DaubwrightError, bad } from "./errors.ts";
import { clamp } from "./math.ts";
import { canvas2d } from "./raster.ts";
import { PaintSurface } from "./surface.ts";
import { CPUPainter } from "./backend/cpu.ts";
import { WebGLPainter } from "./backend/webgl.ts";
import type { Paper } from "./surface.ts";
import type { Draw, Painter, Target } from "./backend/types.ts";
import type { Camera, CorePlane, Layer, PageHook, Rect, Screen, Seed, Sprite, StageCore, StageOptions, Surface, Time } from "./types.ts";

const OPTIONS = ["width", "height", "scale", "seed", "paper", "grain", "flow", "backend", "canvas"];

function canvasOf(painter: Painter, target: Target, box: Rect): OffscreenCanvas {
  const ctx = canvas2d(box.w, box.h);
  ctx.putImageData(new ImageData(painter.read(target, box), box.w, box.h), 0, 0);
  return ctx.canvas;
}

class LayerSurface extends PaintSurface implements Screen {
  readonly width: number;
  readonly height: number;
  private readonly forget: (layer: LayerSurface) => void;
  constructor(paper: Paper, w: number, h: number, space: string, forget: (layer: LayerSurface) => void) { super(paper, { x: 0, y: 0, w, h }, space); this.width = w; this.height = h; this.forget = forget; }
  toCanvas(): OffscreenCanvas { this.paperOf.check(); return canvasOf(this.paperOf.painter, this.target, { x: 0, y: 0, w: this.target.w, h: this.target.h }); }
  show(source: HTMLCanvasElement | OffscreenCanvas): this { this.paperOf.check(); this.paperOf.painter.show(this.target, source); return this; }
  dispose(): void { this.forget(this); }
}

class PlaneSurface extends PaintSurface implements CorePlane {
  readonly name: string;
  readonly depth: number;
  readonly parallax: number;
  visible = true; opacity = 1; light = false; x = 0; y = 0;
  painter: ((surface: Surface, time: Time) => void) | null = null;
  sprites: Sprite[] = [];
  constructor(paper: Paper, name: string, depth: number, parallax: number, area: Rect, ground: { ramp: Float32Array } | null = null) { super(paper, area, name, ground); this.name = name; this.depth = depth; this.parallax = parallax; }
  live(paint: ((surface: Surface, time: Time) => void) | null): this { this.paperOf.check(); this.painter = paint; return this; }
  sprite(layer: Layer, at: Partial<Omit<Sprite, "layer" | "remove">> = {}): Sprite {
    this.paperOf.check();
    const sprite: Sprite = { layer, x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1, opacity: 1, visible: true, light: false, anchor: [0, 0], ...at, remove: () => { this.sprites = this.sprites.filter((s) => s !== sprite); } };
    this.sprites.push(sprite);
    return sprite;
  }
}

function pickPainter(options: StageOptions, w: number, h: number): Painter {
  const canvas = options.canvas ?? (typeof document === "undefined" ? new OffscreenCanvas(w, h) : document.createElement("canvas")), want = options.backend ?? "auto";
  canvas.width = w; canvas.height = h;
  if (!["auto", "webgl2", "cpu"].includes(want)) bad('createStage: backend is "auto", "webgl2" or "cpu"');
  if (want === "cpu") return new CPUPainter(canvas);
  try { return new WebGLPainter(canvas); }
  catch (error) { if (want === "webgl2" || !(error instanceof DaubwrightError) || error.code !== "no-backend") throw error; return new CPUPainter(canvas); }
}

/** Planes of paint over a sheet of paper, seen through a camera. No time and no input: see motion/. */
export function createStageCore(options: StageOptions): StageCore {
  for (const k of Object.keys(options ?? {})) if (!OPTIONS.includes(k)) throw new DaubwrightError("unknown-option", 'createStage: unknown option "' + k + '". Options: ' + OPTIONS.join(", "));
  const { width, height, seed = "daubwright", paper = "#ffecd0", grain = 1 } = options, asked = options.scale ?? 1;
  if (!(width >= 16 && height >= 16 && Number.isFinite(width) && Number.isFinite(height))) bad("createStage: width and height must be numbers of at least 16");
  if (!(asked > 0 && Number.isFinite(asked) && grain > 0 && Number.isFinite(grain))) bad("createStage: scale and grain must be above 0");
  hexToRgb(paper);
  const scale = asked * ((globalThis as { __daubwrightCapture?: { scale?: number } }).__daubwrightCapture?.scale ?? 1);
  const painter = pickPainter(options, Math.round(width * scale), Math.round(height * scale)), du = Math.min(width, height) / 1000, unit = du * scale;
  let disposed = false, kind: "still" | null = null;
  const check = () => { if (disposed) throw new DaubwrightError("disposed", "this stage has been disposed"); };
  const sheet: Paper = { painter, seed: String(seed), scale, du, unit, tooth: Math.min(1.35, 1.35 * unit) / grain, flow: options.flow, check };
  const ground = new PlaneSurface(sheet, "", -Infinity, 0, { x: 0, y: 0, w: width, h: height }, { ramp: pigmentRamp([tint(paper, { l: -0.012 }), paper, tint(paper, { l: 0.008 })]) });
  const planes: PlaneSurface[] = [], layers = new Set<LayerSurface>(), before = new Set<(time: Time) => void>(), endings: (() => void)[] = [];
  let layerCount = 0;

  let target: { x: number; y: number } | null = null, limits: Rect | undefined, ease = 1;
  const camera: Camera = {
    x: 0, y: 0, zoom: 1,
    follow(to, o = {}) { target = to; limits = o.bounds; ease = clamp(o.ease ?? 1, 0, 1); },
  };
  const track = () => {
    if (!target) return;
    const goal = (want: number, view: number, lo: number, size: number) => (size <= view ? lo : clamp(want - view / 2, lo, lo + size - view));
    const x = limits ? goal(target.x, width, limits.x, limits.w) : target.x - width / 2, y = limits ? goal(target.y, height, limits.y, limits.h) : target.y - height / 2;
    camera.x += (x - camera.x) * ease; camera.y += (y - camera.y) * ease;
  };

  const compose = () => {
    const draws: Draw[] = [], k = scale;
    if (!(camera.zoom > 0 && Number.isFinite(camera.zoom))) bad("camera: zoom must be a number above 0, got " + camera.zoom);
    const put = (p: PlaneSurface) => {
      if (!p.visible || p.opacity <= 0) return;
      const first = draws.length;
      const dx = Math.round((p.x - camera.x * p.parallax) * k), dy = Math.round((p.y - camera.y * p.parallax) * k);
      draws.push({ target: p.target, matrix: [1, 0, 0, 1, dx + Math.round(p.area.x * k), dy + Math.round(p.area.y * k)], opacity: clamp(p.opacity), light: p.light });
      for (const s of p.sprites) {
        if (!s.visible || s.opacity <= 0) continue;
        const c = Math.cos(s.rotation), q = Math.sin(s.rotation), a = c * s.scaleX, b = q * s.scaleX, m = -q * s.scaleY, d = c * s.scaleY, ax = s.anchor[0] * k, ay = s.anchor[1] * k;
        let e = s.x * k + dx - (a * ax + m * ay), f = s.y * k + dy - (b * ax + d * ay);
        if (!s.rotation && Math.abs(s.scaleX) === 1 && Math.abs(s.scaleY) === 1) { e = Math.round(e); f = Math.round(f); }
        draws.push({ target: (s.layer as LayerSurface).target, matrix: [a, b, m, d, e, f], opacity: clamp(s.opacity * p.opacity), light: s.light || p.light });
      }
      const z = 1 + (camera.zoom - 1) * p.parallax, w = painter.canvas.width / 2, h = painter.canvas.height / 2;
      if (z !== 1 && p !== ground) for (let i = first; i < draws.length; i++) { const { matrix: [a, b, m, d, e, f] } = draws[i]!; draws[i] = { ...draws[i]!, matrix: [a * z, b * z, m * z, d * z, (e - w) * z + w, (f - h) * z + h] }; }
    };
    put(ground);
    for (const p of planes) put(p);
    painter.present(draws);
  };

  let last: Time = { frame: 0, seconds: 0, phase: 0 };
  const stage = {
    width, height, scale, seed: sheet.seed, canvas: painter.canvas, backend: painter.kind, camera,
    get disposed() { return disposed; },
    plane(name: string, o: { depth: number; parallax?: number; area?: Rect }): CorePlane {
      check();
      if (!name || planes.some((p) => p.name === name)) bad("plane: " + (name ? 'there is already a plane named "' + name + '"' : "a name is required"));
      for (const key of Object.keys(o ?? {})) if (!["depth", "parallax", "area"].includes(key)) throw new DaubwrightError("unknown-option", 'plane: unknown option "' + key + '". Options: depth, parallax, area');
      const { depth, parallax = 1, area = { x: 0, y: 0, w: width, h: height } } = o ?? {};
      if (![depth, parallax, area.x, area.y, area.w, area.h].every(Number.isFinite) || !(area.w > 0 && area.h > 0)) bad("plane: depth, parallax and area must be finite numbers");
      const p = new PlaneSurface(sheet, name, depth, parallax, { ...area }), at = planes.findIndex((q) => q.depth > depth);
      planes.splice(at < 0 ? planes.length : at, 0, p);
      return p;
    },
    layer({ w, h, seed: own }: { w: number; h: number; seed?: Seed }): Layer {
      check();
      if (!(w > 0 && h > 0 && Number.isFinite(w * h))) bad("layer: w and h must be above 0");
      const l = new LayerSurface({ ...sheet, flow: undefined }, w, h, "layer" + (own ?? layerCount++), (gone) => { if (layers.delete(gone)) gone.free(); });
      layers.add(l);
      return l;
    },
    beforeRender(hook: (time: Time) => void) { before.add(hook); return () => { before.delete(hook); }; },
    onDispose(hook: () => void) { endings.push(hook); },
    render(time: Partial<Time> = {}): void {
      check();
      last = { frame: time.frame ?? 0, seconds: time.seconds ?? 0, phase: time.phase ?? 0 };
      for (const hook of before) hook(last);
      for (const p of planes) if (p.painter) { p.clear(); p.painter(p, last); }
      track(); compose(); announce();
    },
    async toBlob(o: { type?: "image/png" | "image/webp"; plane?: CorePlane; crop?: Rect } = {}): Promise<Blob> {
      check();
      const from = o.plane as PlaneSurface | undefined, crop = o.crop ?? from?.area ?? { x: 0, y: 0, w: width, h: height }, box = { x: Math.round((crop.x - (from?.area.x ?? 0)) * scale), y: Math.round((crop.y - (from?.area.y ?? 0)) * scale), w: Math.round(crop.w * scale), h: Math.round(crop.h * scale) };
      if (!(box.w > 0 && box.h > 0)) bad("toBlob: the crop is empty");
      const whole = from ? canvasOf(painter, from.target, { x: 0, y: 0, w: from.target.w, h: from.target.h }) : (compose(), painter.canvas), ctx = canvas2d(box.w, box.h);
      ctx.drawImage(whole, -box.x, -box.y);
      return ctx.canvas.convertToBlob({ type: o.type ?? "image/png" });
    },
    dispose(): void {
      if (disposed) return;
      for (const end of endings) end();
      for (const s of [ground, ...planes, ...layers]) s.free();
      painter.dispose(); disposed = true;
    },
  };
  const announce = () => {
    if (kind || typeof window === "undefined" || window.__daubwright || !("toDataURL" in painter.canvas)) return;
    kind = "still";
    const hook: PageHook = { contract: 1, ready: true, kind, width: painter.canvas.width, height: painter.canvas.height, canvas: painter.canvas, hold: false };
    window.__daubwright = hook;
  };
  painter.onRestore = () => {
    try { for (const s of [ground, ...planes, ...layers]) s.replay(); compose(); }
    catch (error) { if (typeof window !== "undefined" && window.__daubwright) window.__daubwright = { ...window.__daubwright, ready: false, error: String(error) }; }
  };
  for (const name of ["wash", "scumble", "stroke", "contour", "hatch", "dabs", "oil", "clear"] as const) Object.assign(stage, { [name](...args: unknown[]) { check(); (ground[name] as (...a: unknown[]) => unknown)(...args); return this; } });
  Object.assign(stage, { view: (o: Parameters<Surface["view"]>[0]) => ground.view(o) });
  return stage as unknown as StageCore;
}
