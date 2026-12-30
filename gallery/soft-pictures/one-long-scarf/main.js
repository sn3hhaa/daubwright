import { along, blob, brush, chalk, coat, createStage, curve, ellipse, hand, limb, line, makeRng, melt, page, place0, shut } from "./soft.js";
const W = 1200, H = 1500, s = await createStage({ width: W, height: H, seed: "one long scarf", paper: "#f4f4ee" }), h = hand(s), bare = h.bare({ amount: 1, seed: "sky corner" });
// a white-blue afternoon with no edges in it
place0(s, page(W, H), ["#dbe7ea", "#e8eeea", "#cbdde4", "#f3ece4", "#d3e0e6"], { seed: "snow sky", angle: 0.5, n: 90, wid: [50, 130], without: bare });
melt(s, [[260, 300, 460, 340, ["#f8ece0", "#fbf3e6"], 0.85], [1020, 260, 340, 320, ["#bcd3de", "#c9dbe3"], 0.6], [700, 1300, 700, 260, ["#c3d6de", "#d3e0e3"], 0.7], [160, 1180, 320, 220, ["#f3e2dc", "#f7eadf"], 0.7]], { soft: 90, seed: "hush" });
[[930, -40, 900, 660], [1090, 60, 1010, 560], [160, 1540, 260, 1130], [70, 1540, 40, 1180]].forEach(([a, b, c, d], i) => s.stroke([curve([[a, b], [(a + c) / 2 + 20, (b + d) / 2], [c, d]]), curve([[(a + c) / 2 + 16, (b + d) / 2], [(a + c) / 2 + 70, (b + d) / 2 + (d > b ? 90 : -90)], [(a + c) / 2 + 150, (b + d) / 2 + (d > b ? 130 : -130)]])], { color: "#b5cad3", width: 12 - i * 2, tooth: 0.3, taper: 0.8, pressure: 0.5, seed: "far twig" + i }));
// painted smaller, from further off
((s) => {
// the branch
const bp = [[-300, 850], [-40, 910], [180, 940], [420, 962], [660, 964], [900, 940], [1090, 886], [1240, 800], [1480, 640]], branch = limb(bp, [80, 72, 66, 58, 54, 46, 36, 26, 14], { cap: 0 }), tw = [[[300, 970], [360, 1050], [470, 1100], [540, 1170]], [[930, 930], [1040, 970], [1130, 1030]]];
[...tw.map((p) => limb(p, [30, 22, 14, 5].slice(0, p.length))), branch].forEach((q, i) => { s.wash(q, { color: ["#a48d84", "#937b76", "#b59f92"], patches: 0.4, pooling: 0.6, mottle: 0.5, rough: 0.6, seed: "branch" + i }); brush(s, q, ["#c6b0a2", "#7f6a69", "#ae968a"], { seed: "bark" + i, n: i === 2 ? 70 : 12, len: [60, 170], wid: [6, 15], angle: along(i === 2 ? bp : tw[i]), jitter: 0.07, dry: 0.35, taper: true, opacity: 0.8 }); line(s, q, "#6b5557", { seed: "branch line" + i, breaks: 0.55 }); });
h.rub(s, blob([[-40, 876], [420, 924], [900, 908], [1240, 776], [1240, 806], [900, 934], [420, 952], [-40, 912]]), "#fdfcf8", { seed: "snow on it", angle: 0.03, press: 0.85, film: 0.8, width: 13 });
// five round birds, each its own colour, smallest last
const B = [
  { x: 150, y: 872, r: 158, c: ["#dfb9a6", "#d3a894", "#ebcab6"], hr: ["#f3dac8", "#c69a88", "#e6c0ab"], ln: "#7d5a50", b: "#fbeadc", look: 1, tilt: 0.05, e: "shut" },
  { x: 412, y: 906, r: 142, c: ["#a9c3bd", "#98b5b0", "#bdd2c9"], hr: ["#cfe0d6", "#86a6a3", "#b4ccc4"], ln: "#54706e", b: "#f4f1e2", look: 1, tilt: -0.05, e: "open" },
  { x: 656, y: 904, r: 150, c: ["#d9c79c", "#cbb78a", "#e6d7b2"], hr: ["#f0e4c2", "#bca67a", "#dfcda4"], ln: "#7d6a47", b: "#fbf4e2", look: -1, tilt: 0.04, e: "shut" },
  { x: 890, y: 898, r: 132, c: ["#b9b4cc", "#a9a3c0", "#cac5d8"], hr: ["#dcd8e4", "#9891b3", "#c2bdd3"], ln: "#625a7c", b: "#f5eff0", look: 1, tilt: 0.08, e: "open" },
  { x: 1072, y: 886, r: 104, c: ["#e6c3c6", "#dab2b8", "#f0d3d2"], hr: ["#f7e1dd", "#cfa3ac", "#eac8ca"], ln: "#835a66", b: "#fdf1ea", look: 1, tilt: -0.06, e: "shut" }];
B.forEach((k) => { k.y -= 100; });
B.forEach((k, i) => {
  const { x, y, r, look, tilt } = k, P = (u, v) => { const a = u * look * r, b = v * r, q = Math.cos(tilt), m = Math.sin(tilt); return [x + a * q - b * m, y + a * m + b * q]; }, S = (l) => blob(l.map(([u, v, c]) => (c ? [...P(u, v), c] : P(u, v)))), Cc = (l) => curve(l.map(([u, v]) => P(u, v)));
  s.wash(S([[-0.7, 0.45], [-1.02, 0.92], [-1.1, 1.42], [-0.86, 1.46], [-0.5, 0.86]]), { color: k.c, patches: 0.3, pooling: 0.6, seed: "tail" + i }); brush(s, S([[-0.7, 0.45], [-1.02, 0.92], [-1.1, 1.42], [-0.86, 1.46], [-0.5, 0.86]]), k.hr, { seed: "tail strokes" + i, n: 14, len: [r * 0.3, r * 0.6], wid: [6, 13], angle: Math.PI / 2 + 0.35 * look, taper: true, dry: 0.3 });
  const bod = S([[-0.06, -1.02], [-0.56, -0.86], [-0.92, -0.4], [-1.02, 0.14], [-0.84, 0.66], [-0.4, 0.96], [0.1, 1.0], [0.6, 0.86], [0.94, 0.42], [1.0, -0.12], [0.84, -0.6], [0.46, -0.94]]), f = (px, py) => Math.atan2(py - (y - r * 1.15), px - x);
  coat(s, h, bod, { base: k.c, hair: k.hr, flow: f, n: Math.round(r * 1.5), len: [r * 0.22, r * 0.5], wid: [r * 0.05, r * 0.11], shade: S([[-1.0, 0.2], [-0.5, 0.6], [0.2, 0.75], [0.9, 0.5], [0.6, 1.1], [-0.6, 1.1]]), dark: k.ln, shadeOp: 0.28, lit: S([[-0.5, -0.8], [0, -0.98], [0.4, -0.86], [0, -0.7]]), light: "#fffdf6", seed: "bird" + i, edge: { len: [10, 24], wid: [2.5, 6], step: 7, lean: 0.7 } });
  const bel = S([[0.3, -0.62], [0.72, -0.5], [0.92, -0.05], [0.84, 0.44], [0.4, 0.84], [-0.1, 0.8], [-0.2, 0.3], [0.02, -0.2]]); s.wash(bel, { color: [k.b], soft: r * 0.1, opacity: 0.85, patches: 0, mottle: 0.3, family: 0, within: bod, seed: "belly" + i }); brush(s, bel, [k.b, "#fffdf6", k.hr[2]], { seed: "belly hair" + i, n: 44, len: [r * 0.2, r * 0.4], wid: [r * 0.05, r * 0.1], angle: f, taper: true, dry: 0.35, opacity: 0.7, within: bod });
  const wing = S([[-0.5, -0.12], [-0.12, 0.0], [-0.04, 0.34], [-0.36, 0.66], [-0.98, 0.86, 1], [-0.94, 0.3]]); coat(s, h, wing, { base: [k.hr[1], k.c[1]], hair: k.hr, flow: (px, py) => Math.PI / 2 + 0.6 * look, n: 40, len: [r * 0.25, r * 0.5], wid: [r * 0.05, r * 0.1], seed: "wing" + i, edge: false }); line(s, wing, k.ln, { seed: "wing line" + i, breaks: 0.5, width: 3.8 });
  line(s, bod, k.ln, { seed: "bird line" + i, breaks: 0.6, width: 4.4 });
  s.wash(S([[0.66, -0.5], [0.92, -0.42, 1], [0.68, -0.33]]), { color: ["#d99a72", "#cc8a68"], patches: 0, seed: "beak" + i }); s.stroke(Cc([[0.68, -0.41], [0.9, -0.42]]), { color: k.ln, width: 2.5, tooth: 0.2, seed: "beak line" + i });
  const e = P(0.42, -0.54); if (k.e === "shut") shut(s, ...e, r * 0.24, "#4e3a42", { width: 6.5, tilt, seed: "eye" + i }); else { s.wash(ellipse(...e, r * 0.068, r * 0.075), { color: "#3d2f3a", patches: 0, seed: "eye" + i }); s.dabs([[e[0] + 3, e[1] - 4]], { color: "#fff8ee", size: 5, tooth: 0, squash: 0.9, seed: "eye light" + i }); }
  h.rub(s, ellipse(...P(0.36, -0.32), r * 0.14, r * 0.09), "#f0a79a", { seed: "blush" + i, press: 0.5, film: 0.45, width: 7, within: bod });
  s.stroke([-0.22, 0.2].flatMap((u) => [-0.08, 0, 0.08].map((d) => Cc([[u, 0.93], [u + d, 1.0], [u + d * 1.5, 1.12]]))), { color: "#a5786a", width: 7, tooth: 0.2, taper: 0.3, seed: "feet" + i });
});
// the scarf: once round everybody, and three times round the smallest
const red = ["#c9717b", "#bb626f", "#d5848a"], rs = ["#e09a9c", "#a9525f", "#d07b83", "#eab4ae"], rl = "#7f3b4a";
const knit = (p, w, i, stripes = true) => { const q = limb(p, w), f = along(p); s.wash(limb(p.map(([x, y]) => [x + 3, y + 13]), w), { color: "#6f5a6e", soft: 8, opacity: 0.35, patches: 0, family: 0, seed: "scarf shade" + i }); s.wash(q, { color: red, patches: 0.3, pooling: 0.7, mottle: 0.5, family: 0.03, wobble: 3, seed: "scarf" + i }); brush(s, q, rs, { seed: "knit" + i, n: 46, len: [36, 90], wid: [6, 13], angle: f, jitter: 0.1, dry: 0.35, taper: true, opacity: 0.75 });
  if (stripes) { const c = curve(p).pts, m = []; for (let j = 14; j < c.length - 8; j += Math.max(10, Math.floor(c.length / (p.length * 1.4)))) { const [x, y] = c[j], a = f(x, y) + Math.PI / 2; m.push(limb([[x - Math.cos(a) * 60, y - Math.sin(a) * 60], [x + Math.cos(a) * 60, y + Math.sin(a) * 60]], [13, 12], { cap: 0 })); } if (m.length) s.wash(m, { color: ["#f8e6d8", "#f2d8cc"], patches: 0, dry: 0.25, rough: 0.5, within: q, seed: "stripe" + i }); }
  line(s, q, rl, { seed: "scarf line" + i, breaks: 0.45, width: 4.2 }); };
const nk = (k, u, v) => [k.x + u * k.r, k.y + v * k.r];
knit([nk(B[0], 0.5, -0.02), nk(B[0], 0.62, 0.5), nk(B[0], 0.5, 1.0), nk(B[0], 0.64, 1.55), nk(B[0], 0.5, 1.95)], [46, 50, 50, 54, 58], "end");
s.stroke([-24, -12, 0, 12, 24].map((d, i) => curve([[229 + d, 1076], [227 + d * 1.1, 1100], [229 + d * 1.2, 1116 + (i % 2) * 8]])), { color: ["#bb626f", "#d5848a"], width: 7, tooth: 0.3, seed: "tassels" });
const way = []; B.slice(0, 4).forEach((k) => way.push(nk(k, -0.94, 0.02), nk(k, -0.42, 0.2), nk(k, 0.2, 0.25), nk(k, 0.74, 0.12))); way.push(nk(B[4], -0.7, 0.2)); knit(way, way.map((_, i) => (i % 4 === 0 ? 42 : 52)), "one", true);
const z = B[4]; [[0.84, 56], [0.46, 56], [0.08, 52]].forEach(([v, w], i) => knit([nk(z, -1.06, v - 0.16), nk(z, -0.4, v + 0.06), nk(z, 0.4, v + 0.06), nk(z, 1.06, v - 0.18)], [w * 0.8, w, w, w * 0.8], "bundle" + i));
B.slice(0, 4).forEach((k, i) => i % 2 || h.rub(s, blob([nk(k, -0.4, -0.95), nk(k, 0, -1.08), nk(k, 0.36, -0.98), nk(k, 0, -0.9)]), "#ffffff", { seed: "cap" + i, angle: 0, press: 0.85, film: 0.7, width: 9 }));
})(s.view({ x: 118, y: 210, scale: 0.82, seed: "row" }));
// snow coming down, some of it staying
const r = makeRng("flakes"), all = Array.from({ length: 120 }, () => [r.range(0, 1200), r.range(0, 1500)]).filter(([x, y]) => y < 540 || y > 1010);
s.dabs(all.slice(0, 62), { color: ["#ffffff", "#f6f4f0"], size: [8, 15], squash: 0.85, tooth: 0.5, seed: "far flakes" }); s.dabs(all.slice(62), { color: "#ffffff", size: [15, 28], squash: 0.85, tooth: 0.4, seed: "near flakes" });
h.sweep(s, curve([[80, 420], [420, 330], [900, 400]]), ["#ffffff", "#fdeee2"], { seed: "breath", count: 5, spread: 140, press: 0.4 }); chalk(s, [curve([[560, 1330], [720, 1310], [900, 1334]]), curve([[80, 1400], [240, 1386], [380, 1404]])], "#ffffff", { seed: "drift" });
s.render();
