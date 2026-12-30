// The Fireflies Walked Him Home, moving: a small bear is alone in the night wood. The fireflies come together in the shape he knows best, she bends to touch him, and they go back to the trees.
import { arc, blob, bounds, createStage, curve, ellipse, limb, makeRng, poly, quadruped, rect, scatter, skins, union } from "./engine/index.js";
import { hand } from "./engine/hand.js";

const W = 1000, H = 1000, FPS = 12, SECONDS = 8;
const stage = await createStage({ width: W, height: H, seed: "firefly-bear", paper: "#efe9cf" }), h = hand(stage), bare = h.bare({ amount: 0.9, seed: "torn" });
const line = "#06231f", gold = ["#ffe27a", "#fff3b8", "#fbc944"], s = stage.plane("wood", { depth: 0 });

h.ground(s, rect(-30, -30, W + 60, H + 60), ["#12463c", "#18564a", "#0d3831"], { seed: "night wood", angle: 1.3, busy: 0.05, chalk: 0.1, without: bare });
s.wash(ellipse(470, 560, 420, 330), { color: "#2f7d5c", soft: 90, opacity: 0.7, patches: 0, seed: "their light" });
const trunk = (x, w, lean, c, id, foot) => h.thing(s, limb([[x + lean, -40], [x + lean * 0.4, foot / 2], [x, foot - 50], [x + w * 0.1, foot]], [w * 0.75, w * 0.85, w, w * 1.7], { cap: 0 }), c, { seed: "trunk" + id, angle: 1.5, light: false, without: bare });
[[90, 34], [236, 24], [404, 30], [560, 22], [726, 32], [842, 24]].forEach(([x, w], i) => trunk(x, w, (i % 3 - 1) * 16, ["#1d6553", "#236f5b"], "far" + i, 790));
h.ground(s, blob([[-30, 800, 1], [300, 776], [640, 800], [W + 30, 770, 1], [W + 30, H + 30, 1], [-30, H + 30, 1]]), ["#1b5a42", "#26704e", "#114636", "#3a8558"], { seed: "forest floor", angle: 0.03, busy: 0.55, chalk: 0.6, without: bare });

{ const s = stage.plane("ferns", { depth: 6 });
const gr = makeRng("ferns");
[[70, 980, 9], [250, 960, 7], [470, 990, 9], [930, 984, 9]].forEach(([x, y, n], i) => s.stroke(Array.from({ length: n }, (_, k) => { const t = k / n - 0.5, l = 40 + 44 * gr(); return curve([[x + t * 60, y], [x + t * 90, y - l * 0.6], [x + t * 150, y - l]]); }), { color: i % 2 ? "#6fb27a" : "#3f9468", width: 8, pressure: 0.7, tooth: 0.9, taper: 0.5, seed: "ferns" + i }));
}
h.rub(s, blob([[720, 912], [850, 898], [980, 912], [950, 936], [740, 936]]), line, { seed: "his shadow", angle: 0, press: 0.75 });

// Her, as a set of bows: 0 is her head high, BOWS - 1 is her muzzle on his.
const BOWS = 7, mix = (a, b, t) => a + (b - a) * t;
const sheBows = Array.from({ length: BOWS }, (_, i) => { const t = i / (BOWS - 1); return quadruped({ x: 380, y: 850, height: 410, build: { like: "bear" }, stance: { like: "walk", neck: mix(40, -76, t), nose: mix(-30, -56, t), pitch: mix(0, -10, t) }, facing: 1 }); });
const whole = (m) => union([m.body, m.neck, m.head, m.earNear, m.earFar, m.frontNear, m.hindNear, m.feet.frontNear, m.feet.hindNear]);
const paintHer = (m) => (s) => {
  const her = whole(m);
  [union([m.frontFar, m.feet.frontFar]), union([m.hindFar, m.feet.hindFar])].forEach((l, i) => s.wash(l, { color: "#b98435", soft: 14, opacity: 0.6, patches: 0, family: 0, seed: "far glow" + i }));
  s.wash([her], { color: ["#f0b23c", "#e39a34", "#f7c654"], soft: 12, opacity: 0.85, patches: 0, family: 0, seed: "warmth of her" });
  h.rub(s, her, "#f6cf52", { seed: "her side", angle: 0.35, press: 0.62, film: 0.12, width: 13, within: her });
  s.contour(her, { color: "#ffe27a", width: 8, breaks: 0.35, tooth: 0.9, slip: 8, wobble: 7, seed: "her outline" });
  s.stroke(curve([[m.eye[0] - 14, m.eye[1] - 2], [m.eye[0], m.eye[1] + 9], [m.eye[0] + 14, m.eye[1] - 1]]), { color: "#7a4a10", width: 8, tooth: 0.2, seed: "her kind eye" });
  s.dabs([[m.nose[0] - 6, m.nose[1]]], { color: "#7a4a10", size: 26, squash: 0.75, tooth: 0.1, seed: "her nose" });
};
const one = (poses) => Object.fromEntries(Object.keys(poses).map((n) => [n, { poses: [n], holds: 1, repeat: true }]));
const herPoses = Object.fromEntries(sheBows.map((m, i) => ["b" + i, paintHer(m)]));
const her = stage.actor({ plane: stage.plane("her", { depth: 2 }), at: [0, 0], sheet: { box: { w: W, h: H }, anchor: [0, 0], boil: 2, poses: herPoses }, clips: one(herPoses) });
const warm = stage.layer({ w: 1500, h: 1300, seed: "warm" }); warm.wash(ellipse(750, 650, 330, 200), { color: "#e8a23a", soft: 90, patches: 0, mottle: 0, pooling: 0, family: 0, seed: "glow of her" });
const glow = stage.plane("glow", { depth: 1 }).sprite(warm, { x: 390, y: 640, anchor: [750, 650], opacity: 0 });

// Him. He starts with his head down.
const cub = (neck, nose, shut) => (s) => {
  const c = quadruped({ x: 850, y: 920, height: 142, build: { like: "bear", head: 0.62 }, stance: { like: "walk", neck, nose }, facing: -1 });
  h.subject(s, [union([c.frontFar, c.feet.frontFar]), union([c.hindFar, c.feet.hindFar])], { color: ["#4a2a22"], line, seed: "cub far", light: false });
  h.subject(s, union([c.body, c.neck, c.head, c.earNear, c.earFar, c.frontNear, c.hindNear, c.feet.frontNear, c.feet.hindNear, c.tail]), { color: ["#7c4630", "#8f5638", "#683828"], line, seed: "cub", light: "#f2b45a", free: 0.6, width: 6 });
  if (shut) s.stroke(curve([[c.eye[0] - 7, c.eye[1] - 1], [c.eye[0], c.eye[1] + 5], [c.eye[0] + 7, c.eye[1] - 1]]), { color: "#120a08", width: 4.5, tooth: 0.1, seed: "cub lid" });
  else s.dabs([[...c.eye]], { color: "#120a08", size: 9, squash: 0.95, tooth: 0, seed: "cub eye" });
  s.dabs([[c.nose[0] + 3, c.nose[1]]], { color: "#120a08", size: 13, squash: 0.8, tooth: 0, seed: "cub nose" });
};
const cubPoses = { low: cub(-10, -50), lowShut: cub(-10, -50, true), mid: cub(22, -20), up: cub(50, 20), high: cub(60, 45), held: cub(60, 45, true) };
const him = stage.actor({ plane: stage.plane("him", { depth: 3 }), at: [0, 0], sheet: { box: { w: W, h: H }, anchor: [0, 0], boil: 2, poses: cubPoses }, clips: one(cubPoses) });
const HIS = [[0, "low"], [10, "lowShut"], [12, "low"], [22, "mid"], [25, "up"], [44, "high"], [51, "held"], [68, "high"], [76, "up"], [90, "mid"], [93, "low"]];

// The fireflies: each has a place in her and a place in the wood.
const r = makeRng("fly"), TAU = Math.PI * 2, clamp = (v) => Math.max(0, Math.min(1, v)), ease = (t) => t * t * (3 - 2 * t);
const m0 = sheBows[0], places = [...scatter(whole(m0), 150, { gap: 17, seed: "flies" }), ...scatter(union([m0.frontFar, m0.feet.frontFar]), 9, { gap: 15, seed: "f1" }), ...scatter(union([m0.hindFar, m0.feet.hindFar]), 9, { gap: 15, seed: "f2" })];
const ang = (m) => Math.atan2(m.nose[1] - m.eye[1], m.nose[0] - m.eye[0]);
const carried = (p, i) => { const m = sheBows[i], w = clamp((p[0] - 540) / 130) * (p[1] < 660 ? 1 : 0), a = ang(m) - ang(m0), dx = p[0] - m0.eye[0], dy = p[1] - m0.eye[1], c = Math.cos(a), q = Math.sin(a); return [mix(p[0], m.eye[0] + dx * c - dy * q, w), mix(p[1], m.eye[1] + dx * q + dy * c, w)]; };
const air = stage.plane("air", { depth: 4 }), dots = [7, 10, 13].flatMap((size, k) => gold.map((color, j) => { const l = stage.layer({ w: 30, h: 30, seed: "dot" + k + j }); l.dabs([[15, 15]], { color, size, squash: 0.85, tooth: 0.2, seed: "f" + k + j }); return l; }));
const flies = places.map((p) => ({ at: sheBows.map((_, i) => carried(p, i)), home: [r.range(40, 960), r.range(110, 760)], t: r(), n: r.pick([1, 2]), beat: r.pick([2, 3, 4]), late: r() * 8 + (1 - clamp((p[1] - 400) / 450)) * 9, off: r() * 9, curl: r.range(-90, 90), sprite: air.sprite(dots[Math.floor(r() * dots.length)], { x: 0, y: 0, anchor: [15, 15] }) }));
stage.loop({ seconds: SECONDS, fps: FPS, update({ frame, phase }) {
  const bow = Math.round((BOWS - 1) * (ease(clamp((frame - 41) / 9)) - ease(clamp((frame - 66) / 8)))), here = ease(clamp((frame - 20) / 14)) * (1 - ease(clamp((frame - 77) / 9)));
  her.play("b" + bow); her.opacity = here; her.visible = here > 0; glow.opacity = 0.55 * here;
  him.play(HIS.findLast(([f]) => frame >= f)[1]);
  for (const f of flies) {
    const e = ease(clamp((frame - 5 - f.late) / 14)) * (1 - ease(clamp((frame - 74 - f.off * 0.7) / 14))), a = (phase * f.n + f.t) * TAU, x = f.home[0] + 16 * Math.sin(a), y = f.home[1] + 14 * Math.cos(a), g = f.at[bow], arch = Math.sin(e * Math.PI) * f.curl;
    f.sprite.x = mix(x, g[0], e) + arch * 0.5; f.sprite.y = mix(y, g[1], e) - Math.abs(arch); f.sprite.opacity = 0.68 + 0.32 * Math.sin((phase * f.beat + f.t) * TAU);
  }
} }).play();
