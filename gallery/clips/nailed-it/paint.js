// Everything that is painted once: the wall, the cloth, the branch, and one chameleon in four skins.
import { blob, currents, curve, follow, ellipse, limb, makeRng, poly, resample, union } from "./engine/index.js";

export const W = 1200, H = 1500;
const lerp = (a, b, t) => a + (b - a) * t;

/** A painted flower: loaded petals pushed outwards, a second colour dragged down each, a thick middle. */
export function flower(s, x, y, R, { petal, vein, heart, n = 6, turn = 0, seed, within, squash = 1 }) {
  const r = makeRng(seed), arms = Array.from({ length: n }, (_, i) => { const a = turn + (i + r.range(-0.13, 0.13)) * 6.283 / n, l = R * r.range(0.88, 1.1); return [Math.cos(a), Math.sin(a) * squash, l]; });
  const go = (f, w, bend = 0) => arms.map(([c, k, l]) => limb([[x + c * l * f[0], y + k * l * f[0]], [x + c * l * f[1] - k * bend, y + k * l * f[1] + c * bend], [x + c * l * f[2], y + k * l * f[2]]], w));
  const out = (a, b) => Math.atan2(b - y, a - x), clip = within ? { within } : {}, z = R / 100;
  s.wash(go([0.12, 0.6, 0.94], [R * 0.2, R * 0.66, R * 0.42]), { color: petal, pooling: 0.3, mottle: 1, patches: 0.2, family: 0, rough: 0.5, wobble: 3, seed: seed + "p", ...clip });
  s.oil(go([0.12, 0.6, 0.94], [R * 0.2, R * 0.66, R * 0.42]), { color: petal, flow: out, width: [14 * z + 1, 30 * z + 2], length: [44 * z + 4, 100 * z + 6], cover: 0.55, under: false, ridge: 0.6, jitter: 0.2, edge: 3 * z, seed: seed + "o", ...clip });
  s.oil(go([0.22, 0.5, 0.84], [R * 0.05, R * 0.17, R * 0.05], R * 0.05), { color: vein, flow: out, width: [5 * z + 1, 11 * z + 1], length: [30 * z + 4, 60 * z + 5], cover: 0.75, dry: 0.4, seed: seed + "v", ...clip });
  s.wash(ellipse(x, y, R * 0.24, R * 0.22 * squash), { color: heart, pooling: 0.8, patches: 0, rough: 0.6, wobble: 2.5, seed: seed + "h", ...clip });
  s.oil(ellipse(x, y, R * 0.22, R * 0.2 * squash), { color: heart, flow: (a, b) => out(a, b) + 1.57, width: [5 * z + 1, 9 * z + 1], length: [12 * z + 3, 26 * z + 4], ridge: 1.2, seed: seed + "ho", ...clip });
}

export function paintWall(s, h, bare) {
  h.ground(s, poly([[-30, -30], [W + 30, -30], [W + 30, H + 30], [-30, H + 30]]), ["#f6d9a4", "#fbe6bd", "#f0c58c", "#fff0d0"], { seed: "wall", angle: -0.5, busy: 0.35, chalk: 0.35, without: bare });
  h.brush(s, poly([[-30, 1290], [W + 30, 1250], [W + 30, H + 30], [-30, H + 30]]), ["#e3a766", "#efbd80", "#d8935a", "#f7d29a"], { seed: "earth", n: 46, len: [180, 420], wid: [22, 56], angle: -0.05, jitter: 0.1, dry: 0.4, without: bare });
}

export const clothEdge = blob([[34, 116, 1], [180, 142], [330, 150], [470, 132], [610, 104, 1], [760, 140], [920, 152], [1080, 136], [1260, 96, 1], [1262, 700], [1256, 1330, 1], [1120, 1376], [980, 1352], [820, 1390], [660, 1362], [500, 1396], [340, 1366], [190, 1392], [62, 1362, 1], [48, 1000], [58, 640]]);
export function paintCloth(s, h) {
  const all = clothEdge, band = (a, b) => ({ all: [all, poly([[-20, a], [W + 80, a], [W + 80, b], [-20, b]])] }), sag = (y, d = 14) => [[-20, y - d], [140, y + d], [340, y + d * 1.4], [610, y - d], [880, y + d * 1.3], [1080, y + d], [1270, y - d]];
  const between = (a, b, d) => blob([...sag(a, d).map((p, i) => (i % 6 ? p : [...p, 1])), ...sag(b, d).reverse().map((p, i) => (i % 6 ? p : [...p, 1]))]);
  const weave = currents({ base: 0.02, wave: 0.28, size: 340, seed: "weave", along: [{ line: curve(sag(720)), reach: 260 }] });
  // hot pink above, for the flowers
  const lay = (shape, coat, strokes, seed, n = 60) => { s.wash(shape, { color: coat, patches: 0.7, pooling: 0.7, mottle: 1, variation: 1, blooms: 0.5, family: 0.12, rough: 0.5, wobble: 4, angle: 0.1, within: all, seed: seed }); h.brush(s, shape, strokes, { seed: seed + "b", n, len: [150, 380], wid: [24, 62], angle: 0.03, jitter: 0.14, dry: 0.3, opacity: 0.75, within: all });
    s.oil(shape, { color: [...coat, ...strokes], flow: weave, width: [26, 58], length: [180, 420], cover: 0.26, under: false, ridge: 0.5, dry: 0.4, opacity: 0.75, seed: seed + "oil", within: all }); };
  const top = between(60, 520, 14), mid = between(512, 925, 14), low = between(915, 1450, 14);
  lay(top, ["#ea2c83", "#f2489a", "#d81b6e"], ["#f55ba4", "#cf1766", "#fb7ab4", "#e22a7c"], "pink", 80);
  lay(low, ["#1fb3b4", "#3cc6c0", "#129aa3"], ["#5bd3c8", "#0f929c", "#2bbab6", "#83dfd0"], "turquoise", 80);
  // stripes, each one drawn along with a wide brush
  lay(mid, ["#e92f80", "#f0509a", "#d42370"], ["#f76aa8", "#cf1f6b", "#ee3f8c"], "stripes", 44);
  [[528, 46, ["#fbb321", "#ffc845", "#f29a18"]], [606, 60, ["#fbb321", "#ffca4b", "#f09a1a"]], [712, 30, ["#fff0cf", "#ffe3b0"]], [778, 62, ["#fbb321", "#ffc845", "#ef9718"]], [872, 32, ["#1fb3b4", "#46c9c2", "#1397a0"]], [916, 42, ["#fff0cf", "#ffe0ab"]]].forEach(([y, w, color], i) => {
    const l = resample(curve(sag(y)), 40).pts, r = makeRng("stripe" + i);
    s.wash(limb(l, l.map(() => w * r.range(0.82, 1.16)), { cap: 0 }), { color, patches: 0.5, pooling: 0.8, mottle: 1, variation: 1, family: 0.06, rough: 0.7, wobble: 4, dry: 0.08, within: all, seed: "st" + i });
    s.oil(limb(l, l.map(() => w * r.range(0.8, 1.05)), { cap: 0 }), { color: [...color, "#fff0c4"], flow: weave, width: [w * 0.35, w * 0.7], length: [150, 380], cover: 0.4, under: false, ridge: 0.55, dry: 0.3, within: all, seed: "sd" + i });
  });
  // flowers far bigger than he is ready for
  [[176, 330, 128, 0.2], [430, 262, 112, 0.7], [700, 318, 138, 0.1], [975, 270, 120, 0.5], [1180, 420, 104, 0.9], [80, 520, 60, 0.3]].forEach(([x, y, R, turn], i) => flower(s, x, y, R, { petal: i % 2 ? ["#fff0d2", "#ffe0b4", "#fff8e8"] : ["#fdb827", "#ffcb4e", "#f49b1b"], vein: i % 2 ? ["#f79ab8", "#f26ba0"] : ["#ef6a2a", "#f58a2c"], heart: i % 2 ? ["#f39a1c", "#e57a18"] : ["#7d1450", "#9c1a5e"], turn, seed: "big" + i, within: all }));
  h.touches(s, curve([[300, 420], [560, 440], [840, 440], [1080, 160]]), 22, ["#ffd35c", "#fff0d2", "#2fbdb8"], { seed: "between", size: [10, 26], spread: 60 });
  // spots, as big as plates
  const dots = [[150, 1060, 62], [330, 1010, 40], [360, 1175, 74], [170, 1270, 58], [560, 1070, 66], [560, 1290, 72], [745, 1185, 54], [760, 1010, 34], [980, 1290, 58], [960, 1030, 60], [1160, 1090, 70], [1180, 1290, 62], [760, 1330, 34], [375, 1330, 34]];
  dots.forEach(([x, y, R], i) => { const c = [["#fbb321", "#ffca4b", "#f09a1a"], ["#ee3a88", "#f866a6", "#d6216f"], ["#fff0cf", "#ffe2b2", "#fffaf0"]][i % 3], q = blob([[x - R, y], [x - R * 0.6, y - R * 0.78], [x + R * 0.2, y - R * 0.98], [x + R * 0.95, y - R * 0.3], [x + R * 0.8, y + R * 0.6], [x, y + R * 0.96], [x - R * 0.76, y + R * 0.64]]);
    s.wash(q, { color: c, patches: 0.5, pooling: 0.9, mottle: 1, variation: 1, family: 0.05, rough: 0.6, wobble: 5, within: all, seed: "dot" + i });
    s.oil(q, { color: c, flow: -0.5 + i % 4 * 0.35, width: [16, 32], length: [50, 120], cover: 0.45, under: false, ridge: 0.6, seed: "doto" + i, within: all }); });
  // the cloth hangs: soft dark folds from the pegs, sun down their left sides
  const folds = [[[90, 130], [120, 500], [96, 900], [130, 1390], 34], [[330, 160], [300, 520], [330, 900], [300, 1390], 46], [[600, 110], [560, 420], [590, 860], [545, 1390], 54], [[640, 110], [700, 480], [670, 880], [720, 1390], 40], [[900, 160], [930, 560], [890, 940], [935, 1390], 48], [[1190, 120], [1130, 520], [1160, 940], [1110, 1390], 50]];
  s.wash(folds.map(([a, b, c, d, w]) => limb([a, b, c, d], [w * 0.4, w, w * 1.25, w * 1.5])), { color: ["#c8386e", "#b03a80"], mode: "glaze", opacity: 0.36, soft: 16, patches: 0, mottle: 0.8, within: all, seed: "folds" });
  h.rub(s, union([limb([[40, 140], [70, 640], [56, 1360]], [20, 34, 40]), limb([[40, 140], [80, 160]], [10, 10])]), "#fff2cf", { seed: "sunny hem", angle: 1.5, press: 0.6, film: 0.15, width: 12, within: all });
  folds.forEach(([a, b, c, d, w], i) => h.rub(s, limb([a, b, c, d].map(([x, y]) => [x - w * 0.95, y]), [w * 0.2, w * 0.6, w * 0.7, w * 0.9]), i % 2 ? "#ffe9bd" : "#ffd0dc", { seed: "fold light" + i, angle: 1.52, press: 0.5, film: 0.08, width: 13, within: all }));
}

export function paintLine(s, h) {
  const rope = curve([[-30, 60], [180, 104], [420, 118], [610, 88], [860, 116], [1080, 110], [1230, 70]]);
  s.stroke(rope, { color: ["#8a5a34", "#b98450"], width: 9, tooth: 0.3, wobble: 1.4, taper: 0, seed: "rope" });
  s.stroke(curve(rope.pts.filter((_, i) => i % 6 === 0).map(([x, y]) => [x, y - 3])), { color: "#ffe9c4", width: 3, tooth: 0.8, seed: "rope light" });
  [[52, 92, -0.08], [612, 88, 0.06], [1150, 92, 0.1]].forEach(([x, y, a], i) => { const q = poly([[x - 13, y - 44], [x + 13, y - 44], [x + 16 + a * 60, y + 62], [x - 10 + a * 60, y + 62]]); h.thing(s, q, ["#d99b52", "#eab873", "#b87a3a"], { seed: "peg" + i, angle: 1.5, light: "#fff0cf" }); });
}

export const branchTop = [[-40, 900], [160, 930], [400, 948], [640, 962], [860, 972], [1050, 992], [1250, 1010]];
export const branchShape = limb(branchTop, [38, 44, 50, 56, 64, 70, 76], { cap: 0 });
export function paintBranch(s, h) {
  const l = resample(curve(branchTop), 60).pts, r = makeRng("bark"), n = l.length, wood = limb(l.map(([x, y]) => [x, y + r.range(-4, 4)]), l.map((_, i) => lerp(38, 76, i / n) * r.range(0.9, 1.12)), { cap: 0 });
  const twig = limb([[186, 926], [120, 850], [70, 806]], [24, 15, 7]), all = union([wood, twig]);
  h.model(s, all, { coat: ["#8a5230", "#a2673c", "#6e3f28"], strokes: ["#b87a48", "#6a3b26", "#93592f", "#cf9860"], n: 70, len: [80, 220], wid: [9, 22], angle: 0.05, dry: 0.4, shade: limb(l.map(([x, y]) => [x, y + 20]), 26), dark: "#4a2618", lit: limb(l.map(([x, y]) => [x, y - 17]), 15), light: "#ffdca0", seed: "branch" });
  s.oil(all, { color: ["#6a3b26", "#8a5230", "#b87a48", "#cf9860"], flow: 0.06, width: [6, 13], length: [50, 150], cover: 0.6, dry: 0.4, ridge: 1, seed: "bark oil" });
  h.edge(s, all, "#4a2618", { width: 4.6, breaks: 0.4, seed: "branch line" });
  const leaf = (x, y, a, L, w, i) => { const c = Math.cos(a), k = Math.sin(a), P = (u, v) => [x + c * u * L - k * v * w, y + k * u * L + c * v * w], q = blob([[...P(0, 0), 1], P(0.35, -0.55), P(0.72, -0.4), [...P(1, 0.05), 1], P(0.66, 0.42), P(0.3, 0.5)]); h.model(s, q, { coat: ["#2f7a3a", "#4b9a3c", "#1f5f38"], strokes: ["#6ab04a", "#256a38", "#a4c95a"], n: 12, len: [40, 90], wid: [8, 18], angle: a, dry: 0.4, seed: "leaf" + i }); s.stroke(curve([P(0.05, 0), P(0.5, 0.04), P(0.95, 0.05)]), { color: "#c8dd86", width: 5, tooth: 0.6, seed: "rib" + i }); };
  leaf(72, 806, -2.5, 120, 70, 0); leaf(80, 812, -1.35, 128, 66, 1); leaf(118, 850, 2.75, 120, 62, 2);
}

// ---- the chameleon ----
const back = resample(curve([[430, 560], [520, 484], [620, 442], [730, 430], [840, 464], [930, 540], [985, 630], [1022, 712]]), 4).pts, under = resample(curve([[392, 724], [470, 782], [560, 822], [680, 836], [790, 816], [880, 780], [940, 752], [972, 742]]), 4).pts;
const on = (l, t) => { const i = Math.max(0, Math.min(1, t)) * (l.length - 1), a = Math.floor(i), b = Math.min(l.length - 1, a + 1); return [lerp(l[a][0], l[b][0], i - a), lerp(l[a][1], l[b][1], i - a)]; };
/** On his side: u from neck to tail, v from back to belly, bulging as ribs do. */
export const rib = (u, v) => { const k = u + 0.05 * Math.sin(3.14 * v), a = on(back, k), b = on(under, k); return [lerp(a[0], b[0], v), lerp(a[1], b[1], v)]; };
const body = blob([...back.filter((_, i) => i % 12 === 0), ...under.filter((_, i) => i % 12 === 0).reverse()]);
const tailC = [948, 1172], tailLine = resample(curve([[985, 668], [1052, 780], [1092, 900], [1104, 1030], ...Array.from({ length: 22 }, (_, i) => { const a = 0 + i * 0.46, r = 150 - i * 6.3; return [tailC[0] + r * Math.cos(a), tailC[1] + r * Math.sin(a)]; })]), 6).pts, tailW = tailLine.map((_, i) => lerp(104, 14, Math.pow(i / (tailLine.length - 1), 0.62)));
const tail = limb(tailLine, tailW);
const head = blob([[166, 646], [172, 618], [206, 590], [252, 556], [312, 508], [368, 452], [430, 392], [500, 344, 1], [518, 420], [512, 500], [496, 590], [470, 680], [430, 742], [372, 768], [304, 756], [236, 722], [186, 684]]);
export const EYE = { near: [338, 588, 66], far: [252, 532, 48] };
const legs = {
  farFront: [[[452, 730], [392, 830], [412, 926]], [80, 50, 40]], farHind: [[[850, 740], [702, 842], [690, 942]], [90, 54, 40]],
  front: [[[498, 716], [574, 836], [520, 934]], [86, 46, 37]], hind: [[[900, 690], [770, 818], [862, 950]], [136, 62, 42]] };
const foot = (x, y, k = 1) => [blob([[x + 14 * k, y - 26], [x - 10 * k, y - 22], [x - 44 * k, y - 6], [x - 56 * k, y + 22], [x - 44 * k, y + 42], [x - 26 * k, y + 34], [x - 16 * k, y + 10], [x + 8 * k, y + 2]]), blob([[x - 14 * k, y - 26], [x + 12 * k, y - 22], [x + 40 * k, y - 4], [x + 48 * k, y + 26], [x + 34 * k, y + 46], [x + 16 * k, y + 36], [x + 10 * k, y + 12], [x - 8 * k, y + 2]])];
const legShape = Object.fromEntries(Object.entries(legs).map(([k, [p, w]]) => [k, union([limb(resample(curve(p), 12).pts, resample(curve(p), 12).pts.map((_, i, a) => { const t = i / (a.length - 1) * 2; return t < 1 ? lerp(w[0], w[1], t) : lerp(w[1], w[2], t - 1); })), ...foot(...p[2])], { smooth: 2 })]));
export const headShape = head, farDisc = ellipse(EYE.far[0], EYE.far[1], EYE.far[2], EYE.far[2]);

export const SKINS = {
  green: { coat: ["#58a92f", "#76bf3a", "#3d8f30"], strokes: ["#93d34b", "#469a30", "#2f7f33", "#b9de5c", "#6bb838"], dark: "#175030", light: "#f0f59c", edge: "#1d5226", far: ["#2f7a34", "#3f8c36", "#23622f"] },
  stripes: { coat: ["#fbb02a", "#ffc64a", "#f2951c"], strokes: ["#ffd465", "#f39a1e", "#ffbb38", "#f7842a"], dark: "#a8431a", light: "#fff3c0", edge: "#84360f", far: ["#d97a1c", "#e48f28", "#b95f18"] },
  spots: { coat: ["#fdebc6", "#fff6e2", "#f5d7a6"], strokes: ["#fffaf0", "#f6d8a8", "#ffe9bd", "#f3c89a"], dark: "#b0704a", light: "#ffffff", edge: "#8a5230", far: ["#dcb285", "#e8c698", "#c4946c"] },
  flowers: { coat: ["#1ba9a6", "#38c0b6", "#0f8c90"], strokes: ["#5bd2c2", "#0f8f92", "#2ab5ad", "#8be0cd"], dark: "#0b4f4c", light: "#e2fbe4", edge: "#0a4a42", far: ["#0d7a7c", "#14898a", "#0a6266"] },
};
export function paintSkin(s, h, name) {
  const c = SKINS[name], pattern = {
    green: () => {},
    stripes: (where, within, k) => { const teal = ["#0c8f95", "#16a6a4", "#087680"], go = where.lines(k).map(([l, w], i) => [limb(l, [w * 0.55, w * 1.1, w, w * 0.45]), limb(l.map(([x, y]) => [x + w * 0.85, y + 3]), [w * 0.1, w * 0.26, w * 0.22, w * 0.08])]);
      s.wash(go.map((q) => q[0]), { color: teal, pooling: 0.9, patches: 0.3, mottle: 1, variation: 1, family: 0.05, rough: 0.6, wobble: 4, within, seed: k + "bands" });
      where.lines(k).forEach(([l, w], i) => { s.oil(go[i][0], { color: [...teal, "#48c8be"], flow: follow([curve(l)]), width: [w * 0.35, w * 0.7], length: [40, 110], cover: 0.55, under: false, ridge: 0.7, edge: 1.5, seed: k + "band oil" + i, within }); });
      s.oil(go.map((q) => q[1]), { color: ["#e02a74", "#f65a96"], flow: follow(where.lines(k).map(([l]) => curve(l))), width: [3, 6], length: [16, 44], ridge: 1, edge: 1, within, seed: k + "band line" }); },
    spots: (where, within, k) => where.points(k).forEach(([x, y, R, a = 0], i) => { const q = c2(x, y, R, a), col = [["#ea2f80", "#f55a9c", "#cf1d6a"], ["#129da0", "#2fb8b3", "#0a858c"], ["#f9a51f", "#ffbf42", "#ee8a18"]][(i * 2 + k.length) % 3];
      s.wash(q, { color: col, pooling: 1, patches: 0.2, mottle: 1, variation: 1, family: 0.04, rough: 0.6, wobble: 3.5, within, seed: k + "spot" + i }); s.oil(q, { color: col, flow: (a, b) => Math.atan2(b - y - R * 0.5, a - x + R * 0.4) + 1.57, width: [R * 0.24 + 1, R * 0.5 + 1], length: [R * 0.9 + 3, R * 1.8 + 3], cover: 0.5, under: false, ridge: 0.7, edge: 1, within, seed: k + "spot oil" + i }); if (R > 14) s.wash(limb([[x - R * 0.5, y - R * 0.1], [x - R * 0.1, y - R * 0.5], [x + R * 0.4, y - R * 0.4]], [2, R * 0.24, 2]), { color: "#fff3d6", dry: 0.5, patches: 0, opacity: 0.75, within, seed: k + "spot light" + i }); }),
    flowers: (where, within, k) => where.points(k).forEach(([x, y, R], i) => { const pick = (i + k.length) % 3; if (R > 12) flower(s, x, y, R * 1.42, { n: 5, turn: i * 1.1, petal: [["#f0388a", "#fb6cae", "#d92274"], ["#fff2d8", "#ffe2bc", "#ffffff"], ["#ffb92c", "#ffce58", "#f59c1c"]][pick], vein: [["#ffc0d6"], ["#f79ab8"], ["#f2702a"]][pick], heart: [["#ffc93f", "#f7a51f"], ["#f29a1c", "#e87d1a"], ["#a81a5c", "#8a1550"]][pick], seed: k + "fl" + i, within }); else s.dabs([[x, y]], { color: ["#ffe2bc", "#ff8fbc", "#ffce58"][pick], size: R * 1.9, seed: k + "fd" + i, within }); }),
  }[name];
  const c2 = (x, y, R, a) => blob(Array.from({ length: 9 }, (_, j) => { const t = a + j * 0.698, r = R * (1 + 0.08 * Math.sin(j * 2.3 + x)); return [x + r * Math.cos(t), y + r * 0.94 * Math.sin(t)]; }));
  const along = (l, w, ts, tilt = 0.12) => ts.map(([t, k]) => { const i = Math.round(t * (l.length - 1)), a = l[Math.max(0, i - 3)], b = l[Math.min(l.length - 1, i + 3)], d = Math.hypot(b[0] - a[0], b[1] - a[1]), x = l[i][0], y = l[i][1], nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d, hw = (typeof w === "number" ? w : w[i]) * 0.62, f = hw * tilt; return [[[x + nx * hw, y + ny * hw], [x + nx * hw * 0.3 + ny * f, y + ny * hw * 0.3 - nx * f], [x - nx * hw * 0.3 + ny * f, y - ny * hw * 0.3 - nx * f], [x - nx * hw, y - ny * hw]], k]; });
  const form = (shape, k, { angle, coat = c.coat, strokes = c.strokes, n, len, wid, shade, lit, where, edge = true, open }) => {
    h.model(s, shape, { coat, strokes, angle, n, len: len.map((v) => v * 1.2), wid: wid.map((v) => v * 1.25), dry: 0.2, seed: k });
    s.oil(shape, { color: [...coat, ...strokes], flow: angle, width: [wid[0] * 0.9, wid[1] * 1.1], length: len.map((v) => v * 1.25), cover: 0.34, under: false, ridge: 0.6, dry: 0.3, vary: 0.4, opacity: 0.8, edge: 2, seed: k + "oil" });
    if (where) pattern(where, shape, k);
    h.brush(s, shape, [c.light, c.strokes[0]], { seed: k + "over", n: Math.round(n * 0.22), len, wid: wid.map((v) => v * 0.45), angle, dry: 0.65, opacity: 0.5, taper: true });
    if (shade) { s.wash(shade, { color: c.dark, mode: "glaze", soft: 14, opacity: 0.5, patches: 0, mottle: 1, within: shape, seed: k + "shade" }); h.rub(s, shade, c.dark, { seed: k + "shade chalk", press: 0.42, film: 0.06, width: 9, within: shape, angle: typeof angle === "number" ? angle + 0.3 : -0.7 }); }
    if (lit) h.rub(s, lit, c.light, { seed: k + "light", press: 0.66, film: 0.22, width: 9, within: shape, angle: typeof angle === "number" ? angle : 0.05 });
    if (edge) h.edge(s, shape, c.edge, { width: 5.4, breaks: 0.34, slip: 3.4, seed: k + "edge", ...(open && { without: open }) });
  };
  const far = { coat: c.far, strokes: [c.far[1], c.far[2], c.coat[2]] };
  for (const k of ["farHind", "farFront"]) { const l = resample(curve(legs[k][0]), 6).pts; form(legShape[k], k, { ...far, angle: 1.4, n: 16, len: [40, 90], wid: [9, 20], where: { lines: () => along(l, 56, [[0.35, 17], [0.6, 15], [0.82, 13]]), points: () => [[...l[Math.round(l.length * 0.4)], 15], [...l[Math.round(l.length * 0.66)], 13], [...l[Math.round(l.length * 0.9)], 9]] } }); }
  // the far eye, looking over the bridge of his nose
  const turret = (x, y, R, k) => {
    h.model(s, ellipse(x, y, R, R), { coat: c.coat, strokes: c.strokes, n: 20, len: [20, 50], wid: [6, 13], angle: (a, b) => Math.atan2(b - y, a - x) + 1.57, dry: 0.3, seed: k });
    s.oil(ellipse(x, y, R, R), { color: [...c.coat, ...c.strokes], flow: (a, b) => Math.atan2(b - y, a - x) + 1.57, width: [6, 13], length: [24, 60], cover: 0.4, under: false, ridge: 0.5, edge: 1, seed: k + "oil" });
    if (name !== "green") pattern({ lines: () => [0.5, 1.75, 3.0, 4.2, 5.4].map((a) => [[0.42, 0.62, 0.82, 1.02].map((r) => [x + R * r * Math.cos(a), y + R * r * Math.sin(a)]), R * 0.17]), points: () => [0.3, 1.5, 2.8, 4.0, 5.2].map((a) => [x + R * 0.72 * Math.cos(a), y + R * 0.72 * Math.sin(a), R * 0.17]) }, ellipse(x, y, R, R), k);
    const arcs = (r, a, b) => curve(Array.from({ length: 9 }, (_, i) => { const t = lerp(a, b, i / 8); return [x + R * r * Math.cos(t), y + R * r * Math.sin(t)]; }));
    s.wash(blob([[x + R * 0.98, y - R * 0.3], [x + R * 0.95, y + R * 0.5], [x + R * 0.3, y + R], [x - R * 0.5, y + R * 0.86], [x, y + R * 0.7], [x + R * 0.6, y + R * 0.3]]), { color: c.dark, mode: "glaze", soft: 7, opacity: 0.6, patches: 0, within: ellipse(x, y, R, R), seed: k + "round" });
    s.stroke([arcs(0.8, 0.2, 2.4), arcs(0.62, -0.4, 1.9), arcs(0.8, 3.2, 4.4)], { color: c.edge, width: 3.4, tooth: 0.5, pressure: 0.7, taper: 0.8, seed: k + "folds" });
    s.stroke([arcs(0.84, 3.3, 4.9), arcs(0.66, 3.5, 5)], { color: c.light, width: 6, tooth: 0.8, pressure: 0.8, taper: 0.7, seed: k + "sun" });
    h.edge(s, ellipse(x, y, R, R), c.edge, { width: 4.6, breaks: 0.2, slip: 2, seed: k + "edge" });
  };
  turret(...EYE.far, "far eye");
  // tail
  const way = (l) => (x, y) => { let best = 1e9, a = 0; for (let i = 2; i < l.length - 2; i += 2) { const d = (l[i][0] - x) ** 2 + (l[i][1] - y) ** 2; if (d < best) { best = d; a = Math.atan2(l[i + 2][1] - l[i - 2][1], l[i + 2][0] - l[i - 2][0]); } } return a; };
  const T = Array.from({ length: 17 }, (_, i) => 0.1 + 0.86 * (i / 16));
  form(tail, "tail", { angle: way(tailLine), n: 64, len: [40, 110], wid: [7, 20], shade: limb(tailLine.map(([x, y], i) => { const q = way(tailLine)(x, y); return [x + Math.sin(q) * tailW[i] * 0.3 * (i < 90 ? -1 : 1), y - Math.cos(q) * tailW[i] * 0.3 * (i < 90 ? -1 : 1)]; }), tailW.map((w) => w * 0.36)), lit: limb(tailLine.slice(0, 80).map(([x, y], i) => [x + tailW[i] * 0.3, y - 4]), 16), where: { lines: () => along(tailLine, tailW, T.map((t) => [t, lerp(22, 6, t)])), points: () => T.map((t, i) => { const j = Math.round(t * (tailLine.length - 1)); return [tailLine[j][0] + (i % 2 ? 1 : -1) * tailW[j] * 0.1, tailLine[j][1], tailW[j] * 0.27]; }) } });
  // body
  const flow = (x, y) => { const u = Math.max(0, Math.min(1, (x - 420) / 580)), v = Math.max(0, Math.min(1, (y - on(back, u)[1]) / 330)); const a = on(back, u - 0.04), b = on(back, u + 0.04), p = on(under, u - 0.04), q = on(under, u + 0.04); return lerp(Math.atan2(b[1] - a[1], b[0] - a[0]), Math.atan2(q[1] - p[1], q[0] - p[0]), v); };
  const spots = [[0.12, 0.3, 24], [0.1, 0.72, 26], [0.24, 0.16, 26], [0.25, 0.5, 36], [0.27, 0.85, 26], [0.39, 0.29, 34], [0.41, 0.68, 34], [0.52, 0.11, 24], [0.54, 0.47, 38], [0.56, 0.86, 28], [0.67, 0.27, 32], [0.7, 0.66, 30], [0.8, 0.1, 20], [0.83, 0.43, 28], [0.94, 0.55, 20], [0.4, 0.95, 16], [0.7, 0.93, 16]];
  // the crest: a row of small soft teeth down his back
  s.wash(Array.from({ length: 27 }, (_, i) => { const u = 0.03 + i * 0.036, a = on(back, u), b = on(back, u + 0.028), m = on(back, u + 0.02), t = Math.atan2(b[1] - a[1], b[0] - a[0]), z = 17 * Math.sin(3.14 * (0.12 + 0.8 * u)) + (i % 3) * 2; return blob([[a[0], a[1] + 9, 1], [m[0] + Math.sin(t) * z, m[1] - Math.cos(t) * z, 1], [b[0], b[1] + 9, 1]]); }), { color: [c.coat[2], c.dark], patches: 0, rough: 0.4, seed: "crest" });
  form(body, "body", { angle: flow, n: 120, len: [70, 190], wid: [14, 36], shade: blob([rib(0, 0.86), rib(0.2, 0.8), rib(0.45, 0.78), rib(0.7, 0.76), rib(0.95, 0.7), rib(1, 1.1), rib(0.6, 1.15), rib(0.2, 1.15), rib(0, 1.1)]), lit: blob([rib(0.1, 0.05), rib(0.3, 0.03), rib(0.55, 0.03), rib(0.8, 0.05), rib(0.8, 0.16), rib(0.55, 0.17), rib(0.3, 0.17), rib(0.12, 0.2)]), open: blob([[380, 560], [470, 500], [480, 700], [420, 800], [360, 740]]), where: { lines: () => Array.from({ length: 9 }, (_, i) => { const u = 0.08 + i * 0.108; return [[-0.04, 0.33, 0.68, 1.04].map((v) => rib(u, v)), 27 - Math.abs(i - 4) * 1.4]; }), points: () => spots.map(([u, v, R]) => [...rib(u, v), R * 1.22]) } });
  s.stroke([0.2, 0.36, 0.5, 0.64, 0.78].map((u) => curve([0.3, 0.5, 0.7].map((v) => rib(u, v)))), { color: c.dark, width: 6, tooth: 0.85, pressure: 0.42, taper: 0.9, seed: "ribs" });
  // near legs
  for (const [k, open] of [["hind", ellipse(905, 676, 96, 88)], ["front", ellipse(505, 700, 74, 70)]]) { const l = resample(curve(legs[k][0]), 6).pts, z = k === "hind" ? 1.25 : 1, [, , [fx, fy]] = legs[k][0];
    form(legShape[k], k, { angle: way(l), n: 34, len: [40, 110], wid: [9, 24], open, shade: limb(l.map(([x, y]) => [x + 16 * z, y + 16]), l.map((_, i) => lerp(40, 14, i / l.length) * z)), lit: limb(l.slice(4, -6).map(([x, y]) => [x - 14 * z, y - 8]), 13), where: { lines: () => along(l, 84 * z, [[0.2, 20 * z], [0.42, 19 * z], [0.64, 17], [0.85, 14]]), points: () => [[...l[Math.round(l.length * 0.2)], 25 * z], [...l[Math.round(l.length * 0.5)], 21 * z], [...l[Math.round(l.length * 0.76)], 17], [fx - 26, fy + 8, 10], [fx + 24, fy + 10, 10]] } });
    s.stroke([curve([[fx - 1, fy - 10], [fx - 4, fy + 10], [fx - 14, fy + 28]])], { color: c.edge, width: 4.5, tooth: 0.4, seed: k + "toe split" }); }
  s.wash([[356, 966], [386, 958], [634, 982], [738, 988], [464, 974], [556, 978], [806, 990], [906, 994]].map(([x, y]) => ellipse(x, y, 7, 10, 0.2)), { color: ["#f7e4bd", "#e8cc98"], patches: 0, seed: "claws" });
  // head
  form(head, "head", { angle: (x, y) => (y > 660 ? 0.32 : -0.72 + (y - 480) * 0.003), n: 62, len: [50, 130], wid: [10, 26], open: ellipse(520, 620, 60, 130), shade: blob([[210, 700], [300, 728], [400, 726], [470, 640], [512, 480], [530, 640], [440, 790], [300, 790]]), lit: blob([[210, 590], [312, 506], [430, 392], [500, 348], [498, 392], [430, 440], [350, 512], [240, 600]]), where: {
    lines: () => [[[[214, 560], [232, 610], [226, 650], [214, 730]], 17], [[[452, 360], [456, 430], [446, 480], [430, 520]], 21], [[[500, 420], [492, 520], [466, 610], [420, 640]], 21], [[[270, 660], [276, 700], [286, 740], [292, 780]], 19], [[[356, 660], [366, 700], [372, 740], [372, 790]], 20], [[[436, 640], [450, 690], [440, 740], [420, 780]], 19], [[[366, 440], [392, 480], [404, 510], [410, 530]], 15]],
    points: () => [[206, 640, 15], [250, 698, 18], [322, 716, 22], [398, 706, 21], [446, 640, 19], [464, 556, 21], [440, 462, 21], [480, 396, 14], [382, 486, 15], [272, 590, 0.1]] } });
  s.stroke([curve([[508, 356], [506, 440], [488, 520], [452, 574]]), curve([[196, 606], [250, 566], [300, 526]])], { color: c.dark, width: 6, tooth: 0.7, pressure: 0.6, taper: 0.6, seed: "casque" });
  s.stroke(curve([[168, 658], [214, 672], [274, 680], [340, 684], [400, 668], [434, 640], [440, 622]]), { color: c.edge, width: 7.5, tooth: 0.25, wobble: 1.2, taper: 0.35, seed: "mouth" });
  s.stroke(curve([[196, 678], [270, 692], [340, 696], [396, 684]]), { color: c.light, width: 5, tooth: 0.8, pressure: 0.6, seed: "lip" });
  s.dabs([[190, 624]], { color: c.edge, size: 9, squash: 0.6, angle: 0.6, tooth: 0.1, seed: "nostril" });
  s.wash(ellipse(EYE.near[0] + 7, EYE.near[1] + 9, EYE.near[2] + 9, EYE.near[2] + 8), { color: c.dark, mode: "glaze", soft: 9, opacity: 0.55, patches: 0, within: head, seed: "socket" });
  turret(...EYE.near, "near eye");
}

/** The opening in each turret: open, half shut, shut. */
export function paintLids(s, state) {
  for (const [k, [x, y, R]] of Object.entries(EYE)) { const q = R / 66 * (k === "far" ? 1.15 : 1), a = 27 * q;
    if (state === "shut") { s.stroke(curve([[x - a * 1.45, y - 6 * q], [x - a * 0.6, y + 9 * q], [x + a * 0.6, y + 9 * q], [x + a * 1.45, y - 8 * q]]), { color: "#1d1210", width: 18 * q, tooth: 0.08, wobble: 0.8, taper: 0.4, seed: k + "shut" }); continue; }
    const v = state === "half" ? 0.45 : 1, E = (r) => ellipse(x, y + (1 - v) * 5, r * q, r * q * v);
    s.wash(E(23.5), { color: "#33201a", patches: 0, wobble: 0.8, rough: 0.2, seed: k + "rim" }); s.wash(E(18.5), { color: ["#f0b04a", "#d98a2a"], patches: 0, wobble: 0.6, rough: 0.2, seed: k + "iris" });
    s.wash(E(12.5), { color: "#1a1212", patches: 0, wobble: 0.5, rough: 0.1, seed: k + "pupil" }); if (v === 1) s.wash(ellipse(x - 5 * q, y - 6 * q, 4 * q, 3.4 * q), { color: "#fff8e6", patches: 0, wobble: 0.2, rough: 0, seed: k + "spark" }); }
}

const all = [body, tail, head, farDisc, ...Object.values(legShape)];
/** The same skin while it is wet: its own colours, read a little upstream and dragged on in long thick strokes. */
export function paintWet(s, h, name, colourAt, way) {
  s.oil(all, { color: colourAt, flow: way, width: [15, 36], length: [110, 260], ridge: 0.45, dry: 0, vary: 0.15, jitter: 0.06, edge: 0, seed: "wet" });
  h.brush(s, all[1], ["#fffdf2", "#fff6dc"], { seed: "sun on wet tail", n: 12, len: [40, 90], wid: [4, 9], angle: way, jitter: 0.05, dry: 0.2, taper: true });
  h.brush(s, union([body, head]), ["#fffdf2", "#fff6dc"], { seed: "sun on wet", n: 34, len: [60, 170], wid: [6, 15], angle: way, jitter: 0.05, dry: 0.15, taper: true, opacity: 0.9 });
}
/** The front of it, where the pigment gathers. */
export const paintLip = (s, h, name, colourAt, way) => { s.oil(all, { color: colourAt, flow: way, width: [16, 34], length: [90, 200], ridge: 0.5, dry: 0, vary: 0.15, jitter: 0.06, edge: 0, seed: "lip" }); s.wash(all, { color: DEEP[name], mode: "glaze", opacity: 0.5, patches: 0, mottle: 1, seed: "lip dark" }); };
const DEEP = { green: ["#2f7f33", "#1d6a30"], stripes: ["#d9651a", "#c24a18"], spots: ["#e08a5a", "#d3706a"], flowers: ["#0b7378", "#0a5f68"] };
/** What runs ahead through the skin, thin as tea. */
export const paintStain = (s, h, name, way) => { s.oil(all, { color: STAIN[name], flow: way, width: [16, 44], length: [120, 300], cover: 0.5, under: false, ridge: 0.25, dry: 0.35, edge: 0, opacity: 0.8, seed: "stain" }); };
const STAIN = { green: ["#58a92f", "#93d34b"], stripes: ["#fbb02a", "#0c8f95", "#ffc64a"], spots: ["#fdebc6", "#ffd9b0", "#f58ab0"], flowers: ["#1ba9a6", "#38c0b6"] };
/** Dark strokes let the colour through late, light ones early: this is only read, never shown. */
export const paintLate = (s, way) => { s.oil(all, { color: ["#101010", "#707070", "#f0f0f0", "#404040", "#c0c0c0"], flow: way, width: [24, 60], length: [130, 330], ridge: 0, vary: 1, jitter: 0.1, dry: 0, edge: 0, seed: "late" }); };
export const paintShadow = (s) => { s.wash(all, { color: ["#7a1458", "#5d1450", "#8d1a62"], patches: 0.3, mottle: 1, pooling: 0.5, rough: 0.6, wobble: 3, seed: "his shadow" }); };
