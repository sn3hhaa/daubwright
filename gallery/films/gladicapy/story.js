// The whole film: what is where in every frame. Used by the rough and by the painted film alike.
import { BOX, GATE, KINDS, foot, neckEnd, resolve, row, wall } from "./rig.js";
export const W = 1920, H = 1080, FPS = 24, SECONDS = 30, FRAMES = FPS * SECONDS;
const D = Math.PI / 180, { sin, cos, abs, floor, round, min, max, PI } = Math, cl = (v, a = 0, b = 1) => min(b, max(a, v)), lerp = (a, b, t) => a + (b - a) * t, sm = (t) => t * t * (3 - 2 * t);
/** Keyframes [time, value, easing]. "l" level, "i" speeds up, "o" slows down, otherwise both. */
const kf = (t, k) => { if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t < k[i][0]) { const q = (t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]), e = k[i][2]; return lerp(k[i - 1][1], k[i][1], e === "l" ? q : e === "i" ? q * q : e === "o" ? 1 - (1 - q) ** 2 : sm(q)); } return k.at(-1)[1]; };
const on = (t, a, b) => t >= a && t < b, rnd = (n) => { const v = sin(n * 127.1 + 3.7) * 43758.5453; return v - floor(v); };
const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const T = (x = 0, y = 0, r = 0, sx = 1, sy = sx) => { const c = cos(r * D), s = sin(r * D); return [c * sx, s * sx, -s * sy, c * sy, x, y]; };

const P = -470;                                    // where the pile grows
export const CUTS = [3.9, 6.0, 8.0, 14.4, 15.9, 20.8];
const SAT = 8.9, WAVE = 20.8, FURY = 23.45, YAWN = 24.4, LEAP = 25.5, CREST = 28.0;
const sleepAt = (x, i, n) => WAVE + max(0, x + 1950) / 1500 + i * 0.12 + rnd(n) * 0.12;

const people = []; for (let i = 3; i >= 0; i--) for (let j = -30; j <= 30; j++) { const x = j * 112 + (i % 2) * 52, n = i * 97 + j + 500; if (abs(x - BOX) < 385 && i < 4 || abs(abs(x) - GATE) < 385 && i < 2) continue; people.push({ x: x + (rnd(n) - 0.5) * 26, i, n, k: KINDS[floor(rnd(n + 0.3) * 8)], c: floor(rnd(n + 0.7) * 5), s: 0.92 + rnd(n + 0.1) * 0.2 }); }

function camera(t) {
  if (t < 3.9) return [kf(t, [[1.3, -2130], [3.5, -1050]]), kf(t, [[1.3, -330], [3.5, -560]]), kf(t, [[1.3, 1.0], [3.5, 0.6]])];
  if (t < 6.0) return [kf(t, [[3.9, BOX - 20], [6, BOX + 20]]), -960, kf(t, [[3.9, 1.2], [6, 1.27]])];
  if (t < 8.0) return [kf(t, [[6.0, 2010], [6.55, 1880], [8.0, 760, "l"]]), -440, 0.74];
  if (t < 14.4) return [P + 40, kf(t, [[8, -175], [14.4, -170]]), kf(t, [[8, 1.02], [11, 1.02], [12, 1.09], [14.4, 1.12]])];
  if (t < 15.9) return [BOX, -950, kf(t, [[14.4, 1.3], [15.9, 1.4]])];
  if (t < 20.8) return [P + 130, kf(t, [[15.9, -215], [18.3, -400]]), kf(t, [[15.9, 0.98], [18.3, 0.8]])];
  return [kf(t, [[20.8, P + 130], [21.3, P + 130], [22.3, P + 330, "i"], [23.5, BOX, "o"], [25.35, BOX], [26.7, P + 165]]), kf(t, [[20.8, -400], [21.4, -590], [22.6, -620], [23.5, -965], [25.35, -965], [26.35, -400], [26.9, -340], [27.7, -165]]), kf(t, [[20.8, 0.8], [21.4, 0.62], [22.6, 0.64], [23.5, 1.36], [25.35, 1.42], [26.7, 0.9], [27.7, 0.9], [30, 0.92]])];
}

export function frame(f) {
  const t = f / FPS, tw = floor(f / 2) * 2 / FPS, list = [], [cx, cy, cs] = camera(t), jolt = on(t, 10.3, 10.75) ? sin(t * 60) * 7 * (10.75 - t) / 0.45 : on(t, 20.15, 20.5) ? sin(t * 60) * 12 * (20.5 - t) / 0.35 : 0;
  const cam = [cs, 0, 0, cs, W / 2 - cx * cs, H / 2 - cy * cs + jolt]; let stack = cam, ground = null;
  const group = (m, fn) => { const old = stack; stack = mul(stack, m); fn(); stack = old; };
  const S = (gy) => [1, 0, 0.92, -0.36, -0.92 * gy, gy * 1.36], inv = (m) => [m[0] / cs, m[1] / cs, m[2] / cs, m[3] / cs, (m[4] - cam[4]) / cs, (m[5] - cam[5]) / cs];
  let clip = null, dim = 1;
  const put = (name, p = {}, x = 0, y = 0, o = {}) => { if ((o.a ?? 1) < 0.01) return; const m = mul(stack, T(x, y, o.r ?? 0, o.sx ?? o.s ?? 1, o.sy ?? o.s ?? 1)); list.push({ name, p, m, a: (o.a ?? 1) * dim, mode: o.mode, clip, ...(ground !== null && { cast: mul(mul(cam, S(ground)), inv(m)) }) }); };
  const window_ = (pts, fn) => { clip = pts.map(([x, y]) => [cam[0] * x + cam[4], cam[3] * y + cam[5]]); fn(); clip = null; };
  const Q = (v, n) => round(v * n) / n;

  // --- the animals
  const beast = (k, c, a, x, y, { flip = 1, s = 1, b, q = 0, pa = 0, head = {}, breath = 0, gy = y } = {}) => {
    const p = { k, ...(c && { c }), a, pa: Q(pa % 1 + (pa < 0 ? 1 : 0), 8) % 1 }; q = Q(cl(q), 6); if (b && q === 1) { p.a = b; p.pa = 0; } else if (b && q > 0) { p.b = b; p.q = q; } const J = resolve(p), br = 1 + sin(t * 2.6 + x) * 0.012 * breath;
    ground = gy; group(T(x, y, 0, s * flip, s * br), () => { const put2 = k === "capy" ? "capyBody" : "body"; if (k === "capy") delete p.k; put(put2, p); head.draw?.(J); }); ground = null; };
  const face = (name, p, hr = 0, dx = 0, dy = 0) => (J) => put(name, p, J.neck[0] + dx, J.neck[1] + dy, { r: hr });
  const capyFace = (o) => (J) => group(T(J.neck[0], J.neck[1], o.r ?? 0), () => { put("capyHead", { lid: o.lid ?? 1 }); if (o.plume) put("plume", { k: 0 }, 0 + sin((o.hr ?? 0) * D) * 150, -210 + (o.lift ?? 0), { s: 0.5, r: -6 + (o.hr ?? 0) + (o.pr ?? 0) }); put("helmet", {}, 16, -84 + (o.lift ?? 0), { r: -5 + (o.hr ?? 0), s: 0.9 }); });

  // --- the arena
  put("arena");
  const noisy = t < 14.4 ? 1 : 0.8;
  for (const w of people) { const X = W / 2 + (w.x - cx) * cs, y = row(w.i, w.x), Y = H / 2 + (y - cy) * cs; if (X < -160 || X > W + 160 || Y < -20 || Y > H + 260) continue;
    const ts = sleepAt(w.x, w.i, w.n), still = ts - 0.3, z = sm(cl((t - ts) / 0.45)), over = t > ts ? sin(cl((t - ts) / 0.9) * PI * 2) * 5 * (1 - cl((t - ts) / 0.9)) : 0, side = (w.n + w.i) % 2 ? 1 : -1, beat = tw * (2.1 + rnd(w.n) * 1.1) + rnd(w.n + 0.5) * 3;
    const cheer = t < still && floor(beat) % 3 < 2 && rnd(w.n + 0.9) < 0.8, hop = t < still ? abs(sin(beat * PI)) * (cheer ? 20 : 7) * noisy : 0;
    put("fan", { k: w.k, c: w.c, m: t > ts + 0.12 ? 2 : cheer ? 1 : 0 }, w.x + side * z * 12, y - hop + z * (w.i ? 24 : 6), { s: w.s, r: side * (z * 25 + over) + (t < still ? sin(beat * PI) * 3 : 0) + (t > ts + 1 ? sin(t * 1.7 + w.n) * 0.7 : 0) }); }
  put("parapet");
  for (const [gx, a, b] of [[-GATE, 0.2, 0.8], [GATE, 6.02, 6.2]]) { const y = foot(gx), up = (t < 3.9 ? gx < 0 : t < 8 ? gx > 0 : false) ? kf(t, [[a, 0], [b, 470]]) : 0, rat = on(t, a, b) ? sin(t * 50) * 3 : 0; window_([[gx - 192, y - 325], [gx - 120, y - 458], [gx, y - 503], [gx + 120, y - 458], [gx + 192, y - 325], [gx + 192, y + 10], [gx - 192, y + 10]], () => put("portcullis", {}, gx + rat, y - up)); }

  // --- the emperor
  const inBox = t < LEAP + 0.1; if (cx > -400 && cx < 2500 || t > 20.8) { put("boxBack", {}, BOX, wall(BOX)); if (inBox) emperor(); put("boxFront", {}, BOX, wall(BOX)); }
  function emperor() {
    const e = { x: BOX, y: wall(BOX) - 34, flip: -1, d: 0.08, low: 0, wing: 0, f: "vain", open: 1, arm: -34, hr: 0, r: 0, held: true, quiver: 0.6, step: 0 };
    if (t < 6.0) { // bored look down at the small one, then the sign to the other gate
      e.flip = t < 4.95 ? -1 : 1; e.d = kf(t, [[4.0, 0.02], [4.4, 0.24], [4.8, 0.24], [5.05, 0]]); e.hr = kf(t, [[4.0, -6], [4.4, 14], [4.8, 14], [5.05, -10]]); e.arm = kf(t, [[4.1, -34], [4.9, -30], [5.3, -64], [5.42, -66], [5.66, 14, "i"], [5.8, 2], [6, 6]]) + (t < 4.9 ? sin(t * 7) * 8 : 0); e.y -= sin(cl((t - 4.85) / 0.25) * PI) * 26;
    } else if (t < 15.9) { // he cannot believe it
      const p = floor(tw * 8); e.f = "angry"; e.quiver = 2.4; e.flip = t < 15.15 ? -1 : 1; e.d = kf(t, [[14.4, 0.05], [14.6, 0.3, "o"], [15.0, 0.2], [15.15, 0]]); e.hr = t < 15.1 ? 8 + sin(t * 40) * 3 : -8; e.arm = kf(t, [[14.4, -20], [15.1, -40], [15.3, -62], [15.45, 16, "i"], [15.58, -50], [15.72, 18, "i"], [15.9, 0]]); e.y -= abs(sin((t - 14.55) * 9)) * (t > 14.55 && t < 15.2 ? 24 : 4); void p;
    } else if (t < YAWN) { // everybody is asleep but him
      const m = cl((t - FURY) / 0.2) * (1 - cl((t - YAWN + 0.12) / 0.12)); e.f = t < 24.32 ? "angry" : "vain"; e.quiver = 2.6; e.flip = on(t, 23.8, 24.1) ? 1 : -1; e.y -= abs(sin(t * 12)) * 26 * m; e.arm = -24 + sin(t * 24) * 32 * m; e.hr = 4 + sin(t * 30) * 5 * m;
    } else { const g = kf(t, [[YAWN, 0], [24.75, 1], [25.14, 1], [25.36, 0]]); e.f = on(t, 24.52, 25.24) ? "yawn" : t < 24.62 ? "vain" : "vain"; e.hr = -34 * g + kf(t, [[25.2, 0], [25.45, 14]]); e.d = kf(t, [[25.2, 0.05], [25.45, 0.3]]); e.open = kf(t, [[24.7, 1], [25.45, 0.12]]); e.arm = kf(t, [[YAWN, -24], [24.8, 26], [25.45, 34]]); e.quiver = 0.4;
      const hop = cl((t - LEAP) / 0.7); // off the balcony, one long glide to the bull, one hop to the top
      if (t >= LEAP) { const A = [BOX, e.y], B = [P + 850, -425], C = [P + 345, -462], h2 = cl((t - LEAP - 0.78) / 0.5), done = t - LEAP - 1.28; e.x = h2 > 0 ? lerp(B[0], C[0], h2) : lerp(A[0], B[0], hop); e.y = h2 > 0 ? lerp(B[1], C[1], h2) - sin(h2 * PI) * 90 : lerp(A[1], B[1], hop * hop) - sin(hop * PI) * 90; e.wing = done > 0 || hop === 1 && h2 === 0 ? 0 : Q(0.75 + 0.25 * cos(t * 26), 2) || 0.5; e.f = done > 0.25 ? "sleep" : "vain"; e.open = kf(t, [[LEAP, 0.12], [LEAP + 0.3, 0]]); e.held = t < CREST - 1.25; e.low = kf(done, [[0.1, 0], [0.5, 1]]); e.d = kf(done, [[-0.4, 0.2], [0.1, 0.1], [0.75, 1]]); e.hr = kf(done, [[-0.2, 6], [0.2, -4], [0.75, 6]]); e.r = done < 0 ? -9 * sin(max(hop < 1 ? hop : h2, 0) * PI) : 0; e.arm = 34; e.train = kf(done, [[0, 0], [0.6, 1]]); e.gy = 0; e.squash = done > 0 ? sin(cl(done / 0.35) * PI) * 0.08 : 0; } }
    drawEmperor(e);
  }
  function drawEmperor(e) {
    const d = Q(cl(e.d), 8), low = Q(cl(e.low), 4), by = -150 + low * 62, [n2] = neckEnd(d, low), snore = e.low >= 1 ? sin(t * 2.4) : 0;
    ground = e.gy ?? null; group(T(e.x, e.y, e.r, e.flip * 0.94, 0.94 * (1 - (e.squash ?? 0)) * (1 + snore * 0.014)), () => {
      for (let i = 0; i < 11; i++) { const j = [0, 10, 1, 9, 2, 8, 3, 7, 4, 6, 5][i], u = (j - 5) / 5, wide = u * 88, shut = -92 - (e.train ?? 0) * 14 + u * 15, a = lerp(shut, wide, e.open) + sin(t * 31 + j * 1.7) * 1.1 * e.quiver * e.open + sin(t * 2 + j) * 1.1, near = 1 - 0.06 * abs(u); put("plume", { k: j % 3 }, -62 + (1 - e.open) * -14, by + 24, { r: a, s: near * lerp(0.98, 1, e.open) * (1 + (j % 2) * 0.03) }); }
      put("peacock", { d, low, ...(e.wing && { wing: e.wing }) }); put("peaHead", { f: e.f }, n2[0], n2[1] - 6, { s: 1.3, r: e.hr + d * 14 });
      if (!e.wing && e.low < 0.9 || !e.wing && e.held) group(T(6, by - 26, e.arm), () => { if (e.held) put("plume", { k: 0 }, 178, 16, { r: 74, s: 0.62 }); put("arm"); }); else if (e.held) put("plume", { k: 0 }, 70, by + 40, { r: 96, s: 0.55 });
    }); ground = null; }

  // --- on the sand
  put("shadows", {}, 0, 0);
  const puffs = []; const dust = (t0, x, y, { s = 1, vx = 0, life = 0.9, k = 0, up = 40 } = {}) => { const q = (t - t0) / life; if (q > 0 && q < 1) puffs.push([k, x + vx * (1 - (1 - q) ** 2), y - up * q, s * (0.35 + 0.85 * (1 - (1 - q) ** 2)), kf(q, [[0, 0.95], [0.35, 0.9], [1, 0]])]); };

  const late = t > LEAP + 0.98;
  // the bear and the bull come in behind, everyone from the right
  if (t > 15.9) {
    if (t > 18.0) { const x = kf(t, [[18.0, P + 1560], [19.3, P + 190, "l"]]), q = kf(t, [[19.95, 0], [20.3, 1, "i"]]), yaw = on(t, 19.4, 20.3), nod = q >= 1; beast("bear", "a", "rear", lerp(x, P + 76, q), lerp(-140, -190, q), { flip: -1, s: 1.06, pa: (P + 1560 - x) / 290, b: "lie", q, breath: nod ? 1 : 0, gy: -60, head: { draw: face("bearHead", { f: nod ? "sleep" : yaw ? "yawn" : "roar" }, nod ? 12 + sin(t * 2.6) : yaw ? kf(t, [[19.4, -6], [19.7, -30], [20.0, -20]]) : -10 + sin(t * 16) * 5, nod ? -10 : 0, nod ? 6 : 0) } });
      for (let i = 0; i < 6; i++) dust(18.1 + i * 0.22, P + 1400 - i * 230, -90, { s: 0.55, k: i % 3 }); for (let i = 0; i < 6; i++) dust(20.24, P + 40 + (i - 2.5) * 150, -60, { s: 0.9, vx: (i - 2.5) * 70, k: i % 3, life: 1.1 }); }
    if (late) emperor();
    { const x = kf(t, [[16.0, P + 1900], [16.55, P + 1170, "l"], [16.9, P + 980, "o"]]), lie = kf(t, [[17.65, 0], [18.15, 1]]), sk = kf(t, [[16.5, 0], [16.6, 1], [17.0, 1], [17.2, 0]]), run = t < 16.55, sn = on(t, 17.1, 17.6), zz = t > 18.0; beast("bull", "a", run ? "run" : "stand", lerp(x, P + 856, lie), -128, { flip: -1, pa: (P + 1900 - x) / 620, b: sk ? "skid" : "lie", q: run ? 0 : sk || lie, breath: zz ? 1 : 0, gy: -60, head: { draw: face("bullHead", { f: zz ? "sleep" : t < 16.8 ? "roar" : sn ? "wide" : "half" }, zz ? 8 + sin(t * 2.6 + 1) : run ? 12 + sin(t * 24) * 4 : sn ? 16 + abs(sin(t * 11)) * 7 : 4, 0, -104 * lie) } });
      for (let i = 0; i < 6; i++) dust(16.02 + i * 0.09, P + 2000 - i * 150, -70, { s: 0.7, vx: 60, k: i % 3 }); for (let i = 0; i < 8; i++) dust(16.55 + i * 0.045, P + 880 - i * 26, -80 + (i % 3) * 20, { s: 0.95, vx: -90 - i * 14, k: i % 3, life: 0.95 }); }
  }

  for (const [k, x, y, s, a] of puffs) put("puff", { k }, x, y, { s, a }); puffs.length = 0;
  // the lions
  const cat = (c, x, y, o) => beast("lion", c, o.a, x, y, o);
  if (on(t, 6.05, 8.0)) { const door = GATE, y0 = foot(door), run = (d) => door - kf(t, [[6.12 + d, 0], [6.62 + d, 430, "i"], [8.2 + d, 2690, "l"]]);
    const go = (c, d, lane, ph) => { const x = run(d), out = cl((door - x) / 620), s = lerp(0.8, 1, sm(out)); if (t < 6.1 + d) return; const w = () => cat(c, x, lerp(y0 + 6, lane, sm(out)), { a: "run", flip: -1, s, pa: (door - x) / 640 + ph, head: { draw: face("lionHead", { f: "roar", c }, -4 + sin(t * 20 + ph * 6) * 6) } }); x > door - 620 ? window_([[door - 3000, -2000], [door + 180, -2000], [door + 180, 900], [door - 3000, 900]], w) : w(); };
    go("b", 0.42, -46, 0.4); go("a", 0, 36, 0);
    for (let i = 0; i < 26; i++) { const tt = 6.3 + i * 0.07; if (tt < t) dust(tt, door + 40 - kf(tt, [[6.12, 0], [6.62, 430, "i"], [8.2, 2690, "l"]]), (i % 2 ? 40 : -30), { s: 0.62, vx: 90, k: i % 3, life: 0.8 }); } }
  if (t > 9.4 && (t < 14.4 || t > 15.9)) {
    const sniff = kf(t, [[10.95, 0], [11.15, 1], [11.75, 1], [12.0, 0]]), look = kf(t, [[11.95, 0], [12.15, 1], [13.05, 1], [13.25, 0]]), lie = kf(t, [[13.15, 0], [13.75, 1]]), zz = t > 13.6, sag = kf(t, [[13.55, 0], [13.95, 1]]), blink = on(t, 12.55, 12.67);
    const head = (c, d) => { const f = zz ? "sleep" : t < 10.55 ? "roar" : blink ? "sleep" : look > 0.5 ? "wide" : t < 10.95 ? "wide" : "calm", r = zz || lie ? lerp(-2, 15, sag) + sin(t * 2.6 + d) : sniff * (13 + abs(sin(t * 12 + d)) * 9) - look * (8 + kf(t, [[12.7 + d * 0.1, 0], [12.85 + d * 0.1, 9], [13.0 + d * 0.1, 0]])) + (t < 10.4 ? sin(t * 20) * 6 : 0); return { draw: face("lionHead", { f, c }, r, sniff * 14, sniff * 74 - look * 14 + sag * 22) }; };
    const st = (d) => { const run = t < 10.0 + d, sk = kf(t, [[10.0 + d, 0], [10.1 + d, 1], [10.65 + d, 1], [10.9 + d, 0]]); return { a: run ? "run" : "stand", b: sk ? "skid" : "lie", q: run ? 0 : sk || lie, breath: zz ? 1 : 0.4 }; };
    // the second one cannot stop in time, slides by behind and turns round in its own dust
    { const x = kf(t, [[9.62, P + 1650], [10.14, P + 700, "l"], [10.62, P - 520, "l"], [10.8, P - 600, "o"], [11.1, P - 575]]), turned = t > 10.72; cat("b", lerp(x, P - 505, lie), kf(t, [[10.6, -70], [10.9, 0]]), { flip: turned ? 1 : -1, ...st(0.14), pa: (P + 1650 - x) / 640 + 0.4, head: head("b", 1.2) }); }
    { const x = kf(t, [[9.48, P + 1650], [9.98, P + 860, "l"], [10.45, P + 590, "o"], [10.9, P + 575]]); cat("a", lerp(x, P + 520, lie), 8, { flip: -1, ...st(0), pa: (P + 1650 - x) / 640, head: head("a", 0) }); }
    for (let i = 0; i < 9; i++) dust(9.55 + i * 0.06, P + 1700 - i * 110, (i % 2 ? 30 : -40), { s: 0.7, vx: 70, k: i % 3 }); for (let i = 0; i < 9; i++) dust(10.02 + i * 0.05, P + 700 - i * 34, 26 - (i % 3) * 20, { s: 0.95, vx: -130, k: i % 3, life: 1.05 }); for (let i = 0; i < 12; i++) dust(10.16 + i * 0.05, P + 560 - i * 112, -10 + (i % 3) * 14, { s: 1.05, vx: -90, k: (i + 1) % 3, life: 1.0 }); for (let i = 0; i < 9; i++) dust(10.46 + (i % 3) * 0.03, P - 380 - (i % 3) * 230, -60 - Math.floor(i / 3) * 175, { s: 1.25, vx: -60, k: i % 3, life: 0.85, up: 50 }); for (let i = 0; i < 4; i++) dust(13.62, P + (i < 2 ? -1 : 1) * (380 + (i % 2) * 260), 14, { s: 0.6, vx: (i < 2 ? -1 : 1) * 60, k: i % 3 }); }

  if (!inBox && !late) { ground = null; emperor(); }
  // the capybara
  if (t < 3.9 || on(t, 8.0, 14.4) || t > 15.9) {
    const early = t < 3.9, x0 = -GATE + max(0, t - 0.75) * 272, x = early ? x0 : t < 14.4 ? kf(t, [[8.0, P - 330], [8.85, P - 108, "l"], [8.95, P - 96], [9.35, P]]) : P, out = early ? sm(cl((x0 + GATE) / 480)) : 1, dist = early ? x0 : (t < 8.95 ? x : P - 96), sit = kf(t, [[SAT, 0], [9.32, 1]]), steps = early || t < 8.86, ph = dist / 150, bob = steps ? abs(sin(ph * 2 * PI)) : 0;
    const rumble = on(t, 9.25, 10.4) ? sin(t * 75) * 3.2 * cl((t - 9.25) * 2) : 0, tick = on(t, 11.1, 11.8) ? sin(t * 24) * 4 : 0, thump = on(t, 20.2, 20.9) ? -20 * abs(sin((t - 20.2) * 9)) * (1 - (t - 20.2) / 0.7) : 0, land = on(t, CREST, CREST + 0.5) ? sin((t - CREST) * 25) * 7 * (1 - (t - CREST) / 0.5) : 0, blink = [2.2, 8.5, 10.62, 13.02, 14.05, 17.45, 19.0, 21.3, 27.55].some((b) => on(t, b, b + 0.13)), content = t > CREST + 0.55;
    if (early) dim = kf(t, [[0.7, 0], [0.98, 1]]); if (!early || t > 0.7) beast("capy", null, steps ? "walk" : "stand", x, early ? lerp(foot(-GATE) + 6, 0, out) : 14, { s: 0.8 * lerp(0.86, 1, out), pa: ph, b: "sit", q: early || steps ? 0 : sit, breath: early ? 0 : 1, head: { draw: capyFace({ r: early ? sin(ph * 2 * PI) * 2.5 : lerp(0, -4, sit) + (content ? 3 : 0), lid: content ? 2 : blink ? 0 : 1, lift: -bob * 9 + rumble + thump - (on(t, 9.3, 9.5) ? sin((t - 9.3) / 0.2 * PI) * 22 : 0), hr: (steps ? sin(ph * 2 * PI - 1) * 5 : 0) + tick + land, plume: t >= CREST, pr: land * 1.5 }) } });
    dim = 1; if (!early) for (let i = 0; i < 3; i++) dust(9.24, P + (i - 1) * 90, 20, { s: 0.4, vx: (i - 1) * 60, k: i, life: 0.7 }); if (early) for (let i = 0; i < 12; i++) dust(1.1 + i * 0.25, -GATE + (0.35 + i * 0.25) * 272 - 40, lerp(foot(-GATE), 0, sm(cl((0.35 + i * 0.25) * 272 / 480))) + 8, { s: 0.24, k: i % 3, life: 0.7, up: 24 }); }
  // the feather he let go of finds the one helmet without a crest
  if (on(t, CREST - 1.25, CREST)) { const q = (t - CREST + 1.25) / 1.25, sw = sin(q * PI * 3) * (1 - q) * 130, X = lerp(P + 250, P + 63, sm(q)) + sw, Y = lerp(-560, -392, q ** 0.9) - sin(q * PI) * 30; ground = 0; put("plume", { k: 0 }, X, Y + 6 + 0, { s: 0.4, r: kf(q, [[0, 80], [0.3, 40], [0.6, -40], [0.85, 12], [1, -6]]) }); ground = null; }
  for (const [k, x, y, s, a] of puffs) put("puff", { k }, x, y, { s, a });
  if (t > 27.2) put("title", {}, P + 165, 112, { s: 0.98, a: kf(t, [[27.3, 0], [27.9, 1]]) });
  // people near us, dark against the light
  if (cs < 0.86 && (on(t, 1.6, 3.9) || t > 20.8 && t < 24)) { stack = [1, 0, 0, 1, 0, 0]; const late = t > 20, drop = (cs - 0.6) * 1500; for (let i = 0; i < 9; i++) { const wx = (late ? -1500 : -2100) + i * 430 + rnd(i) * 60, X = 960 + (wx - cx * 1.25 + (late ? 0 : 200)) * 0.75, ts = WAVE + 0.1 + max(0, X) / 1500, z = late ? sm(cl((t - ts) / 0.5)) : 0, b = tw * 2.4 + rnd(i) * 3; if (X < -300 || X > 2200) continue; put("back", { k: i % 3 }, X, 1130 + drop - (z || late && t > ts - 0.4 ? 0 : abs(sin(b * PI)) * 20) + z * 34, { s: 0.86, r: (i % 2 ? 1 : -1) * z * 13 }); } }
  return list;
}
export const key = (d) => d.name + JSON.stringify(d.p);
