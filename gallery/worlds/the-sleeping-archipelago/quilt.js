// The Quilt. The ground is a blanket with somebody under it. Tickle it and hills rise; tickle it enough and they turn over.
import { blob, curve, ellipse, limb, makeRng, rect, scatter } from "./engine/index.js";

export const W = 44, D = 56, CELL = 4;
const edge = (x, z) => ((Math.abs(x) / 21) ** 4 + (Math.abs(z) / 27) ** 4) ** 0.25, bump = (x, z, a, b, w, d) => Math.exp(-(((x - a) / w) ** 2) - ((z - b) / d) ** 2);
const height = (x, z) => { const e = Math.min(1.06, edge(x, z)); return 0.2 + 2.1 * bump(x, z, -1.6, -18, 1.8, 2.2) + 2.1 * bump(x, z, 2, -18.4, 1.8, 2.2) + 1.9 * bump(x, z, 2.5, -7, 4, 6) + 2.7 * bump(x, z, 1, 5, 5.5, 6) + 3.6 * bump(x, z, 0, 17, 9, 5.5) + 0.15 * Math.sin(x * 0.8) * Math.cos(z * 0.7) - 5 * Math.max(0, (e - 0.88) / 0.12) ** 2; };
/** The seams wander: column i at depth z, row j at x. */
export const col = (i, z) => (i - 5.5) * CELL + 0.45 * Math.sin(z * 0.45 + i * 1.7), row = (j, x) => (j - 7) * CELL + 0.4 * Math.sin(x * 0.5 + j * 2.1);
const CLOTH = [["#6b3558", "#7f4869"], ["#d3a33a", "#e2bd62"], ["#d99a97", "#e8b9b0"], ["#efe0c4", "#e3cda8"], ["#8f4a63", "#a5627a"], ["#58707f", "#71899a"]], FACE = "#5a2444";

export function buildQuilt(space, k) {
  const { h, many, pool } = k, r = makeRng("quilt"), land = space.place("quilt", { x: 22, y: -0.2, z: 43.5 }), S = 40, px = (x) => (x + W / 2) * S, pz = (z) => (z + D / 2) * S;
  const pick = Array.from({ length: 14 }, (_, j) => Array.from({ length: 11 }, (_, i) => (i * 2 + j * 3 + (r() < 0.35 ? 1 : 0)) % 6));
  land.ground({ size: [W, D], height, cell: 0.5, ragged: 0.12, inside: (x, z) => edge(x, z) < 0.93, form: { deep: "#4a2142", shade: 0.34, tooth: 0, edge: 0.45 }, paint: space.paint("blanket", { w: W * S, h: D * S }, (s) => {
    s.wash(rect(-20, -20, W * S + 40, D * S + 40), { color: ["#8f4a63", "#7f4869"], opacity: 1, wobble: 0, seed: "under" });
    for (let j = 0; j < 14; j++) for (let i = 0; i < 11; i++) { const at = (a, b) => { const z = (j - 7 + b) * CELL; return [px(col(i, z) + a * CELL + 0.03 * CELL), pz(row(j, (i - 5.5 + a) * CELL) + b * CELL)]; }; const c = CLOTH[pick[j][i]], p = blob([[...at(0, 0), 1], at(0.5, 0), [...at(0.98, 0), 1], at(0.98, 0.5), [...at(0.98, 0.98), 1], at(0.5, 0.98), [...at(0, 0.98), 1], at(0, 0.5)]);
      s.wash(p, { color: c, opacity: 1, rough: 0.6, patches: 0.6, pooling: 0.8, blooms: i % 3 ? 0 : 1, family: 0.2, seed: "patch" + i + "-" + j }); }
  }) });
  const kind = (x, z) => pick[Math.min(13, Math.max(0, Math.floor(z / CELL + 7)))][Math.min(10, Math.max(0, Math.floor(x / CELL + 5.5)))], on = (m) => (x, z) => edge(x, z) < m;
  // Each cloth has its own print, rubbed on in chalk and gone over by hand. Half the patches stay plain.
  const prints = many("print", { w: 560, h: 560 }, CLOTH, (s, c, i, q) => {
    const tone = ["#c98aa8", "#fbe7a8", "#fbeee2", "#d99a97", "#eab6bd", "#c6d3d2"][i];
    if (i === 0 || i === 5) s.dabs(Array.from({ length: 15 }, (_, n) => [90 + (n % 4) * 125 + q.range(-22, 22), 90 + Math.floor(n / 4) * 125 + q.range(-22, 22)]), { color: tone, size: [20, 38], seed: "dots" });
    else if (i === 1 || i === 4) h.loose(s, [0, 1, 2, 3, 4].map((n) => curve([[80 + n * 98, 50], [70 + n * 100, 280], [84 + n * 98, 510]])), tone, { width: i === 1 ? 17 : 9, seed: "stripe" });
    else for (let n = 0; n < 6; n++) { const x = 110 + (n % 3) * 165 + q.range(-20, 20), y = 160 + Math.floor(n / 3) * 230 + q.range(-20, 20); s.stroke([curve([[x, y + 40], [x + 4, y - 30]]), curve([[x + 2, y + 10], [x + 26, y - 14]]), curve([[x + 2, y + 16], [x - 24, y - 6]])], { color: i === 2 ? "#8f4a63" : "#d3a33a", width: 9, tooth: 0.7, seed: "sprig" + n }); }
    h.rub(s, pool(q, 300, 260, 190, 130), c[1], { seed: "worn", angle: -0.5, press: 0.42, film: 0.12, width: 15 });
  });
  for (let j = 0; j < 14; j++) for (let i = 0; i < 11; i++) { const x = (i - 5) * CELL + 0.1, z = (j - 6.5) * CELL; if (edge(x, z) < 0.98 && (i * 7 + j * 5) % 5 < 3) land.marks(prints[pick[j][i]], [{ x, z, w: 3.4, angle: r.range(-0.12, 0.12), opacity: 0.9 }]); }
  land.marks(many("fold", { w: 420, h: 240 }, ["#5a2444", "#fbeee2", "#8f4a63"], (s, c, i, q) => h.rub(s, blob([[30, 130], [130, 60], [300, 70], [392, 120], [280, 176], [110, 170]]), c, { seed: "fold", angle: -0.3, press: 0.42, film: 0.16, width: 11 })), Array.from({ length: 60 }, () => ({ x: r.range(-19, 19), z: r.range(-25, 25), w: r.range(1.6, 3.6), angle: r.range(-1.5, 1.5) })).filter((p) => edge(p.x, p.z) < 0.95));
  const thread = many("stitch", { w: 520, h: 90 }, ["#fff4dc", "#f6e2b8"], (s, c, i, q) => s.stroke(Array.from({ length: 5 }, (_, n) => curve([[30 + n * 98, 45 + q.range(-9, 9)], [92 + n * 98, 45 + q.range(-9, 9)]])), { color: c, width: 13, tooth: 0.45, seed: "thread" }));
  const seams = []; for (let i = 0; i <= 11; i++) for (let z = -26; z < 26; z += 2) seams.push({ x: col(i, z + 1), z: z + 1, w: 2.05, angle: Math.PI / 2 }); for (let j = 0; j <= 14; j++) for (let x = -20; x < 20; x += 2) seams.push({ x: x + 1, z: row(j, x + 1), w: 2.05, angle: 0 });
  land.marks(thread, seams.filter((p) => on(0.98)(p.x, p.z)));

  k.near(land, "cloth-stroke", ["#efe0c4", "#fbeee2", "#d99a97", "#eab6bd"], scatter(rect(-20, -26, 40, 52), 330, { gap: 1, seed: "near", accept: (x, z) => edge(x, z) < 0.9 }).map(([x, z]) => ({ x, z, w: r.range(0.5, 1.4), opacity: 0.75 })));
  // Stitched flowers wait in the cloth and come up where somebody has trodden, in the colour of the neighbouring patch.
  CLOTH.forEach(([, c], n) => { const spots = scatter(rect(-20, -26, 40, 52), 900, { gap: 0.5, seed: "sewn" + n, accept: (x, z) => edge(x, z) < 0.9 && kind(x, z) === (n + 1) % 6 }).slice(0, 170).map(([x, z]) => ({ x, z, w: r.range(0.3, 0.52) }));
    land.field(space.paint("sewn" + n, { w: 150, h: 220 }, (s) => { const petal = n === 3 ? "#fff4dc" : c; s.stroke([curve([[74, 214], [70, 150], [76, 84]]), curve([[72, 170], [44, 146]]), curve([[73, 156], [102, 134]])], { color: n === 5 ? "#efe0c4" : "#4f6a5a", width: 8, tooth: 0.4, seed: "stem" }); s.stroke(Array.from({ length: 7 }, (_, i) => { const a = i * 0.9 + n; return curve([[76 + Math.cos(a) * 13, 66 + Math.sin(a) * 13], [76 + Math.cos(a) * 52, 66 + Math.sin(a) * 48]]); }), { color: petal, width: 19, tooth: 0.3, seed: "petals" }); s.dabs([[76, 66]], { color: n === 1 ? "#6b3558" : "#e2bd62", size: 24, seed: "knot" }); }), spots, { bloom: true, sway: 0.06, part: 0.3, reach: 34 }); });

  // The hill with the wood on it is a head. The wood is hair.
  const head = space.place("head", { on: land, x: 0, y: 6.7, z: 29.5 }), RX = 7.6, RY = 7, RZ = 7, skull = (u, v) => { const a = (u - 0.5) * Math.PI * 2, f = (v - 0.5) * Math.PI, nose = 1 + 0.17 * Math.exp(-((a / 0.17) ** 2) - ((f - 0.16) / 0.15) ** 2) + 0.045 * Math.exp(-(((Math.abs(a) - 0.52) / 0.3) ** 2) - ((f - 0.34) / 0.26) ** 2); return [Math.sin(a) * Math.cos(f) * RX * nose, -Math.sin(f) * RY, -Math.cos(a) * Math.cos(f) * RZ * nose]; };
  head.sheet(space.paint("sleeper", { w: 2400, h: 1200 }, (s) => {
    h.ground(s, rect(-20, -20, 2440, 1240), ["#4a2c48", "#5f3d57", "#3d2340"], { seed: "hair", angle: 1.2, busy: 0.6, chalk: 0.6 });
    const face = blob([[860, 520], [930, 400], [1060, 350], [1200, 372], [1350, 340], [1480, 410], [1545, 540], [1530, 760], [1420, 960], [1200, 1040], [980, 960], [872, 760]]);
    s.wash(face, { color: ["#d99a78", "#e6b18d", "#c98464"], opacity: 1, rough: 0.7, pooling: 0.5, patches: 0.5, seed: "face" }); h.rub(s, blob([[1040, 440], [1300, 420], [1320, 540], [1080, 560]]), "#f6d3ac", { seed: "brow", angle: -0.2, press: 0.5, film: 0.3 });
    h.rub(s, ellipse(1010, 770, 84, 58), "#d4604e", { seed: "blushL", press: 0.6, film: 0.45 }); h.rub(s, ellipse(1392, 770, 84, 58), "#d4604e", { seed: "blushR", press: 0.6, film: 0.45 });
    s.stroke([curve([[968, 640], [1020, 684], [1088, 668]]), curve([[1316, 668], [1380, 686], [1436, 640]]), curve([[980, 540], [1030, 512], [1096, 532]]), curve([[1310, 530], [1376, 510], [1424, 542]])], { color: FACE, width: 13, tooth: 0.35, taper: 0.5, seed: "lids" });
    s.stroke([[980, 664, 962, 690], [1012, 684, 1002, 714], [1050, 686, 1050, 716], [1350, 686, 1350, 716], [1390, 684, 1400, 714], [1424, 662, 1442, 688]].map(([a, b, c, d]) => curve([[a, b], [c, d]])), { color: FACE, width: 7, tooth: 0.4, seed: "lashes" });
    s.stroke([curve([[1160, 760], [1200, 780], [1240, 760]]), curve([[1138, 872], [1180, 894], [1226, 890], [1262, 866]])], { color: FACE, width: 11, tooth: 0.4, taper: 0.7, seed: "mouth" });
  }), { shape: skull, cells: [48, 24], haze: 0.35 });
  const tuft = many("hair-tree", { w: 300, h: 420 }, [["#4a2c48", "#5f3d57"], ["#6b3558", "#84506e"], ["#3f3a50", "#575069"]], (s, c, i, q) => { s.stroke(curve([[150, 416], [146, 300]]), { color: "#3a1f33", width: 16, tooth: 0.4, seed: "trunk" }); h.thing(s, blob([[150 + q.range(-20, 20), 16], [206, 110], [250, 230], [216, 330], [140, 346], [66, 316], [48, 214], [100, 100]]), c, { seed: "crown", angle: 1.1, light: ["#a97b98", "#c08aa0", "#8d8ba6"][i] }); });
  for (let i = 0; i < 74; i++) { const u = r(), v = r.range(0.04, 0.6), a = Math.abs(u - 0.5); if (a < 0.17 + (v < 0.3 ? 0 : 0.03) && v > 0.24) continue; const [x, y, z] = skull(u, v); head.card(r.pick(tuft), { x, y: y - 0.5, z, w: r.range(1.5, 2.5), flip: r() < 0.5, haze: 0.4, sway: 0.03 }); }
  const pillow = space.paint("pillow", { w: 1400, h: 620 }, (s) => { h.ground(s, rect(-20, -20, 1440, 660), ["#efe3cd", "#f8efdd", "#dccbb4"], { seed: "pillow", angle: 0.1, busy: 0.3, chalk: 0.7 }); h.rub(s, blob([[100, 420], [600, 460], [1300, 410], [1300, 600], [100, 600]]), "#b58ba0", { seed: "shade", angle: 0.1, press: 0.45, film: 0.3 }); h.loose(s, [curve([[60, 330], [500, 350], [900, 336], [1350, 350]]), curve([[300, 60], [360, 180], [340, 300]]), curve([[1000, 40], [1040, 160], [1100, 280]])], "#8f4a63", { width: 9, seed: "piping" }); });
  land.sheet(pillow, { cells: [40, 14], haze: 0.35, shape: (u, v) => { const a = u * Math.PI * 2, f = (v - 0.5) * Math.PI, q = Math.max(0, Math.cos(f)) ** 0.6, sq = (t) => Math.sign(t) * Math.abs(t) ** 0.6; return [sq(Math.sin(a)) * 17 * q, 0.2 - Math.sin(f) * 3.4 + 0.4, 31 - sq(Math.cos(a)) * 9.5 * q]; } });
  const breath = k.banks("breath", [["#f3dcd0", "#e6c2bd"], ["#f7ead4", "#ecd3c0"]], "#fff5e6"), mist = Array.from({ length: 13 }, (_, i) => { const x = r.range(-17, 17), z = -20 + i * 3.3; return { x, z, card: land.mist(breath[i % 2], { x, z, w: r.range(8, 13), lift: -0.5, opacity: 0.5 }) }; });
  return { land, head, mist, edge, height, seat: { x: 0, z: 17 } };
}
