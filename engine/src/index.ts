import { attachMotion } from "./motion/attach.ts";
import { createStageCore } from "./stage.ts";
import type { Stage, StageOptions } from "./types.ts";

export async function createStage(options: StageOptions): Promise<Stage> {
  const core = createStageCore(options);
  return Object.assign(core, attachMotion(core, options)) as unknown as Stage;
}
export const version = "0.2.3";
export { DaubwrightError } from "./errors.ts";
export { mix, tint, toLab } from "./colour.ts";
export { clamp, lerp, makeRng, smoothstep } from "./math.ts";
export { arc, blob, bounds, camera, curve, drift, ellipse, face, follow, inside, limb, place, poly, rect, resample, ring, scatter, svg, union } from "./shapes.ts";
export { currents, type CurrentOptions } from "./oil.ts";
export { palettes, skins } from "./palettes.ts";
export { figure, head } from "./people.ts";
export { animal, animalBuilds, animalPoses, mixPose, paintAnimal } from "./library/animals.ts";
export type { Animal, AnimalBuild, AnimalOptions, AnimalPaint, AnimalPose } from "./library/animals.ts";
export { bird, quadruped } from "./library/creatures.ts";
export type { Bird, BirdOptions, Quadruped, QuadrupedOptions } from "./library/creatures.ts";
export { balloon, letters, lettering, paintPanel, panels, say } from "./library/comic.ts";
export type { LetteringOptions, Panel, PanelOptions, PanelPaint, SayOptions } from "./library/comic.ts";
export { paintFace, paintFigure } from "./library/portrait.ts";
export type { FacePaint, FigurePaint } from "./library/portrait.ts";
export { paintGrass, paintHouse, paintTree } from "./library/objects.ts";
export { paintCloud, paintLand, paintSky } from "./library/landscape.ts";
export type { CloudKind, CloudOptions, LandOptions, Ridge, SkyOptions } from "./library/landscape.ts";
export type { HouseOptions, TreeOptions } from "./library/objects.ts";
export * from "./motion/index.ts";
export { openVideo, type ReadOptions } from "./video/read.ts";
