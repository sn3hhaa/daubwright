// A whole film from a cast of drawings and a story. Each drawing is painted once and kept; the story only says what is where.
import { createStage } from "../create.ts";
import { bad } from "../errors.ts";
import { compose, type Affine } from "../motion/rig.ts";
import { frameCount } from "../motion/time.ts";
import { rect } from "../shapes.ts";
import { version } from "../version.ts";
import { canvasFor, layer, pixelsFrom, type Desk, type Picture } from "./lay.ts";
import { idOf, tell, type Drawn, type Item, type Params, type Tell } from "./show.ts";
import { Print, Sketch } from "./sketch.ts";
import { paths, soaker, wetSheets, type Sheets, type SoakOptions, type Soaker } from "./soak.ts";
import type { Hex, Layer, PageHook, Pixels, Seed, Stage, Surface, XY } from "../types.ts";

export interface Drawing<H> {
  /** Size of the sheet it is painted on, in px of the film at zoom 1. */ readonly w: number; readonly h: number;
  /** The point of the sheet that goes where the story puts it, and that it turns about: between the feet, a shoulder, a neck. Default [0, 0]. */ readonly anchor?: XY;
  /** For `along`: how much of the sheet, to the right of the anchor, is stretched over the line. The rest runs on beyond its end. Default: all but as much as lies left of the anchor. */ readonly reach?: number;
  /** Paints it, on a sheet of its own that is clear where nothing is painted. `h` is what `hand` made, `params` what the story gave. */
  paint(surface: Surface, h: H, params: any): void;
  /** Paint px for each px of the film. Default: what its largest use needs, up to 2. */ readonly detail?: number;
}
export interface View { /** The point of the scene in the middle of the picture. */ readonly x?: number; readonly y?: number; readonly zoom?: number }
export interface FilmOptions<H, N extends string> {
  readonly width: number; readonly height: number; readonly seconds: number;
  /** Default 24. */ readonly fps?: number;
  /** How often a second the story's `t` steps on: figures hold each pose while the camera glides. Default 12; `fps` for no steps. */ readonly poses?: number;
  /** `hand` from engine/hand.js, or your own function of the stage. What it returns is given to every paint function. */ readonly hand?: (stage: Stage) => H;
  /** Everything that is drawn. */ readonly cast: Readonly<Record<N, Drawing<H>>>;
  /** Everything that happens: called for each frame, it puts drawings in the picture from back to front. It may depend on the time alone. */ readonly story: (tell: Tell<N>) => void;
  /** What is seen at an exact second. Default: the frame as it is. */ readonly camera?: (now: number) => View;
  /** The camera never looks past the edges of this much of the scene, from (0, 0). */ readonly world?: { readonly w: number; readonly h: number };
  /** The seconds at which the camera jumps. A pose never carries over a cut. */ readonly cuts?: readonly number[];
  /** Behind everything. Default: the paper. */ readonly back?: Hex;
  /** One sheet of paper over the whole film, so that its tooth keeps still while all else moves. 0 is none. Default 0.7. */ readonly grain?: number;
  readonly paper?: Hex; readonly seed?: Seed;
  /** Start again at the end. */ readonly repeat?: boolean;
}
export interface Film { readonly frames: number; play(): void; pause(): void; seek(frame: number): Promise<void> }

interface Need { id: string; name: string; params: Params; detail: number; /** Wet sheets, made from a finished drawing. */ soak?: { to: string; from: string; o: SoakOptions } }
interface Kept { file: string; name: string; /** Painted after the others, since it is made from one of them. */ after: boolean }
const GRAIN = "paper grain", MOST = 160e6;
const breath = () => new Promise<void>((r) => setTimeout(r));

export async function film<H = undefined, N extends string = string>(options: FilmOptions<H, N>): Promise<Film> {
  const { width: W, height: H, seconds, fps = 24, poses = 12, hand, story, camera, world, cuts = [], grain = 0.7, paper = "#f4ead8", back = paper, seed = "film", repeat = false } = options, cast = options.cast as Readonly<Record<string, Drawing<H>>>;
  for (const k of Object.keys(options)) if (!["width", "height", "seconds", "fps", "poses", "hand", "cast", "story", "camera", "world", "cuts", "back", "grain", "paper", "seed", "repeat"].includes(k)) bad('film: unknown option "' + k + '"');
  if (!(W >= 16 && H >= 16)) bad("film: width and height are required");
  if (typeof story !== "function" || !cast) bad("film: cast and story are required");
  if (!(poses > 0 && poses <= fps)) bad("film: poses must be above 0 and at most fps");
  for (const [name, d] of Object.entries(cast)) if (!(d?.w > 0 && d.h > 0) || typeof d.paint !== "function") bad('film: the drawing "' + name + '" needs w, h and paint(surface, h, params)');
  const page = globalThis as { __daubwrightCapture?: { scale?: number; rough?: boolean }; __daubwrightMarks?: number }, capture = page.__daubwrightCapture, K = capture?.scale ?? 1, rough = capture?.rough ?? (typeof location !== "undefined" && new URLSearchParams(location.search).has("rough"));
  const frames = frameCount(seconds, fps), du = Math.min(W, H) / 1000, joins = [...cuts].sort((a, b) => a - b).map((c) => Math.ceil(c * fps - 1e-6)).filter((f) => f > 0 && f < frames), base: Affine = [K, 0, 0, K, 0, 0];

  // ---- the story ----
  const needs = new Map<string, Need>();
  const lens = (now: number) => {
    const { x = W / 2, y = H / 2, zoom = 1 } = camera?.(now) ?? {}; if (![x, y, zoom].every(Number.isFinite) || !(zoom > 0)) bad("film: the camera at " + now.toFixed(2) + " s has no place: x, y and a zoom above 0 are needed");
    const hold = (v: number, size: number, all?: number) => { const half = size / 2 / zoom; return all === undefined ? v : half * 2 > all ? all / 2 : Math.min(all - half, Math.max(half, v)); }, X = hold(x, W, world?.w), Y = hold(y, H, world?.h);
    return (p: number): Affine => { const z = 1 + (zoom - 1) * p; if (!(z > 0)) bad("film: parallax " + p + " turns the picture inside out at zoom " + zoom); return [z, 0, 0, z, W / 2 - (W / 2 + (X - W / 2) * p) * z, H / 2 - (H / 2 + (Y - H / 2) * p) * z]; };
  };
  const itemsAt = (frame: number): Item[] => {
    const now = frame / fps, step = Math.floor(now * poses + 1e-6) / poses, cut = cuts.reduce((last, c) => (c <= now + 1e-9 && c > last ? c : last), 0);
    return tell<N>(story, { t: Math.max(step, cut), now, frame }, W, H, lens(now), (id, name, params) => { if (needs.has(id)) return; if (!cast[name]) bad('film: the story puts "' + name + '" at ' + now.toFixed(2) + " s, which is not in the cast. Cast: " + Object.keys(cast).join(", ")); needs.set(id, { id, name, params, detail: 0 }); });
  };
  /** The largest each drawing is seen decides how finely it is painted, so the whole story is read first. */
  const soakId = (item: Drawn) => "soak " + JSON.stringify([item.id, item.soak!.to, item.soak!.options]);
  let read = false;
  const readAll = async () => {
    if (read) return; read = true;
    const most = new Map<string, number>(), seen = (id: string, m: Affine) => { const s = Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])); if (s > (most.get(id) ?? 0)) most.set(id, s); };
    const walk = (items: readonly Item[], m: Affine) => { for (const i of items) if (i.kind === "group") walk(i.items, i.bend ? compose(m, i.m) : m); else if (i.kind === "put") { const at = compose(m, i.m); seen(i.id, at); if (i.soak) { seen(i.soak.to, at); const id = soakId(i); if (!needs.has(id)) needs.set(id, { id, name: "soak", params: {}, detail: 0, soak: { to: i.soak.to, from: i.id, o: i.soak.options } }); } } else if (i.kind === "shadows" && i.paint) seen(i.paint, i.m); };
    let last = Date.now();
    for (let f = 0; f < frames; f++) { walk(itemsAt(f), [1, 0, 0, 1, 0, 0]); if (Date.now() - last > 200) { page.__daubwrightMarks = (page.__daubwrightMarks ?? 0) + 1; await breath(); last = Date.now(); } }
    // One drawing is painted at one detail, whatever its params.
    const top = new Map<string, number>(); for (const n of needs.values()) if (!n.soak) top.set(n.name, Math.max(top.get(n.name) ?? 0, most.get(n.id) ?? 1));
    for (const n of needs.values()) if (!n.soak) { const d = cast[n.name]!, wanted = d.detail ?? Math.min(2, Math.max(0.5, Math.ceil(top.get(n.name)! * 2 - 0.1) / 2)); n.detail = Math.min(wanted * K, 8192 / Math.max(d.w, d.h)); }
    for (const n of needs.values()) if (n.soak) n.detail = Math.max(needs.get(n.soak.to)!.detail, needs.get(n.soak.from)!.detail);
    needs.set(GRAIN, { id: GRAIN, name: GRAIN, params: {}, detail: K });
  };

  // ---- the paintings ----
  const paintGrain = (s: Surface) => { const all = rect(-20, -20, W + 40, H + 40); s.wash(all, { color: ["#8d8a86", "#7c7974", "#96918a"], patches: 0, mottle: 1, variation: 1, family: 0, seed: "sheet" }); s.hatch(all, { color: "#a39d92", width: 26 * du, spacing: 30 * du, tooth: 1, pressure: 0.3, seed: "tooth" }); };
  const drawingOf = (n: Need): Drawing<H> => (n.id === GRAIN ? { w: W, h: H, paint: paintGrain } : cast[n.soak ? needs.get(n.soak.to)!.name : n.name]!);
  const stub = { width: W, height: H, scale: 1, seed: String(seed) } as unknown as Stage, sketching = hand?.(stub) as H, prints = new Map<string, string>(), pictures = new Map<string, Picture>(), sketches = new Map<string, Picture>(), files = new Map<string, string>(); let kept = new Set<string>();
  const sketch = (n: Need): Picture => {
    let p = sketches.get(n.id); if (p) return p;
    const d = drawingOf(n), k = K, c = canvasFor(d.w * k, d.h * k), s = new Sketch(seed + "/layer" + n.name, d.w, d.h, du, c); c.scale(k, k); d.paint(s, sketching, n.params); prints.set(n.id, s.print.toString());
    sketches.set(n.id, (p = framed(n, c.canvas))); return p;
  };
  const framed = (n: Need, source: Picture["source"]): Picture => { const d = drawingOf(n), anchor = d.anchor ?? [0, 0]; return { source, w: d.w, h: d.h, anchor, reach: d.reach ?? Math.max(1, d.w - 2 * anchor[0]) }; };
  /** The name kept paint goes by. It holds the marks the drawing makes, so paint is used again only while the drawing is the same. */
  const fileOf = (n: Need): string => {
    let name = files.get(n.id); if (name) return name;
    const p = new Print(); p.add([version, String(seed), paper, W, H, n.detail, drawingOf(n).w, drawingOf(n).h]);
    if (n.soak) { p.add(fileOf(needs.get(n.soak.to)!)); p.add(fileOf(needs.get(n.soak.from)!)); p.add(JSON.stringify(n.soak.o)); }
    else { if (!prints.has(n.id)) { const d = drawingOf(n), s = new Sketch(seed + "/layer" + n.name, d.w, d.h, du, null); d.paint(s, sketching, n.params); prints.set(n.id, s.print.toString()); } p.add(prints.get(n.id)!); }
    files.set(n.id, (name = n.name.replace(/[^\w-]+/g, "-") + "-" + p + ".png")); return name;
  };
  const stages = new Map<number, Promise<{ stage: Stage; h: H }>>(), studio = (detail: number) => { let s = stages.get(detail); if (!s) stages.set(detail, (s = createStage({ width: W, height: H, scale: detail / K, seed, paper }).then((stage) => ({ stage, h: hand?.(stage) as H })))); return s; };
  /** Paint one need now. */
  const paint = async (n: Need): Promise<OffscreenCanvas> => {
    const { stage, h } = await studio(n.detail), d = drawingOf(n);
    if (n.soak) {
      const { to, way } = await reachOf(n), sheets = wetSheets(stage, to, d.w, d.h, way, { seed: "soak", ...n.soak.o }), c = canvasFor(to.width, to.height * 4);
      (["late", "wet", "lip", "stain"] as const).forEach((q, i) => c.putImageData(new ImageData(sheets[q].data as Uint8ClampedArray<ArrayBuffer>, to.width, to.height), 0, to.height * i));
      return c.canvas;
    }
    const l: Layer = stage.layer({ w: d.w, h: d.h, seed: n.name });
    try { d.paint(l, h, n.params); return l.toCanvas(); } catch (error) { throw new Error('the drawing "' + n.name + '": ' + (error instanceof Error ? error.message : error)); } finally { l.dispose(); }
  };
  const waiting = new Map<string, Promise<Picture>>();
  const ensure = (id: string): Promise<Picture> => {
    const have = pictures.get(id); if (have) { pictures.delete(id); pictures.set(id, have); return Promise.resolve(have); }
    let job = waiting.get(id); if (job) return job;
    job = (async () => {
      const n = needs.get(id)!; let source: Picture["source"];
      if (kept.size && kept.has(fileOf(n))) { const r = await fetch("./paint/" + fileOf(n)); if (!r.ok) throw new Error("the kept painting " + fileOf(n) + " could not be read"); source = await createImageBitmap(await r.blob()); }
      else source = await paint(n);
      const p = framed(n, source); pictures.set(id, p); return p;
    })().finally(() => waiting.delete(id));
    waiting.set(id, job); return job;
  };
  // ---- colour that soaks through ----
  /** A picture's pixels at a detail other than its own. */
  const at = (p: Picture, detail: number): Pixels => { const w = Math.max(1, Math.round(p.w * detail)), h = Math.max(1, Math.round(p.h * detail)); if (p.source.width === w && p.source.height === h) return pixelsFrom(p); const c = canvasFor(w, h); c.imageSmoothingQuality = "high"; c.drawImage(p.source, 0, 0, w, h); return c.getImageData(0, 0, w, h); };
  const reaches = new Map<string, Promise<{ from: Pixels; to: Pixels } & ReturnType<typeof paths>>>(), reachOf = (n: Need) => { let r = reaches.get(n.id); if (!r) reaches.set(n.id, (r = Promise.all([ensure(n.soak!.from), ensure(n.soak!.to)]).then(([a, b]) => { const from = at(a, n.detail), to = at(b, n.detail); if (a.w !== b.w || a.h !== b.h) bad("film: a drawing can only soak into another of the same size"); return { from, to, ...paths([from, to], n.detail, n.soak!.o.from) }; }))); return r; };
  const soaks = new Map<string, { from: Pixels; run: Soaker }>(), readySoak = async (id: string) => {
    if (soaks.has(id)) return; const n = needs.get(id)!, { from, to, ...reach } = await reachOf(n), p = await ensure(id), all = pixelsFrom(p), size = to.width * to.height * 4, cut = (i: number): Pixels => ({ width: to.width, height: to.height, data: all.data.subarray(size * i, size * (i + 1)) as Uint8ClampedArray }), d = drawingOf(n);
    soaks.set(id, { from, run: soaker(to, { late: cut(0), wet: cut(1), lip: cut(2), stain: cut(3) } as Sheets, reach, d.w, d.h, n.detail, n.soak!.o) }); pictures.delete(id);
  };

  // ---- a frame ----
  const canvas = document.createElement("canvas"); canvas.width = Math.round(W * K); canvas.height = Math.round(H * K);
  const ctx = canvas.getContext("2d", { alpha: false, willReadFrequently: Boolean(capture) })!;
  const idsIn = (items: readonly Item[]): string[] => items.flatMap((i) => (i.kind === "group" ? idsIn(i.items) : i.kind === "put" ? [i.id, ...(i.soak ? [i.soak.to, soakId(i)] : [])] : i.kind === "shadows" && i.paint ? [i.paint] : []));
  const desk = (pick: (id: string) => Picture, flat: boolean): Desk => ({ picture: pick, soaked(item) { const { to, at: share } = item.soak!; const s = flat ? null : soaks.get(soakId(item)); if (s) return s.run.at(s.from, share); const p = pick(share < 0.5 ? item.id : to); return at(p, p.source.width / p.w); } });
  const real = layer(desk((id) => pictures.get(id)!, false), W, H, base), quick = layer(desk((id) => sketch(needs.get(id)!), true), W, H, base);
  const lay = (items: readonly Item[], draw: typeof real, sheet: Picture | null) => {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; ctx.fillStyle = back; ctx.fillRect(0, 0, canvas.width, canvas.height);
    draw(ctx, items); if (!sheet) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = Math.min(1, grain); ctx.globalCompositeOperation = "soft-light"; ctx.drawImage(sheet.source, 0, 0, canvas.width, canvas.height); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
  };
  const render = async (frame: number): Promise<void> => {
    const items = itemsAt(Math.min(frames - 1, Math.max(0, Math.floor(frame))));
    if (rough) { lay(items, quick, null); return; }
    await readAll(); const ids = new Set(idsIn(items)); if (grain > 0) ids.add(GRAIN);
    await Promise.all([...ids].filter((id) => !needs.get(id)!.soak).map(ensure)); for (const id of ids) if (needs.get(id)!.soak) await readySoak(id);
    lay(items, real, grain > 0 ? pictures.get(GRAIN)! : null);
    let held = 0; for (const p of pictures.values()) held += p.source.width * p.source.height * (p.pixels ? 2 : 1);
    for (const [id, p] of pictures) { if (held <= MOST) break; if (ids.has(id)) continue; held -= p.source.width * p.source.height * (p.pixels ? 2 : 1); if (p.source instanceof ImageBitmap) p.source.close(); pictures.delete(id); }
  };

  // ---- for the scripts, and for a page that is simply opened ----
  const studioHook = {
    /** What has to be painted for these frames, or for all of them. */
    async needs(only: readonly number[] | null): Promise<Kept[]> {
      await readAll(); const ids = only ? new Set(only.flatMap((f) => idsIn(itemsAt(f)))) : new Set(needs.keys()), out: Kept[] = []; if (grain > 0) ids.add(GRAIN); else ids.delete(GRAIN);
      let last = Date.now(); const listed = new Set<string>();
      for (const id of ids) { const n = needs.get(id)!, file = fileOf(n); if (!listed.has(file)) { listed.add(file); out.push({ file, name: n.soak ? "soak into " + needs.get(n.soak.to)!.name : n.name, after: Boolean(n.soak) }); } if (Date.now() - last > 200) { await breath(); last = Date.now(); } }
      return out;
    },
    /** One painting as PNG, in base64. */
    async paint(file: string): Promise<string> { await readAll(); const n = [...needs.values()].find((q) => fileOf(q) === file); if (!n) bad("film: no drawing goes by " + file); const c = await paint(n!), bytes = new Uint8Array(await (await c.convertToBlob({ type: "image/png" })).arrayBuffer()); let s = ""; for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768)); return btoa(s); },
    /** The files that are in the folder `paint` beside the page. */
    keep(list: readonly string[]): void { kept = new Set(list); },
  };
  document.getElementById("loading")?.remove();
  Object.assign(canvas.style, { display: "block", margin: "0 auto", maxWidth: "100vw", maxHeight: "100vh" }); document.body.append(canvas);
  const hook = { contract: 1, ready: true, kind: "film", width: canvas.width, height: canvas.height, fps, frames, joins, canvas, hold: Boolean(capture), render, film: studioHook } as PageHook;
  let shown = -1, playing = false, origin: number | null = null, busy = false, painted = rough;
  /** While paint is still missing, a page that is played shows the rough version. */
  const show = async (f: number) => { busy = true; try { if (painted) await render(f); else lay(itemsAt(f), quick, null); shown = f; } catch (error) { playing = false; window.__daubwright = { ...hook, error: String(error) }; throw error; } finally { busy = false; } };
  if (!capture) await show(0); else itemsAt(0);
  window.__daubwright = hook;
  const next = (now: number) => {
    requestAnimationFrame(next);
    if (!playing || hook.hold) { origin = null; return; } if (busy) return;
    origin ??= now - (Math.max(0, shown) / fps) * 1000; const due = Math.floor(((now - origin) / 1000) * fps + 1e-6), f = repeat ? due % frames : Math.min(due, frames - 1);
    if (f !== shown) void show(f);
  };
  if (!capture) {
    requestAnimationFrame(next); playing = true;
    if (!rough) void (async () => { try { const r = await fetch("./paint/index.json"); if (r.ok) kept = new Set((await r.json()) as string[]); } catch { /* nothing kept, or a page opened from disk */ } await readAll(); for (const n of [...needs.values()]) if (!n.soak && (n.id !== GRAIN || grain > 0)) { await ensure(n.id); await breath(); } painted = true; if (!playing || shown === frames - 1) await show(Math.max(0, shown)); })().catch((error) => { window.__daubwright = { ...hook, error: String(error) }; });
  }
  return { frames, play() { playing = true; origin = null; }, pause() { playing = false; }, async seek(f) { origin = null; await render(f); shown = f; } };
}
export { idOf };
