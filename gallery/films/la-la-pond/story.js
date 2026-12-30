import { keys } from "./engine/index.js";
// One unbroken shot: what is where at each moment. The hill carries the two of them up and down; town, pond and sky slide past it.
const { sin, cos, abs, max, min, floor, hypot, PI } = Math, deg = PI / 180, within = (v, a = 0, b = 1) => min(b, max(a, v)), mix = (a, b, q) => a + (b - a) * q;
const BEAT = 0.8, UP = 11.7, TOP = 16.2, HUSH = 19.5, DOWN = 22.4, LAND = 25.6, PEAK = 2600;
const slope = (x) => 150 * (abs(x) / 820) ** 2.2, tilt = (x) => (slope(x + 5) - slope(x - 5)) / 10;
/** How lively the tune is, and how many seconds of it have been played: it stops when the chin comes down, and comes back slowly. */
const lively = (t) => keys(t, [[HUSH - 0.1, 1], [HUSH + 0.3, 0], [DOWN, 0], [DOWN + 1, 0.55], [LAND, 0.4], [LAND + 1.2, 0]]);
const played = (t) => keys(t, [[0, 0], [19.4, 19.4, "linear"], [19.8, 19.6, "out"], [DOWN, 19.6], [23.4, 19.87, "in"], [LAND, 20.95, "linear"], [26.8, 21.2, "out"]]);
const turned = (t) => keys(t, [[13, 143], [TOP, 219, "in"], [19, 352, "linear"], [19.9, 373, "out"], [DOWN, 373], [23.6, 380, "in"], [29, 443, "linear"]]);
const risen = (t) => keys(t, [[UP - 0.5, 0], [UP, -26], [TOP, PEAK], [DOWN, PEAK + 40, "linear"], [LAND, -136], [LAND + 0.25, -146], [LAND + 0.7, -136]]);
const floating = (t) => keys(t, [[UP, 0], [UP + 1, 1], [DOWN, 1], [DOWN + 1, 0]]);
const hillX = (t) => keys(t, [[DOWN, 960], [LAND, 770]]), hillY = (t) => keys(t, [[UP, 716], [TOP, 800], [DOWN, 800], [LAND, 846]]) + sin(t * 1.5) * 9 * floating(t);

export function camera(now) {
  const zoom = keys(now, [[0, 1.06], [3.2, 1.0], [5, 1.02], [UP, 1.0], [TOP, 0.92], [18.4, 0.96], [HUSH + 0.6, 1.26], [DOWN, 1.3], [LAND, 0.97]]);
  return { zoom, x: keys(now, [[18.4, 960], [HUSH, 975]]), y: keys(now, [[18.4, 600], [HUSH + 0.4, 610], [DOWN, 610], [LAND, 600]]) - (60 * (zoom - 1)) / zoom };
}

const TOWN = [[-1210, 5, 0.8], [-1040, 0, 0.9], [-925, 1, 1], [-840, 5, 0.92], [-742, 3, 1.02], [-645, 2, 1], [-560, 0, 0.72], [-470, 4, 1], [-385, 1, 0.68], [360, 2, 0.75], [455, 1, 0.8], [560, 3, 0.85], [650, 0, 0.98], [745, 4, 1.1], [835, 5, 1.02], [935, 1, 1.02], [1030, 3, 1], [1120, 0, 0.8], [1230, 2, 1.1]];

export function story({ t, put, group }) {
  const beat = (played(t) / BEAT) * PI, dance = keys(t, [[6.2, 0], [7.6, 1]]), tune = lively(t), spin = turned(t);
  const hx = hillX(t), hy = hillY(t), sunk = hy - 716 + risen(t);
  const seen = keys(t, [[HUSH + 0.35, 0], [HUSH + 0.6, 1.15, "out"], [HUSH + 0.75, 1], [DOWN + 0.8, 1], [DOWN + 1.1, 0]]);

  // the sky, slower than the climb, and the star trails
  put("sky", { x: 960 + (hx - 960) * 0.05, y: 1200 + sunk * 0.6 });
  const sx = hx + 10, sy = hy - 250 - (PEAK - risen(t)) * 0.75, high = sy > -1700;
  if (high) for (const [n, speed] of [[2, 0.55], [1, -1], [0, 1.5]]) put("ring", { x: sx, y: sy, rotation: (spin * speed + n * 40) * deg, scale: [1, 0.94] }, { n });
  group({ x: keys(t, [[UP, 1560], [TOP, 1600], [DOWN, 1600], [LAND, 1374]]), y: keys(t, [[UP, 210], [TOP, 300], [DOWN, 300], [LAND, 372]]), rotation: (9 * sin(beat / 2) * dance * tune + keys(t, [[HUSH, 0], [HUSH + 0.6, -8], [DOWN, -8], [DOWN + 1, 0]])) * deg, scale: keys(t, [[DOWN, 0.92], [LAND, 0.78]]) }, () => {
    put("moon"); put("mooneye", { x: -72, y: -14, rotation: 8 * deg }, { open: seen > 0.5 });
  });
  if (high) for (let i = 0; i < 15; i++) star(i);

  // the town
  const ty = 700 + sunk * 0.92, tx = 960 + (hx - 960) * 0.45;
  if (ty < 1700) {
    put("ridge", { x: tx, y: ty });
    for (const n of [0, 1, 2]) put("lights", { x: tx + 34 * sin(beat / 2 + n * 1.3) * dance, y: ty + 14 + n * 30 + 9 * abs(sin(beat + n)) * dance, rotation: 0.7 * sin(beat / 2 + n) * dance * deg }, { n });
    TOWN.forEach(([x, i, scale], j) => { const lean = sin(beat / 2 + x / 260) * dance; put("house", { x: tx + x, y: ty + 74 + ((j * 37) % 26) - abs(sin(beat + j)) * 9 * dance, scale, bend: ([a, b]) => [a + lean * 34 * (max(0, 500 - b) / 300) ** 2, b] }, { i }); });
  }

  // the hill swings a little about its root, and gives when it lands
  const give = keys(t, [[LAND - 0.1, 0], [LAND + 0.2, 1], [LAND + 0.8, 0]]);
  group({ x: hx, y: hy + 440, rotation: 2.2 * sin(t * 1.5) * keys(t, [[UP, 0], [UP + 1, 1], [HUSH, 1], [HUSH + 0.5, 0]]) * deg }, () => group({ y: -440, scale: [1 + give * 0.012, 1 - give * 0.03] }, () => {
    put("hill"); lamp(); bench();
    capybara("b", { from: 880, to: 206, stop: 3.0, sit: 3.25, size: 0.68, way: -1, lean: 0, sleepy: keys(t, [[HUSH + 0.9, 0], [HUSH + 1.1, 2, "linear"]]) });
    capybara("a", { from: -860, to: -226, stop: 2.7, sit: 2.95, size: 0.8, way: 1, lean: keys(t, [[18.2, 0], [18.75, 0.52], [HUSH - 0.05, 1.04], [HUSH + 0.3, 1]]), sleepy: keys(t, [[HUSH + 0.35, 0], [HUSH + 0.6, 2, "linear"]]) });
    if (t > 5.8) for (const i of [0, 1, 2]) moths(i);
  }));

  // the near bank, the pond, the ducks
  const by = 872 + sunk, bx = 960 + (hx - 960) * 1.15;
  if (by < 1500) {
    put("bank", { x: bx, y: by });
    for (const n of [0, 1]) put("shimmer", { x: hx + 60 + sin(t * 1.3 + n * 2) * 12, y: by + 92, opacity: keys(t, [[4.3, 0.35], [4.75, 0.85]]) * (0.55 + 0.4 * sin(t * 2.2 + n * PI)), scale: [1.1 + 0.06 * sin(t * 1.7 + n), 0.8] }, { n });
    for (let i = 0; i < 5; i++) duck(i, bx, by);
    put("reeds", { x: bx - 1000, y: by + 330, rotation: (3 * sin(t * 1.2) + 5 * sin(beat / 2) * dance) * deg, scale: 1.05 }, { n: 0 });
    put("reeds", { x: bx + 1010, y: by + 300, rotation: (2 * sin(t * 1.1 + 1) - 5 * sin(beat / 2) * dance) * deg, scale: 1.1 }, { n: 1 });
  }

  // the title stays on the screen
  group({ parallax: 0 }, () => { for (const [w, at, x] of [["LA", 26.3, 330], ["LA", 26.8, 672], ["POND", 27.3, 1014]]) { const q = keys(t, [[at, 0], [at + 0.18, 1.07, "out"], [at + 0.32, 1]]); if (t >= at) put("word", { x: x + (1 - q) * 100, y: 34 + (1 - q) * 60, scale: q, opacity: within((t - at) * 9) }, { w }); } });

  /** A star circles with the trails, and turns to look when the sky stops. */
  function star(i) {
    const a = (i * 137.5 + spin * (i % 2 ? 0.8 : 1.05)) * deg, q = (i * 0.381) % 1, x = sx + cos(a) * (500 + q * 470), y = sy + sin(a) * (350 + q * 210), up = 1 - within((y - hy + 110) / 90); if (up <= 0) return;
    const dx = sx - x, dy = sy + 40 - y, l = hypot(dx, dy), look = keys(t, [[HUSH + 0.3, 0], [HUSH + 0.7, 1], [DOWN, 1], [DOWN + 1, 0]]);
    group({ x: x + (dx / l) * 26 * look, y: y + (dy / l) * 26 * look, rotation: mix(sin(beat + i) * 16, (dx / l) * 9, look) * deg, scale: (0.62 + ((i * 7) % 5) * 0.13) * up * up * (3 - 2 * up) * (1 + 0.07 * seen) }, () => {
      put("star", {}, { n: i % 3 }); if (seen > 0.03) put("staregaze", { x: (dx / l) * 9, y: (dy / l) * 9 + 3, scale: [1, min(1.1, seen)] }, { o: i % 3 === 0 ? 1 : 0 });
    });
  }
  /** The lamp bows, waits, then dances alone: its post is one bent line, and it twirls three times. */
  function lamp() {
    const bow = keys(t, [[4.9, 0], [5.5, 1], [6.2, 1], [6.7, -0.25], [7.1, 0]]), curl = 30 * bow + 13 * sin(beat / 2) * dance * (0.35 + 0.65 * tune) + keys(t, [[HUSH, 0], [HUSH + 0.7, 9], [DOWN, 9], [LAND + 0.3, 6], [LAND + 1.2, 13]]), wave = 15 * sin(beat + 0.6) * dance * tune;
    const face = cos(keys(t, [[8.4, 0], [9.9, 2 * PI], [13.2, 2 * PI], [14.8, 4 * PI], [16.6, 4 * PI], [18.2, 6 * PI]])), side = face < 0 ? -1 : 1, x = 6, y = slope(6) - 4 - abs(sin(beat)) * 12 * dance * tune, POST = 440;
    const spine = (up) => { const u = within(up, 0, POST), n = 12, way = (q) => (curl * q * 2.1 + wave * sin(q * PI * 2)) * deg; let px = 0, py = 0; for (let i = 0; i < n; i++) { const a = way(((i + 0.5) / n) * (u / POST)); px += (sin(a) * u) / n; py -= (cos(a) * u) / n; } const a = way(u / POST); return [px + sin(a) * (up - u), py - cos(a) * (up - u), a]; };
    const bend = ([px, py]) => { const up = 660 - py, [cx, cy, a] = spine(up), wide = (px - 120) * side * mix(max(0.62, abs(face)), max(0.2, abs(face)), within((up - 470) / 50)); return [120 + cx + cos(a) * wide, 660 + cy + sin(a) * wide]; };
    const [ex, ey, a] = spine(512), gx = x + (ex + cos(a) * 122 * face) * 0.96, gy = y + (ey + sin(a) * 122 * face) * 0.96, bright = keys(t, [[4.3, 0.42], [4.45, 1], [4.55, 0.5], [4.75, 1]]) + 0.05 * sin(t * 9);
    put("glow", { x: gx, y: gy, scale: 1.15, opacity: bright * 0.85, light: true });
    put("lamp", { x, y, scale: 0.96, bend });
    put("glow", { x: gx, y: gy, scale: 0.55, opacity: bright * 0.7, light: true });
  }
  /** The bench taps left, right, left. */
  function bench() {
    const on = dance * tune, x = 606; group({ x, y: slope(x) - 74 - abs(sin(beat)) * 14 * on, rotation: tilt(x) * 0.45 + 4 * sin(beat) * on * deg, scale: 0.86 }, () => {
      for (const [at, k, far] of [[-168, 0, 1], [150, 1, 1], [-186, 1, 0], [172, 0, 0]]) { const w = max(0, sin(beat + k * PI)) * on; put("benchleg", { x: at, y: -14 - far * 6 - w * 10, rotation: (far * 4 - 34 * w) * deg, scale: [0.95, 0.95] }); }
      put("bench");
    });
  }
  /** Walks in, sits down, and after that only breathes and blinks. `lean` bends the whole of it over, once. */
  function capybara(k, { from, to, stop, sit: sits, size, way, lean, sleepy }) {
    const x = keys(t, [[0, from], [stop - 0.5, mix(from, to, 0.87), "linear"], [stop, to, "out"]]), walking = t < stop, step = ((abs(x - from) / size / 200) * 2) * PI + (k === "b" ? 1 : 0), stride = 23 * keys(t, [[stop - 0.35, 1], [stop, 0]]), sit = keys(t, [[sits, 0], [sits + 0.65, 1.06], [sits + 0.85, 1]]), breath = sin(t * 2.1 + (k === "b" ? 1.4 : 0)) * 0.006;
    const hip = [-120, mix(-150, -78, sit)], turn = -27 * sit - 7 * lean, c = cos(turn * deg), s = sin(turn * deg), at = (px, py) => [hip[0] + px * c - py * s, hip[1] + px * s + py * c], bob = walking ? -abs(sin(step)) * 5 : 0, shoulder = at(228, -36), neck = at(285, -105), swing = (a) => sin(step + a) * stride;
    const over = (up) => { const q = within(up / -neck[1], 0, 1.4); return [REACH * lean * q ** 1.6, 1 + STRETCH * lean * q]; }, [nx, ns] = over(-neck[1]);
    const leg = (name, px, py, r, far, opacity = 1) => put(name, { x: px, y: py, rotation: r * deg, scale: [1, max(1, -py / 192)], opacity }, { k, ...(far && { far: 1 }) });
    group({ x: x - way * 58 * (1 - within(sit)), y: slope(x) + 3, rotation: tilt(x) * 0.6 }, () => group({ scale: [size * way, size] }, () => {
      group({ box: [-450, -760, 900, 900], bend: ([px, py]) => { const [dx, st] = over(-py); return [px + dx, py * st]; } }, () => {
        leg("foreleg", shoulder[0] + 34, min(-190, shoulder[1]) + 6, swing(PI), true); if (sit < 0.7) leg("hindleg", hip[0] + 30, hip[1] - 2, swing(0) * (1 - sit), true, 1 - within(sit * 2 - 0.4));
        put("body", { x: hip[0], y: hip[1] + bob, rotation: turn * deg, scale: [1, 1 + breath] }, { k });
        leg("foreleg", shoulder[0], min(-190, shoulder[1]) + 2, swing(0)); if (sit < 0.98) leg("hindleg", hip[0], hip[1], swing(PI) * (1 - sit) - 40 * sit, false, 1 - within(sit * 1.6 - 0.4));
        if (sit > 0.2) put("haunch", { x: hip[0] + 4, y: hip[1] + 2, opacity: within(sit * 1.8 - 0.35) }, { k });
        put(k === "a" ? "tie" : "scarf", { x: neck[0] - 4, y: neck[1] + 34, rotation: (turn * 0.5 + 6) * deg, scale: 1.02 });
      });
      const nod = (walking ? 2 + sin(step * 2) * 1.6 : 0) + (k === "a" ? keys(t, [[18.2, 0], [18.8, -13], [HUSH - 0.05, 3], [HUSH + 0.3, 1.5]]) : 0), blink = [6.05, 10.3, 14.6, 17.5].some((b) => { const q = t - b - (k === "b" ? 0.35 : 0); return q > 0 && q < 0.2; });
      group({ x: neck[0] + nx, y: neck[1] * ns + bob - breath * 400, rotation: nod * deg }, () => { put("head", {}, { k }); put("eye", { x: 66, y: -56 }, { k, lid: blink ? 2 : Math.round(sleepy) }); });
    }));
  }
  /** Moths come in two by two, waltz round the lantern, and settle at the end. */
  function moths(i) {
    const inn = keys(t, [[5.9 + i * 0.3, 0], [7.4 + i * 0.3, 1, "out"]]), a = played(t) * 1.25 + (i * PI * 2) / 3 + 1, px = mix(1150 * (i % 2 ? 1 : -1), (330 + 40 * i) * cos(a) + 60, inn), py = mix(-760, -500 + 95 * sin(a + i * 0.4) - i * 8 - 70 * keys(t, [[UP, 0], [TOP, 1]]), inn), rest = keys(t, [[LAND - 0.6, 0], [LAND + 0.9, 1]]), [tx, ty] = [[482, slope(560) - 236], [672, slope(560) - 224], CROWN][i];
    for (const k of [0, 1]) { const b = played(t) * 4.4 + k * PI + i, flap = mix(t > HUSH ? 0.75 + 0.2 * sin(t * 3 + k) : 1, 0.35 + 0.65 * abs(sin(played(t) * 15 + i + k * 1.5)), tune); group({ x: mix(px + cos(b) * 60, tx + k * 84, rest), y: mix(py + sin(b) * 34, ty, rest), rotation: (cos(b) * 18 * tune + (k ? -14 : 14) * rest) * deg, scale: 0.56 }, () => { put("wing", { x: 2, scale: [flap, 1] }); put("wing", { x: -2, scale: [-flap, 1] }); put("mothbody"); }); }
  }
  /** The ducks swim in, stand up out of the water, kick in a line, and go to sleep. The small one is always late. */
  function duck(i, bx, by) {
    const small = i === 0, scale = small ? 0.66 : 0.9, x = bx - 430 + i * 208 + keys(t, [[0, -560], [6.4, 0, "out"]]), y = by + 168, up = keys(t, [[6.5 + i * 0.13, 0], [6.85 + i * 0.13, 1.12, "out"], [7.05 + i * 0.13, 1], [DOWN, 1], [DOWN + 0.5, 0]]);
    const k = beat - (small ? 1.1 : 0), on = keys(t, [[7.3, 0], [7.6, 1]]) * up, half = floor(k / PI) % 2, kick = abs(sin(k)), rest = i < 4 ? keys(t, [[LAND + 0.2 + i * 0.12, 0], [LAND + 1 + i * 0.12, 1]]) : 0, leg = (n) => (half === n ? -86 * kick ** 0.8 : 5) * on;
    put("ripple", { x, y: y + 26 * scale, scale: scale * (0.95 + 0.05 * sin(t * 3 + i)), opacity: 0.8 });
    group({ x: x + rest * 34, y: y - up * 78 * scale - kick * 10 * on - (1 - up) * 6 + sin(t * 2.4 + i * 0.7) * 3, scale }, () => {
      if (up > 0.02) put("duckleg", { x: 24, y: 34 - (1 - up) * 60, rotation: leg(1) * deg, scale: 0.96, opacity: within(up * 3) });
      put("duckbody", { rotation: (-20 * up + 4 * sin(k) * on) * deg }); put("duckhead", { x: 62 + up * 4, y: -30 - up * 22, rotation: (9 * sin(k) * on + 5 * sin(t * 2 + i) * (1 - up) * (1 - rest) + 40 * rest) * deg }, { shut: rest > 0.6 ? 1 : 0 });
      if (up > 0.02) put("duckleg", { x: 4, y: 38 - (1 - up) * 60, rotation: leg(0) * deg, opacity: within(up * 3) });
    });
  }
}
// How far the big one leans over, how much longer that makes it, and where moths can sit on its head.
const REACH = 215, STRETCH = 0.12, CROWN = [2, -400];
