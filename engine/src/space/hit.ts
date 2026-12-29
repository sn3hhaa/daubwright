import { Frame, swellAt } from "./frame.ts";
import type { Vec3 } from "./math.ts";
import type { Place } from "./place.ts";
import type { Sight } from "./index.ts";
import type { Found, Paint } from "../../../skills/daubwright/assets/engine/space-api.d.ts";

const dot = (a: readonly number[], b: readonly number[]) => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
const cross = (a: readonly number[], b: readonly number[]): Vec3 => [a[1]! * b[2]! - a[2]! * b[1]!, a[2]! * b[0]! - a[0]! * b[2]!, a[0]! * b[1]! - a[1]! * b[0]!];
const less = (a: readonly number[], b: readonly number[]): Vec3 => [a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!];
const SIZE = 96, solid = new WeakMap<Paint, Uint8ClampedArray>();

/** Whether a picture has paint at u, v, from a small copy of it. */
function painted(paint: Paint, u: number, v: number): boolean {
  let px = solid.get(paint);
  if (!px) { const x = new OffscreenCanvas(SIZE, SIZE).getContext("2d", { willReadFrequently: true })!; x.drawImage(paint.source as CanvasImageSource, 0, 0, SIZE, SIZE); px = x.getImageData(0, 0, SIZE, SIZE).data; solid.set(paint, px); }
  return px[(Math.min(SIZE - 1, Math.floor(v * SIZE)) * SIZE + Math.min(SIZE - 1, Math.floor(u * SIZE))) * 4 + 3]! > 60;
}
/** Where a ray crosses a triangle: distance and the shares of b and c. front is false from behind. */
function triangle(from: Vec3, to: Vec3, a: Vec3, b: Vec3, c: Vec3): { t: number; u: number; v: number; front: boolean } | null {
  const e = less(b, a), f = less(c, a), p = cross(to, f), det = dot(e, p);
  if (Math.abs(det) < 1e-9) return null;
  const s = less(from, a), u = dot(s, p) / det, q = cross(s, e), v = dot(to, q) / det, t = dot(f, q) / det;
  return u < 0 || v < 0 || u + v > 1 || t <= 0 ? null : { t, u, v, front: det > 0 };
}

/** The nearest painted thing of one place on a ray, in that place's own metres. Mist never counts. */
export function hit(place: Place, from: Vec3, to: Vec3, sight: Sight, flat: boolean, _seconds: number): Found | null {
  let best: Found | null = null;
  const keep = (far: number, kind: Found["kind"], thing: Found["thing"]) => { if (!best || far < best.far) best = { place, kind, thing, far, at: from.map((v, i) => v + to[i]! * far) as Vec3 }; };
  const ground = place.land?.hit(from, to, 400), waves = place.land?.swell ?? [];
  if (ground) keep(Math.hypot(...less(ground, from)), "ground", null);
  for (const s of place.parts.sheets) {
    if (!s.visible) continue;
    const part = Object.assign(new Frame(), { x: s.x, y: s.y, z: s.z, yaw: s.yaw, pitch: s.pitch, roll: s.roll }), wide = s.nu + 1;
    const points = Array.from({ length: s.data.length / 5 }, (_, i) => { const p = part.toWorld(s.data.subarray(i * 5 + 2, i * 5 + 5) as unknown as number[]); p[1] += swellAt(waves, p[0], p[2]); return p; });
    for (let j = 0; j < s.nv; j++) for (let i = 0; i < s.nu; i++) {
      const o = j * wide + i;
      for (const [a, b, c] of [[o, o + wide, o + 1], [o + 1, o + wide, o + wide + 1]] as const) {
        const h = triangle(from, to, points[a]!, points[b]!, points[c]!);
        if (!h || (s.cutaway && !h.front)) continue;
        const uv = (k: 0 | 1) => s.data[a * 5 + k]! * (1 - h.u - h.v) + s.data[b * 5 + k]! * h.u + s.data[c * 5 + k]! * h.v;
        if (painted(s.paint, uv(0), uv(1))) keep(h.t, "sheet", s);
      }
    }
  }
  for (const c of place.parts.cards) {
    if (!c.visible || c.opacity < 0.2 || c.range) continue;
    const y = c.y + swellAt(waves, c.x, c.z), back = flat ? [-sight.forward[0], -sight.forward[2]] : [sight.eye[0] - c.x, sight.eye[2] - c.z], l = Math.hypot(back[0]!, back[1]!) || 1, [tx, tz] = c.yaw === "camera" ? [back[0]! / l, back[1]! / l] : [-Math.sin(c.yaw), Math.cos(c.yaw)];
    const right: Vec3 = [tz!, 0, -tx!], lean = [-tx! * (1 - c.stand), c.stand, -tz! * (1 - c.stand)], n = Math.hypot(...lean), up = lean.map((v) => v / n), face = cross(right, up), k = dot(to, face);
    if (Math.abs(k) < 1e-6) continue;
    const t = dot(less([c.x, y, c.z], from), face) / k, d = from.map((v, i) => v + to[i]! * t - [c.x, y, c.z][i]!), a = dot(d, right), b = dot(d, up), s = Math.sin(c.turn), q = Math.cos(c.turn);
    let across = a * q + b * s;
    const high = -a * s + b * q;
    if (c.flip) across = -across;
    const u = across / c.w + c.box[0], v = 1 - (high / c.h + c.box[1]);
    if (t > 0 && u >= 0 && u < 1 && v >= 0 && v < 1 && painted(c.paint, u, v)) { const figure = place.parts.figures.get(c); keep(t, figure ? "figure" : "card", figure ?? c); }
  }
  return best;
}
