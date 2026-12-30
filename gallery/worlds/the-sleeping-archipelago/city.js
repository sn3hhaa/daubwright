// The town on the whale's back. The whale swims towards +x; its street winds from the tail to the bell tower behind the eyes.
import { blob, curve, ellipse, limb, makeRng, poly, rect } from "./engine/index.js";

const L = 34, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** Half the whale's width, and how far down its belly hangs, from tail (-34) to nose (34). */
export const wide = (x) => { const t = clamp((x + L) / (2 * L)); return 0.5 + 11.6 * Math.sin(Math.PI * t ** 1.45) ** (t > 0.62 ? 0.5 : 0.9); };
const deep = (x) => { const t = clamp((x + L) / (2 * L)); return 0.6 + 12.4 * Math.sin(Math.PI * t ** 1.8) ** (t > 0.68 ? 0.46 : 0.8); };
const crest = (x) => 1.5 - 3.4 * (Math.abs(x - 4) / 30) ** 2.6;
const height = (x, z) => crest(x) - 2.2 * Math.min(1.08, Math.abs(z) / wide(x)) ** 3 + 0.12 * Math.sin(x * 0.7) * Math.cos(z * 0.8);
export const street = (x) => 1.5 * Math.sin(x * 0.17 + 0.6);
export const PIER = [13, 10], TOWER = [19.5, -2.6];

export function buildCity(space, k) {
  const { h, many, wear, walls, tiles, house, pool } = k, r = makeRng("city"), whale = space.place("whale"), on = (x, z) => Math.abs(x) < L - 4 && Math.abs(z) < wide(x) - 1;
  const SKIN = ["#a9b4bf", "#c0c6c6", "#93a5b6"], PALE = ["#eae6d8", "#d5d9d4", "#f3ecda"], LINE = "#22335a", px = (x) => (x / (2 * L) + 0.5) * 1500, pz = (z) => (z / 26 + 0.5) * 600;

  const rim = Array.from({ length: 41 }, (_, i) => -L + 0.25 + (i / 40) * (2 * L - 0.5));
  const back = blob([...rim.map((x) => [px(x), pz(wide(x) + 0.1)]), ...rim.toReversed().map((x) => [px(x), pz(-wide(x) - 0.1)])]);
  whale.ground({ size: [2 * L, 26], height, cell: 0.5, inside: on, ragged: 0.15, form: { deep: "#33466a", shade: 0.4, tooth: 0.04, edge: 0.3 }, paint: space.paint("whale-back", { w: 1500, h: 600 }, (s) => {
    h.ground(s, back, SKIN, { seed: "back", angle: 0, busy: 0.5, chalk: 0.4 });
    const road = limb(Array.from({ length: 12 }, (_, i) => { const x = -27 + i * 4.6; return [px(x), pz(street(x))]; }), [40, 70, 80, 84, 84, 86, 90, 90, 100, 130, 120, 60]);
    s.wash(road, { color: ["#d6c8ab", "#c4b596", "#e2d6bb"], within: back, rough: 0.9, patches: 0.6, pooling: 0.7, opacity: 0.92, seed: "road" });
    s.wash(limb([[px(9), pz(street(9))], [px(12), pz(4.5)], [px(13), pz(PIER[1] + 1)]], [80, 64, 58]), { color: ["#d6c8ab", "#c4b596"], within: back, rough: 0.9, pooling: 0.7, opacity: 0.9, seed: "spur" });
    h.rub(s, road, "#f3ead2", { seed: "worn", angle: 0.05, press: 0.5, film: 0.2, within: back, width: 12 });
  }) });
  wear(whale, "city-", { size: [2 * L, 26], where: (x, z) => on(x, z) && Math.abs(z - street(x)) > 1.6 && !(z > 0 && Math.abs(x - 12.5) < 2.2), busy: (x) => Math.sin(x * 0.4) > 0, pools: [["#8ea3b6", "#a4b6c0"], ["#7489a3", "#8ea0b2"], ["#a7b2a8", "#b9c0ae"]], drags: ["#b8c5ca", "#7086a0", "#c9c2ac"], chalks: ["#dde4e0", "#5e7596", "#f0e8d4"], counts: [90, 110, 60], turn: 0.25 });
  // Cobbles only where feet have gone, pressed into the road in clumps.
  whale.marks(many("cobble", { w: 300, h: 200 }, [["#b9a988", "#a2937a"], ["#cfc1a2", "#ae9f86"]], (s, c, i, q) => { for (let n = 0; n < 9; n++) s.wash(pool(q, q.range(30, 270), q.range(28, 172), q.range(17, 27), q.range(12, 18)), { color: c, opacity: 0.8, pooling: 0.7, seed: "c" + n }); }), Array.from({ length: 70 }, () => { const x = r.range(-25, 25); return { x, z: street(x) + r.range(-1.5, 1.5), w: r.range(1.3, 2), angle: r.range(-0.4, 0.4) }; }));

  // The whale itself hangs below: two flanks from one painting, two flukes, two fins.
  const flank = space.paint("flank", { w: 2400, h: 760 }, (s) => {
    h.ground(s, rect(-20, -20, 2440, 800), SKIN, { seed: "flank", angle: 0.04, busy: 0.55, chalk: 0.5 });
    const throat = blob([[2420, 330], [2180, 330], [1900, 390], [1560, 470], [1180, 560], [700, 640], [300, 700], [300, 800, 1], [2420, 800, 1]]);
    s.wash(throat, { color: PALE, opacity: 1, rough: 0.8, pooling: 0.5, seed: "throat" });
    h.rub(s, blob([[2380, 420], [1900, 470], [1400, 600], [1300, 760], [2380, 760]]), "#f7f3e4", { seed: "belly", angle: 0.05, press: 0.6, film: 0.3, width: 16 });
    h.rub(s, blob([[100, 40], [900, 20], [1500, 50], [1400, 170], [700, 200], [150, 150]]), "#7088a4", { seed: "shade", angle: 0.03, press: 0.5, film: 0.3, width: 16 });
    s.stroke([0, 1, 2, 3, 4, 5].map((i) => curve([[2370 - i * 14, 440 + i * 46], [2050 - i * 24, 470 + i * 46], [1680 - i * 60, 560 + i * 36], [1380 - i * 90, 660 + i * 22]])), { color: "#5f7896", width: 6, tooth: 0.7, seed: "pleats" });
    s.contour(curve([[2420, 330], [2280, 300], [2130, 330], [2000, 396], [1920, 384], [1890, 340]]), { color: LINE, width: 11, seed: "mouth" });
    // An old eye: small, dark, half shut, in a fold of worn skin.
    h.rub(s, ellipse(1866, 272, 104, 66), "#66788f", { seed: "socket", angle: 0.15, press: 0.45, film: 0.4 });
    s.wash(blob([[1822, 274], [1846, 262], [1878, 258], [1910, 266], [1926, 280], [1896, 296], [1858, 296]]), { color: ["#d9d2bd", "#b9b8ae"], opacity: 1, seed: "white" });
    s.wash(blob([[1848, 262], [1876, 257], [1902, 264], [1903, 284], [1884, 297], [1860, 294], [1847, 280]]), { color: ["#1f2a44", "#2b3a52"], opacity: 1, seed: "eye" });
    s.dabs([[1890, 268]], { color: "#f3ecda", size: 7, seed: "glint" });
    s.wash(blob([[1812, 272], [1836, 244], [1880, 232], [1922, 246], [1938, 276], [1908, 262], [1872, 256], [1838, 262]]), { color: ["#8496a9", "#a0adb8"], opacity: 1, seed: "lid" });
    s.stroke(curve([[1808, 278], [1838, 262], [1874, 256], [1910, 262], [1944, 282]]), { color: LINE, width: 11, tooth: 0.4, taper: 0.6, seed: "lash" });
    s.stroke([curve([[1806, 252], [1846, 226], [1896, 222], [1940, 244]]), curve([[1826, 300], [1866, 312], [1914, 302]]), curve([[1812, 316], [1862, 332], [1922, 320]]), curve([[1948, 292], [1974, 304], [1994, 328]]), curve([[1796, 288], [1774, 304], [1764, 326]])], { color: "#4a5d7c", width: 6, tooth: 0.65, taper: 0.7, seed: "folds" });
    s.dabs([[2210, 210], [2236, 226], [2226, 196], [1240, 330], [1262, 346], [820, 410], [842, 402], [858, 420]], { color: "#efe8d2", size: 22, seed: "barnacles" });
  });
  for (const side of [1, -1]) whale.sheet(flank, { cells: [64, 14], haze: 0.3, shape: (u, v) => { const x = (u * 2 - 1) * (L - 0.2), a = v * Math.PI * 0.5, w = wide(x); return [x + 0.6 * v * v * u, height(x, w) + 0.1 - Math.sin(a) * deep(x), side * w * Math.max(0, Math.cos(a) ** 0.8 + 0.2 * Math.sin(2 * a))]; } });
  whale.sheet(space.paint("snout", { w: 700, h: 600 }, (s) => { h.ground(s, rect(-20, -20, 740, 640), SKIN, { seed: "snout", angle: 0.1, busy: 0.3, chalk: 0.4 }); s.wash(blob([[-20, 262, 1], [350, 252], [720, 262, 1], [720, 620, 1], [-20, 620, 1]]), { color: PALE, opacity: 1, rough: 0.8, seed: "chin" }); s.contour(curve([[-10, 262], [350, 250], [710, 262]]), { color: LINE, width: 9, seed: "lip" }); }), { cells: [8, 10], haze: 0.3, shape: (u, v) => { const x = L - 0.2, a = v * Math.PI * 0.5, w = wide(x), y = height(x, w) + 0.1 - Math.sin(a) * deep(x); return [x + 0.3, y, (u * 2 - 1) * w * (Math.cos(a) ** 0.8 + 0.2 * Math.sin(2 * a))]; } });
  const tailPaint = space.paint("fluke", { w: 900, h: 460 }, (s) => {
    const f = blob([[20, 230], [150, 200], [300, 120], [480, 50], [700, 14], [884, 40], [800, 110], [742, 200], [720, 236], [748, 280], [800, 350], [880, 424], [690, 446], [470, 410], [300, 340], [150, 262]]);
    s.wash(f, { color: SKIN, opacity: 1, pooling: 0.6, seed: "fluke" }).scumble(f, { color: ["#c1ccd0", ...SKIN], dry: 0.9, count: 9, angle: 0.2, seed: "brush" });
    h.rub(s, blob([[420, 90], [700, 40], [660, 170], [360, 210]]), "#e6e8df", { seed: "chalk", angle: -0.4, press: 0.6 });
    s.contour(f, { color: LINE, width: 7, breaks: 0.2, vary: 1.4, seed: "edge" });
  });
  const tail = whale.sheet(tailPaint, { hinge: [-L + 1.5, -1.9, 0], cells: [10, 8], haze: 0.4, shape: (u, v) => [-L + 1.8 - u * 11, -1.9 + 1.1 * Math.sin(u * 2.2) + Math.abs(v - 0.5) * 0.9 * u, (v - 0.5) * 17] });
  const finPaint = space.paint("fin", { w: 700, h: 340 }, (s) => {
    const f = blob([[14, 60], [160, 20], [380, 60], [600, 190], [688, 318], [560, 300], [360, 236], [170, 206], [30, 170]]);
    s.wash(f, { color: ["#7f95aa", "#93a6b6"], opacity: 1, seed: "fin" }); h.rub(s, blob([[120, 40], [420, 100], [560, 220], [340, 180], [120, 120]]), "#d7dfdd", { seed: "chalk", angle: 0.4, press: 0.6 }); s.contour(f, { color: LINE, width: 7, breaks: 0.2, vary: 1.4, seed: "edge" });
  });
  const fins = [1, -1].map((side) => whale.sheet(finPaint, { hinge: [12, -6.4, side * 10.8], cells: [8, 4], haze: 0.35, shape: (u, v) => [13 - u * 7.5 - v * 3.6, -6 - u * u * 2.4, side * (10.6 + u * 8.6)] }));

  // Houses lean over the street from both sides. No two neighbours share a wall.
  const kinds = [["#b8573d", "#cb7352", "#a44a38"], ["#d59a48", "#e3b468", "#c48440"], ["#e2d0ab", "#efe2c4", "#cfba94"], ["#c17d72", "#d69a8a", "#ab6a64"], ["#8a8f5a", "#a3a670", "#747c4e"]].map((c, i) => ["#5b3b3a", "#6a3c32", "#7b4a3a", "#583545", "#3f4a3c"][i] && [false, true].map((lit) => walls("wall" + i + lit, c, ["#5b3b3a", "#6a3c32", "#7b4a3a", "#583545", "#3f4a3c"][i], "wall" + i, lit)));
  const roofs = [["#4c587c", "#5e6b8e", "#3f4a6c"], ["#8f4334", "#a7563f", "#7b3a32"], ["#6d5a52", "#847063", "#5a4a48"]].map((c, i) => tiles("roof" + i, c, ["#a9b4cc", "#d99a78", "#c2ad96"][i]));
  const homes = [], cornerPaint = [["#7d3529", "#a44a38", "#d98a66"], ["#a3692c", "#c48440", "#f0cb8a"], ["#a08a66", "#cfba94", "#fbf1d8"], ["#87504c", "#ab6a64", "#e6b3a4"], ["#565e38", "#747c4e", "#bcbf8c"]].map((c, i) => k.edge("corner" + i, c)), eavePaint = [["#2c3858", "#3f4a6c", "#8e9bbd"], ["#5a231f", "#7b3a32", "#cf8162"], ["#3f3233", "#5a4a48", "#a8917f"]].map((c, i) => k.edge("eave" + i, c));
  for (const [i, x] of [-23.5, -19.2, -14.6, -10.4, -5.6, -1, 3.6, 8].entries()) for (const side of [-1, 1]) {
    if (side > 0 && (i === 3 || i === 7) || i === 0 && side > 0) continue;
    const n = homes.length, z = street(x) + side * r.range(4.3, 4.8), kind = (i * 2 + (side > 0 ? 1 : 0)) % 5;
    homes.push({ x, z, kind, side, ...house(whale, { x: x + r.range(-0.4, 0.4), z, w: r.range(3, 3.9), d: r.range(2.8, 3.3), tall: r.range(3.2, 5.6), rise: r.range(1.4, 2.4), turn: (side < 0 ? 0 : Math.PI) + r.range(-0.16, 0.16), lean: [r.range(-0.5, 0.5), 0.55], wall: kinds[kind][0], roof: roofs[(n * 2 + i) % 3], strokes: { corner: cornerPaint[kind], eave: eavePaint[(n * 2 + i) % 3] } }) });
  }

  k.near(whale, "road-stroke", ["#bfae8c", "#f6ecd2", "#a8977a", "#e9dcbc", "#7f93a8", "#dfe6e4"], Array.from({ length: 300 }, () => { const x = r.range(-27, 24); return { x, z: street(x) + r.range(-2.6, 2.6), w: r.range(0.6, 1.5) }; }));
  // Mist comes down the street in layers. It thins where somebody walks.
  const street0 = k.banks("street-mist", [["#d3dbe8", "#b7c4da"], ["#e4e2e2", "#c6cede"]], "#eef0f0");
  for (let i = 0; i < 13; i++) { const x = -25 + i * 3.9; whale.mist(street0[i % 2], { x, z: street(x) + (i % 3 - 1) * 1.7, w: r.range(5.5, 8.5), lift: -0.5, drift: [i % 2 ? 0.3 : -0.22, 0.04], range: 7, opacity: 0.62 }); }
  // Damp at the foot of every wall, dragged out over the road, so that houses grow out of the ground.
  whale.marks(many("foot", { w: 420, h: 200 }, ["#3f5270", "#5e6a72", "#7c7060"], (s, c, i, q) => { s.wash(limb([[30, 104], [200, 92 + q.range(-14, 14)], [390, 108]], [40, 104, 34]), { color: c, dry: 0.75, rough: 1, opacity: 0.8, seed: "drag" }); h.rub(s, blob([[60, 110], [200, 60], [360, 100], [220, 150]]), c, { seed: "rub", press: 0.5, film: 0.2 }); }), homes.flatMap((q) => Array.from({ length: 7 }, (_, i) => ({ x: q.x + r.range(-2, 2), z: q.z - q.side * r.range(1.35, 1.95), w: r.range(1.3, 2.4), angle: r.range(-0.35, 0.35) }))));
  const loop = (rad, y, n = 13) => Array.from({ length: n }, (_, i) => ring(rad, y, i / (n - 1)));

  // The bell tower, the tallest thing on the whale.
  const [tx, tz] = TOWER, ty = whale.land.at(tx, tz) - 0.8, ring = (rad, y, u) => [tx + Math.sin(u * Math.PI * 2) * rad + (y - ty) ** 2 * 0.006, y, tz - Math.cos(u * Math.PI * 2) * rad];
  whale.sheet(space.paint("tower", { w: 1200, h: 900 }, (s) => {
    h.ground(s, rect(-20, -20, 1240, 940), ["#e4d5b4", "#d3bf98", "#efe5cb"], { seed: "tower", angle: 1.5, busy: 0.65, chalk: 0.6 });
    h.rub(s, rect(0, 640, 1200, 260), "#a98a6c", { seed: "damp", angle: 1.4, press: 0.45, film: 0.35 });
    for (let i = 0; i < 4; i++) { const x = 150 + i * 300, d = blob([[x - 56, 900, 1], [x - 54, 730], [x, 670], [x + 54, 730], [x + 56, 900, 1]]), w = blob([[x - 32, 420], [x - 28, 320], [x, 290], [x + 30, 322], [x + 32, 420]]); if (i % 2) s.wash(d, { color: ["#7b4a3a", "#5b3b3a"], opacity: 1, seed: "door" + i }); h.rub(s, ellipse(x, 360, 60, 90), "#f6c765", { seed: "g" + i, press: 0.4, film: 0.45 }); s.wash(w, { color: ["#ffd978", "#f7b84a"], opacity: 1, seed: "w" + i }); }
    s.stroke([curve([[-10, 200], [600, 212], [1210, 196]]), curve([[-10, 250], [600, 258], [1210, 246]])], { color: "#7b4a3a", width: 9, tooth: 0.6, seed: "band" });
  }), { shape: (u, v) => ring(1.55 + 0.5 * v * v, ty + (1 - v) * 7.4, u), cells: [28, 6] });
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2, b = a + 0.28, at = (q, y) => [tx + Math.sin(q) * 1.4 + (y - ty) ** 2 * 0.006, y, tz + Math.cos(q) * 1.4]; whale.panel(kinds[2][0], { corners: [at(a, ty + 9.4), at(b, ty + 9.4), at(b, ty + 7.2), at(a, ty + 7.2)] }); }
  whale.sheet(tiles("tower-roof", ["#b0523a", "#c66a4b", "#963f34"], "#eab08c", true), { shape: (u, v) => { const y = ty + 13 - v * 3.8; return ring(0.05 + 2.3 * v ** 1.3, y, u); }, cells: [28, 6] });
  const bell = whale.card(space.paint("bell", { w: 240, h: 260 }, (s) => { const b = blob([[120, 20], [160, 44], [176, 120], [214, 196], [120, 216], [28, 196], [64, 120], [80, 44]]); h.thing(s, b, ["#d79b3c", "#efbf5e", "#b97a30"], { seed: "bell", light: "#ffe7a6" }); s.wash(ellipse(120, 226, 20, 18), { color: "#8a5426", opacity: 1, seed: "clapper" }); }), { x: tx + 0.45, z: tz, y: ty + 9.3, w: 1.5, anchor: [0.5, 1] });
  for (const [rad, y, paint, w] of [[1.58, ty + 7.35, cornerPaint[2], 0.4], [2.36, ty + 9.25, eavePaint[1], 0.44]]) whale.ribbon(paint, { points: loop(rad, y), width: w, repeat: Math.PI * rad });
  whale.block(tx, tz, 2.1);

  // Lamps: a post, a globe that is dark or lit, and closed flowers on the chimneys above.
  const post = space.paint("post", { w: 120, h: 460 }, (s) => { s.stroke(curve([[64, 456], [58, 300], [60, 130]]), { color: "#4a3a48", width: 17, tooth: 0.35, seed: "post" }); s.stroke([curve([[34, 454], [92, 450]]), curve([[42, 134], [80, 131]])], { color: "#4a3a48", width: 13, tooth: 0.4, seed: "foot" }); });
  const globe = [0, 1].map((lit) => space.paint("globe" + lit, { w: 260, h: 260 }, (s) => {
    if (lit) { s.wash(ellipse(130, 130, 80, 80), { color: "#ffdc84", soft: 40, opacity: 0.5, patches: 0, seed: "air" }); h.rub(s, ellipse(130, 126, 92, 84), "#ffe6a0", { seed: "rays", press: 0.32, film: 0, width: 11 }); }
    s.wash(blob([[84, 98], [130, 84], [176, 98], [158, 176], [130, 184], [102, 176]]), { color: lit ? ["#fff0ba", "#ffcf62"] : ["#8d93a6", "#747d97"], opacity: 1, seed: "glass" });
    s.stroke([curve([[74, 100], [130, 58], [186, 100]]), curve([[78, 101], [184, 99]]), curve([[98, 180], [162, 181]]), curve([[130, 60], [130, 44]])], { color: "#4a3a48", width: 10, tooth: 0.35, seed: "rim" });
  }));
  const bud = [0, 1].map((open) => space.paint("chimney-flower" + open, { w: 260, h: 340 }, (s) => {
    s.wash(blob([[86, 338, 1], [92, 262], [168, 258], [176, 338, 1]]), { color: ["#8f4334", "#a7563f"], opacity: 1, seed: "chimney" });
    s.stroke([curve([[118, 262], [112, 200], [96, 150]]), curve([[136, 262], [140, 190], [146, 112]]), curve([[150, 262], [170, 214], [190, 176]])], { color: "#4f6a4a", width: 8, tooth: 0.5, seed: "stems" });
    [[94, 144, 0.8], [148, 104, 1], [194, 170, 0.7]].forEach(([x, y, z], n) => { const c = [["#f0a18a", "#f9c8ae"], ["#fbe6bd", "#f6cc7e"], ["#ef8f77", "#f7b79b"]][n];
      if (open) { for (let p = 0; p < 6; p++) { const a = p * 1.05 + n; s.wash(limb([[x, y], [x + Math.cos(a) * 25 * z, y + Math.sin(a) * 23 * z], [x + Math.cos(a) * 44 * z, y + Math.sin(a) * 40 * z]], [10, 32 * z, 9]), { color: c, opacity: 1, seed: "p" + n + p }); } s.dabs([[x, y]], { color: "#c25436", size: 22 * z, seed: "eye" + n }); }
      else s.wash(blob([[x - 11, y + 14], [x - 9, y - 12], [x, y - 28], [x + 10, y - 11], [x + 12, y + 14]]), { color: ["#7d8a5c", "#a8947a"], opacity: 1, seed: "b" + n }); });
  }));
  const lamps = [-21, -14, -7.8, -1.2, 5.6, 12.6, PIER[0] - 1.5].map((x, i) => {
    const z = i === 6 ? PIER[1] - 0.5 : street(x) + (i % 2 && i < 5 ? 1.95 : -1.95), y = whale.land.at(x, z), near = i === 6 ? [] : homes.filter((q) => Math.abs(q.x - x) < 3.7);
    whale.card(post, { x, z, w: 0.62, solid: 0.2 });
    const flowers = near.slice(0, 3).map((q, n) => { const [fx, fy, fz] = q.top(q.side * (n % 2 ? 0.8 : -0.7), 0.35, -0.5); return whale.card(bud[0], { x: fx, y: fy, z: fz, w: 1.3 }); });
    return { x, z, y: y + 2.1, on: false, glow: 0, globe: whale.card(globe[0], { x, z, y: y + 1.72, w: 0.95, anchor: [0.5, 0.28], haze: 0.5 }), light: whale.lamp({ x, z, y: 2, radius: 7.5, color: "#fff0c9", amount: 0 }), homes: near, flowers };
  });
  const lit = (lamp, yes) => { lamp.on = yes; lamp.globe.paint = globe[yes ? 1 : 0]; for (const q of lamp.homes) q.box.paint = kinds[q.kind][yes ? 1 : 0]; for (const f of lamp.flowers) f.paint = bud[yes ? 1 : 0]; };
  return { whale, tail, fins, bell, lamps, lit, homes, start: { x: -12, z: street(-12) } };
}
