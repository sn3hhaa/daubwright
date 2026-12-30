// Shared types. The public contract is skills/daubwright/assets/engine/engine-api.d.ts; this file re-exports it and
// adds the internal seam between the paint core and the motion modules (actors, loops, worlds, export).
import type { DaubwrightError as ContractError, Hex, Plane, Point, Rect, Seed, Shape, Shapes, Stage, StageOptions, Surface, Time } from "../../skills/daubwright/assets/engine/engine-api.d.ts";

export type {
  Actor, ActorOptions, Pixels, Camera, CameraOptions, Clip, Collider, Color, ContourOptions, DabOptions, HatchOptions, Hex, InputState, LoopOptions,
  MarkOptions, OilOptions, PageHook, PlaceOptions, Plane, PlaneOptions, Point, PoseSheet, Rect, Scene, ScumbleOptions, Seed, Shape, Shapes, Stage, StageOptions, StrokeOptions,
  Surface, TextBox, Time, ViewOptions, WashOptions, World, WorldOptions,
} from "../../skills/daubwright/assets/engine/engine-api.d.ts";
export type ErrorCode = ContractError["code"];
export type XY = readonly [number, number];
export type ClipShapes = Shapes | { all: readonly Shape[] | readonly Shapes[] };

/** Paint kept off the page: a pose, a sprite, a tile. Transparent where unpainted. Coordinates are its own, from (0, 0). */
export interface Layer extends Surface {
  readonly width: number;
  readonly height: number;
  /** A readable copy as a 2D canvas, at the stage's scale. */
  toCanvas(): OffscreenCanvas;
  /** Lay straight-alpha pixels of the same size as toCanvas() over what is painted. Later marks land on top. */
  paste(source: { width: number; height: number; data: Uint8ClampedArray }): this;
  dispose(): void;
}

/** What stage.layer really returns: it can also show a canvas in place of its paint, for pictures that change every frame. */
export interface Screen extends Layer { /** Stretched to fit, and not remembered. */ show(source: HTMLCanvasElement | OffscreenCanvas): this }

/** One placed picture of a Layer, drawn over its plane's own paint, in the order added. Changing fields is free; nothing repaints. */
export interface Sprite {
  layer: Layer;
  x: number; y: number;
  /** Radians, clockwise on screen, about the anchor. */
  rotation: number;
  scaleX: number; scaleY: number;
  opacity: number;
  visible: boolean;
  /** Brighten the paint behind instead of covering it: a lantern, a star, a glowing petal. */
  light: boolean;
  /** Point in the layer, in design px, that sits on (x, y). */
  anchor: XY;
  remove(): void;
}

export interface CorePlane extends Plane {
  readonly depth: number;
  readonly parallax: number;
  readonly area: Rect;
  sprite(layer: Layer, at?: Partial<Omit<Sprite, "layer" | "remove">>): Sprite;
}

/** What the motion modules add to a stage. */
export type MotionPart = "actor" | "loop" | "world" | "scene" | "show" | "pages" | "text";

/** The painted, composited stage without time or input. Motion modules add actor, loop and world to this. */
export interface StageCore extends Omit<Stage, MotionPart | "plane"> {
  readonly seed: string;
  readonly disposed: boolean;
  plane(name: string, options: Parameters<Stage["plane"]>[1]): CorePlane;
  /** Off-page paint sharing this stage's paper tooth. seed gives its marks their own numbering. */
  layer(options: { w: number; h: number; seed?: Seed }): Layer;
  /** Called at the start of every render, before live planes repaint. Returns its own removal. */
  beforeRender(hook: (time: Time) => void): () => void;
  /** Called once by dispose(), for timers and listeners. */
  onDispose(hook: () => void): void;
}

/** What engine/src/motion/index.ts exports as attachMotion; engine/src/index.ts calls it inside createStage. */
export type AttachMotion = (core: StageCore, options: StageOptions) => Pick<Stage, MotionPart>;

export type { ContractError };
export type AnyPoint = Point;
export type AnyHex = Hex;
