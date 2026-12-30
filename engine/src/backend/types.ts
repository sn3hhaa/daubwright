import type { Rect } from "../types.ts";

/** Painted pixels of one plane or layer: premultiplied sRGB, row 0 at the top. Owned by the painter that made it. */
export interface Target { readonly w: number; readonly h: number }

/** Whole-pixel box on a target. */
export interface Box { x: number; y: number; w: number; h: number }

/** Coverage of a set of shapes over a box: full size in a canvas's alpha, plus two blurred copies at a quarter size. */
export interface Mask { canvas: OffscreenCanvas; field: Uint8Array; fw: number; fh: number }

export interface MarkJob {
  box: Box;
  /** Target pixel of design point (0, 0): lines the paper up between planes with different areas. */
  origin: readonly [number, number];
  /** Output pixels per thousandth of the short side. */
  unit: number;
  /** Tooth texels per unit. */
  tooth: number;
  /** Colours by position and shade: see pigmentRamp. */
  ramp: Float32Array;
  opacity: number;
  clip: OffscreenCanvas | null;
  /** Four numbers in 0 to 1 that place this mark's noise. */
  offsets: readonly [number, number, number, number];
}
export interface WashJob extends MarkJob {
  mask: Mask;
  cloud: number; angle: number;
  variation: number; mottle: number; patches: number; pooling: number; rough: number; dry: number; wet: number; crumble: number; relief: number;
  /** How much of the edge may dissolve into a soft bleed. */
  lose: number;
  soft: boolean; glaze: boolean; /** Brighten the paint underneath instead of covering it. */ light: boolean;
  /** x, y, radius in units and a noise offset, up to MAX_BLOOMS. */
  blooms: readonly (readonly [number, number, number, number])[];
}
export const MAX_BLOOMS = 8;

/** Vertices: x, y in target px; s along and length in units; v across, half width in units; pressure; tone; shade; two seeds. */
export const RIBBON_FLOATS = 11;
export interface RibbonJob extends MarkJob {
  /** "bristle" is a loaded brush, "stick" is crayon, chalk or pencil, "oil" is thick paint with a height: its vertices hold red, green and blue for pressure, tone and shade, and a seed and a load for the two seeds. */
  kind: "bristle" | "stick" | "oil";
  vertices: Float32Array;
  indices: Uint32Array;
  /** Bristle: how dry. Stick: how much the paper shows through. */
  grain: number;
  /** Stick: 0 lies on the tooth, 1 is rubbed in like soft pastel. */
  smudge: number;
  /** Keep a bristle stroke inside the wash it belongs to. */
  mask: Mask | null;
  rough: number;
  /** Oil: how high the paint stands, and where the light comes from, as a direction on the page. */
  ridge?: number;
  lamp?: readonly [number, number];
}

export interface Draw { target: Target; /** Design-px corners to output px: a, b, c, d, e, f as in canvas setTransform. */ matrix: readonly [number, number, number, number, number, number]; opacity: number; /** Brighten what is behind instead of covering it. */ light?: boolean }

export interface Painter {
  readonly kind: "webgl2" | "cpu";
  readonly canvas: HTMLCanvasElement | OffscreenCanvas;
  create(w: number, h: number): Target;
  free(target: Target): void;
  clear(target: Target): void;
  /** Bare paper over the whole target. */
  paper(target: Target, job: Pick<MarkJob, "origin" | "unit" | "tooth" | "ramp">): void;
  wash(target: Target, job: WashJob): void;
  ribbons(target: Target, job: RibbonJob): void;
  /** Lay straight-alpha pixels of the target's size on top. */
  paste(target: Target, data: Uint8ClampedArray): void;
  /** Replace the target with a canvas, stretched to fit. */
  show(target: Target, source: HTMLCanvasElement | OffscreenCanvas): void;
  /** Straight-alpha pixels. */
  read(target: Target, box?: Rect): Uint8ClampedArray<ArrayBuffer>;
  /** Composite onto the output canvas, first to last. */
  present(draws: readonly Draw[]): void;
  onRestore: (() => void) | null;
  dispose(): void;
}
