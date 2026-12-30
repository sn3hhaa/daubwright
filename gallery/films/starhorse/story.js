// Starhorse as one shot, always left to right: where everything is in every frame, for the rough and the painted film.
import { LAND, airborne, bones, depth, gallop, mixPose, stand, starFoal, walk } from "./horse.js";
export const W = 1920, H = 1080, FPS = 24, SECONDS = 26, FRAMES = FPS * SECONDS;
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, sm = (t) => t * t * (3 - 2 * t);
const kf = (t, k) => { if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t < k[i][0]) { const q = (t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]), e = k[i][2]; return lerp(k[i - 1][1], k[i][1], e === "l" ? q : e === "i" ? q * q : e === "o" ? 1 - (1 - q) ** 2 : sm(q)); } return k.at(-1)[1]; };
const noise = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const GROUND = 850, JUMP = 8.0, DOWN = 10.4, HALT = 12.9, TAP = 17.2, HEART = 18.0, BORN = 19.6, BOLT = 22.3, AFTER = 22.75;
export const MARKS = { "first hoof": 0.5, "whole horse": 3.4, leap: JUMP, landing: DOWN, "she stops": HALT, "stars pass her": 14, "the tap": TAP, "the foal": BORN, "she nudges it": 21.95, "foal bolts": BOLT };

// how fast she goes, in strides a second; the ground follows from it
const pace = (t) => t < 14 ? kf(t, [[0, 0.42], [1.6, 0.6], [3.4, 1.5], [JUMP, 1.5], [JUMP + 0.01, 0], [DOWN, 0], [DOWN + 0.01, 1.35], [11.6, 1.1], [12.5, 0.6], [HALT, 0]]) : kf(t, [[AFTER, 0], [AFTER + 0.7, 1.6]]);
const sim = [{ ph: 0.86, x: 0 }], hits = [];
for (let f = 1; f < FRAMES + 1; f++) { const t = f / FPS, a = sim[f - 1], v = pace(t), n = { ph: a.ph + v / FPS, x: a.x + (t >= JUMP && t < DOWN ? 700 : t < 14 ? v * 520 : 0) / FPS }; if (t < 12.3) for (const [leg, at] of Object.entries(LAND)) if (v > 0.2 && Math.floor(n.ph - at) > Math.floor(a.ph - at)) hits.push({ t, leg, x: n.x, ph: n.ph, f }); sim.push(n); }
{ const n = sim[Math.round(DOWN * FPS)]; hits.push({ t: DOWN, leg: "fn", x: n.x, ph: 0, land: true }); }

export function mareAt(t) { // pose, screen place
  const f = Math.min(FRAMES, Math.max(0, Math.round(t * FPS))), s = sim[f]; let p = gallop(s.ph), y = 0;
  if (t >= JUMP - 0.12 && t < DOWN + 0.2) { const base = gallop(sim[Math.round(JUMP * FPS)].ph), q = cl((t - JUMP) / (DOWN - JUMP)), arc = 4 * q * (1 - q); y = -arc * 270; const reach = { ...airborne, pitch: lerp(-15, 14, q), wave: t * 0.9, fn: [lerp(66, 40, sm(q)), lerp(-70, 38, sm(q)), lerp(-100, 46, sm(q))], ff: [lerp(74, 46, sm(q)), lerp(-30, 44, sm(q)), lerp(-60, 50, sm(q))], neck: lerp(48, 60, q), hn: airborne.hn.map((v, i) => lerp(v, [30, -60, -70, -90][i], sm(cl(q * 2 - 1)))), hf: airborne.hf.map((v, i) => lerp(v, [44, -58, -52, -80][i], sm(cl(q * 2 - 1)))) }; p = mixPose(base, reach, sm(cl((t - JUMP + 0.12) / 0.4))); p = mixPose(p, gallop(s.ph), sm(cl((t - DOWN + 0.06) / 0.24))); }
  const onfoot = stroll(t);
  const halt = sm(cl((t - 12.15) / 0.75)) * (1 - sm(cl((t - AFTER + 0.35) / 0.55)));
  if (halt > 0) { const br = Math.sin((t - HALT) * 4.4) * kf(t, [[HALT, 1], [15, 0.35], [18, 0.2]]), up = kf(t, [[13.5, 0], [14.1, 1], [16.2, 1], [16.8, 0.2], [19.4, 0.25], [20.9, 0.0], [22.1, 0.0], [22.6, 0.9]]);
    let r = { ...stand, wave: t * 0.45, tail: 0.12 + kf(t, [[HALT - 0.5, 0.7], [13.8, 0]]), neck: 44 - up * 16 + br * 1.6 + (up < 0 ? -up * 22 : 0), head: 62 - up * 24 + br, ear: up > 0.4 ? -6 : 0, pitch: br * 0.5 };
    const nz = kf(t, [[20.7, 0], [21.3, 1], [21.75, 1], [21.95, 1.18], [22.15, 1], [22.6, 0]]); r.neck = lerp(r.neck, 77, nz); r.head = lerp(r.head, 44, nz);
    const step = kf(t, [[16.5, 0], [17.0, 1]]), lift = kf(t, [[16.55, 0], [16.95, 1], [17.08, 1], [TAP, 0, "i"], [17.5, 0]]); r = { ...r, fn: [r.fn[0] + lift * 62 + step * (1 - lift) * 12, r.fn[1] - lift * 78 + step * (1 - lift) * 12, r.fn[2] - lift * 110 + step * 10], head: r.head + step * 6 };
    if (onfoot > 0 && onfoot < 1) r = mixPose(r, { ...walk(onfoot * 1.6), wave: r.wave, neck: r.neck + 6 }, sm(cl(Math.min(onfoot, 1 - onfoot) * 6)));
    p = mixPose(p, r, halt); }
  return { p, y, ph: s.ph, x: s.x };
}
const pan = (t) => kf(t, [[HALT + 0.2, 0], [14.6, 280]]), stroll = (t) => kf(t, [[19.7, 0], [21.2, 1]]);
const WORLD = sim[Math.round(9.2 * FPS)].x;
const hoofOf = (p, leg) => bones(p).legs[leg].at(-1);
const mx = (t) => kf(t, [[0, 960], [3.4, 960], [6, 860], [JUMP, 820], [DOWN, 940], [HALT, 900]]) - pan(t) + stroll(t) * 262 + (t > AFTER ? 380 * Math.max(0, t - AFTER) ** 2 * 1.5 : 0);
export const foalStand = { ...stand, neck: 46, head: 40, hf: [40, -30, 10, 30], hn: [12, -46, -14, 20], ff: [16, 14, 36], fn: [-12, -12, 14] };
const FX = 1300, FS = 0.84, foalY = GROUND - depth(foalStand, true) * FS, chart = starFoal(foalStand), STARS = Object.values(chart.pts), node = ([x, y]) => [FX + x * FS, foalY + y * FS];

export function frame(f) {
  const t = f / FPS, tk = Math.floor(f / 2) * 2 / FPS, list = [], b = Math.floor(f / 6) % 2, holes = [];
  const Z = kf(t, [[0, 3.3], [1.5, 3.1], [3.6, 1], [6, 0.95], [JUMP, 0.88], [DOWN, 0.9], [HALT, 1.08], [14.6, 1], [16.6, 1.24], [18.6, 1.36], [22.0, 1.42], [23.2, 0.95]]), m0 = mareAt(t), cx = mx(t);
  const fx = kf(t, [[0, 1010], [1.2, 1060], [3.6, 960], [14.6, 960], [17, 985], [18.6, 1000], [22, 1090], [23.2, 960]]), fy = kf(t, [[0, 850], [1.5, 830], [3.6, 640], [JUMP, 620], [HALT, 690], [18.6, 705], [22, 715], [23.2, 640]]), sy = kf(t, [[0, 830], [1.5, 790], [3.6, 620], [HALT, 660], [18.6, 590], [22, 590], [23.2, 620]]);
  const S = (x, y) => [960 + (x - fx) * Z, sy + (y - fy) * Z], camY = 0;
  const put = (name, p = {}, x = 0, y = 0, o = {}) => { const a = o.a ?? 1; if (a <= 0.004) return; const r = (o.r ?? 0) * Math.PI / 180, k = o.s ?? 1, c = Math.cos(r) * k, q = Math.sin(r) * k; if (x < -1600 && !o.wide) return; list.push({ name, p, m: [c * (o.fx ?? 1), q * (o.fx ?? 1), -q * (o.fy ?? 1), c * (o.fy ?? 1), x, y], a, light: o.light, clip: o.clip }); };
  const scr = (name, p, x, y, o = {}) => { const [X, Y] = S(x, y); put(name, p, X, Y, { ...o, s: (o.s ?? 1) * Z, ...(o.clip?.r && { clip: { x: S(o.clip.x, 0)[0], y: S(0, o.clip.y)[1], r: o.clip.r * Z } }) }); };
  const glow = (x, y, r, a) => { const [X, Y] = S(x, y); if (a > 0.01) holes.push([X, Y, r * Z, cl(a)]); };
  const rope = (pts, w, a = 1) => a > 0.01 && list.push({ rope: "thread", a, w: w * Z, pts: pts.map(([x, y]) => S(x, y)) });
  const travel = m0.x + pan(t);

  put("sky", {}, -20 - travel * 0.035 - t * 3, -40);
  const known = kf(t, [[3, 0.35], [14, 0.4], [17, 0.75], [24, 0.9]]); put("dust", {}, -30 - travel * 0.05 - t * 4, 0, { a: known });
  [[1500, 250, 0.62, 0], [2900, 380, 0.9, 1], [3700, 190, 0.45, 2], [6700, 300, 0.7, 2]].forEach(([x, y, s, k]) => { const X = x - travel * 0.42; if (X > -300 && X < 2300) scr("orb", { k }, X, y, { s }); });

  // the sleeping world she leaps
  const wx = 890 + WORLD - travel; if (wx > -1500 && wx < 3500) { const y = kf(t, [[5, 800], [JUMP, 770], [DOWN, 770], [HALT, 860]]); scr("world", {}, wx, y); const seen = S(cx + 60, 0)[0]; const wave = t < 8.15 ? -1 : t > DOWN + 0.4 ? W : seen; if (wave > 0) { scr("cities", {}, wx, y, { a: kf(t, [[8.15, 0], [8.7, 1]]), clip: [0, 0, wave, H], light: true }); scr("cities", {}, wx, y, { a: 0.5 * kf(t, [[8.15, 0], [8.7, 1]]), clip: [0, 0, wave + 90, H], light: true }); glow(Math.min(cx, wx + 700), y + 160, 900, 0.75 * kf(t, [[8.1, 0], [8.9, 1]])); glow(wx - 200, y + 200, 1000, 0.6 * kf(t, [[8.6, 0], [9.6, 1]])); } }

  // stars struck by her hooves stay behind her, rising
  hits.forEach((q, i) => { if (t < q.t || t > 14.2) return; const age = t - q.t, p = mareAt(q.t), foot = q.land ? [120, 0] : hoofOf(p.p, q.leg), hx = mx(q.t) + foot[0] - (travel - p.x), y0 = GROUND + (q.leg === "hf" || q.leg === "ff" ? -16 : 4), rise = (1 - Math.exp(-age * 0.7)) * (150 + noise(i) * 430), X = hx, Y = y0 - rise;
    if (X > -400) { if (age < 0.34) scr("burst", { g: age < 0.09 ? 0.15 : age < 0.18 ? 0.5 : 1 }, X, y0, { s: q.t < 3 ? 0.62 : 0.5, a: 1 - cl((age - 0.2) / 0.14), light: true }); if (age < 0.8) scr("ring", {}, X, y0 + 6, { s: 0.2 + age * 0.75, a: 0.8 * (1 - age / 0.8) }); scr("star", { k: i % 3 }, X, Y, { s: (0.6 + noise(i + 9) * 0.5) * Math.min(1, age * 5), r: age * 22, light: true, a: t > 13 ? 1 - cl((t - 13) / 1.2) : 1 }); glow(X, Y, 330, 0.55 * Math.min(1, age * 8) * (1 - cl((t - 13) / 1.2))); glow(X, y0, 760, 0.34 * cl(age / 0.13) * Math.exp(-age * 1.5)); } });
  // and when she has stopped, they come on without her
  const pose = foalAt(t);
  if (t > 13.3) { for (let i = 0; i < 46; i++) { const s0 = 13.5 + noise(i + 40) * 2.2, d = 2.3 + noise(i + 70), q = (t - s0) / d; if (q > 0) { const X = lerp(-120, 2300, q), y = 60 + noise(i + 5) * 420 - Math.sin(q * 3) * 70; if (q < 1) { scr("star", { k: i % 3 }, X, y, { s: 0.3 + noise(i + 3) * 0.45, r: t * 30, light: true }); glow(X, y, 260, 0.4); } } }
    STARS.forEach((pt, i) => { const s0 = 13.75 + i * 0.06, q = cl((t - s0) / 1.9), e = 1 - (1 - q) ** 2.6; if (q <= 0) return; const [x1, y1] = node(pt), x0 = -140, y0 = 170 + noise(i + 11) * 380, X = lerp(x0, x1, e), Y = lerp(y0, y1, e * e) - Math.sin(e * Math.PI) * (120 + 90 * noise(i)); const gone = kf(t, [[BORN + 0.2, 0], [BORN + 0.9, 1]]); scr("star", { k: 0 }, X, Y, { s: 0.27 * (1 + 0.12 * Math.sin(t * 5 + i)), r: t * 14 + i * 40, light: true, a: 1 - gone }); glow(X, Y, 240, 0.42); }); }
  // a hint of the lines while the gap waits; then the last star arrives and they run out from the heart
  if (t > 15.6 && t < BORN + 0.7) { const hint = 0.5 * kf(t, [[15.7, 0], [16.6, 1]]), g = (t - HEART) / 1.1, fade = kf(t, [[BORN, 0], [BORN + 0.6, 1]]), at = (i) => i === "heart" ? chart.heart : chart.pts[i]; chart.lines.forEach(([i, j], n) => { const fromHeart = i === "heart", A = node(at(i)), B = node(at(j)), q = cl((g - (fromHeart ? 0 : 0.2 + 0.028 * n)) / 0.3), seg = (e) => [A, [lerp(A[0], B[0], e * 0.5) + 1, lerp(A[1], B[1], e * 0.5) - 2], [lerp(A[0], B[0], e), lerp(A[1], B[1], e)]]; if (!fromHeart) rope(seg(1), 2.6, hint * (1 - fade) * (1 - q)); if (q > 0) rope(seg(q), 4.6, 1 - fade); }); if (t < HEART) { const [hx, hy] = node(chart.heart), R = 21 + 2.5 * Math.sin(t * 5); rope(Array.from({ length: 13 }, (_, k) => [hx + Math.cos(k / 12 * 6.2) * R, hy + Math.sin(k / 12 * 6.2) * R]), 3, hint * 2.2); } }

  // the foal, filling with paint from the heart outwards
  if (t > 18.9 && pose.x < 2500) { const r = kf(t, [[18.9, 0], [20.0, 520, "i"]]), h = node(chart.heart); if (r > 2) scr("foal", { pose: round(pose.p, tk), b }, pose.x, pose.y, { s: FS, ...(r < 515 && { clip: { x: h[0], y: h[1], r } }) }); glow(pose.x, pose.y - 20, 760, 0.95 * cl(r / 300)); }
  // the mare
  { const m = mareAt(tk), y = GROUND + m0.y - depth(m.p) + suspension(m.ph, pace(t)), near = Z > 1.35, lit = hits.some((q) => t >= q.t && t - q.t < 0.42) || t > 18.6 || (t > JUMP + 0.5 && t < DOWN) || (t > TAP && t < TAP + 0.6); if (cx < 2500) { scr(near ? "mareBig" : "mare", { pose: round(m.p, tk), lit: 1, b, shut: (t > 21.2 && t < 22.1) || (t > 16.1 && t < 16.25) }, cx, y, { s: near ? 1 / 2.4 : 1 }); glow(cx + 40, y, 620, kf(t, [[0.3, 0.12], [3.4, 0.5], [12.6, 0.42], [13.4, 0.2], [18.6, 0.3], [20, 0.55]])); } }
  // the tap, and the last star going up into the gap
  if (t > TAP) { const a = t - TAP, foot = hoofOf(mareAt(TAP).p, "fn"), x0 = mx(TAP) + foot[0], h = node(chart.heart), q = cl((t - TAP - 0.12) / (HEART - TAP - 0.12)), e = sm(q); if (a < 0.9) { scr("ring", {}, x0, GROUND + 6, { s: 0.15 + a * 0.6, a: 1 - a / 0.9 }); glow(x0, GROUND, 560, 0.8 * Math.exp(-a * 2.4)); } if (t < BORN + 0.3) { const X = lerp(x0, h[0], e), Y = lerp(GROUND, h[1], e) - Math.sin(e * Math.PI) * 170; scr("star", { k: 0 }, X, Y, { s: 0.75 + 0.35 * Math.exp(-((t - HEART) ** 2) * 18), r: t * 60, light: true, a: 1 - kf(t, [[19.2, 0], [BORN + 0.3, 1]]) }); glow(X, Y, 480 + 300 * cl((t - HEART) * 2), 0.8); } }
  // her sparks when the foal shakes off its lines
  if (t > 20.35 && t < 21.4) STARS.forEach((pt, i) => { const q = (t - 20.35) / 1.05, [x, y] = node(pt), a = noise(i) * 6.28; scr("star", { k: i % 3 }, x + Math.cos(a) * q * 260, y + Math.sin(a) * q * 150 + q * q * 120, { s: 0.34 * (1 - q), light: true, r: t * 90 }); });
  // the two of them run out of the picture and the dark closes behind them, left to right
  if (t > BOLT) for (const [i, [who, t0]] of [["f", BOLT + 0.1], ["m", AFTER + 0.1]].entries()) for (let k = 0; k < 9; k++) { const at = t0 + k * 0.17, age = t - at, X = who === "f" ? foalAt(at).x - 40 : mx(at) - 30; if (age > 0 && X < 2060 && t < 25.5) { if (age < 0.34) scr("burst", { g: age < 0.09 ? 0.15 : age < 0.18 ? 0.5 : 1 }, X, GROUND, { s: i ? 0.45 : 0.3, light: true, a: 1 - age / 0.34 }); scr("star", { k: k % 3 }, X, GROUND - (1 - Math.exp(-age)) * (120 + noise(k + i * 9) * 220), { s: 0.5 * Math.min(1, age * 5), light: true, r: age * 30, a: 1 - cl((age - 1.1) / 0.7) }); glow(X, GROUND - 60, 520, 0.85 * Math.exp(-age * 1.9) * (1 - cl((age - 0.9) / 0.8))); } }
  const deep = kf(t, [[0, 1], [0.42, 0.84], [1.6, 0.76], [3.6, 0.42], [7, 0.36], [12.6, 0.45], [13.6, 0.74], [15.4, 0.58], [18.5, 0.5], [20.2, 0.26], [22.6, 0.3], [24.2, 1], [26, 1]]); list.push({ shade: deep, holes: holes.map((q) => [q[0], q[1], q[2], q[3] * kf(t, [[24.4, 1], [25.4, 0]])]) });
  const warm = kf(t, [[12.5, 0], [13.4, 1], [17.6, 1], [19.2, 0]]); if (warm > 0 && Z < 1.35) { const m = mareAt(tk); scr("mareRim", { pose: round(m.p, tk) }, cx, GROUND + m0.y - depth(m.p) + suspension(m.ph, pace(t)), { a: warm }); }
  return list;
}
function suspension(ph, v) { const p = ((ph % 1) + 1) % 1; return p > 0.72 && v > 0.3 ? -Math.sin((p - 0.72) / 0.28 * Math.PI) * 34 : 0; }
function foalAt(t) { // finds its feet, shakes, touches noses, goes
  const wob = kf(t, [[BORN, 0], [19.9, 1], [20.3, 0.2], [20.4, 0]]), shake = t > 20.4 && t < 21.0 ? Math.sin((t - 20.4) * 48) * (1 - (t - 20.4) / 0.6) : 0, w = Math.sin(t * 15) * wob, kiss = -kf(t, [[21.9, 0], [22.05, 1], [22.3, 0]]), dip = kf(t, [[19.6, 0], [19.9, 1], [20.3, 0]]);
  let p = { ...foalStand, hf: [40 + w * 9 + dip * 14, -30 - dip * 24, 10 + w * 8, 30], hn: [12 - w * 9 + dip * 12, -46 - dip * 16, -14, 20], ff: [16 + w * 12, 14 - w * 14, 36], fn: [-12 - w * 14, -12 + w * 18, 14], pitch: shake * 5 + w * 2.5, neck: 46 + shake * 16 - kiss * 10 + dip * 12, head: 40 - shake * 26 - kiss * 26, wave: t * 1.2 + shake, tail: 0.15 + Math.abs(shake) * 0.7, ear: -4 };
  let x = FX - kiss * 16, y = 0; if (t > BOLT) { const a = t - BOLT, ph = 0.62 + a * 1.9, g = gallop(ph); p = mixPose(p, { ...g, neck: g.neck - 12 }, sm(cl(a / 0.3))); x = FX + 1150 * a * a * 0.9 + 60 * a; y = suspension(ph, 1); }
  return { p, x, y: GROUND - depth(p, true) * FS + y };
}
/** Angles to the nearest couple of degrees, so that poses repeat and are painted once. */
function round(p) { const q = (v, s) => Math.round(v / s) * s, o = {}; for (const k in p) o[k] = Array.isArray(p[k]) ? p[k].map((v) => q(v, 2)) : k === "tail" ? +q(p[k], 0.1).toFixed(1) : k === "wave" ? +((((q(p[k], 1 / 16)) % 1) + 1) % 1).toFixed(4) : k === "ear" ? q(p[k], 6) : k === "lift" ? 0 : q(p[k], 1); return o; }
export const key = (d) => d.name + JSON.stringify(d.p);
