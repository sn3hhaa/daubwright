import { opening, order } from "./cover.ts";
import { fail } from "./errors.ts";
import { readPixels } from "./puppet.ts";
import type { Pixels } from "./warp.ts";
import type { Layer, Plane, Shape, Shapes, Sprite, Stage } from "../types.ts";

type Studio = Pick<Stage, "scale" | "layer">;
type Placed = Pick<Sprite, "x" | "y" | "rotation" | "scaleX" | "scaleY" | "anchor">;

/**
 * Cuts a moving sprite to shapes that stay where they are, such as the rim of a mug it hides behind. Returns a layer to
 * show in place of the whole one. `inside: false` keeps what lies outside the shapes instead.
 */
export function cutter(stage: Studio): (layer: Layer, at: Placed, shapes: Shapes, options?: { inside?: boolean }) => Layer {
  const read = new WeakMap<Layer, Pixels>();
  let out: Layer | null = null, grit: Float32Array | null = null;
  return (layer, { x, y, rotation, scaleX, scaleY, anchor }, shapes, { inside = true } = {}) => {
    if (!scaleX || !scaleY) return layer;
    let pixels = read.get(layer);
    if (!pixels) read.set(layer, (pixels = readPixels(layer)));
    const { width, height } = pixels, c = Math.cos(rotation), s = Math.sin(rotation), list = (Array.isArray(shapes) ? shapes : [shapes]) as readonly Shape[];
    const local = list.map((shape): Shape => ({ closed: true, pts: shape.pts.map(([px, py]) => { const dx = px - x, dy = py - y; return [(dx * c + dy * s) / scaleX + anchor[0], (-dx * s + dy * c) / scaleY + anchor[1]] as const; }) }));
    if (!grit || grit.length !== width * height) grit = order("bloom", width, height, "cut");
    const g = grit, seen = opening(local, width, height, stage.scale, (i) => (g[i]! * 9) % 1), data = new Uint8ClampedArray(pixels.data);
    for (let i = 0; i < seen.length; i++) data[i * 4 + 3] = data[i * 4 + 3]! * (inside ? seen[i]! : 1 - seen[i]!);
    if (!out || out.width !== layer.width || out.height !== layer.height) { out?.dispose(); out = stage.layer({ w: layer.width, h: layer.height, seed: "cut" }); }
    out.clear();
    return out.paste({ width, height, data });
  };
}

export type Corners = readonly [topLeft: readonly [number, number], topRight: readonly [number, number], bottomRight: readonly [number, number], bottomLeft: readonly [number, number]];
export interface Onto {
  readonly sprite: Sprite;
  /** Move the four corners, in the plane's px. */
  to(corners: Corners): void;
  /** Read the painting again after painting more on it. */
  refresh(): void;
}

/** The map from a flat w by h picture to four corners as a camera would see it: nine numbers. */
export function perspective(w: number, h: number, [a, b, c, d]: Corners): readonly number[] {
  const dx1 = b[0] - c[0], dx2 = d[0] - c[0], dy1 = b[1] - c[1], dy2 = d[1] - c[1], sx = a[0] - b[0] + c[0] - d[0], sy = a[1] - b[1] + c[1] - d[1], det = dx1 * dy2 - dx2 * dy1;
  if (Math.abs(det) < 1e-9) fail("bad-argument", "onto: the four corners do not make a flat picture");
  const g = (sx * dy2 - dx2 * sy) / det, i = (dx1 * sy - sx * dy1) / det;
  return [(b[0] - a[0] + g * b[0]) / w, (d[0] - a[0] + i * d[0]) / h, a[0], (b[1] - a[1] + g * b[1]) / w, (d[1] - a[1] + i * d[1]) / h, a[1], g / w, i / h, 1];
}
const inverse = ([a, b, c, d, e, f, g, h, i]: readonly number[]) => [e! * i! - f! * h!, c! * h! - b! * i!, b! * f! - c! * e!, f! * g! - d! * i!, a! * i! - c! * g!, c! * d! - a! * f!, d! * h! - e! * g!, b! * g! - a! * h!, a! * e! - b! * d!];

/** Lays a flat painting on a tilted surface, such as a sheet of paper in real footage, by its four corners. */
export function onto(stage: Studio & Pick<Stage, "width" | "height">, painting: Layer, corners: Corners, { plane }: { plane: Plane }): Onto {
  const k = stage.scale, W = Math.round(stage.width * k), H = Math.round(stage.height * k), layer = stage.layer({ w: stage.width, h: stage.height, seed: "onto" }), sprite = plane.sprite(layer);
  let sizes: Pixels[] = [];
  const half = ({ width, height, data }: Pixels): Pixels => {
    const w = Math.max(1, width >> 1), h = Math.max(1, height >> 1), out = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let a = 0; const rgb = [0, 0, 0]; for (let j = 0; j < 4; j++) { const o = ((y * 2 + (j >> 1)) * width + x * 2 + (j & 1)) * 4, q = data[o + 3]!; a += q; for (let i = 0; i < 3; i++) rgb[i]! += data[o + i]! * q; } if (a) { const o = (y * w + x) * 4; for (let i = 0; i < 3; i++) out[o + i] = rgb[i]! / a; out[o + 3] = a / 4; } }
    return { width: w, height: h, data: out };
  };
  const self: Onto = {
    sprite,
    refresh() { sizes = [readPixels(painting)]; while (sizes.at(-1)!.width > 32 && sizes.at(-1)!.height > 32 && sizes.length < 5) sizes.push(half(sizes.at(-1)!)); },
    to(next) {
      if (next.some((p) => !Number.isFinite(p[0]) || !Number.isFinite(p[1]))) fail("bad-argument", "onto: corners must be numbers");
      const at = next.map(([x, y]) => [x * k, y * k] as const) as unknown as Corners, full = sizes[0]!, area = Math.abs(at.reduce((s, p, i) => { const q = at[(i + 1) % 4]!; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
      const level = Math.max(0, Math.min(sizes.length - 1, Math.round(Math.log2(Math.sqrt((full.width * full.height) / Math.max(1, area)))))), { width, height, data } = sizes[level]!, m = inverse(perspective(width, height, at)), out = new Uint8ClampedArray(W * H * 4);
      const x0 = Math.max(0, Math.floor(Math.min(...at.map((p) => p[0])))), x1 = Math.min(W, Math.ceil(Math.max(...at.map((p) => p[0])))), y0 = Math.max(0, Math.floor(Math.min(...at.map((p) => p[1])))), y1 = Math.min(H, Math.ceil(Math.max(...at.map((p) => p[1]))));
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        const px = x + 0.5, py = y + 0.5, w = m[6]! * px + m[7]! * py + m[8]!, u = (m[0]! * px + m[1]! * py + m[2]!) / w - 0.5, v = (m[3]! * px + m[4]! * py + m[5]!) / w - 0.5;
        if (!(u > -1 && v > -1 && u < width && v < height)) continue;
        const i = Math.floor(u), j = Math.floor(v), fx = u - i, fy = v - j, o = (y * W + x) * 4;
        let r = 0, g = 0, b = 0, a = 0;
        for (let q = 0; q < 4; q++) { const sx = i + (q & 1), sy = j + (q >> 1); if (sx < 0 || sy < 0 || sx >= width || sy >= height) continue; const s = (sy * width + sx) * 4, t = (q & 1 ? fx : 1 - fx) * (q >> 1 ? fy : 1 - fy) * data[s + 3]!; r += data[s]! * t; g += data[s + 1]! * t; b += data[s + 2]! * t; a += t; }
        if (a) { out[o] = r / a; out[o + 1] = g / a; out[o + 2] = b / a; out[o + 3] = a; }
      }
      layer.clear(); layer.paste({ width: W, height: H, data: out });
    },
  };
  self.refresh(); self.to(corners);
  return self;
}
