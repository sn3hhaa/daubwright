import type { Controls } from "./input.ts";
import type { Painted } from "./actor.ts";
import type { CorePlane, PoseSheet, StageCore, Time } from "../types.ts";

/** What motion modules share about one stage without putting it on the public object. */
export interface Inner {
  controls: Controls<string> | null;
  /** Every finished drawing of a sheet. */
  drawings: ((sheet: PoseSheet) => Painted) | null;
  /** Runs once before each new frame. */
  readonly prepare: Set<(time: Time) => void>;
  /** Runs before every drawing of the planes, with the time and the picture beneath any transition. */
  readonly passes: Set<(time: Time) => void>;
  /** Pictures still being fetched for the frame about to be drawn. */
  readonly waits: Set<Promise<void>>;
  readonly planes: Set<CorePlane>;
  /** Pictures laid over the whole stage, hidden while the planes are read back. */
  readonly curtains: Set<{ visible: boolean }>;
}
const known = new WeakMap<object, Inner>();
export function inner(stage: object): Inner {
  let found = known.get(stage);
  if (!found) known.set(stage, (found = { controls: null, drawings: null, prepare: new Set(), passes: new Set(), waits: new Set(), planes: new Set(), curtains: new Set() }));
  return found;
}
/** Draw the planes as they stand, with every whole-picture effect. */
export function draw(stage: Pick<StageCore, "render">, time: Time): void {
  for (const pass of inner(stage).passes) pass(time);
  stage.render(time);
}
