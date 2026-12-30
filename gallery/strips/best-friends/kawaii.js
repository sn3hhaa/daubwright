// engine/src/errors.ts
var DaubwrightError = class extends Error {
  code;
  constructor(code, message) {
    super(message);
    this.name = "DaubwrightError";
    this.code = code;
  }
};
var bad = (message) => {
  throw new DaubwrightError("bad-argument", message);
};

// engine/src/math.ts
var TAU = Math.PI * 2;
var clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
var lerp = (a, b, t) => a + (b - a) * t;
function hashSeed(value) {
  const s = String(value);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 15;
  h = Math.imul(h, 2246822507);
  h ^= h >>> 13;
  return h >>> 0;
}
function makeRng(seed) {
  let a = hashSeed(seed);
  const next = (() => {
    a = a + 1831565813 >>> 0;
    let t = a;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  });
  next.range = (lo, hi) => lo + (hi - lo) * next();
  next.pick = (list) => list[Math.floor(next() * list.length)];
  next.sign = () => next() < 0.5 ? -1 : 1;
  return next;
}

// engine/src/colour.ts
function hexToRgb(hex) {
  const m = typeof hex === "string" ? /^#([0-9a-f]{6})$/i.exec(hex) : null;
  if (!m) return bad("colour must be #rrggbb, got " + JSON.stringify(hex));
  const v = parseInt(m[1], 16);
  return [(v >> 16) / 255, (v >> 8 & 255) / 255, (v & 255) / 255];
}
var toLin = (c) => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
var toSrgb = (c) => c <= 31308e-7 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055;
function toLab(hex) {
  const [r, g, b] = hexToRgb(hex).map(toLin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
function labToRgb([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map((v) => clamp(toSrgb(clamp(v))));
}
var labToHex = (lab) => "#" + labToRgb(lab).map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("");
function tint(hex, { l = 0, c = 1, h = 0 } = {}) {
  const [L, a, b] = toLab(hex), C = Math.hypot(a, b) * c, H = Math.atan2(b, a) + h * Math.PI / 180;
  return labToHex([clamp(L + l), C * Math.cos(H), C * Math.sin(H)]);
}

// engine/src/shapes.ts
function checkPoints(points, who) {
  if (!Array.isArray(points) || points.length < 2) bad(who + ": needs at least 2 points");
  for (const p of points) {
    if (!Array.isArray(p) || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) {
      bad(who + ": bad point " + JSON.stringify(p) + ", expected [x, y] or [x, y, 1] for a corner");
    }
  }
}
function curve(points, { closed = false, steps = 14 } = {}) {
  checkPoints(points, "curve");
  const n = points.length, out = [];
  const at = (i) => closed ? points[(i + n) % n] : points[clamp(i, 0, n - 1)];
  const spans = closed ? n : n - 1;
  for (let i = 0; i < spans; i++) {
    const p1 = at(i), p2 = at(i + 1);
    const p0 = p1[2] ? p1 : at(i - 1), p3 = p2[2] ? p2 : at(i + 2);
    const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const reach = (a, b) => Math.min(1, len / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1) * 1.6);
    const k1 = reach(p0, p2) / 6, k2 = reach(p1, p3) / 6;
    const c1 = [p1[0] + (p2[0] - p0[0]) * k1, p1[1] + (p2[1] - p0[1]) * k1];
    const c2 = [p2[0] - (p3[0] - p1[0]) * k2, p2[1] - (p3[1] - p1[1]) * k2];
    for (let s = 0; s < steps; s++) {
      const t = s / steps, u = 1 - t;
      out.push([
        u * u * u * p1[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p2[0],
        u * u * u * p1[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p2[1]
      ]);
    }
  }
  if (!closed) out.push([points[n - 1][0], points[n - 1][1]]);
  return { pts: out, closed };
}
function poly(points, { round = 0 } = {}) {
  checkPoints(points, "poly");
  if (!round) return { pts: points.map((p) => [p[0], p[1]]), closed: true };
  const n = points.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = points[(i + n - 1) % n], b = points[i], c = points[(i + 1) % n];
    const la = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, lc = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1;
    const ra = Math.min(round, la / 2) / la, rc = Math.min(round, lc / 2) / lc;
    const s = [lerp(b[0], a[0], ra), lerp(b[1], a[1], ra)], e = [lerp(b[0], c[0], rc), lerp(b[1], c[1], rc)];
    for (let k = 0; k <= 6; k++) {
      const t = k / 6, u = 1 - t;
      out.push([u * u * s[0] + 2 * u * t * b[0] + t * t * e[0], u * u * s[1] + 2 * u * t * b[1] + t * t * e[1]]);
    }
  }
  return { pts: out, closed: true };
}
var rect = (x, y, w, h, opts) => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], opts);
var numbers = (who, values) => {
  for (const [k, v] of Object.entries(values)) if (!Number.isFinite(v)) bad(who + ": " + k + " must be a number, got " + v);
};
function ellipse(cx, cy, rx, ry = rx, rotate = 0) {
  numbers("ellipse", { cx, cy, rx, ry, rotate });
  const n = Math.max(24, Math.ceil(Math.sqrt(Math.max(rx, ry)) * 6)), c = Math.cos(rotate), s = Math.sin(rotate), pts = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU, x = Math.cos(a) * rx, y = Math.sin(a) * ry;
    pts.push([cx + x * c - y * s, cy + x * s + y * c]);
  }
  return { pts, closed: true };
}
function limb(spine, widths, { cap = 0.5 } = {}) {
  checkPoints(spine, "limb");
  const w = typeof widths === "number" ? spine.map(() => widths) : widths;
  if (w.length !== spine.length) bad("limb: " + spine.length + " spine points but " + w.length + " widths");
  const steps = 14, mid = curve(spine, { steps }).pts, left = [], right = [], spread = [];
  const m = mid.length, normal = (i) => {
    const a = mid[Math.max(0, i - 1)], b = mid[Math.min(m - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
  };
  for (let i = 0; i < m; i++) {
    const f = i / (m - 1) * (w.length - 1), k = Math.min(w.length - 2, Math.floor(f)), t = f - k;
    const hw = lerp(w[k], w[k + 1], t * t * (3 - 2 * t)) / 2, n = normal(i);
    spread.push(hw * 2);
    left.push([mid[i][0] + n[0] * hw, mid[i][1] + n[1] * hw]);
    right.push([mid[i][0] - n[0] * hw, mid[i][1] - n[1] * hw]);
  }
  const round = (i, dir, hw) => {
    const n = normal(i), tx = n[1] * dir, ty = -n[0] * dir, pts = [];
    for (let k = 1; k < 8; k++) {
      const a = k / 8 * Math.PI, c = Math.cos(a) * dir, s = Math.sin(a) * cap * 2;
      pts.push([mid[i][0] + (n[0] * c + tx * s) * hw, mid[i][1] + (n[1] * c + ty * s) * hw]);
    }
    return pts;
  };
  const end = round(m - 1, 1, w[w.length - 1] / 2), start = round(0, -1, w[0] / 2);
  return { pts: [...left, ...end, ...right.reverse(), ...start], closed: true, spine: mid, spread };
}

// engine/src/library/comic.ts
var GLYPHS = {
  A: [0.62, "0 1 .31 0 .62 1", ".13 .64 .5 .64"],
  B: [0.56, "0 0 0 1", "~0 0 .42 .05 .44 .38 0 .47", "~0 .47 .54 .55 .52 .95 0 1"],
  C: [0.6, "~.58 .16 .3 0 .02 .3 .04 .78 .32 1 .6 .84"],
  D: [0.62, "0 0 0 1", "~0 0 .5 .1 .62 .5 .48 .92 0 1"],
  E: [0.5, ".5 0 0 0 0 1 .5 1", "0 .48 .4 .48"],
  F: [0.48, ".48 0 0 0 0 1", "0 .48 .38 .48"],
  G: [0.64, "~.6 .16 .32 0 .02 .3 .05 .8 .34 1 .62 .86", ".62 .9 .62 .54 .36 .54"],
  H: [0.6, "0 0 0 1", ".6 0 .6 1", "0 .5 .6 .5"],
  I: [0.12, ".06 0 .06 1"],
  J: [0.44, "~.42 0 .42 .5 .4 .86 .2 1 0 .82"],
  K: [0.56, "0 0 0 1", ".54 0 0 .56", ".17 .42 .56 1"],
  L: [0.46, "0 0 0 1 .46 1"],
  M: [0.76, "0 1 .06 0 .38 .66 .7 0 .76 1"],
  N: [0.62, "0 1 0 0 .62 1 .62 0"],
  O: [0.66, "~.33 0 .04 .2 0 .55 .1 .9 .36 1 .62 .8 .66 .4 .56 .1 .33 0"],
  P: [0.54, "0 1 0 0", "~0 0 .48 .06 .52 .4 0 .54"],
  Q: [0.68, "~.33 0 .04 .2 0 .55 .1 .9 .36 1 .62 .8 .66 .4 .56 .1 .33 0", ".42 .72 .7 1.08"],
  R: [0.58, "0 1 0 0", "~0 0 .48 .06 .5 .4 0 .52", ".2 .52 .58 1"],
  S: [0.52, "~.5 .14 .26 0 .03 .2 .14 .42 .4 .54 .5 .78 .28 1 0 .86"],
  T: [0.58, "0 0 .58 0", ".29 0 .29 1"],
  U: [0.6, "~0 0 .01 .6 .1 .92 .32 1 .54 .9 .6 .6 .6 0"],
  V: [0.6, "0 0 .3 1 .6 0"],
  W: [0.84, "0 0 .2 1 .42 .34 .64 1 .84 0"],
  X: [0.58, "0 0 .58 1", ".58 0 0 1"],
  Y: [0.56, "0 0 .28 .5 .56 0", ".28 .5 .28 1"],
  Z: [0.56, "0 0 .56 0 0 1 .56 1"],
  0: [0.54, "~.27 0 .02 .3 .04 .8 .27 1 .5 .75 .52 .25 .27 0"],
  1: [0.24, "0 .2 .18 0 .18 1"],
  2: [0.5, "~.02 .22 .2 0 .46 .14 .42 .42 .02 1", ".02 1 .5 1"],
  3: [0.5, "~.02 .1 .3 0 .46 .2 .2 .46", "~.2 .46 .52 .6 .44 .94 .2 1 0 .88"],
  4: [0.54, ".4 1 .4 0 0 .68 .54 .68"],
  5: [0.5, ".46 0 .06 0 .04 .42", "~.04 .42 .4 .4 .5 .7 .3 1 0 .9"],
  6: [0.5, "~.42 0 .08 .4 .02 .8 .26 1 .5 .8 .36 .52 .04 .66"],
  7: [0.5, "0 0 .5 0 .16 1"],
  8: [0.5, "~.25 0 .04 .2 .25 .46 .5 .76 .25 1 0 .76 .25 .46 .46 .2 .25 0"],
  9: [0.5, "~.48 .34 .22 .5 .02 .26 .24 0 .48 .2 .44 .7 .16 1"],
  ".": [0.1, ".04 .97 .07 1"],
  ",": [0.12, ".08 .93 .02 1.14"],
  "!": [0.12, ".06 0 .06 .68", ".05 .97 .07 1"],
  "?": [0.46, "~.02 .18 .22 0 .45 .18 .24 .46 .22 .68", ".21 .97 .23 1"],
  "'": [0.1, ".06 0 .04 .22"],
  '"': [0.26, ".05 0 .04 .22", ".2 0 .19 .22"],
  "-": [0.34, "0 .55 .34 .53"],
  ":": [0.1, ".04 .4 .06 .43", ".04 .94 .06 .97"],
  "&": [0.6, "~.58 1 .1 .3 .24 0 .4 .2 .06 .66 .16 1 .42 .9 .58 .56"],
  "(": [0.22, "~.2 -.05 .02 .5 .2 1.05"],
  ")": [0.22, "~.02 -.05 .2 .5 .02 1.05"]
};
var letters = Object.keys(GLYPHS).join("");

// engine/src/booth/stickers.ts
var DARK = "#4a2f33";
var pairs = (xy) => xy.reduce((s, v, i) => i % 2 ? (s.push([xy[i - 1], v]), s) : s, []);
function paintSticker(layer, draw, r, seed, colours = []) {
  const c = layer.width / 2, pt = ([x, y]) => [c + x * r, c + y * r], under = [];
  let n = 0, looking = true;
  const pen = {
    layer,
    unit: r,
    accent: (own, k = 0) => colours[k] ?? own,
    blob: (...xy) => curve(pairs(xy).map(pt), { closed: true }),
    shape: (...xy) => poly(pairs(xy).map(pt), { round: r * 0.08 }),
    round: (x, y, rx, ry = rx, turn = 0) => {
      const [X, Y] = pt([x, y]);
      return ellipse(X, Y, rx * r, ry * r, turn);
    },
    fill(shape, color, line = true) {
      if (looking) {
        under.push(shape);
        return;
      }
      const s = seed + n++, rng = makeRng(s), a = rng.range(-0.9, -0.5);
      layer.wash(shape, { color: [tint(color, { l: -0.06, c: 1.1 }), color, tint(color, { l: 0.05, c: 0.9 })], variation: 1, patches: 0.6, pooling: 0.35, mottle: 0.5, wobble: r * 0.012, rough: 0.35, seed: s });
      const xs = shape.pts.map((q) => q[0]), ys = shape.pts.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), w = x1 - x0, h = y1 - y0;
      if (Math.min(w, h) > r * 0.45) for (let k = 0; k < 2; k++) {
        const X = x0 + w * rng.range(0.22, 0.42), Y = y0 + h * (0.3 + 0.16 * k), long = w * rng.range(0.16, 0.28);
        layer.stroke(curve([[X, Y], [X + long * 0.5, Y + long * 0.5 * Math.sin(a)], [X + long, Y + long * Math.sin(a) * 0.8]]), { color: tint(color, { l: 0.13, c: 0.6 }), width: r * 0.09, tooth: 1, pressure: 0.6, taper: 0.6, opacity: 0.8, within: shape, seed: s + "chalk" + k });
      }
      if (line) layer.contour(shape, { color: tint(color, { l: -0.27, c: 1.15 }), width: r * 0.048, opacity: 0.92, wobble: r * 0.012, breaks: 0.05, overshoot: 0, vary: 0.6, seed: s + "line" });
    },
    line(xy, color, width = 0.05) {
      if (looking) return;
      layer.contour(curve(pairs(xy).map(pt)), { color, width: r * width, wobble: r * 8e-3, overshoot: 0, breaks: 0, seed: seed + n++ });
    },
    dot(x, y, q, color) {
      if (looking) return;
      layer.wash(pen.round(x, y, q, q * 1.1), { color, variation: 0.2, patches: 0, pooling: 0, rough: 0.2, wobble: r * 6e-3, seed: seed + n++ });
    },
    face(x, y, z = 1) {
      for (const d of [-1, 1]) {
        pen.dot(x + d * 0.26 * z, y, 0.06 * z, DARK);
        if (!looking) layer.wash(pen.round(x + d * 0.42 * z, y + 0.15 * z, 0.11 * z, 0.07 * z), { color: "#f28a96", opacity: 0.75, soft: r * 0.03, seed: seed + n++ });
      }
      pen.line([x - 0.09 * z, y + 0.09 * z, x - 0.045 * z, y + 0.14 * z, x, y + 0.09 * z, x + 0.045 * z, y + 0.14 * z, x + 0.09 * z, y + 0.09 * z], DARK, 0.042 * z);
    }
  };
  draw(pen);
  looking = false;
  if (under.length) layer.wash([...under, ...under.map((s) => limb([...s.pts, s.pts[0], s.pts[1] ?? s.pts[0]], r * 0.2))], { color: "#fffaf0", variation: 0.15, patches: 0, pooling: 0, mottle: 0.2, wobble: r * 0.02, rough: 0.5, seed: seed + "scrap" });
  draw(pen);
}
var PINK = "#f07f97";
var petal = (p, x, y, r, color) => {
  for (let k = 0; k < 5; k++) {
    const a = k / 5 * Math.PI * 2 - Math.PI / 2;
    p.fill(p.round(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.42, r * 0.36, a), color);
  }
  p.fill(p.round(x, y, r * 0.3), "#f6c344");
};
var love = (p, x, y, s, color) => p.fill(p.blob(x, y + s * 0.85, x - s * 0.62, y + s * 0.3, x - s * 0.92, y - s * 0.22, x - s * 0.66, y - s * 0.68, x - s * 0.24, y - s * 0.62, x, y - s * 0.3, x + s * 0.24, y - s * 0.62, x + s * 0.66, y - s * 0.68, x + s * 0.92, y - s * 0.22, x + s * 0.62, y + s * 0.3), color);
var ribbon = (p, x, y, s, color) => {
  p.fill(p.blob(x, y, x - s * 0.4, y - s * 0.52, x - s * 0.95, y - s * 0.5, x - s * 0.9, y + s * 0.42, x - s * 0.4, y + s * 0.36), color);
  p.fill(p.blob(x, y, x + s * 0.4, y - s * 0.52, x + s * 0.95, y - s * 0.5, x + s * 0.9, y + s * 0.42, x + s * 0.4, y + s * 0.36), color);
  p.fill(p.round(x, y, s * 0.2, s * 0.24), color);
};
var spikes = (n, deep) => Array.from({ length: n * 2 }, (_, k) => {
  const a = k / (n * 2) * Math.PI * 2 - Math.PI / 2, r = k % 2 ? deep : 0.95;
  return [Math.cos(a) * r, Math.sin(a) * r];
}).flat();
var CATS = "#f4c58a";
var stickers = {
  bunny(p) {
    for (const d of [-1, 1]) {
      p.fill(p.round(d * 0.3, -0.52, 0.18, 0.44, d * 0.14), "#fbeee6");
      p.fill(p.round(d * 0.3, -0.5, 0.08, 0.28, d * 0.14), "#f7a8b4", false);
    }
    p.fill(p.blob(0, -0.24, 0.52, -0.1, 0.74, 0.32, 0.5, 0.78, 0, 0.88, -0.5, 0.78, -0.74, 0.32, -0.52, -0.1), "#fbeee6");
    p.face(0, 0.34, 1.05);
    ribbon(p, 0.44, -0.14, 0.3, p.accent(PINK));
  },
  bear(p) {
    for (const d of [-1, 1]) {
      p.fill(p.round(d * 0.56, -0.5, 0.28), "#c98d5c");
      p.fill(p.round(d * 0.56, -0.48, 0.14), "#eebd98", false);
    }
    p.fill(p.blob(0, -0.62, 0.6, -0.42, 0.84, 0.1, 0.6, 0.66, 0, 0.82, -0.6, 0.66, -0.84, 0.1, -0.6, -0.42), "#c98d5c");
    p.fill(p.round(0, 0.3, 0.32, 0.24), "#f3d9bb", false);
    p.face(0, 0.1, 1.15);
    p.dot(0, 0.18, 0.075, DARK);
  },
  cat(p) {
    p.fill(p.blob(0, -0.46, 0.34, -0.5, 0.66, -0.88, 0.76, -0.3, 0.86, 0.2, 0.56, 0.68, 0, 0.8, -0.56, 0.68, -0.86, 0.2, -0.76, -0.3, -0.66, -0.88, -0.34, -0.5), CATS);
    for (const x of [-0.14, 0, 0.14]) p.line([x, -0.42, x * 0.8, -0.2], "#a8662c", 0.07);
    p.face(0, 0.12, 1.15);
    for (const d of [-1, 1]) for (const y of [0.24, 0.38]) p.line([d * 0.6, y, d * 0.95, y + (y - 0.3) * 0.7], "#a8662c", 0.03);
  },
  boba(p) {
    p.line([0.1, -0.5, 0.3, -0.95], p.accent(PINK), 0.13);
    p.fill(p.shape(-0.52, -0.42, 0.52, -0.42, 0.38, 0.9, -0.38, 0.9), "#d9a878");
    for (const [x, y] of [[-0.24, 0.72], [0.02, 0.76], [0.25, 0.7], [-0.12, 0.54], [0.14, 0.55], [-0.3, 0.52], [0.32, 0.5]]) p.dot(x, y, 0.085, "#4c2c26");
    p.fill(p.shape(-0.62, -0.58, 0.62, -0.58, 0.58, -0.36, -0.58, -0.36), "#fbeee6");
    p.face(0, 0.06, 0.85);
  },
  strawberry(p) {
    p.fill(p.blob(0, 0.92, -0.5, 0.45, -0.74, -0.12, -0.46, -0.5, 0, -0.42, 0.46, -0.5, 0.74, -0.12, 0.5, 0.45), "#e9505a");
    p.fill(p.shape(0, -0.92, 0.12, -0.6, 0.55, -0.66, 0.3, -0.36, 0.1, -0.22, 0, -0.36, -0.1, -0.22, -0.3, -0.36, -0.55, -0.66, -0.12, -0.6), "#6fae5b");
    for (const [x, y] of [[-0.44, -0.14], [0.44, -0.14], [-0.3, 0.42], [0.3, 0.42], [0, 0.62], [0, -0.1]]) p.dot(x, y, 0.035, "#ffe3a0");
    p.face(0, 0.12, 0.9);
  },
  cherries(p) {
    p.line([-0.42, 0.2, -0.24, -0.4, 0.2, -0.85], "#6c8f45", 0.07);
    p.line([0.42, 0.26, 0.38, -0.3, 0.2, -0.85], "#6c8f45", 0.07);
    p.fill(p.blob(0.2, -0.82, 0.56, -0.98, 0.94, -0.72, 0.58, -0.56), "#7dba63");
    p.fill(p.round(-0.42, 0.46, 0.42), "#d93f52");
    p.fill(p.round(0.44, 0.5, 0.4), "#e0485a");
    p.face(-0.42, 0.44, 0.62);
    p.face(0.44, 0.48, 0.6);
  },
  cloud(p) {
    p.fill(p.blob(-0.8, 0.4, -0.96, 0.05, -0.62, -0.2, -0.42, -0.55, 0.02, -0.6, 0.32, -0.36, 0.72, -0.3, 0.95, 0.08, 0.78, 0.42, 0, 0.5), p.accent("#cfe6f5", 1));
    p.face(0, 0.02, 1);
  },
  star(p) {
    p.fill(p.shape(...spikes(5, 0.52)), "#f8cf57");
    p.face(0, 0.04, 0.9);
  },
  heart(p) {
    love(p, 0, 0, 0.98, p.accent(PINK));
  },
  bow(p) {
    p.fill(p.shape(-0.08, 0.1, -0.5, 0.86, -0.2, 0.8, 0.02, 0.3), p.accent(PINK));
    p.fill(p.shape(0.08, 0.1, 0.5, 0.86, 0.2, 0.8, -0.02, 0.3), p.accent(PINK));
    ribbon(p, 0, -0.08, 0.98, p.accent(PINK));
  },
  flower(p) {
    petal(p, 0, 0, 0.9, p.accent("#f6a5b6"));
  },
  daisy(p) {
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * Math.PI * 2;
      p.fill(p.round(Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0.34, 0.17, a), "#fdf4e3");
    }
    p.fill(p.round(0, 0, 0.3), "#f2b83c");
  },
  leaf(p) {
    p.fill(p.blob(-0.8, 0.7, -0.66, -0.1, 0.1, -0.72, 0.86, -0.78, 0.7, 0, 0, 0.62), "#7fae6a");
    p.line([-0.9, 0.84, -0.2, 0.14, 0.6, -0.54], "#4d7a42", 0.05);
  },
  tulip(p) {
    p.line([0, 0.05, 0.03, 0.95], "#5f9150", 0.09);
    p.fill(p.blob(0.03, 0.85, 0.3, 0.3, 0.62, 0.14, 0.5, 0.6), "#7fae6a");
    p.fill(p.blob(0, 0.2, -0.42, 0, -0.46, -0.78, -0.2, -0.46, 0, -0.92, 0.2, -0.46, 0.46, -0.78, 0.42, 0), p.accent("#ee7f6d"));
  },
  moon(p) {
    p.fill(p.blob(0.24, -0.92, -0.52, -0.66, -0.86, 0.02, -0.5, 0.7, 0.24, 0.9, 0.6, 0.66, 0.02, 0.44, -0.16, 0, 0, -0.5), "#f6d778");
  },
  planet(p) {
    p.fill(p.round(0, 0, 0.6), p.accent("#e98f7a"));
    p.line([-0.42, -0.14, 0, -0.06, 0.46, -0.2], "#fbe0c8", 0.09);
    p.line([-0.6, 0.2, -0.96, 0.4, -0.5, 0.42, 0.3, 0.1, 0.92, -0.38, 0.86, -0.5, 0.56, -0.38], "#7d6bb0", 0.09);
  },
  sparkle(p) {
    p.fill(p.shape(0, -0.95, 0.2, -0.2, 0.8, 0, 0.2, 0.2, 0, 0.95, -0.2, 0.2, -0.8, 0, -0.2, -0.2), "#fff0b0");
  }
};
var sets = {
  kawaii: { says: "Bunny, bear, cat, bubble tea, hearts and bows", large: ["bunny", "boba", "bear", "bow", "cat", "strawberry", "star", "cloud", "cherries", "flower"], small: ["heart", "sparkle", "heart", "flower"], card: ["#fbd3dd", "#f6a9bd"], pattern: "gingham" },
  hearts: { says: "Hearts and bows", large: ["heart", "bow", "heart"], small: ["heart", "heart", "sparkle"], card: ["#f9dcd8", "#ee9a9f"], pattern: "stripes" },
  flowers: { says: "Daisies, tulips and leaves", large: ["daisy", "tulip", "flower", "leaf"], small: ["daisy", "flower"], card: ["#dbe8cf", "#b5cf9f"], pattern: "gingham" },
  stars: { says: "Moon, planet, stars", large: ["moon", "star", "planet", "cloud"], small: ["sparkle", "star"], card: ["#34406f", "#7d8fcc"], pattern: "dots" }
};

// engine/src/booth/design.ts
var plain = { says: "", large: [], small: [], card: ["#fbf6ea"], pattern: "plain" };
var setOf = (d) => typeof d.stickers === "string" ? sets[d.stickers] : plain;
var cardOf = (d) => d.colours?.[0] ?? d.world?.paper ?? setOf(d).card[0];
var patternOf = (d) => d.pattern ?? (d.colours && d.colours.length < 2 ? "plain" : d.world && !d.stickers ? "plain" : setOf(d).pattern);
var dressed = (d) => !!(d.stickers?.length || d.card || patternOf(d) !== "plain");
var light = (c) => {
  const [r, g, b] = hexToRgb(c);
  return 0.3 * r + 0.6 * g + 0.1 * b;
};
function paintCard(layer, d, w, h, pictures) {
  const color = cardOf(d), pattern = patternOf(d), second = d.colours?.[1] ?? setOf(d).card[1] ?? (light(color) > 0.5 ? "#e9b9b4" : "#8d9ad0"), wide = w / 15;
  if (dressed(d) || d.colours?.length) layer.wash(rect(-20, -20, w + 40, h + 40), { color, variation: 0.35, patches: 0.4, mottle: 0.4, seed: "card" });
  const bars = (tall) => {
    const out = [], n = tall ? w : h;
    for (let v = wide * 0.25; v < n; v += wide * 1.5) out.push(tall ? rect(v, -20, wide * 0.75, h + 40) : rect(-20, v, w + 40, wide * 0.75));
    return out;
  };
  const o = { color: second, opacity: 0.5, variation: 0.6, patches: 0.2, pooling: 0.1, wobble: 2.5, rough: 0.5 };
  if (pattern === "stripes" || pattern === "gingham") layer.wash(bars(true), { ...o, seed: "down" });
  if (pattern === "gingham") layer.wash(bars(false), { ...o, seed: "across" });
  if (pattern === "dots") {
    const rng = makeRng("dots"), list = [];
    for (let y = wide * 0.5, k = 0; y < h; y += wide, k++) for (let x = (k % 2 ? 0.5 : 1) * wide; x < w; x += wide * 1.15) list.push(ellipse(x + rng.range(-4, 4), y + rng.range(-4, 4), wide * rng.range(0.13, 0.19)));
    layer.wash(list, { ...o, opacity: 0.9, seed: "dot" });
  }
  d.card?.({ layer, w, h, pictures });
}
function paintMounts(layer, pictures) {
  layer.wash(pictures.map((p) => rect(p.x - 13, p.y - 13, p.w + 26, p.h + 26)), { color: "#fffaf0", variation: 0.15, patches: 0, pooling: 0, wobble: 2, rough: 0.4, seed: "mount" });
}
function arrange(d, w, h, pictures, seed, notes) {
  const out = [], rng = makeRng(seed + "stickers"), clear = (x, y, r) => pictures.every((p) => p.faces.every((f) => Math.hypot(f.x - x, f.y - y) > f.r + r * 0.92)), room = (x, y, r) => x > r * 0.92 && y > r * 0.92 && x < w - r * 0.92 && y < h - r * 0.92;
  if (typeof d.stickers !== "string") {
    for (const [i, s] of (d.stickers ?? []).entries()) {
      const draw = typeof s.draw === "function" ? s.draw : stickers[s.draw], p = s.picture === void 0 ? { x: 0, y: 0, w, h } : pictures[s.picture];
      if (!draw) throw new RangeError(`There is no sticker called ${String(s.draw)}. There are ${Object.keys(stickers).join(", ")}, or paint your own.`);
      if (!p) throw new RangeError(`Sticker ${i + 1} is for picture ${s.picture}, counted from 0, but there are ${pictures.length}.`);
      const r = (s.size ?? 0.16) * w / 2, X = p.x + s.x * p.w, Y = p.y + s.y * p.h;
      let put = null;
      for (let step = 0; step < 60 && !put; step++) for (let a = 0; a < 16 && !put; a++) {
        const q = step * r * 0.2, x = Math.min(w - r * 0.93, Math.max(r * 0.93, X + q * Math.cos(a / 8 * Math.PI))), y = Math.min(h - r * 0.93, Math.max(r * 0.93, Y + q * Math.sin(a / 8 * Math.PI)));
        if (clear(x, y, r)) put = [x, y];
      }
      if (!put) {
        notes.push(`Sticker ${i + 1} was left out: there is no room for it beside the faces.`);
        continue;
      }
      if (Math.hypot(put[0] - X, put[1] - Y) > r) notes.push(`Sticker ${i + 1} was moved off a face or the edge.`);
      out.push({ draw, x: put[0], y: put[1], r, tilt: s.tilt ?? 0 });
    }
    return out;
  }
  const set = setOf(d);
  let big = 0, little = 0;
  for (const p of pictures) {
    const over = (x, y, r) => {
      let s = 0, n = 0;
      for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) if (Math.hypot(u, v) < 2.5) {
        s += p.person(x + u * r * 0.42, y + v * r * 0.42);
        n++;
      }
      return s / n;
    };
    const add = (names, k, r, inner) => {
      let best = null, least = Infinity;
      for (let t = 0; t < 120; t++) {
        const side = rng.range(0, 1), u = rng.range(0, 1), edge = inner ? rng.range(0.04, 0.3) : rng.range(-0.02, 0.04), x = p.x + p.w * (side < 0.35 ? edge : side < 0.7 ? 1 - edge : u), y = p.y + (side < 0.7 ? u * p.h : side < 0.85 ? edge * p.w : p.h - edge * p.w);
        if (!room(x, y, r) || !clear(x, y, r)) continue;
        const near = Math.min(...out.map((s) => Math.hypot(s.x - x, s.y - y) - s.r - r), 1e9);
        if (near < r * 0.25) continue;
        const cost = over(x, y, r) * 3 - Math.min(2.2, near / 220) + rng.range(0, 0.25);
        if (cost < least) {
          least = cost;
          best = { draw: stickers[names[k % names.length]], x, y, r, tilt: rng.range(-14, 14) };
        }
      }
      if (best && least < 1.6) out.push(best);
    };
    const count = Math.max(3, Math.round(4 * p.h / p.w + 1));
    for (let k = 0; k < count; k++) add(set.large, big++, w * rng.range(0.066, 0.086), false);
    for (let k = 0; k < count; k++) add(set.small, little++, w * rng.range(0.022, 0.034), k % 2 === 0);
  }
  return out;
}
function paintStickers(stage, spots, d, seed) {
  const made = spots.map((s, i) => {
    const size = Math.ceil(s.r * 2.6), l = stage.layer({ w: size, h: size, seed: seed + "sticker" + i });
    paintSticker(l, s.draw, s.r, seed + i, d.colours?.slice(2));
    const c = l.toCanvas();
    l.dispose();
    return c;
  });
  return (x, phase) => spots.forEach((s, i) => {
    const c = made[i];
    x.save();
    x.translate(s.x, s.y);
    x.rotate((s.tilt + [0, 2, -2][(phase + i) % 3]) * Math.PI / 180);
    x.drawImage(c, -c.width / 2, -c.height / 2);
    x.restore();
  });
}
export {
  arrange,
  paintCard,
  paintMounts,
  paintStickers
};
