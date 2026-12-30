// Turns rendered frames into files: GIF with the bundled gifenc, MP4 with the user's own FFmpeg, PDF with Node alone.
import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { readPng, resize } from "./png.mjs";
import { GIFEncoder, applyPalette, quantize } from "../vendor/gifenc.esm.js";

/** @param {Buffer[]} frames PNG files @param {number} fps @param {number} width @returns {Buffer} a GIF that repeats for ever */
export function toGif(frames, fps, width) {
  const encoder = GIFEncoder(), pictures = frames.map((f) => { const p = readPng(f), q = width === p.width ? p : resize(p, width), rgba = new Uint8Array(q.width * q.height * 4).fill(255); for (let i = 0; i < q.width * q.height; i++) rgba.set(q.rgb.subarray(i * 3, i * 3 + 3), i * 4); return { ...q, rgba }; });
  const stride = Math.max(1, Math.floor((pictures.length * pictures[0].rgba.length) / 4 / 400000)), sample = [];
  for (const p of pictures) for (let i = 0; i < p.rgba.length; i += stride * 4) sample.push(p.rgba[i], p.rgba[i + 1], p.rgba[i + 2], 255);
  const palette = quantize(Uint8Array.from(sample), 255), SAME = palette.length;
  palette.push([0, 0, 0]);
  let shown;
  pictures.forEach((p, i) => {
    const now = applyPalette(p.rgba, palette.slice(0, SAME)), changed = shown ? now.map((v, k) => (v === shown[k] ? SAME : v)) : now;
    encoder.writeFrame(changed, p.width, p.height, { palette: i ? undefined : palette, transparent: i > 0, transparentIndex: SAME, dispose: 1, delay: (Math.round(((i + 1) * 100) / fps) - Math.round((i * 100) / fps)) * 10, repeat: 0 });
    shown = now;
  });
  encoder.finish();
  return Buffer.from(encoder.bytes());
}

/** Runs the FFmpeg the user has installed; none is shipped. @param {string[]} args @param {Iterable<Buffer> | AsyncIterable<Buffer>} [input] sent to its stdin */
export function ffmpeg(args, input = []) {
  return new Promise((resolve, reject) => {
    const p = spawn(process.env.FFMPEG_PATH || "ffmpeg", ["-y", "-loglevel", "error", ...args], { stdio: ["pipe", "ignore", "pipe"] });
    let err = "";
    p.stderr.on("data", (d) => { err += d; });
    p.stdin.on("error", () => {});
    p.on("error", (e) => reject(new Error(e.code === "ENOENT" ? "FFmpeg not found: install it from ffmpeg.org or your package manager, or set FFMPEG_PATH. PNG, JPG, WebP, GIF and PDF work without it." : e.message)));
    const closed = new Promise((r) => p.once("close", r));
    p.on("close", (code) => (code ? reject(new Error("ffmpeg failed: " + err.slice(-800))) : resolve()));
    (async () => { try { for await (const f of input) if (!p.stdin.write(f)) await Promise.race([new Promise((r) => p.stdin.once("drain", r)), closed]); p.stdin.end(); } catch (e) { p.kill(); reject(e); } })();
  });
}

const PLAYS_EVERYWHERE = ["-c:v", "libx264", "-crf", "16", "-preset", "slow", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart"];
const TO_VIDEO = "scale=out_color_matrix=bt709:out_range=tv,pad=ceil(iw/2)*2:ceil(ih/2)*2:color=0xffecd0,format=yuv420p";

/** @param {Buffer[] | AsyncIterable<Buffer>} frames pictures, which may come one by one as they are made @param {number} fps @param {string} out @param {number} repeat for a list @param {"png" | "mjpeg"} kind */
export const toMp4 = (frames, fps, out, repeat = 1, kind = "png") => ffmpeg(["-f", "image2pipe", "-framerate", String(fps), "-c:v", kind, "-i", "-", "-vf", TO_VIDEO, ...PLAYS_EVERYWHERE, out], repeat === 1 ? frames : Array.from({ length: repeat }, () => frames).flat());
/** Puts MP4 files made by toMp4 end to end without encoding again. @param {string[]} files @param {string} list a text file it may write */
export const appendVideos = (files, list, out) => { writeFileSync(list, files.map((f) => "file '" + f.replace(/\\/g, "/").replace(/'/g, "'\\''") + "'").join("\n")); return ffmpeg(["-f", "concat", "-safe", "0", "-i", list, "-c", "copy", "-movflags", "+faststart", out]); };

/** How one shot gives way to the next, and FFmpeg's name for it. */
export const JOINS = { fade: "fade", wipe: "wipeleft", slide: "slideleft", dissolve: "dissolve" };
/**
 * Joins finished videos of one size and frame rate. joins[i] sits between shot i and i + 1.
 * @param {{ file: string, seconds: number }[]} shots @param {{ kind: string, seconds: number }[]} joins @param {number} fps @param {string} out
 */
export function joinVideos(shots, joins, fps, out) {
  const parts = shots.map((_, i) => "[" + i + ":v]settb=AVTB,setpts=PTS-STARTPTS[s" + i + "]");
  let last = "s0", length = shots[0].seconds;
  joins.forEach((j, i) => {
    const next = "j" + i;
    if (j.kind === "cut") { parts.push("[" + last + "][s" + (i + 1) + "]concat=n=2:v=1:a=0,settb=AVTB[" + next + "]"); length += shots[i + 1].seconds; }
    else { parts.push("[" + last + "][s" + (i + 1) + "]xfade=transition=" + JOINS[j.kind] + ":duration=" + j.seconds + ":offset=" + (length - j.seconds).toFixed(6) + "[" + next + "]"); length += shots[i + 1].seconds - j.seconds; }
    last = next;
  });
  parts.push("[" + last + "]fps=" + fps + "," + TO_VIDEO + "[v]");
  return ffmpeg([...shots.flatMap((s) => ["-i", s.file]), "-filter_complex", parts.join(";"), "-map", "[v]", ...PLAYS_EVERYWHERE, out]);
}

const text = (s) => "<FEFF" + Buffer.from(s, "utf16le").swap16().toString("hex").toUpperCase() + ">";
/**
 * A PDF with one picture to a page and nothing lost. @param {Buffer[]} pages PNG files
 * @param {{ dpi?: number, pageMm?: number, title?: string, alt?: string[] }} [options] dpi sets the paper size, px / dpi inches; without it a page is pageMm wide
 */
export function toPdf(pages, { dpi, pageMm = 170, title = "", alt = [] } = {}) {
  const objects = [], add = (head, stream) => { objects.push({ head, stream }); return objects.length; };
  const catalog = add(""), tree = add(""), info = add("<< /Producer (Daubwright)" + (title ? " /Title " + text(title) : "") + " >>"), root = add(""), kids = [], marks = [];
  pages.forEach((png, i) => {
    const { width, height, rgb } = readPng(png), per = dpi ? 72 / dpi : ((pageMm / 25.4) * 72) / width, w = (width * per).toFixed(2), h = (height * per).toFixed(2);
    const picture = add("<< /Type /XObject /Subtype /Image /Width " + width + " /Height " + height + " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode", deflateSync(rgb, { level: 9 }));
    const paint = add("<<", Buffer.from("/Figure << /MCID 0 >> BDC q " + w + " 0 0 " + h + " 0 0 cm /P Do Q EMC"));
    const page = add("<< /Type /Page /Parent " + tree + " 0 R /MediaBox [0 0 " + w + " " + h + "] /Resources << /XObject << /P " + picture + " 0 R >> >> /Contents " + paint + " 0 R /StructParents " + i + " >>");
    kids.push(page); marks.push(add("<< /Type /StructElem /S /Figure /P " + root + " 0 R /Pg " + page + " 0 R /K 0 /Alt " + text(alt[i] ?? "Page " + (i + 1)) + " >>"));
  });
  objects[catalog - 1].head = "<< /Type /Catalog /Pages " + tree + " 0 R /MarkInfo << /Marked true >> /StructTreeRoot " + root + " 0 R" + (title ? " /ViewerPreferences << /DisplayDocTitle true >>" : "") + " >>";
  objects[tree - 1].head = "<< /Type /Pages /Count " + kids.length + " /Kids [" + kids.map((k) => k + " 0 R").join(" ") + "] >>";
  objects[root - 1].head = "<< /Type /StructTreeRoot /K [" + marks.map((m) => m + " 0 R").join(" ") + "] /ParentTree << /Nums [" + marks.map((m, i) => i + " [" + m + " 0 R]").join(" ") + "] >> >>";
  const out = [Buffer.from("%PDF-1.7\n%\xe2\xe3\xcf\xd3\n", "latin1")], at = [];
  let size = out[0].length;
  const push = (b) => { const buf = Buffer.isBuffer(b) ? b : Buffer.from(b, "latin1"); out.push(buf); size += buf.length; };
  objects.forEach(({ head, stream }, i) => { at.push(size); push(i + 1 + " 0 obj\n" + head + (stream ? " /Length " + stream.length + " >>\nstream\n" : "\n")); if (stream) { push(stream); push("\nendstream\n"); } push("endobj\n"); });
  const table = size;
  push("xref\n0 " + (objects.length + 1) + "\n0000000000 65535 f \n" + at.map((n) => String(n).padStart(10, "0") + " 00000 n \n").join("") + "trailer\n<< /Size " + (objects.length + 1) + " /Root " + catalog + " 0 R /Info " + info + " 0 R >>\nstartxref\n" + table + "\n%%EOF\n");
  return Buffer.concat(out);
}

/** Runs in the page: the best quality that fits, then smaller pictures. Returns { data, quality, width, height } or null. */
export const SQUEEZE = `async (canvas, type, limit) => {
  const encode = (c, q) => new Promise((r) => c.toBlob(r, type, q / 100));
  let c = canvas;
  for (let scale = 1; scale > 0.1; scale *= 0.85) {
    if (scale < 1) { c = document.createElement("canvas"); c.width = Math.max(1, Math.round(canvas.width * scale)); c.height = Math.max(1, Math.round(canvas.height * scale)); const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(canvas, 0, 0, c.width, c.height); }
    let lo = 45, hi = 95, best = null;
    while (lo <= hi) { const q = (lo + hi) >> 1, b = await encode(c, q); if (b.type !== type) throw new Error("this browser cannot write " + type); if (b.size <= limit) { best = { b, q }; lo = q + 1; } else hi = q - 1; }
    if (best) { const bytes = new Uint8Array(await best.b.arrayBuffer()); let s = ""; for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768)); return { data: btoa(s), quality: best.q, width: c.width, height: c.height }; }
  }
  return null;
}`;

/** How far the last frame is from the first, and the largest step among the three on either side, in levels of 255. @param {Buffer[]} frames PNG files */
export function joinOf(frames) {
  const n = frames.length, side = Math.min(3, Math.floor((n - 1) / 2)), seen = new Map(), at = (i) => { const k = ((i % n) + n) % n; if (!seen.has(k)) seen.set(k, readPng(frames[k]).rgb); return seen.get(k); };
  const step = (i) => { const a = at(i), b = at(i + 1); let sum = 0; for (let k = 0; k < a.length; k++) sum += Math.abs(a[k] - b[k]); return sum / a.length; };
  return { join: step(n - 1), near: Math.max(...Array.from({ length: side }, (_, i) => [step(i), step(n - 2 - i)]).flat()) };
}
