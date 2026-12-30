// Repaints a frame of film as a painting: a few big washes for the ground, a clear shape with one outline for each figure, its features, and chalk.
import { hexToRgb, mix, tint, toLab } from "../colour.ts";
import { bad } from "../errors.ts";
import { clamp, lerp, makeRng, smoothstep } from "../math.ts";
import { palettes } from "../palettes.ts";
import { curve, ellipse, limb } from "../shapes.ts";
import { blur, calm, cover, fill as within, grain, look, mixColours, nearest, soften } from "./see.ts";
import { follow, sample } from "./follow.ts";
import { findFaces } from "./faces.ts";
import { figure } from "./figure.ts";
import { ease, lines, patches } from "./trace.ts";
import { strands } from "./hair.ts";
import type { Alpha, Grain, Picture, Recolour } from "./see.ts";
import type { Face } from "./faces.ts";
import type { Flow } from "./follow.ts";
import type { Pt } from "./trace.ts";
import type { Pixels } from "../../../skills/daubwright/assets/engine/engine-api.d.ts";
import type { Hex, Layer, Seed, Shape, Stage } from "../types.ts";

export type { Alpha, Recolour } from "./see.ts";
export { createFinder } from "./finder/index.ts";
export type { Finder } from "./finder/index.ts";
export interface RepaintOptions {
  width: number; height: number; colours?: "own" | keyof typeof palettes | readonly Hex[]; recolour?: Recolour;
  line?: Hex | "own" | false; detail?: number; seed?: Seed;
  /** Lift dark film toward daylight before painting: true (default) as far as each shot needs, false never. */
  light?: boolean;
  /** How closely the picture is studied: its short side in pixels while it is taken apart. Default 460; more keeps small faces, and takes longer. */
  sight?: number;
}
/** A face someone found: its features as places by MediaPipe's 478 numbers, in shares of the frame, or none; and its height as a share of the frame's height. */
export interface Features { x: number; y: number; size: number; points: readonly (readonly [number, number])[] | null; /** false: the places of its eyes are not to be trusted, and what the picture shows there is kept. */ eyes?: boolean }
export interface PaintOptions {
  mask?: Alpha; fresh?: boolean;
  /** Where the figures are, from createFinder().find(frame) or your own. Without it they are guessed from colour and movement. */
  figure?: Alpha;
  /** false paints the figures alone, on nothing, to stand in a scene of your own. Default true. */
  ground?: boolean;
  /** Where the brush should be finest, such as the skin of faces. The painter then does not look for faces itself. */
  fine?: Alpha;
  /** Where hair is. It is painted in locks and strands, in its own colours, and nothing else is. */
  hair?: Alpha;
  /** Faces whose eyes, nose and mouth are drawn in line over the paint, where `fine` shows them uncovered. */
  faces?: readonly Features[];
  /** Things to keep clear besides the faces it finds: centre and size as shares of the frame's width and height. Given once, they are followed. */
  keep?: readonly { x: number; y: number; size: number; /** Drop it after this many frames. Default: keep it until the next cut. */ frames?: number }[];
}
export interface Repainter { paint(frame: Pixels, options?: PaintOptions): Layer; reset(): void; dispose(): void }

interface Track { pts: Pt[]; age: number; L: number; a: number; b: number; turn: number; long: number; wide: number }
type Where = "ground" | "figure" | "near" | "all";
interface Coat { /** Full width in thousandths of the short side. */ width: number; long: number; gap: number; /** Error that calls for it; 0 lays it loosely, in drifts. */ need: number; tol: number; stick: boolean; where: Where }
const COATS: readonly Coat[] = [
  { width: 84, long: 5, gap: 0.75, need: 0, tol: 0.09, stick: false, where: "ground" },
  { width: 34, long: 5, gap: 0.8, need: 0, tol: 0.08, stick: false, where: "figure" },
  { width: 11, long: 5, gap: 0.8, need: 0.06, tol: 0.07, stick: false, where: "near" },
  { width: 5.5, long: 6, gap: 0.8, need: 0.055, tol: 0.06, stick: false, where: "near" },
  { width: 12, long: 20, gap: 1.6, need: 0, tol: 0.1, stick: true, where: "all" },
];
/** Upper lid, lower lid, middle of the iris, its rim, corners, middle of the lids. */
const EYES = [
  [[33, 246, 161, 160, 159, 158, 157, 173, 133], [133, 155, 154, 153, 145, 144, 163, 7, 33], 468, [469, 471, 470, 472], 33, 133, 159, 145],
  [[362, 398, 384, 385, 386, 387, 388, 466, 263], [263, 249, 390, 373, 374, 380, 381, 382, 362], 473, [474, 476, 475, 477], 362, 263, 386, 374],
] as const, NOSE = [98, 97, 2, 326, 327] as const, LIP = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308] as const, CHOPS = [78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308] as const;
const BROWS = [[70, 63, 105, 66, 107], [300, 293, 334, 296, 336]] as const, LIPS = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146] as const;
/** Faces under this height, in thousandths of the short side, are drawn by their features alone. */
const SMALL = 130;
const MIXES = 36, GROUND = 5, FIGURE = 10;

const hex2 = (v: number) => Math.round(clamp(v) * 255).toString(16).padStart(2, "0");
function labHex(L: number, a: number, b: number): Hex {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return ("#" + [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map((v) => hex2(v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)).join("")) as Hex;
}
type Mixer = (L: number, a: number, b: number, skin?: boolean) => Hex;
/**
 * How a seen colour becomes a mixed one. The film's own colours are kept, mixed as pigment would be:
 * no blacks, no neon. With another palette they move to its nearest colours, but skin is never pulled to another hue.
 */
function mixer(colours: RepaintOptions["colours"]): Mixer {
  const own = !colours || colours === "own", named = typeof colours === "string" && !own ? palettes[colours] : null, list = (own ? [] : named ? [named.paper, ...named.air, ...named.mass, ...named.subject, named.shade, named.glow, named.deep, ...named.accent] : (colours as readonly Hex[])).map((c) => toLab(c)), pull = own ? 0 : 1;
  return (L, a, b, skin = false) => {
    let l = 0, A = 0, B = 0, n = own ? 1 : 0;
    for (const c of list) { const d = 1.1 * (c[0] - L) ** 2 + 3.2 * ((c[1] - a) ** 2 + (c[2] - b) ** 2), k = Math.exp(-d / 0.005) + 1e-9 / (1e-4 + d); l += c[0] * k; A += c[1] * k; B += c[2] * k; n += k; }
    const C = Math.hypot(a, b), most = 0.09 + 0.1 * (1 - Math.exp(-Math.max(0, C - 0.09) / 0.08)), k = C > 0.09 ? most / C : 1.12, dark = 1 - smoothstep(0.12, 0.42, L), t = skin ? 0 : pull, plain = 0.07 + 0.925 * L;
    return labHex(lerp(plain, lerp(l / n, plain, 0.45), t), lerp(a * k, A / n, t), lerp(b * k - 0.018 * dark, B / n, t));
  };
}

export function createRepainter(stage: Pick<Stage, "layer">, options: RepaintOptions): Repainter {
  const { width, height, detail = 0.6, line = "own", seed = "repaint", light = true, sight = 460 } = options;
  if (!(width > 0 && height > 0)) bad("createRepainter: width and height must be above 0");
  if (line && line !== "own") hexToRgb(line);
  if (typeof options.colours === "string" && options.colours !== "own" && !(options.colours in palettes)) bad("createRepainter: colours is \"own\", a list, or one of " + Object.keys(palettes).join(", "));
  const short = Math.min(width, height), du = short / 1000, fine = lerp(1.35, 0.7, clamp(detail));
  const k = Math.max(1e-6, short / Math.min(short, sight)), w = Math.max(32, Math.round(width / k)), h = Math.max(32, Math.round(height / k)), perDu = du / k;
  const mixed = mixer(options.colours), toHex = (L: number, a: number, b: number) => mixed(L, a, b, skins.some((q) => 0.35 * (L - q[0]) ** 2 + 5 * ((a - q[1]) ** 2 + (b - q[2]) ** 2) < 0.007)), layer = stage.layer({ w: width, h: height, seed }), out = stage.layer({ w: width, h: height, seed: seed + "out" });
  const coats = COATS.map((c) => ({ ...c, px: c.width * perDu * (c.stick ? 1 : fine), slots: Array.from({ length: MIXES }, (): (Track | null)[] => []) }));
  let lamp = { bend: 0, top: 0, a: 0, b: 0 };
  let mixes: Float32Array | null = null, before: Float32Array | null = null, body: Float32Array | null = null, drawn: Float32Array | null = null, focus: Float32Array | null = null, glance: Float32Array | null = null, near: Float32Array = new Float32Array(w * h), skins: [number, number, number][] = [], kept: (Face & { left: number })[] = [], count = 0;
  interface Cut { pots: Float32Array | null; labels: Uint8Array | null }
  const earth: Cut = { pots: null, labels: null }, form: Cut = { pots: null, labels: null };
  let mane: Float32Array | null = null;
  /** What the painting should look like so far, so a coat goes only where the last one fell short. */
  const now: Picture = { w, h, L: new Float32Array(w * h), a: new Float32Array(w * h), b: new Float32Array(w * h) };

  let alone = false, push: number | null = null, tint0: { a: number; b: number } | null = null, quiet: Float32Array | null = null;
  const reset = () => { mixes = before = body = drawn = focus = glance = null; for (const m of [earth, form]) { m.pots = null; m.labels = null; } push = tint0 = quiet = null; kept = []; skins = []; lamp = { bend: 0, top: 0, a: 0, b: 0 }; for (const c of coats) c.slots = c.slots.map(() => []); };
  const at = (x: number, y: number) => clamp(Math.floor(y), 0, h - 1) * w + clamp(Math.floor(x), 0, w - 1);
  const apart = (p: Picture, i: number, t: { L: number; a: number; b: number }) => Math.sqrt((p.L[i]! - t.L) ** 2 + 4.5 * ((p.a[i]! - t.a) ** 2 + (p.b[i]! - t.b) ** 2));

  /** Open up a dark picture as an eye would: middle tones to the middle, the brightest near white. Settles slowly inside a shot, so the light does not pump. */
  function brighten(p: Picture, use: Float32Array): void {
    const seen: number[] = []; for (let i = 0; i < use.length; i += 7) if (use[i]! > 0.5) seen.push(p.L[i]!); if (!seen.length) return;
    seen.sort((a, b) => a - b); const top = Math.max(0.35, seen[Math.floor(seen.length * 0.985)]!), mid = clamp(seen[seen.length >> 1]! / top, 0.05, 0.95), want = { top: Math.max(1, Math.min(1.7, 0.94 / top)), bend: clamp(Math.log(0.56) / Math.log(mid), 0.5, 1) }, t = lamp.top ? 0.08 : 1;
    // The tint of the light shows on the palest of the bright things, not on the brightest, which may be a yellow dog. Part of it is taken out, so wool is white again.
    const bright = seen[Math.floor(seen.length * 0.8)]!, pale: [number, number, number][] = []; for (let i = 0; i < use.length; i += 7) if (use[i]! > 0.5 && p.L[i]! >= bright) pale.push([Math.hypot(p.a[i]!, p.b[i]!), p.a[i]!, p.b[i]!]);
    pale.sort((x, y) => x[0] - y[0]); const n = Math.max(1, Math.ceil(pale.length * 0.15)); let A = 0, B = 0; for (let i = 0; i < n; i++) { A += pale[i]![1]; B += pale[i]![2]; }
    { const most = Math.min(1, 0.05 / (Math.hypot(A, B) / n + 1e-6)); A *= most; B *= most; }
    lamp = { top: lerp(lamp.top, want.top, t), bend: lerp(lamp.bend, want.bend, t), a: lerp(lamp.a, A / n, t), b: lerp(lamp.b, B / n, t) };
    if (lamp.top < 1.02 && lamp.bend > 0.98) return;
    const low = 0.12 ** lamp.bend;
    for (let i = 0; i < use.length; i++) {
      const L = p.L[i]!; if (L < 1e-4) continue;
      // A strong colour is a thing's own: it is lifted less and keeps its hue, or a yellow coat turns to cream and its shade to brick.
      const own = smoothstep(0.085, 0.135, Math.hypot(p.a[i]!, p.b[i]!)), up = clamp(((L * lamp.top + 0.12) ** lamp.bend - low) / (1.12 ** lamp.bend - low)), v = lerp(up, Math.min(up, L * 1.12), own * 0.75), k = Math.min(1.25, (v / L) ** 0.3) * (1 + 0.12 * own), t = 0.6 * Math.min(1, v) * (1 - own); p.L[i] = v; p.a[i] = (p.a[i]! - lamp.a * t) * k; p.b[i] = (p.b[i]! - lamp.b * t) * k; }
  }

  /** A mask over the whole frame, at the size and crop this painter works in. */
  function drape(m: Alpha, frame: Pixels): Float32Array {
    const c = cover(frame.width, frame.height, w / h), out = new Float32Array(w * h), v = (x: number, y: number) => m.alpha[clamp(y, 0, m.height - 1) * m.width + clamp(x, 0, m.width - 1)]! / 255;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { const X = ((c.x + ((x + 0.5) / w) * c.w) / frame.width) * m.width - 0.5, Y = ((c.y + ((y + 0.5) / h) * c.h) / frame.height) * m.height - 0.5, a = Math.floor(X), b = Math.floor(Y), s = X - a, t = Y - b; out[i] = (v(a, b) * (1 - s) + v(a + 1, b) * s) * (1 - t) + (v(a, b + 1) * (1 - s) + v(a + 1, b + 1) * s) * t; }
    return out;
  }

  /** Where the drawing must stay clear: 1 on a face, fading out around it. */
  function attend(light: Float32Array, flow: Flow | null, keep: PaintOptions["keep"], frame: Pixels, told: Float32Array | null): void {
    for (const f of kept) { f.left--; if (flow) { const u = sample(flow.u, w, h, f.x, f.y), v = sample(flow.v, w, h, f.x, f.y); f.x += u; f.y += v; } }
    kept = kept.filter((f) => f.left > 0);
    const add = (f: Face, left: number) => { const same = kept.find((o) => !(f.score >= 99 && o.score >= 99) && Math.hypot(o.x - f.x, o.y - f.y) < (o.size + f.size) * 0.3); if (same) Object.assign(same, { x: lerp(same.x, f.x, 0.6), y: lerp(same.y, f.y, 0.6), size: lerp(same.size, f.size, 0.5), left: Math.max(same.left, left) }); else kept.push({ ...f, left }); };
    if (!told) for (const f of findFaces(light, w, h, Math.round(Math.min(w, h) * 0.06), 3)) if (f.score > 5 || kept.some((o) => Math.hypot(o.x - f.x, o.y - f.y) < o.size * 0.5)) add(f, 8);
    const c = cover(frame.width, frame.height, w / h);
    for (const q of keep ?? []) add({ x: ((q.x * frame.width - c.x) / c.w) * w, y: ((q.y * frame.height - c.y) / c.h) * h, size: ((q.size * frame.height) / c.h) * h, score: 99 }, q.frames ?? 1e9);
    near = told ? Float32Array.from(blur(told, w, h, 2), (v) => smoothstep(0.05, 0.5, v)) : new Float32Array(w * h);
    for (const f of kept) { const R = f.size * 0.85; for (let y = Math.max(0, Math.floor(f.y - R)); y < Math.min(h, f.y + R); y++) for (let x = Math.max(0, Math.floor(f.x - R)); x < Math.min(w, f.x + R); x++) { const i = y * w + x; near[i] = Math.max(near[i]!, 1 - smoothstep(0.6, 1, Math.hypot(x - f.x, y - f.y) / R)); } }
  }

  /** Eyes, noses and the like: the few small spots on the subject that differ most from what is round them. Works for animals and drawn faces too. */
  function spots(p: Picture, flow: Flow | null): void {
    const s = Math.min(w, h), R = Math.round(s * 0.055), found: { x: number; y: number; v: number }[] = [], was = glance, next = new Float32Array(w * h);
    if (was && flow) for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) next[i] = 0.86 * was[at(x - flow.u[i]! + 0.5, y - flow.v[i]! + 0.5)]!;
    // How round a spot is, at two sizes: strong for an eye or a nostril, nothing along a plain edge.
    const deep = blur(focus!, w, h, Math.round(s * 0.008)), spot = new Float32Array(w * h);
    for (const [size, weigh] of [[0.0065, 1.25], [0.012, 1]] as const) {
      const c = blur(p.L, w, h, Math.max(1, Math.round(s * size))), d = Math.max(2, Math.round(s * size * 1.7));
      for (let y = d; y < h - d; y++) for (let x = d; x < w - d; x++) { const i = y * w + x; if (deep[i]! < 0.75) continue; const m = 2 * c[i]!, xx = c[i - d]! + c[i + d]! - m, yy = c[i - d * w]! + c[i + d * w]! - m, xy = (c[i + d * w + d]! + c[i - d * w - d]! - c[i + d * w - d]! - c[i - d * w + d]!) / 4, det = xx * yy - xy * xy; if (det > 0) spot[i] = Math.max(spot[i]!, Math.sqrt(det) * weigh * (1 + 0.5 * next[i]!)); }
    }
    for (let y = 3; y < h - 3; y += 2) for (let x = 3; x < w - 3; x += 2) { const q = spot[y * w + x]!; if (q > 0.07) found.push({ x, y, v: q }); }
    found.sort((a, b) => b.v - a.v); const taken: typeof found = [];
    for (const f of found) { if (taken.length >= 8) break; if (taken.every((t) => Math.hypot(t.x - f.x, t.y - f.y) > R)) taken.push(f); }
    for (const f of taken) for (let y = f.y - R; y <= f.y + R; y++) for (let x = f.x - R; x <= f.x + R; x++) { if (y < 0 || x < 0 || y >= h || x >= w) continue; const i = y * w + x; next[i] = Math.max(next[i]!, 1 - smoothstep(0.55, 1, Math.hypot(x - f.x, y - f.y) / R)); }
    glance = next; for (let i = 0; i < next.length; i++) near[i] = Math.max(near[i]!, next[i]! > 0.3 ? next[i]! : 0);
  }

  /** Deeper darks, cleaner lights, a little more colour: film sits in the middle, paint should not. */
  function grade(p: Picture): void {
    for (let i = 0; i < p.L.length; i++) { const L = clamp(p.L[i]!), C = Math.hypot(p.a[i]!, p.b[i]!), k = 1 + 0.22 * smoothstep(0.02, 0.06, C); p.L[i] = L - 0.05 * Math.sin(2 * Math.PI * L); p.a[i]! *= k; p.b[i]! *= k; }
  }
  /** Shade on a coloured thing is painted as more of its colour, not as brown. */
  function warm(p: Picture, body: Float32Array, most: number, first: boolean): void {
    let A = 0, B = 0; for (let i = 0; i < body.length; i++) if (body[i]! > 0.5 && p.L[i]! > 0.55 && Math.hypot(p.a[i]!, p.b[i]!) > 0.09) { A += p.a[i]!; B += p.b[i]!; }
    // Both settle slowly inside a shot, or a coat would change colour as a face is found and lost.
    if (first) { tint0 = tint0 ? { a: lerp(tint0.a, A, 0.08), b: lerp(tint0.b, B, 0.08) } : { a: A, b: B }; quiet = quiet ? quiet.map((v, i) => lerp(v, near[i]!, 0.1)) : near.slice(); }
    const hue = Math.atan2(tint0!.b, tint0!.a), lit = Math.hypot(tint0!.a, tint0!.b) > 9, near0 = quiet!;
    for (let i = 0; i < body.length; i++) {
      if (body[i]! < 0.5) continue; const C = Math.hypot(p.a[i]!, p.b[i]!), t = most * smoothstep(0.064, 0.1, C) * (1 - near0[i]!); if (!t) continue; const L = p.L[i]!; p.L[i] = L + 0.42 * Math.max(0, 0.74 - L) * t; const k = 1 + t * clamp(0.135 / C - 1, 0, 0.55) * (1 - smoothstep(0.62, 0.8, L)); p.a[i]! *= k; p.b[i]! *= k;
      if (lit) { const h0 = Math.atan2(p.b[i]!, p.a[i]!), off = Math.atan2(Math.sin(hue - h0), Math.cos(hue - h0)); if (Math.abs(off) < 0.9) { const turn = off * 0.55 * t, c = Math.cos(turn), s = Math.sin(turn), a = p.a[i]!, b = p.b[i]!; p.a[i] = a * c - b * s; p.b[i] = a * s + b * c; } }
    }
  }
  /** Set the figure's tone apart from the ground right round it. */
  function part(p: Picture, body: Float32Array, first: boolean): void {
    const R = Math.round(Math.min(w, h) * 0.05), near = blur(body, w, h, R); let f = 0, F = 0, g = 0, G = 0, sq = 0;
    for (let i = 0; i < near.length; i++) { const e = near[i]! * (1 - near[i]!) * 4; if (body[i]! > 0.5) { f += p.L[i]! * (0.2 + e); sq += p.L[i]! ** 2 * (0.2 + e); F += 0.2 + e; } else if (e > 0.2) { g += p.L[i]! * e; G += e; } }
    if (F < 9 || G < 9) return;
    // A figure both dark and light stands out by itself. Which way the rest are pushed is settled once a shot, and moves slowly.
    if (first) { const d = f / F - g / G, own = Math.sqrt(Math.max(0, sq / F - (f / F) ** 2)), way = push === null || !push ? (d < 0 ? -1 : 1) : Math.sign(push), want = clamp(0.24 - d * way, 0, 0.2) * way * (1 - smoothstep(0.1, 0.2, own)); push = push === null ? want : lerp(push, want, 0.06); }
    const short = push!;
    for (let i = 0; i < near.length; i++) p.L[i] = clamp(p.L[i]! + (body[i]! > 0.5 ? 0.45 * short : -0.55 * short * smoothstep(0, 0.4, near[i]!)), 0.02, 0.99);
  }
  /** The ground without its figures: what is round them runs on behind. */
  function behind(p: Picture, body: Float32Array): Picture {
    const s = Math.min(w, h), open = Float32Array.from(blur(body, w, h, 2), (v) => (v > 0.04 ? 0 : 1)), reach = [0.03, 0.12, 0.5].map((r) => Math.round(s * r)), seen = reach.map((r) => blur(open, w, h, r));
    const fill = (c: Float32Array) => { const kept = c.map((v, i) => v * open[i]!), far = reach.map((r) => blur(kept, w, h, r)); return c.map((v, i) => { if (open[i]) return v; for (let q = 0; q < far.length; q++) if (seen[q]![i]! > 0.06 || q === far.length - 1) return far[q]![i]! / Math.max(1e-4, seen[q]![i]!); return v; }); };
    return { w, h, L: fill(p.L), a: fill(p.a), b: fill(p.b) };
  }

  /** Cut a region into patches of flat colour and wash them in, large ones first, each a little over its neighbours so no gap shows. */
  function shapes(p: Picture, on: (i: number) => boolean, flow: Flow | null, map: Cut, o: { count: number; settle: number; least: number; calm: number; /** How much light and dark count against hue. */ tone: number; told: Float32Array | null; over: number; soft: number; name: string }): void {
    const use = new Float32Array(w * h); let size = 0; for (let i = 0; i < use.length; i++) if (on(i)) { use[i] = 1; size++; } if (size < 30) { map.pots = map.labels = null; return; }
    const seen: Picture = o.tone === 1 ? p : { ...p, L: p.L.map((v, i) => v * lerp(o.tone, 1, near[i]!)) }, pots = (map.pots = mixColours(seen, use, o.count, map.pots)), cost = new Float32Array(w * h).fill(1e9), next = new Uint8Array(w * h), was = map.labels, one = new Float32Array(w * h), old = new Uint8Array(w * h).fill(255);
    if (was && flow) for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) if (flow.miss[i]! < 0.06) old[i] = was[at(x - flow.u[i]! + 0.5, y - flow.v[i]! + 0.5)]!;
    for (let q = 0; q < o.count; q++) {
      const L = pots[q * 3]!, a = pots[q * 3 + 1]!, b = pots[q * 3 + 2]!;
      for (let i = 0; i < one.length; i++) one[i] = Math.min(0.05, (seen.L[i]! - L) ** 2 + (o.told ? 5 : 11) * ((p.a[i]! - a) ** 2 + (p.b[i]! - b) ** 2)) - (old[i] === q ? 0.0022 : 0);
      const s = blur(one, w, h, o.settle); for (let i = 0; i < s.length; i++) if (s[i]! < cost[i]!) { cost[i] = s[i]!; next[i] = q; }
    }
    for (let i = 0; i < next.length; i++) if (!use[i]) next[i] = 255;
    const found = patches(next, w, h, Math.round(size * o.least), Math.round(size * o.calm), o.told); map.labels = next;
    const low = new Float32Array(found.patches.length * 4), ids = new Map<number, number>(); found.patches.forEach((f, j) => { ids.set(found.of[at(f.pts[0]![0], f.pts[0]![1])]!, j); });
    for (let i = 0; i < next.length; i++) { const j = ids.get(found.of[i]!); if (j === undefined) continue; low[j * 4]! += p.L[i]!; low[j * 4 + 1]! += p.a[i]!; low[j * 4 + 2]! += p.b[i]!; low[j * 4 + 3]! += 1; }
    for (let i = 0; i < next.length; i++) { const j = ids.get(found.of[i]!); if (j === undefined) continue; const q = low[j * 4 + 3]!; now.L[i] = low[j * 4]! / q; now.a[i] = low[j * 4 + 1]! / q; now.b[i] = low[j * 4 + 2]! / q; }
    found.patches.forEach((f, j) => {
      const n = low[j * 4 + 3]! || 1, big = f.area / size, tight = o.told ? 0.45 : 1; if (f.pts.length < 6) return;
      const pts = swell(ease(f.pts, Math.max(2, Math.round((big > 0.02 ? 9 : 4) * tight * fine)), 3, true), o.over).map(([x, y]): Pt => [x * k, y * k]), c = toHex(low[j * 4]! / n, low[j * 4 + 1]! / n, low[j * 4 + 2]! / n); if (pts.length < 4) return;
      layer.wash({ pts, closed: true }, { color: [tint(c, { l: -0.05, c: 1.06, h: -7 }), c, tint(c, { l: 0.045, c: 0.95, h: 8 })], variation: big > 0.08 ? 1 : 0.45, mottle: 0.4, patches: big > 0.08 ? 0.7 : 0.1, pooling: 0.2, blooms: big > 0.2 ? 2 : big > 0.08 ? 1 : 0, wobble: 2 * du, rough: 0.25, family: o.told ? 0.1 : 0.22, soft: o.soft * du, seed: o.name + f.label });
    });
  }

  /** A pot of paint is remixed a little each page. A stroke must not change colour with it. */
  const strayed = (q: number, t: Track) => Math.sqrt((mixes![q * 3]! - t.L) ** 2 + 4.5 * ((mixes![q * 3 + 1]! - t.a) ** 2 + (mixes![q * 3 + 2]! - t.b) ** 2)) > 0.09;

  function track(coat: (typeof coats)[number], index: number, p: Picture, g: Grain, use: Float32Array, flow: Flow | null): void {
    const cell = Math.max(1.5, coat.px * coat.gap), cols = Math.ceil(w / cell) + 1, rows = Math.ceil(h / cell) + 1, taken = new Uint8Array(cols * rows), rng = makeRng(seed + "/" + index + "/" + count), step = Math.max(1, coat.px * 0.45);
    const key = (x: number, y: number) => clamp(Math.floor(y / cell), 0, rows - 1) * cols + clamp(Math.floor(x / cell), 0, cols - 1);
    const cloud = coat.need === 0 ? (x: number, y: number) => Math.sin(x * 0.031 + 1.3 * Math.sin(y * 0.021 + 2)) + Math.sin(y * 0.037 + 1.7 * Math.sin(x * 0.017)) : null;
    const short = (i: number) => Math.hypot(p.L[i]! - now.L[i]!, 1.6 * (p.a[i]! - now.a[i]!), 1.6 * (p.b[i]! - now.b[i]!));
    const inside = (i: number) => (coat.where !== "ground" && coat.where !== "near" && mane && mane[i]! > 0.4 ? false : coat.where === "all" ? !alone || focus![i]! > 0.9 : coat.where === "ground" ? focus![i]! < 0.3 : coat.where === "figure" ? focus![i]! > 0.7 : near[i]! > 0.35 && focus![i]! > 0.3);
    const needed = (i: number) => use[i]! > 0.5 && inside(i) && (coat.need === 0 || short(i) > coat.need);
    const draw = (x: number, y: number, t: Track): Pt[] => {
      const half = (sign: number) => {
        const pts: Pt[] = []; let X = x, Y = y, dx = 0, dy = 0;
        for (let d = 0; d < (coat.px * coat.long * t.long) / 2; d += step) {
          const i = at(X, Y), a = g.angle[i]! + t.turn; let nx = Math.cos(a), ny = Math.sin(a);
          if (!pts.length) { nx *= sign; ny *= sign; } else { if (nx * dx + ny * dy < 0) { nx = -nx; ny = -ny; } nx = nx * 0.5 + dx * 0.5; ny = ny * 0.5 + dy * 0.5; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; }
          X += nx * step; Y += ny * step; dx = nx; dy = ny;
          if (X < 0 || Y < 0 || X >= w || Y >= h) { pts.push([X, Y]); break; }
          const j = at(X, Y); if (use[j]! < 0.5 || !inside(j) || (pts.length > 1 && apart(p, j, t) > coat.tol)) break;
          pts.push([X, Y]);
        }
        return pts;
      };
      return [...half(-1).reverse(), [x, y], ...half(1)];
    };
    const claim = (t: Track): number => { let own = 0; const mine = new Set<number>(); for (const q of t.pts) mine.add(key(q[0], q[1])); for (const c of mine) { if (!taken[c]) own++; } return own / mine.size; };
    const mark = (t: Track) => { for (const q of t.pts) taken[key(q[0], q[1])] = 1; };

    // Carry what is there, oldest slots first, and lift what no longer fits.
    coat.slots.forEach((slots, q) => { for (let s = 0; s < slots.length; s++) {
      const t = slots[s]; if (!t) continue;
      t.age++;
      if (flow) for (const q of t.pts) { const u = sample(flow.u, w, h, q[0], q[1]), v = sample(flow.v, w, h, q[0], q[1]); q[0] += u; q[1] += v; }
      const m = t.pts[t.pts.length >> 1]!, i = at(m[0], m[1]);
      if (m[0] < 0 || m[1] < 0 || m[0] >= w || m[1] >= h || use[i]! < 0.5 || apart(p, i, t) > coat.tol * 1.2 || strayed(q, t) || (coat.need && !needed(i) && rng() < 0.6)) { slots[s] = null; continue; }
      const strays = t.pts.reduce((n, q) => n + (apart(p, at(q[0], q[1]), t) > coat.tol * 1.3 ? 1 : 0), 0);
      if (strays || t.age % 9 === 0) { t.pts = draw(m[0], m[1], t); if (t.pts.length < (near[i]! > 0.5 ? 3 : 7)) { slots[s] = null; continue; } }
      if (claim(t) < 0.3) { slots[s] = null; continue; }
      mark(t);
    } });
    // Fill the gaps in a shuffled order.
    const seeds: Pt[] = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (!taken[y * cols + x]) seeds.push([(x + rng.range(0.15, 0.85)) * cell, (y + rng.range(0.15, 0.85)) * cell]);
    for (let i = seeds.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [seeds[i], seeds[j]] = [seeds[j]!, seeds[i]!]; }
    for (const [x, y] of seeds) {
      if (x >= w || y >= h || taken[key(x, y)]) continue;
      const i = at(x, y); if (!needed(i) || (cloud && cloud(x / perDu / 2.4, y / perDu / 2.4) < (coat.stick ? 1.4 + near[i]! * 2 : (coat.where === "ground" ? 0.55 : 0.4) + near[i]! * 2))) continue;
      const t: Track = { pts: [], age: Math.floor(rng() * 9), L: p.L[i]!, a: p.a[i]!, b: p.b[i]!, turn: rng.range(-0.14, 0.14) * (coat.stick ? 0.4 : 1), long: rng.range(0.65, 1.3), wide: rng.range(0.75, 1.2) * (index > 1 ? 1 - 0.3 * near[i]! : 1) };
      t.pts = draw(x, y, t); if (t.pts.length < (coat.stick ? 7 : near[i]! > 0.5 ? 3 : 8) || claim(t) < 0.5) continue;
      mark(t);
      const slots = coat.slots[nearest(mixes!, MIXES, t.L, t.a, t.b)]!, free = slots.indexOf(null);
      if (free < 0) slots.push(t); else slots[free] = t;
    }
  }

  /** Note where a coat landed. */
  function landed(coat: (typeof coats)[number], p: Picture): void {
    const r = Math.max(1, Math.round(coat.px * 0.42)), done = new Uint8Array(w * h);
    for (const slots of coat.slots) for (const t of slots) if (t) for (const q of t.pts) for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { if (x * x + y * y > r * r) continue; const X = Math.floor(q[0]) + x, Y = Math.floor(q[1]) + y; if (X >= 0 && Y >= 0 && X < w && Y < h) done[Y * w + X] = 1; }
    for (let i = 0; i < done.length; i++) if (done[i]) { now.L[i] = p.L[i]!; now.a[i] = p.a[i]!; now.b[i] = p.b[i]!; }
  }

  const away: Shape = limb([[-900, -900], [-890, -890]], 1);
  function lay(coat: (typeof coats)[number], index: number): void {
    const order = Array.from({ length: MIXES }, (_, i) => i).sort((a, b) => mixes![a * 3]! - mixes![b * 3]!);
    for (const q of order) {
      const slots = coat.slots[q]!; if (!slots.some(Boolean)) continue;
      const L = mixes![q * 3]!, a = mixes![q * 3 + 1]!, b = mixes![q * 3 + 2]!, c = toHex(L, a, b), wide = coat.px * k;
      if (coat.stick) {
        const shapes = slots.map((t): Shape => (t ? { closed: false, pts: t.pts.map(([x, y]) => [x * k, y * k] as const) } : away)), up = L > 0.45;
        // Chalk leaves dust beside the stroke, rubbed into the paint.
        const dust = slots.flatMap((t) => (t && t.wide > 1 ? [limb(t.pts.map(([x, y]): Pt => [x * k, y * k]), wide * 2.4)] : []));
        if (dust.length) layer.wash(dust, { color: tint(c, { l: 0.09, c: 0.8 }), soft: 7 * du, opacity: 0.22, patches: 0, seed: "dust" + q });
        layer.stroke(shapes, { color: up ? tint(c, { l: 0.17, c: 0.8 }) : tint(c, { l: 0.2, c: 1.2 }), width: wide * [0.7, 1, 1.35][q % 3]!, tooth: 1, pressure: [0.7, 0.5, 0.6][q % 3]!, taper: 0.8, wobble: 1.6 * du, opacity: 0.85, seed: "chalk" + q });
      } else {
        const shapes = slots.map((t): Shape => { if (!t) return away; const r = wide * t.wide; return limb(t.pts.map(([x, y]): Pt => [x * k, y * k]), t.pts.map((_, j) => r * (j === 0 ? 0.8 : j === t.pts.length - 1 ? 0.65 : 1))); });
        layer.wash(shapes, { color: [tint(c, { l: -0.022 }), c, tint(c, { l: 0.022 })], dry: index ? 0.2 : 0.5, family: 0.1, opacity: index > 1 ? 0.95 : index ? 0.8 : 0.6, seed: "touch" + index + "-" + q });
      }
    }
  }

  /** Lines in one colour, or each stretch in a deeper tone of what it goes round: brown on brown fur, warm grey on wool. */
  function ink(p: Picture, body: Float32Array, list: readonly Shape[], o: Omit<Parameters<Layer["contour"]>[1] & object, "color">): void {
    if (!line || !list.length) return; if (line !== "own") { layer.contour(list, { ...o, color: line }); return; }
    const tones = Array.from({ length: 4 }, () => ({ L: 0, a: 0, b: 0, n: 0, runs: [] as Shape[] })), R = Math.max(2, Math.round(Math.min(w, h) * 0.012));
    for (const s of list) {
      const pts = s.pts, n = pts.length; if (n < 2) continue;
      const seen = pts.map(([x, y]) => { let L = 0, a = 0, b = 0, m = 0; for (let v = -R; v <= R; v += 2) for (let u = -R; u <= R; u += 2) { const i = at(x / k + u, y / k + v); if (body[i]! < 0.6) continue; L += p.L[i]!; a += p.a[i]!; b += p.b[i]!; m++; } return m ? [L / m, a / m, b / m] as const : null; }), W = Math.max(2, Math.round(n * 0.03));
      const smooth = pts.map((_, i) => { let L = 0, a = 0, b = 0, m = 0; for (let j = i - W; j <= i + W; j++) { const q = seen[s.closed ? (j + n) % n : clamp(j, 0, n - 1)]; if (q) { L += q[0]; a += q[1]; b += q[2]; m++; } } return m ? [L / m, a / m, b / m] as const : [0.4, 0, 0] as const; });
      const of = smooth.map(([L]) => (L < 0.34 ? 0 : L < 0.55 ? 1 : L < 0.75 ? 2 : 3)); smooth.forEach(([L, a, b], i) => { const t = tones[of[i]!]!; t.L += L; t.a += a; t.b += b; t.n++; });
      if (of.every((v) => v === of[0])) { tones[of[0]!]!.runs.push(s); continue; }
      const from = s.closed ? of.findIndex((v, i) => v !== of[(i + n - 1) % n]) : 0; let run: (readonly [number, number])[] = [];
      for (let i = 0; i < n; i++) { const j = (from + i) % n; run.push(pts[j]!); const next = (j + 1) % n, last = i === n - 1; if (last ? s.closed : of[next] !== of[j]) run.push(pts[next]!); if (last || of[next] !== of[j]) { if (run.length > 1) tones[of[j]!]!.runs.push({ closed: false, pts: run }); run = []; } }
    }
    tones.forEach((t, i) => { if (t.runs.length) layer.contour(t.runs, { ...o, color: toHex(lerp(0.13, 0.5, t.L / t.n), (t.a / t.n) * 1.25, (t.b / t.n) * 1.25 + 0.008), seed: String(o.seed) + i }); });
  }
  /** One line round each figure, then the few that describe it: eyes, mouth, a fold, a limb across the body. */
  function outlines(p: Picture, g: Grain, body: Float32Array, flow: Flow | null, spare: ((x: number, y: number) => boolean) | null): void {
    if (!line) return;
    const mask = Uint8Array.from(body, (v) => (v > 0.5 ? 0 : 255)), round: Shape[] = [], hem = blur(Float32Array.from(mask, (v) => (v ? 0 : 1)), w, h, 3);
    // Where a figure ends only because a pointed-out spot does, there is no edge to draw.
    const far = Math.round(Math.min(w, h) * 0.025), loose = ([x, y]: Pt) => { if (!kept.some((f) => f.score >= 99 && Math.abs(Math.hypot(x - f.x, y - f.y) / f.size - 0.6) < 0.16)) return false; const m = [0, 0, 0, 0, 0, 0, 0, 0]; for (let v = -far; v <= far; v += 3) for (let u = -far; u <= far; u += 3) { const i = at(x + u, y + v), o = body[i]! > 0.5 ? 0 : 4; m[o]! += p.L[i]!; m[o + 1]! += p.a[i]!; m[o + 2]! += p.b[i]!; m[o + 3]! += 1; } return !!m[3] && !!m[7] && Math.sqrt((m[0]! / m[3]! - m[4]! / m[7]!) ** 2 + 4.5 * ((m[1]! / m[3]! - m[5]! / m[7]!) ** 2 + (m[2]! / m[3]! - m[6]! / m[7]!) ** 2)) < 0.17; };
    for (const f of patches(mask, w, h, 60).patches) {
      if (f.area < w * h * 0.003) continue; const pts = ease(f.pts, Math.round(6 * fine), 3, true), rim = (q: Pt) => q[0] < 3 || q[1] < 3 || q[0] > w - 3 || q[1] > h - 3 || loose(q), from = pts.findIndex(rim);
      if (from < 0) { round.push({ closed: true, pts: pts.map(([x, y]) => [x * k, y * k] as const) }); continue; }
      let run: Pt[] = []; const end = () => { if (run.length > 4) round.push({ closed: false, pts: run.map(([x, y]) => [x * k, y * k] as const) }); run = []; };
      for (let i = 0; i <= pts.length; i++) { const q = pts[(from + i) % pts.length]!; if (rim(q)) end(); else run.push(q); } end();
    }
    // Round hair the line is thin: the hairs make the edge.
    const soft: Shape[] = [], firm = !mane ? round : round.flatMap((s) => {
      const n = s.pts.length, m = s.pts.map(([x, y]) => { const X = x / k, Y = y / k, r = 4; return Math.max(mane![at(X, Y)]!, mane![at(X - r, Y)]!, mane![at(X + r, Y)]!, mane![at(X, Y - r)]!, mane![at(X, Y + r)]!) > 0.4; }), out: Shape[] = []; if (!m.includes(true)) return [s]; if (!m.includes(false)) { soft.push(s); return []; }
      const from = s.closed ? m.findIndex((v, i) => v !== m[(i + n - 1) % n]) : 0; let run: (readonly [number, number])[] = [];
      for (let i = 0; i < n; i++) { const j = (from + i) % n, next = (j + 1) % n, last = i === n - 1; run.push(s.pts[j]!); if (last || m[next] !== m[j]) { if (!last || s.closed) run.push(s.pts[next]!); if (run.length > 2) (m[j] ? soft : out).push({ closed: false, pts: run }); run = []; } } return out;
    });
    ink(p, body, soft, { width: 3.2 * du, opacity: 0.7, slip: 1.5 * du, wobble: 1.2 * du, overshoot: 0, breaks: 0.12, seed: "hairline" });
    ink(p, body, firm, { width: 7.5 * du, opacity: 0.97, slip: 1.5 * du, wobble: 1.2 * du, overshoot: 0, breaks: 0.02, seed: "round" });
    const weight = new Float32Array(w * h); for (let i = 0; i < weight.length; i++) weight[i] = (hem[i]! > 0.97 ? 0.75 : 0) + (hem[i]! > 0.8 ? 0.7 * near[i]! : 0);
    if (drawn && flow) for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) weight[i]! *= 1 + 0.6 * drawn[at(x - flow.u[i]! + 0.5, y - flow.v[i]! + 0.5)]!;
    const map = new Float32Array(w * h), told = (l: { pts: Pt[] }) => l.pts.reduce((s, [x, y]) => s + near[at(x, y)]!, 0) / l.pts.length;
    const found = lines(g, w, h, 0.3, 0.13, Math.round(16 * perDu), weight).map((l) => ({ ...l, eye: told(l) })).filter((l) => !spare || !l.pts.some(([x, y]) => spare(x, y))).filter((l) => !mane || l.pts.reduce((s, [x, y]) => s + mane![at(x, y)]!, 0) < l.pts.length * 0.5).filter((l) => l.eye > 0.35 || l.pts.length > 60 * perDu).sort((a, b) => b.strength * (1 + b.eye) * Math.sqrt(b.pts.length) - a.strength * (1 + a.eye) * Math.sqrt(a.pts.length)).slice(0, 18);
    const fineLines: Shape[] = [], folds: Shape[] = [];
    for (const l of found) { for (const [x, y] of l.pts) map[at(x, y)] = 4; const pts = ease(l.pts, l.eye > 0.35 ? 2 : 5, l.eye > 0.35 ? 2 : 3, false).map(([x, y]) => [x * k, y * k] as const); if (pts.length > 2) (l.eye > 0.35 ? fineLines : folds).push({ pts, closed: false }); }
    const spread = blur(map, w, h, 2); for (let i = 0; i < spread.length; i++) spread[i] = Math.min(1, spread[i]!); drawn = spread;
    ink(p, body, folds, { width: 5 * du, opacity: 0.9, slip: 1.2 * du, wobble: 1.3 * du, overshoot: 4 * du, breaks: 0.04, seed: "fold" });
    ink(p, body, fineLines, { width: 4.2 * du, opacity: 0.95, slip: 0, wobble: 0.6 * du, overshoot: 0, breaks: 0, seed: "feature" });
  }
  /** Locks, then single hairs, dark ones first. */
  function comb(p: Picture, hair: Float32Array, size: number): void {
    const list = strands(p, hair, size, seed + "/" + count), few = 12, own = mixColours(p, hair, few, null), split = list.findIndex((s, i) => i > 0 && s.wide < size * 0.018), order = Array.from({ length: few }, (_, i) => i).sort((a, b) => own[a * 3]! - own[b * 3]!), by = new Map<string, typeof list>();
    list.forEach((s, i) => { const key = (split < 0 || i < split ? 0 : 1) + "/" + nearest(own, few, s.L, s.a, s.b); by.set(key, [...(by.get(key) ?? []), s]); });
    for (const thin of [0, 1]) for (const q of order) {
      const some = by.get(thin + "/" + q); if (!some) continue; let L = 0, a = 0, b = 0; for (const s of some) { L += s.L; a += s.a; b += s.b; } const n = some.length, c = toHex(L / n, a / n, b / n);
      layer.wash(some.map((s) => limb(s.pts.map(([x, y]): Pt => [x * k, y * k]), s.pts.map((_, j) => s.wide * k * (0.22 + 0.78 * Math.sin((Math.PI * (j + 0.5)) / s.pts.length))))), { color: [tint(c, { l: -0.02 }), c, tint(c, { l: 0.02 })], dry: thin ? 0.15 : 0.35, family: 0.05, opacity: thin ? 0.95 : 0.85, seed: "hair" + thin + q });
    }
  }
  /** What the picture itself shows of an eye, laid in with soft edges: for eyes that could not be placed well enough to draw. */
  function keepEyes(p: Picture, frame: Pixels, eyes: readonly (readonly Pt[])[]): void {
    const c = layer.toCanvas(), W = c.width, H = c.height, view = cover(frame.width, frame.height, w / h), data = new Uint8ClampedArray(W * H * 4), step = view.w / W, luma = (x: number, y: number) => { const o = (clamp(Math.round(y), 0, frame.height - 1) * frame.width + clamp(Math.round(x), 0, frame.width - 1)) * 4; return (0.3 * frame.data[o]! + 0.59 * frame.data[o + 1]! + 0.11 * frame.data[o + 2]!) / 255; };
    for (const eye of eyes) {
      const pts = eye.map(([x, y]): Pt => [(x / w) * W, (y / h) * H]), xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), wide = Math.max(...xs) - Math.min(...xs), pad = wide * 0.3, near = (x: number, y: number) => { let d = 1e9, inside = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [ax, ay] = pts[j]!, [bx, by] = pts[i]!, t = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 + 1e-9)); d = Math.min(d, Math.hypot(x - ax - (bx - ax) * t, y - ay - (by - ay) * t)); if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside; } return inside ? 0 : d; };
      for (let y = Math.max(0, Math.floor(Math.min(...ys) - pad)); y < Math.min(H, Math.max(...ys) + pad); y++) for (let x = Math.max(0, Math.floor(Math.min(...xs) - pad)); x < Math.min(W, Math.max(...xs) + pad); x++) {
        const t = 1 - smoothstep(wide * 0.09, wide * 0.26, near(x, y)), o = (y * W + x) * 4, was = data[o + 3]!; if (t * 255 <= was) continue; const X = ((x + 0.5) / W) * w - 0.5, Y = ((y + 0.5) / H) * h - 0.5, X1 = view.x + (x + 0.5) * step, Y1 = view.y + (y + 0.5) * step, r = Math.max(1, (view.w / w) * 0.75);
        // The painter sees the picture small; the finest darks and lights come from the picture itself.
        const crisp = luma(X1, Y1) - (luma(X1 - r, Y1) + luma(X1 + r, Y1) + luma(X1, Y1 - r) + luma(X1, Y1 + r)) / 4, rgb = hexToRgb(toHex(clamp(sample(p.L, w, h, X, Y) + 0.8 * crisp), sample(p.a, w, h, X, Y), sample(p.b, w, h, X, Y))); for (let q = 0; q < 3; q++) data[o + q] = rgb[q]! * 255; data[o + 3] = t * 255;
      }
    }
    layer.paste({ width: W, height: H, data });
  }
  /** The lines that make a face: lids, eyes, the foot of the nose, the lips. Only what is not covered. */
  function features(p: Picture, faces: readonly Features[], frame: Pixels, skin: Float32Array | null): void {
    if (!line) return; const c = cover(frame.width, frame.height, w / h);
    for (const [n, f] of faces.entries()) {
      if (!f.points) continue; const q = f.points.map(([x, y]): Pt => [((x * frame.width - c.x) / c.w) * w, ((y * frame.height - c.y) / c.h) * h]), S = ((f.size * frame.height) / c.h) * h, some = (ids: readonly number[]) => ids.map((i) => q[i]!), big = (pts: readonly Pt[]) => pts.map(([x, y]): Pt => [x * k, y * k]);
      const seen = (pts: readonly Pt[]) => !skin || pts.reduce((s, [x, y]) => s + (x < 0 || y < 0 || x >= w || y >= h ? 0 : skin[at(x, y)]!), 0) / pts.length > 0.6, large = smoothstep(90, 330, (S * k) / du), wide = Math.max(3 * du, S * k * lerp(0.013, 0.0075, large)), gap = (a: number, b: number) => Math.hypot(q[a]![0] - q[b]![0], q[a]![1] - q[b]![1]);
      const thick: Shape[] = [], thin: Shape[] = [], small = (S * k) / du < SMALL, shown = ([x, y]: Pt) => x >= 0 && y >= 0 && x < w && y < h && (!skin || skin[at(x, y)]! > 0.5);
      // On a turned face the far end of a line lies off the face, and is left out.
      const draw = (to: Shape[], ids: readonly number[]) => { const pts = some(ids).filter(shown); if (pts.length > 2 && pts.length >= ids.length * 0.5) to.push(curve(big(pts))); };
      if (small) {
        const lips = some([...LIPS]).filter(shown), brow = Math.max(2.6 * du, S * k * 0.035), brows: Shape[] = [];
        if (lips.length > 9) { const [x, y] = lips.reduce(([a, b], [c, d]) => [a + c / lips.length, b + d / lips.length] as const, [0, 0] as Pt), i = at(x, y); layer.wash(curve(big(lips), { closed: true }), { color: toHex(p.L[i]! * 0.85, p.a[i]! + 0.045, p.b[i]! + 0.01), patches: 0, pooling: 0, variation: 0.2, rough: 0.2, wobble: 0.3 * du, opacity: 0.8, seed: "lips" + n }); }
        for (const ids of BROWS) draw(brows, ids); if (brows.length) { const i = at(...q[105]!); layer.contour(brows, { color: toHex(Math.min(0.3, p.L[i]! * 0.6), p.a[i]! * 0.6, p.b[i]! * 0.6), width: brow, opacity: 0.85, slip: 0, wobble: 0.2 * brow, overshoot: 0, breaks: 0, vary: 0.8, seed: "brow" + n }); }
      }
      if (f.eyes === false && !small) keepEyes(p, frame, EYES.filter(([, , , , a, b, up, down]) => seen(some([a, b, up, down]))).map(([lid, under]) => some([...lid, ...under])));
      else {
        // Both eyes share one white and one iris colour, taken from the two together.
        const whites: number[] = [], darks: number[] = [], mean = (list: readonly number[]) => [p.L, p.a, p.b].map((c) => list.reduce((s, i) => s + c[i]!, 0) / list.length) as [number, number, number];
        for (const [lid, under, iris, rim, a, b, up, down] of EYES) {
          if (!seen(some([a, b, up, down]))) continue; const all = some([...lid, ...under]), [X, Y] = q[iris]!, r = (gap(rim[0]!, rim[1]!) + gap(rim[2]!, rim[3]!)) / 4;
          within(all, w, h, (i) => { const d = Math.hypot((i % w) + 0.5 - X, ((i / w) | 0) + 0.5 - Y); if (d < r * 0.8) darks.push(i); else if (d > r * 1.15) whites.push(i); });
        }
        whites.sort((a, b) => p.L[b]! - p.L[a]!); const white = !small && whites.length > 12 ? mean(whites.slice(0, Math.ceil(whites.length * 0.4))) : null, dark = darks.length ? mean(darks) : null;
        for (const [lid, under, iris, rim, a, b, up, down] of EYES) {
          const all = some([...lid, ...under]); if (!seen(some([a, b, up, down]))) continue;
          const open = gap(up, down) / Math.max(1e-6, gap(a, b)), r = (gap(rim[0]!, rim[1]!) + gap(rim[2]!, rim[3]!)) / 4;
          if (open > 0.1 && gap(a, b) > S * 0.06) { const [X, Y] = q[iris]!, i = at(X, Y), [L, A, B] = dark ?? [p.L[i]!, p.a[i]!, p.b[i]!]; if (white && open > 0.16) layer.wash(curve(big(all), { closed: true }), { color: toHex(white[0] * 0.95, white[1], white[2]), patches: 0, pooling: 0, variation: 0.2, rough: 0.2, wobble: 0.3 * du, opacity: 0.9, seed: "white" + n + a }); layer.wash(ellipse(X * k, Y * k, r * k * 0.95, r * k * 0.95), { color: toHex(Math.min(0.32, L * (white ? 0.62 : 0.8)), A, B), within: curve(big(all), { closed: true }), patches: 0, pooling: 0, variation: 0.3, rough: 0.2, wobble: 0.4 * du, opacity: white ? 0.95 : 0.85, seed: "iris" + n + a }); }
          draw(thick, lid); if (open > 0.16) draw(thin, under.slice(1, -1));
        }
      }
      draw(thin, NOSE);
      if (gap(13, 14) > S * 0.045) { const lips = some([...LIP, ...[...CHOPS].reverse().slice(1, -1)]); if (some([61, 291, 0, 17]).filter(shown).length > 2) thin.push(curve(big(lips), { closed: true })); } else draw(thick, LIP);
      // On a large face the paint already says it; the line gives way and takes some of the colour round it.
      const i = at(...q[159]!), deep = toHex(0.24, p.a[i]!, p.b[i]!), ink = line === "own" ? deep : mix(line, deep, 0.35 + 0.45 * large), firm = lerp(0.95, 0.7, large);
      if (thick.length) layer.contour(thick, { color: ink, width: wide * 1.4, opacity: firm, slip: 0, wobble: 0.3 * wide, overshoot: 0, breaks: 0, vary: 0.9, seed: "lid" + n });
      if (thin.length) layer.contour(thin, { color: ink, width: wide, opacity: firm * 0.8, slip: 0, wobble: 0.3 * wide, overshoot: 0, breaks: 0.03, seed: "face" + n });
    }
  }
  /** The few edges in the ground worth a chalk line: a fence rail, a ridge, a roof. */
  function hints(p: Picture, g: Grain): void {
    const weight = Float32Array.from(blur(body!, w, h, 4), (v) => (v > 0.05 ? 0 : 1)), found = lines(g, w, h, 0.22, 0.1, Math.round(110 * perDu), weight).sort((a, b) => b.strength * b.pts.length - a.strength * a.pts.length).slice(0, 14), pale: Shape[] = [], deep: Shape[] = [];
    found.forEach((l) => { const pts = ease(l.pts, 9, 6, false).map(([x, y]) => [x * k, y * k] as const); if (pts.length > 2) (blur1(p.L, l.pts) > 0.42 ? deep : pale).push({ pts, closed: false }); });
    const tone = (L: number) => toHex(L, mixes![1]! * 0.8, mixes![2]! * 0.8);
    if (deep.length) layer.stroke(deep, { color: tone(0.24), width: 7 * du, tooth: 0.9, pressure: 0.6, taper: 0.8, wobble: 3 * du, opacity: 0.8, seed: "deep" });
    if (pale.length) layer.stroke(pale, { color: tone(0.82), width: 8 * du, tooth: 1, pressure: 0.6, taper: 0.8, wobble: 3 * du, opacity: 0.9, seed: "pale" });
  }
  /** Long pale bars against the dark, or dark ones against the pale: rails, posts, branches. Each gets one or two loose dry strokes. */
  function bars(p: Picture): void {
    const s = Math.min(w, h), found: { pts: Pt[]; strength: number; up: boolean }[] = [], clear = blur(body!, w, h, 3);
    for (const up of [true, false]) {
      const r = Math.max(1, Math.round(s * 0.009)), d = Math.max(3, Math.round(s * 0.02)), c = blur(p.L, w, h, r), g: Grain = { angle: new Float32Array(w * h), sure: new Float32Array(w * h), edge: new Float32Array(w * h), gx: new Float32Array(w * h), gy: new Float32Array(w * h) }, weight = Float32Array.from(clear, (v) => (v > 0.05 ? 0 : 1));
      for (let y = d; y < h - d; y++) for (let x = d; x < w - d; x++) {
        const i = y * w + x, m = 2 * c[i]!, k = up ? -1 : 1, xx = (c[i - d]! + c[i + d]! - m) * k, yy = (c[i - d * w]! + c[i + d * w]! - m) * k, xy = ((c[i + d * w + d]! + c[i - d * w - d]! - c[i + d * w - d]! - c[i - d * w + d]!) * k) / 4, half = Math.hypot((xx - yy) / 2, xy), most = (xx + yy) / 2 + half, other = (xx + yy) / 2 - half;
        if (most < 0.02 || Math.abs(other) > most * 0.6) continue; const across = 0.5 * Math.atan2(2 * xy, xx - yy); g.edge[i] = most; g.angle[i] = across + Math.PI / 2; g.gx[i] = Math.cos(across); g.gy[i] = Math.sin(across);
      }
      for (const l of lines(g, w, h, 0.1, 0.04, Math.round(s * 0.16), weight)) { const a = l.pts[0]!, b = l.pts[l.pts.length - 1]!; let long = 0; for (let q = 8; q < l.pts.length; q += 8) long += Math.hypot(l.pts[q]![0] - l.pts[q - 8]![0], l.pts[q]![1] - l.pts[q - 8]![1]); const chord = Math.hypot(a[0] - b[0], a[1] - b[1]); if (chord > s * 0.2 && chord > long * 0.9) found.push({ pts: l.pts, strength: l.strength, up }); }
    }
    found.sort((a, b) => b.strength * b.pts.length - a.strength * a.pts.length);
    for (const [n, l] of found.slice(0, 9).entries()) {
      let A = 0, B = 0; for (const [x, y] of l.pts) { A += p.a[at(x, y)]!; B += p.b[at(x, y)]!; } const L = blur1(p.L, l.pts), c = toHex(clamp(L + (l.up ? 0.16 : -0.14), 0.12, 0.9), A / l.pts.length, B / l.pts.length), line = { closed: false, pts: ease(l.pts, 14, 10, false).map(([x, y]) => [x * k, y * k] as const) }; if (line.pts.length < 3) continue;
      layer.stroke(line, { color: c, width: 21 * du, tooth: 0.8, pressure: 0.8, taper: 0.35, wobble: 3 * du, opacity: 0.85, seed: "bar" + n });
    }
  }
  const blur1 = (c: Float32Array, pts: readonly Pt[]) => pts.reduce((s, [x, y]) => s + c[at(x, y)]!, 0) / pts.length;

  return {
    paint(frame, { mask, fresh, keep, figure: told, ground = true, fine: skin, faces, hair } = {}) {
      if (!(frame?.width > 0 && frame.height > 0 && frame.data?.length >= frame.width * frame.height * 4)) bad("paint: expected { width, height, data } with four bytes a pixel");
      if (mask && !(mask.alpha?.length >= mask.width * mask.height)) bad("paint: the mask needs one byte a pixel");
      if (fresh) reset(); alone = ground === false;
      const { picture, use } = look(frame, w, h, mask ?? null, options.recolour);
      // Movement and cuts are judged on the film's own light, scaled to its contrast, so dark shots count as much as bright ones.
      const bare = blur(picture.L, w, h, 1), mean = bare.reduce((t, v) => t + v, 0) / bare.length, spread = Math.sqrt(bare.reduce((t, v) => t + (v - mean) ** 2, 0) / bare.length) + 0.02, seen = bare.map((v) => 0.5 + ((v - mean) * 0.2) / spread);
      let flow: Flow | null = null;
      if (before) { const back = follow(before, seen, w, h); let miss = 0; for (const m of back.miss) miss += m; if (miss / back.miss.length > 0.084) reset(); else flow = back; }
      const last = before, changed = flow && last ? blur(seen.map((v, i) => Math.abs(v - last[i]!)), w, h, 2) : null; before = seen;
      if (light) brighten(picture, use);
      grade(picture);
      const plain = calm(picture, 3), was = body; let moved: Float32Array | null = null;
      if (was && flow) { moved = new Float32Array(w * h); for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) moved[i] = was[at(x - flow.u[i]! + 0.5, y - flow.v[i]! + 0.5)]!; }
      // Alone, the figure has the whole palette: what stood behind it lends no colour.
      const shape0 = told ? drape(told, frame) : null; mixes = mixColours(plain, alone && shape0 ? shape0 : use, MIXES, mixes);
      const open = skin ? drape(skin, frame) : null; attend(picture.L, flow, keep, frame, open); mane = hair ? drape(hair, frame) : null;
      // A face has a person under it.
      const seeds = kept.flatMap((f) => (f.score >= 99 ? [{ ...f, sure: 0.97 }] : told ? [] : [{ ...f, size: f.size * 1.3, sure: 0.95 }, { x: f.x, y: f.y + f.size * 1.5, size: f.size * 2.2, sure: 0.75 }]));
      body = figure(plain, use, mixes, MIXES, flow, shape0, moved, seeds, changed, was); focus = body;
      spots(picture, flow); for (const p of [plain, picture]) { warm(p, body, skin ? 0.3 : 1, p === plain); part(p, body, p === plain); }
      layer.clear();
      const s = Math.min(w, h), back = behind(plain, body), field = calm(calm(back, Math.round(s * 0.024)), Math.round(s * 0.03)), shape = between(plain, calm(picture, 1), near);
      if (ground) shapes(field, (i) => use[i]! > 0.5, flow, earth, { count: GROUND, settle: Math.round(s * 0.03), least: 0.035, calm: 0.035, tone: 1, told: null, over: 7, soft: 20, name: "ground" });
      const view = between(field, shape, body.map((v) => (v > 0.5 ? 1 : 0))), looks: Record<Where, Picture> = { ground: soften(field, 4), figure: soften(calm(shape, 6), 2), near: shape, all: view }, broad = grain(soften(field, 6), Math.round(s * 0.04), 0.004), g = grain(shape, 3), run = (c: (typeof coats)[number], i: number) => { track(c, i, looks[c.where], c.where === "ground" || c.stick ? broad : g, use, flow); if (!c.stick) landed(c, looks[c.where]); lay(c, i); };
      if (ground) run(coats[0]!, 0); if (ground) bars(plain); if (ground) hints(back, grain(soften(calm(back, 5), 2), 3));
      const inside = body; shapes(between(calm(shape, Math.round(s * 0.008)), shape, near), (i) => inside[i]! > 0.5 && use[i]! > 0.5, flow, form, { count: FIGURE, settle: 2, least: 0.0009, calm: 0.012, tone: 0.85, told: near, over: 1, soft: 0, name: "figure" });
      coats.forEach((c, i) => { if (i) run(c, i); });
      if (mane) { const sizes = (faces ?? []).map((f) => ((f.size * frame.height) / cover(frame.width, frame.height, w / h).h) * h); comb(picture, mane.map((v, i) => (use[i]! > 0.5 ? v : 0)), clamp(sizes.length ? Math.max(...sizes) : s * 0.35, s * 0.12, s * 0.6)); }
      outlines(shape, grain(soften(shape, 1), 1), body, flow, faces ? (x, y) => faces.some((f) => { const c = cover(frame.width, frame.height, w / h), s = ((f.size * frame.height) / c.h) * h; return f.points && (s * k) / du < SMALL && Math.hypot(x - ((f.x * frame.width - c.x) / c.w) * w, y - ((f.y * frame.height - c.y) / c.h) * h) < s * 0.6; }) : null);
      if (faces) features(picture, faces, frame, open);
      count++;
      if (!mask) return layer;
      out.clear(); out.paste(cut(layer.toCanvas(), mask, frame, width / height));
      return out;
    },
    reset,
    dispose() { layer.dispose(); out.dispose(); },
  };
}

/** Push a closed outline outward by so many pixels. */
function swell(pts: readonly Pt[], by: number): Pt[] { const n = pts.length; return pts.map(([x, y], i) => { const a = pts[(i + n - 1) % n]!, b = pts[(i + 1) % n]!, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [x + (dy / l) * by, y - (dx / l) * by]; }); }
const between = (p: Picture, q: Picture, t: Float32Array): Picture => { const mix = (a: Float32Array, b: Float32Array) => a.map((v, i) => v + (b[i]! - v) * t[i]!); return { w: p.w, h: p.h, L: mix(p.L, q.L), a: mix(p.a, q.a), b: mix(p.b, q.b) }; };

/** Trim a painting to a mask, with the mask stretched over the frame it came from. */
function cut(canvas: OffscreenCanvas, mask: Alpha, frame: Pixels, ratio: number): ImageData {
  const { width: W, height: H } = canvas, ctx = canvas.getContext("2d")!, hole = new OffscreenCanvas(mask.width, mask.height), m = hole.getContext("2d")!, px = m.createImageData(mask.width, mask.height);
  for (let i = 0; i < mask.width * mask.height; i++) px.data[i * 4 + 3] = mask.alpha[i]!;
  m.putImageData(px, 0, 0);
  const cw = Math.min(frame.width, frame.height * ratio) / frame.width, ch = Math.min(frame.height, frame.width / ratio) / frame.height;
  ctx.globalCompositeOperation = "destination-in"; ctx.imageSmoothingQuality = "high";
  ctx.drawImage(hole, ((1 - cw) / 2) * mask.width, ((1 - ch) / 2) * mask.height, cw * mask.width, ch * mask.height, 0, 0, W, H);
  return ctx.getImageData(0, 0, W, H);
}
