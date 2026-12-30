// The last tram, in the rain. Night colours, one warm thing, everything else reflected.
import * as d from "../../src/index.ts";
import type { Hex, Point, StageOptions } from "../../src/types.ts";

export default async function (options: Partial<StageOptions> = {}) {
  const W = 1280, H = 800, s = await d.createStage({ width: W, height: H, seed: "tram", paper: "#efe6dc", ...options });
  const { blob, curve, limb, poly, ellipse, drift, scatter } = d, line = "#1d1b4a", rng = d.makeRng("rain");
  const amber: Hex[] = ["#ffc95e", "#ffe6a0", "#ffb347"];

  // Street: dark blue air, building masses, a wet road.
  s.wash(blob([[-20, -20, 1], [W + 20, -20, 1], [W + 20, 560, 1], [-20, 560, 1]]), { color: ["#2b3f78", "#45559a", "#6b63a8"], patches: 0.8, wobble: 6, angle: -0.4, blooms: 2 });
  s.wash(blob([[380, -20], [760, -20], [860, 200], [760, 420], [480, 430], [350, 200]]), { color: ["#8a78b8", "#b08cb8", "#6f74b4"], patches: 0.6, rough: 0.95, wobble: 10 });
  const mass = (pts: Point[], color: Hex[], id: string) => { const m = poly(pts); s.wash(m, { color, patches: 0.8, wobble: 5, angle: 1.5, seed: id }); return m; };
  mass([[-20, -20], [230, -20], [300, 90], [310, 560], [-20, 580]], ["#1f2a5a", "#33407c", "#2a2150"], "left");
  mass([[1010, 120], [1130, 20], [1300, -20], [1300, 580], [1000, 550]], ["#242655", "#3c3f80", "#4a2f66"], "right");
  mass([[640, 210], [700, 170], [790, 180], [800, 540], [640, 540]], ["#3d4a8a", "#5661a0"], "back");
  const left = d.face([[-20, 20], [300, 100], [306, 470], [-20, 540]]), right = d.face([[1006, 130], [1300, 10], [1300, 520], [1004, 470]]);
  for (const [k, on] of [left, right].entries()) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const lit = rng() < 0.45, u = 0.14 + i * 0.3, v = 0.08 + j * 0.3, win = poly([on(u, v), on(u + 0.15, v), on(u + 0.15, v + 0.19), on(u, v + 0.19)]);
    s.wash(win, { color: lit ? amber : ["#4a5fa6", "#7488c0"], patches: 0.5, rough: 0.3, seed: "w" + k + i + j }).contour(win, { color: line, width: 5, seed: "wl" + k + i + j });
    if (lit) s.stroke(curve([on(u + 0.075, v), on(u + 0.075, v + 0.19)]), { color: line, width: 4, seed: "wb" + k + i + j });
  }
  const road = blob([[-20, 540, 1], [320, 500], [700, 492], [1010, 500], [1300, 540, 1], [1300, 820, 1], [-20, 820, 1]]);
  s.wash(road, { color: ["#27356a", "#4a5796", "#6d68a6"], patches: 0.9, wobble: 5, angle: 0, blooms: 2 });
  // Reflections first: down-strokes of the tram's red and its windows.
  s.wash([limb([[430, 640], [436, 720], [426, 800]], [90, 80, 40]), limb([[600, 650], [606, 730], [596, 810]], [120, 100, 50]), limb([[800, 640], [806, 710], [800, 790]], [110, 90, 40])], { color: ["#b83a44", "#e0604f"], dry: 0.36, opacity: 0.85, within: road });
  s.wash([limb([[380, 660], [384, 740], [376, 800]], [46, 40, 16]), limb([[520, 670], [526, 750], [518, 806]], [40, 34, 14]), limb([[700, 670], [706, 760], [698, 806]], [44, 36, 14]), limb([[1120, 560], [1126, 660], [1116, 740]], [40, 40, 16]), limb([[120, 590], [126, 690], [116, 770]], [44, 40, 16])], { color: amber, dry: 0.42, opacity: 0.85, within: road });
  s.stroke([curve([[500, 560], [380, 680], [250, 810]]), curve([[620, 560], [560, 680], [500, 815]])], { color: "#c5cdf0", width: 7, tooth: 0.75 });

  // The tram: a rounded box seen a little from its front.
  const at = d.camera({ px: 640, py: 604, scale: 88, yaw: -0.62, pitch: 0.07, distance: 15 }), L = 3.7, D = 1.15, T = 3.0;
  const side = poly([at(-L, 0.25, D), at(L, 0.25, D), at(L, T, D), at(-L, T, D)], { round: 14 }), front = poly([at(-L, 0.25, -D), at(-L, 0.25, D), at(-L, T, D), at(-L, T, -D)], { round: 20 });
  s.wash(blob([at(-L - 0.3, 0, -D), at(-L - 0.4, 0, D + 0.2), at(0, 0, D + 0.5), at(L + 0.2, 0, D + 0.3), at(L, 0, -D)]), { color: line, opacity: 0.8, rough: 0.9 });
  const roof = poly([at(-L - 0.05, T, D), at(L, T, D), at(L - 0.4, T + 0.34, 0.2), at(-L + 0.4, T + 0.36, 0.2), at(-L - 0.05, T, -D)], { round: 10 });
  s.wash(roof, { color: ["#6d6aa8", "#9a93c4"], patches: 0.6 }).contour(roof, { color: line, width: 6 });
  s.wash(side, { color: ["#c23a40", "#dd5a4a", "#a32c48"], patches: 0.7, angle: 0.06, wobble: 3 });
  s.wash(front, { color: ["#9c2a48", "#b93a48"], patches: 0.6, angle: 1.4, wobble: 3 });
  s.wash(poly([at(-L, 1.45, D), at(L, 1.45, D), at(L, 1.62, D), at(-L, 1.62, D)]), { color: ["#f6e2bd", "#fbf1d9"], patches: 0.2, wobble: 2 });
  s.hatch(poly([at(-L, 0.3, D), at(L, 0.3, D), at(L, 0.85, D), at(-L, 0.85, D)]), { color: line, within: side, width: 11, spacing: 13, angle: 0.08, pressure: 0.52, tooth: 0.85, fade: 0.8 });
  s.hatch(poly([at(-L, 1.0, D), at(L, 1.0, D), at(L, 1.4, D), at(-L, 1.4, D)]), { color: "#ffb08c", within: side, width: 18, spacing: 16, angle: 0.05, pressure: 0.38, tooth: 0.95, fade: 0.8 });
  // Windows with people behind them, as shapes only.
  for (let i = 0; i < 6; i++) {
    const x0 = -L + 0.32 + i * 1.2, x1 = x0 + 0.92, isDoor = i === 1, y0 = isDoor ? 0.42 : 1.78, win = poly([at(x0, T - 0.24, D), at(x1, T - 0.24, D), at(x1, y0, D), at(x0, y0, D)], { round: 7 });
    s.wash(win, { color: amber, patches: 0.6, rough: 0.2, wobble: 1.5, seed: "tw" + i });
    if (i !== 1 && i !== 4) {
      const [hx, hy] = at(x0 + 0.4 + (i % 2) * 0.12, 2.22, D), r = 17 - i * 0.8, coat = (["#3f5f94", "", "#7a3f78", "#2f6f78", "", "#8a4a4c"] as const)[i]! as Hex;
      s.wash(blob([[hx - r * 1.5, hy + r * 3.2, 1], [hx - r * 1.2, hy + r * 1.4], [hx, hy + r * 0.8], [hx + r * 1.2, hy + r * 1.4], [hx + r * 1.5, hy + r * 3.2, 1]]), { color: coat, within: win, patches: 0.3, seed: "coat" + i });
      s.wash(ellipse(hx, hy, r * 0.78, r), { color: d.skins[(i * 2 + 1) % 6]!.base, within: win, patches: 0, seed: "head" + i });
      s.wash(blob([[hx - r, hy + r * 0.1], [hx - r * 0.8, hy - r], [hx + r * 0.3, hy - r * 1.3], [hx + r, hy - r * 0.4], [hx + r * 0.7, hy], [hx, hy - r * 0.45]]), { color: ["#2c1f45", "#5a3346"], within: win, patches: 0, seed: "hair" + i });
    }
    if (isDoor) s.stroke(curve([at((x0 + x1) / 2, T - 0.24, D), at((x0 + x1) / 2, y0, D)]), { color: line, width: 6, taper: 0.1 });
    s.contour(win, { color: line, width: 6, seed: "twl" + i });
  }
  const pane = poly([at(-L, T - 0.26, -D + 0.2), at(-L, T - 0.26, D - 0.2), at(-L, 1.7, D - 0.2), at(-L, 1.7, -D + 0.2)], { round: 9 });
  s.wash(pane, { color: ["#ffe6a0", "#ffc95e", "#c9a0b0"], patches: 0.8 }).contour(pane, { color: line, width: 6 });
  const [dx, dy] = at(-L, 2.1, -0.15);
  s.wash(blob([[dx - 24, dy + 48, 1], [dx - 19, dy + 18], [dx, dy + 8], [dx + 19, dy + 18], [dx + 24, dy + 48, 1]]), { color: "#3a4a8c", within: pane, patches: 0.3 });
  s.wash(ellipse(dx, dy - 6, 12, 15), { color: d.skins[3]!.base, patches: 0 });
  s.wash(blob([[dx - 15, dy - 10], [dx - 11, dy - 25], [dx + 11, dy - 25], [dx + 16, dy - 9], [dx, dy - 13]]), { color: "#27306e", patches: 0 });
  for (const z of [-0.62, 0.62]) {
    const [lx, ly] = at(-L - 0.02, 1.05, z);
    s.wash(ellipse(lx, ly, 74, 60), { color: "#ffe6a0", soft: 26, opacity: 0.55, seed: "halo" + z });
    s.wash(ellipse(lx, ly, 17, 18), { color: ["#fff6d8", "#ffe6a0"], patches: 0, opacity: 1, seed: "lamp" + z }).contour(ellipse(lx, ly, 18, 19), { color: line, width: 5, seed: "rim" + z });
  }
  const sign = poly([at(-L - 0.02, T + 0.3, -0.62), at(-L - 0.02, T + 0.3, 0.62), at(-L - 0.02, T - 0.12, 0.62), at(-L - 0.02, T - 0.12, -0.62)]);
  s.wash(sign, { color: ["#fbf1d9", "#f6e2bd"], patches: 0.2 }).contour(sign, { color: line, width: 5 });
  const [n1, n2] = at(-L - 0.03, T + 0.09, 0);
  s.stroke([curve([[n1 - 12, n2 - 12], [n1 - 1, n2 - 13], [n1 - 9, n2 + 13]]), ellipse(n1 + 12, n2, 6, 11)], { color: "#c23a40", width: 6, tooth: 0.2 });
  s.contour([side, front], { color: line, width: 7.5 });
  for (const x of [-2.5, -1.7, 1.7, 2.5]) { const [wx, wy] = at(x, 0.2, D); s.wash(ellipse(wx, wy, 21, 21), { color: ["#1d1b4a", "#3a3a78"], patches: 0.3, seed: "wheel" + x }).contour(ellipse(wx, wy, 20, 20), { color: "#8a93c8", width: 4, breaks: 0.4, seed: "tyre" + x }); }
  const [px, py] = at(0.4, T + 0.34, 0.2);
  s.stroke([curve([[px - 50, py], [px + 6, py - 54], [px + 60, py - 92]]), curve([[px + 34, py], [px - 6, py - 48], [px + 60, py - 92]])], { color: line, width: 6, tooth: 0.3 });
  s.stroke([curve([[-10, 44], [400, 118], [px + 60, py - 92], [1290, 60]]), curve([[-10, 80], [380, 140], [760, 190]])], { color: line, width: 4, tooth: 0.35, taper: 0 });
  for (const y of [0, 1]) s.dabs([[px + 60, py - 92]], { color: y ? "#ffffff" : "#bfe6ff", size: y ? 12 : 26, seed: "spark" + y });

  // Someone running for it, coat flying.
  const f = d.figure({ x: 1090, y: 690, height: 232, lean: -16, turn: -0.65, legL: [-52, 10], legR: [34, 78], armL: [-70, -96], armR: [42, -6], heads: 6 });
  s.wash(blob([[1010, 694], [1090, 684], [1190, 696], [1090, 712]]), { color: line, opacity: 0.7, rough: 0.9 });
  const coat = blob([[f.joints.shL[0] - 12, f.joints.shL[1] - 4], [f.joints.shR[0] + 12, f.joints.shR[1]], [f.joints.hipR[0] + 40, f.joints.hipR[1] + 6], [f.joints.hipR[0] + 98, f.joints.hipR[1] + 44, 1], [f.joints.hipR[0] + 20, f.joints.hipR[1] + 52], [f.joints.hipL[0] - 20, f.joints.hipL[1] + 30]]);
  d.paintFigure(s, f, { skin: d.skins[1]!, line, top: ["#e8b548", "#f6d485"], bottom: ["#33407c", "#55619c"], hair: "#6b3a2e", seed: "runner" });
  s.wash(coat, { color: ["#e8b548", "#f6d485", "#d3922f"], patches: 0.7, angle: 0.8 }).hatch(coat, { color: "#a8512f", within: coat, width: 8, spacing: 15, angle: 0.8, pressure: 0.55, tooth: 0.8 }).contour(coat, { color: line, width: 6 });
  s.stroke(limb([[f.joints.neck[0], f.joints.neck[1] + 6], [f.joints.neck[0] + 70, f.joints.neck[1] - 16], [f.joints.neck[0] + 134, f.joints.neck[1] + 14]], [16, 20, 8]), { color: "#d8504a", width: 9, tooth: 0.3 });

  // Rain in two depths, rings on the road, glints.
  const fall = (n: number, l: number, id: string) => scatter(poly([[0, 0], [W, 0], [W, H], [0, H]]), n, { gap: 26, seed: id }).map(([x, y]) => curve([[x, y], [x - l * 0.1, y + l * 0.5], [x - l * 0.22, y + l * rng.range(0.7, 1.2)]]));
  s.stroke(fall(90, 46, "far"), { color: "#aab6e2", width: 3, tooth: 0.75, pressure: 0.6 });
  s.stroke(fall(34, 96, "near"), { color: "#e6ecfa", width: 5, tooth: 0.7, pressure: 0.66 });
  s.stroke(scatter(poly([[20, 610], [1260, 600], [1260, 780], [20, 780]]), 16, { gap: 60, seed: "rings" }).map(([x, y]) => d.arc(x, y, 24, 7, 0.3, 5.6)), { color: "#c9d6f4", width: 4, tooth: 0.6 });
  s.hatch(blob([[30, 720], [300, 690], [640, 740], [980, 700], [1250, 740], [1240, 790], [60, 794]]), { color: "#9fc3ea", width: 13, spacing: 21, angle: 0.01, pressure: 0.42, tooth: 0.95, fade: 1 });
  s.dabs(drift(curve([[330, 640], [640, 660], [960, 640]]), 16, { spread: 24, seed: "splash" }), { color: ["#ffe6a0", "#e6ecfa"], size: [5, 13] });
  return s;
}
