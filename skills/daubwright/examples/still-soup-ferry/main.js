// The late ferry: the last boat home crosses a bowl of tomato soup, and somebody has already lifted the spoon.
import { blob, createStage, curve, ellipse, limb, poly, union } from "./engine/index.js";
import { hand } from "./engine/hand.js";

const W = 1200, H = 900, line = "#26452b";
const s = await createStage({ width: W, height: H, seed: "ferry", paper: "#f3ead9" }), h = hand(s), paper = h.bare();

// The table, seen from above: cool and quiet, so that the soup glows.
h.ground(s, blob([[-30, -30, 1], [W + 30, -30, 1], [W + 30, H + 30, 1], [-30, H + 30, 1]]), ["#a3a35c", "#bdb878", "#87894a", "#cfc595"], { seed: "table", angle: 0.25, without: paper });

// The bowl is far bigger than the boat, and leaves the frame.
const rim = ellipse(700, 520, 760, 520, -0.05), soup = ellipse(706, 520, 640, 412, -0.05);
h.rub(s, blob([[-10, 640], [180, 860], [520, 1000], [300, 940], [20, 820]]), "#4b4f24", { seed: "under bowl", angle: 0.7, press: 0.7 });
h.subject(s, rim, { color: ["#f1e9d6", "#e2d9c6", "#d5d3cb"], line, width: 6, seed: "bowl", angle: 0.9 });
h.ground(s, soup, ["#d9603a", "#e88650", "#c4472f", "#eea868"], { seed: "soup", angle: 0.1, busy: 0.5, chalk: 0.8 });
s.contour(soup, { color: "#8c2f2c", width: 6, breaks: 0.3, seed: "tide" });

// The spoon comes in from the corner, like a headland.
const spoon = union([limb([[1240, 40], [1040, 190], [930, 270]], [58, 44, 40]), blob([[960, 230], [900, 250], [800, 330], [790, 400], [860, 410], [950, 340], [980, 280]])]);
h.subject(s, spoon, { color: ["#b9c1c4", "#d6d8d2", "#98a5b3"], line, seed: "spoon", angle: -0.6, shade: blob([[800, 360], [900, 330], [960, 270], [950, 350], [860, 420]]) });

// Wake, then the ferry: a few shapes, one line, three late passengers.
h.rub(s, blob([[560, 640], [760, 660], [980, 730], [760, 716], [540, 676]]), "#ffd9a8", { seed: "wake", angle: 0.2, press: 0.62 });
const hull = blob([[330, 600, 1], [610, 604, 1], [570, 662], [390, 666]]), cabin = poly([[400, 602], [402, 544], [540, 546], [542, 602]], { round: 6 }), funnel = poly([[488, 546], [490, 492], [520, 490], [520, 546]]);
h.subject(s, [funnel, cabin], { color: ["#f0c457", "#e0a53e"], line, seed: "cabin" });
h.subject(s, hull, { color: ["#eef0ea", "#cfd9dc"], line, seed: "hull", shade: blob([[470, 630], [600, 620], [570, 668], [440, 670]]) });
s.wash([poly([[414, 556], [442, 555], [442, 578], [414, 579]]), poly([[456, 556], [484, 557], [483, 579], [456, 578]]), poly([[500, 557], [527, 556], [528, 578], [500, 579]])], { color: ["#fff3cf", "#ffe3a0"], seed: "lit windows" });
s.wash([ellipse(566, 580, 9, 10), blob([[553, 602, 1], [557, 588], [576, 588], [580, 603, 1]]), ellipse(366, 582, 8, 9), blob([[354, 602, 1], [358, 590], [375, 590], [379, 602, 1]])], { color: [line, "#4d6a45"], seed: "passengers" });

// The ferry's smoke and the soup's steam are the same thing.
h.loose(s, curve([[506, 484], [470, 400], [560, 330], [500, 230], [590, 150], [560, 60]]), "#fff8ea", { seed: "smoke", width: 11, press: 0.72 });
h.rub(s, blob([[500, 60], [640, 40], [660, 180], [560, 260], [500, 200]]), "#fff8ea", { seed: "steam", angle: -1.1, press: 0.45, within: rim });
h.loose(s, curve([[250, 520], [220, 420], [300, 340], [270, 250]]), "#ffe9cf", { seed: "steam 2" });

// Croutons for islands, basil for weed.
h.subject(s, [poly([[830, 600], [900, 584], [930, 640], [860, 664]], { round: 8 }), poly([[1010, 520], [1064, 520], [1070, 572], [1016, 580]], { round: 8 })], { color: ["#e6bd78", "#cf9a55"], line: "#6d3320", seed: "croutons" });
h.touches(s, curve([[330, 740], [470, 800], [640, 790]]), 9, ["#5f7a3a", "#86994a"], { size: [12, 30] });
s.render();
