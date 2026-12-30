// Give It a Minute, painted. scene.js says what is where; this file paints it with the hand.
import { blob, bounds, clamp, inside, createStage, curve, cutter, ellipse, limb, makeRng, tint, union } from "./engine/index.js";
import { hand } from "./engine/hand.js";
import { draw, LEN, PLACES, W, H } from "./scene.js";
const FPS = 24;
const stage = await createStage({ width: W, height: H, seed: "give it a minute", paper: "#f4ead8" }), h = hand(stage), u = h.u;
const planes = { bg0: stage.plane("bg0", { depth: 0, parallax: 0 }), low: stage.plane("low", { depth: 1, parallax: 0 }), glow: stage.plane("glow", { depth: 2, parallax: 0 }), bg1: stage.plane("bg1", { depth: 3, parallax: 0 }), bg2: stage.plane("bg2", { depth: 4, parallax: 0 }), up: stage.plane("up", { depth: 5, parallax: 0 }), edge: stage.plane("edge", { depth: 6, parallax: 0 }) };

// ---------- painting one thing ----------
let far = false;
const list = (v) => (Array.isArray(v) ? v : [v]);
const frameBox = [-140, -140, W + 140, H + 140];
function trim(sh) { // very large closed shapes are cut to just outside the page
  const b = bounds(sh); if (!sh.closed || (b.w < 2600 && b.h < 2900)) return sh;
  let p = sh.pts; const [x0, y0, x1, y1] = frameBox;
  for (const [i, v, s] of [[0, x0, 1], [0, x1, -1], [1, y0, 1], [1, y1, -1]]) { const o = []; for (let k = 0; k < p.length; k++) { const a = p[k], c = p[(k + 1) % p.length], ia = (a[i] - v) * s >= 0, ic = (c[i] - v) * s >= 0; if (ia) o.push(a); if (ia !== ic) { const q = (v - a[i]) / (c[i] - a[i]); o.push([a[0] + (c[0] - a[0]) * q, a[1] + (c[1] - a[1]) * q]); } } p = o; if (p.length < 3) return null; }
  return { closed: true, pts: p };
}
var seen = (sh) => { if (far) return true; const b = bounds(sh); return b.x < W + 60 && b.y < H + 60 && b.x + b.w > -60 && b.y + b.h > -60 && (b.w > 0.8 || b.h > 0.8); };
const ready = (v) => { if (far) return list(v); const l = list(v).map(trim).filter((s) => s && s.pts.length > 1 && seen(s)); return l; };
const rgb = (c) => [1, 3, 5].map((i) => parseInt(String(c).slice(i, i + 2), 16)), clean = (color) => { const [r, g, b] = rgb(color[0]); return r > 195 && r >= g && g > 110 && g > b - 12 ? 0.3 : 1; };
const tones = {};
const toneOf = (color) => { const k = color.join(); return (tones[k] ??= [tint(color[0], { l: clean(color) < 1 ? -0.07 : -0.1, h: clean(color) < 1 ? -14 : 0, c: 1.25 }), tint(color[1] ?? color[0], { l: 0.07, h: clean(color) < 1 ? -9 : 14, c: 1.1 }), tint(color[2] ?? color[0], { l: -0.055, h: -30, c: 1.3 }), tint(color[0], { l: 0.15, c: 0.85 })]); };
/** Brush strokes that belong to a shape: each is fixed to its outline by place, not by position on the page, so it rides with every bend, push and turn. */
function strokesOf(sh, id, n, wide) {
  const P = sh.pts, N = P.length, r = makeRng(id + "/brush"); let cx = 0, cy = 0, A = 0; for (const q of P) { cx += q[0] / N; cy += q[1] / N; } for (let i = 0; i < N; i++) { const a = P[i], b = P[(i + 1) % N]; A += a[0] * b[1] - b[0] * a[1]; }
  const size = Math.sqrt(Math.abs(A / 2)), on = (f, d) => { const k = (((f % 1) + 1) % 1) * N, i = Math.floor(k), q = k - i, a = P[i], b = P[(i + 1) % N]; return [(a[0] + (b[0] - a[0]) * q) * (1 - d) + cx * d, (a[1] + (b[1] - a[1]) * q) * (1 - d) + cy * d]; };
  return { size, on, list: Array.from({ length: n }, (_, k) => { const f = (k + r.range(0.1, 0.9)) / n + r.range(-0.1, 0.1), span = r.range(0.09, 0.2) * (r() < 0.5 ? -1 : 1), d = r.range(0.06, 0.78) ** 0.9, lean = r.range(-0.12, 0.12), w = size * wide * r.range(0.55, 1.35), tone = Math.floor(r() * 4), pts = Array.from({ length: 7 }, (_, i) => on(f + span * i / 6, Math.min(0.94, Math.max(0.02, d + lean * (i / 6 - 0.5) * 2)))); return { tone, pts, w }; }) };
}
const both = (sh, cutTo) => cutTo ? { within: { all: [sh, list(cutTo.all ?? cutTo)].flat().length ? [...(sh.length > 1 ? [union(sh)] : sh), ...list(cutTo.all ?? cutTo)] : sh } } : { within: sh };
function coat(s, sh, parts, color, { id, op1 = {}, cutTo, without, n = 16, wide = 0.13, light, chalkDark, chalk = true }) {
  const clip = { ...(cutTo && { within: cutTo }), ...(without && { without }) }, inn = { ...both(sh, cutTo), ...(without && { without }) }, al = op1.opacity ?? 1, tn = toneOf(color), b = bounds(sh), low = Math.min(b.w, b.h);
  s.wash(sh, { color, family: 0, patches: 0, mottle: 0.75 * clean(color), variation: 0.9, pooling: 0.6 * clean(color), rough: 0.55, wobble: Math.min(5, low * 0.04), seed: id, ...op1, ...clip });
  const near = Math.min(1, (low - 24) / 40); if (near <= 0.05 || n < 1) return;
  const sets = parts.map((q, i) => strokesOf(q, id + i, parts.length > 1 ? Math.max(5, Math.round(n * 0.7)) : n, wide)), all = sets.flatMap((q) => q.list);
  for (let t = 0; t < 4; t++) { const l = all.filter((q) => q.tone === t).map((q) => limb(q.pts, [0.5, 0.85, 1, 1, 0.95, 0.75, 0.35].map((k) => k * q.w))).filter(seen); if (l.length) s.wash(l, { color: [tn[t], tint(tn[t], { l: 0.025 })], family: 0, patches: 0, mottle: 0.8 * clean(color), variation: 0.8, dry: 0.42, pooling: 0.35 * clean(color), rough: 0.7, wobble: 2, opacity: al * near * [0.8, 0.8, 0.78, 0.7][t], seed: id + "b" + t, ...inn }); }
  if (!chalk || low < 60) return; // chalk dragged where the light falls, crayon in the shade
  sets.forEach((q, i) => { const r = makeRng(id + i + "/chalk"), pale = [], dark = []; for (let k = 0; k < 11; k++) { const f = r(), sp = r.range(0.05, 0.12), d = r.range(0.04, 0.3); const pts = Array.from({ length: 8 }, (_, m) => q.on(f + sp * m / 7, d + 0.03 * Math.sin(m))), up = (pts[4][1] - b.y) / b.h; (up < 0.45 ? pale : up > 0.62 ? dark : []).push?.(curve(pts)); }
    const w = Math.min(15, Math.max(4, q.size * 0.028)); if (light !== false && pale.length) { const pl = pale.filter(seen); if (pl.length) s.stroke(pl, { color: light || tint(color[0], { l: 0.19, c: 0.7 }), width: w * 1.15, pressure: 0.78, tooth: 0.95, taper: 0.5, opacity: al * near * 0.85, seed: id + "p" + i, ...inn }); }
    const dk = dark.filter(seen); if (dk.length) s.stroke(dk, { color: chalkDark || tint(color[0], { l: -0.15 }), width: w * 0.8, pressure: 0.55, tooth: 0.95, taper: 0.5, opacity: al * near * 0.7, seed: id + "d" + i, ...inn }); });
}
const outline = (s, sh, o, id, lw, clip) => { const g = { ...clip }, op2 = o.open ? ready(o.open) : [], b = bounds(sh), low = Math.min(b.w, b.h); if (op2.length) g.without = [...op2, ...(g.without ? list(g.without) : [])];
  s.contour(sh, { color: o.line, width: 6 * u * lw, vary: 1.6, tooth: 0.45, breaks: 0.14, slip: 3.4, wobble: 3, overshoot: 24, seed: id + "n", ...g }); if (low > 90) s.contour(sh, { color: o.line, width: 3 * u * lw, vary: 1.5, pressure: 0.6, tooth: 0.85, breaks: 0.55, slip: 8, wobble: 5, overshoot: 0, seed: id + "m", ...g });
  const inn = o.inner ? ready(o.inner) : []; if (inn.length) s.stroke(inn, { color: o.line, width: 5 * u * lw, tooth: 0.42, taper: 0.8, seed: id + "i", ...clip }); };
function paint(s, op) {
  const { type, id, o = {}, c, z } = op, clip = {};
  let cutTo = o.within; // a clip that holds the whole shape is no clip at all
  if (cutTo && !cutTo.all && op.type === "fill" && !Array.isArray(cutTo) && list(op.sh).every((q) => q.pts.every(([x, y], i) => i % 4 || inside(cutTo, x, y)))) cutTo = null;
  if (cutTo) clip.within = cutTo; if (o.without) clip.without = o.without;
  const lw = z < 0.2 ? 0.55 : z < 0.3 ? 0.8 : 1.05, op1 = o.o === undefined ? {} : { opacity: Math.max(0, Math.min(1, o.o)) };
  if (o.o !== undefined && o.o < 0.02) return;
  if (type === "fill") {
    const raw = list(op.sh), sh = ready(op.sh); if (!sh.length || o.skip) return; const color = list(c), b = bounds(sh), low = Math.min(b.w, b.h), role = low < 26 && o.role !== "halo" ? "small" : o.role, parts = o.parts ? list(o.parts) : raw, how = { id, op1, cutTo, without: o.without, light: o.light, chalkDark: o.line };
    if (role === "subject") { coat(s, sh, parts, color, { ...how, n: o.skin ? 10 : 20, wide: o.skin ? 0.1 : 0.13 }); if (o.line) outline(s, sh, o, id, lw, clip); }
    else if (role === "thing") coat(s, sh, parts, color, { ...how, n: 12 });
    else if (role === "brim") coat(s, sh, parts, color, { ...how, n: 26, wide: 0.07 });
    else if (role === "car") coat(s, sh, parts, color, { ...how, n: 7, wide: 0.16 });
    else if (role === "wash") coat(s, sh, parts, color, { ...how, n: 10, wide: 0.15, chalk: false });
    else if (role === "sun") coat(s, sh, parts, color, { ...how, n: 18, wide: 0.12, light: "#fffdf0", chalkDark: color[1] });
    else if (role === "patch") { s.wash(sh, { color, family: 0, patches: 0, mottle: 1, variation: 1, pooling: 0.7, rough: 0.7, wobble: Math.min(5, low * 0.02), seed: id, ...op1, ...clip }); const big = sh.filter((p) => { const k = bounds(p); return Math.min(k.w, k.h) > 34; }), tn = toneOf(color); for (let t = 0; t < 2; t++) { const l = big.map((p, i) => ({ p, i })).filter(({ i }) => i % 2 === t).flatMap(({ p, i }) => strokesOf(p, id + i, 3, 0.22).list.map((k) => limb(k.pts, [0.5, 0.85, 1, 1, 0.95, 0.75, 0.35].map((v) => v * k.w)))); if (l.length) s.wash(l, { color: [tn[t ? 3 : 1], tn[0]], family: 0, patches: 0, dry: 0.45, pooling: 0.3, opacity: 0.55, seed: id + "k" + t, within: big }); } }
    else if (role === "land") { s.wash(sh, { color, family: 0, patches: 0, mottle: clean(color), variation: 1, pooling: 0.5 * clean(color), rough: 0.7, wobble: 4, seed: id, ...clip }); // level strokes fixed to the ground: a fine set for near, a broad one for far
      const O = op.map(0, 0), top = op.map(0, id === "far" ? -640 : -120)[1]; for (const [m, k, show] of [["n", 1, clamp((z - 0.22) / 0.3)], ["w", 7, clamp((0.5 - z) / 0.25)]]) { if (show <= 0.02) continue; const r = makeRng(id + m), tn = toneOf(color), sets = [[], [], [], []]; for (let i = 0; i < 90; i++) { const x = O[0] + (r.range(-1700, 1700) * (k > 1 ? 6.5 : 1)) * z, d = r() ** 1.4 * (id === "far" ? 520 : 420) * (k > 1 ? 4 : 1) * z, y = top + 8 + d, l = r.range(160, 520) * k * z, w = (r.range(9, 24) + d / z * 0.03) * (k > 1 ? 4 : 1) * z; sets[i % 4].push(limb([[x - l / 2, y], [x, y - 6 * z], [x + l / 2, y + 4 * z]], [w * 0.4, w, w * 0.3])); }
        sets.forEach((l, i) => { l = l.filter(seen); if (l.length) s.wash(l, { color: [tn[i], tint(tn[i], { l: 0.02 })], family: 0, patches: 0, dry: 0.45, pooling: 0.35, rough: 0.7, opacity: 0.7 * show, seed: id + m + i, within: sh }); }); } }
    else if (role === "rub") s.wash(sh, { color, soft: low * 0.2, opacity: 0.62, patches: 0, pooling: 0, mottle: 1, seed: id, ...clip });
    else if (role === "halo") s.wash(sh, { color, soft: low * 0.2, patches: 0, pooling: 0, mottle: 0.25, variation: 0.8, opacity: 0.8 * (o.o ?? 1), seed: id, ...clip });
    else if (role === "water") { s.wash(sh, { color, family: 0, patches: 0, mottle: 1, pooling: 0.4, seed: id, ...clip }); // level strokes that belong to the water, not to the page
      const q = raw[0].pts, X = q[0][0], Y = q[0][1], K = z, r = makeRng("water strokes"), sets = [[], [], []]; for (let i = 0; i < 42; i++) { const d = r() ** 1.5, y = Y + (10 + d * 330) * K, x = X + r.range(20, 800) * K, l = (60 + d * 190) * r.range(0.6, 1.2) * K, w = (6 + d * 20) * r.range(0.6, 1.2) * K; sets[i % 3].push(limb([[x, y], [x + l * 0.5, y - 5 * K], [x + l, y + 3 * K]], [w * 0.3, w, w * 0.25])); }
      sets.forEach((l, i) => { l = l.filter(seen); if (l.length) s.wash(l, { color: [["#4fa79f", "#5bb3a8"], ["#c3ecd8", "#b2e3d0"], ["#79bfc4", "#6fb0bd"]][i], family: 0, patches: 0, dry: 0.4, pooling: 0.3, opacity: 0.72, seed: id + "w" + i, ...clip }); }); }
    else if (role === "fold" || role === "teeth") { s.wash(sh, { color, family: 0, patches: 0, mottle: 1, variation: 0.9, pooling: 0.6, rough: 0.6, wobble: Math.min(5, low * 0.05), seed: id, ...op1, ...clip });
      if (z > 0.5) { const e = sh.flatMap((q, k) => { const st = strokesOf(q, id + k, 4, 0.2); const qb = bounds(q); return st.size < 26 || Math.min(qb.w, qb.h) < 40 ? [] : st.list; }), tn = toneOf(color); for (let t = 0; t < 4; t++) { const l = e.filter((q) => q.tone === t).map((q) => limb(q.pts, [0.5, 0.85, 1, 1, 0.95, 0.75, 0.35].map((k) => k * q.w))); if (l.length) s.wash(l, { color: [tn[t], tint(tn[t], { l: 0.02 })], family: 0, patches: 0, dry: 0.4, pooling: 0.3, opacity: 0.5 * (op1.opacity ?? 1), seed: id + "b" + t, within: cutTo ? cutTo : sh }); } } }
    else s.wash(sh, { color, family: 0, patches: 0, mottle: clean(color), pooling: 0.5 * clean(color), rough: 0.5, wobble: Math.min(5, low * 0.04), seed: id, ...op1, ...clip });
  } else if (type === "line") {
    const sh = list(op.sh).filter((q) => q && q.pts.length > 1 && seen(q)); if (!sh.length) return; const w = op.w * u;
    if (o.kind === "breath") { s.stroke(sh, { color: c, width: w * 1.8, pressure: 0.42, tooth: 0.9, smudge: 0.9, taper: 0.7, opacity: 0.4 * (o.o ?? 1), seed: id + "s" }); s.stroke(sh, { color: c, width: w * 1.25, pressure: 0.98, tooth: 0.55, taper: 0.55, wobble: 1.5, seed: id, ...op1 }); }
    else if (o.kind === "word") { const to = { to: Math.max(0.05, o.to) }; s.stroke(sh, { color: "#5a2350", width: w * 1.7, pressure: 0.6, tooth: 0.7, opacity: 0.55, seed: id + "u", ...to }); s.stroke(sh, { color: c, width: w * 1.1, pressure: 1, tooth: 0.14, taper: 0.16, wobble: 1.2, seed: id, ...to }); }
    else if (o.kind === "chalk") { s.stroke(sh, { color: c, width: w * 1.5, pressure: 0.55, tooth: 0.95, seed: id + "s", ...op1, ...clip }); s.stroke(sh, { color: c, width: w * 0.8, pressure: 0.95, tooth: 0.6, wobble: 3, seed: id, ...op1, ...clip }); }
    else s.stroke(sh, { color: c, width: w, pressure: 0.95, tooth: o.kind ? 0.25 : 0.42, taper: o.kind ? 0.15 : 0.6, seed: id, ...(o.to !== undefined && { to: Math.max(0.02, o.to) }), ...op1, ...clip });
  } else if (type === "dots") { const pts = far ? op.pts : op.pts.filter(([x, y]) => x > -40 && y > -40 && x < W + 40 && y < H + 40); if (pts.length) s.dabs(pts, { color: c, size: Math.max(1.5, op.w), squash: 0.95, tooth: 0.12, seed: id, ...op1, ...clip }); }
}
/** A still place: the hand's ground, then thick loaded strokes the way the air or the water runs, then chalk. */
function placeGround(L, op, d) {
  h.ground(L, op.sh, op.c, { seed: op.id, ...op.o }); const b = bounds(op.sh), r = makeRng(op.id + "/broad"), a = op.o.angle ?? 0, tn = [...op.c, tint(op.c[2] ?? op.c[0], { l: -0.05, h: -14 }), tint(op.c.at(-1), { l: 0.05 })], sets = tn.map(() => []), n = Math.round(Math.min(90, b.w * b.h / (26000 * d * d)));
  for (let i = 0; i < n; i++) { const x = b.x + b.w * r(), y = b.y + b.h * r(), l = d * r.range(150, 430), w = d * r.range(16, 52), q = a + r.range(-0.22, 0.22), k = r.range(-0.12, 0.12) * l, cx = Math.cos(q), sx = Math.sin(q); sets[i % tn.length].push(limb([[x - cx * l / 2, y - sx * l / 2], [x - sx * k, y + cx * k], [x + cx * l / 2, y + sx * l / 2]], [w * 0.5, w, w * 0.35])); }
  sets.forEach((l, i) => { if (l.length) L.wash(l, { color: [tn[i], tint(tn[i], { l: 0.02 })], family: 0, patches: 0, dry: 0.45, pooling: 0.4, rough: 0.7, opacity: 0.62, seed: op.id + "br" + i, within: op.sh }); });
  const ch = Array.from({ length: Math.round(n / 5) }, () => { const x = b.x + b.w * r(), y = b.y + b.h * r(), l = d * r.range(90, 260), q = a + r.range(-0.12, 0.12); return curve([[x, y], [x + Math.cos(q) * l / 2, y + Math.sin(q) * l / 2 - d * 8], [x + Math.cos(q) * l, y + Math.sin(q) * l]]); });
  L.stroke(ch, { color: tint(op.c.at(-1), { l: 0.12, c: 0.85 }), width: 9 * d, pressure: 0.6, tooth: 0.95, seed: op.id + "ch", within: op.sh });
}

// ---------- a painter that only takes notes, so each frame is known before anything is painted ----------
function notes() {
  const N = { low: [], up: [], places: [], glow: null }; let into = "up", X = W / 2, Y = H / 2, Z = 1, k = 1;
  let f = null; const aim = () => { const a = X, b = Y, c = Z; f = (x, y) => [(x - a) * c + W / 2, (y - b) * c + H / 2]; }; aim();
  const m = (sh) => !sh ? sh : Array.isArray(sh) ? sh.map(m) : sh.all ? { all: sh.all.map(m) } : { closed: sh.closed, pts: sh.pts.map(([x, y]) => f(x, y)) };
  const o2 = (o = {}) => { const q = { ...o }; for (const n of ["within", "without", "shade", "inner", "open", "parts"]) if (q[n]) q[n] = m(q[n]); if (q.inner) q.inner = list(q.inner); return q; };
  const add = (op) => N[into].push({ ...op, map: f, z: Z * k });
  return { N, P: {
    cam(x, y, z) { X = x; Y = y; Z = z; aim(); }, under(go) { into = "low"; go(); into = "up"; },
    fill(id, sh, c, o) { add({ type: "fill", id, sh: m(sh), c, o: o2(o) }); }, line(id, sh, c, w, o) { add({ type: "line", id, sh: m(sh), c, w: w * (Z * k < 1 ? Z * k : Math.min(Z * k, 3) ** 0.5), o: o2(o) }); }, lines(id, l, c, w, o) { l.forEach((q, i) => add({ type: "line", id: id + i, sh: m(q), c, w: w * (Z * k < 1 ? Z * k : Math.min(Z * k, 4) ** 0.75), o: o2(o) })); },
    dots(id, pts, c, w, o) { add({ type: "dots", id, pts: pts.map(([x, y]) => f(x, y)), c, w: w * Z * k, o: o2(o) }); }, ground(id, sh, c, o) { add({ type: "ground", id, sh: m(sh), c, o }); },
    glow(id, x, y, r, c, o) { const [a, b] = f(x, y); N.glow = { x: a, y: b, r: r * Z, o }; }, place(n, o = {}) { N.places.push({ n, into, x: X, y: Y, z: Z, o: o.o ?? 1, within: o.within && m(o.within) }); },
  } };
}

// ---------- places, painted once each ----------
const DEN = { heat: 1, cream: 1, gold: 1, rose: 1, dusk: 1 }, made = {};
function place(n) {
  if (made[n]) return made[n]; const { box: [x, y, w, hh], paint: go } = PLACES[n], d = DEN[n], L = stage.layer({ w: Math.round(w * d), h: Math.round(hh * d), seed: n }), { N, P } = notes();
  const Q = { ...P, cam() {} }; P.cam(x + W / 2 / d, y + H / 2 / d, d); go(Q); for (const op of N.up) { if (op.type === "ground") placeGround(L, op, d); else { far = true; paint(L, op); far = false; } } return (made[n] = L);
}
for (const [i, z] of h.bare({ seed: "corner", amount: 0.8 }).entries()) planes.edge.wash(z, { color: ["#f4ead8", "#f1e5d0"], patches: 0, rough: 0.9, pooling: 0, seed: "bare" + i });

const cut = cutter(stage); let now = null, sprites = [];
function update({ frame }) {
  const t = frame / FPS, { N, P } = notes(); draw(P, t); now = N; for (const s of sprites) s.remove(); sprites = [];
  for (const p of N.places) { const L = place(p.n), d = DEN[p.n], [bx, by] = PLACES[p.n].box, pose = { x: (bx - p.x) * p.z + W / 2, y: (by - p.y) * p.z + H / 2, rotation: 0, scaleX: p.z / d, scaleY: p.z / d, anchor: [0, 0], opacity: p.o }, pl = planes.bg1;
    sprites.push(pl.sprite(p.within ? cut(L, pose, p.within, { inside: true }) : L, pose)); }
}
planes.low.live((s) => { for (const op of now?.low ?? []) paint(s, op); }); planes.up.live((s) => { for (const op of now?.up ?? []) paint(s, op); });
stage.loop({ seconds: LEN, fps: FPS, once: true, repeat: true, update }).play();
