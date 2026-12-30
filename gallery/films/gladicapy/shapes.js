// Shapes the drawings share. Bodies as joints. Every animal is seen from the side, facing right, with (0, 0) on the ground under its middle.
const lerp = (a, b, t) => a + (b - a) * t;
export const mixPose = (a, b, t) => Array.isArray(a) ? a.map((v, i) => mixPose(v, b[i], t)) : typeof a === "object" ? Object.fromEntries(Object.keys(a).map((k) => [k, mixPose(a[k], b[k], t)])) : lerp(a, b, t);
const { cos, sin, PI, max, abs } = Math;
const K = {
  lion: { L: 180, hy: -285, sy: -300, reach: 200, neck: [70, -70], tail: [[-60, -30], [-150, -60], [-230, -20], [-290, -70]], low: 105 },
  bull: { L: 200, hy: -300, sy: -335, reach: 170, neck: [135, -10], tail: [[-80, 0], [-140, 30], [-160, 110], [-175, 170]], low: 120 },
  bear: { L: 165, hy: -265, sy: -290, reach: 150, neck: [100, -50], tail: [[-120, -20], [-135, -20], [-145, -14], [-150, -8]], low: 135 },
  capy: { L: 105, hy: -178, sy: -178, reach: 58, neck: [62, -62], tail: [[-60, 0], [-62, 0], [-64, 0], [-66, 0]], low: 100 },
};
/** hip, shoulder, four feet (near and far, fore and hind), how far each leg bends, the neck joint and the tail. */
export function pose(kind, name, ph = 0) {
  const k = K[kind], { L, hy, sy, reach: R } = k, a = ph * 2 * PI, T = (w = 0, lift = 0) => k.tail.map(([x, y], i) => [x, y + sin(a - i * 0.9) * w * (i / 3) - lift * i / 3]);
  const at = (hip, sh, feet, bend, tail, neck = [0, 0]) => ({ hip, sh, nf: feet[0], ff: feet[1], nh: feet[2], fh: feet[3], bend, neck: [sh[0] + k.neck[0] + neck[0], sh[1] + k.neck[1] + neck[1]], tail: tail.map(([x, y]) => [hip[0] + x, hip[1] + y]) });
  if (name === "run") {
    const c = cos(a), fr = (o) => [L + 40 + R * 1.05 * cos(a - o), -R * 0.42 * max(0, sin(a - o))], hd = (o) => [-L + 10 - R * 1.05 * cos(a - o), -R * 0.42 * max(0, -sin(a - o))];
    return at([-L - 12 * c, hy - 6 + 16 * c], [L + 14 * c, sy - 16 * c - 6], [fr(0), fr(0.55), hd(0.2), hd(0.75)], [26 + 26 * (1 - abs(c)), 26 + 26 * (1 - abs(c)), 40, 40], T(30, 60), [10 * c, 0]);
  }
  if (name === "walk") { // four beats, one foot off the ground at a time
    const f = (o) => { const q = (ph + o) % 1; return q < 0.62 ? [R * (1 - 2 * q / 0.62), 0] : [R * (-1 + 2 * (q - 0.62) / 0.38), -30 * sin((q - 0.62) / 0.38 * PI)]; }, p = (x, [dx, dy]) => [x + dx, dy];
    return at([-L, hy + 3 * sin(2 * a)], [L, sy + 3 * cos(2 * a)], [p(L + 6, f(0)), p(L - 10, f(0.5)), p(-L - 4, f(0.75)), p(-L - 18, f(0.25))], [10, 10, 16, 16], T(10));
  }
  if (name === "stand") return at([-L, hy], [L, sy], [[L + 14, 0], [L - 46, -14], [-L - 16, 0], [-L + 46, -14]], [6, 6, 22, 22], T(0, -40));
  if (name === "skid") return at([-L + 26, hy + 74], [L - 26, sy + 4], [[L + 150, -4], [L + 100, -22], [-L + 170, -2], [-L + 220, -20]], [-10, -10, 30, 30], T(0, 120), [-26, -26]);
  if (name === "sit") return at([-62, -98], [34, -232], [[62, 0], [36, -10], [-4, -6], [18, -12]], [4, 4, 40, 40], T(), [-26, -26]);
  if (name === "lie") return at([-L + 6, -k.low], [L - 24, -k.low - 14], [[L + 130, -12], [L + 104, -26], [-L + 118, -8], [-L + 140, -18]], [-6, -6, 44, 44], k.tail.map(([x, y], i) => [x * 0.9, [10, 60, 88, 96][i]]), [-10, 30]);
  // the bear on its hind legs
  const s = sin(a), up = (o) => { const q = (ph + o) % 1; return q < 0.5 ? [70 * (1 - 4 * q), 0] : [70 * (-1 + 4 * (q - 0.5)), -46 * sin((q - 0.5) * 2 * PI)]; }, u = up(0), v = up(0.5), sw = s * 16;
  const wide = { hip: [-20, -250], sh: [16 + sw * 0.5, -545], nf: [268, -424 + sw * 2], ff: [300, -492 - sw * 2], nh: [u[0] - 10, u[1]], fh: [v[0] + 20, v[1] - 10], bend: [30, 30, 20, 20], neck: [48 + sw * 0.6, -650], tail: [[-150, -230], [-160, -228], [-168, -224], [-172, -220]] };
  return wide;
}
/** What a drawing's parameters mean: pose a at phase pa, some way (q) towards pose b. */
export const resolve = ({ k, a, pa = 0, b, pb = 0, q = 0 }) => q && b ? mixPose(pose(k, a, pa), pose(k, b, pb), q) : pose(k, a, pa);

// the arena, in one set of measures: x along it, y up the picture
export const HALF = 2900, GATE = 2350, BOX = 1000, bow = (x) => 220 * (x / HALF) ** 2;
export const foot = (x) => -300 + bow(x), wall = (x) => -640 + bow(x), row = (i, x) => wall(x) - 10 - i * 132, brim = (x) => wall(x) - 640;
export const KINDS = ["rabbit", "mouse", "hen", "frog", "pig", "goat", "sheep", "cat"];
/** Where the peacock's neck ends, droop 0 upright to 1 laid down; low 0 standing to 1 settled. */
export const neckEnd = (d, low) => [[lerp(64, 176, d), lerp(-452, -150, d) + low * 0], [lerp(96, 150, d), lerp(-330, -205, d)], [lerp(40, 60, d), lerp(-210, -130, low)]];
