import { blob, createStage, curve, limb, union } from "./engine/index.js";
import { hand } from "./engine/hand.js";

const W = 1200, H = 840;
const s = await createStage({ width: W, height: H, seed: "my-piece", paper: "#f4ead8" });
const h = hand(s), paper = h.bare();

// Placeholder colours: replace every one. Choose the light first, then three to five neighbours for each big area and a line
// colour that belongs to this subject ("Start from the light" in references/colour.md).
const wall = ["#dd9a78", "#e9b594", "#cb805f", "#efcba4"], floor = ["#7d8550", "#989d66", "#666d42", "#b3ae78"];
const body = ["#f1e6cf", "#e3d3b4"], line = "#2c4a30", spark = ["#c8402f", "#fff4dc"];

// 1. The place, back to front: two or three big shapes that run off the page. Edges need not meet; paper may show between.
h.ground(s, blob([[-30, -30, 1], [W + 30, -30, 1], [W + 30, 570, 1], [640, 602], [-30, 560, 1]]), wall, { seed: "wall", angle: -0.5, without: paper });
h.ground(s, blob([[-30, 575, 1], [620, 612], [W + 30, 582, 1], [W + 30, H + 30, 1], [-30, H + 30, 1]]), floor, { seed: "floor", angle: 0.06, busy: 0.6, without: paper });

// 2. What it stands on or in front of: chalk of a darker neighbour under it, so that it has weight.
h.rub(s, blob([[400, 690], [820, 684], [880, 730], [560, 760], [380, 728]]), "#46502c", { seed: "shadow", angle: 0.05, press: 0.6 });

// 3. The subject: replace this teapot. Build it from simple shapes, joined into one.
const pot = union([blob([[440, 520], [500, 410], [620, 380], [740, 420], [790, 530], [740, 660], [600, 700], [480, 650]]), limb([[770, 560], [850, 510], [880, 420]], [70, 46, 34])]);
h.subject(s, pot, { color: body, line, shade: blob([[640, 560], [790, 520], [760, 680], [620, 700]]), inner: curve([[520, 432], [610, 452], [716, 432]]) });

// 4. One or two free lines that stand for something: here, steam.
h.loose(s, curve([[884, 396], [850, 320], [930, 260], [880, 170], [950, 110]]), "#fffaf0", { seed: "steam" });

// 5. A few thick touches, last.
h.touches(s, curve([[180, 760], [280, 720], [390, 770]]), 9, spark);

s.render();
