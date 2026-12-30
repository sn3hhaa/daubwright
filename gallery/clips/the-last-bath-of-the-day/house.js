// Six rooms that step down a snowy hill. Every upper terrace stands exactly on the back walls of the rooms in front, so no floor is hidden.
import { blob, clamp, curve, ellipse, limb, makeRng, poly, rect, smoothstep, union } from "./engine/index.js";
import { createSpace } from "./engine/space.js";
import { CLOTH, CORAL, FUR, LINE, PX, bather, h, heron, sitter, swimmer, volcano } from "./cast.js";

export const NAMES = ["boiler", "pool", "porch", "tea", "rain", "tub"], SPAN = 18.9;
const EX = [0, 3.7, 8.7, 12.5], EZ = [0, 4.0, 8.5, 12.7];
// column, row, height of the floor, then the heights of its two back walls: north and west
const CELLS = { tub: [0, 0, 4.9, 0, 0], rain: [1, 0, 2.7, 2.5, 2.2], tea: [0, 1, 2.0, 2.9, 2.6], porch: [2, 0, 0, 2.9, 2.7], pool: [1, 1, 0, 2.7, 2.0], boiler: [0, 2, 0, 2.0, 2.5] };
const TALL = 1 / Math.cos(Math.atan(Math.SQRT1_2));                       // an upright card is seen from above, so it is made taller
const LOOK = [4.1, 4.9, 4.1], R2 = Math.SQRT1_2, S3 = 1 / Math.sqrt(3), C3 = Math.sqrt(2 / 3);
/** Metres right and up of the picture's middle. */
export const seen = (x, y, z) => { const a = x - LOOK[0], b = y - LOOK[1], c = z - LOOK[2]; return [(a - c) * R2, b * C3 - (a + c) * R2 * S3]; };
const ease = (a, b, t) => smoothstep(a, b, t), pop = (t) => t <= 0 ? 0 : 1 - Math.exp(-6 * t) * Math.cos(11 * t);

export async function build(stage, prepared) {
  const space = await createSpace(stage, { background: "#8295b4", haze: { most: 0 }, quality: "auto", ...(prepared && { prepared }) });
  space.camera.clearance = 0;
  space.camera.isometric(LOOK, { span: SPAN, yaw: -Math.PI / 4 });

  // ---- outside: dusk, a white hill, a corner of bare paper. One picture that stands behind the house, square to the view.
  const N = 1300, WIDE = SPAN * 1.04, k = N / WIDE, B = (x, y, z) => { const [a, b] = seen(x, y, z); return [N / 2 + a * k, N / 2 - b * k]; };
  const back = space.paint("outside", { w: N, h: N }, (s) => {
    const paper = blob([[-40, -40], [250, -40], [214, 26], [120, 44], [70, 96], [38, 190], [-40, 220]]), full = rect(-40, -40, N + 80, N + 80);
    s.wash(full, { color: "#f3ead9", opacity: 1, patches: 0, variation: 0, mottle: 0.2, wobble: 0, seed: "paper" });
    h.ground(s, blob([[-40, -40, 1], [N + 40, -40, 1], [N + 40, 900, 1], [-40, 900, 1]]), ["#6f84a8", "#8598b8", "#62769b", "#a2adc3"], { seed: "dusk", angle: -0.25, busy: 0.2, without: paper });
    h.ground(s, blob([[-40, 760, 1], [150, 700], [420, 640], [800, 650], [1100, 730], [N + 40, 700, 1], [N + 40, N + 40, 1], [-40, N + 40, 1]]), ["#e6e6e4", "#d3dbe5", "#f1ece2", "#c3cede"], { seed: "snow", angle: 0.12, busy: 0.25 });
    h.rub(s, blob([B(0, -0.6, 13.4), B(8, -0.6, 9.4), B(13.6, -0.6, 0), B(14.6, -0.6, 2), B(9.4, -0.6, 11), B(1, -0.6, 15.2)]), "#7d8fb2", { seed: "under", angle: 0.3, press: 0.6, width: 18 });
    h.loose(s, [curve([[60, 850], [170, 800], [250, 830], [330, 790]]), curve([[1010, 800], [1120, 770], [1250, 830]])], "#fffaf0", { seed: "drifts", width: 12 });
  });
  const f = space.camera.forward, away = 40, corner = (a, b) => { const c = LOOK.map((v, i) => v + f[i] * away), right = [R2, 0, -R2], up = [-R2 * S3, C3, -R2 * S3]; return c.map((v, i) => v + right[i] * a + up[i] * b); }, H = WIDE / 2;
  space.panel(back, { corners: [corner(-H, H), corner(H, H), corner(H, -H), corner(-H, -H)] });

  // ---- shells. Dark under everything that stands: x, z and half width in metres.
  const SHADE = { boiler: [[-1.1, 0.25, 1.35], [1.2, 0.7, 0.95]], porch: [[-0.75, -0.6, 0.5], [0.45, 0.8, 1.4]], tea: [[-0.35, -0.45, 1.5], [0.55, 1.35, 0.9]], rain: [[0, 0.45, 1.05]], tub: [[0.1, 0.15, 1.35]] };
  const rooms = {}, box = {};
  for (const name of NAMES) {
    const [i, j, level] = CELLS[name], w = EX[i + 1] - EX[i], d = EZ[j + 1] - EZ[j];
    box[name] = { w, d }; rooms[name] = space.place(name, { x: (EX[i] + EX[i + 1]) / 2, y: level, z: (EZ[j] + EZ[j + 1]) / 2 });
  }
  const floor = (name, colors, more, o = {}) => space.paint(name + " floor", { w: box[name].w * PX, h: box[name].d * PX }, (s) => { h.ground(s, rect(-30, -30, box[name].w * PX + 60, box[name].d * PX + 60), colors, { seed: name + "floor", busy: 0.3, ...o }); more?.(s, box[name].w * PX, box[name].d * PX);
    for (const [i, [x, z, r]] of (SHADE[name] ?? []).entries()) h.rub(s, ellipse((x + box[name].w / 2 - 0.12) * PX, (z + box[name].d / 2 - 0.12) * PX, r * PX, r * PX * 0.55, -Math.PI / 4), "#6a3437", { seed: "shade" + i, angle: 0.6, press: 0.62, film: 0.5, width: 13 }); });
  /** torn: the top edge is a loose brush edge, for walls that stand against the sky. */
  const wall = (id, len, colors, torn, more, o = {}) => space.paint(id, { w: len * PX, h: CELLS[id.split(" ")[0]][id.endsWith("w") ? 4 : 3] * PX }, (s) => {
    const W = len * PX, T = CELLS[id.split(" ")[0]][id.endsWith("w") ? 4 : 3] * PX, r = makeRng(id), top = Array.from({ length: 9 }, (_, i) => [-30 + (W + 60) * i / 8, torn ? 20 + r.range(-12, 24) : -30]);
    h.ground(s, blob([[-30, T + 30, 1], [top[0][0], top[0][1], 1], ...top.slice(1, -1), [top[8][0], top[8][1], 1], [W + 30, T + 30, 1]]), colors, { seed: id + " b", angle: 1.4, busy: 0.2, ...o });
    more?.(s, W, T);
  });
  // Two back walls of different heights, so they are laid as panels.
  const shell = (name, floorPaint, north, west) => { const x = box[name].w / 2, z = box[name].d / 2, [, , , a, b] = CELLS[name], p = rooms[name]; p.panel(floorPaint, { corners: [[-x, 0, -z], [x, 0, -z], [x, 0, z], [-x, 0, z]] }); if (north) { p.panel(north, { corners: [[-x, a, -z], [x, a, -z], [x, 0, -z], [-x, 0, -z]] }); p.panel(west, { corners: [[-x, b, z], [-x, b, -z], [-x, 0, -z], [-x, 0, z]] }); } };
  const beam = (s, W, T) => h.thing(s, limb([[-20, T - 12], [W / 2, T - 16], [W + 20, T - 11]], 26), ["#7d4636", "#97573f"], { seed: "beam", angle: 0, light: false });

  const brick = ["#a5533f", "#b9654a", "#8d4540", "#c27a58"], clay = ["#c98078", "#d6978a", "#b86d6c", "#deaa98"], plaster = ["#98a0ab", "#aeb1b6", "#858f9f", "#c2bfbd"], sun = ["#dda05a", "#e8b571", "#cb8848", "#efc690"], cedar = ["#c78f66", "#d6a47a", "#b57b57", "#e0b68f"];
  const boards = (s, W, D) => h.loose(s, [curve([[-10, D * 0.36], [W * 0.5, D * 0.35], [W + 10, D * 0.37]]), curve([[-10, D * 0.71], [W * 0.5, D * 0.7], [W + 10, D * 0.72]])], "#9c6246", { seed: "boards", width: 7, press: 0.55 });
  shell("boiler", floor("boiler", ["#8b5a50", "#9c6a5a", "#784a48"], (s, W, D) => h.rub(s, ellipse(W * 0.42, D * 0.45, W * 0.36, D * 0.3), "#f0a45c", { seed: "glow", press: 0.55 })), wall("boiler n", box.boiler.w, brick, false, beam), wall("boiler w", box.boiler.d, brick, true, beam));
  shell("porch", floor("porch", cedar, boards, { angle: 0 }), wall("porch n", box.porch.w, sun, true, beam), wall("porch w", box.porch.d, sun, false, (s, W, T) => { beam(s, W, T); }));
  shell("tea", floor("tea", ["#d9c08a", "#e6d2a0", "#c9ac76"], null, { angle: 0.05 }), wall("tea n", box.tea.w, clay, false, beam), wall("tea w", box.tea.d, clay, true, (s, W, T) => { h.ground(s, ellipse(W * 0.5, T * 0.42, 86, 80), ["#7f95bb", "#a5b3cb", "#dfe3e8"], { seed: "round window", angle: 0.2 }); s.stroke(curve([[W * 0.5 - 84, T * 0.5], [W * 0.5 + 84, T * 0.49]]), { color: "#8a4c40", width: 11, seed: "bar" }); beam(s, W, T); }));
  shell("rain", floor("rain", ["#a9b2b8", "#bcc2c2", "#939fa9"], (s, W, D) => h.rub(s, ellipse(W * 0.5, D * 0.55, W * 0.3, D * 0.3), "#6f86a4", { seed: "wet", angle: 0.1 })), wall("rain n", box.rain.w, plaster, true, beam), wall("rain w", box.rain.d, plaster, false, beam));
  // The pool is one tub as big as its room: the front boards hide its depth.
  const jade = ["#9fc9b4", "#b9d9c3", "#86b8a8", "#d3e6cf"];
  shell("pool", floor("pool", ["#7f8f7e", "#93a08a", "#6f8076"]), wall("pool n", box.pool.w, cedar, false, beam), wall("pool w", box.pool.d, cedar, false, beam));
  // The roof is a deck: snow, sky, and one tub.
  shell("tub", floor("tub", ["#e9e9e6", "#d5dde7", "#f3eee4"], (s, W, D) => { h.ground(s, blob([[W * 0.2, D * 0.3], [W * 0.6, D * 0.16], [W * 0.95, D * 0.4], [W * 0.86, D * 0.9], [W * 0.4, D * 0.96], [W * 0.14, D * 0.7]]), cedar, { seed: "deck", angle: 0 }); }));

  // ---- the cut front edges, down into the snow
  const skirt = (name, len, side, high, colors) => {
    const { w, d } = box[name], low = -0.75, x = w / 2, z = d / 2, tall = (high - low) * PX, r = makeRng(name + side);
    const p = space.paint(name + " skirt " + side, { w: len * PX, h: tall }, (s) => { const W = len * PX; h.ground(s, blob([[-30, -30, 1], [W + 30, -30, 1], [W + 30, tall - 22, 1], ...Array.from({ length: 7 }, (_, i) => [W * (6.5 - i) / 7, tall - r.range(4, 46)]), [-30, tall - 22, 1]]), colors, { seed: name + side, angle: high ? 0.02 : 0, busy: 0.3 }); s.stroke(curve([[-10, 7], [W / 2, 9], [W + 10, 6]]), { color: high ? "#f0d3ab" : "#e7c39c", width: 13, tooth: 0.5, seed: "lip" }); if (high) h.loose(s, [curve([[-10, tall * 0.34], [W / 2, tall * 0.35], [W + 10, tall * 0.33]]), curve([[-10, tall * 0.64], [W + 10, tall * 0.65]])], "#7c4636", { seed: "planks", width: 8 }); });
    rooms[name].panel(p, { corners: side === "south" ? [[-x, high, z], [x, high, z], [x, low, z], [-x, low, z]] : [[x, high, z], [x, high, -z], [x, low, -z], [x, low, z]] });
  };
  const under = ["#8a5140", "#9d6049", "#74433a"];
  skirt("boiler", box.boiler.w, "south", 0, under); skirt("boiler", box.boiler.d, "east", 0, under);
  skirt("porch", box.porch.w, "south", 0, under); skirt("porch", box.porch.d, "east", 0, under);
  skirt("pool", box.pool.w, "south", 0.95, ["#b0714f", "#c28663", "#985c44"]); skirt("pool", box.pool.d, "east", 0.95, ["#a26448", "#b57855", "#8b523f"]);

  // ---- things on cards
  const poses = (id, w, tall, list) => list.map((painter, i) => space.paint(id + i, { w, h: tall }, painter));
  const stand = (room, paint, x, z, o = {}) => { const size = o.size ?? 1, w = paint.width / PX * size; return rooms[room].card(paint, { x, z, y: o.y ?? 0, w, h: paint.height / PX * size * TALL, flip: o.flip, anchor: o.anchor ?? [0.5, 0.01], opacity: o.opacity ?? 1 }); };
  const puffs = [0, 1, 2].map((i) => space.paint("puff" + i, { w: 300, h: 300 }, (s) => { const r = makeRng("puff" + i); for (let q = 0; q < 3; q++) s.wash(ellipse(150 + r.range(-46, 46), 160 + r.range(-50, 50), r.range(46, 74), r.range(38, 60)), { color: ["#fbf8f0", "#e9ecf1"], soft: 30, opacity: 0.42, patches: 0, seed: "a" + q }); h.loose(s, curve([[120 + i * 12, 280], [100, 220], [170, 180], [196, 120], [130, 96], [150 + i * 14, 30]]), "#fffdf6", { seed: "curl", width: 13, press: 0.62 }); }));
  const steam = (room, x, z, y, n, size) => Array.from({ length: n }, (_, i) => ({ x, z, y, i, n, size, card: stand(room, puffs[i % 3], x, z, { y, size, opacity: 0 }) }));

  const volc = poses("volcano", 360, 350, [0, 1, 2, 3, 4].map((m) => (s) => volcano(s, m)));
  const mountain = stand("boiler", volc[0], -1.1, 0.25, { size: 0.98 });
  const stokers = poses("stoker", 330, 330, [90, 50, 0, 14].map((c, i) => (s) => {   // the towel lies in the lap, is lifted, then held to the heat
    const low = i === 0, t = blob(low ? [[214, 282, 1], [300, 276, 1], [306, 296], [300, 316, 1], [212, 318, 1], [208, 300]] : [[236, 178 + c, 1], [316, 164 + c, 1], [308, Math.min(300, 240 + c)], [318, Math.min(318, 276 + c * 0.6), 1], [246, Math.min(322, 284 + c * 0.6), 1], [252, Math.min(300, 230 + c)]]); h.subject(s, t, { color: CLOTH, line: LINE, width: 6, seed: "hot towel" });
    s.stroke(curve(low ? [[284, 280], [288, 298], [284, 314]] : [[250, Math.min(306, 250 + c * 0.8)], [282, Math.min(302, 246 + c * 0.8)], [312, Math.min(298, 242 + c * 0.8)]]), { color: CORAL, width: 11, tooth: 0.4, seed: "stripe" }); sitter(s, { dx: 8, dy: 14, shut: i === 0, turn: low ? 0.16 : i === 1 ? 0.02 : -0.12, seed: "stoker", arm: low ? [[176, 200], [198, 244], [222, 276]] : [[176, 196], [222, 200 + c * 0.7], [254, 176 + c]] }); }));
  const stoker = stand("boiler", stokers[0], 1.2, 0.7, { size: 0.9, flip: true });
  const smoke = steam("boiler", -1.1, 0.25, 2.7, 4, 0.7);

  const birds = poses("heron", 300, 420, [0, 1, 2].map((up) => (s) => heron(s, up)));
  const bird = stand("porch", birds[0], -0.75, -0.6, { size: 1.02 });
  // Somebody small has taken the big slipper for a bed.
  const shoes = poses("slipper", 420, 300, [[0.5, true], [0.22, true], [0.03, false], [0.03, true]].map(([tilt, shut]) => (s) => {
    h.subject(s, blob([[18, 236], [40, 196], [130, 180], [260, 176], [380, 184], [408, 222], [380, 266], [250, 284], [90, 280]]), { color: ["#e8d3a6", "#f0e0bb"], line: LINE, width: 8, seed: "sole" });
    bather(s, { dx: 164, dy: 48, tilt, shut, hat: false, seed: "sleeper" });
    h.subject(s, blob([[22, 232], [40, 150], [110, 108], [190, 116], [236, 168], [214, 226], [130, 254], [50, 254]]), { color: ["#c8463c", "#d95c48", "#ad3a38"], line: LINE, width: 8, seed: "upper", shade: blob([[30, 220], [120, 236], [210, 220], [130, 256], [50, 254]]) }); }));
  const slipper = stand("porch", shoes[0], 0.45, 0.8, { size: 1.05 });
  const waterPaint = space.paint("water", { w: box.pool.w * PX, h: box.pool.d * PX }, (s) => { const W = box.pool.w * PX, D = box.pool.d * PX; h.ground(s, rect(-30, -30, W + 60, D + 60), jade, { seed: "water", angle: 0.8, busy: 0.3 }); h.loose(s, [curve([[60, 330], [180, 300], [250, 350], [340, 330]]), curve([[330, 500], [430, 470], [540, 500]]), curve([[260, 140], [380, 110], [480, 150]])], "#f8fbef", { seed: "ripples", width: 11 }); });
  const water = rooms.pool.sheet(waterPaint, { cells: [1, 1], shape: (u, v) => [(u - 0.5) * box.pool.w, 0, (v - 0.5) * box.pool.d] });
  const guests = [[-1.25, 1.1, 0.84, 0, 0], [-1.35, -1.6, 0.84, 1, 0], [-0.05, 0.1, 0.96, 0, 0], [1.75, -0.85, 0.84, 1, 1], [1.05, 1.25, 0.8, 0, 1]].map(([x, z, size, front, flip], i) => {
    const pose = (shut) => (s) => front ? bather(s, { dx: 40, dy: 12, seed: "guest" + i, tilt: i === 1 ? 0.07 : -0.06, shut }) : swimmer(s, { dx: 8, dy: 26, seed: "guest" + i, turn: [-0.16, 0, -0.08, 0, -0.2][i], shut }), pair = poses("guest" + i, 330, 360, [pose(true), pose(i % 2 === 0)]);
    return { x, z, i, size, pair, card: stand("pool", pair[0], x, z, { size, y: -3, flip: !!flip, anchor: [front ? 0.45 : 0.38, front ? 0.35 : 0.37] }) };
  });
  const rings = guests.map((g) => rooms.pool.sheet(space.paint("ring" + g.i, { w: 260, h: 260 }, (s) => h.loose(s, ellipse(130, 130, 98, 98), "#fbfdf2", { seed: "ring" + g.i, width: 13 })), { cells: [1, 1], shape: (u, v) => [(u - 0.5) * 2.2 * g.size, 0, (v - 0.5) * 2.2 * g.size] }));
  const mist = steam("pool", 0, -0.4, 1.4, 5, 0.75);

  const pot = poses("pot", 300, 250, [0, 0.17, 0.34].map((c) => (s) => { const spin = ([x, y]) => [150 + (x - 150) * Math.cos(c) - (y - 150) * Math.sin(c), 150 + (x - 150) * Math.sin(c) + (y - 150) * Math.cos(c)]; h.subject(s, union([blob([[78, 210], [58, 150], [90, 96], [150, 80], [208, 98], [236, 150], [220, 210], [150, 226]].map(spin)), limb([[214, 160], [254, 136], [280, 92]].map(spin), [42, 26, 20])]), { color: ["#5e6f94", "#7487a8", "#4d5c82"], line: LINE, width: 8, seed: "pot", shade: blob([[70, 190], [130, 216], [200, 212], [150, 230], [84, 216]].map(spin)) }); h.subject(s, ellipse(...spin([150, 76]), 14, 11), { color: "#e2573f", line: LINE, width: 6, seed: "knob" }); s.stroke(curve([[86, 108], [80, 34], [150, 12], [218, 32], [212, 104]].map(spin)), { color: LINE, width: 11, tooth: 0.35, seed: "handle" }); }));
  const kettle = stand("tea", pot[0], 0.2, 1.3, { size: 0.8 });
  const cup = stand("tea", space.paint("cup", { w: 130, h: 100 }, (s) => h.subject(s, blob([[18, 26, 1], [64, 20], [112, 26, 1], [100, 78], [66, 90], [30, 78]]), { color: CLOTH, line: LINE, width: 7, seed: "cup" })), 1.4, 0.95, { size: 0.9 });
  const stream = stand("tea", space.paint("stream", { w: 60, h: 200 }, (s) => s.stroke(curve([[24, 10], [34, 90], [32, 192]]), { color: "#c9772f", width: 12, tooth: 0.2, seed: "tea" })), 1.4, 0.95, { y: 0.4, size: 0.5, opacity: 0 });
  const friends = poses("friends", 600, 340, [0, 1, 2, 3].map((i) => (s) => { const lean = [0, 0.1, 0.1, 0.05][i]; sitter(s, { dx: lean * 100, dy: 20, turn: lean, seed: "old", shut: i !== 1 && i !== 3, fur: ["#bfa58c", "#d3bda6", "#a48a75"] }); sitter(s.view({ x: 598 - lean * 120, sx: -1, seed: "other" }), { dy: 26, turn: 0.04 + lean, seed: "friend", shut: i < 2 }); }));
  const pair = stand("tea", friends[0], -0.35, -0.45, { size: 0.8 });
  const warm = steam("tea", -0.3, -0.5, 2.0, 3, 0.45);

  const clouds = poses("cloud", 420, 250, [0, 1].map((i) => (s) => { const b = union([ellipse(120, 150, 92, 62), ellipse(210, 112, 98, 78), ellipse(304, 146, 88, 62)]); h.subject(s, b, { color: i ? ["#74829c", "#8d98ad", "#626f8c"] : ["#b7bcc6", "#cccdd1", "#a4abb9"], line: LINE, width: 8, seed: "cloud", shade: blob([[60, 170], [210, 178], [370, 164], [320, 210], [100, 212]]) }); s.stroke([curve([[160, 128], [172, 135], [184, 129]]), curve([[236, 128], [248, 135], [260, 129]])], { color: LINE, width: 6, tooth: 0.3, seed: "lids" }); }));
  const rope = stand("rain", space.paint("rope", { w: 60, h: 420 }, (s) => { h.loose(s, curve([[30, 4], [26, 140], [34, 280], [28, 410]]), "#e7cfa0", { seed: "rope", width: 11, press: 0.9 }); s.dabs([[28, 396]], { color: CORAL, size: 30, tooth: 0.2, seed: "tassel" }); }), 1.45, -0.3, { size: 0.66, y: 1.0 });
  const cloud = stand("rain", clouds[0], -0.15, -0.15, { size: 0.94, y: 2.3 }), wet = stand("rain", clouds[1], -0.14, -0.14, { size: 0.94, y: 2.3, opacity: 0 });
  const soapy = poses("soapy", 330, 350, [0, 1, 2].map((i) => (s) => { sitter(s, { dx: 8, dy: 34, seed: "soapy", shut: i !== 2, turn: i ? -0.2 : 0.05 }); const r = makeRng("foam" + i), foam = (list) => union(list.map(([x, y, q]) => ellipse(x + 8 + r.range(-4, 4), y + 34 + r.range(-4, 4), q, q * 0.86))), look = { color: ["#fbf8f1", "#e4e8ef"], line: "#7d83a8", width: 6, light: false }; h.subject(s, foam([[64, 160, 34], [104, 178, 36], [146, 190, 32], [52, 206, 34], [96, 224, 38], [140, 232, 26], [70, 252, 26]]), { ...look, seed: "coat" }); }));
  const washer = stand("rain", soapy[0], 0, 0.45, { size: 0.94 });
  const cap = stand("rain", space.paint("foam cap", { w: 150, h: 110 }, (s) => h.subject(s, union([[44, 66, 24], [68, 46, 27], [98, 52, 22], [72, 66, 26]].map(([x, y, q]) => ellipse(x, y, q, q * 0.86))), { color: ["#fbf8f1", "#e4e8ef"], line: "#7d83a8", width: 6, light: false, seed: "cap" })), 0.02, 0.47, { size: 0.94, y: 0 });
  const drops = [0, 1].map((i) => stand("rain", space.paint("drops" + i, { w: 320, h: 330 }, (s) => { const r = makeRng("drops" + i); s.stroke(Array.from({ length: 13 }, () => { const x = r.range(24, 296), y = r.range(10, 240), l = r.range(36, 76); return curve([[x, y], [x - 5, y + l / 2], [x - 9, y + l]]); }), { color: i ? "#eaf2f6" : "#cfe0ee", width: 11, tooth: 0.5, seed: "d" }); }), -0.05, 0.6, { size: 0.98, opacity: 0 }));

  const back1 = stand("tub", space.paint("tub water", { w: 330, h: 330 }, (s) => h.subject(s, ellipse(165, 172, 130, 40), { color: jade, line: LINE, width: 8, seed: "mouth", light: false })), 0.1, 0.1, { size: 1 });
  const tubs = poses("tub", 330, 330, [0].map(() => (s) => { const b = blob([[36, 172, 1], [56, 290], [100, 316], [230, 316], [274, 290], [294, 172, 1], [250, 202], [165, 214], [80, 202]]); h.subject(s, b, { color: ["#c98a5c", "#d9a274", "#b2734b"], line: LINE, width: 8, seed: "tub", shade: blob([[230, 210], [292, 190], [272, 290], [220, 312]]) }); s.stroke(curve([[48, 246], [165, 276], [284, 244]]), { color: "#8a4c3a", width: 12, tooth: 0.5, seed: "hoop" }); }));
  const tub = stand("tub", tubs[0], 0.4, 0.4, { size: 1, y: 0.3 });
  const spill = [0, 1].map((i) => stand("tub", space.paint("spill" + i, { w: 420, h: 260 }, (s) => { h.loose(s, [curve([[80, 60], [30, 120], [44, 200]]), curve([[340, 60], [396, 130], [376, 210]]), curve([[120, 90], [96, 170], [110, 240]]), curve([[300, 90], [330, 170], [312, 236]])].slice(i, i + 3), "#e4f4ea", { seed: "sheet" + i, width: 17, press: 0.85 }); s.dabs([[20, 70], [44, 26 + i * 12], [396, 58], [378, 20 + i * 14], [20 + i * 30, 230], [390 - i * 20, 236]], { color: "#f6fbf2", size: [14, 26], seed: "drops" + i }); }), 0.6, 0.6, { size: 0.86, y: 0.5, opacity: 0 }));
  const small = poses("small", 260, 290, [0, 1].map((i) => (s) => { bather(s, { dx: 20, dy: 34, seed: "small", shut: i === 1, hat: false }); }));
  const child = stand("tub", small[0], 0.25, 0.25, { size: 0.72, y: -2, opacity: 0, anchor: [0.5, 0.12] });

  const snowcap = stand("tub", space.paint("snowcap", { w: 330, h: 190 }, (s) => h.thing(s, blob([[22, 150], [60, 86], [130, 48], [210, 58], [276, 98], [310, 154], [240, 178], [164, 172], [90, 180]]), ["#f3f0ea", "#dde4ec", "#fdfaf2"], { seed: "snow heap" })), 0.45, 0.45, { size: 1, y: 1.2 });

  // ---- the last guest: all the steam of the house
  const giant = space.paint("giant", { w: 1000, h: 760 }, (s) => {
    const b = union([blob([[330, 720], [240, 660], [90, 620], [30, 500], [60, 350], [180, 240], [340, 190], [500, 210], [600, 300], [650, 420], [640, 560], [560, 650], [480, 700], [450, 730]]), blob([[430, 330], [430, 200], [480, 120], [580, 92], [720, 100], [860, 116], [930, 150], [952, 220], [944, 300], [890, 346], [760, 362], [620, 390], [520, 430]]), ellipse(494, 96, 32, 38, -0.3)], { smooth: 4 });
    s.wash(b, { color: ["#fdfaf2", "#eef0f2"], opacity: 0.9, soft: 16, patches: 0, seed: "mass" });
    h.ground(s, b, ["#faf6ee", "#eceff2", "#fffcf4", "#e4e9f1"], { seed: "steam two", angle: -0.5, busy: 0.1, chalk: 0.9, within: b });
    h.rub(s, blob([[60, 470], [180, 540], [380, 590], [600, 540], [560, 640], [400, 690], [230, 650], [80, 600]]), "#a9b8d4", { seed: "belly", angle: 0.25, press: 0.5, width: 22 });
    h.rub(s, blob([[240, 260], [380, 210], [500, 230], [420, 320], [260, 340]]), "#ffffff", { seed: "back", angle: -0.4, press: 0.7, width: 22 });
    h.loose(s, [curve([[250, 660], [90, 620], [30, 500], [60, 350], [180, 240], [340, 190], [450, 196]]), curve([[474, 88], [498, 62], [526, 96], [580, 92], [720, 100], [860, 116], [930, 150], [952, 220], [944, 300], [890, 346], [760, 362], [650, 384]]), curve([[190, 640], [160, 540], [230, 450], [350, 460], [400, 540]])], "#c3bcb2", { seed: "edge", width: 7, press: 0.5 });
    s.stroke([curve([[610, 178], [644, 198], [680, 180]]), curve([[944, 262], [880, 284], [826, 262]])], { color: "#4f608c", width: 16, tooth: 0.35, seed: "face" }).dabs([[920, 178]], { color: "#4f608c", size: 28, seed: "nose" });
    h.rub(s, ellipse(752, 260, 48, 34), "#ee9a86", { seed: "cheek", width: 16, press: 0.7 });
    h.loose(s, [curve([[200, 190], [160, 130], [220, 90], [190, 30]]), curve([[340, 150], [380, 100], [330, 60], [360, 14]])], "#fffdf6", { seed: "wisps", width: 14, press: 0.6 });
  });
  const guest = rooms.tub.card(giant, { x: 0.25, z: 0.25, y: 8, w: 8.2, h: 8.2 * 0.76 * TALL, anchor: [0.4, 0.045], opacity: 0 });
  const chimney = steam("tub", 0.3, 0.3, 1.4, 6, 1.0);
  // Snow: two sheets of dabs, near and far, that fall past the house and start again.
  const flakes = [0, 1].flatMap((i) => { const p = space.paint("flakes" + i, { w: 900, h: 900 }, (s) => { const r = makeRng("flakes" + i); s.dabs(Array.from({ length: i ? 15 : 24 }, () => [r.range(20, 880), r.range(20, 880)]), { color: ["#fffaf0", "#eef2f7"], size: i ? [9, 15] : [5, 9], tooth: 0.3, seed: "f" }); }); return [0, 1].map((n) => ({ i, n, card: space.card(p, { x: 0, z: 0, y: 0, w: SPAN * 1.06, h: SPAN * 1.06, stand: 1 - R2 / (R2 + 1), anchor: [0.5, 0.5] }) })); });
  const mark = space.card(space.paint("mark", { w: 150, h: 150 }, (s) => { h.loose(s, curve([[75, 10], [70, 60], [76, 120]]), "#fffaf0", { seed: "stem", width: 15, press: 0.9 }); h.loose(s, curve([[34, 84], [76, 128], [118, 82]]), "#fffaf0", { seed: "tip", width: 15, press: 0.9 }); }), { x: 0, z: 0, y: 0, w: 1.1, h: 1.1 * TALL, opacity: 0 });

  const breathe = (list, amount, T, speed = 0.16, rise = 1.7) => { for (const p of list) { const q = (T * speed + p.i / p.n) % 1; Object.assign(p.card, { y: p.y + q * rise, x: p.x + Math.sin(p.i * 2.4 + q * 3) * 0.35, w: 300 / PX * p.size * (0.6 + q * 0.7), h: 300 / PX * TALL * p.size * (0.6 + q * 0.7), opacity: amount * Math.sin(q * Math.PI) * 0.8 }); } };
  const sleep = { color: "#7486aa", amount: 0.88 };

  /** Put everything where it belongs: t seconds since each room woke (below 0: asleep), end seconds into the finale, T running time. */
  function show({ t, from, end, T, calm, focus }) {
    const held = (rate, n) => calm ? 0 : Math.floor(T * rate) % n;
    for (const n of NAMES) rooms[n].asleep = t[n] < 0 ? { ...sleep, from: [0, 0, 0], awake: 0 } : t[n] < 3 ? { ...sleep, from: from[n], awake: t[n] * 3.6 } : null;
    // Every change of pose is prepared by a small crouch and settles after it; in between, everybody breathes.
    const settle = (a, times) => times.reduce((k, c) => { const d = a - c; return k * (d < -0.2 || calm ? 1 : d < 0 ? 1 - 0.09 * ease(-0.2, 0, d) : 1 - 0.09 * Math.exp(-8 * d) * Math.cos(13 * d)); }, 1);
    const live = (card, i, a = -1, times = [], k = 0.016) => { card.base ??= [card.w, card.h]; const q = settle(a, times), b = calm ? 0 : Math.sin(T * (a < 0 ? 1.7 : 2.3) + i * 1.3) * k; card.h = card.base[1] * q * (1 + b); card.w = card.base[0] * (1 + (1 - q) * 0.7 - b * 0.5); };
    const pick = (a, list) => { let p = list[0][1]; for (const [at, q] of list) if (a >= at) p = q; return p; };
    // Slide a card along the line of sight: it looks the same, but keeps its place in the pile (the tub front is at 1.1).
    const near = (card, n) => { const d = (n - card.x - card.y - card.z) / 3; card.x += d; card.y += d; card.z += d; };
    let a = t.boiler;
    mountain.paint = volc[pick(a, [[-9, 0], [0.45, 1], [0.65, 2], [1.45, 1], [1.65, 3 + held(1.1, 2)]])]; live(mountain, 0, a, [0.45, 1.45], 0.02);
    stoker.paint = stokers[pick(a, [[-9, 0], [1.5, 1], [1.75, 2 + held(2.5, 2)]])]; live(stoker, 1, a, [1.5]);
    breathe(smoke, Math.max(a < 0 ? 0.35 : 0.5, ease(0.8, 2, a)), T);
    a = t.porch;
    bird.paint = birds[pick(a, [[-9, 0], [0.6, 1], [0.8, 2]])]; live(bird, 2, a, [0.6], 0.012); slipper.paint = shoes[pick(a, [[-9, 0], [1.5, 1], [1.68, Math.floor(T * 5) % 17 === 0 ? 3 : 2]])]; live(slipper, 3, a, [1.5], 0.014);
    a = t.pool;
    const level = 0.06 + 0.66 * ease(0.2, 2.2, a), bob = (i) => calm ? 0 : Math.sin(T * 1.7 + i * 1.9) * 0.035;
    water.y = level + bob(0) * 0.4; water.visible = a > 0;
    for (const g of guests) { const b = a - 1.7 - [2, 1, 0, 3, 4][g.i] * 0.42, up = ease(0.1, 0.85, b), dip = b > 0.7 && !calm ? 0.14 * Math.exp(-3 * (b - 0.7)) * Math.sin(7 * (b - 0.7)) : 0; g.card.y = level + 0.03 - 2.8 * g.size * (1 - up) + dip + bob(g.i + 1); g.card.visible = up > 0.3; g.card.paint = g.pair[calm ? 0 : Math.floor(T * 0.7 + g.i * 0.37) % 4 === 0 ? 1 : 0]; Object.assign(rings[g.i], { x: g.x, y: water.y + 0.02 + g.i * 0.002, z: g.z, visible: b > 0.05 }); live(g.card, g.i + 5, b, []); }
    breathe(mist, ease(1.5, 3, a) * 0.8, T, 0.12, 1.9);
    a = t.tea;
    const lift = ease(0.6, 1.15, a) * (1 - ease(2.9, 3.5, a)); kettle.paint = pot[pick(a, [[-9, 0], [1.1, 1], [1.25, 2], [2.8, 1], [2.95, 0]])]; kettle.y = lift * 0.75; kettle.x = 0.2 + 0.25 * lift; stream.opacity = ease(1.3, 1.42, a) * (1 - ease(2.66, 2.8, a)); live(kettle, 9, a, [0.6, 3.5], 0.008);
    pair.paint = friends[pick(a, [[-9, 0], [0.9, 3], [1.1, 1], [3.4, held(0.5, 3) === 2 ? 1 : 2]])]; live(pair, 10, a, [0.9]);
    breathe(warm, ease(2.2, 3.4, a), T);
    a = t.rain;
    const tug = ease(0.35, 0.65, a) * (1 - ease(0.65, 1, a)) * 0.28; rope.y = 1.0 - tug; cloud.y = wet.y = 2.3 - tug * 0.7 + bob(7); wet.opacity = ease(0.7, 1.3, a); washer.paint = soapy[pick(a, [[-9, 0], [1.3, 1], [4.8, 2 - (held(0.6, 3) === 0 ? 1 : 0)]])]; live(washer, 11, a, [1.3, 4.8]); live(cloud, 12); live(wet, 12);
    // The rain takes the foam off his head: it slides down his back and melts.
    const slide = ease(3, 4.6, a); Object.assign(cap, { x: 0.02 - 0.27 + (a > 1.3 ? -0.03 : 0) - slide * 0.42, z: 0.47 + 0.27 + slide * 0.42, y: 1.96 * (washer.h / washer.base[1]) - slide * 1.35, opacity: 1 - ease(4, 4.7, a) }); live(cap, 11);
    drops.forEach((d, i) => { const q = (T * 1.6 + i * 0.5) % 1; d.opacity = ease(0.9, 1.4, a) * Math.min(1, Math.sin(q * Math.PI) * 2); d.y = 0.95 - q * 0.8; });
    a = t.tub;
    const out = pop(a - 0.6);
    child.visible = a > 0.6; child.opacity = 1; child.paint = small[(end > 5.4 && end < 6.9) || a < 1 || Math.floor(T * 5) % 19 === 0 ? 1 : 0]; live(child, 13, end, [6.45, 7.35]); live(tub, 14, a, [0.6], 0.004);
    Object.assign(child, { x: 0.25, z: 0.25, y: 0.1 + out * 0.9 + bob(3) });
    // Steam from every room climbs, and lies down.
    breathe(chimney, Math.max(ease(1, 2.4, a) * 0.6 * (1 - ease(2, 4, end)), ease(0, 1.4, end) * (1 - ease(3.4, 5, end))), T, 0.2, 4.5);
    const down = ease(3.4, 5.8, end), drift = calm ? 0 : Math.sin(T * 1.1) * 0.05; guest.opacity = ease(0.9, 3.4, end) * 0.97; Object.assign(guest, { x: 0.25, z: 0.25, y: 3.3 - down * 2.4 + drift }); near(guest, 0.5); guest.visible = end > 0.8;
    spill.forEach((c, i) => { c.opacity = end > 5.4 && held(5, 2) === i ? 1 - ease(8, 10, end) : 0; });
    // There is no room left, so the smallest guest gets on top.
    const hop = ease(6.5, 7.3, end); if (hop > 0) Object.assign(child, { x: 0.27 + hop * 1.45, z: 0.27 - hop * 1.45 + 0.02, y: 1.0 + hop * 6.0 + Math.sin(hop * Math.PI) * 1.3 + drift });
    for (const { i, n, card } of flakes) { const high = SPAN * 1.06, q = ((T * (i ? 0.055 : 0.032) + n / 2) % 1) * 2 - 1, d = i ? -14 : 24, a = Math.sin(T * 0.3 + i * 2) * 0.5, b = -q * high; Object.assign(card, { visible: !calm, x: LOOK[0] + f[0] * d + R2 * a - R2 * S3 * b, y: LOOK[1] + f[1] * d + C3 * b, z: LOOK[2] + f[2] * d - R2 * a - R2 * S3 * b }); }
    // The heap of snow goes up with him, and what stays is his hat.
    const shrink = ease(0.5, 1.15, a), big = 1 - 0.7 * shrink, lies = 1.2; snowcap.base ??= [snowcap.w, snowcap.h]; Object.assign(snowcap, { w: snowcap.base[0] * big, h: snowcap.base[1] * big, x: child.x + 0.2 * (1 - shrink) + 0.01, z: child.z + 0.2 * (1 - shrink) + 0.01, y: a < 0.5 ? lies + (calm ? 0 : Math.sin(T * 1.7) * 0.012) : lies * (1 - shrink) + shrink * (child.y + 1.06 * (child.h / child.base[1])) });
    if (hop < 0.3) near(child, 0.9);
    live(guest, 15, end, [6.2], 0.01);
    mark.opacity = focus ? 1 : 0; if (focus) { const fr = rooms[focus].frame; Object.assign(mark, { x: fr.x + 1, z: fr.z + 1, y: fr.y + 3.3 + (calm ? 0 : Math.abs(Math.sin(T * 3)) * 0.2) }); }
  }
  return { space, rooms, show, find: (x, y) => { for (const q of flakes) q.card.visible = false; return space.find(x, y); } };
}
