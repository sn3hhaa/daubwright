// Faces too small to paint well at the size of the picture. Each is painted closer to the photo, from an enlarged part of it, and set back with a soft edge; and the person is told.
import { clamp, smoothstep } from "../math.ts";
import { blur } from "../repaint/see.ts";
import type { Mark } from "../people/index.ts";
import type { find } from "./index.ts";

type Found = ReturnType<typeof find>;
export type Tint = (r: number, g: number, b: number) => readonly [number, number, number];
/** A head to be painted from closer: its box in the picture, that part of the photo enlarged, who is in it, and how much of each pixel it covers. */
export interface Head { box: { x: number; y: number; w: number; h: number }; photo: ImageData; seen: Found; mask: OffscreenCanvas }

/** A face lower than this share of the picture's short side is small: its eyes are then no wider than a few of the finest strokes. */
export const SMALL = 0.16;
/** The most faces painted from closer in one picture, largest first. */
const MOST = 12;
const canvas = (w: number, h: number) => { const x = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true })!; x.imageSmoothingQuality = "high"; return x; };

/** The small faces of a picture of W by H, largest first. */
export const smallFaces = (faces: Found["faces"], W: number, H: number): Found["faces"] => faces.filter((f) => f.size * H < SMALL * Math.min(W, H)).sort((a, b) => b.size - a.size);

/** What to tell the person of them. px: the height of the photo in its own pixels. */
export function smallNotes(small: Found["faces"], px: number, closer: boolean, name = ""): string[] {
  const whole = (v: number) => Math.round(v * 100), done = (i: number) => (!closer ? "It was painted like the rest, as asked" : i < MOST ? "It was painted closer to the photo than the rest" : "There are too many to paint each closer, so it was painted like the rest");
  return small.map((f, i) => `${name}the face ${whole(f.x)}% across and ${whole(f.y)}% down is too small to paint well: ${whole(f.size)}% of the photo's height${f.size * px < 60 ? `, only ${Math.round(f.size * px)} pixels` : ""}. ${done(i)}. Look at it; a photo cropped closer round the people helps most.`);
}

/** The small faces, each enlarged. source is drawn over the whole picture of W by H; look finds who is in a part of it. */
export function heads(source: CanvasImageSource, W: number, H: number, small: Found["faces"], look: (part: OffscreenCanvas, marks: readonly Mark[]) => Found, tint?: Tint): Head[] {
  return small.slice(0, MOST).map((f) => {
    const s = f.size * H, X = f.x * W, Y = f.y * H - 0.08 * s, side = s * 2.3, x = Math.max(0, Math.floor(X - side / 2)), y = Math.max(0, Math.floor(Y - side / 2)), box = { x, y, w: Math.max(1, Math.min(W, Math.ceil(X + side / 2)) - x), h: Math.max(1, Math.min(H, Math.ceil(Y + side / 2)) - y) }, z = (small.length > 4 ? 640 : 900) / side, w = Math.max(8, Math.round(box.w * z)), h = Math.max(8, Math.round(box.h * z));
    const c = canvas(w, h); c.drawImage(source, -x * z, -y * z, W * z, H * z); const seen = look(c.canvas, [{ x: (f.x * W - x) / box.w, y: (f.y * H - y) / box.h, size: s / box.h }]), photo = c.getImageData(0, 0, w, h);
    if (tint) for (let i = 0; i < photo.data.length; i += 4) photo.data.set(tint(photo.data[i]!, photo.data[i + 1]!, photo.data[i + 2]!), i);
    // The person inside a round of the head, thinning out into the painting round it.
    const m = canvas(w, h); if (seen.people) m.drawImage(seen.mask, 0, 0, w, h); else m.fillRect(0, 0, w, h); const d = m.getImageData(0, 0, w, h), own = blur(Float32Array.from({ length: w * h }, (_, i) => d.data[i * 4 + 3]! / 255), w, h, Math.max(1, Math.round(side * z * 0.006)));
    for (let v = 0, i = 0; v < h; v++) for (let u = 0; u < w; u++, i++) d.data[i * 4 + 3] = 255 * clamp(own[i]!) * (1 - smoothstep(0.72, 1.05, Math.hypot(x + (u + 0.5) / z - X, y + (v + 0.5) / z - Y) / s)); m.putImageData(d, 0, 0);
    return { box, photo, seen, mask: m.canvas };
  });
}
