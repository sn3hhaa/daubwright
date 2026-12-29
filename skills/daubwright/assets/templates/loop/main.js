import { blob, createStage, curve, ellipse, limb, union, wave } from "./engine/index.js";
import { hand } from "./engine/hand.js";

const W = 720, H = 720, SECONDS = 3, FPS = 12;
const stage = await createStage({ width: W, height: H, seed: "my-loop", paper: "#f4ead8" }), h = hand(stage), paper = h.bare();

// Still things are painted once, on their own plane.
const back = stage.plane("back", { depth: 0 });
h.ground(back, blob([[-30, -30, 1], [W + 30, -30, 1], [W + 30, H + 30, 1], [-30, H + 30, 1]]), ["#6f86a6", "#93a5b8", "#56688f", "#b7b3c4"], { angle: 0.5, without: paper });
h.rub(back, ellipse(360, 610, 170, 34), "#2e3a63", { seed: "shadow", angle: 0.05 });

// A moving thing: its paint keeps one seed, its line is drawn three times and swapped, so that it breathes without flicker.
const lamp = union([blob([[60, 210], [90, 90], [170, 50], [250, 96], [270, 210], [170, 250]]), limb([[165, 60], [170, 20]], [26, 14])]);
const actor = stage.actor({
  plane: stage.plane("play", { depth: 1 }), at: [360, 600],
  sheet: { box: { w: 330, h: 290 }, anchor: [165, 262], boil: 3, poses: { hang: (s) => h.subject(s, lamp, { color: ["#f5d58a", "#efb65c"], line: "#3a2350", shade: blob([[190, 120], [262, 110], [262, 220], [180, 240]]), inner: curve([[110, 120], [170, 136], [226, 118]]) }) } },
  clips: { hang: { poses: ["hang"], holds: SECONDS * FPS, repeat: true } },
});
actor.play("hang");

// Whole turns of `wave` close by themselves.
stage.loop({ seconds: SECONDS, fps: FPS, update({ phase }) { actor.rotation = wave(phase) * 0.09; actor.y = 600 + Math.round(wave(phase, 2) * 4); } }).play();
