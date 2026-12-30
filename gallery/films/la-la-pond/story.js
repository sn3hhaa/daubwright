// The whole film as one unbroken shot: what is where in every frame. Used by the rough and by the painted film alike.
export const W = 1920, H = 1080, FPS = 24, SECONDS = 29, FRAMES = FPS * SECONDS;
const D = Math.PI / 180, cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sm = (t) => t * t * (3 - 2 * t), lerp = (a, b, t) => a + (b - a) * t, S = Math.sin;
/** Keyframes [time, value, easing]. "l" level, "i" speeds up, "o" slows down, otherwise both. */
const kf = (t, k) => { if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t < k[i][0]) { const q = (t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]), e = k[i][2]; return lerp(k[i - 1][1], k[i][1], e === "l" ? q : e === "i" ? q * q : e === "o" ? 1 - (1 - q) ** 2 : sm(q)); } return k.at(-1)[1]; };
const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const T = (x = 0, y = 0, r = 0, sx = 1, sy = sx) => { const c = Math.cos(r * D), s = Math.sin(r * D); return [c * sx, s * sx, -s * sy, c * sy, x, y]; };
export const key = (d) => d.name + JSON.stringify(d.p);
export const walk = (list, f) => { for (const d of list) d.group ? walk(d.group, f) : f(d); };
const BEAT = 0.8, UP = 11.7, TOP = 16.2, HUSH = 19.5, DOWN = 22.4, LAND = 25.6, PEAK = 2600;
export const MARKS = { sit: 3.2, "lamp bows": 4.9, "ducks stand": 6.6, "hill rises": UP, "among the stars": TOP, "chin down": HUSH, "going down": DOWN, landed: LAND };
const moundY = (x) => 150 * (Math.abs(x) / 820) ** 2.2, moundR = (x) => Math.atan((moundY(x + 5) - moundY(x - 5)) / 10) / D;
// the music nobody can hear: how far the dance has got, slowing to a stop when the chin comes down
const tempo = (t) => kf(t, [[HUSH - 0.1, 1, "l"], [HUSH + 0.3, 0], [DOWN, 0], [DOWN + 1, 0.55], [LAND, 0.4], [LAND + 1.2, 0]]), CLOCK = [0]; for (let f = 1; f <= FRAMES; f++) CLOCK[f] = CLOCK[f - 1] + tempo(f / FPS) / FPS;
const omega = (t) => kf(t, [[13.5, 10], [TOP, 44], [18.8, 52], [HUSH, 40], [HUSH + 0.4, 0, "o"], [DOWN, 0], [DOWN + 1.2, 12], [30, 5]]), SPIN = [0]; for (let f = 1; f <= FRAMES; f++) SPIN[f] = SPIN[f - 1] + omega(f / FPS) / FPS;

export function frame(f) {
  const t = f / FPS, c = CLOCK[f], spin = SPIN[f]; let out = [];
  const R = kf(t, [[UP - 0.5, 0], [UP, -26], [TOP, PEAK], [DOWN, PEAK + 40, "l"], [LAND, -136], [LAND + 0.25, -146], [LAND + 0.7, -136]]);
  const MX = kf(t, [[DOWN, 960], [LAND, 770]]), MY = kf(t, [[UP, 716], [TOP, 800], [DOWN, 800], [LAND, 846]]) + (t > UP && t < DOWN + 1 ? S(t * 1.5) * 9 * kf(t, [[UP, 0], [UP + 1, 1], [DOWN, 1], [DOWN + 1, 0]]) : 0);
  const Z = kf(t, [[0, 1.06], [3.2, 1.0], [5, 1.02], [UP, 1.0], [TOP, 0.92], [18.4, 0.96], [HUSH + 0.6, 1.26], [DOWN, 1.3], [LAND, 0.97]]), fx = kf(t, [[18.4, 960], [HUSH, 975]]), fy = kf(t, [[18.4, 600], [HUSH + 0.4, 610], [DOWN, 610], [LAND, 600]]);
  const cam = MY - 716 + R, view = [Z, 0, 0, Z, 960 - fx * Z, 540 - fy * Z + (Z - 1) * 60]; let stack = view;
  const group = (m, fn) => { const old = stack; stack = mul(stack, m); fn(); stack = old; }, put = (name, p, x = 0, y = 0, o = {}) => { if ((o.a ?? 1) > 0.004) out.push({ name, p: p ?? {}, m: mul(stack, T(x, y, o.r ?? 0, o.sx ?? o.s ?? 1, o.sy ?? o.s ?? 1)), a: o.a ?? 1, ...(o.op && { op: o.op }), ...(o.bend && { bend: o.bend }) }); };
  const dance = kf(t, [[6.2, 0], [7.6, 1]]), beat = (c / BEAT) * Math.PI;

  // sky, always a little behind the climb
  put("sky", {}, 960 - (MX - 960) * -0.05, 1200 + cam * 0.6);
  const starY = MY - 250 - (PEAK - R) * 0.75, starX = MX + 10;
  if (starY > -1700) for (const [n, w, dir] of [[2, 0.55, 1], [1, 1, -1], [0, 1.5, 1]]) put("ring", { n }, starX, starY, { r: spin * w * dir + n * 40, a: 1, sy: 0.94, sx: 1 });
  const hush = kf(t, [[HUSH + 0.35, 0], [HUSH + 0.6, 1.15, "o"], [HUSH + 0.75, 1]]) * kf(t, [[DOWN + 0.8, 1], [DOWN + 1.1, 0]]);
  // the moon rocks with the tune, then opens an eye
  { const x = kf(t, [[UP, 1560], [TOP, 1600], [DOWN, 1600], [LAND, 1374]]), y = kf(t, [[UP, 210], [TOP, 300], [DOWN, 300], [LAND, 372]]), r = 9 * S(beat * 0.5) * dance * tempo(t) + kf(t, [[HUSH, 0], [HUSH + 0.6, -8], [DOWN, -8], [DOWN + 1, 0]]); group(T(x, y, r, kf(t, [[DOWN, 0.92], [LAND, 0.78]])), () => { put("moon"); put("mooneye", { open: hush > 0.5 }, -72, -14, { r: 8 }); }); }
  if (starY > -1500) for (let i = 0; i < 15; i++) { const a = (i * 137.5 + spin * (i % 2 ? 0.8 : 1.05)) * D, q = (i * 0.381) % 1, rx = 500 + q * 470, ry = 350 + q * 210, x = starX + Math.cos(a) * rx, y = starY + S(a) * ry, s = 0.62 + ((i * 7) % 5) * 0.13, dx = starX - x, dy = starY + 40 - y, l = Math.hypot(dx, dy), look = kf(t, [[HUSH + 0.3, 0], [HUSH + 0.7, 1], [DOWN, 1], [DOWN + 1, 0]]); const seen = 1 - cl((y - (MY - 110)) / 90); if (seen <= 0) continue;
    group(T(x + (dx / l) * 26 * look, y + (dy / l) * 26 * look, lerp(S(beat + i) * 16, (dx / l) * 9, look), s * sm(seen) * (1 + 0.07 * hush)), () => { put("star", { n: i % 3 }); if (hush > 0.03) put("staregaze", { o: i % 3 === 0 ? 1 : 0 }, (dx / l) * 9, (dy / l) * 9 + 3, { sx: 1, sy: Math.min(1.1, hush) }); }); }

  // the town
  const ty = 700 + cam * 0.92; if (ty < 1700) { const tx = 960 + (MX - 960) * 0.45; put("ridge", {}, tx, ty);
    for (const n of [0, 1, 2]) put("lights", { n }, tx + 34 * S(beat * 0.5 + n * 1.3) * dance, ty + 14 + n * 30 + 9 * Math.abs(S(beat + n)) * dance, { r: 0.7 * S(beat * 0.5 + n) * dance });
    [[-1210, 5, 0.8], [-1040, 0, 0.9], [-925, 1, 1], [-840, 5, 0.92], [-742, 3, 1.02], [-645, 2, 1], [-560, 0, 0.72], [-470, 4, 1], [-385, 1, 0.68], [360, 2, 0.75], [455, 1, 0.8], [560, 3, 0.85], [650, 0, 0.98], [745, 4, 1.1], [835, 5, 1.02], [935, 1, 1.02], [1030, 3, 1], [1120, 0, 0.8], [1230, 2, 1.1]].forEach(([x, i, s], j) => { const w = S(beat * 0.5 + x / 260) * dance; put("house", { i }, tx + x, ty + 74 + ((j * 37) % 26) - Math.abs(S(beat + j)) * 9 * dance, { s, bend: (up) => { const q = Math.max(0, up) / 300; return [1, 0, up > 0 ? -w * 68 * q / 300 : 0, 1, w * 34 * q * q, -up]; } }); }); }

  // the hill, and on it the lamp, the bench and the two of them
  const land = kf(t, [[LAND - 0.1, 0], [LAND + 0.2, 1], [LAND + 0.8, 0]]), sway = 2.2 * S(t * 1.5) * kf(t, [[UP, 0], [UP + 1, 1], [HUSH, 1], [HUSH + 0.5, 0]]);
  group(mul(T(MX, MY + 440, sway), T(0, -440, 0, 1 + land * 0.012, 1 - land * 0.03)), () => {
    put("hill");
    // lamp: bows to them, waits, and dances alone
    const inv = kf(t, [[4.9, 0], [5.5, 1], [6.2, 1], [6.7, -0.25], [7.1, 0]]), th = 30 * inv + 13 * S(beat * 0.5) * dance * (0.35 + 0.65 * tempo(t)) + kf(t, [[HUSH, 0], [HUSH + 0.7, 9], [DOWN, 9], [LAND + 0.3, 6], [LAND + 1.2, 13]]), s2 = 15 * S(beat + 0.6) * dance * tempo(t);
    const turn = (kf(t, [[8.4, 0], [9.9, 1]]) + kf(t, [[13.2, 0], [14.8, 1]]) + kf(t, [[16.6, 0], [18.2, 1]])) * 360, sx = Math.cos(turn * D), hop = Math.abs(S(beat)) * 12 * dance * tempo(t), lx = 6, ly = moundY(6) - 4 - hop;
    const P = 440, spine = (up) => { const u = cl(up, 0, P), n = 12; let x = 0, y = 0; for (let i = 0; i < n; i++) { const q = ((i + 0.5) / n) * (u / P), a = (th * q * 2.1 + s2 * S(q * Math.PI * 2)) * D; x += S(a) * (u / n); y -= Math.cos(a) * (u / n); } const q = u / P, a = (th * q * 2.1 + s2 * S(q * Math.PI * 2)); const e = up - u; return [x + S(a * D) * e, y - Math.cos(a * D) * e, a]; };
    const lampBend = (up) => { const [x, y, a] = spine(up); const e = cl((up - 470) / 50), w = lerp(Math.max(0.62, Math.abs(sx)), Math.max(0.2, Math.abs(sx)), e); return T(x, y, a, sx < 0 ? -w : w, 1); }, [ex, ey, ea] = spine(512), gx = lx + (ex + Math.cos(ea * D) * 122 * sx) * 0.96, gy = ly + (ey + S(ea * D) * 122 * sx) * 0.96, bright = kf(t, [[4.3, 0.42], [4.45, 1], [4.55, 0.5], [4.75, 1]]) + 0.05 * S(t * 9);
    put("glow", {}, gx, gy, { s: 1.15, a: bright * 0.85, op: "screen" });
    put("lamp", {}, lx, ly, { s: 0.96, bend: lampBend });
    put("glow", {}, gx, gy, { s: 0.55, a: bright * 0.7, op: "screen" });
    // bench: taps left, right, left
    { const bx = 606, by = moundY(606) - 78, on = dance * tempo(t), lift = Math.abs(S(beat)) * 14 * on, tip = 4 * S(beat) * on; group(T(bx, by - lift + 4, moundR(bx) * 0.45 + tip, 0.86), () => { for (const [x, k, far] of [[-168, 0, 1], [150, 1, 1], [-186, 1, 0], [172, 0, 0]]) { const w = Math.max(0, S(beat + k * Math.PI)) * on; put("benchleg", {}, x, -14 + (far ? -6 : 0) - w * 10, { r: -34 * w + (far ? 4 : 0), sx: 0.95, a: 1 }); } put("bench"); }); }
    // two capybaras
    const lean = kf(t, [[18.2, 0], [18.75, 0.52], [HUSH - 0.05, 1.04], [HUSH + 0.3, 1]]);
    capy("b", { from: 880, to: 214, stop: 3.0, sit: 3.25, s: 0.7, flip: -1, lean: 0, lid: kf(t, [[HUSH + 0.9, 0], [HUSH + 1.1, 2, "l"]]) });
    capy("a", { from: -860, to: -246, stop: 2.7, sit: 2.95, s: 0.8, flip: 1, lean, lid: kf(t, [[HUSH + 0.35, 0], [HUSH + 0.6, 2, "l"]]) });
    // moths, two by two, a waltz round the lantern
    if (t > 5.8) for (let i = 0; i < 3; i++) { const inn = kf(t, [[5.9 + i * 0.3, 0], [7.4 + i * 0.3, 1, "o"]]), a = c * 1.25 + i * Math.PI * 2 / 3 + 1, px = lerp(1150 * (i % 2 ? 1 : -1), (330 + 40 * i) * Math.cos(a) + 60, inn), py = lerp(-760, -500 + 95 * S(a + i * 0.4) - i * 8 - 70 * kf(t, [[UP, 0], [TOP, 1]]), inn), rest = kf(t, [[LAND - 0.6, 0], [LAND + 0.9, 1]]), tx = [482, 672, 2][i], tyy = [moundY(560) - 236, moundY(560) - 224, -418][i];
      for (const k of [0, 1]) { const b = c * 4.4 + k * Math.PI + i, x = lerp(px + Math.cos(b) * 60, tx + k * 84, rest), y = lerp(py + S(b) * 34, tyy, rest), flap = lerp(0.35 + 0.65 * Math.abs(S(c * 15 + i + k * 1.5)), t > HUSH ? 0.75 + 0.2 * S(t * 3 + k) : 1, 1 - tempo(t)); group(T(x, y, Math.cos(b) * 18 * tempo(t) + (k ? -14 : 14) * rest, 0.56), () => { put("wing", {}, 2, 0, { sx: flap, sy: 1 }); put("wing", {}, -2, 0, { sx: -flap, sy: 1 }); put("mothbody"); }); } }
  });
  function capy(k, o) {
    const x = kf(t, [[0, o.from, "l"], [o.stop - 0.5, lerp(o.from, o.to, 0.87), "l"], [o.stop, o.to, "o"]]), going = t < o.stop, dist = Math.abs(x - o.from) / o.s, ph = (dist / 200) * Math.PI * 2 + (k === "b" ? 1 : 0), amp = 23 * kf(t, [[o.stop - 0.35, 1], [o.stop, 0]]), sit = kf(t, [[o.sit, 0], [o.sit + 0.65, 1.06], [o.sit + 0.85, 1]]), breath = S(t * 2.1 + (k === "b" ? 1.4 : 0)) * 0.006, lean = o.lean;
    const hx = -120, hy = lerp(-150, -78, sit), rot = -27 * sit - 7 * lean, C = Math.cos(rot * D), Q = S(rot * D), at = (px, py) => [hx + px * C - py * Q, hy + px * Q + py * C], bob = going ? -Math.abs(S(ph)) * 5 : 0, sh = at(228, -36), nk = at(285, -105), sw = (a) => S(ph + a) * amp;
    const parts = [], keep = out, old = stack; out = parts; stack = [1, 0, 0, 1, 0, 0];
    const leg = (name, px, py, r, far) => put(name, { k, ...(far && { far: 1 }) }, px, py, { r, sx: 1, sy: Math.max(1, -py / 192) });
    leg("foreleg", sh[0] + 34, Math.min(-190, sh[1]) + 6, sw(Math.PI), 1); if (sit < 0.7) put("hindleg", { k, far: 1 }, hx + 30, hy - 2, { r: sw(0) * (1 - sit), a: 1 - cl(sit * 2 - 0.4) });
    put("body", { k }, hx, hy + bob, { r: rot, sx: 1, sy: 1 + breath });
    leg("foreleg", sh[0], Math.min(-190, sh[1]) + 2, sw(0)); if (sit < 0.98) put("hindleg", { k }, hx, hy, { r: sw(Math.PI) * (1 - sit) - 40 * sit, a: 1 - cl(sit * 1.6 - 0.4) }); if (sit > 0.2) put("haunch", { k }, hx + 4, hy + 2, { a: cl(sit * 1.8 - 0.35) });
    put(k === "a" ? "tie" : "scarf", {}, nk[0] - 4, nk[1] + 34, { r: rot * 0.5 + 6, s: 1.02 }); out = keep; stack = old;
    const top = -nk[1], off = (up) => { const q = cl(up / top, 0, 1.4); return [232 * lean * q ** 1.6, 1 + 0.22 * lean * q]; }, bend = (up) => { const [dx, st] = off(up), d2 = off(up + 8)[0] - dx; return [1, 0, -d2 / 8, st, dx, -up * st]; };
    group(mul(T(x - o.flip * 58 * (1 - cl(sit)), moundY(x) + 3, moundR(x) * 0.6), T(0, 0, 0, o.s * o.flip, o.s)), () => { out.push({ group: parts, bend, m: stack }); const [dx, st] = off(top), pitch = (going ? 2 + S(ph * 2) * 1.6 : 0) + kf(t, [[18.2, 0], [18.8, -13], [HUSH - 0.05, 3], [HUSH + 0.3, 1.5]]) * (k === "a" ? 1 : 0), blink = [6.05, 10.3, 14.6, 17.5].some((b) => { const q = t - b - (k === "b" ? 0.35 : 0); return q > 0 && q < 0.2; }) ? 2 : 0, lid = Math.max(blink, Math.round(o.lid));
      group(T(nk[0] + dx, nk[1] * st + bob - breath * 400, pitch), () => { put("head", { k }); put("eye", { k, lid }, 66, -56); }); });
  }

  // near bank, pond, ducks
  const by = 872 + cam; if (by < 1500) { const bx = 960 + (MX - 960) * 1.15; put("bank", {}, bx, by);
    const gl = kf(t, [[4.3, 0.35], [4.75, 0.85]]); for (const n of [0, 1]) put("shimmer", { n }, MX + 60 + S(t * 1.3 + n * 2) * 12, by + 92, { a: gl * (0.55 + 0.4 * S(t * 2.2 + n * Math.PI)), sx: 1.1 + 0.06 * S(t * 1.7 + n), sy: 0.8 });
    for (let i = 0; i < 5; i++) { const small = i === 0, s = small ? 0.66 : 0.9, goal = -430 + i * 208, swim = kf(t, [[0, -560], [6.4, 0, "o"]]), x = bx + goal + swim + (t < 6.4 ? 0 : 0), st = kf(t, [[6.5 + i * 0.13, 0], [6.85 + i * 0.13, 1.12, "o"], [7.05 + i * 0.13, 1]]) * kf(t, [[DOWN, 1], [DOWN + 0.5, 0]]), k = beat - (small ? 1.1 : 0), on = kf(t, [[7.3, 0], [7.6, 1]]) * st, half = Math.floor(k / Math.PI) % 2, kick = Math.max(0, S(k)) + Math.max(0, -S(k)), y = by + 168, up = st * 78 * s + Math.abs(S(k)) * 10 * on;
      const rest = kf(t, [[LAND + 0.2 + i * 0.12, 0], [LAND + 1 + i * 0.12, 1]]) * (i < 4 ? 1 : 0); put("ripple", {}, x, y + 26 * s, { s: s * (0.95 + 0.05 * S(t * 3 + i)), a: 0.8 });
      group(T(x + rest * 34, y - up - (1 - st) * 6 + S(t * 2.4 + i * 0.7) * 3, 0, s), () => { if (st > 0.02) { const a = (n) => (half === n ? -86 * kick ** 0.8 : 5) * on; put("duckleg", {}, 24, 34 - (1 - st) * 60, { r: a(1), s: 0.96, a: cl(st * 3) }); body(); put("duckleg", {}, 4, 38 - (1 - st) * 60, { r: a(0), a: cl(st * 3) }); } else body(); });
      function body() { put("duckbody", {}, 0, 0, { r: -20 * st + 4 * S(k) * on }); put("duckhead", { shut: rest > 0.6 ? 1 : 0 }, 62 + st * 4, -30 - st * 22, { r: 9 * S(k) * on + 5 * S(t * 2 + i) * (1 - st) * (1 - rest) + 40 * rest }); } }
    put("reeds", { n: 0 }, bx - 1000, by + 330, { r: 3 * S(t * 1.2) + 5 * S(beat * 0.5) * dance, s: 1.05 }); put("reeds", { n: 1 }, bx + 1010, by + 300, { r: 2 * S(t * 1.1 + 1) - 5 * S(beat * 0.5) * dance, s: 1.1 }); }
  // the title
  stack = [1, 0, 0, 1, 0, 0]; [["LA", 26.3, 330], ["LA", 26.8, 672], ["POND", 27.3, 1014]].forEach(([w, a, x]) => { const q = kf(t, [[a, 0], [a + 0.18, 1.07, "o"], [a + 0.32, 1]]); if (t >= a) put("word", { w }, x + (1 - q) * 100, 34 + (1 - q) * 60, { s: q, a: cl((t - a) * 9) }); });
  return out;
}
