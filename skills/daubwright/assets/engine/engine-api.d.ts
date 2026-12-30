// Daubwright engine signatures. Real 3D has its own file, space.js, with space-api.d.ts.

export type Hex = `#${string}`;
export type Color = Hex | readonly Hex[];
export type Point = readonly [x: number, y: number, corner?: 0 | 1];
export type Seed = string | number;

export interface Shape { readonly pts: ReadonlyArray<readonly [number, number]>; readonly closed: boolean }
export type Shapes = Shape | readonly Shape[];
export interface Rect { x: number; y: number; w: number; h: number }

export interface MarkOptions {
  color: Color;
  opacity?: number;
  /** Stable identity. A mark without one is numbered in call order. */
  seed?: Seed;
  /** A list means all of them together; { all } means their overlap. */
  within?: Shapes | { all: readonly Shapes[] };
  without?: Shapes;
}
export interface WashOptions extends MarkOptions {
  variation?: number; mottle?: number; patches?: number; pooling?: number; blooms?: number;
  wobble?: number; rough?: number; soft?: number; dry?: number; crumble?: number; angle?: number; /** glaze darkens the paint underneath, light brightens it; both let its texture show. */ mode?: "gouache" | "glaze" | "light";
  /** 0 to 1, how far this paint picks up and mixes with wet paint already on the plane. */
  wet?: number;
  /** How far the strokes stray into neighbouring colours and greys, 0 to 1. Default: more in large areas, less in small things and limbs. */ family?: number;
  /** Brush direction in radians at each point, instead of one angle. */
  flow?: (x: number, y: number) => number;
}
/** Overlapping brush patches over a painted area. size is a patch's long side, or a range. */
export interface ScumbleOptions extends MarkOptions { count?: number; size?: number | readonly [number, number]; angle?: number | ((x: number, y: number) => number); spread?: number; softness?: number; dry?: number; /** Share of patches that multiply. */ glaze?: number; /** Share of patches gone over with crayon. */ crayon?: number; /** Where patches gather, usually by the subject. Default: two places from the seed. */ focus?: ReadonlyArray<readonly [number, number]> }
export interface StrokeOptions extends MarkOptions { /** The share of the line to show, 0 to 1. Weight and grain stay put as it changes, so a line can draw itself. */ from?: number; to?: number; width?: number; pressure?: number; tooth?: number; taper?: number; wobble?: number; /** 0 lies on the paper's tooth, 1 is rubbed in like soft pastel. */ smudge?: number }
export interface ContourOptions extends StrokeOptions { /** Thick against thin, 0 to 2. */ vary?: number; /** A pale broken line under this one. */ halo?: Hex; slip?: number; breaks?: number; overshoot?: number; passes?: number }
export interface HatchOptions extends MarkOptions {
  width?: number; spacing?: number; angle?: number; pressure?: number; tooth?: number;
  overshoot?: number; jitter?: number; bend?: number; fade?: number;
  /** Strokes follow this field instead of one angle. */
  flow?: (x: number, y: number) => number;
  /** 0 to 1, how often a stroke turns back into the next without lifting. */
  scribble?: number;
  /** As in StrokeOptions. */
  smudge?: number;
}
export interface DabOptions extends MarkOptions { size?: number | readonly [number, number]; squash?: number; angle?: number; tooth?: number }
/** Thick paint: loaded strokes with ridges that catch the light, running along a direction field. */
export interface OilOptions extends Omit<MarkOptions, "color"> {
  /** One colour, a list that neighbouring strokes drift through, or the colour (or list) of each place, such as one read from a photo. */
  color: Color | ((x: number, y: number) => Color);
  /** The way the paint runs: an angle in radians, or (x, y) => angle. `currents()` makes one. */
  flow?: number | ((x: number, y: number) => number);
  /** Of a stroke, in px: a number, or [low, high]. */
  width?: number | readonly [number, number]; length?: number | readonly [number, number];
  /** 1 covers what is below, 0.3 leaves it showing. */ cover?: number;
  /** How high the paint stands: 0 flat, 0.8 thick, 1.4 plastered. */ ridge?: number;
  /** 0 to 1, paint on the brush. */ load?: number;
  /** 0 to 1, how much each stroke breaks up towards its end. */ dry?: number;
  /** How far strokes stray from the flow, in radians. */ jitter?: number;
  /** How far each stroke's colour strays from the one given. */ vary?: number;
  /** How uneven the edge of a filled shape is, in px. */ edge?: number;
  /** A brushed coat and broad still strokes first, so that nothing bare shows between the strokes. Default: yes, unless cover is below 0.8. */ under?: boolean;
  /** Where the light on the ridges comes from, in radians. Default: the upper left. */ light?: number;
  /** For motion: 0 to 1 through a loop. Strokes well up, glide along the flow and thin away, without a jump and without flicker. */
  phase?: number;
  /** px a stroke glides in its life, and how many lives fit in the loop, a whole number. */ travel?: number; turns?: number;
}

/** The painting calls. Each returns the same surface. */
export interface Surface {
  /** The stage's seed, and the view's if it has one. Seed a layout with it, so another stage seed gives another layout. */
  readonly seed: string;
  wash(shapes: Shapes, options: WashOptions): this;
  scumble(shapes: Shapes, options: ScumbleOptions): this;
  stroke(shapes: Shapes, options: StrokeOptions): this;
  contour(shapes: Shapes, options: ContourOptions): this;
  hatch(shapes: Shapes, options: HatchOptions): this;
  dabs(points: ReadonlyArray<readonly [number, number]>, options: DabOptions): this;
  /** Fills closed shapes with thick strokes; an open shape is painted as one line of loaded touches. */
  oil(shapes: Shapes, options: OilOptions): this;
  clear(): this;
  /** This surface moved, turned, scaled or flipped, and optionally cut to a shape, for placing things made of many marks. */
  view(options: ViewOptions): Surface;
}
export interface ViewOptions extends PlaceOptions {
  /** Nothing painted through the view leaves these shapes, given in the view's own coordinates. */
  within?: Shapes;
  /** Added to the seed of every mark, so two copies of one thing differ. */
  seed?: Seed;
}

export interface StageOptions {
  width: number; height: number;
  /** Output pixels per design pixel. Default 1. */
  scale?: number;
  seed?: Seed; paper?: Hex; grain?: number;
  /** The way the picture moves: the direction, in radians, at each point. Washes, scumbles and hatches without their own angle follow it. */
  flow?: (x: number, y: number) => number;
  /** "auto" prefers WebGL2 and falls back to the CPU painter. */
  backend?: "auto" | "webgl2" | "cpu";
  canvas?: HTMLCanvasElement | OffscreenCanvas;
}

export interface PlaneOptions {
  /** 0 is farthest. Planes draw in depth order; equal depths draw in creation order. */
  depth: number;
  /** Share of camera movement: 0 fixed, 1 moves with the world. Default 1. */
  parallax?: number;
  /** World area this plane covers. Default: the stage. */
  area?: Rect;
}
export interface Plane extends Surface {
  readonly name: string;
  visible: boolean; opacity: number; x: number; y: number;
  /** Brighten everything behind this plane instead of covering it. Default false. */
  light: boolean;
  /** Repaint this plane every frame from a pure function of time. Keep it to small planes, or to oil, which is made for it. */
  live(paint: ((surface: Surface, time: Time) => void) | null): this;
  /** Show a layer on this plane, over its own paint, in the order added. */
  sprite(layer: Layer, at?: Partial<Omit<Sprite, "layer" | "remove">>): Sprite;
}
/** Paint kept off the page: a pose, a sprite, a tile. Transparent where unpainted. Coordinates are its own, from (0, 0). */
export interface Layer extends Surface {
  readonly width: number; readonly height: number;
  /** A readable copy as a 2D canvas, at the stage's scale. */
  toCanvas(): OffscreenCanvas;
  /** Lay straight-alpha pixels of the same size as toCanvas() over what is painted. Later marks land on top. */
  paste(source: Pixels): this;
  dispose(): void;
}
/** Straight-alpha RGBA, row by row from the top left. */
export interface Pixels { readonly width: number; readonly height: number; readonly data: Uint8ClampedArray }
/** One placed picture of a Layer. Changing fields is free; nothing repaints. */
export interface Sprite {
  layer: Layer; x: number; y: number; rotation: number; scaleX: number; scaleY: number; opacity: number; visible: boolean;
  /** Brighten the paint behind instead of covering it. */
  light: boolean;
  /** Point in the layer, in design px, that sits on (x, y). */
  anchor: readonly [number, number];
  remove(): void;
}

/** Time of the frame being drawn. In a loop, phase runs from 0 to 1, excluding 1. */
export interface Time { readonly frame: number; readonly seconds: number; readonly phase: number }

export interface PoseSheet {
  /** Pose names to painters. Every pose shares the box and the anchor. */
  poses: Readonly<Record<string, (surface: Surface) => void>>;
  box: { w: number; h: number };
  /** Point in the box that sits on the actor's position, usually between the feet. */
  anchor: readonly [number, number];
  /** Redrawn line versions of each pose. Default 1. */
  boil?: number;
  /** Lets paint leave the lines, through Actor.paint: how many steps that takes. Default 0, paint and lines in one. */
  bare?: number;
}
export interface Clip { poses: readonly string[]; /** Ticks each pose is held, one per pose or one for all. */ holds: number | readonly number[]; repeat?: boolean }
export interface ActorOptions { sheet: PoseSheet; clips: Readonly<Record<string, Clip>>; plane: Plane; at?: readonly [number, number] }
export interface Actor {
  x: number; y: number; rotation: number; scaleX: number; scaleY: number; opacity: number; visible: boolean;
  /** 1 painted, 0 only its lines. Needs a sheet with bare steps. */
  paint: number;
  /** Shapes on the actor's plane that it is seen inside, such as an opening it climbs out of. */
  within: Shapes | null;
  readonly clip: string;
  /** Starts a clip; playing the current clip again does nothing unless restart is true. */
  play(clip: string, options?: { restart?: boolean }): this;
  remove(): void;
}

export interface LoopOptions {
  seconds: number; fps?: number; update?: (time: Time) => void;
  /** A film that plays once and stops on its last frame. Clips need not divide its length. */
  once?: boolean;
  /** Start a film again when it ends. */
  repeat?: boolean;
  /** The frames at which one shot gives way to the next. `scenes().film()` fills this in; `capture.mjs --joins` reads it. */
  joins?: readonly number[];
}

/** Planes and actors that show and hide together. A story's pages, a film's sets, a game's rooms. */
export interface Scene {
  readonly name: string;
  plane(name: string, options: PlaneOptions): Plane;
  actor(options: ActorOptions): Actor;
  /** Paint ahead of time, in slices that do not block input. */
  prepare(): Promise<void>;
  dispose(): void;
}
/** Real, selectable HTML text laid over the canvas in design px, scaled with it. */
export interface TextBox { text: string; visible: boolean; readonly element: HTMLElement; remove(): void }

export interface InputState<A extends string> {
  held(action: A): boolean;
  /** True for exactly one tick after the press. */
  pressed(action: A): boolean;
  released(action: A): boolean;
  readonly pointer: { readonly x: number; readonly y: number; readonly worldX: number; readonly worldY: number; readonly down: boolean; readonly pressed: boolean; /** Movement since the last tick, and since the press. */ readonly dx: number; readonly dy: number; readonly dragX: number; readonly dragY: number };
}
/** A circle's x and y are its centre; a box's are its top left. */
export type Collider = { kind: "circle"; x: number; y: number; r: number } | { kind: "box"; x: number; y: number; w: number; h: number };
/** x and y are the world point at the view's top left when zoom is 1. zoom grows the picture about the middle of the view, by a plane's parallax: 0 stays still. Paint what will be seen close at a larger size, or it softens. follow keeps a target centred; ease is the share of the distance covered per tick, and a loop always follows rigidly. */
export interface Camera { x: number; y: number; zoom: number; follow(target: { x: number; y: number } | null, options?: { ease?: number; bounds?: Rect }): void }
export interface WorldOptions<S, A extends string> {
  state: S;
  /** Action names to KeyboardEvent.code values and "pointer". */
  actions: Readonly<Record<A, readonly string[]>>;
  /** Fixed step at 60 Hz. The only place state may change. */
  step: (state: S, input: InputState<A>, dt: number) => void;
  /** Move actors, planes and the camera to match the state. */
  present?: (state: S, stage: Stage) => void;
  /** Facts for tests, JSON-safe. */
  report?: (state: S) => unknown;
}
export interface World<S> { readonly state: S; pause(): void; resume(): void; advance(ticks: number): void }

export interface Stage extends Surface {
  readonly width: number; readonly height: number; readonly scale: number;
  readonly canvas: HTMLCanvasElement | OffscreenCanvas;
  readonly backend: "webgl2" | "cpu";
  readonly camera: Camera;
  plane(name: string, options: PlaneOptions): Plane;
  actor(options: ActorOptions): Actor;
  /** Off-page paint sharing this stage's paper tooth. seed gives its marks their own numbering. */
  layer(options: { w: number; h: number; seed?: Seed }): Layer;
  /** Draw one frame now. */
  render(time?: Partial<Time>): void;
  loop(options: LoopOptions): { play(): void; pause(): void; seek(frame: number): void; readonly frames: number };
  world<S, A extends string>(options: WorldOptions<S, A>): World<S>;
  /** A set of planes and actors. The first one made is shown. */
  scene(name: string, build: (scene: Scene) => void): Scene;
  show(scene: Scene, options?: { fade?: number }): Promise<void>;
  /** One finished page per call to paint. Drives page-by-page PNG and PDF export. */
  pages(paint: ReadonlyArray<(surface: Surface) => void>): { show(page: number): void; readonly count: number };
  text(text: string, options: { x: number; y: number; w: number; size?: number; align?: "left" | "center" | "right"; button?: () => void }): TextBox;
  toBlob(options?: { type?: "image/png" | "image/webp"; plane?: Plane; crop?: Rect }): Promise<Blob>;
  dispose(): void;
}

export class DaubwrightError extends Error {
  readonly code: "bad-argument" | "unknown-option" | "no-backend" | "context-lost" | "out-of-memory" | "disposed";
}

export function createStage(options: StageOptions): Promise<Stage>;
export const version: string;

// Shapes, colour and construction
export function curve(points: readonly Point[], options?: { closed?: boolean; steps?: number }): Shape;
export function blob(points: readonly Point[], options?: { steps?: number }): Shape;
export function poly(points: readonly Point[], options?: { round?: number }): Shape;
export function rect(x: number, y: number, w: number, h: number, options?: { round?: number }): Shape;
export function ellipse(cx: number, cy: number, rx: number, ry?: number, rotate?: number): Shape;
export function arc(cx: number, cy: number, rx: number, ry: number, from: number, to: number): Shape;
export function limb(spine: readonly Point[], widths: number | readonly number[], options?: { cap?: number }): Shape;
export function ring(cx: number, cy: number, rx: number, ry: number, thickness: number, rotate?: number): Shape;
export function face(corners: readonly [topLeft: Point, topRight: Point, bottomRight: Point, bottomLeft: Point]): (u: number, v: number) => [number, number];
export interface CameraOptions { px: number; py: number; scale: number; yaw?: number; pitch?: number; roll?: number; distance?: number }
export function camera(options: CameraOptions): (x: number, y: number, z: number) => [number, number];
export function svg(path: string, options?: { step?: number; closed?: boolean }): Shape;
export function union(shapes: readonly Shape[], options?: { smooth?: number; detail?: number; name?: string }): Shape;
export interface PlaceOptions { x?: number; y?: number; scale?: number; sx?: number; sy?: number; rotate?: number; ox?: number; oy?: number }
export function place(shape: Shape, options?: PlaceOptions): Shape;
export function place(shapes: readonly Shape[], options?: PlaceOptions): Shape[];
export function place<K extends string>(shapes: Readonly<Record<K, Shape>>, options?: PlaceOptions): Record<K, Shape>;
export function scatter(shape: Shape, count: number, options?: { gap?: number; seed?: Seed; accept?: (x: number, y: number) => boolean }): [number, number][];
export function drift(shape: Shape, count: number, options?: { spread?: number; seed?: Seed }): [number, number][];
/** A direction field that runs along the given lines. Pass it as the stage's flow, so every stroke moves with the scene. */
export function follow(lines: Shapes): (x: number, y: number) => number;
export function mix(a: Hex, b: Hex, t?: number): Hex;
export function tint(color: Hex, options?: { l?: number; c?: number; h?: number }): Hex;

// Scaffolds, panels and lettering. Their results are documented in references/painting.md.
export interface Panel extends Shape, Rect {}
export function panels(options: Rect & { rows: ReadonlyArray<{ height: number; cells: readonly number[] }>; gutter?: number; slant?: number }): Panel[];
export type BalloonKind = "speech" | "thought" | "caption";
export function balloon(options: Rect & { to?: readonly [number, number] | null; kind?: BalloonKind }): { shape: Shape; dots: Shape[] };
export function lettering(text: string, options?: { x?: number; y?: number; size?: number; width?: number; align?: "left" | "center" | "right"; leading?: number; spacing?: number; seed?: Seed; loose?: number }): { strokes: Shape[]; w: number; h: number; lines: number };
export function say(surface: Surface, text: string, options: { x: number; y: number; to?: readonly [number, number] | null; kind?: BalloonKind; size?: number; width?: number; line?: Hex; fill?: Hex; seed?: Seed }): Rect;


/** What scripts/capture.mjs drives in a page. The engine sets window.__daubwright. */
export interface PageHook {
  readonly contract: 1;
  readonly ready: boolean;
  readonly error?: string;
  readonly kind: "still" | "loop" | "film" | "pages" | "world";
  readonly width: number; readonly height: number;
  readonly fps?: number; readonly frames?: number; readonly joins?: readonly number[];
  readonly canvas: HTMLCanvasElement;
  hold: boolean;
  render?(frame: number): void | Promise<void>;
  press?(action: string): void;
  release?(action: string): void;
  /** Hold or lift the pointer at a point of the stage, in design px. */
  point?(x: number, y: number, down: boolean): void;
  advance?(ticks: number): void;
  report?(): unknown;
  /** A film made with film(): what it needs painted, by file name, and painting it. */
  film?: { needs(frames: readonly number[] | null): Promise<{ file: string; name: string; after: boolean }[]>; paint(file: string): Promise<string>; keep(files: readonly string[]): void };
}
declare global { interface Window { __daubwright?: PageHook } }

// Generated from engine/src by `npm run build`. Do not edit below this line.

// colour
export function toLab(hex: string): Triple;
export type Triple = [number, number, number];

// film/film
export function film<H = undefined, N extends string = string>(options: FilmOptions<H, N>): Promise<Film>;
export interface FilmOptions<H, N extends string> {
  readonly width: number;
  readonly height: number;
  readonly seconds: number;
  /** Default 24. */ readonly fps?: number;
  /** How often a second the story's `t` steps on: figures hold each pose while the camera glides. Default 12; `fps` for no steps. */ readonly poses?: number;
  /** `hand` from engine/hand.js, or your own function of the stage. What it returns is given to every paint function. */ readonly hand?: (stage: Stage) => H;
  /** Everything that is drawn. */ readonly cast: Readonly<Record<N, Drawing<H>>>;
  /** Everything that happens: called for each frame, it puts drawings in the picture from back to front. It may depend on the time alone. */ readonly story: (tell: Tell<N>) => void;
  /** What is seen at an exact second. Default: the frame as it is. */ readonly camera?: (now: number) => FilmView;
  /** The camera never looks past the edges of this much of the scene, from (0, 0). */ readonly world?: {
    readonly w: number;
    readonly h: number;
  };
  /** The seconds at which the camera jumps. A pose never carries over a cut. */ readonly cuts?: readonly number[];
  /** Behind everything. Default: the paper. */ readonly back?: Hex;
  /** One sheet of paper over the whole film, so that its tooth keeps still while all else moves. 0 is none. Default 0.7. */ readonly grain?: number;
  readonly paper?: Hex;
  readonly seed?: Seed;
  /** Start again at the end. */ readonly repeat?: boolean;
}
export interface Film {
  readonly frames: number;
  play(): void;
  pause(): void;
  seek(frame: number): Promise<void>;
}
export interface Drawing<H> {
  /** Size of the sheet it is painted on, in px of the film at zoom 1. */ readonly w: number;
  readonly h: number;
  /** The point of the sheet that goes where the story puts it, and that it turns about: between the feet, a shoulder, a neck. Default [0, 0]. */ readonly anchor?: TypesXY;
  /** For `along`: how much of the sheet, to the right of the anchor, is stretched over the line. The rest runs on beyond its end. Default: all but as much as lies left of the anchor. */ readonly reach?: number;
  /** Paints it, on a sheet of its own that is clear where nothing is painted. `h` is what `hand` made, `params` what the story gave. */
  paint(surface: Surface, h: H, params: any): void;
  /** Paint px for each px of the film. Default: what its largest use needs, up to 2. */ readonly detail?: number;
}
export interface FilmView {
  readonly x?: number;
  readonly y?: number;
  readonly zoom?: number;
}

// film/keys
/** The value at a moment between keys: `keys(t, [[0, 100], [1.2, 400], [1.5, 380, "out"]])`. Before the first key and after the last it stays. Lists blend number by number. */
export function keys<V extends number | readonly number[]>(t: number, list: readonly KeyAt<V>[]): Widen<V>;
/** Seconds, value, and how it gets there from the key before: smoothly unless named otherwise. "hold" keeps the old value until then. */
export type KeyAt<V extends number | readonly number[]> = readonly [seconds: number, value: V, how?: Ease | Exclude<keyof typeof ease, "steps"> | "hold"];
type Widen<V> = V extends number ? number : readonly number[];

// film/show
export interface Tell<N extends string> {
  /** Seconds, stepped to `poses` a second: use it for what is drawn. */ readonly t: number;
  /** The exact seconds: for the camera and for what glides. */ readonly now: number;
  readonly frame: number;
  /** Put a drawing in the picture, over what is there already. `params` are handed to its paint function; each new set of them is another painting. */
  put(name: N, at?: PutAt, params?: Params): void;
  /** Everything put inside moves, turns and grows with it. Groups in groups are joints. */
  group(at: GroupAt, fill: () => void): void;
  /** Where a point of the group being filled lies in the scene: a hand, a mouth, to put something else there. */
  where(point: TypesXY): [number, number];
  /** The long shadows of everything that casts, wherever it is put, laid here. */
  shadows(options?: ShadowOptions): void;
  /** Darkness over all that is there already, with soft holes round the lights. */
  dark(options?: DarkOptions): void;
}
export interface PutAt extends At {
  /** Lay it along a line, as an arm, a neck, a tail or a rope: a shape, or points to pass through. Paint it straight, from its anchor to the right. */ along?: Shape | readonly Point[];
  /** With `along`: repeat the drawing instead of stretching it. */ repeat?: boolean;
  /** Bend it: where each point of the drawing goes, in the drawing's own px. `skin(rig, solve(rig, pose), { bones })` bends it by joints. */ bend?: (p: TypesXY) => readonly [number, number];
  /** Turn into another drawing of the same size as colour soaks through: `at` runs from 0 to 1. */ soak?: SoakOptions & {
    readonly at: number; /** The other drawing. Default: the same one. */
    readonly name?: string;
    readonly params?: Params;
  };
}
export type Params = Readonly<Record<string, unknown>>;
export interface GroupAt extends At {
  /** Share of the camera's movement: below 1 far away, 0 fixed to the screen, above 1 nearer than the scene. For a group that is in no other. */ parallax?: number;
  /** Bend everything in the group as one picture, in the group's own space. */ bend?: (p: TypesXY) => readonly [number, number];
  /** With `bend`: the part of the group's space it fills, [x, y, w, h]. Default: the frame. */ box?: readonly [number, number, number, number];
}
export interface ShadowOptions {
  lean?: number;
  fall?: number;
  color?: Hex;
  opacity?: number; /** Blur of its edge in px. */
  soft?: number; /** A drawing to fill it with instead of the colour, repeated. */
  paint?: string;
}
export interface DarkOptions {
  color?: Hex;
  opacity?: number; /** Where something gives light: x, y, radius, and 0 to 1 how far it clears the dark. */
  lights?: readonly (readonly [x: number, y: number, r: number, strength?: number])[];
}
export interface At {
  /** Where its anchor goes, in the space of the group it is in. */ x?: number;
  y?: number;
  /** Radians, clockwise. */ rotation?: number;
  /** One number, or [across, down]; -1 flips. */ scale?: number | readonly [number, number];
  opacity?: number;
  /** Brighten what is behind instead of covering it: a beam, a glow, dust in light. */ light?: boolean;
  blend?: Blend;
  /** Seen only inside these shapes, given in the space it is put in. */ clip?: Shapes;
  /** Throws a long shadow where `shadows()` is called, from the ground at its own y, or at the y given here. */ casts?: boolean | number;
}
export type Blend = "multiply" | "screen" | "overlay" | "soft-light";

// film/soak
/**
 * Painted sheet `a` turns into `b` as if the new colour soaked through wet paint: a thin stain runs ahead, a ragged front follows
 * the brush, and behind it the paint is wet, then dry. Both are painted once, in the same box, and their strokes never move.
 * In a film use `put(name, { soak })`.
 */
export function soak(stage: Studio, { w, h, a, b, ...o }: SoakOptions & {
  w: number;
  h: number;
  a: (surface: Surface) => void;
  b: (surface: Surface) => void;
}): Soak;
type Studio = {
  readonly scale: number;
  layer(options: {
    w: number;
    h: number;
    seed?: Seed;
  }): Layer;
};
export interface SoakOptions {
  /** Where the colour comes in: a point it spreads from through the painted thing, round corners and along limbs; an angle in radians it runs across at; or a line it runs along. Default: from the left. */
  readonly from?: TypesXY | number | Shape;
  /** Width of the strokes that make its edge, [low, high] in px. Default: by the size of the sheet. */
  readonly brush?: readonly [number, number];
  /** How far behind the front it is still wet, in px. */
  readonly wet?: number;
  /** How ragged the front is: 0 even, 1 as a loaded brush leaves it. Default 1. */
  readonly ragged?: number;
  readonly seed?: Seed;
}
export interface Soak {
  /** Put it on a plane with `plane.sprite(soak.layer, at)`. */ readonly layer: Layer;
  /** 0 shows the first sheet, 1 the second; between them the front has got that share of the way. */ show(share: number): void;
  /** The same as pixels, to bend with `warp` before showing. The buffer is used again by the next call. */ pixels(share: number): Pixels;
}

// animals
export function animal({ x, y, length, pose, build, facing }: AnimalOptions): Animal;
export const animalBuilds: {
  goat: {
    leg: number;
    girth: number;
    neck: number;
    head: number;
    muzzle: number;
    bone: number;
    ear: number;
    earTurn: number;
    tail: number;
    tuft: number;
    horns: number;
    hoof: true;
  };
  fox: {
    leg: number;
    girth: number;
    neck: number;
    head: number;
    muzzle: number;
    bone: number;
    ear: number;
    earTurn: number;
    tail: number;
    tuft: number;
    horns: number;
    hoof: false;
  };
  deer: {
    leg: number;
    girth: number;
    neck: number;
    head: number;
    muzzle: number;
    bone: number;
    ear: number;
    earTurn: number;
    tail: number;
    tuft: number;
    horns: number;
    hoof: true;
  };
  dog: {
    leg: number;
    girth: number;
    neck: number;
    head: number;
    muzzle: number;
    bone: number;
    ear: number;
    earTurn: number;
    tail: number;
    tuft: number;
    horns: number;
    hoof: false;
  };
};
export const animalPoses: {
  stand: {
    pitch: number;
    arch: number;
    neck: number;
    head: number;
    tail: number;
    foreNear: [number, number, number];
    foreFar: [number, number, number];
    hindNear: [number, number, number];
    hindFar: [number, number, number];
  };
  walk: {
    pitch: number;
    arch: number;
    neck: number;
    head: number;
    tail: number;
    foreNear: [number, number, number];
    foreFar: [number, number, number];
    hindNear: [number, number, number];
    hindFar: [number, number, number];
  };
  leap: {
    pitch: number;
    arch: number;
    neck: number;
    head: number;
    tail: number;
    foreNear: [number, number, number];
    foreFar: [number, number, number];
    hindNear: [number, number, number];
    hindFar: [number, number, number];
  };
  run: {
    pitch: number;
    arch: number;
    neck: number;
    head: number;
    tail: number;
    foreNear: [number, number, number];
    foreFar: [number, number, number];
    hindNear: [number, number, number];
    hindFar: [number, number, number];
  };
  gather: {
    pitch: number;
    arch: number;
    neck: number;
    head: number;
    tail: number;
    foreNear: [number, number, number];
    foreFar: [number, number, number];
    hindNear: [number, number, number];
    hindFar: [number, number, number];
  };
  land: {
    pitch: number;
    arch: number;
    neck: number;
    head: number;
    tail: number;
    foreNear: [number, number, number];
    foreFar: [number, number, number];
    hindNear: [number, number, number];
    hindFar: [number, number, number];
  };
};
/** Blend two poses, for in-between frames. */
export function mixPose(a: AnimalPose, b: AnimalPose, t: number): AnimalPose;
/** Pale or strong flat coat, brushed light, far legs hatched in the line's colour, one loose contour. */
export function paintAnimal(s: Surface, a: Animal, { coat, line, shade, cheek, light, halo, lineWidth, seed }: AnimalPaint): void;
export interface Animal {
  body: Shape;
  far: Shape[];
  hooves: Shape[];
  farHooves: Shape[];
  tail: Shape;
  ears: Shape[];
  earInner: Shape;
  horns: Shape[];
  folds: Shape[];
  underside: Shape;
  light: Shape;
  eye: Pt;
  cheek: Pt;
  nose: Pt;
  mouth: Shape;
  length: number;
  at: (u: number, v: number) => Pt;
}
export interface AnimalBuild {
  /** Shares of the body length. */
  leg: number;
  girth: number;
  neck: number;
  head: number;
  muzzle: number;
  bone: number;
  ear: number;
  earTurn: number;
  tail: number;
  tuft: number;
  horns: number;
  hoof: boolean;
}
export interface AnimalOptions {
  /** Where the middle of the body sits, and shoulder-to-rump length in design px. */
  x: number;
  y: number;
  length: number;
  pose?: keyof typeof animalPoses | AnimalPose;
  build?: keyof typeof animalBuilds | AnimalBuild;
  /** 1 faces frame right, -1 frame left. */
  facing?: 1 | -1;
}
export interface AnimalPaint {
  coat: readonly Hex[];
  line: Hex;
  shade?: Hex;
  cheek?: Hex | null;
  light?: Hex; /** Pale rim left between the animal and the ground; null for none. */
  halo?: Hex | null;
  lineWidth?: number;
  seed?: string;
}
export interface AnimalPose {
  pitch: number;
  arch: number;
  neck: number;
  head: number;
  tail: number;
  foreNear: LegPose;
  foreFar: LegPose;
  hindNear: LegPose;
  hindFar: LegPose;
}
type Pt = [number, number];
/** Upper, middle and lower segment, in degrees from straight down; positive swings towards the head. */
export type LegPose = readonly [upper: number, middle: number, lower: number];

// comic
/** The characters lettering() can draw, besides space. */
export const letters: string;
/** Paint a picture into a panel, clipped to it, then draw the border by hand. Marks inside keep the page's paper. */
export function paintPanel(page: Surface, panel: ComicPanel, paint: (surface: Surface, size: {
  w: number;
  h: number;
}) => void, { size, border, borderWidth, seed }?: PanelPaint): void;
export interface LetteringOptions {
  x?: number;
  y?: number;
  size?: number;
  width?: number;
  align?: "left" | "center" | "right";
  leading?: number;
  spacing?: number;
  seed?: Seed;
  loose?: number;
}
export interface PanelOptions extends Rect {
  rows: ReadonlyArray<{
    height: number;
    cells: readonly number[];
  }>;
  gutter?: number;
  slant?: number;
}
export interface PanelPaint {
  size?: {
    w: number;
    h: number;
  };
  border?: Hex | null;
  borderWidth?: number;
  seed?: Seed;
}
export interface SayOptions {
  x: number;
  y: number;
  to?: readonly [number, number] | null;
  kind?: ComicBalloonKind;
  size?: number;
  width?: number;
  line?: Hex;
  fill?: Hex;
  seed?: Seed; /** A panel to keep the balloon inside. */
  within?: Rect;
}
export interface ComicPanel extends Shape, Rect {
}
export type ComicBalloonKind = "speech" | "thought" | "caption";

// creatures
/**
 * A bird from the side. (x, y) is the ground or perch under its feet, height from there to the crown when upright.
 * lean: degrees of the body from upright, towards the beak (40 perching, 75 walking, 90 flying). wing: "folded", "up" or "down".
 * leg, neck, beak and tail are shares of height: a heron is { leg: 0.42, neck: 0.36, beak: 0.2 }, a sparrow the defaults.
 */
export function bird({ x, y, height, facing, lean, wing, leg, neck, beak, tail, plump, look, lift }: BirdOptions): Bird;
/**
 * A four-legged animal from the side, as joints plus rough shapes. (x, y) is the ground under its middle, height its shoulder height.
 * build: a name from BUILDS or your own numbers over one: { like: "dog", ear: 0.4 }. stance: a name from STANCES or an object over one.
 * facing: 1 looks towards frame right, -1 left. lift raises it off the ground by that many px.
 */
export function quadruped({ x, y, height, build, stance, facing, lift }: QuadrupedOptions): Quadruped;
export interface Bird extends Record<"body" | "head" | "neck" | "tail" | "wing" | "belly", Shape> {
  joints: {
    shoulder: CreaturesPt;
    centre: CreaturesPt;
  };
  hips: CreaturesPt[];
  beak: {
    upper: Shape;
    lower: Shape;
  };
  legs: Shape[];
  feet: CreaturesPt[];
  eye: CreaturesPt;
  cheek: CreaturesPt;
  wingRoot: CreaturesPt;
  headAt: (u: number, v: number) => CreaturesPt;
}
export interface BirdOptions {
  x: number;
  y: number;
  height: number;
  facing?: 1 | -1;
  lean?: number;
  wing?: "folded" | "up" | "down";
  leg?: number;
  neck?: number;
  beak?: number;
  tail?: number;
  plump?: number;
  look?: number;
  lift?: number;
}
export interface Quadruped extends Record<CreaturesLeg | "body" | "neck" | "head" | "earNear" | "earFar" | "tail", Shape> {
  trunk?: Shape;
  feet: Record<CreaturesLeg, Shape>;
  joints: {
    shoulder: CreaturesPt;
    hip: CreaturesPt;
    legs: Record<CreaturesLeg, CreaturesPt[]>;
  };
  eye: CreaturesPt;
  cheek: CreaturesPt;
  nose: CreaturesPt;
  mouth: CreaturesPt[];
  headAt: (along: number, up: number) => CreaturesPt;
}
export interface QuadrupedOptions {
  x: number;
  y: number;
  height: number;
  build?: string | (Partial<QuadrupedBuild> & {
    like?: string;
  });
  stance?: string | (Partial<QuadrupedStance> & {
    like?: string;
  });
  facing?: 1 | -1;
  lift?: number;
}
type CreaturesPt = [number, number];
type CreaturesLeg = "frontNear" | "frontFar" | "hindNear" | "hindFar";
export interface QuadrupedBuild {
  length: number;
  girth: number;
  leg: number;
  neck: number;
  neckWide: number;
  head: number;
  skull: number;
  muzzle: number;
  ear: number;
  tail: number;
  foot: number;
  round?: number;
  trunk?: number;
}
export interface QuadrupedStance extends Record<CreaturesLeg, readonly number[]> {
  pitch: number;
  neck: number;
  nose: number;
}

// landscape
/** A heaped cloud: a melted body, chalk rubbed over the lit heads, and arcs drawn loosely round some of them. */
export function paintCloud(s: Surface, { x, y, w, h, color, chalk, line, seed }: CloudOptions): void;
/** Rolling land worked over along its own fall. Returns the ridges, back to front. */
export function paintLand(s: Surface, { area, ground, ridges, relief, paper, chalk, lines, flowers, seed }: LandOptions): Ridge[];
/** Air worked over in patches, then weather. Returns the clouds painted, so a scene can place things round them. */
export function paintSky(s: Surface, { area, air, clouds, cover, cloud, chalk, lines, wind, seed }: SkyOptions): Rect[];
export type CloudKind = "heaped" | "streaked" | "scattered" | "soft" | "none";
export interface CloudOptions {
  /** Middle of the cloud's foot. */ x: number;
  y: number;
  w: number;
  h?: number;
  color: readonly Hex[];
  chalk?: Hex;
  line?: Hex | readonly Hex[] | null;
  seed?: Seed;
}
export interface LandOptions {
  /** From the highest ground to the foot of the page. */ area: Rect;
  /** Two colours or more, dark to light. */ ground: readonly Hex[];
  /** Ridges, back to front. Default from the seed, 2 to 4. */ ridges?: number;
  /** 0 flat to 1 steep. Default from the seed. */ relief?: number;
  /** Bare paper left along the furthest crest. Pass null for none. */ paper?: Hex | null;
  /** Rubbed marks. Default: lights and darks of the ground. */ chalk?: readonly Hex[];
  /** Colours of loose lines over the swells. Default none. */ lines?: readonly Hex[];
  /** Colours of flower drifts. Default none. */ flowers?: readonly Hex[];
  seed?: Seed;
}
/** One ridge: stand things on it with crest(x). */
export interface Ridge {
  shape: Shape;
  crest: (x: number) => number;
}
export interface SkyOptions {
  /** Where the sky is painted; let it run a little past the page and the horizon. */ area: Rect;
  /** Two colours or more, the main one first. */ air: readonly Hex[];
  /** What the brief's weather asks for. Left out, the seed picks one. */ clouds?: CloudKind;
  /** How much cloud, 0 to 1. Default from the seed. */ cover?: number;
  cloud?: readonly Hex[];
  chalk?: Hex;
  /** Colours of the loose drawn lines. Default: taken from the air. An empty list leaves them out. */ lines?: readonly Hex[];
  /** Direction the air moves, in radians. Default from the seed. */ wind?: number;
  seed?: Seed;
}

// objects
/** Fans of blades from one root; roots at the given points. */
export function paintGrass(s: Surface, roots: readonly (readonly [number, number])[], { height, color, width, seed }: {
  height: number;
  color: Color;
  width?: number;
  seed?: Seed;
}): void;
/** A drawn house, never quite square. Returns the window centres, for lamps, cats and washing lines. */
export function paintHouse(s: Surface, { x, y, w, h, wall, roof, line, glass, floors, bays, top, side, door, shutters, seed, lineWidth }: HouseOptions): ObjectsPt[];
/** (x, y) is the foot of the trunk. */
export function paintTree(s: Surface, { x, y, height: H, leaf, bark, light, line, kind, lean, seed }: TreeOptions): void;
export interface HouseOptions {
  x: number;
  y: number;
  w: number;
  h: number;
  wall: readonly Hex[];
  roof: readonly Hex[];
  line: Hex;
  glass?: Color;
  floors?: number;
  bays?: number; /** "gable", "hip" or "flat". */
  top?: "gable" | "hip" | "flat"; /** Width of a visible side wall, as a share of w; negative puts it on the left. */
  side?: number;
  door?: Hex | null;
  shutters?: Hex | null;
  seed?: Seed;
  lineWidth?: number;
}
export interface TreeOptions {
  x: number;
  y: number;
  height: number;
  leaf: readonly Hex[];
  bark?: readonly Hex[];
  light?: Hex;
  line?: Hex | null; /** "round" crown of clumps, "tall" cypress, "bare" branches. */
  kind?: "round" | "tall" | "bare";
  lean?: number;
  seed?: Seed;
}
type ObjectsPt = [number, number];

// portrait
/** Skin, shade, features and jaw line of one head. Paint the neck before and hair after. */
export function paintFace(s: Surface, h: Head, { skin, line, iris, lips, brow, smile, open, gaze, age, light, lineWidth, seed }: FacePaint): void;
/** A small whole person for scenes, back limbs first. Add hats, bags and skirts over it. */
export function paintFigure(s: Surface, f: Figure, { skin, line, top, bottom, hair, shoes, lineWidth, seed }: FigurePaint): void;
export interface FacePaint {
  skin: Skin;
  line: Hex;
  iris?: Hex;
  lips?: Hex;
  brow?: Hex;
  /** -1 sad to 1 smiling. */ smile?: number;
  /** 0 closed to 1 wide open. */ open?: number;
  /** Where the eyes look, -1 to 1 across. */ gaze?: number;
  /** 0 young to 1 old: creases at the eyes, mouth and brow. */ age?: number;
  /** Side the light comes from. */ light?: "left" | "right";
  lineWidth?: number;
  seed?: string;
}
export interface FigurePaint {
  skin: Skin;
  line: Hex;
  top: readonly Hex[];
  bottom: readonly Hex[];
  hair: Hex;
  shoes?: Hex;
  lineWidth?: number;
  seed?: string;
}

// math
export const clamp: (v: number, a?: number, b?: number) => number;
export const lerp: (a: number, b: number, t: number) => number;
export function makeRng(seed: string | number): Rng;
export const smoothstep: (a: number, b: number, v: number) => number;
export interface Rng {
  (): number;
  range(lo: number, hi: number): number;
  pick<T>(list: readonly T[]): T;
  sign(): 1 | -1;
}

// oil
/** One direction field from everything that moves the paint: a base, whirls and lines to run along. Use it as `flow` of oil, wash and hatch, or as `angle` of h.brush. */
export function currents({ base, swirls, along, wave, size, seed }?: CurrentOptions): (x: number, y: number) => number;
export interface CurrentOptions {
  /** The way everything runs where nothing else pulls: radians, or a field. */ base?: number | ((x: number, y: number) => number);
  /** Whirls: centre, radius of their pull, and which way they turn. draw: 0 runs round, towards 1 it spirals in, below 0 out. */ swirls?: readonly {
    x: number;
    y: number;
    r: number;
    turn?: 1 | -1;
    draw?: number;
    pull?: number;
  }[];
  /** Lines the flow runs along, in the direction they are drawn: a shore, a road, a back, a wisp. reach: px. */ along?: readonly {
    line: Shape;
    reach: number;
    pull?: number;
  }[];
  /** How far the base wanders, in radians, and the size of its waves in px. */ wave?: number;
  size?: number;
  seed?: string | number;
}

// palettes
export const palettes: Record<"night-harbour" | "desert-noon" | "winter-shore" | "deep-water" | "lamplight-room" | "city-candy" | "ink-and-one-red", Palette>;
/** Skin washes from very light to very deep. shadow is the hatched shade, flush the cheek. Shift with tint() for the scene's light. */
export const skins: readonly Skin[];
export interface Palette {
  paper: Hex;
  air: Hex[];
  mass: Hex[];
  subject: Hex[];
  shade: Hex;
  glow: Hex;
  deep: Hex;
  line: Hex;
  loop: Hex[];
  chalk: Hex[];
  accent: Hex[];
}
export interface Skin {
  base: Hex[];
  shadow: Hex;
  flush: Hex;
}

// people
/**
 * A posed person as joints plus rough limb shapes. (x, y) is the ground point under the hips.
 * Limb angles are absolute degrees from straight down; positive swings towards frame right.
 * seat: hip height above y in px for a seated or perched figure; otherwise the lowest foot rests on y.
 */
export function figure({ x, y, height, heads, build, lean, turn, tilt, nod, shoulders, hips, armL, armR, legL, legR, seat }: FigureOptions): Figure;
/**
 * Head landmarks. (x, y) is the head's centre, size its height crown to chin.
 * turn: -0.8 (towards frame left) to 0.8 (right), 0 is front. tilt: degrees, clockwise. nod: -1 up to 1 down.
 */
export function head({ x, y, size, turn, tilt, nod, jaw, cheeks }: HeadOptions): Head;
export interface FigureOptions {
  x: number;
  y: number;
  height: number;
  heads?: number;
  build?: number;
  lean?: number;
  turn?: number;
  tilt?: number;
  nod?: number;
  shoulders?: number;
  hips?: number;
  armL?: Pair;
  armR?: Pair;
  legL?: Pair;
  legR?: Pair;
  seat?: number;
}
export interface Figure extends Record<FigurePart, Shape> {
  headSize: number;
  joints: Record<Joint, PeoplePt>;
  head: Head;
}
export interface HeadOptions {
  x: number;
  y: number;
  size: number;
  turn?: number;
  tilt?: number;
  nod?: number;
  jaw?: number;
  cheeks?: number;
}
export interface Head {
  size: number;
  turn: number;
  tilt: number;
  at: (u: number, v: number) => PeoplePt;
  skull: Shape;
  eyes: {
    left: PeoplePt;
    right: PeoplePt;
    width: number;
    farScale: number;
    far: "left" | "right";
  };
  brows: {
    left: PeoplePt;
    right: PeoplePt;
  };
  nose: {
    bridge: PeoplePt;
    tip: PeoplePt;
    base: PeoplePt;
  };
  mouth: {
    centre: PeoplePt;
    left: PeoplePt;
    right: PeoplePt;
  };
  cheeks: {
    left: PeoplePt;
    right: PeoplePt;
  };
  ears: {
    left: PeoplePt;
    right: PeoplePt;
    hidden: "left" | "right" | null;
  };
  crown: PeoplePt;
  chin: PeoplePt;
  nape: PeoplePt;
  hairline: PeoplePt;
}
type Pair = readonly [number, number];
export type FigurePart = "neck" | "torso" | "armL" | "armR" | "handL" | "handR" | "legL" | "legR" | "footL" | "footR";
type Joint = "neck" | "shL" | "shR" | "elL" | "elR" | "wrL" | "wrR" | "pelvis" | "hipL" | "hipR" | "knL" | "knR" | "anL" | "anR";
type PeoplePt = [number, number];

// shapes
export function bounds(shapes: Shape | readonly Shape[]): {
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
};
export function inside(shape: Shape, x: number, y: number): boolean;
export function resample(shape: Shape, step: number): Shape;

// types
export type TypesXY = readonly [number, number];

// video/read
export function openVideo(file: Blob, options?: ReadOptions): Promise<VideoSource>;
export interface ReadOptions {
  /** Pictures per second to read. Default: the clip's own rate, snapped to a common one, at most 60. */
  fps?: number;
  /** Shrink pictures so the longer side is at most this many px. */
  maxSide?: number;
  /** Seconds. */
  from?: number;
  to?: number;
}
export interface VideoSource {
  /** Upright size, after any rotation stored in the file. */
  readonly width: number;
  readonly height: number;
  readonly fps: number;
  readonly frames: number;
  /** The picture on screen at (n + 0.5) / fps seconds, so a phone clip with an uneven frame rate lands on an even grid. Any order; calls are answered one at a time. */
  frame(n: number): Promise<ImageBitmap>;
  close(): void;
}

// beast
/**
 * A horse or a capybara, painted and jointed, for `stage.actor`. Its side view walks, trots and gallops; its front view
 * gallops at the viewer. Make it larger with the actor's scale as it comes near, and paint it at the largest size needed.
 */
export function beast(stage: BeastStudio, options: BeastOptions): Beast;
export interface Beast {
  readonly sheet: PoseSheet;
  readonly clips: Readonly<Record<string, Clip>>;
  /** Px the ground travels in one round of a clip, so that feet do not skate. */
  readonly stride: Readonly<Record<string, number>>;
}
export type BeastBuild = "horse" | "capybara";
export type BeastClip = "stand" | "walk" | "trot" | "gallop" | "sit";
export interface BeastOptions {
  readonly build: BeastBuild;
  /** Px from the ground to the top of the back. */
  readonly height: number;
  /** "side" faces right. "front" comes at the viewer; a number turns it that many radians from there, up to 0.9, towards the right. */
  readonly view?: "side" | "front" | number;
  /** Which movements to paint. Fewer is quicker. "sit" is for the side view. */
  readonly clips?: readonly BeastClip[];
  readonly coat?: readonly Hex[];
  /** The colour hatched into the shadows. */
  readonly shade?: Hex;
  /** Chalk rubbed over the lit side. */
  readonly light?: Hex;
  /** Mane and tail of a horse. */
  readonly mane?: readonly Hex[];
  readonly hoof?: readonly Hex[];
  readonly line?: Hex;
  /** Ticks, or frames of a loop, that each drawing is held. */
  readonly holds?: number;
  readonly boil?: number;
  readonly bare?: number | {
    readonly steps: number;
    readonly angle?: number;
  };
  readonly seed?: Seed;
}
type BeastStudio = {
  readonly scale: number;
  layer(options: {
    w: number;
    h: number;
    seed?: Seed;
  }): Layer;
};

// boil
/** The redraw to show at a tick of a 60 Hz world. */
export const boilAt: (tick: number, { states, rate, offset }?: BoilOptions) => number;
/**
 * Which redraw each frame of a loop shows. Holds divide the loop evenly, and the last hold never shows the
 * same line as the first, so the join is as lively as any other change.
 */
export function boilPlan(frames: number, { states, rate, fps, offset }?: BoilOptions): number[];
/**
 * The same line drawn again by the same hand. Points move by at most `amount` px along a slow, smooth offset,
 * so pressure, breaks and grain can keep their seed while the line itself breathes. Variant 0 is the original.
 */
export function redraw(shape: Shape, variant: number, { amount, seed, span }?: {
  amount?: number;
  seed?: Seed;
  span?: number;
}): Shape;
export interface BoilOptions {
  states?: number; /** Redraws a second. */
  rate?: number;
  fps?: number;
  offset?: number;
}

// camera
/** Moves a camera's x and y, the world point at the view's top left, to keep a target centred. */
export function follower(at: {
  x: number;
  y: number;
}, view: {
  width: number;
  height: number;
}): Follower;
export interface Follower {
  follow: Camera["follow"];
  /** One 60 Hz tick towards the target. */
  tick(): void;
  /** Go to the target at once. */
  snap(): void;
}

// clip
/** Throws unless a repeating clip fits a whole number of times into a loop. */
export function assertCloses(name: string, clip: Clip, frames: number): void;
export function clipLength(clip: Clip, name?: string): number;
/** The pose a clip shows `tick` ticks after it started. A clip that does not repeat stays on its last pose. */
export function poseAt(clip: Clip, tick: number): string;

// clock
/** Turns displayed time into whole 1/60 s steps. A long stall is dropped, not replayed. */
export function fixedClock(maxSteps?: number): {
  steps(milliseconds: number): number;
  reset(): void;
};
export const MAX_STEPS = 6;
export const STEP: number;

// collide
export const contains: (c: Collider, x: number, y: number) => boolean;
/** The shortest move that takes `a` out of `b`, or null when they do not overlap. Touching is not overlapping. */
export function overlap(a: Collider, b: Collider): {
  x: number;
  y: number;
} | null;
/** Move a shape through solids, sliding along what it meets. Returns the shape's new x and y. */
export function slide(body: Collider, dx: number, dy: number, solids: readonly Solid[]): Moved;
/** First contact when `a` moves by (dx, dy): the share of the move covered, and the surface's direction. Nothing is tunnelled through. */
export function sweep(a: Collider, dx: number, dy: number, b: Collider): Hit | null;
export interface Hit {
  readonly at: number;
  readonly nx: number;
  readonly ny: number;
}
export interface Moved {
  readonly x: number;
  readonly y: number;
  readonly hits: readonly {
    readonly solid: Solid;
    readonly nx: number;
    readonly ny: number;
  }[];
  readonly grounded: boolean;
}
export interface Solid {
  readonly shape: Collider; /** Stands on top, passes through from below and the sides. */
  readonly oneWay?: boolean;
}

// cover
/** Any moving shape as the edge between two scenes: the next one shows inside it. Given how far the change is, 0 to 1, in stage px. */
export type Opening = (progress: number) => Shapes;
/** wipe: broad brush strokes sweep across. bloom: the next scene soaks through like wet paint. */
export type Transition = "cut" | "fade" | "wipe" | "bloom";

// cut
/**
 * Cuts a moving sprite to shapes that stay where they are, such as the rim of a mug it hides behind. Returns a layer to
 * show in place of the whole one. `inside: false` keeps what lies outside the shapes instead.
 */
export function cutter(stage: CutStudio): (layer: Layer, at: Placed, shapes: Shapes, options?: {
  inside?: boolean;
}) => Layer;
/** Lays a flat painting on a tilted surface, such as a sheet of paper in real footage, by its four corners. */
export function onto(stage: CutStudio & Pick<Stage, "width" | "height">, painting: Layer, corners: Corners, { plane }: {
  plane: Plane;
}): Onto;
export interface Onto {
  readonly sprite: Sprite;
  /** Move the four corners, in the plane's px. */
  to(corners: Corners): void;
  /** Read the painting again after painting more on it. */
  refresh(): void;
}
type CutStudio = Pick<Stage, "scale" | "layer">;
type Placed = Pick<Sprite, "x" | "y" | "rotation" | "scaleX" | "scaleY" | "anchor">;
export type Corners = readonly [topLeft: readonly [number, number], topRight: readonly [number, number], bottomRight: readonly [number, number], bottomLeft: readonly [number, number]];

// ease
export const ease: {
  readonly linear: Ease;
  readonly in: Ease;
  readonly out: Ease;
  readonly inOut: Ease;
  readonly cubicIn: Ease;
  readonly cubicOut: Ease;
  readonly cubicInOut: Ease;
  /** Pulls back before it goes: anticipation. */
  readonly anticipate: Ease;
  /** Goes past and returns: settle. */
  readonly settle: Ease;
  /** Moves in n jumps, like poses held on paper. */
  readonly steps: (n: number) => Ease;
};
export type Ease = (t: number) => number;

// footage
/** Real video as a layer: paint planes below and above it as usual. */
export function footage(stage: Pick<Stage, "width" | "height" | "scale" | "layer">, source: FrameSource, { plane, box, fit, from, speed, after, ahead }: FootageOptions): Footage;
export interface Footage {
  readonly sprite: Sprite;
  /** Put up the picture for a moment of the film. A loop, film or export waits until that exact picture is there. */
  at(seconds: number): void;
  /** Which picture belongs to a moment. */
  frameAt(seconds: number): number;
  remove(): void;
}
export interface FootageOptions {
  readonly plane: Plane;
  /** Where the picture lies on the plane. Default: the whole stage. */
  readonly box?: {
    readonly x: number;
    readonly y: number;
    readonly w: number;
    readonly h: number;
  };
  /** cover fills the box and crops; contain shows everything. */
  readonly fit?: "cover" | "contain";
  /** Second of the clip that plays at second 0. */
  readonly from?: number;
  readonly speed?: number;
  /** After the last picture. Default: hold it. */
  readonly after?: "hold" | "repeat";
  /** Pictures fetched ahead of the one on show. */
  readonly ahead?: number;
}
/** A clip that can give any of its pictures by number, the same picture every time. */
export interface FrameSource {
  readonly width: number;
  readonly height: number;
  readonly fps: number;
  readonly frames: number;
  /** Picture n, counted from 0 in the order it is seen. */
  frame(n: number): Promise<ImageBitmap | VideoFrame | ImageData>;
  close(): void;
}

// gait
/** A bird from the side, facing right, its body centred on (x, y). size is the body's length. Wings are drawn raised in the rest pose. */
export function birdRig({ x, y, size, wing, neck, legs }: {
  x: number;
  y: number;
  size: number;
  wing?: number;
  neck?: number;
  legs?: number;
}): {
  rig: Skeleton<BirdJoint>;
  flap: (phase: number, { power, tuck }?: {
    power?: number;
    tuck?: number;
  }) => Pose<BirdJoint>;
  walk: Gait<BirdJoint>;
};
/** Evenly spaced poses round a cycle, named prefix0, prefix1 and so on, with the clip that plays them. */
export function cycle<J extends string, N extends string>(prefix: N, count: number, holds: number, pose: (phase: number) => Pose<J>): {
  poses: Record<`${N}${number}`, Pose<J>>;
  clip: {
    poses: `${N}${number}`[];
    holds: number;
    repeat: true;
  };
};
/** Where a foot is at a phase, relative to its rest place. */
export function footPath(phase: number, { stride, lift, planted }: {
  stride: number;
  lift: number;
  planted?: number;
}): {
  x: number;
  y: number;
  down: boolean;
  swing: number;
};
/** Px the ground travels in one cycle, so that planted feet do not skate. */
export const groundPerCycle: (g: {
  stride: number;
  planted?: number;
}) => number;
/** A person seen from the side, facing right, standing on (x, y). heads is the height counted in heads. */
export function personRig({ x, y, height, heads }: {
  x: number;
  y: number;
  height: number;
  heads?: number;
}): {
  rig: Skeleton<PersonJoint>;
  walk: Gait<PersonJoint>;
  run: Gait<PersonJoint>;
};
/**
 * A four-legged animal from the side, facing right, standing with its middle over (x, y).
 * height is ground to back; the proportions make it a horse, cat, dog, cow, mouse or something new.
 */
export function quadrupedRig({ x, y, height, length, legs: legShare, neck, neckAngle, head, tail, far }: {
  x: number;
  y: number;
  height: number;
  length?: number;
  legs?: number;
  neck?: number;
  neckAngle?: number;
  head?: number;
  tail?: number;
  far?: number;
}): {
  rig: Skeleton<QuadrupedJoint>;
  walk: {
    legs: Leg<QuadrupedJoint>[];
    stride: number;
    lift: number;
    planted: number;
    body: (p: number) => {
      hips: {
        y: number;
      };
      armFar?: number | Turn | undefined;
      armNear?: number | Turn | undefined;
      chest?: number | Turn | undefined;
      foreFootFar?: number | Turn | undefined;
      foreFootNear?: number | Turn | undefined;
      head?: number | Turn | undefined;
      hindFootFar?: number | Turn | undefined;
      hindFootNear?: number | Turn | undefined;
      hockFar?: number | Turn | undefined;
      hockNear?: number | Turn | undefined;
      neck?: number | Turn | undefined;
      tail?: number | Turn | undefined;
      tailEnd?: number | Turn | undefined;
      thighFar?: number | Turn | undefined;
      thighNear?: number | Turn | undefined;
      wristFar?: number | Turn | undefined;
      wristNear?: number | Turn | undefined;
    };
  };
  trot: {
    legs: Leg<QuadrupedJoint>[];
    stride: number;
    lift: number;
    planted: number;
    body: (p: number) => {
      hips: {
        y: number;
      };
      armFar?: number | Turn | undefined;
      armNear?: number | Turn | undefined;
      chest?: number | Turn | undefined;
      foreFootFar?: number | Turn | undefined;
      foreFootNear?: number | Turn | undefined;
      head?: number | Turn | undefined;
      hindFootFar?: number | Turn | undefined;
      hindFootNear?: number | Turn | undefined;
      hockFar?: number | Turn | undefined;
      hockNear?: number | Turn | undefined;
      neck?: number | Turn | undefined;
      tail?: number | Turn | undefined;
      tailEnd?: number | Turn | undefined;
      thighFar?: number | Turn | undefined;
      thighNear?: number | Turn | undefined;
      wristFar?: number | Turn | undefined;
      wristNear?: number | Turn | undefined;
    };
  };
  /** The back folds and opens, and all four feet leave the ground. */
  gallop: {
    legs: Leg<QuadrupedJoint>[];
    stride: number;
    lift: number;
    planted: number;
    body: (p: number) => {
      hips: {
        y: number;
        rotate: number;
      };
      chest: number;
      armFar?: number | Turn | undefined;
      armNear?: number | Turn | undefined;
      foreFootFar?: number | Turn | undefined;
      foreFootNear?: number | Turn | undefined;
      head?: number | Turn | undefined;
      hindFootFar?: number | Turn | undefined;
      hindFootNear?: number | Turn | undefined;
      hockFar?: number | Turn | undefined;
      hockNear?: number | Turn | undefined;
      neck?: number | Turn | undefined;
      tail?: number | Turn | undefined;
      tailEnd?: number | Turn | undefined;
      thighFar?: number | Turn | undefined;
      thighNear?: number | Turn | undefined;
      wristFar?: number | Turn | undefined;
      wristNear?: number | Turn | undefined;
    };
  };
};
/** One moment of a walk, trot or run: feet follow the ground, knees follow the feet, and the body sinks when a planted leg is at full stretch. */
export function stepPose<J extends string>(rig: Skeleton<J>, gait: Gait<J>, phase: number): Pose<J>;
export type BirdJoint = "body" | "neck" | "head" | "tail" | `${"wing" | "wrist" | "tip" | "leg" | "shank"}${"Near" | "Far"}`;
export interface Gait<J extends string> {
  readonly legs: readonly Leg<J>[];
  /** Px a planted foot slides back under the body, facing right. */
  readonly stride: number;
  readonly lift: number;
  /** Share of the cycle each foot is planted: about 0.6 walking, 0.35 running. */
  readonly planted?: number;
  /** Extra turns and shifts for the rest of the body, by phase. */
  readonly body?: (phase: number) => Pose<J>;
}
export interface Leg<J extends string> {
  readonly bones: readonly [upper: J, lower: J];
  /** A paw, hoof or shoe below the shin. It stays level on the ground and trails in the air. */
  readonly foot?: J;
  /** Which side the knee bends to: 1 or -1. */
  readonly bend: 1 | -1;
  /** Share of the cycle this leg runs ahead of the first. */
  readonly offset: number;
}
export type PersonJoint = "hips" | "chest" | "head" | "armFar" | "handFar" | "armNear" | "handNear" | "thighFar" | "shinFar" | "footFar" | "thighNear" | "shinNear" | "footNear";
export type QuadrupedJoint = "hips" | "chest" | "neck" | "head" | "tail" | "tailEnd" | `${"thigh" | "hock" | "hindFoot" | "arm" | "wrist" | "foreFoot"}${"Near" | "Far"}`;

// gesture
/** `pointer` is `input.pointer`, or `{ ...input.pointer, x: worldX, y: worldY }` to drag in the world. */
export function drag(before: Drag, pointer: PointerNow, { slack }?: {
  slack?: number;
}): Drag;
export const noDrag: Drag;
export const noRub: Rub;
/** For wiping, scratching, polishing, petting and warming. `size` is the width rubbed, in px. */
export function rub(before: Rub, pointer: PointerNow, area: Collider, { size }?: {
  size?: number;
}): Rub;
/** A pointer drag, JSON-safe. Keep it in the state and pass it back on every step. */
export interface Drag {
  readonly active: boolean; /** Where it began. */
  readonly fromX: number;
  readonly fromY: number;
  readonly x: number;
  readonly y: number; /** Movement on this step. */
  readonly dx: number;
  readonly dy: number; /** Furthest it has been from its start. */
  readonly reach: number;
  readonly ticks: number;
  readonly ended: boolean; /** It ended without moving: a tap. */
  readonly tap: boolean;
}
/** Rubbing over an area: how much of it has been covered, how far the pointer went, and how often it turned back. JSON-safe. */
export interface Rub {
  readonly cells: readonly number[];
  readonly covered: number;
  readonly travel: number;
  readonly turns: number;
  readonly last: readonly [number, number] | null;
  readonly way: readonly [number, number];
}
interface PointerNow {
  readonly x: number;
  readonly y: number;
  readonly down: boolean;
  readonly pressed: boolean;
}

// input
/**
 * Input as named actions. Presses queue until a tick reads them, so a tap shorter than a frame is never lost:
 * it is held and pressed for one tick and released on the next.
 */
export function controls<A extends string>(actions: Actions<A>): Controls<A>;
/** Connect a canvas and its window to controls. Returns the function that disconnects them. */
export function listen<A extends string>(to: Controls<A>, canvas: HTMLCanvasElement, size: {
  width: number;
  height: number;
}): () => void;
/** Action names to KeyboardEvent.code values and "pointer". */
export type Actions<A extends string> = Readonly<Record<A, readonly string[]>>;
export interface Controls<A extends string> {
  readonly state: InputState<A>;
  key(code: string, down: boolean): boolean;
  pointer(x: number, y: number, down?: boolean): void;
  press(action: A): void;
  release(action: A): void;
  releaseAll(): void;
  /** Take the next tick's input. Call once before each step. */
  tick(camera?: {
    x: number;
    y: number;
    zoom?: number;
    width?: number;
    height?: number;
  }): void;
}

// interact
/**
 * What a body meets on one step. Changes nothing, so the state stays the only memory.
 * `use` is the action's press; `touch` is a pointer press in world coordinates and reaches only spots the body is in,
 * unless `touchAnywhere` is set.
 */
export function meet(spots: readonly Spot[], { body, before, use, touch, touchAnywhere }: {
  body: Collider;
  before?: readonly string[];
  use?: boolean;
  touch?: {
    x: number;
    y: number;
  } | null;
  touchAnywhere?: boolean;
}): Meeting;
export interface Meeting {
  /** Spots the body is in now. Keep this in the state and pass it back on the next step. */
  readonly inside: readonly string[];
  readonly entered: readonly string[];
  readonly left: readonly string[];
  /** The spot that would answer: the nearest one in reach. */
  readonly focus: string | null;
  /** The spot used on this step, by the action or by touching it. */
  readonly used: string | null;
}
export interface Spot {
  readonly id: string;
  readonly area: Collider;
  readonly enabled?: boolean;
}

// keep
/** Opens a saved character for `stage.actor`. Takes the file, its text, or its parsed JSON, which a page opened from disk can import. */
export function loadCharacter<C extends Character = Character>(stage: Pick<Stage, "scale">, saved: Blob | string | object): Promise<C>;
/**
 * Keeps a character as one file, so that it looks the same in another project, whatever that project's seed. The file holds
 * its finished drawings: it plays the clips it has, and new poses need the code that made it. Save it from a stage whose
 * scale is the largest it will be shown at.
 */
export function saveCharacter(stage: Pick<Stage, "scale">, character: Character): Promise<Blob>;
/** What `stage.actor` needs of a character. Anything else kept beside it, such as a stride, is saved too if it is plain data. */
export interface Character {
  readonly sheet: PoseSheet;
  readonly clips: Readonly<Record<string, Clip>>;
}

// loop
/** Left edges at which to draw a strip that repeats every `length` px so that it covers `view` px. */
export function repeats(shift: number, length: number, view: number): number[];
/** Cyclic motion through a list of values, passing smoothly through each at even steps. */
export function through(values: readonly number[], phase: number): number;
/** Position of a thing that crosses from `from` to `to` and re-enters, `turns` times a loop. `alpha` fades both ends. */
export function travel(phase: number, { from, to, turns, offset, fade }: {
  from: number;
  to: number;
  turns?: number;
  offset?: number;
  fade?: number;
}): {
  at: number;
  alpha: number;
};
/** Wandering motion from -1 to 1 that ends where it began: wind, hover, drifting smoke. */
export function wander(seed: Seed, { detail }?: {
  detail?: number;
}): (phase: number, offset?: number) => number;
/** A sine that closes with the loop. */
export const wave: (phase: number, turns?: number, offset?: number) => number;

// morph
/**
 * One painted thing turning into another, as poses for `stage.actor`. Both are painted once, at rest. In between, each
 * keeps its own paint, bent to the outline of the moment, and the second shows through the first patch by patch;
 * the contour is drawn afresh for every drawing.
 */
export function morph(stage: {
  readonly scale: number;
  layer(options: {
    w: number;
    h: number;
    seed?: Seed;
  }): Layer;
}, { box, anchor, from, to, steps, pins, width, boil, seed }: MorphOptions): {
  sheet: PoseSheet;
  clips: {
    change: Clip;
    back: Clip;
  };
  pose(t: number): string;
};
/** Two closed outlines cut into the same number of points, each beside the point it becomes. */
export function outlines(a: Shape, b: Shape, { count, pins }?: {
  count?: number;
  pins?: readonly (readonly [Vec, Vec])[];
}): [XY[], XY[]];
export interface MorphOptions {
  readonly box: {
    readonly w: number;
    readonly h: number;
  };
  readonly anchor: readonly [number, number];
  readonly from: MorphSide;
  readonly to: MorphSide;
  /** Drawings from one to the other, both ends included. */
  readonly steps?: number;
  /** Points that must become each other: [on the first outline, on the second]. Use them when a mouth must become a door. */
  readonly pins?: readonly (readonly [Vec, Vec])[];
  readonly width?: number;
  readonly boil?: number;
  readonly seed?: Seed;
}
/** One of the two things: its closed outline, its paint, and the lines inside it. */
export interface MorphSide {
  readonly shape: Shape;
  readonly fill: (surface: Surface) => void;
  readonly line?: Hex;
  /** Drawn inside. The first thing's lines are taken back as the second thing's draw themselves. */
  readonly lines?: readonly Shape[];
}
type XY = [number, number];

// pigments
/**
 * Takes colours out of a finished, moving picture one at a time and puts them back. Each part of the picture belongs to
 * the named colour nearest to it; lifting that colour uncovers the paper beneath. Colours near no name always stay.
 */
export function pigments<N extends string>(stage: Pick<Stage, "width" | "height" | "canvas" | "plane" | "layer">, colours: Readonly<Record<N, Hex | readonly Hex[]>>, { from, except, stain, reach, seed }?: PigmentOptions): Pigments<N>;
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

// puppet
/**
 * A jointed character as a pose sheet for `stage.actor`. The paint of each part is made once and bent, so its
 * blotches stay on the subject in every pose; the contour is drawn afresh for each pose, as a hand would.
 */
export function puppet<J extends string, P extends string, N extends string>(stage: {
  readonly scale: number;
  layer(options: {
    w: number;
    h: number;
    seed?: Seed;
  }): Layer;
}, { rig, box, anchor, parts, poses, ink, boil, seed, bare }: PuppetOptions<J, P, N>): PoseSheet;
export interface Part<J extends string> extends Bind<J> {
  /** Paint this part as it stands in the rest pose. Done once; poses bend the finished paint. */
  readonly fill: (surface: Surface) => void;
}
export interface PuppetOptions<J extends string, P extends string, N extends string> {
  readonly rig: Skeleton<J>;
  readonly box: {
    w: number;
    h: number;
  };
  readonly anchor: readonly [number, number];
  /** Back to front. */
  readonly parts: Readonly<Record<P, Part<J>>>;
  readonly poses: Readonly<Record<N, Pose<J>>>;
  /** Draw lines and small marks for one pose, over the bent paint. `on(part, shape)` carries a rest-pose shape along with a part. */
  readonly ink?: (surface: Surface, on: (part: P, shape: Shape) => Shape, solved: Solved<J>, pose: N) => void;
  readonly boil?: number;
  readonly seed?: Seed;
  /** Lets `actor.paint` take the paint off and leave the lines: how many steps that takes, and the way it leaves, in radians. Default way: in patches all over. */
  readonly bare?: number | {
    readonly steps: number;
    readonly angle?: number;
  };
}

// rig
export const bend: (shape: Shape, move: (p: Vec) => readonly [number, number]) => Shape;
/** A gait: key poses at even steps round a cycle, passed through smoothly. */
export function cyclePoses<J extends string>(poses: readonly Pose<J>[], phase: number): Pose<J>;
/** A pose between two others. */
export function mixPoses<J extends string>(a: Pose<J>, b: Pose<J>, t: number): Pose<J>;
/**
 * Bend a two-bone limb so its tip lands on a target, as far as it can reach. `bend` is the side the middle joint
 * goes to: 1 or -1. Bones above it keep their pose; stretch on the limb itself is not taken into account.
 */
export function reach<J extends string>(rig: Skeleton<J>, pose: Pose<J>, [upper, lower]: readonly [J, J], target: Vec, bend?: 1 | -1): Pose<J>;
/** Joints as they stand in the painted rest pose. A child names its parent. */
export function skeleton<const J extends string>(joints: Readonly<Record<J, Omit<JointSpec, "parent"> & {
  readonly parent?: NoInfer<J>;
}>>): Skeleton<J>;
/** Carries a point of the painted rest pose to where the pose puts it. */
export function skin<J extends string>(rig: Skeleton<J>, solved: Solved<J>, { bones, stiffness }: Bind<J>): (p: Vec) => [number, number];
export function solve<J extends string>(rig: Skeleton<J>, pose: Pose<J>): Solved<J>;
/** Maps [x, y] to [a x + c y + e, b x + d y + f]. */
export type Affine = readonly [a: number, b: number, c: number, d: number, e: number, f: number];
export interface Bind<J extends string = string> {
  readonly bones: readonly J[]; /** 1 bends like cloth, 8 like a hinge. Default 3. */
  readonly stiffness?: number;
}
export interface JointSpec {
  readonly at: Vec;
  readonly parent?: string; /** Far end of the bone. Default: the first child, or the joint itself. */
  readonly tip?: Vec;
}
/** Change from the painted pose: radians for a turn alone, or a turn with a shift or stretch. */
export type Pose<J extends string = string> = Readonly<Partial<Record<J, number | Turn>>>;
export interface Skeleton<J extends string = string> {
  readonly joints: Readonly<Record<J, JointSpec>>;
  readonly order: readonly J[];
  readonly tips: Readonly<Record<J, Vec>>;
}
export interface Solved<J extends string = string> {
  readonly transforms: Readonly<Record<J, Affine>>;
  /** Where a joint has moved to. */
  joint(name: J): Vec;
  /** Where a bone's far end has moved to. */
  tip(name: J): Vec;
}
export interface Turn {
  readonly rotate?: number;
  readonly x?: number;
  readonly y?: number;
  readonly sx?: number;
  readonly sy?: number;
}
export type Vec = readonly [x: number, y: number];

// scenes
/** Several scenes on one stage. A scene is the planes it shows; planes named by no scene are always shown. */
export function scenes<N extends string>(stage: Pick<Stage, "width" | "height" | "scale" | "canvas" | "camera" | "plane" | "layer" | "render">, list: Readonly<Record<N, {
  readonly planes: readonly Plane[];
}>>, { seed }?: {
  seed?: Seed;
}): Scenes<N>;
export interface Scenes<N extends string> {
  /** Choose what the next frame shows. Call it from `present` or `update`. */
  view(view: View<N>): void;
  /** Join shots into one film: pass the result to `stage.loop`. */
  film(shots: readonly FilmShot<N>[], options?: {
    fps?: number; /** The film leads back into its own start. */
    repeat?: boolean;
  }): LoopOptions & {
    once: true;
  };
}
export interface FilmShot<N extends string> {
  readonly scene: N;
  readonly seconds: number;
  /** Set actors and camera for a moment of this shot. The camera starts at 0, 0 in every call. */
  readonly update?: (time: Time) => void;
  /** How this shot arrives over the one before. Both play during it, so it shortens the film. Default: cut. */
  readonly by?: Transition | Opening;
  readonly over?: number;
}
export interface View<N extends string> {
  readonly scene: N;
  /** The scene being left, while `progress` runs from 0 to 1. */
  readonly from?: N | null;
  readonly progress?: number;
  readonly by?: Transition | Opening;
}

// strip
/**
 * Ground, hedges or clouds that scroll for ever. Paint a picture `length + overlap` px wide whose outlines are the
 * same at x and x + length; its far end is laid over its start along a ragged brush edge. Place the result at the
 * positions `repeats` gives.
 */
export function strip(stage: {
  readonly scale: number;
  layer(options: {
    w: number;
    h: number;
    seed?: Seed;
  }): Layer;
}, { length, height, overlap, seed }: {
  length: number;
  height: number;
  overlap?: number;
  seed?: Seed;
}, paint: (surface: Surface) => void): Layer;

// time
export function frameCount(seconds: number, fps: number): number;
export function timeAt(frame: number, frames: number, fps: number): Time;
export const wrap: (value: number, length?: number) => number;

// timeline
export function timeline<const T extends Record<string, readonly Key[]>>({ seconds, tracks, loop, marks }: TimelineOptions<T>): Timeline<T>;
/** Seconds, value, and the easing used to arrive at it. Text and booleans are held, never blended. */
export type Key<V extends Value = Value> = readonly [seconds: number, value: V, ease?: Ease];
export interface Timeline<T extends Record<string, readonly Key[]>> {
  readonly seconds: number;
  /** Every track at a moment. Depends on nothing else. */
  at(seconds: number): {
    [K in keyof T]: TimelineWiden<T[K][number][1]>;
  };
  /** Marks passed after `from`, up to and including `to`, in order. In a loop, `to` below `from` means the end was crossed. */
  marks(from: number, to: number): string[];
}
export interface TimelineOptions<T extends Record<string, readonly Key[]>> {
  seconds: number;
  tracks: T;
  /** After the last key each track travels back to its first, so the end meets the start. */
  loop?: boolean;
  /** Named moments, in seconds, read with `marks`. */
  marks?: Readonly<Record<string, number>>;
}
export type Value = number | readonly number[] | string | boolean;
type TimelineWiden<V> = V extends number ? number : V extends readonly number[] ? readonly number[] : V extends boolean ? boolean : V extends string ? V : never;

// warp
/**
 * Bend finished paint. Every pixel of `out` that the moved picture covers is looked up in `source` and laid over
 * what is there, so blotches, pooling and grain travel with the subject. `move` maps source to output pixels.
 */
export function warp(source: Pixels, out: Pixels, move: (p: Vec) => readonly [number, number], { cell }?: {
  cell?: number;
}): void;

// words
/** A painted button with a real one over it: it takes Tab, Enter, Space, touch and a screen reader's name. */
export function button(stage: Paper, label: string, options: ButtonOptions): Words;
/** A painted balloon, thought or caption with its words. `at` is the middle of the balloon. */
export function speech(stage: Paper, say: string, options: SpeechOptions): Words;
/** Text painted into the picture, so it is in every export, and mirrored as real text for people who cannot see it. */
export function text(stage: Paper, say: string, options: TextOptions): Words;
/** Break text into lines no wider than `width`. A single word that is too long gets a line of its own. */
export function wrapText(text: string, width: number, measure: (line: string) => number): string[];
export interface ButtonOptions extends SpeechOptions {
  /** Presses this input code in the running world: give an action the code "button:start" and use id "start". */
  readonly id: string;
  readonly onPress?: () => void;
}
export interface SpeechOptions extends TextOptions {
  /** Where the tail points: the speaker's mouth, in the plane's px. */
  readonly tail?: readonly [x: number, y: number];
  readonly fill?: Hex;
  readonly line?: Hex;
  readonly kind?: "speech" | "thought" | "caption";
  readonly seed?: Seed;
}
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
export interface Words {
  readonly sprite: Sprite;
  readonly box: {
    readonly x: number;
    readonly y: number;
    readonly w: number;
    readonly h: number;
  };
  visible: boolean;
  remove(): void;
}
type Paper = Pick<Stage, "width" | "height" | "scale" | "canvas" | "layer">;

// zoom
/**
 * A zoom that never ends and never blurs. The whole nest of pictures is painted again every `ratio` of growth, so brush
 * marks keep their size on screen, and each painting is only ever shown a little larger or smaller than it was made.
 */
export function zoom(stage: Pick<Stage, "width" | "height" | "layer">, levels: readonly ZoomLevel[], { plane, ratio, seed }: {
  plane: Plane;
  ratio?: number;
  seed?: Seed;
}): Zoom;
export interface Zoom {
  /** 0 is the first picture filling the stage; 1 has passed through all of them and is the first again. */
  at(phase: number): void;
  /** How many paintings the whole zoom takes. Each is made when first needed. */
  readonly paintings: number;
  /** Make them all now, so that play never waits for one. */
  ready(): Promise<void>;
}
/** One picture of an endless zoom, painted for the whole stage. */
export interface ZoomLevel {
  paint(surface: Surface): void;
  /** Where the next picture sits, in this picture's px. Its height follows from the stage's proportions. */
  readonly hole: {
    readonly x: number;
    readonly y: number;
    readonly w: number;
  };
  /** The opening the next picture is seen through; it must hold the whole hole. Paint the next picture past its edges to fill it. Default: the hole. */
  readonly window?: Shape;
  /** Painted after the next picture: a rim, a frame, glass. */
  over?(surface: Surface): void;
}
