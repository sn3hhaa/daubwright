// Two tracked hands in, the opening between their fingers out. Plain numbers; no pixels, no DOM.

export type Pt = [number, number];
/** 21 landmarks in picture px, in MediaPipe's order: wrist, thumb 1-4, index 5-8, middle 9-12, ring 13-16, little 17-20. */
export interface Hand { pts: Pt[]; score: number; /** Above 0 when the curled fingers are nearer to us than the knuckles: we see the palm. */ palm?: number }
/** A hand as it is drawn: always one of the two, and the same way round for the whole clip. */
export interface DrawnHand extends Hand { slot: 0 | 1; front: boolean }
export type Found = readonly Hand[];
/** The two hands of one frame, each keeping its slot for the whole clip. */
export type Pair = [Hand, Hand] | null;

export const dist = (a: Pt, b: Pt): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const centre = (h: Hand): Pt => { let x = 0, y = 0; for (const p of h.pts) { x += p[0]; y += p[1]; } return [x / h.pts.length, y / h.pts.length]; };

/** Length of the index finger as if it lay flat to the lens: the ruler for every threshold here. */
export const handSize = (h: Hand): number => Math.max(dist(h.pts[5]!, h.pts[6]!) + dist(h.pts[6]!, h.pts[7]!) + dist(h.pts[7]!, h.pts[8]!), dist(h.pts[0]!, h.pts[5]!) * 0.85, 1);

/** 0 to 1: thumb and index held out at a right angle, the other fingers not in the way. */
export function likeness(h: Hand): number {
  const j = jaw(h);
  return ramp(0.4, 0.85, between(j[1]!, j[4]!, j[6]!)) * ramp(0.55, 0.8, dist(h.pts[5]!, h.pts[8]!) / handSize(h));
}

const apart = (a: Hand, b: Hand): number => a.pts.reduce((s, p, i) => s + dist(p, b.pts[i]!), 0) / a.pts.length;
/** Two detections of one hand sit on top of each other; keep the better. */
export function distinct(found: Found): Hand[] {
  const out: Hand[] = [];
  for (const h of [...found].sort((a, b) => b.score + likeness(b) - a.score - likeness(a))) if (out.every((o) => dist(centre(o), centre(h)) > 0.45 * Math.min(handSize(o), handSize(h)))) out.push(h);
  return out.slice(0, 2);
}

/**
 * Give each hand a slot it keeps, choose the reading that fits its neighbours in time, fill short losses, and steady the points without lag.
 * looks holds one or more passes over the same frames, such as forwards, backwards and close-up; each frame takes the best of them.
 */
export const followHands = (looks: readonly (readonly Found[])[], fps: number): Pair[] => followEach(looks, fps).pairs;

/** pairs as above, and tracks: each hand by itself, also where the other is missing. */
export function followEach(looks: readonly (readonly Found[])[], fps: number): { pairs: Pair[]; tracks: (Hand | null)[][] } {
  const n = looks[0]?.length ?? 0, slots: Hand[][][] = [[], []];
  let last: [Pt | null, Pt | null] = [null, null];
  const all = Array.from({ length: n }, (_, i) => looks.flatMap((l) => l[i] ?? []));
  // Begin where two hands are plainest, and work outwards from there.
  let start = -1, best = 0;
  all.forEach((c, i) => { const d = distinct(c), q = d.length === 2 ? Math.min(...d.map((h) => h.score * (0.2 + likeness(h)))) : 0; if (q > best) { best = q; start = i; } });
  for (let i = 0; i < n; i++) for (const s of slots) s.push([]);
  if (start < 0) return { pairs: Array(n).fill(null), tracks: [Array(n).fill(null), Array(n).fill(null)] };
  const first = distinct(all[start]!).sort((a, b) => centre(a)[0] - centre(b)[0]).map(centre) as [Pt, Pt];
  const reach = (i: number) => handSize(all[i]![0]!) * 1.5;
  for (const step of [1, -1]) {
    last = [first[0], first[1]];
    for (let i = start; i >= 0 && i < n; i += step) {
      if (i === start && step < 0) continue;
      for (const h of all[i]!) { const c = centre(h), d = last.map((l) => dist(l!, c)), s = d[0]! <= d[1]! ? 0 : 1; if (d[s]! < reach(i)) slots[s]![i]!.push(h); }
      slots.forEach((s, k) => { const h = distinct(s[i]!)[0]; if (h) last[k] = centre(h); });
    }
  }
  const hold = Math.round(fps * 0.4), [a, b] = slots.map((s) => steady(fill(doubt(choose(s), hold), hold), fps));
  return { pairs: rejoin(a!.map((h, i): Pair => (h && b![i] ? [h, b![i]!] : null)), Math.round(fps * 0.3)), tracks: [a!, b!] };
}

/**
 * The hands to draw in each frame. A painted hand cannot blink: long losses are bridged, and where a track begins or ends the hand slides in or out along its own arm.
 * W, H: the picture's size.
 */
export function handsToDraw(pairs: readonly Pair[], tracks: readonly (readonly (Hand | null)[])[], fps: number, W: number, H: number): DrawnHand[][] {
  const n = pairs.length, out: DrawnHand[][] = Array.from({ length: n }, () => []);
  for (const slot of [0, 1] as const) {
    const track = fill(pairs.map((p, i) => p?.[slot] ?? tracks[slot]![i] ?? null), fps * 1.2), runs: Pt[] = []; for (let i = 0; i < n; i++) { if (!track[i]) continue; let j = i; while (j + 1 < n && track[j + 1]) j++; runs.push([i, j]); i = j; }
    let votes = 0; for (const h of track) if (h?.palm !== undefined) votes += Math.sign(h.palm);
    const gone = (h: Hand) => h.pts.every(([x, y]) => x < -4 || y < -4 || x > W + 4 || y > H + 4), slide = (at: number, step: 1 | -1, [first, last]: Pt) => {
      const h = track[at]!, near = track[Math.max(first, Math.min(last, at - step * Math.round(fps * 0.15)))]!, s = handSize(h), m = h.pts[9]!, w = h.pts[0]!, l = dist(m, w) || 1, out: Pt = [(w[0] - m[0]) / l, (w[1] - m[1]) / l], a = centre(h), b = centre(near), d = Math.max(1, Math.round(fps * 0.15)), v: Pt = [(a[0] - b[0]) / d, (a[1] - b[1]) / d], along = v[0] * out[0] + v[1] * out[1];
      const go: Pt = along > s * 0.03 ? v : [out[0] * s * 0.14, out[1] * s * 0.14];
      let p = h; for (let i = at + step, q = 1; i >= 0 && i < n && !track[i] && !gone(p); i += step, q++) { p = { score: 0, pts: h.pts.map(([x, y]): Pt => [x + go[0] * q * (1 + q * 0.03), y + go[1] * q * (1 + q * 0.03)]) }; track[i] = p; }
    };
    for (const r of runs) { slide(r[0], -1, r); slide(r[1], 1, r); }
    track.forEach((h, i) => { if (h) out[i]!.push({ ...h, slot, front: votes >= 0 }); });
  }
  return out;
}

/** Hands cannot fly a finger's length apart and be back in place within a moment. Where they seem to, carry the frame across. */
function rejoin(pairs: Pair[], most: number): Pair[] {
  const out = [...pairs], held = pairs.map(findOpening);
  for (let i = 1; i < out.length; i++) {
    if ((held[i]?.sure ?? 0) > 0.15) continue;
    let j = i; while (j < out.length && (held[j]?.sure ?? 0) <= 0.15) j++;
    // Take a frame more at each end: the slip has usually begun by then.
    const from = Math.max(0, i - 2), to = Math.min(out.length - 1, j + 1), a = pairs[from], b = pairs[to];
    if (j < out.length && j - i <= most && a && b && held[from]!.sure > 0.5 && held[to]!.sure > 0.5 && held.slice(i, j).some((o) => !o || o.gap > 0.9)) for (let k = from + 1; k < to; k++) { const t = (k - from) / (to - from); out[k] = a.map((h, s) => ({ score: 0, pts: h.pts.map((p, q) => lerp(p, b[s]!.pts[q]!, t)) })) as [Hand, Hand]; }
    i = j;
  }
  return out;
}

/** The cheapest path through the readings of one hand: sure ones, shaped like half a frame, that do not jump. */
function choose(options: Hand[][]): (Hand | null)[] {
  const cost: number[][] = [], from: number[][] = [];
  let prev = -1;
  options.forEach((now, i) => {
    cost.push([]); from.push([]);
    if (!now.length) return;
    now.forEach((h, k) => {
      const own = 1 - h.score + 0.7 * (1 - likeness(h)); let least = 0, via = -1;
      if (prev >= 0) { least = Infinity; options[prev]!.forEach((o, q) => { const c = cost[prev]![q]! + Math.min(3, (apart(o, h) / handSize(h)) * (8 / (i - prev))); if (c < least) { least = c; via = q; } }); }
      cost[i]![k] = own + least; from[i]![k] = via;
    });
    prev = i;
  });
  const out: (Hand | null)[] = options.map(() => null);
  if (prev < 0) return out;
  let k = cost[prev]!.indexOf(Math.min(...cost[prev]!));
  for (let i = prev; i >= 0; i--) { if (!options[i]!.length) continue; out[i] = options[i]![k]!; k = from[i]![k]!; if (k < 0) break; }
  return out;
}

/** A hand that holds its shape, loses it for a moment and has it back was misread in between: forget those readings. */
function doubt(track: (Hand | null)[], most: number): (Hand | null)[] {
  const out = [...track], good = track.map((h) => !!h && likeness(h) > 0.45);
  for (let i = 0; i < out.length; i++) {
    if (good[i]) continue;
    let j = i; while (j < out.length && !good[j]) j++;
    if (i > 0 && j < out.length && j - i <= most) out.fill(null, i, j);
    i = j;
  }
  return out;
}

function fill(track: (Hand | null)[], most: number): (Hand | null)[] {
  const out = [...track];
  for (let i = 0; i < out.length; i++) {
    if (out[i]) continue;
    let j = i; while (j < out.length && !track[j]) j++;
    const a = out[i - 1], b = track[j];
    if (a && b && j - i <= most) for (let k = i; k < j; k++) { const t = (k - i + 1) / (j - i + 1); out[k] = { score: 0, pts: a.pts.map((p, q) => lerp(p, b.pts[q]!, t)) }; }
    i = j;
  }
  return out;
}

/** Local straight-line fit over a few frames: removes tremble, keeps steady movement exactly, adds no lag. */
function steady(track: (Hand | null)[], fps: number): (Hand | null)[] {
  const reach = Math.max(1, Math.round(fps * 0.1)), sigma = reach / 1.8;
  return track.map((h, i) => {
    if (!h) return null;
    const near: [Hand, number][] = [];
    for (const step of [-1, 1]) for (let d = step === 1 ? 0 : -1; Math.abs(d) <= reach; d += step) { const o = track[i + d]; if (!o) break; near.push([o, d]); }
    return { ...h, pts: h.pts.map((p, q): Pt => {
      // A jump means a fast hand or a wrong reading; either way far samples must not pull on it.
      const size = handSize(h); let s = 0, sd = 0, sdd = 0, x = 0, y = 0, xd = 0, yd = 0;
      for (const [o, d] of near) { const v = o.pts[q]!, w = Math.exp(-0.5 * (d / sigma) ** 2) * Math.exp(-0.5 * (dist(v, p) / (0.35 * size)) ** 2); s += w; sd += w * d; sdd += w * d * d; x += w * v[0]; y += w * v[1]; xd += w * d * v[0]; yd += w * d * v[1]; }
      const det = s * sdd - sd * sd;
      return det > 1e-6 ? [(sdd * x - sd * xd) / det, (sdd * y - sd * yd) / det] : p;
    }) };
  });
}

export interface Opening {
  /** Round the opening along the middle of each finger, bridging any small gap between fingertips. */
  loop: Pt[];
  /** Index finger length, px. */
  size: number;
  /** The wider of the two fingertip gaps, in index finger lengths. */
  gap: number;
  /** 0 to 1: how much this looks like a frame held on purpose. */
  sure: number;
}

const ramp = (from: number, to: number, x: number): number => Math.max(0, Math.min(1, (x - from) / (to - from)));
export const area = (loop: readonly Pt[]): number => Math.abs(loop.reduce((s, p, i) => { const q = loop[(i + 1) % loop.length]!; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
const between = (a: Pt, b: Pt, c: Pt): number => { const ux = a[0] - b[0], uy = a[1] - b[1], vx = c[0] - b[0], vy = c[1] - b[1]; return Math.abs(Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy)); };
export const segment = (p: Pt, a: Pt, b: Pt): number => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };

/** Thumb and index of one hand: tip of the index, down to the web of the hand, out to the tip of the thumb. */
const jaw = ({ pts: p }: Hand): Pt[] => [p[8]!, p[7]!, p[6]!, p[5]!, lerp(lerp(p[5]!, p[2]!, 0.5), p[0]!, 0.12), p[2]!, p[3]!, p[4]!];

export function findOpening(pair: Pair): Opening | null {
  if (!pair) return null;
  const [a, b] = pair, A = jaw(a), B = jaw(b), size = (handSize(a) + handSize(b)) / 2, tip = 0, thumb = A.length - 1;
  // One hand turned over: each thumb meets the other hand's index. Both hands alike: thumb meets thumb, index meets index.
  const reach = (p: Pt, line: Pt[], from: number, to: number) => { let d = Infinity; for (let i = from; i < to; i++) d = Math.min(d, segment(p, line[i]!, line[i + 1]!)); return d; };
  const meets = (p: Pt[], pi: number, q: Pt[], qi: number) => { const side = (i: number): [number, number] => (i === tip ? [0, 3] : [5, 7]); return Math.min(reach(p[pi]!, q, ...side(qi)), reach(q[qi]!, p, ...side(pi))); };
  const crossed = [meets(A, thumb, B, tip), meets(B, thumb, A, tip)], alike = [meets(A, thumb, B, thumb), meets(A, tip, B, tip)];
  const cross = Math.max(...crossed) <= Math.max(...alike), gap = Math.max(...(cross ? crossed : alike)) / size;
  const loop = cross ? [...A, ...B] : [...A, ...[...B].reverse()];
  const square = (j: Pt[]) => ramp(0.5, 0.85, between(j[1]!, j[4]!, j[6]!)), straight = (h: Hand) => ramp(0.6, 0.8, dist(h.pts[5]!, h.pts[8]!) / handSize(h));
  const sure = square(A) * square(B) * straight(a) * straight(b) * ramp(0.9, 0.6, gap) * ramp(3.2, 2.4, area(loop) / (size * size));
  return { loop, size, gap, sure };
}

/** Finger and palm shapes as thick lines, for telling a finger from what is behind it. Radii in px. */
export function fingerBones(h: Hand): { a: Pt; b: Pt; ra: number; rb: number }[] {
  const p = h.pts, s = handSize(h), out: { a: Pt; b: Pt; ra: number; rb: number }[] = [], add = (i: number, j: number, ra: number, rb: number) => out.push({ a: p[i]!, b: p[j]!, ra: ra * s, rb: rb * s });
  add(1, 2, 0.17, 0.14); add(2, 3, 0.13, 0.12); add(3, 4, 0.12, 0.095);
  for (const [k, r] of [[5, 0.105], [9, 0.105], [13, 0.1], [17, 0.09]] as const) { add(k, k + 1, r + 0.015, r); add(k + 1, k + 2, r, r * 0.92); add(k + 2, k + 3, r * 0.92, r * 0.8); }
  add(0, 5, 0.2, 0.13); add(0, 9, 0.2, 0.16); add(0, 13, 0.2, 0.15); add(0, 17, 0.2, 0.12); add(5, 17, 0.13, 0.12); add(1, 5, 0.17, 0.12);
  return out;
}

const SHUT = 0.1;
export interface Bloom { /** 0 shut, 1 fully painted. */ grow: number; /** Frames since this opening began. */ age: number; /** Counts openings, from 1. */ visit: number }

/**
 * When the painting is there. It grows over `grow` seconds once a real frame is held, and is gone within `fade` seconds of the frame breaking.
 * clear is the radius of the largest circle that fits in it, in index finger lengths. The whole clip is known, so the fade finishes on the last good frame.
 */
export function bloomTimes(sure: readonly number[], clear: readonly number[], fps: number, { grow = 0.95, fade = 0.6 } = {}): Bloom[] {
  const n = sure.length, on: boolean[] = [];
  let state = false;
  for (let i = 0; i < n; i++) { state = state ? sure[i]! > 0.15 && clear[i]! > SHUT : sure[i]! > 0.45 && clear[i]! > SHUT * 1.35; on.push(state); }
  const drop = (value: boolean, shorter: number) => { for (let i = 0; i < n; ) { let j = i; while (j < n && on[j] === on[i]) j++; if (on[i] === value && j - i < shorter && i > 0 && j < n) on.fill(!value, i, j); i = j; } };
  drop(false, fps * 0.12); drop(true, fps * 0.25);
  const out: Bloom[] = [];
  let visit = 0, age = 0, quick = 1;
  for (let i = 0; i < n; i++) {
    if (!on[i]) { age = 0; out.push({ grow: 0, age: 0, visit }); continue; }
    // A frame held only briefly opens and shuts faster, so that it is still seen whole in between.
    if (!on[i - 1]) { visit++; age = 0; let long = 0; while (on[i + long]) long++; quick = Math.min(1, (0.7 * long) / (fps * (grow + fade))); }
    const shut = fps * fade * quick; let left = 0; while (on[i + left] && left < shut) left++;
    const held = i + left >= n ? 1 : Math.min(1, left / shut), t = Math.min(1, (age + 1) / (fps * grow * quick));
    out.push({ grow: t * (2 - t) * held, age: age++, visit });
  }
  return out;
}
