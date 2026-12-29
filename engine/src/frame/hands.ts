// Finding hands in pictures with MediaPipe's hand landmarker, run from bytes already on this machine.
import { DaubwrightError } from "../errors.ts";
import { dist, distinct, handSize, likeness } from "./geometry.ts";
import type { Found, Hand, Pt } from "./geometry.ts";

/** The optional download: MediaPipe's code and model, each gzipped and base64. scripts/get-hand-tracking.mjs writes it. */
export interface HandsPack { vision: string; loader: string; wasm: string; model: string }
interface Raw { landmarks: { x: number; y: number; z: number }[][]; handednesses: { score: number }[][] }
interface Landmarker { detect(p: OffscreenCanvas): Raw; detectForVideo(p: OffscreenCanvas, ms: number): Raw; close(): void }

async function unpack(b64: string, type = ""): Promise<Blob> {
  const packed = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  return new Blob([await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()], { type });
}

export interface HandFinder {
  /** Next picture of a clip or camera, in time order. */
  next(picture: CanvasImageSource, width: number, height: number): Found;
  /** Start a new run, for example the clip played backwards. */
  restart(): void;
  /** A slower, closer look for a hand that next() missed. known is what was found; near is where to look, if you have an idea. */
  search(picture: CanvasImageSource, width: number, height: number, known: Found, near?: readonly Hand[]): Found;
  close(): void;
}

export async function loadHands(pack: HandsPack, { gpu = false } = {}): Promise<HandFinder> {
  const [code, loader, wasm, model] = await Promise.all([unpack(pack.vision, "text/javascript"), unpack(pack.loader, "text/javascript"), unpack(pack.wasm, "application/wasm"), unpack(pack.model)]);
  const urls = [code, loader, wasm].map((b) => URL.createObjectURL(b)), bytes = new Uint8Array(await model.arrayBuffer());
  let make: (mode: "VIDEO" | "IMAGE") => Promise<Landmarker>;
  try {
    const { HandLandmarker } = await import(/* webpackIgnore: true */ urls[0]!);
    make = (runningMode) => HandLandmarker.createFromOptions({ wasmLoaderPath: urls[1], wasmBinaryPath: urls[2] }, { baseOptions: { modelAssetBuffer: bytes.slice(), delegate: gpu ? "GPU" : "CPU" }, runningMode, numHands: 2, minHandDetectionConfidence: 0.2, minHandPresenceConfidence: 0.2, minTrackingConfidence: 0.2 });
  } catch (e) { throw new DaubwrightError("no-backend", "Hand tracking could not start in this browser: " + (e as Error).message); }
  const video = await make("VIDEO");
  let still: Landmarker | null = null, clock = 0;
  void make("IMAGE").then((l) => { still = l; });
  const pad = new OffscreenCanvas(16, 16), g = pad.getContext("2d", { willReadFrequently: true })!;
  const size = (w: number, h: number) => { if (pad.width !== w || pad.height !== h) { pad.width = w; pad.height = h; } };
  const read = (r: Raw, x: number, y: number, w: number, h: number): Hand[] => r.landmarks.map((l, i) => ({ score: r.handednesses[i]?.[0]?.score ?? 0.5, palm: [9, 13, 17].reduce((q, j) => q + l[j]!.z - (l[j + 1]!.z + l[j + 2]!.z + l[j + 3]!.z) / 3, 0), pts: l.map((p): Pt => [x + p.x * w, y + p.y * h]) }));
  return {
    next(picture, width, height) { size(width, height); g.drawImage(picture, 0, 0, width, height); clock += 33; return read(video.detectForVideo(pad, clock), 0, 0, width, height); },
    restart() { clock += 60000; },
    search(picture, width, height, known, near = []) {
      if (!still) return [];
      const boxes: [number, number, number][] = [], out: Hand[] = [];
      for (const h of near) { const xs = h.pts.map((p) => p[0]), ys = h.pts.map((p) => p[1]), s = handSize(h) * 3.4; boxes.push([(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2, s]); }
      // The missing hand holds the other end of the frame, so it is about one index finger past this one's.
      for (const h of known) { const s = handSize(h), [ax, ay] = h.pts[5]!, tip = h.pts[8]!, thumb = h.pts[4]!; boxes.push([tip[0] + thumb[0] - ax, tip[1] + thumb[1] - ay, s * 3.4]); boxes.push([tip[0] * 1.5 + thumb[0] * 0.8 - ax * 1.3, tip[1] * 1.5 + thumb[1] * 0.8 - ay * 1.3, s * 4.4]); }
      if (!known.length) { const s = Math.min(width, height); boxes.push([width / 2, height / 2, s], [width * 0.3, height * 0.5, s * 0.8], [width * 0.7, height * 0.5, s * 0.8]); }
      // A dim picture is searched as if it had been lit better.
      size(32, 32); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(picture, 0, 0, 32, 32);
      let sum = 0; const few = g.getImageData(0, 0, 32, 32).data; for (let i = 0; i < few.length; i += 4) sum += few[i]! + few[i + 1]! + few[i + 2]!;
      const mean = sum / (32 * 32 * 3), light = mean < 110 ? "brightness(" + Math.min(2.2, 120 / Math.max(30, mean)).toFixed(2) + ") saturate(0.8)" : "none";
      for (const [cx, cy, s] of boxes) for (const turn of [0, Math.PI]) {
        if (distinct([...known, ...out]).length >= 2 && out.some((h) => likeness(h) > 0.5)) return out;
        const n = 384, k = n / s;
        size(n, n); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#808080"; g.fillRect(0, 0, n, n);
        const c = Math.cos(turn), q = Math.sin(turn);
        g.setTransform(k * c, k * q, -k * q, k * c, n / 2 - k * (c * cx - q * cy), n / 2 - k * (q * cx + c * cy)); g.filter = light; g.drawImage(picture, 0, 0, width, height); g.filter = "none";
        // Paint out the hand we have, or it is found again.
        g.strokeStyle = "#808080"; g.lineCap = g.lineJoin = "round";
        for (const h of known) { g.lineWidth = handSize(h) * 0.26; for (const f of [[0, 5, 6, 7, 8], [0, 1, 2, 3, 4], [0, 9, 10, 11, 12], [0, 13, 14, 15, 16], [0, 17, 18, 19, 20], [5, 9, 13, 17]]) { g.beginPath(); f.forEach((i, j) => (j ? g.lineTo(...h.pts[i]!) : g.moveTo(...h.pts[i]!))); g.stroke(); } }
        g.setTransform(1, 0, 0, 1, 0, 0);
        for (const h of read(still.detect(pad), 0, 0, n, n)) {
          const pts = h.pts.map(([x, y]): Pt => { const u = (x - n / 2) / k, v = (y - n / 2) / k; return [cx + c * u + q * v, cy - q * u + c * v]; }), hand = { ...h, score: h.score * 0.9, pts };
          if (known.every((o) => dist(o.pts[5]!, pts[5]!) > 0.35 * handSize(o))) out.push(hand);
        }
      }
      return out;
    },
    close() { video.close(); still?.close(); for (const u of urls) URL.revokeObjectURL(u); },
  };
}
