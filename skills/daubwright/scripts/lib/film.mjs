// Films made with film(): each drawing is painted once and kept beside the page, and several browsers share the work.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { availableParallelism, tmpdir, totalmem } from "node:os";
import path from "node:path";
import { HOOK, openPage } from "./browser.mjs";
import { appendVideos, toMp4 } from "./export.mjs";

/** How many browsers to use at once. */
export const workers = (asked) => asked ?? Math.max(1, Math.min(4, availableParallelism(), Math.floor(totalmem() / 3e9)));
const kept = (dir) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".png")) : []);
const tellKept = (tab, dir) => tab.evaluate(HOOK + ".film.keep(" + JSON.stringify(kept(dir)) + ")");

/** Paints what these frames need and is not kept yet. frames null: the whole film, and paint no longer used is thrown away. */
export async function paintCast({ tab, url, dir, frames, crew, scale, timeout }) {
  const all = await tab.evaluate(HOOK + ".film.needs(" + JSON.stringify(frames) + ")"), have = new Set(kept(dir)), todo = all.filter((n) => !have.has(n.file)), of = todo.length;
  if (frames === null) for (const f of have) if (!all.some((n) => n.file === f)) rmSync(path.join(dir, f));
  if (of) {
    console.log(all.length + " drawings, " + of + " to paint"); mkdirSync(dir, { recursive: true });
    const began = Date.now(), cost = new Map(); let done = 0, said = began;
    for (const after of [false, true]) {
      const wave = todo.filter((n) => n.after === after); if (!wave.length) continue;
      await Promise.all(Array.from({ length: Math.min(crew, wave.length) }, async (_, i) => {
        let own = i ? null : tab, n = 0;
        try {
          while (wave.length) {
            own ??= await openPage(url, { scale, timeout }); if (!n) await tellKept(own, dir);
            const { file, name } = wave.shift(), at = Date.now(), data = Buffer.from(await own.evaluate(HOOK + ".film.paint(" + JSON.stringify(file) + ")"), "base64");
            if (own.errors.length) throw new Error("page reported errors:\n" + own.errors.join("\n"));
            writeFileSync(path.join(dir, file + ".part"), data); renameSync(path.join(dir, file + ".part"), path.join(dir, file)); cost.set(name, (cost.get(name) ?? 0) + Date.now() - at); done++;
            if (Date.now() - said > 10000) { said = Date.now(); console.error("painted " + done + " of " + of + " drawings, about " + Math.ceil(((said - began) / done) * (of - done) / 1000) + " s left"); }
            if (++n % 60 === 0 && own !== tab) { await own.close(); own = null; n = 0; }   // a fresh browser gives its memory back
          }
        } finally { if (own && own !== tab) await own.close(); }
      }));
    }
    const slow = [...cost].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([n, ms]) => n + " " + (ms / 1000).toFixed(1) + " s");
    console.log("painted " + of + " in " + Math.round((Date.now() - began) / 1000) + " s; longest: " + slow.join(", "));
  }
  // The list lets the page find its paint when it is opened by itself.
  if (existsSync(dir)) writeFileSync(path.join(dir, "index.json"), JSON.stringify(kept(dir)));
  await tellKept(tab, dir);
}

/** Renders frames in several browsers, each its own stretch, straight into the MP4. Returns a print of every frame, in order. */
export async function writeFilm({ tab, url, dir, span, outs, crew, scale, rough, timeout, tell }) {
  const n = Math.max(1, Math.min(crew, Math.floor(span.length / 24))), prints = new Array(span.length), temp = mkdtempSync(path.join(tmpdir(), "daubwright-film-")); let done = 0;
  try {
    const parts = await Promise.all(Array.from({ length: n }, async (_, j) => {
      const from = Math.floor((span.length * j) / n), to = Math.floor((span.length * (j + 1)) / n), own = j ? await openPage(url, { scale, rough, timeout }) : tab, file = path.join(temp, j + ".mp4");
      try {
        if (j) await tellKept(own, dir);
        const each = async function* () { for (let i = from; i < to; i++) { const p = Buffer.from(await own.evaluate("(async () => { const h = " + HOOK + "; await h.render(" + span[i] + "); return h.canvas.toDataURL('image/jpeg', 0.97).split(',')[1]; })()"), "base64"); prints[i] = createHash("sha1").update(p).digest("hex"); tell(++done, span.length); yield p; } };
        if (outs.length) await toMp4(each(), own.info.fps, file, 1, "mjpeg"); else for await (const _ of each());
        if (own.errors.length) throw new Error("page reported errors:\n" + own.errors.join("\n"));
        return file;
      } finally { if (j) await own.close(); }
    }));
    for (const out of outs) { mkdirSync(path.dirname(out), { recursive: true }); await appendVideos(parts, path.join(temp, "parts.txt"), out); }
    return prints;
  } finally { rmSync(temp, { recursive: true, force: true }); }
}
