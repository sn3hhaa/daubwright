#!/usr/bin/env node
import { existsSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { openPage } from "./lib/browser.mjs";
import { number, run, usage } from "./lib/cli.mjs";
import { TARGET } from "./get-hand-tracking.mjs";

const WORLDS = ["lantern-tide", "moon-orchard", "long-summer", "red-tide"], SHAPES = ["vertical", "square", "landscape", "original"];
const HELP = `finger-frame: someone frames a view with their fingers; the clip becomes a painting, with another world inside the frame.

  node finger-frame.mjs <clip.mp4> --out <folder> [options]

  --world <name>    ${WORLDS.join(", ")} (default lantern-tide)
  --filmed          keep the hands and the scene as filmed; paint only the inside
  --shape <name>    repeatable: ${SHAPES.join(", ")} (default vertical, square and landscape)
  --from <s>        where to start in the clip (default 0)
  --seconds <s>     how much to use, up to 15 (default 15)
  --fps <n>         frame rate of the film (default: the clip's own)
  --silent          leave out the clip's sound

Needs hand tracking: run get-hand-tracking.mjs once. Needs Chrome or Edge, which can write H.264; Chromium often cannot.
Exit codes: 0 done, 1 no frame found or export error, 2 bad arguments.`;

await run(HELP, { out: { type: "string" }, world: { type: "string", default: WORLDS[0] }, shape: { type: "string", multiple: true }, from: { type: "string", default: "0" }, seconds: { type: "string", default: "15" }, fps: { type: "string" }, silent: { type: "boolean" }, filmed: { type: "boolean" } }, async (opt, [clip]) => {
  if (!clip || !opt.out) throw usage("name a clip and --out\n\n" + HELP);
  const file = path.resolve(clip), out = path.resolve(opt.out), shapes = opt.shape ?? SHAPES.slice(0, 3);
  if (!existsSync(file) || !statSync(file).isFile()) throw usage("no such file: " + file);
  if (!WORLDS.includes(opt.world)) throw usage("--world is one of " + WORLDS.join(", "));
  for (const s of shapes) if (!SHAPES.includes(s)) throw usage("--shape is one of " + SHAPES.join(", "));
  const job = { world: opt.world, around: opt.filmed ? "filmed" : "painted", shapes, from: number(opt.from, "from", { min: 0 }), seconds: number(opt.seconds, "seconds", { min: 0.5, max: 15 }), sound: !opt.silent, ...(opt.fps ? { fps: number(opt.fps, "fps", { min: 5, max: 60 }) } : {}) };
  if (!existsSync(TARGET)) throw new Error("hand tracking is not here yet. Run: node " + path.join(path.dirname(fileURLToPath(import.meta.url)), "get-hand-tracking.mjs"));
  const tab = await openPage(pathToFileURL(path.join(path.dirname(TARGET), "index.html")).href, { width: 1280, height: 1000 });
  try {
    const { root } = await tab.send("DOM.getDocument"), { nodeId } = await tab.send("DOM.querySelector", { nodeId: root.nodeId, selector: "#file" });
    await tab.send("DOM.setFileInputFiles", { nodeId, files: [file] });
    for (let i = 0; !(await tab.evaluate("__fingerFrame.hasClip()")); i++) { const words = await tab.evaluate("document.getElementById('say').textContent"); if (words) throw new Error(words); if (i > 200) throw new Error("the clip did not open"); await new Promise((r) => setTimeout(r, 100)); }
    await tab.evaluate("void (globalThis.__job = { words: '', share: 0 }, __fingerFrame.run(" + JSON.stringify(job) + ", (w, s) => Object.assign(__job, { words: w, share: s })).then((r) => { __job.done = r; }, (e) => { __job.failed = e.message; }))");
    let said = "";
    for (;;) {
      const s = await tab.evaluate("({ words: __job.words, share: __job.share, failed: __job.failed, done: !!__job.done })");
      if (s.failed) throw new Error(s.failed);
      const line = s.words + " " + Math.floor(s.share * 10) * 10 + "%"; if (line !== said) { said = line; console.log(line); }
      if (s.done) break;
      await new Promise((r) => setTimeout(r, 400));
    }
    mkdirSync(out, { recursive: true });
    const info = await tab.evaluate("(() => { const { study: s, seconds } = __job.done; return { frames: s.looks.length, fps: s.fps, painted: s.notes.framed, notes: s.notes, seconds }; })()");
    for (const s of shapes) {
      const size = await tab.evaluate("(async () => { __job.bytes = new Uint8Array(await __job.done.blobs.get('" + s + "').arrayBuffer()); return __job.bytes.length; })()"), parts = [];
      for (let at = 0; at < size; at += 1.5e6) parts.push(Buffer.from(await tab.evaluate("(() => { let s = ''; const b = __job.bytes.subarray(" + at + ", " + (at + 1.5e6) + "); for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); })()"), "base64"));
      const to = path.join(out, path.parse(file).name + "-" + opt.world + "-" + s + ".mp4"); writeFileSync(to, Buffer.concat(parts)); console.log("wrote " + to);
    }
    console.log(info.painted + " of " + info.frames + " frames painted. Hands " + info.seconds.hands.toFixed(0) + " s, painting " + info.seconds.paint.toFixed(0) + " s, for " + (info.frames / info.fps).toFixed(1) + " s of film.");
  } finally { await tab.close(); }
});
