#!/usr/bin/env node
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { openPage } from "./lib/browser.mjs";
import { number, run, usage } from "./lib/cli.mjs";
import { toGif, toMp4 } from "./lib/export.mjs";

const HELP = `photo-clip: one photo becomes a painted clip that gently moves. The person stays who they are. Runs on this computer; nothing is uploaded.

  node photo-clip.mjs <photo> --out <clip.mp4|.gif> [--out <another>] [options]

  --out <file>     repeat for several. .mp4 needs FFmpeg installed; .png is one frame, see --frame
  --seconds <n>    length. Default 9
  --film           old home film: warm faded colours, grain, dust, a gate that is not quite steady
  --blink          two blinks, where the eyes can be placed
  --camera <c>     hand (default: a held camera coming slowly closer), in, out or still
  --life <n>       how much hair, breath and head move: 0 to 2. Default 1
  --keep <k>       what stays as the photo has it: none (default), face, person, or photo (all of it; light, colour, grain, dust and movement are the engine's)
  --loop           end where it began
  --fps <n>        default 12
  --size <px>      longer side. Default 1280
  --detail <n>     0 loose to 1 fine. Default 0.85
  --face <x,y,size>  a face it missed: the middle, and the height, as shares of the photo
  --frame <n>      which frame a .png shows. Default: the middle
  --sheet <file>   eight moments in one PNG, to judge before saving the clip
  --timeout <s>    longest wait for the painting. Default 900`;
const text = { type: "string" }, flag = { type: "boolean" };
await run(HELP, { out: { ...text, multiple: true }, seconds: { ...text, default: "9" }, film: flag, blink: flag, loop: flag, camera: { ...text, default: "hand" }, keep: { ...text, default: "none" }, life: { ...text, default: "1" }, fps: { ...text, default: "12" }, size: { ...text, default: "1280" }, detail: { ...text, default: "0.85" }, face: { ...text, multiple: true }, frame: text, sheet: text, timeout: { ...text, default: "900" } }, async (o, files) => {
  const outs = (o.out ?? []).map((f) => ({ file: path.resolve(f), kind: path.extname(f).toLowerCase() })); if (files.length !== 1 || !(outs.length || o.sheet)) throw usage("name one photo and at least one --out.\n\n" + HELP);
  const wrong = outs.find((f) => ![".mp4", ".gif", ".png"].includes(f.kind)); if (wrong) throw usage("--out must end in .mp4, .gif or .png, got " + wrong.file);
  const photo = path.resolve(files[0]); if (!existsSync(photo)) throw usage("no such file: " + photo); if (!["hand", "in", "out", "still"].includes(o.camera)) throw usage("--camera is hand, in, out or still"); if (!["none", "face", "person", "photo"].includes(o.keep)) throw usage("--keep is none, face, person or photo");
  const marks = o.face?.map((f) => { const [x, y, size] = f.split(",").map(Number); if (!(x >= 0 && x <= 1 && y >= 0 && y <= 1 && size > 0 && size <= 1.5)) throw usage("--face is x,y,size, such as 0.4,0.3,0.2, got " + f); return { x, y, size }; });
  const plan = { seconds: number(o.seconds, "seconds", { min: 1, max: 60 }), fps: number(o.fps, "fps", { min: 4, max: 30 }), size: number(o.size, "size", { min: 320, max: 1920 }), life: number(o.life, "life", { min: 0, max: 2 }), detail: number(o.detail, "detail", { min: 0, max: 1 }), film: !!o.film, blink: !!o.blink, loop: !!o.loop, camera: o.camera, keep: o.keep, marks };
  const page = await openPage(pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), "../assets/photobooth/photobooth.html")).href, { timeout: number(o.timeout, "timeout", { min: 10 }) * 1000 });
  try {
    const { root } = await page.send("DOM.getDocument"), { nodeId } = await page.send("DOM.querySelector", { nodeId: root.nodeId, selector: "#file" }); await page.send("DOM.setFileInputFiles", { files: [photo], nodeId });
    for (let t = 0; !(await page.evaluate("booth.opened")); t++) { if (t > 600) throw new Error("the photo did not open in a minute"); await new Promise((r) => setTimeout(r, 100)); }
    if (!(await page.evaluate("booth.count"))) throw new Error(await page.evaluate("booth.said"));
    const began = Date.now(), info = await page.evaluate("booth.move(" + JSON.stringify(plan) + ")"), get = async (i) => Buffer.from(await page.evaluate("booth.frame(" + i + ")"), "base64"); console.log("painted in " + ((Date.now() - began) / 1000).toFixed(1) + " s"); for (const n of info.notes) console.log("look: " + n);
    const save = (file, data) => { mkdirSync(path.dirname(file), { recursive: true }); if (data) writeFileSync(file, data); };
    if (o.sheet) {
      const shot = await page.evaluate("(async () => { const w = 480, h = Math.round(w * " + info.height / info.width + "), c = new OffscreenCanvas(w * 4, h * 2), x = c.getContext('2d'); for (let i = 0; i < 8; i++) { const b = Uint8Array.from(atob(await booth.frame(Math.floor(i * " + info.frames + " / 8))), (v) => v.charCodeAt(0)); x.drawImage(await createImageBitmap(new Blob([b])), (i % 4) * w, (i >> 2) * h, w, h); } const u = new Uint8Array(await (await c.convertToBlob()).arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); })()"); save(path.resolve(o.sheet), Buffer.from(shot, "base64")); console.log("wrote " + path.resolve(o.sheet));
    }
    for (const { file } of outs.filter((f) => f.kind === ".png")) { save(file, await get(Math.min(info.frames - 1, o.frame === undefined ? info.frames >> 1 : number(o.frame, "frame", { min: 0 })))); console.log("wrote " + file); }
    const clips = outs.filter((f) => f.kind !== ".png"); if (!clips.length) return; const frames = []; let said = Date.now();
    for (let i = 0; i < info.frames; i++) { frames.push(await get(i)); if (Date.now() - said > 10000) { said = Date.now(); console.error("frame " + (i + 1) + " of " + info.frames); } }
    for (const { file, kind } of clips) { save(file); if (kind === ".mp4") await toMp4(frames, info.fps, file); else save(file, toGif(frames, info.fps, Math.min(720, info.width))); console.log("wrote " + file + ", " + info.width + " x " + info.height + ", " + info.frames + " frames at " + info.fps + " a second"); }
  } finally { await page.close(); }
});
