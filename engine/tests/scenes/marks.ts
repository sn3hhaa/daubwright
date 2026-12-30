// A swatch sheet: every mark at its defaults and at the ends of its range.
import * as d from "../../src/index.ts";
import type { StageOptions } from "../../src/types.ts";

export default async function (options: Partial<StageOptions> = {}) {
  const s = await d.createStage({ width: 1200, height: 835, seed: "swatch", ...options });
  s.wash(d.rect(20, 20, 370, 250), { color: ["#7c810c", "#b9b110", "#495720"] });
  s.wash(d.blob([[420, 40], [600, 20], [760, 60], [780, 200], [600, 270], [430, 220]]), { color: ["#fcd4b5", "#f5ac8f"], patches: 0.8, angle: -0.5 });
  s.wash(d.blob([[640, 60], [800, 30], [860, 180], [700, 240]]), { color: ["#c2c8cf", "#c7b7d3"], soft: 22, opacity: 0.85 });
  s.wash(d.blob([[900, 40], [1160, 30], [1170, 250], [920, 260]]), { color: ["#28391d", "#495720"], blooms: 2, pooling: 0.8 });
  s.hatch(d.rect(40, 60, 150, 180), { color: "#28391d", angle: -1.1, tooth: 0.35, pressure: 0.85 });
  s.hatch(d.rect(210, 60, 160, 90), { color: "#e4e79a", angle: 0.1 });
  s.hatch(d.rect(210, 165, 160, 90), { color: "#e4e79a", angle: 0.1, spacing: 4, pressure: 0.6 });
  s.hatch(d.ellipse(1040, 150, 100, 80), { color: "#fbf6f4", scribble: 0.9, width: 7, spacing: 9 });
  const goat = d.blob([[80, 420], [160, 330], [300, 320], [380, 400], [340, 520], [200, 560], [100, 520]]);
  s.wash(goat, { color: ["#c8dbdd", "#ddeaeb", "#b9cbd6"] });
  s.contour(goat, { color: "#0d4b8c" });
  s.hatch(d.blob([[110, 500], [200, 540], [320, 510], [300, 470], [160, 470]]), { color: "#2364ac", within: goat, tooth: 0.5 });
  const box = d.poly([[430, 330], [600, 320], [620, 480], [440, 500]]);
  s.wash(box, { color: ["#f2b548", "#dc8348"] }).contour(box, { color: "#5a1f4a", passes: 2, slip: 4 });
  s.wash(d.limb([[660, 340], [800, 300], [1160, 340]], [60, 80, 40]), { color: ["#7c810c", "#b9b110"], dry: 0.5 });
  s.wash(d.limb([[660, 440], [860, 400], [1160, 440]], [60, 80, 40]), { color: ["#8a3f5c", "#e98a8a"], dry: 0.15 });
  s.stroke(d.curve([[650, 540], [760, 480], [880, 520], [860, 580], [800, 540], [960, 480], [1160, 520]]), { color: "#b9c3e6", width: 9 });
  s.stroke(d.curve([[60, 640], [200, 590], [380, 640]]), { color: "#f0909d", width: 8, tooth: 0.3 });
  s.stroke(d.curve([[60, 680], [200, 630], [380, 680]]), { color: "#0d4b8c", width: 5, tooth: 0.95, pressure: 0.6 });
  s.wash(d.rect(420, 600, 740, 210), { color: ["#495720", "#7c810c"], patches: 0.7 });
  s.dabs(d.scatter(d.rect(440, 620, 330, 170), 24, { gap: 26 }), { color: "#fbf6f4", size: [14, 30], tooth: 0.5 });
  s.dabs(d.scatter(d.rect(800, 620, 330, 170), 24, { gap: 26 }), { color: ["#f89381", "#f0909d"], size: [14, 30] });
  s.wash(d.rect(40, 710, 150, 100), { color: "#2364ac", wet: 0 }).wash(d.rect(120, 730, 200, 60), { color: "#f2d548", wet: 1 });
  s.wash(d.rect(250, 690, 60, 130), { color: "#8a3f5c", mode: "glaze", opacity: 0.6 });
  s.scumble(d.rect(860, 330, 300, 220), { color: ["#1fb0a8", "#4b2a80", "#ff7a5a"], size: 90 });
  s.contour(d.ellipse(1010, 440, 80, 60), { color: "#1b1246", halo: "#fff3d8" }).contour(d.ellipse(1010, 440, 46, 32), { color: "#1b1246", vary: 0 });
  s.dabs(Array.from({ length: 24 }, (_, i) => [340 + (i % 8) * 9, 700 + Math.floor(i / 8) * 14] as const), { color: "#5a1f4a", size: 6, tooth: 0.3 });
  s.wash(d.ellipse(790, 700, 110, 90), { color: "#ffb35a", mode: "light", soft: 34 });
  return s;
}
