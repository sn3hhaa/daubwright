// A small dragon asleep round a warm teapot. Square format, lamplight palette.
import * as d from "../../src/index.ts";
import type { Hex, Point, StageOptions } from "../../src/types.ts";

export default async function (options: Partial<StageOptions> = {}) {
  const s = await d.createStage({ width: 1000, height: 1000, seed: "dragon", paper: "#fbe9cf", ...options });
  const { blob, curve, limb, ellipse, drift } = d, line = "#27407f";

  // Room and table.
  s.wash(blob([[-20, -20, 1], [1020, -20, 1], [1020, 640, 1], [-20, 640, 1]]), { color: ["#6b3a5e", "#8f4a5c", "#54386c"], patches: 0.8, wobble: 6, angle: 1.2 });
  s.wash(blob([[240, 40], [560, -20], [830, 120], [880, 400], [700, 600], [320, 600], [170, 340]]), { color: ["#c9695a", "#e0915f", "#b9566a"], patches: 0.7, rough: 0.95, wobble: 12 });
  s.wash(blob([[350, 160], [600, 110], [740, 300], [640, 520], [400, 520], [300, 330]]), { color: ["#f2b065", "#f8cd84"], patches: 0.5, soft: 34, opacity: 0.85 });
  s.hatch(blob([[60, 60], [260, 40], [230, 260], [90, 330]]), { color: "#d9a0c0", width: 24, spacing: 18, angle: -0.9, pressure: 0.38, tooth: 0.95, scribble: 0.4 });
  s.hatch(blob([[820, 90], [960, 60], [970, 360], [860, 330]]), { color: "#7fa3cc", width: 22, spacing: 19, angle: -1.2, pressure: 0.38, tooth: 0.95 });
  const table = blob([[-20, 620, 1], [300, 588], [700, 596], [1020, 626, 1], [1020, 1020, 1], [-20, 1020, 1]]);
  s.wash(table, { color: ["#3f6f86", "#5f93a0", "#34557c"], patches: 0.8, wobble: 5, angle: 0.02 });
  s.wash([limb([[0, 700], [300, 676], [620, 700]], [20, 40, 16]), limb([[420, 930], [720, 900], [1010, 930]], [24, 60, 30])], { color: ["#8fbdbd", "#b5d3c6"], dry: 0.4, within: table });
  const cloth = blob([[90, 800], [230, 690], [520, 654], [830, 700], [930, 810], [800, 920], [480, 950], [190, 910]]);
  s.wash(cloth, { color: ["#f1dcb8", "#fbeed3", "#e6c39c"], patches: 0.6, rough: 0.5, wobble: 8 });
  s.dabs(drift(d.place(cloth, { scale: 0.93, ox: 510, oy: 800 }), 44, { seed: "dots" }), { color: ["#d8504a", "#ef8f7c"], size: [10, 18], tooth: 0.05 });
  s.contour(cloth, { color: "#a8506a", width: 5, breaks: 0.3 });

  // Teapot.
  const pot = blob([[380, 470], [430, 420, 1], [590, 418, 1], [650, 470], [678, 580], [640, 700], [560, 742, 1], [440, 742, 1], [370, 690], [342, 580]]), spout = limb([[640, 640], [724, 600], [752, 510], [800, 480]], [86, 56, 40, 34], { cap: 0 }), handle = limb([[372, 500], [286, 470], [262, 580], [350, 660]], [24, 28, 28, 24]);
  s.wash(blob([[300, 760], [500, 720], [760, 750], [700, 800], [380, 810]]), { color: "#6b4a7e", opacity: 0.7, rough: 0.9 });
  s.wash([handle, spout], { color: ["#e6b04a", "#f6d27e"], pooling: 0.3 }).contour([handle, spout], { color: line, width: 6 });
  s.wash(pot, { color: ["#e8a93c", "#f8d683", "#d98a35"], patches: 0.7, angle: 1.3, pooling: 0.3 });
  s.hatch(blob([[590, 470], [660, 560], [640, 690], [560, 735], [600, 600]]), { color: "#a8506a", within: pot, width: 10, spacing: 14, angle: -1.15, pressure: 0.62, tooth: 0.8 });
  s.hatch(blob([[390, 480], [440, 460], [420, 620], [372, 620]]), { color: "#fffbe8", within: pot, width: 17, spacing: 13, angle: -1.3, pressure: 0.52, tooth: 0.9 });
  s.stroke(curve([[352, 540], [420, 566], [510, 572], [600, 564], [670, 538]]), { color: "#d8504a", width: 11, tooth: 0.4 });
  s.dabs(drift(curve([[360, 602], [510, 632], [668, 600]]), 9, { seed: "potdots" }), { color: ["#3f6f86", "#d8504a"], size: [16, 24], squash: 0.9 });
  s.contour(pot, { color: line, width: 7 });
  const lid = blob([[420, 426, 1], [450, 392], [510, 380], [570, 392], [602, 424, 1], [510, 438]]), knob = ellipse(510, 368, 20, 17);
  s.wash(lid, { color: ["#f8d683", "#e8a93c"] }).contour(lid, { color: line, width: 6 }).wash(knob, { color: "#d8504a" }).contour(knob, { color: line, width: 5 });

  // The dragon: one long tapering body, tail behind the pot, neck and head in front.
  const green: Hex[] = ["#4f8f6a", "#7fb574", "#3a7468"], belly: Hex[] = ["#f3dda0", "#fbeec4"];
  const spine: Point[] = [[860, 664], [912, 742], [884, 836], [770, 884], [620, 896], [450, 890], [310, 862], [206, 790], [190, 700], [250, 640]], girth = [16, 44, 84, 124, 148, 152, 140, 112, 88, 76];
  const wing = (dx: number, k: number, id: string) => {
    const root: Point = [560 + dx, 846], w = blob([[root[0], root[1], 1], [root[0] + 40 * k, root[1] - 130 * k], [root[0] + 176 * k, root[1] - 206 * k, 1], [root[0] + 168 * k, root[1] - 120 * k], [root[0] + 214 * k, root[1] - 74 * k, 1], [root[0] + 150 * k, root[1] - 48 * k], [root[0] + 160 * k, root[1] + 8, 1], [root[0] + 70 * k, root[1] + 14]]);
    s.wash(w, { color: ["#d8705a", "#f0a070", "#b84f62"], patches: 0.7, angle: -0.8, seed: id }).hatch(w, { color: "#8a2f5c", within: w, width: 8, spacing: 16, angle: -0.95, pressure: 0.55, tooth: 0.8, seed: id + "h" });
    s.contour(w, { color: line, width: 6, seed: id + "c" });
    s.stroke([curve([root, [root[0] + 90 * k, root[1] - 90 * k], [root[0] + 176 * k, root[1] - 206 * k]]), curve([root, [root[0] + 110 * k, root[1] - 52 * k], [root[0] + 214 * k, root[1] - 74 * k]])], { color: line, width: 5, seed: id + "r" });
  };
  wing(60, 0.8, "farwing");
  const body = limb(spine, girth);
  s.wash(body, { color: green, patches: 0.9, pooling: 0.25, angle: 0.1 });
  s.wash(limb(spine.map(([x, y], i): Point => [x + (i > 6 ? 18 : 0), y + (i > 1 && i < 8 ? girth[i]! * 0.3 : 0)]), girth.map((g, i) => (i < 2 ? g * 0.3 : g * 0.34))), { color: belly, within: body, patches: 0.4, opacity: 0.92 });
  for (let i = 0; i < 20; i++) { const t = 0.16 + i * 0.038, line2 = body.spine, p = line2[Math.floor(t * (line2.length - 1))]!, w = 24; s.stroke(curve([[p[0] - w * 0.3, p[1] + 22], [p[0], p[1] + 44], [p[0] - 4, p[1] + 66]]), { color: "#c99b5a", width: 4, tooth: 0.5, seed: "plate" + i, within: body }); }
  s.stroke(d.scatter(limb(spine.slice(2), girth.slice(2).map((g) => g * 0.55)), 60, { gap: 24, seed: "scales" }).map(([x, y]) => d.arc(x, y - 14, 13, 11, 0.3, 2.9)), { color: ["#2c5f62", "#b9d98a"], width: 5, tooth: 0.6, within: body });
  s.hatch(limb(spine.slice(2), girth.slice(2).map((g) => g * 0.4)), { color: "#d9ec9c", within: body, width: 18, spacing: 16, angle: 0.4, pressure: 0.38, tooth: 0.95, fade: 0.8 });
  // Ridge of small spikes along the back.
  const spikes = body.spine.map((p, i) => ({ p, q: body.spine[i + 2]!, r: body.spread[i]! / 2 })).filter((_, i) => i % 7 === 3 && i < body.spine.length - 40).map(({ p, q, r }) => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, ux = (q[0] - p[0]) / l, uy = (q[1] - p[1]) / l, z = 12 + r * 0.26, on = (along: number, out: number): Point => [p[0] + ux * along - uy * out, p[1] + uy * along + ux * out];
    const [a, tip, b] = [on(-z * 0.7, r * 0.92), on(0, r + z), on(z * 0.7, r * 0.92)];
    return blob([a, [tip[0], tip[1], 1], b]);
  });
  s.wash(spikes, { color: ["#e8804f", "#f6b26a"], patches: 0.2 }).contour(spikes, { color: line, width: 4 });
  s.contour(body, { color: [line, "#3f63a8"], width: 7.5 });
  wing(-60, 1, "nearwing");

  // Head on its own paws, eyes shut.
  const paw = (x: number, y: number, id: string) => { const p = blob([[x - 46, y], [x - 20, y - 26], [x + 34, y - 22], [x + 56, y + 6], [x + 20, y + 24], [x - 34, y + 22]]); s.wash(p, { color: green, patches: 0.4, seed: id }).contour(p, { color: line, width: 6, seed: id + "c" }); s.dabs([[x - 34, y + 20], [x - 8, y + 25], [x + 18, y + 24]], { color: belly, size: [12, 15], angle: 1.4, seed: id + "n" }); };
  paw(420, 846, "p1"); paw(330, 862, "p2");
  const head = blob([[212, 640], [250, 566], [330, 548], [392, 596], [452, 668], [520, 706], [536, 756], [494, 796], [400, 806], [300, 790], [222, 740]]);
  s.wash([limb([[292, 566], [270, 500], [222, 452]], [38, 26, 6]), limb([[340, 560], [342, 494], [312, 436]], [36, 24, 6])], { color: ["#f3dda0", "#e0b06a"], pooling: 0.3 }).contour([limb([[292, 566], [270, 500], [222, 452]], [38, 26, 6]), limb([[340, 560], [342, 494], [312, 436]], [36, 24, 6])], { color: line, width: 5 });
  s.wash(head, { color: green, patches: 0.7, angle: 0.7, pooling: 0.2 });
  s.wash(blob([[330, 756], [430, 742], [532, 748], [496, 796], [400, 806], [320, 792]]), { color: belly, within: head, patches: 0.3 });
  s.hatch(blob([[250, 580], [330, 560], [400, 620], [330, 660], [250, 650]]), { color: "#d9ec9c", within: head, width: 17, spacing: 13, angle: 0.8, pressure: 0.46, tooth: 0.92 });
  s.dabs([[330, 716]], { color: "#f08a80", size: 56, squash: 0.8, tooth: 0.05 }).dabs([[330, 716]], { color: "#d8504a", size: 26, squash: 0.8, tooth: 0.2 });
  s.contour(head, { color: [line, "#3f63a8"], width: 7.5 });
  s.stroke([curve([[344, 668], [372, 688], [404, 690], [432, 676]]), curve([[352, 632], [386, 634], [418, 652]])], { color: line, width: 7, tooth: 0.2 });
  s.stroke([curve([[372, 690], [366, 702]]), curve([[396, 692], [396, 706]]), curve([[418, 686], [424, 698]])], { color: line, width: 4 });
  s.stroke(curve([[528, 748], [470, 760], [410, 756], [368, 738]]), { color: line, width: 6, tooth: 0.25 });
  s.dabs([[508, 716]], { color: line, size: 13, squash: 0.6, angle: 0.5 });
  const ear = blob([[218, 648, 1], [150, 610], [104, 632, 1], [134, 664], [120, 706, 1], [174, 704], [220, 712, 1]]);
  s.wash(ear, { color: ["#d8705a", "#f0a070"] }).hatch(ear, { color: "#8a2f5c", within: ear, width: 7, spacing: 14, angle: 0.1, pressure: 0.6 }).contour(ear, { color: line, width: 6 });

  // Steam and sleep.
  s.wash([blob([[790, 440], [830, 350], [790, 260], [850, 200], [880, 290], [860, 380], [826, 450]])], { color: ["#fdf3e6", "#e9d5e2"], soft: 22, opacity: 0.5 });
  s.stroke([curve([[806, 462], [840, 390], [796, 320], [850, 240], [900, 200], [880, 150], [840, 170], [870, 220]]), curve([[826, 470], [872, 420], [858, 350], [900, 300]])], { color: "#fff7ea", width: 9, tooth: 0.55 });
  s.stroke(curve([[556, 712], [600, 690], [612, 654], [586, 648], [588, 676], [640, 668]]), { color: "#fff7ea", width: 6, tooth: 0.5 });
  s.stroke([[150, 520, 26], [104, 440, 36], [70, 330, 48]].map(([x, y, z]) => curve([[x!, y!], [x! + z!, y! - z! * 0.1, 1], [x! + z! * 0.1, y! + z! * 0.9, 1], [x! + z! * 1.1, y! + z! * 0.8]])), { color: "#ffd98a", width: 8, tooth: 0.5 });
  return s;
}
