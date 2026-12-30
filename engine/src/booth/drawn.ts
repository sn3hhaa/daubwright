// One photo drawn in a dry or wet material: pastel, pencil, watercolour or a mix, on light or dark paper. One hand in all of them: soft layered washes, loose strokes along the form, paper grain, and thin broken lines in a darker shade of each thing's own colour. Every coat is checked against the photo and the next goes only where it still falls short.
import { TAU, clamp, lerp, makeRng, smoothstep } from "../math.ts";
import { labToRgb, mix, toLab } from "../colour.ts";
import { curve, limb } from "../shapes.ts";
import { blur, calm, grain, look as see, mixColours, nearest, soften } from "../repaint/see.ts";
import { ease, lines, patches } from "../repaint/trace.ts";
import { strands } from "../repaint/hair.ts";
import type { Alpha } from "../repaint/index.ts";
import type { Picture } from "../repaint/see.ts";
import type { Pt } from "../repaint/trace.ts";
import type { FoundFace } from "../people/index.ts";
import type { Hex, Layer, Shape, StrokeOptions } from "../types.ts";

export const LOOKS = ["gouache", "oil", "pastel", "pencil", "coloured-pencil", "watercolour", "mixed"] as const;
export type Look = (typeof LOOKS)[number];
export interface Seen { mask: Alpha; skin: Alpha | null; hair: Alpha | null; faces: readonly FoundFace[] }
/** Something laid on the picture, and when each place of it arrives: 0 first, 1 last, at the size of the study. */
export interface Coat { name: "wash" | "strokes" | "fine" | "lines"; canvas: OffscreenCanvas; when: Float32Array }
export interface Study { w: number; h: number; k: number; picture: Picture; skin: Float32Array; hair: Float32Array; figure: Float32Array; care: Float32Array; order: Float32Array; /** Round each eye, where glasses would be. */ glass: Float32Array }
type Paint = (seed: string, draw: (l: Layer) => void) => OffscreenCanvas;
interface Mark { pts: Pt[]; wide: number; at: number }

/** Cloudy noise over a picture, about -1 to 1, with patches of this size. */
function clouds(w: number, h: number, size: number, seed: string): Float32Array { const r = makeRng(seed), gw = Math.ceil(w / size) + 3, gh = Math.ceil(h / size) + 3, g = Float32Array.from({ length: gw * gh }, () => r() * 2 - 1), out = new Float32Array(w * h), s = (v: number) => v * v * (3 - 2 * v); for (let y = 0, i = 0; y < h; y++) { const b = Math.floor(y / size), q = s(y / size - b); for (let x = 0; x < w; x++, i++) { const a = Math.floor(x / size), p = s(x / size - a), o = b * gw + a; out[i] = lerp(lerp(g[o]!, g[o + 1]!, p), lerp(g[o + gw]!, g[o + gw + 1]!, p), q); } } return out; }
export const PAPERS: Record<string, Hex> = { light: "#f7efe0", dark: "#23242e" };
const BROWS = [70, 63, 105, 66, 107, 300, 293, 334, 296, 336], EYE = [[33, 133, 159, 145], [362, 263, 386, 374]] as const, MOUTH = [61, 291, 0, 17], NOSE = [98, 327, 2, 4];
const hexOf = (L: number, a: number, b: number): Hex => ("#" + labToRgb([clamp(L), a, b]).map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("")) as Hex;
const canvas = (w: number, h: number) => new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true })!;
const fit = (m: Alpha | null, w: number, h: number): Float32Array => { const out = new Float32Array(w * h); if (m) for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) out[i] = m.alpha[Math.min(m.height - 1, Math.floor(((y + 0.5) / h) * m.height)) * m.width + Math.min(m.width - 1, Math.floor(((x + 0.5) / w) * m.width))]! / 255; return out; };

/** Take the photo apart: its colours, who and what is where, which places need care, and in what order it is drawn. */
export function study(photo: ImageData, seen: Seen, seed: string): Study {
  const { width: W, height: H } = photo, k = Math.max(1, Math.min(W, H) / 900), w = Math.round(W / k), h = Math.round(H / k), n = w * h, { picture } = see(photo, w, h, null), s = Math.min(w, h);
  const skin = blur(fit(seen.skin, w, h), w, h, 2), hair = blur(fit(seen.hair, w, h), w, h, 1), figure = blur(fit(seen.mask, w, h), w, h, 1), care = new Float32Array(n), glass = new Float32Array(n);
  const spot = (to: Float32Array, x: number, y: number, rx: number, ry: number, turn: number, most = 1) => { const c = Math.cos(turn), q = Math.sin(turn), R = Math.max(rx, ry) * 1.5; for (let v = Math.max(0, Math.floor(y - R)); v < Math.min(h, y + R); v++) for (let u = Math.max(0, Math.floor(x - R)); u < Math.min(w, x + R); u++) { const X = ((u - x) * c + (v - y) * q) / rx, Y = ((v - y) * c - (u - x) * q) / ry, i = v * w + u; to[i] = Math.max(to[i]!, most * (1 - smoothstep(0.8, 1.45, Math.hypot(X, Y)))); } };
  for (const f of seen.faces) {
    const size = f.size * h, p = f.points; if (!p) { spot(care, f.x * w, f.y * h, size * 0.34, size * 0.42, f.turn, 0.7); continue; }
    const at = (i: number): Pt => [p[i]![0] * w, p[i]![1] * h], mid = (l: readonly number[]): Pt => { const q = l.map(at); return [q.reduce((a, b) => a + b[0], 0) / q.length, q.reduce((a, b) => a + b[1], 0) / q.length]; };
    for (const e of EYE) { const [x, y] = mid(e); spot(care, x, y, size * 0.15, size * 0.1, f.turn); spot(glass, x - Math.sin(f.turn) * size * 0.04, y + Math.cos(f.turn) * size * 0.04, size * 0.21, size * 0.18, f.turn); }
    const m = mid(MOUTH), q = mid(NOSE); spot(care, m[0], m[1], size * 0.18, size * 0.1, f.turn); spot(care, q[0], q[1], size * 0.13, size * 0.09, f.turn, 0.8); for (const i of BROWS) spot(care, ...at(i), size * 0.05, size * 0.04, 0, 0.7);
  }
  // A coloured reflection on a pair of glasses is light, not the colour of an eye: its colour is quietened.
  const odd = Float32Array.from(glass, (v, i) => (v ? smoothstep(0.08, 0.14, Math.hypot(picture.a[i]!, picture.b[i]!)) * smoothstep(0.01, 0.05, -picture.a[i]!) : 0)), round = blur(odd, w, h, Math.max(1, Math.round(s * 0.006)));
  for (let i = 0; i < n; i++) { const o = clamp(round[i]! * 3) * smoothstep(0, 0.02, -picture.a[i]! + 0.01); if (!o) continue; picture.a[i] = picture.a[i]! * (1 - o); picture.b[i] = picture.b[i]! * (1 - 0.92 * o); picture.L[i] = picture.L[i]! * (1 - 0.52 * Math.max(o * 0.6, odd[i]!)); }
  // Strong edges inside a face are drawn with care too, wherever its points put the eyes.
  const g = grain(soften(picture, 1), 2), hard = blur(Float32Array.from(g.edge, (v, i) => smoothstep(0.25, 0.7, v) * smoothstep(0.1, 0.5, skin[i]!)), w, h, 2); for (let i = 0; i < n; i++) care[i] = Math.max(care[i]!, Math.min(0.85, hard[i]! * 1.6));
  // Without a face the care goes to the crisp places of whatever the photo is of.
  if (!seen.faces.length) { const crisp = blur(Float32Array.from(g.edge, (v, i) => smoothstep(0.3, 0.85, v) * (0.45 + 0.55 * figure[i]!)), w, h, 2); for (let i = 0; i < n; i++) care[i] = Math.min(0.8, crisp[i]! * 1.8); }
  // From the faces outward; without any, from the middle of what stands out.
  let hubs = seen.faces.map((f): [number, number, number] => [f.x * w, f.y * h, f.size * h * 0.4]);
  if (!hubs.length) { let x = 0, y = 0, m = 1e-6; for (let i = 0; i < n; i++) { const v = figure[i]!; x += (i % w) * v; y += ((i / w) | 0) * v; m += v; } hubs = [m > n * 0.02 ? [x / m, y / m, s * 0.1] : [w / 2, h / 2, s * 0.1]]; }
  const wide = clouds(w, h, s * 0.2, seed + "u"), small = clouds(w, h, s * 0.07, seed + "v"), order = new Float32Array(n); let far = 1e-6;
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { let d = Infinity; for (const [a, b, r] of hubs) d = Math.min(d, Math.max(0, Math.hypot(x - a, y - b) - r)); order[i] = Math.max(0, d + s * (0.13 * wide[i]! + 0.05 * small[i]!)); far = Math.max(far, order[i]!); }
  // The features come first, so no face is left half made.
  const soon = blur(Float32Array.from(care, (v, i) => Math.max(v, glass[i]!)), w, h, Math.round(s * 0.02)); for (let i = 0; i < n; i++) order[i] = clamp(order[i]! / far) * (1 - 0.75 * soon[i]!);
  // An even pace: as much of the picture is painted in each moment as in the next.
  const count = new Float64Array(1025); for (let i = 0; i < n; i++) count[Math.floor(order[i]! * 1023) + 1]!++; for (let i = 1; i < 1025; i++) count[i]! += count[i - 1]!; for (let i = 0; i < n; i++) { const v = order[i]! * 1023, a = Math.floor(v); order[i] = clamp(lerp(count[a]!, count[a + 1]!, v - a) / n); }
  return { w, h, k, picture, skin, hair, figure, care, order, glass };
}

/** Lines the photo already holds, longest and plainest first: faces, glasses, hair, then the rest. */
export function outlines(s: Study, seed: string, most = 150): (Mark & { L: number; a: number; b: number })[] {
  const { w, h, picture, skin, hair, figure, care } = s, short = Math.min(w, h), g = grain(soften(calm(picture, Math.max(2, Math.round(short * 0.006))), 1), 2), rim = blur(figure, w, h, 2), n = w * h;
  const skinNear = blur(skin, w, h, Math.round(short * 0.012)), weight = new Float32Array(n);
  for (let i = 0; i < n; i++) weight[i] = 0.55 + 0.75 * smoothstep(0.05, 0.4, skinNear[i]!) + 0.8 * Math.max(care[i]!, s.glass[i]!) + 0.7 * (1 - Math.abs(2 * rim[i]! - 1)) - 0.45 * smoothstep(0.6, 1, hair[i]!);
  const taken = new Uint8Array(n), gap = Math.max(2, Math.round(short * 0.009)), out: (Mark & { L: number; a: number; b: number; worth: number })[] = [], at = (x: number, y: number) => clamp(Math.floor(y), 0, h - 1) * w + clamp(Math.floor(x), 0, w - 1);
  const claim = (pts: readonly Pt[]) => { for (const [x, y] of pts) for (let v = -gap; v <= gap; v++) for (let u = -gap; u <= gap; u++) { const X = Math.floor(x + u), Y = Math.floor(y + v); if (X >= 0 && Y >= 0 && X < w && Y < h) taken[Y * w + X] = 1; } };
  const add = (raw: readonly Pt[], worth: number, wide: number, least: number) => {
    // Only the stretches where no line runs yet: one edge, one line.
    let run: Pt[] = []; const done: Pt[][] = []; for (const p of raw) { if (taken[at(p[0], p[1])]) { if (run.length > least) done.push(run); run = []; } else run.push(p); } if (run.length > least) done.push(run);
    for (const r of done) { claim(r); const pts = ease(r, 7, 3, false), i = at(...r[r.length >> 1]!); let o = 0; for (const p of pts) o += s.order[at(p[0], p[1])]!; out.push({ pts, wide, at: o / pts.length, L: picture.L[i]!, a: picture.a[i]!, b: picture.b[i]!, worth }); }
  };
  const found = lines(g, w, h, 0.42, 0.17, Math.round(short * 0.035), weight).map((l) => { const m = l.pts.map(([x, y]) => Math.max(care[at(x, y)]!, s.glass[at(x, y)]!) + 0.6 * skinNear[at(x, y)]!), c = m.reduce((a, b) => a + b, 0) / m.length; return { l, c, worth: l.strength * Math.min(3, l.pts.length / (short * 0.08)) * (1 + 1.6 * c) }; }).sort((a, b) => b.worth - a.worth);
  for (const f of found) { if (out.length > most) break; add(f.l.pts, f.worth, f.c > 0.5 ? 2.6 : 3.4, Math.round(short * (f.c > 0.4 ? 0.02 : 0.045))); }
  const tall = short * 0.4, locks = strands(picture, hair, tall, seed + "locks").sort((a, b) => b.pts.length * b.wide - a.pts.length * a.wide), wide = Math.round(short * 0.02); let many = 0;
  for (const l of locks) { if (many > 26) break; const free = l.pts.filter((p) => !taken[at(p[0], p[1])]).length; if (free < l.pts.length * 0.8 || l.pts.length * Math.max(1, l.wide * 0.4) < short * 0.1) continue; const before = out.length; add(resampled(l.pts), 0.3, 2.4, 6); if (out.length > before) { many++; for (const p of l.pts) for (let v = -wide; v <= wide; v += 2) for (let u = -wide; u <= wide; u += 2) taken[at(p[0] + u, p[1] + v)] = 1; } }
  return out;
}
function resampled(pts: readonly Pt[]): Pt[] { const out: Pt[] = []; for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1]!, pts[i]!], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]))); for (let j = 0; j < n; j++) out.push([lerp(a[0], b[0], j / n), lerp(a[1], b[1], j / n)]); } return out; }

/** When the marks of a coat reach each place: a mark starts when its middle is due and runs along its own length. */
function arrival(s: Study, marks: readonly Mark[], long = 0.06): Float32Array {
  const { w, h, order } = s, out = new Float32Array(w * h).fill(9);
  for (const m of marks) { const n = m.pts.length - 1, r = Math.max(1.5, m.wide * 0.62); for (let i = 0; i <= n; i++) { const [x, y] = m.pts[i]!, t = m.at * (1 - long) + (i / n) * long; for (let v = Math.max(0, Math.floor(y - r)); v <= Math.min(h - 1, y + r); v++) for (let u = Math.max(0, Math.floor(x - r)); u <= Math.min(w - 1, x + r); u++) if ((u - x) ** 2 + (v - y) ** 2 <= r * r) { const j = v * w + u; if (t < out[j]!) out[j] = t; } } }
  for (let i = 0; i < out.length; i++) if (out[i]! > 1) out[i] = Math.min(1, order[i]! + 0.03);
  return out;
}

export interface DrawnOptions { look: Exclude<Look, "oil">; paper: Hex; detail: number; seed: string; /** What to show outlines in: a colour of their own, or each thing's own, darker. */ line: Hex | "own" | false }
/** Paint the photo. The coats lie on bare paper, first to last. */
export function drawn(s: Study, W: number, H: number, paint: Paint, o: DrawnOptions): Coat[] {
  const { w, h, k, picture, skin, hair, care, figure, order } = s, { look, paper, detail, seed } = o, n = w * h, short = Math.min(w, h), dark = toLab(paper)[0] < 0.5, rng = makeRng(seed + look), coats: Coat[] = [], unit = short / 760;
  const at = (x: number, y: number) => clamp(Math.floor(y), 0, h - 1) * w + clamp(Math.floor(x), 0, w - 1), grey = look === "pencil", wet = look === "watercolour";
  // What the picture should become: the photo's own colours a little cleaner, its deepest darks opened, in greys for a plain pencil.
  // Light and dark are drawn a little further apart than the camera saw them, form by form. Pencil and watercolour leave the lights to the paper.
  const goal: Picture = { w, h, L: new Float32Array(n), a: new Float32Array(n), b: new Float32Array(n) }, round = blur(picture.L, w, h, Math.round(26 * unit)), tight = blur(picture.L, w, h, Math.max(1, Math.round(5 * unit))), tones = Float32Array.from(picture.L).sort(), low = tones[Math.floor(n * 0.02)]!, high = Math.max(low + 0.2, tones[Math.floor(n * (grey ? 0.86 : 0.97))]!), airy = !dark && (grey || wet || look === "coloured-pencil") ? 1 : 0;
  for (let i = 0; i < n; i++) { const own = picture.L[i]!, L0 = clamp(own + 0.4 * (tight[i]! - round[i]!) + 0.35 * (own - tight[i]!), 0, 1), L = lerp(L0, 0.1 + 0.88 * clamp((L0 - low) / (high - low)) ** 0.86, airy * 0.8), a = picture.a[i]!, b = picture.b[i]!, C = Math.hypot(a, b), body = Math.max(0, 1 - skin[i]!), c = grey ? 0 : (1 + 0.16 * body * (1 - smoothstep(0.08, 0.16, C))) * (C > 0.15 ? (0.15 + (C - 0.15) * 0.4) / C : 1); goal.L[i] = grey ? 0.1 + 0.87 * L : lerp(0.095, 0.985, L); goal.a[i] = a * c; goal.b[i] = b * c; }
  const flat = calm(goal, Math.max(2, Math.round(9 * unit))), broad = calm(goal, Math.max(3, Math.round(20 * unit))), mid = calm(goal, Math.max(1, Math.round(4 * unit))), sharp = soften(goal, 1);
  const form = grain(soften(broad, Math.round(5 * unit)), Math.round(17 * unit), 0.0006), near = grain(soften(goal, 1), Math.max(2, Math.round(4 * unit)), 0.0002);
  const now = canvas(W, H); now.fillStyle = paper; now.fillRect(0, 0, W, H);
  const put = (name: Coat["name"], c: OffscreenCanvas, when: Float32Array) => { now.drawImage(c, 0, 0); coats.push({ name, canvas: c, when }); }, state = (): Picture => soften(see(now.getImageData(0, 0, W, H), w, h, null).picture, Math.max(1, Math.round(1.6 * unit)));
  const off = (p: Picture, q: Picture, i: number) => Math.sqrt((p.L[i]! - q.L[i]!) ** 2 + 3.2 * ((p.a[i]! - q.a[i]!) ** 2 + (p.b[i]! - q.b[i]!) ** 2));

  /** Washes in the shapes the photo falls into, large and calm first. */
  const washes = (from: Picture, pots: number, least: number, strong: number, seedOf: string, skip?: (i: number) => boolean): void => {
    const all = new Float32Array(n).fill(1), mixes = mixColours(from, all, pots, null), labels = new Uint8Array(n); for (let i = 0; i < n; i++) labels[i] = skip?.(i) ? 255 : nearest(mixes, pots, from.L[i]!, from.a[i]!, from.b[i]!);
    const { patches: list } = patches(labels, w, h, Math.round(least * n), Math.round(least * n * 3), care), at0 = new Float32Array(n); const c = paint(seedOf, (l) => {
      for (const [q, p] of list.entries()) { if (p.pts.length < 12) continue; const pts = ease(p.pts, Math.max(2, Math.round(5 * unit)), 4, true); if (pts.length < 5) continue; const j = p.label * 3, L = mixes[j]!, A = mixes[j + 1]!, B = mixes[j + 2]!, big = p.area / n;
        l.wash({ closed: true, pts: pts.map(([x, y]) => [x * k, y * k] as const) }, { color: [hexOf(L - 0.022, A, B), hexOf(L, A, B), hexOf(L + 0.022, A * 0.96, B * 0.96)], opacity: strong, soft: Math.min(16, 5 + 60 * big) * unit * k, patches: 0, mottle: 0.55, variation: 0.6, pooling: 0.35, wobble: 1.6 * unit * k, blooms: big > 0.03 ? 2 : 0, ...(wet && !dark && { mode: "glaze" as const }), seed: seedOf + q }); } });
    const a = clouds(w, h, 34 * unit, seedOf + "a"), b = clouds(w, h, 11 * unit, seedOf + "b"); for (let i = 0; i < n; i++) at0[i] = clamp(order[i]! * 0.94 + 0.035 * a[i]! + 0.012 * b[i]! + 0.04); put("wash", c, at0);
  };
  /** One coat of strokes along the form, only where the picture is not there yet. */
  interface Pass { wide: number; long: number; need: number; tol: number; from: Picture; way: typeof form; where(i: number): number; o: Partial<StrokeOptions>; gap?: number; bend?: number; /** A loaded brush instead of a stick: how dry it is. */ brush?: number }
  const strokes = (name: Coat["name"], seedOf: string, list: readonly Pass[], pots = 40): void => {
    const was = state(), all = Float32Array.from({ length: n }, (_, i) => (list.some((p) => p.where(i) > 0.02) ? 1 : 0)), mixes = mixColours(sharp, all, pots, null), marks: Mark[] = [];
    const c = paint(seedOf, (l) => { for (const [q, p] of list.entries()) {
      const wide = p.wide * unit, cell = Math.max(1.2, wide * (p.gap ?? 0.8)), cols = Math.ceil(w / cell), rows = Math.ceil(h / cell), taken = new Uint8Array(cols * rows), key = (x: number, y: number) => clamp(Math.floor(y / cell), 0, rows - 1) * cols + clamp(Math.floor(x / cell), 0, cols - 1), seeds: Pt[] = [], bins = Array.from({ length: pots }, () => [] as Mark[]), step = Math.max(1, wide * 0.4), keep = p.bend ?? 0.6;
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const X = (x + rng.range(0.1, 0.9)) * cell, Y = (y + rng.range(0.1, 0.9)) * cell; if (X < w && Y < h && rng() < p.where(at(X, Y))) seeds.push([X, Y]); }
      for (let i = seeds.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [seeds[i], seeds[j]] = [seeds[j]!, seeds[i]!]; }
      for (const [x, y] of seeds) {
        const i = at(x, y); if (taken[key(x, y)] || off(p.from, was, i) < p.need) continue; const L = p.from.L[i]!, A = p.from.a[i]!, B = p.from.b[i]!, reach = p.long * unit * rng.range(0.55, 1.25) * 0.5;
        const half = (sign: number) => { const pts: Pt[] = []; let X = x, Y = y, dx = 0, dy = 0; for (let d = 0; d < reach; d += step) { const t = p.way.angle[at(X, Y)]!; let u = Math.cos(t), v = Math.sin(t); if (!pts.length) { u *= sign; v *= sign; } else { if (u * dx + v * dy < 0) { u = -u; v = -v; } u = lerp(u, dx, keep); v = lerp(v, dy, keep); const m = Math.hypot(u, v) || 1; u /= m; v /= m; } X += u * step; Y += v * step; dx = u; dy = v; if (X < 0 || Y < 0 || X >= w || Y >= h) break; const j = at(X, Y); if (Math.sqrt((p.from.L[j]! - L) ** 2 + 3.2 * ((p.from.a[j]! - A) ** 2 + (p.from.b[j]! - B) ** 2)) > p.tol || p.where(j) < 0.05) break; pts.push([X, Y]); } return pts; };
        const pts = [...half(-1).reverse(), [x, y] as Pt, ...half(1)]; if ((pts.length - 1) * step < wide * 1.3) continue; let own = 0; for (const e of pts) if (!taken[key(e[0], e[1])]) own++; if (own < pts.length * 0.45) continue; for (const e of pts) taken[key(e[0], e[1])] = 1;
        const m: Mark = { pts, wide, at: order[i]! }; bins[nearest(mixes, pots, L, A, B)]!.push(m); marks.push(m);
      }
      const turn = [...bins.keys()].sort((a, b) => (mixes[a * 3]! - mixes[b * 3]!) * (dark ? 1 : -1));
      for (const b of turn) if (bins[b]!.length) { const L = mixes[b * 3]!, A = mixes[b * 3 + 1]!, B = mixes[b * 3 + 2]!; if (p.brush !== undefined) l.wash(bins[b]!.map((m) => { const q = m.pts.filter((_, i, e) => i % 4 === 0 || i === e.length - 1), r = rng.range(0.75, 1.2); return limb(q.map(([x, y]) => [x * k, y * k] as const), q.map((_, i) => wide * k * r * (0.7 + 0.3 * Math.sin(((i + 0.5) / q.length) * Math.PI))), { cap: 0.5 }); }), { color: [hexOf(L - 0.018, A, B), hexOf(L, A, B), hexOf(L + 0.018, A, B)], dry: p.brush, opacity: p.o.opacity ?? 0.95, seed: seedOf + q + "/" + b }); else l.stroke(bins[b]!.map((m) => curve(m.pts.filter((_, i, e) => i % 3 === 0 || i === e.length - 1).map(([x, y]) => [x * k, y * k]), { closed: false, steps: 3 })), { color: hexOf(L, A, B), width: wide * k, wobble: 0.35 * unit * k, taper: 0.6, seed: seedOf + q + "/" + b, ...p.o }); }
    } });
    put(name, c, arrival(s, marks));
  };
  /** Hair in locks and single hairs, the way it grows. */
  const locks = (name: Coat["name"], o2: Partial<StrokeOptions>, share: number): void => {
    let big = 0; for (let i = 0; i < n; i++) if (hair[i]! > 0.5) big++; if (big < n * 0.002) return;
    const pots = 18, size = Math.min(short * 0.5, Math.sqrt(big) * 0.9), use = Float32Array.from(hair, (v) => (v > 0.5 ? 1 : 0)), mixes = mixColours(sharp, use, pots, null), all = strands(goal, hair, size, seed + "hair").filter(() => rng() < share), marks: Mark[] = [];
    const c = paint("hair" + name, (l) => { const groups = new Map<string, { b: number; wide: number; shapes: Shape[] }>(); for (const q of all) { const b = nearest(mixes, pots, q.L, q.a, q.b), size2 = Math.max(1.6 * unit, Math.round(q.wide * 0.62)), id = b + "/" + size2; if (!groups.has(id)) groups.set(id, { b, wide: size2, shapes: [] }); groups.get(id)!.shapes.push(curve(q.pts.filter((_, i, e) => i % 2 === 0 || i === e.length - 1).map(([x, y]) => [x * k, y * k]), { closed: false, steps: 3 })); marks.push({ pts: q.pts, wide: q.wide, at: order[at(...q.pts[q.pts.length >> 1]!)]! }); }
      for (const [id, g] of [...groups].sort((a, b) => b[1].wide - a[1].wide)) l.stroke(g.shapes, { color: hexOf(mixes[g.b * 3]!, mixes[g.b * 3 + 1]!, mixes[g.b * 3 + 2]!), width: g.wide * k, wobble: 0.4 * unit * k, taper: 0.8, seed: "lock" + id, ...o2 }); });
    put(name, c, arrival(s, marks));
  };

  /** Eyes, glasses, mouth: smaller and smaller touches until they are right. */
  const features = (o2: Partial<StrokeOptions>): void => { for (const [q, wide] of [3.2, 2.3, 1.7, 1.25].entries()) strokes("fine", "feature" + q, [{ wide, long: 24 - q * 5, need: 0.034 - q * 0.004, tol: 0.05 - q * 0.006, from: q ? goal : sharp, way: near, where: (i) => (q < 3 ? smoothstep(0.12, 0.45, care[i]!) : smoothstep(0.5, 0.9, care[i]!)), bend: 0.45, gap: 0.7, o: { tooth: 0.12, pressure: 0.95, taper: 0.4, wobble: 0, ...o2 } }], 48); };
  const plain = (i: number) => (1 - skin[i]!) * (1 - 0.8 * hair[i]!), flesh = (i: number) => skin[i]! * (1 - 0.7 * care[i]!), fine = 0.55 + 0.6 * detail, worked = (i: number) => clamp(0.12 + 1.2 * care[i]! + 0.35 * figure[i]!);
  if (look === "pencil" || look === "coloured-pencil") {
    // Hatching in long parallel lines, darker where it is laid again; the paper does the lights.
    if (!grey) washes(broad, 12, 0.0012, dark ? 0.5 : 0.34, "tint");
    const one = (i: number) => (dark ? smoothstep(0.24, 0.5, goal.L[i]!) : 1 - smoothstep(0.8, 0.95, goal.L[i]!));
    strokes("strokes", "hatch", [
      { wide: 6, long: 120, need: 0.03, tol: 0.09, from: broad, way: form, where: (i) => one(i) * (1 - 0.6 * care[i]!), gap: 1, bend: 0.9, o: { tooth: 0.62, pressure: 0.6, opacity: 0.8, smudge: 0.12 } },
      { wide: 4, long: 80, need: 0.05, tol: 0.08, from: flat, way: form, where: (i) => one(i) * 0.9, gap: 1, bend: 0.88, o: { tooth: 0.55, pressure: 0.75, opacity: 0.85 } }]);
    locks("strokes", { tooth: 0.45, pressure: 0.8, opacity: 0.9 }, 1);
    for (const q of [0, 1]) strokes("fine", "point" + q, [{ wide: 2.6 / fine, long: 34, need: 0.05, tol: 0.07, from: q ? sharp : mid, way: near, where: (i) => worked(i) * 0.95, gap: 0.8, bend: 0.6, o: { tooth: 0.3, pressure: 0.92 } }]);
    features({ tooth: 0.25 });
  } else if (wet) {
    // Transparent layers, each darker and smaller, their edges left to dry; the brush only draws what the washes cannot.
    washes(broad, 6, 0.006, dark ? 0.85 : 0.66, "first"); washes(flat, 13, 0.0012, dark ? 0.7 : 0.5, "second"); washes(mid, 20, 0.0003, dark ? 0.7 : 0.4, "third", (i) => off(mid, flat, i) < 0.012 && care[i]! < 0.3 && goal.L[i]! > 0.5);
    strokes("strokes", "brush", [{ wide: 22, long: 110, need: 0.1, tol: 0.09, from: flat, way: form, where: (i) => 0.7 * (1 - 0.6 * skin[i]!), bend: 0.9, gap: 1, brush: 0.12, o: { opacity: 0.45 } }]);
    locks("strokes", { tooth: 0.12, pressure: 0.7, smudge: 0.5, opacity: 0.5 }, 0.5);
    strokes("fine", "tip", [{ wide: 5 / fine, long: 46, need: 0.075, tol: 0.06, from: mid, way: near, where: (i) => worked(i) * (goal.L[i]! < 0.72 ? 1 : 0.2), bend: 0.7, o: { tooth: 0.1, pressure: 0.75, smudge: 0.45, opacity: 0.7 } }]);
    features({ opacity: 0.85, smudge: 0.15 });
  } else if (look === "gouache") {
    // The house hand: opaque washes, loaded strokes that stay visible, chalk where it catches the light.
    washes(broad, 14, 0.002, 0.95, "under"); washes(flat, 22, 0.0005, 0.8, "over", (i) => off(broad, flat, i) < 0.018);
    strokes("strokes", "brush", [
      { wide: 30, long: 190, need: 0, tol: 0.08, from: broad, way: form, where: (i) => plain(i) * 0.8, bend: 0.9, gap: 0.85, brush: 0.3, o: {} },
      { wide: 24, long: 130, need: 0, tol: 0.05, from: broad, way: form, where: (i) => flesh(i) * 0.8, bend: 0.93, gap: 0.8, brush: 0.18, o: { opacity: 0.7 } },
      { wide: 12, long: 100, need: 0.04, tol: 0.06, from: flat, way: form, where: () => 1, bend: 0.82, brush: 0.22, o: { opacity: 0.88 } }]);
    locks("strokes", { tooth: 0.25, pressure: 0.85, smudge: 0.15 }, 1);
    strokes("fine", "small", [{ wide: 6 / fine, long: 44, need: 0.042, tol: 0.055, from: mid, way: near, where: worked, bend: 0.65, brush: 0.1, o: { opacity: 0.92 } }]);
    strokes("fine", "point", [{ wide: 2.8 / fine, long: 28, need: 0.04, tol: 0.055, from: sharp, way: near, where: (i) => clamp(care[i]! * 1.4 + 0.1), bend: 0.5, o: { tooth: 0.18, pressure: 0.92 } }]);
    features({});
    strokes("fine", "catch", [{ wide: 9, long: 70, need: 0, tol: 0.05, from: flat, way: form, where: (i) => 0.12 * plain(i) * smoothstep(0.55, 0.8, goal.L[i]!), bend: 0.85, gap: 1.8, o: { tooth: 0.8, pressure: 0.6, opacity: 0.8 } }]);
  } else {
    const mixed = look === "mixed";
    washes(broad, 14, 0.002, mixed ? 0.92 : 0.8, "under"); washes(flat, 22, 0.0005, mixed ? 0.75 : 0.55, "over", (i) => off(broad, flat, i) < 0.018);
    strokes("strokes", "chalk", [
      { wide: 25, long: 210, need: 0, tol: 0.1, from: broad, way: form, where: (i) => plain(i) * (mixed ? 0.42 : 0.7), bend: 0.88, gap: 1, o: { tooth: 0.88, pressure: 0.62, smudge: 0 } },
      { wide: 26, long: 170, need: 0, tol: 0.055, from: broad, way: form, where: (i) => flesh(i) * 0.75, bend: 0.93, gap: 0.8, o: { tooth: 0.42, pressure: 0.6, smudge: 0.86, opacity: 0.72 } },
      { wide: 12, long: 110, need: 0.045, tol: 0.07, from: flat, way: form, where: (i) => 1 - 0.75 * skin[i]!, bend: 0.8, o: { tooth: 0.78, pressure: 0.72, smudge: 0.04 } },
      { wide: 11, long: 74, need: 0.035, tol: 0.045, from: flat, way: form, where: (i) => skin[i]!, bend: 0.85, o: { tooth: 0.36, pressure: 0.66, smudge: 0.72, opacity: 0.85 } }]);
    locks("strokes", { tooth: 0.5, pressure: 0.82, smudge: 0.1 }, 1);
    strokes("fine", "stick", [{ wide: 5.4 / fine, long: 40, need: 0.045, tol: 0.06, from: mid, way: near, where: worked, bend: 0.6, o: { tooth: 0.32, pressure: 0.85, smudge: 0.25 } }]);
    for (const q of [0, 1]) strokes("fine", "point" + q, [{ wide: (q ? 2.2 : 3) / fine, long: 26, need: 0.042, tol: 0.055, from: sharp, way: near, where: (i) => clamp(care[i]! * 1.4 + (mixed ? 0.12 : 0.05)), bend: 0.5, o: { tooth: 0.22, pressure: 0.92 } }]);
    features({ tooth: 0.2 });
    // Loose pencil over the calm places, so the drawing shows in the paint.
    if (mixed) strokes("fine", "loose", [{ wide: 2.4, long: 90, need: 0, tol: 0.12, from: sharp, way: form, where: (i) => 0.1 * plain(i) * (1 - care[i]!), bend: 0.85, gap: 2.4, o: { tooth: 0.5, pressure: 0.72 } }]);
  }
  if (o.line) { const tone = o.line, of = outlines(s, seed, 110), marks = of.map((m) => m as Mark); put("lines", paint("own lines", (l) => draw(l, of, k, unit * 0.9, (m) => (tone === "own" ? hexOf(dark ? Math.min(0.42, m.L * 0.7) : m.L * 0.55, grey ? 0 : m.a * 0.9, grey ? 0 : m.b * 0.9) : tone), "own", 0.7, 0.75)), arrival(s, marks, 0.1)); }
  return coats;
}
type Line = Mark & { L: number; a: number; b: number };
function draw(l: Layer, of: readonly Line[], k: number, unit: number, colour: (m: Line) => Hex, seed: string, pressure: number, opacity: number): void { for (const [i, m] of of.entries()) l.stroke(curve(m.pts.filter((_, j, e) => j % 2 === 0 || j === e.length - 1).map(([x, y]) => [x * k, y * k]), { closed: false, steps: 3 }), { color: colour(m), width: m.wide * unit * k, tooth: 0.5, pressure, opacity, taper: 0.8, wobble: 0.7 * unit * k, seed: seed + i }); }

/** Outlines in one colour, drawn on line after line: faces first. */
export function traced(s: Study, paint: Paint, colour: Hex, seed: string): Coat {
  const unit = Math.min(s.w, s.h) / 760, of = outlines(s, seed).sort((a, b) => a.at - b.at), sizes = of.map((m) => m.pts.length), whole = sizes.reduce((a, b) => a + b, 0) || 1, when = new Float32Array(s.w * s.h).fill(2); let past = 0;
  // Several lines are under way at once, each at the pace of a hand.
  for (const [i, m] of of.entries()) { const from = (past / whole) * 0.8, long = Math.min(0.2, 0.05 + (sizes[i]! / whole) * 2.4), n = m.pts.length - 1, r = m.wide * 2.6 * unit; past += sizes[i]!; for (let j = 0; j <= n; j++) { const [x, y] = m.pts[j]!; for (let v = Math.max(0, Math.floor(y - r)); v <= Math.min(s.h - 1, y + r); v++) for (let u = Math.max(0, Math.floor(x - r)); u <= Math.min(s.w - 1, x + r); u++) { const q = v * s.w + u; when[q] = Math.min(when[q]!, from + (j / Math.max(1, n)) * long); } } }
  const soft = mix(colour, "#ffffff", 0.15);
  return { name: "lines", when, canvas: paint("traced", (l) => { draw(l, of.map((m) => ({ ...m, wide: m.wide * 2.6 })), s.k, unit, () => soft, "dusty", 0.3, 0.35); draw(l, of.map((m) => ({ ...m, wide: m.wide * 1.25 })), s.k, unit, () => colour, "trace", 0.95, 1); }) };
}

/** Loose dry-brush strokes that go round the picture and keep off every face. */
export function accents(s: Study, paint: Paint, colour: Hex, seed: string): Coat {
  const { w, h, care, skin } = s, r = makeRng(seed + "accents"), S = Math.min(w, h), busy = blur(Float32Array.from(skin, (v, i) => Math.max(v, care[i]!)), w, h, Math.round(S * 0.02)), marks: Mark[] = [], [L, A, B] = toLab(colour), tries: { m: Mark; cost: number; a: number }[] = [];
  for (let i = 0; i < 260; i++) { const a = r() * TAU, sweep = r.range(0.4, 0.95) * r.sign(), out = r.range(0.84, 0.94), drift = r.range(-0.07, 0.07), pts: Pt[] = Array.from({ length: 30 }, (_, j) => { const t = a + (j / 29) * sweep, q = out + drift * (j / 29 - 0.5), c = Math.cos(t), z = Math.sin(t), e = (c ** 4 + z ** 4) ** (-1 / 4); return [w / 2 + c * e * q * w * 0.5, h / 2 + z * e * q * h * 0.5]; }); let cost = 0; for (const [x, y] of pts) cost += busy[clamp(Math.floor(y), 0, h - 1) * w + clamp(Math.floor(x), 0, w - 1)]!; tries.push({ m: { pts, wide: S * r.range(0.018, 0.034), at: 0 }, cost: cost / 30, a }); }
  for (const t of tries.sort((a, b) => a.cost - b.cost)) { if (marks.length >= 7 || t.cost > 0.14) break; const p = t.m.pts; if (marks.some((m) => m.pts.some((q, j) => j % 5 === 0 && p.some((e, l) => l % 5 === 0 && Math.hypot(q[0] - e[0], q[1] - e[1]) < S * 0.1)))) continue; marks.push(t.m); } marks.forEach((m, i) => (m.at = i / Math.max(1, marks.length)));
  // A loaded brush running dry, and beside some of them a thinner touch of the same paint.
  const c = paint("accents", (l) => marks.forEach((m, i) => { const go = (pts: readonly Pt[], wide: number, colour: Hex[], dry: number, id: string) => { const q = pts.filter((_, j) => j % 3 === 0); l.oil(curve(q.map(([x, y]) => [x * s.k, y * s.k]), { closed: false }), { color: colour, width: [wide * s.k * 0.75, wide * s.k], length: [S * s.k * 0.3, S * s.k * 0.6], dry, ridge: 0.45, vary: 0.4, load: 0.7, seed: id }); }, light = hexOf(Math.min(0.95, L + 0.09), A * 0.85, B * 0.9), deep = hexOf(L - 0.05, A * 1.05, B); go(m.pts, m.wide, [deep, colour, light], 0.75, "accent" + i); go(m.pts.slice(3, 26).map(([u, v]) => [u + (w / 2 - u) * 0.02, v + (h / 2 - v) * 0.02]), m.wide * 0.6, [colour, light], 0.95, "over" + i); if (i % 2 === 0) { const [x, y] = [w / 2, h / 2], g = 1 - (m.wide * 1.5) / S; go(m.pts.slice(5, 24).map(([u, v]) => [x + (u - x) * g, y + (v - y) * g]), m.wide * 0.32, [light], 0.85, "thin" + i); } }));
  return { name: "strokes", canvas: c, when: arrival(s, marks.map((m) => ({ ...m, wide: m.wide * 2.4 })), 0.3) };
}
