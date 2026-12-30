import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { test } from "node:test";
registerHooks({ load: (url, context, next) => (/\.(bin|wasm)$/.test(url) ? { format: "module", shortCircuit: true, source: `export default Uint8Array.from(atob("${readFileSync(new URL(url)).toString("base64")}"), (c) => c.charCodeAt(0));` } : next(url, context)) });
const { createPeopleFinder, placeEyes } = await import("../../src/people/index.ts"), finder = createPeopleFinder();

/** A plain drawn face with shoulders, turned about the middle of its head. */
function drawn(turn: number) {
  const w = 480, h = 480, data = new Uint8ClampedArray(w * h * 4).fill(255), c = Math.cos(turn), s = Math.sin(turn);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const X = ((x - 240) * c + (y - 200) * s) / 80, Y = ((y - 200) * c - (x - 240) * s) / 80, inside = (u: number, v: number, a: number, b: number) => ((X - u) / a) ** 2 + ((Y - v) / b) ** 2 < 1, m = Math.abs(X); let q = [120, 160, 175];
    if (inside(0, 3.1, 1.9, 1.5)) q = [60, 80, 140]; if (m < 0.38 && Y > 0.6 && Y < 1.9) q = [190, 140, 112]; if (inside(0, -0.25, 1, 1.25)) q = [60, 38, 28];
    if (inside(0, 0.05, 0.82, 1.12)) { const lit = 1 - 0.22 * m * m - 0.1 * Math.max(0, X); q = [226 * lit, 174 * lit, 146 * lit]; if (Y < -0.72 + 0.1 * m) q = [60, 38, 28]; if (Math.abs(m - 0.34) < 0.19 && Math.abs(Y + 0.36 + 0.08 * Math.cos((m - 0.34) * 8)) < 0.035) q = [70, 45, 35]; if (((m - 0.34) / 0.17) ** 2 + ((Y + 0.13) / 0.075) ** 2 < 1) q = Math.hypot(m - 0.34, Y + 0.13) < 0.075 ? [40, 28, 24] : [240, 236, 230]; if (inside(0, 0.27, 0.14, 0.07)) q = [178, 122, 100]; if (m < 0.05 && Y > -0.1 && Y < 0.25) q = [238, 190, 164]; if (inside(0, 0.58, 0.3, 0.09)) q = [176, 74, 74]; }
    data.set(q, (y * w + x) * 4);
  }
  return { width: w, height: h, data };
}

test("a face is found with its features, upright and lying on its side", () => {
  for (const turn of [0, Math.PI / 2]) {
    const seen = finder.find(drawn(turn)); assert.ok(seen); const [f] = seen.faces; assert.equal(seen.faces.length, 1); assert.ok(f!.points, "no features"); assert.ok(Math.hypot(f!.x - 0.5, f!.y - 200 / 480) < 0.06); assert.ok(Math.abs(Math.sin(f!.turn - turn)) < 0.3 && Math.cos(f!.turn - turn) > 0);
    const at = (u: number, v: number) => [240 / 480 + (u * Math.cos(turn) - v * Math.sin(turn)) / 6, 200 / 480 + (u * Math.sin(turn) + v * Math.cos(turn)) / 6] as const; for (const [i, u, v] of [[468, -0.34, -0.13], [473, 0.34, -0.13], [13, 0, 0.58]] as const) { const [x, y] = at(u, v); assert.ok(Math.hypot(f!.points![i]![0] - x, f!.points![i]![1] - y) < 0.04, `feature ${i} is off, turned ${turn}`); }
  }
});

test("a bare wall has no one, and a face marked by hand is kept", () => {
  const wall = { width: 200, height: 160, data: new Uint8ClampedArray(200 * 160 * 4).fill(150) }; assert.equal(finder.find(wall), null);
  const seen = finder.find(wall, [{ x: 0.3, y: 0.5, size: 0.4 }]); assert.ok(seen); const { alpha: a, width: w, height: h } = seen.alpha, at = (x: number, y: number) => a[Math.floor(y * h) * w + Math.floor(x * w)]!; assert.ok(at(0.3, 0.5) > 200); assert.ok(at(0.85, 0.5) < 50);
});

test("wrong iris places are put right from the photo, alike in size, and eyes that disagree are not trusted", () => {
  const RIMS = [[33, 246, 161, 160, 159, 158, 157, 173, 133, 155, 154, 153, 145, 144, 163, 7], [362, 398, 384, 385, 386, 387, 388, 466, 263, 249, 390, 373, 374, 380, 381, 382]];
  const eyes = (looks: readonly number[]) => {
    const w = 300, h = 120, data = new Uint8ClampedArray(w * h * 4).fill(255), points = Array.from({ length: 478 }, (): readonly [number, number] => [0, 0]);
    for (let i = 0; i < w * h; i++) { const x = i % w, y = (i / w) | 0; let q = [210, 160, 135]; for (const [n, cx] of [90, 210].entries()) if (((x - cx) / 30) ** 2 + ((y - 60) / 13) ** 2 < 1) q = Math.hypot(x - cx - looks[n]!, y - 60) < 12 ? [60, 40, 30] : [235, 232, 228]; data.set(q, i * 4); }
    RIMS.forEach((rim, n) => rim.forEach((id, k) => { const a = Math.PI + (k / 16) * 2 * Math.PI; points[id] = [90 + 120 * n + 30 * Math.cos(a), 60 + 13 * Math.sin(a)]; })); for (let k = 468; k < 478; k++) points[k] = [k < 473 ? 62 : 185, 50];
    return { ok: placeEyes({ width: w, height: h, data }, points), points };
  };
  const { ok, points: p } = eyes([6, 6]); assert.ok(ok); for (const [id, x] of [[468, 96], [473, 216]] as const) assert.ok(Math.hypot(p[id]![0] - x, p[id]![1] - 60) < 3, `iris ${id} at ${p[id]}`);
  const wide = (id: number) => Math.hypot(p[id + 1]![0] - p[id + 3]![0], p[id + 1]![1] - p[id + 3]![1]); assert.ok(Math.abs(wide(468) - wide(473)) < 0.5); assert.equal(eyes([-9, 9]).ok, false);
});
