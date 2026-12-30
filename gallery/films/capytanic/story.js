// The whole film as one shot: what is where in every frame. Used by the rough and by the painted film alike.
export const W = 1920, H = 1080, FPS = 24, SECONDS = 31, FRAMES = FPS * SECONDS;
const D = Math.PI / 180, cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sm = (t) => t * t * (3 - 2 * t), lerp = (a, b, t) => a + (b - a) * t;
/** Keyframes [time, value, easing]. "l" level, "i" speeds up, "o" slows down, otherwise both. */
const kf = (t, k) => { if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t < k[i][0]) { const q = (t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]), e = k[i][2]; return lerp(k[i - 1][1], k[i][1], e === "l" ? q : e === "i" ? q * q : e === "o" ? 1 - (1 - q) ** 2 : sm(q)); } return k.at(-1)[1]; };
const on = (t, a, b) => t >= a && t < b;

const LAUNCH = 10.4, WATER = 15.7, THUD = 19.0;
export const MARKS = { "iceberg touches": 2.7, "tilt begins": 3.4, "Ba into the bath": 5.2, "off the bow": LAUNCH, "into the sea": WATER, thud: THUD, "Ba stands": 19.95, "years pass": 26.0, "Pip comes up": 28.6 };

export function frame(f) {
  const t = f / FPS, list = [], b = Math.floor(f / 6) % 2, tk = Math.floor(f / 2) / 12; // drawings change twelve times a second
  const near = kf(t, [[28.4, 0], [30.6, 1]]), Z = 1 + near * 0.13; let stack = [Z, 0, 0, Z, 1240 * (1 - Z), 760 * (1 - Z)];
  const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
  const T = (x = 0, y = 0, r = 0, sx = 1, sy = sx) => { const c = Math.cos(r * D), s = Math.sin(r * D); return [c * sx, s * sx, -s * sy, c * sy, x, y]; };
  const group = (m, fn) => { const old = stack; stack = mul(stack, m); fn(); stack = old; };
  const put = (name, p = {}, x = 0, y = 0, o = {}) => { if ((o.a ?? 1) > 0.004) list.push({ name, p, m: mul(stack, T(x, y, o.r ?? 0, o.sx ?? o.s ?? 1, o.sy ?? o.s ?? 1)), a: o.a ?? 1, light: o.light, clip: o.clip && mul(stack, T(...o.clip)) }); };
  const rope = (name, pts, w) => list.push({ rope: name, w: w * Math.hypot(stack[0], stack[1]), pts: pts.map(([x, y]) => [stack[0] * x + stack[2] * y + stack[4], stack[1] * x + stack[3] * y + stack[5]]) });
  const Q = (v, step = 2) => Math.round(v / step) * step;
  const capy = (p, x, y, o = {}) => put("capy", { ...p, pitch: Q(p.pitch ?? 0), lid: Q(p.lid ?? 0, 0.5), ear: Q(p.ear ?? 0, 10), ...(p.hand && { hand: p.hand.map((v) => Q(v, 6)) }), ...(p.legs != null && { legs: Q(p.legs, 6) }), b: o.still ? 0 : b }, x, y, o);

  // the ship's list, the bath's run, and the camera
  const tilt = kf(t, [[3.4, 0], [4.0, 3], [5.4, 8], [7, 13], [30, 13]]), jolt = on(t, 2.7, 3.2) ? Math.sin((t - 2.7) * 38) * 7 * (1 - (t - 2.7) / 0.5) : 0;
  const run = kf(t, [[5.25, 1180], [6.2, 1430, "i"], [7.0, 2010, "l"], [9.9, 4760, "l"], [LAUNCH, 5330, "l"]]), rock = on(t, 5.2, LAUNCH) ? Math.sin(t * 17) * 1.2 : 0;
  const air = t - LAUNCH, flying = air >= 0 && t < WATER, climb = kf(t, [[LAUNCH - 0.45, 0], [LAUNCH, 90, "i"]]);
  const camX = kf(t, [[5.3, 1180], [7.4, 860], [LAUNCH, 860], [11.8, 960], [14.4, 960], [WATER, 1290]]);
  const rise = kf(t, [[LAUNCH, 0], [11.9, 1, "o"], [14.0, 1.06, "l"], [WATER, 0, "i"]]);           // 1 is high in the sky
  const horizon = kf(t, [[3.4, 640], [7, 600], [LAUNCH, 610]]) + rise * 1050 + (t > 14 ? kf(t, [[14, 0], [WATER, 30]]) : 0) + jolt * 0.2;
  const dawn = kf(t, [[20.2, 0], [23.4, 1]]), spin = kf(t, [[25.9, 0], [28.5, 1]]), dusk = kf(t, [[25.9, 0], [26.5, 1], [26.8, 1], [27.4, 0], [28.0, 1]]), dark = kf(t, [[26.4, 0], [26.8, 0.75], [27.4, 0]]);
  const bob = t > WATER ? Math.sin(t * 2.3) * 7 : 0, surge = t > THUD ? Math.sin((t - THUD) * 7) * 26 * Math.exp(-(t - THUD) * 1.9) : 0;

  const tones = (name, p, x, y, o = {}) => { if (dawn < 1) put(name, { ...p, t: "night" }, x, y, o); if (dawn > 0) put(name, { ...p, t: "dawn" }, x, y, { ...o, a: sm(dawn) }); if (dusk > 0) put(name, { ...p, t: "dusk" }, x, y, { ...o, a: dusk }); if (dark > 0) put(name, { ...p, t: "night" }, x, y, { ...o, a: dark }); };
  const drift = -(t * 5) - Math.max(0, run - 1180) * 0.03 - Math.max(0, air) * 9 * (t < WATER ? 1 : 0) - (t >= WATER ? (WATER - LAUNCH) * 9 : 0);
  tones("sky", {}, -90 + drift * 0.6, -210 + (horizon - 640) * 0.16);
  // moon: low over the rail, then behind the flight, then setting
  const moonX = kf(t, [[0, 760], [5.3, 700], [LAUNCH, 700], [12.1, 965], [14.2, 965], [WATER, 1130], [22, 1240]]), moonY = kf(t, [[0, 250], [LAUNCH, 240], [12.1, 520], [14.2, 510], [WATER, 210], [22, 420], [23.6, 640]]), moonS = kf(t, [[LAUNCH, 0.62], [12.1, 1.75], [14.2, 1.75], [WATER, 0.62]]);
  put("moon", {}, moonX, moonY, { s: moonS, a: 1 - kf(t, [[21.8, 0], [23.6, 1]]) });
  if (t > 21) { const g = kf(t, [[21.4, 0], [24, 0.16], [25.8, 0.24], [26.5, 0.93, "i"], [28.6, 1.86, "o"], [31, 1.9]]) ; for (const [k, sun] of [[0, true], [0.5, false], [1, true]]) { const q = (g - k * 0.93) / 0.9; if (q > -0.02 && q < 1.1) put("moon", sun ? { sun: true } : {}, 300 + q * 1500, 760 - Math.sin(cl(q, 0, 1) * Math.PI) * 610, { s: 0.55 }); } }
  // clouds the flight goes through, then the clouds that carry the years by, always to the right
  if (t > LAUNCH - 0.4 && t < WATER + 0.3) for (const [x, y, s, v, k] of [[1500, 260, 0.7, 60, 0], [500, 800, 0.62, 74, 1], [2300, 660, 0.85, 95, 1]]) put("cloud", { t: "night", k }, x - air * v, y + (horizon - 1660) * 0.75, { s, a: 0.9 });

  // the far sea, the iceberg and the town
  if (horizon < H + 60) tones("sea", {}, -140 + drift, horizon, { sx: 1.25, sy: 1 });
  if (t > 20) put("town", {}, 1660, horizon + 8, { s: 0.62, a: dawn });
  if (t < 9) { const bx = kf(t, [[0, 2280], [2.7, 1650, "o"], [3.1, 1690, "o"], [5.4, 1716, "l"]]) - Math.max(0, run - 1180) * 0.8 - (1180 - camX) * 0.4, by = horizon + 104 + Math.sin(t * 2) * 4 + (tilt - 0) * -1.5; put("berg", {}, bx, by, { s: 1.0, r: jolt * 0.25 }); const hop = Math.abs(Math.sin(t * 9)) * 20; put("penguin", { flags: true, up: Math.floor(t * 6) % 2, b }, bx, by - 338 - hop, { s: 0.9 }); }

  // the wide ship, seen only once the bath has come down
  if (t > 14.4) shipWide();
  function shipWide() {
    const down = kf(t, [[WATER, 0], [18.4, 0.82], [THUD, 1, "i"]]), kick = t > THUD ? Math.sin((t - THUD) * 21) * 11 * Math.exp(-(t - THUD) * 5) : 0, yTilt = kf(t, [[WATER, 13], [18.2, 21], [THUD, 15, "i"], [19.5, 12, "o"]]), home = sm(cl((t - 26.55) / 0.5)), x = 610, y = horizon + 70 + down * 118 + kick;
    group(T(x, y, yTilt, 0.6), () => { put("ship", {}); if (home > 0) put("ship", { home: true }, 0, 0, { a: home }); [3, 2, 1, 0].forEach((row, i) => { const off = 16.8 + i * 0.5, lit = t < off ? 1 : t < off + 0.25 ? (Math.floor(t * 12) % 2 ? 0.8 : 0.15) : 0; put("lights", { row }, 0, 0, { a: Math.max(lit, kf(t, [[28.2 + (3 - row) * 0.22, 0], [28.4 + (3 - row) * 0.22, 1]])) }); }); });
    tones("wave", { k: 0 }, -260 + Math.sin(t * 0.9) * 26, horizon + 92 + surge * 0.3, { sy: 0.7 });
    if (t > THUD) for (const [i, g] of [[0, (t - THUD) / 1.1], [1, (t - THUD - 0.25) / 1.2]]) if (g > 0 && g < 1) put("ripple", { g: 1 }, 620 + i * 90, horizon + 116 + g * 60, { s: 1.4 + g * 2.2, a: 1 - g });
    parade();
  }
  function parade() { // everyone wades home to the right, behind the bath
    [["captain", 21.5, "book"], ["nana", 22.1, "wool"], ["waiter", 22.7, "tray"], ["ba", 23.3, "case", "guest"]].forEach(([who, start, what], i) => {
      const x = kf(t, [[start, 830 - i * 40], [start + 3.4, 2120, "l"]]), hop = kf(t, [[start - 0.5, 0], [start - 0.2, 1, "o"], [start, 1.02], [start + 0.05, 1]]); if (t < start - 0.5 || x > 2080) return;
      const step = tk * 6.4 + i, y = horizon + 215 - (1 - hop) * -20 - Math.sin(cl((start - t) / 0.5) * Math.PI) * 60, s = 0.5;
      capy({ who, pitch: Math.sin(step) * 3 + (who === "captain" ? 8 : 0), lid: 0, legs: null, hand: what === "tray" ? [118, 20] : what === "book" ? [104, 90] : [96, 150] }, x, y - 118 + Math.abs(Math.sin(step)) * -7, { s, r: Math.sin(step) * 3, clip: [x, y - 640, 0, 1] , a: cl((t - start + 0.5) * 9) });
      if (what === "tray") { put("tray", {}, x + 60, y - 122, { s: 0.6 }); put("pot", {}, x + 60, y - 150, { s: 0.55 }); } if (what === "book") put("book", {}, x + 74, y - 78, { s: 0.42 }); if (what === "wool") put("needles", { d: Math.floor(t * 5) % 2 }, x + 50, y - 46, { s: 0.5 }); if (what === "case") put("suitcase", { k: 1 }, x + 54, y - 52, { s: 0.7 });
      put("ripple", { g: 0, warm: true }, x + 4, y + 6, { s: 0.42 + 0.04 * Math.sin(step * 2) });
    });
    tones("wave", { k: 1 }, -420 + Math.sin(t * 0.8 + 2) * 30, horizon + 212 + surge * 0.6 + bob * 0.3, { sy: 0.8 });
  }

  const WX = 2760, POT = Math.min(190, Math.max(40, WX - run + 104));
  // the deck, turning about the bath as the bow goes down
  if (t < 12.4) {
    const gone = Math.max(0, air), back = gone * 560 + gone * gone * 140, fall = rise * 1050 * (gone > 0 ? 1 : 0.0) + (gone > 0 ? 0 : 0);
    group(T(camX, 850 + jolt, tilt), () => group(T(gone ? -back * Math.cos(tilt * D) : 0, gone ? fall * 1.05 + back * 0.0 : 0), () => group(T(-run, 0), () => {
      put("deck");
      if (t < 8) { const px = 300 + (t > 4.1 ? (t - 4.1) ** 2 * 150 : 0); put("palm", {}, px, -40, { s: 0.95 }); }
      // the waiter keeps himself, and the tea, upright
      if (run > 1400 && run < 4300) { put("stool", {}, WX, -52, { sx: 1, sy: 1.72 }); capy({ who: "waiter", pitch: 12, lid: 0, legs: 0, hand: [POT + 8, 22] }, WX, -650, { r: -tilt, sx: -1, sy: 1 }); }
      if (run > 2200) { const nx = 3420; put("chair", {}, nx, -34, { s: 1.12 }); capy({ who: "nana", pitch: -4, lid: 0, hand: [98, 126] }, nx + 10, -286, { s: 0.92, r: -8 }); put("needles", { d: Math.floor(t * 6) % 2 }, nx + 104, -196, { s: 0.9 }); }
      if (run > 2900) { const cx = 4320, turn = run > 4250; capy({ who: "captain", pitch: 12, lid: 0, legs: 0, hand: [110, 84] }, cx, -365, { r: -tilt }); put("book", {}, cx + 128, -300, { r: -tilt + 3 + (turn ? Math.sin(t * 9) : 0), s: 0.92 }); }
      if (run > 2700) { const wb = kf(run, [[3300, 3660], [5330, 6500, "l"]]); rope("yarn", Array.from({ length: 14 }, (_, i) => { const q = i / 13; return [lerp(3530, wb, q), lerp(-190, -10, Math.min(1, q * 3)) + Math.sin(q * 12 + t * 3) * 7]; }), 6); put("wool", {}, wb, -34 - Math.abs(Math.sin(wb / 130)) * 46, { r: wb * 1.1 }); }
      if (run > 1200) { const cx = run + kf(t, [[5.6, -1350], [7, -330], [9, 480], [LAUNCH, 700]]); put("chair", {}, cx, 66 - Math.abs(Math.sin(t * 6)) * 60, { r: t * 170, s: 0.7 }); }
    })));
  }

  // the waiter keeps himself, and the tea, upright; his arm follows the cup as the bath goes by
  // the bath and the two of them
  const lift = kf(t, [[LAUNCH, climb], [12, 150], [14.2, 165], [WATER, -266, "i"]]), drop = t >= WATER ? kf(t, [[WATER, 70], [WATER + 0.3, 120, "o"], [WATER + 0.8, -24], [WATER + 1.3, 0]]) : 0;
  const lean = t < LAUNCH - 0.45 ? tilt + rock : kf(t, [[LAUNCH - 0.45, tilt], [LAUNCH + 0.1, -17], [12, -6], [13.4, 4], [14.4, 9], [WATER, 17], [WATER + 0.4, -9], [WATER + 1, 4], [WATER + 1.6, 0]]);
  const tubY = (t < WATER ? 850 + jolt * 0.7 - 250 * Math.cos(tilt * D) - lift : horizon + 268 - 142 + drop + bob + surge), tubX = camX + (t < WATER ? 250 * Math.sin(tilt * D) * (t < LAUNCH ? 1 : Math.max(0, 1 - air)) : 0), size = kf(t, [[LAUNCH, 1], [12.2, 1.28], [14.2, 1.28], [WATER, 0.92]]);
  const inBath = t >= 5.2, up = kf(t, [[19.95, 0], [20.45, 1], [22.7, 1], [23.2, 0]]);     // 1: Ba is out and standing in the sea
  const level = cl(-lean, -14, 14);
  const away = kf(t, [[27.9, 0], [28.35, 150]]);
  const look = kf(t, [[11.6, 0], [12.0, 1]]) * (t < 14.6 ? 1 : 0), mourn = kf(t, [[16.7, 0], [17.2, 1], [19.0, 1], [19.12, 0]]), biscuit = t < 13.0 ? null : 1;
  const maHand = t < 12.75 ? [106, 84] : t < 13.4 ? [128, 70] : t < 15 ? [kf(t, [[13.4, 128], [14, 104]]), kf(t, [[13.4, 70], [14, 44]])] : [106, 84 + away], sip = on(t, 1.0, 1.9) || on(t, 8.5, 9.2) || on(t, 24.1, 25.0);
  if (t < 5.2) { // Ba, coming aboard the film with his tea and one biscuit
    const x = kf(t, [[0, -60], [2.3, 560, "l"], [4.05, 560], [4.75, 850, "i"]]), walk = t < 2.3, sw = walk ? Math.sin(tk * 9) * 26 : 0, hop = cl((t - 4.75) / 0.45), bx = lerp(x, 1010, hop);
    baOut(bx, 850 + jolt - 48 - Math.sin(hop * Math.PI) * 190 + hop * 46 - (walk ? Math.abs(Math.sin(tk * 9)) * 10 : 0) + (x - 1180) * Math.sin(tilt * D) * (1 - hop), sw, 1, hop > 0.55);
  }
  function baOut(x, y, legs, s, behind) { const draw = () => { const r = legs * 0.09, p = t > 2.7 && t < 3.6 ? -6 : 0; capy({ who: "ba", pitch: p, lid: t < 2.4 ? 0 : t < 3.4 ? 1 : 0, legs: behind ? null : legs, hand: [104, 88] }, x, y - 317, { r, s }); put("cup", { full: true }, x + 116 * s, y - 317 + 62 + (jolt ? jolt : 0)); }; if (!behind) late = draw; else early = draw; }
  var late, early;
  const apart = kf(t, [[28.3, 176], [28.7, 204]]);
  // steam only while the deck is calm
  if (t < 6) put("steam", {}, 1180 + 150 + Math.sin(t * 2) * 8, 590, { a: 0.55 * (1 - kf(t, [[4.6, 0], [5.6, 1]])), r: Math.sin(t * 1.7) * 4 });
  group(T(tubX, tubY, lean, size), () => {
    put("tubBack");
    // Ma, at the right, facing back towards him
    const mp = { who: "ma", pitch: lean * 0.8 + (look ? 2 : 0) + mourn * 22 + (sip ? -8 : 0) + (t > 20.5 && t < 23.4 ? 5 : 0), lid: look ? 1 : mourn ? 0 : t > THUD + 0.35 && t < 23.2 ? 1 : on(t, 2.75, 3.4) ? 1 : 0, blush: look && t > 12.3 ? 1 : t > 28 ? 1 : 0, ear: flying ? 20 : 0, hand: sip ? [96, 22] : maHand, b };
    capy(mp, apart, -138, { sx: -1, sy: 1 });
    const mh = mp.hand; put("cup", { full: t < 12.75 || t > 15 }, apart - mh[0] - 6, -138 + mh[1] - 24, { r: -lean, a: on(t, 12.75, 15) ? 0 : 1 });
    if (inBath && up < 0.02) { const give = kf(t, [[12.75, 0], [13.3, 1], [13.8, 1], [14.2, 0]]), bh = sip && t > 6 ? [94, 20] : t < 12.2 ? [102, 88] : t < 15 ? [100 + give * 30, 84 - give * 12 - kf(t, [[13.8, 0], [14.3, 40]])] : [102, 88 + away];
      const pr = kf(t, [[20 - 0.3, 0], [20, 6]]); capy({ who: "ba", pitch: -lean * 0.8 + (look ? -2 : 0) + mourn * 24 + (sip && t > 6 ? -8 : 0) + pr, lid: look ? 1 : mourn ? 0 : t > THUD + 0.35 && t < 23.6 ? 1 : 0, blush: look && t > 12.3 ? 1 : t > 28 ? 1 : 0, ear: flying ? 20 : 0, hand: bh, b }, -apart, -128 + kf(t, [[5.2, -30], [5.45, 26, "o"], [5.8, 0]]));
      const hx = -apart + bh[0], hy = -128 + bh[1];
      if (t < 12.2 || t > 15) put("cup", { full: true }, hx + 6, hy - 24, { r: -lean }); else if (t < 12.75) put("biscuit", {}, hx + 12, hy - 22, { r: -lean, s: 1.35 }); else { put("biscuit", { part: "l" }, hx + 4 + (t > 13.6 ? 0 : 0), hy - 20, { r: -lean - give * 8, s: 1.35 }); const g2 = kf(t, [[13.0, 0], [13.6, 1]]); put("biscuit", { part: "r" }, lerp(hx + 8, apart - mh[0] - 6, g2), lerp(hy - 20, -138 + mh[1] - 16, g2) - Math.sin(g2 * Math.PI) * 22, { r: -lean + g2 * 8, s: 1.35 }); } }
    if (t > 28.5) { const q = kf(t, [[28.6, 0], [28.95, 1.12, "o"], [29.2, 1]]); capy({ who: "pip", pitch: -8, lid: t > 29 ? 1 : 0, blush: 1, hand: [92, 74], b }, -22, 120 - q * 176, { s: 0.74 }); put("biscuit", {}, 50, 120 - q * 176 + 40, { s: 0.95 }); }
  });
  if (early) early();
  if (t < 5.2 && late && t > 4.75) { late(); late = null; }
  // the pour, falling true to the world, from the pot to the cup as the bath goes by
  if (t > 6 && t < LAUNCH) { const a = tilt * D, ox = WX - run, bx = camX + ox * Math.cos(a) + 650 * Math.sin(a), by = 850 + ox * Math.sin(a) - 650 * Math.cos(a), px = bx - POT, py = by + 10, spout = px - 92, cup = tubX - 50, hit = Math.abs(spout - cup) < 60, tip = Math.abs(spout - cup) < 60; if (px > -200 && px < 2100) { put("pot", {}, px, py, { r: tip ? -26 : 0 }); if (tip) rope("tea", [[spout + 3, py + 12], [spout, py + 40], [spout, hit ? tubY - 92 : tubY - 40]], 15); } }
  group(T(tubX, tubY, lean, size), () => put("foam", { k: 0 }, Math.sin(t * 1.6) * 5, 0));
  group(T(tubX, tubY, lean, size), () => put("tubFront"));
  if (late) late();
  // slosh when he drops in
  if (on(t, 5.15, 5.6)) put("splash", { g: t < 5.25 ? 0.4 : t < 5.45 ? 0.7 : 1 }, 1000, 640, { s: 0.34, a: 1 - kf(t, [[5.35, 0], [5.6, 1]]) });

  if (t > 14.4) {
    const y = horizon + 268 + bob * 0.5 + surge * 0.8;
    // Ba goes to look how deep it is
    if (up >= 0.02) { const out = kf(t, [[19.95, 0], [20.5, 1], [22.7, 1], [23.2, 0]]), x = lerp(tubX - 176 * size, tubX - 470, out), wy = lerp(tubY - 128 * size, y - 206, out) - Math.sin(out * Math.PI) * 90; const step = () => { capy({ who: "ba", pitch: kf(t, [[20.7, 0], [21.0, 26], [21.8, 26], [22.1, -4], [22.5, -4]]), lid: 1, legs: 0, hand: [102, 88] }, x, wy, { s: size }); put("cup", { full: true }, x + 108 * size, wy + 64 * size, { s: size }); if (out > 0.95) put("ripple", { g: 0, warm: dawn > 0.5 }, x, y + 26, { s: 0.75 }); }; if (out < 0.62) { const at = list.findLastIndex((d) => d.name === "tubFront"), n = list.length; step(); list.splice(at, 0, ...list.splice(n)); } else step(); }
    // the penguin hurries to the rescue
    if (t > 23.2) { const px = kf(t, [[23.2, -160], [24.6, 560, "o"]]), swim = t < 24.6, fall = kf(t, [[25.3, 0], [25.75, 90, "i"]]), calm = t > 27.2; if (!calm) { put("penguin", swim ? { up: Math.floor(t * 9) % 2, ring: true, wade: true, look: 1, b } : t < 25.3 ? { up: 0, ring: true, wade: true, down: on(t, 24.7, 25.1) ? 1 : 0, look: t < 25.1 ? 0 : 1, calm: t > 24.7, b } : { up: 1, ring: true, wade: true, out: true, calm: true, b }, px, y + 96 + (swim ? Math.sin(t * 16) * 9 : 0) + fall * 0.32, { r: (swim ? 14 : 0) - fall, s: 0.92, a: 1 - kf(t, [[26.7, 0], [27.1, 1]]) }); if (on(t, 25.7, 26.4)) put("splash", { g: t < 25.8 ? 0.4 : t < 25.95 ? 0.7 : 1 }, px - 110, y + 80, { s: 0.42, a: 1 - kf(t, [[26.0, 0], [26.4, 1]]) }); if (!swim) put("ripple", { g: 0, warm: true }, px - fall * 1.3, y + 76, { s: 0.6 }); }
      else put("penguin", { up: 0, ring: true, wade: true, calm: true, look: 1, b }, 520 + Math.sin(t) * 6, y + 92 + bob * 0.6, { s: 0.92, a: kf(t, [[27.2, 0], [27.6, 1]]) }), put("cup", { full: true }, 596 + Math.sin(t) * 6, y + 6 + bob * 0.6, { s: 0.7, a: kf(t, [[27.2, 0], [27.6, 1]]) }); }
    tones("wave", { k: 2 }, -520 + Math.sin(t * 0.7 + 1) * 34, y + 34, { sy: 1 });
    // up goes the sea, down goes the bath
    if (on(t, WATER, WATER + 1.5)) { const q = (t - WATER) / 1.5; put("splash", { g: q < 0.1 ? 0.4 : q < 0.2 ? 0.7 : 1 }, 1290, y + 90 + Math.max(0, q - 0.35) ** 2 * 1500, { s: 1.35, a: 1 - kf(q, [[0.75, 0], [1, 1]]) }); }
  }
  // clouds low over the water carry the years across, left to right
  if (t > 25.6 && t < 29) for (const [x0, y, s, d, k] of [[-900, 520, 1.25, 0, 0], [-1000, 330, 0.8, 0.45, 1], [-1000, 600, 1.05, 0.9, 1]]) { const q = (t - 25.7 - d) / 1.5; if (q > 0 && q < 1) put("cloud", { t: "dawn", k }, x0 + q * 3900, y, { s, a: 0.94 }); }
  stack = [1, 0, 0, 1, 0, 0];
  if (t > 29) put("title", {}, 1250, 74, { a: kf(t, [[29.0, 0], [29.5, 1]]), s: 0.86 });
  return list;
}
export const key = (d) => d.name + JSON.stringify(d.p);
