// The same paint without a GPU: the arithmetic of shaders.ts over plain arrays, shown through Canvas 2D.
// Change both files together; the parity test compares their pictures.
import { DaubwrightError } from "../errors.ts";
import { RAMP, SHADES } from "../colour.ts";
import { clamp, lerp, smoothstep } from "../math.ts";
import { canvas2d } from "../raster.ts";
import { TILE, tiles } from "../tiles.ts";
import { MAX_BLOOMS, RIBBON_FLOATS } from "./types.ts";
import type { Box, Draw, MarkJob, Mask, Painter, RibbonJob, Target, WashJob } from "./types.ts";
import type { Rect } from "../types.ts";

interface CPUTarget extends Target { px: Float32Array; shown: OffscreenCanvasRenderingContext2D | null; dirty: boolean }
interface Alpha { data: Uint8ClampedArray; w: number; h: number; box: Box }
const BITS = TILE - 1;
/** Light on paint, as in shaders.ts. */
const shine = (u: number, k: number): number => Math.min(1, Math.max(u, 0.001) ** (1 / (1 + 1.5 * k)) + k * 0.1 * (1 - u));
const TOOTH = 0, CLOUD = 1, GRIT = 2, BRISTLE = 3;

let tile: Float32Array;
/** One channel of the shared texture at tile coordinates, blended between texels as a GPU does. */
function T(u: number, v: number, channel: number): number {
  const x = u * TILE - 0.5, y = v * TILE - 0.5, xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const x0 = (xi & BITS) * 4 + channel, x1 = ((xi + 1) & BITS) * 4 + channel, r0 = (yi & BITS) * TILE * 4, r1 = ((yi + 1) & BITS) * TILE * 4;
  const a = tile[r0 + x0]!, b = tile[r0 + x1]!, c = tile[r1 + x0]!, d = tile[r1 + x1]!, top = a + (b - a) * fx;
  return top + (c + (d - c) * fx - top) * fy;
}

/** Broad cloud with its fine detail averaged away: wet paint has soft fields, not coastlines. */
const smooth = (u: number, v: number): number => (T(u - 0.017, v - 0.009, CLOUD) + T(u + 0.009, v - 0.017, CLOUD) + T(u + 0.017, v + 0.009, CLOUD) + T(u - 0.009, v + 0.017, CLOUD)) * 0.25;

const readAlpha = (canvas: OffscreenCanvas, box: Box): Alpha => ({ data: canvas.getContext("2d")!.getImageData(0, 0, box.w, box.h).data, w: box.w, h: box.h, box });
function alphaAt(m: Alpha, gx: number, gy: number): number {
  const x = clamp(gx - m.box.x - 0.5, 0, m.w - 1), y = clamp(gy - m.box.y - 0.5, 0, m.h - 1), xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const x1 = Math.min(m.w - 1, xi + 1), y1 = Math.min(m.h - 1, yi + 1), d = m.data, a = d[(yi * m.w + xi) * 4 + 3]!, b = d[(yi * m.w + x1) * 4 + 3]!, c = d[(y1 * m.w + xi) * 4 + 3]!, e = d[(y1 * m.w + x1) * 4 + 3]!, top = a + (b - a) * fx;
  return (top + (c + (e - c) * fx - top) * fy) / 255;
}
function fieldAt(m: Mask, box: Box, gx: number, gy: number, channel: number): number {
  const x = clamp(((gx - box.x) / box.w) * m.fw - 0.5, 0, m.fw - 1), y = clamp(((gy - box.y) / box.h) * m.fh - 0.5, 0, m.fh - 1), xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const x1 = Math.min(m.fw - 1, xi + 1), y1 = Math.min(m.fh - 1, yi + 1), f = m.field, a = f[(yi * m.fw + xi) * 2 + channel]!, b = f[(yi * m.fw + x1) * 2 + channel]!, c = f[(y1 * m.fw + xi) * 2 + channel]!, d = f[(y1 * m.fw + x1) * 2 + channel]!, top = a + (b - a) * fx;
  return (top + (c + (d - c) * fx - top) * fy) / 255;
}

const col = new Float32Array(3);
/** Pigment at a tone and shade, left in col. */
function pigment(ramp: Float32Array, tone: number, shade: number): void {
  const x = clamp(tone) * (RAMP - 1), y = clamp(shade * 0.5 + 0.5) * (SHADES - 1), xi = Math.min(RAMP - 2, Math.floor(x)), yi = Math.min(SHADES - 2, Math.floor(y)), fx = x - xi, fy = y - yi, o = (yi * RAMP + xi) * 4, q = o + RAMP * 4;
  for (let c = 0; c < 3; c++) { const a = ramp[o + c]! + (ramp[o + 4 + c]! - ramp[o + c]!) * fx; col[c] = a + (ramp[q + c]! + (ramp[q + 4 + c]! - ramp[q + c]!) * fx - a) * fy; }
}
const ks = (v: number) => { const r = clamp(v * v, 0.004, 1); return ((1 - r) * (1 - r)) / (2 * r); };
const unks = (k: number) => Math.sqrt(1 + k - Math.sqrt(k * k + 2 * k));

type Ink = Pick<MarkJob, "origin" | "unit" | "tooth" | "ramp">;

export class CPUPainter implements Painter {
  readonly kind = "cpu";
  readonly canvas: HTMLCanvasElement | OffscreenCanvas;
  onRestore: (() => void) | null = null;
  private readonly out: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

  constructor(canvas: HTMLCanvasElement | OffscreenCanvas) {
    const ctx = (canvas as OffscreenCanvas).getContext("2d");
    if (!ctx) throw new DaubwrightError("no-backend", "this canvas has no 2D context");
    this.canvas = canvas; this.out = ctx; tile = tiles();
  }
  create(w: number, h: number): Target {
    try { return { w, h, px: new Float32Array(w * h * 4), shown: null, dirty: true } as CPUTarget; }
    catch { throw new DaubwrightError("out-of-memory", "no memory for " + w + " x " + h + " pixels"); }
  }
  free(target: Target): void { const t = target as CPUTarget; t.px = new Float32Array(0); t.shown = null; }
  clear(target: Target): void { const t = target as CPUTarget; t.px.fill(0); t.dirty = true; }

  private toothAt(job: Ink, qx: number, qy: number): number { const k = job.tooth / TILE, x = qx * k, y = qy * k; return lerp(T(x, y, TOOTH), T(y * 0.731 + 0.21, x * 0.731 + 0.21, TOOTH), 0.28); }

  paper(target: Target, job: Ink): void {
    const t = target as CPUTarget, px = t.px;
    for (let y = 0, o = 0; y < t.h; y++) for (let x = 0; x < t.w; x++, o += 4) {
      const qx = (x + 0.5 - job.origin[0]) / job.unit, qy = (y + 0.5 - job.origin[1]) / job.unit, h = this.toothAt(job, qx, qy), h2 = this.toothAt(job, qx + 1.6, qy + 1.6);
      const c = T(qx * 0.0011 + 0.3, qy * 0.0011 + 0.3, CLOUD), c2 = T(qx * 0.007, qy * 0.007, GRIT);
      pigment(job.ramp, 0.2 + c * 0.6, (h - h2) * 0.07 + (c - 0.5) * 0.16 + (c2 - 0.5) * 0.1);
      px[o] = col[0]!; px[o + 1] = col[1]!; px[o + 2] = col[2]!; px[o + 3] = 1;
    }
    t.dirty = true;
  }

  /** Coverage of the mask after its edge has been frayed by the paper. */
  private masked(m: Alpha, job: MarkJob, rough: number, gx: number, gy: number, qx: number, qy: number): number {
    const [s0, s1, s2, s3] = job.offsets, u = qx * 0.0055, v = qy * 0.0055, u2 = qx * 0.009 + s1, v2 = qy * 0.009 + s2, k = job.tooth / TILE;
    const dx = (T(u + s0, v + s1, GRIT) - 0.5) * 6 + (T(u2, v2, CLOUD) - 0.5) * 1.6 + (this.toothAt(job, qx, qy) - 0.5) * 1.5;
    const dy = (T(u + s2 + 0.37, v + s3 + 0.37, GRIT) - 0.5) * 6 + (T(u2, v2, GRIT) - 0.5) * 1.6 + (T(qx * k, qy * k, GRIT) - 0.5) * 1.5;
    return alphaAt(m, gx + dx * rough * job.unit, gy + dy * rough * job.unit);
  }

  wash(target: Target, job: WashJob): void {
    const t = target as CPUTarget, { box, origin, unit, offsets: [s0, s1, s2, s3], cloud, mottle, patches, pooling, dry, wet, crumble, relief, soft, glaze, light, rough, variation } = job, px = t.px, W = t.w;
    const mask = readAlpha(job.mask.canvas, box), clip = job.clip && readAlpha(job.clip, box), blooms = job.blooms.slice(0, MAX_BLOOMS), ca = Math.cos(job.angle), sa = Math.sin(job.angle), M = job.mask;
    const under = glaze || light || wet > 0 ? new Float32Array(box.w * box.h * 4) : null;
    if (under) for (let y = 0; y < box.h; y++) under.set(px.subarray(((box.y + y) * W + box.x) * 4, ((box.y + y) * W + box.x + box.w) * 4), y * box.w * 4);
    for (let y = 0; y < box.h; y++) for (let x = 0; x < box.w; x++) {
      const gx = box.x + x + 0.5, gy = box.y + y + 0.5, narrow = fieldAt(M, box, gx, gy, 0), broad = fieldAt(M, box, gx, gy, 1);
      if (narrow <= 0.002 && broad <= 0.002) continue;
      const cut = clip ? alphaAt(clip, gx, gy) : 1;
      if (cut <= 0) continue;
      const qx = (gx - origin[0]) / unit, qy = (gy - origin[1]) / unit, tooth = this.toothAt(job, qx, qy), kx = qx * cloud, ky = qy * cloud;
      const bx = ((T(kx * 2.1 + s0, ky * 2.1 + s1, CLOUD) - 0.5) * 0.13) / cloud, by = ((T(kx * 2.1 + s2, ky * 2.1 + s3, CLOUD) - 0.5) * 0.13) / cloud, wx = (qx + bx) * cloud, wy = (qy + by) * cloud;
      const c1 = smooth(wx + s1, wy + s0), c2 = smooth(wx * 2.9 + s3, wy * 2.9 + s2), c3 = T(qx * 0.0065 + s2, qy * 0.0065 + s1, GRIT);
      const hx = qx + bx * 0.07, hy = qy + by * 0.07;
      let e: number;
      if (soft) e = smoothstep(0.24, 0.76, narrow + (tooth - 0.5) * 0.2 + (c2 - 0.5) * 0.14 + (T((hx * ca + hy * sa) * 0.0016 + s3, (-hx * sa + hy * ca) * 0.0017 + s1, BRISTLE) - 0.5) * 0.3);
      else {
        const lose = smoothstep(0.44, 0.72, T(qx * 0.0024 + s3, qy * 0.0024 + s1, CLOUD)) * job.lose;
        e = this.masked(mask, job, rough, gx, gy, qx, qy);
        if (lose > 0) e = lerp(e, smoothstep(0.12, 0.88, broad + (c2 - 0.5) * 0.5 + (tooth - 0.5) * 0.12), lose);
      }
      if (e <= 0.003) continue;
      const hair = 0.5 + (T((hx * ca + hy * sa) * 0.0013 + s0, (-hx * sa + hy * ca) * 0.0021 + s3, BRISTLE) - 0.5) * smoothstep(0.25, 0.8, T(kx * 1.9 + s2, ky * 1.9 + s0, CLOUD)), deep = soft ? 1 : broad;
      let a = e;
      if (dry > 0) { const lack = dry * (0.35 + 0.75 * c2 + 0.45 * (1 - smoothstep(0.5, 1, deep))); a *= smoothstep(lack - 0.13, lack + 0.13, hair * 0.6 + tooth * 0.36 + 0.04); }
      if (crumble > 0) a *= smoothstep(-0.16, 0.12, (narrow - 0.5) * 2 - crumble * 1.5 * (tooth - 0.12));
      let tone = 0.5 + (c1 - 0.5) * 1.5 * variation + (hair - 0.5) * 0.16 * mottle + (c2 - 0.5) * 0.5 * mottle;
      let shade = ((c2 - 0.5) * 0.62 + (smooth(kx * 4.7 + s0, ky * 4.7 + s2) - 0.5) * 0.28 + (hair - 0.5) * 0.09 + (c3 - 0.5) * 0.1) * mottle + (tooth - 0.5) * (0.1 + 0.14 * mottle) + (T(qx * 0.017 + s0, qy * 0.017 + s3, GRIT) - 0.5) * 0.24 * mottle;
      const pool = smooth(qx * 0.0021 + s0, qy * 0.0021 + s3) + (c3 - 0.5) * 0.07, bloom = smooth(qx * 0.0029 + s2, qy * 0.0029 + s1) + (c3 - 0.5) * 0.09;
      shade += mottle * (-0.34 * smoothstep(0.55, 0.72, pool) - 0.08 * smoothstep(0.555, 0.585, pool) * (1 - smoothstep(0.585, 0.66, pool)) + 0.22 * smoothstep(0.57, 0.74, bloom) - 0.07 * smoothstep(0.545, 0.57, bloom) * (1 - smoothstep(0.57, 0.6, bloom)));
      if (patches > 0) {
        const p = c1 * 0.62 + c2 * 0.38 + (c3 - 0.5) * 0.035, lost = smoothstep(0.35, 0.65, T(kx * 1.3 + s3, ky * 1.3 + s0, CLOUD)), wa = lerp(0.02, 0.19, lost), wb = lerp(0.19, 0.02, lost);
        const A = smoothstep(0.6 - wa, 0.6 + wa, p), B = 1 - smoothstep(0.37 - wb, 0.37 + wb, p);
        shade += patches * (-0.4 * A - 0.05 * (1 - lost) * A * Math.exp(-Math.max(p - 0.6, 0) / 0.016) + 0.32 * B - 0.04 * lost * B * Math.exp(-Math.max(0.37 - p, 0) / 0.014));
        tone += patches * (0.42 * A - 0.36 * B);
      }
      for (const [cx, cy, r, w] of blooms) {
        const d = Math.hypot(qx - cx, qy - cy) / r + (T(qx * 0.004 + w, qy * 0.004 + w, CLOUD) - 0.5) * 0.55 + (T(qx * 0.013 + w, qy * 0.013 + w, GRIT) - 0.5) * 0.16;
        shade += 0.5 * (1 - smoothstep(0.45, 1, d)) - 0.42 * smoothstep(0.8, 0.97, d) * (1 - smoothstep(0.97, 1.03, d));
      }
      const dust = smoothstep(0.55, 0.8, T(qx * 0.0031 + s3, qy * 0.0031 + s0, CLOUD)) * mottle;
      shade += dust * (0.55 * smoothstep(0.975, 0.99, 1 - tooth) - 0.8 * smoothstep(0.972, 0.99, tooth));
      if (pooling > 0 && !soft) shade -= pooling * smoothstep(0.42, 0.66, T(qx * 0.0023 + s0, qy * 0.0023 + s2, CLOUD)) * (0.4 * (1 - smoothstep(0.55, 0.98, deep)) * c2 + 0.9 * (1 - smoothstep(0.62, 0.93, narrow)) * (0.3 + c3));
      if (relief > 0) { const n = 2.2 * unit; shade += relief * 2.4 * (fieldAt(M, box, gx + n, gy + n, 0) - fieldAt(M, box, gx - n, gy - n, 0)); }
      a *= job.opacity * (1 - mottle * (0.07 * smoothstep(0.55, 0.98, hair) + 0.05 * smoothstep(0.6, 0.95, c3))) * cut;
      pigment(job.ramp, tone, shade);
      const o = ((box.y + y) * W + box.x + x) * 4, i = (y * box.w + x) * 4, ua = px[o + 3]!;
      if (light) { for (let c = 0; c < 3; c++) { px[o + c] = ua ? shine(under![i + c]! / ua, col[c]! * a) * ua : 0; } continue; }
      if (glaze) { for (let c = 0; c < 3; c++) px[o + c] = under![i + c]! * (1 - a + a * col[c]!) + col[c]! * a * (1 - ua); px[o + 3] = ua + a * (1 - ua); continue; }
      if (wet > 0) {
        let r = under![i]!, g = under![i + 1]!, b = under![i + 2]!, n = under![i + 3]!;
        for (const d of [-1, -2, 1]) { const j = (Math.trunc(clamp(y + 0.5 + d * sa * 11 * unit, 0, box.h - 1)) * box.w + Math.trunc(clamp(x + 0.5 + d * ca * 11 * unit, 0, box.w - 1))) * 4; r += under![j]!; g += under![j + 1]!; b += under![j + 2]!; n += under![j + 3]!; }
        if (n > 0.02) { const k = clamp(wet * 0.85 * (n * 0.25) * (0.35 + 0.9 * c2 + 0.4 * (hair - 0.5) + 1.5 * (1 - smoothstep(0.45, 0.95, broad))), 0, 0.92), below = [clamp(r / n), clamp(g / n), clamp(b / n)]; for (let c = 0; c < 3; c++) col[c] = unks(lerp(ks(col[c]!), ks(below[c]!), k)); }
      }
      for (let c = 0; c < 3; c++) px[o + c] = px[o + c]! * (1 - a) + col[c]! * a;
      px[o + 3] = ua + a * (1 - ua);
    }
    t.dirty = true;
  }

  ribbons(target: Target, job: RibbonJob): void {
    const t = target as CPUTarget, { box, origin, unit, grain, smudge, vertices: V, indices: I } = job, px = t.px, stick = job.kind === "stick";
    if (job.kind === "oil") { this.oil(t, job); return; }
    const clip = job.clip && readAlpha(job.clip, box), mask = job.mask && readAlpha(job.mask.canvas, box), dryness = smoothstep(0.1, 0.7, grain);
    const under = stick && grain > 0.45 ? new Float32Array(box.w * box.h * 4) : null;
    if (under) for (let y = 0; y < box.h; y++) under.set(px.subarray(((box.y + y) * t.w + box.x) * 4, ((box.y + y) * t.w + box.x + box.w) * 4), y * box.w * 4);
    const paint = (x: number, y: number, s: number, len: number, v: number, hw: number, press: number, vTone: number, vShade: number, sa: number, sb: number) => {
      const gx = x + 0.5, gy = y + 0.5, qx = (gx - origin[0]) / unit, qy = (gy - origin[1]) / unit;
      let a: number, tone: number, shade: number, pick = 0;
      if (stick) {
        const cap = Math.max(0, 1 - Math.min(s, len - s) / Math.max(hw, 0.5)), d = Math.sqrt(v * v + cap * cap), k = dryness;
        if (d >= 1 + 1 / (hw * unit)) return;
        const broad = smoothstep(5, 13, hw), c = (job.tooth * 0.42) / TILE, h = clamp(0.5 + (lerp(this.toothAt(job, qx * (0.86 + 0.26 * k), qy * (0.86 + 0.26 * k)), T(qy * c + 0.37, qx * c + 0.37, TOOTH), 0.16 * k) - 0.5) * (1 + 0.4 * k));
        const streak = T(s * 0.012 + sa, v * hw * 0.0017 + sb, BRISTLE) - 0.5, slow = T(s * 0.0035 + sb, v * hw * 0.0012 + sa, GRIT);
        const tiny = Math.max(0, 0.5 - 0.6 * unit), edge = clamp((((1 - d) * hw - (1 - h) * (0.8 + 1.2 * k) * Math.min(1, hw * 0.4)) * unit) * (0.5 + tiny) + 0.3 + 0.45 * tiny);
        const p = press * (1 - 0.42 * d * d * k) + ((slow - 0.5) * 0.34 + (T(qx * 0.0045 + 0.13, qy * 0.0045 + 0.13, CLOUD) - 0.5) * 0.42) * k * (1 + 0.9 * broad), soft = 0.36 + 0.16 * broad, flecks = smoothstep(1 - p - soft, 1 - p + soft, h + streak * 0.2 * k) * lerp(1, smoothstep(0.12, 0.5, p), k), clog = smoothstep(0.66, 0.92, p), milk = smoothstep(0.5, 0.78, T(qy * 0.0062 + sa * 0.2 + 0.4, qx * 0.0062 + sb * 0.2 + 0.4, CLOUD)) * 0.42 * press * (1 - d * d), film = Math.max(Math.max(p, 0) * (0.66 - 0.16 * broad) * (1 - d * d) * lerp(1, 0.8 + 0.5 * smoothstep(0.75, 0.3, p), k), milk);
        const solid = clamp(press * 1.1) * (0.84 + 0.16 * smoothstep(0, 0.5, h)), rubbed = 0.9 * Math.min(1, press * 1.25) * smoothstep(0, 0.7, 1 - d) * (0.5 + 0.5 * smoothstep(0.1, 0.9, h + streak * 0.5));
        a = lerp(lerp(solid, 1 - (1 - Math.max(flecks * lerp(0.9, 0.62, broad) * (0.62 + 0.38 * smoothstep(0.2, 0.7, T(qx * 0.019 + 0.6, qy * 0.019 + 0.6, GRIT))), clog * (0.97 - 0.08 * broad))) * (1 - film), k) * edge, rubbed, smudge) * job.opacity;
        tone = vTone + (T(qx * 0.006, qy * 0.006, CLOUD) - 0.5) * 0.9; shade = vShade * (1 - 0.7 * k) + (h - 0.5) * lerp(0.3, 0.12, k) + (slow - 0.5) * lerp(0.5, 0.1, k); pick = 0.34 * k * (1 - flecks) * (0.4 + 1.2 * slow);
      } else {
        const tooth = this.toothAt(job, qx, qy), hair = T(s * 0.0014 + sa, v * hw * 0.0015 + sb, BRISTLE), clump = T(s * 0.0007 + sb, v * hw * 0.0024 + 0.5 + sa, CLOUD), blur = 0.09 * ((sa * 7.13) % 1);
        const side = Math.abs(v) + (clump - 0.5) * 0.34 + (hair - 0.5) * 0.1, end = Math.min(s, len - s) / Math.max(hw, 1), run = s / Math.max(len, 1), lack = grain * (0.3 + 0.55 * clump + 0.5 * run);
        a = (1 - smoothstep(0.8 - blur, 0.8 + Math.max(0.05, 1.2 / (hw * unit)) + blur * 0.4, side)) * smoothstep(0, 0.26, end - hair * 0.2 - clump * 0.24 - 0.5 * v * v) * smoothstep(lack - 0.14, lack + 0.14, hair * 0.62 + tooth * 0.34 + 0.06) * press * (1 - 0.45 * run * run) * job.opacity;
        if (a <= 0.003) return;
        if (mask) a *= this.masked(mask, job, job.rough, gx, gy, qx, qy);
        tone = vTone + (clump - 0.5) * 0.18 + (hair - 0.5) * 0.05;
        shade = vShade + (hair - 0.5) * 0.08 - smoothstep(0.56, 0.76, side) * (1 - smoothstep(0.5, 0.9, grain)) * (1 - smoothstep(0, 0.2, blur)) * 0.24 + (tooth - 0.5) * 0.09;
      }
      if (clip) a *= alphaAt(clip, gx, gy);
      if (a <= 0.003) return;
      pigment(job.ramp, tone, shade);
      if (under && pick > 0) {
        const r = 5 * unit; let red = 0, green = 0, blue = 0, n = 0;
        for (const [dx, dy] of [[r, 0], [-r, 0], [0, r], [0, -r]]) { const j = (Math.trunc(clamp(gy + dy! - box.y, 0, box.h - 1)) * box.w + Math.trunc(clamp(gx + dx! - box.x, 0, box.w - 1))) * 4; red += under[j]!; green += under[j + 1]!; blue += under[j + 2]!; n += under[j + 3]!; }
        if (n > 0.02) { col[0] = lerp(col[0]!, red / n, pick); col[1] = lerp(col[1]!, green / n, pick); col[2] = lerp(col[2]!, blue / n, pick); }
      }
      const o = (y * t.w + x) * 4, keep = 1 - a;
      px[o] = px[o]! * keep + col[0]! * a; px[o + 1] = px[o + 1]! * keep + col[1]! * a; px[o + 2] = px[o + 2]! * keep + col[2]! * a; px[o + 3] = px[o + 3]! * keep + a;
    };
    this.triangles(box, V, I, (x, y, at, a) => paint(x, y, at(2), at(3), at(4), at(5), at(6), at(7), at(8), V[a + 9]!, V[a + 10]!));
    t.dirty = true;
  }

  private oil(t: CPUTarget, job: RibbonJob): void {
    const { box, unit, grain, vertices: V, indices: I, ridge = 0, lamp = [0, 0] } = job, px = t.px, clip = job.clip && readAlpha(job.clip, box);
    const height = (s: number, y: number, len: number, hw: number, p: number, q: number) => {
      const hair = T(s * 0.001 + p, y * 0.0021 + q, BRISTLE), side = Math.abs(y) / hw, e = (len - s) / hw, lip = smoothstep(0.4, 0.72, side) * (1 - smoothstep(0.72, 0.86, side)), heap = (1 - smoothstep(0.15, 0.85, e)) * smoothstep(-0.05, 0.2, e);
      return (hair * 0.62 + lip * 0.42 + heap * 0.4 + (1 - side * side) * 0.34) * (1 - smoothstep(0.7, 0.9, side));
    };
    this.triangles(box, V, I, (x, y, at, a, tx, ty) => {
      const s = at(2), len = at(3), v = at(4), hw = at(5), seed = V[a + 9]!, load = V[a + 10]!, Y = v * hw, p = (seed * 7.31) % 1, q = (seed * 13.7) % 1, l = Math.max(Math.hypot(tx, ty), 1e-5), ux = tx / l, uy = ty / l;
      const hair = T(s * 0.001 + p, Y * 0.0021 + q, BRISTLE), clump = T(s * 0.0016 + q + 0.4, Y * 0.0011 + p + 0.4, CLOUD), run = s / Math.max(len, 1), aa = Math.max(0.05, 0.8 / (hw * unit)), side = Math.abs(v) / 0.8 + (clump - 0.5) * 0.34 + (hair - 0.5) * 0.1;
      let k = 1 - smoothstep(1 - aa, 1 + aa, side); k *= smoothstep(0, 0.16, s / hw - 0.1 - 0.35 * v * v - (hair - 0.5) * 0.12) * smoothstep(0, 0.2, (len - s) / hw - hair * 0.34 - 0.4 * v * v);
      const lack = grain * (0.12 + 0.95 * run * run + 0.35 * (clump - 0.5)); k *= smoothstep(lack - 0.12, lack + 0.1, hair * 0.86 + 0.12 * load);
      const d = Math.max(0.7, 1 / unit), h0 = height(s, Y, len, hw, p, q), up = (ridge * load * Math.min(hw, 16) * 0.34) / d, ds = (height(s + d, Y, len, hw, p, q) - h0) * up, dy = (height(s, Y + d, len, hw, p, q) - h0) * up, sx = ux * ds - uy * dy, sy = uy * ds + ux * dy, lit = -(sx * lamp[0]! + sy * lamp[1]!) / Math.sqrt(1 + sx * sx + sy * sy);
      const away = Math.max(0, -(-uy * lamp[0]! + ux * lamp[1]!) * Math.sign(v)), shade = 0.42 * Math.min(1, ridge) * load * away * (1 - smoothstep(0.96, 1.24, Math.abs(v) / 0.8)) * smoothstep(0.1, 0.6, s / hw) * smoothstep(0.1, 0.6, (len - s) / hw);
      const seen = job.opacity * (clip ? alphaAt(clip, x + 0.5, y + 0.5) : 1), al = clamp(k) * seen, all = al + shade * seen * (1 - al); if (all <= 0.003) return;
      const o = (y * t.w + x) * 4;
      for (let c = 0; c < 3; c++) { const base = at(6 + c), own = clamp(base + base * ((hair - 0.5) * 0.2 + (clump - 0.5) * 0.1) + [0.03, 0.004, -0.034][c]! * (clump - 0.5)); px[o + c] = px[o + c]! * (1 - all) + (lit < 0 ? own * (1 + lit * 0.62) : lerp(own, [1, 0.985, 0.95][c]!, lit * 0.3 + 0.42 * lit ** 5)) * al; }
      px[o + 3] = px[o + 3]! * (1 - all) + all;
    });
    t.dirty = true;
  }

  /** Every pixel of every triangle, once: `at` reads a value there, a is the first corner, and the last two say which way the stroke runs. */
  private triangles(box: Box, V: Float32Array, I: Uint32Array, paint: (x: number, y: number, at: (n: number) => number, a: number, tx: number, ty: number) => void): void {
    const F = RIBBON_FLOATS;
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i]! * F; let b = I[i + 1]! * F, c = I[i + 2]! * F;
      const ax = V[a]!, ay = V[a + 1]!; let area = (V[b]! - ax) * (V[c + 1]! - ay) - (V[c]! - ax) * (V[b + 1]! - ay);
      if (!area) continue;
      if (area < 0) { const q = b; b = c; c = q; area = -area; }
      const bx = V[b]!, by = V[b + 1]!, cx = V[c]!, cy = V[c + 1]!;
      const x0 = Math.max(box.x, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(box.x + box.w - 1, Math.ceil(Math.max(ax, bx, cx))), y0 = Math.max(box.y, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(box.y + box.h - 1, Math.ceil(Math.max(ay, by, cy)));
      // A pixel on an edge two triangles share belongs to one of them only.
      const owns = (px0: number, py0: number, px1: number, py1: number) => (py0 === py1 ? px1 > px0 : py1 < py0);
      const p = V[b + 2]! - V[a + 2]!, q = V[c + 2]! - V[a + 2]!, tx = (p * (cy - ay) - q * (by - ay)) / area, ty = (q * (bx - ax) - p * (cx - ax)) / area;
      const ab = owns(ax, ay, bx, by), bc = owns(bx, by, cx, cy), ca = owns(cx, cy, ax, ay);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const gx = x + 0.5, gy = y + 0.5, wc = (bx - ax) * (gy - ay) - (gx - ax) * (by - ay), wa = (cx - bx) * (gy - by) - (gx - bx) * (cy - by), wb = (ax - cx) * (gy - cy) - (gx - cx) * (ay - cy);
        if (wa < 0 || wb < 0 || wc < 0 || (wc === 0 && !ab) || (wa === 0 && !bc) || (wb === 0 && !ca)) continue;
        const ka = wa / area, kb = wb / area, kc = wc / area, at = (n: number) => V[a + n]! * ka + V[b + n]! * kb + V[c + n]! * kc;
        paint(x, y, at, a, tx, ty);
      }
    }
  }

  paste(target: Target, data: Uint8ClampedArray): void {
    const t = target as CPUTarget, px = t.px;
    for (let i = 0; i < data.length; i += 4) { const a = data[i + 3]! / 255; if (!a) continue; for (let c = 0; c < 3; c++) px[i + c] = px[i + c]! * (1 - a) + (data[i + c]! / 255) * a; px[i + 3] = px[i + 3]! * (1 - a) + a; }
    t.dirty = true;
  }
  show(target: Target, source: HTMLCanvasElement | OffscreenCanvas): void {
    const t = target as CPUTarget, ctx = canvas2d(t.w, t.h);
    ctx.drawImage(source, 0, 0, t.w, t.h); t.px.fill(0); this.paste(t, ctx.getImageData(0, 0, t.w, t.h).data);
  }
  read(target: Target, box: Rect = { x: 0, y: 0, w: target.w, h: target.h }): Uint8ClampedArray<ArrayBuffer> {
    const t = target as CPUTarget, out = new Uint8ClampedArray(box.w * box.h * 4);
    for (let y = 0; y < box.h; y++) for (let x = 0; x < box.w; x++) {
      const o = ((box.y + y) * t.w + box.x + x) * 4, i = (y * box.w + x) * 4, a = t.px[o + 3]!;
      if (a <= 0) continue;
      out[i] = (t.px[o]! / a) * 255; out[i + 1] = (t.px[o + 1]! / a) * 255; out[i + 2] = (t.px[o + 2]! / a) * 255; out[i + 3] = a * 255;
    }
    return out;
  }
  private lit: OffscreenCanvasRenderingContext2D | null = null;
  present(draws: readonly Draw[]): void {
    const ctx = this.out;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = "#000"; ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    for (const d of draws) {
      const t = d.target as CPUTarget;
      if (t.dirty || !t.shown) { t.shown ??= new OffscreenCanvas(t.w, t.h).getContext("2d")!; t.shown.putImageData(new ImageData(this.read(t), t.w, t.h), 0, 0); t.dirty = false; }
      if (d.light) {
        const { width: W, height: H } = this.canvas, [a, b, c, e, f, g] = d.matrix, xs = [f, f + a * t.w, f + c * t.h, f + a * t.w + c * t.h], ys = [g, g + b * t.w, g + e * t.h, g + b * t.w + e * t.h];
        const x = Math.max(0, Math.floor(Math.min(...xs))), y = Math.max(0, Math.floor(Math.min(...ys))), w = Math.min(W, Math.ceil(Math.max(...xs))) - x, h = Math.min(H, Math.ceil(Math.max(...ys))) - y;
        if (w <= 0 || h <= 0) continue;
        const lit = (this.lit ??= new OffscreenCanvas(W, H).getContext("2d", { willReadFrequently: true })!);
        lit.setTransform(1, 0, 0, 1, 0, 0); lit.globalAlpha = 1; lit.fillStyle = "#000"; lit.fillRect(x, y, w, h); lit.setTransform(a, b, c, e, f, g); lit.globalAlpha = d.opacity; lit.drawImage(t.shown.canvas, 0, 0);
        const k = lit.getImageData(x, y, w, h).data, under = ctx.getImageData(x, y, w, h), u = under.data;
        for (let i = 0; i < u.length; i++) if (i % 4 < 3 && k[i]) u[i] = shine(u[i]! / 255, k[i]! / 255) * 255;
        ctx.putImageData(under, x, y);
        continue;
      }
      ctx.setTransform(...(d.matrix as [number, number, number, number, number, number])); ctx.globalAlpha = d.opacity; ctx.drawImage(t.shown.canvas, 0, 0);
    }
  }
  dispose(): void {}
}
