// The page: one video in, a painted flipbook out. Everything happens in this tab.
import { createStage } from "../../index.ts";
import { createFlipbook } from "../book.ts";
import { openClip } from "../clip.ts";
import { bookFilm, bookGif, bookPair, bookPdf, bookSize, pace } from "../export.ts";
import { fitPages, makeFilm, makeLeaves } from "../make.ts";
import type { Clip } from "../clip.ts";
import type { Flipbook } from "../book.ts";
import type { FilmMakeOptions, Keep, Leaves, MakeOptions } from "../make.ts";
import type { PageHook } from "../../../../skills/daubwright/assets/engine/engine-api.d.ts";

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T, range = (id: string) => $<HTMLInputElement>(id), pen = (id: string) => $<HTMLCanvasElement>(id).getContext("2d")!;
let clip: Clip | null = null, made: Leaves | null = null, book: Flipbook | null = null, stop: AbortController | null = null, keep: Keep[] = [], chosen = false, title = "flipbook", each = 0, opening = 0, opened = 0;

const say = (text: string) => { $("say").textContent = text; $("say").hidden = !text; };
const show = (...ids: string[]) => { for (const id of ["open", "plan", "work", "book", "painted"]) $(id).hidden = !ids.includes(id); };
const clock = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}`;
const wait = (seconds: number) => (seconds < 90 ? `about ${Math.max(5, Math.round(seconds / 5) * 5)} seconds` : `about ${Math.round(seconds / 60)} minutes`);
const words = (e: unknown) => (e instanceof Error ? e.message : String(e));

const plan = (): MakeOptions => ({ from: +range("start").value, seconds: +range("length").value, pages: +range("pages").value, detail: +range("detail").value, colours: (document.querySelector("input[name=colours]:checked") as HTMLInputElement).value as "own" | "lamplight-room" | "ink-and-one-red", keep, title: $<HTMLInputElement>("title").value });
const FILM_MOST = 60, BOOK_MOST = 30, filming = () => (document.querySelector("input[name=make]:checked") as HTMLInputElement).value === "film";
const quick = (): FilmMakeOptions => { const { from, seconds, detail, colours } = plan(); return { from, seconds, detail, colours, keep, drawings: +$<HTMLSelectElement>("drawings").value }; };
function tell(): void {
  if (!clip) return;
  const film = filming(), length = Math.min(film ? FILM_MOST : BOOK_MOST, clip.seconds); for (const x of document.querySelectorAll<HTMLElement>(".for-film")) x.hidden = !film; for (const x of document.querySelectorAll<HTMLElement>(".for-book")) x.hidden = film; $("go").textContent = film ? "Paint the video" : "Paint the flipbook"; range("length").max = String(length); range("length").step = "any"; if (length < 0.5) range("length").min = String(length);
  range("start").max = String(Math.max(0, clip.seconds - +range("length").value));
  const o = plan(), count = film ? Math.ceil(o.seconds * quick().drawings!) : o.pages;
  $("startSays").textContent = clock(o.from); $("lengthSays").textContent = o.seconds.toFixed(1) + " s"; $("pagesSays").textContent = `${o.pages} and a cover, ${(o.pages + 2) / 8} sheets to print`;
  $("detailSays").textContent = o.detail! < 0.45 ? "loose" : o.detail! > 0.75 ? "fine" : "medium"; $("guess").textContent = each ? `This will take ${wait(each * count)} on this computer.` : "Try one page to see the look and how long the rest will take.";
}
/** Whole sheets of eight for this length, until the person picks a number. */
const suggest = () => { if (!chosen) range("pages").value = String(fitPages(+range("length").value)); };
let looking = false, again = false;
async function look(): Promise<void> {
  if (!clip) return; if (looking) { again = true; return; } looking = true;
  try { do { again = false; const f = 720 / Math.max(clip.width, clip.height), w = Math.round(clip.width * f), h = Math.round(clip.height * f), px = await clip.grab(+range("start").value, w, h), ctx = pen("film"); ctx.canvas.width = w; ctx.canvas.height = h; ctx.putImageData(px, 0, 0); ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; for (const k of keep) { ctx.beginPath(); ctx.arc(k.x * w, k.y * h, (k.size * h) / 2, 0, 7); ctx.stroke(); } } while (again); }
  catch (e) { say(words(e)); } finally { looking = false; }
}

async function take(file: File | undefined): Promise<void> {
  if (!file) return;
  const turn = ++opening; say(""); stop?.abort(); $("doing").textContent = "";
  try {
    const next = await openClip(file); if (turn !== opening) return next.close();
    clip?.close(); clip = next; keep = []; $("forget").hidden = true; each = 0; title = file.name.replace(/\.[^.]+$/, "") || "flipbook";
    range("start").value = "0"; range("length").max = String(next.seconds); range("length").value = String(filming() ? next.seconds : Math.min(30, next.seconds)); chosen = false; suggest(); $<HTMLInputElement>("title").value = title.replace(/[-_]+/g, " ").slice(0, 40);
    $("about").textContent = `${file.name}: ${clock(next.seconds)}, ${next.width} × ${next.height}.` + (next.seconds > 30 ? " A flipbook uses up to 30 seconds and a painted video up to 60, so choose where it starts." : "");
    show("plan"); tell(); await look();
  } catch (e) { if (turn === opening) { say(words(e)); if (!clip) show("open"); } }
  finally { opened++; }
}

const mirror = (id: string, from: ImageData | OffscreenCanvas) => { const ctx = pen(id); ctx.canvas.width = from.width; ctx.canvas.height = from.height; if (from instanceof ImageData) ctx.putImageData(from, 0, 0); else ctx.drawImage(from, 0, 0); };
async function make(o: MakeOptions): Promise<Leaves | null> {
  if (!clip) throw new Error("Open a video first.");
  stop?.abort(); const mine = (stop = new AbortController()), began = performance.now(); say(""); show("work"); $<HTMLProgressElement>("done").value = 0; $("doing").textContent = "Mixing paint";
  try {
    return await makeLeaves(createStage, clip, { ...o, signal: mine.signal, onLeaf(leaf, source, i) {
      mirror("seen", source); mirror("made", leaf); const spent = (performance.now() - began) / 1000, left = ((spent / (i + 1)) * (o.pages - i - 1)); each = spent / (i + 1);
      $<HTMLProgressElement>("done").value = (i + 1) / o.pages; $("doing").textContent = `Page ${i + 1} of ${o.pages}` + (left > 3 ? `, ${wait(left)} left` : "");
    } });
  } catch (e) { if (mine.signal.aborted) return null; throw e; }
}
function bind(leaves: Leaves): void {
  made = leaves; book?.dispose(); const old = $("pad"), pad = old.cloneNode() as HTMLCanvasElement; old.replaceWith(pad);
  [pad.width, pad.height] = bookSize(leaves, 1200); show("book"); range("rate").value = String(pace(leaves));
  book = createFlipbook(pad, { count: leaves.leaves.length, leaf: (i) => leaves.leaves[i] ?? null, width: leaves.plan.width, height: leaves.plan.height, bound: leaves.plan.bound, ground: null, rate: pace(leaves), onMove: (p) => { $("where").textContent = `${Math.round(p) + 1} of ${leaves.leaves.length}`; $("play").textContent = book?.playing ? "Stop" : "Flip it"; } });
  $("saved").textContent = "The sound of the video is left out."; Object.assign(hook, { canvas: pad, width: pad.width, height: pad.height });
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) book.play();
}
let film: Blob | null = null, filmUrl = "";
/** Repaint the chosen part from first to last and show it. */
async function paintFilm(o: FilmMakeOptions = quick()): Promise<void> {
  if (!clip) throw new Error("Open a video first.");
  stop?.abort(); const mine = (stop = new AbortController()), began = performance.now(); say(""); show("work"); $<HTMLProgressElement>("done").value = 0; $("doing").textContent = "Mixing paint";
  try {
    const r = await makeFilm(createStage, clip, { ...o, signal: mine.signal, onDrawing(painting, source, i, of) {
      mirror("seen", source); mirror("made", painting); each = (performance.now() - began) / 1000 / (i + 1); const left = each * (of - i - 1);
      $<HTMLProgressElement>("done").value = (i + 1) / of; $("doing").textContent = `Painting ${i + 1} of ${of}` + (left > 3 ? `, ${wait(left)} left` : "");
    } });
    film = r.file; URL.revokeObjectURL(filmUrl); filmUrl = URL.createObjectURL(film); const v = $<HTMLVideoElement>("result"); v.src = filmUrl; v.muted = true; show("painted");
    $("savedFilm").textContent = "Same length as the part you chose. The sound of the video is left out." + (r.codec.startsWith("avc1") ? "" : " " + VP9); if (!matchMedia("(prefers-reduced-motion: reduce)").matches) void v.play().catch(() => {});
  } catch (e) { show("plan"); if (mine.signal.aborted) return; say(words(e)); throw e; } finally { tell(); }
}
const VP9 = "This browser cannot write H.264, so the MP4 holds VP9 video. Some phones and apps will not play it; Chrome, Edge or Safari on a desktop writes one that plays everywhere.";
const download = (file: Blob, name: string) => { const a = document.createElement("a"), url = URL.createObjectURL(file); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 60000); };
async function paint(o = plan()): Promise<void> {
  try { const l = await make(o); if (l) bind(l); else show(made ? "book" : "plan"); }
  catch (e) { show("plan"); say(words(e)); throw e; }
  finally { tell(); }
}

type Kind = "mp4" | "pair" | "gif" | "pdf" | "sheet";
async function save(kind: Kind, o: { paper?: "a4" | "letter"; speed?: number } = {}): Promise<{ file: Blob; note: string }> {
  if (!made) throw new Error("Paint a flipbook first.");
  const onProgress = (s: number) => { $("saved").textContent = `Writing the ${kind === "pair" ? "MP4" : kind === "sheet" ? "PDF" : kind.toUpperCase()}: ${Math.round(s * 100)}%`; }, speed = o.speed;
  if (kind === "gif") return { file: await bookGif(made, { speed, onProgress }), note: "" };
  if (kind === "pdf" || kind === "sheet") return { file: await bookPdf(made, { paper: o.paper ?? "a4", oneSheet: kind === "sheet", onProgress }), note: "Print at 100%, on one side." + (kind === "pdf" ? " The last sheet says how to cut, stack and bind it." : "") };
  const { file, codec } = await (kind === "pair" ? bookPair : bookFilm)(made, { speed, onProgress });
  return { file, note: codec.startsWith("avc1") ? "" : VP9 };
}

$("file").addEventListener("change", (e) => { const f = e.target as HTMLInputElement; void take(f.files?.[0]); f.value = ""; });
for (const type of ["dragenter", "dragover"]) addEventListener(type, (e) => { e.preventDefault(); document.body.classList.add("over"); });
addEventListener("dragleave", (e) => { if (!(e as DragEvent).relatedTarget) document.body.classList.remove("over"); });
addEventListener("drop", (e) => { e.preventDefault(); document.body.classList.remove("over"); const files = e.dataTransfer?.files; if (files?.length) void take(files[0]); else say("That was not a file. Drop a video file from a folder on this computer."); });
$("form").addEventListener("input", (e) => { if ((e.target as HTMLInputElement).name === "make" && clip) { tell(); range("start").value = "0"; range("length").value = String(filming() ? clip.seconds : Math.min(30, clip.seconds)); suggest(); void look(); } tell(); const id = (e.target as HTMLElement).id; if (id === "pages") chosen = true; if (id === "length") { suggest(); tell(); } if (["start", "length"].includes(id)) { if (keep.length) { keep = []; $("forget").hidden = true; } void look(); } });
$("form").addEventListener("submit", (e) => { e.preventDefault(); void (filming() ? paintFilm() : paint()).catch(() => {}); });
$("try").addEventListener("click", async () => { try { const o = plan(), l = await make({ ...o, pages: 1, seconds: 0.05 }); if (l) { mirror("film", l.leaves[1]!); } show("plan"); } catch (e) { show("plan"); say(words(e)); } tell(); });
$("film").addEventListener("click", (e) => { const b = $("film").getBoundingClientRect(); keep.push({ x: (e.clientX - b.left) / b.width, y: (e.clientY - b.top) / b.height, size: 0.22, at: +range("start").value }); $("forget").hidden = false; void look(); });
$("forget").addEventListener("click", () => { keep = []; $("forget").hidden = true; void look(); });
$("stop").addEventListener("click", () => stop?.abort());
$("play").addEventListener("click", () => { if (book?.playing) book.pause(); else book?.play(); });
range("rate").addEventListener("input", () => { if (book) book.rate = +range("rate").value; });
const quiet = () => { book?.pause(); $<HTMLVideoElement>("result").pause(); };
for (const b of document.querySelectorAll("[data-back]")) b.addEventListener("click", () => { quiet(); show("plan"); void look(); });
for (const b of document.querySelectorAll("[data-other]")) b.addEventListener("click", () => { quiet(); say(""); show("open"); $("file").focus(); });
$("keepFilm").addEventListener("click", () => { if (film) { download(film, title + "-painted.mp4"); $("savedFilm").textContent = `Saved ${title}-painted.mp4.`; } });
for (const b of document.querySelectorAll<HTMLButtonElement>("[data-save]")) b.addEventListener("click", async () => {
  const kind = b.dataset.save as Kind, all = document.querySelectorAll<HTMLButtonElement>("[data-save]"); all.forEach((x) => { x.disabled = true; }); say("");
  try { const { file, note } = await save(kind, { paper: $<HTMLSelectElement>("paper").value as "a4" | "letter" }), name = kind === "pair" ? `${title}-before-and-after.mp4` : kind === "sheet" ? `${title}-one-sheet.pdf` : `${title}-flipbook.${kind}`; download(file, name); $("saved").textContent = `Saved ${name}. ${note}`; }
  catch (e) { say(words(e)); $("saved").textContent = ""; } finally { all.forEach((x) => { x.disabled = false; }); }
});
if (new URLSearchParams(location.search).has("letter") || /^en-(US|CA)$/.test(navigator.language)) $<HTMLSelectElement>("paper").value = "letter";

// For scripts/flipbook.mjs and tests: the same page, driven without its buttons.
const hook: PageHook = { contract: 1, ready: true, kind: "still", width: 16, height: 16, canvas: $<HTMLCanvasElement>("pad"), hold: false };
window.__daubwright = hook;
Object.assign(window, { flipbook: { get clip() { return clip && { width: clip.width, height: clip.height, seconds: clip.seconds }; }, get said() { return $("say").hidden ? "" : $("say").textContent; }, get opened() { return opened; }, get painter() { const g = new OffscreenCanvas(1, 1).getContext("webgl2"), i = g?.getExtension("WEBGL_debug_renderer_info"); return g ? "WebGL2, " + g.getParameter(i ? i.UNMASKED_RENDERER_WEBGL : g.RENDERER) : "the CPU painter"; }, fitPages, get pages() { return made?.leaves.length ?? 0; }, film: async (o: Partial<FilmMakeOptions>) => { await paintFilm({ ...quick(), ...o }); return { file: film!, note: "" }; }, paint: (o: Partial<MakeOptions>) => paint({ ...plan(), ...o }), save, leaf: (i: number) => made!.leaves[i]!, get best() { return made?.best; } } });
