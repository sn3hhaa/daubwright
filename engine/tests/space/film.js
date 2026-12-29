// The starter's place shot by a scripted camera: from the world outside as the slab climbs out of the mist, then from the ground.
import { cameraPath, poseAt, replay } from "../../src/space/index.ts";
import { createStage } from "../../src/index.ts";
import { buildPlace } from "../../../skills/daubwright/assets/templates/space/place.js";
const q = new URLSearchParams(location.search), tall = document.title === "tall", stage = await createStage({ seed: "my-place", width: +(q.get("w") ?? (tall ? 720 : 1280)), height: +(q.get("h") ?? (tall ? 1280 : 720)) });
const { space, sea, walker, flag } = await buildPlace(stage), fps = 24, seconds = 8;
document.body.append(stage.canvas);
const film = cameraPath([
  { at: 0, eye: [-20, 7, 60], target: [2, 0, 0] }, { at: 2, eye: [-14, 6, 54], target: [2, 1, 0] }, { at: 4, eye: [-6, 7, 47], target: [2, 2, 0] },
  { at: 4.2, eye: [-9, 3.4, 11], target: [-3, 2.4, 3], cut: true }, { at: 6, eye: [-3, 3.6, 10], target: [1, 2.6, 1.5] }, { at: 8, eye: [3, 4.4, 9], target: [6, 3.2, -3] },
]);
const run = replay({
  reset() { space.trace.reset(); Object.assign(walker, { x: -8, z: 3.4, heading: Math.PI / 2 - 0.08 }); },
  step(dt, tick) {
    const t = tick * dt, rise = Math.min(1, t / 4);
    Object.assign(space.frame, { y: -9 + 10 * rise * rise * (3 - 2 * rise), roll: Math.sin(t * 0.8) * 0.03, pitch: 0.06 * Math.sin(t * 0.6) }); flag.yaw = Math.sin(t * 2) * 0.4;
    space.camera.on = t >= 4.2 - 1e-6 ? space : sea;
    walker.x += 2.4 * dt; walker.z -= 0.2 * dt; walker.pose = poseAt({ poses: ["left", "stand", "right", "stand"], holds: 8, repeat: true }, tick);
    space.trace.step(dt); for (const [c, r] of [["press", 1.4], ["clear", 5], ["bloom", 3]]) space.trace.stamp(c, walker.x, walker.z, { radius: r });
  },
});
stage.loop({ seconds, fps, once: true, update: ({ seconds: t }) => { run(t); film(space.camera, t); } });
Object.assign(window, { stage, space, sea, ready: true });
