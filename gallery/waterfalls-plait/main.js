// The Waterfall's Plait: every morning she climbs up and does the river's hair.
import { arc, blob, bounds, createStage, curve, ellipse, limb, makeRng, poly, quadruped, rect, scatter, skins, union } from "./engine/index.js";
import { hand } from "./engine/hand.js";

const W = 1000, H = 1000;
const s = await createStage({ width: W, height: H, seed: "braid-falls", paper: "#fdf2e4" }), h = hand(s), bare = h.bare({ amount: 0.9, seed: "torn" });
const line = "#24356f";

// Pale places stay clean: one family of colour, brushed, with crayon over it.
const pale = (shape, color, seed, angle = 0) => s.wash(shape, { color, family: 0, patches: 0.35, mottle: 0.7, variation: 0.8, pooling: 0.3, rough: 0.8, wobble: 8, angle, seed, without: bare });

pale(rect(-30, -30, W + 60, H + 60), ["#ffe6cc", "#fff0dc", "#ffd9bc"], "gorge light", 1.4);
h.rub(s, blob([[360, 420], [430, 340], [440, 800], [350, 820]]), "#ffc79e", { seed: "mist left", angle: 1.4, press: 0.6, film: 0.2, width: 13 });
h.rub(s, blob([[590, 380], [680, 420], [690, 820], [590, 820]]), "#ffffff", { seed: "mist right", angle: 1.4, press: 0.7, film: 0.2, width: 13 });
// Cliffs, warm, stepping down to the pool.
h.ground(s, blob([[-30, -30, 1], [330, -30, 1], [352, 160], [318, 330], [356, 470], [300, 640], [330, 800], [260, 900, 1], [-30, 900, 1]]), ["#e58a72", "#ee9f82", "#d67468", "#f3b494"], { seed: "left cliff", angle: 1.35, busy: 0.55, chalk: 0.7, without: bare });
h.ground(s, blob([[660, -30, 1], [W + 30, -30, 1], [W + 30, 900, 1], [720, 900, 1], [690, 740], [716, 560], [664, 400], [700, 220]]), ["#d67468", "#e58a72", "#c4626a", "#ee9f82"], { seed: "right cliff", angle: 1.75, busy: 0.55, chalk: 0.7, without: bare });
h.loose(s, [curve([[60, 40], [90, 220], [60, 400]]), curve([[220, 120], [200, 300], [230, 420]]), curve([[860, 80], [830, 300], [870, 470]]), curve([[930, 520], [900, 660], [930, 800]])], "#a94a5c", { seed: "cracks", width: 11, press: 0.75 });
h.ground(s, blob([[-30, 850, 1], [260, 830], [500, 846], [760, 828], [W + 30, 850, 1], [W + 30, H + 30, 1], [-30, H + 30, 1]]), ["#6cc3c4", "#8ed4cc", "#4aaebb", "#b4e4d8"], { seed: "pool", angle: 0, busy: 0.5, chalk: 0.6, without: bare });

// The river comes over loose, and goes down plaited.
const water = ["#d5f0ea", "#eefaf2", "#a9dcdc"], loose = blob([[352, -30, 1], [660, -30, 1], [646, 120], [604, 250], [560, 330], [448, 330], [402, 250], [366, 120]]);
h.subject(s, loose, { color: water, line, seed: "loose water", angle: 1.5, light: "#ffffff", width: 6 });
h.loose(s, [curve([[400, -10], [420, 160], [480, 310]]), curve([[470, -10], [470, 160], [500, 310]]), curve([[540, -10], [530, 160], [510, 310]]), curve([[610, -10], [580, 160], [530, 310]])], "#4aaebb", { seed: "strands", width: 9, press: 0.8, within: loose });
for (let i = 0; i < 9; i++) {
  const y = 332 + i * 50, side = i % 2 ? 1 : -1, k = 1 - i * 0.045, X = (u) => 504 + side * u * k, link = blob([[X(-14), y - 44], [X(50), y - 52], [X(96), y - 14], [X(82), y + 34], [X(20), y + 68], [X(-52), y + 62], [X(-30), y + 20]]);
  h.subject(s, link, { color: water, line, seed: "link" + i, angle: side * 0.9, light: "#ffffff", width: 6, free: 0.6 });
  h.loose(s, curve([[X(66), y - 26], [X(30), y + 14], [X(-26), y + 44]]), "#4aaebb", { seed: "link strand" + i, width: 7, press: 0.75, within: link });
}
const tail = blob([[474, 786, 1], [534, 786, 1], [566, 850], [610, 912], [520, 900], [500, 930], [470, 900], [396, 914], [446, 850]]);
h.subject(s, tail, { color: water, line, seed: "tail", angle: 1.5, light: "#ffffff", width: 6 });
h.loose(s, [curve([[490, 800], [470, 860], [430, 906]]), curve([[508, 800], [508, 860], [500, 920]]), curve([[522, 800], [540, 860], [584, 904]])], "#4aaebb", { seed: "tail strands", width: 8, press: 0.8, within: tail });
h.subject(s, [blob([[470, 772], [504, 762], [538, 772], [536, 796], [504, 804], [472, 796]]), limb([[474, 784], [430, 760], [416, 790], [470, 792]], [12, 24, 22, 10]), limb([[534, 784], [580, 762], [592, 792], [538, 792]], [12, 24, 22, 10])], { color: ["#f3b63a", "#f9c95a"], line, seed: "ribbon", light: false, free: 0.6 });
h.rub(s, blob([[300, 930], [500, 896], [720, 926], [620, 968], [390, 968]]), "#ffffff", { seed: "splash", angle: 0, press: 0.75, film: 0.3, width: 12 });
h.touches(s, curve([[360, 900], [500, 930], [660, 900]]), 16, ["#ffffff", "#d5f0ea"], { seed: "drops", size: [7, 18] });

// A plank, and the hairdresser.
h.thing(s, poly([[-30, 636], [356, 624], [358, 648], [-30, 662]]), ["#8a4a4e", "#9c5a56"], { seed: "plank", light: "#f3b494" });
h.thing(s, limb([[40, 658], [90, 760]], [15, 13]), ["#7a3f48"], { seed: "prop", light: false });
const skin = skins[4].base, dress = ["#3b4fa0", "#4c62b4"];
h.subject(s, [limb([[276, 580], [270, 604], [268, 628]], [19, 16, 15]), limb([[304, 580], [308, 604], [312, 626]], [19, 16, 15])], { color: skin, line, seed: "legs", light: false, free: 0.5 });
h.subject(s, blob([[272, 486], [294, 476], [314, 488], [336, 588, 1], [292, 600], [246, 590, 1]]), { color: dress, line, seed: "dress", light: "#8fa2dc", free: 0.7, width: 5.5 });
h.subject(s, limb([[306, 496], [364, 500], [434, 474]], [18, 15, 12]), { color: skin, line, seed: "arm", light: false, free: 0.5 });
h.subject(s, limb([[300, 506], [356, 538], [440, 544]], [18, 15, 12]), { color: skin, line, seed: "arm 2", light: false, free: 0.5 });
h.subject(s, ellipse(296, 446, 32, 32), { color: skin, line, seed: "head", light: false, free: 0.4 });
h.thing(s, union([blob([[316, 420], [292, 406], [264, 420], [256, 452], [272, 474], [280, 446], [298, 430]]), ellipse(262, 408, 20, 19)]), ["#1f1a3a", "#332a56"], { seed: "hair", light: "#5a4c84" });
s.dabs([[314, 446]], { color: "#1a1230", size: 6, squash: 0.95, tooth: 0, seed: "eye" });
h.rub(s, ellipse(306, 460, 8, 5), "#d0503f", { seed: "cheek", press: 0.8, width: 4 });
s.render();
