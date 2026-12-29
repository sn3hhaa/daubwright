// Daubwright 3D: worlds you can walk into, built from paint. A separate entry, so flat pieces never load it.
import { SpaceCamera } from "./camera.ts";
import { Frame, multiply, swellAt } from "./frame.ts";
import { DaubwrightError, bad } from "../errors.ts";
import { hexToRgb } from "../colour.ts";
import { TILE, tiles } from "../tiles.ts";
import { picture, program, type GL, type Program } from "./gl.ts";
import { hit } from "./hit.ts";
import { basis, project, TAU, viewProjection, type Vec3 } from "./math.ts";
import { CELL, only, Place, type CardState, type Coat, type Host, type Mesh } from "./place.ts";
import type { Air, Found, Paint, Place as PlaceContract, Sky, Space as Contract, SpaceOptions } from "../../../skills/daubwright/assets/engine/space-api.d.ts";
import type { CorePlane, Layer, Screen, Sprite, Stage, StageCore } from "../types.ts";
import * as S from "./shaders.ts";

export { cameraPath, replay } from "./camera.ts";
export { poseAt } from "../motion/clip.ts";
export type * from "../../../skills/daubwright/assets/engine/space-api.d.ts";

const rgb = (hex: string): Vec3 => [...hexToRgb(hex)] as Vec3;
const COAT = 2048, LAMPS = 6, FORM = { deep: "#3d4a55", light: [-0.5, 0.8, 0.3] as Vec3, shade: 0.55, edge: 0.7, tooth: 0.12 }, NOWHERE: Coat = { span: 1, size: 1, key: "", at: [1e6, 1e6] };
/** The eye and the view as one place sees them. */
export interface Sight { view: Float32Array<ArrayBuffer>; eye: Vec3; forward: Vec3; axes: [Vec3, Vec3, Vec3]; origin: Vec3 }
type Name = "ground" | "marks" | "field" | "card" | "sky" | "sheet" | "ribbon" | "fall";
type Count = (n: number, copies?: number) => void;

async function decode(prepared: Readonly<Record<string, string>>): Promise<[string, TexImageSource][]> {
  return Promise.all(Object.entries(prepared).map(async ([name, url]) => { const image = new Image(); image.src = url; await image.decode(); return [name, image]; }));
}
export async function createSpace(stage: Stage, options: SpaceOptions = {}): Promise<Contract> {
  return new Space(stage as unknown as StageCore, options, new Map(await decode(options.prepared ?? {})));
}

class Space extends Place implements Contract, Host {
  readonly canvas: HTMLCanvasElement;
  readonly camera: SpaceCamera = new SpaceCamera(this);
  readonly plane: CorePlane | null = null;
  readonly air: Air;
  readonly stats = { draws: 0, instances: 0, triangles: 0, quality: 1, coats: 0, places: 0 };
  readonly seed: string;
  readonly fade: SpaceOptions["fade"];
  method: NonNullable<SpaceOptions["method"]>;
  seconds = 0;
  dome: Sky | null = null;
  private readonly places: Place[] = [this];
  private readonly sights = new Map<Place, Sight>();
  private world!: Sight & { right: Vec3; up: Vec3 };
  private readonly stage: StageCore;
  private readonly gl: GL;
  private readonly background: Vec3;
  private readonly grain: number;
  private readonly ready: Map<string, TexImageSource>;
  private readonly paints = new Map<string, Paint>();
  private readonly textures = new Map<Paint, WebGLTexture>();
  private readonly auto: boolean;
  private readonly sprite: Sprite | null = null;
  private programs!: Record<Name, Program>;
  private patch!: { quad: WebGLBuffer; index: WebGLBuffer; count: number; vao: WebGLVertexArrayObject };
  private strip!: { quad: WebGLBuffer; index: WebGLBuffer; count: number; vao: WebGLVertexArrayObject };
  private blank!: { height: WebGLTexture; trace: WebGLTexture; grain: WebGLTexture };
  /** Two sharp squares of painted ground round the camera, shared by all places. */
  private rings: Coat[] = [{ span: 14, size: COAT, key: "", at: [0, 0] }, { span: 44, size: COAT, key: "", at: [0, 0] }];
  private lights: { at: Vec3; radius: number; color: Vec3; amount: number }[] = [];
  private lastDraw = 0;
  private slow = 0;
  private disposed = false;
  private watcher: ResizeObserver | null = null;

  constructor(stage: StageCore, options: SpaceOptions, ready: Map<string, TexImageSource>) {
    super("home", null);
    this.host = this;
    only("createSpace", options, "haze background grain fade prepared quality mount method plane"); only("haze", options.haze ?? {}, "near far start reach most broken low tone");
    this.stage = stage; this.ready = ready; this.seed = stage.seed; this.method = options.method ?? "surface";
    const { low, ...air } = options.haze ?? {};
    this.air = { near: "#f5e8dc", far: "#dccfda", start: 14, reach: 60, most: 0.92, broken: 0.6, tone: "#ffffff", ...air, low: { density: 0, level: 0, thickness: 3, from: 12, ...low } };
    this.background = rgb(options.background ?? "#f3e4d6"); this.grain = options.grain ?? 1; this.fade = options.fade;
    this.canvas = document.createElement("canvas");
    this.canvas.width = Math.round(stage.width * stage.scale); this.canvas.height = Math.round(stage.height * stage.scale);
    const capture = Boolean((globalThis as { __daubwrightCapture?: unknown }).__daubwrightCapture);
    this.auto = options.quality === "auto" && !capture;
    if (typeof options.quality === "number") this.setQuality(options.quality);
    const gl = this.canvas.getContext("webgl2", { antialias: true, alpha: false, preserveDrawingBuffer: capture, powerPreference: "high-performance" });
    if (!gl) throw new DaubwrightError("no-backend", "createSpace: this browser has no WebGL2, which 3D needs");
    this.gl = gl;
    this.build();
    this.canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
    this.canvas.addEventListener("webglcontextrestored", () => { this.textures.clear(); for (const p of this.places) this.forget(p); this.build(); this.draw(); });
    if (options.plane) {
      const { name = "space", depth = 0 } = options.plane, plane = stage.plane(name, { depth, parallax: 0 });
      this.plane = plane; this.sprite = plane.sprite(stage.layer({ w: stage.width, h: stage.height, seed: name }));
    }
    const stop = stage.beforeRender((time) => {
      this.seconds = time.seconds;
      if (this.sprite) { if (this.plane!.visible && this.plane!.opacity > 0) { this.draw(); (this.sprite.layer as Screen).show(this.canvas); } return; }
      this.draw(); if (options.mount !== false) this.mount();
    });
    stage.onDispose(() => { stop(); this.dispose(); });
  }

  /** Paint a named picture once, or take it from saved paint. Painting uses the stage's own brushes and paper. */
  paint(name: string, { w, h }: { w: number; h: number }, painter: (surface: Layer) => void): Paint {
    if (this.paints.has(name)) bad("paint: \"" + name + "\" is already painted");
    let source = this.ready.get(name);
    if (!source) { const layer = this.stage.layer({ w, h, seed: name }); painter(layer); source = layer.toCanvas(); layer.dispose(); }
    const max = this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE) as number, size = source as { width: number; height: number };
    if (Math.max(size.width, size.height) > max) bad("paint: \"" + name + "\" is " + size.width + " x " + size.height + " px; this device allows " + max);
    const paint = { name, width: w, height: h, source };
    this.paints.set(name, paint);
    return paint;
  }
  /** Painted pictures as data URLs, to save and hand back so a page opens without painting. */
  async prepare(quality = 0.92, names?: readonly string[]): Promise<Record<string, string>> {
    const out: Record<string, string> = {};
    for (const p of this.paints.values()) {
      if (names && !names.includes(p.name)) continue;
      const s = p.source as CanvasImageSource & { width: number; height: number }, c = document.createElement("canvas");
      c.width = s.width; c.height = s.height; c.getContext("2d")!.drawImage(s, 0, 0); out[p.name] = c.toDataURL("image/webp", quality);
    }
    return out;
  }
  /** Take in more saved paint later, such as the next place's. */
  async load(prepared: Readonly<Record<string, string>>): Promise<void> { for (const [name, image] of await decode(prepared)) this.ready.set(name, image); }
  /** Let go of pictures nothing shows any more. Their names can be painted again. */
  drop(...paints: Paint[]): void { for (const p of paints) { const t = this.textures.get(p); if (t) this.gl.deleteTexture(t); this.textures.delete(p); this.paints.delete(p.name); this.ready.delete(p.name); } }

  /** Another place to stand, with its own ground and its own up. on: it goes where that place goes. */
  place(name: string, { on = null, x = 0, y = 0, z = 0, yaw = 0, pitch = 0, roll = 0 }: { on?: PlaceContract | null; x?: number; y?: number; z?: number; yaw?: number; pitch?: number; roll?: number } = {}): Place {
    if (this.places.some((p) => p.name === name)) bad("place: there is already a place named \"" + name + "\"");
    if (![x, y, z, yaw, pitch, roll].every(Number.isFinite)) bad("place: position and turn must be finite numbers");
    const place = new Place(name, on as Place | null, this);
    Object.assign(place.frame, { x, y, z, yaw, pitch, roll }); this.places.push(place);
    return place;
  }
  sky(paint: Paint, { low = -0.35, high = 1.2, turn = 0, next = null, mix = 0 }: Partial<Omit<Sky, "paint">> = {}): Sky { return this.dome = { paint, low, high, turn, next, mix }; }

  /** The ground of a place under a point of the picture, in stage pixels. */
  pick(px: number, py: number, place: PlaceContract = this.camera.on as Place): Vec3 | null { const { from, to } = this.ray(px, py, place as Place); return place.land ? (place.land as import("./ground.ts").Terrain).hit(from, to, 400) : null; }
  /** The nearest thing under a point of the picture, in any place. */
  find(px: number, py: number): Found | null {
    let best: Found | null = null;
    this.look();
    for (const p of this.places) if (p.visible) { for (const f of p.parts.figures.values()) f.sync(); const { from, to } = this.ray(px, py, p), found = hit(p, from, to, this.sights.get(p)!, this.camera.flat > 0, this.seconds); if (found && (!best || found.far < best.far)) best = found; }
    return best;
  }
  /** Where a point of a place lands in stage pixels, or null behind the camera. */
  toScreen(at: Vec3, place: PlaceContract = this.camera.on as Place): [number, number] | null {
    this.look();
    const [x, y, w] = project(this.sights.get(place as Place)!.view, at);
    return w <= 0 ? null : [(x / 2 + 0.5) * this.stage.width, (0.5 - y / 2) * this.stage.height];
  }
  private ray(px: number, py: number, place: Place): { from: Vec3; to: Vec3 } {
    this.look();
    const c = this.camera, { eye, forward, right, up } = this.world, t = c.flat ? c.flat / 2 : Math.tan(c.fov / 2), nx = ((px / this.stage.width) * 2 - 1) * t * (this.stage.width / this.stage.height), ny = (1 - (py / this.stage.height) * 2) * t;
    const off = [0, 1, 2].map((i) => right[i]! * nx + up[i]! * ny), d = c.flat ? forward : forward.map((f, i) => f + off[i]!), l = Math.hypot(...d);
    return { from: place.frame.toLocal(c.flat ? eye.map((v, i) => v + off[i]!) : eye), to: place.frame.turnToLocal(d.map((v) => v / l)) };
  }

  eyeOn(place: Place): Vec3 { const s = this.sights.get(place)!; return this.camera.flat ? [s.eye[0] - s.forward[0] * 1e4, 0, s.eye[2] - s.forward[2] * 1e4] : s.eye; }
  repaint(place: Place): void { if (place.parts.whole) place.parts.whole.key = ""; for (const r of this.rings) r.key = ""; }
  leave(place: Place): void {
    if (place === this) bad("remove: the first place stays with its space");
    if (this.camera.on === place) bad("remove: the camera still stands on \"" + place.name + "\"");
    this.free(place); const i = this.places.indexOf(place); if (i >= 0) this.places.splice(i, 1);
  }
  free(place: Place): void {
    const gl = this.gl, { gpu, whole, batches, cards, sheets, ribbons, falls, ground } = place.parts;
    for (const m of [...batches, ...sheets, ...ribbons, ...falls, ...(gpu ? [gpu] : [])]) { if (m.vao) gl.deleteVertexArray(m.vao); for (const b of m.buffers) gl.deleteBuffer(b); }
    if (gpu) for (const t of [gpu.height, gpu.normal, gpu.trace]) gl.deleteTexture(t);
    if (whole?.texture) { gl.deleteTexture(whole.texture); gl.deleteFramebuffer(whole.frame!); }
    const used = new Set([...batches, ...cards, ...sheets, ...ribbons, ...falls].map((m) => m.paint).concat(ground ? [ground.paint, ...(ground.cover ? [ground.cover] : [])] : []));
    for (const p of used) { const t = this.textures.get(p); if (t) { gl.deleteTexture(t); this.textures.delete(p); } }
    this.forget(place);
  }
  private forget(place: Place): void {
    const { batches, sheets, ribbons, falls } = place.parts;
    for (const m of [...batches, ...sheets, ...ribbons, ...falls] as Mesh[]) { m.vao = undefined; m.buffers = []; }
    place.parts.gpu = place.parts.whole = null;
    if (place.trace) place.trace.dirty = true;
  }

  private build(): void {
    const gl = this.gl, make = (name: string, vs: string, fs: string) => program(gl, name, vs, fs);
    this.programs = { ground: make("ground", S.GROUND_VS, S.GROUND_FS), marks: make("marks", S.COAT_VS, S.COAT_FS), field: make("field", S.FIELD_VS, S.FIELD_FS), card: make("card", S.CARD_VS, S.CARD_FS), sky: make("sky", S.SKY_VS, S.SKY_FS), sheet: make("sheet", S.SHEET_VS, S.SHEET_FS), ribbon: make("ribbon", S.RIBBON_VS, S.RIBBON_FS), fall: make("fall", S.FALL_VS, S.FALL_FS) };
    const mesh = (nx: number, ny: number) => {
      const uv: number[] = [], index: number[] = [];
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) uv.push(i / nx, j / ny);
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const o = j * (nx + 1) + i; index.push(o, o + 1, o + nx + 1, o + 1, o + nx + 2, o + nx + 1); }
      const m: Mesh = { buffers: [], count: 0 };
      this.wire(m, [[new Float32Array(uv), [2]]], new Uint32Array(index));
      return { quad: m.buffers[0]!, index: m.buffers[1]!, count: m.count, vao: m.vao! };
    };
    this.patch = mesh(1, 1); this.strip = mesh(1, 4);
    const height = this.data(gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, 2, 2, 0, gl.RED, gl.FLOAT, new Float32Array(4));
    const trace = this.data(gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    const grain = this.data(gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, TILE, TILE, 0, gl.RGBA, gl.UNSIGNED_BYTE, Uint8Array.from(tiles(), (v) => v * 255));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.generateMipmap(gl.TEXTURE_2D);
    this.blank = { height, trace, grain };
    this.rings = this.rings.map(({ span, size }) => ({ span, size, key: "", at: [0, 0] }));
  }
  private data(filter: number): WebGLTexture {
    const gl = this.gl, t = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k!, v!);
    return t;
  }
  /** Vertex data for one mesh: interleaved floats, in attribute order. */
  private wire(m: Mesh, arrays: readonly (readonly [Float32Array<ArrayBuffer>, readonly number[]])[], index: Uint32Array<ArrayBuffer>): void {
    const gl = this.gl;
    let slot = 0;
    m.vao = gl.createVertexArray()!; m.buffers = []; m.count = index.length; gl.bindVertexArray(m.vao);
    for (const [array, sizes] of arrays) {
      const buffer = gl.createBuffer()!, stride = sizes.reduce((a, b) => a + b, 0) * 4;
      let offset = 0;
      m.buffers.push(buffer); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, array, gl.STATIC_DRAW);
      for (const n of sizes) { gl.enableVertexAttribArray(slot); gl.vertexAttribPointer(slot++, n, gl.FLOAT, false, stride, offset); offset += n * 4; }
    }
    const ib = gl.createBuffer()!;
    m.buffers.push(ib); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW); gl.bindVertexArray(null);
  }
  /** The shared quad drawn many times, with one row of data for each copy. */
  private copies(m: Mesh, mesh: { quad: WebGLBuffer; index: WebGLBuffer; count: number }, sizes: readonly number[], data: Float32Array<ArrayBuffer> | number): void {
    const gl = this.gl, buffer = gl.createBuffer()!, stride = sizes.reduce((a, b) => a + b, 0) * 4;
    let offset = 0;
    m.vao = gl.createVertexArray()!; m.buffers = [buffer]; m.count = mesh.count;
    gl.bindVertexArray(m.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer); if (typeof data === "number") gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); else gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    sizes.forEach((n, i) => { gl.enableVertexAttribArray(i + 1); gl.vertexAttribPointer(i + 1, n, gl.FLOAT, false, stride, offset); gl.vertexAttribDivisor(i + 1, 1); offset += n * 4; });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.index); gl.bindVertexArray(null);
  }
  /** Bring a place's own data to the graphics card where it is missing or has changed. */
  private refresh(place: Place): void {
    const gl = this.gl, l = place.land, parts = place.parts;
    if (l && !parts.gpu) {
      const uv = new Float32Array(l.nx * l.nz * 2), index = new Uint32Array((l.nx - 1) * (l.nz - 1) * 6);
      for (let j = 0, o = 0; j < l.nz; j++) for (let i = 0; i < l.nx; i++) { uv[o++] = i / (l.nx - 1); uv[o++] = j / (l.nz - 1); }
      for (let j = 0, o = 0; j < l.nz - 1; j++) for (let i = 0; i < l.nx - 1; i++) { const p = j * l.nx + i; index.set([p, p + l.nx, p + 1, p + 1, p + l.nx, p + l.nx + 1], o); o += 6; }
      parts.gpu = { buffers: [], count: 0, height: this.data(gl.NEAREST), normal: this.data(gl.LINEAR), trace: this.data(gl.LINEAR) };
      this.wire(parts.gpu, [[uv, [2]]], index); l.dirty = place.trace!.dirty = true;
    }
    if (l?.dirty) {
      const slopes = new Uint8Array(l.nx * l.nz * 4);
      for (let j = 0, o = 0; j < l.nz; j++) for (let i = 0; i < l.nx; i++) { for (const v of l.slope(i, j)) slopes[o++] = v * 127.5 + 127.5; o++; }
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, parts.gpu!.height); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, l.nx, l.nz, 0, gl.RED, gl.FLOAT, l.heights);
      gl.bindTexture(gl.TEXTURE_2D, parts.gpu!.normal); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, l.nx, l.nz, 0, gl.RGBA, gl.UNSIGNED_BYTE, slopes);
      l.dirty = false;
    }
    if (place.trace?.dirty) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, parts.gpu!.trace); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, place.trace.size, place.trace.size, 0, gl.RGBA, gl.UNSIGNED_BYTE, place.trace.pack()); }
    for (const b of parts.batches) if (!b.vao) this.copies(b, b.kind === "marks" ? this.patch : this.strip, [4, 4], b.data.byteLength);
    for (const f of parts.falls) if (!f.vao) this.copies(f, this.patch, [4], f.seeds);
    for (const s of parts.sheets) if (!s.vao) {
      const index = new Uint32Array(s.nu * s.nv * 6);
      for (let j = 0, o = 0; j < s.nv; j++) for (let i = 0; i < s.nu; i++) { const p = j * (s.nu + 1) + i; index.set([p, p + s.nu + 1, p + 1, p + 1, p + s.nu + 1, p + s.nu + 2], o); o += 6; }
      this.wire(s, [[s.data, [2, 3]]], index);
    }
    for (const r of parts.ribbons) if (!r.vao) {
      const n = r.line.length / 4, data = new Float32Array(n * 16), index = new Uint32Array((n - 1) * 6), p = r.line;
      for (let i = 0; i < n; i++) for (const side of [0, 1]) { const a = Math.max(0, i - 1) * 4, b = Math.min(n - 1, i + 1) * 4, d = [0, 1, 2].map((c) => p[b + c]! - p[a + c]!), l = Math.hypot(...d) || 1; data.set([p[i * 4]!, p[i * 4 + 1]!, p[i * 4 + 2]!, side * 2 - 1, ...d.map((v) => v / l), p[i * 4 + 3]!], (i * 2 + side) * 8); }
      for (let i = 0; i < n - 1; i++) index.set([i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2], i * 6);
      this.wire(r, [[data, [4, 4]]], index);
    }
  }
  private texture(p: Paint): WebGLTexture { let t = this.textures.get(p); if (!t) { this.gl.activeTexture(this.gl.TEXTURE0); t = picture(this.gl, p.source); this.textures.set(p, t); } return t; }
  private bind(p: Paint, unit = 0): void { const gl = this.gl, t = this.texture(p); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); }

  /** Work out what every place sees. The place under the camera uses its own numbers, so nothing on it shimmers when it moves. */
  private look(): void {
    const c = this.camera, on = c.on as Place, f = on.frame, aspect = this.stage.width / this.stage.height;
    c.settle();
    const own = viewProjection(c.eye, c.yaw, c.pitch, c.roll, c.fov, aspect, 0.15 * Math.min(1, c.size), 900, c.flat), b = basis(c.yaw, c.pitch, c.roll);
    this.world = { view: multiply(own, f.matrix(true)), eye: f.toWorld(c.eye), forward: f.turnToWorld(b.forward), right: f.turnToWorld(b.right), up: f.turnToWorld(b.up), axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], origin: [0, 0, 0] };
    this.sights.clear();
    for (const p of this.places) this.sights.set(p, p === on ? { view: own, eye: c.eye, forward: b.forward, axes: f.axes(), origin: f.origin() } : { view: multiply(this.world.view, p.frame.matrix()), eye: p.frame.toLocal(this.world.eye), forward: p.frame.turnToLocal(this.world.forward), axes: p.frame.axes(), origin: p.frame.origin() });
  }
  private use(name: Name, place: Place, over: Place = place): Program {
    const p = this.programs[name], gl = this.gl, h = this.air, c = this.camera, s = this.sights.get(place)!, l = over.land, gpu = over.parts.gpu, waves = new Float32Array(12), k = c.size;
    gl.useProgram(p.id);
    gl.uniformMatrix4fv(p.at("uView"), false, s.view); gl.uniform3fv(p.at("uEye"), s.eye); gl.uniform4f(p.at("uBack"), -s.forward[0], -s.forward[1], -s.forward[2], c.flat ? 1 : 0);
    gl.uniform4f(p.at("uLevel"), s.axes[0][1], s.axes[1][1], s.axes[2][1], s.origin[1]);
    l?.swell.slice(0, 3).forEach((w, i) => waves.set([Math.cos(w.angle ?? 0) / w.length, Math.sin(w.angle ?? 0) / w.length, w.amount, w.phase ?? 0], i * 4));
    gl.uniform4fv(p.at("uSwell"), waves); gl.uniform1f(p.at("uTime"), this.seconds);
    gl.uniform2f(p.at("uLand"), l?.width ?? 1, l?.depth ?? 1); gl.uniform2i(p.at("uGrid"), l?.nx ?? 2, l?.nz ?? 2);
    [gpu?.height ?? this.blank.height, gpu?.trace ?? this.blank.trace, this.blank.grain].forEach((t, i) => { gl.activeTexture(gl.TEXTURE1 + i); gl.bindTexture(gl.TEXTURE_2D, t); });
    gl.uniform1i(p.at("uHeight"), 1); gl.uniform1i(p.at("uTrace"), 2); gl.uniform1i(p.at("uGrain"), 3); gl.uniform1i(p.at("uPaint"), 0); gl.uniform1i(p.at("uMap"), 0); gl.uniform1i(p.at("uCover"), 4);
    gl.uniform3fv(p.at("uHazeNear"), rgb(h.near)); gl.uniform3fv(p.at("uHazeFar"), rgb(h.far)); gl.uniform4f(p.at("uHaze"), h.start * k, h.reach * k, c.flat ? 0 : h.most, h.broken);
    gl.uniform4f(p.at("uLow"), h.low.density, h.low.level, h.low.thickness, c.flat ? 0.001 : h.low.from * k); gl.uniform1f(p.at("uSize"), k);
    // Tooth flecks come out about 2.5 stage pixels wide on a page 1000 high, whatever the resolution.
    gl.uniform1f(p.at("uGrainSize"), (this.grain * 1.1 * this.canvas.height) / 1000); gl.uniform1i(p.at("uMethod"), ["surface", "screen", "plain"].indexOf(this.method));
    gl.uniform1i(p.at("uHasCover"), over.parts.ground?.cover ? 1 : 0);
    const at = new Float32Array(LAMPS * 4), color = new Float32Array(LAMPS * 4), z = place.asleep;
    this.lights.forEach((lamp, i) => { at.set([...place.frame.toLocal(lamp.at), lamp.radius], i * 4); color.set([...lamp.color, lamp.amount], i * 4); });
    gl.uniform3fv(p.at("uTone"), rgb(h.tone)); gl.uniform1i(p.at("uLamps"), this.lights.length); gl.uniform4fv(p.at("uLamp"), at); gl.uniform4fv(p.at("uLampColor"), color);
    gl.uniform4f(p.at("uSleep"), ...(z ? rgb(z.color) : [1, 1, 1] as Vec3), z ? z.amount : 0); gl.uniform4f(p.at("uWake"), ...(z ? z.from : [0, 0, 0] as Vec3), z ? z.awake : 0);
    return p;
  }

  /** Draw the world now. Runs by itself on every stage render. */
  draw(): void {
    const gl = this.gl;
    if (this.disposed) throw new DaubwrightError("disposed", "this space has been disposed");
    if (gl.isContextLost()) return;
    if (this.auto) this.adapt();
    this.look();
    const shown = this.places.filter((p) => p.visible), here = this.camera.on as Place;
    this.lights = shown.flatMap((p) => p.parts.lamps.filter((l) => l.amount > 0).map((l) => ({ at: p.frame.toWorld([l.x, l.y + (p.land?.contains(l.x, l.z) ? p.land.at(l.x, l.z) : 0), l.z]), radius: l.radius, color: rgb(l.color), amount: Math.min(1, l.amount) })))
      .map((l) => ({ l, far: Math.hypot(...l.at.map((v, i) => v - this.world.eye[i]!)) - l.radius })).sort((a, b) => a.far - b.far).slice(0, LAMPS).map(({ l }) => l);
    this.stats.draws = this.stats.instances = this.stats.triangles = 0; this.stats.places = shown.length;
    for (const p of shown) { for (const f of p.parts.figures.values()) f.sync(); this.refresh(p); if (p.land && this.near(p)) this.coat(p, p === here); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(...this.background, 1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    const count: Count = (n, copies = 1) => { this.stats.draws++; this.stats.instances += copies; this.stats.triangles += (n / 3) * copies; };
    for (const p of shown) {
      if (p.land && this.near(p)) { this.drawGround(p, p === here, count); this.drawFields(p, count); }
      gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); this.drawSurfaces(p, count); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    }
    this.drawSky(count);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    this.drawCards(shown, count);
    gl.depthMask(true); gl.bindVertexArray(null);
    const hook = (globalThis as { __daubwright?: { canvas: unknown } }).__daubwright;
    if (hook && !this.sprite && hook.canvas === this.stage.canvas) hook.canvas = this.canvas;
  }
  private near(p: Place): boolean { const l = p.land!; return this.seen(p, [0, l.middle, 0], Math.hypot(l.width, l.depth, l.tall) / 2 + 6, 900); }

  private drawGround(place: Place, here: boolean, count: Count): void {
    const gl = this.gl, o = place.parts.ground!, f = { ...FORM, ...o.form }, gpu = place.parts.gpu!, p = this.use("ground", place), l = Math.hypot(...f.light), [near, mid] = here ? this.rings : [NOWHERE, NOWHERE], whole = place.parts.whole!;
    gl.uniform3fv(p.at("uDeep"), rgb(f.deep)); gl.uniform3f(p.at("uLight"), f.light[0] / l, f.light[1] / l, f.light[2] / l); gl.uniform4f(p.at("uForm"), f.shade, f.edge, f.tooth, 0);
    if (o.cover) this.bind(o.cover, 4);
    for (const [unit, t, name] of [[0, whole.texture!, "uMap"], [5, near!.texture ?? whole.texture!, "uNear"], [6, mid!.texture ?? whole.texture!, "uMid"], [7, gpu.normal, "uNormal"]] as const) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(p.at(name), unit); }
    gl.uniform3f(p.at("uNearAt"), near!.at[0], near!.at[1], near!.span); gl.uniform3f(p.at("uMidAt"), mid!.at[0], mid!.at[1], mid!.span); gl.uniform1f(p.at("uWhole"), whole.span);
    gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.bindVertexArray(gpu.vao!); gl.drawElements(gl.TRIANGLES, gpu.count, gl.UNSIGNED_INT, 0); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); count(gpu.count);
  }
  private drawFields(place: Place, count: Count): void {
    const gl = this.gl, list = place.parts.batches.filter((b) => b.kind === "field");
    if (!list.length) return;
    const p = this.use("field", place), mesh = this.strip;
    gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    for (const b of list) {
      const reach = this.camera.flat ? 1e6 : b.reach;
      let n = 0;
      for (const cell of b.cells) {
        if (!this.seen(place, [cell.x, place.land!.at(cell.x, cell.z), cell.z], CELL * 0.71 + b.tall + 3, reach)) continue;
        b.live.set(b.data.subarray(cell.from * 8, cell.to * 8), n * 8); n += cell.to - cell.from;
      }
      if (!n) continue;
      gl.bindBuffer(gl.ARRAY_BUFFER, b.buffers[0]!); gl.bufferSubData(gl.ARRAY_BUFFER, 0, b.live, 0, n * 8);
      gl.uniform4f(p.at("uMove"), ...b.move); gl.uniform1f(p.at("uReach"), reach); gl.uniform1f(p.at("uStand"), b.stand);
      this.bind(b.paint); gl.bindVertexArray(b.vao!); gl.drawElementsInstanced(gl.TRIANGLES, mesh.count, gl.UNSIGNED_INT, 0, n); count(mesh.count, n);
    }
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
  }
  private drawSurfaces(place: Place, count: Count): void {
    const gl = this.gl, { sheets, ribbons, falls } = place.parts;
    if (sheets.length) {
      const p = this.use("sheet", place);
      for (const s of sheets) {
        if (!s.visible || !this.seen(place, [s.x, s.y, s.z], s.reach, 900)) continue;
        const part = Object.assign(new Frame(), { x: s.x, y: s.y, z: s.z, yaw: s.yaw, pitch: s.pitch, roll: s.roll });
        gl.uniformMatrix4fv(p.at("uPart"), false, part.matrix()); gl.uniform1f(p.at("uKeep"), s.haze); gl.uniform1i(p.at("uCutaway"), s.cutaway ? 1 : 0);
        this.bind(s.paint); gl.bindVertexArray(s.vao!); gl.drawElements(gl.TRIANGLES, s.count, gl.UNSIGNED_INT, 0); count(s.count);
      }
    }
    const lines = ribbons.filter((r) => r.visible && r.drawn > 0 && r.opacity > 0 && this.seen(place, r.middle, r.reach, 900));
    if (lines.length) {
      const p = this.use("ribbon", place);
      for (const r of lines) {
        gl.uniform1f(p.at("uWidth"), r.width); gl.uniform1f(p.at("uRepeat"), r.repeat); gl.uniform1i(p.at("uFlat"), r.flat ? 1 : 0); gl.uniform1f(p.at("uDrawn"), r.drawn >= r.length ? r.length + 1 : r.drawn); gl.uniform1f(p.at("uOpacity"), r.opacity);
        this.bind(r.paint); gl.bindVertexArray(r.vao!); gl.drawElements(gl.TRIANGLES, r.count, gl.UNSIGNED_INT, 0); count(r.count);
      }
    }
    const rain = falls.filter((f) => f.visible);
    if (rain.length) {
      const p = this.use("fall", place);
      for (const f of rain) {
        gl.uniform3fv(p.at("uBox"), f.box); gl.uniform3fv(p.at("uSpeed"), f.speed); gl.uniform2f(p.at("uPiece"), f.size[0], f.size[1]); gl.uniform2f(p.at("uSpan"), place.land ? f.within : 1e6, place.land ? f.top : 1e6);
        this.bind(f.paint); gl.bindVertexArray(f.vao!); gl.drawElementsInstanced(gl.TRIANGLES, f.count, gl.UNSIGNED_INT, 0, f.seeds.length / 4); count(f.count, f.seeds.length / 4);
      }
    }
  }
  private drawSky(count: Count): void {
    if (!this.dome) return;
    const gl = this.gl, p = this.programs.sky, d = this.dome, w = this.world, t = this.camera.flat ? 0 : Math.tan(this.camera.fov / 2);
    gl.useProgram(p.id); gl.uniform3fv(p.at("uRight"), w.right); gl.uniform3fv(p.at("uUp"), w.up); gl.uniform3fv(p.at("uForward"), w.forward);
    gl.uniform4f(p.at("uSky"), (t * this.stage.width) / this.stage.height, t, d.low, d.high); gl.uniform1f(p.at("uTurn"), d.turn / TAU); gl.uniform1f(p.at("uMix"), d.next ? d.mix : 0);
    gl.uniform1i(p.at("uPaint"), 0); gl.uniform1i(p.at("uNext"), 4); gl.uniform1i(p.at("uGrain"), 3);
    this.bind(d.next ?? d.paint, 4); this.bind(d.paint); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.blank.grain);
    gl.bindVertexArray(this.strip.vao); gl.drawArrays(gl.TRIANGLES, 0, 3); count(3);
  }
  private drawCards(shown: readonly Place[], count: Count): void {
    const gl = this.gl, list: { place: Place; card: CardState; x: number; y: number; z: number; opacity: number; far: number }[] = [], here = this.camera.on as Place;
    for (const place of shown) {
      const { eye, forward: f } = this.sights.get(place)!;
      for (const card of place.parts.cards) {
        if (!card.visible || card.opacity <= 0) continue;
        let { x, z, opacity } = card;
        if (card.range) {
          const speed = Math.hypot(...card.drift), t = (((this.seconds * speed) / card.range + card.phase) % 1 + 1) % 1;
          if (speed) { x += (card.drift[0] / speed) * (t - 0.5) * card.range; z += (card.drift[1] / speed) * (t - 0.5) * card.range; opacity *= Math.min(1, Math.min(t, 1 - t) * 5); }
        }
        const y = card.y + (place.land ? swellAt(place.land.swell, card.x, card.z) : 0);
        if (!this.seen(place, [x, y + card.h * 0.5, z], Math.hypot(card.w, card.h), 900)) continue;
        list.push({ place, card, x, y, z, opacity, far: (x - eye[0]) * f[0] + (y - eye[1]) * f[1] + (z - eye[2]) * f[2] });
      }
    }
    list.sort((a, b) => b.far - a.far || a.card.order - b.card.order);
    let last: Place | null = null, p!: Program;
    for (const { place, card, x, y, z, opacity } of list) {
      if (place !== last) {
        // Mist from a place without ground thins against the ground the camera stands on, and opens with it.
        const over = place.land || !here.land || !here.visible ? place : here;
        p = this.use("card", place, over); last = place; gl.bindVertexArray(this.strip.vao);
        gl.uniformMatrix4fv(p.at("uToLand"), false, multiply(over.frame.matrix(true), place.frame.matrix())); gl.uniform1i(p.at("uSame"), over === place ? 1 : 0);
      }
      gl.uniform4f(p.at("uPlace"), x, y, z, card.turn); gl.uniform4f(p.at("uBox"), card.w, card.h, card.box[0], card.box[1]);
      gl.uniform1f(p.at("uYaw"), card.yaw === "camera" ? 0 : card.yaw); gl.uniform1i(p.at("uFacing"), card.yaw === "camera" ? 1 : 0); gl.uniform1i(p.at("uFlip"), card.flip ? 1 : 0);
      gl.uniform1f(p.at("uSway"), card.sway); gl.uniform1f(p.at("uStand"), card.stand); gl.uniform4f(p.at("uLook"), opacity, card.soft, card.haze, Math.max(1, card.w / 6));
      this.bind(card.paint); gl.drawElements(gl.TRIANGLES, this.strip.count, gl.UNSIGNED_INT, 0); count(this.strip.count);
    }
  }

  /** Lay every mark into the ground pictures that moved. Squares move in whole steps of texels, so repainting one changes nothing on the ground. */
  private coat(place: Place, here: boolean): void {
    const gl = this.gl, l = place.land!, parts = place.parts, { eye, forward } = this.sights.get(place)!, flat = Math.hypot(forward[0], forward[2]) || 1, p = this.programs.marks;
    const span = Math.max(l.width, l.depth);
    parts.whole ??= { span, size: Math.min(COAT, 2 ** Math.ceil(Math.log2(span * 40))), key: "", at: [0, 0] };
    const zoom = 2 ** Math.round(Math.log2(this.camera.flat ? Math.max(0.25, this.camera.flat / 12) : this.camera.size));
    // A parallel view looks at the ground its middle ray meets, however far back the eye is.
    const mid = this.camera.flat && here ? this.pick(this.stage.width / 2, this.stage.height / 2, place) : null;
    [parts.whole, ...(here ? this.rings : [])].forEach((ring, i) => {
      if (i) ring.span = [14, 44][i - 1]! * zoom;
      const step = ring.span / 8, ahead = ring.span * 0.3, at: [number, number] = !i ? [0, 0] : mid ? [Math.round(mid[0] / step) * step, Math.round(mid[2] / step) * step] : [Math.round((eye[0] + (forward[0] / flat) * ahead) / step) * step, Math.round((eye[2] + (forward[2] / flat) * ahead) / step) * step], key = [place.id, ring.span, ...at].join();
      if (ring.key === key) return;
      if (!ring.texture) this.canvasOf(ring);
      ring.key = key; ring.at = at; this.stats.coats++;
      const half = ring.span / 2, marks = parts.batches.filter((b) => b.kind === "marks"), first = marks[0]?.vao ?? this.patch.vao;
      gl.bindFramebuffer(gl.FRAMEBUFFER, ring.frame!); gl.viewport(0, 0, ring.size, ring.size); gl.disable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(p.id); gl.uniform1i(p.at("uPaint"), 0); gl.uniform3f(p.at("uAt"), at[0], at[1], ring.span); gl.uniform2f(p.at("uLand"), l.width, l.depth);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.blank.grain); gl.uniform1i(p.at("uGrain"), 3); gl.uniform1f(p.at("uRagged"), parts.ground!.ragged ?? 0.45);
      gl.uniform1i(p.at("uBase"), 1); this.bind(parts.ground!.paint); gl.bindVertexArray(first); gl.drawElementsInstanced(gl.TRIANGLES, this.patch.count, gl.UNSIGNED_INT, 0, 1);
      // Marks keep the land's own outline: they colour what is there and add no ground.
      gl.uniform1i(p.at("uBase"), 0); gl.blendFuncSeparate(gl.DST_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
      for (const b of marks) {
        let n = 0;
        for (const cell of b.cells) if (Math.max(Math.abs(cell.x - at[0]), Math.abs(cell.z - at[1])) < half + CELL / 2 + b.tall) { b.live.set(b.data.subarray(cell.from * 8, cell.to * 8), n * 8); n += cell.to - cell.from; }
        if (!n) continue;
        gl.bindBuffer(gl.ARRAY_BUFFER, b.buffers[0]!); gl.bufferSubData(gl.ARRAY_BUFFER, 0, b.live, 0, n * 8);
        this.bind(b.paint); gl.bindVertexArray(b.vao!); gl.drawElementsInstanced(gl.TRIANGLES, this.patch.count, gl.UNSIGNED_INT, 0, n);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ring.texture!); gl.generateMipmap(gl.TEXTURE_2D);
    });
  }
  private canvasOf(ring: Coat): void {
    const gl = this.gl, aniso = gl.getExtension("EXT_texture_filter_anisotropic");
    ring.texture = this.data(gl.LINEAR); ring.frame = gl.createFramebuffer()!;
    gl.texStorage2D(gl.TEXTURE_2D, Math.log2(ring.size) + 1, gl.RGBA8, ring.size, ring.size); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    gl.bindFramebuffer(gl.FRAMEBUFFER, ring.frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, ring.texture, 0);
  }

  private seen(place: Place, at: Vec3, radius: number, reach: number): boolean {
    const c = this.camera, { eye, forward: f } = this.sights.get(place)!, dx = at[0] - eye[0], dy = at[1] - eye[1], dz = at[2] - eye[2], wide = Math.hypot(1, this.stage.width / this.stage.height);
    if (Math.hypot(dx, dz) > reach + radius) return false;
    const along = dx * f[0] + dy * f[1] + dz * f[2], off = Math.sqrt(Math.max(0, dx * dx + dy * dy + dz * dz - along * along));
    if (c.flat) return along > -radius && off < (c.flat / 2) * wide + radius;
    const half = Math.atan(Math.tan(c.fov / 2) * wide);
    return along > -radius && off * Math.cos(half) - along * Math.sin(half) < radius;
  }

  private setQuality(q: number): void { this.stats.quality = Math.max(0.4, Math.min(1, q)); this.canvas.width = Math.round(this.stage.width * this.stage.scale * this.stats.quality); this.canvas.height = Math.round(this.stage.height * this.stage.scale * this.stats.quality); }
  /** Trade sharpness for a steady frame rate: step the resolution down after a second of slow frames. */
  private adapt(): void {
    const now = performance.now(), gap = now - this.lastDraw; this.lastDraw = now;
    if (gap > 250) return;
    this.slow = Math.max(0, this.slow + (gap > 21 ? gap : -gap * 0.5));
    if (this.slow > 1000 && this.stats.quality > 0.5) { this.setQuality(this.stats.quality - 0.15); this.slow = 0; }
  }
  private mount(): void {
    const under = this.stage.canvas;
    if (this.watcher || !(under instanceof HTMLCanvasElement) || !under.isConnected) return;
    const fit = () => Object.assign(this.canvas.style, { position: "absolute", left: under.offsetLeft + "px", top: under.offsetTop + "px", width: under.offsetWidth + "px", height: under.offsetHeight + "px", pointerEvents: "none" });
    under.after(this.canvas); fit(); this.watcher = new ResizeObserver(fit); this.watcher.observe(under); this.watcher.observe(document.documentElement);
  }
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true; this.watcher?.disconnect(); this.canvas.remove(); this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
