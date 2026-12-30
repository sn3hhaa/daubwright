// node book.mjs <skill folder> <out folder> [--still=<frame>,...]   needs piece/pages (painted) and piece/film (the film frames, 01 to 46)
import { mkdirSync, writeFileSync } from "node:fs"; import { spawn } from "node:child_process"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
const [skill, out, ...o] = process.argv.slice(2), { serve, openPage } = await import(pathToFileURL(path.resolve(skill, "scripts/lib/browser.mjs")));
mkdirSync(out, { recursive: true }); const server = await serve(path.dirname(fileURLToPath(import.meta.url))), open = async () => { const t = await openPage(server.url + "/book.html", { timeout: 900000 }); while (!(await t.evaluate("window.ready === true"))) await new Promise((r) => setTimeout(r, 200)); return t; };
const get = async (t, code) => Buffer.from(await t.evaluate(code), "base64"), still = o.find((a) => a.startsWith("--still="))?.slice(8).split(",");
if (still) { const t = await open(); for (const f of still) { writeFileSync(path.join(out, `book-${f}.jpg`), await get(t, `bookFrame(${f})`)); writeFileSync(path.join(out, `pair-${f}.jpg`), await get(t, `pairFrame(${f})`)); } await t.close(); }
else await Promise.all([["bookFrame", "flipbook.mp4"], ["pairFrame", "before-and-after.mp4"]].map(async ([call, file]) => {
  const t = await open(), n = await t.evaluate("frames"), ff = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", "60", "-i", "-", "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-movflags", "+faststart", path.join(out, file)], { stdio: ["pipe", "inherit", "inherit"] }), done = new Promise((r) => ff.on("close", r));
  for (let i = 0; i < n; i++) if (!ff.stdin.write(await get(t, `${call}(${i})`))) await new Promise((r) => ff.stdin.once("drain", r));
  ff.stdin.end(); await done;
  if (call === "bookFrame") { writeFileSync(path.join(out, "flipbook-a4.pdf"), await get(t, "pdf()")); writeFileSync(path.join(out, "one-sheet-a4.pdf"), await get(t, "pdf([1, 4, 11, 20, 27, 34, 39, 46])")); }
  console.log(file, n, "frames"); await t.close(); }));
await server.close();
