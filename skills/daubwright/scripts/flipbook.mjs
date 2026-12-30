#!/usr/bin/env node
import { existsSync, mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { openPage } from "./lib/browser.mjs";
import { number, run, usage } from "./lib/cli.mjs";
import { ffmpeg } from "./lib/export.mjs";

const KINDS = { ".mp4": "mp4", ".gif": "gif", ".pdf": "pdf" };
const HELP = `flipbook: repaint a video as a hand-painted flipbook, or whole as a painted video. Runs on this computer; nothing is uploaded.

  node flipbook.mjs <video> --out <book.mp4|.gif|.pdf> [--out <another>] [options]

  --out <file>      repeat for several. MP4 and GIF show the leaves turning; PDF is A4 sheets of eight
                    leaves to print, cut and bind, with a cover, a last page and a how-to sheet
  --one-sheet <f>   a PDF of the eight best moments on a single sheet
  --pair <file>     an MP4 of the film beside its book
  --film <file>     the whole film as one painted MP4: same framing, timing and length, up to 60 s. --start and --seconds cut it
  --drawings <n>    paintings a second in --film: 6, 8 or 12 (default)
  --best <n,n,...>  up to eight painted pages for the one sheet; the first is the cover too. Default: the most different
  --page <n=file>   one leaf as PNG, to look at: --page 2=first.png; 1 is the cover. Repeat for several
  --start <s>       where the section begins. Default 0
  --seconds <s>     how long it is, up to 30 for a book, 60 for --film. Default: all of it, to that limit
  --pages <n>       14 to 118, without the cover and last page. Default fills whole sheets: up to 62
  --title <text>    on the cover. None unless given
  --ending <text>   on the last page. None unless given: the video then ends on the last picture
  --colours <c>     own (default), a palette such as lamplight-room, or a list: "#0d4b8c,#fcd4b5,..."
  --detail <0-1>    loose to fine brushwork. Default 0.6
  --keep <x,y,size,at,for>  a spot to keep clear, such as a hand or an animal's face, from a second of the film on: shares
                    of the picture, let go after so many seconds. Without the last number it is
                    followed until the next cut. Repeat for several
  --aim <x,y,zoom,at>   point a leaf's frame by hand from a second on. By default it follows the action
  --bind <edge>     left or top. Default: top for an upright film, on upright leaves, and left for others
  --no-light        leave a dark film dark
  --size <px>       long side of each painting, 480 to 1600. Default 1016, which prints at 300 dpi; for --film 1280
  --paper <p>       a4 (default) or letter
  --speed <n>       2 turns the pages twice as fast as the film ran. Default 1, the film's own timing
  --timeout <s>     longest wait for the painting. Default 3600

The page behind it, assets/flipbook/flipbook.html, does the same by hand: open it with a double click.
A film the browser cannot read is converted first if FFmpeg is installed. Sound is left out.`;

const text = { type: "string" }, many = { type: "string", multiple: true };
await run(HELP, { out: many, pair: text, ending: text, film: text, drawings: { ...text, default: "12" }, page: many, start: { ...text, default: "0" }, seconds: text, pages: text, colours: { ...text, default: "own" }, detail: { ...text, default: "0.6" }, keep: many, size: text, paper: { ...text, default: "a4" }, speed: { ...text, default: "1" }, title: text, aim: many, best: text, bind: text, "one-sheet": text, "no-light": { type: "boolean" }, timeout: { ...text, default: "3600" } }, async (o, files) => {
  const outs = (o.out ?? []).map((f) => { const kind = KINDS[path.extname(f).toLowerCase()]; if (!kind) throw usage("--out must end in .mp4, .gif or .pdf, got " + f); return { file: path.resolve(f), kind }; });
  if (o.pair) { if (path.extname(o.pair).toLowerCase() !== ".mp4") throw usage("--pair must end in .mp4"); outs.push({ file: path.resolve(o.pair), kind: "pair" }); }
  if (o["one-sheet"]) { if (path.extname(o["one-sheet"]).toLowerCase() !== ".pdf") throw usage("--one-sheet must end in .pdf"); outs.push({ file: path.resolve(o["one-sheet"]), kind: "sheet" }); }
  const shots = (o.page ?? []).map((p) => { const m = p.match(/^(\d+)=(.+\.png)$/i); if (!m) throw usage("--page looks like 1=first.png, got " + p); return { i: Number(m[1]) - 1, file: path.resolve(m[2]) }; });
  if (o.film && path.extname(o.film).toLowerCase() !== ".mp4") throw usage("--film must end in .mp4");
  if (!["6", "8", "12"].includes(o.drawings)) throw usage("--drawings is 6, 8 or 12");
  const booked = outs.length + shots.length > 0; if (files.length !== 1 || !(booked || o.film)) throw usage("name one video and at least one --out, --pair, --film or --page.\n\n" + HELP);
  const film = path.resolve(files[0]); if (!existsSync(film) || !statSync(film).isFile()) throw usage("no such file: " + film);
  if (!["a4", "letter"].includes(o.paper)) throw usage("--paper is a4 or letter");
  if (o.bind && !["left", "top"].includes(o.bind)) throw usage("--bind is left or top");
  const colours = /^[a-z][a-z-]+$/.test(o.colours) ? o.colours : o.colours.split(",").map((c) => { if (!/^#[0-9a-f]{6}$/i.test(c.trim())) throw usage("--colours is own, a palette name, or #rrggbb colours with commas"); return c.trim(); });
  const keep = (o.keep ?? []).map((k) => { const [x, y, size = 0.22, at = 0, seconds] = k.split(",").map(Number); if (![x, y, size].every((v) => v >= 0 && v <= 1) || !(at >= 0)) throw usage("--keep is x,y,size,at,for: three shares from 0 to 1 and two times in seconds, got " + k); return { x, y, size, at, seconds }; });
  const aims = (o.aim ?? []).map((k) => { const [x, y, zoom = 1, at = 0] = k.split(",").map(Number); if (![x, y].every((v) => v >= 0 && v <= 1) || !(zoom >= 1 && zoom <= 6) || !(at >= 0)) throw usage("--aim is x,y,zoom,at: two shares from 0 to 1, a zoom from 1 to 6 and a second, got " + k); return { x, y, zoom, at }; }), light = !o["no-light"], speed = number(o.speed, "speed", { min: 0.25, max: 8 });
  const from = number(o.start, "start", { min: 0 }), asked = o.seconds === undefined ? null : number(o.seconds, "seconds", { min: 0.2, max: booked ? 30 : 60 }), size = o.size === undefined ? undefined : number(o.size, "size", { min: 480, max: 1600 }), detail = number(o.detail, "detail", { min: 0, max: 1 }), wait = number(o.timeout, "timeout", { min: 10 }) * 1000;
  const best = o.best?.split(",").map(Number); if (best && (best.length > 8 || best.some((n) => !(Number.isInteger(n) && n >= 1)))) throw usage("--best is up to eight page numbers, such as 12,3,20");
  const wanted = o.pages === undefined ? null : Math.round(number(o.pages, "pages", { min: 6, max: 118 }));
  const temp = mkdtempSync(path.join(tmpdir(), "daubwright-flipbook-")), browser = await openPage(pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), "../assets/flipbook/flipbook.html")).href, { timeout: wait, args: ["--enable-unsafe-swiftshader"] });
  try {
    const { root } = await browser.send("DOM.getDocument"), { nodeId } = await browser.send("DOM.querySelector", { nodeId: root.nodeId, selector: "#file" });
    const open = async (file) => { const before = await browser.evaluate("flipbook.opened"); await browser.send("DOM.setFileInputFiles", { files: [file], nodeId }); for (let t = 0; t < 700; t++) { const s = await browser.evaluate("({ n: flipbook.opened, clip: flipbook.clip, said: flipbook.said })"); if (s.n > before) return s; await new Promise((r) => setTimeout(r, 100)); } throw new Error("the video did not open in 70 s"); };
    let { clip, said } = await open(film), start = from;
    if (!clip) {
      const copy = path.join(temp, "film.mp4");
      try { await ffmpeg(["-ss", String(from), "-i", film, "-t", o.film ? "60.2" : "30.2", "-an", "-vf", "scale='min(1920,iw)':-2", "-c:v", "libx264", "-preset", "veryfast", "-crf", "16", "-pix_fmt", "yuv420p", copy]); }
      catch (e) { throw new Error(said + "\nFFmpeg could not convert it either: " + e.message); }
      ({ clip, said } = await open(copy)); if (!clip) throw new Error(said); start = 0; for (const k of [...keep, ...aims]) k.at -= from; console.log("converted with FFmpeg first, because the browser cannot read this film");
    }
    if (start >= clip.seconds) throw usage("--start " + from + " is past the end: the film lasts " + clip.seconds.toFixed(1) + " s");
    const seconds = Math.min(asked ?? 30, 30, clip.seconds - start), pages = wanted ?? await browser.evaluate("flipbook.fitPages(" + seconds + ")"), title = o.title ?? "", ending = o.ending;
    if (asked && seconds < asked - 0.05) console.log("only " + seconds.toFixed(1) + " s are left after --start; using those");
    for (const s of shots) if (s.i < 0 || s.i >= pages + 2) throw usage("--page " + (s.i + 1) + " is outside the book's " + (pages + 2) + " leaves");
    const write = async (file, make) => {
      const length = await browser.evaluate("(async () => { const b = " + make + "; window.__out = new Uint8Array(await b.arrayBuffer()); return window.__out.length; })()"), parts = [], step = 3 * 2 ** 20;
      for (let i = 0; i < length; i += step) parts.push(Buffer.from(await browser.evaluate("(() => { const u = window.__out.subarray(" + i + ", " + (i + step) + "); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); })()"), "base64"));
      mkdirSync(path.dirname(file), { recursive: true }); writeFileSync(file, Buffer.concat(parts)); console.log("wrote " + file + ", " + Math.round(length / 1000) + " KB");
    };
    if (o.film) {
      const long = Math.min(asked ?? 60, 60, clip.seconds - start), began = Date.now(), n = Math.ceil(long * Number(o.drawings)); if (!asked && clip.seconds - start > 60) console.log("the film is longer than 60 s; painting the first 60 from --start");
      console.log("painting " + long.toFixed(1) + " s as " + n + " paintings; this can take several minutes");
      await write(path.resolve(o.film), "(await flipbook.film(" + JSON.stringify({ from: start, seconds: long, drawings: Number(o.drawings), colours, detail, keep, size, light }) + ")).file");
      const spent = (Date.now() - began) / 1000; console.log("painted " + n + " paintings in " + spent.toFixed(1) + " s, " + (spent / n).toFixed(2) + " s each, on " + await browser.evaluate("flipbook.painter"));
    }
    if (!booked) return;
    const began = Date.now(); await browser.evaluate("flipbook.paint(" + JSON.stringify({ from: start, seconds, pages, colours, detail, keep, size, aims, best, light, title, ending, bound: o.bind }) + ")"); const spent = (Date.now() - began) / 1000;
    console.log("painted " + pages + " pages in " + spent.toFixed(1) + " s, " + (spent / pages).toFixed(2) + " s each, on " + await browser.evaluate("flipbook.painter"));
    for (const { i, file } of shots) await write(file, "await flipbook.leaf(" + i + ").convertToBlob()");
    for (const { file, kind } of outs) await write(file, "await (async () => { const r = await flipbook.save(" + JSON.stringify(kind) + ", " + JSON.stringify({ paper: o.paper, speed }) + "); window.__note = r.note; return r.file; })()").then(async () => { const note = await browser.evaluate("window.__note"); if (note) console.log(note); });
  } finally { await browser.close(); rmSync(temp, { recursive: true, force: true }); }
});
