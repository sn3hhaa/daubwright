import type { Hex, Layer, Pixels, Seed, Stage } from "./engine-api.d.ts";

export interface RepaintOptions {
  /** Size of the painting in the stage's design px. A frame of other proportions is cropped to fill it, centred. */
  width: number; height: number;
  /** "own" (default) keeps the video's colours, a palette by name, or your own list. */
  colours?: "own" | "night-harbour" | "desert-noon" | "winter-shore" | "deep-water" | "lamplight-room" | "city-candy" | "ink-and-one-red" | readonly Hex[];
  /** Changes source colours before paint is mixed: 0 to 255 sRGB in and out, x and y from 0 to 1 across the frame. */
  recolour?: (r: number, g: number, b: number, x: number, y: number) => readonly [number, number, number];
  /** Contour colour, or false for no contours. Default cobalt. */
  line?: Hex | false;
  /** 0 loose to 1 fine. Default 0.6. */
  detail?: number;
  /** Lift dark film toward daylight before painting: true (default) as far as each shot needs, false never. */
  light?: boolean;
  seed?: Seed;
}
export interface PaintOptions {
  /** One byte a pixel, at any size, stretched over the frame. 0 is not part of the picture: its colour and edges are never read, no stroke starts there, and the painting is transparent there. */
  mask?: { readonly width: number; readonly height: number; readonly alpha: Uint8Array | Uint8ClampedArray };
  /** Where the figures are, 255 for figure and 0 for ground, over the whole frame. From createFinder().find(frame), or your own mask. They get a clear shape and one outline; the rest is washed in simply. Without it they are guessed from colour and movement, which is worse. */
  figure?: { readonly width: number; readonly height: number; readonly alpha: Uint8Array | Uint8ClampedArray };
  /** false paints the figures alone, on nothing, to stand in a scene of your own. Default true. */
  ground?: boolean;
  /** Forget earlier strokes. Hard cuts are also noticed without it. */
  fresh?: boolean;
  /** Things to keep clear besides the faces it finds: centre as shares of the frame's width and height, size as a share of its height. Given once, they are followed. */
  keep?: readonly { x: number; y: number; size: number; /** Drop it after this many frames. Default: keep it until the next cut. */ frames?: number }[];
}
export interface Repainter {
  /** Paint the next frame, in time order. Strokes ride on the movement since the last one. The same frames, options and seed give the same paint. The Layer is valid until the next call. */
  paint(frame: Pixels, options?: PaintOptions): Layer;
  reset(): void;
  dispose(): void;
}
/** Finds the main figures in a frame with a small network, on this computer. About a second a frame on one CPU core. */
export interface Finder { find(frame: Pixels): { width: number; height: number; alpha: Uint8Array } }
export function createFinder(): Finder;
/** Load assets/engine/repaint.js beside index.js. The stage comes from createStage. */
export function createRepainter(stage: Pick<Stage, "layer">, options: RepaintOptions): Repainter;
