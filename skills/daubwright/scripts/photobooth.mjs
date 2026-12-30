#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { openPage } from "./lib/browser.mjs";
import { number, run, usage } from "./lib/cli.mjs";

const HELP = `photobooth: photos, or a short video, become a painted photo strip. Runs on this computer; nothing is uploaded.
With no options the strip is the photos themselves, whole and in order, painted, on plain paper. Add only what the person asked for.

  node photobooth.mjs <photo> [<photo> ...] --out <strip.png|.pdf|.mp4> [--out <another>] [options]

  --stickers <s>  kawaii, hearts, flowers or stars: placed round the people, never on a face
  --colours <c>   hex colours: the card, its pattern, then accents for bows and hearts, such as "#fbd3dd,#f6a9bd,#e8604c"
  --pattern <p>   plain, gingham, stripes or dots
  --words <text>  words under the pictures. None unless given
  --across <n>    1 (default), or 2 for pictures side by side
  --design <file> stickers, border or card of your own, painted by the engine; see references/photobooth.md
  --realistic     every picture close to its photo, only when they ask for a realistic or exact painting
  --closer <c>    faces too small to paint well: auto (default) paints them closer to the photo than the rest, from an enlarged
                  part of it, and says so; off paints them like the rest
  --world <w>     take the people out of their photos and put them in moon, deep, garden or bus, or in a file with a place of your own
  --at <s,s,...>  moments of a video, in seconds. Default: the booth chooses four
  --face <f>      a face the booth missed, repeat for several: photo:x,y,size, such as 2:0.4,0.3,0.2 for the second photo.
                  x and y are its middle, size its height, all as shares of the photo's width, height and height
  --out <file>    repeat for several. PNG is 1200 px wide, or 1900 for two across; PDF has lines to cut along; MP4 moves a little
  --paper <p>     a4 (default) or letter
  --timeout <s>   longest wait for the painting. Default 1800`;
const text = { type: "string" };
await run(HELP, { out: { type: "string", multiple: true }, world: text, design: text, stickers: text, colours: text, pattern: text, words: text, across: text, realistic: { type: "boolean" }, closer: { ...text, default: "auto" }, at: text, face: { type: "string", multiple: true }, paper: { ...text, default: "a4" }, timeout: { ...text, default: "1800" } }, async (o, files) => {
  const outs = (o.out ?? []).map((f) => { const kind = path.extname(f).slice(1).toLowerCase(); if (!["png", "pdf", "mp4"].includes(kind)) throw usage("--out must end in .png, .pdf or .mp4, got " + f); return { file: path.resolve(f), kind }; });
  if (!files.length || files.length > 8 || !outs.length) throw usage("name one to eight photos, or one video, and at least one --out.\n\n" + HELP);
  if (!["a4", "letter"].includes(o.paper)) throw usage("--paper is a4 or letter");
  if (!["auto", "off"].includes(o.closer)) throw usage("--closer is auto or off, got " + o.closer);
  const at = o.at?.split(",").map(Number); if (at && (at.length > 8 || at.some((t) => !(t >= 0)))) throw usage("--at takes one to eight times in seconds, such as 1.5,3,4.2");
  const marks = files.map(() => []); for (const f of o.face ?? []) { const m = /^(\d):([\d.]+),([\d.]+),([\d.]+)$/.exec(f), [n, x, y, size] = m ? m.slice(1).map(Number) : []; if (!m || !marks[n - 1] || !(x <= 1 && y <= 1 && size > 0 && size <= 1.5)) throw usage("--face is photo:x,y,size, such as 2:0.4,0.3,0.2, got " + f); marks[n - 1].push({ x, y, size }); }
  const paths = files.map((f) => path.resolve(f)); for (const f of paths) if (!existsSync(f)) throw usage("no such file: " + f);
  if (o.across && !["1", "2"].includes(o.across)) throw usage("--across is 1 or 2"); if (o.pattern && !["plain", "gingham", "stripes", "dots"].includes(o.pattern)) throw usage("--pattern is plain, gingham, stripes or dots");
  const colours = o.colours?.split(",").map((c) => c.trim()); if (colours?.some((c) => !/^#[0-9a-f]{6}$/i.test(c))) throw usage('--colours takes hex colours such as "#fbd3dd,#f6a9bd"');
  const yours = [o.design, /\.m?js$/.test(o.world ?? "") ? o.world : null].filter(Boolean).map((f) => path.resolve(f)); for (const f of yours) if (!existsSync(f)) throw usage("no such file: " + f);
  const page = await openPage(pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), "../assets/photobooth/photobooth.html")).href, { timeout: number(o.timeout, "timeout", { min: 10 }) * 1000, args: ["--enable-unsafe-swiftshader"] });
  try {
    let world = o.world; for (const f of yours) if (await page.evaluate("booth.add((" + readFileSync(f, "utf8").replace(/^[\s\S]*?export\s+default\s+/, "").replace(/;\s*$/, "") + "\n))")) world = "yours"; else if (f !== path.resolve(o.design ?? "")) throw usage("--world " + o.world + " has no behind(). For stickers or a border use --design");
    const known = async (option, given, list) => { if (given && !(await page.evaluate("booth." + list + "()")).includes(given)) throw usage(option + " " + given + " is not one of " + (await page.evaluate("booth." + list + "()")).join(", ")); }; await known("--world", world, "worlds"); await known("--stickers", o.stickers, "sets");
    const { root } = await page.send("DOM.getDocument"), { nodeId } = await page.send("DOM.querySelector", { nodeId: root.nodeId, selector: "#file" }); await page.send("DOM.setFileInputFiles", { files: paths, nodeId });
    for (let t = 0; !(await page.evaluate("booth.opened")); t++) { if (t > 1200) throw new Error("the pictures did not open in two minutes"); await new Promise((r) => setTimeout(r, 100)); }
    if (!(await page.evaluate("booth.count"))) throw new Error(await page.evaluate("booth.said"));
    const began = Date.now(); await page.evaluate("booth.paint(" + JSON.stringify({ design: { world, stickers: o.stickers, colours, pattern: o.pattern, words: o.words, across: o.across && Number(o.across) }, at, marks: o.face && marks, realistic: !!o.realistic, closer: o.closer !== "off" }) + ")"); console.log("painted in " + ((Date.now() - began) / 1000).toFixed(1) + " s");
    const notes = await page.evaluate("booth.notes"); for (const n of notes) console.log("look: " + n); if (notes.some((n) => n.includes("too small to paint well"))) console.log("If a small face is weak: use a closer crop of that photo" + (o.across === "2" ? ", one picture across" : "") + (o.realistic ? "" : ", or --realistic for the whole strip") + ". Do not put the real photo in its place unless they asked to keep it real. --closer off paints small faces like the rest."); if (notes.length) console.log("To mark a face, add --face photo:x,y,size, such as --face 1:0.4,0.3,0.2 for one 40% across and 30% down photo 1, a fifth of its height tall. For a video, choose other moments with --at.");
    for (const { file, kind } of outs) {
      const n = await page.evaluate("(async () => { window.__out = new Uint8Array(await (await booth.save(" + JSON.stringify(kind) + ", " + JSON.stringify(o.paper) + ")).arrayBuffer()); return window.__out.length; })()"), parts = [], step = 3 * 2 ** 20;
      for (let i = 0; i < n; i += step) parts.push(Buffer.from(await page.evaluate("(() => { const u = window.__out.subarray(" + i + ", " + (i + step) + "); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); })()"), "base64"));
      mkdirSync(path.dirname(file), { recursive: true }); writeFileSync(file, Buffer.concat(parts)); console.log("wrote " + file + ", " + Math.round(n / 1000) + " KB");
    }
  } finally { await page.close(); }
});
