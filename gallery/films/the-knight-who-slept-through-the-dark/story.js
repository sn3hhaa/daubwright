// The Knight Who Slept Through the Dark as one shot, left to right: where everything is in every frame, for the rough and the painted film.
import { CLUMPS, darkAt, knightAt } from "./art.js";
export const W = 1920, H = 1080, FPS = 24, SECONDS = 28, FRAMES = FPS * SECONDS;
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, sm = (t) => t * t * (3 - 2 * t);
const kf = (t, k) => { if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t < k[i][0]) { const q = (t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]), e = k[i][2]; return lerp(k[i - 1][1], k[i][1], e === "l" ? q : e === "i" ? q * q : e === "o" ? 1 - (1 - q) ** 2 : sm(q)); } return k.at(-1)[1]; };
const noise = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const mix = (a, b, q) => { const o = {}; for (const k in a) o[k] = Array.isArray(a[k]) ? a[k].map((v, i) => lerp(v, b[k][i], q)) : typeof a[k] === "number" ? lerp(a[k], b[k], q) : q < 0.5 ? a[k] : b[k]; return o; };
const G = 940, TREE = 1600, BLOCK = 560, TOP = 822, KX = 800, CLANG = [3.9, 4.6, 5.3], POUR = 9.0, WAKE = 10.0, CHARGE = 11.9, HIDE = 13.4, BLOW = 18.3, HANG = 19.3, RISE = 21.0, OUT = 21.1, LET = 20.45, SCALE = 0.72;

// ---- the knight
const sit = { back: -20, head: 26, armN: [20, 62], armF: [10, 50], legN: [84, 88], legF: [122, 28], toeN: -75, toeF: 0, sword: 82, wind: 0, visor: 0 };
const crouch = { ...sit, back: 26, head: -8, armN: [40, 80], armF: [30, 60], legN: [70, -30], legF: [88, 6], toeN: 0, toeF: 0, sword: 70 };
const fight = { ...sit, back: 6, head: -4, armN: [112, 104], armF: [40, 96], legN: [-14, -20], legF: [24, 6], toeN: 0, toeF: 0, sword: 58, wind: 0.4 };
const doze = { ...sit, back: 9, head: 30, armN: [22, 34], armF: [6, 20], legN: [-4, -6], legF: [12, 4], toeN: 0, toeF: 0, sword: 124, wind: 0 };
const slump = { ...sit, back: 6, head: 30, armN: [30, 64], armF: [20, 60], sword: 86 };
const run = (ph) => { const l = (o) => { const a = ph * 2 * Math.PI + o, th = 6 + 40 * Math.sin(a); return [th, th - 12 - 52 * Math.max(0, Math.cos(a))]; }; return { ...fight, back: 16, head: -10, legN: l(0), legF: l(Math.PI), wind: 1, armN: [112 + 8 * Math.sin(ph * 12.6), 104] }; };
export function knightPose(t) {
  let p = t < WAKE + 0.5 ? sit : mix(mix(sit, crouch, sm(cl((t - WAKE - 0.5) / 0.45))), fight, sm(cl((t - WAKE - 1.05) / 0.5)));
  if (t > CHARGE) p = mix(mix(p, run((t - CHARGE) * 2.1), sm(cl((t - CHARGE) / 0.25))), fight, sm(cl((t - 13.35) / 0.35)));
  if (t > 14.3) p = mix(p, doze, sm(cl((t - 14.3) / 1.0)));
  if (t > 21.4) p = mix(p, slump, sm(cl((t - 21.4) / 0.9)));
  const asleep = t < WAKE || t > 15.2, br = asleep ? Math.sin(t * 2.6) : 0, jolt = CLANG.reduce((a, c) => a + (t > c ? Math.exp(-(t - c) * 7) * Math.sin((t - c) * 40) : 0), 0), shake = t > POUR + 0.55 && t < WAKE + 0.6 ? Math.sin(t * 55) * cl((t - POUR - 0.55) / 0.5) : 0;
  p = { ...p, breath: br, head: p.head + br * 2.5 + jolt * 9 + shake * 5, visor: kf(t, [[8.05, 0], [8.35, 0.95], [14.7, 0.95], [14.95, 0]]), eyes: t > WAKE && t < 14.6 };
  return p; }
const kround = (p) => { const q = (v, s) => Math.round(v / s) * s + 0, o = {}; for (const k in p) o[k] = Array.isArray(p[k]) ? p[k].map((v) => q(v, 3)) : typeof p[k] !== "number" ? p[k] : k === "breath" ? q(p[k], 0.5) : k === "wind" ? q(p[k], 0.25) : k === "visor" ? +q(p[k], 0.19).toFixed(2) : k === "sword" ? q(p[k], 3) : q(p[k], 2); return o; };
const kx = (t) => kf(t, [[WAKE + 0.5, KX], [WAKE + 1.5, KX + 110], [CHARGE, KX + 110], [CHARGE + 0.5, KX + 210, "i"], [13.2, 1150, "l"], [13.7, 1205, "o"], [21.4, 1205], [22.3, 1150]]);
function knight(t) { const p = kround(knightPose(t)), k = knightAt(p), y = G - 21 - Math.max(k.legN[2][1], k.legF[2][1], 40); return { p, k, x: kx(t), y }; }
const onHelm = ({ p, k, x, y }, u, v) => { const a = p.head * Math.PI / 180; return [x + k.neck[0] + 6 + u * Math.cos(a) - v * Math.sin(a), y + k.neck[1] - 6 + u * Math.sin(a) + v * Math.cos(a)]; };

// ---- the Dark: place, stretch and lean
function darkness(t) {
  const flinch = CLANG.reduce((a, c) => a + (t > c ? Math.exp(-(t - c) * 4) : 0), 0), x = kf(t, [[0, 1120], [2.2, 1120], [3.6, 1210], [6, 1210], [7.2, 1250], [WAKE + 0.8, 1250], [CHARGE, 1262], [HIDE, TREE + 14], [20.4, TREE + 14], [OUT, 1965], [RISE + 2.5, 1500]]) + flinch * 24;
  const grow = kf(t, [[6, SCALE], [8.6, 0.98], [WAKE + 0.8, 0.98], [CHARGE, 0.62], [HIDE, 0.6], [OUT, 0.6], [22.1, 0.98], [RISE + 2.7, 2.5, "i"]]), squash = kf(t, [[WAKE + 0.8, 1], [CHARGE, 0.8], [HIDE, 0.84], [OUT, 0.84], [21.9, 1.0]]) * (1 - flinch * 0.06);
  const l = kf(t, [[0, -330], [2.4, -330], [3.6, -150], [5.9, -150], [7, 0], [8.8, 0], [WAKE + 0.6, -90], [CHARGE, 60], [HIDE - 0.5, 200], [HIDE + 0.3, 0], [14.4, -420], [HANG + 0.3, -420], [RISE, 0]]);
  const shiver = t > HIDE && t < HANG ? Math.sin(t * 44) * 3.2 * kf(t, [[HIDE, 0], [13.9, 1], [18.6, 1], [HANG, 0]]) : 0;
  const y = kf(t, [[0, G - 30], [RISE, G - 30], [RISE + 2.6, G - 60, "i"]]);
  const petalEye = t < 1.7, lx = petalEye ? kf(t, [[0, 0.2], [1.2, -0.2]]) : kf(t, [[1.7, -0.2], [2.1, -1], [5.8, -1], [6.4, 0.9], [8.8, 0.6], [WAKE, -1], [16.6, -1], [17.4, -0.8], [HANG, -0.6], [HANG + 0.5, 0.2]]), ly = petalEye ? kf(t, [[0, -1], [1.2, -0.6]]) : kf(t, [[1.7, 0.3], [2.1, 1], [5.8, 0.8], [6.4, -1], [8.8, -0.6], [WAKE, 0.6], [15.2, 0.3], [17, 1], [HANG + 0.5, 1], [RISE - 0.4, -0.6]]);
  let eye = kf(t, [[0, 0.9], [WAKE - 0.1, 0.8], [WAKE + 0.4, 1.3], [HIDE + 0.6, 1.2], [16, 1], [HANG, 1], [HANG + 0.4, 1.25], [21.6, 0.9], [22.2, 0]]); for (const b of [2.6, 7.9, 15.5, 18.0, 20.3]) if (Math.abs(t - b) < 0.09) eye = 0;
  return { x: x + shiver, y, sx: grow, sy: grow * squash, l, eye, lx, ly }; }
const lay = (a, b, q) => [lerp(a[0], b[0], q), lerp(a[1], b[1], q)], DW = 760, DH = 880, q5 = (v, s) => Math.round(v / s) * s + 0;
const bodyP = (d, tk) => ({ w: DW, h: DH, l: q5(d.l, 30), wave: +((q5(tk * 0.32, 1 / 8) % 1).toFixed(3)), eye: +q5(d.eye, 0.25).toFixed(2), lx: q5(d.lx, 0.5), ly: q5(d.ly, 0.5) });
const inDark = (d, u, v) => { const [x, y] = darkAt({ w: DW, h: DH, l: q5(d.l, 30), wave: 0 }).P(u, v); return [d.x + x * d.sx, d.y + y * d.sy]; };

// ---- Pip
const PIPX = [[2.1, 60], [3.25, 470, "l"], [3.6, 542, "o"], [6.5, 542], [6.75, 506], [7.55, 506], [8.1, 648], [10.0, 648], [10.35, 540, "o"], [12.3, 540], [12.6, 700, "i"], [14.0, 960, "l"], [16.3, 1355, "l"], [16.7, 1372, "o"], [21.5, 1372], [22.5, 1300]];
function pip(t) {
  const x = kf(t, PIPX), v = Math.abs(kf(t + 0.04, PIPX) - kf(t - 0.04, PIPX)) / 0.08, hop = (a, b, h) => t > a && t < b ? h * 4 * ((t - a) / (b - a)) * (1 - (t - a) / (b - a)) : 0;
  const up = kf(t, [[3.05, 0], [3.35, 1], [12.4, 1], [12.7, 0]]), y = lerp(985, TOP + 14, up) - hop(3.05, 3.45, 60) - hop(12.4, 12.8, 50) - hop(10.0, 10.35, 60) - hop(20.4, 20.7, 26) - Math.abs(Math.sin(x / 26)) * Math.min(1, v / 120) * 9;
  let arm = 78, ladle = -30; for (const c of CLANG) { arm = t > c - 0.4 && t < c + 0.32 ? kf(t, [[c - 0.4, arm], [c - 0.12, 158], [c, 98, "i"], [c + 0.1, 112, "o"], [c + 0.32, 78]]) : arm; ladle = t > c - 0.4 && t < c + 0.32 ? kf(t, [[c - 0.4, ladle], [c - 0.12, -95], [c, -6, "i"], [c + 0.1, -28, "o"], [c + 0.32, -30]]) : ladle; }
  if (t > 6.5 && t < 10.4) { arm = kf(t, [[6.5, 78], [6.85, 62], [7.1, 40], [7.5, 95], [8.05, 128], [8.35, 150], [8.7, 140], [9.7, 140], [10.2, 80]]); ladle = kf(t, [[6.5, -30], [6.85, 10], [7.1, 34], [7.5, 0], [8.05, -8], [8.35, -34], [8.7, -36], [POUR, -36], [POUR + 0.2, -12], [9.75, -12], [10.2, -20]]); }
  if (t > 16.7) { arm = kf(t, [[16.7, 78], [17.2, 34], [17.5, 40], [18.0, 84], [18.8, 84], [HANG, 142], [19.6, 138], [20.2, 80]]); ladle = kf(t, [[16.7, -30], [17.2, 40], [17.5, 20], [18.0, -2], [18.8, -2], [HANG, -40], [19.6, -40], [20.2, -30]]); }
  const flip = (t > 6.62 && t < 7.55) || (t > 21.5 && t < 22.55), rest = t > 22.6;
  return { x, y, flip, p: { legs: v > 30 ? q5((x / 26) % (2 * Math.PI), Math.PI / 4) : 0, wind: q5(cl(v / 330), 0.5), nod: q5(kf(t, [[5.6, 0], [6.0, -22], [6.4, -22], [6.6, 0], [6.9, 14], [7.4, 0], [9.9, 0], [10.2, -14], [12, -10], [12.6, 0], [16.6, 0], [17.1, 20], [17.7, 6], [BLOW - 0.15, -8], [BLOW, 8], [18.8, 6], [HANG, -14], [20.8, -20], [22.4, -24], [23.4, -20], [24.6, 16]]), 4), arm: q5(arm, 6), ...(rest ? {} : { ladle: q5(ladle, 6) }), soup: t > 7.15 && t < POUR + 0.45, shut: t > 24.4 || Math.abs(t - 15) < 0.07, puff: t > BLOW - 0.1 && t < BLOW + 0.45 } }; }
const bowl = (n) => { const f = n.flip ? -1 : 1, a = n.p.arm * Math.PI / 180, g = (n.p.ladle ?? 0) * Math.PI / 180, wx = 18 + Math.sin(a) * 52, wy = -96 + Math.cos(a) * 52; return [n.x + f * (wx + 107 * Math.cos(g) + 6 * Math.sin(g)), n.y + wy + 107 * Math.sin(g) - 8 * Math.cos(g)]; };

const swallow = [6.3, 6.75, 7.2, 7.7, 8.2], clump = (k) => [TREE + CLUMPS[k][0], G - 10 + CLUMPS[k][1]];
const INNER = Array.from({ length: 34 }, (_, i) => ({ u: -0.72 + 1.4 * noise(i + 3), v: 0.1 + 0.62 * noise(i + 41), k: i % 5, s: 0.55 + noise(i + 9) * 0.6 })).filter((q) => !(q.v > 0.62 && q.u < 0.4)), HUNG = [-0.6, 0.3];

export function frame(f) {
  const t = f / FPS, tk = Math.floor(f / 2) * 2 / FPS, list = [];
  const Z = kf(t, [[0, 1.62], [1.8, 1.55], [3.4, 1.22], [5.5, 1.2], [6.7, 1], [7.1, 1], [8.3, 1.5], [WAKE + 0.2, 1.5], [11.4, 1.04], [12.6, 1.08], [14.6, 1.5], [16.6, 1.42], [18, 1.75], [19.6, 1.7], [RISE, 1.18], [21.9, 1.05], [23.2, 0.9], [28, 0.88]]);
  let fx = kf(t, [[0, 900], [1.8, 890], [3.4, 850], [5.5, 860], [6.7, 1150], [7.1, 1150], [8.3, 900], [WAKE + 0.2, 900], [11.4, 1080], [12.6, 1240], [14.6, 1480], [16.6, 1440], [18, 1500], [19.6, 1510], [RISE, 1520], [21.9, 1500], [23.4, 1180]]), fy = kf(t, [[0, 470], [1.8, 500], [3.4, 610], [5.5, 610], [6.7, 540], [7.1, 540], [8.3, 640], [WAKE + 0.2, 640], [11.4, 600], [14.6, 700], [18, 760], [19.6, 740], [RISE, 600], [23.2, 600]]);
  fx = cl(fx, 962 / Z, 2300 - 962 / Z); fy = cl(fy, 542 / Z, 1250 - 542 / Z);
  const thump = CLANG.reduce((a, c) => a + (t > c ? Math.exp(-(t - c) * 9) * Math.sin((t - c) * 60) * 5 : 0), 0), S = (x, y) => [960 + (x - fx) * Z, 540 + (y - fy) * Z + thump];
  const put = (name, p, x, y, o = {}) => { const a = o.a ?? 1; if (a <= 0.004) return; const r = (o.r ?? 0) * Math.PI / 180, k = (o.s ?? 1) * Z, c = Math.cos(r) * k, q = Math.sin(r) * k, [X, Y] = S(x, y); list.push({ name, p: p ?? {}, m: [c * (o.fx ?? 1), q * (o.fx ?? 1), -q * (o.fy ?? 1), c * (o.fy ?? 1), X, Y], a, light: o.light }); };
  const holes = [], glow = (x, y, r, a) => { const [X, Y] = S(x, y); if (a > 0.01) holes.push([X, Y, r * Z, cl(a)]); }, night = kf(t, [[RISE + 0.7, 0], [23.6, 1]]), d = darkness(t), dk = darkness(tk), kn = knight(tk), n = pip(t), np = pip(tk).p;

  put("sky", {}, 0, 0); put("night", {}, 0, 0, { a: night }); put("stars", {}, 0, 0, { a: kf(t, [[22.8, 0], [24.2, 1]]), light: true });
  put("ruin", {}, 0, 0); put("scope", {}, 640, G - 6);
  CLUMPS.forEach((_, k) => { const [x, y] = clump(k), gone = kf(t, [[swallow[k], 0], [swallow[k] + 0.7, 1]]), sway = Math.sin(t * 0.9 + k) * 1.2; put("bloom", { k, lit: 0 }, x, y, { r: sway, a: cl(gone * 1.6) }); put("bloom", { k, lit: 1 }, x, y, { r: sway, a: 1 - gone, s: 1 - gone * 0.12 }); glow(x, y, 520, 0.8 * (1 - gone)); });
  const lamp = kf(t, [[BLOW, 0], [BLOW + 0.4, 0.5], [HANG + 0.4, 0.7], [RISE, 1], [23.4, 0.6]]); glow(t < HANG ? bowl(n)[0] : d.x, t < HANG ? bowl(n)[1] : d.y - 300, 700, lamp); glow(kn.x, kn.y - 60, 480, 0.35);
  const dead = kf(t, [[6.4, 0], [8.8, 1]]); put("light", { k: 0 }, 0, 0, { a: 1 - dead, light: true });
  const mood = [0, 1, 2].map((i) => Math.round(lerp(lerp([40, 22, 60][i], [26, 40, 48][i], dead), [20, 14, 72][i], night))); list.push({ shade: kf(t, [[0, 0.1], [6.4, 0.12], [8.8, 0.54], [18.3, 0.56], [RISE, 0.46], [23.6, 0.42]]), tint: mood.join(), holes }); put("light", { k: 1 }, 0, 0, { a: 0.6 * night, light: true });

  for (let i = 0; i < 16; i++) { const s0 = noise(i + 90) * 5.5, life = 3.6, q = (t - s0) / life, [cx, cy] = clump(i % 5); if (q > 0 && q < 1) put("petal", { on: t < 6.6 + noise(i) }, cx - 200 + noise(i + 7) * 300 + q * 200 + Math.sin(q * 11 + i) * 30, cy + 60 + q * (820 - cy), { s: 0.9, r: q * 400 + i * 70, a: 1 - cl((q - 0.85) / 0.15) }); }

  // the Dark, behind the trunk and in front of its flowers
  const fade = 1 - kf(t, [[22.5, 0], [23.7, 1]]); const body = () => put("dark", bodyP(dk, tk), d.x, d.y, { fx: d.sx, fy: d.sy, a: fade }); const front = t < CHARGE || t >= OUT; if (!front) body(); else { put("tree", {}, TREE, G - 10); body(); }
  // what it has swallowed, and what lights up again inside it
  const hung = inDark(d, ...HUNG); INNER.forEach((q, i) => { const at = inDark(d, q.u, q.v), t0 = swallow[q.k] + noise(i + 70) * 0.5, e = cl((t - t0) / 0.75); if (e > 0 && e < 1) { const [cx, cy] = clump(q.k), sx = cx + (noise(i) - 0.5) * 260, sy = cy + (noise(i + 5) - 0.5) * 120, s = sm(e); put("petal", { on: e < 0.72 }, lerp(sx, at[0], s) + Math.sin(e * 6 + i) * 24, lerp(sy, at[1], s) - Math.sin(e * 3.14) * 50, { s: q.s * 1.5, r: t * 240 + i * 60 }); }
    const far = Math.hypot(q.u - HUNG[0], (q.v - HUNG[1]) * 1.4), l0 = HANG + 0.25 + far * 0.75, on = cl((t - l0) / 0.3); if (t > l0) { const go = kf(t, [[RISE + 0.5 + noise(i) * 0.4, 0], [23.4 + noise(i + 2) * 0.5, 1]]), X = lerp(at[0], 140 + ((i * 0.618) % 1) * 2020, go), Y = lerp(at[1], 40 + noise(i + 17) * 270, go), s = on * q.s * lerp(1.15, 0.95, go) * (1 + 0.1 * Math.sin(t * 4 + i)); put("petal", { on: true }, X, Y, { s, r: i * 47 + t * 8 }); } });
  // the petal Pip saves
  const seat = bowl(n), saved = () => { if (t > 13 && t < 25) { const got = 17.32, on = t > BLOW + 0.12; let X = 1492, Y = 1000; if (t >= got && t < HANG) [X, Y] = seat; if (t >= HANG) { const go = kf(t, [[RISE + 0.5, 0], [23.6, 1]]), h0 = lay(bowl(pip(HANG)), hung, sm(cl((t - HANG) / 1.2))); X = lerp(h0[0], 1020, go); Y = lerp(h0[1], 215, go); } put("petal", { on }, X, Y, { s: on ? 1.5 + 0.4 * Math.exp(-((t - HANG - 0.1) ** 2) * 14) : 1.3, r: 20, a: kf(t, [[13, 0], [13.6, 1]]) }); } };
  if (t >= HANG + 0.4) saved();
  // its two worried hands
  const loc = (x, y) => [q5((x - dk.x) / dk.sx, 12), q5((y - dk.y) / dk.sy, 12)], w1 = inDark(dk, -0.95, 0.42), w2 = inDark(dk, 0.35, 0.36), wr = Math.sin(tk * 7) * 8, grip = kf(tk, [[HIDE - 0.35, 0], [HIDE + 0.1, 1], [LET, 1], [20.9, 0]]), reach = kf(tk, [[6, 0], [6.5, 1], [8.7, 1], [9.4, 0]]), alarm = kf(tk, [[WAKE + 0.3, 0], [WAKE + 0.7, 1], [HIDE - 0.4, 1], [HIDE, 0]]), sh = t > HIDE && t < HANG ? Math.sin(f * 2.1) * 5 : 0;
  const mid = inDark(dk, -0.1, 0.42); let h1 = [mid[0] - 34 * dk.sx - 26 + wr, mid[1] + wr * 0.6], h2 = [mid[0] + 34 * dk.sx + 26 - wr, mid[1] - wr * 0.4]; const now = swallow.findIndex((s) => t < s + 0.45), at = clump(now < 0 ? 4 : now); h1 = lay(h1, [lerp(dk.x, at[0], 0.75) - 60, at[1] + 130 + 40 * Math.sin(tk * 9)], reach); h2 = lay(h2, [at[0] + 40, at[1] + 150 - 40 * Math.sin(tk * 9)], reach); h1 = lay(h1, inDark(dk, -0.95, 0.84), alarm); h2 = lay(h2, inDark(dk, 1.05, 0.84), alarm); const slip = kf(tk, [[20.15, 0], [LET, 1]]) * 34; h1 = lay(h1, [TREE - 78 - slip, 640], grip); h2 = lay(h2, [TREE + 84 + slip, 668], grip);
  const drawHands = () => put("hands", { w: DW, h: DH, l: q5(dk.l, 30), h1: loc(...h1), h2: loc(...h2) }, d.x + sh * grip, d.y, { fx: d.sx, fy: d.sy, a: 1 - kf(t, [[22.1, 0], [22.9, 1]]) });
  if (t >= LET && !front) drawHands();
  if (!front) put("tree", {}, TREE, G - 10);
  if (t < LET || front) drawHands();

  // petals always falling, left to right; the first one lands on the Dark's brow and goes out
  { const e = cl(t / 1.35), to = inDark(d, -0.18, 0.93); if (t < 2.5) { const out = t > 1.5, X = t < 1.35 ? lerp(700, to[0], e) + Math.sin(e * 9) * 34 : to[0], Y = t < 1.35 ? lerp(150, to[1], e ** 1.2) : to[1]; put("petal", { on: !out }, X, Y, { s: 1.7, r: Math.sin(t * 5) * 60, a: 1 - cl((t - 2.1) / 0.4) }); if (out && t < 2.4) put("steam", { k: 0 }, X, Y, { s: 0.16 + (t - 1.5) * 0.1, a: 0.8 * (1 - (t - 1.5) / 0.9) }); } }

  put("block", {}, BLOCK, G + 16); put("pot", {}, 418, TOP + 8);
  if (t < 12) put("steam", { k: Math.floor(t * 4) % 3 }, 418, TOP - 70, { s: 0.3, a: 0.5 });
  // the bird leaves her nest at the first blow, and comes home at the end
  const nest = onHelm(kn, 6, -138); if (t < CLANG[0] + 0.05) put("bird", { fly: 0 }, nest[0], nest[1] + 6, { s: 0.95 }); else if (t < 5.8) { const e = (t - CLANG[0]) / 1.8; put("bird", { fly: 1, up: Math.floor(t * 9) % 2 }, nest[0] + e * 1500, nest[1] - 330 * Math.sin(Math.min(1, e * 1.3) * 1.57) - e * 220, { s: 0.95, r: -12 }); } else if (t > 24) { const e = sm(cl((t - 24) / 1.5)); put("bird", e < 1 ? { fly: 1, up: Math.floor(t * 8) % 2 } : { fly: 0 }, lerp(60, nest[0], e), lerp(330, nest[1] + 6, e ** 1.6), { s: 0.95 }); }
  put("knight", kn.p, kn.x, kn.y);
  // snores
  if (t < 9.3 || t > 15.4) { const home = onHelm(kn, 92, -30), c = 2.4; for (let j = 0; j < 2; j++) { const q = ((t + j * 1.2) % c) / c; if (!(t < 9.3 && t > 8.6)) put("snore", {}, home[0] + 20 + q * 70, home[1] - 6 - q * 90, { s: 0.35 + q * 0.45, a: Math.sin(q * 3.14) * (t > 15.4 ? cl((t - 15.4) / 0.5) : 1) * 0.9 }); } }
  // the gong
  CLANG.forEach((c) => { const a = t - c; if (a > 0 && a < 0.4) { const b = bowl(pip(c)); put("clang", { g: a < 0.12 ? 0.2 : a < 0.24 ? 0.6 : 1 }, b[0], b[1], { s: 1, a: 1 - cl((a - 0.2) / 0.2) }); } });
  if (t < HANG + 0.4) saved();
  // hot soup, then steam
  if (t > POUR + 0.1 && t < POUR + 0.75) { const b = bowl(n), m = onHelm(kn, 34, -22), e = cl((t - POUR - 0.1) / 0.18), z = cl((t - POUR - 0.5) / 0.25), P = (q) => [lerp(b[0] + 8, m[0], q), lerp(b[1], m[1], q * q)]; const pts = Array.from({ length: 9 }, (_, i) => S(...P(lerp(z, e, i / 8)))); list.push({ rope: "soup", a: 1, w: 15 * Z, pts }); }
  if (t > POUR + 0.7 && t < 13) { const a = kf(t, [[POUR + 0.7, 0], [WAKE - 0.2, 1], [WAKE + 0.8, 0.9], [12.4, 0]]), m = onHelm(kn, 40, -50); put("steam", { k: Math.floor(t * 8) % 3 }, m[0], m[1], { s: 0.35 + a * 0.55, a, r: 14 }); }
  put("pip", np, n.x, n.y, { fx: n.flip ? -1 : 1 });
  // the cloak over them both
  { const e = kf(t, [[22.7, 0], [23.6, 1]]); if (e > 0) put("cover", {}, lerp(1010, 1218, e), G + 34, { fx: lerp(0.35, 0.82, e), fy: lerp(0.75, 0.8, e) - Math.sin(e * 3.14) * -0.18, a: cl(e * 6) }); }
  { const [X, Y] = [960, 945], a = kf(t, [[24.6, 0], [25.6, 1]]); if (a > 0.004) list.push({ name: "title", p: {}, m: [1, 0, 0, 1, X, Y + 10], a }); }
  return list;
}
export const key = (d) => d.name + JSON.stringify(d.p);
