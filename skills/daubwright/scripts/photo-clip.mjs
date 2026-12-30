#!/usr/bin/env node
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { openPage } from "./lib/browser.mjs";
import { number, run, usage } from "./lib/cli.mjs";
import { toGif, toMp4 } from "./lib/export.mjs";

const HELP = `photo-clip: one photo, painted: as a still, as a clip that gently moves, or as a film in which the real photo turns into its painting. It becomes a Daubwright picture, in which the people can still be recognised. Runs on this computer; nothing is uploaded.

  node photo-clip.mjs <photo> --out <clip.mp4|.gif> [--out <another>] [options]

  --out <file>     repeat for several. .mp4 needs FFmpeg installed; .png is one frame, see --frame
  --seconds <n>    length. Default 9
  --look <l>       what it is painted in: gouache (the house look), oil, pastel, pencil, coloured-pencil, watercolour or mixed
                   (chalk, pencil and watercolour together). Default gouache
  --realistic      close to the photo, only when they ask for a realistic or exact painting
  --closer <c>     faces too small to paint well: auto (default) paints them closer to the photo than the rest, from an enlarged
                   part of it, and says so; off paints them like the rest
  --paper <p>      light, dark or #rrggbb. Default light; dark for pastel and mixed
  --reveal         begin with the real photo and paint over it, faces first, until it is the whole painting
  --still          one finished picture, for .png: nothing moves
  --outline <c>    lines traced from the photo, in chalk, pencil or #rrggbb. With --reveal they draw on first
  --dust           chalk dust adrift in the light
  --accents <c>    loose brush strokes round the picture, off every face, in #rrggbb
  --glow           a soft warm glow; with --reveal it comes at the end
  --film           old home film: warm faded colours, grain, dust, a gate that is not quite steady
  --blink          two blinks, where the eyes can be placed
  --camera <c>     hand (a held camera coming slowly closer), in, out or still. Default hand; still with --reveal
  --life <n>       how much hair, breath and head move: 0 to 2. Default 1
  --keep <k>       what stays as the photo has it: none (default), face, person, or photo (all of it; light, colour, grain, dust and movement are the engine's)
  --loop           end where it began
  --fps <n>        default 12
  --size <px>      longer side. Default 1280
  --detail <n>     eyes, mouth and glasses: 0 loose to 1 fine. Default 0.85
  --face <x,y,size>  a face it missed: the middle, and the height, as shares of the photo
  --frame <n>      which frame a .png shows. Default: the middle; the last with --reveal
  --sheet <file>   eight moments in one PNG, to judge before saving the clip
  --timeout <s>    longest wait for the painting. Default 900`;
const text = { type: "string" }, flag = { type: "boolean" };
await run(HELP, { out: { ...text, multiple: true }, seconds: { ...text, default: "9" }, look: text, realistic: flag, closer: { ...text, default: "auto" }, paper: text, reveal: flag, still: flag, outline: text, dust: flag, accents: text, glow: flag, film: flag, blink: flag, loop: flag, camera: text, keep: { ...text, default: "none" }, life: { ...text, default: "1" }, fps: { ...text, default: "12" }, size: { ...text, default: "1280" }, detail: { ...text, default: "0.85" }, face: { ...text, multiple: true }, frame: text, sheet: text, timeout: { ...text, default: "900" } }, async (o, files) => {
  const outs = (o.out ?? []).map((f) => ({ file: path.resolve(f), kind: path.extname(f).toLowerCase() })); if (files.length !== 1 || !(outs.length || o.sheet)) throw usage("name one photo and at least one --out.\n\n" + HELP);
  const wrong = outs.find((f) => ![".mp4", ".gif", ".png"].includes(f.kind)); if (wrong) throw usage("--out must end in .mp4, .gif or .png, got " + wrong.file);
  const photo = path.resolve(files[0]); if (!existsSync(photo)) throw usage("no such file: " + photo); const camera = o.camera ?? (o.reveal ? "still" : "hand"); if (!["hand", "in", "out", "still"].includes(camera)) throw usage("--camera is hand, in, out or still"); if (!["none", "face", "person", "photo"].includes(o.keep)) throw usage("--keep is none, face, person or photo");
  if (!["auto", "off"].includes(o.closer)) throw usage("--closer is auto or off, got " + o.closer);
  const look = { chalk: "pastel", "colored-pencil": "coloured-pencil", watercolor: "watercolour", mix: "mixed" }[o.look] ?? o.look, hex = (v) => /^#[0-9a-f]{6}$/i.test(v);
  if (look && !["gouache", "oil", "pastel", "pencil", "coloured-pencil", "watercolour", "mixed"].includes(look)) throw usage("--look is gouache, oil, pastel, pencil, coloured-pencil, watercolour or mixed, got " + o.look);
  if (o.paper && !["light", "dark"].includes(o.paper) && !hex(o.paper)) throw usage("--paper is light, dark or #rrggbb, got " + o.paper); if (o.outline && !["chalk", "pencil"].includes(o.outline) && !hex(o.outline)) throw usage("--outline is chalk, pencil or #rrggbb, got " + o.outline); if (o.accents && !hex(o.accents)) throw usage("--accents is a colour, #rrggbb, got " + o.accents);
  if ((o.reveal || o.still) && (o.film || o.blink || o.loop)) throw usage("--film, --blink and --loop are for a photo that moves: leave them out with --reveal and --still"); if (o.reveal && o.still) throw usage("choose --reveal or --still"); if (o.still && (o.sheet || outs.some((f) => f.kind !== ".png"))) throw usage("--still makes a .png");
  const marks = o.face?.map((f) => { const [x, y, size] = f.split(",").map(Number); if (!(x >= 0 && x <= 1 && y >= 0 && y <= 1 && size > 0 && size <= 1.5)) throw usage("--face is x,y,size, such as 0.4,0.3,0.2, got " + f); return { x, y, size }; });
  const plan = { seconds: number(o.seconds, "seconds", { min: 1, max: 60 }), fps: number(o.fps, "fps", { min: 4, max: 30 }), size: number(o.size, "size", { min: 320, max: 1920 }), life: number(o.life, "life", { min: 0, max: 2 }), detail: number(o.detail, "detail", { min: 0, max: 1 }), film: !!o.film, blink: !!o.blink, loop: !!o.loop, camera: o.still ? "still" : camera, reveal: !!o.reveal, still: !!o.still, realistic: !!o.realistic, closer: o.closer !== "off", dust: !!o.dust, glow: !!o.glow, ...(look && { look }), ...(o.paper && { paper: o.paper }), ...(o.outline && { outline: o.outline }), ...(o.accents && { accents: o.accents }), keep: o.keep, marks };
  const page = await openPage(pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), "../assets/photobooth/photobooth.html")).href, { timeout: number(o.timeout, "timeout", { min: 10 }) * 1000 });
  try {
    const { root } = await page.send("DOM.getDocument"), { nodeId } = await page.send("DOM.querySelector", { nodeId: root.nodeId, selector: "#file" }); await page.send("DOM.setFileInputFiles", { files: [photo], nodeId });
    for (let t = 0; !(await page.evaluate("booth.opened")); t++) { if (t > 600) throw new Error("the photo did not open in a minute"); await new Promise((r) => setTimeout(r, 100)); }
    if (!(await page.evaluate("booth.count"))) throw new Error(await page.evaluate("booth.said"));
    const began = Date.now(), info = await page.evaluate("booth.move(" + JSON.stringify(plan) + ")"), get = async (i) => Buffer.from(await page.evaluate("booth.frame(" + i + ")"), "base64"); console.log("painted in " + ((Date.now() - began) / 1000).toFixed(1) + " s"); for (const n of info.notes) console.log("look: " + n); if (info.notes.some((n) => n.includes("too small to paint well"))) console.log("If a small face is weak: use a closer crop of the photo, a larger --size, --detail 1" + (o.realistic ? "" : ", or --realistic for the whole picture") + ". Do not put the real photo in its place unless they asked to keep it real. --closer off paints small faces like the rest.");
    const save = (file, data) => { mkdirSync(path.dirname(file), { recursive: true }); if (data) writeFileSync(file, data); };
    if (o.sheet) {
      const shot = await page.evaluate("(async () => { const w = 480, h = Math.round(w * " + info.height / info.width + "), c = new OffscreenCanvas(w * 4, h * 2), x = c.getContext('2d'); for (let i = 0; i < 8; i++) { const b = Uint8Array.from(atob(await booth.frame(" + (o.reveal ? "Math.round(i * " + (info.frames - 1) + " / 7)" : "Math.floor(i * " + info.frames + " / 8)") + ")), (v) => v.charCodeAt(0)); x.drawImage(await createImageBitmap(new Blob([b])), (i % 4) * w, (i >> 2) * h, w, h); } const u = new Uint8Array(await (await c.convertToBlob()).arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); })()"); save(path.resolve(o.sheet), Buffer.from(shot, "base64")); console.log("wrote " + path.resolve(o.sheet));
    }
    for (const { file } of outs.filter((f) => f.kind === ".png")) { save(file, await get(Math.min(info.frames - 1, o.frame === undefined ? (o.reveal ? info.frames - 1 : info.frames >> 1) : number(o.frame, "frame", { min: 0 })))); console.log("wrote " + file); }
    const clips = outs.filter((f) => f.kind !== ".png"); if (!clips.length) return; const frames = []; let said = Date.now();
    for (let i = 0; i < info.frames; i++) { frames.push(await get(i)); if (Date.now() - said > 10000) { said = Date.now(); console.error("frame " + (i + 1) + " of " + info.frames); } }
    for (const { file, kind } of clips) { save(file); if (kind === ".mp4") await toMp4(frames, info.fps, file); else save(file, toGif(frames, info.fps, Math.min(720, info.width))); console.log("wrote " + file + ", " + info.width + " x " + info.height + ", " + info.frames + " frames at " + info.fps + " a second"); }
  } finally { await page.close(); }
});
