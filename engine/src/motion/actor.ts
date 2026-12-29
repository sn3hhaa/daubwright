import { leaving, only, thinned, wear, type LineMark } from "./bare.ts";
import { boilAt, boilPlan, redraw } from "./boil.ts";
import { assertCloses, clipLength, poseAt } from "./clip.ts";
import { cutter } from "./cut.ts";
import { fail } from "./errors.ts";
import { readPixels } from "./puppet.ts";
import { clamp } from "./time.ts";
import type { Pixels } from "./warp.ts";
import type { Actor, ActorOptions, Layer, PoseSheet, Shape, Shapes, StageCore, Surface } from "../types.ts";

/** Each pose once per redraw of its lines and, when paint can leave, its paint alone from least to most. */
export type Painted = Readonly<Record<string, { readonly lines: readonly Layer[]; readonly paint: readonly Layer[] }>>;
/** Sheets whose drawings are already finished, such as a character loaded from a file. */
export const finished = new WeakMap<PoseSheet, Readonly<Record<string, { readonly lines: readonly Pixels[]; readonly paint: readonly Pixels[] }>>>();
interface Snapshot { x: number; y: number; rotation: number; scaleX: number; scaleY: number; visible: boolean; opacity: number; paint: number; within: Shapes | null; clip: string; since: number }

/** once: a film that ends, so nothing has to divide its length. */
export interface Run { readonly frames: number; readonly fps: number; readonly once?: boolean }
export interface Cast {
  actor(options: ActorOptions): Actor;
  /** Set where clips count from, and how the boil runs. */
  use(run: Run | null): void;
  at(tick: number): void;
  /** Every drawing of a sheet, painted now if it was not yet. */
  drawings(sheet: PoseSheet): Painted;
  show(): void;
  save(): () => void;
}

/** A surface that draws lines a little differently each time and everything else exactly the same. */
function shaky(layer: Surface, variant: number, amount: number, marks = { count: 0 }): Surface {
  if (!variant) return layer;
  const line = (shapes: Shapes): Shapes => { const mark = marks.count++; return Array.isArray(shapes) ? shapes.map((s, i) => redraw(s, variant, { amount, seed: mark + "/" + i })) : redraw(shapes as Shape, variant, { amount, seed: mark + "/0" }); };
  const surface: Surface = new Proxy(layer, { get(target, key) {
    if (key === "contour" || key === "stroke") return (shapes: Shapes, options: never) => { target[key](line(shapes), options); return surface; };
    if (key === "view") return (options: never) => shaky(target.view(options), variant, amount, marks);
    const value = Reflect.get(target, key) as unknown;
    return typeof value === "function" ? (...args: unknown[]) => { const back = value.apply(target, args); return back === target ? surface : back; } : value;
  } });
  return surface;
}

export function cast(core: StageCore): Cast {
  const actors = new Set<{ snapshot(): Snapshot; restore(s: Snapshot): void; show(): void; check(frames: number): void }>(), sheets = new WeakMap<PoseSheet, Painted>();
  const calm = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null, amount = Math.min(core.width, core.height) * 0.0013;
  let now = 0, run: Run | null = null, painted = 0, order = 0;

  const paint = (sheet: PoseSheet): Painted => {
    const done = sheets.get(sheet);
    if (done) return done;
    const boil = sheet.boil ?? 1, seed = "sheet" + painted++;
    if (!Number.isInteger(boil) || boil < 1) fail("bad-argument", "actor: boil must be a whole number of at least 1, got " + boil);
    if (!Object.keys(sheet.poses).length) fail("bad-argument", "actor: the sheet has no poses");
    const ready = finished.get(sheet);
    if (ready) {
      const lay = (pixels: readonly Pixels[]) => pixels.map((p) => core.layer({ w: sheet.box.w, h: sheet.box.h, seed }).paste(p)), kept = Object.fromEntries(Object.entries(ready).map(([name, d]) => [name, { lines: lay(d.lines), paint: lay(d.paint) }]));
      sheets.set(sheet, kept);
      return kept;
    }
    const steps = sheet.bare ?? 0, worn = wear.get(sheet), line = (kind: string) => (worn?.lines ?? ["contour", "stroke"]).includes(kind as LineMark), { w, h } = sheet.box;
    if (!Number.isInteger(steps) || steps < 0) fail("bad-argument", "actor: bare must be a whole number of steps, got " + steps);
    const whole = steps && !worn ? leaving(Math.round(w * core.scale), Math.round(h * core.scale), core.scale, seed) : null;
    const made = Object.fromEntries(Object.entries(sheet.poses).map(([name, painter]) => {
      const lines = Array.from({ length: boil }, (_, variant) => { const layer = core.layer({ w, h, seed }); painter(steps ? only(shaky(layer, variant, amount), line) : shaky(layer, variant, amount)); return layer; });
      if (!steps) return [name, { lines, paint: [] }];
      const full = core.layer({ w, h, seed });
      painter(only(full, (kind) => !line(kind)));
      const pixels = readPixels(full), order = worn?.order(name) ?? whole!;
      return [name, { lines, paint: [...Array.from({ length: steps - 1 }, (_, i) => core.layer({ w, h, seed: seed + "/bare" }).paste(thinned(pixels, order, (i + 1) / steps))), full] }];
    }));
    sheets.set(sheet, made);
    return made;
  };

  return {
    actor({ sheet, clips, plane, at = [0, 0] }) {
      const names = Object.keys(clips);
      if (!names.length) fail("bad-argument", "actor: needs at least one clip");
      for (const name of names) { clipLength(clips[name]!, name); for (const pose of clips[name]!.poses) if (!(pose in sheet.poses)) fail("bad-argument", "actor: clip \"" + name + "\" names an unknown pose \"" + pose + "\". Poses: " + Object.keys(sheet.poses).join(", ")); }
      const layers = paint(sheet), states = sheet.boil ?? 1, slot = order++;
      const first = layers[clips[names[0]!]!.poses[0]!]!, under = first.paint.length ? plane.sprite(first.paint[0]!, { anchor: sheet.anchor }) : null, sprite = plane.sprite(first.lines[0]!, { x: at[0], y: at[1], anchor: sheet.anchor });
      let cuts: [ReturnType<typeof cutter>, ReturnType<typeof cutter>] | null = null, hidden: Layer | null = null, clip = names[0]!, since = now, plan: { of: typeof run; list: number[] } | null = null;
      const variant = () => {
        if (states < 2 || calm?.matches) return 0;
        if (!run) return boilAt(now, { states, offset: slot * 5 });
        if (plan?.of !== run) plan = { of: run, list: boilPlan(run.frames, { states, fps: run.fps, offset: slot }) };
        return plan!.list[now]!;
      };
      const self: Actor = {
        x: at[0], y: at[1], rotation: 0, scaleX: 1, scaleY: 1, visible: true, opacity: 1, paint: 1, within: null,
        get clip() { return clip; },
        play(name, { restart = false } = {}) {
          if (!clips[name]) fail("bad-argument", "actor: no clip \"" + name + "\". Clips: " + names.join(", "));
          if (run && !run.once) assertCloses(name, clips[name], run.frames);
          if (name !== clip || restart) { clip = name; since = now; }
          return self;
        },
        remove() { sprite.remove(); under?.remove(); actors.delete(entry); },
      };
      const entry = {
        snapshot: (): Snapshot => ({ x: self.x, y: self.y, rotation: self.rotation, scaleX: self.scaleX, scaleY: self.scaleY, visible: self.visible, opacity: self.opacity, paint: self.paint, within: self.within, clip, since: 0 }),
        restore(s: Snapshot) { ({ clip, since } = s); const { clip: _c, since: _s, ...fields } = s; Object.assign(self, fields); },
        check: (frames: number) => assertCloses(clip, clips[clip]!, frames),
        show() {
          const still = !self.rotation && Math.abs(self.scaleX) === 1 && Math.abs(self.scaleY) === 1, snap = (v: number) => (still ? Math.round(v * core.scale) / core.scale : v);
          if (!Number.isFinite(self.paint)) fail("bad-argument", "actor: paint must be a number from 0 to 1, got " + self.paint);
          const pose = layers[poseAt(clips[clip]!, now - since)]!, amount = clamp(self.paint), level = amount >= 1 ? pose.paint.length : Math.min(pose.paint.length - 1, Math.round(amount * pose.paint.length));
          if (!under && amount < 1) fail("bad-argument", "actor: this sheet keeps its paint. Give the sheet bare steps, such as puppet(stage, { bare: 8 })");
          Object.assign(sprite, { layer: pose.lines[variant()]!, x: snap(self.x), y: snap(self.y), rotation: self.rotation, scaleX: self.scaleX, scaleY: self.scaleY, visible: self.visible, opacity: self.opacity });
          if (self.within) { const cut = cuts ??= [cutter(core), cutter(core)]; sprite.layer = cut[0](sprite.layer, sprite, self.within); if (under?.layer && level) { const { x, y, rotation, scaleX, scaleY, anchor } = sprite; hidden = cut[1](pose.paint[level - 1]!, { x, y, rotation, scaleX, scaleY, anchor }, self.within); } } else hidden = null;
          if (under) { const { x, y, rotation, scaleX, scaleY, opacity } = sprite; Object.assign(under, { x, y, rotation, scaleX, scaleY, opacity, visible: self.visible && level > 0, layer: hidden ?? pose.paint[Math.max(0, level - 1)]! }); }
        },
      };
      actors.add(entry); entry.show();
      return self;
    },
    use(next) { run = next; if (next && !next.once) for (const a of actors) a.check(next.frames); },
    at(tick) { now = tick; },
    drawings: paint,
    show() { for (const a of actors) a.show(); },
    save() { const kept = [...actors].map((a) => [a, a.snapshot()] as const); return () => { for (const [a, s] of kept) a.restore(s); }; },
  };
}
