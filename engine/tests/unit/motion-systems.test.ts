import assert from "node:assert/strict";
import { test } from "node:test";
import { assertCloses, bend, birdRig, boilAt, boilPlan, controls, cycle, cyclePoses, drag, ease, fixedClock, follower, footPath, frameCount, groundPerCycle, meet, noDrag, noRub, overlap, personRig, poseAt, quadrupedRig, reach, redraw, repeats, rub, skeleton, skin, slide, solve, stepPose, sweep, timeline, travel, wander, warp, wave, wrapText, type Drag, type Rub, type Solid } from "../../src/motion/index.ts";
import { order } from "../../src/motion/cover.ts";
import type { Collider, Shape } from "../../src/types.ts";

const near = (a: number, b: number, slack = 1e-6) => assert.ok(Math.abs(a - b) <= slack, a + " is not near " + b);
const bad = (message: RegExp) => (e: unknown) => { assert.equal((e as { code: string }).code, "bad-argument"); assert.equal((e as Error).name, "DaubwrightError"); assert.match((e as Error).message, message); return true; };

test("timeline eases, holds words, blends lists and crosses marks once", () => {
  const t = timeline({ seconds: 4, tracks: { x: [[0, 0], [1, 10], [3, 30, ease.in]], face: [[0, "calm"], [2, "glad"]], at: [[0, [0, 0]], [2, [10, 20]]] }, marks: { land: 1, end: 4 } });
  assert.deepEqual(t.at(0.5), { x: 5, face: "calm", at: [2.5, 5] });
  near(t.at(2).x, 15); assert.equal(t.at(1.999).face, "calm"); assert.equal(t.at(2).face, "glad"); near(t.at(99).x, 30);
  assert.deepEqual(t.marks(0.5, 1), ["land"]); assert.deepEqual(t.marks(1, 1.5), []); assert.deepEqual(t.marks(3, 4), ["end"]);
  assert.throws(() => timeline({ seconds: 1, tracks: { x: [[0, 0], [0, 1]] } }), bad(/forward in time/));
  assert.throws(() => timeline({ seconds: 1, tracks: { x: [[0, 0], [2, 1]] } }), bad(/outside 0 to 1/));
  assert.throws(() => timeline({ seconds: 1, tracks: { x: [[0, NaN]] } }), bad(/finite/));
});

test("a looping timeline ends where it starts, with no jump at the join", () => {
  const t = timeline({ seconds: 2, loop: true, tracks: { x: [[0.5, 10], [1, 40]] }, marks: { a: 0.1, b: 1.9 } });
  near(t.at(0).x, t.at(2).x); near(t.at(1.75).x, 25); assert.ok(Math.abs(t.at(1.9999).x - t.at(0).x) < 0.01);
  assert.deepEqual(t.marks(1.8, 0.2), ["b", "a"]);
  assert.throws(() => timeline({ seconds: 1, loop: true, tracks: { x: [[0, 1], [1, 1]] } }), bad(/at its end/));
});

test("loop helpers close and refuse part turns", () => {
  const w = wander("smoke");
  for (const f of [(p: number) => wave(p, 3, 0.2), (p: number) => w(p), (p: number) => w(p, 0.3)]) { near(f(0), f(1), 1e-9); assert.ok(Math.abs(f(0.999) - f(0)) < 0.05); }
  assert.equal(wander("smoke")(0.37), w(0.37)); assert.notEqual(wander("wind")(0.37), w(0.37));
  for (let i = 0; i < 100; i++) assert.ok(Math.abs(w(i / 100)) <= 1);
  assert.throws(() => wave(0.5, 1.5), bad(/will not close/));
  assert.deepEqual(travel(0.95, { from: 0, to: 100, offset: 0.1, fade: 0.1 }).at.toFixed(3), "5.000");
  for (const shift of [0, -30, 45, 1000]) { const xs = repeats(shift, 100, 250); assert.ok(xs[0]! <= 0 && xs.at(-1)! + 100 >= 250); }
  assert.equal(frameCount(4, 12), 48); assert.throws(() => frameCount(1.03, 12), bad(/whole number/)); assert.throws(() => frameCount(0, 12), bad(/at least 2/));
});

test("boil holds evenly and never repeats a line across the join", () => {
  for (const frames of [12, 24, 36, 40, 44, 48, 50, 60, 7]) for (const offset of [0, 1, 5]) {
    const plan = boilPlan(frames, { offset }); assert.equal(plan.length, frames);
    const runs: number[] = []; for (let i = 0; i < frames; i++) if (plan[i] !== plan[(i + frames - 1) % frames]) runs.push(i);
    if (frames % 3 === 0 || frames % 4 === 0) { const gaps = runs.map((r, i) => (runs[(i + 1) % runs.length]! - r + frames) % frames); assert.equal(new Set(gaps).size, 1, frames + ": uneven holds " + gaps); }
  }
  assert.deepEqual(boilPlan(4, { states: 1 }), [0, 0, 0, 0]);
  assert.deepEqual([0, 14, 15, 30, 45].map((t) => boilAt(t)), [0, 0, 1, 2, 0]);
});

test("a redrawn line stays within its amount and does not mutate the original", () => {
  const ring: Shape = { closed: true, pts: Array.from({ length: 80 }, (_, i) => [Math.cos(i / 80 * 6.2832) * 100, Math.sin(i / 80 * 6.2832) * 100] as const) }, copy = structuredClone(ring);
  const a = redraw(ring, 1, { amount: 1.5 }), b = redraw(ring, 2, { amount: 1.5 }), move = (s: Shape) => s.pts.map((p, i) => Math.hypot(p[0] - ring.pts[i]![0], p[1] - ring.pts[i]![1]));
  assert.ok(Math.max(...move(a)) <= 1.5 + 1e-9 && Math.max(...move(a)) > 0.4); assert.notDeepEqual(a.pts, b.pts); assert.deepEqual(ring, copy); assert.equal(redraw(ring, 0), ring);
  assert.deepEqual(redraw(ring, 1, { amount: 1.5 }), a);
  const step = a.pts.map((p, i) => { const q = a.pts[(i + 1) % 80]!, o = ring.pts[i]!, r = ring.pts[(i + 1) % 80]!; return Math.hypot(q[0] - p[0] - r[0] + o[0], q[1] - p[1] - r[1] + o[1]); });
  assert.ok(Math.max(...step) < 0.9, "smooth all the way round, including the seam: " + Math.max(...step));
});

test("clips hold, stop or repeat, and must divide a loop", () => {
  const c = { poses: ["a", "b", "c"], holds: [2, 1, 3], repeat: true };
  assert.equal(Array.from({ length: 8 }, (_, i) => poseAt(c, i)).join(""), "aabcccaa");
  assert.equal(poseAt({ ...c, repeat: false }, 99), "c");
  assertCloses("run", c, 12); assert.throws(() => assertCloses("run", c, 16), bad(/"run" lasts 6 frames and does not divide the loop's 16/));
  assert.throws(() => poseAt({ poses: ["a"], holds: [1, 2] }, 0), bad(/1 poses but 2 holds/));
});

const arm = () => skeleton({ root: { at: [0, 0] }, upper: { parent: "root", at: [0, 0] }, lower: { parent: "upper", at: [0, 100], tip: [0, 200] } });
test("joints turn their children; bad skeletons and poses are named", () => {
  const s = solve(arm(), { upper: Math.PI / 2 }); near(s.joint("lower")[0], -100); near(s.tip("lower")[0], -200); near(s.tip("lower")[1], 0);
  const both = solve(arm(), { root: { x: 10, y: 5 }, upper: Math.PI / 2, lower: -Math.PI / 2 }); near(both.tip("lower")[0], -90); near(both.tip("lower")[1], 105);
  assert.throws(() => skeleton({ a: { at: [0, 0], parent: "b" }, b: { at: [0, 0], parent: "a" } } as never), bad(/own ancestor/));
  assert.throws(() => solve(arm(), { elbow: 1 } as never), bad(/no joint "elbow"/));
});

test("reach puts the tip on the target, both ways, under a turned parent, and stretches out when too far", () => {
  for (const bendTo of [1, -1] as const) for (const target of [[60, 120], [-80, 90], [10, -150]] as const) for (const root of [0, 0.7]) {
    const s = solve(arm(), reach(arm(), { root }, ["upper", "lower"], target, bendTo)); near(s.tip("lower")[0], target[0], 1e-6); near(s.tip("lower")[1], target[1], 1e-6);
  }
  const side = (b: 1 | -1) => solve(arm(), reach(arm(), {}, ["upper", "lower"], [0, 150], b)).joint("lower")[0]; assert.ok(side(1) > 0 && side(-1) < 0);
  near(solve(arm(), reach(arm(), {}, ["upper", "lower"], [900, 0])).tip("lower")[0], 200, 0.01);
});

test("skin follows its bones and blends between them", () => {
  const rig = arm(), s = solve(rig, { lower: Math.PI / 2 }), move = skin(rig, s, { bones: ["upper", "lower"], stiffness: 6 });
  near(move([0, 10])[0], 0, 0.5); const end = move([0, 195]); near(end[0], -95, 1); near(end[1], 100, 1);
  const line = bend({ closed: false, pts: [[-5, 95], [-5, 105]] }, move); assert.ok(line.pts.every((p) => p.every(Number.isFinite)));
});

test("cyclePoses passes through its keys and closes", () => {
  const keys = [{ upper: 0 }, { upper: 1 }, { upper: 0.2 }];
  near((cyclePoses(keys, 1 / 3).upper as { rotate: number }).rotate, 1); near((cyclePoses(keys, 0.9999).upper as { rotate: number }).rotate, 0, 0.01);
});

test("planted feet never skate: people, four-legged animals and birds", () => {
  const p = personRig({ x: 0, y: 400, height: 300 }), q = quadrupedRig({ x: 0, y: 400, height: 200 }), b = birdRig({ x: 0, y: 300, size: 100 });
  for (const [, rig, gait] of [["walk", p.rig, p.walk], ["run", p.rig, p.run], ["animal walk", q.rig, q.walk], ["trot", q.rig, q.trot], ["gallop", q.rig, q.gallop], ["bird walk", b.rig, b.walk]] as const) {
    const speed = groundPerCycle(gait), dt = 0.01;
    for (const leg of gait.legs) for (let phase = 0; phase < 1; phase += 0.05) {
      const now = footPath(phase + leg.offset, gait), next = footPath(phase + dt + leg.offset, gait);
      if (!now.down || !next.down || next.x > now.x) continue;
      const at = (t: number) => solve(rig as never, stepPose(rig as never, gait as never, t) as never).tip(leg.bones[1] as never), a = at(phase), z = at(phase + dt);
      near(z[0] - a[0], -speed * dt, 0.05); near(z[1], a[1], 0.05);
    }
  }
});

test("knees bend the right way and birds beat their wings", () => {
  const p = personRig({ x: 0, y: 400, height: 300 }), lifted = solve(p.rig, stepPose(p.rig, p.walk, 0.8)), hip = lifted.joint("thighNear"), foot = lifted.tip("shinNear"), knee = lifted.joint("shinNear");
  assert.ok(knee[0] > (hip[0] + foot[0]) / 2, "a person's knee goes forward");
  const q = quadrupedRig({ x: 0, y: 400, height: 200 }), s = solve(q.rig, stepPose(q.rig, q.walk, 0.85)), h = s.joint("hockNear"); assert.ok(h[0] < (s.joint("thighNear")[0] + s.tip("hockNear")[0]) / 2, "a hock goes back");
  const b = birdRig({ x: 0, y: 300, size: 100 }), up = solve(b.rig, b.flap(0)).tip("tipNear")[1], down = solve(b.rig, b.flap(0.42)).tip("tipNear")[1]; assert.ok(up < 200 && down > 340, up + " " + down);
  const c = cycle("fly", 4, 3, (t) => b.flap(t)); assert.deepEqual(c.clip.poses, ["fly0", "fly1", "fly2", "fly3"]);
});

test("warp moves paint without inventing or losing colour", () => {
  const w = 40, data = new Uint8ClampedArray(w * w * 4); for (let y = 10; y < 30; y++) for (let x = 10; x < 30; x++) data.set([200, 40, 90, 255], (y * w + x) * 4);
  const run = (move: (p: readonly [number, number]) => readonly [number, number]) => { const out = { width: w, height: w, data: new Uint8ClampedArray(w * w * 4) }; warp({ width: w, height: w, data }, out, move); return out.data; };
  const same = run((p) => p); assert.deepEqual(same, data);
  const moved = run(([x, y]) => [x + 5, y - 3]); assert.deepEqual([...moved.subarray((8 * w + 20) * 4, (8 * w + 20) * 4 + 4)], [200, 40, 90, 255]); assert.equal(moved[(8 * w + 11) * 4 + 3], 0);
  const turned = run(([x, y]) => [20 + (x - 20) * 0.8 - (y - 20) * 0.6, 20 + (x - 20) * 0.6 + (y - 20) * 0.8]); let holes = 0;
  for (let y = 14; y < 26; y++) for (let x = 14; x < 26; x++) if (turned[(y * w + x) * 4 + 3] !== 255) holes++;
  assert.equal(holes, 0); for (let i = 0; i < turned.length; i += 4) if (turned[i + 3]) near(turned[i]!, 200, 2);
});

test("the fixed clock gives the same steps at any refresh rate and drops long stalls", () => {
  for (const hz of [30, 60, 75, 144, 240]) { const c = fixedClock(); let n = 0; for (let i = 0; i < hz * 10; i++) n += c.steps(1000 / hz); near(n, 600, 1); }
  const c = fixedClock(); assert.equal(c.steps(5000), 6); assert.equal(c.steps(0), 0); assert.equal(c.steps(1000 / 60), 1);
});

test("a tap between ticks is pressed once, then released; two keys on one action act as one", () => {
  const c = controls({ jump: ["Space", "KeyW"], tap: ["pointer"] }), read = () => { c.tick({ x: 100, y: 0 }); return [c.state.held("jump"), c.state.pressed("jump"), c.state.released("jump")].map(Number).join(""); };
  c.key("Space", true); c.key("Space", false); assert.equal(read(), "110"); assert.equal(read(), "001"); assert.equal(read(), "000");
  c.key("Space", true); assert.equal(read(), "110"); c.key("Space", true); assert.equal(read(), "100"); c.key("KeyW", true); assert.equal(read(), "100"); c.key("Space", false); assert.equal(read(), "100"); c.key("KeyW", false); assert.equal(read(), "001");
  c.pointer(5, 6, true); c.pointer(7, 6, false); c.tick({ x: 100, y: 0 }); assert.deepEqual({ ...c.state.pointer }, { x: 7, y: 6, worldX: 107, worldY: 6, down: true, pressed: true, dx: 2, dy: 0, dragX: 2, dragY: 0 }); assert.ok(c.state.pressed("tap")); c.tick(); assert.equal(c.state.pointer.down, false);
  c.key("Space", true); read(); c.releaseAll(); assert.equal(read(), "001");
  assert.throws(() => c.state.held("fly" as never), bad(/no action "fly"/)); assert.equal(c.key("KeyQ", true), false);
});

test("the camera eases to its target and keeps to its bounds", () => {
  const at = { x: 0, y: 0 }, f = follower(at, { width: 100, height: 50 }), target = { x: 500, y: 25 };
  f.follow(target, { ease: 0.5, bounds: { x: 0, y: 0, w: 400, h: 50 } }); f.tick(); assert.equal(at.x, 150); f.snap(); assert.deepEqual(at, { x: 300, y: 0 });
  f.follow(null); f.tick(); assert.equal(at.x, 300); assert.throws(() => f.follow(target, { ease: 0 }), bad(/ease/));
});

const box = (x: number, y: number, w: number, h: number): Collider => ({ kind: "box", x, y, w, h }), circle = (x: number, y: number, r: number): Collider => ({ kind: "circle", x, y, r });
test("overlap gives the shortest way out for every pair of shapes", () => {
  assert.deepEqual(overlap(box(8, 0, 10, 10), box(0, 0, 10, 10)), { x: 2, y: 0 }); assert.equal(overlap(box(10, 0, 5, 5), box(0, 0, 10, 10)), null);
  assert.deepEqual(overlap(circle(15, 5, 6), box(0, 0, 10, 10)), { x: 1, y: 0 }); assert.equal(overlap(circle(14, 14, 5), box(0, 0, 10, 10)), null); assert.ok(overlap(circle(13, 13, 5), box(0, 0, 10, 10)));
  assert.deepEqual(overlap(circle(0, 8, 5), circle(0, 0, 5)), { x: 0, y: 2 }); assert.ok(overlap(circle(0, 0, 5), circle(0, 0, 5)));
});

test("sweep never tunnels, whatever the speed or shape", () => {
  for (const a of [circle(0, 5, 2), box(-2, 3, 4, 4)]) for (const b of [circle(1000, 5, 3), box(998, 0, 2, 10)]) { const h = sweep(a, 5000, 0, b)!; assert.ok(h && h.at < 0.21, JSON.stringify(h)); near(h.nx, -1, 0.01); assert.equal(sweep(a, -5000, 0, b), null); assert.equal(sweep(a, 0, 5000, b), null); }
});

test("slide walks along walls, lands on ground and passes up through one-way ledges", () => {
  const ground: Solid = { shape: box(-100, 100, 1000, 20) }, wall: Solid = { shape: box(50, 0, 10, 100) }, ledge: Solid = { shape: box(-100, 60, 1000, 4), oneWay: true };
  const m = slide(box(0, 80, 10, 10), 100, 50, [ground, wall]); near(m.x, 40, 0.01); near(m.y, 90, 0.01); assert.ok(m.grounded); assert.equal(m.hits.length, 2);
  let y = 90; for (let i = 0; i < 20; i++) y = slide(box(0, y, 10, 10), 0, 3, [ground]).y; near(y, 90, 0.01);
  near(slide(box(0, 70, 10, 10), 0, -40, [ledge]).y, 30, 0.01); near(slide(box(0, 30, 10, 10), 0, 60, [ledge, ground]).y, 50, 0.01);
  const out = slide(box(0, 95, 10, 10), 0, 0, [ground]); near(out.y, 90, 0.01);
});

test("meetings report entering, leaving, focus and use, once each", () => {
  const spots = [{ id: "bell", area: circle(100, 0, 20) }, { id: "door", area: circle(130, 0, 20) }, { id: "off", area: circle(100, 0, 20), enabled: false }];
  const a = meet(spots, { body: circle(95, 0, 10), use: true }); assert.deepEqual([a.entered, a.focus, a.used], [["bell"], "bell", "bell"]);
  const b = meet(spots, { body: circle(118, 0, 10), before: a.inside }); assert.deepEqual([b.entered, b.left, b.focus, b.used], [["door"], [], "door", null]);
  const c = meet(spots, { body: circle(0, 0, 5), before: b.inside, touch: { x: 100, y: 0 } }); assert.deepEqual([c.left, c.used], [["bell", "door"], null]);
  assert.equal(meet(spots, { body: circle(0, 0, 5), touch: { x: 100, y: 0 }, touchAnywhere: true }).used, "bell");
});

test("drags, taps and rubs come from the pointer alone and survive JSON", () => {
  const at = (x: number, y: number, down: boolean, pressed = false) => ({ x, y, down, pressed }); let d: Drag = noDrag;
  d = drag(d, at(10, 10, true, true)); d = JSON.parse(JSON.stringify(drag(d, at(30, 10, true)))) as Drag; assert.deepEqual([d.active, d.dx, d.fromX, d.reach], [true, 20, 10, 20]);
  d = drag(d, at(30, 10, false)); assert.ok(d.ended && !d.active && !d.tap); assert.equal(drag(d, at(0, 0, false)), noDrag);
  d = drag(drag(noDrag, at(5, 5, true, true)), at(7, 5, false)); assert.ok(d.tap);
  let r: Rub = noRub; const area = box(0, 0, 100, 40);
  r = rub(r, at(0, 10, true, true), area); r = rub(r, at(100, 10, true), area); near(r.travel, 100); assert.ok(r.covered > 0.3 && r.covered < 0.8, String(r.covered));
  r = rub(JSON.parse(JSON.stringify(r)) as Rub, at(100, 30, true), area); r = rub(r, at(0, 30, true), area); assert.equal(r.covered, 1); assert.equal(r.turns, 0); r = rub(r, at(90, 30, true), area); assert.equal(r.turns, 1);
  const lifted = rub(r, at(500, 500, false), area); assert.equal(lifted.last, null); assert.equal(rub(noRub, at(300, 300, true, true), area).covered, 0);
});

test("transitions hand over every pixel, seeded, with a ragged edge", () => {
  for (const by of ["wipe", "bloom"] as const) { const m = order(by, 120, 80, "s"); assert.equal(Math.min(...m), 0); assert.equal(Math.max(...m), 1); assert.deepEqual(m, order(by, 120, 80, "s")); }
  const m = order("wipe", 200, 100, "s"), edges = Array.from({ length: 100 }, (_, y) => { let x = 0; while (x < 199 && m[y * 200 + x]! < 0.5) x++; return x; }); assert.ok(Math.max(...edges) - Math.min(...edges) > 20, "the edge is not a straight line");
});

test("words wrap without losing any", () => assert.deepEqual(wrapText("one two three\nfour extraordinary", 9, (l) => l.length), ["one two", "three", "four", "extraordinary"]));
