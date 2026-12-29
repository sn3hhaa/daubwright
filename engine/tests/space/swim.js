// Measures swimming: does paint stay on its own piece of ground when the camera moves?
// Points on the ground are found by ray, projected into two views, and small windows round them are matched between the views.
import { createSpace } from "../../src/space/index.ts";
import * as K from "../../src/index.ts";
import { createStage } from "../../src/index.ts";
const W = 960, H = 640, R = 12, SEARCH = 14;

async function world(detail) {
  const stage = await createStage({ seed: "space-test", width: W, height: H }), space = await createSpace(stage, { haze: { most: 0 } }), r = K.makeRng("swim");
  const map = space.paint("map", { w: 900, h: 900 }, (s) => {
    s.wash(K.rect(-20, -20, 940, 940), { color: detail ? ["#6f7f96", "#c98a63", "#efe4d2"] : "#8f9bb8", opacity: 1, variation: detail ? 0.6 : 0, mottle: detail ? 0.5 : 0, patches: detail ? 0.6 : 0 });
  });
  space.ground({ size: [80, 80], height: (x, z) => 2 * Math.sin(x * 0.09 + 1) * Math.cos(z * 0.11), paint: map, form: { tooth: detail ? 0.12 : 0.6, shade: 0, edge: 0 } });
  if (detail) {
    const chalk = ["#fbf6ee", "#343d5c", "#d9a02f"].map((c, i) => space.paint("chalk" + i, { w: 300, h: 180 }, (s) => s.hatch(K.ellipse(150, 90, 130, 70), { color: c, width: 6, spacing: 11, angle: -0.3 })));
    space.marks(chalk, Array.from({ length: 900 }, () => ({ x: r.range(-38, 38), z: r.range(-38, 38), w: r.range(2, 4), angle: r.range(-1, 1) })));
  }
  return { stage, space };
}
function grey(space) {
  space.draw();
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(space.canvas, 0, 0);
  const d = x.getImageData(0, 0, W, H).data, g = new Float32Array(W * H), out = new Float32Array(W * H);
  for (let i = 0; i < g.length; i++) g[i] = 0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2];
  // Take away the local average, so matching follows marks and not the slow change of tone across a hill.
  for (let y = 4; y < H - 4; y++) for (let q = 4; q < W - 4; q++) { let m = 0; for (let j = -4; j <= 4; j += 2) for (let i = -4; i <= 4; i += 2) m += g[(y + j) * W + q + i]; out[y * W + q] = g[y * W + q] - m / 25; }
  return out;
}
const near = (g, x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, o = j * W + i; return (g[o] * (1 - u) + g[o + 1] * u) * (1 - v) + (g[o + W] * (1 - u) + g[o + W + 1] * u) * v; };
const mid = (list, q) => list.sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * q))];

/** One camera step. Returns how far marks slipped from their ground, in pixels, and how far the ground itself moved. */
window.swim = async ({ detail = true, method = "surface", from = [[0, 3.4, 12], [1, 0, 0]], to = [[0.18, 3.42, 11.9], [1.05, 0, 0]] } = {}) => {
  const { stage, space } = await world(detail);
  space.method = method;
  const view = (v, points) => { space.camera.place(...v); const img = grey(space); return { img, at: points?.map((p) => space.toScreen(p)) }; };
  space.camera.place(...from);
  const points = [];
  for (let y = 170; y < H - 40; y += 22) for (let x = 50; x < W - 50; x += 30) { const p = space.pick(x, y); if (p) points.push(p); }
  const a = view(from, points), b = view(to, points), slips = [], moves = [], match = [];
  points.forEach((p, k) => {
    const [ax, ay] = a.at[k], [bx, by] = b.at[k], ok = (x, y) => x > R + SEARCH + 5 && y > R + SEARCH + 5 && x < W - R - SEARCH - 6 && y < H - R - SEARCH - 6;
    if (!ok(ax, ay) || !ok(bx, by)) return;
    // The window is carried through the ground plane, so perspective stretch is not counted as slip.
    const patch = [];
    for (let j = -R; j <= R; j += 2) for (let i = -R; i <= R; i += 2) patch.push([i, j]);
    space.camera.place(...from);
    const ground = patch.map(([i, j]) => space.pick(ax + i, ay + j));
    if (ground.some((g) => !g)) return;
    space.camera.place(...to);
    const there = ground.map((g) => space.toScreen(g));
    const A = patch.map(([i, j]) => near(a.img, ax + i, ay + j)), power = A.reduce((s, v) => s + v * v, 0);
    if (power / A.length < (detail ? 6 : 0.8)) return;
    let best = -2, slip = 0;
    for (let dy = -SEARCH; dy <= SEARCH; dy++) for (let dx = -SEARCH; dx <= SEARCH; dx++) {
      let ab = 0, bb = 0;
      for (let n = 0; n < A.length; n++) { const v = near(b.img, there[n][0] + dx, there[n][1] + dy); ab += A[n] * v; bb += v * v; }
      const s = ab / Math.sqrt(power * bb + 1e-9);
      if (s > best) { best = s; slip = Math.hypot(dx, dy); }
    }
    slips.push(slip); moves.push(Math.hypot(bx - ax, by - ay)); match.push(best);
  });
  stage.dispose();
  return { method, detail, windows: slips.length, groundMovedPx: +mid(moves, 0.5).toFixed(2), slipMedianPx: mid(slips, 0.5), slip90Px: +mid(slips, 0.9).toFixed(2), slippedOver1Px: +(slips.filter((s) => s > 1.5).length / slips.length).toFixed(3), matchMedian: +mid(match, 0.5).toFixed(3) };
};
window.ready = true;
window.show = async (o) => { const { space } = await world(o.detail); space.method = o.method; space.camera.place([0, 3.4, 12], [1, 0, 0]); space.draw(); document.body.append(space.canvas); };
