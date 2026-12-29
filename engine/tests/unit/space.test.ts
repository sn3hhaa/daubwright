import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Frame, multiply } from "../../src/space/frame.ts";
import { cameraPath, replay, SpaceCamera } from "../../src/space/camera.ts";
import { Terrain } from "../../src/space/ground.ts";
import { basis, project, viewProjection, type Vec3 } from "../../src/space/math.ts";
import { Place } from "../../src/space/place.ts";
import { Trace } from "../../src/space/trace.ts";

const close = (a: number, b: number, e = 1e-4) => assert.ok(Math.abs(a - b) < e, a + " is not near " + b);

test("the view puts what the camera looks at in the middle, right to the right and up at the top", () => {
  const camera = new SpaceCamera(new Place("test", null)).place([3, 2, 5], [-4, 1, -6]), m = viewProjection(camera.eye, camera.yaw, camera.pitch, 0, 0.8, 1.5, 0.1, 100), { right, up } = basis(camera.yaw, camera.pitch);
  const [x, y, w] = project(m, [-4, 1, -6]);
  close(x, 0); close(y, 0); close(w, Math.hypot(7, 1, 11), 1e-3);
  assert.ok(project(m, [-4 + right[0], 1 + right[1], -6 + right[2]])[0] > 0); assert.ok(project(m, [-4 + up[0], 1 + up[1], -6 + up[2]])[1] > 0);
});
test("a ray meets the ground where the ground is", () => {
  const land = new Terrain([40, 40], (x, z) => Math.sin(x * 0.4) + z * 0.05, 0.5), hit = land.hit([0, 8, 12], [0.1, -0.6, -0.79], 100)!;
  close(hit[1], land.at(hit[0], hit[2])); assert.equal(land.hit([0, 8, 0], [0, 1, 0], 100), null);
  assert.throws(() => new Terrain([10, 10], () => NaN, 1), { code: "bad-argument" });
});
test("a trace keeps the highest value, fades by its own rate and never leaves 0 to 1", () => {
  const t = new Trace(50, 50);
  t.stamp("clear", 0, 0, { radius: 4 }); t.stamp("clear", 0, 0, { radius: 4, amount: 0.3 }); t.stamp("bloom", 0, 0, { radius: 4 });
  close(t.value("clear", 0, 0), 1); assert.equal(t.value("clear", 10, 0), 0);
  for (let i = 0; i < 60; i++) t.step(1 / 60);
  close(t.value("clear", 0, 0), 0.94, 1e-3); close(t.value("bloom", 0, 0), 1);
  for (let i = 0; i < 40; i++) t.step(1);
  assert.equal(t.value("clear", 0, 0), 0);
  assert.throws(() => t.stamp("fog" as "clear", 0, 0), { code: "bad-argument" });
});
test("a camera path passes through its keys, moves without jumps and jumps only at a cut", () => {
  const eye = (x: number): Vec3 => [x, 2, 0], keys = [{ at: 0, eye: eye(0), target: eye(9) }, { at: 1, eye: eye(3), target: eye(12) }, { at: 2, eye: eye(4), target: eye(13) }, { at: 2.5, eye: eye(40), target: eye(50), cut: true }], path = cameraPath(keys), c = new SpaceCamera(new Place("test", null));
  for (const k of keys) { path(c, k.at); close(c.x, k.eye[0]); }
  let last = 0;
  for (let s = 0; s < 2.49; s += 0.01) { path(c, s); assert.ok(Math.abs(c.x - last) < 0.06, "jump at " + s); last = c.x; }
  path(c, 2.499); close(c.x, 4); path(c, 99); close(c.x, 40);
  assert.throws(() => cameraPath([keys[1], keys[0]]), { code: "bad-argument" });
});
test("replay reaches the same state forwards, backwards and in jumps", () => {
  let v = 0;
  const go = replay({ fps: 30, reset: () => { v = 1; }, step: (dt, tick) => { v = v * 1.01 + dt * tick; } }), at = (s: number) => { go(s); return v; };
  const a = at(1); at(2); assert.equal(at(1), a); at(0.2); assert.equal(at(1), a);
});
test("flat pieces carry no 3D code", () => {
  const flat = readFileSync(new URL("../../../skills/daubwright/assets/engine/index.js", import.meta.url), "utf8"), space = readFileSync(new URL("../../../skills/daubwright/assets/engine/space.js", import.meta.url), "utf8");
  assert.ok(space.includes("createSpace")); assert.ok(!flat.includes("createSpace") && !flat.includes("uHeight"));
});
test("a frame goes to the world and back, nose up and leaning right", () => {
  const f = Object.assign(new Frame(), { x: 4, y: -2, z: 7, yaw: 0.7, pitch: 0.3, roll: -0.2 }), p = [3, 1, -5];
  f.toLocal(f.toWorld(p)).forEach((v, i) => close(v, p[i]!));
  multiply(f.matrix(true), f.matrix()).forEach((v, i) => close(v, i % 5 ? 0 : 1));
  assert.ok(Object.assign(new Frame(), { pitch: 0.2 }).toWorld([0, 0, -1])[1] > 0); assert.ok(Object.assign(new Frame(), { roll: 0.2 }).toWorld([1, 0, 0])[1] < 0); assert.ok(Object.assign(new Frame(), { yaw: 0.2 }).toWorld([0, 0, -1])[0] > 0);
});
test("a place goes with the place it is on, and boarding keeps the eye and the view where they were", () => {
  const top = new Place("top", null), under = new Place("under", top), eye: Vec3 = [3, 4, 9];
  Object.assign(top.frame, { x: 5, y: 2, yaw: 0.4 }); Object.assign(under.frame, { y: -1, roll: Math.PI });
  under.frame.toWorld([0, 1, 0]).forEach((v, i) => close(v, top.frame.toWorld([0, -2, 0])[i]!));
  const c = new SpaceCamera(top).place(eye, [0, 0, 0]), seen = (p: Place) => { const b = basis(c.yaw, c.pitch, c.roll); return [p.frame.toWorld(c.eye), p.frame.turnToWorld(b.forward), p.frame.turnToWorld(b.up)].flat(); }, before = seen(top);
  c.board(under); seen(under).forEach((v, i) => close(v, before[i]!));
});
test("walking over an edge turns the view upright on the other side without passing through the ground", () => {
  const top = new Place("top", null), under = new Place("under", top), c = new SpaceCamera(top), half = 8;
  Object.assign(under.frame, { y: -0.6, roll: Math.PI });
  // Heading out over the rim at +x, then in along the underside: +x turns into -x there, so inwards is +x again.
  for (let i = 0; i < 200; i++) c.follow([half, 0, 0], { yaw: Math.PI / 2, ease: 0.1 });
  c.board(under);
  let last = c.eye, jump = 0;
  for (let i = 0; i < 240; i++) {
    c.follow([-half, 0, 0], { yaw: Math.PI / 2, ease: 0.08 });
    const [x, y, z] = under.frame.toWorld(c.eye);
    assert.ok(!(Math.hypot(x, z) < half - 0.2 && y < 0 && y > -0.6), "inside the ground at step " + i + ": " + [x, y, z]);
    jump = Math.max(jump, Math.hypot(c.x - last[0], c.y - last[1], c.z - last[2])); last = c.eye;
  }
  assert.ok(jump < 1.6, "jump of " + jump); close(c.roll, 0); assert.ok(c.y > 1.5 && c.x < -half - 3, String(c.eye));
});
test("a parallel view keeps sizes the same at any distance", () => {
  const c = new SpaceCamera(new Place("test", null)).isometric([0, 0, 0], { span: 10 }), m = viewProjection(c.eye, c.yaw, c.pitch, 0, c.fov, 1.5, 0.1, 900, c.flat), at = (x: number, z: number) => project(m, [x, 0, z]), wide = (x: number, z: number) => at(x + 1, z)[0] - at(x, z)[0];
  close(at(0, 0)[0], 0); close(at(0, 0)[1], 0); close(wide(0, 0), wide(-20, -30), 1e-5); assert.ok(at(1, 0)[0] > 0 && at(0, -1)[0] < 0);
});
test("raised ground comes up under a touch, stops at its limit and sinks back exactly", () => {
  const land = new Terrain([20, 20], (x) => x * 0.1, 0.5), before = land.at(2, 2);
  for (let i = 0; i < 50; i++) land.raise(2, 2, { radius: 3, amount: 0.2, limit: 1.5 });
  close(land.at(2, 2) - before, 1.5, 1e-3); close(land.at(8, 2), 0.8);
  for (let i = 0; i < 60 * 30; i++) land.relax(1 / 60, 0.5);
  assert.equal(land.at(2, 2), before);
});
test("a pointer from below passes through the ground and may land on another side", () => {
  const land = new Terrain([10, 10], () => 0, 1);
  assert.equal(land.hit([0, -5, 8], [0, 0.1, -1], 100), null); assert.equal(land.hit([0, -5, 0], [0, 1, 0], 100), null); assert.ok(land.hit([0, 5, 0], [0, -1, 0], 100));
});
