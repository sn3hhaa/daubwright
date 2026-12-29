#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { openPage } from "./lib/browser.mjs";
import { number, run, usage } from "./lib/cli.mjs";

const HELP = `photobooth: one to four photos, or a short video, become a painted strip of four. Runs on this computer; nothing is uploaded.

  node photobooth.mjs <photo> [<photo> ...] --out <strip.png|.pdf|.mp4> [--out <another>] [options]

  --world <w>     moon (default), deep, garden, bus, or a file with a world of your own; see references/photobooth.md
  --at <s,s,...>  one to four moments of a video, in seconds. Default: the booth chooses
  --face <f>      a face the booth missed, repeat for several: photo:x,y,size, such as 2:0.4,0.3,0.2 for the second photo.
                  x and y are its middle, size its height, all as shares of the photo's width, height and height
  --title <text>  words under the pictures. Default: the world's own
  --out <file>    repeat for several. PNG is 1200 x 3600; PDF holds three strips of 2 x 6 inches; MP4 lasts 8 seconds
  --paper <p>     a4 (default) or letter
  --timeout <s>   longest wait for the painting. Default 900`;
const text = { type: "string" };
await run(HELP, { out: { type: "string", multiple: true }, world: { ...text, default: "moon" }, title: text, at: text, face: { type: "string", multiple: true }, paper: { ...text, default: "a4" }, timeout: { ...text, default: "900" } }, async (o, files) => {
  const outs = (o.out ?? []).map((f) => { const kind = path.extname(f).slice(1).toLowerCase(); if (!["png", "pdf", "mp4"].includes(kind)) throw usage("--out must end in .png, .pdf or .mp4, got " + f); return { file: path.resolve(f), kind }; });
  if (!files.length || files.length > 4 || !outs.length) throw usage("name one to four photos, or one video, and at least one --out.\n\n" + HELP);
  if (!["a4", "letter"].includes(o.paper)) throw usage("--paper is a4 or letter");
  const at = o.at?.split(",").map(Number); if (at && (at.length > 4 || at.some((t) => !(t >= 0)))) throw usage("--at takes one to four times in seconds, such as 1.5,3,4.2");
  const marks = files.map(() => []); for (const f of o.face ?? []) { const m = /^(\d):([\d.]+),([\d.]+),([\d.]+)$/.exec(f), [n, x, y, size] = m ? m.slice(1).map(Number) : []; if (!m || !marks[n - 1] || !(x <= 1 && y <= 1 && size > 0 && size <= 1.5)) throw usage("--face is photo:x,y,size, such as 2:0.4,0.3,0.2, got " + f); marks[n - 1].push({ x, y, size }); }
  const paths = files.map((f) => path.resolve(f)); for (const f of paths) if (!existsSync(f)) throw usage("no such file: " + f);
  const own = /\.m?js$/.test(o.world) ? path.resolve(o.world) : null; if (own && !existsSync(own)) throw usage("no such world: " + own);
  const page = await openPage(pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), "../assets/photobooth/photobooth.html")).href, { timeout: number(o.timeout, "timeout", { min: 10 }) * 1000, args: ["--enable-unsafe-swiftshader"] });
  try {
    if (own) await page.evaluate("booth.add(" + readFileSync(own, "utf8").replace(/^[\s\S]*?export\s+default\s+/, "").replace(/;\s*$/, "") + "\n)");
    else if (!(await page.evaluate("booth.worlds()")).includes(o.world)) throw usage("--world is moon, deep, garden, bus or a .js file, got " + o.world);
    const { root } = await page.send("DOM.getDocument"), { nodeId } = await page.send("DOM.querySelector", { nodeId: root.nodeId, selector: "#file" }); await page.send("DOM.setFileInputFiles", { files: paths, nodeId });
    for (let t = 0; !(await page.evaluate("booth.opened")); t++) { if (t > 1200) throw new Error("the pictures did not open in two minutes"); await new Promise((r) => setTimeout(r, 100)); }
    if (!(await page.evaluate("booth.count"))) throw new Error(await page.evaluate("booth.said"));
    const began = Date.now(); await page.evaluate("booth.paint(" + JSON.stringify({ world: own ? "yours" : o.world, title: o.title, at, marks: o.face && marks }) + ")"); console.log("painted in " + ((Date.now() - began) / 1000).toFixed(1) + " s");
    const notes = await page.evaluate("booth.notes"); for (const n of notes) console.log("look: " + n); if (notes.length) console.log("To mark a face, add --face photo:x,y,size, such as --face 1:0.4,0.3,0.2 for one 40% across and 30% down photo 1, a fifth of its height tall. For a video, choose other moments with --at.");
    for (const { file, kind } of outs) {
      const n = await page.evaluate("(async () => { window.__out = new Uint8Array(await (await booth.save(" + JSON.stringify(kind) + ", " + JSON.stringify(o.paper) + ")).arrayBuffer()); return window.__out.length; })()"), parts = [], step = 3 * 2 ** 20;
      for (let i = 0; i < n; i += step) parts.push(Buffer.from(await page.evaluate("(() => { const u = window.__out.subarray(" + i + ", " + (i + step) + "); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); })()"), "base64"));
      mkdirSync(path.dirname(file), { recursive: true }); writeFileSync(file, Buffer.concat(parts)); console.log("wrote " + file + ", " + Math.round(n / 1000) + " KB");
    }
  } finally { await page.close(); }
});
