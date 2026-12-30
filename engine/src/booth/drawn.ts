// One photo drawn in a dry or wet material: pastel, pencil, watercolour or a mix, on light or dark paper. One hand in all of them: soft layered washes, loose strokes along the form, paper grain, and thin broken lines in a darker shade of each thing's own colour. Every coat is checked against the photo and the next goes only where it still falls short.
import { TAU, clamp, lerp, makeRng, smoothstep } from "../math.ts";
import { labToRgb, mix, toLab } from "../colour.ts";
import { curve, limb } from "../shapes.ts";
import { blur, calm, grain, look as see, mixColours, nearest, soften } from "../repaint/see.ts";
import { ease, lines, patches } from "../repaint/trace.ts";
import { strands } from "../repaint/hair.ts";
import { cleared, features } from "./face.ts";
import type { Features, Tone } from "./face.ts";
import type { Alpha } from "../repaint/index.ts";
import type { Picture } from "../repaint/see.ts";
import type { Pt } from "../repaint/trace.ts";
import type { FoundFace } from "../people/index.ts";
import type { Hex, Layer, Shape, StrokeOptions } from "../types.ts";

export const LOOKS = ["gouache", "oil", "pastel", "pencil", "coloured-pencil", "watercolour", "mixed"] as const;
export type Look = (typeof LOOKS)[number];
export interface Seen { mask: Alpha; skin: Alpha | null; hair: Alpha | null; worn?: Alpha | null; faces: readonly FoundFace[] }
/** Something laid on the picture, and when each place of it arrives: 0 first, 1 last, at the size of the study. */
export interface Coat { name: "wash" | "strokes" | "fine" | "lines"; canvas: OffscreenCanvas; when: Float32Array }
export interface Study { w: number; h: number; k: number; picture: Picture; skin: Float32Array; hair: Float32Array; figure: Float32Array; care: Float32Array; order: Float32Array; /** Round each eye, where glasses would be. */ glass: Float32Array; face: Features }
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
  return { w, h, k, picture, skin, hair, figure, care, order, glass, face: features(picture, seen.faces, skin, hair, blur(fit(seen.worn ?? null, w, h), w, h, 1)) };
}

/** The photo read into a few big plain shapes: some tones for the hair, the skin, the clothes and the place, each area rounded off, smaller only where a face needs it. */
export function simplified(s: Study, goal: Picture): { area: Picture; tone: Picture } {
  const { w, h, skin, hair, figure, care } = s, n = w * h, unit = Math.min(w, h) / 760, big = calm(calm(goal, Math.round(15 * unit)), Math.round(9 * unit)), near = calm(goal, Math.max(2, Math.round(4.5 * unit))), from: Picture = { w, h, L: new Float32Array(n), a: new Float32Array(n), b: new Float32Array(n) };
  const fine = blur(care, w, h, Math.round(4 * unit)); for (let i = 0; i < n; i++) { const t = smoothstep(0.25, 0.6, fine[i]!); from.L[i] = lerp(big.L[i]!, near.L[i]!, t); from.a[i] = lerp(big.a[i]!, near.a[i]!, t); from.b[i] = lerp(big.b[i]!, near.b[i]!, t); }
  const kind = Uint8Array.from(figure, (v, i) => (v < 0.5 ? 0 : hair[i]! > 0.5 || s.face.beardAt[i] === 2 || (s.face.beardAt[i] && from.L[i]! < s.face.flesh * 0.68) ? 1 : skin[i]! > 0.4 ? 2 : 3)), pots = [5, 5, 5, 8], first = [0, 5, 10, 15], all = 23, tones = new Float32Array(all * 3), labels = new Uint8Array(n);
  for (const [k, many] of pots.entries()) { const use = Float32Array.from(kind, (v) => (v === k ? 1 : 0)), mixes = mixColours(from, use, many, null); tones.set(mixes, first[k]! * 3); for (let i = 0; i < n; i++) if (kind[i] === k) labels[i] = first[k]! + nearest(mixes, many, from.L[i]!, from.a[i]!, from.b[i]!); }
  // Each place goes to the tone most of its surroundings have, so every area has one round edge.
  const most = new Float32Array(n), to = new Uint8Array(n); for (let q = 0; q < all; q++) { const on = Float32Array.from(labels, (v) => (v === q ? 1 : 0)), wide = blur(on, w, h, Math.round(7 * unit)), small = blur(on, w, h, Math.max(1, Math.round(2 * unit))); for (let i = 0; i < n; i++) { const v = lerp(wide[i]!, small[i]!, smoothstep(0.2, 0.55, fine[i]!)); if (v > most[i]!) { most[i] = v; to[i] = q; } } }
  patches(to, w, h, Math.round(n * 0.00012), Math.round(n * 0.004), care);
  const out: Picture = { w, h, L: new Float32Array(n), a: new Float32Array(n), b: new Float32Array(n) }; for (let i = 0; i < n; i++) { const q = to[i]! * 3; out.L[i] = tones[q]!; out.a[i] = tones[q + 1]!; out.b[i] = tones[q + 2]!; } return { area: out, tone: from };
}

/** Calm everywhere but round the eyes, where a thin frame must not be lost. */
function plainer(s: Study, short: number): Picture { const p = s.picture, far = calm(p, Math.round(short * 0.01)), near = calm(p, Math.max(1, Math.round(short * 0.003))), mix2 = (a: Float32Array, b: Float32Array) => Float32Array.from(a, (v, i) => lerp(v, b[i]!, smoothstep(0.1, 0.5, Math.max(s.care[i]!, s.glass[i]!)))); return { w: p.w, h: p.h, L: mix2(far.L, near.L), a: mix2(far.a, near.a), b: mix2(far.b, near.b) }; }
/** Lines the photo already holds, longest and plainest first: faces, glasses, hair, then the rest. */
export function outlines(s: Study, seed: string, most = 150, plain = false): (Mark & { L: number; a: number; b: number })[] {
  const { w, h, picture, skin, hair, figure, care } = s, short = Math.min(w, h), g = grain(soften(plain ? plainer(s, short) : calm(picture, Math.max(2, Math.round(short * 0.006))), 1), 2), rim = blur(figure, w, h, 2), n = w * h;
  const skinNear = blur(skin, w, h, Math.round(short * 0.012)), weight = new Float32Array(n);
  for (let i = 0; i < n; i++) weight[i] = plain && s.face.taken[i]! > 0.05 ? 0 : 0.55 + 0.75 * smoothstep(0.05, 0.4, skinNear[i]!) + 0.8 * Math.max(care[i]!, s.glass[i]!) + 0.7 * (1 - Math.abs(2 * rim[i]! - 1)) - 0.45 * smoothstep(0.6, 1, hair[i]!);
  const taken = new Uint8Array(n), gap = Math.max(2, Math.round(short * 0.009)), out: (Mark & { L: number; a: number; b: number; worth: number })[] = [], at = (x: number, y: number) => clamp(Math.floor(y), 0, h - 1) * w + clamp(Math.floor(x), 0, w - 1);
  const claim = (pts: readonly Pt[]) => { for (const [x, y] of pts) for (let v = -gap; v <= gap; v++) for (let u = -gap; u <= gap; u++) { const X = Math.floor(x + u), Y = Math.floor(y + v); if (X >= 0 && Y >= 0 && X < w && Y < h) taken[Y * w + X] = 1; } };
  const add = (raw: readonly Pt[], worth: number, wide: number, least: number) => {
    // Only the stretches where no line runs yet: one edge, one line.
    let run: Pt[] = []; const done: Pt[][] = []; for (const p of raw) { if (taken[at(p[0], p[1])]) { if (run.length > least) done.push(run); run = []; } else run.push(p); } if (run.length > least) done.push(run);
    for (const r of done) { claim(r); const pts = ease(r, 7, 3, false), i = at(...r[r.length >> 1]!); let o = 0; for (const p of pts) o += s.order[at(p[0], p[1])]!; out.push({ pts, wide, at: o / pts.length, L: picture.L[i]!, a: picture.a[i]!, b: picture.b[i]!, worth }); }
  };
  const found = lines(g, w, h, 0.42, 0.17, Math.round(short * 0.035), weight).map((l) => { const m = l.pts.map(([x, y]) => Math.max(care[at(x, y)]!, s.glass[at(x, y)]!) + 0.6 * skinNear[at(x, y)]!), c = m.reduce((a, b) => a + b, 0) / m.length; return { l, c, worth: l.strength * Math.min(3, l.pts.length / (short * 0.08)) * (1 + 1.6 * c) }; }).sort((a, b) => b.worth - a.worth);
  for (const f of found) { if (out.length > most) break; add(f.l.pts, f.worth, f.c > 0.5 ? 2.6 : 3.4, Math.round(short * (f.c > 0.4 ? 0.02 : 0.045) * (plain ? 1.6 : 1))); }
  const tall = short * 0.4, locks = strands(picture, hair, tall, seed + "locks").sort((a, b) => b.pts.length * b.wide - a.pts.length * a.wide), wide = Math.round(short * 0.02); let many = 0;
  for (const l of locks) { if (many > (plain ? 12 : 26)) break; const free = l.pts.filter((p) => !taken[at(p[0], p[1])]).length; if (free < l.pts.length * 0.8 || l.pts.length * Math.max(1, l.wide * 0.4) < short * 0.1) continue; const before = out.length; add(resampled(l.pts), 0.3, 2.4, 6); if (out.length > before) { many++; for (const p of l.pts) for (let v = -wide; v <= wide; v += 2) for (let u = -wide; u <= wide; u += 2) taken[at(p[0] + u, p[1] + v)] = 1; } }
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

export interface DrawnOptions { look: Look; paper: Hex; detail: number; seed: string; /** What to show outlines in: a colour of their own, or each thing's own, darker. */ line: Hex | "own" | false; /** As close to the photo as the material goes, instead of a painting of it. */ close: boolean }
/** Paint the photo. The coats lie on bare paper, first to last. */
export function drawn(s: Study, W: number, H: number, paint: Paint, o: DrawnOptions): Coat[] {
  const { w, h, k, skin, hair, figure, order } = s, care = o.close ? s.care : s.care.map((v, i) => v * (1 - clamp(s.face.taken[i]! * 3)) * (s.face.rims.length ? 1 - s.glass[i]! : 1)), picture = o.close ? s.picture : cleared(s.picture, s.face.taken, Math.min(s.w, s.h) / 90), { look, paper, detail, seed } = o, n = w * h, short = Math.min(w, h), dark = toLab(paper)[0] < 0.5, rng = makeRng(seed + look), coats: Coat[] = [], unit = short / 760;
  const at = (x: number, y: number) => clamp(Math.floor(y), 0, h - 1) * w + clamp(Math.floor(x), 0, w - 1), hue = colourless(s.picture) ? 0 : 1, grey = look === "pencil" || !hue, wet = look === "watercolour";
  // What the picture should become: the photo's own colours a little cleaner, its deepest darks opened, in greys for a plain pencil.
  // Light and dark are drawn a little further apart than the camera saw them, form by form. Pencil and watercolour leave the lights to the paper.
  const goal: Picture = { w, h, L: new Float32Array(n), a: new Float32Array(n), b: new Float32Array(n) }, round = blur(picture.L, w, h, Math.round(26 * unit)), tight = blur(picture.L, w, h, Math.max(1, Math.round(5 * unit))), tones = Float32Array.from(picture.L).sort(), low = tones[Math.floor(n * 0.02)]!, high = Math.max(low + 0.2, tones[Math.floor(n * (grey ? 0.86 : 0.97))]!), airy = !dark && (grey || wet || look === "coloured-pencil") ? 1 : 0;
  for (let i = 0; i < n; i++) { const own = picture.L[i]!, L0 = clamp(own + 0.4 * (tight[i]! - round[i]!) + 0.35 * (own - tight[i]!), 0, 1), L = lerp(L0, 0.1 + 0.88 * clamp((L0 - low) / (high - low)) ** 0.86, airy * 0.8), a = picture.a[i]!, b = picture.b[i]!, C = Math.hypot(a, b), body = Math.max(0, 1 - skin[i]!), c = grey ? 0 : (1 + 0.16 * body * (1 - smoothstep(0.08, 0.16, C))) * (C > 0.15 ? (0.15 + (C - 0.15) * 0.4) / C : 1); goal.L[i] = grey ? 0.1 + 0.87 * L : lerp(0.095, 0.985, L); goal.a[i] = a * c; goal.b[i] = b * c;
    // A painter's palette is a step cleaner than a camera's: light skin without mud, hair in warm darks, clear colour elsewhere.
    if (!o.close && !grey) { const beard = s.face.beardAt[i] === 2 || (s.face.beardAt[i]! && L0 < s.face.flesh * 0.68) ? 1 : 0, locksHere = Math.max(hair[i]!, beard), grown = s.face.beardAt[i] === 2, flesh = clamp(skin[i]! - locksHere) * smoothstep(0.28, 0.42, L0), rest = clamp(1 - flesh - locksHere), sum = flesh + locksHere + rest, l = grown ? 0.24 : goal.L[i]!, A = grown ? 0 : goal.a[i]!, B = grown ? 0.004 : goal.b[i]!, cap = (v: number) => { const m = Math.hypot(A, B) * v; return m > 0.1 ? (v * (0.1 + (m - 0.1) * 0.5)) / m : v; }, more = cap(1.3);
      goal.L[i] = clamp((flesh * (0.25 + 0.78 * l) + locksHere * (0.29 + (l - 0.36) * 1.3) + rest * (0.05 + l)) / sum, 0.1, 0.98); goal.a[i] = (flesh * A * 0.74 + locksHere * (A * 0.7 + 0.012 * hue) + rest * A * more) / sum; goal.b[i] = (flesh * B * 1.02 + locksHere * (B * 0.75 + 0.018 * hue) + rest * B * more) / sum; } }
  const flat = calm(goal, Math.max(2, Math.round(9 * unit))), broad = calm(goal, Math.max(3, Math.round(20 * unit))), mid = calm(goal, Math.max(1, Math.round(4 * unit))), sharp = soften(goal, 1);
  const form = grain(soften(broad, Math.round(5 * unit)), Math.round(17 * unit), 0.0006), near = grain(soften(goal, 1), Math.max(2, Math.round(4 * unit)), 0.0002);
  const now = canvas(W, H); now.fillStyle = paper; now.fillRect(0, 0, W, H);
  const put = (name: Coat["name"], c: OffscreenCanvas, when: Float32Array) => { c = trim(c); now.drawImage(c, 0, 0); coats.push({ name, canvas: c, when }); }, state = (): Picture => soften(see(now.getImageData(0, 0, W, H), w, h, null).picture, Math.max(1, Math.round(1.6 * unit)));
  // Loose paint stops short of a corner or two, well away from any face.
  const bare = o.close ? null : corners(s, W, H, paint, seed), trim = (c: OffscreenCanvas): OffscreenCanvas => { if (!bare) return c; const x = canvas(W, H); x.drawImage(c, 0, 0); x.globalCompositeOperation = "destination-out"; x.drawImage(bare, 0, 0); return x.canvas; };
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
  interface Pass { wide: number; long: number; need: number; tol: number; from: Picture; way: typeof form; where(i: number): number; o: Partial<StrokeOptions>; gap?: number; bend?: number; /** A loaded brush instead of a stick: how dry it is. */ brush?: number; /** How far a stroke strays in lightness from the area it is in. */ vary?: number; /** The shortest stroke worth laying, in widths. */ least?: number; /** How much lighter than its area it is laid. */ lift?: number }
  const strokes = (name: Coat["name"], seedOf: string, list: readonly Pass[], pots = 40): void => {
    const was = state(), all = Float32Array.from({ length: n }, (_, i) => (list.some((p) => p.where(i) > 0.02) ? 1 : 0)), mixes = mixColours(sharp, all, pots, null), marks: Mark[] = [];
    const c = paint(seedOf, (l) => { for (const [q, p] of list.entries()) {
      const wide = p.wide * unit, cell = Math.max(1.2, wide * (p.gap ?? 0.8)), cols = Math.ceil(w / cell), rows = Math.ceil(h / cell), taken = new Uint8Array(cols * rows), key = (x: number, y: number) => clamp(Math.floor(y / cell), 0, rows - 1) * cols + clamp(Math.floor(x / cell), 0, cols - 1), seeds: Pt[] = [], bins = Array.from({ length: pots * 3 }, () => [] as Mark[]), step = Math.max(1, wide * 0.4), keep = p.bend ?? 0.6;
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const X = (x + rng.range(0.1, 0.9)) * cell, Y = (y + rng.range(0.1, 0.9)) * cell; if (X < w && Y < h && rng() < p.where(at(X, Y))) seeds.push([X, Y]); }
      for (let i = seeds.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [seeds[i], seeds[j]] = [seeds[j]!, seeds[i]!]; }
      for (const [x, y] of seeds) {
        const i = at(x, y); if (taken[key(x, y)] || off(p.from, was, i) < p.need) continue; const L = p.from.L[i]!, A = p.from.a[i]!, B = p.from.b[i]!, reach = p.long * unit * rng.range(0.55, 1.25) * 0.5;
        const half = (sign: number) => { const pts: Pt[] = []; let X = x, Y = y, dx = 0, dy = 0; for (let d = 0; d < reach; d += step) { const t = p.way.angle[at(X, Y)]!; let u = Math.cos(t), v = Math.sin(t); if (!pts.length) { u *= sign; v *= sign; } else { if (u * dx + v * dy < 0) { u = -u; v = -v; } u = lerp(u, dx, keep); v = lerp(v, dy, keep); const m = Math.hypot(u, v) || 1; u /= m; v /= m; } X += u * step; Y += v * step; dx = u; dy = v; if (X < 0 || Y < 0 || X >= w || Y >= h) break; const j = at(X, Y); if (Math.sqrt((p.from.L[j]! - L) ** 2 + 3.2 * ((p.from.a[j]! - A) ** 2 + (p.from.b[j]! - B) ** 2)) > p.tol || p.where(j) < 0.05) break; pts.push([X, Y]); } return pts; };
        const pts = [...half(-1).reverse(), [x, y] as Pt, ...half(1)]; if ((pts.length - 1) * step < wide * (p.least ?? 1.3)) continue; let own = 0; for (const e of pts) if (!taken[key(e[0], e[1])]) own++; if (own < pts.length * 0.45) continue; for (const e of pts) taken[key(e[0], e[1])] = 1;
        const m: Mark = { pts, wide, at: order[i]! }; bins[nearest(mixes, pots, L, A, B) + (p.vary ? Math.floor(rng() * 3) * pots : 0)]!.push(m); marks.push(m);
      }
      const turn = [...bins.keys()].sort((a, b) => (mixes[(a % pots) * 3]! - mixes[(b % pots) * 3]!) * (dark ? 1 : -1));
      for (const b of turn) if (bins[b]!.length) { const c3 = (b % pots) * 3, L = mixes[c3]! + (p.vary ?? 0) * [0, 1, -1][Math.floor(b / pots)]! + (p.lift ?? 0), A = mixes[c3 + 1]!, B = mixes[c3 + 2]!; if (p.brush !== undefined) l.wash(bins[b]!.map((m) => { const q = m.pts.filter((_, i, e) => i % 4 === 0 || i === e.length - 1), r = rng.range(0.75, 1.2); return limb(q.map(([x, y]) => [x * k, y * k] as const), q.map((_, i) => wide * k * r * (0.7 + 0.3 * Math.sin(((i + 0.5) / q.length) * Math.PI))), { cap: 0.5 }); }), { color: [hexOf(L - 0.018, A, B), hexOf(L, A, B), hexOf(L + 0.018, A, B)], dry: p.brush, opacity: p.o.opacity ?? 0.95, seed: seedOf + q + "/" + b }); else l.stroke(bins[b]!.map((m) => curve(m.pts.filter((_, i, e) => i % 3 === 0 || i === e.length - 1).map(([x, y]) => [x * k, y * k]), { closed: false, steps: 3 })), { color: hexOf(L, A, B), width: wide * k, wobble: 0.35 * unit * k, taper: 0.6, seed: seedOf + q + "/" + b, ...p.o }); }
    } });
    put(name, c, arrival(s, marks));
  };
  /** Hair in locks and single hairs, the way it grows. */
  const locks = (name: Coat["name"], o2: Partial<StrokeOptions>, share: number, bold = 1): void => {
    let big = 0; for (let i = 0; i < n; i++) if (hair[i]! > 0.5) big++; if (big < n * 0.002) return;
    const pots = 18, size = Math.min(short * 0.5, Math.sqrt(big) * 0.9), use = Float32Array.from(hair, (v) => (v > 0.5 ? 1 : 0)), mixes = mixColours(sharp, use, pots, null), all = strands(bold > 1 ? flat : goal, hair, size, seed + "hair").filter((q) => rng() < share && (bold === 1 || q.pts.length > 24 * unit)).map((q) => ({ ...q, wide: Math.max(q.wide, 3 * unit) * bold })), marks: Mark[] = [];
    const c = paint("hair" + name, (l) => { const groups = new Map<string, { b: number; wide: number; shapes: Shape[] }>(); for (const q of all) { const b = nearest(mixes, pots, q.L, q.a, q.b), size2 = Math.max(1.6 * unit, Math.round(q.wide * 0.62)), id = b + "/" + size2; if (!groups.has(id)) groups.set(id, { b, wide: size2, shapes: [] }); groups.get(id)!.shapes.push(curve(q.pts.filter((_, i, e) => i % 2 === 0 || i === e.length - 1).map(([x, y]) => [x * k, y * k]), { closed: false, steps: 3 })); marks.push({ pts: q.pts, wide: q.wide, at: order[at(...q.pts[q.pts.length >> 1]!)]! }); }
      for (const [id, g] of [...groups].sort((a, b) => b[1].wide - a[1].wide)) l.stroke(g.shapes, { color: hexOf(mixes[g.b * 3]!, mixes[g.b * 3 + 1]!, mixes[g.b * 3 + 2]!), width: g.wide * k, wobble: 0.4 * unit * k, taper: 0.8, seed: "lock" + id, ...o2 }); });
    put(name, c, arrival(s, marks));
  };

  /** Eyes, glasses, mouth: smaller and smaller touches until they are right. */
  const features = (o2: Partial<StrokeOptions>): void => { for (const [q, wide] of [3.2, 2.3, 1.7, 1.25].entries()) strokes("fine", "feature" + q, [{ wide, long: 24 - q * 5, need: 0.034 - q * 0.004, tol: 0.05 - q * 0.006, from: q ? goal : sharp, way: near, where: (i) => (q < 3 ? smoothstep(0.12, 0.45, care[i]!) : smoothstep(0.5, 0.9, care[i]!)), bend: 0.45, gap: 0.7, o: { tooth: 0.12, pressure: 0.95, taper: 0.4, wobble: 0, ...o2 } }], 48); };
  /** The features, drawn simply over the paint: small shapes and a few lines, each in a colour the photo has there. */
  const drawFace = (f: Features, stick: boolean): void => {
    if (!f.eyes.length && !f.lips.length && !f.rims.length && !f.beard.length) return;
    const X = (pts: readonly Pt[]) => pts.map(([x, y]) => [x * k, y * k] as const), hex = ([L, a, b]: Tone, dl = 0, c = 1) => hexOf(clamp(L + dl, 0.08, 0.97), grey ? 0 : a * c, grey ? 0 : b * c), marks: Mark[] = [], note = (pts: readonly Pt[], wide: number) => { const run = resampled(pts); if (run.length) marks.push({ pts: run, wide, at: order[at(...run[run.length >> 1]!)]! }); }, bit = { patches: 0, pooling: 0.2, mottle: 0.3, variation: 0.3, family: 0, rough: 0.2 }, ink = { tooth: stick ? 0.45 : 0.2, wobble: 0.4 * unit * k };
    const c = paint("face", (l) => {
      if (f.beard.length) for (const [q, dl] of [0, 0.07, -0.05].entries()) { const own = f.beard.filter((_, i) => i % 3 === q); if (own.length) l.stroke(own.map((b) => curve(X([[b.x, b.y], [b.x + Math.cos(b.angle) * b.size * 0.6, b.y + Math.sin(b.angle) * b.size * 0.6], [b.x + Math.cos(b.angle + 0.12) * b.size * 1.3, b.y + Math.sin(b.angle + 0.12) * b.size * 1.3]]), { closed: false, steps: 3 })), { ...ink, color: hexOf(clamp(0.2 + dl, 0.12, 0.4), grey ? 0 : 0.014, grey ? 0 : 0.024), width: (stick ? 2.4 : 5) * unit * k, taper: 0.7, tooth: 0.35, seed: "beard" + q }); }
      for (const b of f.beard) note([[b.x, b.y], [b.x + Math.cos(b.angle) * b.size, b.y + Math.sin(b.angle) * b.size]], 6 * unit);
      for (const [i, m] of f.lips.entries()) {
        const rosy = ([L, a, b]: Tone, dl: number): Tone => [clamp(L + dl, 0.3, 0.8), clamp(a, 0.045, 0.07), clamp(b, 0.024, 0.045)], how = { ...bit, opacity: stick ? 0.6 : 0.95, wobble: 0.6 * unit * k };
        l.wash(curve(X(m.top), { closed: true, steps: 3 }), { ...how, color: hex(rosy(m.tone, -0.03)), seed: "top" + i }); l.wash(curve(X(m.low), { closed: true, steps: 3 }), { ...how, color: hex(rosy(m.tone, 0.05)), seed: "low" + i }); if (m.open) l.wash(curve(X(m.open), { closed: true, steps: 3 }), { ...how, color: hex(m.inside), seed: "open" + i });
        l.stroke(curve(X(m.line), { closed: false, steps: 4 }), { ...ink, color: hex([0.3, 0.05, 0.025]), width: m.wide * 0.035 * k, taper: 0.7, seed: "between" + i }); note(m.top, m.wide * 0.12); note(m.low, m.wide * 0.16); note(m.line, m.wide * 0.2);
      }
      for (const [i, e] of f.eyes.entries()) {
        const shape = curve(X([...e.up, ...[...e.down].reverse().slice(1, -1)]), { closed: true, steps: 3 }), dark: Tone = [0.24, 0.016, 0.022];
        if (e.brow) { l.wash(curve(X(e.brow), { closed: true, steps: 3 }), { ...bit, color: hex(e.browTone, -0.02), soft: 2 * unit * k, dry: 0.2, opacity: stick ? 0.55 : 0.92, seed: "brow" + i }); note(e.brow, e.wide * 0.2); }
        l.wash(shape, { ...bit, color: grey ? "#efede8" : "#e2d8cc", opacity: 0.92, wobble: 0.3 * unit * k, seed: "white" + i });
        if (e.iris) { const { x, y, r } = e.iris, L = clamp(e.tone[0], 0.2, 0.5); l.dabs([[x * k, y * k]], { color: hexOf(L, grey ? 0 : 0.02, grey ? 0 : Math.max(0.03, e.tone[2])), size: r * 2 * k, squash: 0.98, tooth: 0, within: shape, seed: "iris" + i }); l.dabs([[x * k, y * k]], { color: "#1a1412", size: r * 1.02 * k, squash: 0.98, tooth: 0, within: shape, seed: "pupil" + i }); l.dabs([[(x - r * 0.3) * k, (y - r * 0.35) * k]], { color: "#fffaf0", size: r * 0.5 * k, squash: 0.9, tooth: 0, within: shape, seed: "glint" + i }); note([[x - r, y], [x + r, y]], r * 2); }
        const turn = Math.atan2(e.up[8]![1] - e.up[0]![1], e.up[8]![0] - e.up[0]![0]), fold = e.wide * 0.13; l.stroke(curve(X(e.up), { closed: false, steps: 4 }), { ...ink, color: hex(dark), width: e.wide * 0.1 * k, taper: 0.45, seed: "lid" + i }); l.stroke(curve(X(e.down.slice(1, 8)), { closed: false, steps: 4 }), { ...ink, color: hex([0.42, 0.035, 0.035]), width: e.wide * 0.03 * k, taper: 0.8, opacity: 0.75, seed: "under" + i });
        l.stroke(curve(X(e.up.slice(1, 8).map(([x, y]): Pt => [x + Math.sin(turn) * fold, y - Math.cos(turn) * fold])), { closed: false, steps: 4 }), { ...ink, color: hex([0.45, 0.045, 0.04]), width: e.wide * 0.03 * k, taper: 0.9, opacity: 0.7, seed: "fold" + i }); note(e.up, e.wide * 0.3); note(e.down, e.wide * 0.2);
      }
      for (const [i, m] of f.rims.entries()) for (const [j, run] of m.runs.entries()) { const line = curve(X(run.filter((_, q, a) => q % 3 === 0 || q === a.length - 1)), { closed: false, steps: 5 }), how = { ...ink, tooth: 0.1, taper: 0.1, pressure: 1, seed: "rim" + i + j }; l.stroke(line, { ...how, color: m.clear ? hex([0.5, 0.012, 0.012]) : hex([Math.min(m.tone[0], 0.19), m.tone[1] * 0.5, m.tone[2] * 0.5]), width: m.wide * k }); l.stroke(line, { ...how, color: m.clear ? "#e9e6df" : hex([0.45, 0.004, 0.006]), width: m.wide * (m.clear ? 0.42 : 0.12) * k, opacity: m.clear ? 0.95 : 0.6 }); note(run, m.wide * 1.6); }
    });
    put("fine", c, arrival(s, marks));
  };
  const plain = (i: number) => (1 - skin[i]!) * (1 - 0.8 * hair[i]!), flesh = (i: number) => skin[i]! * (1 - 0.7 * care[i]!), fine = 0.55 + 0.6 * detail, worked = (i: number) => clamp(0.12 + 1.2 * care[i]! + 0.35 * figure[i]!);
  if (!o.close) {
    // A painting of the photo: big plain areas laid as washes, loaded strokes along the form that stop at their edges, and small touches only for eyes, glasses and mouth.
    const { area, tone } = simplified(s, goal), way = grain(soften(broad, Math.round(4 * unit)), Math.round(20 * unit), 0.0003), read = calm(goal, Math.max(1, Math.round(2.4 * unit)));
    // The rim of a pair of glasses is drawn with the features, however thin and clear it is.
    const rim = blur(Float32Array.from(s.glass, (v, i) => s.face.rims.length ? 0 : v * smoothstep(0.1, 0.24, near.edge[i]!)), w, h, 1); for (let i = 0; i < n; i++) if (rim[i]! > 0.1) { const t = 0.6 * rim[i]!; read.L[i] = clamp(read.L[i]! + t * 4 * (goal.L[i]! - round[i]!), 0.05, 0.97); }
    // Lips, lids and brows are told apart from the skin a little more plainly than the camera did.
    const far = Math.round(22 * unit), A = blur(goal.a, w, h, far), B = blur(goal.b, w, h, far); for (let i = 0; i < n; i++) if (care[i]! > 0.2) { const t = smoothstep(0.2, 0.7, care[i]!); read.L[i] = clamp(read.L[i]! + 0.3 * t * (read.L[i]! - round[i]!), 0.05, 0.97); read.a[i] = read.a[i]! + 1.1 * t * (read.a[i]! - A[i]!); read.b[i] = read.b[i]! + 0.6 * t * (read.b[i]! - B[i]!); }
    const stick = look === "pencil" || look === "coloured-pencil", chalky = look === "pastel" || look === "mixed", body = (i: number) => (stick || wet ? (dark ? smoothstep(0.24, 0.5, goal.L[i]!) : 1 - smoothstep(0.82, 0.96, goal.L[i]!)) : 1);
    if (stick) { if (!grey) washes(area, 20, 0.0004, dark ? 0.5 : 0.42, "area"); }
    else if (wet) { washes(area, 7, 0.004, dark ? 0.85 : 0.6, "under"); washes(area, 28, 0.0002, dark ? 0.75 : 0.62, "area"); }
    else { washes(area, 9, 0.004, 1, "under"); washes(area, 28, 0.0002, chalky ? 0.75 : 0.9, "area"); }
    // The same three sizes of stroke in every material: wide over the calm places, softer on skin, smaller where a form turns.
    const mark: Partial<StrokeOptions> = stick ? { tooth: 0.6, pressure: 0.72, opacity: 0.9, smudge: 0.05 } : { tooth: 0.82, pressure: 0.66, opacity: 0.95, smudge: 0.05 }, soft: Partial<StrokeOptions> = stick ? mark : { tooth: 0.5, pressure: 0.62, opacity: 0.8, smudge: 0.6 };
    if (look === "oil") {
      const near2 = (X: number, Y: number) => at(X / k, Y / k), sheet = { closed: true, pts: [[-20, -20], [W + 20, -20], [W + 20, H + 20], [-20, H + 20]] as const };
      put("strokes", paint("oil", (l) => { l.oil(sheet, { color: (X, Y) => { const i = near2(X, Y); return hexOf(tone.L[i]!, tone.a[i]!, tone.b[i]!); }, flow: (X, Y) => way.angle[near2(X, Y)]!, width: [13 * unit * k, 30 * unit * k], length: [70 * unit * k, 190 * unit * k], ridge: 0.7, vary: 0.05, jitter: 0.12, seed: "oil" }); }), Float32Array.from(order));
    } else strokes("strokes", "loaded", stick || chalky ? [
      { wide: stick ? 7 : 27, long: stick ? 190 : 230, need: 0, tol: 0.08, from: tone, way, where: (i) => plain(i) * body(i) * (stick ? 0.9 : 0.75), bend: 0.92, gap: stick ? 1.15 : 0.95, vary: 0.035, least: 2.4, o: mark },
      { wide: stick ? 6 : 22, long: 140, need: 0, tol: 0.055, from: tone, way, where: (i) => flesh(i) * body(i) * 0.8, bend: 0.92, gap: stick ? 1.2 : 0.9, vary: 0.02, least: 2, o: soft },
      { wide: stick ? 4.5 : 12, long: 90, need: stick ? 0.07 : 0.04, tol: 0.06, from: tone, way, where: (i) => 0.8 * body(i) * (1 - hair[i]!), bend: 0.85, gap: 1, vary: 0.02, least: 3, o: mark }] : [
      { wide: 40, long: 230, need: wet ? 0.05 : 0, tol: 0.07, from: tone, way, where: (i) => plain(i) * body(i) * (wet ? 0.45 : 0.8), bend: 0.92, gap: 0.85, brush: wet ? 0.12 : 0.35, vary: 0.025, least: 2.4, o: { opacity: wet ? 0.35 : 0.8 } },
      { wide: 26, long: 130, need: wet ? 0.04 : 0, tol: 0.05, from: tone, way, where: (i) => flesh(i) * body(i) * (wet ? 0.4 : 0.8), bend: 0.92, gap: 0.85, brush: wet ? 0.08 : 0.25, vary: 0.014, least: 2, o: { opacity: wet ? 0.3 : 0.65 } },
      { wide: 13, long: 90, need: 0.04, tol: 0.06, from: tone, way, where: (i) => 0.8 * body(i) * (1 - hair[i]!), bend: 0.85, gap: 1, brush: wet ? 0.08 : 0.2, vary: 0.014, least: 3, o: { opacity: wet ? 0.45 : 0.8 } }]);
    if (look !== "oil") locks("strokes", stick || chalky ? { ...mark, pressure: 0.82 } : wet ? { tooth: 0.12, pressure: 0.75, smudge: 0.4, opacity: 0.55 } : { tooth: 0.3, pressure: 0.85, smudge: 0.1 }, stick ? 0.7 : 0.4, stick ? 1.5 : 3);
    if (!stick) strokes("strokes", "shine", [{ wide: 7, long: 210, need: 0, tol: 0.09, from: tone, way, where: (i) => 0.3 * hair[i]! * smoothstep(0.02, 0.1, tone.L[i]! - round[i]! + 0.04), bend: 0.9, gap: 2.6, vary: 0, least: 7, o: { tooth: 0.6, pressure: 0.75, opacity: 0.85 }, lift: 0.13 }]);
    for (const [q, wide] of [5.5, 3.6, 2.5].entries()) strokes("fine", "touch" + q, [{ wide, long: 34 - q * 6, need: [0.05, 0.04, 0.032][q]!, tol: 0.055, from: read, way: near, where: (i) => Math.max(smoothstep(0.3, 0.6, care[i]!), rim[i]!), bend: 0.6, gap: 0.8, least: 3, o: { tooth: 0.15, pressure: 0.92, taper: 0.4, wobble: 0 } }], 32);
    if (!stick && !wet) strokes("fine", "catch", [{ wide: 8, long: 120, need: 0, tol: 0.05, from: tone, way, where: (i) => 0.1 * plain(i) * smoothstep(0.5, 0.75, goal.L[i]!), bend: 0.9, gap: 2.4, vary: 0.05, o: { tooth: 0.85, pressure: 0.6, opacity: 0.8 } }]);
    drawFace(s.face, stick);
  } else if (look === "pencil" || look === "coloured-pencil") {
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
  if (o.line) { const tone = o.line, of = outlines(s, seed, 110, !o.close), marks = of.map((m) => m as Mark); put("lines", paint("own lines", (l) => draw(l, of, k, unit * (o.close ? 0.9 : 1.6), (m) => (tone === "own" ? hexOf(dark ? Math.min(0.42, m.L * 0.7) : m.L * 0.55, grey ? 0 : m.a * 0.9, grey ? 0 : m.b * 0.9) : tone), "own", 0.7, 0.75)), arrival(s, marks, 0.1)); }
  return coats;
}
/** One torn corner and a smaller one, where there is least to lose. */
function corners(s: Study, W: number, H: number, paint: Paint, seed: string): OffscreenCanvas {
  const { w, h, skin, hair, care } = s, r = makeRng(seed + "corners"), S = Math.min(W, H), near = Math.min(w, h) * 0.24;
  const cost = ([x, y]: readonly [number, number]) => { let c = 0; for (let v = 0; v < near; v += 3) for (let u = 0; u < near - v; u += 3) { const i = Math.round(y ? h - 1 - v : v) * w + Math.round(x ? w - 1 - u : u); c += skin[i]! + 0.5 * hair[i]! + 3 * care[i]!; } return c * (1 + 0.2 * r()) + r() * 0.01; };
  const best = ([[0, 0], [1, 0], [0, 1], [1, 1]] as const).map((at) => ({ at, c: cost(at) })).sort((a, b) => a.c - b.c).slice(0, 2);
  return paint("bare", (l) => { for (const [i, { at: [x, y] }] of best.entries()) { const k = S * (i ? 0.6 : 1), a = r.range(0.15, 0.22) * k, b = r.range(0.09, 0.15) * k, X = (v: number) => (x ? W - v : v), Y = (v: number) => (y ? H - v : v), pts: Pt[] = [[X(-0.04 * S), Y(-0.04 * S)], [X(a), Y(-0.04 * S)]]; for (let j = 0; j <= 9; j++) { const t = j / 9; pts.push([X(a * (1 - t) ** 1.7 + r.range(-0.005, 0.007) * k), Y(b * (1 - (1 - t) ** 0.6) + r.range(-0.006, 0.006) * k)]); } pts.push([X(-0.04 * S), Y(b)]); l.wash(curve(pts, { closed: true, steps: 3 }), { color: "#ffffff", opacity: 1, patches: 0, pooling: 0, mottle: 0, variation: 0, rough: 0.5, wobble: 0.003 * S, seed: "corner" + i }); } });
}
/** A black and white photo stays black and white. */
const colourless = (p: Picture) => { let c = 0; for (let i = 0; i < p.L.length; i += 7) c += Math.hypot(p.a[i]!, p.b[i]!); return (c * 7) / p.L.length < 0.008; };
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
