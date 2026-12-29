import assert from "node:assert/strict";
import { test } from "node:test";
import { contourPaths, part, ribbonMesh, strokePaths } from "../../src/marks.ts";
import { RIBBON_FLOATS } from "../../src/backend/types.ts";
import { curve, ellipse, rect } from "../../src/index.ts";
import { controls, outlines } from "../../src/motion/index.ts";

const long = curve([[0, 0], [300, 120], [600, 0], [900, 140]]), line = strokePaths([long], { o: { color: "#0d4b8c", width: 10, wobble: 2, tooth: 0.8 }, seed: "s", du: 1 });

test("part of a line keeps the weight, place and grain it has in the whole line", () => {
  const some = part(line, 0, 0.6), whole = ribbonMesh(line, 1, 1, [0, 0], "m").vertices, cut = ribbonMesh(some, 1, 1, [0, 0], "m").vertices;
  const n = some[0]!.pts.length - 12;
  assert.ok(n > 80);
  for (const i of [6, 40, n]) assert.deepEqual([...cut.slice(i * 2 * RIBBON_FLOATS, (i * 2 + 2) * RIBBON_FLOATS)], [...whole.slice(i * 2 * RIBBON_FLOATS, (i * 2 + 2) * RIBBON_FLOATS)], "point " + i);
  const size = (from: number, to: number) => part(line, from, to).reduce((s, p) => s + p.pts.length, 0);
  assert.equal(size(0.4, 0.4), 0); assert.ok(size(0, 0.3) < size(0, 0.6)); assert.ok(size(0.5, 1) > 20);
});

test("a second pass over a line comes and goes with the stretch it covers", () => {
  const made = Array.from({ length: 30 }, (_, i) => contourPaths([ellipse(200, 200, 150, 90)], { o: { color: "#0d4b8c", width: 5, wobble: 2, slip: 2, overshoot: 20 }, seed: "c" + i, du: 1 })).find((p) => p.some((q) => q.over))!;
  assert.ok(made, "some contour goes over itself");
  const i = made.findIndex((q) => q.over), before = made.slice(0, made[i]!.over!.path).filter((q) => !q.over), sizes = (q: (typeof made)[number]) => q.pts.slice(1).reduce((s, p, k) => s + Math.hypot(p[0] - q.pts[k]![0], p[1] - q.pts[k]![1]), 0), total = made.filter((q) => !q.over).reduce((s, q) => s + sizes(q), 0), start = before.reduce((s, q) => s + sizes(q), 0) / total, end = start + sizes(made[made[i]!.over!.path]!) / total;
  assert.equal(part(made, 0, Math.max(0, start - 0.001))[i]!.pts.length, 0); assert.ok(part(made, 0, end)[i]!.pts.length > 4); assert.equal(part(made, end + 0.001, 1.001)[i]!.pts.length, 0);
});

test("outlines pair up without twisting, and pins hold", () => {
  const box = rect(100, 100, 200, 100), [a, b] = outlines(ellipse(200, 150, 100, 50), { closed: true, pts: [...box.pts].reverse() });
  assert.equal(a.length, b.length);
  assert.ok(Math.max(...a.map((p, i) => Math.hypot(p[0] - b[i]![0], p[1] - b[i]![1]))) < 60, "each point has a near partner");
  const [c, d] = outlines(ellipse(200, 150, 100, 50), box, { pins: [[[300, 150], [100, 150]]] }), at = c.findIndex((p) => Math.hypot(p[0] - 300, p[1] - 150) < 2);
  assert.ok(at >= 0 && Math.hypot(d[at]![0] - 100, d[at]![1] - 150) < 2);
  assert.throws(() => outlines(curve([[0, 0], [10, 10], [20, 0]]), box), /closed/);
});

test("the pointer reports its movement and its drag", () => {
  const c = controls({ go: ["pointer"] }), p = c.state.pointer, see = () => [p.dx, p.dy, p.dragX, p.dragY];
  c.tick(); c.pointer(10, 10, false); c.tick(); assert.deepEqual(see(), [0, 0, 0, 0]);
  c.pointer(20, 14, true); c.tick(); assert.deepEqual(see(), [10, 4, 0, 0]);
  c.pointer(50, 10); c.tick(); assert.deepEqual(see(), [30, -4, 30, -4]);
  c.tick(); assert.deepEqual(see(), [0, 0, 30, -4]);
  c.pointer(50, 10, false); c.tick(); assert.deepEqual(see(), [0, 0, 0, 0]);
});
