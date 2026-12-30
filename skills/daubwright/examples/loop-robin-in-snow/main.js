// A robin on a snowy branch: it breathes, looks round once, and the snow keeps coming.
import { bird, blob, createStage, limb, makeRng, rect, union } from "./engine/index.js";
import { hand } from "./engine/hand.js";

const W = 720, H = 720, SECONDS = 4, FPS = 12;
const stage = await createStage({ width: W, height: H, seed: "robin", paper: "#fbf4e4" }), h = hand(stage), paper = h.bare({ amount: 1.1 });

// Still things are painted once, on their own plane: a pale winter sky, a snow field, one branch.
const back = stage.plane("winter", { depth: 0 });
h.ground(back, rect(-30, -30, W + 60, H + 60), ["#f6dfae", "#f9e8c4", "#f0d09a"], { seed: "low sun", angle: -0.2, busy: 0.1, without: paper });
h.ground(back, blob([[-30, 560, 1], [180, 520], [420, 566], [W + 30, 510, 1], [W + 30, H + 30, 1], [-30, H + 30, 1]]), ["#ffffff", "#f8f1ea", "#ece8f2"], { seed: "snow field", angle: 0.05, busy: 0.1, chalk: 0, without: paper });
const branch = union([limb([[-40, 520], [180, 492], [420, 486], [640, 440], [760, 380]], [46, 38, 30, 20, 12]), limb([[520, 470], [590, 520], [650, 536]], [16, 11, 5])]);
h.thing(back, branch, ["#7a4e3a", "#8f6046", "#643c2e"], { seed: "branch", angle: 0.1, light: false });
back.wash([limb([[20, 494], [110, 480], [190, 474]], [8, 22, 8]), limb([[400, 466], [490, 452], [570, 440]], [6, 20, 6])], { color: ["#ffffff", "#f7f3ee"], patches: 0, mottle: 0.1, family: 0, rough: 0.8, seed: "snow on it" });

// One bird, four pictures. Only the breast and the head change; the feet stay where they are.
const robin = (plump, look) => (s) => {
  const b = bird({ x: 170, y: 300, height: 250, lean: 48, plump, look, leg: 0.12, neck: 0.01, tail: 0.3, beak: 0.07 }), all = union([b.body, b.neck, b.head], { smooth: 2 }), [cx, cy] = b.joints.shoulder;
  s.stroke(b.legs, { color: "#7a4e3a", width: 7, tooth: 0.2, seed: "legs" });
  h.thing(s, b.tail, ["#8a6248", "#75503c"], { seed: "tail", light: false });
  h.subject(s, all, { color: ["#a77c5a", "#b98d68"], seed: "coat", light: false, free: 0.6 });
  s.wash(b.belly, { color: ["#fbf0dc", "#f4e2c8"], patches: 0, mottle: 0.2, seed: "belly", within: b.body });
  const red = blob([[cx + 2, cy - 40], [cx + 52, cy - 44], [cx + 70, cy - 4], [cx + 66, cy + 46], [cx + 34, cy + 62], [cx + 6, cy + 26]]);
  s.wash(red, { color: ["#e2622f", "#ec7a3e"], patches: 0, rough: 0.7, seed: "breast", within: all });
  h.rub(s, red, "#f59a58", { seed: "breast chalk", angle: 1.1, press: 0.6, film: 0, width: 8, within: all });
  h.subject(s, b.wing, { color: ["#8a6248", "#9c7152"], seed: "wing", light: "#c9a078", free: 0.6 });
  h.thing(s, [b.beak.upper, b.beak.lower], ["#5a4436"], { seed: "beak", light: false });
  s.dabs([[...b.eye]], { color: "#241812", size: 15, squash: 0.95, tooth: 0, seed: "eye" });
};
const actor = stage.actor({
  plane: stage.plane("bird", { depth: 1 }), at: [330, 482],
  sheet: { box: { w: 360, h: 330 }, anchor: [170, 300], boil: 2, poses: { out: robin(1.42, 0), half: robin(1.47, 0), full: robin(1.52, 0), look: robin(1.47, -16) } },
  clips: { breathe: { poses: ["out", "half", "full", "half", "out", "half", "look", "look"], holds: 6, repeat: true } },
});
actor.play("breathe");

// Each flake falls a whole number of times in the loop, so the last frame leads into the first.
const flake = stage.layer({ w: 20, h: 20, seed: "flake" }); flake.dabs([[10, 10]], { color: "#ffffff", size: 14, squash: 0.85, tooth: 0.2 });
const air = stage.plane("snow", { depth: 2 }), r = makeRng("flakes"), flakes = Array.from({ length: 34 }, (_, i) => ({ x: r.range(10, W - 10), from: r(), falls: i % 3 ? 1 : 2, drift: r.range(8, 26), sprite: air.sprite(flake, { anchor: [10, 10], scale: r.range(0.5, 1.2) }) }));
stage.loop({ seconds: SECONDS, fps: FPS, update({ phase }) {
  for (const f of flakes) { const t = (f.from + phase * f.falls) % 1; f.sprite.x = f.x + Math.sin((t + f.from) * Math.PI * 2) * f.drift; f.sprite.y = -20 + t * (H + 40); }
} }).play();
