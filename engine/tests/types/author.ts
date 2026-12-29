// What a page author sees: calls typed by the written contract alone. Checked with the engine, never run.
import type * as Contract from "../../../skills/daubwright/assets/engine/engine-api.d.ts";

declare const d: typeof Contract;
declare const stage: Contract.Stage;

const horse = d.quadrupedRig({ x: 0, y: 0, height: 100 });
const sheet = d.puppet(stage, { rig: horse.rig, box: { w: 9, h: 9 }, anchor: [0, 0], parts: { body: { bones: ["hips"], fill: (s) => { s.wash(d.rect(0, 0, 1, 1), { color: "#000000" }); } } }, poses: { go: d.stepPose(horse.rig, horse.walk, 0) } });
stage.actor({ sheet, clips: { go: { poses: ["go"], holds: 1 } }, plane: stage.plane("a", { depth: 1 }) });
const show = d.scenes(stage, { shore: { planes: [] } });
stage.loop(show.film([{ scene: "shore", seconds: 1, by: "bloom", over: 0.5 }]));
void d.openVideo(new Blob()).then((clip) => d.footage(stage, clip, { plane: stage.plane("v", { depth: 0 }) }).at(1));
// @ts-expect-error no scene of that name
show.film([{ scene: "hill", seconds: 1 }]);
// @ts-expect-error no joint of that name
d.solve(horse.rig, { nose: 1 });
