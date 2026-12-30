#!/usr/bin/env node
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { HOOK, openPage, serve } from "./lib/browser.mjs";
import { number, run, usage } from "./lib/cli.mjs";
import { SQUEEZE, joinOf, toGif, toMp4, toPdf } from "./lib/export.mjs";

const HELP = `capture: turn a study page into files, headless.

  node capture.mjs <folder or page.html> --out <file.png|.jpg|.webp|.gif|.mp4|.pdf> [options]
  node capture.mjs <page 1> <page 2> ... --out <book.pdf>

  --out <file>      repeatable. .png, .jpg and .webp are one frame, or one numbered file per page of a book; .gif and .mp4
                    need a loop, a film, or a world with --play; .mp4 also needs FFmpeg installed; .pdf holds one
                    frame, or every page of a book
  --max-kb <n>      .jpg and .webp: the best quality that fits in n KB (1 KB is 1000 bytes), made smaller only if it must be
  --page-mm <n>     .pdf: width of a page in millimetres (default 170)
  --dpi <n>         .pdf: output pixels to an inch of paper, instead of --page-mm
  --title <text>    .pdf: the document's title
  --alt <text>      .pdf: repeatable, a description of each page in order
  --fps <n>         world: frames a second in a recorded .gif or .mp4, dividing 60 (default 20)
  --frame <n>       loop: which frame a .png shows (default 0)
  --scale <n>       still: multiply the output size (2 gives twice the pixels, same picture)
  --sheet <file>    loop: 8 evenly spaced frames in one PNG, to judge the motion
  --sheet-frames <list>  the frames to show instead, e.g. 0,2,4,6 (up to 24)
  --joins <file>    film: every quarter second from 1 s before to 1 s after each cut, a row for each cut, the first frame of
                    the new shot framed in red; also says where nothing moves for more than half a second
  --joins-at <list> the frames where new shots begin, for a page that does not make its film with scenes().film()
  --play <script>   world: scripted input before the .png, 60 steps a second. "right:90,right+act:5,wait:30,at 300 200:60"
                    + presses together; "at x y" holds the pointer there
  --timeout <s>     how long the page may take to paint (default 120)
  --twice           render a second time and fail unless every byte matches
  --gif-width <px>  width of the GIF (default: the page's width)
  --check-join      loop, film: fail if the last frame does not lead into the first
  --repeat <n>      loop count inside the MP4 (default 1)

Exit codes: 0 done, 1 page or export error, 2 bad arguments.`;

const JOINS_SHEET = `(h, cuts) => {
  const w = Math.min(300, h.width), hh = Math.round(h.height * w / h.width), bar = 22, c = document.createElement("canvas"); c.width = w * 9; c.height = (hh + bar) * cuts.length;
  const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.font = "14px sans-serif";
  cuts.forEach((cut, row) => { for (let i = 0; i < 9; i++) {
    const f = cut + Math.round((i - 4) * h.fps / 4), left = i * w, top = row * (hh + bar); if (f < 0 || f >= h.frames) continue;
    h.render(f); x.drawImage(h.canvas, left, top + bar, w, hh); x.fillStyle = i === 4 ? "#c00" : "#333"; x.fillText((f / h.fps).toFixed(2) + " s, frame " + f, left + 6, top + 16);
    if (i === 4) { x.strokeStyle = "#c00"; x.lineWidth = 4; x.strokeRect(left + 2, top + bar + 2, w - 4, hh - 4); }
  } });
  return c.toDataURL("image/png");
}`;

/** Stretches longer than half a second in which no pixel changes, as [first, last] frames. */
function stills(frames, fps) {
  const out = [];
  for (let i = 1, from = 0; i <= frames.length; i++) if (i === frames.length || !frames[i].equals(frames[i - 1])) { if (i - from > fps / 2) out.push([from, i - 1]); from = i; }
  return out;
}

async function shootOnce(target) {
  const page = path.resolve(target), isPage = /\.html?$/i.test(page), server = await serve(isPage ? path.dirname(page) : page);
  try { const tab = await openPage(server.url + "/" + (isPage ? encodeURIComponent(path.basename(page)) : "")); try { await tab.evaluate("void (" + HOOK + ".hold = true)"); if (tab.errors.length) throw new Error(target + " reported errors:\n" + tab.errors.join("\n")); return { info: tab.info, frames: [await tab.png()] }; } finally { await tab.close(); } } finally { await server.close(); }
}

await run(HELP, { out: { type: "string", multiple: true }, frame: { type: "string", default: "0" }, sheet: { type: "string" }, "sheet-frames": { type: "string" }, joins: { type: "string" }, "joins-at": { type: "string" }, scale: { type: "string", default: "1" }, timeout: { type: "string", default: "120" }, play: { type: "string" }, twice: { type: "boolean" }, "gif-width": { type: "string" }, "check-join": { type: "boolean" }, repeat: { type: "string", default: "1" }, "max-kb": { type: "string" }, dpi: { type: "string" }, "page-mm": { type: "string", default: "170" }, title: { type: "string" }, alt: { type: "string", multiple: true }, fps: { type: "string", default: "20" } }, async (opt, targets) => {
  const [target] = targets;
  if (!target) throw usage("name a study folder or page.\n\n" + HELP);
  const outs = (opt.out ?? []).map((o) => path.resolve(o)), exts = outs.map((o) => path.extname(o).toLowerCase());
  if (!outs.length && !opt.sheet && !opt.joins && !opt["check-join"]) throw usage("--out is required");
  const bad = exts.findIndex((e) => ![".png", ".jpg", ".jpeg", ".webp", ".gif", ".mp4", ".pdf"].includes(e));
  if (bad >= 0) throw usage("cannot write " + outs[bad] + ": use .png, .jpg, .webp, .gif, .mp4 or .pdf");
  const timeout = number(opt.timeout, "timeout", { min: 1, max: 7200 }) * 1000, repeat = number(opt.repeat, "repeat", { min: 1, max: 1000 }), frame = number(opt.frame, "frame", { min: 0 }), gifWidth = opt["gif-width"] && number(opt["gif-width"], "gif-width", { min: 16, max: 4096 });
  const play = (opt.play ?? "").split(",").filter(Boolean).map((s) => { const [action, n] = s.split(":"); return [action.trim(), number(n, "play " + action, { min: 1, max: 36000 })]; });
  const scale = number(opt.scale, "scale", { min: 0.25, max: 8 }), picks = opt["sheet-frames"]?.split(",").map((n) => number(n, "sheet-frames", { min: 0 }));
  if (picks && (!opt.sheet || picks.length > 24)) throw usage("--sheet-frames needs --sheet and at most 24 frames");
  const cutsAt = opt["joins-at"]?.split(",").map((n) => number(n, "joins-at", { min: 1 }));
  if (cutsAt && !opt.joins) throw usage("--joins-at needs --joins");
  const limit = opt["max-kb"] ? number(opt["max-kb"], "max-kb", { min: 1 }) * 1000 : Infinity, dpi = opt.dpi && number(opt.dpi, "dpi", { min: 36, max: 1200 }), pageMm = number(opt["page-mm"], "page-mm", { min: 10, max: 2000 }), fps = number(opt.fps, "fps", { min: 1, max: 60 });
  if (60 % fps) throw usage("--fps must divide 60, got " + fps);
  if (limit < Infinity && !exts.some((e) => /^\.(jpe?g|webp)$/.test(e))) throw usage("--max-kb needs a .jpg or .webp --out");
  if (targets.length > 1) {
    if (exts.some((e) => e !== ".pdf") || opt.sheet || opt.joins || play.length) throw usage("several pages make a .pdf; capture other files one page at a time");
    const pages = [];
    for (const t of targets) { const s = await shootOnce(t); if (opt.twice && !s.frames[0].equals((await shootOnce(t)).frames[0])) throw new Error("not deterministic: " + t); pages.push(s.frames[0]); }
    for (const out of outs) { mkdirSync(path.dirname(out), { recursive: true }); writeFileSync(out, toPdf(pages, { dpi, pageMm, title: opt.title, alt: opt.alt })); console.log("wrote " + out + ", " + pages.length + " pages"); }
    return;
  }
  const page = path.resolve(target), isPage = /\.html?$/i.test(page), root = isPage ? path.dirname(page) : page;
  const server = await serve(root), url = server.url + "/" + (isPage ? encodeURIComponent(path.basename(page)) : "");
  let shot;
  const shoot = async () => {
    const tab = await openPage(url, { scale, timeout });
    try {
      const { info } = tab;
      await tab.evaluate("void (" + HOOK + ".hold = true)");
      if (scale !== 1 && !["still", "pages"].includes(info.kind)) throw new Error("--scale works for stills and books; this page is a " + info.kind + ". Set width and height in the page.");
      const video = exts.some((e) => e === ".gif" || e === ".mp4") || opt["check-join"], timed = ["loop", "film"].includes(info.kind), book = info.kind === "pages", record = video && info.kind === "world" && play.length > 0;
      if ((video && !timed && !record) || (opt.sheet && !timed && !book)) throw new Error("GIF, MP4 and --sheet need a loop or a film (stage.loop); this page is a " + info.kind + (info.kind === "world" ? ". Add --play to record a world as GIF or MP4" : ""));
      if (play.length && info.kind !== "world") throw new Error("--play needs a world page (stage.world)");
      const cuts = opt.joins ? cutsAt ?? info.joins ?? [] : [];
      if (opt.joins && !timed) throw new Error("--joins needs a film; this page is a " + info.kind);
      if (opt.joins && !cuts.length) throw new Error("--joins: this film has no cuts. If it makes its shots itself, name the frames where they begin with --joins-at");
      if (cuts.some((c) => c >= info.frames)) throw new Error("--joins-at: the film has only " + info.frames + " frames");
      const frames = [];
      if (book || (timed && (video || opt.sheet || opt.joins))) {
        const began = Date.now(); let said = began;
        for (let i = 0; i < info.frames; i++) {
          await tab.evaluate(HOOK + ".render(" + i + ")"); frames.push(await tab.png());
          if (Date.now() - said > 10000) { said = Date.now(); console.error("painted " + (i + 1) + " of " + info.frames + " frames, about " + Math.ceil(((said - began) / (i + 1)) * (info.frames - i - 1) / 1000) + " s left"); }
        }
      }
      else {
        if (timed) await tab.evaluate(HOOK + ".render(" + frame + ")");
        const every = 60 / fps;
        let ticks = 0;
        if (record) frames.push(await tab.png());
        for (const [action, n] of play) {
          const at = action.match(/^at (\d+) (\d+)$/), keys = action === "wait" || at ? [] : action.split("+"), tell = (down) => tab.evaluate("(() => { const h = " + HOOK + "; " + (at ? "h.point(" + at[1] + ", " + at[2] + ", " + down + ");" : "") + JSON.stringify(keys) + ".forEach((k) => h." + (down ? "press" : "release") + "(k)); })()");
          await tell(true);
          for (let left = n; left > 0;) { const go = record ? Math.min(left, every - (ticks % every)) : left; await tab.evaluate(HOOK + ".advance(" + go + ")"); ticks += go; left -= go; if (record && ticks % every === 0) frames.push(await tab.png()); }
          await tell(false);
        }
        if (record) Object.assign(info, { fps, frames: frames.length });
        if (!record) frames.push(await tab.png());
      }
      const pictures = new Map();
      for (const type of new Set(exts.map((e) => (/^\.jpe?g$/.test(e) ? "image/jpeg" : e === ".webp" ? "image/webp" : null)).filter(Boolean))) {
        const list = [];
        for (const f of book ? frames.keys() : [frame]) {
          if (timed || book) await tab.evaluate(HOOK + ".render(" + f + ")");
          const made = await tab.evaluate("(" + SQUEEZE + ")(" + HOOK + ".canvas, '" + type + "', " + (limit === Infinity ? "Infinity" : limit) + ")");
          if (!made) throw new Error("the picture does not fit in " + limit / 1000 + " KB even at a tenth of its size");
          list.push({ ...made, data: Buffer.from(made.data, "base64") });
        }
        pictures.set(type, list);
      }
      let sheet;
      if (opt.sheet) sheet = Buffer.from((await tab.evaluate("(() => { const h = " + HOOK + ", list = " + JSON.stringify(picks ?? null) + " ?? Array.from({ length: 8 }, (_, i) => Math.floor(i * h.frames / 8)), w = Math.min(480, h.width), k = w / h.width, hh = Math.round(h.height * k), c = document.createElement('canvas'); c.width = w * 4; c.height = hh * Math.ceil(list.length / 4); const x = c.getContext('2d'); for (let i = 0; i < list.length; i++) { h.render(list[i]); x.drawImage(h.canvas, (i % 4) * w, (i >> 2) * hh, w, hh); } return c.toDataURL('image/png'); })()")).split(",")[1], "base64");
      let joins;
      if (opt.joins) joins = Buffer.from((await tab.evaluate("(" + JOINS_SHEET + ")(" + HOOK + ", " + JSON.stringify(cuts) + ")")).split(",")[1], "base64");
      if (tab.errors.length) throw new Error("page reported errors:\n" + tab.errors.join("\n"));
      const state = info.kind === "world" ? await tab.evaluate("(() => { const h = " + HOOK + "; try { return JSON.stringify((h.report ? h.report() : h.state?.report?.()) ?? null); } catch (e) { return 'state.report failed: ' + e.message; } })()") : null;
      return { info, frames, sheet, joins, state, pictures, warnings: tab.warnings };
    } finally { await tab.close(); }
  };
  try {
    shot = await shoot();
    if (opt.twice) { const again = await shoot(); const at = shot.frames.findIndex((f, i) => !f.equals(again.frames[i])); if (at >= 0) throw new Error("not deterministic: frame " + at + " differs between two runs. Look for Math.random, Date or unseeded state."); console.log("deterministic: " + shot.frames.length + " frame(s) match byte for byte"); }
  } finally { await server.close(); }
  for (const w of new Set(shot.warnings)) console.log("warning: " + w);
  const { info, frames } = shot;
  if (opt["check-join"]) {
    const { join, near } = joinOf(frames), said = "join: the last frame differs from the first by " + join.toFixed(1) + "; steps beside it differ by up to " + near.toFixed(1);
    if (join > near * 1.6 + 1) throw new Error(said + ". It will jump when it starts again");
    console.log(said);
  }
  const save = (file, data) => { mkdirSync(path.dirname(path.resolve(file)), { recursive: true }); if (data) writeFileSync(file, data); };
  for (const [i, out] of outs.entries()) {
    const book = info.kind === "pages", one = (n) => Math.min(frames.length - 1, n);
    if (exts[i] === ".gif") save(out, toGif(frames, info.fps, gifWidth ?? info.width));
    else if (exts[i] === ".mp4") { save(out); await toMp4(frames, info.fps, out, repeat); }
    else if (exts[i] === ".pdf") save(out, toPdf(book ? frames : [frames[one(frame)]], { dpi, pageMm, title: opt.title, alt: opt.alt }));
    else {
      const made = shot.pictures.get(exts[i] === ".webp" ? "image/webp" : "image/jpeg"), all = exts[i] === ".png" ? (book ? frames : [frames[one(frame)]]).map((data) => ({ data })) : made;
      all.forEach((p, n) => {
        const file = book && all.length > 1 ? out.replace(/(\.\w+)$/, "-" + String(n + 1).padStart(2, "0") + "$1") : out;
        save(file, p.data); console.log("wrote " + file + (p.quality === undefined ? "" : ": " + (p.data.length / 1000).toFixed(1) + " KB, " + p.width + " x " + p.height + " px, quality " + p.quality));
      });
      continue;
    }
    console.log("wrote " + out);
  }
  if (opt.sheet) { save(opt.sheet, shot.sheet); console.log("wrote " + path.resolve(opt.sheet)); }
  if (opt.joins) {
    save(opt.joins, shot.joins); console.log("wrote " + path.resolve(opt.joins));
    for (const [a, b] of stills(frames, info.fps)) console.log("warning: nothing moves from " + (a / info.fps).toFixed(2) + " s to " + ((b + 1) / info.fps).toFixed(2) + " s");
  }
  console.log(info.kind + " " + info.width + "x" + info.height + (info.frames ? ", " + info.frames + (info.kind === "pages" ? " pages" : " frames at " + info.fps + " fps") : "") + (shot.state && shot.state !== "null" ? ", state " + shot.state : ""));
});
