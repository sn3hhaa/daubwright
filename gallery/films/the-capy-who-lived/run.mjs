// node run.mjs <folder> <page> <out.mp4|sheet.jpg> [--at 1.0,1.25,...] [--jobs 4] [--from s --to s]
import { spawn } from "node:child_process"; import { mkdirSync, writeFileSync } from "node:fs"; import path from "node:path";
import { openPage, serve } from "../../../skills/daubwright/scripts/lib/browser.mjs";
const [dir, page, out, ...rest] = process.argv.slice(2), opt = Object.fromEntries(rest.join(" ").split("--").filter(Boolean).map((s) => s.trim().split(" "))), jobs = Number(opt.jobs ?? 4), server = await serve(dir);
const grab = (t, i) => t.evaluate(`(async()=>{const h=window.__daubwright;await h.render(${i});return h.canvas.toDataURL('image/jpeg',${out.endsWith("mp4") ? 0.97 : 0.8}).split(',')[1]})()`).then((b) => Buffer.from(b, "base64"));
const ff = (args) => spawn("ffmpeg", ["-v", "error", "-y", ...args], { stdio: ["pipe", "inherit", "inherit"] }), done = (p) => new Promise((r, j) => p.on("exit", (c) => c ? j(new Error("ffmpeg " + c)) : r()));
mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
try {
  if (opt.at) { const list = opt.at.split(",").map(Number), t = await openPage(server.url + "/" + page, { timeout: 600000 }), cols = Number(opt.cols ?? 4), p = ff(["-f", "image2pipe", "-c:v", "mjpeg", "-framerate", "1", "-i", "-", "-vf", `scale=${opt.w ?? 480}:-1,tile=${cols}x${Math.ceil(list.length / cols)}:padding=6:color=white`, "-frames:v", "1", "-q:v", "3", out]), d = done(p); for (const s of list) p.stdin.write(await grab(t, Math.round(s * t.info.fps))); p.stdin.end(); await d; await t.close(); }
  else { const probe = await openPage(server.url + "/" + page + "?from=0&to=1", { timeout: 600000 }), { fps } = probe.info; await probe.close(); const total = Number(opt.frames), parts = [];
    await Promise.all(Array.from({ length: jobs }, async (_, j) => { const a = Math.floor(total * j / jobs), b = Math.floor(total * (j + 1) / jobs), file = `${out}.${j}.mp4`; parts[j] = file; const t = await openPage(`${server.url}/${page}?from=${a}&to=${b}`, { timeout: 900000 }); const p = ff(["-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(fps), "-i", "-", "-c:v", "libx264", "-crf", opt.crf ?? "17", "-preset", "slow", "-pix_fmt", "yuv420p", "-vf", "scale=in_range=pc:out_range=tv" + (opt.w ? `,scale=${opt.w}:-2` : ""), "-maxrate", "14M", "-bufsize", "28M", "-g", String(fps * 2), file]), d = done(p); for (let i = 0; i < b - a; i++) if (!p.stdin.write(await grab(t, i))) await new Promise((r) => p.stdin.once("drain", r)); p.stdin.end(); await d; await t.close(); }));
    writeFileSync(out + ".txt", parts.map((f) => `file '${path.resolve(f)}'`).join("\n")); await done(ff(["-f", "concat", "-safe", "0", "-i", out + ".txt", "-c", "copy", "-movflags", "+faststart", out])); }
  console.log("wrote", out);
} finally { await server.close(); }
