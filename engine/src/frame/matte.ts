// Where the fingers are, to the pixel. Landmarks say roughly; the picture's own colours and edges settle it.
import { fingerBones } from "./geometry.ts";
import type { Hand, Opening, Pt } from "./geometry.ts";

export interface Picture { readonly width: number; readonly height: number; readonly data: Uint8ClampedArray }
export interface Region { x: number; y: number; w: number; h: number }
export interface Matte {
  /** The part of the picture this covers, in its own px. */
  region: Region;
  /** 0 to 1 per px of the region: how much of the px is hand. */
  hand: Float32Array;
  /** 0 to 1: inside the loop, softened over a pixel or two where it crosses open air. */
  inside: Float32Array;
  /** Radius of the largest circle that fits in the opening, in index finger lengths. */
  clear: number;
}

const BINS = 16, sq = BINS * BINS;

/** Signed distance to the finger shapes in units of their own radius: 1 on the drawn edge, 0 on the bone. */
function boneField(hands: readonly Hand[], r: Region): Float32Array {
  const out = new Float32Array(r.w * r.h).fill(9);
  for (const h of hands) for (const { a, b, ra, rb } of fingerBones(h)) {
    const far = Math.max(ra, rb) * 5, x0 = Math.max(0, Math.floor(Math.min(a[0], b[0]) - far - r.x)), x1 = Math.min(r.w, Math.ceil(Math.max(a[0], b[0]) + far - r.x)), y0 = Math.max(0, Math.floor(Math.min(a[1], b[1]) - far - r.y)), y1 = Math.min(r.h, Math.ceil(Math.max(a[1], b[1]) + far - r.y));
    const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy || 1;
    for (let y = y0; y < y1; y++) for (let x = x0, i = y * r.w + x0; x < x1; x++, i++) {
      const px = x + 0.5 + r.x - a[0], py = y + 0.5 + r.y - a[1], t = Math.max(0, Math.min(1, (px * dx + py * dy) / l)), d = Math.hypot(px - t * dx, py - t * dy) / (ra + (rb - ra) * t);
      if (d < out[i]!) out[i] = d;
    }
  }
  return out;
}

/** Inside-ness of the loop, with a soft edge about `soft` px wide. */
export function fillLoop(loop: readonly Pt[], r: Region, soft = 1.5): Float32Array {
  const out = new Float32Array(r.w * r.h), n = loop.length;
  for (let y = 0; y < r.h; y++) {
    const hits: [number, number][] = [], Y = y + 0.5 + r.y;
    for (let i = 0, j = n - 1; i < n; j = i++) { const p = loop[i]!, q = loop[j]!; if (p[1] > Y !== q[1] > Y) hits.push([((q[0] - p[0]) * (Y - p[1])) / (q[1] - p[1]) + p[0] - r.x, p[1] > q[1] ? 1 : -1]); }
    hits.sort((a, b) => a[0] - b[0]);
    // Non-zero winding: fingertips that cross over each other still leave one opening.
    let turn = 0;
    for (let k = 0; k + 1 < hits.length; k++) { turn += hits[k]![1]; if (turn) for (let x = Math.max(0, Math.round(hits[k]![0])), to = Math.min(r.w, Math.round(hits[k + 1]![0])); x < to; x++) out[y * r.w + x] = 1; }
  }
  return soft > 0 ? boxBlur(out, r.w, r.h, Math.max(1, Math.round(soft))) : out;
}

export function boxBlur(src: Float32Array, w: number, h: number, r: number): Float32Array {
  const mid = new Float32Array(src.length), out = new Float32Array(src.length);
  for (let y = 0; y < h; y++) { let s = 0, c = 0; const o = y * w; for (let x = 0; x < Math.min(r, w); x++) { s += src[o + x]!; c++; } for (let x = 0; x < w; x++) { if (x + r < w) { s += src[o + x + r]!; c++; } if (x - r - 1 >= 0) { s -= src[o + x - r - 1]!; c--; } mid[o + x] = s / c; } }
  const s = new Float64Array(w); let c = 0;
  for (let y = 0; y < Math.min(r, h); y++) { c++; for (let x = 0; x < w; x++) s[x]! += mid[y * w + x]!; }
  for (let y = 0; y < h; y++) {
    if (y + r < h) { c++; for (let x = 0; x < w; x++) s[x]! += mid[(y + r) * w + x]!; }
    if (y - r - 1 >= 0) { c--; for (let x = 0; x < w; x++) s[x]! -= mid[(y - r - 1) * w + x]!; }
    for (let x = 0; x < w; x++) out[y * w + x] = s[x]! / c;
  }
  return out;
}

/** Brightness and two colour differences, so a shadow across a finger stays near the finger's own colour. */
function toOpponent(p: Picture, r: Region): Float32Array {
  const out = new Float32Array(r.w * r.h * 3);
  for (let y = 0, i = 0; y < r.h; y++) for (let x = 0, j = ((y + r.y) * p.width + r.x) * 4; x < r.w; x++, j += 4, i += 3) {
    const R = p.data[j]!, G = p.data[j + 1]!, B = p.data[j + 2]!, l = (R + G + B) / 3, k = 200 / (l + 60);
    out[i] = l; out[i + 1] = Math.max(0, Math.min(255, 128 + (R - G) * k)); out[i + 2] = Math.max(0, Math.min(255, 128 + ((R + G) / 2 - B) * k));
  }
  return out;
}

const cell = (c: Float32Array, i: number) => Math.min(BINS - 1, c[i]! >> 4) * sq + Math.min(BINS - 1, c[i + 1]! >> 4) * BINS + Math.min(BINS - 1, c[i + 2]! >> 4);
function smoothBins(h: Float32Array): Float32Array {
  let cur = h, sum = 0;
  for (const step of [sq, BINS, 1]) { const next = new Float32Array(h.length); for (let i = 0; i < h.length; i++) { const at = Math.floor(i / step) % BINS; next[i] = 0.6 * cur[i]! + 0.2 * (at ? cur[i - step]! : cur[i]!) + 0.2 * (at < BINS - 1 ? cur[i + step]! : cur[i]!); } cur = next; }
  for (const v of cur) sum += v;
  for (let i = 0; i < cur.length; i++) cur[i] = cur[i]! / (sum || 1);
  return cur;
}

/** Edge-following smoothing: the mask bends to edges in the picture. */
function guided(mask: Float32Array, guide: Float32Array, w: number, h: number, r: number, eps: number): Float32Array {
  const n = w * h, g = [0, 1, 2].map((c) => { const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = guide[i * 3 + c]! / 255; return o; });
  const mul = (a: Float32Array, b: Float32Array) => { const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = a[i]! * b[i]!; return boxBlur(o, w, h, r); };
  const m = g.map((v) => boxBlur(v, w, h, r)), mp = boxBlur(mask, w, h, r), ip = g.map((v) => mul(v, mask)), rr = mul(g[0]!, g[0]!), rg = mul(g[0]!, g[1]!), rb = mul(g[0]!, g[2]!), gg = mul(g[1]!, g[1]!), gb = mul(g[1]!, g[2]!), bb = mul(g[2]!, g[2]!);
  const A = [new Float32Array(n), new Float32Array(n), new Float32Array(n)], b = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = m[0]![i]!, y = m[1]![i]!, z = m[2]![i]!, q = mp[i]!, a00 = rr[i]! - x * x + eps, a01 = rg[i]! - x * y, a02 = rb[i]! - x * z, a11 = gg[i]! - y * y + eps, a12 = gb[i]! - y * z, a22 = bb[i]! - z * z + eps, c0 = ip[0]![i]! - x * q, c1 = ip[1]![i]! - y * q, c2 = ip[2]![i]! - z * q;
    const i00 = a11 * a22 - a12 * a12, i01 = a02 * a12 - a01 * a22, i02 = a01 * a12 - a02 * a11, i11 = a00 * a22 - a02 * a02, i12 = a01 * a02 - a00 * a12, i22 = a00 * a11 - a01 * a01, d = a00 * i00 + a01 * i01 + a02 * i02;
    const p0 = (i00 * c0 + i01 * c1 + i02 * c2) / d, p1 = (i01 * c0 + i11 * c1 + i12 * c2) / d, p2 = (i02 * c0 + i12 * c1 + i22 * c2) / d;
    A[0]![i] = p0; A[1]![i] = p1; A[2]![i] = p2; b[i] = q - p0 * x - p1 * y - p2 * z;
  }
  const M = A.map((v) => boxBlur(v, w, h, r)), mb = boxBlur(b, w, h, r), out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = M[0]![i]! * g[0]![i]! + M[1]![i]! * g[1]![i]! + M[2]![i]! * g[2]![i]! + mb[i]!;
  return out;
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** Room round the opening for the fingers and a ring of background to learn from. */
export function regionOf(o: Opening, width: number, height: number, room = 0.55): Region {
  const xs = o.loop.map((p) => p[0]), ys = o.loop.map((p) => p[1]), m = o.size * room;
  const x = Math.max(0, Math.floor(Math.min(...xs) - m)), y = Math.max(0, Math.floor(Math.min(...ys) - m));
  return { x, y, w: Math.max(1, Math.min(width, Math.ceil(Math.max(...xs) + m)) - x), h: Math.max(1, Math.min(height, Math.ceil(Math.max(...ys) + m)) - y) };
}

export function cutHands(picture: Picture, hands: readonly Hand[], opening: Opening): Matte {
  const r = regionOf(opening, picture.width, picture.height), n = r.w * r.h, bone = boneField(hands, r), colour = toOpponent(picture, r), inside = fillLoop(opening.loop, r), s = opening.size;
  let p = new Float32Array(n);
  // First guess from the finger shapes alone, then twice learn the colours of hand and background and ask again.
  for (let i = 0; i < n; i++) p[i] = bone[i]! < 0.62 ? 1 : bone[i]! > 1.75 ? 0 : 0.5;
  for (let round = 0; round < 2; round++) {
    const fg = new Float32Array(BINS ** 3), bg = new Float32Array(BINS ** 3);
    for (let i = 0; i < n; i++) { const d = bone[i]!; if (d > 6) continue; const k = cell(colour, i * 3); if (d < 0.62 || (round && d < 1.3 && p[i]! > 0.9)) fg[k]!++; else if (d > 1.75 || (round && d > 1.05 && p[i]! < 0.1)) bg[k]! += inside[i]! > 0.5 ? 2 : 1; }
    const F = smoothBins(fg), B = smoothBins(bg);
    for (let i = 0; i < n; i++) {
      const d = bone[i]!;
      if (d < 0.45) { p[i] = 1; continue; }
      if (d > 2.1) { p[i] = 0; continue; }
      const k = cell(colour, i * 3), f = F[k]! + 2e-5, b = B[k]! + 2e-5, prior = 1 / (1 + Math.exp((d - 1.12) * 5.5));
      p[i] = (prior * f) / (prior * f + (1 - prior) * b);
    }
  }
  const small = Math.max(2, Math.round(s * 0.035));
  let q = guided(p, colour, r.w, r.h, small, 4e-4);
  for (let i = 0; i < n; i++) { const d = bone[i]!; q[i] = d < 0.4 ? 1 : d > 2.3 ? 0 : clamp01((q[i]! - 0.12) / 0.76); }
  const m = { region: r, hand: q, inside, clear: 0 };
  onlyLargest(m); m.clear = roomiest(m) / s;
  return m;
}

/**
 * The same from the drawn finger shapes alone. When the hands are painted, the paint decides where they are, not the picture:
 * a face or a bare arm seen through the frame has the colour of a hand and would close it.
 */
export function shapeHands(hands: readonly Hand[], opening: Opening, width: number, height: number): Matte {
  const r = regionOf(opening, width, height), hand = boneField(hands, r); for (let i = 0; i < hand.length; i++) hand[i] = clamp01((1.25 - hand[i]!) * 5);
  const m = { region: r, hand, inside: fillLoop(opening.loop, r), clear: 0 }; onlyLargest(m); m.clear = roomiest(m) / opening.size; return m;
}

/** How far the most open point is from anything shut, px. Area would call a squeezed frame open for the corner left by a thumb. */
function roomiest({ region: { w, h }, hand, inside }: Matte): number {
  const d = new Float32Array(w * h); let most = 0;
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { if (inside[i]! < 0.5 || hand[i]! > 0.5) continue; const l = x ? d[i - 1]! : 0, u = y ? d[i - w]! : 0, ul = x && y ? d[i - w - 1]! : 0, ur = y && x < w - 1 ? d[i - w + 1]! : 0; d[i] = Math.min(l + 1, u + 1, ul + 1.4142, ur + 1.4142); }
  for (let y = h - 1, i = w * h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--, i--) { if (!d[i]) continue; const r = x < w - 1 ? d[i + 1]! : 0, b = y < h - 1 ? d[i + w]! : 0, br = x < w - 1 && y < h - 1 ? d[i + w + 1]! : 0, bl = x && y < h - 1 ? d[i + w - 1]! : 0; d[i] = Math.min(d[i]!, r + 1, b + 1, br + 1.4142, bl + 1.4142); if (d[i]! > most) most = d[i]!; }
  return most;
}

/** Keep only the biggest open piece: slivers between curled fingers are not the frame. */
function onlyLargest(m: Matte): void {
  const { w, h } = m.region, seen = new Int32Array(w * h), stack: number[] = [];
  let best = 0, most = 0, id = 0;
  for (let s = 0; s < w * h; s++) {
    if (seen[s] || m.inside[s]! < 0.5 || m.hand[s]! > 0.5) continue;
    id++; let count = 0; stack.push(s); seen[s] = id;
    while (stack.length) { const i = stack.pop()!, x = i % w; count++; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < w * h && !seen[j] && m.inside[j]! >= 0.5 && m.hand[j]! <= 0.5) { seen[j] = id; stack.push(j); } }
    if (count > most) { most = count; best = id; }
  }
  const keep = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) keep[i] = seen[i] === best && best ? 1 : 0;
  const near = boxBlur(keep, w, h, 3);
  for (let i = 0; i < w * h; i++) if (near[i]! <= 0) m.inside[i] = 0;
}
