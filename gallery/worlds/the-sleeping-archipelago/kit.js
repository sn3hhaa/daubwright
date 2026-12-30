// Things every place is made of: pools of paint and chalk for the ground, a strip of sky, banks of mist, a house.
import { blob, curve, ellipse, limb, makeRng, poly, rect } from "./engine/index.js";
import { hand } from "./engine/hand.js";

export function kit(stage, space) {
  const h = hand(stage);
  const many = (name, size, list, painter) => list.map((c, i) => space.paint(name + i, size, (s) => painter(s, c, i, makeRng(name + i))));
  const pool = (r, x, y, w, k) => blob(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2, m = r.range(0.72, 1.12); return [x + Math.cos(a) * w * m, y + Math.sin(a) * k * m]; }));

  /** Broken paint and rubbed chalk laid on a place's ground. where(x, z) says where the land is; busy(x, z) where chalk gathers. */
  function wear(place, name, { size: [w, d], pools, drags, chalks, counts = [160, 170, 90], where, busy = () => true, turn = 0.6 }) {
    const r = makeRng(name + "wear"), spots = (n, a, b, ok, t) => { const out = []; for (let i = 0; i < n * 12 && out.length < n; i++) { const x = r.range(-w / 2, w / 2), z = r.range(-d / 2, d / 2); if (where(x, z) && ok(x, z)) out.push({ x, z, w: r.range(a, b), angle: r.range(-t, t) }); } return out; };
    place.marks(many(name + "pool", { w: 420, h: 280 }, pools, (s, c, i, q) => { s.wash(pool(q, 210, 140, 165, 100), { color: c, rough: 0.8, patches: 0.5, pooling: 0.8, blooms: 1, variation: 0.8, family: 0.25, opacity: 0.8, soft: i % 2 ? 7 : 0, seed: "pool" }); }), spots(counts[0], 2.4, 6, () => true, 1.5));
    place.marks(many(name + "drag", { w: 420, h: 200 }, drags, (s, c, i, q) => s.wash(limb([[36, 104], [200, 90 + q.range(-14, 14)], [384, 108]], [44, 96, 40]), { color: c, dry: 0.8, rough: 0.9, opacity: 0.85, seed: "drag" })), spots(counts[1], 1.4, 3.6, () => true, turn));
    place.marks(many(name + "chalk", { w: 420, h: 220 }, chalks, (s, c, i, q) => h.rub(s, blob([[30, 120], [130, 50], [300, 60], [392, 110], [280, 176], [110, 170]]), c, { seed: "chalk", angle: -0.25 + q.range(-0.2, 0.2), press: 0.55, film: 0.22, width: 11 })), spots(counts[2], 1.6, 4, busy, turn));
  }
  /** One strip round the horizon: calm paint, a few darker weathers, chalk that drifts one way. */
  const sky = (name, colors, weathers, chalk, n = 15) => space.paint(name, { w: 5000, h: 1000 }, (s) => {
    const r = makeRng(name);
    h.ground(s, rect(-30, -30, 5060, 1060), colors, { seed: "air", angle: 0.05, busy: 0.3, chalk: 0 });
    for (let i = 0; i < n; i++) { const x = (i + r()) * (5000 / n), y = r.range(180, 700); s.wash(pool(r, x, y, r.range(150, 330), r.range(50, 120)), { color: weathers[i % weathers.length], soft: i % 3 ? r.range(10, 34) : 1, rough: 0.8, patches: 0.4, pooling: 0.5, blooms: i % 3 ? 0 : 1, opacity: r.range(0.5, 0.85), angle: -0.1, seed: "weather" + i }); }
    for (let i = 0; i < 11; i++) { const x = (i + r()) * 454, y = r.range(260, 700); h.rub(s, pool(r, x, y, r.range(90, 200), r.range(20, 50)), chalk[i % chalk.length], { seed: "dust" + i, angle: -0.12, press: 0.5, film: 0.2, width: 11 }); }
  });
  /** Mist as someone would paint it: a few round puffs, chalk rubbed along the tops, nothing at the foot. */
  const banks = (name, colors, chalk) => many(name, { w: 1300, h: 620 }, colors, (s, c, i, r) => {
    const tops = Array.from({ length: 6 }, (_, n) => { const u = n / 5; return [210 + u * 880 + r.range(-40, 40), 400 - Math.sin(u * Math.PI) * r.range(60, 170), r.range(120, 200) * (0.7 + 0.5 * Math.sin(u * Math.PI))]; });
    s.wash(ellipse(650, 450, 470, 66), { color: c, soft: 50, opacity: 0.6, patches: 0, seed: "foot" });
    tops.forEach(([x, y, w], n) => s.wash(pool(r, x, y, w, w * 0.56), { color: c, soft: n % 2 ? 34 : 12, rough: 0.6, opacity: 0.6, patches: 0.3, pooling: 0.2, seed: "puff" + n }));
    tops.forEach(([x, y, w], n) => n % 2 === i % 2 && h.rub(s, pool(r, x - 10, y - w * 0.2, w * 0.72, w * 0.26), chalk, { seed: "top" + n, angle: -0.35, press: 0.42, film: 0.12, width: 15 }));
  });

  /** The four walls of a house as one painted strip: front, right, back, left. Two of them hold a gable. */
  const walls = (name, colors, trim, seed, glow) => space.paint(name, { w: 1200, h: 420 }, (s) => {
    const r = makeRng(seed);
    h.ground(s, rect(-20, -20, 1240, 460), colors, { seed: seed + "wall", angle: 1.45, busy: 0.6, chalk: 0.6 });
    h.rub(s, blob([[-20, 330], [300, 350], [620, 326], [900, 350], [1220, 330], [1220, 450], [-20, 450]]), trim, { seed: seed + "damp", angle: 0.1, press: 0.5, film: 0.35, width: 12 });
    for (let f = 0; f < 4; f++) {
      const o = f * 300, pane = (x, y, w, k, n) => {
        const p = blob([[x - w / 2, y - k / 2, 1], [x + w / 2 + r.range(-5, 5), y - k / 2 - r.range(0, 8), 1], [x + w / 2, y + k / 2, 1], [x - w / 2 - r.range(-4, 4), y + k / 2 + 4, 1]]);
        if (glow) h.rub(s, ellipse(x, y, w * 1.25, k * 1.05), "#f6c765", { seed: seed + "glow" + f + n, press: 0.45, film: 0.45, width: 10 });
        s.wash(p, { color: glow ? ["#ffd978", "#f7b84a", "#ffe9ad"] : [trim, "#3c4660"], opacity: 1, patches: 0.3, family: 0.1, seed: seed + "pane" + f + n });
        s.stroke([curve([[x + r.range(-3, 3), y - k / 2], [x, y + k / 2]]), curve([[x - w / 2, y - r.range(-4, 8)], [x + w / 2, y - 2]])], { color: glow ? "#8a4a28" : colors[0], width: 5, tooth: 0.5, seed: seed + "bar" + f + n });
      };
      if (!f) { const door = blob([[o + 118, 424, 1], [o + 122, 262], [o + 156, 226], [o + 192, 262], [o + 194, 424, 1]]); s.wash(door, { color: [trim, "#5b3b3a"], opacity: 1, seed: seed + "door" }); s.dabs([[o + 178, 336]], { color: "#f3cf82", size: 12, seed: seed + "knob" }); pane(o + 72, 150, 56, 74, 0); pane(o + 226, 140, 60, 78, 1); }
      else if (f === 2) { pane(o + 90, 170, 54, 70, 0); pane(o + 210, 250, 54, 70, 1); }
      else pane(o + 150, 176, 58, 76, 0);
    }
    s.stroke([0, 1, 2, 3, 4].map((f) => curve([[f * 300 + r.range(-3, 3), -10], [f * 300 + r.range(-5, 5), 200], [f * 300, 430]])), { color: trim, width: 6, tooth: 0.75, seed: seed + "corner" });
  });
  const tiles = (name, colors, line, cone = false) => space.paint(name, { w: 700, h: 700 }, (s) => {
    const r = makeRng(name), torn = [];
    // The brush ran out before the eaves: paint left out here is what frays the roof's edge.
    for (let i = 0; i <= 14; i++) torn.push([cone ? -20 : r.range(4, 26), 14 + i * 48]); for (let i = 0; i <= 16; i++) torn.push([10 + i * 42.5, 700 - r.range(2, 30)]); for (let i = 14; i >= 0; i--) torn.push([cone ? 720 : 700 - r.range(4, 26), 14 + i * 48]); if (!cone) for (let i = 16; i >= 0; i--) torn.push([10 + i * 42.5, r.range(2, 30)]); else torn.push([720, -20], [-20, -20]);
    h.ground(s, blob(torn), colors, { seed: "roof", angle: 0, busy: 0.75, chalk: 0.7 });
    const row = []; for (let i = 0; i < 26; i++) { const x = r.range(20, 640), y = r.pick([60, 130, 200, 270, 430, 500, 570, 640]) + r.range(-6, 6); row.push(curve([[x, y], [x + 18, y + 15], [x + 38, y + 1]])); }
    s.stroke(row, { color: line, width: 5, tooth: 0.7, seed: "tiles" });
    h.rub(s, rect(0, 325, 700, 50), colors.at(-1), { seed: "ridge", angle: 0, press: 0.75, film: 0.4 });
  });
  /** A leaning house. Returns its wall, so that its windows can be lit. */
  function house(place, { x, z, y, w = 3.4, d = 3, tall = 4, rise = 1.6, turn = 0, lean = [0, 0], wall, roof, solid = true, strokes }) {
    const base = y ?? place.land.at(x, z) - 0.7, c = Math.cos(turn), k = Math.sin(turn), at = (px, py, pz) => { const q = py / (tall + rise), lx = px + lean[0] * q * q, lz = pz + lean[1] * q * q; return [x + lx * c + lz * k, base + py, z - lx * k + lz * c]; };
    const ring = [[-0.5, 0.5], [0, 0.5], [0.5, 0.5], [0.5, 0], [0.5, -0.5], [0, -0.5], [-0.5, -0.5], [-0.5, 0], [-0.5, 0.5]];
    const box = place.sheet(wall, { cells: [8, 2], shape: (u, v) => { const i = Math.round(u * 8), [a, b] = ring[i], top = tall + (i === 3 || i === 7 ? rise : 0), wide = 1 + 0.08 * (1 - v); return at(a * w * wide, (1 - v) * top, b * d * wide); } });
    place.sheet(roof, { cells: [5, 2], shape: (u, v) => { const i = Math.round(v * 2), sag = Math.sin(u * Math.PI) * 0.18; return at((u - 0.5) * (w + 0.9), i === 1 ? tall + rise + 0.14 - sag : tall - 0.34 - sag * 0.4, i === 1 ? 0 : (i ? -0.5 : 0.5) * (d + 1.05)); } });
    if (strokes) {
      // Corners and eaves are gone over with a loaded brush, so that no edge is a ruled line.
      for (const [a, b] of [[-0.5, 0.5], [0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]]) place.ribbon(strokes.corner, { points: [0, 0.35, 0.7, 1.02].map((v) => at(a * w * (1.08 - 0.08 * v), v * tall, b * d * (1.08 - 0.08 * v))), width: 0.42, repeat: tall * 1.03 });
      place.ribbon(strokes.eave, { points: [-0.5, -0.17, 0.17, 0.5].map((a) => at(a * (w + 0.95), tall + rise + 0.14 - (a * a < 0.1 ? 0.16 : 0), 0)), width: 0.34, repeat: w + 0.95 });
    }
    if (solid) place.block(x, z, Math.hypot(w, d) * 0.43);
    return { box, top: (px = 0, pz = 0, up = 0) => at(px, tall + rise * (1 - Math.abs(pz) / (d / 2)) + up, pz) };
  }
  /** One loaded stroke, heavy at the start, dry and split by the end, to follow an edge. */
  const edge = (name, colors) => space.paint(name, { w: 900, h: 130 }, (s) => {
    const r = makeRng(name), y = () => 65 + r.range(-9, 9);
    s.wash(limb([[14, y()], [260, y()], [560, y()], [888, y()]], [62, 78, 66, 40]), { color: colors, rough: 1, dry: 0.7, pooling: 0.6, opacity: 0.96, seed: "load" });
    s.wash(limb([[60, y() - 14], [420, y() - 16], [840, y() - 8]], [14, 26, 12]), { color: colors.at(-1), dry: 0.9, rough: 1, opacity: 0.8, seed: "lick" });
    h.loose(s, curve([[20, 84], [300, 90], [620, 82], [880, 74]]), colors[0], { seed: "line", width: 7 });
  });
  /** Dry strokes lying loose on the ground close to the visitor, where paint laid from above turns soft. */
  const near = (place, name, colors, spots) => place.field(many(name, { w: 420, h: 190 }, colors, (s, c, i, q) => {
    if (i % 2) h.rub(s, blob([[30, 100], [140, 50], [290, 58], [392, 96], [270, 146], [110, 140]]), c, { seed: "crumbs", angle: -0.2, press: 0.55, film: 0, width: 13 });
    else { s.wash(limb([[26, 100], [190, 86 + q.range(-14, 14)], [394, 102]], [26, 70, 22]), { color: c, dry: 0.95, rough: 1, opacity: 0.9, seed: "stroke" }); h.loose(s, curve([[60, 128], [210, 118], [370, 126]]), c, { seed: "tail", width: 8 }); }
  }), spots, { stand: 0, sway: 0, part: 0, reach: 15, seed: name });
  return { h, near, edge, many, pool, wear, sky, banks, walls, tiles, house };
}
