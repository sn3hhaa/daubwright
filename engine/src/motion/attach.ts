import { cast } from "./actor.ts";
import { follower } from "./camera.ts";
import { fixedClock, STEP } from "./clock.ts";
import { fail } from "./errors.ts";
import { controls, listen } from "./input.ts";
import { draw, inner } from "./inner.ts";
import { sets } from "./sets.ts";
import { frameCount, timeAt, wrap } from "./time.ts";
import type { AttachMotion, LoopOptions, PageHook, Stage, Time } from "../types.ts";

/** A program that did not place its own canvas gets it on the page, fitted to the window. */
function mount(canvas: HTMLCanvasElement) {
  document.getElementById("loading")?.remove();
  Object.assign(canvas.style, { display: "block", margin: "0 auto", maxWidth: "100vw", maxHeight: "100vh" });
  document.body.append(canvas);
}

/** Adds actors, loops and worlds to a painted stage. */
export const attachMotion: AttachMotion = (core) => {
  const actors = cast(core), eye = follower(core.camera, core), shared = inner(core);
  shared.drawings = actors.drawings;
  let running: "loop" | "film" | "world" | "pages" | null = null, timer = 0;
  const addPlane = core.plane;
  core.plane = (name, options) => { const plane = addPlane(name, options); shared.planes.add(plane); return plane; };
  core.camera.follow = eye.follow;
  core.beforeRender(() => actors.show());
  /** Draws a frame, at once unless a picture for it is still on its way. */
  const paint = (time: Time): void | Promise<void> => {
    for (const prepare of shared.prepare) prepare(time);
    if (!shared.waits.size) { draw(core, time); return; }
    const due = [...shared.waits];
    shared.waits.clear();
    return Promise.all(due).then(() => { if (!core.disposed) return paint(time); });
  };
  core.onDispose(() => { if (timer) cancelAnimationFrame(timer); });
  const start = (kind: "loop" | "film" | "world" | "pages") => {
    if (core.disposed) fail("disposed", "stage." + kind + ": the stage was disposed");
    if (running) fail("bad-argument", "stage." + kind + ": this stage already runs a " + running);
    running = kind;
  };
  const publish = (hook: Omit<PageHook, "contract" | "ready" | "width" | "height" | "canvas" | "hold">): PageHook => {
    const { canvas } = core, made = { contract: 1, ready: true, width: canvas.width, height: canvas.height, canvas, hold: Boolean((globalThis as { __daubwrightCapture?: unknown }).__daubwrightCapture), ...hook } as PageHook;
    if (typeof HTMLCanvasElement !== "undefined" && canvas instanceof HTMLCanvasElement && !canvas.isConnected) mount(canvas);
    if (typeof window !== "undefined") window.__daubwright = made;
    return made;
  };
  const every = (tick: (now: number) => void) => {
    const next = (now: number) => { timer = requestAnimationFrame(next); tick(now); };
    if (typeof requestAnimationFrame === "function") timer = requestAnimationFrame(next);
  };

  const parts = sets(core, { cast: actors, publish: (hook) => publish(hook as Parameters<typeof publish>[0]), start, kind: () => running, redraw: () => { void paint({ frame: 0, seconds: 0, phase: 0 }); } });

  const { tick: _tick, ...shown } = parts;
  return {
    ...shown,
    actor: (options) => { if (core.disposed) fail("disposed", "stage.actor: the stage was disposed"); return actors.actor(options); },

    loop({ seconds, fps = 12, update, once = false, repeat = !once, joins = [] }: LoopOptions) {
      const frames = frameCount(seconds, fps);
      actors.use({ frames, fps, once });
      start(once ? "film" : "loop");
      const restore = actors.save(), home = { x: core.camera.x, y: core.camera.y, zoom: core.camera.zoom };
      let shown = -1, drawing: Promise<void> | null = null, playing = false, origin: number | null = null;
      const enter = (f: number) => { actors.at(f); update?.(timeAt(f, frames, fps)); eye.snap(); };
      const seek = (frame: number): void | Promise<void> => {
        if (!Number.isFinite(frame)) fail("bad-argument", "loop.seek: frame must be a number, got " + frame);
        const f = wrap(Math.floor(frame), frames);
        if (f !== shown) {
          if (f !== shown + 1) { actors.at(0); restore(); Object.assign(core.camera, home); shown = -1; }
          while (shown < f) enter(++shown);
        }
        else if (drawing) return drawing;   // the same frame, still waiting for its picture
        const later = paint(timeAt(f, frames, fps));
        drawing = later ? later.finally(() => { if (drawing === mine) drawing = null; }) : null;
        const mine = drawing;
        return drawing ?? undefined;
      };
      const hook = publish({ kind: once ? "film" : "loop", fps, frames, joins, render: seek });
      let busy = false;
      const live = (f: number) => { const later = seek(f); if (later) { busy = true; later.catch((error) => { playing = false; window.__daubwright = { ...hook, error: String(error) }; }).finally(() => { busy = false; }); } };
      live(0);
      every((now) => {
        if (!playing || hook.hold) { origin = null; return; }
        if (busy) return;
        origin ??= now - (shown / fps) * 1000;
        const due = Math.floor(((now - origin) / 1000) * fps + 1e-6), f = repeat ? wrap(due, frames) : Math.min(due, frames - 1);
        if (f !== shown) live(f);
      });
      return { frames, play() { playing = true; }, pause() { playing = false; }, seek(frame) { live(frame); origin = null; } };
    },

    world({ state, actions, step, present, report }) {
      start("world");
      const input = shared.controls = controls(actions), clock = fixedClock(), stage = core as unknown as Stage;
      let ticks = 0, paused = false, last: number | null = null;
      const show = () => paint({ frame: ticks, seconds: ticks * STEP, phase: 0 });
      const quiet = { held: () => false, pressed: () => false, released: () => false, get pointer() { return { ...input.state.pointer, down: false, pressed: false, dx: 0, dy: 0, dragX: 0, dragY: 0 }; } };
      const once = () => { input.tick({ x: core.camera.x, y: core.camera.y, zoom: core.camera.zoom, width: core.width, height: core.height }); step(state, parts.tick() ? quiet : input.state, STEP); actors.at(++ticks); present?.(state, stage); eye.tick(); };
      const advance = (n: number) => { if (!Number.isInteger(n) || n < 0) fail("bad-argument", "world.advance: ticks must be a whole number, got " + n); for (let i = 0; i < n; i++) once(); return show(); };
      const { canvas } = core;
      if (typeof HTMLCanvasElement !== "undefined" && canvas instanceof HTMLCanvasElement) { if (canvas.tabIndex < 0) canvas.tabIndex = 0; core.onDispose(listen(input, canvas, core)); }
      const name = (action: string) => action as keyof typeof actions & string;
      present?.(state, stage); eye.snap();
      const hook = publish({ kind: "world", press: (a) => input.press(name(a)), release: (a) => input.release(name(a)), point: (x, y, down) => input.pointer(x, y, down), advance, report: () => report?.(state) ?? null });
      show();
      every((now) => {
        const passed = last === null ? 0 : now - last;
        last = now;
        if (paused || hook.hold) { clock.reset(); return; }
        const due = clock.steps(passed);
        for (let i = 0; i < due; i++) once();
        if (due) show();
      });
      return { state, pause() { paused = true; input.releaseAll(); }, resume() { paused = false; }, advance };
    },
  };
};
