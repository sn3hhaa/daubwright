import { fail } from "./errors.ts";
import { readPixels } from "./puppet.ts";
import { makeRng as random } from "../math.ts";
import type { Seed } from "../types.ts";
import { clamp } from "./time.ts";
import type { Layer, Surface } from "../types.ts";

/**
 * Ground, hedges or clouds that scroll for ever. Paint a picture `length + overlap` px wide whose outlines are the
 * same at x and x + length; its far end is laid over its start along a ragged brush edge. Place the result at the
 * positions `repeats` gives.
 */
export function strip(stage: { readonly scale: number; layer(options: { w: number; h: number; seed?: Seed }): Layer }, { length, height, overlap = length * 0.15, seed = "strip" }: { length: number; height: number; overlap?: number; seed?: Seed }, paint: (surface: Surface) => void): Layer {
  if (!(overlap > 0 && overlap < length)) fail("bad-argument", "strip: overlap must be above 0 and below the length");
  const long = stage.layer({ w: length + overlap, h: height, seed }), k = stage.scale;
  paint(long);
  const from = readPixels(long), width = Math.round(length * k), lap = Math.min(from.width - width, Math.round(overlap * k)), data = new Uint8ClampedArray(width * from.height * 4), next = random(seed + "/edge");
  long.dispose();
  let edge = 0.5, aim = 0.5;
  for (let y = 0; y < from.height; y++) {
    if (y % Math.max(2, Math.round(9 * k)) === 0) aim = 0.2 + next() * 0.6;
    edge += (aim - edge) * 0.35;
    const hair = (next() - 0.5) * 0.05, row = y * from.width * 4;
    data.set(from.data.subarray(row, row + width * 4), y * width * 4);
    for (let x = 0; x < lap; x++) {
      const t = clamp((x / lap - edge - hair) / 0.05 + 0.5), i = row + x * 4, j = i + width * 4, o = (y * width + x) * 4, a = from.data[i + 3]! * t, b = from.data[j + 3]! * (1 - t), sum = a + b;
      for (let c = 0; c < 3; c++) data[o + c] = sum ? (from.data[i + c]! * a + from.data[j + c]! * b) / sum : 0;
      data[o + 3] = sum;
    }
  }
  const out = stage.layer({ w: length, h: height, seed: seed + "/joined" });
  out.paste({ width, height: from.height, data });
  return out;
}
