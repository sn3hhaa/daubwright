// A kettle boils, forgets itself and becomes a whale; the steam is one line that draws itself.
import { ease, morph, timeline, wave } from "../../src/motion/index.ts";
import { blob, createStage, curve, ellipse, limb, union } from "../../src/index.ts";
import { cream, ground } from "./hand.ts";
import type { Hex, Shape, Surface } from "../../src/types.ts";

const width = 720, height = 720, stage = await createStage({ width, height, seed: "kettle", paper: "#f3e3cf" });
const wall = stage.plane("wall", { depth: 0 });
ground(wall, { x: 14, y: 14, w: 692, h: 560, seed: "wall", base: ["#e8b9a0", "#efc8b0", "#f4d9c4"], lobes: [["#dda28a", "#e8b9a0"], ["#c9b8cc", "#d9cbd6"], ["#f2d3b8", "#f8e4d0"], ["#b9bfc6", "#cfd0cf"]], chalk: [cream, "#d98a78"], lines: ["#e58a7c", cream], lobeCount: 8 });
ground(wall, { x: 12, y: 548, w: 696, h: 158, seed: "table", base: ["#c8963c", "#d9ab54", "#e4bf74"], lobes: [["#b5822e", "#c8963c"], ["#e8c98a", "#f0dbab"]], chalk: ["#7a5a48", cream], lobeCount: 5 });
wall.hatch(ellipse(372, 592, 180, 20), { color: "#5b4a6b", width: 9, spacing: 8, angle: 0.05, pressure: 0.55, tooth: 0.75, scribble: 0.6, seed: "shade" });

const pot = blob([[190, 400], [210, 300], [290, 238], [360, 226], [440, 240], [510, 300], [530, 400], [512, 500], [440, 540], [280, 540], [208, 500]]);
const spout = limb([[500, 430], [566, 392], [590, 318], [634, 292]], [84, 58, 36, 40]), knob = ellipse(360, 208, 26, 24), lid = blob([[276, 246], [360, 214], [444, 246], [360, 268]]);
const kettle = union([pot, spout, knob, lid], { smooth: 5 });
const whale = blob([[70, 372], [96, 290], [190, 226], [310, 210], [420, 244], [500, 316], [556, 330], [590, 270], [572, 196], [610, 208], [640, 250], [676, 214], [704, 222], [680, 300], [640, 352], [600, 420], [520, 486], [400, 524], [250, 520], [130, 470]]);
const belly = blob([[80, 400], [180, 432], [330, 448], [470, 440], [560, 420], [470, 520], [300, 540], [130, 480]]);
const teal: Hex[] = ["#6f9a94", "#8db3aa", "#b2cdc2"], blues: Hex[] = ["#6f87ad", "#8ea6c4", "#b4c6d8"];
const { sheet, clips } = morph(stage, {
  box: { w: 720, h: 720 }, anchor: [360, 550], steps: 14, boil: 3, seed: "kettle", pins: [[[634, 292], [640, 250]], [[190, 400], [70, 372]], [[360, 540], [330, 524]], [[360, 186], [310, 210]]],
  from: { shape: kettle, line: "#0d4b8c", lines: [curve([[276, 250], [360, 274], [444, 250]]), curve([[236, 330], [226, 400], [240, 470]])], fill(s: Surface) {
    s.wash(kettle, { color: teal, opacity: 1, patches: 0.7, pooling: 0.4, seed: "enamel" }); s.scumble(kettle, { within: kettle, color: ["#6f9a94", "#b2cdc2", "#5d8a88"], size: [50, 130], opacity: 0.7, seed: "enamel patches" });
    s.hatch(blob([[236, 320], [290, 262], [300, 300], [250, 380]]), { within: kettle, color: "#e4f0ea", width: 13, spacing: 8, angle: -0.9, pressure: 0.5, tooth: 0.85, scribble: 0.6, seed: "shine" });
  } },
  to: { shape: whale, line: "#0d4b8c", lines: [curve([[78, 398], [150, 420], [214, 404], [240, 380]]), curve([[196, 340], [206, 350], [220, 344]]), curve([[300, 470], [334, 488], [326, 514]])], fill(s: Surface) {
    s.wash(whale, { color: blues, opacity: 1, patches: 0.7, pooling: 0.4, seed: "skin" }); s.scumble(whale, { within: whale, color: ["#6f87ad", "#a4b8d0", "#5f78a2"], size: [60, 150], opacity: 0.7, seed: "skin patches" });
    s.wash(belly, { within: whale, color: ["#f3d9c4", "#fae9d8"], opacity: 1, rough: 0.8, seed: "belly" }); s.stroke([curve([[150, 452], [300, 486], [470, 470]]), curve([[190, 480], [310, 508], [420, 498]])], { color: "#d98a78", width: 6, tooth: 0.7, seed: "pleats" });
    s.hatch(blob([[170, 262], [300, 232], [420, 268], [330, 300], [200, 300]]), { within: whale, color: cream, width: 14, spacing: 9, angle: 0.15, pressure: 0.42, tooth: 0.86, scribble: 0.7, seed: "back" });
  } },
});
const play = stage.plane("play", { depth: 1 }), hold = 9, all = [...clips.change.poses, ...clips.back.poses];
const actor = stage.actor({ sheet, plane: play, at: [360, 550], clips: { go: { poses: all, holds: [hold, ...new Array(12).fill(1), hold, hold, ...new Array(12).fill(1), hold], repeat: true } } });
const steam: Shape = curve([[640, 280], [676, 220], [620, 170], [540, 150], [470, 110], [500, 60], [560, 84], [520, 140], [400, 130], [290, 90], [220, 120], [240, 170], [300, 160], [270, 110], [150, 100], [90, 150]]);
const above = stage.plane("steam", { depth: 2 }), grow = timeline({ seconds: 5, tracks: { to: [[0, 0], [2.1, 1, ease.inOut]], from: [[2.3, 0], [4.8, 1, ease.inOut]] } });
stage.loop({ seconds: 5, fps: 12, update({ seconds, phase }) {
  const { from, to } = grow.at(seconds); actor.y = 550 + wave(phase) * 6;
  above.live((s) => { if (to > from) s.stroke(steam, { color: "#f8ecd6", width: 11, tooth: 0.75, taper: 0.5, seed: "steam", from, to }); });
} }).play();
