// First pass over a clip: where the hands are, what they frame, and how the camera moves. No painting yet.
import { bloomTimes, distinct, findOpening, followEach, handsToDraw, handSize, likeness } from "./geometry.ts";
import { cutHands, shapeHands } from "./matte.ts";
import { cameraMove, still, thumb } from "./camera.ts";
import type { Bloom, DrawnHand, Found, Hand, Opening, Pair } from "./geometry.ts";
import type { HandFinder } from "./hands.ts";
import type { Matte, Picture } from "./matte.ts";
import type { Move, Thumb } from "./camera.ts";
import type { FrameSource } from "../video/read.ts";

export interface Look { pair: Pair; opening: Opening | null; matte: Matte | null; bloom: Bloom; /** Every hand to paint, also where only one is held up. */ hands: DrawnHand[]; /** Since the frame before. */ move: Move }
export interface Study {
  readonly width: number; readonly height: number; readonly fps: number; readonly looks: Look[];
  /** Frames where two hands were found but not a frame, and frames with fewer than two hands: for telling people what went wrong. */
  readonly notes: { framed: number; twoHands: number; oneHand: number; none: number };
  /** The working copy of a frame the study was made from. */
  picture(n: number): Promise<Picture>;
}
export type Progress = (stage: "hands" | "frame" | "paint", done: number, total: number) => void;

const LONG = 1280;

/** around: filmed hands are cut out by their colours, painted ones by their drawn shapes. */
export async function studyClip(source: FrameSource, finder: HandFinder, progress: Progress = () => {}, stop?: AbortSignal, around: "painted" | "filmed" = "painted"): Promise<Study> {
  const k = Math.min(1, LONG / Math.max(source.width, source.height)), width = Math.round(source.width * k), height = Math.round(source.height * k), n = source.frames;
  const pad = new OffscreenCanvas(width, height), g = pad.getContext("2d", { willReadFrequently: true })!, kept: Blob[] = [], forward: Found[] = [], backward: Found[] = [], close: Found[] = [];
  const good = (f: Found) => { const d = distinct(f); return d.length === 2 && d.every((h) => likeness(h) > 0.35); };
  for (let i = 0; i < n; i++) {
    stop?.throwIfAborted();
    const b = await source.frame(i) as ImageBitmap;
    g.drawImage(b, 0, 0, width, height); b.close?.();
    kept.push(await pad.convertToBlob({ type: "image/jpeg", quality: 0.95 }));
    forward.push(finder.next(pad, width, height)); backward.push([]); close.push([]);
    progress("hands", i + 1, n);
  }
  const draw = async (i: number) => { const b = await createImageBitmap(kept[i]!); g.drawImage(b, 0, 0); b.close(); };
  const picture = async (i: number): Promise<Picture> => { await draw(i); return g.getImageData(0, 0, width, height); };
  // Backwards through each stretch where the first run was unsure, starting a little after it.
  for (let i = n - 1; i >= 0; i--) {
    if (good(forward[i]!)) continue;
    let from = i; while (from > 0 && !good(forward[from - 1]!)) from--;
    finder.restart();
    for (let j = Math.min(n - 1, i + 6); j >= from; j--) { stop?.throwIfAborted(); await draw(j); backward[j] = finder.next(pad, width, height); }
    i = from;
  }
  // Then a closer look at what is still missing, guided by the nearest frame that has both hands.
  for (let i = 0; i < n; i++) {
    const found = [...forward[i]!, ...backward[i]!]; if (good(found)) continue;
    let near: Hand[] = [];
    for (let d = 1; d < source.fps * 0.7 && !near.length; d++) for (const j of [i - d, i + d]) { const f = distinct([...(forward[j] ?? []), ...(backward[j] ?? []), ...(close[j] ?? [])]); if (f.length === 2 && f.every((h) => likeness(h) > 0.35)) { near = f; break; } }
    const have = distinct(found);
    if (!near.length && !have.length && i % 3) continue;
    stop?.throwIfAborted(); await draw(i);
    const sound = have.filter((h) => likeness(h) > 0.35), missing = near.filter((h) => sound.every((o) => Math.hypot(o.pts[5]![0] - h.pts[5]![0], o.pts[5]![1] - h.pts[5]![1]) > 0.4 * handSize(o)));
    close[i] = finder.search(pad, width, height, sound, missing);
  }
  const { pairs, tracks } = followEach([forward, backward, close], source.fps), hands = handsToDraw(pairs, tracks, source.fps, width, height), openings = pairs.map(findOpening), mattes: (Matte | null)[] = [], moves: Move[] = [];
  let before: Thumb | null = null, was: Pair = null;
  for (let i = 0; i < n; i++) {
    stop?.throwIfAborted();
    const p = await picture(i), o = openings[i]!, now = thumb(p), pair = pairs[i]!;
    const hidden = [...(pair ?? []), ...(was ?? []), ...distinct(forward[i]!)].flatMap((h) => { const s = handSize(h), [wx, wy] = h.pts[0]!, [mx, my] = h.pts[9]!, l = Math.hypot(wx - mx, wy - my) || 1; return [{ x: h.pts[9]![0], y: h.pts[9]![1], r: s * 1.35 }, ...[0.4, 1.2, 2].map((d) => ({ x: wx + ((wx - mx) / l) * s * d, y: wy + ((wy - my) / l) * s * d, r: s * 0.7 }))]; });
    moves.push(before ? cameraMove(before, now, (x, y) => hidden.some((c) => (x - c.x) ** 2 + (y - c.y) ** 2 < c.r * c.r)) : still);
    before = now; was = pair;
    if (o && o.sure > 0.05) mattes.push(around === "filmed" ? cutHands(p, pair!, o) : shapeHands(pair!, o, width, height)); else mattes.push(null);
    progress("frame", i + 1, n);
  }
  const blooms = bloomTimes(openings.map((o) => o?.sure ?? 0), mattes.map((m) => m?.clear ?? 0), source.fps), count = pairs.map((p, i) => (p ? 2 : distinct([...forward[i]!, ...backward[i]!, ...close[i]!]).length));
  return {
    width, height, fps: source.fps, picture,
    looks: pairs.map((pair, i) => ({ pair, opening: openings[i]!, matte: blooms[i]!.grow > 0 ? mattes[i]! : null, bloom: blooms[i]!, hands: hands[i]!, move: moves[i]! })),
    notes: { framed: blooms.filter((b) => b.grow > 0).length, twoHands: count.filter((c) => c === 2).length, oneHand: count.filter((c) => c === 1).length, none: count.filter((c) => !c).length },
  };
}
