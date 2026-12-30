// Daubwright's hand: the order of work that makes a page look painted and drawn by a person.
// It is made of the engine's own marks. Subject, place and colours are yours; the handling is the default.
import { blob, bounds, clamp, curve, ellipse, limb, makeRng, mix, resample, scatter, tint, toLab, union } from "./index.js";

const mix2 = (a, b, t) => a + (b - a) * t;
const list = (v) => (Array.isArray(v) ? v : [v]);
const lab = (hex) => { const n = parseInt(hex.slice(1), 16); return (0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) / 255; };

// Hands, in hand lengths: x runs on from the forearm, y towards the thumb.
const POSES = {
  rest: { palm: [[0.02, -0.2], [0.32, -0.27], [0.66, -0.25], [0.93, -0.12], [0.99, 0.02], [0.84, 0.13], [0.5, 0.19], [0.05, 0.2]], thumb: [[0.1, 0.06], [0.34, 0.26], [0.56, 0.35]], wide: [0.3, 0.2, 0.14], lines: [[[0.95, 0], [0.8, -0.03], [0.62, -0.03]]], grip: [0.7, 0.05] },
  hold: { palm: [[0.02, -0.2], [0.3, -0.31], [0.56, -0.29], [0.71, -0.12], [0.69, 0.1], [0.52, 0.25], [0.24, 0.26], [0.02, 0.2]], lines: [[[0.16, 0.2], [0.3, 0.05], [0.5, 0.02], [0.55, 0.12]], [[0.7, -0.07], [0.56, -0.1], [0.46, -0.09]]], grip: [0.42, 0] },
  point: { palm: [[0.02, -0.2], [0.28, -0.27], [0.5, -0.25], [0.62, -0.08], [0.6, 0.12], [0.44, 0.24], [0.2, 0.24], [0.02, 0.2]], thumb: [[0.36, -0.14], [0.72, -0.16], [1.06, -0.14]], wide: [0.24, 0.17, 0.13], lines: [[[0.16, 0.18], [0.3, 0.06], [0.46, 0.05]]], grip: [1.1, -0.14] },
  wave: { palm: [[0.02, -0.2], [0.3, -0.3], [0.66, -0.36], [0.95, -0.27], [1.06, -0.06], [0.97, 0.12], [0.62, 0.2], [0.05, 0.2]], thumb: [[0.14, 0.04], [0.38, 0.27], [0.56, 0.45]], wide: [0.3, 0.2, 0.14], lines: [[[1.0, -0.1], [0.84, -0.09], [0.66, -0.06]]], grip: [0.55, -0.05] },
};

/** A simple hand on its forearm, as one shape: a mitten with a thumb and one or two finger lines.
 *  from: elbow. to: wrist. size: length of the hand, about three quarters of the face. pose: rest, hold, point or wave.
 *  turn bends the wrist; flip puts the thumb on the other side. Returns shape, lines for inside it, and grip, where a held thing passes. */
export function mitten(from, to, { size = 60, pose = "rest", turn = 0, flip = false, width = size * 0.4 } = {}) {
  const p = POSES[pose];
  if (!p) throw new Error("mitten: pose is " + Object.keys(POSES).join(", ") + ", not " + pose);
  const a = Math.atan2(to[1] - from[1], to[0] - from[0]) + turn, q = Math.cos(a), k = Math.sin(a), m = flip ? -1 : 1, at = ([x, y]) => [to[0] + (x * q - y * m * k) * size, to[1] + (x * k + y * m * q) * size];
  const parts = [limb([from, to, at([0.3, 0])], [width * 1.25, width, size * 0.44]), blob(p.palm.map(at)), ...(p.thumb ? [limb(p.thumb.map(at), p.wide.map((w) => w * size))] : [])];
  return { shape: union(parts, { smooth: Math.max(1, size * 0.045) }), lines: p.lines.map((l) => curve(l.map(at))), grip: at(p.grip) };
}

/** The line a thing gets by default: a darker shade of its own colour, brown round brown and warm ochre round cream. A thing that
 *  is nearly black gets a lighter shade instead, or the line would vanish. */
export function ownLine(colors) {
  const all = list(colors).map(toLab), [L, a, b] = [0, 1, 2].map((i) => all.reduce((n, c) => n + c[i], 0) / all.length), C = Math.hypot(a, b), hue = (Math.atan2(b, a) * 180) / Math.PI, base = mix(list(colors)[0], list(colors).at(-1), 0.5), [l0, a0, b0] = toLab(base), c0 = Math.hypot(a0, b0) || 1e-6;
  const grey = C < 0.008, wanted = grey ? 0.03 : L < 0.36 ? clamp(C, 0.012, 0.09) : clamp(C * 1.35, 0.055, 0.13), light = L < 0.36 ? L + 0.26 : clamp(L * 0.52, 0.27, 0.45);
  return tint(grey ? "#8a7f78" : base, { l: light - (grey ? toLab("#8a7f78")[0] : l0), c: wanted / (grey ? Math.hypot(...toLab("#8a7f78").slice(1)) : c0), h: hue > 70 && hue < 115 ? 60 - hue : 0 });   // dark yellow would be green
}

/** How strongly a colour may cloud: pale paint takes little, or its darker clouds look like dirt. */
const cloudy = (colors) => clamp(1.55 - list(colors).reduce((n, c) => n + lab(c), 0) / list(colors).length, 0.25, 1);

/** A shape bent along a line: x runs 0 to length along it, y is the distance to its right-hand side. Returns a function for lists of points. */
export function bend(spine, length) {
  const p = resample(spine, 2).pts, n = p.length - 1;
  return (pts) => pts.map(([x, y, corner]) => {
    const t = (x / length) * n, i = Math.max(0, Math.min(n - 1, Math.floor(t))), a = p[Math.max(0, i - 6)], b = p[Math.min(n, i + 7)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l, f = t - i, step = Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]);
    const q = [p[i][0] + dx * f * step - dy * y, p[i][1] + dy * f * step + dx * y];
    return corner ? [...q, corner] : q;
  });
}

/** A long sliver with pointed ends, for a wave, a glint or light on water. r: a makeRng. */
export function sliver(x, y, w, h, r, lean = 0) {
  const k = r.range(0.25, 0.7), a = r.range(0.5, 1), b = r.range(0.2, 0.8);
  return blob([[x - w / 2, y + lean, 1], [x - w * 0.22, y - h * a * 0.6], [x + w * (k - 0.5), y - h * 0.5], [x + w / 2, y - lean, 1], [x + w * 0.2, y + h * b * 0.6], [x - w * 0.15, y + h * 0.4]]);
}

// Capitals as strokes of a wide brush, in a box 1 by 1; w: width as a share of the height. Each stroke is laid on its own, so overlaps and dry ends show.
const BRUSH = {
  A: [0.78, "52 -2 28 50 -2 103", "48 0 76 50 103 102", "18 68 50 65 84 68"], B: [0.68, "8 -2 10 50 6 102", "-2 5 60 0 92 20 72 44 10 50", "10 50 80 52 102 76 70 99 -2 97"],
  C: [0.72, "97 17 60 -2 16 12 0 52 16 92 60 103 99 83"], D: [0.76, "6 0 9 50 5 102", "-4 6 55 3 98 28 96 72 50 100 -4 97"], E: [0.6, "6 -2 10 50 5 102", "-2 5 50 2 98 4", "4 50 45 47 82 49", "-2 97 50 99 102 95"],
  F: [0.58, "8 -2 10 50 6 104", "-2 5 50 2 102 4", "4 50 45 47 84 49"], G: [0.78, "96 16 60 -2 14 14 0 52 16 92 60 103 98 84", "52 58 80 56 103 57", "97 55 98 78 96 100"], H: [0.74, "5 -2 9 50 5 103", "94 -3 90 50 96 102", "4 50 50 46 96 49"],
  I: [0.2, "50 -2 54 50 48 103"], J: [0.52, "88 -2 90 40 84 80 48 103 2 84"], K: [0.72, "7 -2 10 50 6 103", "96 -2 56 34 12 58", "38 42 68 72 104 103"], L: [0.56, "8 -2 10 50 7 100", "-2 97 50 99 102 94"],
  M: [0.94, "5 103 8 50 12 0", "11 0 30 38 50 76", "50 76 70 38 90 -1", "90 0 93 50 97 103"], N: [0.76, "6 102 10 50 7 0", "4 0 50 52 94 102", "96 100 92 50 98 -4"], O: [0.82, "56 0 10 14 0 54 14 92 52 102", "44 1 90 12 100 50 86 90 46 101"],
  P: [0.64, "8 -2 10 50 6 104", "-4 6 60 0 100 18 90 46 50 58 6 56"], Q: [0.84, "56 0 10 14 0 54 14 92 52 102", "44 1 90 12 100 50 86 90 46 101", "58 68 80 90 104 112"], R: [0.7, "8 -2 10 50 6 104", "-4 6 60 0 98 18 88 44 50 54 6 54", "38 52 68 76 104 103"],
  S: [0.62, "94 15 58 -2 14 9 8 32 50 49 92 66 88 92 44 103 2 85"], T: [0.72, "-4 6 50 2 104 5", "50 0 53 50 49 104"], U: [0.74, "5 -2 6 50 18 90 50 103 82 90 94 50 95 -3"], V: [0.76, "-2 -2 24 50 50 102", "49 102 76 50 102 -3"], W: [1.08, "0 0 12 50 27 102", "26 100 40 55 50 14", "50 14 61 55 74 102", "73 100 88 50 102 -2"],
  X: [0.74, "0 -2 50 50 100 103", "98 -3 50 50 0 103"], Y: [0.74, "-2 -2 24 26 50 54", "102 -3 76 26 50 54", "50 50 52 76 49 103"], Z: [0.7, "0 5 50 3 97 5", "95 6 50 52 4 96", "2 96 50 98 102 94"],
  0: [0.7, "56 0 10 14 0 54 14 92 52 102", "44 1 90 12 100 50 86 90 46 101"], 1: [0.36, "-2 24 34 12 64 -2", "62 -2 66 50 60 103"], 2: [0.62, "4 22 26 0 76 0 94 24 74 52 38 76 4 97", "2 97 50 98 102 95"], 3: [0.62, "4 10 48 -3 90 12 82 38 40 48", "40 48 92 54 98 80 58 103 2 88"], 4: [0.7, "68 -2 32 36 0 68", "0 69 50 67 102 68", "72 30 74 66 70 103"],
  5: [0.62, "92 3 50 2 14 4", "14 4 12 24 9 46", "9 46 56 36 98 60 82 96 40 103 2 88"], 6: [0.66, "80 0 34 20 6 58 20 95 54 103", "12 62 48 42 92 56 92 88 54 103"], 7: [0.62, "0 5 50 3 98 4", "96 5 66 50 42 103"], 8: [0.66, "50 -1 14 8 18 36 50 48 86 34 82 8 50 -1", "50 48 6 60 6 92 50 103 96 92 94 60 50 48"], 9: [0.66, "88 42 52 58 8 44 8 12 46 -3", "46 -3 80 5 94 42 66 80 20 103"],
  ".": [0.18, "44 97 56 98"], ",": [0.18, "60 94 54 106 34 118"], "!": [0.2, "50 -2 54 34 50 70", "46 98 55 98"], "?": [0.56, "2 20 24 -1 76 0 92 26 60 48 48 70", "46 98 52 98"], ":": [0.18, "46 36 55 36", "46 88 55 88"], ";": [0.18, "46 36 55 36", "60 88 54 100 34 112"], "'": [0.16, "56 -4 52 14 42 30"], '"': [0.36, "24 -4 22 14 18 30", "78 -4 76 14 70 30"],
  "-": [0.42, "0 54 50 51 100 53"], "+": [0.56, "0 54 50 51 100 53", "50 26 52 54 49 80"], "=": [0.54, "0 40 50 37 100 39", "0 68 50 66 100 68"], "/": [0.5, "98 -8 50 50 0 110"], "&": [0.86, "100 102 60 66 24 28 34 2 60 4 62 26 22 50 0 78 26 103 66 90 92 56"], "(": [0.3, "90 -8 28 20 14 54 30 88 92 114"], ")": [0.3, "10 -8 72 20 86 54 70 88 8 114"], "#": [0.7, "38 -2 32 50 24 103", "80 -2 74 50 66 103", "4 34 50 32 100 33", "0 70 50 68 96 69"], "*": [0.42, "50 0 50 24 50 46", "8 12 50 24 92 36", "92 12 50 24 8 36"],
  $: [0.62, "94 17 58 2 14 13 8 34 50 49 92 65 88 88 44 99 2 83", "52 -14 53 50 48 116"], "%": [0.9, "22 0 2 10 2 34 22 44 42 34 42 10 22 0", "86 -2 50 50 14 103", "80 58 60 68 60 92 80 102 99 92 99 68 80 58"], "@": [0.96, "70 34 40 28 30 54 46 72 72 60 74 32", "74 32 74 66 98 62 98 24 60 -2 10 14 0 60 28 100 80 98"], "\u20ac": [0.7, "99 14 62 -2 26 14 16 52 28 90 66 103 101 86", "-4 40 34 38 68 39", "-4 62 34 60 64 61"], "\u00a3": [0.64, "92 14 62 -2 34 14 32 50 28 84 4 98", "2 98 50 96 102 97", "4 50 40 48 74 49"], "\u00b7": [0.18, "46 52 55 52"], "\u20b9": [0.62, "0 4 50 2 102 4", "0 27 50 25 102 27", "20 4 66 6 74 28 40 48 4 48", "10 49 44 76 80 103"],
};
// Marks over or under a letter, in the letter's box: \u00c9 is E and an acute.
const MARKS = { "\u0301": "44 -18 58 -26 74 -36", "\u0300": "26 -36 42 -26 56 -18", "\u0302": "20 -16 50 -34 80 -16", "\u030c": "20 -34 50 -16 80 -34", "\u0303": "14 -20 36 -30 62 -20 86 -30", "\u0304": "18 -26 50 -27 82 -26", "\u0308": ["24 -24 32 -24", "68 -24 76 -24"], "\u030a": "50 -38 34 -28 50 -16 66 -28 50 -38", "\u0327": "52 104 62 116 40 126" };
/** The characters h.letters can paint. */
export const brushLetters = Object.keys(BRUSH).join("");

/** hand(stage) gives the calls below, sized for that stage. Each takes the surface to paint on first. */
export function hand(stage) {
  const u = Math.min(stage.width, stage.height) / 1000, W = stage.width, H = stage.height;
  const rngOf = (s, seed) => makeRng((s.seed ?? stage.seed) + "/hand/" + seed);

  /** Where the paper stays bare: a torn-looking corner or two and a sliver at an edge. Pass it as `without`. */
  function bare({ amount = 1, seed = "bare" } = {}) {
    const r = makeRng(stage.seed + seed), first = r.pick([0, 1, 2, 3]), out = [];
    for (const [n, i] of [first, (first + r.pick([1, 2, 3])) % 4].entries()) {
      const k = (n ? 0.55 : 1) * amount * u, x = i === 0 || i === 3 ? 0 : W, y = i < 2 ? 0 : H, sx = x ? -1 : 1, sy = y ? -1 : 1, a = r.range(90, 210) * k, b = r.range(50, 150) * k, steps = 9, pts = [[x - sx * 30 * u, y - sy * 30 * u], [x + sx * a, y - sy * 30 * u]];
      for (let j = 0; j <= steps; j++) { const t = j / steps, w = (1 - t) ** 1.7; pts.push([x + sx * (a * w + r.range(-5, 7) * k), y + sy * (b * (1 - (1 - t) ** 0.6) + r.range(-6, 6) * k)]); }
      pts.push([x - sx * 30 * u, y + sy * b]);
      out.push(curve(pts, { closed: true, steps: 3 }));
    }
    return out;
  }

  /** Chalk or crayon rubbed over dry paint: a thin smeared film, then close strokes that catch the tooth, press harder in places and stop short. */
  function rub(s, shape, color, { seed = "rub", angle = -0.6, width, press = 0.5, film = 0.3, within, without } = {}) {
    const b = bounds(shape), w = width ?? clamp(Math.min(b.w, b.h) * 0.1, 6 * u, 15 * u), r = rngOf(s, seed), clip = { ...(within && { within }), ...(without && { without }) };
    if (film) s.wash(shape, { color, soft: Math.min(b.w, b.h) * 0.16, opacity: film, patches: 0, pooling: 0, mottle: cloudy(color), variation: cloudy(color), angle, seed: seed + "film", ...clip });
    s.hatch(shape, { color, width: w * 2.2, spacing: w * 1.5, angle: angle + r.range(-0.06, 0.06), pressure: press * 0.88, tooth: 1, smudge: 0.75, jitter: 1, fade: 0.7, bend: 0.1, overshoot: w, opacity: 0.85, seed: seed + "side", ...clip });
    s.hatch(shape, { color: tint(color, { l: 0.02 }), width: w * 0.8, spacing: w * 1.9, angle: angle + r.range(-0.16, 0.16), pressure: press * 1.25, tooth: 0.8, scribble: 0.35, jitter: 1, fade: 1.3, bend: 0.12, seed: seed + "tip", ...clip });
    return s;
  }

  /** Light falling on a surface or shining in the dark: an opaque warm paint first, then the light's own colour as chalk.
   *  Yellow laid thinly over blue mixes to green, so the first coat hides what is below. */
  function light(s, shape, color, { seed = "light", angle = -0.6, press = 0.6, soft, ...clip } = {}) {
    const b = bounds(shape), under = tint(color, { l: -0.05, c: 0.72, h: -14 });
    s.wash(shape, { color: [under, tint(color, { l: -0.02, c: 0.85, h: -7 })], family: 0, patches: 0, pooling: 0.15, mottle: 0.8 * cloudy(color), variation: cloudy(color), soft: soft ?? Math.min(18 * u, Math.min(b.w, b.h) * 0.1), angle, seed: seed + "coat", ...clip });
    return rub(s, shape, color, { seed: seed + "chalk", angle, press, film: 0, ...clip });
  }

  /** One free chalk line: gone over in parts, broken where the hand lifted, never one even ribbon. */
  function loose(s, line, color, { seed = "loose", width = 8 * u, press = 0.6, ...clip } = {}) {
    list(line).forEach((l, n) => {
      const pts = resample(l, 6 * u).pts, r = rngOf(s, seed + n);
      if (pts.length < 6) { s.stroke(l, { color, width, pressure: press, tooth: 0.85, seed: seed + n, ...clip }); return; }
      let from = 0, i = 0;
      while (from < pts.length - 4) {
        const to = Math.min(pts.length, from + Math.round(r.range(0.25, 0.6) * pts.length) + 4), off = r.range(-0.5, 0.5) * width, piece = { closed: false, pts: pts.slice(from, to).map(([x, y], k) => [x + off * (k / (to - from)), y - off * 0.6 * (k / (to - from))]) };
        s.stroke(piece, { color, width: width * r.range(0.6, 1.25), pressure: press * r.range(0.7, 1.3), tooth: 0.9, taper: 0.45, wobble: 3 * u, seed: seed + n + "-" + i++, ...clip });
        from = to + Math.round(r.range(-0.1, 0.05) * pts.length);
        if (to >= pts.length) break;
      }
    });
    return s;
  }

  /** A large painted area, in layers: coat, patches, then chalk over the dry paint. colors: three to five neighbours.
   *  busy: below 0.5 a calm blotchy wash with dried edges, for walls, skies, mist and still water; from 0.5 up the brush
   *  strokes and drags show, for ground underfoot, rough water, foliage. angle: the way the brush went.
   *  strokes: how many loaded brush strokes stay visible on top; 0 for none, 1 for a page worked with a wide brush. */
  function ground(s, shape, colors, { seed = "ground", angle = 0, busy = 0.25, chalk = busy < 0.5 ? 0.3 : 0.5, strokes = 0.6, within, without } = {}) {
    const c = list(colors), b = bounds(shape), big = Math.max(b.w, b.h), low = Math.min(b.w, b.h), calm = busy < 0.5, r = rngOf(s, seed), clip = without ? { without } : {}, inner = within ? { within: { all: [list(shape), list(within)] } } : { within: list(shape) };
    const sorted = [...c].sort((p, q) => lab(p) - lab(q)), dark = tint(sorted[0], { l: -0.09, c: 1.12 }), pale = tint(sorted.at(-1), { l: 0.06 });
    const middle = mix(sorted[0], sorted.at(-1), 0.5);
    s.wash(shape, { color: calm ? c.slice(0, 3).map((q) => mix(q, middle, 0.35)) : c.slice(0, 3), family: calm ? 0.25 : 0.6, patches: calm ? 0.4 : 0.55, blooms: calm ? 0 : 2, mottle: 0.6 * cloudy(c), variation: 0.7 * cloudy(c), rough: 0.8, wobble: 9 * u, pooling: 0.6, angle, seed: seed + "coat", ...clip, ...(within && { within }) });
    if (calm) for (let i = 0, n = 7 + Math.round(busy * 8); i < n; i++) {
      const x = b.x + b.w * ((i + r()) / n), y = b.y + b.h * r(), long = Math.min(big * 0.34, low * r.range(0.35, 0.75)), wide = long * r.range(0.35, 0.7), turn = angle + r.range(-0.5, 0.5), q = Math.cos(turn), k = Math.sin(turn);
      const pool = blob(Array.from({ length: 11 }, (_, j) => { const t = (j / 11) * Math.PI * 2, m = r.range(0.5, 1.2), p = Math.cos(t) * long * m, v = Math.sin(t) * wide * m; return [x + p * q - v * k, y + p * k + v * q]; }));
      s.wash(pool, { color: [tint(mix(c[i % c.length], i % 2 ? pale : dark, 0.45 * (i % 2 ? 1 : cloudy(c))), { h: r.range(-24, 10), c: r.range(0.6, 1.3) }), mix(c[i % c.length], c[(i + 1) % c.length], 0.5)], mottle: cloudy(c), variation: cloudy(c), family: 0.1, opacity: r.range(0.45, 0.8), soft: i % 3 === 0 ? low * 0.006 : low * r.range(0.03, 0.07), pooling: 0.5, patches: 0, rough: 0.8, wobble: 7 * u, angle: turn, seed: seed + "pool" + i, ...clip, ...inner });
    }
    else {
      s.scumble(shape, { color: c, count: Math.round(7 + busy * 8), size: [low * 0.4, Math.min(big * 0.5, low * 1.3)], softness: 0.85, dry: 0.7, angle, spread: 0.3, opacity: 0.85, seed: seed + "melt", ...clip, ...inner });
      s.scumble(shape, { color: [mix(sorted[0], dark, 0.5), pale, ...c], count: Math.round(8 + busy * 20), size: [low * 0.12, low * 0.4], softness: 0.5, dry: 0.85, angle, spread: 0.45, opacity: 0.7, seed: seed + "patch", ...clip, ...inner });
    }
    if (strokes) brush(s, shape, [...c, mix(sorted[0], dark, 0.4), mix(sorted.at(-1), pale, 0.7)], { seed: seed + "strokes", n: Math.round(strokes * (calm ? 26 : 54) * Math.min(2.4, Math.max(1, big / low))), len: [low * 0.18, Math.min(big * 0.5, low * 0.46)], wid: [low * 0.016, low * (calm ? 0.032 : 0.036)], angle, jitter: calm ? 0.12 : 0.18, dry: calm ? 0.5 : 0.35, opacity: calm ? 0.55 : 0.75, taper: true, groups: 2, ...clip, ...(within && { within }) });
    const spots = scatter({ pts: shape.pts, closed: true }, Math.round(chalk * (7 + busy * 16)), { gap: low * 0.2, seed: stage.seed + seed + "chalk" });
    spots.forEach(([x, y], i) => {
      const long = low * r.range(0.25, 0.62), wide = long * r.range(0.2, 0.5), a = angle + r.range(-0.5, 0.5), q = Math.cos(a), k = Math.sin(a), near = [...c].sort(() => r() - 0.5)[0];
      const at = (p, v) => [x + p * long * q - v * wide * k, y + p * long * k + v * wide * q];
      rub(s, blob([at(-0.6, -0.2), at(-0.1, -0.6), at(0.6, -0.3), at(0.5, 0.4), at(-0.2, 0.5)]), i % 3 === 0 ? mix(near, dark, 0.7) : mix(near, pale, 0.75), { seed: seed + "rub" + i, angle: a + r.range(-0.25, 0.25), press: r.range(0.4, 0.62), film: 0.14, ...inner, ...clip });
    });
    return s;
  }

  /** Separate loaded brush strokes that stay in a shape, with some of the paint below left between them: the thick, visible brushwork.
   *  colors: neighbours of what is below, a few lighter or darker. n: how many. len, wid: [low, high]. angle: the way they run, or (x, y) => angle to follow a form.
   *  dry: 0.1 wet, 0.6 dragged. taper: pointed ends, for water, hide and hair. bow: how much each bends. */
  function brush(s, shape, colors, { seed = "brush", n = 40, len = [50 * u, 120 * u], wid = [15 * u, 34 * u], angle = 0, jitter = 0.25, dry = 0.1, bow = 0.12, within, without, clip = true, gap = 0, groups = 6, opacity = 1, taper = false } = {}) {
    const r = makeRng(s.seed + "/brush/" + seed), shapes = list(shape), room = shapes.map((p) => { const b = bounds(p); return b.w * b.h; }), total = room.reduce((p, q) => p + q, 0), pts = shapes.flatMap((p, i) => scatter(p, Math.max(1, Math.round((n * room[i]) / total)), { gap, seed: s.seed + seed + (i || "") })), c = list(colors), sets = Array.from({ length: groups * c.length }, () => []);
    pts.forEach(([x, y]) => {
      const a = (typeof angle === "function" ? angle(x, y) : angle) + r.range(-jitter, jitter), l = r.range(...len) / 2, w = r.range(...wid), q = Math.cos(a), k = Math.sin(a), b = r.range(-bow, bow) * l * 2;
      sets[Math.floor(r() * groups) * c.length + Math.floor(r() * c.length)].push(limb([[x - q * l, y - k * l], [x - k * b, y + q * b], [x + q * l, y + k * l]], taper ? [w * r.range(0.05, 0.4), w, w * r.range(0.05, 0.3)] : [w * r.range(0.8, 1), w, w * r.range(0.6, 1)], { cap: 0 }));
    });
    sets.forEach((g, i) => g.length && s.wash(g, { color: [c[i % c.length], tint(c[i % c.length], { l: 0.025 })], variation: 0.8, mottle: 0.35, patches: 0, family: 0.05, pooling: 0.12, rough: 0.5, wobble: 2, dry, opacity, seed: seed + i, ...(clip && { within: within ? { all: [shapes, list(within)] } : shapes }), ...(without && { without }) }));
    return s;
  }

  /** A large form painted thick: a pooled coat, loaded strokes along the form, a dark side, then chalk where the light falls.
   *  coat, strokes: colours. angle: the way the form runs, or (x, y) => angle. shade, lit: shapes on the dark and the light side; dark, light: their colours. */
  function model(s, shape, { coat, strokes, light, dark, angle = 0, n = 30, len = [58 * u, 134 * u], wid = [13 * u, 30 * u], lit, shade, seed = "model", press = 0.6, dry = 0.25 } = {}) {
    if (!coat) throw new Error("h.model: coat is required");
    const level = typeof angle === "number", tones = [...list(coat)].sort((p, q) => lab(p) - lab(q));
    s.wash(shape, { color: coat, patches: 0.6, pooling: 0.7, mottle: 1, variation: 1, family: 0.3, rough: 0.5, wobble: 2.6, angle: level ? angle : 0.2, seed: seed + "coat" });
    brush(s, shape, strokes ?? [...tones, tint(tones[0], { l: -0.05 }), tint(tones.at(-1), { l: 0.07 })], { seed: seed + "strokes", n, len, wid, angle, jitter: 0.2, dry, opacity: 0.85 });
    if (shade) { const c = dark ?? tint(tones[0], { l: -0.1 }); s.wash(shade, { color: c, soft: 16, opacity: 0.55, patches: 0, mottle: 1, within: shape, seed: seed + "shade" }); rub(s, shade, c, { seed: seed + "shade chalk", press: 0.5, film: 0.1, within: shape, angle: level ? angle + 0.3 : -0.7 }); }
    if (lit) rub(s, lit, light ?? tint(tones.at(-1), { l: 0.14, c: 0.8 }), { seed: seed + "light chalk", press, film: 0.2, within: shape, angle: level ? angle : 0.1 });
    return s;
  }

  /** One hand-drawn line round a thing painted with model or brush: broken, heavier and lighter, missing the paint a little. A light colour makes a lit edge. */
  const edge = (s, shape, color, o = {}) => s.contour(shape, { color, width: 4.2 * u, vary: 1.5, tooth: 0.6, breaks: 0.3, slip: 4.2 * u, wobble: 3.3 * u, overshoot: 25 * u, ...o });

  /** Large words painted with a wide brush, for a poster, a cover or a title: capitals, digits and punctuation, every stroke laid on its own.
   *  x, y: top left of the box. width: of the box; words wrap there. size: height of a capital; leave it out and the longest line fills the width; a word too long for the width makes it smaller.
   *  "\n" breaks a line. weight: brush width as a share of the size. colors: two or three neighbours. light, chalk: the dry drags and the crayon on top.
   *  under: a dark or pale glow behind the letters, to lift them off a busy place. paint: false, to measure only. Returns { x, y, w, h, size, lines }. */
  function letters(s, words, { x = 0, y = 0, width = W - 2 * x, size, align = "center", leading = 1.24, weight = 0.22, spacing = 0.09, loose: play = 1, colors = ["#f3b63a", "#f9cf62"], light, chalk, under, seed = "letters", paint = true, ...clip } = {}) {
    const glyph = (ch) => { const [base, ...marks] = ch.normalize("NFD"); return { ch, base, marks, g: BRUSH[base] }; };
    const clean = String(words).replace(/[\u2019\u2018]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2013\u2014]/g, "-").replace(/\u2026/g, "...").toUpperCase().normalize("NFC"), missing = [...new Set(clean.replace(/\s/g, ""))].filter((ch) => { const { g, marks } = glyph(ch); return !g || marks.some((m) => !MARKS[m]); });
    if (missing.length) throw new Error("h.letters: no brush form for " + missing.join(" ") + ". It has " + brushLetters + " and the usual accents. Set other scripts as text in a font.");
    const gap = 0.42, step = weight + spacing, wide = (word) => [...word].reduce((n, ch) => n + glyph(ch).g[0] + step, -step), long = (line) => line.reduce((n, word) => n + wide(word) + gap + weight, -gap);
    const given = clean.split("\n").map((l) => l.split(/\s+/).filter(Boolean)).filter((l) => l.length), cap = Math.min(size ?? width / Math.max(...given.map(long)), width / Math.max(...given.flat().map((word) => long([word])))), rows = [];
    for (const words of given) { let row = []; for (const word of words) { if (row.length && long([...row, word]) * cap > width * 1.001) { rows.push(row); row = []; } row.push(word); } rows.push(row); }
    const tall = Math.max(...rows.map(long)) * cap, r = makeRng((s.seed ?? stage.seed) + "/letters/" + seed), first = x + (align === "center" ? (width - tall) / 2 : align === "right" ? width - tall : 0), box = { x: first, y, w: tall, h: cap * (1 + (rows.length - 1) * leading), size: cap, lines: rows.length };
    if (!paint) return box;
    const tones = list(colors), high = light ?? tint([...tones].sort((p, q) => lab(q) - lab(p))[0], { l: 0.09 }), dust = chalk ?? mix(high, "#fffdf6", 0.6); let n = 0;
    rows.forEach((row, line) => {
      let px = x + (align === "center" ? (width - long(row) * cap) / 2 : align === "right" ? width - long(row) * cap : 0) + (weight / 2) * cap;
      for (const word of row) {
        for (const ch of word) {
          const { base, marks, g } = glyph(ch), brushWide = cap * weight * (base === "*" ? 0.5 : "@%#\u20b9&".includes(base) ? 0.72 : 1), [share, ...lines] = g, lw = share * cap, turn = r.range(-0.035, 0.035) * play, top = y + line * leading * cap + r.range(-0.025, 0.025) * cap * play, k = Math.cos(turn), m = Math.sin(turn), id = seed + n + base;
          const inset = weight * 0.42, put = (str) => { const v = str.split(" ").map(Number), pts = []; for (let i = 0; i < v.length; i += 2) { const p = (v[i] / 100 - 0.5) * lw, q = (inset + (v[i + 1] / 100) * (1 - 2 * inset) - 0.5) * cap; pts.push([px + lw / 2 + p * k - q * m, top + cap / 2 + p * m + q * k]); } return curve(pts); };
          const run = [...lines, ...marks.flatMap((q) => list(MARKS[q]))].map((l) => resample(put(l), Math.max(3, cap * 0.05)).pts);
          const along = (pts, off, from, to) => { const c = pts.length, a = Math.floor(c * from); return pts.slice(a, Math.max(a + 3, Math.ceil(c * to))).map(([X, Y], j, all) => { const q = all[Math.min(all.length - 1, j + 1)], o = all[Math.max(0, j - 1)], l = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1; return [X - ((q[1] - o[1]) / l) * off, Y + ((q[0] - o[0]) / l) * off]; }); };
          const touch = run.map((pts, i) => { const [p, q] = [pts[0], pts.at(-1)], run = pts.reduce((n, a, j) => n + (j ? Math.hypot(a[0] - pts[j - 1][0], a[1] - pts[j - 1][1]) : 0), 0); if (run < cap * weight * 0.6) return ellipse((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, brushWide * 0.56, brushWide * 0.5, 0.2); const press = r.range(0.92, 1.08), c = Math.max(1, pts.length - 1); return limb(pts, pts.map((_, j) => { const t = j / c; return brushWide * press * (0.9 + 0.14 * Math.sin(t * 4 + i * 2 + n) + (t < 0.14 ? 0.08 : 0) - (t > 0.85 ? (t - 0.85) * 1.1 : 0)); }), { cap: 0.14 }); });
          const tone = tones.map((_, i) => tones[(i + n) % tones.length]);
          if (under) s.wash(touch, { color: under, soft: cap * 0.09, opacity: 0.6, patches: 0, family: 0, seed: id + "under", ...clip });
          const edges = { rough: 0.4, wobble: Math.min(3.4 * u, cap * 0.012) };
          s.wash(touch, { color: tone[0], family: 0, variation: 0.3, mottle: 0.2, pooling: 0, patches: 0, ...edges, seed: id + "coat", ...clip });   // a first coat, so that nothing shows through
          s.wash(touch, { color: tone, family: 0, variation: 1, mottle: 0.45, pooling: 0.4, patches: 0.35, ...edges, angle: 1.4, seed: id + "coat", ...clip });
          run.forEach((pts, i) => {
            if (pts.length < 5 || pts.length * cap * 0.05 < cap * weight) return;
            const drag = along(pts, r.range(-0.12, 0.12) * brushWide, r.range(0, 0.1), r.range(0.72, 0.96));
            s.wash(limb(drag, drag.map((_, j) => brushWide * (0.62 - (0.3 * j) / drag.length)), { cap: 0 }), { color: high, dry: 0.55, opacity: 0.85, pooling: 0, patches: 0, family: 0, rough: 1, wobble: Math.min(4 * u, cap * 0.02), seed: id + "drag" + i, within: touch });
            if (cap > 50 * u) s.stroke({ closed: false, pts: along(pts, r.pick([-1, 1]) * brushWide * r.range(0.2, 0.36), r.range(0.05, 0.3), r.range(0.6, 0.95)) }, { color: dust, width: brushWide * r.range(0.14, 0.24), pressure: 0.6, tooth: 1, taper: 0.5, wobble: 2 * u, seed: id + "crayon" + i, ...clip });
          });
          px += lw + step * cap; n++;
        }
        px += (gap - spacing) * cap;
      }
    });
    return box;
  }

  /** Paint for one thing: an opaque value brushed along the form, laid a little off its drawn place. */
  function body(s, parts, c, { seed, angle, light, clip, plain }) {
    const b = bounds(parts), low = Math.min(b.w, b.h), r = rngOf(s, seed + "off"), off = Math.min(4 * u, low * 0.03), dx = r.range(-1, 1) * off, dy = r.range(-1, 1) * off;
    const laid = parts.map((p) => ({ closed: true, pts: p.pts.map(([x, y]) => [x + dx, y + dy]) }));
    laid.forEach((p, i) => s.wash(p, { color: c, family: plain ? 0 : 0.08, patches: plain ? 0 : 0.4, pooling: plain ? 0.15 : 0.35, rough: 0.55, mottle: plain ? 0.3 : 0.8 * cloudy(c), variation: plain ? 0.35 : 0.6, wobble: Math.min(5 * u, low * 0.03), angle, opacity: 1, seed: seed + "body" + i, ...clip }));
    if (plain || low <= 40 * u) return;
    const pale = light || tint([...c].sort((p, q) => lab(q) - lab(p))[0], { l: 0.07, c: 0.7 });
    s.scumble(laid, { color: [pale, ...c], count: 7, size: [low * 0.18, low * 0.75], dry: 0.95, softness: 0.25, angle, spread: 0.4, opacity: 0.8, seed: seed + "brush", ...clip, within: laid });
    if (low > 90 * u) brush(s, laid, [...c, pale, tint([...c].sort((p, q) => lab(p) - lab(q))[0], { l: -0.05 })], { seed: seed + "strokes", n: Math.round(clamp((b.w * b.h) / (low * low), 1, 3) * 14), len: [low * 0.22, low * 0.6], wid: [low * 0.035, low * 0.09], angle, jitter: 0.22, dry: 0.35, opacity: 0.7, taper: true, groups: 1, ...clip });
    if (light === false) return;
    const top = blob([[b.x + b.w * 0.18, b.y + b.h * 0.05], [b.x + b.w * 0.7, b.y], [b.x + b.w * 0.8, b.y + b.h * 0.24], [b.x + b.w * 0.3, b.y + b.h * 0.34]]);
    rub(s, top, pale, { seed: seed + "light", angle, press: 0.6, film: 0.25, ...clip, within: laid });
  }

  /** Everything that is not the hero: furniture, houses, cars, trees, passers-by. Paint and a little chalk, no outline. */
  function thing(s, shapes, color, { seed = "thing", angle = -0.5, light, within, without } = {}) {
    body(s, list(shapes), list(color), { seed, angle, light, clip: { ...(within && { within }), ...(without && { without }) } });
    return s;
  }

  /** The thing the picture is about. Paint, shade scribbled on one side in the line's own colour, and a line drawn fast over
   *  it: heavy on the shaded side, missing or barely there where the light falls, off the paint, gone over in places.
   *  line: a darker shade of the thing's own colour unless you give one.
   *  plain: calm paint without patches or chalk, for faces and skin.
   *  free: how loose the line is; 0.4 for a face, a hand or a machine. open: shapes where the line is left out, such as where an arm joins a body. */
  function subject(s, shapes, { color, line, light, shade = [], inner = [], open = [], seed = "subject", angle = -1, width = 4.6 * u, free = 1, plain = false, halo, within, without } = {}) {
    const parts = list(shapes), b = bounds(parts), low = Math.min(b.w, b.h), clip = { ...(within && { within }), ...(without && { without }) }, r = rngOf(s, seed + "line");
    if (!color) throw new Error("h.subject: color is required");
    line ??= ownLine(color);
    body(s, parts, list(color), { seed, angle, light, clip, plain });
    list(shade).forEach((z, i) => {
      s.wash(z, { color: line, soft: Math.min(22 * u, low * 0.08), opacity: 0.13, patches: 0, pooling: 0, within: parts, seed: seed + "tone" + i });
      s.hatch(z, { color: line, within: parts, width: width * 1.7, spacing: width * 1.05, angle: angle + 0.12 * (i % 3), pressure: 0.46, tooth: 1, jitter: 0.9, fade: 0.9, bend: 0.08, seed: seed + "shade" + i });
    });
    const gaps = [...list(open), ...list(without ?? [])], small = low < 90 * u, how = { color: line, vary: 1.5, tooth: 0.42, ...(within && { within }) };
    if (!small) for (let i = 0, n = 2 + Math.round(r() * 2); i < n; i++) {
      const p = r.pick(parts).pts, [x, y] = p[Math.floor(r() * p.length)], away = Math.hypot((x - b.cx) / b.w, (y - b.cy) / b.h);
      if (y < b.cy + b.h * 0.15 && away > 0.2) gaps.push(ellipse(x, y, low * r.range(0.06, 0.13), low * r.range(0.05, 0.1)));
    }
    s.contour(parts, { ...how, width: small ? Math.min(width, 3.2 * u) : width, breaks: small ? 0.05 : 0.2, slip: free * (small ? 1.6 * u : width * 1.3), wobble: free * (small ? 1.4 * u : 5.5 * u), overshoot: 40 * u, ...(halo && { halo }), ...(gaps.length && { without: gaps }), seed: seed + "line" });
    if (!small && free > 0.5) s.contour(parts, { ...how, width: width * 0.5, pressure: 0.6, tooth: 0.85, breaks: 0.6, slip: free * width * 2.2, wobble: free * 8 * u, overshoot: 0, ...(gaps.length && { without: gaps }), seed: seed + "again" });
    if (list(inner).length) s.stroke(inner, { color: line, width: width * 0.85, tooth: 0.42, taper: 0.8, seed: seed + "inner" });
    return s;
  }

  /** An arm with its hand, joined: skin from the elbow to the fingertips in one outline, then the sleeve over it.
   *  joints: shoulder, elbow, wrist. sleeve: its colours, or leave it out for a bare arm. cuff: how far down the forearm it reaches.
   *  Paint a held thing first, through the `grip` that mitten() gives, then the arm over it. Returns the mitten. */
  function arm(s, [shoulder, elbow, wrist], { color, line, sleeve, size = 60 * u, pose, turn, flip, width = size * 0.4, cuff = 0.75, seed = "arm", ...o } = {}) {
    const m = mitten(elbow, wrist, { size, pose, turn, flip, width }), how = { line, free: 0.4, light: false, ...o }, end = [mix2(elbow[0], wrist[0], cuff), mix2(elbow[1], wrist[1], cuff)], w = width * (sleeve ? 1.75 : 1.35);
    const upper = limb(sleeve ? [shoulder, elbow, end] : [shoulder, elbow, [mix2(elbow[0], wrist[0], 0.4), mix2(elbow[1], wrist[1], 0.4)]], sleeve ? [w * 1.2, w * 1.05, w * 0.95] : [w, w * 0.95, width * 1.15]), open = ellipse(shoulder[0], shoulder[1], w * 0.8, w * 0.8);
    if (sleeve) { subject(s, m.shape, { ...how, plain: true, color, inner: m.lines, seed: seed + "hand" }); subject(s, upper, { ...how, color: sleeve, light: undefined, open, seed: seed + "sleeve" }); }
    else subject(s, union([upper, m.shape]), { ...how, plain: true, color, inner: m.lines, open, seed: seed + "hand" });
    return m;
  }

  /** The last layer: chalk dragged fast across finished shapes and their edges, so that nothing sits in its own box.
   *  Give it the direction the picture moves in, and one to three colours already used. keep: shapes to stay clear, such as a face. */
  function sweep(s, line, colors, { seed = "sweep", count = 5, spread = 90 * u, press = 0.45, keep } = {}) {
    const r = rngOf(s, seed), pts = resample(line, 8 * u).pts, clip = keep ? { without: keep } : {};
    for (let i = 0; i < count; i++) {
      const from = Math.floor(r.range(0, 0.55) * pts.length), to = Math.min(pts.length, from + Math.max(4, Math.floor(r.range(0.25, 0.5) * pts.length))), off = r.range(-1, 1) * spread, run = pts.slice(from, to);
      if (run.length < 3) continue;
      const near = run.map(([x, y], k) => { const q = run[Math.min(run.length - 1, k + 1)], o = run[Math.max(0, k - 1)], l = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1; return [x - ((q[1] - o[1]) / l) * off, y + ((q[0] - o[0]) / l) * off]; });
      const lines = Array.from({ length: 2 + Math.floor(r() * 4) }, (_, k) => ({ closed: false, pts: near.slice(Math.floor(r() * near.length * 0.25)).map(([x, y]) => [x, y + k * r.range(9, 13) * u]) })).filter((l) => l.pts.length > 2);
      s.stroke(lines, { color: r.pick(list(colors)), width: r.range(5, 10) * u, pressure: press * r.range(0.8, 1.25), tooth: 1, taper: 0.7, wobble: 5 * u, seed: seed + i, ...clip });
    }
    return s;
  }

  /** A few thick touches in uneven clumps, with chalk of the same colour rubbed under some of them. */
  function touches(s, line, count, color, { seed = "touches", size = [8 * u, 24 * u], spread = 24 * u, chalk = true, ...clip } = {}) {
    const r = rngOf(s, seed), pts = resample(line, 4 * u).pts, clumps = Array.from({ length: Math.max(1, Math.round(count / 5)) }, () => r()), at = [];
    for (let i = 0; i < count; i++) { const t = clamp(r.pick(clumps) + r.range(-0.12, 0.12)), p = pts[Math.round(t * (pts.length - 1))]; at.push([p[0] + r.range(-1, 1) * spread * 1.6, p[1] + r.range(-1, 1) * spread]); }
    if (chalk) clumps.forEach((t, i) => { const p = pts[Math.round(t * (pts.length - 1))], k = spread * r.range(1.4, 2.6); rub(s, blob([[p[0] - k * 1.7, p[1]], [p[0], p[1] - k * 0.6], [p[0] + k * 1.7, p[1] - k * 0.1], [p[0] + k * 0.3, p[1] + k * 0.6]]), list(color)[i % list(color).length], { seed: seed + "rub" + i, angle: r.range(-0.9, 0.3), press: 0.42, film: 0, ...clip }); });
    return s.dabs(at, { color, size, tooth: 0.22, seed: seed + "dabs", ...clip });
  }

  return { u, bare, ground, brush, model, edge, letters, rub, light, thing, subject, arm, loose, touches, sweep };
}
