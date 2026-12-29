import { curve, limb, resample } from "./engine/index.js";
// Letters as brush strokes in a unit box: every stroke is laid on its own, so the overlaps, pools and dry ends show.
const S = {
  D: [[[.06, .0], [.09, .5], [.05, 1.02]], [[-.04, .06], [.55, .03], [.98, .28], [.96, .72], [.5, 1], [-.04, .97]]],
  E: [[[.06, -.02], [.1, .5], [.05, 1.02]], [[-.02, .05], [.5, .02], [.98, .04]], [[.04, .5], [.45, .47], [.82, .49]], [[-.02, .97], [.5, .99], [1.02, .95]]],
  P: [[[.08, -.02], [.1, .5], [.06, 1.04]], [[-.04, .06], [.6, .0], [1, .18], [.9, .46], [.5, .58], [.06, .56]]],
  N: [[[.06, 1.02], [.1, .5], [.07, 0]], [[.04, .0], [.5, .52], [.94, 1.02]], [[.96, 1], [.92, .5], [.98, -.04]]],
  T: [[[-.04, .06], [.5, .02], [1.04, .05]], [[.5, .0], [.53, .5], [.49, 1.04]]],
  A: [[[.52, -.02], [.28, .5], [-.02, 1.03]], [[.48, 0], [.76, .5], [1.03, 1.02]], [[.18, .68], [.5, .65], [.84, .68]]],
  B: [[[.08, -.02], [.1, .5], [.06, 1.02]], [[-.02, .05], [.6, .0], [.92, .2], [.72, .44], [.1, .5]], [[.1, .5], [.8, .52], [1.02, .76], [.7, .99], [-.02, .97]]],
  L: [[[.08, -.02], [.1, .5], [.07, 1]], [[-.02, .97], [.5, .99], [1.02, .94]]],
  F: [[[.08, -.02], [.1, .5], [.06, 1.04]], [[-.02, .05], [.5, .02], [1.02, .04]], [[.04, .5], [.45, .47], [.84, .49]]],
  O: [[[.56, .0], [.1, .14], [.0, .54], [.14, .92], [.52, 1.02]], [[.44, .01], [.9, .12], [1, .5], [.86, .9], [.46, 1.01]]],
  R: [[[.08, -.02], [.1, .5], [.06, 1.04]], [[-.04, .06], [.6, .0], [.98, .18], [.88, .44], [.5, .54], [.06, .54]], [[.38, .52], [.68, .76], [1.04, 1.03]]],
  G: [[[.96, .16], [.6, -.02], [.14, .14], [.0, .52], [.16, .92], [.6, 1.03], [.98, .84]], [[.52, .58], [.8, .56], [1.03, .57]], [[.97, .55], [.98, .78], [.96, 1]]],
  H: [[[.05, -.02], [.09, .5], [.05, 1.03]], [[.94, -.03], [.9, .5], [.96, 1.02]], [[.04, .5], [.5, .46], [.96, .49]]],
  I: [[[.5, -.02], [.54, .5], [.48, 1.03]]],
  W: [[[0, 0], [.12, .5], [.27, 1.02]], [[.26, 1], [.4, .55], [.5, .14]], [[.5, .14], [.61, .55], [.74, 1.02]], [[.73, 1], [.88, .5], [1.02, -.02]]],
};
/** Strokes of one letter as centre lines. */
export const strokes = (c, { x, y, w, h, turn = 0 }) => S[c].map((l) => curve(l.map(([a, b]) => { const p = (a - .5) * w, q = (b - .5) * h, k = Math.cos(turn), m = Math.sin(turn); return [x + w / 2 + p * k - q * m, y + h / 2 + p * m + q * k]; })));
/** Paint a letter: one thick wet shape, lighter drags of a half-dry brush along each stroke, then crayon. */
export function paintLetter(s, r, c, at, { width, colors, light, chalk, under, seed, ...clip }) {
  const run = strokes(c, at).map((l) => resample(l, 14).pts);
  const along = (pts, off, from, to) => { const n = pts.length, a = Math.floor(n * from); return pts.slice(a, Math.max(a + 3, Math.ceil(n * to))).map(([x, y], k, all) => { const q = all[Math.min(all.length - 1, k + 1)], o = all[Math.max(0, k - 1)], L = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1; return [x - (q[1] - o[1]) / L * off, y + (q[0] - o[0]) / L * off]; }); };
  const marks = run.map((pts, i) => { const n = pts.length, press = r.range(.9, 1.1); return limb(pts, pts.map((_, k) => { const t = k / (n - 1); return width * press * (.86 + .2 * Math.sin(t * 4 + i * 2 + at.x) + (t < .14 ? .12 : 0) - (t > .8 ? (t - .8) * 1.5 : 0)); }), { cap: .12 }); });
  if (under) s.wash(marks, { color: under, soft: 16, opacity: .6, patches: 0, family: 0, seed: seed + "under", ...clip });
  s.wash(marks, { color: colors, family: 0, variation: 1, mottle: .45, pooling: .4, patches: .35, blooms: 0, rough: .75, wobble: 4, angle: 1.4, seed: seed + "coat", within: marks, ...clip });
  run.forEach((pts, i) => {
    const line = along(pts, r.range(-.12, .12) * width, r.range(.0, .1), r.range(.72, .96));
    s.wash(limb(line, line.map((_, k) => width * (.62 - .3 * k / line.length)), { cap: 0 }), { color: light, dry: .55, opacity: .85, pooling: 0, patches: 0, family: 0, rough: 1, wobble: 4, seed: seed + "drag" + i, within: marks });
    s.stroke({ closed: false, pts: along(pts, r.pick([-1, 1]) * width * r.range(.2, .36), r.range(.05, .3), r.range(.6, .95)) }, { color: chalk, width: width * r.range(.16, .28), pressure: .6, tooth: 1, taper: .5, wobble: 3, seed: seed + "c" + i, ...clip });
  });
}
