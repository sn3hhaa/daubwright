import { mixer, schedule, type Opening, type Transition } from "./cover.ts";
import { fail } from "./errors.ts";
import { inner } from "./inner.ts";
import { frameCount } from "./time.ts";
import type { LoopOptions, Plane, Seed, Stage, Time } from "../types.ts";

export { order, type Opening, type Transition } from "./cover.ts";
export interface View<N extends string> {
  readonly scene: N;
  /** The scene being left, while `progress` runs from 0 to 1. */
  readonly from?: N | null;
  readonly progress?: number;
  readonly by?: Transition | Opening;
}
export interface FilmShot<N extends string> {
  readonly scene: N;
  readonly seconds: number;
  /** Set actors and camera for a moment of this shot. The camera starts at 0, 0 in every call. */
  readonly update?: (time: Time) => void;
  /** How this shot arrives over the one before. Both play during it, so it shortens the film. Default: cut. */
  readonly by?: Transition | Opening;
  readonly over?: number;
}
export interface Scenes<N extends string> {
  /** Choose what the next frame shows. Call it from `present` or `update`. */
  view(view: View<N>): void;
  /** Join shots into one film: pass the result to `stage.loop`. */
  film(shots: readonly FilmShot<N>[], options?: { fps?: number; /** The film leads back into its own start. */ repeat?: boolean }): LoopOptions & { once: true };
}

/** Several scenes on one stage. A scene is the planes it shows; planes named by no scene are always shown. */
export function scenes<N extends string>(stage: Pick<Stage, "width" | "height" | "scale" | "canvas" | "camera" | "plane" | "layer" | "render">, list: Readonly<Record<N, { readonly planes: readonly Plane[] }>>, { seed = "scenes" }: { seed?: Seed } = {}): Scenes<N> {
  const names = Object.keys(list) as N[], cover = mixer(stage, seed, "transition"), all = new Set(names.flatMap((n) => [...list[n].planes]));
  if (!names.length) fail("bad-argument", "scenes: name at least one scene");
  const known = (n: N) => { if (!list[n]) fail("bad-argument", "scenes: no scene \"" + n + "\". Scenes: " + names.join(", ")); return n; };
  const show = (n: N) => { for (const p of all) p.visible = list[n].planes.includes(p); };
  let now: View<N> & { left?: () => void; arrive?: () => void } = { scene: names[0]! };

  inner(stage).prepare.add((time: Time) => {
    const { scene, from, progress = 1, by = "wipe", left, arrive } = now;
    if (!from || progress >= 1 || by === "cut") { cover.clear(); arrive?.(); show(scene); return; }
    cover.mix({ key: from + ">" + scene, moving: left !== undefined, by, progress, time, leave: () => { left?.(); show(from); }, arrive: () => { arrive?.(); show(scene); } });
  });
  show(names[0]!);

  return {
    view(next) { known(next.scene); if (next.from) known(next.from); if (next.progress !== undefined && !Number.isFinite(next.progress)) fail("bad-argument", "scenes: progress must be a number"); now = next; },
    film(shots, { fps = 12, repeat = false } = {}) {
      for (const shot of shots) known(shot.scene);
      const plan = schedule("film", fps, shots.map((shot) => ({ shot, seconds: shot.seconds, over: shot.by && shot.by !== "cut" ? shot.over ?? 0.5 : 0 }))), seconds = plan.frames / fps;
      const enter = ({ shot, frames, start }: { shot: FilmShot<N>; frames: number; start: number }, f: number) => () => { stage.camera.x = 0; stage.camera.y = 0; stage.camera.zoom = 1; shot.update?.({ frame: f - start, seconds: (f - start) / fps, phase: (f - start) / frames }); };
      frameCount(seconds, fps);
      return { seconds, fps, once: true, repeat, joins: plan.joins, update({ frame }) {
        const { here, last, progress } = plan.at(frame);
        now = { scene: here.shot.scene, arrive: enter(here, frame), ...(last ? { from: last.shot.scene, left: enter(last, frame), by: here.shot.by ?? "cut", progress } : {}) };
      } };
    },
  };
}
