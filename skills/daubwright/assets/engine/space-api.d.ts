// Daubwright 3D contract, version 1. Implemented by space.js, a separate file: flat pieces never load it.
// Distances are metres: x east, y up, z towards the viewer. Angles are radians. Yaw 0 looks along -z; positive yaw turns right; positive pitch looks up.
import type { Clip, Layer, Plane, Stage } from "./engine-api.d.ts";

export type Vec3 = [x: number, y: number, z: number];
export type Channel = "clear" | "bloom" | "press" | "paint";

/** A painted picture ready to stand in the world. Make one with space.paint. */
export interface Paint { readonly name: string; readonly width: number; readonly height: number; readonly source: TexImageSource }

export interface HazeOptions {
  /** Air colour close by and far off. */
  near?: string; far?: string;
  /** Metres before air shows, metres over which it thickens, and the most it may hide (0 to 1). */
  start?: number; reach?: number; most?: number;
  /** 0 smooth, 1 breaks fully into paper tooth. Default 0.6. */
  broken?: number;
  /** Ground mist lying below a height. from is how near it may begin. */
  low?: { density: number; level: number; thickness: number; from?: number };
  /** The light on everything, multiplied over the paint. Default "#ffffff". */
  tone?: string;
}
/** The air as it is now. Change it in your step: time of day, weather, a door into another light. */
export interface Air { near: string; far: string; start: number; reach: number; most: number; broken: number; tone: string; low: { density: number; level: number; thickness: number; from: number } }
export interface SpaceOptions {
  haze?: HazeOptions;
  /** Colour behind everything, seen where there is no sky. */
  background?: string;
  /** Above 1 gives coarser tooth. */
  grain?: number;
  /** Share of each trace channel lost per second. Default: clear 0.06, press 0.9, bloom 0, paint 0. */
  fade?: Partial<Record<Channel, number>>;
  /** Pictures saved by space.prepare(), so a page opens without painting. */
  prepared?: Readonly<Record<string, string>>;
  /** Share of full resolution, 0.4 to 1. "auto" lowers it while frames are slow, never during capture. Default 1. */
  quality?: number | "auto";
  /** Lay the 3D canvas over the stage's canvas. Input still goes to the stage. Default true. */
  mount?: boolean;
  /** Put the 3D picture on a stage plane, among painted planes, so it can be layered and take part in scenes. Costs one more copy a frame. */
  plane?: { name?: string; depth?: number };
  /** For tests: "screen" locks tooth to the screen, which swims. */
  method?: "surface" | "screen" | "plain";
}
export interface GroundOptions {
  size: readonly [width: number, depth: number];
  height: (x: number, z: number) => number;
  /** Metres between height samples. Default 1. */
  cell?: number;
  /** The land seen from straight above; the top of the picture is -z. */
  paint: Paint;
  /** What shows where the "paint" channel is 0, such as bare paper with a pencil line. Marks, grass and flowers wait for it too. */
  cover?: Paint;
  /** Metres by which grit bends enlarged edges. Default 0.45. */
  ragged?: number;
  /** Where the ground may be walked on and pointed at. Its painted outline comes from the picture: leave paint out to cut a shape. */
  inside?: (x: number, z: number) => boolean;
  /** Colour and strength of drawn shade: slopes away from the light, the rim of a hill, and tooth. */
  form?: { deep?: string; light?: Vec3; shade?: number; edge?: number; tooth?: number };
}
/** One place on the ground. w and h are metres; h follows the picture's shape when left out. */
export interface Spot { x: number; z: number; w: number; h?: number; angle?: number; opacity?: number; flip?: boolean; shade?: number; /** Radius that walk() goes round. */ solid?: number }
export interface FieldOptions {
  /** Metres at which pieces have shrunk away. Default 45. */
  reach?: number;
  /** Wind, and how strongly pieces part round "press". */
  sway?: number; part?: number;
  /** Grow only where the "bloom" channel is raised. */
  bloom?: boolean;
  /** 1 upright, 0 lying back. */
  stand?: number;
  seed?: string;
}
export interface CardOptions {
  x: number; z: number;
  /** Height of the anchor. Default: the ground, plus lift. */
  y?: number; lift?: number;
  w: number; h?: number;
  /** Point of the picture that sits on (x, y, z): 0 to 1, from the left and from the bottom. Default [0.5, 0]. */
  anchor?: readonly [number, number];
  /** "camera" turns to the viewer, a number stays fixed. Default "camera". */
  yaw?: number | "camera";
  stand?: number; opacity?: number; sway?: number; haze?: number; flip?: boolean; turn?: number; solid?: number;
}
export interface MistOptions extends CardOptions {
  /** Metres a second, east and south, and the distance covered before it fades out and starts again. */
  drift?: readonly [number, number]; range?: number;
  /** Metres over which it thins as it meets the ground. */
  ground?: number;
}
export interface Card { x: number; y: number; z: number; w: number; h: number; yaw: number | "camera"; turn: number; opacity: number; visible: boolean; flip: boolean; paint: Paint; remove(): void }
export interface PanelOptions { corners: readonly [topLeft: Vec3, topRight: Vec3, bottomRight: Vec3, bottomLeft: Vec3]; hinge?: Vec3; haze?: number; /** Leave it out when seen from behind. */ cutaway?: boolean }
export interface SheetOptions {
  /** The point of the surface at u (left to right) and v (top to bottom) of the picture. */
  shape: (u: number, v: number) => Vec3;
  /** Pieces across and down. Default [16, 8]. */
  cells?: readonly [number, number];
  /** The point it turns about. */
  hinge?: Vec3;
  haze?: number;
  /** Leave it out when seen from behind: a wall in front of a room. */
  cutaway?: boolean;
}
export interface RoomOptions {
  /** The middle of its floor. */
  x?: number; y?: number; z?: number;
  size: readonly [width: number, height: number, depth: number];
  floor?: Paint;
  /** One picture for all walls, or a list: north, east, south, west. They are painted on the inside; a wall between you and the room is left out. */
  walls?: Paint | readonly Paint[];
}
export interface RibbonOptions {
  /** It bends smoothly through these. */
  points: readonly Vec3[];
  width?: number;
  /** Lies level instead of turning to the viewer. */
  flat?: boolean;
  /** Can be walked on as far as it is drawn. Default: when flat. */
  walk?: boolean;
  /** Metres one length of the picture covers. */
  repeat?: number;
  /** Metres painted so far. Default: all. */
  drawn?: number;
  opacity?: number;
}
/** A painted stroke in the air. Raise drawn in your step and it paints itself. */
export interface Ribbon { paint: Paint; drawn: number; opacity: number; visible: boolean; readonly length: number; /** The point some metres along. */ at(along: number): Vec3; remove(): void }
export interface FallOptions {
  /** Metres a second. [0, 5, 0] is rain that falls up. */
  speed: Vec3;
  /** Metres wide and long. The picture's top leads. */
  size: readonly [width: number, length: number];
  /** Pieces in the box that travels with the viewer. Defaults 900 and [26, 16, 26]. */
  count?: number; box?: Vec3;
  /** Share of the ground it falls over, and how high above it. Defaults 1 and 40. */
  within?: number; top?: number;
  seed?: string;
}
export interface Fall { paint: Paint; speed: Vec3; visible: boolean; remove(): void }
export interface LampOptions { x: number; z: number; /** Above the ground. Default 1.5. */ y?: number; radius?: number; color?: string; /** 0 is out, 1 full. */ amount?: number }
export interface Lamp { x: number; y: number; z: number; radius: number; color: string; amount: number; remove(): void }
/** A quiet place in one colour. Raise awake, in metres, and its own colours soak back out from the point. Set null when fully awake. */
export interface Asleep { color: string; /** 0 to 1. */ amount: number; from: Vec3; awake: number }
export interface Standing { y: number; ribbon: Ribbon | null }
/** Move or turn it freely: x, y, z is where its hinge sits. */
export interface Sheet { paint: Paint; x: number; y: number; z: number; yaw: number; pitch: number; roll: number; visible: boolean; remove(): void }
/** Where a place sits, in the world or on the place it was made on. Everything standing on it goes with it. A roll of pi hangs it upside down. */
export interface Frame { x: number; y: number; z: number; yaw: number; pitch: number; roll: number; toWorld(point: readonly number[]): Vec3; toLocal(point: readonly number[]): Vec3; turnToWorld(direction: readonly number[]): Vec3; turnToLocal(direction: readonly number[]): Vec3 }
/** One slow wave through the ground: metres high, metres long, running along angle, phase in turns. */
export interface Swell { amount: number; length: number; angle?: number; phase?: number }

export interface FigureOptions {
  name: string;
  /** Picture size in design pixels, and how many metres tall that picture stands. */
  w: number; h: number; tall: number;
  /** Point of the picture on the ground, in design pixels, usually between the feet. */
  anchor: readonly [number, number];
  /** Drawings round the circle. Default 8. With mirror (default true) about half are painted and the rest flipped. */
  directions?: number; mirror?: boolean;
  /** Redrawn versions of every drawing. */
  boil?: number;
  /** Paint the subject for one yaw. Yaw 0 faces right and pi/2 faces the viewer, as in camera({ yaw }). */
  poses: Readonly<Record<string, (surface: Layer, yaw: number, version: number) => void>>;
  x?: number; z?: number;
}
export interface Figure {
  x: number; z: number;
  /** Its height, as walk returns it. It tells a bridge from the ground below. null: on the ground. */
  y: number | null;
  lift: number; /** 1 is as tall as it was made. */ size: number; /** Yaw in its place. */ heading: number;
  readonly place: Place;
  /** Go to another place, staying where it is and facing the same way. */
  board(place: Place): this;
  pose: string; turn: number; opacity: number; visible: boolean; version: number; readonly card: Card; remove(): void
}

export interface SpaceCamera {
  x: number; y: number; z: number; yaw: number; pitch: number; roll: number;
  /** Vertical field of view. Default 0.8. */
  fov: number;
  /** Kept above the ground by this much. Default 0.5; 0 turns it off. */
  clearance: number;
  /** Above 0 the view is parallel and shows this many metres from top to bottom. Distance haze is off; low mist stays. */
  flat: number;
  /** The place it stands on: x, y, z, yaw and pitch are that place's own. Give it a place that stays still to watch from outside. */
  on: Place;
  /** The visitor's size. 0.1 brings air and follow distances down to a tenth. Set figure.size too. */
  size: number;
  /** Step on to another place without a jump. While follow runs, the view swings over until that place's up is up. */
  board(place: Place): this;
  /** Look down on a point from a corner, without perspective. span: metres from top to bottom. Defaults: 12, a quarter pi, true isometric. */
  isometric(target: Vec3, options?: { span?: number; yaw?: number; pitch?: number; distance?: number }): this;
  readonly eye: Vec3; readonly forward: Vec3;
  place(eye: Vec3, target: Vec3): this;
  /** Trail behind a point. Call once per fixed step. */
  follow(at: Vec3, options?: { distance?: number; height?: number; yaw?: number; lift?: number; ease?: number }): this;
}
export interface Terrain { /** Up to three. Change them in your step: breathing, a swimming back, a rope bridge. */ swell: Swell[]; readonly width: number; readonly depth: number; at(x: number, z: number): number; normal(x: number, z: number): Vec3; contains(x: number, z: number): boolean;
  /** Push the ground up, or down with a negative amount. It never goes past limit. */
  raise(x: number, z: number, options?: { radius?: number; amount?: number; limit?: number }): void;
  /** Let raised ground sink back. Call once per fixed step. rate 0.5 halves it in about 1.4 seconds. */
  relax(dt: number, rate?: number): void }
/** Four slow maps over the ground. The world reads them; your step writes them. */
export interface Trace {
  stamp(channel: Channel, x: number, z: number, options?: { radius?: number; amount?: number }): void;
  value(channel: Channel, x: number, z: number): number;
  fill(channel: Channel, amount: number): void;
  reset(): void;
  /** Fade. Call once per fixed step. */
  step(dt: number): void;
}

/** Somewhere to stand: its own ground, its own up, and everything on it. */
export interface Place {
  readonly name: string;
  readonly frame: Frame;
  readonly land: Terrain | null;
  readonly trace: Trace | null;
  visible: boolean;
  asleep: Asleep | null;
  ground(options: GroundOptions): Terrain;
  /** Paint laid on the ground in call order. Costs nothing per frame once laid. */
  marks(paint: Paint | readonly Paint[], spots: readonly Spot[]): void;
  field(paint: Paint | readonly Paint[], spots: readonly Spot[], options?: FieldOptions): void;
  card(paint: Paint, options: CardOptions): Card;
  /** On a place without ground it thins against the ground the camera stands on. */
  mist(paint: Paint, options: MistOptions): Card;
  /** One flat painted face: a wall, a roof, a sign. */
  panel(paint: Paint, options: PanelOptions): Sheet;
  /** A curved painted surface: a tower, a flank, a fin, a sail. */
  sheet(paint: Paint, options: SheetOptions): Sheet;
  /** A floor and walls you can see into from any side. */
  room(options: RoomOptions): Sheet[];
  ribbon(paint: Paint, options: RibbonOptions): Ribbon;
  fall(paint: Paint, options: FallOptions): Fall;
  /** The nearest six light the view. */
  lamp(options: LampOptions): Lamp;
  figure(options: FigureOptions): Figure;
  block(x: number, z: number, radius: number): void;
  /** What can be stood on: the ground, or a flat ribbon no more than step above y. */
  floor(x: number, z: number, y?: number | null, step?: number): Standing | null;
  walk(from: { x: number; z: number; y?: number | null }, dx: number, dz: number, options?: { radius?: number; climb?: number; step?: number }): { x: number; z: number; y: number };
  /** Give back its graphics memory. It is taken again if the place is shown. */
  unload(): void;
  /** Take it away for good. */
  remove(): void;
}
/** A strip wrapped round the horizon. low and high are the angles of its bottom and top. The last 7 % dissolves into the start. Raise mix and next soaks through. */
export interface Sky { paint: Paint; low: number; high: number; turn: number; next: Paint | null; mix: number }
/** Something under the pointer. at is in its place's metres. */
export interface Found { place: Place; kind: "ground" | "sheet" | "card" | "figure"; thing: Sheet | Card | Figure | null; at: Vec3; far: number }

/** The world. It is also the first place, so a world of one place needs nothing else. */
export interface Space extends Place {
  readonly canvas: HTMLCanvasElement;
  readonly camera: SpaceCamera;
  readonly air: Air;
  /** The stage plane it is shown on, when asked for. */
  readonly plane: Plane | null;
  readonly stats: { readonly draws: number; readonly instances: number; readonly triangles: number; readonly quality: number; readonly coats: number; readonly places: number };
  paint(name: string, size: { w: number; h: number }, painter: (surface: Layer) => void): Paint;
  prepare(quality?: number, names?: readonly string[]): Promise<Record<string, string>>;
  /** Take in more saved paint later, such as the next place's. */
  load(prepared: Readonly<Record<string, string>>): Promise<void>;
  /** Let go of pictures nothing shows any more. */
  drop(...paints: Paint[]): void;
  /** Another place, with its own ground and up. on: it goes where that place goes. */
  place(name: string, options?: { on?: Place | null; x?: number; y?: number; z?: number; yaw?: number; pitch?: number; roll?: number }): Place;
  sky(paint: Paint, options?: Partial<Omit<Sky, "paint">>): Sky;
  /** The ground under a stage pixel, or null. Default: the place the camera stands on. */
  pick(x: number, y: number, place?: Place): Vec3 | null;
  /** The nearest painted thing under a stage pixel, in any place. Mist and unpainted parts let the pointer through. */
  find(x: number, y: number): Found | null;
  toScreen(at: Vec3, place?: Place): [number, number] | null;
  /** Draw now. Every stage.render() does this by itself. */
  draw(): void;
  dispose(): void;
}

export interface CameraKey { at: number; eye: Vec3; target: Vec3; fov?: number; roll?: number; /** Start a new shot here. */ cut?: boolean }

export function createSpace(stage: Stage, options?: SpaceOptions): Promise<Space>;
/** A camera move as a pure function of seconds, for loops and films. */
export function cameraPath(keys: readonly CameraKey[]): (camera: SpaceCamera, seconds: number) => void;
/** Runs a fixed-step scene to any moment, so a film frame is the same however it was reached. */
export function replay(options: { fps?: number; reset: () => void; step: (dt: number, tick: number) => void }): (seconds: number) => void;
/** The pose a clip shows some ticks after it started: figure.pose = poseAt(walk, tick). */
export function poseAt(clip: Clip, tick: number): string;
