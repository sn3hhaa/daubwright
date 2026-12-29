// Telling the figures from their ground: from a finder's answer if there is one, or else from colour, place and movement.
import { clamp, lerp, smoothstep } from "../math.ts";
import { blur, nearest } from "./see.ts";
import type { Picture } from "./see.ts";
import type { Flow } from "./follow.ts";

export interface Spot { x: number; y: number; size: number; /** 0 to 1. */ sure: number }
const STEP = 3;
const logit = (v: number) => Math.log(clamp(v, 0.02, 0.98) / (1 - clamp(v, 0.02, 0.98)));

/**
 * How likely each pixel belongs to a figure, 0 to 1, crisp at its edges. colours are the picture's own pots of paint.
 * seen is a finder's answer for this frame. was is the last answer moved to where things are now, or null at the start of a shot.
 */
export function figure(p: Picture, use: Float32Array, colours: Float32Array, count: number, flow: Flow | null, seen: Float32Array | null, was: Float32Array | null, spots: readonly Spot[], /** How much each pixel's light differs from the last frame: smooth sky beside a mover seems to move, but does not change. */ changed: Float32Array | null = null, /** The last answer where it was. */ old: Float32Array | null = null): Float32Array {
  const { w, h } = p, W = Math.ceil(w / STEP), H = Math.ceil(h / STEP), n = W * H, bin = new Uint8Array(w * h), small = new Uint8Array(n);
  for (let i = 0; i < bin.length; i++) bin[i] = nearest(colours, count, p.L[i]!, p.a[i]!, p.b[i]!);
  const from = (x: number, y: number) => Math.min(h - 1, y * STEP + 1) * w + Math.min(w - 1, x * STEP + 1);
  // Colours that fill the rim of the frame, or lie scattered all over it, are ground.
  const rim = new Float32Array(count), all = new Float32Array(count), cx = new Float32Array(count), cy = new Float32Array(count), far = new Float32Array(count), band = Math.max(2, Math.round(Math.min(W, H) * 0.05)); let edge = 0;
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { const b = (small[i] = bin[from(x, y)]!); all[b]! += 1; cx[b]! += x; cy[b]! += y; if (x < band || y < band || x >= W - band || y >= H - band) { rim[b]! += 1; edge++; } }
  for (let b = 0; b < count; b++) if (all[b]) { cx[b]! /= all[b]!; cy[b]! /= all[b]!; }
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { const b = small[i]!; far[b]! += Math.hypot(x - cx[b]!, y - cy[b]!) / Math.min(W, H); }
  const kin = (a: number, b: number) => Math.exp(-((colours[a * 3]! - colours[b * 3]!) ** 2 + 4 * ((colours[a * 3 + 1]! - colours[b * 3 + 1]!) ** 2 + (colours[a * 3 + 2]! - colours[b * 3 + 2]!) ** 2)) / 0.012);
  const tell = Array.from({ length: count }, (_, b) => { let near = 0, size = 0; for (let c = 0; c < count; c++) { const k = kin(b, c); near += (rim[c]! / Math.max(1, edge)) * k; size += (all[c]! / n) * k; } return (1 - smoothstep(0.25, 1.1, near / Math.max(0.02, size))) * (1 - smoothstep(0.28, 0.75, far[b]! / Math.max(1, all[b]!))); });
  let us = 0, vs = 0; if (flow) { us = Float32Array.from(flow.u).sort()[flow.u.length >> 1]!; vs = Float32Array.from(flow.v).sort()[flow.v.length >> 1]!; }
  // Round a spot someone pointed out, the colours met mostly inside it are the thing, and those seen all over the frame are not.
  const own = seen ? spots.map((q) => { const f = new Float32Array(count), g = new Float32Array(count).fill(0.5); for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { const r = Math.hypot(x * STEP - q.x, y * STEP - q.y) / q.size, b = small[i]!; if (r < 0.45) f[b]! += 1; else if (r > 0.7) g[b]! += r < 1.1 ? 1 : 0.5; } return Float32Array.from(f, (_, b) => { let x = 0, y = 0; for (let c = 0; c < count; c++) { const k = kin(b, c); x += f[c]! * k; y += g[c]! * k; } return smoothstep(0.28, 0.55, x / (x + y)); }); }) : [];
  const prior = new Float32Array(n);
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
    const j = from(x, y), mid = 1 - smoothstep(0.2, 0.75, Math.hypot((x / W - 0.5) * 1.1, y / H - 0.52)); let s = seen ? seen[j]! : tell[small[i]!]! * (0.45 + 0.55 * mid);
    // What changed where the ground was is something new; where a figure was, it may only be the ground coming back.
    if (flow) s = Math.max(s, 0.85 * smoothstep(seen ? 1.6 : 0.7, seen ? 4 : 2.6, Math.hypot(flow.u[j]! - us, flow.v[j]! - vs)) * (seen ? smoothstep(0.55, 0.85, tell[small[i]!]!) * (changed ? smoothstep(0.03, 0.08, changed[j]!) : 1) * (1 - (old?.[j] ?? 0)) : 1));
    if (was) s = seen ? s + (was[j]! - s) * (changed ? lerp(0.72, 0.12, smoothstep(0.01, 0.05, changed[j]!)) : 0.35) : 0.35 * s + 0.65 * was[j]!;
    for (const [k, q] of spots.entries()) { const r = Math.hypot(x * STEP - q.x, y * STEP - q.y) / q.size; if (seen ? r < 0.72 : r < 0.55) s = Math.max(s, q.sure * (own[k] ? Math.max(own[k]![small[i]!]!, 1 - smoothstep(0.26, 0.34, r)) * (1 - smoothstep(0.5, 0.72, r)) : 1)); }
    prior[i] = use[j]! > 0.5 ? s : 0;
  }
  // The guess teaches the colours of figure and ground, and they correct the guess.
  let like = seen ? prior.map((v) => smoothstep(0.12, 0.72, v)) : blur(prior, W, H, 2); const ratio = new Float32Array(count);
  for (let round = 0; round < (seen ? 1 : 5); round++) {
    const f = new Float32Array(count).fill(0.5), g = new Float32Array(count).fill(0.5); let F = count / 2, G = count / 2;
    for (let i = 0; i < n; i++) { const s = like[i]!, b = small[i]!; f[b]! += s; g[b]! += 1 - s; F += s; G += 1 - s; }
    for (let b = 0; b < count; b++) { let x = 0, y = 0; for (let c = 0; c < count; c++) { const k = kin(b, c); x += f[c]! * k; y += g[c]! * k; } ratio[b] = clamp(Math.log((x / F) / (y / G)), -3, 3); }
    if (seen) break;
    const next = new Float32Array(n); for (let i = 0; i < n; i++) next[i] = 1 / (1 + Math.exp(-(0.75 * ratio[small[i]!]! + 0.9 * logit(prior[i]!) * 0.6 + 1.5 * (like[i]! - 0.45) * 2)));
    like = blur(next, W, H, round < 4 ? 2 : 1);
  }
  // Whole figures only: gaps closed, crumbs dropped.
  const on = new Uint8Array(n); const wide = seen ? like : blur(like, W, H, 2); for (let i = 0; i < n; i++) on[i] = like[i]! > 0.5 || wide[i]! > 0.55 ? 1 : 0;
  close(on, W, H, seen ? 1 : 3); keepWhole(on, W, H);
  const soft = blur(Float32Array.from(on), W, H, 1), out = new Float32Array(w * h);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    const X = clamp((x - 1) / STEP, 0, W - 1.001), Y = clamp((y - 1) / STEP, 0, H - 1.001), a = X | 0, b = Y | 0, u = X - a, v = Y - b, k = b * W + a, r = a + 1 < W ? 1 : 0, d = b + 1 < H ? W : 0;
    const s = (soft[k]! * (1 - u) + soft[k + r]! * u) * (1 - v) + (soft[k + d]! * (1 - u) + soft[k + d + r]! * u) * v;
    out[i] = use[i]! < 0.5 ? 0 : s < 0.08 ? 0 : s > 0.92 ? 1 : clamp(s + 0.12 * ratio[bin[i]!]!);
  }
  return blur(out, w, h, 1);
}

function grow(on: Uint8Array, w: number, h: number, r: number, value: 0 | 1): Uint8Array {
  let from = on; for (let k = 0; k < r; k++) { const to = from.slice(); for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) if (from[i] !== value && ((x && from[i - 1] === value) || (x < w - 1 && from[i + 1] === value) || (y && from[i - w] === value) || (y < h - 1 && from[i + w] === value))) to[i] = value; from = to; }
  return from;
}
function close(on: Uint8Array, w: number, h: number, r: number): void { on.set(grow(grow(on, w, h, r, 1), w, h, r, 0)); on.set(grow(grow(on, w, h, 1, 0), w, h, 1, 1)); }
/** Drop pieces much smaller than the largest, and fill what is enclosed. */
function keepWhole(on: Uint8Array, w: number, h: number): void {
  const n = w * h, seen = new Uint8Array(n), stack = new Int32Array(n), parts: { value: number; at: Int32Array; rim: boolean }[] = [];
  for (let s = 0; s < n; s++) {
    if (seen[s]) continue; const value = on[s]!, at: number[] = []; let top = 0, rim = false; stack[top++] = s; seen[s] = 1;
    while (top) { const i = stack[--top]!, x = i % w; at.push(i); if (!x || x === w - 1 || i < w || i >= n - w) rim = true; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < n && !seen[j] && on[j] === value) { seen[j] = 1; stack[top++] = j; } }
    parts.push({ value, at: Int32Array.from(at), rim });
  }
  const most = Math.max(0, ...parts.filter((p) => p.value).map((p) => p.at.length));
  for (const p of parts) { if (p.value && (p.at.length < most * 0.1 || p.at.length < n * 0.004)) for (const i of p.at) on[i] = 0; if (!p.value && !p.rim && p.at.length < most * (seen ? 0.05 : 0.12)) for (const i of p.at) on[i] = 1; }
}
