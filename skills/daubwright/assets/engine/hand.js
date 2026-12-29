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
   *  strokes and drags show, for ground underfoot, rough water, foliage. angle: the way the brush went. */
  function ground(s, shape, colors, { seed = "ground", angle = 0, busy = 0.25, chalk = busy < 0.5 ? 0.3 : 0.5, within, without } = {}) {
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
    const spots = scatter({ pts: shape.pts, closed: true }, Math.round(chalk * (7 + busy * 16)), { gap: low * 0.2, seed: stage.seed + seed + "chalk" });
    spots.forEach(([x, y], i) => {
      const long = low * r.range(0.25, 0.62), wide = long * r.range(0.2, 0.5), a = angle + r.range(-0.5, 0.5), q = Math.cos(a), k = Math.sin(a), near = [...c].sort(() => r() - 0.5)[0];
      const at = (p, v) => [x + p * long * q - v * wide * k, y + p * long * k + v * wide * q];
      rub(s, blob([at(-0.6, -0.2), at(-0.1, -0.6), at(0.6, -0.3), at(0.5, 0.4), at(-0.2, 0.5)]), i % 3 === 0 ? mix(near, dark, 0.7) : mix(near, pale, 0.75), { seed: seed + "rub" + i, angle: a + r.range(-0.25, 0.25), press: r.range(0.4, 0.62), film: 0.14, ...inner, ...clip });
    });
    return s;
  }

  /** Paint for one thing: an opaque value brushed along the form, laid a little off its drawn place. */
  function body(s, parts, c, { seed, angle, light, clip, plain }) {
    const b = bounds(parts), low = Math.min(b.w, b.h), r = rngOf(s, seed + "off"), off = Math.min(4 * u, low * 0.03), dx = r.range(-1, 1) * off, dy = r.range(-1, 1) * off;
    const laid = parts.map((p) => ({ closed: true, pts: p.pts.map(([x, y]) => [x + dx, y + dy]) }));
    laid.forEach((p, i) => s.wash(p, { color: c, family: plain ? 0 : 0.08, patches: plain ? 0 : 0.4, pooling: plain ? 0.15 : 0.35, rough: 0.55, mottle: plain ? 0.3 : 0.8 * cloudy(c), variation: plain ? 0.35 : 0.6, wobble: Math.min(5 * u, low * 0.03), angle, opacity: 1, seed: seed + "body" + i, ...clip }));
    if (plain || low <= 40 * u) return;
    const pale = light || tint([...c].sort((p, q) => lab(q) - lab(p))[0], { l: 0.07, c: 0.7 });
    s.scumble(laid, { color: [pale, ...c], count: 7, size: [low * 0.18, low * 0.75], dry: 0.95, softness: 0.25, angle, spread: 0.4, opacity: 0.8, seed: seed + "brush", ...clip, within: laid });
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

  return { u, bare, ground, rub, light, thing, subject, arm, loose, touches, sweep };
}
