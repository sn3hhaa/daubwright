// An endless zoom: a rower on the pond in an owl's eye, a lit room in her lantern, and on that room's wall a picture of the owl.
import { zoom, type ZoomLevel } from "../../src/motion/index.ts";
import { blob, createStage, curve, ellipse, limb } from "../../src/index.ts";
import type { Hex, Surface } from "../../src/types.ts";
import { cream, ground, line } from "./hand.ts";

const S = 720, stage = await createStage({ width: S, height: S, seed: "nest", paper: "#f7ecdd" });
const round = (x: number, y: number, r: number, w: number) => ({ window: ellipse(x, y, r), hole: { x: x - w / 2, y: y - w / 2, w } });
/** Paint reaches past the frame, because the picture is seen through an opening. */
const page = (s: Surface, seed: string, base: Hex[], lobes: Hex[][], chalk: Hex[], lines: Hex[]) => ground(s, { x: -170, y: -170, w: S + 340, h: S + 340, seed, base, lobes, chalk, lines, lobeCount: 13 });
const by = { color: line, tooth: 0.38, vary: 1.4, breaks: 0.12, slip: 3, wobble: 3 } as const;

const owl: ZoomLevel = {
  ...round(250, 300, 64, 88),
  paint(s) {
    page(s, "dusk", ["#d8a24a", "#e3b768", "#ecd097"], [["#c98a3c", "#d8a24a"], ["#b9bfc6", "#cdd0cf"], ["#f0d9ac", "#f6e6c8"], ["#c58f86", "#d5a89c"]], [cream, "#c58f86"], [cream, "#8d9fd0"]);
    const body = blob([[86, 190], [104, 70, 1], [206, 128], [360, 112], [512, 124], [618, 62, 1], [640, 190], [668, 440], [600, 720], [560, 900], [150, 900], [110, 700], [54, 440]]);
    s.wash(body, { color: ["#cfc6bd", "#ded8cf", "#efe8dc"], opacity: 1, patches: 0.8, mottle: 1, pooling: 0.5, blooms: 3, rough: 0.8, seed: "body" });
    s.wash(blob([[420, 470], [560, 440], [650, 520], [620, 760], [470, 800]]), { within: body, color: ["#a9b0bd", "#bfc6cf"], opacity: 0.8, rough: 0.9, dry: 0.3, seed: "wing" });
    s.hatch(blob([[180, 520], [330, 480], [440, 560], [380, 690], [220, 680]]), { within: body, color: "#b98a6a", width: 17, spacing: 13, angle: 0.5, pressure: 0.45, tooth: 0.84, scribble: 0.7, seed: "breast" });
    s.wash([ellipse(250, 300, 112, 108), ellipse(486, 304, 106, 110)], { color: ["#f3c44a", "#f7d673", "#fbe7a8"], opacity: 1, patches: 0.6, rough: 0.7, blooms: 2, seed: "eyes" });
    s.wash(ellipse(486, 304, 58, 56), { color: ["#33426b", "#46567f"], opacity: 1, rough: 0.5, seed: "pupil" }); s.dabs([[510, 280]], { color: cream, size: 24, seed: "glint" });
    s.wash(blob([[348, 380, 1], [372, 366], [394, 382, 1], [372, 452, 1]]), { color: ["#6d5a5c", "#8a7472"], opacity: 1, seed: "beak" });
    s.contour([body, ellipse(486, 304, 108, 112)], { ...by, width: 8, seed: "line" });
  },
  over(s) { s.contour([ellipse(250, 300, 65), ellipse(250, 300, 114, 110)], { ...by, width: 7, seed: "eye" }); s.stroke(curve([[212, 262], [226, 246], [246, 238]]), { color: cream, width: 9, tooth: 0.6, seed: "shine" }); },
};

const pond: ZoomLevel = {
  ...round(470, 330, 58, 80),
  paint(s) {
    page(s, "pond", ["#4f6c80", "#66859a", "#86a2b0"], [["#3f5a70", "#4f6c80"], ["#8aa08c", "#a3b49c"], ["#9fb4c4", "#bccbd4"], ["#5a6688", "#7480a2"]], ["#d6e2e6", "#a9c0a0"], ["#e8dcc8", "#a9b8e0", "#e8dcc8"]);
    s.dabs([[90, 130], [150, 90], [210, 150], [600, 610], [650, 560], [560, 660], [120, 600]], { color: [cream, "#f0b6a6"], size: [16, 34], tooth: 0.3, seed: "petals" });
    const boat = blob([[150, 470, 1], [230, 496], [400, 500], [540, 478, 1], [500, 560], [400, 590], [260, 584], [190, 548]]), coat = blob([[290, 500], [286, 400], [322, 340], [372, 344], [396, 420], [398, 504]]), head = ellipse(342, 300, 40, 44);
    s.wash(boat, { color: ["#a8684a", "#bf8160", "#d29c7c"], opacity: 1, patches: 0.8, rough: 0.6, seed: "boat" });
    s.wash(coat, { color: ["#e6dfd2", "#f3ede2"], opacity: 1, patches: 0.6, blooms: 1, seed: "coat" }); s.wash(head, { color: ["#7d4c36", "#96604a"], opacity: 1, seed: "head" }); s.wash(blob([[300, 300], [304, 258], [344, 238], [386, 262], [384, 288], [340, 272]]), { color: ["#33426b", "#46567f"], opacity: 1, seed: "hair" });
    s.wash(limb([[366, 392], [420, 372], [464, 268]], [32, 26, 18]), { color: ["#e6dfd2", "#f3ede2"], opacity: 1, seed: "arm" });
    s.wash(ellipse(470, 330, 112, 106), { color: ["#f7d58a", "#fbe7b6"], soft: 44, opacity: 0.7, patches: 0, pooling: 0, seed: "glow" });
    s.contour([boat, coat, limb([[366, 392], [420, 372], [464, 268]], [32, 26, 18])], { ...by, width: 7, seed: "line" }); s.stroke(curve([[560, 470], [470, 540], [380, 640]]), { color: "#d9c3a0", width: 13, tooth: 0.5, seed: "oar" });
    s.stroke([curve([[80, 640], [240, 622], [420, 644]]), curve([[420, 676], [560, 660], [690, 680]])], { color: "#d6e2e6", width: 8, tooth: 0.75, seed: "ripple" }); s.dabs([[366, 304]], { color: line, size: 9, seed: "eye" });
  },
  over(s) { s.contour(ellipse(470, 330, 60), { ...by, width: 8, seed: "lamp" }); s.stroke([curve([[442, 274], [470, 246], [498, 274]]), curve([[440, 388], [470, 396], [502, 388]])], { color: line, width: 8, tooth: 0.35, seed: "handle" }); },
};

const room: ZoomLevel = {
  window: blob([[258, 178, 1], [426, 172, 1], [430, 344, 1], [254, 346, 1]]), hole: { x: 264, y: 184, w: 154 },
  paint(s) {
    page(s, "room", ["#eac9a8", "#f1d8bd", "#f7e8d4"], [["#e0b48e", "#eac9a8"], ["#d9cbd6", "#e6dce2"], ["#f7e4c8", "#fbf0de"], ["#c9d0d2", "#dadedd"]], [cream, "#d98a78"], ["#d98a78", "#a9b8e0"]);
    ground(s, { x: -170, y: 540, w: S + 340, h: 360, seed: "floor", base: ["#8f8a5c", "#a49e70", "#b9b48a"], lobes: [["#7a7650", "#8f8a5c"], ["#c5bf98", "#d5d0b2"]], chalk: [cream, "#5b6a4c"], lobeCount: 6 });
    const chair = blob([[466, 430], [500, 356], [600, 340], [676, 372], [700, 470], [708, 610], [670, 640], [500, 640], [456, 600]]), cat = blob([[540, 578], [548, 500], [532, 452, 1], [564, 468], [604, 468], [634, 448, 1], [626, 500], [652, 578], [630, 616], [560, 616]]);
    s.wash(chair, { color: ["#a26a78", "#b98390", "#cfa3aa"], opacity: 1, patches: 0.8, mottle: 1, rough: 0.7, blooms: 2, seed: "chair" }); s.wash(cat, { color: ["#efe6d6", "#faf4e8"], opacity: 1, rough: 0.5, seed: "cat" });
    s.contour([chair, cat], { ...by, width: 7, seed: "line" }); s.stroke([curve([[562, 510], [572, 517], [582, 510]]), curve([[600, 510], [610, 517], [619, 510]])], { color: line, width: 5, tooth: 0.2, seed: "asleep" });
    s.wash(limb([[118, 330], [116, 640]], [9, 11]), { color: "#5b4a6b", seed: "stand" }); const shade = blob([[56, 330, 1], [88, 246, 1], [152, 248, 1], [184, 332, 1]]); s.wash(shade, { color: ["#f3c95a", "#f9e09a"], opacity: 1, patches: 0.7, rough: 0.6, seed: "shade" }); s.contour(shade, { ...by, width: 6, seed: "shade line" });
  },
  over(s) { const outer = blob([[238, 158, 1], [446, 152, 1], [450, 364, 1], [234, 366, 1]]); s.wash(outer, { without: this.window!, color: ["#c08a34", "#d3a452"], opacity: 1, patches: 0.8, rough: 0.5, seed: "frame" }); s.contour([outer, this.window!], { ...by, width: 6, seed: "frame line" }); },
};

const nest = zoom(stage, [owl, pond, room], { plane: stage.plane("nest", { depth: 0 }) });
await nest.ready();
stage.loop({ seconds: 8, fps: 12, update: ({ phase }) => nest.at(phase) }).play();
