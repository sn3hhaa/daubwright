// Give It a Minute. A giraffe, a very cold bottle, and a long way down. World px: ground at y 0, up is negative.
import { blob, clamp, curve, ellipse, lerp, limb, inside, makeRng, mix, quadruped, rect, smoothstep, union } from "./engine/index.js";
export const W = 1080, H = 1350, LEN = 20;
const { sin, cos, PI, max, min, abs } = Math, TAU = PI * 2, ez = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const key = (t, l) => { if (t <= l[0][0]) return l[0][1]; for (let i = 1; i < l.length; i++) if (t < l[i][0]) { const [a, u] = l[i - 1], [b, v, lin] = l[i], k = (t - a) / (b - a); return u + (v - u) * (lin ? k : ez(k)); } return l.at(-1)[1]; };
const zk = (t, l) => Math.exp(key(t, l.map(([a, z, q]) => [a, Math.log(z), q])));
const at = (dx, dy, k = 1, r = 0) => (x, y) => [dx + (x * cos(r) - y * sin(r)) * k, dy + (x * sin(r) + y * cos(r)) * k];
const mv = (s, f) => Array.isArray(s) ? s.map((q) => mv(q, f)) : { closed: s.closed, pts: s.pts.map(([x, y]) => f(x, y)) };
const mixA = (c, to, k) => c.map((q) => mix(q, to, k));
const dusk = (t) => key(t, [[0, 0], [4.5, 0.15], [9, 0.42], [13.5, 0.7], [17, 1]]);
const COAT = ["#f0c77e", "#e5b565", "#f6d79c"], PATCH = ["#b8682f", "#a55a29", "#c67a3c"], GL = "#7a3f1e", MUZ = ["#d9a56a", "#c99158"];

// ---------- the bottle: base at (0, 0), 700 tall ----------
const half = [[0, 0], [118, 0, 1], [132, -30], [134, -330], [122, -400], [66, -500], [50, -560], [50, -650, 1], [58, -656, 1], [58, -696, 1], [0, -700]];
const GLASS = blob([...half, ...half.slice(1, -1).reverse().map(([x, y, c]) => (c ? [-x, y, 1] : [-x, y]))]);
export function bottle(P, id, x, y, { k = 1, r = 0, level = 1, t = 0, wet = 1, glow = 1 } = {}) {
  const f = at(x, y, k, r), glass = mv(GLASS, f), c = { within: glass };
  P.fill(id + "glass", glass, ["#bfe0d2", "#a7d2c8", "#d6ede0"], { role: "wash" });
  const pts = glass.pts.map((p) => p[1]), top = min(...pts), bot = max(...pts), surf = lerp(bot, top + 90 * k * abs(cos(r)), level);
  if (level > 0.02) { P.fill(id + "drink", rect(x - 900 * k, surf, 1800 * k, bot - surf + 60), ["#f29a26", "#ee8318", "#f8b545"], { role: "wash", ...c }); P.fill(id + "lit", mv(blob([[-20, -40], [84, -60], [96, -300], [50, -420], [-10, -380], [-40, -200]]), f), ["#fcd36a", "#f9c04c"], { role: "wash", within: { all: [glass, rect(x - 900 * k, surf, 1800 * k, bot - surf + 60)] }, o: 0.75 * glow });
    const b = []; for (let i = 0; i < 9; i++) { const q = (t * (0.22 + (i % 3) * 0.06) + i * 0.137) % 1, yy = lerp(bot - 40 * k, surf + 12, q); b.push([x + sin(i * 2.4 + q * 5) * 84 * k * (1 - q * 0.5), yy]); } P.dots(id + "fizz", b, "#fff3cf", 15 * k, { ...c }); }
  if (level > 0.02) P.fill(id + "core", mv(ellipse(26, -330, 58, 150), f), ["#fff1b0", "#ffe08a"], { role: "halo", within: glass, o: 0.8 * glow * min(1, level * 2) });
  P.fill(id + "label", mv(blob([[-134, -96, 1], [0, -84], [134, -96, 1], [134, -286, 1], [0, -274], [-134, -286, 1]]), f), ["#fbf1da", "#f3e5c6"], { role: "thing", ...c });
  P.fill(id + "rings", [mv(ellipse(-34, -150, 26), f), mv(ellipse(20, -190, 19), f), mv(ellipse(-8, -238, 12), f)], ["#d8325a", "#c22950"], { role: "small" });
  P.line(id + "edge", glass, "#2e7f78", 8 * k ** 0.4, { kind: "rim" }); P.lines(id + "shine", [curve([[-98, -60], [-104, -200], [-98, -340]]), curve([[-78, -396], [-38, -496], [-32, -610]])].map((q) => mv(q, f)), "#fffdf2", 13 * k ** 0.4);
  if (wet) { const g = makeRng("dew"), d = []; for (let i = 0; i < 26; i++) { const u = g(), side = g.range(-1, 1), run = i % 5 === 0 ? (t * 60 + i * 40) % 330 : 0, yy = -30 - u * 520 + run; d.push(f(side * (yy < -400 ? 60 : 118), min(-14, yy))); } P.dots(id + "dew", d, "#f4fffa", 15 * k); }
  return f;
}

// ---------- the giraffe ----------
let coatNow = null;
const SH = [2850, -4700];
export const headAt = (t) => { // the joint where head meets neck, and the head's tilt (0 level, positive lifts the nose)
  const up = key(t, [[2.75, 0], [5.0, 1]]), a = key(t, [[0, -0.5], [2.75, -0.5], [4.7, 0], [5.0, 0.05], [5.45, 0.5], [6.5, 0.5], [6.95, 0], [12.6, 0], [13.2, 0.12], [13.75, 0.3], [13.92, -0.1], [14.4, -0.04], [15.2, 0]]), nod = key(t, [[13.75, 0], [13.9, 90], [14.2, 0]]);
  return { x: lerp(1330, 1450, up), y: lerp(-1980, -10350, up) + nod, a, up };
};
const spine = (h) => { const m = [lerp(2350, 2150, h.up), lerp(-5000, -7600, h.up)], n = [lerp(1750, 1560, h.up), lerp(-3400, -9200, h.up)]; return curve([[SH[0] + 260, SH[1] + 700], SH, m, n, [h.x + 60, h.y + 40]]).pts; };
export const lumpAt = (t) => t < 6.3 ? null : t < 9.05 ? { s: key(t, [[6.3, 1.02], [6.7, 0.93], [8.9, 0.06, 1], [9.05, 0]]), a: 1 } : t < 11.35 ? null : t < 13.25 ? { s: key(t, [[11.35, 0.04], [13.05, 0.95], [13.25, 1.02]]), a: 1.25 } : null;
function neck(h, t) {
  const p = spine(h), N = p.length, L = lumpAt(t), pt = (u) => { const k = clamp(u) * (N - 1), i = min(N - 2, Math.floor(k)), q = k - i; return [lerp(p[i][0], p[i + 1][0], q), lerp(p[i][1], p[i + 1][1], q)]; };
  const wide = (u) => lerp(1250, 520, clamp(u * 1.25) ** 0.6) + (L ? 1000 * L.a * lerp(0.12, 1, ez((L.s - 0.03) / 0.22)) * Math.exp(-(((u - L.s) / 0.055) ** 2)) : 0);
  const nrm = (u) => { const a = pt(u - 0.02), b = pt(u + 0.02), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; };
  const on = (u, v) => { const c = pt(u), n = nrm(u), w = wide(u) / 2; return [c[0] + n[0] * v * w, c[1] + n[1] * v * w]; }; // v -1 back, 1 front
  const us = Array.from({ length: 61 }, (_, i) => i / 60), shape = { closed: true, pts: [...us.map((u) => on(u, 1)), ...us.slice().reverse().map((u) => on(u, -1))] };
  return { on, shape, nrm };
}
function patches(on, u0, u1, rows, cols, seed) { const g = makeRng(seed), out = []; for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const u = lerp(u0, u1, (i + 0.5 + (j % 2) * 0.4) / rows), v = lerp(-0.86, 0.86, (j + 0.5) / cols), du = (u1 - u0) / rows * 0.39, dv = 0.86 / cols * 0.8, q = Array.from({ length: 6 }, (_, k) => { const a = k / 6 * TAU, r = g.range(0.78, 1.1); return [...on(u + cos(a) * du * r, clamp(v + sin(a) * dv * r, -0.97, 0.97)), k % 2]; }); out.push(blob(q)); } return out; }
function giraffeBody(P, t) {
  const rum = t > 9.0 && t < 11.4 ? sin(t * 26) * 60 * key(t, [[9.0, 1], [9.7, 0.2], [10.7, 0.2], [11.2, 1.3]]) : 0, puff = key(t, [[8.95, 0], [9.2, 1], [11.2, 1.15], [11.6, 0]]) * 260;
  const leg = (x, far, s) => limb([[x, -3300], [x + 60, -1750], [x - 10, -260]], [560, 330, 230]), hoof = (x) => blob([[x - 150, -270, 1], [x + 130, -270, 1], [x + 160, 0, 1], [x - 190, 0, 1]]);
  P.fill("tail", limb([[5480, -4300], [5800, -3500], [5700, -2700]], [120, 90, 240]), PATCH, { role: "thing", light: false });
  P.fill("legsfar", [leg(3300), leg(5250)], mixA(COAT, "#a86f5a", 0.45), { role: "thing", light: false }); P.fill("hooffar", [hoof(3290), hoof(5240)], ["#6a3a2c", "#5a3026"], { role: "small" });
  const body = blob([[2350, -4900], [2900, -5250], [4000, -4900], [5200, -4500], [5560, -4050], [5400, -3300], [4700, -3050 + puff + rum], [3700, -2950 + puff * 1.3 - rum], [2700, -3150 + puff * 0.4], [2320, -3900]]);
  P.fill("legs", [leg(2750), leg(4800)], COAT, { role: "subject", line: GL, light: false }); P.fill("hoof", [hoof(2740), hoof(4790)], ["#6a3a2c", "#5a3026"], { role: "small" });
  const nk = neck(headAt(t), t), rest = neck(headAt(t), 0), hump = blob([rest.on(0.36, -0.85), rest.on(0.24, -1.12), rest.on(0.13, -1.75), [3750, -4990], [4500, -4740], [4300, -4200], [3200, -4000], rest.on(0.1, 0)]), coat = union([body, hump, nk.shape], { detail: 2600, name: "coat" });
  coatNow = coat; P.fill("gcoat", coat, COAT, { role: "subject", line: GL, parts: [body, nk.shape] }); P.fill("chest", blob([[2380, -4700], [2700, -4500], [2900, -3900], [2700, -3300], [2360, -3700]]), ["#ffd98a", "#ffc861"], { role: "halo", raw: 1, o: 0.6, within: coat });
  const bon = (u, v) => [lerp(2600, 5350, u), lerp(-5000 + u * 480, -3150 + (puff + rum) * sin(u * PI) , (v + 1) / 2)]; P.fill("bodypatch", patches(bon, 0.02, 0.98, 6, 4, "bp").filter((q) => { const m = q.pts.reduce((a, p) => [a[0] + p[0] / q.pts.length, a[1] + p[1] / q.pts.length], [0, 0]); return !inside(nk.shape, ...m); }), PATCH, { role: "patch", within: coat });
}
function tongueTip(t) { const lick = sin(t * 5) * 60; return t < 1.0 ? [key(t, [[0.35, 240], [1.0, 210]]) + lick, key(t, [[0.3, -1500], [1.0, -640]])] : null; }
export function bottleAt(t) { // before the tongue lifts it, with the tongue, and at her lips
  const h = headAt(t), lip = lipOf(h), hold = [lip[0] - 60, lip[1] + 760];
  if (t < 2.55) return { x: 0, y: -170, r: 0 };
  const g = ez((t - 2.55) / 0.35), sw = sin((t - 2.55) * 3) * 0.12 * (1 - ez((t - 4.4) / 0.6)) * g, tip = key(t, [[4.75, 0], [5.45, 1]]);
  const a = { x: lerp(0, hold[0], g) + sw * 300, y: lerp(-170, hold[1], g), r: sw }, rr = 2.35, nx = lip[0] - sin(rr) * -640 * 1 , ny = lip[1] + cos(rr) * 640; // upside down, its mouth in hers
  return { x: lerp(a.x, lip[0] - 640 * sin(rr) + 0, tip), y: lerp(a.y, ny, tip) - sin(tip * PI) * 160, r: lerp(a.r, rr, tip), tip };
}
const HK = 1.0, headF = (h) => at(h.x, h.y, HK, h.a);
const lipOf = (h) => headF(h)(-1330, 250);
function giraffeHead(P, t, front) {
  const h = headAt(t), f = headF(h), cheek = key(t, [[5.6, 0], [6.0, 0.7], [6.3, 0.5], [6.5, 0], [13.05, 0], [13.45, 1.25], [13.75, 1.35], [13.86, 0]]), jaw = key(t, [[5.0, 0], [5.4, 0.1], [6.2, 0.1], [6.45, 0], [13.8, 0], [13.88, 0.12], [14.2, 0]]), cross = key(t, [[13.0, 0], [13.4, 1], [13.8, 1], [14.0, 0.5], [14.6, 0.9], [15, 0]]), shut = (t > 5.5 && t < 6.7) || (t > 13.82 && t < 14.0) || (t > 14.62 && t < 14.76) || (t > 7 && t < 7.4) ? 1 : 0;
  const wob = cheek > 1 ? sin(t * 50) * 14 : 0;
  P.fill("earfar", mv(limb([[120, -260], [420, -420], [640, -400]], [150, 190, 40]), f), mixA(COAT, "#a86f5a", 0.3), { role: "thing", light: false });
  P.fill("horn", [mv(limb([[40, -330], [20, -620], [10, -700]], [110, 90, 150]), f), mv(limb([[-120, -330], [-150, -590], [-160, -670]], [100, 84, 140]), f)], ["#a55a29", "#8d4a22"], { role: "thing" });
  P.fill("jaw", mv(mv(blob([[0, 60], [-60, 260], [-560, 330 + cheek * 110 + wob], [-1080, 330], [-1270, 300], [-1290, 220], [-900, 190], [-300, 40]]), at(0, 0, 1, -jaw)), f), MUZ, { role: "subject", line: GL, light: false });
  const skull = blob([[190, -120], [60, -330], [-180, -370], [-430, -250], [-800, -90], [-1180, -10], [-1360, 80], [-1380, 200], [-1270, 262], [-900, 250 + cheek * 90], [-520, 260 + cheek * 210 - wob], [-160, 250], [120, 150]]);
  P.fill("ghead", mv(skull, f), COAT, { role: "subject", line: GL });
  P.fill("muzzle", mv(blob([[-1030, -46], [-1190, -8], [-1362, 84], [-1380, 200], [-1270, 260], [-1020, 246], [-960, 100]]), f), MUZ, { role: "thing", light: false });
  P.fill("hpatch", [blob([[-20, -220], [100, -120], [60, 60], [-90, 30], [-130, -120]]), blob([[-330, 60], [-180, 80], [-200, 200], [-370, 190]]), blob([[-520, -140], [-400, -170], [-360, -60], [-500, -30]])].map((q) => mv(q, f)), PATCH, { role: "patch" });
  P.fill("earnear", mv(limb([[150, -190], [470, -250], [720, -150]], [160, 210, 40]), f), COAT, { role: "subject", line: GL, light: false });
  P.fill("nostril", mv(ellipse(-1235, 70, 46 + cheek * 10, 24, -0.4), f), ["#7a4326", "#66361f"], { role: "small" });
  if (jaw < 0.05) P.line("gmouth", mv(curve([[-1340, 215], [-1050, 240], [-800, 205 + cheek * 40]]), f), GL, 26);
  const e = f(-330, -110); if (shut) P.line("geye", mv(curve([[-420, -110], [-330, -70], [-240, -116]]), f), "#3a1c14", 30); else { P.fill("eyew", mv(ellipse(-330, -112, 92 + cross * 14, 78 + cross * 20), f), ["#fff6e0", "#f6e8c6"], { role: "small" }); P.dots("geye", [f(-338 - cross * 44, -104 + cross * 20)], "#3a1c14", 104 - cross * 26); P.line("glid", mv(curve([[-440, -116], [-330, -206 - cross * 24], [-220, -128]]), f), "#3a1c14", 34); }
  P.fill("gcheek", mv(ellipse(-560, 90 + cheek * 60, 130 + cheek * 60, 90 + cheek * 50), f), ["#e8785a", "#df6a50"], { role: "rub" });
}
function tongue(P, t) {
  const h = headAt(t), lip = lipOf(h); if (t < 0.3 || t > 5.3) return; const b = bottleAt(t), out = key(t, [[0.3, 0], [0.95, 1]]), nk = at(b.x, b.y, 1, b.r), curl = key(t, [[1.45, 0], [2.3, 1]]), back = key(t, [[4.75, 0], [5.25, 1]]);
  if (back >= 1) return; const root = [lip[0] + 30, lip[1] - 30], n0 = nk(0, -585), pat = t < 1.5 ? [150 + sin(t * 8) * 70, -600 + abs(sin(t * 8)) * -60] : [130, -600], tip = [lerp(root[0], lerp(pat[0], n0[0] + 80, curl), out), lerp(root[1], lerp(pat[1], n0[1] - 60, curl), out)];
  const pts = [root, [lerp(root[0], tip[0], 0.5) + 60, lerp(root[1], tip[1], 0.5)], tip]; for (let i = 1; i <= 8; i++) { const a = i / 8 * TAU * 0.95 * curl; if (curl > 0.05) pts.push([n0[0] + cos(a) * (88 - i * 2), n0[1] - 50 + i * 13 + sin(a) * 26]); }
  const w = pts.map((_, i) => lerp(120, 46, i / (pts.length - 1)) * (1 - back * 0.5)); P.fill("tongue", limb(pts, w), ["#7a5382", "#8d6491", "#6a4674"], { role: "subject", line: "#46284f", light: "#b594b8" });
}
// the low sun along the front of her neck, and the soda shining through as it goes by
function neckLight(P, t, nk) {
  const us = Array.from({ length: 40 }, (_, i) => 0.06 + i / 39 * 0.93), band = (a, b) => ({ closed: true, pts: [...us.map((u) => nk.on(u, a)), ...us.slice().reverse().map((u) => nk.on(u, lerp(a, b + 0.1 * sin(u * 40), ez((u - 0.06) / 0.3))))] });
  P.fill("nsun", band(0.99, 0.62), ["#ffdf8e", "#ffc861", "#fff0bd"], { role: "wash", raw: 1, o: 0.62, within: nk.shape }); P.fill("nshade", band(-0.99, -0.5), ["#8d3f4e", "#7a3450"], { role: "wash", raw: 1, o: 0.3, within: nk.shape });
  const L = lumpAt(t); if (L) { const c = nk.on(L.s, 0.1), k = 1 + 0.06 * sin(t * 30); for (const [i, rr, col, o] of [[0, 760, ["#f59a2c", "#ee8420"], 0.6], [1, 520, ["#ffc14a", "#fbab35"], 0.75], [2, 270, ["#ffeba6", "#ffdc80"], 0.9]]) P.fill("gulp" + i, ellipse(c[0], c[1], rr * k * 0.92, rr * k), col, { role: "halo", raw: 1, o, within: coatNow ?? nk.shape }); const b = Array.from({ length: 9 }, (_, i) => [c[0] + cos(i * 2.4 + t * 5) * (90 + i * 38), c[1] + sin(i * 2.4 + t * 4) * (90 + i * 40)]); P.dots("gfizz", b, "#fffbe6", 58, { within: nk.shape }); }
}
// ---------- the neighbours on her neck ----------
const PERCH = [0.24, 0.38, 0.5, 0.62, 0.74];
function neckBirds(P, t, nk) { const L = lumpAt(t); PERCH.forEach((u, i) => { if (i === 2) return; const d = L ? Math.exp(-(((u - L.s) / 0.07) ** 2)) : 0, [x, y] = nk.on(u, 1.0), pip = t > 15.1 ? 1 : 0, awake = t > 6.6 ? 1 : 0, hop = d * 230 + (t > 13.86 && t < 14.3 ? sin((t - 13.86) / 0.44 * PI) * 150 : 0), f = at(x - 60 - hop, y - 40 - hop * 0.5, 1, -0.1 + d * 0.5); 
    P.fill("bird" + i, mv(blob([[150, 40], [60, 150], [-110, 130], [-200, 0], [-190, -130], [-90, -190], [20, -120], [110, -40]]), f), [["#2f8f93", "#267f86"], ["#d8325a", "#c22950"], [], ["#2f8f93", "#267f86"], ["#f3e5c6", "#e6d4ae"]][i], { role: "thing" }); P.fill("beak" + i, mv(blob([[-180, -110], [-300, -70], [-190, -50]]), f), ["#f29a26", "#e2851a"], { role: "small" });
    if (awake) P.dots("beye" + i, [f(-122, t > 14.8 ? -84 : -104)], "#2a1620", 34); else P.line("beye" + i, mv(curve([[-150, -100], [-122, -86], [-94, -100]]), f), "#2a1620", 14); if (d > 0.3) P.fill("wing" + i, mv(limb([[0, -20], [130, -170], [230, -210]], [90, 80, 20]), f), [["#1f6c74"], ["#9f1f42"], [], ["#1f6c74"], ["#cbb68a"]][i], { role: "small" }); });
  // a monkey asleep with both arms round her
  const u = PERCH[2], d = L ? Math.exp(-(((u - L.s) / 0.07) ** 2)) : 0, [x, y] = nk.on(u, 1), f = at(x - 90 - d * 60, y, 1, 0.12 + d * 0.25), br = ["#7d4a38", "#6c3d30", "#8f5a45"];
  P.fill("mtail", mv(limb([[80, 420], [-160, 620], [-300, 420], [-200, 330]], [70, 60, 50, 30]), f), br, { role: "thing", light: false }); P.fill("mbody", mv(union([blob([[-150, -60], [60, -80], [150, 140], [130, 420], [-90, 440], [-200, 200]]), ellipse(-60, -190, 190, 175)]), f), br, { role: "subject", line: "#40201a" }); P.fill("mface", mv(ellipse(-130, -170, 110, 105), f), ["#eec294", "#dfae7e"], { role: "small" });
  P.fill("marm", [mv(limb([[-40, 40], [150, 20], [420, -30]], [100, 84, 90]), f), mv(limb([[20, 360], [190, 380], [430, 330]], [110, 90, 96]), f)], br, { role: "thing", light: false });
  if (d > 0.35 || t > 11.4) P.dots("meye", [f(-180, -190), f(-90, -190)], "#2a1620", 34); else P.lines("meye", [curve([[-210, -190], [-180, -176], [-150, -190]]), curve([[-116, -190], [-88, -176], [-60, -190]])].map((q) => mv(q, f)), "#2a1620", 14); }
// ---------- everyone waiting below ----------
function crowd(P, t) {
  const brace = key(t, [[11.3, 0], [11.9, 1], [15, 1], [15.5, 0]]);
  const e = quadruped({ x: -2650, y: 40, height: 2900, build: "elephant", stance: "stand", facing: 1 }), g = quadruped({ x: 6700, y: 60, height: 2100, build: "horse", stance: "stand", facing: -1 });
  const go = (id, a, c, line) => { P.fill(id + "far", [a.frontFar, a.hindFar], mixA(c, "#5a3a55", 0.35), { role: "thing", light: false }); P.fill(id, union([a.body, a.neck, a.head, a.frontNear, a.hindNear, a.tail, ...(a.trunk ? [a.trunk] : []), a.feet.frontNear, a.feet.hindNear].filter(Boolean)), c, { role: "subject", line }); };
  go("ele", e, ["#8d7f98", "#7d6f8b", "#a294aa"], "#4d3f5c"); P.fill("eleear", mv(e.earNear, (x, y) => [x + (x - e.eye[0]) * brace * 0.25, y]), ["#a091a8", "#8d7f98"], { role: "subject", line: "#4d3f5c", light: false }); P.dots("eleeye", [e.eye], "#2a1620", 110);
  go("zeb", g, ["#f6ecd8", "#eadfc8", "#fbf4e4"], "#5a4650"); P.lines("zebs", [0, 1, 2, 3, 4, 5].map((i) => { const b = 5950 + i * 290; return curve([[b, -2150], [b + 90, -1700], [b, -1150]]); }), "#4a3742", 80, { within: g.body }); P.dots("zebeye", [g.eye], "#2a1620", 80);
  [[-430, 900], [230, 1040], [820, 840], [1330, 960]].forEach(([x, hh], i) => { const hide = brace * (i % 2 ? 0.45 : 0.25), f = at(x, 40, hh / 1000 * (1 - hide), 0); P.fill("mk" + i, mv(union([blob([[-130, 0], [-150, -340], [-90, -640], [90, -640], [150, -340], [130, 0]]), ellipse(0, -790, 145, 165), limb([[-120, -760], [-10, -770]], [90, 60])]), f), ["#d99b5c", "#c98848", "#e6b176"], { role: "subject", line: "#7a4524" }); P.fill("mkmask" + i, mv([ellipse(-60, -820, 44, 40), ellipse(62, -820, 44, 40)], f), ["#6a3a2a", "#5a3024"], { role: "small" }); P.dots("mke" + i, [f(-60, -826), f(62, -826)], "#fff3d8", 36); });
}
const acacia = (P, id, x, k) => { const f = at(x, 0, k); P.fill(id + "t", mv([limb([[0, 0], [-120, -1600], [260, -3300]], [420, 300, 180]), limb([[-60, -1500], [-700, -2600], [-1100, -3200]], [240, 180, 120])], f), ["#7a4a3c", "#6a3e34"], { role: "thing" }); P.fill(id + "c", mv([blob([[-2300, -3200], [-1500, -3900], [-300, -3850], [100, -3350], [-900, -3080]]), blob([[-500, -3500], [400, -4300], [1700, -4250], [2300, -3700], [900, -3400]])], f), ["#2f8a78", "#23766a", "#4aa388"], { role: "thing" }); };
const sunDisc = (P, t, cam) => { const r = 430 / cam[2] ** 0.72, x = cam[0] * 0.96, y = lerp(-560, cam[1], 0.93), d = dusk(t); P.fill("sunh1", ellipse(x, y, r * 1.75), [mix("#fff0c0", "#f58a5a", d), mix("#ffe2a0", "#f0705a", d)], { role: "halo", raw: 1, o: 0.4 }); P.fill("sunh2", ellipse(x, y, r * 1.32), [mix("#fff4cf", "#ffb25e", d), mix("#ffecb4", "#ffa050", d)], { role: "halo", raw: 1, o: 0.6 }); P.fill("sun", ellipse(x, y, r), [mix("#fff6d8", "#ffdc82", d), mix("#ffeeb8", "#ffc961", d), mix("#fffbe8", "#ffeaa8", d)], { role: "sun", raw: 1 }); };
const skyOf = (top, low) => ({ box: [-60, -60, W + 120, H + 720], paint(P) { P.ground("top", rect(-120, -120, W + 240, H + 840), top, { angle: 0.16, busy: 0.3 }); P.ground("low", blob([[-120, 900, 1], [300, 850], [760, 930], [W + 120, 860, 1], [W + 120, H + 800, 1], [-120, H + 800, 1]]), low, { angle: 0.08, busy: 0.3 }); } });
export const PLACES = { heat: skyOf(["#6fc0c0", "#8fd0c4", "#a9dcc6", "#5fb2bb"], ["#f7e3ae", "#fbd98f", "#dfe6bd"]), cream: skyOf(["#f9e3b4", "#fbd9a4", "#f6ecc6", "#f9cfa0"], ["#fbe6b0", "#fbd692", "#f7edc4"]), gold: skyOf(["#f3b562", "#f8c97c", "#ee9f55", "#f7dba0"], ["#fbe2a6", "#f9cf85", "#f5b56c"]), rose: skyOf(["#d8506c", "#e56a72", "#c23f69", "#ee8574"], ["#f6a067", "#f08a63", "#fbbd78"]), dusk: skyOf(["#4c2a63", "#6a3270", "#8c3a72", "#3b2558"], ["#c9476c", "#e4685f", "#a93a6c"]) };
function sky(P, t, cam) { const y = clamp(-cam[1] / 11000) * 560; P.cam(W / 2, H / 2 + 580 - y, 1); const h = key(t, [[0, 0], [2.4, 0.12], [4.3, 1], [6, 1.9], [8.6, 2.35], [11.2, 3], [13.6, 3.2], [17, 4]]), N = ["heat", "cream", "gold", "rose", "dusk"], i = min(4, Math.floor(h)); P.place(N[i]); if (h > i) P.place(N[i + 1], { o: h - i }); }
const cloud = (P, id, x, y, k) => P.fill(id, mv(blob([[-900, 60], [-700, -200], [-300, -260], [0, -420], [420, -300], [800, -180], [1000, 60], [300, 130], [-400, 120]]), at(x, y, k)), ["#fff0d2", "#fbdcb4", "#fff7e6"], { role: "thing" });

// the little bubble, out of her mouth and all the way down
export const bubbleAt = (t) => { const lip = lipOf(headAt(14.4)), k = clamp((t - 14.75) / 2.45), out = ez((t - 13.86) / 0.5), q = ez(k); const y = lerp(lip[1] - 130 * out + sin(t * 5) * 26 * out, -905, q); return [lerp(lip[0] - 60 - 330 * out, 0, ez(k * 1.0)) + sin(k * PI) * lerp(500, 1150, k) + sin(k * 14) * 110 * (1 - k), y ]; };

export function camAt(t) {
  const b = bottleAt(t), h = headAt(t), f = headF(h), fc = [h.x - 640, h.y - 40], L = lumpAt(t), nk = neck(h, t);
  const HERO = [0, -500, 1];
  if (t < 2.55) { const z = key(t, [[0, 1.12], [2.0, 1]]); return [key(t, [[0, 0], [2, 10]]), -500, z]; }
  if (t < 5.5) { const k = ez((t - 2.55) / 0.5), q = ez((t - 4.3) / 1.0); const x = lerp(b.x, fc[0], q), y = lerp(b.y - 340 - 150 * k, fc[1], q); return [x, lerp(-500, y, ez((t - 2.55) / 0.35)), zk(t, [[2.55, 1], [3.5, 0.58], [4.4, 0.5], [5.3, 0.36]])]; }
  if (t < 6.35) return [fc[0], fc[1], 0.36];
  const s = t < 9.05 ? key(t, [[6.3, 1.0], [6.7, 0.93], [8.9, 0.08, 1], [9.05, 0]]) : 0, p = nk.on(s, 0), WIDE = [1750, -4950, 0.086];
  if (t < 9.05) { const k = ez((t - 6.35) / 0.55); return [lerp(fc[0], p[0] - 250, k), lerp(fc[1], p[1], k), zk(t, [[6.35, 0.36], [7, 0.33], [8.4, 0.3], [9.05, 0.26]])]; }
  if (t < 11.5) { const q = nk.on(0, 0), k = ez((t - 9.05) / 0.95); return [lerp(q[0] - 250, WIDE[0], k), lerp(q[1], WIDE[1], k), zk(t, [[9.05, 0.26], [10.0, 0.086], [11.5, 0.09]])]; }
  if (t < 13.86) { const k = ez((t - 11.5) / 1.7); return [lerp(WIDE[0], fc[0], k), lerp(WIDE[1], fc[1], k), zk(t, [[11.5, 0.09], [13.3, 0.42], [13.8, 0.45]])]; }
  const u = bubbleAt(t), k = ez((t - 13.86) / 0.7) * 0.62 + 0.38 * ez((t - 14.75) / 0.5), m = ez((t - 16.45) / 0.75); return [lerp(lerp(fc[0], u[0], k), 0, m), lerp(lerp(fc[1], u[1], k), -500, m), zk(t, [[13.8, 0.45], [14.6, 0.66], [14.8, 0.66], [15.5, 0.36], [16.2, 0.36], [17.2, 1.0], [20, 1.07]])];
}
export function draw(P, t0) {
  const t = ((t0 % LEN) + LEN) % LEN, c = camAt(t), [cx, cy, z] = c, h = headAt(t);
  const d = dusk(t), Q = P, gr = (q) => Array.isArray(q) ? q.map(gr) : mix(q, "#83355f", 0.3 * d); sky(P, t, c); P.cam(cx, cy, z);
  P = { ...Q, fill: (i, sh, col, o) => Q.fill(i, sh, o?.raw || /^(b|h)(glass|drink|lit|label|rings)|^bub/.test(i) ? col : gr(col), o) };
  sunDisc(P, t, c); const land = (a, b) => a.map((q, i) => mix(q, b[i], d));
  if (cy < -2000 || z < 0.5) for (const [i, x, y, k] of [[0, -900, -7600, 1.1], [1, 3600, -9300, 1.3], [2, -1500, -10600, 0.9], [3, 700, -5400, 0.8], [4, 5200, -11600, 1.2]]) cloud(P, "cl" + i, x + t * 40, y, k);
  if (z < 0.8 && cy > -8500 || z < 0.3) { acacia(P, "a1", -3300, 1.25); acacia(P, "a2", 6900, 0.95); }
  P.fill("far", blob([[-9000, -640, 1], [-4000, -720], [0, -640], [5000, -730], [14000, -640, 1], [14000, 3000, 1], [-9000, 3000, 1]]), land(["#e9b75f", "#dfa44d", "#f3cc80"], ["#b8485a", "#a33c58", "#d66a58"]), { role: "land", raw: 1 });
  P.fill("near", blob([[-9000, -150, 1], [-2000, -110], [3000, -170], [14000, -120, 1], [14000, 3000, 1], [-9000, 3000, 1]]), land(["#d08243", "#c07238", "#e29a58"], ["#7d2f52", "#6a294d", "#9c4156"]), { role: "land", raw: 1 });
  const low = z > 0.45 && cy > -2600;
  coatNow = null; if (z < 0.4 || (cy < -2000 && z < 0.7) || t < 5) { if (t > 2.4 && !(low && t > 16)) giraffeBody(P, t); }
  if (z < 0.2) crowd(P, t);
  const nk = neck(h, t); if (t > 2.4 && !(low && t > 16.4)) { P.fill("npatch", patches(nk.on, 0.0, 0.97, 13, 3, "np"), PATCH, { role: "patch", within: nk.shape }); neckLight(P, t, nk); P.fill("mane", { closed: true, pts: [...Array.from({ length: 30 }, (_, i) => nk.on(lerp(0.27, 0.99, i / 29), -0.94)), ...Array.from({ length: 30 }, (_, i) => nk.on(lerp(0.99, 0.27, i / 29), -0.96 - (0.2 + 0.06 * (i % 2)) * min(1, (29 - i) / 8)))] }, ["#a55a29", "#8d4a22"], { role: "thing", light: false }); }
  if (h.up > 0.6) neckBirds(P, t, nk);
  // the rock with its bottle
  if (cy > -2600 || z < 0.2) { P.fill("shade", ellipse(120, -60, 620, 70), ["#8d4a4a", "#7a3f48"], { role: "wash", o: 0.6 }); P.fill("rock", blob([[-560, 20], [-520, -110], [-330, -176], [40, -186], [360, -170], [540, -90], [570, 30], [100, 70]]), ["#6f8f8a", "#5c7d7c", "#8aa79c"], { role: "thing" }); if (t < 2.55 || t > 9) { P.fill("amber", ellipse(150, -120, 330, 64, 0.06), ["#ffc65a", "#f9a436"], { role: "halo", raw: 1, o: 0.8 }); P.fill("wet", ellipse(0, -168, 210, 22), ["#cfeadd", "#b4dcd2"], { role: "small" }); bottle(P, "b", 0, -170, { t, glow: 1 }); } }
  const held = t >= 2.55 && t < 6.75;
  const b = bottleAt(t), lev = key(t, [[5.35, 1], [6.15, 0]]);
  if (held && t < 6.3) { if (b.tip > 0.5) { bottle(P, "h", b.x, b.y, { r: b.r, level: lev, t }); } }
  if (t > 2.4 && !(low && t > 16.4)) giraffeHead(P, t);
  if (held && t < 6.3 && !(b.tip > 0.5)) bottle(P, "h", b.x, b.y, { r: b.r, level: lev, t });
  tongue(P, t);
  if (t >= 6.3 && t < 7.1) { const k = (t - 6.3) / 0.8, s = bottleAt(6.29); bottle(P, "h", s.x - 1500 * k, s.y - 500 * k + 2600 * k * k, { r: s.r - 5 * k, level: 0, t }); }
  if (t > 13.86 && t < 17.45) { const u = bubbleAt(t), sink = ez((t - 17.06) / 0.38), r = 125 * key(t, [[14.75, 1], [15.4, 1.75], [16.4, 1.75], [17.0, 1]]) * ez((t - 13.86) / 0.2) * (1 - 0.62 * sink); u[1] += 190 * sink; P.fill("bub", ellipse(u[0], u[1], r, r), ["#f5a637", "#f9c25a"], { role: "bubble", o: 0.85 }); P.line("bubr", ellipse(u[0], u[1], r, r), "#d8325a", 16, { kind: "rim" }); P.line("bubs", curve([[u[0] - r * 0.5, u[1] - r * 0.1], [u[0] - r * 0.3, u[1] - r * 0.52], [u[0] + r * 0.1, u[1] - r * 0.62]]), "#ffffff", 18); }
  if (t > 16.9) finale(P, Q, t);
}
// ---------- the last picture: everybody, and one bottle ----------
const GL2 = { G: [1.75, [[1.25, -1.45], [0.75, -1.72], [0.2, -1.35], [0.08, -0.75], [0.35, -0.12], [0.9, -0.02], [1.3, -0.35], [1.3, -0.75]], [[0.8, -0.75], [1.42, -0.78]]], i: [0.62, [[0.1, -1], [0.08, -0.4], [0.2, -0.02], [0.42, -0.1]], [[0.1, -1.46]]], v: [0.98, [[0, -1], [0.33, -0.03, 1], [0.78, -1.02]]], e: [0.98, [[0.08, -0.5], [0.7, -0.58], [0.68, -0.9], [0.4, -1.02], [0.1, -0.75], [0.08, -0.35], [0.35, 0], [0.75, -0.15]]], t: [0.8, [[0.3, -1.55], [0.25, -0.4], [0.38, -0.02], [0.66, -0.12]], [[-0.14, -0.98], [0.3, -1.03], [0.76, -1.06]]], a: [1.15, [[0.75, -0.8], [0.45, -1.02], [0.1, -0.7], [0.12, -0.2], [0.4, -0.02], [0.72, -0.35], [0.78, -0.95]], [[0.84, -1.06], [0.8, -0.35], [1.04, -0.03]]], m: [1.4, [[0.05, -1], [0.08, 0]], [[0.08, -0.6], [0.3, -1], [0.52, -0.9], [0.55, 0]], [[0.55, -0.6], [0.78, -1], [1.02, -0.9], [1.04, -0.2], [1.2, -0.03]]], n: [1.0, [[0.05, -1], [0.08, 0]], [[0.08, -0.6], [0.35, -1], [0.62, -0.9], [0.64, -0.2], [0.82, -0.03]]], u: [1.02, [[0.05, -1], [0.06, -0.35], [0.3, -0.02], [0.6, -0.2], [0.66, -1]], [[0.66, -1], [0.66, -0.25], [0.86, -0.03]]] };
function words(P, t, text) { const S = 62, wide = [...text].reduce((a, c) => a + (GL2[c]?.[0] ?? 0.55), 0) * S; let x = (W - wide) / 2, n = 0; P.cam(W / 2, H / 2, 1); for (const c of text) { const g = GL2[c]; if (!g) { x += 0.55 * S; continue; } const bob = sin(n * 2.3) * 5; for (const st of g.slice(1)) { const k = clamp((t - 17.5 - n * 0.045) / 0.16); if (st.length < 2) { if (k > 0.3) { const d = [[x + st[0][0] * S, 176 + bob + st[0][1] * S]]; P.dots("wu" + n, d, "#5a2350", 32); P.dots("w" + n, d, "#fff4d6", 24); } } else if (k > 0.05) P.line("w" + n, curve(st.map(([a, b, q]) => [x + a * S, 176 + bob + b * S, q])), "#fff4d6", 18, { kind: "word", to: k }); n++; } x += g[0] * S; } }
function finale(P, Q, t) {
  const inn = (a, d = 0.75) => ez((t - a) / d), up = ez((t - 19.0) / 0.22), blink = (a) => t > a && t < a + 0.13, br = sin(t * 2.2) * 4;
  { // elephant, from the left
    const k = inn(16.95, 0.9), f = at(lerp(-720, 0, k), br, 1, 0), C = ["#968aa4", "#84779a", "#aaa0b6"], L = "#4a3c5c";
    P.fill("ehead", mv(union([blob([[-600, -900], [-500, -1010], [-390, -1000], [-300, -920], [-268, -800], [-262, -660], [-330, -540], [-470, -520], [-600, -600]]), limb([[-320, -700], [-262, -600], [-276, -500], [-306, -424], [-268, -366], [-200, -374], [-174, -436]], [170, 142, 116, 96, 80, 66, 50])]), f), C, { role: "subject", line: L, inner: [curve([[-318, -600], [-270, -585], [-206, -592]]), curve([[-326, -520], [-270, -508], [-202, -516]]), curve([[-352, -440], [-304, -446], [-256, -436]])].map((q) => mv(q, f)) });
    P.fill("eear", mv(blob([[-478, -900], [-540, -960], [-760, -940], [-820, -600], [-640, -430], [-520, -470], [-462, -620], [-452, -760]]), f), ["#a797b2", "#9385a4", "#b9aac0"], { role: "subject", line: L });
    P.fill("etusk", mv(limb([[-372, -560], [-352, -490], [-290, -452]], [40, 32, 10]), f), ["#fff3d6", "#f0deb4"], { role: "small", raw: 1 });
    P.fill("echeek", mv(ellipse(-396, -668, 44, 30), f), ["#e58a86", "#d97a80"], { role: "rub" });
    if (blink(18.4)) P.line("eeye", mv(curve([[-420, -770], [-385, -756], [-350, -772]]), f), "#2b1c33", 10); else { P.fill("eeyew", mv(ellipse(-384, -776, 36, 31), f), ["#fff6e2", "#f6e8cc"], { role: "small", raw: 1 }); P.dots("eeye", [f(-366 - 4 * up, -768 - 18 * up)], "#2b1c33", 36); P.dots("eglint", [f(-360, -778 - 18 * up)], "#ffffff", 9); }
    P.lines("ebrow", [curve([[-436, -808], [-388, -830 - 14 * up], [-336, -806]]), curve([[-424, -730], [-392, -722], [-352, -732]])].map((q) => mv(q, f)), "#4a3c5c", 8);
  }
  { // zebra, from the right
    const k = inn(17.15, 0.85), hx = lerp(1250, 436, k), hy = -690 + br, f = at(hx, hy, 1.22, -0.06), C = ["#fbf4e4", "#f1e7d4", "#fff9ec"], L = "#5a4852", D = "#46343f";
    const nk = mv(limb([[70, -10], [170, 170], [260, 420]], [170, 230, 300]), f), skull = mv(blob([[52, -58], [-6, -88], [-72, -62], [-150, -10], [-196, 26], [-208, 62], [-180, 88], [-120, 80], [-44, 78], [36, 66], [78, 10]]), f), ears = [mv(limb([[34, -66], [62, -118], [54, -168]], [38, 50, 12]), f), mv(limb([[-8, -78], [-4, -128], [-22, -170]], [34, 46, 12]), f)];
    P.fill("zmane", mv(limb([[-20, -110], [70, -118], [150, 0], [270, 190]], [24, 50, 62, 70]), f), [D, "#5a4450"], { role: "thing", light: false });
    const whole = union([nk, skull, ...ears]); P.fill("zhead", whole, C, { role: "subject", raw: 1, skin: true, line: L, parts: [nk, skull] });
    P.lines("zst", [[[40, -70], [28, -10], [44, 62]], [[4, -84], [-6, -50], [4, -24]], [[-34, -80], [-44, -58], [-38, -40]], [[78, -30], [66, 40], [86, 120]], [[124, 10], [104, 90], [130, 190]], [[176, 80], [150, 170], [176, 290]], [[-10, 78], [-2, 50], [-14, 26]], [[-62, 76], [-54, 54], [-64, 36]], [[-104, -42], [-98, -18], [-106, 6]], [[-132, -22], [-126, 0], [-134, 16]]].map((q) => mv(curve(q), f)), D, 24, { within: whole });
    P.fill("zmuz", mv(blob([[-152, -4], [-198, 26], [-210, 62], [-180, 90], [-138, 82], [-132, 34]]), f), ["#6e5a66", "#5c4a56"], { role: "thing", light: false }); P.fill("znos", mv(ellipse(-186, 42, 11, 8, -0.5), f), ["#2b1c2a"], { role: "small" }); P.line("zmth", mv(curve([[-196, 74], [-160, 70], [-122, 58 - 6 * up]]), f), "#2b1c2a", 7);
    P.fill("zcheek", mv(ellipse(-22, 34, 26, 17), f), ["#ee9a86", "#e58876"], { role: "rub" });
    if (blink(18.75)) P.line("zeye", mv(curve([[-78, -16], [-52, -6], [-28, -20]]), f), "#2b1c2a", 9); else { P.fill("zeyew", mv(ellipse(-53, -20, 25, 21), f), ["#fffaf0", "#fdf0d8"], { role: "small", raw: 1 }); P.dots("zeye", [f(-64 + 4 * up, -14 - 11 * up)], "#2b1c2a", 31); P.dots("zglint", [f(-61, -21 - 11 * up)], "#ffffff", 8); P.line("zlid", mv(curve([[-82, -26], [-54, -48 - 8 * up], [-24, -30]]), f), "#2b1c2a", 9); }
  }
  for (const [i, x, s, d, h] of [[0, -318, 1, 17.35, 0], [1, 300, -1, 17.55, 34]]) { // two meerkats, paws on the rock
    const k = inn(d, 0.55), over = sin(k * PI) * 26, hd = at(x, lerp(520, -150 + h, k) - over + br * 0.5, 1.22, s * (-0.16 - 0.1 * up)), f = (a, b) => hd(a * s, b), F = ["#d9985a", "#c98849", "#e8b374"], L = "#75431f", D = "#5b3527";
    P.fill("mb" + i, mv(blob([[-66, 20], [-84, 130], [-104, 330], [84, 330], [66, 130], [40, 30]]), f), F, { role: "subject", raw: 1, line: L }); P.fill("mbib" + i, mv(blob([[-20, 60], [-30, 160], [-20, 320], [70, 320], [64, 130], [36, 56]]), f), ["#f6dcae", "#eccb95"], { role: "thing", raw: 1, light: false });
    P.fill("mear" + i, mv(ellipse(-84, -44, 26, 32, 0.2), f), [D, "#6c4231"], { role: "small" });
    P.fill("mh" + i, mv(blob([[-88, -20], [-72, -84], [-8, -114], [58, -96], [100, -50], [172, -14], [190, 6], [160, 27], [76, 46], [-30, 50]]), f), F, { role: "subject", raw: 1, line: L }); P.fill("mm" + i, mv(blob([[70, -26], [120, -34], [174, -12], [188, 6], [160, 25], [84, 42], [56, 20]]), f), ["#f8e2ba", "#efd3a2"], { role: "thing", raw: 1, light: false });
    P.fill("mn" + i, mv(ellipse(182, -7, 16, 12, 0.3), f), ["#34201f"], { role: "small" }); P.line("mmo" + i, mv(curve([[160, 14], [128, 30], [88, 26]]), f), D, 7);
    P.fill("mp" + i, [mv(ellipse(40, -48, 36, 28, 0.35), f), mv(ellipse(104, -56, 17, 20, 0.2), f)], [D, "#6c4231"], { role: "small" }); if (blink(18.55 + i * 0.5)) P.line("mey" + i, mv(curve([[24, -48], [42, -40], [60, -50]]), f), "#f3dcb4", 6); else { P.fill("mew" + i, [mv(ellipse(44, -50, 18, 17), f), mv(ellipse(106, -58, 8, 11), f)], ["#fff8e8", "#fdf0d4"], { role: "small", raw: 1 }); P.dots("mey" + i, [f(49, -53 - 7 * up), f(108, -61 - 5 * up)], "#241413", 19); P.dots("mgl" + i, [f(52, -59 - 7 * up)], "#ffffff", 6); }
    for (const [j, l, w] of [[1, [[56, 84], [98, 128], [140, 112]], [38, 34, 30]], [0, [[-34, 92], [14, 172], [84, 150]], [50, 44, 36]]]) { P.fill("marm" + j + i, mv(limb(l, w), f), F, { role: "subject", raw: 1, line: L, light: false }); const [a, b] = l[2]; P.lines("mcl" + j + i, [-1, 0, 1].map((n) => mv(curve([[a + 6, b + n * 9], [a + 22, b + 5 + n * 11]]), f)), D, 6); }
  }
  if (t > 18.9) { const k = ez((t - 18.95) / 0.65), x = 140 + sin(t * 7) * 16; P.fill("tongue2", limb([[330, -1500], [300, lerp(-1420, -1130, k)], [x + 30, lerp(-1330, -960, k)], [x - 30, lerp(-1300, -850, k)]], [110, 88, 66, 40]), ["#7a5382", "#8d6491", "#6a4674"], { role: "subject", line: "#46284f", light: "#b594b8" }); }
  words(Q, t, "Give it a minute");
}
