import { bad, DaubwrightError } from "../errors.ts";
import { Frame, swellAt } from "./frame.ts";
import { Terrain } from "./ground.ts";
import { rng, TAU, type Vec3 } from "./math.ts";
import { Trace } from "./trace.ts";
import type { Asleep, Card, CardOptions, Fall, FallOptions, Figure, FigureOptions, FieldOptions, GroundOptions, Lamp, LampOptions, MistOptions, Paint, PanelOptions, Place as Contract, Ribbon, RibbonOptions, RoomOptions, Sheet, SheetOptions, SpaceOptions, Spot, Standing } from "../../../skills/daubwright/assets/engine/space-api.d.ts";
import type { Layer } from "../types.ts";

export const CELL = 14;
const finite = (who: string, o: object): void => { for (const [k, v] of Object.entries(o)) if (typeof v === "number" && !Number.isFinite(v)) bad(who + ": " + k + " must be a finite number"); };
export const only = (who: string, given: object, names: string): void => { const known = names.split(" "); for (const k of Object.keys(given)) if (!known.includes(k)) throw new DaubwrightError("unknown-option", who + ': unknown option "' + k + '". Options: ' + known.join(", ")); };
const CARD = "x z y lift w h anchor yaw stand opacity sway haze flip turn solid";

export interface Mesh { vao?: WebGLVertexArrayObject; buffers: WebGLBuffer[]; count: number }
export interface Batch extends Mesh { paint: Paint; kind: "marks" | "field"; data: Float32Array; cells: { x: number; z: number; from: number; to: number }[]; reach: number; tall: number; move: [number, number, number, number]; stand: number; live: Float32Array }
export interface SheetState extends Sheet, Mesh { haze: number; cutaway: boolean; data: Float32Array<ArrayBuffer>; nu: number; nv: number; reach: number }
export interface CardState extends Card { box: readonly [number, number]; stand: number; sway: number; haze: number; soft: number; drift: readonly [number, number]; range: number; phase: number; order: number }
export interface RibbonState extends Ribbon, Mesh { line: Float32Array; width: number; flat: boolean; walk: boolean; repeat: number; middle: Vec3; reach: number }
export interface FallState extends Fall, Mesh { seeds: Float32Array<ArrayBuffer>; box: Vec3; size: readonly [number, number]; within: number; top: number }
/** One picture of the whole ground or a square of it, with every mark laid in. */
export interface Coat { span: number; size: number; key: string; at: readonly [number, number]; texture?: WebGLTexture; frame?: WebGLFramebuffer }
export interface Ground extends Mesh { height: WebGLTexture; normal: WebGLTexture; trace: WebGLTexture }

/** What a place needs from the space it belongs to. */
export interface Host {
  readonly seed: string;
  readonly fade: SpaceOptions["fade"];
  paint(name: string, size: { w: number; h: number }, painter: (surface: Layer) => void): Paint;
  eyeOn(place: Place): Vec3;
  repaint(place: Place): void;
  free(place: Place): void;
  leave(place: Place): void;
}

let count = 0;

/** Somewhere to stand: its own ground, its own up, and everything on it. */
export class Place implements Contract {
  readonly name: string;
  readonly id = ++count;
  readonly frame: Frame;
  visible = true;
  asleep: Asleep | null = null;
  land: Terrain | null = null;
  trace: Trace | null = null;
  protected host!: Host;
  readonly parts = { batches: [] as Batch[], cards: [] as CardState[], sheets: [] as SheetState[], ribbons: [] as RibbonState[], falls: [] as FallState[], lamps: [] as Lamp[], figures: new Map<Card, Figure & { sync(): void }>(), ground: null as GroundOptions | null, gpu: null as Ground | null, whole: null as Coat | null };
  private readonly solids: { x: number; z: number; r: number }[] = [];

  constructor(name: string, on: Place | null, host?: Host) { this.name = name; this.frame = new Frame(on?.frame ?? null); if (host) this.host = host; }

  ground(options: GroundOptions): Terrain {
    only("ground", options, "size height cell paint cover ragged form inside"); only("form", options.form ?? {}, "deep light shade edge tooth");
    if (this.land) bad("ground: a place has one ground. Make another with space.place()");
    this.land = new Terrain(options.size, options.height, options.cell ?? 1, options.inside); this.trace = new Trace(options.size[0], options.size[1], this.host.fade); this.parts.ground = options;
    return this.land;
  }
  /** Lay paint on the ground, in call order, like the next coat on a page. */
  marks(paint: Paint | readonly Paint[], spots: readonly Spot[]): void { this.scatter("marks", paint, spots, {}); this.host.repaint(this); }
  /** Many small upright pieces: grass, flowers, reeds, crowds of stones. */
  field(paint: Paint | readonly Paint[], spots: readonly Spot[], options: FieldOptions = {}): void { only("field", options, "reach sway part bloom stand seed"); this.scatter("field", paint, spots, { reach: 45, ...options }); }

  card(paint: Paint, options: CardOptions): Card { only("card", options, CARD); return this.addCard(paint, options, 0, [0, 0], 0); }
  /** A soft painted bank of air at a real place. It fades where it meets the ground, drifts, and opens where the trace is clear. */
  mist(paint: Paint, options: MistOptions): Card { only("mist", options, CARD + " drift range ground"); return this.addCard(paint, { haze: 0.4, stand: 1, ...options }, options.ground ?? 1.2, options.drift ?? [0.25, 0], options.range ?? 30); }

  panel(paint: Paint, { corners, ...rest }: PanelOptions): Sheet {
    if (corners?.length !== 4 || corners.flat().some((v) => !Number.isFinite(v))) bad("panel: corners must be four [x, y, z] points");
    const [a, b, c, d] = corners;
    return this.sheet(paint, { cells: [1, 1], ...rest, shape: (u, v) => [0, 1, 2].map((i) => (a[i]! * (1 - u) + b[i]! * u) * (1 - v) + (d[i]! * (1 - u) + c[i]! * u) * v) as Vec3 });
  }
  sheet(paint: Paint, options: SheetOptions): Sheet {
    only("sheet", options, "shape cells hinge haze cutaway");
    const { shape, cells = [16, 8], hinge = [0, 0, 0], haze = 1, cutaway = false } = options, [nu, nv] = cells, data: number[] = [], far = [0, 0, 0];
    if (!(Number.isInteger(nu) && Number.isInteger(nv) && nu > 0 && nv > 0 && nu <= 256 && nv <= 256)) bad("sheet: cells must be two whole numbers from 1 to 256");
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const p = shape(i / nu, j / nv);
      if (p?.length !== 3 || !p.every(Number.isFinite)) bad("sheet: shape(u, v) must return [x, y, z]");
      data.push(i / nu, j / nv, ...p.map((v, k) => v - hinge[k]!)); p.forEach((v, k) => { far[k] = Math.max(far[k]!, Math.abs(v - hinge[k]!)); });
    }
    const list = this.parts.sheets, sheet: SheetState = { paint, x: hinge[0], y: hinge[1], z: hinge[2], yaw: 0, pitch: 0, roll: 0, visible: true, haze, cutaway, data: new Float32Array(data), nu, nv, reach: Math.hypot(...far), buffers: [], count: 0, remove: () => { const i = list.indexOf(sheet); if (i >= 0) list.splice(i, 1); } };
    list.push(sheet);
    return sheet;
  }
  /** A floor and four walls painted on the inside. Walls between you and the room are left out. */
  room({ x = 0, y = 0, z = 0, size, floor, walls }: RoomOptions): Sheet[] {
    const [w, h, d] = size, l = x - w / 2, r = x + w / 2, n = z - d / 2, s = z + d / 2, t = y + h, side = (i: number): Paint | undefined => (Array.isArray(walls) ? (walls as Paint[])[i % (walls as Paint[]).length] : walls as Paint | undefined);
    if (![x, y, z, w, h, d].every(Number.isFinite) || Math.min(w, h, d) <= 0) bad("room: size must be three lengths above 0");
    const out: Sheet[] = floor ? [this.panel(floor, { corners: [[l, y, n], [r, y, n], [r, y, s], [l, y, s]] })] : [], faces: PanelOptions["corners"][] = [[[l, t, n], [r, t, n], [r, y, n], [l, y, n]], [[r, t, n], [r, t, s], [r, y, s], [r, y, n]], [[r, t, s], [l, t, s], [l, y, s], [r, y, s]], [[l, t, s], [l, t, n], [l, y, n], [l, y, s]]];
    faces.forEach((corners, i) => { const p = side(i); if (p) out.push(this.panel(p, { corners, cutaway: true })); });
    return out;
  }

  /** A painted stroke through the air. Raise drawn to paint it from its start. Flat ones can be walked on. */
  ribbon(paint: Paint, options: RibbonOptions): Ribbon {
    only("ribbon", options, "points width flat walk repeat drawn opacity");
    const { points, width = 1, flat = false, walk = flat, opacity = 1 } = options, line: number[] = [];
    if (!(points?.length >= 2) || points.flat().some((v) => !Number.isFinite(v))) bad("ribbon: needs at least two [x, y, z] points");
    let long = 0, last: Vec3 | null = null;
    for (let i = 0; i < points.length - 1; i++) {
      const [p, a, b, q] = [points[Math.max(0, i - 1)]!, points[i]!, points[i + 1]!, points[Math.min(points.length - 1, i + 2)]!], n = Math.max(2, Math.min(64, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.4)));
      for (let k = i ? 1 : 0; k <= n; k++) {
        const t = k / n, at = [0, 1, 2].map((c) => 0.5 * (2 * a[c]! + (b[c]! - p[c]!) * t + (2 * p[c]! - 5 * a[c]! + 4 * b[c]! - q[c]!) * t * t + (3 * a[c]! - p[c]! - 3 * b[c]! + q[c]!) * t * t * t)) as Vec3;
        if (last) long += Math.hypot(at[0] - last[0], at[1] - last[1], at[2] - last[2]);
        line.push(...at, long); last = at;
      }
    }
    const list = this.parts.ribbons, low = [0, 1, 2].map((c) => Math.min(...points.map((p) => p[c]!))), high = [0, 1, 2].map((c) => Math.max(...points.map((p) => p[c]!))), path = new Float32Array(line);
    const ribbon: RibbonState = {
      paint, line: path, width, flat, walk, opacity, visible: true, repeat: options.repeat ?? (width * paint.width) / paint.height, length: long, drawn: options.drawn ?? long, middle: low.map((v, c) => (v + high[c]!) / 2) as Vec3, reach: Math.hypot(...low.map((v, c) => high[c]! - v)) / 2 + width, buffers: [], count: 0,
      at: (along) => { let o = 0; while (o < path.length - 8 && path[o + 7]! < along) o += 4; const t = Math.min(1, Math.max(0, (along - path[o + 3]!) / (path[o + 7]! - path[o + 3]! || 1))); return [0, 1, 2].map((c) => path[o + c]! * (1 - t) + path[o + 4 + c]! * t) as Vec3; },
      remove: () => { const i = list.indexOf(ribbon); if (i >= 0) list.splice(i, 1); },
    };
    list.push(ribbon);
    return ribbon;
  }
  /** Small pieces that move for ever one way round the viewer: rain, snow, sparks, or rain that falls up. */
  fall(paint: Paint, options: FallOptions): Fall {
    only("fall", options, "speed count box size within top seed");
    const { speed, count: n = 900, box = [26, 16, 26], size, within = 1, top = 40 } = options, random = rng(this.host.seed + "/fall/" + (options.seed ?? this.parts.falls.length)), list = this.parts.falls;
    if (speed?.length !== 3 || !(Math.hypot(...speed) > 0)) bad("fall: speed must be [x, y, z] metres a second, not all 0");
    if (!(Number.isInteger(n) && n > 0 && n <= 20000)) bad("fall: count must be a whole number from 1 to 20000");
    const fall: FallState = { paint, speed: [...speed], visible: true, seeds: Float32Array.from({ length: n * 4 }, () => random()), box: [...box], size, within, top, buffers: [], count: 0, remove: () => { const i = list.indexOf(fall); if (i >= 0) list.splice(i, 1); } };
    list.push(fall);
    return fall;
  }
  /** Light that belongs to a spot. Its colour takes the place of the air's tone near it. */
  lamp(options: LampOptions): Lamp {
    only("lamp", options, "x y z radius color amount"); finite("lamp", options);
    const list = this.parts.lamps, lamp: Lamp = { y: 1.5, radius: 6, color: "#fff3d6", amount: 1, ...options, remove: () => { const i = list.indexOf(lamp); if (i >= 0) list.splice(i, 1); } };
    list.push(lamp);
    return lamp;
  }
  /** Something solid that walk() goes round. */
  block(x: number, z: number, radius: number): void { this.solids.push({ x, z, r: radius }); }

  /** What can be stood on here: the ground, or a flat ribbon no more than a step above y. */
  floor(x: number, z: number, y?: number | null, step = 0.7): Standing | null {
    let best: Standing | null = this.land?.contains(x, z) ? { y: this.land.at(x, z), ribbon: null } : null;
    for (const r of this.parts.ribbons) {
      if (!r.walk || !r.visible || r.drawn <= 0) continue;
      const p = r.line;
      let near = r.width / 2, at: number | null = null;
      for (let o = 0; o < p.length - 4 && p[o + 3]! < r.drawn; o += 4) {
        const ex = p[o + 4]! - p[o]!, ez = p[o + 6]! - p[o + 2]!, t = Math.max(0, Math.min(1, ((x - p[o]!) * ex + (z - p[o + 2]!) * ez) / (ex * ex + ez * ez || 1))), d = Math.hypot(x - p[o]! - ex * t, z - p[o + 2]! - ez * t);
        if (d < near && p[o + 3]! + (p[o + 7]! - p[o + 3]!) * t <= r.drawn) { near = d; at = p[o + 1]! + (p[o + 5]! - p[o + 1]!) * t; }
      }
      if (at === null || (y != null && at > y + step) || (y == null && best)) continue;
      if (!best || at > best.y) best = { y: at, ribbon: r };
    }
    return best;
  }
  /** Move over what can be stood on, sliding round solid things and stopping at steep slopes, edges and drops. */
  walk(from: { x: number; z: number; y?: number | null }, dx: number, dz: number, { radius = 0.4, climb = 1.4, step = 0.7 }: { radius?: number; climb?: number; step?: number } = {}): { x: number; z: number; y: number } {
    let x = from.x + dx, z = from.z + dz;
    for (const s of this.solids) {
      const ex = x - s.x, ez = z - s.z, d = Math.hypot(ex, ez), r = s.r + radius;
      if (d < r) { const l = d || 1; x = s.x + (d ? ex / l : 1) * r; z = s.z + (ez / l) * r; }
    }
    const l = this.land, here = this.floor(from.x, from.z, from.y, step), stay = { x: from.x, z: from.z, y: here?.y ?? from.y ?? 0 };
    if (!l && !this.parts.ribbons.length) return { x, z, y: from.y ?? 0 };
    const to = this.floor(x, z, here?.y ?? from.y, step), run = Math.hypot(x - from.x, z - from.z);
    if (!to) return here ? stay : { x, z, y: stay.y };
    if (here?.ribbon && !to.ribbon && here.y - to.y > step) return stay;
    if (here && !to.ribbon && !here.ribbon && run > 1e-6 && (to.y - here.y) / run > climb) return stay;
    if (!to.ribbon && l) { const edge = radius + 0.5, w = l.width / 2 - edge, d = l.depth / 2 - edge; x = Math.max(-w, Math.min(w, x)); z = Math.max(-d, Math.min(d, z)); }
    return { x, z, y: to.y };
  }

  figure(options: FigureOptions): Figure {
    only("figure", options, "name w h tall anchor directions mirror boil poses x z");
    const { name, w, h, anchor, tall, directions = 8, mirror = true, boil = 1, poses } = options, names = Object.keys(poses), step = TAU / directions;
    if (!names.length || directions < 2 || directions % 2) bad("figure: needs poses and an even number of directions");
    const own = mirror ? Array.from({ length: directions }, (_, i) => i).filter((i) => Math.cos(i * step) > -1e-6) : Array.from({ length: directions }, (_, i) => i);
    const drawn = new Map<string, Paint>();
    for (const pose of names) for (const i of own) for (let v = 0; v < boil; v++) {
      const yaw = i * step > Math.PI ? i * step - TAU : i * step;
      drawn.set(pose + "/" + i + "/" + v, this.host.paint([name, pose, i, v].join("/"), { w, h }, (s) => poses[pose](s, yaw, v)));
    }
    let home: Place = this;
    const card = this.addCard(drawn.get(names[0] + "/" + own[0] + "/0")!, { x: options.x ?? 0, z: options.z ?? 0, w: (tall * w) / h, h: tall, anchor: [anchor[0] / w, 1 - anchor[1] / h] }, 0, [0, 0], 0), wide = card.w;
    const figure: Figure & { sync(): void } = {
      x: card.x, z: card.z, y: null, lift: 0, size: 1, heading: 0, pose: names[0], turn: 0, opacity: 1, visible: true, version: 0, card,
      get place() { return home; },
      board(next: Contract) {
        const to = next as Place;
        if (to === home) return figure;
        const y = home.floor(figure.x, figure.z, figure.y)?.y ?? figure.y ?? 0, p = to.frame.toLocal(home.frame.toWorld([figure.x, y, figure.z])), f = to.frame.turnToLocal(home.frame.turnToWorld([Math.sin(figure.heading), 0, -Math.cos(figure.heading)]));
        home.parts.cards.splice(home.parts.cards.indexOf(card as CardState), 1); home.parts.figures.delete(card);
        home = to; to.parts.cards.push(card as CardState); to.parts.figures.set(card, figure);
        Object.assign(figure, { x: p[0], y: p[1], z: p[2], heading: Math.atan2(f[0], -f[2]) });
        return figure;
      },
      remove() { const i = home.parts.cards.indexOf(card as CardState); if (i >= 0) home.parts.cards.splice(i, 1); home.parts.figures.delete(card); },
      sync() {
        const eye = home.host.eyeOn(home), tx = eye[0] - figure.x, tz = eye[2] - figure.z, l = Math.hypot(tx, tz) || 1, fx = Math.sin(figure.heading), fz = -Math.cos(figure.heading);
        const seen = Math.atan2((fx * tx + fz * tz) / l, (fx * tz - fz * tx) / l);
        let i = ((Math.round(seen / step) % directions) + directions) % directions, flip = false;
        if (mirror && !own.includes(i)) { i = (directions / 2 - i + directions) % directions; flip = true; }
        if (!poses[figure.pose]) bad("figure: no pose \"" + figure.pose + "\". Poses: " + names.join(", "));
        const y = home.floor(figure.x, figure.z, figure.y)?.y ?? home.land?.at(figure.x, figure.z) ?? figure.y ?? 0;
        Object.assign(card, { paint: drawn.get(figure.pose + "/" + i + "/" + (Math.floor(figure.version) % boil)), flip, x: figure.x, z: figure.z, w: wide * figure.size, h: tall * figure.size, y: y - (home.land ? swellAt(home.land.swell, figure.x, figure.z) : 0) + figure.lift, turn: flip ? -figure.turn : figure.turn, opacity: figure.opacity, visible: figure.visible });
      },
    };
    this.parts.figures.set(card, figure);
    return figure;
  }

  /** Give back the graphics memory. It is taken again if the place is shown. */
  unload(): void { this.host.free(this); }
  /** Take the place away for good. */
  remove(): void { this.host.leave(this); }

  private addCard(paint: Paint, o: CardOptions, soft: number, drift: readonly [number, number], range: number): CardState {
    finite("card", o);
    const land = this.land, list = this.parts.cards, card: CardState = {
      paint, x: o.x, z: o.z, y: o.y ?? (land ? land.at(o.x, o.z) - swellAt(land.swell, o.x, o.z) : 0) + (o.lift ?? 0), w: o.w, h: o.h ?? (o.w * paint.height) / paint.width, yaw: o.yaw ?? "camera", turn: o.turn ?? 0, opacity: o.opacity ?? 1, visible: true, flip: o.flip ?? false,
      box: o.anchor ?? [0.5, 0], stand: o.stand ?? 1, sway: o.sway ?? 0, haze: o.haze ?? 1, soft, drift, range, phase: list.length * 0.618, order: list.length,
      remove: () => { const i = list.indexOf(card); if (i >= 0) list.splice(i, 1); },
    };
    if (o.solid) this.solids.push({ x: o.x, z: o.z, r: o.solid });
    list.push(card);
    return card;
  }
  private scatter(kind: Batch["kind"], paint: Paint | readonly Paint[], spots: readonly Spot[], o: FieldOptions): void {
    if (!this.land) bad(kind + ": call ground first");
    const batches = this.parts.batches, list = (Array.isArray(paint) ? paint : [paint]) as Paint[], random = rng(this.host.seed + "/" + kind + "/" + (o.seed ?? batches.length)), piles: Spot[][] = list.map(() => []);
    for (const s of spots) { finite(kind, s); only(kind, s, "x z w h angle opacity flip shade solid"); piles[Math.floor(random() * list.length)].push(s); if (s.solid) this.solids.push({ x: s.x, z: s.z, r: s.solid }); }
    piles.forEach((pile, k) => {
      if (!pile.length) return;
      const groups = new Map<string, Spot[]>();
      for (const s of pile) { const key = Math.floor(s.x / CELL) + "," + Math.floor(s.z / CELL), group = groups.get(key); if (group) group.push(s); else groups.set(key, [s]); }
      const data = new Float32Array(pile.length * 8), cells: Batch["cells"] = [];
      let n = 0, tall = 0;
      for (const [key, group] of groups) {
        const [cx, cz] = key.split(",").map(Number), from = n;
        for (const s of group) {
          const h = s.h ?? (s.w * list[k].height) / list[k].width; tall = Math.max(tall, h, s.w);
          data.set([s.x, s.z, s.w, h, kind === "marks" ? (s.angle ?? 0) : 0, kind === "marks" ? (s.opacity ?? 1) : (s.shade ?? 0.95 + random() * 0.1), s.flip ?? random() < 0.5 ? -1 : 1, random()], n++ * 8);
        }
        cells.push({ x: (cx + 0.5) * CELL, z: (cz + 0.5) * CELL, from, to: n });
      }
      batches.push({ paint: list[k], kind, data, cells, reach: o.reach ?? 45, tall, move: [o.sway ?? 0.12, o.part ?? 1, o.bloom ? 1 : 0, 0], stand: o.stand ?? 1, live: new Float32Array(data.length), buffers: [], count: 0 });
    });
  }
}
