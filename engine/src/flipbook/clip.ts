// A film the person dropped in: opening it, and stepping to exact moments. The file is read in place; nothing is copied or sent.
import type { Area } from "./aim.ts";

export interface Clip { readonly video: HTMLVideoElement; readonly width: number; readonly height: number; readonly seconds: number; /** The frame at a moment, or a part of it given as shares of the frame, filling width x height. */
  grab(at: number, width: number, height: number, area?: Area): Promise<ImageData>; close(): void }

const within = <T>(p: Promise<T>, ms: number, say: string): Promise<T> => { let t: ReturnType<typeof setTimeout>; return Promise.race([p, new Promise<never>((_, j) => { t = setTimeout(() => j(new Error(say)), ms); })]).finally(() => clearTimeout(t)); };

export async function openClip(file: File): Promise<Clip> {
  const name = file.name || "This file";
  if (!file.size) throw new Error(name + " is empty.");
  if (/^(image|audio|text)\//.test(file.type) && file.type !== "image/gif" || /\.(pdf|docx?|zip)$/i.test(name)) throw new Error(name + " is not a video. Drop an MP4, MOV or WebM file.");
  if (/\.gif$/i.test(name) || file.type === "image/gif") throw new Error("GIFs cannot be opened here. Save it as an MP4 or WebM first.");
  const video = document.createElement("video"), url = URL.createObjectURL(file), close = () => { video.removeAttribute("src"); video.load(); URL.revokeObjectURL(url); };
  video.muted = true; video.playsInline = true; video.preload = "auto";
  const cannot = `This browser cannot read the video in ${name}. Phone clips saved as HEVC (H.265), and AVI, WMV or MKV files, often cause this. Convert it to an H.264 MP4, or on an iPhone record with Settings, Camera, Formats, Most Compatible.`;
  try {
    await within(new Promise<void>((r, j) => { video.onloadeddata = () => r(); video.onerror = () => j(new Error(cannot)); video.src = url; }), 30000, `${name} took too long to open. It may be damaged.`);
    if (!video.videoWidth) throw new Error(name + " has sound but no picture this browser can read. " + cannot);
    // Recordings made by browsers often hide their length until the end has been looked for.
    if (!Number.isFinite(video.duration)) await within(new Promise<void>((r) => { video.ondurationchange = () => { if (Number.isFinite(video.duration)) r(); }; video.currentTime = 1e7; }), 15000, `${name} does not say how long it is, so it cannot be cut.`);
    if (!(video.duration > 0)) throw new Error(name + " has no length.");
  } catch (e) { close(); throw e; }
  const seek = (at: number) => within(new Promise<void>((r, j) => {
    const done = () => { video.onseeked = null; if ("requestVideoFrameCallback" in video && document.visibilityState === "visible") { const late = setTimeout(r, 120); video.requestVideoFrameCallback(() => { clearTimeout(late); r(); }); } else r(); };
    video.onseeked = done; video.onerror = () => j(new Error("The video could not be read at " + at.toFixed(1) + " s. The file may be damaged there."));
    video.currentTime = at;
  }), 20000, "The video stopped answering at " + at.toFixed(1) + " s.");
  return {
    video, width: video.videoWidth, height: video.videoHeight, seconds: video.duration, close,
    async grab(at, width, height, area = { x: 0, y: 0, w: 1, h: 1 }) {
      const to = Math.min(Math.max(0, at), Math.max(0, video.duration - 0.03));
      if (Math.abs(video.currentTime - to) > 0.001 || video.seeking) await seek(to);
      const ctx = new OffscreenCanvas(width, height).getContext("2d", { willReadFrequently: true })!, aw = area.w * video.videoWidth, ah = area.h * video.videoHeight, k = Math.max(width / aw, height / ah), w = width / k, h = height / k;
      ctx.imageSmoothingQuality = "high"; ctx.drawImage(video, area.x * video.videoWidth + (aw - w) / 2, area.y * video.videoHeight + (ah - h) / 2, w, h, 0, 0, width, height);
      return ctx.getImageData(0, 0, width, height);
    },
  };
}
