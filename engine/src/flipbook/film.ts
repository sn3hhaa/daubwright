// Moving pictures written in the page itself: MP4 through the browser's own encoder, GIF through gifenc.
import { GIFEncoder, applyPalette, quantize } from "../../../skills/daubwright/scripts/vendor/gifenc.esm.js";

export interface FilmOptions { width: number; height: number; frames: number; fps: number; /** Draw frame i; the canvas is read straight after. */ draw(ctx: OffscreenCanvasRenderingContext2D, i: number): void | Promise<void>; onProgress?: (share: number) => void; signal?: AbortSignal }

const box = (type: string, ...body: (Uint8Array | number[])[]): Uint8Array => { const n = 8 + body.reduce((s, b) => s + b.length, 0), out = new Uint8Array(n); new DataView(out.buffer).setUint32(0, n); for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i); let at = 8; for (const b of body) { out.set(b, at); at += b.length; } return out; };
const u32 = (...v: number[]) => v.flatMap((x) => [(x >>> 24) & 255, (x >>> 16) & 255, (x >>> 8) & 255, x & 255]), u16 = (...v: number[]) => v.flatMap((x) => [(x >>> 8) & 255, x & 255]), text = (s: string) => Array.from(s, (c) => c.charCodeAt(0));
const MATRIX = u32(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000);

interface Sample { data: Uint8Array; key: boolean }
/** One silent picture track with even timing, index first so it starts at once. */
function mp4(samples: Sample[], w: number, h: number, fps: number, entry: Uint8Array): Blob {
  const scale = fps * 512, long = samples.length * 512, ms = Math.round((samples.length / fps) * 1000), keys = samples.flatMap((s, i) => (s.key ? [i + 1] : []));
  const ftyp = box("ftyp", text("isom"), u32(512), text("isomiso2avc1mp41"));
  const moov = (offset: number) => box("moov",
    box("mvhd", u32(0, 0, 0, 1000, ms, 0x10000), u16(0x100, 0), u32(0, 0), MATRIX, u32(0, 0, 0, 0, 0, 0, 2)),
    box("trak", box("tkhd", u32(3, 0, 0, 1, 0, ms, 0, 0), u16(0, 0, 0, 0), MATRIX, u32(w * 65536, h * 65536)),
      box("mdia", box("mdhd", u32(0, 0, 0, scale, long), u16(0x55c4, 0)), box("hdlr", u32(0, 0), text("vide"), u32(0, 0, 0), text("Daubwright\0")),
        box("minf", box("vmhd", u32(1), u16(0, 0, 0, 0)), box("dinf", box("dref", u32(0, 1), box("url ", u32(1)))),
          box("stbl", box("stsd", u32(0, 1), entry), box("stts", u32(0, 1, samples.length, 512)), box("stss", u32(0, keys.length, ...keys)), box("stsc", u32(0, 1, 1, samples.length, 1)), box("stsz", u32(0, 0, samples.length, ...samples.map((s) => s.data.length))), box("stco", u32(0, 1, offset)))))));
  const head = ftyp.length + moov(0).length + 8, size = samples.reduce((s, x) => s + x.data.length, 0) + 8;
  return new Blob([ftyp, moov(head), new Uint8Array([...u32(size), ...text("mdat")]), ...samples.map((s) => s.data)] as BlobPart[], { type: "video/mp4" });
}

const CODECS = ["avc1.640028", "avc1.4d0028", "avc1.42e028", "vp09.00.40.08"];
/** The first codec this browser can write at this size, or null. */
export async function filmCodec(width: number, height: number, fps: number): Promise<string | null> {
  if (typeof VideoEncoder === "undefined") return null;
  for (const codec of CODECS) try { if ((await VideoEncoder.isConfigSupported(config(codec, width, height, fps))).supported) return codec; } catch { /* unknown to this browser */ }
  return null;
}
const config = (codec: string, width: number, height: number, framerate: number): VideoEncoderConfig => ({ codec, width, height, framerate, bitrate: Math.round(Math.min(16e6, width * height * framerate * 0.28)), latencyMode: "quality", ...(codec.startsWith("avc1") ? { avc: { format: "avc" as const } } : {}) });

export async function toMp4({ width, height, frames, fps, draw, onProgress, signal }: FilmOptions): Promise<{ file: Blob; codec: string }> {
  if (width % 2 || height % 2) throw new RangeError("toMp4: width and height must be even");
  const codec = await filmCodec(width, height, fps); if (!codec) throw new Error("This browser cannot write MP4 video. Current Chrome, Edge or Safari can.");
  const ctx = new OffscreenCanvas(width, height).getContext("2d", { alpha: false })!, samples: Sample[] = []; let entry: Uint8Array | null = null, failed: unknown = null;
  const encoder = new VideoEncoder({
    output(chunk, meta) {
      const data = new Uint8Array(chunk.byteLength); chunk.copyTo(data); samples.push({ data, key: chunk.type === "key" });
      if (entry || (!meta?.decoderConfig?.description && codec.startsWith("avc1"))) return;
      const d = meta?.decoderConfig?.description, desc = d ? (ArrayBuffer.isView(d) ? new Uint8Array(d.buffer, d.byteOffset, d.byteLength) : new Uint8Array(d)) : null, colour = box("colr", text("nclx"), u16(1, 1, 1), [0]);
      const looks = [...u32(0), ...u16(0, 1), ...u32(0, 0, 0, 0), ...u16(width, height), ...u32(0x480000, 0x480000, 0), ...u16(1), ...new Array(32).fill(0), ...u16(24, 0xffff)];
      entry = desc && codec.startsWith("avc1") ? box("avc1", looks, box("avcC", desc), colour) : box("vp09", looks, box("vpcC", u32(0x1000000), [0, 40, 0x82, 1, 1, 1], u16(0)), colour);
    },
    error(e) { failed = e; },
  });
  encoder.configure(config(codec, width, height, fps));
  try {
    for (let i = 0; i < frames; i++) {
      signal?.throwIfAborted(); await draw(ctx, i);
      const frame = new VideoFrame(ctx.canvas, { timestamp: Math.round((i * 1e6) / fps), duration: Math.round(1e6 / fps) });
      encoder.encode(frame, { keyFrame: i % (fps * 2) === 0 }); frame.close();
      while (encoder.encodeQueueSize > 6) await new Promise((r) => setTimeout(r, 4));
      if (failed) throw failed; onProgress?.((i + 1) / frames);
    }
    await encoder.flush();
  } finally { if (encoder.state !== "closed") encoder.close(); }
  if (failed || !entry) throw failed ?? new Error("the encoder gave no video");
  return { file: mp4(samples, width, height, fps, entry), codec };
}

/** hold is how long each frame stays, in hundredths of a second. */
export async function toGif({ width, height, frames, draw, onProgress, signal }: Omit<FilmOptions, "fps">, hold: (i: number) => number): Promise<Blob> {
  const ctx = new OffscreenCanvas(width, height).getContext("2d", { alpha: false, willReadFrequently: true })!, sample: number[] = [], shots = Math.min(frames, 12);
  const read = async (i: number) => { await draw(ctx, i); return ctx.getImageData(0, 0, width, height).data; };
  for (let s = 0; s < shots; s++) { const d = await read(Math.floor((s * frames) / shots)), step = Math.max(1, Math.floor(d.length / 4 / 30000)); for (let i = 0; i < d.length; i += 4 * step) sample.push(d[i]!, d[i + 1]!, d[i + 2]!, 255); }
  const palette: number[][] = quantize(Uint8Array.from(sample), 255), SAME = palette.length, encoder = GIFEncoder(); let shown: Uint8Array | null = null;
  for (let i = 0; i < frames; i++) {
    signal?.throwIfAborted(); const now: Uint8Array = applyPalette(await read(i), palette), was = shown, put = was ? now.map((v, k) => (v === was[k] ? SAME : v)) : now;
    encoder.writeFrame(put, width, height, { palette: i ? undefined : [...palette, [0, 0, 0]], transparent: i > 0, transparentIndex: SAME, dispose: 1, delay: hold(i) * 10, repeat: 0 });
    shown = now; onProgress?.((i + 1) / frames); await new Promise((r) => setTimeout(r));
  }
  encoder.finish();
  return new Blob([encoder.bytes()], { type: "image/gif" });
}
