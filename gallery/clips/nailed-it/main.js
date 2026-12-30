// Nailed it: a chameleon tries on stripes, spots and flowers, settles for green, and is quite sure nobody can see him.
import { blob, ellipse, film } from "./engine/index.js";
import { hand } from "./engine/hand.js";
import { EYE, H, W, branchShape, clothEdge, headShape, paintBranch, paintCloth, paintLids, paintLine, paintShadow, paintSkin, paintWall } from "./paint.js";

const clamp = (v) => Math.max(0, Math.min(1, v)), ease = (t) => t * t * (3 - 2 * t), hump = (t, a, b, c, d) => ease(clamp((t - a) / (b - a))) * (1 - ease(clamp((t - c) / (d - c)))), st = (a, b, v) => ease(clamp((v - a) / (b - a)));
const SECONDS = 8, sheet = (paint, o) => ({ w: W, h: H, paint, ...o });
const INK = { stripes: ["#f39a1e", "#0c8f95"], spots: ["#ea2f80", "#fdebc6"], flowers: ["#1ba9a6", "#f0388a"], green: ["#58a92f", "#93d34b"] };
const cast = {
  wall: sheet((s, h) => paintWall(s, h, h.bare({ amount: 1, seed: "torn" }))), cloth: sheet(paintCloth), line: sheet(paintLine), branch: sheet(paintBranch),
  shadow: sheet((s) => { paintShadow(s); s.wash(branchShape, { color: ["#7a1458", "#5d1450"], patches: 0, rough: 0.5, seed: "branch shadow" }); }),
  skin: sheet((s, h, { name }) => paintSkin(s, h, name)), lids: sheet((s, h, { state }) => paintLids(s, state)),
  drop: { w: 60, h: 60, anchor: [30, 14], paint(s, h, { color }) { s.oil(blob([[30, 12, 1], [38, 32], [36, 43], [30, 47], [23, 43], [22, 32]]), { color, flow: 1.57, width: [5, 9], length: [14, 30], edge: 1, ridge: 0.9, seed: "drop" }); s.dabs([[27, 37]], { color: "#fffdf2", size: 5, seed: "drop light" }); } },
  splat: { w: 60, h: 60, anchor: [30, 14], paint(s, h, { color }) { s.oil(ellipse(30, 16, 18, 6), { color, flow: 0, width: [4, 8], length: [12, 24], edge: 2, seed: "splat" }); } },
};
// Seconds. Each colour starts at his nose; the last is home.
const TRY = [[0.3, 1.95, "green", "stripes"], [2.15, 3.7, "stripes", "spots"], [3.9, 5.35, "spots", "flowers"], [5.4, 6.55, "flowers", "green"]];
const skinAt = (t) => { const now = TRY.findLast(([a]) => t >= a); if (!now || t >= now[1]) return [now ? now[3] : "green"]; const p = (t - now[0]) / (now[1] - now[0]); return [now[2], { name: "skin", params: { name: now[3] }, at: 0.5 * p + 0.5 * p * p, from: [176, 646] }]; };
// Where each eye points: seconds, across, up and down. They have separate opinions.
const track = (keys) => (t) => { let i = keys.findLastIndex(([a]) => t >= a); if (i < 0) i = 0; const a = keys[i], b = keys[Math.min(keys.length - 1, i + 1)], m = b === a ? 0 : ease(clamp((t - b[0] + 0.14) / 0.14)); return [a[1] + (b[1] - a[1]) * m, a[2] + (b[2] - a[2]) * m]; };
const REST = [-0.12, 0.12];
const nearLook = track([[0, 0.62, -0.42], [0.42, -0.5, 0.3], [0.8, 0.1, 0.5], [1.15, 0.66, 0.34], [1.62, 0.6, -0.5], [2.02, 0.68, 0.1], [2.3, -0.5, 0.3], [2.85, 0.6, 0.4], [3.4, 0.66, -0.35], [3.72, 0.3, 0.58], [4.05, -0.45, 0.35], [4.6, 0.66, 0.3], [5.08, 0.64, -0.5], [5.42, -0.6, 0], [5.75, 0.3, 0.45], [6.15, ...REST], [7.55, ...REST], [7.86, 0.62, -0.42]]);
const farLook = track([[0, ...REST], [0.34, -0.3, 0.4], [0.95, -0.6, -0.2], [1.5, -0.62, 0.3], [1.86, 0.2, -0.62], [2.25, -0.3, 0.4], [2.7, -0.62, -0.1], [3.3, -0.4, -0.55], [3.62, -0.6, 0.3], [4.0, -0.2, 0.3], [4.5, -0.6, 0.2], [5.0, 0.1, -0.62], [5.36, -0.62, 0.1], [5.85, -0.3, 0.3], [6.2, ...REST]]);
const lidAt = (t, wake) => (t >= wake || t < 6.38 ? (t >= wake && t < wake + 0.09 ? "half" : "open") : t < 6.48 ? "half" : "shut");
const farLid = (t) => (t < 0.12 ? "shut" : t < 0.2 ? "half" : t < 6.46 ? "open" : t < 6.56 ? "half" : "shut");
// Wet paint drips: from the chin and the belly on to the branch, from the bend of the tail off the page. Seconds after each colour starts.
const DROPS = [[0.52, 330, 768, 930], [0.78, 610, 838, 952], [0.92, 742, 826, 958], [1.36, 962, 1338, 1560]];
const drops = TRY.flatMap(([a, b, , n], q) => DROPS.map(([late, x, y, stop], i) => ({ at: a + late * (b - a) / 1.6, x: x + (q % 2 ? 14 : -9) * (i + 1) / 2, y, stop, color: INK[n][(i + q) % 2] })));

/** Turn an eye in its socket, as if the painted turret were a ball. */
const ball = ([x, y, r], [yaw, pitch]) => ([u, v]) => { const a = (u - x) / r, b = (v - y) / r, q = Math.hypot(a, b); if (q >= 0.995) return [u, v]; const hold = 1 - st(0.62, 1, q), z = Math.sqrt(1 - q * q), A = yaw * hold, B = pitch * hold, X = a * Math.cos(A) + z * Math.sin(A), Z = z * Math.cos(A) - a * Math.sin(A); return [X * r + x, (b * Math.cos(B) + Z * Math.sin(B)) * r + y]; };

function story({ now: t, put, group }) {
  const phase = t / SECONDS, push = TRY.reduce((v, [a, b]) => v + hump(t, a - 0.12, a + 0.3, b - 0.9, b - 0.3), 0), look = hump(t, 1.35, 1.6, 1.95, 2.2) - hump(t, 3.2, 3.45, 3.75, 4) + hump(t, 4.8, 5.05, 5.35, 5.6), settle = hump(t, 6.05, 6.5, 7.5, 7.98), awake = 1 - hump(t, 6.05, 6.5, 7.45, 7.95);
  const rock = awake * 9 * Math.sin(phase * 6.2832 * 5), nod = -0.05 * push + 0.075 * look + 0.055 * settle, puff = 0.028 * push - 0.012 * settle, sink = 9 * settle - 5 * push, curl = awake * 0.045 * Math.sin(phase * 6.2832 * 5 - 1.1) + 0.05 * settle;
  // Head on its neck, ribs, weight over the feet, tail: feet never leave the branch.
  const pose = ([x, y]) => {
    let X = x, Y = y; const side = (x - 470) * 0.94 + (y - 600) * 0.33, m = (1 - st(-70, 60, side)) * (1 - st(770, 850, y)) * nod, cn = Math.cos(m), sn = Math.sin(m), hx = x - 478, hy = y - 640; X = 478 + hx * cn - hy * sn; Y = 640 + hx * sn + hy * cn;
    const gx = x - 690, gy = y - 640, g = puff * Math.exp(-(gx * gx / 80000 + gy * gy / 42000)); X += gx * g; Y += gy * g * 1.4;
    const high = 1 - st(660, 925, y); X += rock * high; Y += sink * high;
    const a = curl * Math.max(st(955, 1020, x) * st(700, 900, y), st(1012, 1060, y)), c = Math.cos(a), s = Math.sin(a), tx = X - 1012, ty = Y - 700; return [1012 + tx * c - ty * s, 700 + tx * s + ty * c];
  };
  const T = phase * 6.28318, wind = ([x, y]) => { const free = st(110, 1200, y), a = x * 0.0105 - T * 2 + y * 0.0016, b = x * 0.0061 + T + y * 0.0031; return [x + free * (1 - st(960, 1190, x)) * (9 * Math.sin(a) + 7 * Math.sin(b)), y + free * (7 * Math.cos(a) + 5 * Math.sin(b + 1))]; };
  put("wall");
  put("cloth", { bend: wind });
  put("line");
  group({ bend: wind, opacity: 0.62 }, () => put("shadow", { clip: clothEdge, bend: (p) => { const q = pose(p); return [q[0] + 58, q[1] + 66]; } }));
  put("branch");
  const [name, soak] = skinAt(t), skin = soak ? { soak } : {};
  group({ bend: pose }, () => {
    put("skin", skin, { name });
    for (const [k, look, state] of [["far", farLook(t), farLid(t)], ["near", nearLook(t), lidAt(t, 7.55)]]) {
      const [x, y, r] = EYE[k], bend = ball(EYE[k], look), clip = ellipse(x, y, r - 1);
      put("skin", { ...skin, clip, bend }, { name }); put("lids", { clip, bend }, { state });
      if (k === "far") put("skin", { ...skin, clip: headShape }, { name });
    }
  });
  for (const { at, x, y, stop, color } of drops) {
    const e = t - at, swell = ease(clamp(e / 0.28)), f = Math.max(0, e - 0.28), down = 0.28 + Math.sqrt(Math.max(0, stop - y) / 1500); if (e <= 0) continue;
    if (e < down) put("drop", { x, y: y - 12 + 10 * swell + 1500 * f * f, scale: [0.35 + 0.65 * swell - Math.min(0.2, f), 0.3 + 0.7 * swell + Math.min(0.5, f * 1.6)] }, { color });
    else if (stop < 1500) put("splat", { x, y: stop, opacity: 1 - ease(clamp((e - down - 0.25) / 0.6)), scale: [0.6 + 0.4 * clamp((e - down) / 0.1), 1] }, { color });
  }
}
film({ width: W, height: H, seconds: SECONDS, poses: 24, seed: "nailed it", paper: "#fbf0da", grain: 0, repeat: true, hand, cast, story });
