import assert from "node:assert/strict";
import { test } from "node:test";
import { mix, pigmentRamp, tint, toLab } from "../../src/colour.ts";
import { DaubwrightError } from "../../src/errors.ts";
import { animal, animalBuilds, animalPoses, mixPose } from "../../src/library/animals.ts";
import { panels } from "../../src/library/comic.ts";
import { bird, quadruped } from "../../src/library/creatures.ts";
import { contourPaths, dabShapes, hatchPaths, ribbonMesh, strokePaths, wander, washTouches } from "../../src/marks.ts";
import { lineNoise, makeRng } from "../../src/math.ts";
import { figure, head } from "../../src/people.ts";
import { blob, bounds, curve, drift, ellipse, face, inside, limb, place, rect, scatter } from "../../src/shapes.ts";
import { TILE, tiles } from "../../src/tiles.ts";
import { RIBBON_FLOATS } from "../../src/backend/types.ts";
import type { Shape } from "../../src/types.ts";

const near = (a: number, b: number, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, a + " is not within " + e + " of " + b);
const code = (c: string) => (e: unknown) => e instanceof DaubwrightError && e.code === c;
const allFinite = (shapes: readonly Shape[]) => shapes.every((s) => s.pts.length > 1 && s.pts.every(([x, y]) => Number.isFinite(x) && Number.isFinite(y)));

test("random numbers repeat for a seed and differ between seeds", () => {
  const a = makeRng("x"), b = makeRng("x"), c = makeRng("y"), run = (r: () => number) => Array.from({ length: 20 }, r);
  const first = run(a);
  assert.deepEqual(first, run(b));
  assert.notDeepEqual(first, run(c));
  assert.ok(first.every((v) => v >= 0 && v < 1));
});

test("line noise with a period joins up", () => {
  const n = lineNoise("loop", 7);
  for (const t of [0, 0.3, 2.9, 6.5]) near(n(t), n(t + 7));
});

test("shapes reject bad points with a code", () => {
  assert.throws(() => curve([[0, 0]]), code("bad-argument"));
  assert.throws(() => blob([[0, 0], [NaN, 1], [2, 2]]), code("bad-argument"));
  assert.throws(() => limb([[0, 0], [1, 1]], [1, 2, 3]), code("bad-argument"));
  assert.throws(() => mix("#fff" as `#${string}`, "#000000"), code("bad-argument"));
});

test("a limb keeps its spine through place, scaled with it", () => {
  const l = limb([[0, 0], [100, 0]], [10, 20]), m = place(l, { x: 5, scale: 2 }) as typeof l;
  near(m.spine[0]![0], 5); near(m.spine.at(-1)![0], 205); near(m.spread.at(-1)!, l.spread.at(-1)! * 2);
});

test("face keeps its corners; scatter and drift stay where asked", () => {
  const f = face([[0, 0], [100, 25], [100, 75], [0, 100]]);
  for (const [u, v, x, y] of [[0, 0, 0, 0], [1, 0, 100, 25], [1, 1, 100, 75], [0, 1, 0, 100]] as const) { const p = f(u, v); near(p[0], x); near(p[1], y); }
  const e = ellipse(50, 50, 40, 20);
  assert.ok(scatter(e, 30, { gap: 3 }).every(([x, y]) => inside(e, x, y)));
  assert.equal(drift(curve([[0, 0], [100, 0]]), 12, { spread: 2 }).length, 12);
});

test("tooth, cloud, grit and bristles are each spread evenly over 0 to 1", () => {
  const t = tiles(), n = TILE * TILE;
  assert.equal(t.length, n * 4);
  for (let c = 0; c < 4; c++) for (const q of [0.25, 0.5, 0.75]) { let under = 0; for (let i = 0; i < n; i++) if (t[i * 4 + c]! < q) under++; near(under / n, q, 0.02); }
});

test("the pigment ramp gets darker as the paint gets thicker", () => {
  const r = pigmentRamp(["#7c810c", "#b9b110"]), light = (row: number) => r[row * 64 * 4]! + r[row * 64 * 4 + 1]! + r[row * 64 * 4 + 2]!;
  assert.ok(light(0) < light(16) && light(16) < light(32));
  near(toLab(tint("#7c810c", { l: 0.1 }))[0] - toLab("#7c810c")[0], 0.1, 0.01);
});

test("wander moves a line but not far, and keeps a closed shape closed", () => {
  const s = ellipse(0, 0, 100), w = wander(s, 5, "w", 1);
  const radii = w.pts.map(([x, y]) => Math.hypot(x, y));
  assert.ok(Math.max(...radii) > 100.5 && Math.max(...radii) < 112);
  const a = w.pts[0]!, b = w.pts.at(-1)!;
  assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 8);
});

test("a contour is several strokes of changing weight that slip off the shape by little", () => {
  const box = rect(0, 0, 300, 200), paths = contourPaths([box], { o: { color: "#0d4b8c", width: 5, slip: 1.5, wobble: 1.6, overshoot: 14 }, seed: "c", du: 1 });
  assert.ok(paths.length >= 4, "a box has at least four strokes, got " + paths.length);
  const widths = paths.flatMap((p) => p.width);
  assert.ok(Math.max(...widths) > 2 * Math.min(...widths));
  for (const p of paths) for (const [x, y] of p.pts) assert.ok(x > -22 && x < 322 && y > -22 && y < 222);
  assert.ok(widths.every((w) => w > 0 && Number.isFinite(w)));
});

test("no breaks and no slip leaves no gap in a closed contour", () => {
  const e = ellipse(0, 0, 120), paths = contourPaths([e], { o: { color: "#0d4b8c", width: 5, slip: 0, wobble: 0, overshoot: 10, breaks: 0 }, seed: "c", du: 1 }), pts = paths.flatMap((p) => p.pts);
  for (const [x, y] of e.pts) assert.ok(pts.some((q) => Math.hypot(q[0] - x, q[1] - y) < 4));
});

test("hatching stays with its shape and turns with its angle", () => {
  const o = { color: "#0d4b8c", width: 5, spacing: 8, overshoot: 4 } as const, s = rect(0, 0, 200, 200);
  for (const angle of [0, 1.2]) {
    const paths = hatchPaths([s], { o: { ...o, angle, bend: 0, jitter: 0 }, seed: "h", du: 1 });
    assert.ok(paths.length > 10);
    const p = paths.sort((a, b) => b.pts.length - a.pts.length)[0]!.pts, a = p[0]!, z = p.at(-1)!;
    near(Math.abs(Math.sin(Math.atan2(z[1] - a[1], z[0] - a[0]) - angle)), 0, 0.12);
    for (const q of paths) for (const [x, y] of q.pts) assert.ok(x > -20 && x < 220 && y > -20 && y < 220);
  }
});

test("a flow field steers hatching, and scribble joins strokes", () => {
  const o = { color: "#0d4b8c", width: 5, spacing: 10, overshoot: 0 } as const, s = rect(0, 0, 200, 200);
  const flow = hatchPaths([s], { o: { ...o, flow: () => Math.PI / 2 }, seed: "f", du: 1 });
  assert.ok(flow.length > 8);
  for (const p of flow) assert.ok(Math.abs(p.pts[0]![0] - p.pts.at(-1)![0]) < 1e-6);
  assert.ok(hatchPaths([s], { o: { ...o, scribble: 1 }, seed: "s", du: 1 }).length < hatchPaths([s], { o, seed: "s", du: 1 }).length / 3);
  assert.throws(() => hatchPaths([s], { o: { ...o, flow: () => NaN }, seed: "f", du: 1 }), code("bad-argument"));
});

test("brush touches appear in big washes, follow patches, and leave small shapes alone", () => {
  const big = [rect(0, 0, 600, 300)], count = (patches: number, shapes: readonly Shape[]) => washTouches(shapes, { o: { color: ["#7c810c", "#b9b110"], patches }, seed: "t", du: 1 }).length;
  assert.ok(count(0.8, big) > count(0.2, big) && count(0.2, big) > 0);
  assert.equal(count(0, big), 0);
  assert.equal(count(0.8, [ellipse(0, 0, 10)]), 0);
});

test("dabs differ from each other and keep to their sizes", () => {
  const shapes = dabShapes([[0, 0], [100, 0], [200, 0]], { o: { color: "#f89381", size: 20, tooth: 0 }, seed: "d", du: 1 }).flat(), sizes = shapes.map((s) => bounds(s).w);
  assert.equal(shapes.length, 3);
  assert.equal(new Set(sizes.map((v) => v.toFixed(3))).size, 3);
  assert.ok(sizes.every((v) => v > 6 && v < 34));
});

test("mark geometry repeats for a seed", () => {
  const run = (seed: string) => { const p = strokePaths([curve([[0, 0], [50, 30], [120, 0]])], { o: { color: "#0d4b8c", width: 6, wobble: 2 }, seed, du: 1 }); return [...ribbonMesh(p, 1, 1, [0, 0], seed).vertices]; };
  assert.deepEqual(run("a"), run("a"));
  assert.notDeepEqual(run("a"), run("b"));
  assert.equal(run("a").length % RIBBON_FLOATS, 0);
});

test("every animal build stands in every pose, both ways", { skip: typeof OffscreenCanvas === "undefined" && "union needs a browser; covered in visual tests" }, () => {
  for (const build of Object.keys(animalBuilds) as (keyof typeof animalBuilds)[]) for (const pose of Object.keys(animalPoses) as (keyof typeof animalPoses)[]) assert.ok(allFinite([animal({ x: 0, y: 0, length: 100, build, pose }).body]));
});

test("poses blend from one to the other", () => {
  assert.deepEqual(mixPose(animalPoses.leap, animalPoses.land, 0), animalPoses.leap);
  near(mixPose(animalPoses.leap, animalPoses.land, 0.5).pitch, (animalPoses.leap.pitch + animalPoses.land.pitch) / 2);
});

test("a figure stands on its ground point and a head turns", () => {
  const f = figure({ x: 100, y: 400, height: 300 });
  assert.ok(allFinite([f.torso, f.armL, f.armR, f.legL, f.legR, f.handL, f.handR, f.footL, f.footR, f.neck, f.head.skull]));
  assert.ok(Math.abs(bounds([f.footL, f.footR]).y + bounds([f.footL, f.footR]).h - 400) < 20);
  assert.ok(head({ x: 0, y: 0, size: 100, turn: 0.6 }).nose.tip[0] > head({ x: 0, y: 0, size: 100 }).nose.tip[0]);
  assert.throws(() => figure({ x: NaN, y: 0, height: 10 }), code("bad-argument"));
});

test("comic panels fill their page, keep gutters and never overlap", () => {
  const page = panels({ x: 40, y: 40, w: 720, h: 1000, rows: [{ height: 1, cells: [1] }, { height: 1, cells: [2, 1] }, { height: 0.7, cells: [1, 1, 1] }], gutter: 20, slant: 12 });
  assert.equal(page.length, 6);
  const all = bounds(page);
  assert.ok(Math.abs(all.x - 40) < 1 && Math.abs(all.w - 720) < 1 && Math.abs(all.h - 1000) < 1);
  for (const a of page) for (const b of page) if (a !== b) for (const p of a.pts) assert.ok(!inside(b, p[0], p[1]));
  assert.throws(() => panels({ x: 0, y: 0, w: 10, h: 10, rows: [] }), code("bad-argument"));
});

test("animal and bird scaffolds stand on their ground point", () => {
  for (const build of ["dog", "deer"]) { const q = quadruped({ x: 0, y: 400, height: 200, build }); assert.ok(allFinite([q.body, q.head, q.neck, q.tail, ...Object.values(q.feet)])); const b = bounds(Object.values(q.feet)); assert.ok(Math.abs(b.y + b.h - 400) < 20); }
  const b = bird({ x: 0, y: 300, height: 100 });
  assert.ok(allFinite([b.body, b.head, b.neck, b.tail, b.wing, ...b.legs]));
  assert.throws(() => quadruped({ x: 0, y: 0, height: 10, build: "sofa" }), code("bad-argument"));
});
