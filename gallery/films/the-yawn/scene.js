// The Yawn. Every shape of the film as a function of time, drawn through a painter P: flat for the rough, paint for the film.
import { blob, clamp, curve, ellipse, lerp, limb, mix, poly, rect, smoothstep, union, makeRng } from "./engine/index.js";
export const W = 1080, H = 1350, LEN = 32;
const TAU = Math.PI * 2, { sin, cos, PI, max, min, abs, floor } = Math;
const ez = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const key = (t, list) => { if (t <= list[0][0]) return list[0][1]; for (let i = 1; i < list.length; i++) if (t < list[i][0]) { const [a, u] = list[i - 1], [b, v, lin] = list[i], k = (t - a) / (b - a); return u + (v - u) * (lin ? k : ez(k)); } return list.at(-1)[1]; };
const zoomKey = (t, list) => Math.exp(key(t, list.map(([a, z, l]) => [a, Math.log(z), l])));
const mixAll = (cs, to, k) => cs.map((c, i) => mix(c, Array.isArray(to) ? to[i % to.length] : to, k));
const move = (sh, f) => Array.isArray(sh) ? sh.map((s) => move(s, f)) : { closed: sh.closed, pts: sh.pts.map(([x, y]) => f(x, y)) };
const at = (dx, dy, k = 1, r = 0) => (x, y) => [dx + (x * cos(r) - y * sin(r)) * k, dy + (x * sin(r) + y * cos(r)) * k];
const flip = (pts, cx) => [...pts, ...pts.slice().reverse().filter((p) => abs(p[0] - cx) > 1).map(([x, y, c]) => (c ? [2 * cx - x, y, c] : [2 * cx - x, y]))];
const page = rect(-60, -60, W + 120, H + 120);

// ---------- the yawn: one loose chalk loop with a tail ----------
function breath(P, t, path, { r = 56, w = 13, o = 1, id = "breath", long = 330 } = {}) {
  if (o <= 0.02) return;
  const [hx, hy] = path(t); let dx = 0, dy = 0; for (let i = 1; i <= 6; i++) { const [x, y] = path(t - i * 0.07); dx += hx - x; dy += hy - y; }
  const n = Math.hypot(dx, dy), d = n < 1 ? -0.4 : Math.atan2(dy, dx), pts = [];
  for (let i = 0; i <= 48; i++) { const u = i / 48, a = PI / 2 + TAU * ez((u - 0.16) / 0.42), x = -long * u + cos(a) * r * 1.05, y = (sin(a) - 1) * r + sin(u * 7 - t * 4) * 20 * u; pts.push([hx + x * cos(d) - y * sin(d), hy + x * sin(d) + y * cos(d)]); }
  P.line(id, curve(pts), "#fffaf0", w, { kind: "breath", o });
}

// ---------- A. the hippo ----------
const HIP = ["#957b94", "#82698b", "#a88fa6"], HL = "#4d3650", WINE = ["#7a2443", "#8c3150", "#651c3c"], DARK = ["#3a1230", "#4a1838", "#300d2a"], MINT = ["#8fd0be", "#74bfb2", "#aaddca"], IV = ["#f3e6c6", "#e6d3a8"];
const SKINS = [["#8a5239", "#7a4631"], ["#d79f77", "#c88c66"], ["#5e3729", "#6d4232"]];
export const hippoOpen = (t) => key(t, [[-1.9, 0.52], [-0.7, 0.54], [0, 0.66], [1.05, 1.0], [3.5, 1.02], [4.75, 0], [4.95, 0], [5.08, 0.05], [5.22, 0]]);
function jaws(o, t) {
  const shake = o > 0.93 ? sin(t * 41) * 3.5 + sin(t * 29) * 2.5 : 0, Yu = 742 - 214 * o + shake * 0.4, Yb = 985 + 315 * o + shake, top = 440 - 170 * o, wide = 26 * (1 - o);
  const muzzle = blob(flip([[540, top + 26], [400, top - 14], [236, top + 24], [112 - wide, top + 150], [84 - wide, Yu - 70], [150 - wide, Yu + 38], [270, Yu + 66], [420, Yu + 34], [540, Yu + 4]], 540));
  const jaw = blob(flip([[540, Yu - 60], [200, Yu - 50], [118 + 20 * o, Yu + 30], [108 + 20 * o, lerp(Yu, Yb, 0.45)], [168, lerp(Yu, Yb, 0.8)], [330, Yb - 14], [540, Yb]], 540));
  const cb = lerp(Yu + 6, Yb - 74, clamp(o * 1.4)), cav = o < 0.02 ? null : blob(flip([[540, Yu - 40], [260, Yu - 30], [188, Yu + 40], [186 + 20 * (1 - o), lerp(Yu, cb, 0.55)], [270, lerp(Yu, cb, 0.9)], [540, cb]], 540));
  const eye = 286 - 104 * o, brow = blob(flip([[540, eye - 86], [452, eye - 96], [404, eye - 132], [340, eye - 128], [288, eye - 60], [276, eye + 40], [240, top + 60], [230, top + 160], [540, top + 220]], 540));
  return { Yu, Yb, top, muzzle, jaw, cav, cb, eye, brow, shake };
}
const waterY = (o) => 742 - 214 * o + 395 * o + 6;
export function swimmer(P, id, x, y, pose, r = 0, n = 0, k = 1) {
  const f = at(x, y, k, r), sk = SKINS[n % 3], suit = [["#e2574a", "#cc4238"], ["#2f6f86", "#3c8296"], ["#e58a2c", "#d2741f"]][n % 3];
  const limbs = pose === "dive" ? [limb([[0, -8], [2, -46], [0, -78]], [11, 9, 6]), limb([[-5, 18], [-4, 48], [-3, 74]], [13, 10, 6]), limb([[6, 18], [5, 48], [4, 74]], [13, 10, 6])]
    : pose === "hang" ? [limb([[-8, -12], [-9, -46], [-2, -66]], [9, 8, 6]), limb([[8, -12], [9, -46], [2, -66]], [9, 8, 6]), limb([[-4, 20], [-12, 44], [2, 64]], [13, 10, 6]), limb([[5, 20], [10, 46], [18, 62]], [13, 10, 6])]
    : pose === "jump" ? [limb([[-8, -10], [-30, -30], [-34, -52]], [9, 8, 6]), limb([[8, -10], [30, -28], [38, -48]], [9, 8, 6]), limb([[-5, 18], [-24, 32], [-14, 54]], [13, 10, 6]), limb([[6, 18], [22, 34], [36, 50]], [13, 10, 6])]
    : [limb([[-8, -10], [-18, 8], [-12, 26]], [9, 8, 6]), limb([[8, -10], [19, 8], [14, 26]], [9, 8, 6]), limb([[-5, 18], [-7, 44], [-8, 66]], [13, 10, 7]), limb([[6, 18], [7, 44], [9, 66]], [13, 10, 7])];
  P.fill(id + "limbs", move(limbs, f), sk, { role: "small" });
  P.fill(id + "suit", move(blob([[-13, -16], [13, -16], [11, 6], [13, 24], [-13, 24], [-11, 6]]), f), suit, { role: "small" });
  P.fill(id + "head", move(ellipse(0, -31, 12, 14), f), sk, { role: "small" });
  P.fill(id + "cap", move(blob([[-13, -31], [-11, -43], [0, -48], [11, -43], [13, -31], [0, -35]]), f), ["#f6d44b", "#ecc02f"], { role: "small" });
}
const splash = (P, id, x, y, a) => { if (a <= 0 || a >= 1) return; const r = makeRng(id); P.lines(id, Array.from({ length: 7 }, (_, i) => { const d = (i - 3) * 17 + r.range(-6, 6), h = (70 + r.range(-20, 26)) * sin(min(1, a * 1.25) * PI * 0.8); return curve([[x + d * 0.3, y], [x + d * (0.5 + a * 0.6), y - h * 0.75], [x + d * (0.8 + a), y - h * (1 - a * 0.6)]]); }), "#fbfff6", 7, { o: 1 - a * 0.7 });
  P.line(id + "ring", ellipse(x, y + 5, 26 + 70 * a, 7 + 15 * a), "#f2fff6", 5, { o: 1 - a }); };
const arcTo = (a, b, h, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k) - h * 4 * k * (1 - k)];
function mouthInside(P, o, t, clip, J) {
  const wy = waterY(o), Yu = J.Yu, c = { within: clip };
  P.fill("cavity", clip, WINE, { role: "wash" });
  P.fill("throat", blob(flip([[540, Yu + 26], [430, Yu + 50], [352, Yu + 160 * o], [370, wy + 30], [540, wy + 40]], 540)), DARK, { role: "wash", ...c });
  P.lines("palate", [0, 1, 2].map((i) => curve([[300 + i * 34, Yu + 74 + i * 26], [420, Yu + 34 + i * 26], [540, Yu + 24 + i * 27], [660, Yu + 34 + i * 26], [780 - i * 34, Yu + 74 + i * 26]])), "#b9566c", 6, { o: 0.55, ...c });
  const ring = t > 1.42 && t < 3.0 ? sin((t - 1.42) * 7.5) * 0.5 * (1 - (t - 1.42) / 1.9) : 0, ul = 128 * o, uf = at(540, Yu + 30, 1, ring);
  P.fill("uvula", move(limb([[0, 0], [0, ul * 0.55], [0, ul]], [20, 24, 46]), uf), ["#d9667a", "#c44f69"], { role: "thing", ...c });
  P.fill("tongue", blob([[330, wy + 40], [372, wy - 34], [452, wy - 52], [540, wy - 40], [628, wy - 52], [708, wy - 34], [750, wy + 40]]), ["#d8707c", "#c95c70", "#e48a8c"], { role: "thing", ...c });
  P.fill("water", blob([[120, wy + 6, 1], [300, wy - 3 + sin(t * 3) * 3], [540, wy + 4], [780, wy - 2 - sin(t * 3) * 3], [960, wy + 6, 1], [960, wy + 420, 1], [120, wy + 420, 1]]), MINT, { role: "water", ...c });
  P.lines("glints", [[330, 40, 90], [610, 66, 130], [420, 104, 110], [560, 24, 60]].map(([x, d, l], i) => { const s = sin(t * 2.4 + i * 2) * 14; return curve([[x + s, wy + d], [x + l / 2 + s, wy + d - 5], [x + l + s, wy + d + 2]]); }), "#f1fff4", 6, { ...c, o: 0.9 });
  return { wy, tip: move({ pts: [[0, ul + 16]] }, uf).pts[0], ring };
}
const tuskTop = (o, side) => [540 + side * 236, 742 - 214 * o + 640 * o - 118 * o - 84];
export function hippo(P, t, { inside = false } = {}) {
  const o = hippoOpen(t), J = jaws(o, t), { Yu, Yb, eye, top } = J, sq = ez(o * 1.3);
  if (!inside) {
    P.fill("body", blob([[60, 1420, 1], [70, 1080], [120, 900], [220, 760], [860, 760], [960, 900], [1010, 1080], [1020, 1420, 1]]), mixAll(HIP, "#5d4868", 0.4), { role: "thing" });
    for (const s of [-1, 1]) { const fl = sin(t * 5 + s) * 0.05 + (o > 0.9 ? -0.25 : 0), f = at(540 + s * 262, eye - 70, 0.92, s * (0.8 - fl)); P.fill("ear" + s, move(blob([[-34, 26], [-44, -28], [-18, -66], [22, -64], [42, -20], [32, 28]]), f), HIP, { role: "subject", line: HL, light: false }); P.fill("earin" + s, move(blob([[-16, 6], [-20, -26], [0, -46], [20, -22], [14, 8]]), f), ["#d79aa0", "#c98790"], { role: "small" }); }
    P.fill("brow", J.brow, HIP, { role: "subject", line: HL });
    P.fill("jaw", J.jaw, mixAll(HIP, "#6a5570", 0.2), { role: "subject", line: HL, shade: blob([[760, Yu + 40], [980, Yu], [960, Yb - 60], [700, Yb]]) });
  }
  if (J.cav && o > 0.04) {
    const m = mouthInside(P, o, t, inside || J.cav, J), clip = inside || J.cav, c = { within: clip }, wy = m.wy;
    // a small straw-hatted bather who floats through all of it
    const fx = 660 + sin(t * 0.9) * 26, fy = wy + 58 + sin(t * 2.2) * 5; if (o > 0.15) { P.fill("ringf", { ...ellipse(fx, fy, 52, 21) }, ["#e85f4c", "#f0efe0"], { role: "small", ...c }); P.fill("ringb", blob([[fx - 17, fy + 2], [fx - 14, fy - 26], [fx + 14, fy - 26], [fx + 17, fy + 2]]), SKINS[0], { role: "small", ...c }); P.fill("ringh", ellipse(fx, fy - 38, 12, 14), SKINS[0], { role: "small", ...c }); P.fill("hat", [ellipse(fx, fy - 46, 34, 8), ellipse(fx, fy - 53, 15, 11)], ["#eec565", "#dfb04c"], { role: "small", ...c }); }
    const TL = tuskTop(o, -1), TR = tuskTop(o, 1), dv = (id, n, a, b, h, t0, t1, rot) => { const k = (t - t0) / (t1 - t0); if (k < 0) return swimmer(P, id, a[0], a[1] - 66 + (k > -0.35 ? 9 : 0), "stand", 0, n); if (k < 1) { const [x, y] = arcTo([a[0], a[1] - 66], b, h, k); swimmer(P, id, x, y, k < 0.3 ? "jump" : "dive", rot * ez(k * 1.25), n); } };
    dv("s1", 0, TL, [430, wy - 10], 96, -0.3, 0.5, 2.75); splash(P, "sp1", 432, wy + 6, (t - 0.42) / 0.8);
    // the second one rings the bell
    if (t < 1.05) swimmer(P, "s2", TR[0], TR[1] - 66 + (t > 0.85 ? 10 : 0), "stand", 0, 1);
    else if (t < 1.42) { const k = (t - 1.05) / 0.37, [x, y] = arcTo([TR[0], TR[1] - 66], [m.tip[0], m.tip[1] + 40], 70, k); swimmer(P, "s2", x, y, "jump", -0.5 * k, 1); }
    else if (t < 2.75) { swimmer(P, "s2", m.tip[0] - sin(m.ring) * 52, m.tip[1] + 46, "hang", m.ring * 1.3, 1); }
    else if (t < 3.2) { const k = (t - 2.75) / 0.45, [x, y] = arcTo([540, m.tip[1] + 46], [452, wy - 8], 40, k); swimmer(P, "s2", x, y, "dive", -2.8 * ez(k * 1.3), 1); }
    if (t > 1.42 && t < 2.6) P.lines("bell", [0, 1].map((i) => { const q = ((t - 1.42) * 1.6 + i * 0.5) % 1, R = 60 + q * 100; return curve([[540 - R, Yu + 120 + 26], [540 - R - 8, Yu + 120], [540 - R, Yu + 120 - 26]]); }).concat([0, 1].map((i) => { const q = ((t - 1.42) * 1.6 + i * 0.5) % 1, R = 60 + q * 100; return curve([[540 + R, Yu + 146], [540 + R + 8, Yu + 120], [540 + R, Yu + 94]]); })), "#f9d9b0", 6, { ...c });
    splash(P, "sp2", 452, wy + 6, (t - 3.14) / 0.8);
    if (!inside) for (const s of [-1, 1]) { const [x, y] = tuskTop(o, s), base = J.cb + 40, tr = min(1, o * 1.6); P.fill("tusk" + s, limb([[x - s * 14, max(y + 30, base - 14)], [x - s * 2, lerp(base, y, 0.5 * tr)], [x, y]], [112, 98, 60]), IV, { role: "subject", line: "#8a6a4c", light: false, within: J.jaw }); }
  }
  if (inside) return;
  if (o > 0.05) { const lip = curve([[-40, J.cb - 420 * o - 20], [150, J.cb - 210 * o], [204, J.cb - 118 * o], [258, J.cb - 52 * o], [350, J.cb - 6], [540, J.cb + 6], [730, J.cb - 6], [822, J.cb - 52 * o], [876, J.cb - 118 * o], [930, J.cb - 210 * o], [1120, J.cb - 420 * o - 20]]);
    P.fill("chin", { closed: true, pts: [...lip.pts, [1120, 1500], [-40, 1500]] }, mixAll(HIP, "#6a5570", 0.2), { role: "thing", light: false, within: J.jaw }); P.line("lip", lip, HL, 6, { within: J.jaw }); }
  P.fill("muzzle", J.muzzle, HIP, { role: "subject", line: HL, shade: blob([[760, top + 60], [980, top + 120], [960, Yu + 40], [740, Yu + 60]]), rosy: ellipse(540, Yu - 10, 300, 60) });
  for (const s of [-1, 1]) {
    P.fill("nostril" + s, ellipse(540 + s * 158, top + 86 - 4 * o, 46 + 12 * o, 27 + 15 * o, s * 0.35), ["#563a55", "#462c48"], { role: "wash" });
    P.dots("whisk" + s, [[0, 0], [44, 18], [16, 40], [70, 46]].map(([a, b]) => [540 + s * (270 + a), Yu - 60 + b]), "#594259", 9);
    const ex = 540 + s * 170, w = 58; // eyes squeezed shut, with a tear at the top of the yawn
    P.line("eye" + s, curve([[ex - w, eye + 6 - 8 * sq], [ex - w * 0.3, eye + 18 + 4 * sq], [ex + w * 0.3, eye + 18 + 4 * sq], [ex + w, eye + 6 - 8 * sq]]), HL, 9);
    P.lines("crease" + s, [[-1, 0.9], [0, 1.2], [1, 0.9]].map(([a, l]) => curve([[ex + a * 26, eye - 18 - 10 * sq], [ex + a * 36, eye - 18 - 34 * l * sq - 8]])), HL, 5, { o: 0.3 + 0.6 * sq });
    P.fill("cheek" + s, ellipse(ex + s * 40, eye + 62, 44, 24), ["#dd8f96", "#d07f8a"], { role: "rub" });
    if (t > 1.5 && t < 5) { const k = clamp((t - 1.5) / 1.3), run = clamp((t - 2.9) / 1.4), tx = ex + s * (w + 8 + 22 * run), ty = eye + 22 + run * 170; P.fill("tear" + s, blob([[tx, ty - 26 * k], [tx + 12 * k, ty], [tx, ty + 14 * k], [tx - 12 * k, ty]]), ["#d8f3ef", "#b4e2df"], { role: "small" }); }
  }
  // swimmers hop up on to the nose as the jaws come together
  const hop = (id, n, from, x, t0) => { const k = clamp((t - t0) / 0.6), to = [x, top - 58 + abs(x - 540) * 0.06]; if (t < t0 || t > 6.2) return; const [px, py] = arcTo(from, to, 190, k); if (k < 1) swimmer(P, id, px, py, "jump", sin(k * PI) * 0.3, n); else swimmer(P, id, to[0], to[1], "stand", 0, n); };
  const wy = waterY(o); hop("h1", 0, [430, wy], 440, 3.62); hop("h2", 1, [500, wy], 640, 3.86); hop("h3", 2, [660, wy], 545, 4.1);
}
const exhale = (t) => { const k = clamp((t - 4.5) / 1.5); return [lerp(700, 420, k) + sin(k * 7) * 60, lerp(775, 690, k) - sin(k * PI) * 60]; };
// lips -> pleats. In screen px; lies on both sides of the join.
const PL = 156, BUR = ["#a03544", "#8c2b3e", "#b64a4e"];
function pleats(P, g, c) {
  if (g <= 0) return; const lens = [], lite = [];
  for (let k = -4; k <= 4; k++) { const d = clamp(g * 1.5 - abs(k) * 0.09), h = lerp(60, 780, ez(d * d)), w = lerp(7, PL * 0.47, ez(d * 1.4 - 0.4)), x = 540 + k * PL - 41 + sin(k * 7) * 26 * (1 - ez(d)), b = sin(k * 3 + 1) * 34 * (1 - ez(d)), e = lerp(0.08, 1, ez(d * 1.6 - 0.6)); lens.push(limb([[x + b, 675 - h], [x, 675], [x - b, 675 + h]], [w * e, w, w * e], { cap: 0 })); if (d > 0.5) lite.push(limb([[x + 47, 675 - h], [x + 47, 675], [x + 47, 675 + h]], 12 * ez(d * 2 - 1))); }
  if (g > 0.3) { P.fill("pleatunder", page, mixAll(HIP, BUR, c), { role: "small", o: ez((g - 0.3) * 2) }); P.cam(540, BOT, 5.2); bellows(P, 6.75, { base: mixAll(HIP, BUR, c), o: ez((g - 0.4) * 2) }); P.cam(540, 675, 1); }
  P.fill("pleatdark", lens, mixAll(["#5a4060", "#6a4e6c"], ["#64182f", "#742038"], c), { role: "fold" });
  if (lite.length) P.fill("pleatlite", lite, mixAll(["#b5a2ad", "#c1b0b8"], ["#e0a45a", "#e9b872"], c), { role: "fold" });
}

// ---------- B. the dance hall, and C. the beach ----------
const R = 330, HC = [540, 430], BOT = HC[1] + R, SK = ["#8f553b", "#7f4932", "#a1664a"], SL = "#4a2323", ROSE = ["#a83e5c", "#93304e", "#bd5570"];
const band = (t) => { // the bellows: how long, how bent, how tall
  const curl = key(t, [[10.55, 0], [12.15, 1]]), full = R * (TAU - 0.56), L = key(t, [[8.7, 300], [9.05, 236], [9.3, 250], [10.6, full]]) , hh = key(t, [[8.7, 130], [9.05, 142], [10.3, 165], [10.9, 150], [12.3, 34]]), arch = key(t, [[9.1, 0], [10.2, 1], [10.7, 0.2], [11, 0]]);
  const turn = t < 12.1 ? 0 : key(t, [[12.1, 0], [12.9, 0.55, 1], [17.5, 5.6, 1]]) - ez((t - 12.1) / 0.8) * 0.0;
  const kap = curl / R, mid = (s) => { const a = s * kap + turn; if (curl < 0.001) { const u = s / (L / 2 + 90); return [540 + s, BOT + arch * (u * u * 150 - 40), arch * u * 0.45]; } const r = 1 / kap, b = s * kap; if (curl > 0.999) return [HC[0] + sin(a) * R, HC[1] + cos(a) * R, -a]; return [540 + sin(b) * r, BOT - (1 - cos(b)) * r, -b]; };
  return { curl, L, hh, mid, arch, turn, train: key(t, [[11.3, 0], [12.5, 1]]) };
};
const on = (B, s, y) => { const [x, yy, a] = B.mid(s); return [x + sin(-a) * -y * -1 * -1 + 0, yy + cos(a) * y].map((v, i) => i ? v : x - sin(a) * y); };
const strap = (B, s0, s1, y0, y1, n = 5) => { const p = []; for (let i = 0; i <= n; i++) p.push(on(B, lerp(s0, s1, i / n), y0)); for (let i = n; i >= 0; i--) p.push(on(B, lerp(s0, s1, i / n), y1)); return { closed: true, pts: p }; };
function bellows(P, t, only) {
  const B = band(t), n = 10, N = B.L > 700 ? 10 : 10, half = B.L / 2, tr = B.train, fan = 1 + B.arch * 0.25, folds = [], lites = [];
  const base = []; for (let i = 0; i <= n * 2; i++) { const s = lerp(-half, half, i / (n * 2)), z = i % 2 ? -10 : 8; base.push([s, z]); }
  const hh = B.hh, body = { closed: true, pts: [...base.map(([s, z]) => on(B, s, -hh - z)), ...base.slice().reverse().map(([s, z]) => on(B, s, hh * fan + z))] };
  if (tr < 0.98) { P.fill("bellows", tr > 0.02 ? strap(B, -half, half, -lerp(hh, 7, tr), lerp(hh, 7, tr), 60) : body, only ? only.base : mixAll(BUR, "#7a4a34", tr), { role: "car", line: "#4e1226", light: false, o: only?.o }); if (only) return; }
  else P.lines("track", [-13, 13].map((y) => ({ closed: true, pts: Array.from({ length: 72 }, (_, i) => on(B, i / 72 * TAU * R, y)) })), "#8a5a35", 5);
  const cars = [["#a03544", "#8c2b3e"], ["#e0a45a", "#d1923f"], ["#2d7f78", "#3b9188"]];
  for (let k = 0; k < n; k++) { const s0 = lerp(-half, half, k / n), d = B.L / n, h = hh * (1 + B.arch * 0.12);
    if (tr < 0.6) { folds.push(strap(B, s0 + d * 0.5, s0 + d * 0.97, -h, h, 4)); lites.push(strap(B, s0 + d * 0.0, s0 + d * lerp(0.08, 0.05, tr), -h, h, 3)); }
  }
  const fo = 1 - ez(tr * 2);
  if (fo > 0.02) { P.fill("pleatdark", folds, ["#64182f", "#742038"], { role: "fold", o: fo }); P.fill("pleatlite", lites, ["#e0a45a", "#e9b872"], { role: "fold", o: fo }); }
  if (tr > 0.02) for (let k = 0; k < n; k++) { const s0 = lerp(-half, half, k / n), d = B.L / n, g = lerp(0.5, 0.9, ez(tr)), jig = sin(t * 13 + k) * 2.5 * tr; P.fill("car" + k, strap(B, s0 + d * (0.5 - g / 2), s0 + d * (0.5 + g / 2), -hh + jig, hh + jig, 5), mixAll(["#64182f", "#742038"], cars[k % 3], ez((tr - 0.22 - ((k * 7) % 10) * 0.045) * 4.5)), { role: "car", o: ez(tr * 9) });
    if (tr > 0.35) P.fill("win" + k, [0.3, 0.5, 0.7].map((u) => strap(B, s0 + d * (u - 0.055), s0 + d * (u + 0.055), -hh * 0.55 + jig, hh * 0.1 + jig, 2)), ["#fbe7ac", "#f6d987"], { role: "small", o: ez((tr - 0.35) * 2) }); }
  for (const s of [-1, 1]) { // casings -> engine and guard's van
    const a = s < 0 ? -half - 92 : half, b = s < 0 ? -half : half + 92, front = s > 0, h2 = lerp(hh + 14, hh * (front ? 1.12 : 1), tr);
    P.fill("case" + s, strap(B, a, b, -h2, h2, 4), mixAll(["#2b2a3f", "#3a3650"], front ? ["#20323f", "#2b4452"] : ["#a03544", "#8c2b3e"], tr), { role: tr > 0.5 ? "car" : "subject", line: "#17121f", light: false });
    if (tr < 0.7) P.fill("keys" + s, front ? [0, 1, 2, 3, 4].flatMap((i) => [0.35, 0.68].map((u) => { const [x, y] = on(B, lerp(a, b, u), lerp(-hh * 0.75, hh * 0.75, i / 4)); return ellipse(x, y, 8, 8); })) : [0, 1, 2, 3, 4, 5].map((i) => strap(B, a + 14, a + 62, lerp(-hh, hh, (i + 0.12) / 6), lerp(-hh, hh, (i + 0.88) / 6), 2)), ["#f6ecd4", "#eadcba"], { role: "small", o: 1 - ez(tr * 1.6) });
    if (front && tr > 0.3) { const q = ez((tr - 0.3) * 1.6); P.fill("chim", strap(B, lerp(a, b, 0.62), lerp(a, b, 0.82), -hh - 30 * q, -hh + 6, 2), ["#20323f", "#2b4452"], { role: "small" }); P.fill("cabin", strap(B, lerp(a, b, 0.05), lerp(a, b, 0.38), -hh - 14 * q, hh, 2), ["#c8483f", "#b33a36"], { role: "small" }); }
  }
  return B;
}
const headTilt = (t) => key(t, [[7, 0.2], [9.2, 0.2], [10.4, 0.1], [11.4, -0.05], [12.4, 0]]) + sin(t * 1.9) * 0.015;
export const mouthC = (t) => key(t, [[13.9, 0], [14.15, 0.06], [14.35, 0], [15.35, 1], [18, 1.04]]);
const MC = [540, 492];
function face(P, t, hole) {
  if (hole) { const Q = P; P = { ...Q, fill: (i, s, c, o = {}) => Q.fill(i, s, c, { ...o, without: hole }), line: Q.line.bind(Q), lines: Q.lines.bind(Q), dots: Q.dots.bind(Q) }; }
  const a = headTilt(t), m = mouthC(t), lift = -10 * m, f = (x, y) => { const c = at(540, 560, 1, a)(x - 540, y - 560); return [c[0], c[1]]; }, drop = 46 * m;
  const skull = blob(flip([[540, 318 + lift], [488, 330 + lift], [456, 380], [452, 440], [468, 494 + drop * 0.5], [500, 530 + drop * 0.9], [540, 542 + drop]], 540));
  const hair = blob(flip([[540, 286 + lift], [470, 296 + lift], [424, 350], [410, 430], [414, 500], [446, 540], [490, 520]], 540));
  P.fill("hair", move(hair, f), ["#2a1a2b", "#3a2236", "#231423"], { role: "subject", line: "#170d1a", light: "#6a3f55" });
  const opts = hole ? { without: hole } : {};
  P.fill("face", move(skull, f), ["#98593d", "#8e533a", "#a36648"], { role: "subject", skin: true, line: SL, free: 0.5, light: "#b97b5a", ...opts });
  P.fill("fringe", move(blob([[462, 392], [478, 330 + lift], [540, 306 + lift], [604, 330 + lift], [620, 396], [590, 362 + lift], [534, 350 + lift], [488, 366 + lift]]), f), ["#2a1a2b", "#3a2236"], { role: "thing", light: false });
  for (const s of [-1, 1]) { const x = 540 + s * 37, y = 428 + lift * 0.6; P.line("lid" + s, move(curve([[x - 17, y - 3 * m], [x, y + 7 - 3 * m], [x + 17, y - 3 * m]]), f), SL, 7); P.line("brow" + s, move(curve([[x - 18, y - 26 - 10 * m - s * 3 * m], [x, y - 32 - 14 * m], [x + 18, y - 26 - 10 * m + s * 3 * m]]), f), "#2a1626", 6.5); P.fill("blush" + s, move(ellipse(540 + s * 56, 462, 20, 13), f), ["#d2604f", "#c75548"], { role: "rub" }); if (m > 0.5) P.lines("cr" + s, [curve([[x + s * 22, y - 8], [x + s * 31, y - 14]]), curve([[x + s * 23, y + 3], [x + s * 33, y + 3]])].map((l) => move(l, f)), SL, 3); }
  P.line("nose", move(curve([[546, 432 + lift], [551, 456 + lift], [538, 462 + lift]]), f), SL, 5.5);
  if (m < 0.04) P.line("mouth", move(curve([[518, 496], [540, 503], [562, 496]]), f), "#6b2230", 7);
}
const mouthShape = (t) => { const m = mouthC(t), y = 478, a = headTilt(t); return move(blob(flip([[540, y], [516, y + 5], [540 - 14 - 18 * m, y + 12 + 26 * m], [540 - 12 - 12 * m, y + 14 + 68 * m], [540, y + 16 + 82 * m]], 540)), (x, yy) => at(540, 560, 1, a)(x - 540, yy - 560)); };
export const front = (t) => { const k = clamp((t - 11.35) / 1.5); if (k <= 0) return null; const r = lerp(20, 1450, k * k * 0.7 + k * 0.3), g = makeRng("surf"), ph = Array.from({ length: 5 }, () => g.range(0, TAU)); return blob(Array.from({ length: 40 }, (_, i) => { const a = i / 40 * TAU, w = sin(a * 3 + ph[0]) * 0.05 + sin(a * 7 + ph[1] + k * 2) * 0.035 + sin(a * 11 + ph[2]) * 0.02; return [HC[0] + cos(a) * r * (1 + w), HC[1] + sin(a) * r * (1 + w)]; })); };
function arms(P, t, B, layer) {
  for (const s of [-1, 1]) { const half = B.L / 2, hold = on(B, s * (half + 70), 0), rest = key(t, [[12.0, 0], [12.7, 1]]), hand = [lerp(hold[0], 540 + s * 235, rest), lerp(hold[1], 330, rest)], sh = [540 + s * 98, 606], el = [lerp(lerp(sh[0], hand[0], 0.5) + s * lerp(38, 60, B.curl), 540 + s * 420, max(rest, 0)), lerp(lerp(sh[1], hand[1], 0.5) + lerp(76, -10, clamp((B.L - 300) / 900)) , 540, rest)];
    const len = Math.hypot(hand[0] - sh[0], hand[1] - sh[1]), th = clamp(400 / (len + 100), 0.62, 1);
    P.fill("arm" + s, limb([sh, el, hand], [64, 52 * th, 38 * th]), SK, { role: "subject", skin: true, line: SL, light: "#b97b5a", open: ellipse(sh[0], sh[1], 46, 40) });
    if (rest < 0.5) P.fill("hand" + s, blob([[hand[0] - 26, hand[1] - 34], [hand[0] + 24, hand[1] - 38], [hand[0] + 30, hand[1] + 28], [hand[0] - 22, hand[1] + 36]]), SK, { role: "subject", skin: true, line: SL, free: 0.5, light: false }); }
}
function musician(P, t) {
  const f = front(t), c = f ? { without: f } : {}, B = band(t);
  if (t < 13) {
    P.fill("chair", [blob([[396, 560], [420, 520], [660, 520], [684, 560], [676, 900], [404, 900]])], ["#c0913f", "#a97a31", "#d4aa58"], { role: "thing", ...c });
    P.fill("gown", blob([[442, 590], [470, 560], [540, 574], [610, 560], [638, 590], [664, 760], [742, 930], [806, 1120], [850, 1262], [700, 1290], [540, 1276], [380, 1290], [230, 1262], [274, 1120], [338, 930], [416, 760]]), ROSE, { role: "subject", line: "#571a35", shade: blob([[620, 900], [760, 940], [850, 1262], [660, 1280]]), inner: [curve([[470, 960], [430, 1110], [410, 1250]]), curve([[560, 980], [566, 1120], [548, 1240]]), curve([[640, 960], [692, 1090], [706, 1220]])], ...c });
  }
  return { B, f };
}
function bather(P, t, clip) {
  const c = clip ? { within: clip } : {}, br = sin(t * 2) * 4, m = mouthC(t);
  P.fill("legs", [limb([[486, 1080], [470, 1230], [476, 1460]], [118, 98, 74]), limb([[596, 1080], [616, 1230], [604, 1460]], [118, 98, 74])], SK, { role: "subject", skin: true, line: SL, light: "#b97b5a", ...c });
  const suit = blob([[424 - br, 700], [540, 720], [656 + br, 700], [648, 850], [630, 960], [664, 1090], [600, 1150], [540, 1166], [480, 1150], [416, 1090], [450, 960], [432, 850]]);
  P.fill("suit", suit, ["#d9622f", "#c65127", "#e67a42"], { role: "subject", line: "#7c2a1c", ...c });
  P.lines("suitstripes", [820, 900, 980, 1060].map((y) => curve([[400, y], [540, y + 22], [680, y]])), "#f7e6c4", 17, { within: clip ? { all: [suit, clip] } : suit });
}
function hatAndTrain(P, t, hole) {
  const cut = hole ? { without: hole } : {};
  const k = ez((t - 11.45) / 1.1), tip = 0;
  if (k > 0.01) {
    const inner = lerp(R - 6, 90, k), outer = R + 46 * k, N = 64, ringPts = (r, rev, w = 0) => Array.from({ length: N + 1 }, (_, i) => { const a = (rev ? N - i : i) / N * TAU; return [HC[0] + cos(a) * (r + sin(a * 9) * w), HC[1] + sin(a) * (r + sin(a * 9) * w)]; });
    P.fill("brim", { closed: true, pts: [...ringPts(outer, 0, 4), ...ringPts(inner, 1, 6)] }, ["#e2b85c", "#d3a548", "#ecca7c"], { role: "brim", parts: [ellipse(...HC, outer, outer)], ...cut });
    P.lines("weave", [0.22, 0.42, 0.62, 0.82].filter((u) => lerp(R, 90, u) > inner).map((u) => ({ closed: true, pts: ringPts(lerp(R - 40, 120, u), 0, 1.5) })), "#a87630", 6, { o: 0.65, kind: "chalk", ...cut });
  }
}
const steam = (t) => { const k = clamp((t - 12.7) / 1.6), a = -0.6 + 0, p0 = [150, 120], q = ez(k); return [lerp(170, 548, q) + sin(k * 6) * 70 * (1 - q), lerp(90, 470, q) - sin(k * PI) * 60]; };

// ---------- D. the last bus ----------
const FH = [900, 930], VIO = ["#2a1c4a", "#352456", "#21153d"];
export const gapeD = (t) => key(t, [[19.95, 0], [20.15, -0.03], [21.0, 1], [22.85, 1], [23.25, 0], [23.33, 0.03], [23.42, 0]]);
const lampOf = (t) => [330 + sin(t * 1.4) * 14, 520 + sin(t * 2.1) * 6];
export const litD = (t) => key(t, [[15.6, 0.04], [17.2, 0.45], [18.2, 0.62], [20.2, 0.75], [21, 1]]);
const fishPt = (g, up) => (x, y) => { const w = smoothstep(20, -260, x), a = up ? 0.6 * g * w : -0.36 * g * w; return [FH[0] + x * cos(a) - y * sin(a), FH[1] + x * sin(a) + y * cos(a)]; };
const smooth01 = (x) => ez(x);
function commuter(P, id, x, y, h, c, { mouth = 0, tilt = 0, step = 0, wide = 1, hat } = {}, L = 1) {
  const f = at(x, y, h / 230, 0), g = at(x, y, h / 230, tilt * 0), hd = (px, py) => { const q = at(4, -168, 1, tilt)(px - 4, py + 168); return f(...q); }, dk = (cs) => mixAll(cs, "#1b1236", 1 - L), sw = sin(step) * 20;
  P.fill(id + "legs", move([limb([[-14, -52], [-14 - sw, -26], [-14 - sw * 1.3, -6]], [22, 19, 17]), limb([[14, -52], [14 + sw, -26], [16 + sw * 1.3, -6]], [22, 19, 17]), limb([[-20 - sw * 1.3, -4], [4 - sw * 1.3, -4]], [15, 13]), limb([[10 + sw * 1.3, -4], [36 + sw * 1.3, -4]], [15, 13])], f), dk(["#2d3a5a", "#24304e"]), { role: "small" });
  P.fill(id + "coat", move(blob([[-22 * wide, -160], [18 * wide, -160], [34 * wide, -112], [44 * wide, -46], [-44 * wide, -44], [-36 * wide, -110]]), f), dk(c), { role: "subject", line: mix(c[0], "#2a1030", 0.6), light: false });
  P.fill(id + "arm", move(limb([[4, -140], [14, -108], [mouth > 0.2 ? 34 : 18, mouth > 0.2 ? -150 : -78]], [22, 20, 15]), f), dk(mixAll(c, "#2a1030", 0.16)), { role: "small" });
  P.fill(id + "hood", move(blob([[-32, -176], [-28, -212], [4, -230], [32, -214], [34, -176], [18, -156], [-20, -154]]), hd), dk(c), { role: "subject", line: mix(c[0], "#2a1030", 0.6), light: false });
  P.fill(id + "face", move(ellipse(14, -186, 18, 22), hd), dk(hat), { role: "small" });
  if (mouth > 0.1) P.fill(id + "mouth", move(ellipse(21, -176, 6 + 3 * mouth, 3 + 9 * mouth), hd), ["#3a1024", "#4a1830"], { role: "small" });
  P.lines(id + "eye", [move(curve([[14, -193], [18, -190 - 2 * mouth], [23, -192]]), hd)], "#2a1024", 3.5);
}
const RC = [["#e9bd2e", "#d9a81f"], ["#d2453a", "#bd352f"], ["#e8e0cc", "#d8cdb4"], ["#e07f2c", "#cc6c1f"]], FC = [["#b9774f", "#a96842"], ["#7a4630", "#6b3a27"], ["#e0b08a", "#d09c74"], ["#9a5c3f", "#8a4e34"]];
function sea(P, t, { rows = true } = {}) {
  const g = gapeD(t), L = litD(t), LF = key(t, [[17.2, 0.1], [19.4, 0.24], [20.9, 1]]), lp = lampOf(t), dk = (cs, k = 1) => mixAll(cs, "#241843", clamp(1 - LF * k));
  if (L > 0.2) { P.fill("halo1", ellipse(lp[0], lp[1] + 10, 400 * L + 60, 380 * L + 60), ["#33405e", "#3d5560", "#2e3560"], { role: "halo", o: L }); P.fill("halo2", ellipse(lp[0], lp[1], 210 * L + 30, 200 * L + 30), ["#5c7b52", "#6d8f4e", "#48664f"], { role: "halo", o: L }); P.fill("halo3", ellipse(lp[0], lp[1], 95 * L + 20, 95 * L + 20), ["#a9c95a", "#93b552"], { role: "halo", o: L }); }
  const U = fishPt(g, true), D = fishPt(g, false), rise = [0, -26 * g];
  const upper = move(blob([[30, 30], [-60, 6], [-200, 4], [-330, 0], [-376, -34], [-362, -104], [-296, -190], [-190, -262], [-60, -330], [120, -372], [330, -360], [420, -330, 1], [420, 80, 1]]), U);
  const lower = move(blob([[60, -20], [-80, 0], [-220, 6], [-340, -2], [-402, -34], [-412, 26], [-350, 96], [-200, 146], [0, 168], [260, 170], [420, 160, 1], [420, -10, 1]]), D);
  const FC1 = dk(["#5a5f52", "#4c5248", "#6d7058"], 0.95), FL = "#171c33";
  P.fill("gullet", union([move(blob([[60, 60], [-120, 10], [-352, -6], [-300, -120], [0, -120], [200, 0]]), U), move(blob([[60, -60], [-120, 0], [-372, 10], [-300, 60], [0, 60]]), D), blob([[FH[0] - 270 * clamp(g * 2), FH[1] - 30], [FH[0] + 60, FH[1] - 80], [FH[0] + 60, FH[1] + 60], [FH[0] - 270 * clamp(g * 2), FH[1] + 40]])]), dk(["#5c1740", "#6d2148", "#470f34"]), { role: "wash" });
  if (g > 0.1) P.fill("ftongue", move(blob([[20, 40], [-120, 14], [-300, 22], [-344, 40], [-280, 66], [-60, 76]]), D), dk(["#b34a68", "#a03c5c"]), { role: "thing", light: false });
  const boarding = [0, 1, 2, 3].map((i) => 20.88 + (3 - i) * 0.3), X = [104, 214, 330, 446], HT = [262, 214, 246, 168], WD = [0.85, 1.25, 1, 0.9];
  const crew = (inside) => { if (rows) for (const i of [0, 1, 2, 3]) { const tb = boarding[i], k = clamp((t - tb) / 1.25); const inn = k > 0.42; if (k >= 1 || inn !== inside) continue; const yt = 18.55 + i * 0.36, y = clamp(sin(clamp((t - yt) / 0.95) * PI) * 1.5), x = X[i] + k * (980 - X[i]), y0 = 1096 - (i % 2) * 10, ramp = smoothstep(540, 760, x) * 70, hopY = abs(sin(k * PI * 4)) * 14 * (k > 0 ? 1 : 0); commuter(P, "c" + i, x, y0 - ramp - hopY, HT[i], RC[i], { mouth: y, tilt: -0.42 * y + (t > 20.1 && k === 0 ? -0.12 : 0), step: k * 26, wide: WD[i], hat: FC[i] }, clamp(L * 1.25)); } };
  crew(true);
  const grow = ez((t - 23.62) / 0.62), teeth = (up) => Array.from({ length: 7 }, (_, i) => { const x = -338 + i * 40 + (up ? 0 : 20), l = (up ? [86, 64, 92, 58, 74, 50, 40] : [70, 96, 60, 84, 54, 62, 36])[i], s = up ? 1 : -1; return { x, l, sh: move(limb([[x, -s * lerp(10, 130, grow)], [x + 1 - grow, lerp(s * l * 0.45, 0, grow)], [x + (i % 2 ? 3 : -3) * (1 - grow), s * lerp(l, 130, grow)]], [lerp(19, 10.6, grow), lerp(15, 10.6, grow), lerp(4, 10.6, grow)], { cap: 0.5 * (1 - grow) }), up ? U : D) }; });
  P.fill("flower", lower, FC1, { role: "subject", line: FL, light: false, shade: blob([[620, 1040], [1100, 1000], [1100, 1120], [640, 1120]]) });
  P.fill("fupper", upper, FC1, { role: "subject", line: FL, light: LF > 0.6 ? "#a9b878" : false });
  const e = U(-150, -168), lid = clamp(g); P.fill("feye", ellipse(e[0], e[1], 40, 38 * (1 - 0.72 * lid)), dk(["#dfe3c4", "#cdd6ae"], 1.1), { role: "wash" }); P.dots("fpupil", [[e[0] - 10, e[1] + 4]], mix("#1b1236", "#2b3230", LF), 15 * (1 - 0.6 * lid)); P.line("flid", curve([[e[0] - 46, e[1] + 2], [e[0] - 10, e[1] - 34 * (1 - lid * 0.8)], [e[0] + 44, e[1] - 6]]), FL, 9);
  P.fill("ffin", blob([[1000, 850], [1100, 790], [1130, 900], [1040, 930]]), dk(["#6d7058", "#7d8064"]), { role: "thing", light: false });
  const br = U(-70, -325); P.line("stalk", curve([[br[0], br[1] + 10], [br[0] - 50, br[1] - 150], [lerp(br[0], lp[0], 0.55), 300], [lp[0] + 40, 330], [lp[0], lp[1] - 30]]), mix("#2a1c4a", "#7c8a56", L), 15, { kind: "stalk" });
  if (grow > 0) P.fill("stripedark", rect(300, 700, 800, 460), ["#231d2b", "#2d2636", "#1c1623"], { role: "wash", o: ez(grow * 1.6) });
  P.fill("tlow", teeth(false).map((q) => q.sh), dk(["#f4eddb", "#e6dcc4"], 1.05), { role: "teeth" }); P.fill("tup", teeth(true).map((q) => q.sh), dk(["#f4eddb", "#e6dcc4"], 1.05), { role: "teeth" });
  crew(false);
  P.glow("lamp", lp[0], lp[1], 330 * L + 60, "#a8e05a", (0.5 * L + 0.12) * (1 - grow));
}
function lampBulb(P, t, pink) { const lp = lampOf(t); P.fill("bulb", blob([[lp[0], lp[1] - 40], [lp[0] + 26, lp[1] - 4], [lp[0] + 20, lp[1] + 26], [lp[0], lp[1] + 36], [lp[0] - 20, lp[1] + 26], [lp[0] - 26, lp[1] - 4]]), mixAll(["#d3ee7c", "#e9f8b4", "#b7dd55"], "#c44f69", pink), { role: "wash" }); }
const busBreath = (t) => { const k = clamp((t - 18.1) / 2.3), x = lerp(150, 640, k); return [x + 20, lerp(560, 800, k) + sin(k * PI * 7) * 34 + 60]; };

// teeth -> stripes. In screen px.
const SP = 140;
// ---------- E. the launderette ----------
export const DR = [385, 770], RD = 195;
const ZE = 7, zW = ["#fdf8ec", "#f7f0e2", "#efe8dc"], ZL = "#6a6470";
const spun = (t) => { const v = key(t, [[24.4, 0], [25.2, 1]]); return { tw: key(t, [[24.25, 0], [25.6, 2.4], [27.2, 3.0], [27.9, 0.6]]), a: t < 24.3 ? 0 : 0.5 * 9 * min(t - 24.3, 0.8) * min(1, (t - 24.3) / 0.8) + 9 * max(0, min(t, 27.1) - 25.1) + (t > 27.1 ? 9 * 0.35 * (1 - Math.exp(-(t - 27.1) / 0.35)) : 0) }; };
function drumStripes(P, t, clip, K) { // K: px of stripe period in E units
  const { tw, a } = spun(t), out = [], RR = 236; for (let i = -7; i <= 7; i++) { const x = i * K, y1 = Math.sqrt(max(0, RR * RR - x * x)); if (y1 < 10) continue; const pts = []; for (let j = 0; j <= 14; j++) { const y = lerp(-y1, y1, j / 14), r = Math.hypot(x, y), th = Math.atan2(y, x) + a + tw * (1 - r / RR); pts.push([DR[0] + cos(th) * r, DR[1] + sin(th) * r]); } out.push(limb(pts, K * 0.53, { cap: 0 })); }
  P.fill("drumdark", clip, ["#231d2b", "#2d2636", "#1c1623"], { role: "wash" }); P.fill("stripes", out, ["#f4eddb", "#e6dcc4"], { role: "teeth", within: clip });
}
export const zebraYawn = (t) => key(t, [[26.0, 0], [26.25, -0.06], [27.0, 1], [27.35, 1], [27.75, 0]]);
function zebra(P, t) {
  const y = zebraYawn(t), look = key(t, [[28.45, 0], [28.65, 1], [29.0, 1], [29.4, 0.9]]), down = key(t, [[27.9, 0], [28.15, 1], [28.4, 1], [28.55, 0]]), ta = key(t, [[27.75, 0], [28.2, 1]]), br = sin(t * 2.2) * 3;
  const a = 0.5 * max(0, y) - 0.42 * down, hx = 800, hy = 400, hf = at(hx, hy, 1, a);
  const torso = blob([[742, 640], [772, 560], [842, 520], [912, 566], [962, 700], [986, 880], [968, 1010], [820, 1030], [716, 1004], [712, 860 + br], [724, 740]]), neck = limb([[846, 640], [858, 520], [hx + 30, hy + 10]], [186, 148, 104]);
  P.fill("mane", limb([[930, 610], [926, 500], [884, 380], [hx + 22, hy - 82]], [30, 52, 50, 30]), ["#d5cdc6", "#c4bbb8", "#e4dcd2"], { role: "thing" });
  P.fill("tail", limb([[968, 960], [1040, 1000], [1060, 1110]], [20, 16, 40]), ["#e9e4da", "#cfc8c4"], { role: "thing", light: false });
  const legs = [limb([[880, 980], [720, 985], [640, 1010]], [150, 118, 92]), limb([[646, 1000], [640, 1110], [646, 1210]], [84, 56, 46])];
  const farLeg = [limb([[880, 960], [760, 955], [700, 980]], [140, 110, 86]), limb([[704, 970], [712, 1100], [722, 1194]], [80, 54, 44])];
  P.fill("zfar", union(farLeg), mixAll(zW, "#b9b4c4", 0.4), { role: "subject", skin: true, line: ZL, light: false });
  P.fill("zhoof1", blob([[696, 1186], [748, 1186], [752, 1222], [682, 1222]]), ["#5a5058", "#4a424c"], { role: "small" });
  const far = blob([[0, 0], [0, 1], [1, 1]].map(([p, q]) => [p, q])); // (placeholder keeps numbering stable)
  // head: skull and long nose looking left; the lower jaw is its own piece
  const face2 = look > 0.02 ? 1 : 0, upper = move(blob([[42, -62], [-10, -84], [-70, -56], [-150, -8], [-196, 26], [-206, 62], [-176, 84], [-120, 74], [-46, 70], [30, 62], [70, 10]]), hf), jw = at(-8, 52, 1, -0.62 * max(0, y)), jaw = move(move(blob([[20, -20], [-60, 6], [-140, 14], [-164, 34], [-140, 58], [-70, 56], [16, 40]]), jw), hf);
  const ears = [move(limb([[26, -70], [40, -118], [30, -160]], [34, 44, 12]), hf), move(limb([[-12, -76], [-16, -122], [-30, -158]], [32, 42, 12]), hf)];
  P.fill("zjaw", jaw, zW, { role: "subject", skin: true, line: ZL, light: false });
  if (y > 0.1) { P.fill("zmouth", move(blob([[14, 40], [-60, 56], [-170, 76], [-150, 66 + 92 * y], [-60, 62 + 60 * y], [6, 56 + 10 * y]]), hf), ["#7a2b46", "#8f3b55"], { role: "wash" }); P.fill("zteeth", move([rect(-176, 70, 46, 22, { round: 6 })], hf), IV, { role: "small" }); P.fill("zjaw2", jaw, zW, { role: "subject", skin: true, line: ZL, light: false }); }
  const whole = union([torso, neck, upper, ...ears]);
  P.fill("zbody", whole, zW, { parts: [torso, neck, upper], role: "subject", skin: true, line: ZL, shade: blob([[900, 600], [990, 860], [970, 1020], [860, 1030], [900, 800]]) });
  P.fill("zmuz", move(blob([[-160, 6], [-198, 28], [-206, 62], [-176, 84], [-140, 76], [-138, 34]]), hf), ["#a89aa4", "#988a96"], { role: "thing", light: false });
  P.dots("znos", [move({ pts: [[-184, 42]] }, hf).pts[0]], "#4a3a48", 13);
  P.fill("zleg", union(legs), zW, { parts: legs, role: "subject", skin: true, line: ZL, light: false });
  P.fill("zhoof2", blob([[620, 1200], [674, 1200], [680, 1238], [608, 1238]]), ["#5a5058", "#4a424c"], { role: "small" });
  const tow = blob([[716, 880], [840, 860], [976, 880], [992, 1016], [880, 1050], [700, 1064], [690, 960]]);
  if (ta > 0) tartan(P, ta, union([torso, neck, upper]), union(legs), hf);
  P.fill("towel", tow, ["#d94a38", "#c63c30", "#e6654c"], { role: "subject", line: "#7a1d1f", inner: [curve([[760, 900], [752, 980], [740, 1050]]), curve([[860, 890], [866, 970], [860, 1040]])] });
  P.fill("zarm", union([limb([[790, 640], [742, 800], [650, 880]], [92, 72, 50])]), zW, { role: "subject", skin: true, line: ZL, light: false, open: ellipse(800, 640, 64, 56) });
  if (ta > 0.3) P.lines("tarm", [curve([[690, 810], [740, 850]]), curve([[730, 720], [790, 760]]), curve([[800, 650], [710, 860]])], "#b8322e", 9, { within: limb([[790, 640], [742, 800], [650, 880]], [92, 72, 50]), o: ez(ta) });
  P.fill("zhoof3", blob([[618, 862], [662, 850], [676, 892], [628, 912]]), ["#5a5058", "#4a424c"], { role: "small" });
  // eye: shut in the yawn, then down at itself, then straight at us
  const E = (x, yy) => move({ pts: [[x, yy]] }, hf).pts[0], ey = E(-48, -14);
  if (y > 0.35) P.line("zeye", move(curve([[-68, -14], [-48, -4], [-26, -18]]), hf), "#3a2f3c", 7); else { P.dots("zeye", [ey], "#352a38", 17); P.line("zlid", move(curve([[-70, -14 - 4 * look], [-50, -30 + 10 * (1 - look)], [-24, -20]]), hf), "#3a2f3c", 6); }
  P.line("zglass", move(ellipse(-50, -12, 33, 31), hf), "#a9742f", 5); P.line("zglass2", move(curve([[-18, -16], [30, -34]]), hf), "#a9742f", 5);
  P.fill("zcheek", move(ellipse(-18, 34, 26, 16), hf), ["#eda08e", "#e39080"], { role: "rub" });
}
function tartan(P, k, body, leg, hf) {
  const v = ez(k), a = [], b = [], cc = []; for (let i = 0; i < 9; i++) { const y = 500 + i * 62; a.push(curve([[660, y + 26], [840, y], [1010, y + 30]])); } for (let i = 0; i < 6; i++) b.push(curve([[742 + i * 52, 1040], [748 + i * 46, 760], [780 + i * 34, 560], [770 + i * 30, 330]]));
  for (let i = 0; i < 5; i++) { cc.push(move(curve([[-170 + i * 46, -110], [-150 + i * 46, 100]]), hf)); } const e = [move(curve([[-230, 34], [-100, 10], [60, -10]]), hf), move(curve([[-150, 60], [0, 40], [80, 34]]), hf)];
  P.lines("tar1", [...a, ...e], "#2f6a4f", 20, { within: body, to: v, o: 0.85 }); P.lines("tar2", [...b, ...cc], "#c23a32", 18, { within: body, to: v, o: 0.85 }); P.lines("tar3", [...a, ...e].map((l) => move(l, (x, y) => [x, y + 22])), "#e8b53c", 6, { within: body, to: v });
  P.lines("tar4", [0, 1, 2, 3].map((i) => curve([[690 + i * 44, 920], [690 + i * 44, 1060]])).concat([0, 1, 2].map((i) => curve([[600, 1060 + i * 52], [690, 1066 + i * 52]]))), "#c23a32", 14, { within: leg, to: v, o: 0.85 }); P.lines("tar5", [curve([[620, 990], [860, 960]]), curve([[620, 1030], [860, 1010]]), curve([[646, 1000], [646, 1210]])], "#2f6a4f", 14, { within: leg, to: v, o: 0.85 });
}
function laundry(P, t) {
  const open = key(t, [[27.3, 0], [27.65, 1]]), hole = ellipse(DR[0], DR[1], RD, RD), shake = t < 27.2 ? sin(t * 38) * 2.5 : 0;
  const gone = key(t, [[27.7, 0], [28.1, 1]]);
  P.fill("machine", blob([[118 + shake, 470, 1], [380, 462], [650 + shake, 470, 1], [660 + shake, 800], [652 + shake, 1100, 1], [116 + shake, 1104, 1], [108 + shake, 800]]), ["#f0cf6b", "#e5bd52", "#f6de90"], { role: "subject", line: "#96692a", shade: blob([[560, 700], [660, 700], [655, 1100], [480, 1100]]), without: ellipse(DR[0], DR[1], RD - 6, RD - 6) });
  P.fill("knobs", [ellipse(200, 528, 24, 24), ellipse(268, 528, 24, 24), rect(420, 506, 170, 42, { round: 10 })], ["#d94a38", "#c63c30"], { role: "small" });
  P.fill("rim", { closed: true, pts: [...ellipse(DR[0], DR[1], RD + 32, RD + 32).pts, ellipse(DR[0], DR[1], RD + 32, RD + 32).pts[0], ellipse(DR[0], DR[1], RD - 4, RD - 4).pts[0], ...ellipse(DR[0], DR[1], RD - 4, RD - 4).pts.slice().reverse()] }, ["#e9e6dc", "#d5d6d2", "#f6f3ea"], { role: "brim" });
  P.fill("bench", [rect(560, 1040, 560, 44, { round: 12 }), rect(930, 1080, 44, 140)], ["#8a5a3c", "#9b6a48"], { role: "thing" });
  if (gone < 1) drumStripes(P, t, gone > 0.02 ? ellipse(DR[0], DR[1], RD * (1 - gone * 0.999), RD * (1 - gone * 0.999)) : hole, SP / 4.4);
  return { open, hole, gone };
}
const door = (P, o) => { const rx = (RD + 12) * cos(o * 2.0), cx = DR[0] - (RD + 12) + rx * 1; if (o < 0.02) return; const e = ellipse(cx, DR[1], max(8, abs(rx)), RD + 14); P.line("door", e, "#cfd0cc", 22, { kind: "rim" }); P.line("doorglint", curve([[cx - abs(rx) * 0.3, DR[1] - 110], [cx + abs(rx) * 0.2, DR[1] - 40]]), "#ffffff", 9, { o: 0.8 }); };
function ribbons(P, t) { for (let i = 0; i < 6; i++) { const k0 = clamp((t - 27.62 - i * 0.05) / 0.55), a = max(0, k0 * 1.5 - 0.5), b = min(1, k0 * 1.5); if (b <= a || k0 <= 0 || k0 >= 1) continue; const q = (u) => [lerp(DR[0], 850, u) + sin(u * TAU + i) * 50, lerp(DR[1], 720 + (i - 3) * 60, u) - sin(u * PI) * (330 + i * 34)]; P.fill("rib" + i, limb(Array.from({ length: 9 }, (_, j) => q(lerp(a, b, j / 8))), Array.from({ length: 9 }, (_, j) => 30 * sin(PI * (j + 0.6) / 9.2))), [["#2d2636", "#231d2b"], ["#c23a32", "#a92f2c"], ["#2f6a4f", "#255a42"]][i % 3], { role: "small" }); } }
const machineBreath = (t) => { const k = clamp((t - 25.5) / 0.75); return t < 27.4 ? [lerp(430, 610, k), lerp(560, 440, k) - sin(k * PI) * 90] : [lerp(600, DR[0], ez((t - 28.2) / 1.0)), lerp(470, DR[1], ez((t - 28.2) / 1.0)) - sin(clamp((t - 28.2) / 1.0) * PI) * 150]; };

// ---------- still places, painted once ----------
export const PLACES = {
  river: { box: [0, 0, W, H], paint(P) { P.ground("sky", blob([[-40, -40, 1], [W + 40, -40, 1], [W + 40, 880, 1], [560, 860], [-40, 890, 1]]), ["#f3b79c", "#f6c9a6", "#eca093", "#f8d9b4"], { angle: 0.3 }); P.ground("river", blob([[-40, 880, 1], [300, 862], [700, 876], [W + 40, 860, 1], [W + 40, H + 40, 1], [-40, H + 40, 1]]), ["#5fa79c", "#4c9490", "#7dbcab"], { angle: 0.03, busy: 0.5 }); } },
  hall: { box: [-60, -60, W + 120, H + 120], paint(P) { P.ground("wall", blob([[-100, -100, 1], [W + 100, -100, 1], [W + 100, 1040, 1], [-100, 1040, 1]]), ["#1f5f4e", "#28705a", "#17493f", "#367d63"], { angle: 1.4 }); P.ground("floor", blob([[-100, 1030, 1], [540, 1016], [W + 100, 1034, 1], [W + 100, H + 100, 1], [-100, H + 100, 1]]), ["#7b4b2c", "#91592f", "#66402b"], { angle: 0.04, busy: 0.5 }); P.fill("curtain", [blob([[-100, -100, 1], [150, -100, 1], [120, 300], [60, 640], [110, 1040, 1], [-100, 1050, 1]]), blob([[W + 100, -100, 1], [930, -100, 1], [960, 300], [1020, 640], [970, 1040, 1], [W + 100, 1050, 1]])], ["#8f2f44", "#772438", "#a2424f"], { role: "thing" }); } },
  beach: { box: [-60, -60, W + 120, H + 120], paint(P) { P.ground("sand", page, ["#ecc98e", "#e4b978", "#f2d8a6", "#dba86c"], { angle: 0.5 }); P.ground("sea", blob([[W + 80, 520, 1], [960, 640], [900, 820], [930, 1000], [850, 1180], [880, H + 80, 1], [W + 80, H + 80, 1]]), ["#3fa9a8", "#58bdb2", "#2f8f9b"], { angle: 1.3, busy: 0.6 }); P.line("foam", curve([[1090, 510], [950, 640], [888, 820], [918, 1000], [838, 1180], [866, 1400]]), "#fff9ea", 18, { kind: "chalk" });
    for (const [i, x, y, c] of [[0, 120, 1010, "#d2453a"], [1, 230, 1200, "#f4efe0"], [2, 90, 780, "#2d7f78"], [3, 300, 940, "#e58a2c"]]) { P.fill("sh" + i, ellipse(x - 52, y + 34, 58, 26, 0.5), ["#8f8aa8", "#a39ab0"], { role: "wash", o: 0.7 }); P.fill("par" + i, ellipse(x, y, 46, 44), [c, mix(c, "#ffffff", 0.2)], { role: "thing" }); P.lines("parl" + i, [0, 1, 2].map((k) => curve([[x - 42 * cos(k), y - 40 * sin(k)], [x + 42 * cos(k), y + 40 * sin(k)]])), mix(c, "#4a2323", 0.35), 4); } } },
  deep: { box: [-420, -520, 1900, 2400], paint(P) { P.ground("water2", blob([[-460, -560, 1], [1520, -560, 1], [1520, 1130, 1], [-460, 1130, 1]]), VIO, { angle: 1.2 }); P.ground("bed", blob([[-460, 1096, 1], [200, 1080], [700, 1100], [1520, 1084, 1], [1520, 1920, 1], [-460, 1920, 1]]), ["#3f3163", "#4c3b6e", "#322554"], { angle: 0.06, busy: 0.5 }); } },
  laundry: { box: [-60, -60, W + 120, H + 120], paint(P) { P.ground("tiles", blob([[-100, -100, 1], [W + 100, -100, 1], [W + 100, 1110, 1], [-100, 1110, 1]]), ["#4fa7a6", "#63b6b0", "#3f9499", "#7cc4b8"], { angle: 0.2 }); P.ground("lino", blob([[-100, 1100, 1], [540, 1090], [W + 100, 1104, 1], [W + 100, H + 100, 1], [-100, H + 100, 1]]), ["#e8dcc0", "#d9c9a6", "#f1e8d2"], { angle: 0.05 }); P.fill("tube", limb([[180, 130], [900, 116]], 34), ["#fffdf0", "#f7f4dc"], { role: "thing" }); P.fill("window", rect(690, 190, 300, 60), ["#4fa7a6", "#63b6b0"], { role: "wash", o: 0.01 }); } },
};

// ---------- the film ----------
/** The state of the camera: which world, its middle and its zoom. Worlds lie inside one another, so a dive never cuts. */
export function draw(P, t0) {
  let t = ((t0 % LEN) + LEN) % LEN; if (t > 30.55) t -= LEN; // the hippo's take begins before zero
  const cam = (x, y, z) => P.cam(x, y, z), bg = (n, o) => P.place(n, o);
  if (t < 6.75) { // A
    const z = t < 4.4 ? zoomKey(t, [[-1.45, 4.35], [-0.12, 1], [0.6, 1], [2.2, 1.045], [4.3, 1]]) : zoomKey(t, [[5.05, 1], [6.35, 3.2]]), k = t < 4.4 ? (t < 0 ? clamp((z - 1) / 3) : 0) : ez((t - 5.05) / 1.3);
    cam(540, lerp(675, t < 4.4 ? 850 : 745, k), z); if (z < 3) bg("river"); hippo(P, t); if (t > 4.4) breath(P, t, exhale, { o: key(t, [[4.45, 0], [4.7, 1], [6.1, 1], [6.5, 0]]), w: 14 });
    P.cam(540, 675, 1); pleats(P, clamp((t - 5.45) / 1.3), ez((t - 6.0) / 0.75));
  } else if (t < 12.95) { // B, flowing into C
    const z = zoomKey(t, [[6.8, 5.2], [8.25, 1], [12.3, 1], [13.2, 1.06]]), cy = lerp(BOT, 675, clamp((5.2 - z) / 4.2)); cam(540, t < 8.25 ? cy : key(t, [[11.5, 675], [13.2, 640]]), z);
    const f = front(t); if (z < 5) bg("hall"); if (f) bg("beach", { within: f });
    if (z < 3.3 && t < 12.9) { const dots = Array.from({ length: 16 }, (_, i) => { const a = i * 2.39 + t * 0.16, r = 180 + ((i * 97) % 520); return [540 + cos(a) * r, 420 + sin(a) * r * 0.75]; }); P.dots("mirror", dots.filter(([x, y]) => !f || Math.hypot(x - HC[0], y - HC[1]) > lerp(20, 1500, clamp((t - 11.35) / 1.5) ** 1.5) ), "#f3e3a2", 24, { o: 0.75 }); }
    const { B } = musician(P, t); if (f) { bather(P, t, f); P.line("surf", f, "#fffaf0", 30, { kind: "chalk" }); } if (B.curl > 0.02) arms(P, t, B); hatAndTrain(P, t); P.fill("neck", limb([[540, 520], [540, 600]], [74, 88]), mixAll(SK, "#5a2a2c", 0.2), { role: "thing", light: false, ...(t > 11.5 ? { opacity: 1 } : {}) , skip: t > 12.2 }); face(P, t); if (B.curl <= 0.02) arms(P, t, B); bellows(P, t);
    if (t > 7.6 && t < 9.4) breath(P, t, (q) => { const k = clamp((q - 7.6) / 1.4); return [lerp(-120, 540, ez(k)), lerp(300, 740, ez(k * k)) + sin(k * 8) * 50]; }, { o: key(t, [[7.6, 1], [8.9, 1], [9.2, 0]]) });
    if (t > 12.6) breath(P, t, steam, {});
  } else if (t < 17.55) { // C, and down her throat into D
    const K = 0.047, z = zoomKey(t, [[12.95, 1.045], [13.2, 1.06], [15.3, 1.1], [17.55, 1 / K]]), k = clamp(Math.log(z / 1.1) / Math.log(1 / K / 1.1)), M = [540, 522 - 0], cx = 540, cy = lerp(640, M[1], ez(k * 1.6)); cam(cx, cy, z); if (z < 2.6) bg("beach");
    if (z < 2.6) { const B = band(t); bather(P, t); arms(P, t, B); }
    const hole = mouthC(t) > 0.04 ? mouthShape(t) : null;
    if (hole && z > 2.6) { P.under(() => { cam(400 + (cx - M[0]) / K, 700 + (cy - M[1]) / K, z * K); bg("deep"); sea(P, t); lampBulb(P, t, key(t, [[15.7, 1], [16.7, 0]])); }); cam(cx, cy, z); }
    if (z < 23) { hatAndTrain(P, t, hole && z > 2.6 ? hole : null); if (z < 2.6) bellows(P, t); }
    face(P, t, hole && z > 2.6 ? hole : null);
    if (hole) { const m = mouthC(t), dim = 1 - clamp((z - 2.6) / 4); if (z <= 2.6) { P.fill("hole", hole, ["#1b1236", "#2a1536"], { role: "wash" }); const u = [400 + 0, 0], lp = lampOf(t), q = [M[0] + (lp[0] - 400) * K, M[1] + (lp[1] - 700) * K]; P.fill("uv", limb([[q[0], q[1] - 12], [q[0], q[1]]], [3, 5]), ["#c44f69", "#b7dd55"], { role: "small", within: hole }); }
      if (z < 9) { P.fill("tonguec", blob([[510, 600], [514, 558 + 6 * (1 - m)], [540, 550], [566, 558], [570, 600]]), mixAll(["#c4566a", "#b3475e"], "#1b1236", 0.25), { role: "wash", within: hole, o: 1 - clamp((z - 4) / 4) }); P.fill("teethc", blob([[508, 470], [572, 470], [562, 488 + 2 * m], [540, 491], [518, 488]]), ["#f6ecd4", "#eadcba"], { role: "wash", within: hole, o: 1 - clamp((z - 5) / 4) }); }
      P.line("lips", hole, "#8c2f3c", 6 * min(3, z ** 0.5)); }
    if (t < 14.6) breath(P, t, steam, { o: key(t, [[14.2, 1], [14.5, 0]]) });
  } else if (t < 24.3) { // D, then into the teeth
    const z = zoomKey(t, [[17.55, 1], [18.9, 1.17], [23.1, 1.17], [24.1, ZE]]), k = ez((t - 23.1) / 0.8), cx = lerp(key(t, [[17.55, 400], [18.9, 492]]), 682, k), cy = lerp(key(t, [[17.55, 700], [18.9, 745]]), 930, k); cam(cx, cy, z);
    P.under(() => { bg("deep"); sea(P, t); if (z < 4) lampBulb(P, t, 0); });
    if (t > 18.0 && t < 20.6) breath(P, t, busBreath, { o: key(t, [[18.0, 0], [18.3, 1], [20.2, 1], [20.5, 0]]), r: 28 });
  } else { // E, then into the drum
    const zin = 195 * 4.6, z = t < 28.6 ? zoomKey(t, [[24.35, 4.4], [25.75, 1]]) : zoomKey(t, [[28.95, 1], [30.55, 4.65]]), k = t < 28.6 ? clamp(Math.log(z) / Math.log(4.4)) : ez(clamp(Math.log(z) / Math.log(4.65)) * 1.4); cam(lerp(540, DR[0], k), lerp(675, DR[1], k), z);
    const q = 0.935, hole = ellipse(DR[0], DR[1], RD, RD); if (z < 4.3) bg("laundry");
    if (t > 27.6) { P.sub(at(DR[0] - 540 * q, DR[1] - 850 * q, q), () => hippo(P, -1.45, { inside: ellipse(540, 850, RD / q + 2, RD / q + 2) })); }
    const s = laundry(P, t); door(P, s.open); if (z < 3.2) zebra(P, t); ribbons(P, t);
    if (t > 25.4 && t < 26.6) breath(P, t, machineBreath, { o: key(t, [[25.4, 0], [25.6, 1], [26.3, 1], [26.6, 0]]) }); if (t > 28.2 && t < 29.4) breath(P, t, machineBreath, { o: key(t, [[28.2, 0], [28.4, 1], [29.1, 1], [29.35, 0]]) });
  }
}
