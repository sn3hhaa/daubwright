#!/usr/bin/env node
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { HOOK, openPage, serve } from "./lib/browser.mjs";
import { number, run, usage } from "./lib/cli.mjs";
import { SQUEEZE, joinOf, toGif, toMp4, toPdf } from "./lib/export.mjs";
import { paintCast, workers, writeFilm } from "./lib/film.mjs";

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
  --scale <n>       still, film(): multiply the output size (2 gives twice the pixels, same picture; 0.5 is a quick draft)
  --rough           film(): the flat version of the same drawings and story, in seconds, to judge the movement before any paint
  --part <a,b>      film(): only from second a to second b
  --jobs <n>        film(): how many browsers paint at once (default: by the computer, up to 4)
  --sheet <file>    loop, film: 8 evenly spaced frames in one PNG, to judge the motion. Only these are painted
  --sheet-frames <list>  the frames to show instead, e.g. 0,2,4,6 (up to 24)
  --sheet-every <s> one frame every so many seconds, through the whole film: numbered PNGs of 24 frames each
  --joins <file>    film: every quarter second from 1 s before to 1 s after each cut, a row for each cut, the first frame of
                    the new shot framed in red; also says where nothing moves for more than half a second
  --joins-at <list> the frames where new shots begin, for a page that does not make its film with scenes().film()
  --play <script>   world: scripted input before the .png, 60 steps a second. "right:90,right+act:5,wait:30,at 300 200:60"
                    + presses together; "at x y" holds the pointer there
  --timeout <s>     how long the page may take to paint (default 120)
                    What film() paints is kept in <folder>/paint and used again until the drawing changes
  --twice           render a second time and fail unless every byte matches
  --gif-width <px>  width of the GIF (default: the page's width)
  --check-join      loop, film: fail if the last frame does not lead into the first
  --repeat <n>      loop count inside the MP4 (default 1)

Exit codes: 0 done, 1 page or export error, 2 bad arguments.`;

const JOINS_SHEET = `async (h, cuts) => {
  const w = Math.min(300, h.width), hh = Math.round(h.height * w / h.width), bar = 22, c = document.createElement("canvas"); c.width = w * 9; c.height = (hh + bar) * cuts.length;
  const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.font = "14px sans-serif";
  for (const [row, cut] of cuts.entries()) for (let i = 0; i < 9; i++) {
    const f = cut + Math.round((i - 4) * h.fps / 4), left = i * w, top = row * (hh + bar); if (f < 0 || f >= h.frames) continue;
    await h.render(f); x.drawImage(h.canvas, left, top + bar, w, hh); x.fillStyle = i === 4 ? "#c00" : "#333"; x.fillText((f / h.fps).toFixed(2) + " s, frame " + f, left + 6, top + 16);
    if (i === 4) { x.strokeStyle = "#c00"; x.lineWidth = 4; x.strokeRect(left + 2, top + bar + 2, w - 4, hh - 4); }
  }
  return c.toDataURL("image/png");
}`;

/** Several frames in one picture, numbered with their seconds. */
const SHEET = `async (h, list) => {
  const w = Math.min(480, h.width), hh = Math.round((h.height * w) / h.width), cols = Math.min(4, list.length), c = document.createElement("canvas"); c.width = w * cols; c.height = hh * Math.ceil(list.length / cols); const x = c.getContext("2d"); x.imageSmoothingQuality = "high";
  for (let i = 0; i < list.length; i++) { await h.render(list[i]); x.drawImage(h.canvas, (i % cols) * w, Math.floor(i / cols) * hh, w, hh); }
  return c.toDataURL("image/png");
}`;

/** Stretches longer than half a second in which no pixel changes, as [first, last] frames. */
function stills(frames, fps) {
  const out = [];
  for (let i = 1, from = 0; i <= frames.length; i++) if (i === frames.length || frames[i] !== frames[i - 1]) { if (i - from > fps / 2) out.push([from, i - 1]); from = i; }
  return out;
}

async function shootOnce(target) {
  const page = path.resolve(target), isPage = /\.html?$/i.test(page), server = await serve(isPage ? path.dirname(page) : page);
  try { const tab = await openPage(server.url + "/" + (isPage ? encodeURIComponent(path.basename(page)) : "")); try { await tab.evaluate("void (" + HOOK + ".hold = true)"); if (tab.errors.length) throw new Error(target + " reported errors:\n" + tab.errors.join("\n")); return { info: tab.info, frames: [await tab.png()] }; } finally { await tab.close(); } } finally { await server.close(); }
}

await run(HELP, { out: { type: "string", multiple: true }, frame: { type: "string", default: "0" }, sheet: { type: "string" }, "sheet-frames": { type: "string" }, joins: { type: "string" }, "joins-at": { type: "string" }, "sheet-every": { type: "string" }, rough: { type: "boolean" }, part: { type: "string" }, jobs: { type: "string" }, scale: { type: "string", default: "1" }, timeout: { type: "string", default: "120" }, play: { type: "string" }, twice: { type: "boolean" }, "gif-width": { type: "string" }, "check-join": { type: "boolean" }, repeat: { type: "string", default: "1" }, "max-kb": { type: "string" }, dpi: { type: "string" }, "page-mm": { type: "string", default: "170" }, title: { type: "string" }, alt: { type: "string", multiple: true }, fps: { type: "string", default: "20" } }, async (opt, targets) => {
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
  const every = opt["sheet-every"] && number(opt["sheet-every"], "sheet-every", { min: 0.02, max: 60 }), jobs = opt.jobs && number(opt.jobs, "jobs", { min: 1, max: 32 }), part = opt.part?.split(",").map((n) => number(n, "part", { min: 0 }));
  if (every && (!opt.sheet || picks)) throw usage("--sheet-every needs --sheet, and no --sheet-frames");
  if (part && !(part.length === 2 && part[1] > part[0])) throw usage("--part is two seconds, such as 4,7.5");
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
    const tab = await openPage(url, { scale, timeout, rough: opt.rough });
    try {
      const { info } = tab, { cast } = info;
      await tab.evaluate("void (" + HOOK + ".hold = true)");
      if (scale !== 1 && !cast && !["still", "pages"].includes(info.kind)) throw new Error("--scale works for stills, books and films made with film(); this page is a " + info.kind + ". Set width and height in the page.");
      if ((opt.rough || part) && !cast) throw new Error("--rough and --part need a film made with film()");
      const video = exts.some((e) => e === ".gif" || e === ".mp4") || opt["check-join"], timed = ["loop", "film"].includes(info.kind), book = info.kind === "pages", record = video && info.kind === "world" && play.length > 0;
      if ((video && !timed && !record) || (opt.sheet && !timed && !book)) throw new Error("GIF, MP4 and --sheet need a loop or a film (stage.loop or film()); this page is a " + info.kind + (info.kind === "world" ? ". Add --play to record a world as GIF or MP4" : ""));
      if (play.length && info.kind !== "world") throw new Error("--play needs a world page (stage.world)");
      const cuts = opt.joins ? cutsAt ?? info.joins ?? [] : [];
      if (opt.joins && !timed) throw new Error("--joins needs a film; this page is a " + info.kind);
      if (opt.joins && !cuts.length) throw new Error("--joins: this film has no cuts. If it makes its shots itself, name the frames where they begin with --joins-at");
      if (cuts.some((c) => c >= info.frames)) throw new Error("--joins-at: the film has only " + info.frames + " frames");
      const first = part ? Math.min(info.frames - 1, Math.round(part[0] * info.fps)) : 0, end = part ? Math.min(info.frames, Math.round(part[1] * info.fps)) : info.frames ?? 1, span = Array.from({ length: end - first }, (_, i) => first + i);
      const whole = video || opt.joins, shown = every ? Array.from({ length: Math.ceil((end - first) / info.fps / every) }, (_, i) => first + Math.round(i * every * info.fps)).filter((f) => f < end) : picks ?? Array.from({ length: 8 }, (_, i) => first + Math.floor((i * (end - first)) / 8));
      if (picks?.some((f) => f >= info.frames)) throw new Error("--sheet-frames: there are only " + info.frames + " frames");
      const still = exts.some((e) => /^\.(png|jpe?g|webp|pdf)$/.test(e)), hold = book || exts.includes(".gif") || opt["check-join"] || opt.twice || repeat > 1, crew = cast ? workers(jobs) : 1;
      if (cast && !opt.rough) await paintCast({ tab, url, dir: path.join(root, "paint"), frames: whole && !part ? null : [...new Set([...(whole ? span : []), ...(opt.sheet ? shown : []), ...(still ? [frame] : [])])], crew, scale, timeout });
      const frames = [], prints = [], mp4s = outs.filter((_, i) => exts[i] === ".mp4");
      if (book || (timed && whole)) {
        const began = Date.now(); let said = began;
        const tell = (done, of) => { if (Date.now() - said > 10000) { said = Date.now(); console.error("rendered " + done + " of " + of + " frames, about " + Math.ceil(((said - began) / done) * (of - done) / 1000) + " s left"); } };
        if (hold || !cast) {
          const list = book ? Array.from({ length: info.frames }, (_, i) => i) : span;
          const each = async function* () { for (const [i, f] of list.entries()) { await tab.evaluate(HOOK + ".render(" + f + ")"); const p = await tab.png(); prints.push(createHash("sha1").update(p).digest("hex")); if (hold) frames.push(p); tell(i + 1, list.length); yield p; } };
          if (!hold && mp4s.length) { mkdirSync(path.dirname(mp4s[0]), { recursive: true }); await toMp4(each(), info.fps, mp4s[0]); for (const o of mp4s.slice(1)) { mkdirSync(path.dirname(o), { recursive: true }); cpSync(mp4s[0], o); } }
          else for await (const _ of each());
        } else prints.push(...await writeFilm({ tab, url, dir: path.join(root, "paint"), span, outs: mp4s, crew, scale, rough: opt.rough, timeout, tell }));
      }
      else if (!still && !record && !play.length) { /* a sheet asks for its own frames below */ }
      else {
        if (timed) await tab.evaluate(HOOK + ".render(" + frame + ")");
        const step = 60 / fps;
        let ticks = 0;
        if (record) frames.push(await tab.png());
        for (const [action, n] of play) {
          const at = action.match(/^at (\d+) (\d+)$/), keys = action === "wait" || at ? [] : action.split("+"), tell = (down) => tab.evaluate("(() => { const h = " + HOOK + "; " + (at ? "h.point(" + at[1] + ", " + at[2] + ", " + down + ");" : "") + JSON.stringify(keys) + ".forEach((k) => h." + (down ? "press" : "release") + "(k)); })()");
          await tell(true);
          for (let left = n; left > 0;) { const go = record ? Math.min(left, step - (ticks % step)) : left; await tab.evaluate(HOOK + ".advance(" + go + ")"); ticks += go; left -= go; if (record && ticks % step === 0) frames.push(await tab.png()); }
          await tell(false);
        }
        if (record) Object.assign(info, { fps, frames: frames.length });
        if (!record) frames.push(await tab.png());
      }
      // One picture of a loop or a film is its --frame, whatever else was made of it.
      let one = null;
      if (timed && whole && still) { await tab.evaluate(HOOK + ".render(" + frame + ")"); one = await tab.png(); }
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
      const drawn = async (code, list) => Buffer.from((await tab.evaluate("(" + code + ")(" + HOOK + ", " + JSON.stringify(list) + ")")).split(",")[1], "base64"), sheets = [];
      if (opt.sheet) for (let i = 0; i < shown.length; i += 24) sheets.push(await drawn(SHEET, shown.slice(i, i + 24)));
      const joins = opt.joins ? await drawn(JOINS_SHEET, cuts) : null;
      if (tab.errors.length) throw new Error("page reported errors:\n" + tab.errors.join("\n"));
      const state = info.kind === "world" ? await tab.evaluate("(() => { const h = " + HOOK + "; try { return JSON.stringify((h.report ? h.report() : h.state?.report?.()) ?? null); } catch (e) { return 'state.report failed: ' + e.message; } })()") : null;
      return { info, frames, prints, first, one, sheets, joins, state, pictures, wrote: timed && whole && !hold ? mp4s : [], warnings: tab.warnings };
    } finally { await tab.close(); }
  };
  try {
    shot = await shoot();
    if (opt.twice) { const again = await shoot(); const at = shot.frames.findIndex((f, i) => !f.equals(again.frames[i])); if (at >= 0) throw new Error("not deterministic: frame " + at + " differs between two runs. Look for Math.random, Date or unseeded state."); console.log("deterministic: " + shot.frames.length + " frame(s) match byte for byte"); }
  } finally { await server.close(); }
  for (const w of new Set(shot.warnings)) console.log("warning: " + w);
  const { info, frames, one: single } = shot;
  if (opt["check-join"]) {
    const { join, near } = joinOf(frames), said = "join: the last frame differs from the first by " + join.toFixed(1) + "; steps beside it differ by up to " + near.toFixed(1);
    if (join > near * 1.6 + 1) throw new Error(said + ". It will jump when it starts again");
    console.log(said);
  }
  const save = (file, data) => { mkdirSync(path.dirname(path.resolve(file)), { recursive: true }); if (data) writeFileSync(file, data); };
  for (const [i, out] of outs.entries()) {
    const book = info.kind === "pages", one = (n) => Math.min(frames.length - 1, n);
    if (exts[i] === ".gif") save(out, toGif(frames, info.fps, gifWidth ?? info.width));
    else if (exts[i] === ".mp4") { if (!shot.wrote.includes(out)) { save(out); await toMp4(frames, info.fps, out, repeat); } }
    else if (exts[i] === ".pdf") save(out, toPdf(book ? frames : [single ?? frames[one(frame)]], { dpi, pageMm, title: opt.title, alt: opt.alt }));
    else {
      const made = shot.pictures.get(exts[i] === ".webp" ? "image/webp" : "image/jpeg"), all = exts[i] === ".png" ? (book ? frames : [single ?? frames[one(frame)]]).map((data) => ({ data })) : made;
      all.forEach((p, n) => {
        const file = book && all.length > 1 ? out.replace(/(\.\w+)$/, "-" + String(n + 1).padStart(2, "0") + "$1") : out;
        save(file, p.data); console.log("wrote " + file + (p.quality === undefined ? "" : ": " + (p.data.length / 1000).toFixed(1) + " KB, " + p.width + " x " + p.height + " px, quality " + p.quality));
      });
      continue;
    }
    console.log("wrote " + out);
  }
  if (opt.sheet) shot.sheets.forEach((data, i) => { const file = path.resolve(shot.sheets.length > 1 ? opt.sheet.replace(/(\.\w+)?$/, "-" + String(i + 1).padStart(2, "0") + "$1") : opt.sheet); save(file, data); console.log("wrote " + file); });
  if (opt.joins) {
    save(opt.joins, shot.joins); console.log("wrote " + path.resolve(opt.joins));
    const quiet = stills(shot.prints, info.fps); for (const [a, b] of quiet) console.log("warning: nothing moves from " + ((shot.first + a) / info.fps).toFixed(2) + " s to " + ((shot.first + b + 1) / info.fps).toFixed(2) + " s");
    if (!quiet.length) console.log("something moves in every half second");
  }
  console.log(info.kind + " " + info.width + "x" + info.height + (info.frames ? ", " + info.frames + (info.kind === "pages" ? " pages" : " frames at " + info.fps + " fps") : "") + (shot.state && shot.state !== "null" ? ", state " + shot.state : ""));
});
