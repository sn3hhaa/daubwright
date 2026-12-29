import { blob, createStage, curve, ellipse, limb, panels, rect, say, union } from "./engine/index.js";
import { hand } from "./engine/hand.js";

const W = 900, H = 1200, line = "#33305c";
const stage = await createStage({ width: W, height: H, seed: "my-book", paper: "#f4ead8" }), h = hand(stage);

// One character, drawn by one function and used in every panel. Only pose, place and size change.
function visitor(s, x, y, k, { look = 0, id }) {
  const body = union([blob([[x - 52 * k, y], [x - 40 * k, y - 74 * k], [x + 4 * k, y - 104 * k], [x + 47 * k, y - 66 * k], [x + 50 * k, y]]), limb([[x, y - 96 * k], [x + 12 * k, y - 136 * k]], [12 * k, 6 * k])]);
  h.subject(s, body, { color: ["#8fb0a4", "#b9cdb9"], line, seed: "visitor " + id, width: Math.max(3, 4.4 * k), shade: blob([[x + 14 * k, y - 60 * k], [x + 48 * k, y - 62 * k], [x + 50 * k, y], [x + 8 * k, y]]) });
  s.dabs([[x + (look * 14 - 12) * k, y - 60 * k], [x + (look * 14 + 13) * k, y - 60 * k]], { color: line, size: 8 * k, seed: id + "eyes" });
  h.loose(s, curve([[x + (look * 14 - 8) * k, y - 42 * k], [x + look * 14 * k, y - 37 * k], [x + (look * 14 + 9) * k, y - 43 * k]]), line, { width: 3 * k, seed: id + "mouth" });
  return [x + look * 14 * k, y - 44 * k];
}

/** Lays out the frames, paints each one past its edges, then cuts it to the frame and draws the frame by hand. */
const page = (rows, art) => (s) => panels({ x: 44, y: 44, w: W - 88, h: H - 88, rows, slant: 7 }).forEach((f, i) => {
  art[i](s.view({ within: f, seed: "panel" + i }), f, "p" + i);
  s.contour(f, { color: line, width: 3.6, vary: 1.2, breaks: 0.04, seed: "frame" + i });
});
const all = (f) => rect(f.x - 20, f.y - 20, f.w + 40, f.h + 40), below = (f, t) => blob([[f.x - 20, f.y + f.h * t, 1], [f.x + f.w * 0.5, f.y + f.h * (t - 0.04)], [f.x + f.w + 20, f.y + f.h * (t + 0.02), 1], [f.x + f.w + 20, f.y + f.h + 20, 1], [f.x - 20, f.y + f.h + 20, 1]]);

stage.pages([
  page([{ height: 1.3, cells: [1] }, { height: 1, cells: [3, 2] }], [
    (s, f, id) => { h.ground(s, all(f), ["#d3a184", "#e2bd98", "#b98a86"], { seed: "wall", angle: -0.6 }); h.ground(s, below(f, 0.74), ["#5b4a62", "#74607a"], { seed: "floor" }); const mouth = visitor(s, f.x + f.w * 0.62, f.y + f.h * 0.88, 2.2, { look: -0.6, id }); say(s, "The stairs were here yesterday.", { x: f.x + 40, y: f.y + 40, to: mouth, line }); },
    (s, f, id) => { h.ground(s, all(f), ["#3f4d74", "#5a6a92", "#33395c"], { seed: "dark", angle: 0.9 }); h.rub(s, ellipse(f.x + f.w * 0.42, f.y + f.h * 0.9, 120, 20), "#20264a", { seed: "under" }); visitor(s, f.x + f.w * 0.4, f.y + f.h * 0.9, 1.3, { look: 0.8, id }); },
    (s, f, id) => { h.ground(s, all(f), ["#e8c873", "#dba95a"], { seed: "near", busy: 0.1 }); visitor(s, f.x + f.w * 0.5, f.y + f.h * 1.1, 2.9, { id }); },
  ]),
]);
