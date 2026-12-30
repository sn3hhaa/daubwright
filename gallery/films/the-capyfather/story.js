// The whole film as one running scene. Cuts only move the camera, so nobody can jump. Used by the rough and by the painted film alike.
export const W = 1920, H = 1080, FPS = 24, SECONDS = 29.75, FRAMES = FPS * SECONDS;
const D = Math.PI / 180, WW = 2080, WH = 1170, cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sm = (t) => t * t * (3 - 2 * t), lerp = (a, b, t) => a + (b - a) * t;
/** Keyframes [time, value, easing]. "l" level, "i" speeds up, "o" slows down, "s" jumps, otherwise both. */
const kf = (t, k) => { if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t < k[i][0]) { const q = (t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]), e = k[i][2], f = e === "s" ? 0 : e === "l" ? q : e === "i" ? q * q : e === "o" ? 1 - (1 - q) ** 2 : sm(q), a = k[i - 1][1], b = k[i][1]; return Array.isArray(a) ? a.map((v, j) => lerp(v, b[j], f)) : lerp(a, b, f); } return k.at(-1)[1]; };
const on = (t, a, b) => t >= a && t < b;
export const CUTS = [5.1, 6.4, 8.2, 12.0, 12.9, 14.3];
const POKE = [23.0, 23.45], POP = 23.5, WIDE = [1040, 585, 0.923];
const camera = (t) => t < 5.1 ? kf(t, [[0, [1500, 478, 1.52]], [1.0, [1495, 482, 1.48]], [3.1, WIDE], [5.1, [1036, 588, 0.94]]]) : t < 6.4 ? kf(t, [[5.1, [1590, 330, 1.95]], [6.4, [1578, 322, 2.12], "l"]]) : t < 8.2 ? kf(t, [[6.4, [880, 690, 1.85]], [8.2, [872, 670, 2.05], "l"]])
  : t < 12 ? kf(t, [[8.2, [1010, 640, 1.06]], [8.8, [1010, 640, 1.06]], [9.9, WIDE]]) : t < 12.9 ? kf(t, [[12, [1570, 316, 2.12]], [12.9, [1562, 312, 2.24], "l"]]) : t < 14.3 ? kf(t, [[12.9, [880, 690, 1.9]], [14.3, [870, 672, 2.1], "l"]])
  : kf(t, [[14.3, [1010, 630, 1.03]], [15.3, WIDE], [19.9, WIDE], [21.3, [1440, 478, 1.47]], [23.2, [1440, 480, 1.52]], [24.6, [1435, 480, 1.52]], [25.6, [1400, 490, 1.47]], [26.7, [1400, 490, 1.47]], [28.0, WIDE]]);

export function frame(f) {
  const real = f / FPS, t = Math.floor(f / 2) / 12, list = [];       // figures change twelve times a second, the camera every frame
  const cut = CUTS.find((c) => real >= c && t < c), T0 = cut ?? t;
  return build(real, T0, list);
}
function build(real, t, list) {
  let [cx, cy, z] = camera(real); const hw = W / 2 / z, hh = H / 2 / z; cx = cl(cx, hw, Math.max(hw, WW - hw)); cy = cl(cy, hh, Math.max(hh, WH - hh)); if (hw * 2 > WW) cx = WW / 2; if (hh * 2 > WH) cy = WH / 2;
  const cam = [z, 0, 0, z, W / 2 - cx * z, H / 2 - cy * z]; let stack = cam, clip = null;
  const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
  const T = (x = 0, y = 0, r = 0, sx = 1, sy = sx) => { const c = Math.cos(r * D), s = Math.sin(r * D); return [c * sx, s * sx, -s * sy, c * sy, x, y]; };
  const group = (m, fn) => { const old = stack; stack = mul(stack, m); fn(); stack = old; };
  const put = (name, p = {}, x = 0, y = 0, o = {}) => { if ((o.a ?? 1) > 0.004) list.push({ name, p, m: mul(stack, T(x, y, o.r ?? 0, o.sx ?? o.s ?? 1, o.sy ?? o.s ?? 1)), a: o.a ?? 1, mode: o.mode, clip }); };
  const pt = (m, [x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  /** A straight painted tube laid along a bow from a through c to b, given in the space of the group. */
  const bend = (name, p, a, c, b, o = {}) => { const q = Array.from({ length: 25 }, (_, i) => { const k = i / 24, u = 1 - k; return pt(stack, [u * u * a[0] + 2 * u * k * c[0] + k * k * b[0], u * u * a[1] + 2 * u * k * c[1] + k * k * b[1]]); }); list.push({ name, p, bend: q, k: Math.hypot(stack[0], stack[1]) * (o.k ?? 1), flip: stack[0] * stack[3] - stack[1] * stack[2] < 0, a: 1, clip }); };

  // ---- the room ----
  put("set");
  const swing = Math.sin(real * Math.PI) * 11; put("pendulum", {}, 548, 560, { r: swing });
  const door = kf(t, [[1.0, 0], [1.6, 1], [19.65, 1], [19.95, 0, "i"]]), slam = on(t, 19.95, 20.4) ? Math.sin((t - 19.95) * 44) * 3 * (1 - (t - 19.95) / 0.45) : 0;
  put("leaf", {}, 86 + slam, 328, { sx: 1 - door * 0.9, sy: 1 }); put("spill", {}, 0, 925, { a: door * 0.8 });

  // ---- him ----
  const wake = t >= POP, breathe = Math.sin((t - 0.4) * 2 * Math.PI / 3.0), wob = POKE.reduce((n, p) => n + (t >= p && t < p + 0.7 ? Math.sin((t - p) * 26) * Math.exp(-(t - p) * 6) : 0), 0);
  const lean = kf(t, [[25.2, 0], [25.8, 7], [26.1, 7], [26.8, 2]]), pitch = kf(t, [[24.65, 0], [25.05, 13], [26.2, 13], [26.8, 3], [27.0, 7], [27.25, 1]]) + breathe * 0.5 - (on(t, POP, POP + 0.35) ? 3 : 0), chew = t > 27.05 ? Math.sin((t - 27.05) * 2 * Math.PI * 1.5) : 0;
  const eye = !wake ? "open" : on(t, 23.7, 23.92) || on(t, 24.28, 24.42) || on(t, 28.6, 28.75) ? "shut" : on(t, POP, 23.7) || on(t, 23.92, 24.05) || t > 27.6 ? "half" : "wake", twitch = on(t, 12.4, 12.56) || on(t, 23.55, 23.75) || on(t, 5.9, 6.05) ? -14 : 0;
  let nose, eyeAt, mouth;
  const U = 1.9;
  group(T(1720, 870, 0, -1, 1), () => group(T(0, 0, lean + wob * 1.3, 1 + wob * 0.012, 1 + breathe * 0.006), () => {
    put("donBody", {}, 0, -517);
    group(T(-10, -505, pitch, 1, 1), () => group(T(10, -12 + breathe * 2 + Math.max(0, chew) * 3), () => { put("donEar", {}, -37 * U, -70 * U, { r: -12 + twitch }); put("donHead"); put("donEye", { k: eye }, 45 * U, -55 * U); if (t > 27.05) put("donCheek", {}, 78 * U - Math.abs(chew) * 4, 14 * U + chew * 4, { s: 0.72 + 0.1 * chew }); nose = pt(stack, [136 * U, -44 * U]); mouth = pt(stack, [138 * U, 12 * U]); eyeAt = 0; }));
  }));
  const inv = ([x, y]) => [(x - cam[4]) / z, (y - cam[5]) / z]; nose = inv(nose); mouth = inv(mouth);
  if (on(t, 12.0, 23.52)) { // a moth sits down on his nose and he lets it
    const at = [nose[0] + 34, nose[1] - 66], fly = kf(t, [[12.0, [1200, 60]], [12.5, [1400, 210]], [12.72, at]]), off = kf(t, [[14.9, 0], [15.8, 1, "i"]]); if (t < 15.8) put("moth", { up: t < 12.72 || off > 0 ? Math.floor(real * 12) % 2 : on(t, 13.4, 14.6) ? 0 : 1 }, fly[0] - off * 180, fly[1] - off * 420 + (t < 12.72 ? Math.sin(t * 20) * 14 : 0), { s: 0.95, r: -8 });
  }
  put("donLeg", {}, 1730, 820, { sx: -1, sy: 1 });

  // ---- the duckling ----
  const up = kf(t, [[21.7, 0], [22.05, 1.15], [22.2, 1]]), turned = kf(t, [[22.45, -1], [22.6, 1, "l"], [24.75, 1], [24.9, -1, "l"]]), peck = POKE.some((p) => on(t, p - 0.02, p + 0.12)) ? 1 : 0, back = POKE.some((p) => on(t, p - 0.22, p - 0.02)) ? 1 : 0, hop = kf(t, [[26.75, 0], [27.15, 1, "l"]]);
  const nib = t > 27.4 ? (Math.floor((t - 27.4) * 3) % 3 === 0 && t < 29 ? 1 : 0) : 0, dx = lerp(1512, 1428, hop) + peck * 14 - back * 12, dy = lerp(778, 748, hop) - Math.sin(hop * Math.PI) * 120, flat = Math.abs(turned) < 0.3 ? 0.3 * Math.sign(turned || 1) : turned;
  const duck = () => group(T(dx, dy, 0, flat * 0.94, 0.94 * (1 + breathe * 0.014)), () => {
    put("duckBody", {}, 0, 0, { r: (peck * 10 - back * 8) - up * 4 });
    const eyes = t > 21.75 && !on(t, 22.3, 22.42) ? "open" : "shut", hy = lerp(-34, -63, up) + peck * 2 + nib * 26, hx = lerp(48, 34, up) + peck * 30 - back * 14 + nib * 26;
    put("duckHead", { eye: eyes, ...(on(t, 21.95, 22.3) && { open: 1 }) }, hx, hy + (up ? 0 : breathe * 1.5), { r: lerp(32, on(t, 21.95, 22.3) ? -22 : on(t, 22.5, 22.9) || on(t, POP, 24.7) ? -26 : 0, cl(up)) + nib * 34 });
  });

  // ---- the gifts, from hand to heap ----
  const gx = guestX("goose", t), fx = guestX("fox", t), bx = guestX("badger", t);
  const toss = (t0, d, a, b, high) => { const q = cl((t - t0) / d); return { x: lerp(a[0], b[0], q), y: lerp(a[1], b[1], q) - Math.sin(q * Math.PI) * high, q }; }, settle = (t0, d) => { const a = t - t0 - d; return a > 0 && a < 0.4 ? 1 - Math.sin(a * 24) * 0.09 * (1 - a / 0.4) : 1; };
  const thing = (name, p, t0, d, a, b, high, s, r0 = 0, spin = 0, s0 = s) => { if (t < t0) return; const g = toss(t0, d, a, b, high), k = settle(t0, d); put(name, p, g.x, g.y, { r: r0 * g.q + spin * (1 - g.q), sx: lerp(s0, s, g.q) * (2 - k), sy: lerp(s0, s, g.q) * k }); };
  const slid = t > 25.85;
  thing("cake", slid ? { cut: 1 } : {}, 8.35, 0.4, [985, 850], [1322, 750], 60, 0.95, 0, 0, 0.8);
  if (t < 27.0) duck();
  thing("candle", {}, 14.42, 0.35, [925, 830], [1056, 750], 130, 1, 0, -40); thing("hat", {}, 14.95, 0.38, [925, 850], [1062, 640], 130, 0.86, -7, 200);
  thing("spoons", {}, 14.68, 0.35, [905, 830], [1170, 764], 150, 0.8, 0, 160);
  thing("fish", {}, 17.9, 0.35, [900, 850], [1178, 752], 170, 0.9, -4, 40); thing("keys", {}, 18.25, 0.35, [905, 840], [1016, 744], 190, 0.8, 4, 150);
  put("chairArm", {}, 1600, 806);

  // ---- his arm: round the duckling, then to the cake, then to his mouth ----
  const REST = [1588, 762], CAKE = [1408, 668], sh = [1738 - lean * 5, 552 + breathe * 2 + lean], hand = kf(t, [[25.2, REST], [25.5, [1520, 640]], [25.85, CAKE], [26.0, CAKE], [26.7, [mouth[0] + 34, mouth[1] + 52]], [27.0, [mouth[0] + 26, mouth[1] + 46]], [27.3, [1500, 520]], [27.7, [1512, 560]]]);
  const far = Math.hypot(hand[0] - sh[0], hand[1] - sh[1]), slack = Math.sqrt(Math.max(0, 400 ** 2 - far ** 2)) * 0.62, mid = [(hand[0] + sh[0]) / 2 + 30, (hand[1] + sh[1]) / 2 + slack + 30], tip = [hand[0] + (hand[0] - mid[0]) * 0.12, hand[1] + (hand[1] - mid[1]) * 0.12];
  if (slid) put("slice", { ...(t > 26.95 && { bite: 1 }) }, hand[0] - 56, hand[1] - 30, { s: 0.9, r: kf(t, [[25.9, 0], [26.7, -8]]) });
  bend("donArm", {}, sh, mid, tip);
  if (t >= 27.0) duck();

  // ---- what stands on the floor round him ----
  thing("bag", {}, 8.75, 0.4, [740, 880], [1090, 1096], 90, 0.92, 0, 20); thing("sack", {}, 15.2, 0.5, [900, 900], [1300, 1118], 190, 0.95, 0, -50);
  if (t >= 18.08) { const q = kf(t, [[18.08, 0], [18.85, 1, "o"]]); put("suitcase", {}, lerp(900, 1610, q), 1128, { s: 0.98, r: kf(t, [[18.08, -6], [18.85, 7], [19.0, 0]]) }); }

  // ---- those who ask ----
  clip = [84, 0, WW, WH]; badger(bx); fox(fx); goose(gx); clip = null;
  function stand(x) { const q = sm(cl((x - 230) / 260)); return { y: lerp(968, 1064, q), s: lerp(0.93, 1.06, q) }; }
  function sweat(t0, x, y, list) { for (const [a, dx, dir] of list) { const q = (t - t0 - a) / 0.55; if (q > 0 && q < 1) put("drop", {}, x + dx + dir * q * 34, y + q * q * 130 - q * 30, { s: 0.55 + 0.35 * Math.min(1, q * 4), a: 1 - q ** 4, r: -dir * 20 }); } }
  function face(p, x, y, brow, by, br) { put("eye", p, x, y); put("brow", { c: brow }, x + 2, y + by, { r: br }); }

  function goose(x) {
    if (x < -190 || t > 10.6) return; const walking = moving("goose", t), out = t > 8.6, st = stand(x), ph = x / 34, step = walking ? Math.sin(ph) : 0;
    const bow = kf(t, [[3.35, 0], [3.6, 20], [3.9, 0], [8.15, 0], [8.4, 12], [8.75, 4]]) + (out ? 16 + 14 * Math.sin((t - 8.8) * 11) : 0), fear = kf(t, [[6.55, 0], [7.35, 1]]) * (t < 8.6 ? 1 : 0.6), shake = fear > 0.4 && t < 8.6 ? Math.sin(real * 75) * 3.2 * fear : 0, talk = on(t, 3.95, 4.55) || on(t, 7.45, 8.25) || (out && t < 9.9), jaw = talk ? (Math.floor(t * 12) % 2 ? 24 : 7) : on(t, 6.95, 7.45) ? 8 : 0, gulp = on(t, 6.75, 6.95) ? 12 : 0;
    group(T(x + shake, st.y - Math.abs(step) * 9, step * 3.5, st.s), () => {
      put("shadow", {}, -10, 0); put("gooseLeg", {}, -22, -80, { r: walking ? step * 26 : 0 }); put("gooseLeg", {}, 28, -80, { r: walking ? -step * 26 : 0 });
      group(T(0, -80, bow * 0.7), () => group(T(0, 80), () => {
        const hx = 96 + (out ? 10 : 0) - fear * 34 + kf(t, [[4.6, 0], [5.0, 10]]) * (t < 6.4 ? 1 : 0), hy = -372 + fear * 74 + gulp;
        bend("gooseNeck", {}, [52, -168], [lerp(112, 128, fear), -248], [hx - 6, hy + 26]);
        put("gooseBody");
        group(T(hx, hy, -bow * 0.1 + (talk ? Math.sin(t * 19) * 5 : 0) - fear * 6), () => { put("gooseJaw", {}, 42, -2, { r: jaw }); put("gooseHead"); face({ k: t > 6.6 && t < 8.5 ? "wide" : out ? "shut" : on(t, 4.8, 4.92) ? "shut" : "calm", line: "#6d5636", ...(t > 6.6 && t < 8.5 && { look: on(t, 7.05, 7.3) ? -1 : 1 }) }, 20, -26, "#7a6240", -27 - fear * 6, -14 - fear * 14); if (talk) put("blab", { k: Math.floor(t * 8) % 3 }, 118, 0, { s: 0.95 }); });
        if (t < 8.35) put("cake", {}, 186, -152 + (talk ? Math.sin(t * 25) * 5 : 0), { s: 0.76, r: -bow * 0.7 + fear * Math.sin(real * 60) * 1.6 });
        put("gooseWing", {}, 26, -160, { r: t < 8.35 ? 9 + (talk ? Math.sin(t * 25) * 3 : 0) : t < 8.7 ? -14 : 36 + Math.sin(t * 22) * 12 });
        if (t < 8.75) put("bag", {}, -66, -182, { s: 0.6, r: -8 });
        sweat(6.7, hx, hy - 30, [[0, -34, -1], [0.3, 62, 1], [0.6, -44, -1], [0.75, -8, -1], [1.0, 62, 1], [1.2, -34, -1], [1.4, 62, 1]]);
      }));
    });
  }
  function fox(x) {
    if (t < 3.6 || x < -190 || t > 16.9) return; const walking = moving("fox", t), out = t > 15.35, st = stand(x), ph = x / 30, step = walking ? Math.sin(ph) : 0;
    const bow = kf(t, [[11.2, 0], [11.4, 14], [11.65, 0]]) + (out ? 14 + 13 * Math.sin((t - 15.4) * 13) : 0) + (t < 10 ? 8 : 0), fear = kf(t, [[11.9, 0.25], [13.3, 1]]) * (t < 10 ? 0 : 1), shake = on(t, 12.9, 14.4) ? Math.sin(real * 78) * 3 * fear : 0, talk = on(t, 11.5, 11.9) || on(t, 13.55, 15.2) || (out && t < 16.4), jaw = talk ? (Math.floor(t * 12) % 2 ? 24 : 6) : 0;
    const tw = Math.sin(t * 9), hat = t < 11.45 ? 0 : t < 13.35 ? 1 : 2, ear = lerp(0, -58, fear), arms = t < 14.45 ? 0 : 1;
    group(T(x + shake, st.y - Math.abs(step) * 11, step * 3, st.s), () => {
      put("shadow"); const wag = Math.sin(t * 4) * 12; bend("foxTail", {}, [-50, -120], [-150, lerp(-90, -60, fear)], [lerp(-215, -120, fear) + wag, lerp(-235, -20, fear)]);
      put("foxLeg", {}, -34, -96, { r: walking ? step * 30 : 0 }); put("foxLeg", {}, 26, -96, { r: walking ? -step * 30 : 0 });
      group(T(0, -90, bow), () => group(T(0, 90), () => {
        const far = arms ? (out ? [110, -150] : [142, -210 + Math.sin(t * 26) * 46]) : [150, -200 + tw * 9], near = arms ? (out ? [96, -146] : t < 14.95 ? [82, -178] : [140, -190 - Math.sin(t * 26) * 46]) : [74, -182 - tw * 9];
        bend("sleeve", { who: "fox" }, [30, -236], [96, -230], far, {}); put("foxBody");
        const hy = -304 + fear * 20; group(T(8, hy, 4 - bow * 0.3 + (talk ? Math.sin(t * 21) * 5 : 0)), () => { put("foxEar", {}, 6, -66, { r: 14 + ear, s: 0.92 }); put("foxJaw", {}, 58, 4, { r: jaw }); put("foxHead"); put("foxEar", {}, -30, -58, { r: -6 + ear }); face({ k: on(t, 12.9, 14.5) ? "wide" : out ? "shut" : "calm", line: "#4a1c08", ...(on(t, 12.9, 14.5) && { look: on(t, 13.15, 13.4) ? -1 : 1 }) }, 34, -38, "#4a1c08", -27 - fear * 5, -10 - fear * 16); if (talk) put("blab", { k: Math.floor(t * 8) % 3 }, 142, 4, { s: 0.95 }); });
        if (t < 14.95) put("hat", {}, 114, -160 - (hat ? 6 : 0), { sx: hat === 2 ? 0.62 + 0.2 * Math.abs(tw) : hat ? 0.74 + 0.16 * tw : 0.84, sy: hat ? 0.96 : 0.84, r: (hat ? tw * (hat === 2 ? 34 : 22) : 0) - bow });
        bend("sleeve", { who: "fox" }, [-14, -230], [-14, -160], near, {});
        sweat(12.9, 20, hy - 60, [[0.1, -44, -1], [0.35, 84, 1], [0.6, -58, -1], [0.8, -20, -1], [1.0, 84, 1], [1.2, -44, -1]]);
      }));
    });
  }
  function badger(x) {
    if (t < 11.4 || x < -190 || t > 19.9) return; const walking = moving("badger", t), out = t > 18.45, st = stand(x), ph = x / 27, step = walking ? Math.sin(ph) : 0;
    const bow = (out ? 13 + 13 * Math.sin((t - 18.5) * 14) : 0) + kf(t, [[17.6, 0], [17.72, -9]]) * (t < 17.95 ? 1 : 0) + (t < 16 ? 6 : 0), scared = on(t, 17.55, 18.5), talk = on(t, 17.75, 19.3), jaw = talk ? (Math.floor(t * 12) % 2 ? 26 : 8) : 0, shake = on(t, 17.55, 18.4) ? Math.sin(real * 80) * 3 : 0;
    group(T(x + shake, st.y - Math.abs(step) * 10, step * 4, st.s), () => {
      put("shadow", {}, 0, 0, { s: 1.1 }); put("badLeg", {}, -46, -74, { r: walking ? step * 30 : 0 }); put("badLeg", {}, 34, -74, { r: walking ? -step * 30 : 0 });
      group(T(0, -70, bow), () => group(T(0, 70), () => {
        const wave = Math.sin(t * 28) * 40; bend("sleeve", { who: "bad" }, [50, -210], [100, -200], t < 17.9 ? [146, -170] : out ? [120, -150] : [136, -190 + wave]);
        put("badBody"); if (t < 18.08) put("suitcase", {}, 14, -28, { s: 0.62, r: step * 6 });
        group(T(18, -276, 6 - bow * 0.3 + (talk ? Math.sin(t * 23) * 6 : 0)), () => { put("badJaw", {}, 54, 10, { r: jaw }); put("badHead"); face({ k: scared ? "wide" : out ? "shut" : "calm", line: scared ? "#14130f" : "#f2e8cd", ...(scared && { look: 1 }) }, 30, -28, "#f2e8cd", -30, scared ? -26 : -10); if (talk) put("blab", { k: Math.floor(t * 8) % 3 }, 126, 8, { s: 1 }); });
        if (t < 17.9) put("fish", {}, 96, -132, { s: 0.78, r: -6 + step * 5 }); if (t < 18.25) put("keys", {}, 128, -140, { s: 0.55, r: step * 22 });
        bend("sleeve", { who: "bad" }, [-24, -206], [-10, -130], t < 17.9 ? [80, -136] : out ? [90, -136] : [130, -170 - wave]);
        sweat(17.5, 20, -330, [[0.05, -40, -1], [0.2, 92, 1], [0.35, -54, -1], [0.5, -16, -1], [0.7, 92, 1]]);
      }));
    });
  }

  // ---- air ----
  put("shafts", {}, 0, 0, { a: 0.5 + 0.05 * Math.sin(real * 1.1), mode: "screen" });
  for (let i = 0; i < 30; i++) { const a = i * 2.399, px = (i * 397 + real * (9 + (i % 5) * 3)) % 1500 + 420, py = 170 + ((i * 271) % 760) + Math.sin(real * 0.7 + a) * 26; put("mote", {}, px, py, { a: 0.4 + 0.35 * Math.sin(real * 1.3 + a), s: 0.55 + (i % 4) * 0.16, mode: "screen" }); }
  if (on(t, 20.5, POP)) { const s = kf(t, [[20.5, 0.05], [21.4, 0.92], [22.0, 0.34], [22.85, 1.12], [23.3, 0.8], [23.5, 1.2]]); put("bubble", {}, nose[0] - 84 * s * 0.93, nose[1] + 20 * s, { s }); }
  if (on(t, POP, POP + 0.17)) put("pop", {}, nose[0] - 80, nose[1] + 14, { s: 0.9 + (t - POP) * 3 });
  stack = [1, 0, 0, 1, 0, 0]; put("title", {}, 30, 18, { a: kf(real, [[27.75, 0], [28.15, 1]]) });
  return list;
}
const PATH = {
  goose: [[1.35, -200], [3.3, 800, "l"], [8.7, 800], [10.25, -200, "i"]],
  fox: [[3.7, -130], [4.2, 60], [9.2, 60], [9.45, -200], [10.05, -200], [11.2, 790, "l"], [15.4, 790], [16.7, -200, "i"]],
  badger: [[11.6, -140], [12.0, 40], [15.5, 40], [15.8, -200], [16.6, -200], [17.5, 800, "l"], [18.5, 800], [19.6, -200, "i"]],
};
function guestX(who, t) { return kf(t, PATH[who]); }
function moving(who, t) { return Math.abs(guestX(who, t + 0.05) - guestX(who, t - 0.05)) > 3; }
export const key = (d) => d.name + JSON.stringify(d.p);
