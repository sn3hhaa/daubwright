// The whole job: a clip in, painted posts out.
import { createStage } from "../index.ts";
import { rect } from "../shapes.ts";
import { writeVideo } from "../video/write.ts";
import { makeFilm, reframe, shapes } from "./film.ts";
import type { FilmOptions, ShapeName } from "./film.ts";
import type { Progress, Study } from "./study.ts";
import type { World } from "./worlds.ts";
import type { FrameSource } from "../video/read.ts";

export interface PostOptions extends FilmOptions { shapes: readonly ShapeName[]; sound?: AudioBuffer | null; from?: number; progress?: Progress; stop?: AbortSignal; /** Shown each finished frame, before cropping. */ watch?: (frame: OffscreenCanvas, n: number) => void }

/** Painted paper for a picture that does not fill the post. */
async function mount(world: World, width: number, height: number): Promise<OffscreenCanvas> {
  const out = new OffscreenCanvas(width, height), stage = await createStage({ width, height, seed: "mount", paper: "#f7efe2" }), [c, d, e] = world.paper, inset = Math.min(width, height) * 0.025;
  stage.wash(rect(inset, inset, width - 2 * inset, height - 2 * inset), { color: [c, d, e], variation: 1, mottle: 0.8, patches: 0.6, pooling: 0.5, blooms: 3, rough: 0.6, wobble: inset * 0.3, seed: "ground" });
  stage.render(); out.getContext("2d")!.drawImage(stage.canvas as OffscreenCanvas, 0, 0); stage.dispose();
  return out;
}

/** One painting pass, any number of shapes. */
export async function makePosts(source: FrameSource, study: Study, o: PostOptions): Promise<Map<ShapeName, Blob>> {
  const { width: W, height: H, looks, fps } = study, plans = await Promise.all(o.shapes.map(async (name) => {
    const long = Math.max(source.width, source.height), fit = Math.min(1, 1920 / long), [w, h] = name === "original" ? [2 * Math.round((source.width * fit) / 2), 2 * Math.round((source.height * fit) / 2)] : shapes[name], boxes = name === "original" ? looks.map(() => ({ x: 0, y: 0, w: W, h: H })) : reframe(study, w / h), b = boxes[0]!, k = Math.min(w / b.w, h / b.h), loose = w - b.w * k > 2 || h - b.h * k > 2;
    // Mounted pictures keep a margin of paper all round.
    const m = loose ? 0.93 : 1, dw = b.w * k * m, dh = b.h * k * m, canvas = new OffscreenCanvas(w, h);
    return { name, w, h, boxes, k: k * m, dw, dh, canvas, ground: loose ? await mount(o.world, w, h) : null, writer: await writeVideo({ width: w, height: h, fps, sound: o.sound ?? null, from: o.from ?? 0, seconds: looks.length / fps }) };
  }));
  const k = Math.min(2400 / Math.max(W, H), Math.max(source.width / W, ...plans.map((p) => p.k))), full = new OffscreenCanvas(Math.round(W * k), Math.round(H * k)), g = full.getContext("2d")!, film = await makeFilm(study, o), out = new Map<ShapeName, Blob>();
  g.imageSmoothingQuality = "high";
  try {
    for (let n = 0; n < looks.length; n++) {
      o.stop?.throwIfAborted();
      const b = (await source.frame(n)) as ImageBitmap; g.drawImage(b, 0, 0, full.width, full.height); b.close?.();
      await film.over(g, n); o.watch?.(full, n);
      for (const p of plans) {
        const c = p.canvas.getContext("2d")!, x = p.boxes[n]!; c.imageSmoothingQuality = "high";
        if (p.ground) c.drawImage(p.ground, 0, 0);
        c.drawImage(full, x.x * k, x.y * k, x.w * k, x.h * k, (p.w - p.dw) / 2, (p.h - p.dh) / 2, p.dw, p.dh);
        await p.writer.add(p.canvas, n);
      }
      o.progress?.("paint", n + 1, looks.length);
    }
    for (const p of plans) out.set(p.name, await p.writer.finish());
    return out;
  } catch (e) { for (const p of plans) p.writer.cancel(); throw e; } finally { film.dispose(); }
}
