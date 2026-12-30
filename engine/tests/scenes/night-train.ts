// The night train swings round a bay, and its smoke breaks up into birds.
import * as d from "../../src/index.ts";
import type { StageOptions } from "../../src/types.ts";

export default async function (options: Partial<StageOptions> = {}) {
  const bend = d.curve([[330, 300], [250, 340], [300, 430], [470, 500], [680, 560], [860, 620]]), smoke = d.curve([[820, 330], [800, 210], [690, 130], [500, 120], [300, 80]]);
  const s = await d.createStage({ width: 1200, height: 835, seed: "night-train", paper: "#f3e8d4", flow: d.follow([bend, smoke, d.curve([[-40, 620], [300, 700], [760, 800], [1240, 790]]), d.curve([[860, 250], [1040, 230], [1240, 280]])]), ...options });
  const line = "#1b2658", chalk = "#fdf6e6";
  s.wash(d.blob([[-30, -30, 1], [1040, -30], [1130, 30], [1230, 60], [1230, 865, 1], [-30, 865, 1]]), { color: ["#3b3f78", "#57568e", "#2a2f5e"] });
  s.wash(d.blob([[640, 190], [900, 130], [1230, 160], [1230, 400], [820, 400]]), { color: ["#c27a86", "#e0a690", "#8d6a92"], soft: 18 });
  s.wash(d.blob([[-30, -30], [260, -30], [200, 130], [-30, 220]]), { color: ["#161b3e", "#262c58"], soft: 18 });
  const bay = d.blob([[-30, 330, 1], [200, 318], [520, 350], [860, 372], [1230, 350, 1], [1230, 620, 1], [700, 660], [-30, 560, 1]]);
  s.wash(bay, { color: ["#6f9aa0", "#a9c0b8", "#c6b9b0"] });
  s.wash(d.blob([[-30, 330], [130, 296], [300, 306], [420, 344], [200, 372], [-30, 380]]), { color: ["#1d3040", "#34505a"] });
  s.wash(d.blob([[-30, 530], [190, 560], [440, 660], [720, 740], [1230, 700, 1], [1230, 865, 1], [-30, 865, 1]]), { color: ["#1c2f3c", "#3d5548", "#12202e"] });
  s.wash(d.blob([[-30, 640], [180, 660], [420, 770], [500, 865], [-30, 865]]), { color: ["#7d6a3c", "#4f5a34"], soft: 18 });
  s.hatch(d.limb([[1000, 440], [1080, 470], [1040, 520]], [30, 60, 20]), { color: "#f6df9a", width: 15, angle: 0.05 });

  const moon = d.blob([[1034, 84], [1066, 60], [1106, 66], [1130, 100], [1122, 140], [1084, 158], [1044, 142], [1028, 112]]);
  s.wash(moon, { color: ["#f6e3a4", "#fbf2d0"] });
  const puff = d.limb([[874, 326], [850, 220], [720, 140], [520, 120], [360, 92]], [44, 110, 140, 100, 30]);
  s.wash(puff, { color: ["#b9b0c4", "#e6dcda", "#8f8cb0"], soft: 14 });
  s.hatch(d.limb([[852, 250], [806, 176], [690, 136], [520, 116]], [50, 80, 90, 40]), { color: chalk, width: 24 });
  s.hatch(d.limb([[872, 306], [860, 250], [810, 190]], [20, 40, 20]), { color: "#e08a6c", width: 12 });

  const way = d.limb([[352, 296], [276, 322], [262, 366], [330, 432], [470, 492], [640, 540]], [24, 38, 52, 78, 116, 156], { cap: 0.1 });
  const pale: readonly `#${string}`[] = ["#ded5c8", "#f1eadc", "#b9b7bd"];
  const at = (t: number, v: number): [number, number] => { const q = t * (way.spine.length - 1), k = Math.min(way.spine.length - 2, Math.floor(q)), p = way.spine[k]!, r = way.spine[k + 1]!, l = Math.hypot(r[0] - p[0], r[1] - p[1]) || 1, h = (way.spread[k]! / 2) * v; return [p[0] - ((r[1] - p[1]) / l) * h, p[1] + ((r[0] - p[0]) / l) * h]; };
  const span = (a: number, b: number, v: number, w: number) => d.poly([...Array.from({ length: 9 }, (_, i) => at(a + ((b - a) * i) / 8, v)), ...Array.from({ length: 9 }, (_, i) => at(b + ((a - b) * i) / 8, w))], { round: 5 });
  s.wash(d.place(way, { x: 4, y: 40 }), { color: ["#12202e", "#1c2f3c"], soft: 10 });
  const cars: [number, number, number][] = [[0.03, 0.2, 1], [0.225, 0.4, 1], [0.425, 0.64, 2], [0.668, 0.97, 3]];
  for (const [a, b, panes] of cars) {
    const side = span(a, b, -0.62, 0.86), roof = span(a - 0.006, b + 0.006, -1.06, -0.52);
    s.wash(side, { color: pale }).wash(roof, { color: ["#5f6a96", "#868fb0"] });
    for (let i = 0; i < panes; i++) { const u = a + ((b - a) * (i + 0.24)) / panes; s.wash(span(u, u + ((b - a) * 0.5) / panes, -0.3, 0.22), { color: ["#f3bd4a", "#f8dc8c"] }); }
    s.hatch(span(a, b, 0.34, 0.84), { color: "#7d8cba", within: side });
    s.contour(d.union([side, roof]), { color: line });
  }

  const wheel = (x: number, y: number, r: number) => d.ellipse(x, y, r * 0.62, r, 0.12), wheels = [wheel(668, 654, 40), wheel(722, 678, 46), wheel(782, 700, 50)];
  const cab = d.blob([[618, 396, 1], [700, 380, 1], [716, 640, 1], [636, 610, 1]]), lid = d.blob([[596, 392, 1], [650, 366], [724, 362, 1], [728, 384, 1], [600, 408, 1]]);
  const boiler = d.blob([[690, 452], [760, 428], [850, 414], [930, 424], [980, 470], [998, 540], [980, 616], [930, 660], [860, 668], [780, 650], [694, 612]]);
  const front = d.ellipse(912, 541, 84, 120, 0.06), stack = d.blob([[846, 424, 1], [850, 372], [828, 326, 1], [846, 318], [902, 316], [918, 322, 1], [902, 370], [908, 418, 1]]), dome = d.blob([[748, 440], [748, 408], [768, 394], [790, 400], [798, 432]]);
  const guard = d.poly([[838, 676], [988, 654], [1062, 770], [1000, 788], [872, 790], [800, 752]], { round: 8 });
  s.wash(wheels, { color: ["#7a3a44", "#9c5254"] }).contour(wheels, { color: line });
  s.wash([cab, boiler], { color: pale }).wash([lid, stack, dome], { color: ["#5f6a96", "#868fb0"] }).wash(d.poly([[640, 432], [688, 424], [692, 500], [648, 500]]), { color: ["#f3bd4a", "#f8dc8c"] });
  s.hatch(d.blob([[700, 560], [800, 580], [860, 640], [800, 656], [700, 620]]), { color: "#5f76b4", width: 13, angle: 0.2, within: boiler });
  s.stroke(d.curve([[720, 470], [780, 450], [850, 440]]), { color: chalk, width: 20, within: boiler });
  s.wash(front, { color: ["#8f9fbc", "#b9c4cf"] }).wash(guard, { color: ["#b34a44", "#cf6b56"] });
  s.contour(d.union([cab, lid, boiler, stack, dome]), { color: line });
  s.contour([front, guard, d.curve([[714, 470], [716, 560], [708, 616]])], { color: line });
  s.stroke([[884, 676, 838, 786], [914, 672, 902, 788], [944, 666, 962, 786], [968, 660, 1024, 778]].map(([a, b, c, e]) => d.curve([[a!, b!], [c!, e!]])), { color: line });
  s.stroke([d.curve([[652, 660], [722, 684], [800, 704]])], { color: line, width: 8 });
  const lamp = d.blob([[896, 500], [922, 486], [946, 500], [950, 528], [930, 548], [902, 542], [888, 522]]);
  s.wash(lamp, { color: ["#f8dc8c", "#fdf3cf"] }).contour(lamp, { color: line });
  s.wash(d.blob([[930, 500], [1230, 460], [1230, 640], [932, 540]]), { color: "#ffe2a0", mode: "light", soft: 24 });

  const bird = (x: number, y: number, k: number, turn: number) => d.place(d.curve([[-34, -10], [-18, -18], [0, 2], [20, -20], [40, -14]]), { x, y, scale: k, rotate: turn });
  s.stroke([bird(330, 100, 1, 0), bird(262, 66, 0.9, -0.2), bird(220, 132, 0.8, 0.1), bird(150, 84, 0.7, -0.1), bird(110, 150, 0.6, 0.15)], { color: chalk, width: 9 });
  s.stroke(d.curve([[-20, 238], [120, 262], [300, 236], [430, 190], [560, 230], [700, 270]]), { color: "#e08a6c", width: 7 });
  s.stroke(d.curve([[-20, 600], [160, 616], [360, 700], [560, 780], [720, 806], [980, 800], [1210, 760]]), { color: "#8fb0c8", width: 9 });
  s.stroke(d.curve([[1070, 190], [1120, 260], [1060, 310], [1130, 360], [1080, 410], [1150, 440]]), { color: chalk, width: 8 });
  return s;
}
