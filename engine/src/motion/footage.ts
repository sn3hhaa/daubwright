import { fail } from "./errors.ts";
import { inner } from "./inner.ts";
import type { Plane, Sprite, Stage } from "../types.ts";

/** A clip that can give any of its pictures by number, the same picture every time. */
export interface FrameSource {
  readonly width: number; readonly height: number;
  readonly fps: number; readonly frames: number;
  /** Picture n, counted from 0 in the order it is seen. */
  frame(n: number): Promise<ImageBitmap | VideoFrame | ImageData>;
  close(): void;
}
export interface FootageOptions {
  readonly plane: Plane;
  /** Where the picture lies on the plane. Default: the whole stage. */
  readonly box?: { readonly x: number; readonly y: number; readonly w: number; readonly h: number };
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
export interface Footage {
  readonly sprite: Sprite;
  /** Put up the picture for a moment of the film. A loop, film or export waits until that exact picture is there. */
  at(seconds: number): void;
  /** Which picture belongs to a moment. */
  frameAt(seconds: number): number;
  remove(): void;
}

/** Real video as a layer: paint planes below and above it as usual. */
export function footage(stage: Pick<Stage, "width" | "height" | "scale" | "layer">, source: FrameSource, { plane, box = { x: 0, y: 0, w: stage.width, h: stage.height }, fit = "cover", from = 0, speed = 1, after = "hold", ahead = 3 }: FootageOptions): Footage {
  if (!(source.frames >= 1 && source.fps > 0 && source.width > 0 && source.height > 0)) fail("bad-argument", "footage: the clip has no size, frame rate or pictures");
  const layer = stage.layer({ w: box.w, h: box.h, seed: "footage" }), sprite = plane.sprite(layer, { x: box.x, y: box.y }), kept = new Map<number, Promise<void> | Uint8ClampedArray>();
  const w = Math.max(1, Math.round(box.w * stage.scale)), h = Math.max(1, Math.round(box.h * stage.scale)), k = fit === "cover" ? Math.max(w / source.width, h / source.height) : Math.min(w / source.width, h / source.height);
  const sheet = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true })!;
  sheet.imageSmoothingQuality = "high";
  let want = -1, on = -1, gone = false;

  const read = (picture: ImageBitmap | VideoFrame | ImageData) => {
    let from: CanvasImageSource;
    if ("data" in picture) { const c = new OffscreenCanvas(picture.width, picture.height); c.getContext("2d")!.putImageData(picture, 0, 0); from = c; } else from = picture;
    sheet.clearRect(0, 0, w, h);
    sheet.drawImage(from, (w - source.width * k) / 2, (h - source.height * k) / 2, source.width * k, source.height * k);
    if ("close" in picture) picture.close();
    return sheet.getImageData(0, 0, w, h).data;
  };
  const show = (n: number) => { const data = kept.get(n); if (gone || on === n || !(data instanceof Uint8ClampedArray)) return; layer.clear(); layer.paste({ width: w, height: h, data }); on = n; };
  const load = (n: number): Promise<void> => {
    const had = kept.get(n);
    if (had instanceof Promise) return had;
    if (had) return Promise.resolve();
    const coming = source.frame(n).then((picture) => { if (gone || !kept.has(n)) { if ("close" in picture) picture.close(); return; } kept.set(n, read(picture)); }, (error) => { kept.delete(n); throw error; });
    kept.set(n, coming);
    return coming;
  };
  const step = (n: number, by: number) => (after === "repeat" ? (((n + by) % source.frames) + source.frames) % source.frames : Math.min(source.frames - 1, Math.max(0, n + by)));
  const self: Footage = {
    sprite,
    frameAt(seconds) {
      if (!Number.isFinite(seconds)) fail("bad-argument", "footage: seconds must be a number, got " + seconds);
      return step(Math.floor((from + seconds * speed) * source.fps + 1e-4), 0);
    },
    at(seconds) {
      const n = want = self.frameAt(seconds), near = new Set(Array.from({ length: ahead + 1 }, (_, i) => step(n, i * Math.max(1, Math.round(Math.abs(speed))) * Math.sign(speed || 1))));
      for (const key of [...kept.keys()]) if (!near.has(key) && key !== on && kept.size > ahead + 6) kept.delete(key);
      if (kept.get(n) instanceof Uint8ClampedArray) show(n);
      else inner(stage).waits.add(load(n).then(() => { if (want === n) show(n); }));
      for (const key of near) load(key).catch(() => {});
    },
    remove() { gone = true; kept.clear(); sprite.remove(); layer.dispose(); source.close(); },
  };
  return self;
}
