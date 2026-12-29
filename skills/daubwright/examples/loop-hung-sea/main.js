// The sea, hung out to dry: one sheet on the line still has its boat on it.
import { blob, createStage, curve, limb, poly } from "./engine/index.js";
import { hand } from "./engine/hand.js";

const W = 720, H = 720, SECONDS = 4, FPS = 12, line = "#2d3560";
const stage = await createStage({ width: W, height: H, seed: "wash day", paper: "#f7f0df" }), h = hand(stage), paper = h.bare({ amount: 1.2 });

// A sunlit yard wall, close up and nearly flat: a calm yellow, so the only depth is in the cloth.
const back = stage.plane("yard", { depth: 0 });
h.ground(back, blob([[-30, -30, 1], [W + 30, -30, 1], [W + 30, 600, 1], [340, 612], [-30, 596, 1]]), ["#ecd08a", "#f3dfae", "#dcb96f", "#e9cfa9"], { seed: "wall", angle: -0.5, busy: 0.15, without: paper });
h.ground(back, blob([[-30, 610, 1], [380, 622], [W + 30, 612, 1], [W + 30, H + 30, 1], [-30, H + 30, 1]]), ["#b28d80", "#c7a596", "#94707a"], { seed: "stones", busy: 0.5, without: paper });
h.rub(back, blob([[210, 640], [560, 634], [600, 664], [380, 684], [200, 668]]), "#5a6da0", { seed: "puddle", angle: 0.04, press: 0.7, film: 0.5 });
h.loose(back, curve([[-10, 128], [180, 150], [360, 158], [560, 148], [730, 118]]), line, { width: 5, press: 0.9, seed: "rope" });

// The sheet, hanging in three positions; each keeps its paint seeds, so only the cloth moves.
const sheet = (sway) => (s) => {
  const x = (u, v) => 60 + u * 380 + sway * v * v * 34, y = (u, v) => 34 + v * 400 + Math.sin(u * 7 + sway) * 10 * v, at = (u, v) => [x(u, v), y(u, v)];
  const cloth = blob([[...at(0, 0), 1], at(0.5, 0.03), [...at(1, 0), 1], at(1.02, 0.5), [...at(0.99, 1), 1], at(0.66, 0.96), at(0.34, 1.03), [...at(0.01, 0.98), 1], at(-0.02, 0.5)]);
  h.subject(s, cloth, { color: ["#5f8cb0", "#86aebf", "#3f6a9c"], line, seed: "cloth", angle: 1.4, light: "#e4efe9", shade: blob([at(0.72, 0.1), at(0.98, 0.1), at(0.98, 0.9), at(0.8, 0.86)]) });
  for (const [i, v] of [0.42, 0.6, 0.8].entries()) h.loose(s, curve([at(0.06, v), at(0.28, v - 0.05), at(0.5, v), at(0.72, v - 0.04), at(0.95, v + 0.01)]), "#eef5ee", { seed: "wave" + i, width: 6, within: cloth });
  const [bx, by] = at(0.4, 0.5);
  h.subject(s, [poly([[bx, by - 66], [bx + 44, by - 14], [bx, by - 12]]), blob([[bx - 44, by - 6, 1], [bx + 50, by - 8, 1], [bx + 30, by + 18], [bx - 24, by + 18]])], { color: ["#f6ead0", "#e9d2a8"], line, seed: "boat", width: 4 });
  s.wash([limb([at(0.12, -0.05), at(0.125, 0.05)], [13, 11]), limb([at(0.88, -0.05), at(0.875, 0.05)], [13, 11])], { color: ["#c9654a", "#a94a3f"], seed: "pegs" });
};
const cloth = stage.actor({
  plane: stage.plane("line", { depth: 1 }), at: [120, 122],
  sheet: { box: { w: 530, h: 500 }, anchor: [0, 0], boil: 1, poses: { left: sheet(-1), half: sheet(-0.4), rest: sheet(0.2), right: sheet(1) } },
  clips: { sway: { poses: ["left", "half", "rest", "right", "rest", "half"], holds: 8, repeat: true } },
});
cloth.play("sway");

// Drips: the same drop at even shares of the loop.
const drop = stage.layer({ w: 14, h: 20, seed: "drop" }); drop.wash(blob([[7, 1, 1], [12, 13], [7, 19], [2, 13]]), { color: ["#3f6a9c", "#86aebf"] });
const wet = stage.plane("drips", { depth: 2 }), drips = [0, 1, 2, 3].map((i) => ({ i, sprite: wet.sprite(drop, { x: 230 + i * 92 + (i % 2) * 24, anchor: [7, 10] }) }));

stage.loop({ seconds: SECONDS, fps: FPS, update({ phase }) {
  for (const { i, sprite } of drips) { const t = (phase * 2 + i * 0.27) % 1; sprite.y = 566 + t * t * 92; sprite.opacity = t < 0.08 ? t / 0.08 : t > 0.9 ? 0 : 1; }
} }).play();
