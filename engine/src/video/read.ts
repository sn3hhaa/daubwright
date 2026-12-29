// A local video file as numbered pictures. The browser decodes it; nothing is sent anywhere.
import { DaubwrightError } from "../errors.ts";

export interface FrameSource {
  /** Upright size, after any rotation stored in the file. */
  readonly width: number; readonly height: number;
  readonly fps: number; readonly frames: number;
  /** The picture on screen at (n + 0.5) / fps seconds, so a phone clip with an uneven frame rate lands on an even grid. Any order; calls are answered one at a time. */
  frame(n: number): Promise<ImageBitmap>;
  close(): void;
}
export interface ReadOptions {
  /** Pictures per second to read. Default: the clip's own rate, snapped to a common one, at most 60. */
  fps?: number;
  /** Shrink pictures so the longer side is at most this many px. */
  maxSide?: number;
  /** Seconds. */
  from?: number; to?: number;
}

const COMMON = [12, 15, 24, 25, 30, 48, 50, 60];
const once = (el: HTMLMediaElement, good: string, ms: number, why: string): Promise<void> => new Promise((ok, no) => {
  const done = (error?: string) => { clearTimeout(timer); el.removeEventListener(good, yes); el.removeEventListener("error", bad); error ? no(new DaubwrightError("bad-argument", error)) : ok(); };
  const yes = () => done(), bad = () => done(why), timer = setTimeout(() => done(why), ms);
  el.addEventListener(good, yes); el.addEventListener("error", bad);
});

const CANNOT = "This browser cannot read that video. Try an MP4 (H.264), or open it in Chrome or Edge.";

/** "seeked" can fire while the old picture, or none, is still up. This waits for the picture of time t itself, or a third of a second after
 *  the seek when the browser has nothing new to show. Call it before seeking, and what it returns after. */
function arrived(v: HTMLVideoElement, t: number, within: number): () => Promise<void> {
  if (!v.requestVideoFrameCallback) return async () => {};
  let id = 0, up = () => {}, seen = false;
  const look = (_: number, m: { mediaTime: number }) => { if (m.mediaTime <= t + 0.001 && m.mediaTime > t - within) { seen = true; up(); } else id = v.requestVideoFrameCallback(look); };
  id = v.requestVideoFrameCallback(look);
  return () => new Promise((ok) => { if (seen) return ok(); const stop = setTimeout(() => { v.cancelVideoFrameCallback(id); ok(); }, 333); up = () => { clearTimeout(stop); ok(); }; });
}

/** Time between shown pictures, from a moment of muted playback. */
async function measureRate(v: HTMLVideoElement): Promise<number> {
  if (!v.requestVideoFrameCallback) return 30;
  const times: number[] = [];
  await new Promise<void>((done) => {
    const stop = setTimeout(done, 2500), tick = (_: number, m: { mediaTime: number }) => { times.push(m.mediaTime); if (times.length < 24) v.requestVideoFrameCallback(tick); else { clearTimeout(stop); done(); } };
    v.requestVideoFrameCallback(tick);
    v.play().catch(() => { clearTimeout(stop); done(); });
  });
  v.pause();
  const gaps = times.slice(1).map((t, i) => t - times[i]!).filter((d) => d > 0.004).sort((a, b) => a - b);
  if (gaps.length < 4) return 30;
  // Slow machines skip pictures and make long gaps, so the short ones are the truth.
  const rate = 1 / gaps[Math.floor(gaps.length * 0.25)]!;
  return COMMON.reduce((a, b) => (Math.abs(b - rate) < Math.abs(a - rate) ? b : a));
}

export async function openVideo(file: Blob, options: ReadOptions = {}): Promise<FrameSource> {
  const v = document.createElement("video"), url = URL.createObjectURL(file);
  v.muted = true; v.playsInline = true; v.preload = "auto";
  const free = () => { v.removeAttribute("src"); v.load(); URL.revokeObjectURL(url); };
  try {
    const loaded = once(v, "loadeddata", 20000, CANNOT);
    v.src = url;
    await loaded;
    if (!v.videoWidth) throw new DaubwrightError("bad-argument", "That file has sound but no picture.");
    // Recordings made in a browser carry no length until the end has been visited.
    if (!Number.isFinite(v.duration)) { const at = once(v, "durationchange", 20000, CANNOT); v.currentTime = 1e7; await at; }
    const fps = options.fps ?? (await measureRate(v)), from = Math.max(0, options.from ?? 0), to = Math.min(v.duration, options.to ?? v.duration);
    const k = Math.min(1, (options.maxSide ?? Infinity) / Math.max(v.videoWidth, v.videoHeight)), width = 2 * Math.round((v.videoWidth * k) / 2), height = 2 * Math.round((v.videoHeight * k) / 2);
    let queue: Promise<unknown> = Promise.resolve(), closed = false;
    const read = async (n: number): Promise<ImageBitmap> => {
      if (closed) throw new DaubwrightError("disposed", "video is closed");
      const t = Math.min(from + (n + 0.5) / fps, v.duration - 0.001);
      if (Math.abs(v.currentTime - t) > 1e-6) {
        const there = once(v, "seeked", 20000, "The video stopped decoding at " + t.toFixed(2) + " s."), drawn = arrived(v, t, 1.5 / fps);
        v.currentTime = t; await there; await drawn();
      }
      return createImageBitmap(v, { resizeWidth: width, resizeHeight: height, resizeQuality: "medium" });
    };
    return {
      width, height, fps, frames: Math.max(1, Math.floor((to - from) * fps + 0.01)),
      frame(n) { const r = queue.then(() => read(n)); queue = r.catch(() => {}); return r; },
      close() { closed = true; free(); },
    };
  } catch (e) { free(); throw e; }
}
