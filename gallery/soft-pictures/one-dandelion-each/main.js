import { along, blob, brush, chalk, coat, createStage, curve, ellipse, hand, limb, line, makeRng, melt, page, place0, shut, veil } from "./soft.js";
const W = 1200, H = 1500, s = await createStage({ width: W, height: H, seed: "one dandelion each", paper: "#fbefdc" }), h = hand(s), bare = h.bare({ amount: 1, seed: "meadow corner" });
// the last of the sun, low in the grass
place0(s, page(W, H), ["#c5d6d6", "#d5dfd3", "#b4cbd0", "#e6e4c8", "#cbd8cc"], { seed: "honey", angle: -0.55, n: 100, wid: [50, 130], without: bare });
melt(s, [[900, 860, 400, 340, ["#f9e2a0", "#fdeebc"], 0.95], [160, 200, 460, 330, ["#9dbcc8", "#abc6cd"], 0.65], [1050, 140, 360, 240, ["#a9c4cc", "#b9cfd0"], 0.5], [120, 900, 320, 260, ["#f0dca6", "#f3e4b8"], 0.75]], { soft: 90, seed: "sun low" });
const ground = blob([[-40, 1230, 1], [260, 1210], [620, 1226], [940, 1204], [1240, 1230, 1], [1240, 1540, 1], [-40, 1540, 1]]);
s.wash(ground, { color: ["#c4b173", "#d6c285", "#b09f6a"], patches: 0.5, mottle: 0.4, family: 0.05, wobble: 9, rough: 0.7, seed: "path", without: bare }); veil(s, ground, ["#e6d596", "#a4965f", "#f0e2ae", "#c2b276", "#b7a868"], { seed: "path strokes", n: 90, len: [90, 280], wid: [14, 44], angle: 0.01, jitter: 0.12, opacity: 0.75, without: bare });
const r = makeRng("meadow"), far = Array.from({ length: 74 }, () => { const x = r.range(-30, 1230), l = r.range(110, 330), a = r.range(-0.2, 0.3); return curve([[x, 1250], [x + a * l * 0.3, 1250 - l * 0.55], [x + a * l, 1250 - l]]); });
s.stroke(far.slice(0, 40), { color: ["#c9b87c", "#b3a670"], width: 11, tooth: 0.35, taper: 0.8, pressure: 0.5, seed: "far grass" }); s.stroke(far.slice(40), { color: ["#ecdc9e", "#f8ecbc"], width: 9, tooth: 0.4, taper: 0.8, pressure: 0.6, seed: "lit grass" });
// a seed: stalk, and a tuft like a small umbrella
const seeds = (s) => (x, y, a, k, col, id, w = 4) => { const q = Math.cos(a), m = Math.sin(a), P = (u, v) => [x + (u * q - v * m) * k, y + (u * m + v * q) * k]; s.stroke([curve([P(0, 0), P(2, -34), P(0, -70)]), ...[-50, -36, -20, -4, 12, 28, 44, 54].map((u, i) => curve([P(0, -68), P(u * 0.55, -92 - (i % 2) * 4), P(u, -104 + Math.abs(u) * 0.32)]))], { color: col, width: w, tooth: 0.3, taper: 0.4, pressure: 0.95, wobble: 0.8, seed: id }); s.wash(ellipse(...P(0, 6), 5 * k, 12 * k, a), { color: "#8c6452", patches: 0, seed: id + "pip" }); };
function inPoly(p, x, y) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; }
// painted smaller, from further off
((s) => {
// one hedgehog, any size
const ln = "#6b4640"; let N = 0;
function hog(x, y, k, awake) {
  const id = "hog" + N++, P = (u, v) => [x + u * k, y + v * k], B = (l) => blob(l.map(([u, v, c]) => (c ? [...P(u, v), c] : P(u, v)))), C = (l) => curve(l.map(([u, v]) => P(u, v))), w = k < 0.6 ? 0.62 : 1;
  h.rub(s, ellipse(...P(-20, 4), 290 * k, 30 * k), "#7c5c58", { seed: id + "under", angle: 0, press: 0.6, film: 0.55, width: 13 * w });
  [[-90, 0], [60, 4]].forEach(([u, v], i) => { const f = B([[u - 50, v - 34], [u + 20, v - 44], [u + 74, v - 16], [u + 78, v + 6], [u - 46, v + 8]]); s.wash(f, { color: ["#c79a82", "#b5877a"], patches: 0.2, pooling: 0.6, seed: id + "foot" + i }); line(s, f, ln, { seed: id + "foot line" + i, breaks: 0.35, width: 4.4 * w }); });
  const front = B([[-40, -590], [60, -560], [130, -500], [196, -450], [232, -428], [226, -402], [170, -384], [104, -356], [128, -260], [130, -130], [84, -30], [-40, -8], [-140, -60], [-120, -340]]), ff = along([P(230, -416), P(60, -480), P(-60, -540)], [P(60, -360), P(70, -40)], [P(-60, -360), P(-70, -40)]);
  coat(s, h, front, { base: ["#ecd2b4", "#e0c09f", "#f5e1c8"], hair: ["#fbecd6", "#d8b491", "#f0d9bd", "#fff6e6"], flow: ff, n: Math.round(150 * Math.max(0.5, k)), len: [34 * k, 80 * k], wid: [8 * k, 17 * k], shade: B([[-80, -330], [20, -350], [110, -340], [40, -290], [20, -20], [-100, -20]]), dark: "#c08f79", soft: 26 * k, seed: id + "front", edge: { len: [12 * k, 26 * k], wid: [3, 6 * w], step: 7, lean: 0.7 } }); line(s, front, ln, { seed: id + "front line", breaks: 0.5, width: 4.6 * w });
  const back = B([[56, -576], [-20, -640], [-130, -620], [-226, -540], [-286, -410], [-300, -250], [-266, -110], [-180, -20], [-80, -10], [-60, -110], [-70, -250], [-48, -370], [6, -450], [50, -510]]);
  s.wash(back, { color: ["#93705f", "#a58069", "#805f57"], patches: 0.3, pooling: 0.5, mottle: 0.5, seed: id + "back" });
  const sp = [[], [], [], [], []], rr = makeRng(id + "spines"), nS = Math.round(620 * Math.max(0.45, k)); const bx = P(-300, 0)[0], by = P(0, -640)[1];
  const cand = []; let guard = 0; while (cand.length < nS && guard++ < 40000) { const px = bx + rr() * 370 * k, py = by + rr() * 640 * k; if (inPoly(back.pts, px, py)) cand.push([px, py]); }
  cand.sort((a, b) => Math.hypot(b[0] - P(20, 0)[0], b[1] - P(0, -330)[1]) - Math.hypot(a[0] - P(20, 0)[0], a[1] - P(0, -330)[1]));
  cand.forEach(([px, py], i) => { const a = Math.atan2(py - P(0, -330)[1], px - P(60, 0)[0]) + 0.1 * Math.sin(i), a2 = Math.atan2(Math.sin(a) + 0.15, Math.cos(a) - 0.25) + rr.range(-0.16, 0.16), l = rr.range(46, 86) * k, t = rr.range(7, 12) * k; sp[i % 5].push(limb([[px, py], [px + Math.cos(a2) * l * 0.5, py + Math.sin(a2) * l * 0.5], [px + Math.cos(a2) * l, py + Math.sin(a2) * l]], [t, t * 0.85, 1.2], { cap: 0 })); });
  sp.forEach((g, i) => s.wash(g, { color: ["#74534e", "#c9a384", "#8f6c5d", "#ecd0a8", "#a9826c"][i], patches: 0, family: 0, pooling: 0, rough: 0.3, wobble: 0.8, opacity: 0.92, seed: id + "spine" + i }));
  const ear = ellipse(...P(-4, -508), 38 * k, 42 * k, 0.2); s.wash(ear, { color: ["#d9b096", "#c99c86"], patches: 0, pooling: 0.6, seed: id + "ear" }); s.wash(ellipse(...P(0, -502), 22 * k, 25 * k, 0.2), { color: ["#eaa99c"], soft: 4, patches: 0, seed: id + "ear in" }); line(s, ear, ln, { seed: id + "ear line", breaks: 0.35, width: 4.2 * w });
  s.wash(B([[214, -440], [236, -440], [246, -422], [234, -406], [214, -412]]), { color: "#4a2f36", patches: 0, seed: id + "nose" }); if (awake) { s.wash(ellipse(...P(108, -470), 13 * k + 1, 14 * k + 1), { color: "#3f2a2e", patches: 0, seed: id + "eye" }); s.dabs([P(112, -476)], { color: "#fff3e0", size: 6 * k + 1, tooth: 0, squash: 0.9, seed: id + "eye light" }); s.stroke(C([[88, -482], [104, -492], [124, -486]]), { color: ln, width: 4.5 * w, tooth: 0.3, seed: id + "lid" }); }
  s.stroke(C([[206, -398], [170, -396], [142, -410]]), { color: ln, width: 4.5 * w, tooth: 0.25, seed: id + "mouth" }); h.rub(s, ellipse(...P(104, -424), 28 * k, 18 * k), "#ef9d8a", { seed: id + "cheek", press: 0.5, film: 0.5, width: 8 * w, within: front });
  return { P, arm: (to) => { const p = [P(20, -290), P(96, -236), to], q = limb(p, [78 * k, 60 * k, 52 * k]); coat(s, h, q, { base: ["#ecd2b4", "#dfbf9e"], hair: ["#fbecd6", "#d2ac8a", "#f3dfc6"], flow: along(p), n: 30, len: [24 * k, 54 * k], wid: [7 * k, 13 * k], seed: id + "arm", edge: { len: [8 * k, 18 * k], wid: [2, 5 * w], step: 7 } }); line(s, q, ln, { seed: id + "arm line", breaks: 0.4, width: 4.4 * w, without: ellipse(...P(16, -296), 50 * k, 44 * k) }); } };
}
const seed = seeds(s);
// the clock itself, behind the carrier's hand
const cx = 792, cy = 420, R = 268, stem = [[770, 1130], [756, 900], [770, 660], [cx, cy]];
s.wash(ellipse(cx, cy, R * 1.12, R * 1.08), { color: ["#fff6de", "#fdeccb"], soft: 46, opacity: 0.75, patches: 0, mottle: 0.2, family: 0, seed: "halo" });
s.wash(ellipse(cx, cy, R * 0.92, R * 0.9), { color: ["#efe2c4", "#fbf1d8", "#e2d6bc"], soft: 14, opacity: 0.55, patches: 0.4, mottle: 0.5, family: 0, seed: "globe" });
s.stroke(curve(stem), { color: "#8f9a6c", width: 21, tooth: 0.15, taper: 0.05, pressure: 1, wobble: 2, seed: "stem" }); chalk(s, curve(stem.map(([x, y]) => [x - 5, y])), "#dfe2b0", { seed: "stem light", width: 6 });
const rays = [], tufts = [], rq = makeRng("clock"); for (let i = 0; i < 150; i++) { const a = i * 2.39996, d = R * (0.42 + 0.58 * Math.sqrt((i + 1) / 150)); if (d > R * 0.7 && a % (Math.PI * 2) > 5.75 && rq() < 0.75) continue; const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.97; rays.push(curve([[cx + Math.cos(a) * 26, cy + Math.sin(a) * 26], [x, y]])); for (let j = -3; j <= 3; j++) { const b = a + j * 0.42, l = rq.range(24, 40); tufts.push(curve([[x, y], [x + Math.cos(b) * l * 0.6, y + Math.sin(b) * l * 0.6], [x + Math.cos(b) * l, y + Math.sin(b) * l]])); } }
s.stroke(rays, { color: "#c79c86", width: 3, tooth: 0.35, taper: 0.3, pressure: 0.7, seed: "rays" }); s.stroke(tufts, { color: ["#fffdf4", "#fff3dc"], width: 4.5, tooth: 0.4, taper: 0.5, pressure: 0.95, seed: "tufts" });
s.wash(ellipse(cx, cy, 30, 29), { color: ["#a98262", "#bd9670"], patches: 0.3, pooling: 0.6, rough: 0.6, seed: "heart" }); h.touches(s, curve([[cx - 18, cy - 10], [cx, cy - 18], [cx + 18, cy - 8]]), 6, ["#e3c08c", "#8c6452"], { size: [6, 11], spread: 12, chalk: false, seed: "pips" });
const big = hog(560, 1290, 1.0, true); big.arm([756, 1010]); s.stroke([curve([[742, 994], [764, 992], [776, 1000]]), curve([[742, 1010], [766, 1010], [778, 1016]]), curve([[744, 1026], [764, 1028], [774, 1032]])], { color: ln, width: 4.5, tooth: 0.3, seed: "grip" });
// and the one behind, with one seed
const bk = 0.44, bp = [52, 1318], hand2 = [bp[0] + 180 * bk, bp[1] - 290 * bk]; seed(hand2[0] + 2, hand2[1] + 14, 0.06, 2.5, "#fffdf2", "own umbrella", 8);
const small = hog(...bp, bk, true); small.arm(hand2);
})(s.view({ x: 190, y: 372, scale: 0.68, seed: "far hogs" }));
// everything that has let go
const seed = seeds(s);
[[1010, 250, 0.5, 0.95], [1100, 480, 0.8, 1.1], [1120, 160, 0.9, 0.7], [1040, 720, 0.35, 0.9], [1130, 900, 0.6, 0.75], [470, 260, -0.3, 0.8], [300, 420, 0.2, 1.05], [140, 250, 0.5, 0.75], [120, 640, -0.2, 0.9], [420, 90, 0.6, 0.65], [960, 1080, 0.25, 0.8], [80, 960, 0.4, 0.6]].forEach(([x, y, a, k], i) => seed(x, y, a, k, ["#fffaf0", "#fff1da"][i % 2], "loose" + i, 3.6));
s.dabs(Array.from({ length: 34 }, () => [r.range(20, 1180), r.range(40, 1240)]).filter(([x, y]) => y < 520), { color: ["#fff6e0", "#fde9c0"], size: [5, 11], squash: 0.85, tooth: 0.4, seed: "motes" });
const near = Array.from({ length: 34 }, () => { const x = r.range(-20, 1220), l = r.range(60, 190), a = r.range(-0.4, 0.5); return curve([[x, 1520], [x + a * l * 0.3, 1510 - l * 0.6], [x + a * l, 1510 - l]]); }); s.stroke(near, { color: ["#8d8460", "#b5a676", "#e3cf98"], width: 11, tooth: 0.4, taper: 0.85, pressure: 0.85, seed: "near grass" });
h.sweep(s, curve([[640, 760], [900, 700], [1180, 760]]), ["#fffbe6", "#fde0a8"], { seed: "warm air", count: 4, spread: 130, press: 0.35, keep: ellipse(620, 850, 200, 120) });
s.render();
