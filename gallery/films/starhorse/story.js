import { ellipse, keys, rect } from "./engine/index.js";
import { LAND, airborne, bodyBend, depth, gallop, joints, lock, mixPose, stand, starFoal, strand, walk } from "./horse.js";
// One shot from left to right. She stays near the middle of the picture and the sky goes by; every hoof that strikes leaves a star behind.
const { sin, cos, exp, floor, abs, max, min, PI } = Math, within = (v, a = 0, b = 1) => min(b, max(a, v)), mix = (a, b, q) => a + (b - a) * q, soft = (q) => { q = within(q); return q * q * (3 - 2 * q); };
const chance = (n) => { const x = sin(n * 127.1) * 43758.5453; return x - floor(x); };
const GROUND = 850, JUMP = 8.0, DOWN = 10.4, HALT = 12.9, TAP = 17.2, HEART = 18.0, BORN = 19.6, BOLT = 22.3, AFTER = 22.75;

// Her strides: how many she has made by each second. Between two keys her pace goes evenly from one speed to the other.
const PACE = [[0, 0.42], [1.6, 0.6], [3.4, 1.5], [JUMP, 1.5], [JUMP, 0], [DOWN, 0], [DOWN, 1.35], [11.6, 1.1], [12.5, 0.6], [HALT, 0], [AFTER, 0], [AFTER + 0.7, 1.6], [26, 1.6]];
const pace = (t) => keys(t, PACE.map(([at, v]) => [at, v, "linear"]));
const STRIDES = PACE.reduce((list, [at, v], i) => { if (!i) return [[at, 0.86]]; const [from, u] = PACE[i - 1], sum = u + v; return [...list, [at, list.at(-1)[1] + ((at - from) * sum) / 2, sum ? (q) => (2 * u * q + (v - u) * q * q) / sum : "linear"]]; }, []);
const strides = (t) => keys(t, STRIDES), passed = (t) => 520 * (strides(min(t, 14)) - 0.86) + 700 * within(t - JUMP, 0, DOWN - JUMP);
/** Every time a hoof comes down: when, and which. */
const HITS = Object.entries(LAND).flatMap(([leg, at]) => Array.from({ length: 16 }, (_, n) => n + at).filter((s) => s > 0.87 && s < strides(12.3)).map((s) => { let a = 0, b = 12.3; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (strides(m) < s) a = m; else b = m; } return { t: b, leg }; })).filter((q) => q.t < JUMP - 0.05 || q.t > DOWN + 0.02).concat({ t: DOWN, leg: "fn", land: true }).sort((a, b) => a.t - b.t);

const stroll = (t) => keys(t, [[19.7, 0], [21.2, 1]]), pan = (t) => keys(t, [[HALT + 0.2, 0], [14.6, 280]]);
const mareX = (t) => keys(t, [[0, 960], [3.4, 960], [6, 860], [JUMP, 820], [DOWN, 940], [HALT, 900]]) - pan(t) + stroll(t) * 262 + 570 * max(0, t - AFTER) ** 2;
const float = (t, v) => { const p = ((strides(t) % 1) + 1) % 1; return p > 0.72 && v > 0.3 ? -sin(((p - 0.72) / 0.28) * PI) * 34 : 0; };
/** Her pose, and how high she is over the ground. */
function mare(t) {
  let p = gallop(strides(t)), y = 0;
  if (t >= JUMP - 0.12 && t < DOWN + 0.2) {
    const q = within((t - JUMP) / (DOWN - JUMP)), e = soft(q), late = soft(q * 2 - 1), to = (a, b, k) => a.map((v, i) => mix(v, b[i], k)); y = -1080 * q * (1 - q);
    p = mixPose(gallop(strides(JUMP)), { ...airborne, pitch: mix(-15, 14, q), wave: t * 0.9, neck: mix(48, 60, q), fn: to([66, -70, -100], [40, 38, 46], e), ff: to([74, -30, -60], [46, 44, 50], e), hn: to(airborne.hn, [30, -60, -70, -90], late), hf: to(airborne.hf, [44, -58, -52, -80], late) }, soft((t - JUMP + 0.12) / 0.4)); p = mixPose(p, gallop(strides(t)), soft((t - DOWN + 0.06) / 0.24));
  }
  const still = soft((t - 12.15) / 0.75) * (1 - soft((t - AFTER + 0.35) / 0.55));
  if (still > 0) {
    const breath = sin((t - HALT) * 4.4) * keys(t, [[HALT, 1], [15, 0.35], [18, 0.2]]), up = keys(t, [[13.5, 0], [14.1, 1], [16.2, 1], [16.8, 0.2], [19.4, 0.25], [20.9, 0], [22.1, 0], [22.6, 0.9]]), touch = keys(t, [[20.7, 0], [21.3, 1], [21.75, 1], [21.95, 1.18], [22.15, 1], [22.6, 0]]);
    const step = keys(t, [[16.5, 0], [17, 1]]), lift = keys(t, [[16.55, 0], [16.95, 1], [17.08, 1], [TAP, 0, "in"]]), f = stand.fn, on = stroll(t);
    let r = { ...stand, wave: t * 0.45, tail: 0.12 + keys(t, [[HALT - 0.5, 0.7], [13.8, 0]]), neck: mix(44 - up * 16 + breath * 1.6, 77, touch), head: mix(62 - up * 24 + breath, 44, touch) + step * 6, ear: up * -6, pitch: breath * 0.5, fn: [f[0] + lift * 62 + step * (1 - lift) * 12, f[1] - lift * 78 + step * (1 - lift) * 12, f[2] - lift * 110 + step * 10] };
    if (on > 0 && on < 1) r = mixPose(r, { ...walk(on * 1.6), wave: r.wave, neck: r.neck + 6 }, soft(min(on, 1 - on) * 6));
    p = mixPose(p, r, still);
  }
  return { p, y: GROUND + y - depth("mare", p) + float(t, pace(t)) };
}
const foalStand = { ...stand, neck: 46, head: 40, hf: [40, -30, 10, 30], hn: [12, -46, -14, 20], ff: [16, 14, 36], fn: [-12, -12, 14] }, FX = 1300, FS = 0.84, FY = GROUND - depth("foal", foalStand) * FS;
const chart = starFoal(foalStand), node = ([x, y]) => [FX + x * FS, FY + y * FS], STARS = Object.values(chart.pts), heart = node(chart.heart);
/** The foal finds its feet, shakes, is touched, and goes. */
function foal(t) {
  const w = sin(t * 15) * keys(t, [[BORN, 0], [19.9, 1], [20.3, 0.2], [20.4, 0]]), shake = t > 20.4 && t < 21 ? sin((t - 20.4) * 48) * (1 - (t - 20.4) / 0.6) : 0, kiss = keys(t, [[21.9, 0], [22.05, -1], [22.3, 0]]), dip = keys(t, [[19.6, 0], [19.9, 1], [20.3, 0]]), a = max(0, t - BOLT);
  let p = { ...foalStand, hf: [40 + w * 9 + dip * 14, -30 - dip * 24, 10 + w * 8, 30], hn: [12 - w * 9 + dip * 12, -46 - dip * 16, -14, 20], ff: [16 + w * 12, 14 - w * 14, 36], fn: [-12 - w * 14, -12 + w * 18, 14], pitch: shake * 5 + w * 2.5, neck: 46 + shake * 16 - kiss * 10 + dip * 12, head: 40 - shake * 26 - kiss * 26, wave: t * 1.2 + shake, tail: 0.15 + abs(shake) * 0.7, ear: -4 }, hop = 0;
  if (a > 0) { const s = 0.62 + a * 1.9, g = gallop(s), q = s % 1; p = mixPose(p, { ...g, neck: g.neck - 12 }, soft(a / 0.3)); hop = q > 0.72 ? -sin(((q - 0.72) / 0.28) * PI) * 34 : 0; }
  return { p, x: FX - kiss * 16 + 1035 * a * a + 60 * a, y: GROUND - depth("foal", p) * FS + hop };
}

export function camera(now) {
  const zoom = keys(now, [[0, 3.3], [1.5, 3.1], [3.6, 1], [6, 0.95], [JUMP, 0.88], [DOWN, 0.9], [HALT, 1.08], [14.6, 1], [16.6, 1.24], [18.6, 1.36], [22, 1.42], [23.2, 0.95]]);
  const x = keys(now, [[0, 1010], [1.2, 1060], [3.6, 960], [14.6, 960], [17, 985], [18.6, 1000], [22, 1090], [23.2, 960]]), y = keys(now, [[0, 850], [1.5, 830], [3.6, 640], [JUMP, 620], [HALT, 690], [18.6, 705], [22, 715], [23.2, 640]]), on = keys(now, [[0, 830], [1.5, 790], [3.6, 620], [HALT, 660], [18.6, 590], [22, 590], [23.2, 620]]);
  return { x, y: y - (on - 540) / zoom, zoom };
}

export function story({ t, put, group, dark }) {
  const gone = passed(t) + pan(t), cx = mareX(t), her = mare(t), lights = [], glow = (x, y, r, a) => { if (a > 0.01) lights.push([x, y, r, within(a) * keys(t, [[24.4, 1], [25.4, 0]])]); };
  const star = (k, x, y, scale, turn, opacity = 1) => put("star", { x, y, scale, rotation: turn, opacity, light: true }, { k }), burst = (x, y, age, scale) => { if (age < 0.34) put("burst", { x, y, scale, opacity: 1 - within((age - 0.2) / 0.14), light: true }, { g: age < 0.09 ? 0.15 : age < 0.18 ? 0.5 : 1 }); };

  group({ parallax: 0 }, () => { put("sky", { x: -20 - gone * 0.035 - t * 3, y: -40 }); put("dust", { x: -30 - gone * 0.05 - t * 4, opacity: keys(t, [[3, 0.35], [14, 0.4], [17, 0.75], [24, 0.9]]) }); });
  for (const [at, y, scale, k] of [[1500, 250, 0.62, 0], [2900, 380, 0.9, 1], [3700, 190, 0.45, 2], [6700, 300, 0.7, 2]]) { const x = at - gone * 0.42; if (x > -300 && x < 2300) put("orb", { x, y, scale }, { k }); }

  // the sleeping world she leaps, and its cities
  const wx = 890 + passed(9.2) - gone, wy = keys(t, [[5, 800], [JUMP, 770], [DOWN, 770], [HALT, 860]]);
  if (wx > -1500 && wx < 3500) {
    put("world", { x: wx, y: wy }); const on = keys(t, [[8.15, 0], [8.7, 1]]), edge = cx + 60 + max(0, t - 9.8) * 1500;
    for (const [far, a] of [[0, 1], [90, 0.5]]) put("cities", { x: wx, y: wy, opacity: on * a, light: true, clip: rect(-3000, -2000, 3000 + edge + far, 5000) });
    if (t > 8.15) { glow(min(cx, wx + 700), wy + 160, 900, 0.75 * keys(t, [[8.1, 0], [8.9, 1]])); glow(wx - 200, wy + 200, 1000, 0.6 * keys(t, [[8.6, 0], [9.6, 1]])); }
  }

  // what her hooves strike stays behind her and rises
  HITS.forEach((q, i) => {
    const age = t - q.t; if (age < 0 || t > 14.2) return;
    const x = mareX(q.t) + (q.land ? 120 : joints("mare", mare(q.t).p).legs[q.leg].at(-1)[0]) - (gone - passed(q.t) - pan(q.t)), low = GROUND + (q.leg === "hf" || q.leg === "ff" ? -16 : 4), y = low - (1 - exp(-age * 0.7)) * (150 + chance(i) * 430), left = 1 - within((t - 13) / 1.2); if (x < -400) return;
    burst(x, low, age, q.t < 3 ? 0.62 : 0.5); if (age < 0.8) put("ring", { x, y: low + 6, scale: 0.2 + age * 0.75, opacity: 0.8 * (1 - age / 0.8) });
    star(i % 3, x, y, (0.6 + chance(i + 9) * 0.5) * min(1, age * 5), age * 0.38, left); glow(x, y, 330, 0.55 * min(1, age * 8) * left); glow(x, low, 760, 0.34 * within(age / 0.13) * exp(-age * 1.5));
  });

  // when she has stopped, they come on without her, and some of them settle as a foal
  if (t > 13.3) for (let i = 0; i < 46; i++) { const q = (t - 13.5 - chance(i + 40) * 2.2) / (2.3 + chance(i + 70)); if (q > 0 && q < 1) { const x = mix(-120, 2300, q), y = 60 + chance(i + 5) * 420 - sin(q * 3) * 70; star(i % 3, x, y, 0.3 + chance(i + 3) * 0.45, t * 0.52); glow(x, y, 260, 0.4); } }
  if (t > 13.7) STARS.forEach((at, i) => { const q = within((t - 13.75 - i * 0.06) / 1.9), e = 1 - (1 - q) ** 2.6, [x1, y1] = node(at); if (q <= 0) return; const x = mix(-140, x1, e), y = mix(170 + chance(i + 11) * 380, y1, e * e) - sin(e * PI) * (120 + 90 * chance(i)); star(0, x, y, 0.27 * (1 + 0.12 * sin(t * 5 + i)), t * 0.24 + i * 0.7, 1 - keys(t, [[BORN + 0.2, 0], [BORN + 0.9, 1]])); glow(x, y, 240, 0.42); });
  if (t > 15.6 && t < BORN + 0.7) {
    const hint = keys(t, [[15.7, 0], [16.6, 0.75]]), left = 1 - keys(t, [[BORN, 0], [BORN + 0.6, 1]]), at = (n) => node(n === "heart" ? chart.heart : chart.pts[n]);
    chart.lines.forEach(([from, to], n) => { const A = at(from), B = at(to), run = within(((t - HEART) / 1.1 - (from === "heart" ? 0 : 0.2 + 0.028 * n)) / 0.3), some = (q) => [A, [mix(A[0], B[0], q / 2) + 1, mix(A[1], B[1], q / 2) - 2], [mix(A[0], B[0], q), mix(A[1], B[1], q)]]; if (from !== "heart") put("thread", { along: some(1), repeat: true, opacity: hint * left * (1 - run) }, { thin: 1 }); if (run > 0.04) put("thread", { along: some(run), repeat: true, opacity: left }); });
    if (t < HEART) put("gap", { x: heart[0], y: heart[1], scale: 1 + 0.1 * sin(t * 5), opacity: min(1, hint * 1.5) });
  }

  // the foal fills with paint from the heart outwards
  const it = foal(t), born = keys(t, [[18.9, 0], [20, 520, "in"]]);
  if (born > 2 && it.x < 2500) { group(born < 515 ? { clip: ellipse(heart[0], heart[1], born, born) } : {}, () => horse("foal", it.p, it.x, it.y, FS, false)); glow(it.x, it.y - 20, 760, (0.95 * born) / 300); }
  const shut = (t > 21.2 && t < 22.1) || (t > 16.1 && t < 16.25);
  if (cx < 2500) { horse("mare", her.p, cx, her.y, 1, shut); glow(cx + 40, her.y, 620, keys(t, [[0.3, 0.12], [3.4, 0.5], [12.6, 0.42], [13.4, 0.2], [18.6, 0.3], [20, 0.55]])); }

  // she taps, and the last star goes up into the gap
  if (t > TAP) {
    const a = t - TAP, x0 = mareX(TAP) + joints("mare", mare(TAP).p).legs.fn.at(-1)[0], e = soft((a - 0.12) / (HEART - TAP - 0.12)), x = mix(x0, heart[0], e), y = mix(GROUND, heart[1], e) - sin(e * PI) * 170;
    if (a < 0.9) { put("ring", { x: x0, y: GROUND + 6, scale: 0.15 + a * 0.6, opacity: 1 - a / 0.9 }); glow(x0, GROUND, 560, 0.8 * exp(-a * 2.4)); }
    if (t < BORN + 0.3) { star(0, x, y, 0.75 + 0.35 * exp(-((t - HEART) ** 2) * 18), t * 1.05, 1 - keys(t, [[19.2, 0], [BORN + 0.3, 1]])); glow(x, y, 480 + 300 * within((t - HEART) * 2), 0.8); }
  }
  // the foal shakes off its last sparks
  if (t > 20.35 && t < 21.4) STARS.forEach((at, i) => { const q = (t - 20.35) / 1.05, [x, y] = node(at), a = chance(i) * 2 * PI; star(i % 3, x + cos(a) * q * 260, y + sin(a) * q * 150 + q * q * 120, 0.34 * (1 - q), t * 1.6); });
  // they run out of the picture, and the dark closes behind them
  if (t > BOLT && t < 25.5) for (const [i, from] of [BOLT + 0.1, AFTER + 0.1].entries()) for (let k = 0; k < 9; k++) { const at = from + k * 0.17, age = t - at, x = i ? mareX(at) - 30 : foal(at).x - 40; if (age <= 0 || x > 2060) continue; burst(x, GROUND, age, i ? 0.45 : 0.3); star(k % 3, x, GROUND - (1 - exp(-age)) * (120 + chance(k + i * 9) * 220), 0.5 * min(1, age * 5), age * 0.52, 1 - within((age - 1.1) / 0.7)); glow(x, GROUND - 60, 520, 0.85 * exp(-age * 1.9) * (1 - within((age - 0.9) / 0.8))); }

  dark({ color: "#07040b", opacity: keys(t, [[0, 1], [0.42, 0.84], [1.6, 0.76], [3.6, 0.42], [7, 0.36], [12.6, 0.45], [13.6, 0.74], [15.4, 0.58], [18.5, 0.5], [20.2, 0.26], [22.6, 0.3], [24.2, 1]]), lights });
  // the ember on her back and face goes on glowing in the dark
  const ember = keys(t, [[12.5, 0], [13.4, 1], [17.6, 1], [19.2, 0]]); if (ember > 0) group({ x: cx, y: her.y, opacity: ember }, () => { const j = joints("mare", her.p); put("body", { bend: bodyBend("mare", her.p) }, { who: "mare", rim: 1 }); mane("mare", her.p, { rim: 1 }); face(j, her.p, () => put("eye", { x: 30, y: -8 }, shut ? { who: "mare", shut: 1 } : { who: "mare", rim: 1 })); });

  function face(j, p, fill) { group({ x: j.poll[0], y: j.poll[1], rotation: (p.head * PI) / 180, scale: j.k.head }, fill); }
  function mane(who, p, more) { for (let i = 0; i < (who === "foal" ? 8 : 14); i++) put("lock", { along: lock(who, p, i) }, { who, i, ...more }); }
  /** Far legs, tail, far ear, body, near legs, mane, near ear: every part once painted, laid on the joints of the pose. */
  function horse(who, p, x, y, scale, asleep) {
    const j = joints(who, p), leg = (n, far) => put(who + (n[0] === "h" ? " hind leg" : " foreleg"), { along: { closed: false, pts: j.legs[n] } }, far ? { far: 1 } : {}), ear = (at, far) => face(j, p, () => put("ear", { x: at, y: -18, rotation: (-p.ear * PI) / 180, scale: far ? 0.9 : 1 }, far ? { who, far: 1 } : { who }));
    group({ x, y, scale }, () => { leg("hf", 1); leg("ff", 1); for (const i of [3, 2, 1, 0]) put("hair", { along: strand(who, p, i) }, { who, i }); ear(-2, 1); put("body", { bend: bodyBend(who, p) }, { who }); leg("hn"); leg("fn"); mane(who, p); ear(-12); face(j, p, () => put("eye", { x: 30, y: -8 }, asleep ? { who, shut: 1 } : { who })); });
  }
}
