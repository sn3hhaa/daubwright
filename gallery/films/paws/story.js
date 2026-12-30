// The whole film: what is where in every frame. The rough and the painted film both read it.
import { backAt, shoreX } from "./art.js";
export const W = 1920, H = 1080, FPS = 24, SECONDS = 30, FRAMES = FPS * SECONDS;
export const CUTS = { gull: 3.3, rush: 5.6, under: 11.2, up: 14.3 };
const { gull: A, rush: B, under: C, up: D } = CUTS, E = 17.4, TURN = 20.0, LIE = 20.7, BRAVE = 21.7, HOP = 22.75, ALL = 23.3, OUT = 25.8;
const R = Math.PI / 180, cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sm = (t) => t * t * (3 - 2 * t), lerp = (a, b, t) => a + (b - a) * t;
/** Keyframes [time, value, easing]: "l" level, "i" speeds up, "o" slows down, otherwise both. */
const kf = (t, k) => { if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t < k[i][0]) { const q = (t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]), e = k[i][2]; return lerp(k[i - 1][1], k[i][1], e === "l" ? q : e === "i" ? q * q : e === "o" ? 1 - (1 - q) ** 2 : sm(q)); } return k.at(-1)[1]; };
const cs = (y) => 0.36 + (y / 450) * 0.19, S = 0.62, GROUND = 450, SEAT = 0.48;
// who: where they bathe, how soon they run, where they hide, their place on the ferry, and when they climb on
const CREW = [
  { kind: "pig", at: [-300, 400], go: 0.18, hide: [760, 440], seat: [-55, 0], n: 1 }, { kind: "rabbit", at: [-960, 380], go: 0, hide: [860, 400], seat: [110, 1], n: 2 },
  { kind: "frog", at: [-790, 610], go: 0.1, hide: [800, 560], seat: [215, 1], n: 4 }, { kind: "cat", at: [250, 480], go: 0.3, hide: [900, 500], seat: [45, 0], n: 3 },
  { kind: "bear", at: [-1130, 600], go: 0.05, hide: [990, 430], seat: [0, 1], n: 6 }, { kind: "fox", at: [430, 390], go: 0.36, hide: [960, 560], seat: [228, 0], n: 5 },
  { kind: "tortoise", at: [-230, 590], go: 0.4, hide: [1060, 540], seat: [306, 0], n: 7 }, { kind: "hippo", at: [-520, 720], go: 0.14, hide: [1110, 470], seat: [-405, 0], n: 9 },
  { kind: "mouse", at: [60, 610], go: 0.46, hide: [720, 540], seat: [112, 2], n: 8 }, { kind: "hedgehog", at: [560, 610], go: 0.5, hide: [690, 490], seat: [138, 0], n: 0 },
];
export function frame(f) {
  const t = f / FPS, list = [], b = Math.floor(f / 6) % 2, two = Math.floor(f / 2); let stack = [1, 0, 0, 1, 0, 0];
  const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
  const T = (x = 0, y = 0, r = 0, sx = 1, sy = sx) => { const c = Math.cos(r * R), s = Math.sin(r * R); return [c * sx, s * sx, -s * sy, c * sy, x, y]; };
  /** o.sea: the height of the water it stands in; what is below shows only faintly. */
  const put = (name, p = {}, x = 0, y = 0, o = {}) => { if ((o.a ?? 1) < 0.004) return; const d = { name, p, m: mul(stack, T(x, y, o.r ?? 0, (o.flip ? -1 : 1) * (o.sx ?? 1) * (o.s ?? 1), (o.sy ?? 1) * (o.s ?? 1))), a: o.a ?? 1 }; if (o.sea == null) { list.push(d); return; } const [z, , , , , ty] = stack; if (o.ghost) list.push({ ...d, a: d.a * o.ghost }); list.push({ ...d, clip: { y: ty + (o.sea) * z, x0: stack[4], z } }); };
  if (t >= C && t < D) return under(), list;

  // ---- the camera, always in the same place on the same beach
  let cx, cy, z;
  if (t < A) { z = kf(t, [[0, 0.8], [A, 0.86]]); cx = kf(t, [[0, -380], [A, -330]]); cy = 330; }
  else if (t < B) { const u = t - A; z = kf(u, [[0, 1.2], [0.7, 1.22, "l"], [1.35, 2.3]]); cx = kf(u, [[0, -90], [0.7, -80], [1.35, 520]]); cy = kf(u, [[0, 130], [0.7, 130], [1.35, -85]]); }
  else if (t < C) { const u = t - B; z = kf(u, [[0, 0.84], [1.7, 0.86], [3.6, 1.3]]); cx = kf(u, [[0, -250], [1.7, -300], [3.6, -640]]); cy = kf(u, [[0, 330], [1.7, 330], [3.6, 310]]); }
  else { z = kf(t, [[D, 1.5], [E - 0.4, 1.56], [TURN - 0.4, 0.98], [OUT, 0.98], [28.2, 0.95]]); cx = kf(t, [[D, -540], [E - 0.1, -530], [TURN, 330], [OUT + 0.2, 330], [28.0, -330], [30, -700, "l"]]); cy = kf(t, [[D, 232], [E, 232], [TURN - 0.4, 285], [OUT, 285], [28.2, 128]]); }
  const hor = 540 - cy * z, near = 1 + (z - 1) * 0.35;
  put("sky", {}, 960 - 1330 * near - cx * 0.16, hor + 6, { s: near });
  put("headland", {}, 960 + (1000 - cx) * z * 0.8 - 180, hor + 7, { s: 0.55 * near });
  stack = [z, 0, 0, z, 960 - cx * z, hor];
  put("sea", { k: Math.floor(f / 3) % 16 });
  const life = (y, k, v) => { for (const i of [-1, 0]) put("swell", { k }, i * 3100 - 100 + Math.sin(t * v + k * 2) * 46, y + Math.sin(t * v * 1.7 + k) * 5, { s: 0.55 + y * 0.0011 }); };
  life(90, 0, 0.8);
  for (const k of [0, 1]) for (const x of [-3300, -900]) put("glint", { k }, x + Math.sin(t * 0.7 + k * 2.4) * 34 + k * 90, 10, { s: 0.95, a: 0.5 + 0.5 * Math.sin(t * 2.1 + k * Math.PI + x) });
  life(250, 1, 1); life(520, 2, 0.9); life(840, 0, 0.75);
  put("sand"); put("farbeach", {}, 720, 96, { s: 0.62 });
  put("foam", { k: 1 }, Math.sin(t * 1.5 - 0.7) * 16 - 10, 0, { a: 0.8 }); put("foam", { k: 0 }, Math.sin(t * 1.5) * 20, 0);

  const items = []; const at = (y, fn) => items.push([y, fn]);
  // chair and castle
  at(250, () => put("chair", {}, 590, 250, { s: 0.44 })); at(655, () => put("castle", {}, 330, 655, { s: 0.6 }));
  if (t < BRAVE + 9) { const u = t - B, bx = u < 0.5 ? 70 : kf(u, [[0.5, 70], [1.5, -330, "o"], [12, -390]]), by = u < 0.5 ? 560 : kf(u, [[0.5, 560], [1.5, 590]]) - Math.abs(Math.sin(cl((u - 0.5) / 1.0) * Math.PI * 2)) * 170 * (1 - cl((u - 0.5) / 1.0)); at(590, () => put("ball", {}, bx, by - 24 + (u > 1.5 ? Math.sin(t * 2) * 4 : 0), { s: 0.5, r: (bx - 70) * 1.2, ...(u > 1.4 && { sea: 592 }) })); }

  // ---- the fin
  if (t < C) { const u = t - B, x = t < B ? kf(t, [[0, -1500], [A, -800, "l"], [B, -540, "l"]]) : kf(u, [[0, -540], [2.2, -400, "l"], [2.7, -380, "o"], [4.0, -960], [4.4, -985, "o"], [5.6, -720]]), y = t < B ? 190 : kf(u, [[2.3, 190], [4.0, 330], [4.6, 420], [5.0, 440]]);
    const face = kf(u, [[2.3, 1], [2.85, -1], [4.05, -1], [4.6, 1]]), sink = t < B ? 0 : kf(u, [[5.0, 0], [5.55, 1, "i"]]), s = lerp(0.62, S * 1.18, cl((y - 190) / 250)); at(y, () => { put("wake", { k: b }, x, y + 2, { s: s * 1.15, sx: Math.abs(face) < 0.1 ? 0.1 : face, a: 1 - sink }); put("towel", { far: 1 }, x, y + 14 + sink * 200 + Math.sin(t * 3) * 3, { s, sx: Math.abs(face) < 0.12 ? 0.12 : face, r: Math.sin(t * 2) * 2, sea: y, ghost: 0.14 }); if (sink > 0) put("ripple", { k: b }, x, y + 2, { s: 0.5 + sink * 0.5, a: 1 - sink * 0.6 }); }); }

  // ---- the capybara
  const swim = Math.sin(t * 2.4) * 4, up = kf(t, [[D, 300], [D + 0.75, 128, "o"], [D + 1.25, 172], [D + 1.8, 160]]), home = t > OUT;
  const X = t < TURN ? kf(t, [[D, -597], [E - 0.15, -590], [E + 0.6, -470, "i"], [TURN, 150, "l"]]) : home ? kf(t, [[OUT, 150], [OUT + 0.8, 30, "i"], [30, -790, "l"]]) : 150;
  // the beach slopes: whichever end is nearer the land comes up first
  const deep = cl(-(X + 190) / 300), slope = 11 * cl((150 - X) / 300) * (1 - deep), wade = deep * (home ? 176 : 160) + Math.sin(slope * R) * 190, lie = t < TURN || home ? 0 : kf(t, [[LIE - 0.35, 0], [LIE, 1.06], [LIE + 0.2, 1], [OUT - 0.32, 1], [OUT + 0.02, 0]]), landed = CREW.map((c) => (c.n ? ALL + (c.n - 1) * 0.19 + 0.62 : HOP + 0.38)), press = landed.reduce((v, l, i) => v + (t > l && t < l + 0.5 ? Math.sin((t - l) * 14) * (CREW[i].kind === "hippo" ? 16 : 6) * Math.exp(-(t - l) * 6) : 0), 0);
  const moving = (t > E && t < TURN) || home, legs = moving ? Math.floor(two / 2) % 4 : 0, afloat = deep > 0.75, Y = GROUND - 330 * S + (t < E ? up : wade) + (afloat ? swim : moving ? -Math.abs(Math.sin(two / 2 * Math.PI / 2)) * 5 : 0) + lie * 114 * S + press;
  const q = (t - TURN) / 0.62, dir = q < 0 ? 1 : q < 1 ? 1 : -1, stage = q < 0 ? 1 : q < 0.2 ? 0.62 : q < 0.8 ? 0 : q < 1 ? -0.62 : -1, sgn = stage < 0 || dir < 0 ? -1 : 1, blink = [16.1, 18.9, 21.15, 22.35, 25.0, 27.4].some((s) => t > s && t < s + 0.2) || (t > D && t < D + 0.95), pose = lie > 0.5 ? "lie" : moving ? "walk" : "stand";
  const roll = (afloat ? Math.sin(t * 1.7) * 1.3 : 0) - (t < E ? 0 : slope), px = (lx) => X + sgn * lx * S * (Math.abs(stage) || 0.06), py = (lx, ly) => Y + ly * S + Math.sin(roll * R) * sgn * lx * S;
  const flop = t < 16.35 ? 0 : t < 16.5 ? 1 : t < 25.62 ? 2 : t < 25.72 ? 1 : 0, water = X < 148 ? { sea: GROUND + 7 * (1 - deep), ghost: 0.16 * deep } : {};
  if (t >= D) at(GROUND, () => {
    if (deep > 0.4 && moving) put("wake", { k: b }, X - sgn * 170, GROUND + 8, { s: 0.9, flip: sgn < 0, a: cl((deep - 0.4) * 3) });
    if (X > -40) put("shadow", {}, X + 40, GROUND + 2, { s: 0.78, a: cl((X + 40) / 150) });
    put("towel", { droop: flop }, px(-230), py(-230, backAt(-230) + 22), { s: S * 1.18, sx: sgn * (Math.abs(stage) || 0.4), r: roll + (t < 16.35 ? Math.sin(t * 5) * 1.5 : 0), ...water });
    if (stage === 0) put("capyFront", {}, X, Y, { s: S, ...water }); else put("capy", { pose, k: pose === "walk" ? legs : 0, lid: blink ? 0 : 1 }, X, Y, { s: S, sx: stage, r: roll, ...water });
    if (t < D + 2) { put("drips", { k: two % 3 }, X, Y - 70, { s: 0.72, a: 1 - kf(t, [[D + 0.7, 0], [D + 1.9, 1]]), sea: GROUND }); }
    if (deep <= 0.3 && X < 110) put("ripple", { k: b }, X - 125, GROUND + 6, { s: 0.75, a: cl((110 - X) / 80) * (1 - deep * 2.4) });
    if (deep > 0.2) { put("ripple", { k: b }, X, GROUND + 3, { s: 1.5 + Math.sin(t * 3) * 0.03, a: cl((deep - 0.2) * 4) });}
  });
  if (t >= D && t < D + 1.5) { const u = (t - D) / 1.5; at(449, () => { for (const [dx, d, s] of [[-250, 0, 0.75], [330, 0.08, 0.7], [40, 0.03, 0.95]]) { const v = u - d; if (v > 0) put("splash", { g: v < 0.12 ? 0.4 : v < 0.26 ? 0.7 : 1 }, X + dx, GROUND + Math.max(0, v - 0.3) ** 2 * 900, { s, a: 1 - kf(v, [[0.45, 0], [0.8, 1]]), sea: GROUND + 10 }); } }); }

  // ---- the duckling
  { const u = t - B, bob = Math.sin(t * 2.6) * 4, rock = u > 0.5 && u < 3 ? Math.sin(u * 7) * 11 * Math.exp(-(u - 0.5) * 1.1) : Math.sin(t * 2.2) * 2.5;
    const mood = t < B + 0.4 ? "calm" : t < B + 1.5 ? "shut" : t < B + 2.6 ? "peep" : t < B + 3.3 ? "calm" : t < B + 4.2 ? "look" : t < C ? "scared" : t < D + 1.45 ? "shut" : t < D + 2.35 ? "peep" : t < HOP ? "calm" : "happy";
    if (t < D) at(451, () => { put("duck", { mood }, -560 + (u > 0.5 ? Math.sin(cl((u - 0.5) / 2) * Math.PI) * 16 : 0), GROUND + 6 + bob, { s: 0.42, r: rock, sea: GROUND + 20, ghost: 0.15 }); put("ripple", { k: b }, -560, GROUND + 18, { s: 0.44 }); });
    else { const hop = cl((t - HOP + 0.12) / 0.4), lx = lerp(60, 470, sm(hop)), ly = stage === 0 ? -262 : lerp(-190, -296, sm(hop)), y = py(lx, ly) + 4 - Math.sin(hop * Math.PI) * 70, sea = GROUND + 6 + bob; at(stage === 0 ? 449.5 : 451, () => put("duck", { mood }, px(lx), t < D + 1 ? Math.min(sea, y) : y, { s: 0.42, r: t < D + 1.4 ? Math.sin(t * 13) * 6 * (1 - cl((t - D) / 1.4)) : roll, flip: sgn < 0 })); } }

  // ---- everybody else
  CREW.forEach((c, i) => { const u = t - B - 0.12 - c.go * 0.8, [x0, y0] = c.at, [hx, hy] = c.hide, wet = x0 < shoreX(y0), v = (i * 1.7) % 1;
    if (t < B + 0.12 + c.go * 0.8) { const s = cs(y0), scared = t > B, dip = wet ? 172 * s : 0; at(y0, () => { put("critter", { kind: c.kind, pose: wet ? "bathe" : "stand", k: wet || scared ? (Math.floor(two / (scared ? 2 : 4) + i) % 2) : 0, look: scared ? 1 : 0, mood: scared ? "fright" : "glad" }, x0 + Math.sin(t * 1.3 + i) * (wet ? 14 : 0), y0 + dip + (wet ? Math.sin(t * 3 + i * 2) * 7 : 0) - (scared ? Math.sin(cl((t - B) / 0.14) * Math.PI) * 26 : 0), { s, ...(wet && { sea: y0, ghost: 0.18 }) }); if (wet) put("ripple", { k: b }, x0 + Math.sin(t * 1.3 + i) * 14, y0 + 2, { s: s * 0.72 }); }); if (c.kind === "fox" && !scared) at(y0 + 1, () => put("cone", { c: 1 }, x0 + 48, y0 - 92, { s: 0.5 })); return; }
    const far = Math.hypot(hx - x0, hy - y0), T0 = 0.5 + far / 860, g = cl(u / T0), e = g < 0.2 ? g * g * 2.5 : 0.1 + (g - 0.2) * 1.125, brave = c.n === 0, gone = brave ? BRAVE : ALL + (c.n - 1) * 0.19, rise = brave ? HOP : gone + 0.27, land = landed[i];
    if (g < 1) { const x = lerp(x0, hx, e), y = lerp(y0, hy, cl((x - 0) / Math.max(1, hx) )), row = x < 0 ? y0 : y, s = cs(row), d = cl((shoreX(row) - x) / 300) * 150 * s, k = Math.floor(two / 1.5 + i) % 2; at(row, () => { put("critter", { kind: c.kind, pose: "run", k, look: 1, mood: "fright" }, x, row + d - (k ? 15 : 0), { s, r: 5, ...(d > 2 && { sea: row, ghost: 0.15 }) }); if (d > 2) put("splash", { g: k ? 0.7 : 0.4 }, x - 14, row + 6, { s: s * 0.62 }); }); return; }
    const X1 = brave ? 520 : 470, Y1 = brave ? 470 : 455;
    if (t < rise) { const w = cl((t - gone) / (brave ? 0.72 : 0.27)), out = t > gone, x = lerp(hx, X1, brave ? Math.floor(w * 6) / 6 * 0.6 + w * 0.4 : w), y = lerp(hy, Y1, w), s = lerp(cs(hy), SEAT, w), glad = !brave && t > HOP + 0.6; at(out ? 470 + i * 0.1 : y, () => put("critter", { kind: c.kind, pose: out && w < 1 ? (brave ? "step" : "run") : "stand", k: out ? Math.floor(two / (brave ? 2 : 1.5)) % 2 : 0, look: t < TURN - 1.2 && t < B + 9 ? -1 : -1, mood: glad ? "glad" : "wary" }, x, y + (t < LIE + 0.4 && !out ? (1 - kf(t, [[E, 0], [E + 1, 1]])) * 0 : 0) + (out ? 0 : Math.sin(t * 9 + i) * 1.6) - (out && !brave ? Math.abs(Math.sin(w * Math.PI * 2)) * 18 : 0), { s })); return; }
    const [lx, tier] = c.seat, j = cl((t - rise) / (land - rise)), sx = px(lx), sy = py(lx, backAt(lx)) + 10 - tier * 106, x = lerp(X1, sx, j), y = lerp(Y1, sy, j) - Math.sin(j * Math.PI) * (90 + tier * 40), since = t - land, sq = since > 0 && since < 0.3 ? 1 - Math.sin(since / 0.3 * Math.PI) * 0.13 : 1, grin = Math.floor(t * 1.2 + v * 3) % 2, sway = Math.sin(t * 1.7 + tier) * tier * 2.2 * cl(since);
    at(470 - tier * 0.1 + lx * 0.0001, () => { if (c.kind === "bear" && j >= 1) put("umbrella", { c: 0 }, x + 66 + sway, y - 40, { s: 0.42, r: 8 + sway }); put("critter", { kind: c.kind, pose: j < 1 ? "run" : "sit", k: j < 1 ? 1 : c.kind === "bear" ? 0 : grin, look: -1, mood: brave && since < 0.45 ? "wary" : "glad" }, x + sway, y, { s: SEAT, r: j < 1 ? -14 * Math.sin(j * Math.PI) : sway * 0.6, sy: sq, sx: 2 - sq }); if (c.kind === "fox" && j >= 1) put("cone", { c: 1 }, x - 34, y - 62, { s: 0.42 }); });
  });

  // umbrellas: planted, then torn up in the rush, then held as shields, then planted again
  [[330, 370, 0, 0.5, 850, 470, -82], [820, 330, 1, 0.48, 930, 610, -76], [700, 700, 2, 0.62, 1010, 690, -70], [-40 + 900, 520, 3, 0.52, 1130, 400, -64]].forEach(([x, y, c, s, X2, Y2, r2], i) => { const u = cl((t - B - 0.55 - i * 0.12) / 1.5), back = kf(t, [[HOP + 0.7 + i * 0.12, 0], [HOP + 1.25 + i * 0.12, 1]]), px0 = lerp(x, X2, sm(u)), py0 = lerp(y, Y2, sm(u)) - Math.sin(u * Math.PI) * 190; if (c === 0 && t > landed[4]) return; at(u > 0 ? Y2 + 20 : y, () => put("umbrella", { c }, px0 + back * 60, py0, { s, r: (Math.sin(u * Math.PI) * 300 + u * r2 * (u < 1 ? 1 : 1)) * 1 - back * r2 * u + Math.sin(t * 1.4 + i) * 1.2 })); });
  // what flies over the rush, always the way they run
  if (t > B && t < B + 3) [[-900, 300, 0, 0, 0.1], [-300, 260, 2, 0, 0.35], [150, 340, 1, 0, 0.55], [-620, 460, 3, 0, 0.5], [-420, 330, 0, 1, 0.25], [120, 420, 1, 1, 0.5], [-800, 420, 1, 1, 0.45], [380, 400, 2, 0, 0.7]].forEach(([x, y, c, ice, d], i) => { const u = t - B - d; if (u < 0 || u > 2.2) return; const nx = x + u * (780 + i * 20), ny = y - 420 * u + 330 * u * u; at(800 + i, () => put(ice ? "cone" : "sheet", ice ? { c } : { c, k: Math.floor(two / 3 + i) % 2 }, nx, ny, { s: ice ? 0.6 : 0.62, r: u * (ice ? 260 : 60) + i * 40 })); });

  // ---- the gull
  { const gx = 590, gy = 250 - 640 * 0.44 + 4, u = t - A;
    if (t < 25.0) { const pose = u < 0.75 ? "sit" : u < 1.35 ? "see" : t < B + 1.0 ? "scream" : "see", loud = pose === "scream", k = loud ? Math.floor(two / 1.5) % 2 : 0, jump = u > 0.75 && u < 0.95 ? Math.sin((u - 0.75) / 0.2 * Math.PI) * 16 : loud ? Math.abs(Math.sin(t * 15)) * 14 : 0; at(251, () => { put("gull", { pose, k }, gx, gy - jump, { s: 0.52, r: loud ? Math.sin(t * 40) * 2.2 : Math.sin(t * 2) * 1.2 }); if (loud && t < B) { put("yell", { k }, gx - 26, gy - 160 - jump, { s: 0.5 + 0.05 * k }); for (let i = 0; i < 6; i++) { const w = u - 1.35 - i * 0.05; if (w > 0) put("feather", {}, gx + (i - 2.5) * 74 * (1 + w * 1.4), gy - 20 - Math.sin(Math.min(1, w * 1.4) * 1.57) * (90 + i * 14) + w * w * 60, { s: 0.42, r: i * 70 + w * 200 }); } } }); }
    else { const w = cl((t - 25.0) / 0.55), ex = px(-230) + 60 * (1 - (flop ? 0 : 1)) , tipX = px(-330), tipY = py(-230, backAt(-230) + 22) - 262 * S * 1.18 + 6, x = lerp(gx, tipX, sm(w)), y = lerp(gy, tipY, sm(w)) - Math.sin(w * Math.PI) * 60; at(471.5, () => put("gull", w < 1 ? { pose: "fly", k: Math.floor(two / 1.5) % 2 } : { pose: t < 26.6 ? "see" : "sit", k: 0 }, x, y, { s: 0.42 })); } }

  items.sort((a, c) => a[0] - c[0]).forEach(([, fn]) => fn());
  stack = [1, 0, 0, 1, 0, 0];
  if (t > 27.9) put("title", {}, 960, 24 + (1 - kf(t, [[27.95, 0], [28.5, 1, "o"]])) * -26, { a: kf(t, [[27.95, 0], [28.4, 1]]), s: 0.78 });
  return list;

  // ---- under the water, looking up
  function under() { const u = t - C, z = 1 + u * 0.03; stack = [z, 0, 0, z, 960 * (1 - z), 200 * (1 - z)];
    put("deep", { k: Math.floor(f / 3) % 16 }, -60, 20); for (const k of [0, 1]) put("rays", { k }, 1160 + Math.sin(u * 0.8 + k) * 24, 90, { a: 0.55 + 0.4 * Math.sin(u * 1.9 + k * 3), r: Math.sin(u * 0.6 + k) * 2 });
    const y = kf(u, [[0.35, 1960], [1.5, 1210, "o"], [2.4, 800], [3.1, 545, "i"]]), s = kf(u, [[0.35, 0.86], [2.4, 1.04], [3.1, 1.2, "i"]]), knock = u > 2.5 ? -Math.max(0, 620 - y) * 0.4 : 0;
    put("hulk", {}, 1010 + Math.sin(u) * 14, y, { s, r: -5 + u * 1.6 });
    for (const [x, d, v, k] of [[620, 0.2, 330, 0], [1380, 0.9, 380, 1], [900, 1.5, 420, 0], [260, 1.2, 360, 1]]) { const w = u - d; if (w > 0) put("bubbles", { k }, x + Math.sin(w * 3) * 14, 1250 - w * v, { s: 0.62, a: 0.9 * cl((1250 - w * v - 160) / 160) }); }
    const still = u > 2.05, pace = u < 1.2 ? 5 : 9; put("under", still ? { tuck: 1 } : { k: Math.floor(u * pace) % 4 }, 1120, 250 + Math.sin(u * 2.6) * 7 + knock, { s: 0.86, r: still ? Math.sin(u * 34) * 1.4 : Math.sin(u * 2.2) * 3 }); }
}
export const key = (d) => d.name + JSON.stringify(d.p);
