import { DaubwrightError } from "../errors.ts";
import { RAMP, SHADES } from "../colour.ts";
import { TILE, tiles } from "../tiles.ts";
import { BRISTLE_FS, COPY_FS, OIL_FS, PAPER_FS, QUAD_VS, RIBBON_VS, SHOW_FS, SHOW_VS, STICK_FS, WASH_FS } from "./shaders.ts";
import { MAX_BLOOMS, RIBBON_FLOATS } from "./types.ts";
import type { Box, Draw, MarkJob, Mask, Painter, RibbonJob, Target, WashJob } from "./types.ts";
import type { Rect } from "../types.ts";

type GL = WebGL2RenderingContext;
interface GLTarget extends Target { tex: WebGLTexture; fbo: WebGLFramebuffer }
interface Program { program: WebGLProgram; at(name: string): WebGLUniformLocation | null }
const Unit = { Tile: 0, Ramp: 1, Mask: 2, Field: 3, Clip: 4, Under: 5 } as const;

const units = { uTile: 0, uRamp: 1, uMask: 2, uField: 3, uClip: 4, uUnder: 5, uTex: 0 } as const;

export class WebGLPainter implements Painter {
  readonly kind = "webgl2";
  readonly canvas: HTMLCanvasElement | OffscreenCanvas;
  onRestore: (() => void) | null = null;
  private readonly gl: GL;
  private programs: Record<string, Program> = {};
  private textures: Record<string, WebGLTexture> = {};
  private under: (GLTarget & { size: number }) | null = null;
  private window: WebGLFramebuffer | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  private quad: WebGLVertexArrayObject | null = null;
  private buffers: WebGLBuffer[] = [];
  private readonly live = new Set<GLTarget>();
  private readonly lost = (e: Event) => e.preventDefault();
  private readonly restored = () => { this.setup(); for (const t of this.live) this.allocate(t); this.onRestore?.(); };

  constructor(canvas: HTMLCanvasElement | OffscreenCanvas) {
    const gl = (canvas as HTMLCanvasElement).getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
    if (!gl) throw new DaubwrightError("no-backend", "WebGL2 is not available on this canvas");
    this.canvas = canvas; this.gl = gl;
    canvas.addEventListener("webglcontextlost", this.lost);
    canvas.addEventListener("webglcontextrestored", this.restored);
    this.setup();
  }

  private setup(): void {
    const gl = this.gl;
    this.programs = {}; this.textures = {}; this.under = null; this.window = null;
    const build = (name: string, vs: string, fs: string) => {
      const program = gl.createProgram()!;
      for (const [type, source] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
        const shader = gl.createShader(type)!;
        gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(program, shader); gl.deleteShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new DaubwrightError("no-backend", name + " shader: " + gl.getShaderInfoLog(shader));
      }
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) throw new DaubwrightError("no-backend", name + " program: " + gl.getProgramInfoLog(program));
      const places = new Map<string, WebGLUniformLocation | null>(), at = (u: string) => { if (!places.has(u)) places.set(u, gl.getUniformLocation(program, u)); return places.get(u)!; };
      gl.useProgram(program);
      for (const [u, i] of Object.entries(units)) gl.uniform1i(at(u), i);
      this.programs[name] = { program, at };
    };
    build("paper", QUAD_VS, PAPER_FS); build("wash", QUAD_VS, WASH_FS); build("stick", RIBBON_VS, STICK_FS); build("bristle", RIBBON_VS, BRISTLE_FS); build("oil", RIBBON_VS, OIL_FS);
    build("copy", QUAD_VS, COPY_FS); build("show", SHOW_VS, SHOW_FS);
    this.quad = gl.createVertexArray(); this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    this.buffers = [gl.createBuffer()!, gl.createBuffer()!];
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers[0]!); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.buffers[1]!);
    [[2, 0], [4, 2], [3, 6], [2, 9]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n!, gl.FLOAT, false, RIBBON_FLOATS * 4, o! * 4); });
    gl.bindVertexArray(null);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.disable(gl.DITHER);
    this.upload("tile", Unit.Tile, gl.REPEAT, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, TILE, TILE, 0, gl.RGBA, gl.FLOAT, tiles()));
  }

  private upload(name: string, unit: number, wrap: number, put: () => void): void {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + unit);
    const fresh = !this.textures[name];
    gl.bindTexture(gl.TEXTURE_2D, (this.textures[name] ??= gl.createTexture()!));
    if (fresh) for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap]]) gl.texParameteri(gl.TEXTURE_2D, k!, v!);
    put();
  }

  private allocate(t: GLTarget): GLTarget {
    const gl = this.gl;
    t.tex = gl.createTexture()!; t.fbo = gl.createFramebuffer()!;
    gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t.tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, t.w, t.h);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k!, v!);
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    if (gl.getError() === gl.OUT_OF_MEMORY) throw new DaubwrightError("out-of-memory", "no GPU memory for " + t.w + " x " + t.h + " pixels");
    return t;
  }
  create(w: number, h: number): Target {
    const max = this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE) as number;
    if (w > max || h > max) throw new DaubwrightError("bad-argument", "a surface of " + w + " x " + h + " px is over this GPU's limit of " + max + "; use a smaller area or scale");
    const t = this.allocate({ w, h } as GLTarget);
    this.live.add(t);
    return t;
  }
  free(target: Target): void { const t = target as GLTarget; this.live.delete(t); this.gl.deleteTexture(t.tex); this.gl.deleteFramebuffer(t.fbo); }
  clear(target: Target): void { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, (target as GLTarget).fbo); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }

  private begin(name: string, target: Target): Program {
    const gl = this.gl, p = this.programs[name]!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, (target as GLTarget).fbo);
    gl.viewport(0, 0, target.w, target.h); gl.disable(gl.BLEND);
    gl.useProgram(p.program); gl.uniform2f(p.at("uSize"), target.w, target.h);
    return p;
  }
  private common(p: Program, job: Pick<MarkJob, "origin" | "unit" | "tooth" | "ramp">, offsets: readonly number[] = [0, 0, 0, 0]): void {
    const gl = this.gl;
    gl.uniform2f(p.at("uOrigin"), job.origin[0], job.origin[1]); gl.uniform1f(p.at("uUnit"), job.unit); gl.uniform1f(p.at("uTooth"), job.tooth);
    gl.uniform4f(p.at("uSeed"), offsets[0]!, offsets[1]!, offsets[2]!, offsets[3]!);
    gl.activeTexture(gl.TEXTURE0 + Unit.Tile); gl.bindTexture(gl.TEXTURE_2D, this.textures.tile!);
    this.upload("ramp", Unit.Ramp, gl.CLAMP_TO_EDGE, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, RAMP, SHADES, 0, gl.RGBA, gl.FLOAT, job.ramp));
  }
  private masks(p: Program, box: Box, mask: Mask | null, clip: OffscreenCanvas | null, rough: number): void {
    const gl = this.gl;
    if (mask) {
      this.upload("mask", Unit.Mask, gl.CLAMP_TO_EDGE, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, mask.canvas));
      this.upload("field", Unit.Field, gl.CLAMP_TO_EDGE, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, mask.fw, mask.fh, 0, gl.RG, gl.UNSIGNED_BYTE, mask.field));
      gl.uniform4f(p.at("uBox"), box.x, box.y, box.w, box.h); gl.uniform1f(p.at("uRough"), rough);
    }
    if (clip) { this.upload("clip", Unit.Clip, gl.CLAMP_TO_EDGE, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, clip)); gl.uniform4f(p.at("uClipBox"), box.x, box.y, box.w, box.h); }
    gl.uniform1f(p.at("uHasClip"), clip ? 1 : 0);
  }
  private rect(p: Program, box: Box): void { const gl = this.gl; gl.uniform4f(p.at("uRect"), box.x, box.y, box.w, box.h); gl.bindVertexArray(this.quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }

  paper(target: Target, job: Pick<MarkJob, "origin" | "unit" | "tooth" | "ramp">): void {
    const p = this.begin("paper", target);
    this.common(p, job); this.rect(p, { x: 0, y: 0, w: target.w, h: target.h });
  }

  /** Copy what is already painted under the box, so a wash can multiply it or pick it up. */
  private copyUnder(target: GLTarget, box: Box): void {
    const gl = this.gl;
    if (!this.under || this.under.w < box.w || this.under.h < box.h) {
      if (this.under) this.free(this.under);
      this.under = this.allocate({ w: Math.max(box.w, this.under?.w ?? 0), h: Math.max(box.h, this.under?.h ?? 0) } as GLTarget & { size: number }) as GLTarget & { size: number };
    }
    gl.activeTexture(gl.TEXTURE0 + Unit.Under); gl.bindTexture(gl.TEXTURE_2D, this.under.tex);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
    gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, box.x, box.y, box.w, box.h);
  }

  wash(target: Target, job: WashJob): void {
    const gl = this.gl;
    this.copyUnder(target as GLTarget, job.box);
    const p = this.begin("wash", target);
    this.common(p, job, job.offsets); this.masks(p, job.box, job.mask, job.clip, job.rough);
    const set = (name: string, v: number) => gl.uniform1f(p.at(name), v);
    set("uOpacity", job.opacity); set("uCloud", job.cloud); set("uVariation", job.variation); set("uMottle", job.mottle); set("uPatches", job.patches); set("uPooling", job.pooling);
    set("uDry", job.dry); set("uWet", job.wet); set("uCrumble", job.crumble); set("uRelief", job.relief); set("uLose", job.lose); set("uSoft", job.soft ? 1 : 0); set("uGlaze", job.glaze ? 1 : 0); set("uLight", job.light ? 1 : 0);
    gl.uniform2f(p.at("uAngle"), Math.cos(job.angle), Math.sin(job.angle));
    const n = Math.min(MAX_BLOOMS, job.blooms.length);
    gl.uniform1i(p.at("uBloomCount"), n);
    if (n) gl.uniform4fv(p.at("uBlooms"), job.blooms.slice(0, n).flat());
    this.rect(p, job.box);
  }

  ribbons(target: Target, job: RibbonJob): void {
    if (!job.indices.length) return;
    const gl = this.gl, pick = job.kind === "stick" && job.grain > 0.45;
    if (pick) this.copyUnder(target as GLTarget, job.box);
    const p = this.begin(job.kind, target);
    this.common(p, job, job.offsets); this.masks(p, job.box, job.mask, job.clip, job.rough);
    gl.uniform1f(p.at("uOpacity"), job.opacity); gl.uniform1f(p.at("uGrain"), job.grain); gl.uniform1f(p.at("uSmudge"), job.smudge);
    if (job.kind === "stick") { gl.uniform1f(p.at("uPick"), pick ? 1 : 0); gl.uniform4f(p.at("uBox"), job.box.x, job.box.y, job.box.w, job.box.h); }
    if (job.kind === "oil") { gl.uniform1f(p.at("uRidge"), job.ridge ?? 0); gl.uniform2f(p.at("uLamp"), ...(job.lamp ?? [0, 0]) as [number, number]); }
    if (job.kind === "bristle") { gl.uniform1f(p.at("uHasMask"), job.mask ? 1 : 0); }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.SCISSOR_TEST); gl.scissor(job.box.x, job.box.y, job.box.w, job.box.h);
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers[0]!); gl.bufferData(gl.ARRAY_BUFFER, job.vertices, gl.STREAM_DRAW);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, job.indices, gl.STREAM_DRAW);
    gl.drawElements(gl.TRIANGLES, job.indices.length, gl.UNSIGNED_INT, 0);
    gl.bindVertexArray(null); gl.disable(gl.SCISSOR_TEST);
  }

  paste(target: Target, data: Uint8ClampedArray): void {
    const gl = this.gl, p = this.begin("copy", target), flat = new Uint8Array(data.length);
    for (let i = 0; i < data.length; i += 4) { const a = data[i + 3]! / 255; flat[i] = data[i]! * a + 0.5; flat[i + 1] = data[i + 1]! * a + 0.5; flat[i + 2] = data[i + 2]! * a + 0.5; flat[i + 3] = data[i + 3]!; }
    this.upload("paste", 0, gl.CLAMP_TO_EDGE, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, target.w, target.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, flat));
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform2f(p.at("uOffset"), 0, 0);
    this.rect(p, { x: 0, y: 0, w: target.w, h: target.h });
  }

  show(target: Target, source: HTMLCanvasElement | OffscreenCanvas): void {
    const gl = this.gl;
    if (gl.isContextLost()) return;
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    this.upload("shown", 0, gl.CLAMP_TO_EDGE, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source));
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    this.window ??= gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.window); gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.textures.shown!, 0);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, (target as GLTarget).fbo); gl.disable(gl.SCISSOR_TEST);
    gl.blitFramebuffer(0, 0, source.width, source.height, 0, 0, target.w, target.h, gl.COLOR_BUFFER_BIT, gl.LINEAR);
  }

  read(target: Target, box: Rect = { x: 0, y: 0, w: target.w, h: target.h }): Uint8ClampedArray<ArrayBuffer> {
    const gl = this.gl, out = new Uint8ClampedArray(box.w * box.h * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, (target as GLTarget).fbo);
    gl.readPixels(box.x, box.y, box.w, box.h, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(out.buffer));
    for (let i = 0; i < out.length; i += 4) { const a = out[i + 3]!; if (a && a < 255) { const k = 255 / a; out[i] = out[i]! * k; out[i + 1] = out[i + 1]! * k; out[i + 2] = out[i + 2]! * k; } }
    return out;
  }

  present(draws: readonly Draw[]): void {
    const gl = this.gl, p = this.programs.show!, { width, height } = this.canvas;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, width, height);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(p.program); gl.uniform2f(p.at("uView"), width, height);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.activeTexture(gl.TEXTURE0); gl.bindVertexArray(this.quad);
    for (const { target, matrix: [a, b, c, d, e, f], opacity, light } of draws) {
      gl.bindTexture(gl.TEXTURE_2D, (target as GLTarget).tex);
      gl.uniformMatrix3fv(p.at("uMatrix"), false, [a, b, 0, c, d, 0, e, f, 1]); gl.uniform2f(p.at("uSize"), target.w, target.h); gl.uniform1f(p.at("uOpacity"), opacity);
      gl.uniform1f(p.at("uLight"), light ? 1 : 0);
      if (light) {
        const xs = [e, e + a * target.w, e + c * target.h, e + a * target.w + c * target.h], ys = [f, f + b * target.w, f + d * target.h, f + b * target.w + d * target.h], x0 = Math.max(0, Math.floor(Math.min(...xs)) - 1), y0 = Math.max(0, height - Math.ceil(Math.max(...ys)) - 1), w = Math.min(width, Math.ceil(Math.max(...xs)) + 1) - x0, h = Math.min(height, height - Math.floor(Math.min(...ys)) + 1) - y0;
        if (w <= 0 || h <= 0) continue;
        gl.activeTexture(gl.TEXTURE0 + Unit.Under);
        if (!this.textures.behind) { this.textures.behind = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, this.textures.behind); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGB8, width, height); }
        gl.bindTexture(gl.TEXTURE_2D, this.textures.behind); gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, x0, y0, x0, y0, w, h);
        gl.activeTexture(gl.TEXTURE0); gl.disable(gl.BLEND);
      }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (light) gl.enable(gl.BLEND);
    }
  }

  dispose(): void {
    const gl = this.gl;
    this.canvas.removeEventListener("webglcontextlost", this.lost); this.canvas.removeEventListener("webglcontextrestored", this.restored);
    for (const t of [...this.live]) this.free(t);
    if (this.under) this.free(this.under);
    gl.deleteFramebuffer(this.window);
    for (const t of Object.values(this.textures)) gl.deleteTexture(t);
    for (const p of Object.values(this.programs)) gl.deleteProgram(p.program);
    for (const b of this.buffers) gl.deleteBuffer(b);
    gl.deleteVertexArray(this.vao); gl.deleteVertexArray(this.quad);
  }
}
