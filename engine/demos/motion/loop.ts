// A fox trots along a piano that never ends. Half way the paint blows off her and she is only a crayon line; then it comes back.
import { ease, timeline, wander, wave } from "../../src/motion/index.ts";
import { blob, createStage, curve } from "../../src/index.ts";
import type { Hex } from "../../src/types.ts";
import { crane, fox } from "./animals.ts";
import { coral, cream, ground, line } from "./hand.ts";

const width = 800, height = 560, seconds = 4, fps = 12, frames = seconds * fps, FLOOR = 424;
const stage = await createStage({ width, height, seed: "fox-on-keys", paper: "#fbf0e0" });
ground(stage.plane("wall", { depth: 0 }), { x: 14, y: 14, w: width - 28, h: 420, seed: "wall", base: ["#e9c27c", "#f0cf93", "#f3dcb0"], lobes: [["#d9a95f", "#e6bd78"], ["#b9bfc6", "#cdcfce"], ["#f2d8b4", "#f7e6cc"], ["#c79a8b", "#d9b3a0"], ["#9fb2cb", "#b7c4d3"]], chalk: [cream, cream, "#e79a86"], lines: [cream, "#e58a7c", "#a9b8e0", cream], lobeCount: 11 });

const runner = fox(stage, 1, { steps: 9, angle: Math.PI }), LENGTH = runner.stride * (frames / 8), octaves = Math.max(1, Math.round(LENGTH / 96 / 7)), count = octaves * 7, KW = LENGTH / count, copies = Math.ceil((width + KW * 2) / LENGTH) + 1;
const keys = stage.plane("keys", { depth: 1 }), sharps = stage.plane("sharps", { depth: 2 }), H = 190;
const white = Array.from({ length: 4 }, (_, i) => {
  const layer = stage.layer({ w: KW + 24, h: H, seed: "key" + i }), top = blob([[13, 12, 1], [KW + 9, 10, 1], [KW + 11, 96, 1], [12, 98, 1]]), front = blob([[12, 98, 1], [KW + 11, 96, 1], [KW + 10, H, 1], [13, H, 1]]);
  layer.wash(top, { color: ["#e9e2d2", "#f6efe1", "#fdf8ee"], opacity: 1, patches: 0.7, mottle: 0.9, pooling: 0.4, rough: 0.7, seed: "top" + i }).wash(front, { color: ["#a9b0bd", "#c3c6cc"], opacity: 1, patches: 0.6, rough: 0.7, seed: "front" + i });
  if (i % 2) layer.hatch(blob([[22, 30], [KW - 6, 24], [KW - 14, 80], [30, 74]]), { within: top, color: "#c9b6cf", width: 11, spacing: 9, angle: 0.2, pressure: 0.42, tooth: 0.85, scribble: 0.6, seed: "rub" + i });
  return layer.stroke(curve([[KW + 10, 14], [KW + 11, 96], [KW + 10, H]]), { color: line, width: 4, tooth: 0.45, seed: "gap" + i }).stroke(curve([[16, 99], [KW * 0.5, 95], [KW + 8, 98]]), { color: line, width: 3.4, tooth: 0.5, seed: "lip" + i });
});
const black = [0, 1].map((i) => { const layer = stage.layer({ w: 70, h: 90, seed: "sharp" + i }), shape = blob([[14, 8, 1], [54, 6, 1], [57, 66, 1], [12, 68, 1]]); return layer.wash(shape, { color: ["#3b4468", "#4d5780"], opacity: 1, patches: 0.8, rough: 0.35, seed: "s" + i }).hatch(blob([[20, 14], [34, 12], [32, 56], [20, 58]]), { within: shape, color: "#b9c3e0", width: 7, spacing: 6, angle: 1.4, pressure: 0.45, tooth: 0.8, seed: "shine" + i }); });
const all = Array.from({ length: count * copies }, (_, i) => ({ i, key: keys.sprite(white[(i * 7) % 4]!, { anchor: [12, 12] }), sharp: [0, 1, 3, 4, 5].includes(i % 7) ? sharps.sprite(black[i % 2]!, { anchor: [35, 8] }) : null }));

const play = stage.plane("play", { depth: 3 }), hero = stage.actor({ ...runner, plane: play, at: [392, FLOOR] }), flier = stage.actor({ ...crane(stage, 1, 24), plane: play, at: [590, 150] }), drifting = wander("crane");
const tune = stage.plane("tune", { depth: 2.5 }), staves: [Hex, number][] = [[cream, 0], [coral, 16], [cream, 33]];
const act = timeline({ seconds, tracks: { paint: [[0.9, 1], [1.6, 0, ease.inOut], [2.3, 0], [3.1, 1, ease.inOut]], to: [[0, 0], [2, 1, ease.inOut]], from: [[1.9, 0], [3.9, 1, ease.inOut]] } });

stage.loop({ seconds, fps, update({ phase, seconds: now }) {
  for (const { i, key, sharp } of all) {
    const x = ((i * KW - phase * LENGTH) % (LENGTH * copies) + LENGTH * copies) % (LENGTH * copies) - KW * 2, middle = x + KW / 2, near = Math.min(Math.abs(middle - hero.x + 78), Math.abs(middle - hero.x - 74)), press = Math.max(0, 1 - near / (KW * 0.75));
    key.x = Math.round(x); key.y = FLOOR - 34 + Math.round(press * 9); key.visible = x < width + 20;
    if (sharp) { sharp.x = Math.round(x + KW); sharp.y = FLOOR - 42; sharp.visible = key.visible; }
  }
  const { paint, from, to } = act.at(now);
  hero.paint = paint; hero.y = FLOOR + 8 + Math.round(wave(phase, 1) * 2);
  flier.x = 590 + drifting(phase) * 40; flier.y = 160 + drifting(phase, 0.3) * 22;
  tune.live((s) => { if (to > from) for (const [color, y] of staves) s.stroke(curve([[250, 330 + y], [190, 290 + y], [130, 330 + y * 1.1], [96, 270 + y], [150, 200 + y * 0.8], [70, 150 + y], [10, 180 + y]]), { color, width: 5, tooth: 0.6, pressure: 0.85, taper: 0.5, seed: "stave" + y, from, to }); });
} }).play();
