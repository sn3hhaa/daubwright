// An MP4 made in the browser, frame by frame. Nothing leaves the page.
import { ArrayBufferTarget, Muxer } from "mp4-muxer";
import { DaubwrightError } from "../errors.ts";

export interface VideoWriter { add(picture: CanvasImageSource, n: number): Promise<void>; finish(): Promise<Blob>; cancel(): void }
export interface WriteOptions { width: number; height: number; fps: number; /** Bits a second. Default suits a post. */ bitrate?: number; sound?: AudioBuffer | null; from?: number; seconds?: number }

const NO_H264 = "This browser cannot write MP4 video. Open the page in Chrome or Edge.";

export async function writeVideo(o: WriteOptions): Promise<VideoWriter> {
  if (typeof VideoEncoder === "undefined") throw new DaubwrightError("no-backend", NO_H264);
  const { width, height, fps } = o, base = { width, height, framerate: fps, bitrate: o.bitrate ?? Math.min(24e6, Math.round(width * height * fps * 0.16)), avc: { format: "avc" as const }, latencyMode: "quality" as const };
  let config: VideoEncoderConfig | null = null;
  for (const codec of ["avc1.64002a", "avc1.4d002a", "avc1.42002a", "avc1.640033", "avc1.42e033"]) { const c = { ...base, codec }; if ((await VideoEncoder.isConfigSupported(c).catch(() => null))?.supported) { config = c; break; } }
  if (!config) throw new DaubwrightError("no-backend", NO_H264);
  const sound = o.sound ? await soundConfig(o.sound) : null, target = new ArrayBufferTarget();
  const muxer = new Muxer({ target, fastStart: "in-memory", video: { codec: "avc", width, height, frameRate: fps }, ...(sound ? { audio: { codec: sound.codec === "opus" ? "opus" as const : "aac" as const, numberOfChannels: sound.numberOfChannels, sampleRate: sound.sampleRate } } : {}) });
  let broken: Error | null = null;
  const video = new VideoEncoder({ output: (chunk, meta) => muxer.addVideoChunk(chunk, meta), error: (e) => { broken = e; } });
  video.configure(config);
  return {
    async add(picture, n) {
      if (broken) throw broken;
      const f = new VideoFrame(picture, { timestamp: Math.round((n * 1e6) / fps), duration: Math.round(1e6 / fps) });
      video.encode(f, { keyFrame: n % Math.round(fps * 2) === 0 }); f.close();
      while (video.encodeQueueSize > 4) await new Promise((r) => { video.addEventListener("dequeue", r, { once: true }); setTimeout(r, 200); });
    },
    async finish() { await video.flush(); if (broken) throw broken; video.close(); if (sound && o.sound) await addSound(muxer, o.sound, sound, o.from ?? 0, o.seconds ?? o.sound.duration); muxer.finalize(); return new Blob([target.buffer], { type: "video/mp4" }); },
    cancel() { if (video.state !== "closed") video.close(); },
  };
}

async function soundConfig(s: AudioBuffer): Promise<AudioEncoderConfig | null> {
  if (typeof AudioEncoder === "undefined") return null;
  for (const codec of ["mp4a.40.2", "opus"]) { const c = { codec, sampleRate: s.sampleRate, numberOfChannels: Math.min(2, s.numberOfChannels), bitrate: 128000 }; if ((await AudioEncoder.isConfigSupported(c).catch(() => null))?.supported) return c; }
  return null;
}
async function addSound(muxer: Muxer<ArrayBufferTarget>, s: AudioBuffer, config: AudioEncoderConfig, from: number, seconds: number): Promise<void> {
  const enc = new AudioEncoder({ output: (chunk, meta) => muxer.addAudioChunk(chunk, meta), error: () => {} }), rate = s.sampleRate, start = Math.round(from * rate), end = Math.min(s.length, start + Math.round(seconds * rate)), ch = config.numberOfChannels;
  enc.configure(config);
  for (let at = start; at < end; at += 4800) { const n = Math.min(4800, end - at), data = new Float32Array(n * ch); for (let c = 0; c < ch; c++) data.set(s.getChannelData(c).subarray(at, at + n), c * n); const a = new AudioData({ format: "f32-planar", sampleRate: rate, numberOfFrames: n, numberOfChannels: ch, timestamp: Math.round(((at - start) * 1e6) / rate), data }); enc.encode(a); a.close(); }
  await enc.flush(); enc.close();
}

/** The clip's own sound, or null when it has none or the browser cannot read it. */
export async function readSound(file: Blob): Promise<AudioBuffer | null> {
  const ctx = new OfflineAudioContext(2, 1, 48000);
  try { const s = await ctx.decodeAudioData(await file.arrayBuffer()); return s.length ? s : null; } catch { return null; }
}
