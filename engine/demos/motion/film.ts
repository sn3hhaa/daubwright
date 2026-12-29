// The shop where colours are kept. Everything in it has gone to bare paper; the keeper lifts her lantern and they come back one by one.
import { ease, pigments, scenes, speech, timeline, wander } from "../../src/motion/index.ts";
import { blob, createStage, curve, ellipse, makeRng } from "../../src/index.ts";
import type { Hex, Surface } from "../../src/types.ts";
import { keeper } from "./animals.ts";
import { cream, ground, line } from "./hand.ts";

const width = 960, height = 640, fps = 12, FLOOR = 520, stage = await createStage({ width, height, seed: "colour-keeper", paper: "#fbf0e0" });

const stair = stage.plane("stair wall", { depth: 0, parallax: 0.6, area: { x: 0, y: 0, w: 1100, h: height } }), stairFloor = stage.plane("stair floor", { depth: 1, area: { x: 0, y: 0, w: 1100, h: height } }), stairPlay = stage.plane("stair play", { depth: 2 });
ground(stair, { x: 10, y: 10, w: 1080, h: 510, seed: "stair", base: ["#5f6f9c", "#7180a6", "#8795b5"], lobes: [["#4d5b88", "#5f6f9c"], ["#9a93b8", "#b0a6c4"], ["#7f93ae", "#9fb0c2"], ["#6d74a0", "#8a8fb4"]], chalk: ["#c9d3ea", "#e8dcc8"], lines: ["#f0909d", "#e8dcc8", "#c9d3ea"], lobeCount: 10 });
for (const [i, x] of [180, 470, 790].entries()) { const frame = blob([[x - 62, 120, 1], [x + 58, 126, 1], [x + 64, 292, 1], [x - 58, 288, 1]]); stair.wash(frame, { color: ["#d8d5cf", "#efe6d6"], opacity: 0.95, rough: 0.8, patches: 0.7, blooms: 2, seed: "empty" + i }); stair.contour(frame, { color: line, width: 5, tooth: 0.45, breaks: 0.14, seed: "frame" + i }); }
ground(stairFloor, { x: 8, y: 494, w: 1084, h: 136, seed: "stair floor", base: ["#a98a6a", "#bda184"], lobes: [["#8f7560", "#a98a6a"], ["#cdb79c", "#d9c8b0"]], chalk: ["#4d5b88", cream], lobeCount: 5 });

const room = stage.plane("shop wall", { depth: 0.1 }), shelf = stage.plane("shop shelves", { depth: 1.1 }), play = stage.plane("shop play", { depth: 2.1 }), words = stage.plane("words", { depth: 5, parallax: 0 });
ground(room, { x: 12, y: 12, w: width - 24, h: 500, seed: "shop", base: ["#efd6b2", "#f6e4ca", "#f9ecd9"], lobes: [["#e8c79d", "#f0d6b4"], ["#d5cfca", "#e3ded6"], ["#f3dcc0", "#faeeda"]], chalk: [cream, "#e8c79d"], lobeCount: 7 });
ground(shelf, { x: 10, y: 488, w: width - 20, h: 142, seed: "shop floor", base: ["#c2b49c", "#d3c8b4"], lobes: [["#a99b86", "#c2b49c"], ["#dcd2c0", "#ece4d4"]], chalk: [cream, "#8d9fb8"], lobeCount: 5 });
const kept: Record<string, Hex[]> = { coral: ["#e5604f", "#f08070", "#f4a08e"], ochre: ["#d99a1f", "#eab33c", "#f3cc6c"], olive: ["#6f7a1c", "#8f962c", "#aeb04e"], blue: ["#2f6fb0", "#4f8cc6", "#86b2da"], lilac: ["#8a6aa8", "#a489bd", "#c2add2"] };
const jar = (s: Surface, x: number, y: number, h: number, name: string, id: string) => {
  const r = makeRng(id), w = h * r.range(0.62, 0.95), glass = blob([[x - w * 0.34, y - h, 1], [x + w * 0.34, y - h * 1.01, 1], [x + w * 0.36, y - h * 0.86], [x + w * 0.52, y - h * 0.7], [x + w * 0.5, y - 3], [x + w * 0.3, y], [x - w * 0.4, y + 1], [x - w * 0.52, y - h * 0.1], [x - w * 0.5, y - h * 0.7], [x - w * 0.34, y - h * 0.86]]), top = y - h * r.range(0.5, 0.78);
  s.wash(blob([[x - w * 0.47, top, 1], [x, top + 5], [x + w * 0.47, top - 3, 1], [x + w * 0.47, y - 5], [x - w * 0.45, y - 4]]), { within: glass, color: kept[name]!, opacity: 1, patches: 0.8, mottle: 1, pooling: 0.6, blooms: 2, rough: 0.7, seed: id + "paint" });
  s.contour(glass, { color: line, width: 4.6, tooth: 0.4, breaks: 0.13, slip: 2.6, seed: id + "glass" });
  s.stroke(curve([[x - w * 0.3, y - h * 0.62], [x - w * 0.33, y - h * 0.36], [x - w * 0.27, y - h * 0.2]]), { color: cream, width: 6, tooth: 0.7, seed: id + "shine" });
};
for (const [row, [y, names]] of ([[214, ["lilac", "ochre", "coral", "blue", "olive", "coral"]], [404, ["blue", "coral", "olive", "lilac", "ochre", "blue"]]] as [number, string[]][]).entries()) {
  names.forEach((name, i) => { const x = [110, 226, 372, 556, 700, 850][i]! + (row ? 18 : 0); if (!(row && (i === 3))) jar(shelf, x, y, [104, 132, 88, 118, 96, 126][(i + row * 2) % 6]!, name, "jar" + row + i); });
  shelf.stroke(curve([[36, y + 6], [330, y + 2], [640, y + 8], [930, y + 3]]), { color: "#7a5a48", width: 11, tooth: 0.5, seed: "board" + row }).stroke(curve([[50, y + 15], [420, y + 12], [900, y + 14]]), { color: line, width: 3.4, tooth: 0.6, seed: "under" + row });
}

const FIRST = 3.5, walker = keeper(stage), lighter = keeper(stage, true), her = stage.actor({ ...walker, plane: stairPlay, at: [150, FLOOR + 30] }), unlit = stage.actor({ ...walker, plane: play, at: [430, FLOOR + 30] }), lit = stage.actor({ ...lighter, plane: play, at: [430, FLOOR + 30] });
const LAMP = [430 + lighter.lamp[0], FLOOR + 30 + lighter.lamp[1]] as const, glow = stage.layer({ w: 260, h: 260, seed: "glow" });
glow.wash(ellipse(130, 130, 74), { color: ["#ffc766", "#ffdf9a"], soft: 40, opacity: 0.8, patches: 0, pooling: 0, seed: "glow" });
const light = shelf.sprite(glow, { x: LAMP[0], y: LAMP[1], anchor: [130, 130], opacity: 0 }), hover = wander("flame");
const said = speech(stage, "There you are. I kept a light on.", { plane: words, at: [582, 292], tail: [447, 398], size: 24, width: 210 });
const colour = pigments(stage, kept, { from: LAMP, except: [play, words], seed: "shop" });
const act = timeline({ seconds: 6, tracks: { light: [[0.9, 0], [1.3, 1, ease.out]], blue: [[1.2, 0], [2.3, 1, ease.inOut]], ochre: [[1.8, 0], [2.9, 1, ease.inOut]], coral: [[2.4, 0], [3.5, 1, ease.inOut]], olive: [[3, 0], [4, 1, ease.inOut]], lilac: [[3.5, 0], [4.5, 1, ease.inOut]] } });
const show = scenes(stage, { stairs: { planes: [stair, stairFloor, stairPlay] }, shop: { planes: [room, shelf, play, words] } }), full = { blue: 1, ochre: 1, coral: 1, olive: 1, lilac: 1 }, step = walker.stride / 8;

stage.loop(show.film([
  { scene: "stairs", seconds: FIRST, update({ frame }) { colour.set(full); her.play("walk"); her.x = 150 + frame * step; stage.camera.x = frame * 3; } },
  { scene: "shop", seconds: 6, over: 0.75, by: (t) => { const x = 380, y = 380, r = 1000 * t ** 1.6 + 30; return blob(Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * 6.283, q = 1 + Math.sin(i * 2.7) * 0.07; return [x + Math.cos(a) * r * q, y + Math.sin(a) * r * q] as const; })); }, update({ frame, seconds, phase }) {
    const { light: on, ...back } = act.at(seconds); colour.set(back); unlit.visible = on <= 0; lit.visible = on > 0;
    unlit.play(frame < 9 ? "stand" : "raise"); lit.play("hold"); light.opacity = on * (0.9 + 0.1 * hover(phase, 0.2)); said.visible = seconds >= 4.4;
  } },
], { fps })).play();
