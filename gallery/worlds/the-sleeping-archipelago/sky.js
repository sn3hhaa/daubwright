// One light for each place, and the still sea of mist that all of them swim in.
import { makeRng } from "./engine/index.js";

export const AIRS = {
  whale: { near: "#b9c3d6", far: "#8394b8", start: 18, reach: 64, most: 0.85, tone: "#c3cbea" },
  rain: { near: "#d9dcd3", far: "#c5ccc8", start: 16, reach: 60, most: 0.85, tone: "#f2f0e4" },
  under: { near: "#e3c39a", far: "#c99a74", start: 14, reach: 52, most: 0.8, tone: "#f3d3ae" },
  quilt: { near: "#f0d6c8", far: "#e4bdb4", start: 24, reach: 90, most: 0.75, tone: "#fff0dc" },
};
export function buildSky(space, k) {
  const paints = {
    whale: k.sky("sky-night", ["#3d5180", "#4d6394", "#5b72a2", "#33456f"], [["#2f3f69", "#3d5180"], ["#7288b0", "#5b72a2"], ["#6d6f9c", "#5a6896"]], ["#c3cbe0", "#8ba0c6"]),
    rain: k.sky("sky-pewter", ["#c3c8c2", "#b0b9b9", "#d6d5c4", "#a0adb0"], [["#8f9ea4", "#a9b4b4"], ["#efe6b4", "#e3dcbd"], ["#9aa39a", "#b8bcae"]], ["#fbf8e6", "#8797a0"]),
    quilt: k.sky("sky-early", ["#f3d3a6", "#efc3a0", "#f7e3c2", "#e3a898"], [["#fbedcf", "#f7dcb0"], ["#c98a9c", "#dba6a4"], ["#e8b06a", "#f0c78c"]], ["#fff8e6", "#b0708c"]),
  };
  paints.mist = k.sky("sky-mist", ["#dfe0dc", "#d2d6d6", "#e9e6da"], [["#cbd1d3", "#dcdedb"], ["#f1ecdf", "#e3e1d8"]], ["#ffffff", "#c6cdd1"]);
  const sky = space.sky(paints.whale, { low: -0.85, high: 1.05 }), sea = space.place("sea"), r = makeRng("sea");
  const sets = { whale: k.banks("sea-night", [["#dfe3ea", "#c2cbdd"], ["#eae4dc", "#ccd2e0"]], "#f3f1ea"), rain: k.banks("sea-pewter", [["#f1efe2", "#dcdfd8"], ["#e3e4d6", "#cfd6d2"]], "#ffffff"), quilt: k.banks("sea-early", [["#fbe9d3", "#f1cdbb"], ["#f3d3cb", "#e6b9b6"]], "#fffaf0") };
  const banks = Array.from({ length: 48 }, (_, i) => { const a = i * 2.4, d = 26 + i * 1.7; return sea.mist(sets.whale[i % 2], { x: 8 + Math.cos(a) * d * 1.25, z: 14 + Math.sin(a) * d, y: -13.5 + (i % 4) * 1.3, w: 26 + (i % 5) * 6, drift: [0.6, 0.1], range: 30, opacity: 0.9, haze: 0.3 }); });
  return { sky, sea, paints, dress(name) { banks.forEach((b, i) => { b.paint = sets[name][i % 2]; }); } };
}
