// Tallow Quay, told twice over the same shapes: in paint, and in pencil and chalk on the toned paper underneath.
import { blob, bounds, curve, ellipse, limb, makeRng, mix, poly, rect, tint } from "./engine/index.js";
export const HOUSES = [[-420, 250, 330, "#c9563f"], [-160, 230, 270, "#e0a23c"], [80, 240, 340, "#3f8486"], [330, 150, 230, "#dd8f7c"], [660, 240, 300, "#8a9c4a"], [920, 180, 250, "#ad4a6d"], [1110, 130, 330, "#e6b552"], [1245, 250, 300, "#3a6a92"], [1510, 170, 360, "#d2603f"], [1700, 1080, 430, "#ecc99a"], [2800, 200, 300, "#5f9478"], [3020, 420, 330, "#e2ae35"], [3460, 220, 260, "#a04a74"], [3700, 260, 340, "#4f7f9f"], [3980, 180, 250, "#d56a3e"], [4180, 230, 310, "#93a652"], [4430, 190, 250, "#dca09a"]];
export const LAMPS = [520, 1650, 2900, 4010, 5160, 6200], BOATS = [[5050, "#d2553c"], [5480, "#e6b23e"], [5930, "#3f8096"], [6420, "#b65a86"]], CUTS = [-620, 490, 1690, 2790, 3970, 4640, 5900, 7330, 8640];
const ROOFS = ["#7d3a35", "#93602f", "#2f5560", "#8c4640", "#55682f", "#6d3350"], TRIM = ["#f2e2be", "#2d4a55", "#c94f38", "#f0c25a", "#e9d5c0"], P = { paper: ["#c9bda6", "#d3c8b2", "#bdb09a"], lead: "#4b4650", chalk: "#fbf5e6" };
const light = (hex) => { const n = parseInt(hex.slice(1), 16); return (0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) / 255; };

export function townPainter(h, colour) {
  const near = (c) => [c, tint(c, { l: 0.05, h: 8 }), tint(c, { l: -0.06, h: -8 }), mix(c, "#eba06c", 0.22)];
  /** A mass: paint in one telling, paper with lead and a ghost of its stain in the other. */
  function mass(v, shape, c, { seed, angle = 0, busy = 0.4, small = false, line = true, chalk = 0.35 }) {
    if (colour) return small ? h.thing(v, shape, near(c).slice(0, 3), { seed, angle }) : h.ground(v, shape, near(c), { seed, angle, busy, chalk });
    const b = bounds(shape), low = Math.min(b.w, b.h), dark = 1 - light(c);
    v.wash(shape, { color: P.paper, patches: 0.15, pooling: 0.5, mottle: 0.8, rough: 0.6, opacity: 1, seed: seed + "paper" });
    v.wash(shape, { color: tint(c, { c: 0.3 }), opacity: 0.1 + dark * 0.12, patches: 0.5, blooms: 1, pooling: 0.8, soft: 2, angle, seed: seed + "stain" });
    if (low > 18) v.hatch(shape, { color: P.lead, width: 3.2, spacing: 6 + (1 - dark) * 9, angle: angle + 0.7, pressure: 0.3 + dark * 0.32, tooth: 0.85, scribble: 0.4, jitter: 0.8, fade: 0.7, overshoot: 2, seed: seed + "lead" });
    if (low > 60) h.rub(v, blob([[b.x + b.w * 0.55, b.y + b.h * 0.06], [b.x + b.w * 0.95, b.y + b.h * 0.1], [b.x + b.w * 0.9, b.y + b.h * 0.6], [b.x + b.w * 0.66, b.y + b.h * 0.5]]), P.chalk, { seed: seed + "chalk", angle: angle + 0.2, press: 0.42, film: 0.12, within: shape });
    if (line) v.contour(shape, { color: P.lead, width: 2.4, vary: 1.2, tooth: 0.6, breaks: 0.1, wobble: 2, slip: 1.8, overshoot: 14, seed: seed + "line" });
  }
  const mark = (v, line, c, width, seed, o = {}) => v.stroke(line, { color: colour ? c : light(c) > 0.55 ? P.chalk : P.lead, width: colour ? width : Math.min(width, 3), tooth: 0.6, pressure: 0.75, seed, ...o });

  function window(v, x, y, seed, shutter) {
    const o = poly([[x, y], [x + 46, y - 2], [x + 47, y + 56], [x - 1, y + 57]]);
    if (shutter) [x - 21, x + 49].forEach((q, i) => mass(v, poly([[q, y - 2], [q + 18, y - 1], [q + 18, y + 57], [q, y + 58]]), shutter, { seed: seed + "sh" + i, small: true, angle: 1.5 }));
    mass(v, o, "#2b2a3e", { seed, small: true, angle: 1.2 });
    mark(v, [curve([[x - 5, y - 4], [x + 51, y - 6]]), curve([[x - 4, y - 4], [x - 4, y + 60]]), curve([[x + 50, y - 5], [x + 51, y + 60]]), curve([[x - 9, y + 61], [x + 56, y + 61]])], "#f2e2be", 6, seed + "frame");
    mark(v, [curve([[x + 23, y], [x + 23, y + 56]]), curve([[x, y + 27], [x + 46, y + 26]])], "#e0cfae", 3.4, seed + "bars");
  }
  function house(v, i) {
    const [x, w, tall, c] = HOUSES[i], r = makeRng("house" + i), y1 = 586, y0 = 572 - tall, big = w > 600, a = i === 7 ? 6 : r.pick([-1, 1]) * r.range(6, 15), b = r.pick([-1, 1]) * r.range(4, 11), seed = "h" + i;
    const wall = blob([[x + a, y0 + b, 1], [x + w * 0.5 + a * 0.6, y0 + r.range(-4, 5)], [x + w + a, y0 - b, 1], [x + w + r.range(-3, 5), (y0 + y1) / 2], [x + w + r.range(-2, 3), y1, 1], [x + r.range(-3, 2), y1, 1], [x + r.range(-5, 3), (y0 + y1) / 2]]);
    mass(v, wall, c, { seed, angle: 1.45, busy: big ? 0.22 : 0.5, chalk: big ? 0.2 : 0.4 });
    if (colour) {
      h.rub(v, blob([[x + 2, y0 + 20], [x + w * 0.16, y0 + 30], [x + w * 0.12, y1], [x, y1]]), tint(c, { l: -0.16, h: -14 }), { seed: seed + "shade", angle: 1.35, press: 0.55, within: wall });
      h.rub(v, blob([[x, y1 - 54], [x + w * 0.4, y1 - 34], [x + w, y1 - 60], [x + w, y1], [x, y1]]), tint(c, { l: -0.2, h: -20 }), { seed: seed + "damp", angle: 0.1, press: 0.5, within: wall });
      v.stroke(Array.from({ length: big ? 9 : 5 }, () => { const q = x + r.range(0.08, 0.95) * w, z = y0 + r.range(20, 90); return curve([[q, z], [q + r.range(-3, 3), z + r.range(40, 130)]]); }), { color: tint(c, { l: 0.1, c: 0.8 }), width: 9, tooth: 0.95, pressure: 0.4, seed: seed + "streaks", within: wall });
    }
    if (big) { mass(v, blob([[x - 12, y0 + 6, 1], [x + w * 0.5, y0 - 12], [x + w + 12, y0 - 2, 1], [x + w + 10, y0 + 18, 1], [x - 10, y0 + 24, 1]]), "#7d3a35", { seed: seed + "cap", small: true, angle: 0 }); return; }
    const p = 58 + (i % 4) * 16, roof = blob([[x - 17 + a, y0 + 10, 1], [x + w * 0.2 + a, y0 - p * 0.55], [x + w * (0.4 + r.range(-0.06, 0.1)) + a, y0 - p - 14, 1], [x + w * 0.72 + a, y0 - p * 0.5], [x + w + 17 + a, y0 + 5, 1], [x + w * 0.5 + a, y0 + 13]]), rc = ROOFS[i % 6];
    if (i % 2) mass(v, poly([[x + w * 0.66, y0 - p * 0.3], [x + w * 0.66 - 3, y0 - p - 22], [x + w * 0.66 + 25, y0 - p - 25], [x + w * 0.66 + 25, y0 - p * 0.2]]), "#9c5a48", { seed: seed + "pot", small: true, angle: 1.4 });
    mass(v, roof, rc, { seed: seed + "roof", angle: -0.5, busy: 0.7 });
    mark(v, Array.from({ length: Math.round(w / 9) }, () => { const q = x + r.range(0.1, 0.9) * w + a, z = y0 + 2 - r.range(0, 0.55) * p; return curve([[q - 9, z], [q, z + 6], [q + 9, z - 1]]); }), tint(rc, { l: i % 3 ? 0.12 : -0.13 }), 4, seed + "tiles", { within: roof });
    [0.12, 0.66].forEach((u, k) => window(v, x + w * u, y0 + 58, seed + "w" + k, w > 200 && i % 2 === 0 ? TRIM[(i + k * 0 + 1) % 5] : null));
    const d = x + w * 0.38, dc = i === 6 ? TRIM[1] : i === 11 ? TRIM[2] : TRIM[(i * 2 + 1) % 5];
    mass(v, blob([[d, y1 + 2, 1], [d + 1, y1 - 84], [d + 29, y1 - 116], [d + 57, y1 - 84], [d + 58, y1 + 2, 1]]), dc, { seed: seed + "door", small: true, angle: 1.5 });
    mark(v, [curve([[d - 5, y1], [d - 4, y1 - 86], [d + 29, y1 - 123], [d + 62, y1 - 86], [d + 63, y1]])], tint(c, { l: 0.15 }), 6, seed + "arch"); v.dabs([[d + 47, y1 - 50]], { color: colour ? "#f0c25a" : P.lead, size: 7, seed: seed + "knob" });
    mass(v, poly([[d - 12, y1 - 3], [d + 70, y1 - 4], [d + 76, y1 + 10], [d - 18, y1 + 11]]), "#a89a94", { seed: seed + "step", small: true, angle: 0 });
    if (i % 5 === 1 || i % 5 === 3) { const y = y1 - 150; const aw = poly([[x + w * 0.24, y], [x + w * 0.76, y - 3], [x + w * 0.84, y + 34], [x + w * 0.18, y + 38]]); mass(v, aw, i === 6 ? TRIM[2] : TRIM[(i + 2) % 5], { seed: seed + "awning", small: true, angle: 1.3 }); mark(v, [0.3, 0.45, 0.6, 0.74].map((u) => curve([[x + w * u, y], [x + w * (u + (u - 0.5) * 0.24), y + 35]])), c, 8, seed + "stripes", { within: aw }); }
  }
  const across = (x0, x1, seed, amp, y, n = 16) => { const r = makeRng(seed); return Array.from({ length: n + 1 }, (_, i) => [x0 + (x1 - x0) * i / n, y + r.range(-amp, amp)]); };
  const band = (x0, x1, y0, y1, seed, amp = 5) => blob([...across(x0, x1, seed + "a", amp, y0).map((p, i, q) => i === 0 || i === q.length - 1 ? [...p, 1] : p), ...across(x1, x0, seed + "b", amp, y1).map((p, i, q) => i === 0 || i === q.length - 1 ? [...p, 1] : p)]);

  /** One stretch of town between two cuts, a little over at both ends. */
  function stretch(v, n) {
    const x0 = CUTS[n] - 90, x1 = CUTS[n + 1] + 90, r = makeRng("stretch" + n), here = (x, w) => x + w > x0 && x < x1, sea = x1 > 4700, land = x0 < 4640, edge = Math.min(x1, 4640), id = "s" + n;
    if (land) { const top = [[x0, 420, 1]]; for (let x = x0; x < edge; x += r.range(60, 120)) { const y = r.range(300, 400); top.push([x, y + 30, 1], [x + 30, y - 18, 1], [x + 62, y + 28, 1]); } mass(v, blob([...top, [edge, 420, 1], [edge, 600, 1], [x0, 600, 1]]), "#6d4a6e", { seed: id + "far town", angle: 1.3, busy: 0.4 }); if (colour) v.dabs(Array.from({ length: 12 }, () => [r.range(x0, edge), r.range(400, 500)]), { color: ["#f3b45f", "#f8d28a"], size: [5, 10], seed: id + "far lights" }); }
    if (sea) {
      const L = Math.max(x0, 4560);
      const far = (x) => 486 - 150 * Math.min(1, Math.max(0, (7280 - x) / 900)) ** 0.8 + Math.sin(x / 210) * 17 + Math.sin(x / 83) * 7, mid = (x) => 488 - 74 * Math.min(1, Math.max(0, (6980 - x) / 700)) ** 0.7 + Math.sin(x / 150 + 2) * 12 + Math.sin(x / 57) * 5;
      [[far, 7270, "#8a5a80", "hill 1", -0.12], [mid, 6970, "#5d4a72", "hill 2", 0.08]].forEach(([f, stop, c, name, a]) => { const e = Math.min(x1, stop); if (L >= e) return; const top = Array.from({ length: 25 }, (_, k) => { const x = L + (e - L) * k / 24; return k === 0 || k === 24 ? [x, f(x), 1] : [x, f(x)]; }); mass(v, blob([...top, [e, 560, 1], [L, 560, 1]]), c, { seed: id + name, angle: a, busy: 0.5 }); });
      const S = ["#6f8f9c", "#3f7384", "#2c5a70", "#23465f"];
      [[486, 545], [532, 640], [622, 780], [760, 1090]].forEach(([a, b], k) => mass(v, band(L, x1 + 10, a, b, id + "sea" + k, k ? 6 : 1), S[k], { seed: id + "sea" + k, angle: 0.02, busy: 0.6 + k * 0.08, line: false }));
      mark(v, Array.from({ length: 46 }, (_, k) => { const y = 494 + (k / 46) ** 1.4 * 540, q = r.range(L, x1), w = 16 + (y - 480) * 0.22; return curve([[q - w, y + r.range(-2, 2)], [q - w * 0.3, y - 4], [q + w * 0.3, y + 3], [q + w, y]]); }), "#b9d0cc", 4.5, id + "ripples", { tooth: 0.9, pressure: 0.55 });
      if (colour) h.rub(v, band(L, x1, 490, 530, id + "warm water", 3), "#e6a08a", { seed: id + "warm water", angle: 0, press: 0.5, width: 9 });
      BOATS.forEach(([x, c], k) => { if (!here(x - 80, 320)) return; if (colour) h.rub(v, blob([[x - 40, 566], [x + 180, 564], [x + 140, 640], [x, 644]]), c, { seed: "wet boat" + k, angle: 0, press: 0.45 }); mass(v, limb([[x + 58, 510], [x + 64, 262]], [10, 6]), "#6b4630", { seed: "mast" + k, small: true, angle: 1.5 }); mass(v, blob([[x + 74, 284, 1], [x + 100, 380], [x + 186, 470, 1], [x + 74, 476, 1]]), "#f3e4c4", { seed: "sail" + k, angle: 1.1, busy: 0.3, small: true }); mark(v, [curve([[x + 82, 350], [x + 112, 352]]), curve([[x + 82, 410], [x + 144, 414]])], c, 6, "seams" + k); mass(v, blob([[x - 62, 490, 1], [x + 70, 500], [x + 212, 484, 1], [x + 168, 560], [x + 60, 570], [x - 22, 562]]), c, { seed: "hull" + k, angle: 0.05, busy: 0.6 }); mark(v, curve([[x - 56, 500], [x + 70, 511], [x + 204, 496]]), "#f3e4c4", 7, "rail" + k); });
      const E = Math.min(x1, 7110), B = Math.max(x0, 4620); if (B < E) {
        for (let q = 4700; q < 7110; q += 198) if (here(q, 40)) mass(v, limb([[q, 640], [q + 3, 960]], [27, 24], { cap: 0 }), "#5b4035", { seed: "pile" + q, small: true, angle: 1.5 });
        if (colour) h.rub(v, band(B, E, 664, 712, id + "under", 6), "#1f3348", { seed: id + "under", angle: 0, press: 0.7 });
        mass(v, band(B, E, 577, 622, id + "deck", 1.5), "#bf8c5c", { seed: id + "deck", angle: 0.01, busy: 0.6 }); mass(v, band(B, E, 618, 664, id + "beam", 2.5), "#875a3e", { seed: id + "beam", angle: 0.01, busy: 0.65 });
        const pl = []; for (let q = Math.ceil(B / 46) * 46; q < E; q += 46) pl.push(curve([[q + r.range(-3, 3), 579], [q + r.range(-7, 7), 619]])); mark(v, pl, "#6d452f", 4, id + "planks"); mark(v, curve([[B, 620], [(B + E) / 2, 621], [E, 620]]), "#e9bf86", 5, id + "lip");
      }
      if (here(7040, 330)) mass(v, limb([[7061, 600], [7058, 300], [7064, 70], [7180, 4], [7322, 64], [7330, 152]], [22, 19, 17, 14, 11, 8]), "#4a3340", { seed: "sun hook", small: true, angle: 1.5 });
    }
    if (land) {
      mass(v, band(x0, edge, 580, 742, id + "street", 2), "#5f4e66", { seed: id + "street", angle: 0.02, busy: 0.7, line: false });
      if (colour) HOUSES.forEach(([x, w, , c], i) => { if (here(x, w)) h.rub(v, blob([[x + 14, 592], [x + w - 10, 592], [x + w * 0.9, 690], [x + w * 0.5, 716], [x + 20, 676]]), mix(c, "#6a5468", w > 600 ? 0.62 : 0.25), { seed: "wet" + i, angle: w > 600 ? 0.03 : 1.45, press: 0.42, width: 13, film: 0.22 }); });
      const dk = [], lt = []; for (let row = 0, y = 600; y < 742; row++, y += 13 + row * 2.6) for (let q = Math.ceil(x0 / 10) * 10 + (row % 2) * 18; q < edge; q += 30 + row * 5) { const w = 11 + row * 2.2, z = y + r.range(-3, 3), p = q + r.range(-5, 5); if (r() < 0.86) dk.push(curve([[p - w, z + 2], [p - w * 0.3, z + 6 + row * 0.5], [p + w, z + 1]])); if (r() < 0.6) lt.push(curve([[p - w * 0.7, z - 2], [p, z - 5], [p + w * 0.6, z - 2]])); }
      mark(v, dk, "#3a2f48", 4.2, id + "cobbles", { pressure: 0.7 }); mark(v, lt, "#c7a7b0", 4.4, id + "cobble tops", { tooth: 0.9, pressure: 0.6 });
      mass(v, band(x0, edge, 738, 822, id + "quay", 3), "#6e5a62", { seed: id + "quay", angle: 0.01, busy: 0.65 }); mark(v, Array.from({ length: 26 }, () => { const q = r.range(x0, edge), z = r.pick([758, 780, 801]); return curve([[q - 34, z], [q + 30, z + 2]]); }), "#3a2f48", 5, id + "stones"); mark(v, curve([[x0, 741], [(x0 + edge) / 2, 743], [edge, 741]]), "#d8b2a8", 6, id + "quay lip");
      if (!sea || x0 < 4600) { mass(v, band(x0, edge + 40, 815, 1090, id + "low sea", 6), "#23465f", { seed: id + "low sea", angle: 0.02, busy: 0.75, line: false }); if (colour) HOUSES.forEach(([x, w, , c], i) => { if (here(x, w)) h.rub(v, blob([[x + 10, 838], [x + w - 8, 836], [x + w * 0.8, 960], [x + w * 0.3, 990]]), mix(c, "#23465f", 0.2), { seed: "sea wet" + i, angle: 0.02, press: 0.5, width: 11 }); }); mark(v, Array.from({ length: 24 }, () => { const q = r.range(x0, edge), y = r.range(840, 1060), w = r.range(30, 90); return curve([[q - w, y], [q, y - 5], [q + w, y + 2]]); }), "#b9d0cc", 5, id + "low ripples", { tooth: 0.9, pressure: 0.5 }); }
    }
    HOUSES.forEach(([x, w], i) => { if (here(x - 20, w + 40)) house(v, i); });
    LAMPS.forEach((x) => {
      if (!here(x - 160, 320)) return;
      mass(v, limb([[x, 598], [x + 1, 440], [x, 296]], [15, 11, 9]), "#3b2f3c", { seed: "post" + x, small: true, angle: 1.5 }); mass(v, poly([[x - 17, 603], [x + 17, 603], [x + 11, 584], [x - 11, 584]]), "#3b2f3c", { seed: "foot" + x, small: true });
      mass(v, poly([[x - 25, 236], [x + 25, 236], [x + 15, 298], [x - 15, 298]]), "#2f2b38", { seed: "glass" + x, small: true, angle: 1.4 }); mass(v, blob([[x - 34, 238, 1], [x, 208, 1], [x + 34, 238, 1]]), "#4a3c4a", { seed: "cap" + x, small: true });
    });
  }
  return { stretch, house, mass };
}

export function sky(s, h, kind) {
  const all = rect(-40, -40, 1360, 800), r = makeRng("sky" + kind), band = (a, b, k) => blob([[-40, a, 1], [300, a + r.range(-34, 34)], [700, a + r.range(-34, 34)], [1000, a + r.range(-34, 34)], [1320, a, 1], [1320, b, 1], [-40, b, 1]]);
  if (kind === "grey") {
    s.wash(all, { color: P.paper, patches: 0.2, mottle: 0.9, blooms: 3, pooling: 0.2, seed: "toned paper" });
    s.wash(band(-40, 330), { color: "#7d7480", opacity: 0.32, soft: 70, patches: 0.5, blooms: 2, seed: "smudge" });
    s.hatch(band(-40, 250), { color: P.lead, width: 6, spacing: 15, angle: -0.35, pressure: 0.36, tooth: 0.95, scribble: 0.5, jitter: 0.9, fade: 1, seed: "night lead" }); s.hatch(band(-40, 140), { color: P.lead, width: 6, spacing: 26, angle: 0.4, pressure: 0.28, tooth: 0.95, scribble: 0.4, jitter: 0.9, fade: 1, seed: "night lead 2" });
    for (const [x, y, w] of [[250, 210, 210], [820, 150, 260], [1130, 300, 170]]) { h.rub(s, blob([[x - w, y + 14], [x - w * 0.4, y - 26], [x + w * 0.2, y - 34], [x + w, y + 8], [x + w * 0.3, y + 26]]), P.chalk, { seed: "cloud" + x, angle: -0.1, press: 0.5, film: 0.2 }); h.loose(s, curve([[x - w, y + 16], [x - w * 0.5, y - 22], [x, y - 30], [x + w * 0.5, y - 14], [x + w, y + 10]]), P.lead, { seed: "cloud line" + x, width: 3, press: 0.6 }); }
    s.dabs(Array.from({ length: 34 }, () => [r.range(0, 1280), r.range(6, 230)]), { color: P.chalk, size: [3, 7], seed: "stars" }); return;
  }
  const B = kind === "dusk" ? [[-40, 300, ["#27305a", "#343a68", "#2c4168", "#49406f"]], [130, 420, ["#6a4a80", "#7d5286", "#564678", "#955a88"]], [285, 540, ["#c46a83", "#d97f82", "#b05c80", "#e2938a"]], [410, 780, ["#f0a26c", "#f6b87e", "#e88a6e", "#fbcf95"]]] : [[-40, 260, ["#6fa6ac", "#8dbcb4", "#7a9fb4", "#b3cfbd"]], [130, 400, ["#f3b7a0", "#f7c9ae", "#ea9c94", "#f5d6b8"]], [270, 520, ["#f58f62", "#f9a970", "#ec7a5e", "#fbbd7e"]], [420, 780, ["#fdc76a", "#ffdc8f", "#f9b055", "#ffe9b4"]]];
  B.forEach(([a, b, c], k) => h.ground(s, band(a, b), c, { seed: kind + k, angle: -0.08 + k * 0.03, busy: 0.45, chalk: 0.5 }));
  const cl = kind === "dusk" ? [["#e98f80", "#f7bd8c"], ["#5a4478", "#8a5686"]] : [["#fff0cf", "#ffd9a0"], ["#d9707a", "#f08d70"]];
  [[230, 190, 230], [640, 120, 190], [1010, 235, 250], [470, 330, 280], [1180, 90, 170]].forEach(([x, y, w], k) => { const c = blob([[x - w, y + 14], [x - w * 0.55, y - 22], [x - w * 0.1, y - 16], [x + w * 0.3, y - 38], [x + w, y + 4], [x + w * 0.4, y + 24], [x - w * 0.3, y + 20]]); s.wash(c, { color: cl[1], opacity: 0.85, patches: 0.7, dry: 0.25, rough: 0.8, wobble: 7, angle: -0.08, seed: kind + "cloud" + k }); h.rub(s, blob([[x - w * 0.8, y + 10], [x - w * 0.2, y - 4], [x + w * 0.9, y + 8], [x + w * 0.2, y + 26]]), cl[0][k % 2], { seed: kind + "lit" + k, angle: -0.06, press: 0.65, width: 12 }); });
  if (kind === "dusk") s.dabs(Array.from({ length: 30 }, () => [r.range(0, 1280), r.range(6, 170)]), { color: ["#fff0cf", "#f7d9b0"], size: [3, 8], seed: "stars" });
}
