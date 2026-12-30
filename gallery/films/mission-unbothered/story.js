// The whole film as one shot: what is where in every frame. Used by the rough and by the painted film alike.
export const W = 1920, H = 1080, FPS = 24, SECONDS = 30, FRAMES = FPS * SECONDS;
const D = Math.PI / 180, cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sm = (t) => t * t * (3 - 2 * t), lerp = (a, b, t) => a + (b - a) * t;
/** Keyframes [time, value, easing]. "l" level, "i" speeds up, "o" slows down, otherwise both. */
const kf = (t, k) => { if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t < k[i][0]) { const q = (t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]), e = k[i][2]; return lerp(k[i - 1][1], k[i][1], e === "l" ? q : e === "i" ? q * q : e === "o" ? 1 - (1 - q) ** 2 : sm(q)); } return k.at(-1)[1]; };
const on = (t, a, b) => t >= a && t < b, wob = (t, at, amp, f, d) => t > at ? Math.sin((t - at) * f) * amp * Math.exp(-(t - at) * d) : 0;
const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const T = (x = 0, y = 0, r = 0, sx = 1, sy = sx) => { const c = Math.cos(r * D), s = Math.sin(r * D); return [c * sx, s * sx, -s * sy, c * sy, x, y]; };
const at = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

export const TIME = { slip: 5.1, caught: 6.35, drop: 7.75, nose: 8.75, stretch: 11.7, land: 17.0, alarm: 17.9, door: 18.6, stop: 20.0, rise: 21.4, crack: 22.72, give: 23.95, tug: 24.8, heap: 25.95, title: 26.85 };
const Q = TIME, CS = 0.92, STAND = -159, WHEEL = [28, -1290];
/** [from, to]: the light starts at `from`. The first five cross the way down. */
const BEAMS = [[[-1250, -505], [1250, -395]], [[1250, -470], [-1250, -262]], [[-1250, -330], [1250, -232]], [[1250, -285], [-1250, -108]], [[-1250, -172], [1250, -62]],
  [[-1250, -640], [-430, -1000]], [[1250, -650], [560, -1000]], [[-1250, -860], [-620, -1000]], [[-640, -1000], [-330, 40]], [[-1010, -1000], [-560, 40]], [[760, -1000], [640, 40]]];

export function frame(f) {
  const t = f / FPS, list = [], blocks = [];
  const shake = wob(t, Q.heap, 13, 46, 6) + wob(t, Q.door + 0.05, 5, 50, 8);
  const cam = [kf(t, [[0, 130], [3.3, 70], [4.5, 385], [5.2, 385], [6.4, 250], [7.8, 250], [8.75, 170], [11.3, 150], [12.9, 40], [17.9, 40], [19.6, 385], [22.0, 392], [24.7, 394], [25.7, 225], [30, 235]]),
    kf(t, [[0, -505], [3.3, -590], [4.5, -1270], [7.75, -1262], [8.8, -690, "i"], [9.1, -678, "o"], [11.3, -684], [12.9, -692], [17.9, -690], [19.6, -318], [24.7, -326], [25.6, -480], [30, -478]]) + shake,
    kf(t, [[0, 0.99], [3.3, 1.08], [4.5, 1.42], [7.6, 1.55], [8.8, 1.62], [11.3, 1.72], [12.9, 0.69], [17.9, 0.69], [19.6, 1.22], [21.2, 1.28], [24.7, 1.3], [25.6, 0.95], [30, 0.97]])];
  const C = mul(T(W / 2, H / 2, 0, cam[2]), T(-cam[0], -cam[1]));
  const put = (n, p, m, o = {}) => { if ((o.a ?? 1) > 0.004) list.push({ name: n, p: p ?? {}, m: mul(C, m), a: o.a ?? 1, ...(o.clip && { clip: o.clip.map((v, i) => i % 2 ? (v - cam[1]) * cam[2] + H / 2 : (v - cam[0]) * cam[2] + W / 2) }), ...(o.mode && { mode: o.mode }), ...(o.cut && { cut: o.cut }) }); };
  const rope = (pts, w) => list.push({ rope: "rope", pts: pts.map((p) => at(C, ...p)), w: w * cam[2] });
  /** A limb painted straight down from its joint, turned and stretched a little to reach a point. */
  const reach = (n, p, j, to, len, s = 1) => { const dx = to[0] - j[0], dy = to[1] - j[1], d = Math.hypot(dx, dy); put(n, p, T(j[0], j[1], Math.atan2(dy, dx) / D - 90, s, cl(d / len, 0.55, 1.75))); };

  // ---------- where everybody is ----------
  const lit = kf(t, [[Q.alarm, 0], [Q.alarm + 0.16, 1]]), slide = kf(t, [[0.15, 0], [1.0, 1]]);
  const drag = kf(t, [[4.75, 0], [Q.slip, 12], [Q.slip + 0.35, 92, "i"], [Q.slip + 0.65, 108, "o"], [Q.caught, 220, "i"]]);
  const hang = kf(t, [[0.7, -1240], [1.35, -1080], [1.5, -1092], [2.15, -990], [2.3, -998], [3.1, -900]]) + drag + wob(t, Q.caught, 26, 15, 3) + wob(t, 3.1, 8, 14, 3);
  const sink = kf(t, [[Q.stretch, 0], [13.6, 0.36], [14.25, 0.36], [15.1, 0.62], [15.6, 0.62], [Q.land, 1]]);
  const cy = lerp(hang, STAND, sink), air = t < Q.land;
  const sway = air ? Math.sin(t * 1.5) * 1.6 * (1 - sink) : 0;
  const rise = kf(t, [[Q.rise, 0], [Q.rise + 0.85, 1]]), lean = kf(t, [[Q.give - 0.1, 0], [Q.give + 0.55, 1], [25.2, 1], [25.9, 0.25]]);
  const cx = rise * 176 + lean * 40 + sway * 3, turn = -46 * rise + lean * 9 + sway;
  const breath = Math.sin(t * 2.1) * 0.6;

  // ---------- night, building, light ----------
  put("sky", {}, T(cam[0] * 0.12 + 40, cam[1] * 0.05 - 40));
  put("moon", {}, T(690 + cam[0] * 0.1, -1400));
  put("house", { t: "night" }, T()); if (lit > 0) put("house", { t: "lit" }, T(), { a: lit });
  const swing = kf(t, [[Q.door, 1], [Q.door + 0.13, -0.62, "i"], [Q.door + 0.3, -0.42], [Q.door + 0.5, -0.5]]);
  put("door", { t: lit > 0.5 ? "lit" : "night" }, T(880, -95, 0, swing, 1 + (1 - Math.abs(swing)) * 0.06));
  // alarm: the whole room breathes red
  if (t > Q.alarm) { const p = (0.5 - 0.5 * Math.cos((t - Q.alarm) * 5.2)), a = kf(t, [[Q.alarm, 1], [23, 0.85], [24.6, 0.5], [26.4, 0.1]]); put("alarm", {}, T(0, -500), { a: a * (0.3 + 0.7 * p), mode: "multiply" }); }
  put("shaft", {}, T(), { a: lerp(0.4, 0.95, slide) * (1 - lit * 0.75) });
  put("pane", {}, T(-lerp(0, 672, slide), 0)); put("davit", {}, T());

  // ---------- capybara: parts and joints ----------
  const root = T(cx, cy + (rise ? 0 : wob(t, Q.land, 5, 20, 7)), 0, CS), hip = at(root, -150, 30), body = mul(mul(root, T(-150, 30, turn)), T(150, -30)), J = (x, y) => at(body, x, y);
  const ring = J(28, -112), shoulder = J(98, 44), farShoulder = J(122, 38), neck = J(118, -26);
  const splay = air ? 1 - sm(cl((sink - 0.86) / 0.14)) : 0, step = rise > 0 && rise < 1 ? Math.sin(rise * Math.PI * 2) * 26 : 0;
  const nod = kf(t, [[8.55, 0], [8.95, 5], [9.6, 5], [10.3, 0]]) + kf(t, [[Q.rise, 0], [Q.rise + 0.8, 4], [Q.crack + 0.5, 12], [Q.give + 0.4, 5], [25.5, 0]]);
  const chew = t > 25.5 ? Math.sin(t * 9) * 1.6 : 0, headTurn = nod + sway * 0.4 + breath + chew;
  const blink = [4.9, 10.0, 17.45, 20.75, 28.9].some((b) => on(t, b, b + (b === 10.0 ? 0.55 : 0.21)));
  const face = t > 25.5 ? (Math.floor(t * 1.4) % 4 === 3 ? "calm" : "chew") : blink ? "closed" : on(t, 8.6, 9.45) || on(t, Q.rise + 0.4, Q.give + 0.1) ? "down" : "calm";
  const headM = mul(T(neck[0], neck[1], headTurn, CS), T(72, -40));

  // ---------- melon ----------
  const hold = kf(t, [[22.05, 0], [22.45, 46]]), split = kf(t, [[Q.crack, 0], [Q.crack + 0.09, 0.42, "o"], [Q.crack + 0.4, 0.5], [Q.crack + 0.8, 1]]), give = kf(t, [[Q.give, 0], [Q.give + 0.6, 1]]), taken = kf(t, [[24.55, 0], [24.95, 1]]);
  const melon = [446, -283 - hold + (on(t, 22.45, Q.crack) ? Math.sin(t * 60) * 2.5 : 0)], bitten = t > 25.5;
  const small = [lerp(melon[0] - 40, 338, split), lerp(melon[1], -236, split), lerp(90, 14, sm(cl(split * 2 - 1)))], mouth = at(headM, 128, 22);
  const eat = kf(t, [[25.1, 0], [25.5, 1]]); small[0] = lerp(small[0], mouth[0] + 16, eat); small[1] = lerp(small[1], mouth[1] + 40, eat); small[2] = lerp(small[2], -26, eat);

  // ---------- dog ----------
  const dx = kf(t, [[Q.door + 0.05, 1560], [Q.door + 0.75, 985, "l"], [Q.stop - 0.3, 902, "o"], [Q.stop, 908]]) + kf(t, [[24.2, 0], [24.62, -98], [25.2, -30]]), out = kf(t, [[Q.door + 0.05, 0], [Q.door + 0.75, 1]]);
  const run = t < Q.door + 0.95, skid = on(t, Q.door + 0.95, Q.stop + 0.1), ph = t * 21, bark = on(t, Q.door, Q.stop - 0.35) ? Math.sin(t * 24) > -0.2 : false;
  const dogY = lerp(-84, 0, out) - (run ? Math.abs(Math.sin(ph / 2)) * 30 : 0), dogS = lerp(0.9, 1.02, out), DM = T(dx, dogY, skid ? 5 : run ? Math.sin(ph) * 3 : 0, -dogS, dogS);
  const dogHere = t > Q.door, mood = t < Q.stop - 0.35 ? (bark ? "bark" : "stern") : t < Q.crack + 0.05 ? "stern" : t < 24.6 ? "soft" : "bite";
  const dogNod = mood === "bark" ? -9 : mood === "stern" ? kf(t, [[Q.stop, 6], [20.6, 10], [21.6, 10], [22.4, -2]]) : mood === "soft" ? kf(t, [[Q.crack, -14], [Q.crack + 0.4, -6], [Q.give + 0.3, 2], [24.6, 8]]) : kf(t, [[24.6, 8], [25.1, -8], [25.5, -4]]) + (t > 25.7 ? Math.sin(t * 8) * 2.5 : 0);
  const dogHead = mul(mul(DM, T(128, -232, dogNod)), T(0, 0));
  const big = [lerp(melon[0] + 44, 474, split), lerp(melon[1], -322, split), lerp(-90, -8, sm(cl(split * 2 - 1)))]; big[0] += give * 26; big[1] += give * 14;
  const bm = at(dogHead, 116, 44); big[0] = lerp(big[0], bm[0], taken); big[1] = lerp(big[1], bm[1], taken);

  // what stands in the light
  const add = (p, r) => blocks.push([p[0], p[1], r]);
  for (const [x, y, r] of [[-140, 0, 92], [-50, 0, 98], [40, 0, 94], [105, -8, 80]]) add(J(x, y), r * CS); add(at(headM, 0, -16), 66 * CS); add(at(headM, 88, -16), 56 * CS);
  const legA = (k, sp, st) => sp * splay + st + (air ? Math.sin(t * 1.9 + k) * 2.5 * splay : 0), hipTo = (a, l = 130) => [hip[0] - Math.sin(a * D) * l * CS, hip[1] + Math.cos(a * D) * l * CS];
  if (!rise) for (const a of [legA(0, 58, 0)]) { add(hipTo(a, 60), 34); add(hipTo(a, 118), 15); for (const l of [40, 80, 112]) add([shoulder[0] + Math.sin(a * D) * l * CS, shoulder[1] + Math.cos(a * D) * l * CS], l > 100 ? 14 : 22); }
  if (dogHere && dx < 1120) { for (const [x, y, r] of [[-90, -165, 58], [20, -165, 70], [100, -180, 72]]) add(at(DM, x, y), r); add(at(dogHead, 40, -20), 75); add(at(DM, 100, -60), 26); add(at(DM, -110, -60), 26); }

  // ---------- red light ----------
  const beamA = lerp(1, 0.6, lit) * (1 - kf(t, [[25.2, 0], [26.6, 1]]));
  BEAMS.forEach(([a, b], i) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L; let end = L;
    for (const [x, y, r] of blocks) { const q = (x - a[0]) * ux + (y - a[1]) * uy, off = Math.abs((x - a[0]) * uy - (y - a[1]) * ux); if (off < r) end = Math.min(end, q - Math.sqrt(r * r - off * off) + 10); }
    const r = Math.atan2(uy, ux) / D; put("beam", { k: i % 3 }, T(a[0], a[1], r), { a: beamA * (0.93 + 0.07 * Math.sin(t * 1.7 + i)), cut: Math.max(0, end) });
    put("spot", {}, T(a[0], a[1], 0, 0.8), { a: beamA }); put("spot", {}, T(a[0] + ux * end, a[1] + uy * end, 0, end < L ? 1.25 : 0.7), { a: beamA });
    if (i < 5 && end < L - 1 && t > Q.stretch) lampTimes[i] = Math.min(lampTimes[i], t); if (i < 5) { const y0 = a[1] + (0 - a[0]) / ux * uy, when = lampTimes[i], glow = kf(t, [[when, 0], [when + 0.12, 1]]); if (glow) put("lamp", {}, T(845 + i * 80, -545), { a: glow }); } });

  // ---------- pedestal and floor shadows ----------
  put("shadow", {}, T(446, 4, 0, 0.62, 0.8), { a: 0.7 }); put("pedestal", { t: "night" }, T(446, 0)); if (lit > 0) put("pedestal", { t: "lit" }, T(446, 0), { a: lit });
  const low = cl(1 - (STAND - cy) / 520); put("shadow", {}, T(cx - 10 + rise * -70, 6, 0, lerp(1.2, 1.05 - rise * 0.35, low), 1), { a: low * 0.85 });
  if (dogHere) put("shadow", {}, T(dx, 6 + dogY * 0.6, 0, 0.95), { a: out * 0.8, clip: [-2000, -2000, out < 1 ? 1130 : 3000, 900] });

  // ---------- raccoons ----------
  const tugX = [kf(t, [[Q.tug, 0], [Q.tug + 0.28, -210, "i"], [Q.tug + 0.5, -470, "l"], [Q.heap, -650, "o"]]), kf(t, [[Q.tug + 0.02, 0], [Q.tug + 0.3, -240, "i"], [Q.tug + 0.6, -640, "l"], [Q.heap + 0.16, -1010, "o"]])];
  const strain = sink > 0 && air ? 1 : 0, shiver = (k) => (on(t, 3.6, Q.tug) ? Math.sin(t * 47 + k * 2) * (strain ? 2.4 : 1.3) : 0);
  const racc = [0, 1].map((k) => {
    const pulled = drag * (k ? 1.08 : 1), stretchPull = sink * (k ? 46 : 0), bx = (k ? 835 : 632) - pulled - stretchPull + shiver(k), slipping = on(t, Q.slip, Q.caught + 0.1), feet = slipping ? Math.sin(t * 34 + k * 2) * 40 : 0;
    const leanBack = (k ? 24 : 20) + (slipping ? -16 + Math.sin(t * 17 + k) * 9 : 0) + kf(t, [[Q.caught, 0], [Q.caught + 0.3, k ? 6 : 12]]) + Math.sin(t * 1.9 + k) * 1.5 - sink * (k ? 5 : 8) + kf(t, [[Q.alarm, 0], [Q.alarm + 0.15, -10], [Q.alarm + 0.8, -4]]);
    const fallY = k ? kf(t, [[Q.tug + 0.12, 0], [Q.tug + 0.4, -90, "o"], [Q.heap + 0.12, 1050, "i"]]) : kf(t, [[Q.tug + 0.05, 0], [Q.tug + 0.3, -80, "o"], [Q.heap, 1026, "i"]]), falls = t > Q.tug;
    const land = t > Q.heap + (k ? 0.12 : 0), x = bx + tugX[k], y = -1080 + fallY + (land ? -Math.abs(wob(t, Q.heap + (k ? 0.12 : 0), 40, 11, 5)) : 0) - (slipping ? Math.abs(Math.sin(t * 17 + k)) * 6 : 0);
    const r = falls ? (k ? kf(t, [[Q.tug, leanBack], [Q.tug + 0.3, -50], [Q.heap - 0.1, -330], [Q.heap + 0.12, -354, "l"]]) : kf(t, [[Q.tug, leanBack], [Q.tug + 0.3, -40], [Q.heap, -92, "l"]])) : leanBack;
    const s = k ? 0.98 : 1.04, M = T(x, y, r, -s, s), hands = [[k ? 128 : 116, -140], [k ? 96 : 82, -132]];
    if (falls) { const flail = Math.sin(t * 26 + k) * 34; if (!land) hands.forEach((h, i) => { h[1] += (i ? -1 : 1) * flail - 40; }); else { hands[0] = k ? [92, -118] : [104, -205]; hands[1] = k ? [70, -100] : [66, -100]; } }
    const mood = falls ? (land ? "dazed" : "panic") : slipping || on(t, Q.caught, Q.caught + 0.5) || t > Q.alarm || (sink > 0.36 && Math.floor(t * 1.1 + k * 0.5) % 2) || sink > 0.7 ? "panic" : "strain";
    const legs = land ? (k ? [-74, -58] : [4, -10]) : falls ? [Math.sin(t * 24) * 40, -Math.sin(t * 24) * 40] : slipping ? [feet, -feet] : [k ? -14 : -26, k ? 14 : 6];
    return { k, M, hands, mood, legs, land, falls, r, x, y, tail: Math.sin(t * (slipping ? 20 : 3) + k) * (slipping ? 14 : 5) };
  });
  const drawRaccoon = ({ k, M, hands, mood, legs, tail, land }) => {
    const w = (n, p, m) => put(n, p, mul(M, m)), L = (x, y) => at(M, x, y), arm = (j, h) => { const a = [h[0] - j[0], h[1] - j[1]]; w("rarm", { k }, T(j[0], j[1], Math.atan2(a[1], a[0]) / D - 90, 1, cl(Math.hypot(...a) / 100, 0.5, 1.4))); };
    w("rtail", { k }, T(k ? -52 : -34, -92, tail)); w("rleg", { k }, T(-14, -88, legs[0])); arm([34, -178], hands[0]);
    w("rbody", { k }, T()); w("rleg", { k }, T(14, -86, legs[1])); w("rhead", { k, e: mood }, T(16, -208, land ? (k ? 14 + Math.sin(t * 2.6) * 7 : -80 + Math.sin(t * 2.2) * 2) : Math.sin(t * 5 + k) * 3 - 4)); };
  const nearArm = ({ k, M, hands }) => { const j = [4, -166], h = hands[1], a = [h[0] - j[0], h[1] - j[1]]; put("rarm", { k }, mul(M, T(j[0], j[1], Math.atan2(a[1], a[0]) / D - 90, 1, cl(Math.hypot(...a) / 100, 0.5, 1.4)))); };
  const [r1, r2] = racc, hand = (r, i) => at(r.M, ...r.hands[i]);

  // ---------- the rope, always one line from the raccoons' hands to the ring on its back ----------
  const wheel = Array.from({ length: 9 }, (_, i) => { const a = (-62 - i * 14.75) * D; return [WHEEL[0] + Math.cos(a) * 27, WHEEL[1] + Math.sin(a) * 27]; }), thin = 11 - sink * 5.2;
  const drawRope = () => {
    const h = [hand(r2, 1), hand(r2, 0), hand(r1, 1), hand(r1, 0)];
    if (t < Q.tug + 0.34) { const e = h[0], tailEnd = Array.from({ length: 8 }, (_, i) => [e[0] + 14 + i * 17, lerp(e[1], -1090, sm(i / 7)) + Math.sin(i * 1.7 + t * 3) * 4]).reverse(); rope([...(t < Q.tug ? tailEnd : []), ...h, ...wheel, [0, WHEEL[1] + 8], ring], thin); return; }
    const q = cl((t - Q.tug - 0.34) / 0.75), a = h[3], sag = Array.from({ length: 16 }, (_, i) => { const u = i / 15, x = lerp(a[0], ring[0], u), y = lerp(a[1], ring[1], u) + Math.sin(u * Math.PI) * q * 300; return [x + Math.sin(u * 9) * 14 * q, Math.min(4, y)]; }); rope([...h, ...sag], 11); };

  if (t < Q.tug) { drawRaccoon(r2); drawRaccoon(r1); drawRope(); nearArm(r2); nearArm(r1); }

  // ---------- the capybara, back to front ----------
  const front = (j, k, n) => { if (rise < 0.35) { const a = legA(k, k === 2 ? -66 : -54, 0) + rise * -60; put(n, {}, T(j[0], j[1], a, CS)); return null; } return n; };
  const pawL = [lerp(352, small[0] - 26, sm(cl(split * 1.3))), lerp(melon[1] + 18, small[1] + 34, sm(cl(split * 1.3)))], pawR = [lerp(378, big[0] - 48, sm(cl(split * 1.3))), lerp(melon[1] - 62, big[1] + 36, sm(cl(split * 1.3)))], blend = sm(cl((rise - 0.35) / 0.65));
  const idle = (j) => [j[0] + 70, j[1] + 116], mixP = (a, b, q) => [lerp(a[0], b[0], q), lerp(a[1], b[1], q)], free = kf(t, [[24.95, 0], [25.35, 1]]);
  const whole = t < Q.crack;
  if (whole) put("melon", {}, T(melon[0], melon[1], hold * -0.05));
  const drawBig = () => put("half", { k: "big", b: 0 }, T(big[0], big[1], big[2] + (taken ? -dogNod * taken : 0)));
  if (front(farShoulder, 2, "forefar")) { if (!whole && taken < 0.5) drawBig(); reach("forefar", {}, farShoulder, mixP(idle(farShoulder), mixP(pawR, [378, -214], free), blend), 128 * CS, CS); }
  put("hindfar", {}, T(hip[0] + 22, hip[1] - 2, legA(1, 50, 0) - step, CS));
  put("head", { e: face }, headM); put("torso", {}, body);
  put("hind", {}, T(hip[0], hip[1], legA(0, 62, 0) + step, CS));
  if (t < Q.tug); else drawRope();
  if (front(shoulder, 3, "fore")) reach("fore", {}, shoulder, mixP(idle(shoulder), pawL, blend), 128 * CS, CS);
  if (!whole) put("half", { k: "small", b: bitten ? 1 : 0 }, T(small[0], small[1], small[2]));
  if (on(t, Q.crack, Q.crack + 0.7)) { const q = (t - Q.crack) / 0.7; for (let i = 0; i < 9; i++) { const a = -2.7 + i * 0.29; put("juice", { k: i % 3 }, T(melon[0] + Math.cos(a) * 250 * q, melon[1] + Math.sin(a) * 210 * q + 330 * q * q, i * 40 + q * 120, 0.9), { a: cl((1 - q) * 4) }); } }

  // ---------- dog ----------
  if (dogHere) { const clip = out < 1 ? [-3000, -3000, 1130, 900] : null, w = (n, p, m) => put(n, p, mul(DM, m), { clip }), sw = run ? Math.sin(ph) * 42 : 0, br = skid ? 26 : 0;
    const wag = t > Q.crack + 0.4 ? Math.sin(t * 17) * 20 : run ? Math.sin(ph) * 8 : -6;
    w("dtail", {}, T(-138, -200, wag)); w("dleg", { far: 1, h: 0 }, T(104, -126, sw - br)); w("dleg", { far: 1, h: 1 }, T(-104, -126, -sw - br));
    w("dbody", {}, T()); w("dleg", { h: 1 }, T(-122, -122, sw * 0.9 - br)); w("dleg", { h: 0 }, T(84, -122, -sw * 0.9 - br));
    if (taken >= 0.5) drawBig(); put("dhead", { e: mood }, dogHead, { clip }); }
  if (skid) for (let i = 0; i < 3; i++) { const q = (t - Q.door - 0.95 - i * 0.12) / 0.5; if (q > 0 && q < 1) put("puff", { k: i }, T(dx - 90 + i * 60 + q * 60, -8 - q * 34, q * 40, 0.4 + q * 0.5), { a: (1 - q) * 0.8 }); }

  if (t >= Q.tug) { drawRaccoon(r1); nearArm(r1); drawRaccoon(r2); nearArm(r2); }
  // slipping feet, the heap's dust
  if (on(t, Q.slip, Q.caught + 0.4)) for (let i = 0; i < 9; i++) { const st = Q.slip + 0.05 + i * 0.14, q = (t - st) / 0.45; if (q > 0 && q < 1) put("puff", { k: i % 3 }, T((i % 2 ? r2.x : r1.x) + 40 + q * 70, -1088 - q * 30, i * 50, 0.3 + q * 0.4), { a: (1 - q) * 0.75 }); }
  if (on(t, Q.heap - 0.03, Q.heap + 1)) for (let i = 0; i < 8; i++) { const q = (t - Q.heap + 0.03) / (0.75 + (i % 3) * 0.12), a = i * 0.45 + 3.1; if (q < 1) put("puff", { k: i % 3 }, T(-370 + Math.cos(a) * 260 * Math.sqrt(q) * (i % 2 ? 1 : 0.7), -26 + Math.sin(a) * 120 * Math.sqrt(q), i * 70 + q * 50, 0.7 + q * 0.7), { a: (1 - q) * 0.9 }); }
  // sweat: small drops thrown off all through, then the one that matters
  if (on(t, 4.3, Q.tug)) for (const r of racc) for (let i = 0; i < 3; i++) { const per = 0.85, u = ((t + i * 0.29 + r.k * 0.13) % per) / per, st = Math.floor((t + i * 0.29 + r.k * 0.13) / per), s0 = at(r.M, 6, -330); if (u < 0.7) put("drop", {}, T(s0[0] + ((st + i) % 2 ? 1 : -1) * (30 + u * 70) + 16, s0[1] - 26 * Math.sin(u * 3.4) + u * u * 90, ((st + i) % 2 ? 1 : -1) * 30, 0.5), { a: cl((0.7 - u) * 6) }); }
  const nose = at(r1.M, 132, -238), born = Q.drop - 0.75;
  if (on(t, born, Q.nose + 0.75)) { const g = cl((t - born) / 0.7), fall = Math.max(0, t - Q.drop), start = [326, -1300], dy = fall < 1 ? 575 * fall ** 1.75 : 575 + (fall - 1) * 760, p = fall ? [lerp(nose[0], 346, cl(fall * 5)), lerp(nose[1], nose[1] + dy, 1)] : nose; put("drop", { big: 1 }, T(p[0], p[1] + 10, 0, 0.35 + sm(g) * 0.75), { a: 1 }); }
  if (t > Q.title) put("title", {}, T(200, -760), { a: 1, cut: kf(t, [[Q.title, -700], [Q.title + 1.0, 700, "l"]]) });
  return list;
}
/** When its lowest part reaches each beam. */
const lampTimes = [99, 99, 99, 99, 99];
for (let f = Math.ceil(Q.stretch * FPS); f <= Q.land * FPS; f++) frame(f);
export const LAMPS = lampTimes;
export const key = (d) => d.name + JSON.stringify(d.p);
