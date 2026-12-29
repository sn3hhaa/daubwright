// The page: photos or a short film in, a painted strip out. Everything happens in this tab.
import * as shapes from "../../shapes.ts";
import { createStage } from "../../index.ts";
import { openClip } from "../../flipbook/clip.ts";
import { filmLooks, filmSittings, makeStrip, stripFilm, stripPdf, stripPng, worlds } from "../index.ts";
import type { Clip } from "../../flipbook/clip.ts";
import type { Look, Mark, Sitting, Strip, World } from "../index.ts";
import type { PageHook } from "../../../../skills/daubwright/assets/engine/engine-api.d.ts";

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T, words = (e: unknown) => (e instanceof Error ? e.message : String(e)), list: Record<string, World> = { ...worlds };
let sittings: Sitting[] = [], clip: Clip | null = null, looks: Look[] = [], times: number[] = [], strip: Strip | null = null, stop: AbortController | null = null, turn = 0, timer = 0, name = "photobooth", opened = 0;
const say = (t: string) => { $("say").textContent = t; $("say").hidden = !t; }, show = (id: string) => { for (const x of ["open", "plan", "work", "ready"]) $(x).hidden = x !== id; };
const draw = (id: string, from: OffscreenCanvas, w = from.width) => { const c = $<HTMLCanvasElement>(id); c.width = w; c.height = Math.round((w * from.height) / from.width); c.getContext("2d")!.drawImage(from, 0, 0, c.width, c.height); };
function offer(): void { $("worlds").replaceChildren(...Object.entries(list).map(([key, w], i) => { const l = document.createElement("label"), r = document.createElement("input"), s = document.createElement("span"), b = document.createElement("strong"), t = document.createElement("small"); l.className = "pick"; r.type = "radio"; r.name = "world"; r.value = key; r.checked = !i; b.textContent = w.title; t.textContent = w.says; s.append(b, t); l.append(r, s); return l; })); }
/** Moments of the film as buttons; the four in use are ringed. A fifth pushes out the one chosen longest ago. */
function choose(): void { $("photos").replaceChildren(...looks.map((l) => { const b = document.createElement("button"), c = document.createElement("canvas"); b.type = "button"; b.setAttribute("aria-pressed", String(times.includes(l.at))); b.setAttribute("aria-label", `Moment at ${l.at.toFixed(1)} seconds`); c.width = l.picture.width; c.height = l.picture.height; c.getContext("2d")!.drawImage(l.picture, 0, 0); b.append(c); b.addEventListener("click", () => { if (times.includes(l.at)) { if (times.length > 1) times = times.filter((t) => t !== l.at); } else times = [...times, l.at].slice(-4); for (const [i, x] of [...$("photos").children].entries()) x.setAttribute("aria-pressed", String(times.includes(looks[i]!.at))); }); return b; })); }
/** A photo on which faces can be ringed: press on the middle of one and drag to its edge; press a ring to remove it. */
function marker(s: Sitting, n: number): HTMLCanvasElement {
  const c = document.createElement("canvas"), x = c.getContext("2d")!, marks: Mark[] = [...(s.marks ?? [])]; let now: Mark | null = null; c.height = 520; c.width = Math.round((520 * s.width) / s.height); c.setAttribute("role", "img"); c.setAttribute("aria-label", `Photo ${n + 1}`);
  const show = () => { x.drawImage(s.frames[0]!, 0, 0, c.width, c.height); x.lineWidth = 9; x.strokeStyle = "#f2b632"; for (const m of now ? [...marks, now] : marks) { x.beginPath(); x.ellipse(m.x * c.width, m.y * c.height, m.size * c.height * 0.4, m.size * c.height * 0.5, 0, 0, 7); x.stroke(); } };
  const at = (e: PointerEvent) => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height] as const; }, away = (m: Mark, [u, v]: readonly [number, number]) => Math.hypot((u - m.x) * c.width, (v - m.y) * c.height) / c.height;
  c.addEventListener("pointerdown", (e) => { const p = at(e), old = marks.findIndex((m) => away(m, p) < m.size / 2); if (old >= 0) marks.splice(old, 1); else { now = { x: p[0], y: p[1], size: 0.16 }; c.setPointerCapture(e.pointerId); } s.marks = [...marks]; show(); });
  c.addEventListener("pointermove", (e) => { if (!now) return; const d = away(now, at(e)); if (d > 0.02) now = { ...now, size: Math.min(1.2, d * 2) }; show(); });
  c.addEventListener("pointerup", () => { if (now) s.marks = [...marks, now]; if (now) marks.push(now); now = null; show(); }); c.addEventListener("pointercancel", () => { now = null; show(); }); show(); return c;
}
async function take(files: readonly File[]): Promise<void> {
  if (!files.length) return; const mine = ++turn; say("");
  try {
    const films = files.filter((f) => f.type.startsWith("video/") || /\.(mp4|mov|m4v|webm)$/i.test(f.name)); let next: Sitting[] = [], film: Clip | null = null, seen: Look[] = [];
    if (films.length) { if (files.length > 1) throw new Error("Use one video, or one to four photos."); film = await openClip(films[0]!); try { if (film.seconds > 60) throw new Error("This video is longer than a minute. Use a shorter one, or up to four photos from it."); seen = await filmLooks(film); } catch (e) { film.close(); throw e; } }
    else {
      if (files.length > 4) throw new Error("The strip has four pictures. Choose up to four photos.");
      next = await Promise.all(files.map(async (f) => { let im: ImageBitmap; try { im = await createImageBitmap(f); } catch { throw new Error(`This browser cannot read ${f.name}. JPEG and PNG always work; for an iPhone HEIC photo, export it as JPEG first.`); } return { width: im.width, height: im.height, frames: [im] }; }));
    }
    if (mine !== turn) { film?.close(); return; } clip?.close(); clip = film; looks = seen; times = looks.filter((l) => l.chosen).map((l) => l.at); sittings = next; name = files[0]!.name.replace(/\.[^.]+$/, "") || name;
    if (clip) choose(); else $("photos").replaceChildren(...sittings.map(marker)); $("marking").hidden = !!clip;
    $("about").textContent = films.length ? "Four moments from your video. Tap others to swap them in: a clear view of the face works best." : sittings.length === 1 ? "One photo, four pictures." : `${sittings.length} photos.`; show("plan");
  } catch (e) { if (mine === turn) say(words(e)); } finally { opened++; }
}
async function paint(o: { world?: string; title?: string; at?: number[]; /** Faces pointed out, for each photo. */ marks?: Mark[][] } = {}): Promise<void> {
  const key = o.world ?? (document.querySelector("input[name=world]:checked") as HTMLInputElement).value, world = list[key]; if (!world) throw new Error("There is no world called " + key); if (!sittings.length && !clip) throw new Error("Open a photo first.");
  stop?.abort(); const mine = (stop = new AbortController()); clearInterval(timer); say(""); show("work"); $<HTMLProgressElement>("done").value = 0; $("doing").textContent = "Mixing paint";
  try { await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 50))); if (clip) sittings = await filmSittings(clip, [...(o.at ?? times)].sort((a, b) => a - b)); o.marks?.forEach((m, i) => { if (sittings[i]) sittings[i]!.marks = m; }); strip = await makeStrip(createStage, sittings, world, { title: o.title ?? $<HTMLInputElement>("title").value, signal: mine.signal, onPicture(c, i, of) { draw("now", c); $<HTMLProgressElement>("done").value = i / of; $("doing").textContent = `Picture ${Math.ceil(i / 3)} of 4`; } }); }
  catch (e) { show("plan"); if (mine.signal.aborted) return; say(words(e)); throw e; }
  $("notes").replaceChildren(...strip.notes.map((t) => { const p = document.createElement("p"); p.textContent = t; return p; })); $("missed").hidden = !strip.notes.length; $("mark").hidden = !!clip;
  show("ready"); let k = 0; draw("strip", strip.strips[0]!, 600); if (!matchMedia("(prefers-reduced-motion: reduce)").matches) timer = window.setInterval(() => { if (!document.hidden) draw("strip", strip!.strips[++k % 3]!, 600); }, 170);
}
async function save(kind: string, paper: "a4" | "letter" = "a4"): Promise<Blob> { if (!strip) throw new Error("Paint a strip first."); return kind === "png" ? stripPng(strip) : kind === "pdf" ? stripPdf(strip, paper) : (await stripFilm(strip)).file; }

$("file").addEventListener("change", (e) => { const f = e.target as HTMLInputElement; void take([...(f.files ?? [])]); f.value = ""; });
for (const t of ["dragenter", "dragover"]) addEventListener(t, (e) => { e.preventDefault(); document.body.classList.add("over"); });
addEventListener("dragleave", (e) => { if (!(e as DragEvent).relatedTarget) document.body.classList.remove("over"); });
addEventListener("drop", (e) => { e.preventDefault(); document.body.classList.remove("over"); void take([...(e.dataTransfer?.files ?? [])]); });
$("form").addEventListener("submit", (e) => { e.preventDefault(); void paint().catch(() => {}); });
$("other").addEventListener("click", () => { say(""); show("open"); }); for (const b of ["again", "mark"]) $(b).addEventListener("click", () => { clearInterval(timer); show("plan"); }); $("stop").addEventListener("click", () => stop?.abort());
for (const b of document.querySelectorAll<HTMLButtonElement>("[data-save]")) b.addEventListener("click", async () => {
  const kind = b.dataset.save!; b.disabled = true; $("saved").textContent = "Writing the file"; say("");
  try { const file = await save(kind, $<HTMLSelectElement>("paper").value as "a4" | "letter"), a = document.createElement("a"), url = URL.createObjectURL(file); a.href = url; a.download = `${name}-photobooth.${kind}`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 60000); $("saved").textContent = `Saved ${a.download}.` + (kind === "pdf" ? " Print at 100%." : ""); }
  catch (e) { say(words(e)); $("saved").textContent = ""; } finally { b.disabled = false; }
});
if (/^en-(US|CA)$/.test(navigator.language)) $<HTMLSelectElement>("paper").value = "letter";
offer();
const hook: PageHook = { contract: 1, ready: true, kind: "still", width: 16, height: 16, canvas: $<HTMLCanvasElement>("strip"), hold: false }; window.__daubwright = hook;
// For scripts/photobooth.mjs and tests.
Object.assign(window, { booth: { get opened() { return opened; }, get said() { return $("say").hidden ? "" : $("say").textContent; }, get count() { return clip ? times.length : sittings.length; }, get notes() { return strip?.notes ?? []; }, worlds: () => Object.keys(list), add(make: (s: typeof shapes) => World) { list.yours = make(shapes); offer(); }, paint, save } });
