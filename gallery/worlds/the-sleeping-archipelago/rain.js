// Upside Rain. Rain leaves the puddles and falls into the sky. Walk round the rim and the other half of the umbrella is there.
import { blob, curve, ellipse, limb, makeRng, poly, rect, scatter } from "./engine/index.js";

export const R = 17, HANDLE = [3, 3];
const edge = (x, z) => { const a = Math.atan2(z, x); return Math.hypot(x, z) / (R * (0.94 + 0.05 * Math.sin(a * 3 + 1) + 0.03 * Math.sin(a * 5))); };
const PUDDLES = [[-6, -8, 3.4], [6, -9.5, 2.6], [-10, 2, 3], [-3.5, 8.5, 3.8], [9.5, 6.5, 3.2], [0.5, -2.5, 2.4]];
const height = (x, z) => { let y = 0.5 + 0.45 * Math.sin(x * 0.28) * Math.cos(z * 0.24 + 0.5); for (const [a, b, w] of PUDDLES) y -= 0.42 * Math.exp(-(((x - a) ** 2 + (z - b) ** 2) / (w * w * 0.4))); const s = Math.min(1, Math.max(0, (edge(x, z) - 0.74) / 0.23)), q = s * s; return y * (1 - q) - 1.02 * q; };

export function buildRain(space, k) {
  const { h, many, wear, pool } = k, r = makeRng("rain"), top = space.place("rain", { x: 13, y: 0.6, z: 34 }), under = space.place("under", { on: top, y: -1.6, roll: Math.PI });
  const sides = [
    { land: top, name: "silver-", sign: 1, coat: ["#a9b0ae", "#c0c4bd", "#8e9a9e"], pools: [["#9aa5a8", "#b6bdb8"], ["#7e8d95", "#99a5a8"], ["#c9c9ba", "#dad7c4"]], drags: ["#d8d7c9", "#76868f", "#b3b39d"], chalks: ["#f3f0e2", "#5f717c", "#e3d79c"], water: ["#e9e7cf", "#d4dad4"], ring: "#4e626e", deep: "#3f505c" },
    { land: under, name: "copper-", sign: -1, coat: ["#b8713f", "#cc8d56", "#9a5636"], pools: [["#a9623a", "#c4834f"], ["#8a4a34", "#a5613f"], ["#d8a469", "#e2b981"]], drags: ["#e0b27a", "#7f4433", "#6f9a88"], chalks: ["#f6dcae", "#6b352d", "#8fc0a8"], water: ["#5f9488", "#7fb09e"], ring: "#f3dfb4", deep: "#4c2427" }];
  for (const q of sides) {
    const { land, name, sign } = q, fy = (x, z) => height(x * sign, z), px = (v) => (v / 40 + 0.5) * 1000;
    const rim = (k1) => blob(Array.from({ length: 56 }, (_, i) => { const a = (i / 56) * Math.PI * 2, d = R * k1 / edge(Math.cos(a) * R, Math.sin(a) * R); return [px(Math.cos(a) * d * sign), px(Math.sin(a) * d)]; }));
    land.ground({ size: [40, 40], height: fy, cell: 0.5, ragged: 0.05, inside: (x, z) => edge(x * sign, z) < 0.985, form: { deep: q.deep, shade: 0.45, tooth: 0.04, edge: 0.3 }, paint: space.paint(name + "land", { w: 1000, h: 1000 }, (s) => h.ground(s, rim(1.03), q.coat, { seed: name, angle: 0.4, busy: 0.4, chalk: 0.3 })) });
    wear(land, name, { size: [36, 36], where: (x, z) => edge(x * sign, z) < 0.93, busy: (x, z) => Math.sin(x * 0.4 + 1) * Math.cos(z * 0.3) > 0.1, pools: q.pools, drags: q.drags, chalks: q.chalks, counts: [70, 60, 34], turn: 0.9 });
    land.marks(many(name + "puddle", { w: 520, h: 520 }, [0, 1], (s, _, i, n) => {
      const p = pool(n, 260, 260, 205, 190); s.wash(p, { color: q.water, opacity: 0.96, pooling: 0.9, blooms: 2, rough: 0.5, seed: "water" }); h.rub(s, pool(n, 300, 200, 100, 60), sign > 0 ? "#fffbe9" : "#cfe5cf", { seed: "shine", angle: 0.2, press: 0.5, film: 0.3 });
      h.loose(s, [curve([[70, 300], [130, 420], [280, 456], [420, 390]]), curve([[150, 280], [200, 350], [290, 366]])], q.ring, { seed: "ring", width: 7 });
    }), PUDDLES.map(([x, z, w], i) => ({ x: x * sign, z, w: w * 1.15, angle: i })));
  }
  const free = (x, z) => edge(x, z) < 0.86 && Math.hypot(x - HANDLE[0], z - HANDLE[1]) > 2.2 && PUDDLES.every(([a, b, w]) => Math.hypot(x - a, z - b) > w * 0.62) && Math.hypot(x, z + 15) > 3;

  [top, under].forEach((land, i) => k.near(land, i ? "copper-stroke" : "silver-stroke", i ? ["#8a4a34", "#f1c88c", "#d08a52", "#a9d0bb"] : ["#77868d", "#f3f0e0", "#c9c7b2", "#e6da9e"], scatter(rect(-R, -R, 2 * R, 2 * R), 260, { gap: 0.7, seed: "near" + i, accept: (x, z) => edge(x, z) < 0.9 }).map(([x, z]) => ({ x: i ? -x : x, z, w: r.range(0.6, 1.7) }))));
  // One enormous umbrella goes right through the island: its handle is up here, the rest of it is down there.
  const lacquer = space.paint("lacquer", { w: 260, h: 1100 }, (s) => { h.ground(s, rect(-20, -20, 300, 1140), ["#c8432f", "#db6242", "#a93329"], { seed: "lacquer", angle: 1.5, busy: 0.5, chalk: 0.6 }); h.rub(s, rect(60, 40, 46, 1000), "#ffc9a0", { seed: "shine", angle: 1.55, press: 0.6, film: 0.2 }); });
  const [hx, hz] = HANDLE, y0 = height(hx, hz) - 0.6, tube = (path, rad) => (u, v) => { const [x, y, tx, ty] = path(v), a = u * Math.PI * 2, n = Math.hypot(tx, ty) || 1; return [x + Math.cos(a) * rad(v) * (ty / n), y - Math.cos(a) * rad(v) * (tx / n), hz + Math.sin(a) * rad(v)]; };
  const cane = (v) => { const t = 1 - v; if (t < 0.55) return [hx + 0.35 * Math.sin(t * 5), y0 + (t / 0.55) * 7.6, 0.02, 1]; const a = ((t - 0.55) / 0.45) * Math.PI * 1.12; return [hx + 0.13 - 2.1 + 2.1 * Math.cos(a), y0 + 7.6 + 2.4 * Math.sin(a), -Math.sin(a), Math.cos(a)]; };
  top.sheet(lacquer, { cells: [14, 40], shape: tube(cane, (v) => 0.5 + (v < 0.05 ? -0.12 : 0) + 0.06 * Math.sin(v * 9)) });
  top.block(hx, hz, 0.8);
  const ux = -hx, up = (rad, y, a) => [ux + Math.cos(a) * rad, y, hz + Math.sin(a) * rad];
  under.sheet(lacquer, { cells: [10, 6], shape: (u, v) => up(0.24, y0 + (1 - v) * 9.4, u * Math.PI * 2) });
  under.block(ux, hz, 0.6);
  under.sheet(space.paint("canopy", { w: 2000, h: 640 }, (s) => {
    h.ground(s, rect(-20, -20, 2040, 680), ["#f0d38a", "#f6e2ae", "#e3b863"], { seed: "canopy", angle: 1.5, busy: 0.35, chalk: 0.6 });
    for (let i = 0; i < 8; i++) { const x = i * 250; if (i % 2) s.wash(blob([[x + 4, -20, 1], [x + 246, -20, 1], [x + 250, 330], [x + 244, 660, 1], [x + 6, 660, 1], [x, 330]]), { color: ["#d9694a", "#e58a63", "#c9533a"], opacity: 0.95, rough: 0.7, pooling: 0.7, seed: "gore" + i }); h.rub(s, blob([[x + 60, 120], [x + 190, 90], [x + 200, 420], [x + 90, 460]]), i % 2 ? "#ffc3a0" : "#fff6d8", { seed: "g" + i, angle: 1.3, press: 0.5, film: 0.25 }); }
    s.stroke(Array.from({ length: 9 }, (_, i) => curve([[i * 250, -10], [i * 250 + 4, 300], [i * 250, 650]])), { color: "#6a2a2c", width: 8, tooth: 0.55, seed: "ribs" });
  }), { cells: [48, 10], shape: (u, v) => { const a = u * Math.PI * 2, scallop = Math.abs(Math.sin(a * 4)) * v ** 3; return up(0.1 + 7.6 * Math.sin(v * 1.5) - 0.5 * scallop, y0 + 9.2 - 4.1 * v ** 2.2 + 0.7 * scallop, a); } });

  // Somebody has laid the table for two.
  const cloth = space.paint("table", { w: 560, h: 420 }, (s) => {
    s.wash([limb([[190, 220], [170, 410]], [20, 14]), limb([[380, 220], [398, 410]], [20, 14])], { color: "#5a2c2c", opacity: 1, seed: "legs" });
    h.thing(s, blob([[60, 176], [500, 170], [520, 214], [470, 300], [408, 262], [330, 312], [250, 266], [160, 306], [96, 270], [44, 220]]), ["#fbf1dc", "#eedbb9"], { seed: "cloth" });
    h.thing(s, [ellipse(150, 158, 34, 20), limb([[182, 154], [196, 146]], [9, 9])], ["#6f9a88", "#8fb7a2"], { seed: "cup" }); h.thing(s, [ellipse(410, 154, 34, 20), limb([[378, 150], [364, 144]], [9, 9])], ["#d9694a", "#e58a63"], { seed: "cup2" });
    h.thing(s, [ellipse(276, 130, 52, 42), limb([[322, 130], [350, 104], [362, 92]], [22, 14, 10])], ["#7a4a6a", "#95647f"], { seed: "pot" }); s.dabs([[276, 84]], { color: "#f3cf82", size: 18, seed: "lid" });
    h.rub(s, blob([[130, 130], [150, 60], [176, 20], [176, 70], [168, 130]]), "#fff6df", { seed: "steam", angle: 1.3, press: 0.4, film: 0.15 });
  });
  const stool = space.paint("stool", { w: 220, h: 240 }, (s) => { s.wash([limb([[60, 70], [40, 236]], [16, 11]), limb([[160, 70], [182, 236]], [16, 11]), limb([[112, 74], [112, 228]], [15, 11])], { color: "#5a2c2c", opacity: 1, seed: "legs" }); h.thing(s, ellipse(110, 60, 88, 27), ["#7a4a6a", "#95647f"], { seed: "seat" }); });
  const table = [ux - 0.6, hz + 2.7], seats = [[table[0] - 1.9, table[1] + 0.1], [table[0] + 1.9, table[1] + 0.2]];
  under.card(cloth, { x: table[0], z: table[1], w: 2.5, solid: 1 }); seats.forEach(([x, z]) => under.card(stool, { x, z, w: 0.8, solid: 0.3 }));
  const light = space.paint("hanging-lamp", { w: 260, h: 360 }, (s) => { s.stroke(curve([[130, 0], [128, 130]]), { color: "#6a2a2c", width: 6, seed: "cord" }); s.wash(ellipse(130, 220, 84, 80), { color: "#ffdc84", soft: 40, opacity: 0.55, patches: 0, seed: "air" }); h.rub(s, ellipse(130, 220, 104, 90), "#ffeab0", { seed: "rays", press: 0.34, film: 0, width: 11 }); s.wash(blob([[92, 180], [130, 150], [168, 180], [176, 236], [130, 258], [84, 236]]), { color: ["#fff0ba", "#ffcf62"], opacity: 1, seed: "glass" }); s.stroke(curve([[80, 238], [130, 262], [180, 236]]), { color: "#6a2a2c", width: 8, seed: "rim" }); });
  under.card(light, { x: table[0], z: table[1] - 0.3, y: y0 + 3.6, w: 1.5 }); under.lamp({ x: table[0], z: table[1], y: 3, radius: 10, color: "#ffe2a0", amount: 1 });

  // Bell flowers hang their heads. Pass one and it nods, and lets go of a drop.
  const bells = many("bellflower", { w: 200, h: 330 }, [["#f2ead2", "#d9d3bd"], ["#e7c64f", "#f3dc83"], ["#d8674c", "#eb9475"]], (s, c, i, q) => {
    const x = 150 - i * 8, y = 92 + i * 14; s.stroke(curve([[92, 326], [84, 210], [96, 92], [x - 14, 50 + i * 8], [x, y - 18]]), { color: "#4c6358", width: 8, tooth: 0.5, seed: "stem" }); s.wash(limb([[88, 270], [52, 214], [30, 190]], [6, 24, 4]), { color: ["#6b8272", "#8b9c82"], opacity: 1, seed: "leaf" });
    h.thing(s, blob([[x - 14, y - 16], [x + 14, y - 18], [x + 24, y + 16], [x + 38, y + 46], [x + 14, y + 40], [x, y + 52], [x - 16, y + 40], [x - 38, y + 48], [x - 24, y + 14]]), c, { seed: "bell" }); s.dabs([[x, y + 56]], { color: "#8d4a36", size: 13, seed: "tongue" });
  });
  const flowers = [top, under].flatMap((land, side) => scatter(rect(-R, -R, 2 * R, 2 * R), side ? 34 : 38, { gap: 1.1, seed: "bells" + side, accept: (x, z) => free(x, z) && Math.sin(x * 0.45 + side) + Math.cos(z * 0.4) > 0.15 }).map(([x, z]) => { const X = side ? -x : x; return { side, x: X, z, nod: 0, swing: 0, card: land.card(bells[Math.floor(r() * 3)], { x: X, z, w: r.range(0.55, 0.85), lift: -0.05, sway: 0.04, flip: r() < 0.5 }) }; }));
  const dropPaint = many("drop", { w: 60, h: 150 }, ["#fbf8e6", "#7d95a0"], (s, c) => { s.wash(blob([[30, 12], [42, 70], [44, 116], [30, 136], [16, 116], [19, 70]]), { color: c, opacity: 0.95, rough: 0.6, seed: "drop" }); });
  const drops = [top, under].map((land) => Array.from({ length: 6 }, () => { const card = land.card(dropPaint[0], { x: 0, z: 0, y: 0, w: 0.16, opacity: 0 }); card.visible = false; return { card, v: 0, life: 0 }; }));

  top.fall(space.paint("rain-up", { w: 40, h: 260 }, (s) => s.stroke(curve([[20, 8], [22, 120], [19, 250]]), { color: "#f8f6e6", width: 13, tooth: 0.8, seed: "r" })), { speed: [0, 5, 0], size: [0.05, 0.62], count: 520, top: 30, box: [26, 16, 26] });
  under.fall(space.paint("rain-down", { w: 40, h: 260 }, (s) => s.stroke(curve([[20, 8], [22, 120], [19, 250]]), { color: "#ffe9c0", width: 13, tooth: 0.8, seed: "r" })), { speed: [0, -5, 0], size: [0.05, 0.62], count: 420, top: 30, box: [26, 16, 26] });
  const wet = k.banks("rain-mist", [["#e6e7de", "#cfd6d4"], ["#efe9d6", "#d6dad2"]], "#fbf9ec"), warm = k.banks("under-mist", [["#e9c79c", "#d9ab7e"], ["#cfd2b8", "#b3c2ab"]], "#fbe9c6");
  for (const [land, set, sign] of [[top, wet, 1], [under, warm, -1]]) PUDDLES.forEach(([x, z, w], i) => land.mist(set[i % 2], { x: x * sign, z: z + 0.6, w: w * 2, lift: -0.4, drift: [0.12 * sign, 0.05], range: 5, opacity: 0.75 }));
  return { top, under, flowers, drops, puddles: PUDDLES, seats, height, round: (x, z, side) => edge(side ? -x : x, z) };
}
