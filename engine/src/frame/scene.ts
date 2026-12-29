// One quiet painting of a place, from a clear picture of it: big blotchy shapes first, the small ones that make it that place after, then chalk and a few loose lines.
import { tint } from "../colour.ts";
import { makeRng } from "../math.ts";
import { calm, grain, look, mixColours, nearest } from "../repaint/see.ts";
import { ease, lines, patches } from "../repaint/trace.ts";
import { boxBlur } from "./matte.ts";
import { curve } from "../shapes.ts";
import type { Picture as Seen } from "../repaint/see.ts";
import type { Picture } from "./matte.ts";
import type { Hex, Layer, Shape, Stage } from "../types.ts";

const LONG = 640;
const hex = (L: number, a: number, b: number): Hex => {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return ("#" + [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map((v) => Math.round(255 * Math.max(0, Math.min(1, v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055))).toString(16).padStart(2, "0")).join("")) as Hex;
};

/**
 * Where the sky ends, as a share of the height for each of 640 columns, or null for a place without a sky.
 * known: 0 where the hands always hid the place, so nothing can be told from it.
 * Sky has no fine grain, whatever its colour; hills, roofs and trees have. The line is the one that parts the two best without leaping about.
 */
export function skyline(p: Picture, known: Float32Array | null = null): Float32Array | null {
  const w = LONG, h = Math.max(24, Math.round((LONG * p.height) / p.width)), grey = new Float32Array(w * h), hits = new Float32Array(w * h), guess = new Float32Array(w * h);
  for (let y = 0; y < p.height; y++) for (let x = 0; x < p.width; x++) { const j = Math.min(h - 1, ((y * h) / p.height) | 0) * w + Math.min(w - 1, ((x * w) / p.width) | 0), i = (y * p.width + x) * 4; grey[j]! += 0.3 * p.data[i]! + 0.59 * p.data[i + 1]! + 0.11 * p.data[i + 2]!; hits[j]!++; if (known && !known[y * p.width + x]) guess[j]!++; }
  for (let i = 0; i < w * h; i++) grey[i] = hits[i] ? grey[i]! / hits[i]! : i ? grey[i - 1]! : 0;
  const soft = boxBlur(boxBlur(grey, w, h, 2), w, h, 2), rough = boxBlur(grey.map((v, i) => Math.min(24, Math.abs(v - soft[i]!))), w, h, 2), mean = boxBlur(boxBlur(grey, w, h, 12), w, h, 12);
  let top = 0; for (let i = 0; i < w * 4; i++) top += mean[i]! / (w * 4);
  // How unlike sky each spot is: grain, and being much darker than the sky is at the top.
  const odd = rough.map((r, i) => guess[i]! > hits[i]! / 2 ? 0 : Math.min(2.5, r / 2.2) + Math.max(0, Math.min(1.5, (top - soft[i]!) / 45)) - 1.1), sum = new Float32Array(w * (h + 1));
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) sum[(y + 1) * w + x] = sum[y * w + x]! + odd[y * w + x]!;
  // Cheapest path from left to right through the running sums.
  const cost = new Float32Array(w * (h + 1)), via = new Int16Array(w * (h + 1)), leap = 5;
  for (let x = 0; x < w; x++) for (let y = 0; y <= h; y++) {
    let least = x ? Infinity : 0, from = y; if (x) for (let d = -leap; d <= leap; d++) { const q = y + d; if (q < 0 || q > h) continue; const c = cost[q * w + x - 1]! + Math.abs(d) * 1.1; if (c < least) { least = c; from = q; } }
    cost[y * w + x] = least + sum[y * w + x]!; via[y * w + x] = from;
  }
  let y = 0; for (let q = 1; q <= h; q++) if (cost[q * w + w - 1]! < cost[y * w + w - 1]!) y = q;
  const line = new Float32Array(w); for (let x = w - 1; x >= 0; x--) { line[x] = y / h; y = via[y * w + x]!; }
  // The search sees a blurred picture: move each point on to the sharpest step beside it.
  const exact = line.map((v, x) => { const at = Math.round(v * h); let best = -1, to = at; for (let q = Math.max(2, at - 3); q <= Math.min(h - 3, at + 9); q++) { const d = Math.abs(grey[(q + 1) * w + x]! + grey[q * w + x]! - grey[(q - 1) * w + x]! - grey[(q - 2) * w + x]!) - Math.abs(q - at - 2) * 0.8; if (d > best) { best = d; to = q; } } return to; });
  const even = exact.map((_, x) => [...exact.slice(Math.max(0, x - 2), x + 3)].sort((a, b) => a - b)[Math.min(2, x)]! / h), share = even.reduce((a, b) => a + b, 0) / w;
  // Branches or lamps across the sky leave more sky under the line. That is no horizon, and a wrong one is worse than none.
  let clear = 0; for (const v of even) if (v < 0.02) clear += 1.5; for (let x = 0; x < w; x++) { let below = 0, rows = 0; for (let q = Math.round(even[x]! * h) + 5; q < Math.min(h, even[x]! * h + 20); q++) { below += odd[q * w + x]!; rows++; } if (rows && below / rows < 0) clear++; }
  return share > 0.08 && share < 0.94 && clear < w * 0.12 ? even : null;
}

export function paintScene(stage: Pick<Stage, "layer">, picture: Picture, ridge: Float32Array | null, width: number, height: number, seed: string): Layer {
  const small = Math.min(1, LONG / Math.min(Math.max(picture.width, picture.height), 2.2 * Math.min(picture.width, picture.height))), w = Math.round(picture.width * small), h = Math.round(picture.height * small), n = w * h, k = width / w, u = Math.min(width, height) / 1000;
  const layer = stage.layer({ w: width, h: height, seed }), rng = makeRng(seed), seen = look(picture, w, h, null).picture, soft = calm(calm(seen, 7), 6), crisp = calm(seen, 2), run = grain(soft, 6, 0.004);
  const up = Uint8Array.from({ length: n }, (_, i) => (ridge && ((i / w) | 0) / h < ridge[Math.min(ridge.length - 1, Math.floor(((i % w) * ridge.length) / w))]! ? 1 : 0)), land = Float32Array.from(up, (v) => 1 - v), air = Float32Array.from(up);
  // Open ground and water are laid in along the ground, the more so the nearer they are: upright reflections would break them into odd figures.
  if (ridge) for (const p of [soft, crisp]) for (const c of [p.L, p.a, p.b]) for (let y = 0; y < h; y++) {
    const row = c.slice(y * w, (y + 1) * w); for (let x = 0; x < w; x++) { const i = y * w + x; if (up[i]) continue; const top = ridge[Math.min(ridge.length - 1, Math.floor((x * ridge.length) / w))]!, r = Math.round((0.004 + 0.07 * Math.max(0, (y / h - top) / (1 - top))) * w); let s = 0, m = 0; for (let q = Math.max(0, x - r); q <= Math.min(w - 1, x + r); q++) if (!up[y * w + q]) { s += row[q]!; m++; } c[i] = s / m; }
  }
  const mean = (p: Seen, at: readonly number[]) => { let L = 0, a = 0, b = 0; for (const i of at) { L += p.L[i]!; a += p.a[i]!; b += p.b[i]!; } const m = at.length || 1; return [L / m, a / m, b / m] as const; };
  /** Patches of one colour, of the sky or of the land. */
  const split = (p: Seen, sky: boolean, count: number, least: number) => {
    const pots = mixColours(p, sky ? air : land, count, null), labels = new Uint8Array(n).fill(200); for (let i = 0; i < n; i++) if (!!up[i] === sky) labels[i] = nearest(pots, count, p.L[i]!, p.a[i]!, p.b[i]!);
    const { patches: list, of } = patches(labels, w, h, least), px = new Map<number, number[]>(); for (let i = 0; i < n; i += 3) { if (!!up[i] !== sky) continue; const l = px.get(of[i]!); if (l) l.push(i); else px.set(of[i]!, [i]); }
    return list.filter((q) => q.pts.length > 11 && q.label !== 200).map((q) => { const first = q.pts[0]!, id = of[first[1] * w + first[0]]!, at = px.get(id) ?? []; return { ...q, at, tone: mean(p, at) }; }).filter((q) => q.at.length > 3);
  };
  const shape = (pts: readonly (readonly [number, number])[], reach: number, every: number): Shape => curve(ease(pts as [number, number][], reach, Math.min(every, pts.length >> 2), true).map(([x, y]) => {
    // Paint runs off the edge of the paper instead of stopping at it.
    const off = (v: number, end: number) => (v < 1.5 ? -14 : v > end - 1.5 ? end + 14 : v); return [off(x, w) * k, off(y, h) * k] as const;
  }), { closed: true, steps: 3 });
  const way = (at: readonly number[]) => { let c = 0, s = 0; for (const i of at) { c += Math.cos(2 * run.angle[i]!) * run.sure[i]!; s += Math.sin(2 * run.angle[i]!) * run.sure[i]!; } return Math.atan2(s, c) / 2; };

  const sheet: Shape = { closed: true, pts: [[-20, -20], [width + 20, -20], [width + 20, height + 20], [-20, height + 20]] }, under = new Float32Array(n * 3);
  const base = (sky: boolean, where: Shape) => { const at: number[] = []; for (let i = 0; i < n; i += 13) if (!!up[i] === sky) at.push(i); const [L, a, b] = mean(seen, at); layer.wash(where, { color: [hex(L, a, b), hex(L + 0.02, a, b)], patches: 0.4, variation: 0.8, rough: 0.4, seed: "under" + sky }); };
  const lay = (list: ReturnType<typeof split>, within: Shape | undefined, name: string) => list.forEach((q, i) => {
    const [L, a, b] = q.tone, c = hex(L, a, b); for (const j of q.at) for (let z = 0; z < 3; z++) if (j + z < n) under.set([L, a, b], (j + z) * 3);
    layer.wash(shape(q.pts, 6, 7), { color: [c, hex(L + 0.022, a * 0.9 + 0.006, b), hex(L - 0.02, a, b - 0.008)], ...(within ? { within } : {}), variation: 0.9, mottle: 0.45, patches: 0.4, pooling: 0.3, rough: 0.4, wobble: 5 * u, family: 0.2, angle: way(q.at), seed: name + i });
  });
  // The sky first, right down behind the hills; then the hills over it with their own clear edge.
  const crest = ridge ? Array.from({ length: Math.ceil(w / 3) + 1 }, (_, i): readonly [number, number] => { const x = Math.min(ridge.length - 1, Math.round((i * 3 * ridge.length) / w)); return [Math.min(w, i * 3) * k, ridge[x]! * height]; }) : null;
  const ground: Shape = crest ? { closed: true, pts: [[-20, crest[0]![1]], ...crest, [width + 20, crest.at(-1)![1]], [width + 20, height + 20], [-20, height + 20]] } : sheet;
  const skies = ridge ? split(soft, true, 4, Math.round(n * 0.012)) : [];
  if (ridge) { base(true, sheet); lay(skies, undefined, "sky"); }
  const lands = split(soft, false, 6, Math.round(n * 0.011)), big = [...skies, ...lands]; base(false, ground); lay(lands, ground, "big");
  // Only what the big shapes missed: a snow cap, a lamp, a row of trees.
  const fine = split(crisp, false, 12, Math.round(n * 0.00025)).filter((q) => q.area < n * 0.035 && q.at.length > 5).map((q) => { let d = 0; for (const i of q.at) d += Math.hypot(crisp.L[i]! - under[i * 3]!, 1.6 * (crisp.a[i]! - under[i * 3 + 1]!), 1.6 * (crisp.b[i]! - under[i * 3 + 2]!)); return { ...q, miss: d / q.at.length }; }).filter((q) => q.miss > 0.055).sort((a, b) => b.miss ** 2 * Math.sqrt(b.area) - a.miss ** 2 * Math.sqrt(a.area)).slice(0, 24).sort((a, b) => b.area - a.area);
  fine.forEach((q, i) => { const [L, a, b] = q.tone; layer.wash(shape(q.pts, 2, 3), { color: [hex(L, a, b), hex(L + 0.025, a, b)], within: ground, variation: 0.7, mottle: 0.5, patches: 0.25, pooling: 0.4, rough: 0.4, wobble: 1.5 * u, family: 0.1, angle: way(q.at), opacity: 0.92, seed: "fine" + i }); });
  // Chalk where the light lies, along the way things run.
  const lit = [...big].filter((q) => q.area > n * 0.012).sort((a, b) => b.tone[0] - a.tone[0]);
  lit.slice(0, 7).forEach((q, i) => { for (let j = 0; j < 3; j++) { const at = q.at[Math.floor(rng() * q.at.length)]; if (at === undefined) return; const x = (at % w) * k, y = ((at / w) | 0) * k, long = rng.range(100, 230) * u, a = way(q.at) + rng.range(-0.12, 0.12), c = Math.cos(a), s = Math.sin(a), W = long * rng.range(0.14, 0.26), p = (X: number, Y: number) => [x + X * c - Y * s, y + X * s + Y * c] as const; layer.hatch(curve([p(-long, 0), p(-long * 0.3, -W), p(long, -W * 0.4), p(long * 0.7, W), p(-long * 0.5, W)], { closed: true }), { color: tint(hex(...q.tone), { l: 0.12 }), within: shape(q.pts, 5, 6), width: 11 * u, spacing: 15 * u, angle: a, tooth: 0.96, pressure: 0.72, jitter: 1, fade: 0.8, bend: 0.1, smudge: 0.2, seed: "chalk" + i + j }); } });
  const edges = lines(run, w, h, 0.05, 0.022, Math.round(w * 0.09), land).sort((a, b) => b.strength * b.pts.length - a.strength * a.pts.length).slice(0, 7);
  edges.forEach((l, i) => layer.stroke(curve(ease(l.pts, 5, 7, false).map(([x, y]) => [x * k, y * k] as const)), { color: i % 3 === 2 ? "#fffaf0" : i < 2 ? "#4f6cab" : "#6f88bd", width: (i < 2 ? 9 : i % 3 === 2 ? 8 : 5) * u, tooth: 0.62, pressure: 0.8, taper: 0.8, wobble: 2 * u, seed: "edge" + i }));
  if (crest) {
    // One loose line along the hills, lifted now and then.
    let from = 0; while (from < crest.length - 8) { const long = Math.round(crest.length * rng.range(0.16, 0.4)), part = crest.slice(from, from + long); if (part.length > 6) layer.stroke(curve(part.filter((_, i) => i % 2 === 0).map(([x, y]) => [x, y + rng.range(-1.5, 3) * u] as const)), { color: rng() < 0.7 ? "#3f5fa8" : "#7f93c8", width: rng.range(6, 10) * u, tooth: 0.6, pressure: 0.85, taper: 0.6, wobble: 2 * u, seed: "crest" + from }); from += long + Math.round(crest.length * rng.range(0.02, 0.07)); }
  }
  return layer;
}
