// How he moves: a chain of bones for the trunk that keeps its length, and key moments joined into a loop.
import { skeleton, solve, reach } from "./engine/index.js";

export const FPS = 15, SECONDS = 8, N = FPS * SECONDS;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const hump = (f, a, b, c, d) => ease((f - a) / (b - a)) * (1 - ease((f - c) / (d - c)));

export const LINKS = 14, ROOT = [842, 520], LONG = 724, step = LONG / LINKS;
const trunk = Object.fromEntries(Array.from({ length: LINKS }, (_, i) => ["t" + i, { at: [ROOT[0], ROOT[1] + i * step], tip: [ROOT[0], ROOT[1] + (i + 1) * step], parent: i ? "t" + (i - 1) : "head" }]));
export const rig = skeleton({
  body: { at: [70, 640], tip: [300, 560] }, back: { at: [-60, 420], tip: [440, 400], parent: "body" }, belly: { at: [-60, 760], tip: [500, 740], parent: "body" },
  neck: { at: [520, 470], tip: [650, 470], parent: "body" },
  head: { at: [650, 470], tip: [770, 400], parent: "neck" }, skull: { at: [690, 300], tip: [800, 340], parent: "head" }, jaw: { at: [640, 560], tip: [690, 610], parent: "head" },
  cheek: { at: [716, 566], tip: [740, 600], parent: "head" },
  ear: { at: [668, 420], tip: [560, 440], parent: "head" }, rim: { at: [500, 460], tip: [380, 520], parent: "ear" }, lobe: { at: [560, 620], tip: [500, 740], parent: "ear" },
  ear2: { at: [690, 330], tip: [600, 330], parent: "head" },
  hipN: { at: [80, 700], parent: "body" }, kneeN: { at: [92, 1010], tip: [70, 1270], parent: "hipN" },
  hipF: { at: [230, 700], parent: "body" }, kneeF: { at: [240, 1000], tip: [226, 1236], parent: "hipF" },
  armN: { at: [520, 690], parent: "body" }, wristN: { at: [530, 1040], tip: [520, 1270], parent: "armN" },
  armF: { at: [634, 690], parent: "body" }, wristF: { at: [650, 1020], tip: [640, 1238], parent: "armF" },
  footHN: { at: [72, 1200], tip: [80, 1268], parent: "kneeN" }, footHF: { at: [227, 1172], tip: [232, 1236], parent: "kneeF" }, footAN: { at: [522, 1200], tip: [528, 1268], parent: "wristN" }, footAF: { at: [642, 1172], tip: [648, 1236], parent: "wristF" },
  ...trunk,
});

// The bend of the trunk is one smooth curve along it; three numbers put the tip where it is wanted, pointing the way it is wanted.
const along = (c, s) => c[0] * s + c[1] * s * s + c[2] * s * s * s;
const end = (from, a0, c) => { let [x, y] = from; for (let i = 0; i < LINKS; i++) { const a = a0 + along(c, (i + 0.5) / LINKS); x -= Math.sin(a) * step; y += Math.cos(a) * step; } return [x, y, a0 + along(c, 1)]; };
function fit(from, a0, [tx, ty, ta], hint) {
  let best = null;
  for (const start of hint ? [hint] : [[0, 0, 0], [-2, 2, 0], [2, -2, 0], [-4, 0, 3], [4, -12, 8], [2, -10, 7], [-6, 9, -4], [0, -8, 7]]) {
    let c = [...start], lam = 1e-3;
    const err = (q) => { const e = end(from, a0, q); return [(e[0] - tx) / 100, (e[1] - ty) / 100, e[2] - ta]; }, size = (e) => e[0] ** 2 + e[1] ** 2 + e[2] ** 2;
    let e = err(c);
    for (let k = 0; k < 200 && size(e) > 1e-10; k++) {
      const J = [0, 1, 2].map((j) => { const q = [...c]; q[j] += 1e-4; return err(q).map((v, i) => (v - e[i]) / 1e-4); });
      const A = [0, 1, 2].map((i) => [0, 1, 2].map((j) => J[i].reduce((s, v, m) => s + v * J[j][m], 0) + (i === j ? lam : 0))), b = J.map((q) => -q.reduce((s, v, m) => s + v * e[m], 0));
      const det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]), D = det(A);
      const d = [0, 1, 2].map((j) => det(A.map((row, i) => row.map((v, m) => (m === j ? b[i] : v)))) / D), n = c.map((v, i) => v + d[i]), en = err(n);
      if (size(en) < size(e)) { c = n; e = en; lam *= 0.4; } else lam *= 5;
    }
    let cost = size(e) * 1e4; for (let i = 0; i < 20; i++) cost += (along(c, (i + 1) / 20) - along(c, i / 20)) ** 2 + 4 * Math.max(0, Math.abs(along(c, (i + 1) / 20) - along(c, i / 20)) - 0.32) ** 2 * 100;
    if (!best || cost < best.cost) best = { c, cost, miss: Math.sqrt(size(e)) * 100 };
  }
  return best;
}

// frame, body shift, sink and tilt, neck, head, trunk root, trunk tip [x, y, turn]
const KEYS = [
  [4, -2, 0, 0.01, 0, -0.02, 0, [838, 1168, 0.02]],
  [12, 0, 0, 0.02, 0.07, 0.0, 0.0, [834, 1256, 0.04]],
  [31, -4, 4, 0.015, 0.05, -0.02, 0.0, [834, 1258, 0.04]],
  [40, -16, 0, -0.012, -0.1, -0.1, -0.08, [884, 1090, -0.5]],
  [50, 4, 6, 0.04, 0.06, 0.0, -0.05, [1010, 1010, -1.0]],
  [63, 32, 8, 0.1, 0.4, 0.16, -0.1, [1066, 1070, -0.35]],
  [82, 36, 11, 0.106, 0.43, 0.18, -0.1, [1066, 1078, -0.3]],
  [90, 26, 6, 0.08, 0.3, 0.08, -0.12, [1080, 1030, -0.8]],
  [99, -8, 0, -0.02, -0.12, -0.16, -0.3, [1130, 800, -1.9]],
  [106, -8, 0, -0.015, -0.1, -0.12, -0.2, [1090, 900, -1.3]],
  [117, -4, 0, 0, -0.06, -0.04, 0, [876, 1110, -0.12]],
];
const base = (k) => { const [, x, y, tilt, neck, head] = k; return { body: { rotate: tilt, x, y }, neck, head }; };
let prior = null;
const order = [...KEYS.slice(1), KEYS[0]].map((k) => { const s = solve(rig, base(k)), a0 = k[3] + k[4] + k[5] + k[6], f = fit(s.joint("t0"), a0, k[7], k === KEYS[0] && prior); prior = f.c; if (f.miss > 2) console.warn("trunk misses at", k[0], f.miss); return [...k.slice(1, 7), ...f.c]; }), solved = [order.at(-1), ...order.slice(0, -1)];
/** A smooth way through the key moments that never overshoots one, closed on itself. */
const T = KEYS.map((k) => k[0]), K = T.length, gap = (i) => (T[(i + 1) % K] - T[i % K] + N) % N;
const slope = (j, i) => { const p = (i + K - 1) % K, h0 = gap(p), h1 = gap(i), d0 = (solved[i][j] - solved[p][j]) / h0, d1 = (solved[(i + 1) % K][j] - solved[i][j]) / h1; return d0 * d1 <= 0 ? 0 : (3 * (h0 + h1)) / ((2 * h1 + h0) / d0 + (h1 + 2 * h0) / d1); };
export const state = (f) => { let i = K - 1; for (let k = 0; k < K; k++) if (f >= T[k]) i = k; const h = gap(i), t = ((f - T[i] + N) % N) / h, n = (i + 1) % K; return solved[0].map((_, j) => { const a = solved[i][j], b = solved[n][j]; return a * (1 + 2 * t) * (1 - t) ** 2 + slope(j, i) * h * t * (1 - t) ** 2 + b * t * t * (3 - 2 * t) + slope(j, n) * h * t * t * (t - 1); }); };

const PLANT = { N: [[70, 1270], [520, 1270]], F: [[226, 1236], [640, 1238]] };
export const cheekAt = (f) => hump(f, 14, 32, 84, 92), flapAt = (f) => { const t = f - 92; return t <= 0 || t >= 20 ? 0 : t < 5 ? ease(t / 5) : t < 9 ? 1 - 1.25 * ease((t - 5) / 4) : t < 14 ? -0.25 + 0.35 * ease((t - 9) / 5) : 0.1 * (1 - ease((t - 14) / 6)); };
export function poseAt(f) {
  const [x, y, tilt, neck, head, root, ...c] = state(f), puff = cheekAt(f), flap = flapAt(f), late = flapAt(f - 1.5), breath = Math.sin((f / N) * Math.PI * 4), hush = hump(f, 58, 66, 80, 88);
  const hang = tilt + neck + head;   // ears hang from him: they give back part of the nod
  const quake = hump(f, 66, 70, 78, 80) * Math.sin(f * 2.1) * 0.012;
  let pose = { body: { rotate: tilt, x, y: y - breath * 1.5 }, belly: { sy: 1 + breath * 0.012 }, neck, head, cheek: { sx: 0.8 + 0.84 * puff, sy: 0.76 + 0.92 * puff, x: -4 * puff, y: 2 * puff, rotate: -0.5 * hang },
    ear: { rotate: -0.62 * hang - 0.16 * flap + 0.05 * hush + 0.015 * breath, sx: 1 - 0.58 * flap - 0.05 * hush, sy: 1 + 0.05 * flap }, rim: { rotate: -0.22 * late, sx: 1 - 0.12 * late }, lobe: { rotate: 0.2 * (late - flap) - 0.1 * late }, ear2: { rotate: -0.8 * hang + 0.7 * flap + 0.02 * breath } };
  for (let i = 0; i < LINKS; i++) pose["t" + i] = (i ? along(c, (i + 0.5) / LINKS) - along(c, (i - 0.5) / LINKS) : root + along(c, 0.5 / LINKS)) + quake * (i / LINKS);
  pose = reach(rig, pose, ["hipN", "kneeN"], PLANT.N[0], 1); pose = reach(rig, pose, ["hipF", "kneeF"], PLANT.F[0], 1);
  pose = reach(rig, pose, ["armN", "wristN"], PLANT.N[1], 1); pose = reach(rig, pose, ["armF", "wristF"], PLANT.F[1], 1);
  for (const j of ["kneeN", "kneeF", "wristN", "wristF"]) pose[j] = typeof pose[j] === "number" ? pose[j] : pose[j].rotate;
  for (const [foot, ...up] of [["footHN", "hipN", "kneeN"], ["footHF", "hipF", "kneeF"], ["footAN", "armN", "wristN"], ["footAF", "armF", "wristF"]]) { const turn = tilt + up.reduce((v, j) => v + (typeof pose[j] === "number" ? pose[j] : pose[j].rotate), 0); pose[foot] = -0.85 * turn; }
  return pose;
}
/** The same bones, moved sideways: his paint needs room beyond the left edge of the page. */
export const moved = (dx) => skeleton(Object.fromEntries(Object.entries(rig.joints).map(([n, j]) => [n, { ...j, at: [j.at[0] + dx, j.at[1]], tip: [rig.tips[n][0] + dx, rig.tips[n][1]] }])));
export const tipAt = (f) => solve(rig, poseAt(f)).tip("t" + (LINKS - 1));
