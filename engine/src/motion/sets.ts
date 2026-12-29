import { mixer } from "./cover.ts";
import { fail } from "./errors.ts";
import { inner } from "./inner.ts";
import { place } from "./overlay.ts";
import type { Cast } from "./actor.ts";
import type { PageHook, Plane, Scene, Stage, StageCore, TextBox } from "../types.ts";

interface Set_ { readonly scene: Scene; readonly planes: Map<Plane, boolean>; build(): void }
type Parts = Pick<Stage, "scene" | "show" | "pages" | "text">;
interface Host {
  readonly cast: Cast;
  publish(hook: Pick<PageHook, "kind"> & Partial<PageHook>): unknown;
  start(kind: "pages"): void;
  kind(): string | null;
  redraw(): void;
}

/** Scenes, books and page text. `tick` moves a scene change on by one step of a world and says whether one is running. */
export function sets(core: StageCore, host: Host): Parts & { tick(): boolean } {
  const all = new Map<Scene, Set_>(), stage = core as unknown as Stage;
  let shown: Set_ | null = null, cover: ReturnType<typeof mixer> | null = null, passing: { from: Set_; to: Set_; at: number; ticks: number; done: () => void } | null = null;
  const mix = () => (cover ??= mixer(stage, "sets", "scene change"));
  const look = (set: Set_) => {
    if (shown === set) return;
    if (shown) for (const p of shown.planes.keys()) { shown.planes.set(p, p.visible); p.visible = false; }
    set.build(); shown = set;
    for (const [p, on] of set.planes) p.visible = on;
  };
  const find = (what: string, scene: Scene) => all.get(scene) ?? fail("bad-argument", what + ": that scene is not on this stage, or was disposed");
  inner(core).prepare.add((time) => {
    if (!passing) return;
    const { from, to, at, ticks } = passing;
    mix().mix({ key: from.scene.name + ">" + to.scene.name, moving: false, by: "fade", progress: at / ticks, time, leave: () => look(from), arrive: () => look(to) });
  });
  const tick = () => {
    if (!passing) return false;
    if (++passing.at >= passing.ticks) { const { to, done } = passing; passing = null; mix().clear(); look(to); done(); }
    return true;
  };

  return {
    tick,
    scene(name, build) {
      if (!name || [...all.keys()].some((s) => s.name === name)) fail("bad-argument", "scene: " + (name ? "there is already a scene named \"" + name + "\"" : "a name is required"));
      const planes = new Map<Plane, boolean>();
      let built = false;
      const scene: Scene = {
        name,
        plane(own, options) { const p = core.plane(name + "/" + own, options); planes.set(p, true); if (shown !== set) p.visible = false; return p; },
        actor: (options) => host.cast.actor(options),
        async prepare() { await new Promise((next) => setTimeout(next)); set.build(); },
        dispose() { if (shown === set) shown = null; all.delete(scene); for (const p of planes.keys()) { p.visible = false; p.live(null); p.clear(); } planes.clear(); },
      };
      const set: Set_ = { scene, planes, build() { if (!built) { built = true; build(scene); } } };
      all.set(scene, set);
      if (!shown) look(set);
      return scene;
    },
    show(scene, { fade = 0 } = {}) {
      const to = find("show", scene), from = shown;
      if (!(fade >= 0 && Number.isFinite(fade))) fail("bad-argument", "show: fade must be 0 or more seconds, got " + fade);
      if (host.kind() === "film" || host.kind() === "loop") fail("bad-argument", "show: a " + host.kind() + " chooses its scene by frame. Join scenes with scenes() and loop(show.film([...]))");
      if (passing) { const { to: last, done } = passing; passing = null; mix().clear(); look(last); done(); }
      const ticks = Math.round(fade * 60);
      if (!ticks || !from || shown === to) { look(to); if (host.kind() !== "world") host.redraw(); return Promise.resolve(); }
      to.build();
      return new Promise<void>((done) => {
        passing = { from: shown!, to, at: 0, ticks, done };
        if (host.kind() === "world") return;
        let last: number | null = null, owed = 0;
        const step = (now: number) => { if (core.disposed || !passing) return; owed += last === null ? 0 : Math.min(100, now - last) * 0.06; last = now; for (; owed >= 1; owed--) tick(); host.redraw(); if (passing) requestAnimationFrame(step); };
        if (typeof requestAnimationFrame === "function") requestAnimationFrame(step); else { while (tick()); host.redraw(); }
      });
    },
    pages(paint) {
      if (!paint.length) fail("bad-argument", "pages: needs at least one page");
      host.start("pages");
      const plane = core.plane("pages", { depth: 0 }), made: (ReturnType<typeof plane.sprite>)[] = [];
      const show = (n: number) => {
        if (!Number.isInteger(n) || n < 0 || n >= paint.length) fail("bad-argument", "pages.show: no page " + n + ". Pages are 0 to " + (paint.length - 1));
        if (!made[n]) { const layer = core.layer({ w: core.width, h: core.height, seed: "page" + n }); paint[n]!(layer); made[n] = plane.sprite(layer); }
        made.forEach((s, i) => { s.visible = i === n; });
        host.redraw();
      };
      host.publish({ kind: "pages", frames: paint.length, render: show });
      show(0);
      return { show, count: paint.length };
    },
    text(words, { x, y, w, size = 22, align = "left", button }) {
      if (typeof document === "undefined") fail("bad-argument", "text: needs a page to lay the text on");
      if (![x, y, w, size].every(Number.isFinite) || !(w > 0 && size > 0)) fail("bad-argument", "text: x, y, w and size must be numbers, w and size above 0");
      const element = document.createElement(button ? "button" : "p");
      element.textContent = words;
      Object.assign(element.style, { margin: "0", whiteSpace: "pre-wrap", textAlign: align, fontSize: (size / core.width) * 100 + "cqw", lineHeight: "1.35", pointerEvents: "auto", userSelect: "text" });
      if (button) { (element as HTMLButtonElement).type = "button"; element.style.touchAction = "manipulation"; element.addEventListener("click", button); }
      place(core, element, { x, y, w });
      const box: TextBox = { get text() { return element.textContent ?? ""; }, set text(v) { element.textContent = v; }, get visible() { return element.style.display !== "none"; }, set visible(on) { element.style.display = on ? "" : "none"; }, element, remove() { element.remove(); } };
      return box;
    },
  };
}
