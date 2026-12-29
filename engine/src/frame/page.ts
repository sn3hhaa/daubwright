// The finger frame page. Opens from disk; the only thing it can ever fetch is the hand tracking code.
import { createStage } from "../index.ts";
import { openVideo } from "../video/read.ts";
import { readSound } from "../video/write.ts";
import { fetchPack, savedPack } from "./pack.ts";
import { loadHands } from "./hands.ts";
import { makePosts } from "./make.ts";
import { studyClip } from "./study.ts";
import { worlds } from "./worlds.ts";
import type { ShapeName } from "./film.ts";
import type { HandFinder, HandsPack } from "./hands.ts";
import type { Study } from "./study.ts";
import type { WorldName } from "./worlds.ts";

const LONGEST = 15, $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const say = (text: string, wrong = false) => { const p = $("say"); p.textContent = text; p.classList.toggle("wrong", wrong); };
const show = (id: string, on: boolean) => { $(id).hidden = !on; };

let pack: HandsPack | null = null, finder: HandFinder | null = null, clip: Blob | null = null, world: WorldName = "lantern-tide", job: AbortController | null = null, results: { name: ShapeName; url: string }[] = [], length = 0;
let studied: { clip: Blob; from: number; seconds: number; fps: number | undefined; around: string; study: Study } | null = null;

export interface Job { from?: number; seconds?: number; world?: WorldName; around?: "painted" | "filmed"; shapes?: ShapeName[]; fps?: number; sound?: boolean }
export interface Report { blobs: Map<ShapeName, Blob>; study: Study; seconds: { hands: number; paint: number } }

async function run(file: Blob, o: Job, progress: (words: string, share: number) => void, stop?: AbortSignal): Promise<Report> {
  if (!pack) throw new Error("Hand tracking is not here yet.");
  progress("Opening the clip", 0);
  const around = o.around ?? "painted", from = o.from ?? 0, seconds = Math.min(LONGEST, o.seconds ?? LONGEST), source = await openVideo(file, { from, to: from + seconds, maxSide: 1920, ...(o.fps ? { fps: o.fps } : {}) });
  try {
    const t0 = performance.now(); let study: Study;
    if (studied && studied.clip === file && studied.from === from && studied.seconds === seconds && studied.fps === o.fps && studied.around === around) study = studied.study;
    else {
      finder ??= await loadHands(pack); finder.restart();
      study = await studyClip(source, finder, (s, n, all) => progress(s === "hands" ? "Looking for your hands" : "Tracing your fingers", s === "hands" ? (0.2 * n) / all : 0.2 + (0.15 * n) / all), stop);
      studied = { clip: file, from, seconds, fps: o.fps, around, study };
    }
    const t1 = performance.now(), { notes, looks } = study;
    if (!notes.framed) throw new Error(notes.none > looks.length * 0.6 ? "No hands found in this clip. Film them larger and in better light, with both hands fully in the picture." : notes.oneHand > notes.twoHands ? "Only one hand could be followed. Keep both hands fully in the picture, with sleeves off the fingers and some light on both." : "Both hands were found, but never a closed frame. Hold thumbs and first fingers straight, with the tips touching or nearly touching.");
    const view = $<HTMLCanvasElement>("view"), g = view.getContext("2d")!, sound = o.sound === false ? null : await readSound(file);
    const blobs = await makePosts(source, study, { world: worlds[o.world ?? world], around, shapes: o.shapes ?? ["vertical", "square", "landscape"], sound, from, ...(stop ? { stop } : {}), progress: (_, n, all) => progress("Painting", 0.35 + (0.65 * n) / all), watch: (frame) => { const k = Math.min(1, 960 / Math.max(frame.width, frame.height)); if (view.width !== Math.round(frame.width * k)) { view.width = Math.round(frame.width * k); view.height = Math.round(frame.height * k); } g.drawImage(frame, 0, 0, view.width, view.height); } });
    return { blobs, study, seconds: { hands: (t1 - t0) / 1000, paint: (performance.now() - t1) / 1000 } };
  } finally { source.close(); }
}

const NAMES: Record<ShapeName, string> = { vertical: "Vertical, 1080 × 1920", square: "Square, 1080 × 1080", landscape: "Landscape, 1920 × 1080", original: "Same as the clip" };
const ready = () => { ($("make") as HTMLButtonElement).disabled = !pack || !clip || !!job || !chosen().length; };
const chosen = (): ShapeName[] => [...document.querySelectorAll<HTMLInputElement>("input[name=shape]:checked")].map((i) => i.value as ShapeName);

async function take(file: Blob): Promise<void> {
  if (job) return;
  const v = $<HTMLVideoElement>("clip"); say("");
  if (v.src) URL.revokeObjectURL(v.src);
  v.src = URL.createObjectURL(file);
  const fine = await new Promise<boolean>((r) => { v.onloadeddata = () => r(true); v.onerror = () => r(false); });
  if (!fine || !v.videoWidth) { clip = null; show("clip", false); show("empty", true); show("trim", false); ready(); say("This browser cannot read that file as video. An MP4 from a phone or an exported WebM works best.", true); return; }
  if (!Number.isFinite(v.duration)) { await new Promise((r) => { v.ondurationchange = r; v.currentTime = 1e7; }); v.currentTime = 0; }
  clip = file; length = v.duration; studied = null;
  show("empty", false); show("clip", true); show("view", false); show("done", false); show("trim", length > LONGEST);
  const from = $<HTMLInputElement>("from"); from.max = String(Math.max(0, length - LONGEST)); from.value = "0"; trim(); ready();
}
const trim = () => { const a = Number($<HTMLInputElement>("from").value); $("part").textContent = "Using " + a.toFixed(1) + " to " + Math.min(length, a + LONGEST).toFixed(1) + " s"; $<HTMLVideoElement>("clip").currentTime = a; };

async function make(): Promise<void> {
  if (!clip || job) return;
  job = new AbortController(); ready(); say(""); show("done", false); show("busy", true); show("make", false); show("clip", false); show("view", true);
  const began = performance.now(), bar = $<HTMLProgressElement>("bar");
  try {
    const r = await run(clip, { from: length > LONGEST ? Number($<HTMLInputElement>("from").value) : 0, world, around: $<HTMLInputElement>("filmed").checked ? "filmed" : "painted", shapes: chosen(), sound: $<HTMLInputElement>("sound").checked }, (words, share) => {
      bar.value = share; const left = share > 0.04 ? ((performance.now() - began) / 1000) * (1 / share - 1) : 0;
      $("now").textContent = words + (left > 5 ? ", about " + (left > 90 ? Math.round(left / 60) + " min" : Math.ceil(left / 5) * 5 + " s") + " left" : "");
    }, job.signal);
    for (const q of results) URL.revokeObjectURL(q.url);
    results = [...r.blobs].map(([name, b]) => ({ name, url: URL.createObjectURL(b) }));
    const list = $("files"); list.replaceChildren(...results.map(({ name, url }) => { const a = document.createElement("a"); a.href = url; a.download = "finger-frame-" + world + "-" + name + ".mp4"; a.textContent = "Save " + NAMES[name].toLowerCase(); a.onmouseenter = a.onfocus = () => { const v = $<HTMLVideoElement>("result"); if (v.src !== url) { v.src = url; void v.play().catch(() => {}); } }; return a; }));
    const v = $<HTMLVideoElement>("result"); v.src = results[0]!.url; void v.play().catch(() => {});
    show("view", false); show("clip", true); show("done", true); say("Finished in " + Math.round((performance.now() - began) / 1000) + " s.");
  } catch (e) {
    show("view", false); show("clip", true);
    if ((e as Error).name === "AbortError") say("Stopped."); else { console.warn(e); say((e as Error).message, true); }
  } finally { job = null; show("busy", false); show("make", true); ready(); }
}

/** Film a clip with this computer's camera. It is held in memory and goes the same way as a chosen file. */
async function film(): Promise<void> {
  const v = $<HTMLVideoElement>("camera"), button = $<HTMLButtonElement>("film"); let stream: MediaStream;
  try { stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } }, audio: false }); }
  catch (e) { say((e as Error).name === "NotAllowedError" ? "The camera was not allowed. You can allow it in the browser's address bar, or choose a file." : "No camera could be opened. Choose a file instead.", true); return; }
  try {
    v.srcObject = stream; show("camera", true); show("clip", false); show("empty", false); show("view", false); show("done", false); await v.play(); button.disabled = true; say("");
    for (let i = 3; i > 0; i--) { $("count").textContent = String(i); show("count", true); await new Promise((r) => setTimeout(r, 1000)); }
    show("count", false);
    const type = ["video/mp4;codecs=avc1.42E01E", "video/webm;codecs=vp9", "video/webm"].find((t) => MediaRecorder.isTypeSupported(t)), rec = new MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), videoBitsPerSecond: 12e6 }), parts: Blob[] = [];
    rec.ondataavailable = (e) => { parts.push(e.data); };
    const ended = new Promise((r) => { rec.onstop = r; }); rec.start(500);
    for (let s = 8; s > 0; s--) { say("Filming, " + s + " s. Bring your hands together, move the frame about, then close it."); await new Promise((r) => setTimeout(r, 1000)); }
    rec.stop(); await ended; say(""); show("camera", false); await take(new Blob(parts, { type: rec.mimeType }));
  } finally { for (const t of stream.getTracks()) t.stop(); v.srcObject = null; show("camera", false); show("count", false); button.disabled = false; if (!clip) show("empty", true); }
}

async function cards(): Promise<void> {
  const box = $("worlds");
  for (const [id, w] of Object.entries(worlds)) {
    const label = document.createElement("label"), input = document.createElement("input"), canvas = document.createElement("canvas"), name = document.createElement("b"), about = document.createElement("span");
    input.type = "radio"; input.name = "world"; input.value = id; input.checked = id === world; input.onchange = () => { world = id as WorldName; };
    canvas.width = 480; canvas.height = 264; name.textContent = w.name; about.textContent = w.about; label.append(input, canvas, name, about); box.append(label);
  }
  for (const [i, w] of Object.values(worlds).entries()) {
    await new Promise((r) => setTimeout(r, 0));
    const stage = await createStage({ width: 960, height: 528, seed: "card" + i, paper: "#f7efe2" });
    const at = { x: 480, y: 264, u: 500, wide: 1.05, tall: 0.6 }; w.set(stage, at); w.cast(stage, at, 1.6); stage.render();
    box.querySelectorAll("canvas")[i]!.getContext("2d")!.drawImage(stage.canvas as HTMLCanvasElement, 0, 0, 480, 264); stage.dispose();
  }
}

async function start(): Promise<void> {
  const file = $<HTMLInputElement>("file"), drop = $("drop");
  file.onchange = () => { const f = file.files?.[0]; if (f) void take(f); file.value = ""; };
  for (const e of ["dragover", "dragleave", "drop"]) document.addEventListener(e, (ev) => { ev.preventDefault(); drop.classList.toggle("over", e === "dragover"); });
  document.addEventListener("drop", (e) => { const f = (e as DragEvent).dataTransfer?.files[0]; if (f) void take(f); });
  $("from").oninput = trim; $("make").onclick = () => void make(); $("stop").onclick = () => job?.abort(); $("film").onclick = () => void film();
  document.querySelectorAll<HTMLInputElement>("input[name=shape]").forEach((i) => { i.onchange = ready; });
  $("get").onclick = async () => { const b = $<HTMLButtonElement>("get"); b.disabled = true; try { pack = await fetchPack((s) => { b.textContent = "Getting it, " + Math.round(s * 100) + "%"; }); show("need", false); say(""); ready(); } catch (e) { say((e as Error).message, true); b.textContent = "Try again"; b.disabled = false; } };
  if (typeof VideoEncoder === "undefined") say("This browser cannot write MP4 video. Open this page in Chrome or Edge.", true);
  pack = await savedPack(); show("need", !pack); ready();
  const hook = { contract: 1, ready: false, kind: "still", width: 960, height: 528, canvas: $("view"), hold: false };
  Object.assign(globalThis, { __daubwright: hook, __fingerFrame: { run: (o: Job, tell: (w: string, s: number) => void) => { const f = clip; if (!f) throw new Error("no clip"); return run(f, o, tell); }, hasClip: () => !!clip, hasHands: () => !!pack } });
  await cards(); hook.ready = true;
}
void start();
