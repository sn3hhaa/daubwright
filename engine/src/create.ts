import { attachMotion } from "./motion/attach.ts";
import { createStageCore } from "./stage.ts";
import type { Stage, StageOptions } from "./types.ts";

export async function createStage(options: StageOptions): Promise<Stage> {
  const core = createStageCore(options);
  return Object.assign(core, attachMotion(core, options)) as unknown as Stage;
}
