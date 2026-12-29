// Two slabs in one world, one with a walkable underside. Tests move things by hand and look at what changed.
import { createSpace } from "../../src/space/index.ts";
import * as K from "../../src/index.ts";
import { scenes } from "../../src/index.ts";
const q = new URLSearchParams(location.search), layered = q.has("layered"), INK = "#4a2540", BONE = "#efe4d2", SLATE = "#6f7f96", CLAY = "#b4552f", PLUM = "#6d3f63";
const stage = await K.createStage({ width: 640, height: 400, seed: "parts" });
const space = await createSpace(stage, { background: "#dfe2ea", haze: { most: 0.5, start: 30 }, ...(layered ? { plane: { depth: 1 } } : {}) }), r = K.makeRng("parts");
const land = (name, color) => space.paint(name, { w: 500, h: 500 }, (s) => { const round = K.blob([[250, 20], [430, 70], [480, 250], [420, 440], [250, 480], [70, 430], [20, 250], [80, 70]]); s.wash(round, { color, opacity: 1, wobble: 0, patches: 0.7 }); s.contour(round, { color: INK, width: 5 }); });
const top = land("top", [SLATE, BONE]), below = land("below", [PLUM, "#d9a02f"]), inside = (x, z) => Math.hypot(x, z) < 8.6;
const chalk = space.paint("chalk", { w: 240, h: 120 }, (s) => s.hatch(K.ellipse(120, 60, 104, 46), { color: BONE, width: 9, spacing: 13, angle: -0.4, tooth: 0.9 }));
const scattered = () => Array.from({ length: 90 }, () => ({ x: r.range(-8, 8), z: r.range(-8, 8), w: r.range(1.2, 2.6), angle: r.range(-1, 1), opacity: 0.8 }));
space.ground({ size: [20, 20], height: (x, z) => -Math.max(0, Math.hypot(x, z) - 8) * 0.3, cell: 0.5, paint: top, inside }); space.marks(chalk, scattered());
const under = space.place("under", { on: space, y: -0.5, roll: Math.PI });
under.ground({ size: [20, 20], height: (x, z) => -Math.max(0, Math.hypot(x, z) - 8) * 0.3, cell: 0.5, paint: below, inside }); under.marks(chalk, scattered());
const far = space.place("far", { x: 24, y: 1.5 }); far.ground({ size: [16, 16], height: () => 0, paint: below, inside: (x, z) => Math.hypot(x, z) < 6.6 });
const post = space.paint("post", { w: 120, h: 300 }, (s) => { const p = K.poly([[20, 296], [34, 40], [60, 8], [90, 42], [104, 296]], { round: 10 }); s.wash(p, { color: [CLAY, "#d0703f"], opacity: 1 }).contour(p, { color: INK, width: 6 }); });
const posts = [space.card(post, { x: -3, z: -3, w: 1 }), under.card(post, { x: 3, z: -3, w: 1 }), far.card(post, { x: 0, z: 0, w: 1.4 })];
const stroke = space.paint("stroke", { w: 700, h: 120 }, (s) => { const b = K.rect(-20, 14, 740, 92); s.wash(b, { color: ["#d9a02f", "#efcf86"], opacity: 1, wobble: 0 }); s.stroke([K.curve([[-10, 16], [350, 22], [710, 16]]), K.curve([[-10, 104], [350, 98], [710, 104]])], { color: INK, width: 9 }); });
const bridge = space.ribbon(stroke, { points: [[6, 0.02, 0], [10, 1.4, 0], [14, 1.9, 0], [19, 1.55, 0]], width: 1.6, flat: true, drawn: 0 });
const drop = space.paint("drop", { w: 16, h: 120 }, (s) => s.stroke(K.curve([[8, 6], [7, 60], [8, 114]]), { color: "#343d5c", width: 9 }));
const rain = space.fall(drop, { speed: [0, 5, 0], size: [0.05, 0.4], count: 700 }), lamp = space.lamp({ x: 0, z: 0, radius: 6, color: "#ffd9a0", amount: 0 });
const body = (s, yaw) => { const c = K.limb([[60, 180], [60, 70]], [70, 40]); s.wash(c, { color: "#d9a02f", opacity: 1 }).contour(c, { color: INK, width: 5 }); if (Math.sin(yaw) > -0.3) s.dabs([[60 + Math.cos(yaw) * 14, 70]], { color: INK, size: 9 }); };
const walker = space.figure({ name: "walker", w: 120, h: 200, tall: 1.3, anchor: [60, 190], directions: 4, poses: { stand: body } });
rain.visible = false; space.camera.place([0, 5, 14], [0, 0, 0]);
let show = null;
if (layered) {
  const paper = stage.plane("paper", { depth: 0 }), front = stage.plane("front", { depth: 2 });
  paper.wash(K.rect(-20, -20, 680, 440), { color: "#d9a02f", opacity: 1 }); front.wash(K.ellipse(90, 330, 60, 40), { color: "#b4552f", opacity: 1 });
  show = scenes(stage, { flat: { planes: [paper] }, solid: { planes: [space.plane, front] } });
  window.now = { scene: "solid" }; stage.loop({ seconds: 1, fps: 12, update: () => show.view(window.now) }); window.__daubwright.hold = true;
}
document.body.append(stage.canvas); stage.render();
Object.assign(window, { K, stage, space, under, far, bridge, rain, lamp, walker, posts, show, ready: true });
