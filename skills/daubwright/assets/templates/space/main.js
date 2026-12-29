// Walk with the arrows or W A S D, press Space to open the mist, tap the ground to go there, drag to look round.
import { clamp, createStage } from "./engine/index.js";
import { poseAt } from "./engine/space.js";
import { buildPlace } from "./place.js";

const stage = await createStage({ width: 1280, height: 720, seed: "my-place" }), { space, walker, flag, start } = await buildPlace(stage, { quality: "auto" });

document.getElementById("loading")?.remove();
Object.assign(document.body.style, { margin: "0", background: "#efe5d0" }); Object.assign(stage.canvas.style, { display: "block", margin: "0 auto", width: "min(100vw, 177.78vh)" });
document.body.append(stage.canvas);

const WALK = { poses: ["left", "stand", "right", "stand"], holds: 8, repeat: true };
stage.world({
  state: { ...start, heading: 0.6, look: 0.2, speed: 0, steps: 0, ticks: 0, goal: null, grab: null },
  actions: { forward: ["KeyW", "ArrowUp"], back: ["KeyS", "ArrowDown"], left: ["KeyA", "ArrowLeft"], right: ["KeyD", "ArrowRight"], open: ["Space"] },
  step(s, input, dt) {
    const p = input.pointer;
    if (p.pressed) s.grab = { x: p.x, y: p.y, look: s.look, moved: false };
    if (s.grab) {
      if (Math.hypot(p.x - s.grab.x, p.y - s.grab.y) > 12) s.grab.moved = true;
      if (s.grab.moved) s.look = s.grab.look - (p.x - s.grab.x) * 0.004;
      if (!p.down) { if (!s.grab.moved) s.goal = space.pick(s.grab.x, s.grab.y); s.grab = null; }
    }
    const side = input.held("right") - input.held("left"), ahead = input.held("forward") - input.held("back");
    let want = null;
    if (side || ahead) { s.goal = null; want = s.look + Math.atan2(side, ahead); }
    else if (s.goal && Math.hypot(s.goal[0] - s.x, s.goal[2] - s.z) > 0.4) want = Math.atan2(s.goal[0] - s.x, s.z - s.goal[2]);
    else s.goal = null;
    if (want !== null) s.heading += Math.atan2(Math.sin(want - s.heading), Math.cos(want - s.heading)) * 0.15;
    s.speed += ((want === null ? 0 : 3.4) - s.speed) * 0.12;
    Object.assign(s, space.walk(s, Math.sin(s.heading) * s.speed * dt, -Math.cos(s.heading) * s.speed * dt));
    s.steps = s.speed > 0.4 ? s.steps + 1 : 0;
    // The slab rides the mist: change space.frame and everything standing on it goes too.
    const t = ++s.ticks * dt;
    Object.assign(space.frame, { y: Math.sin(t * 0.5) * 0.6, roll: Math.sin(t * 0.37) * 0.02, pitch: Math.sin(t * 0.29) * 0.015 });
    flag.yaw = Math.sin(t * 1.3) * 0.35;
    space.trace.step(dt);
    space.trace.stamp("press", s.x, s.z, { radius: 1.3 }); space.trace.stamp("bloom", s.x, s.z, { radius: 3 }); space.trace.stamp("clear", s.x, s.z, { radius: input.pressed("open") ? 12 : 5 });
    space.camera.follow([s.x, space.land.at(s.x, s.z), s.z], { distance: 7, height: 2.5, yaw: s.look, lift: 1.2, ease: 0.1 });
  },
  present(s) { Object.assign(walker, { x: s.x, z: s.z, heading: s.heading, pose: s.steps ? poseAt(WALK, s.steps) : "stand" }); },
  report: (s) => ({ x: Math.round(s.x * 100) / 100, z: Math.round(s.z * 100) / 100, look: Math.round(s.look * 100) / 100, opened: Math.round(clamp(space.trace.value("clear", s.x, s.z)) * 100) / 100 }),
});
