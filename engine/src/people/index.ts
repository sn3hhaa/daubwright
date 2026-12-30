// Finds the people in a photo: what belongs to them, and where each face and its features are. Three small networks by Google (MediaPipe,
// Apache-2.0) and Shiqi Yu (YuNet, MIT), see NOTICE. They run here on the CPU; nothing leaves the computer and no one is identified.
import { openNets } from "./net.ts";
import nets from "./nets.bin";
import { clamp, lerp, smoothstep } from "../math.ts";
import { fill } from "../repaint/see.ts";
import type { Alpha } from "../repaint/see.ts";
import type { Pixels } from "../../../skills/daubwright/assets/engine/engine-api.d.ts";

type Pt = readonly [number, number];
/** In shares of the photo's width and height, except size: the face's height as a share of the photo's height. turn: radians, clockwise, 0 upright. */
export interface FoundFace { x: number; y: number; size: number; turn: number; /** How far down it shows, in shares of the height: a hand or a scarf may hide the rest. */ low: number; /** 478 places on the face, by MediaPipe's numbers. None if only skin was seen, as when most of the face is covered. */ points: Pt[] | null; /** false: the eyes are not to be drawn from points. They could not be made out, or do not agree. */ eyes: boolean }
export interface People { /** 255 where a person is, with what they wear and hold. */ alpha: Alpha; /** 255 on the skin of faces. */ skin: Alpha; /** 255 on hair, and not on a hat, a hood or a scarf. */ hair: Alpha; /** 255 on what is worn or held at a face: glasses, a hat. */ worn: Alpha; faces: FoundFace[] }
/** Someone or some face the user pointed out: centre and height as shares of the photo. */
export interface Mark { x: number; y: number; size: number }
export interface PeopleFinder { /** rough: what stands out in the photo, from createFinder(), to fill in bodies this one misses, as in a dark dress. */ find(photo: Pixels, marks?: readonly Mark[], rough?: Alpha): People | null }

/** The network's kinds: ground, hair, skin of the body, skin of the face, clothes, and things worn or held. */
const GRID = 512, SEE = 256, HAIR = 1, BODY = 2, FACE = 3, CLOTHES = 4, WORN = 5, KINDS = 6;
/** The rim of the face, by MediaPipe's numbers. */
export const OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109] as const;
interface Hit { x: number; y: number; size: number; turn: number; score: number }

export function createPeopleFinder(): PeopleFinder {
  const [parts, faces, mesh] = openNets(nets) as [ReturnType<typeof openNets>[0], ReturnType<typeof openNets>[0], ReturnType<typeof openNets>[0]];
  /** Read a turned box of the photo, in its pixels, into a network. Outside the photo is black. */
  function read(p: Pixels, cx: number, cy: number, w: number, h: number, turn: number, to: Float32Array, W: number, H: number, gain: number, bgr = false, mirror = false): void {
    const c = Math.cos(turn), s = Math.sin(turn), sx = w / W, sy = h / H, n = clamp(Math.round(Math.max(sx, sy)), 1, 4), d = p.data;
    for (let y = 0, o = 0; y < H; y++) for (let x = 0; x < W; x++, o += 3) {
      let r = 0, g = 0, b = 0;
      for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) {
        const a = ((x + (u + 0.5) / n) * sx - w / 2) * (mirror ? -1 : 1), e = (y + (v + 0.5) / n) * sy - h / 2, X = cx + a * c - e * s - 0.5, Y = cy + a * s + e * c - 0.5; if (X < -1 || Y < -1 || X > p.width || Y > p.height) continue;
        const x0 = clamp(Math.floor(X), 0, p.width - 1), y0 = clamp(Math.floor(Y), 0, p.height - 1), x1 = Math.min(p.width - 1, x0 + 1), y1 = Math.min(p.height - 1, y0 + 1), f = clamp(X - x0), q = clamp(Y - y0), A = (y0 * p.width + x0) * 4, B = (y0 * p.width + x1) * 4, C = (y1 * p.width + x0) * 4, D = (y1 * p.width + x1) * 4, t = (k: number) => (d[A + k]! * (1 - f) + d[B + k]! * f) * (1 - q) + (d[C + k]! * (1 - f) + d[D + k]! * f) * q;
        r += t(0); g += t(1); b += t(2);
      }
      const k = gain / (n * n); to[o] = (bgr ? b : r) * k; to[o + 1] = g * k; to[o + 2] = (bgr ? r : b) * k;
    }
  }
  /** What each place in a box is, laid over what an earlier look said. */
  function label(p: Pixels, box: { x: number; y: number; w: number; h: number }, all: Float32Array, gw: number, gh: number, twice = false): void {
    const net = parts(), soft = new Float32Array(SEE * SEE * KINDS), one = new Float32Array(KINDS);
    // A second look in the mirror steadies what the first was unsure of.
    for (const mirror of twice ? [false, true] : [false]) {
      read(p, box.x + box.w / 2, box.y + box.h / 2, box.w, box.h, 0, net.input, SEE, SEE, 1 / 255, false, mirror); const out = net.run()[0]!;
      for (let y = 0, i = 0; y < SEE; y++) for (let x = 0; x < SEE; x++, i += KINDS) { let most = -Infinity, sum = 0; const o = (y * SEE + (mirror ? SEE - 1 - x : x)) * KINDS; for (let k = 0; k < KINDS; k++) most = Math.max(most, out[o + k]!); for (let k = 0; k < KINDS; k++) sum += one[k] = Math.exp(out[o + k]! - most); for (let k = 0; k < KINDS; k++) soft[i + k]! += one[k]! / sum / (twice ? 2 : 1); }
    }
    const X0 = (box.x / p.width) * gw, X1 = ((box.x + box.w) / p.width) * gw, Y0 = (box.y / p.height) * gh, Y1 = ((box.y + box.h) / p.height) * gh, soft2 = Math.min(X1 - X0, Y1 - Y0) * 0.08;
    for (let y = Math.max(0, Math.floor(Y0)); y < Math.min(gh, Y1); y++) for (let x = Math.max(0, Math.floor(X0)); x < Math.min(gw, X1); x++) {
      // An inner look is not believed at its rim, except where that is the photo's own.
      const rim = Math.min(X0 < 1 ? 1e9 : x - X0, X1 > gw - 1 ? 1e9 : X1 - x, Y0 < 1 ? 1e9 : y - Y0, Y1 > gh - 1 ? 1e9 : Y1 - y), t = smoothstep(0, soft2, rim), u = clamp(((x + 0.5 - X0) / (X1 - X0)) * SEE - 0.5, 0, SEE - 1), v = clamp(((y + 0.5 - Y0) / (Y1 - Y0)) * SEE - 0.5, 0, SEE - 1), a = Math.floor(u), b = Math.floor(v), c = Math.min(SEE - 1, a + 1), d = Math.min(SEE - 1, b + 1), f = u - a, g = v - b, o = (y * gw + x) * KINDS;
      for (let k = 0; k < KINDS; k++) { const q = (soft[(b * SEE + a) * KINDS + k]! * (1 - f) + soft[(b * SEE + c) * KINDS + k]! * f) * (1 - g) + (soft[(d * SEE + a) * KINDS + k]! * (1 - f) + soft[(d * SEE + c) * KINDS + k]! * f) * g; all[o + k] = lerp(all[o + k]!, q, t); }
    }
  }
  /** Faces at any angle: the photo is looked at eight ways up. */
  function hits(p: Pixels): Hit[] {
    const net = faces(), N = 640, out: Hit[] = [], long = Math.max(p.width, p.height);
    for (let q = 0; q < 8; q++) {
      const turn = (q * Math.PI) / 4, side = q % 2 ? Math.min(long * 1.42, (p.width + p.height) * 0.7072) : long, c = Math.cos(turn), s = Math.sin(turn); read(p, p.width / 2, p.height / 2, side, side, turn, net.input, N, N, 1, true); const r = net.run();
      for (let l = 0; l < 3; l++) {
        const step = 8 << l, n = N / step, cls = r[l]!, obj = r[l + 3]!, box = r[l + 6]!;
        for (let i = 0; i < n * n; i++) { const score = Math.sqrt(clamp(cls[i]!) * clamp(obj[i]!)); if (score < 0.55) continue; const x = (((i % n) + box[i * 4]!) * step / N - 0.5) * side, y = ((((i / n) | 0) + box[i * 4 + 1]!) * step / N - 0.5) * side, size = (Math.sqrt(Math.exp(box[i * 4 + 2]! + box[i * 4 + 3]!)) * step * side) / N; out.push({ x: p.width / 2 + x * c - y * s, y: p.height / 2 + x * s + y * c, size, turn, score }); }
      }
    }
    return out.sort((a, b) => b.score - a.score);
  }
  /** The features of a face near here, looked for at this angle and corrected twice. */
  function trace(p: Pixels, h: { x: number; y: number; size: number; turn: number }): { sure: number; points: Pt[]; x: number; y: number; size: number; turn: number } {
    const net = mesh(); let { x, y, size, turn } = h, sure = 0, points: Pt[] = [];
    for (let round = 0; round < 3; round++) {
      const side = size * 1.6, c = Math.cos(turn), s = Math.sin(turn); read(p, x, y, side, side, turn, net.input, SEE, SEE, 1 / 255); const [at, presence] = net.run(); sure = presence![0]! > 1 || presence![0]! < 0 ? 1 / (1 + Math.exp(-presence![0]!)) : presence![0]!;
      points = Array.from({ length: 478 }, (_, i) => { const a = (at![i * 3]! / SEE - 0.5) * side, b = (at![i * 3 + 1]! / SEE - 0.5) * side; return [x + a * c - b * s, y + a * s + b * c] as const; });
      const top = points[10]!, chin = points[152]!, l = points[33]!, r = points[263]!, along = Math.atan2(r[1] - l[1], r[0] - l[0]), down = Math.atan2(chin[1] - top[1], chin[0] - top[0]) - Math.PI / 2; let X0 = Infinity, X1 = -Infinity, Y0 = Infinity, Y1 = -Infinity;
      // Both the eyes and the length of the face say which way is up; from the side the eyes lie.
      const wide = Math.hypot(r[0] - l[0], r[1] - l[1]), tall = Math.hypot(chin[0] - top[0], chin[1] - top[1]), k = clamp(wide / tall), sx = Math.sin(along) * k + Math.sin(down), cx = Math.cos(along) * k + Math.cos(down); turn = Math.atan2(sx, cx);
      const C = Math.cos(turn), S = Math.sin(turn); for (const [a, b] of points) { const u = a * C + b * S, v = -a * S + b * C; X0 = Math.min(X0, u); X1 = Math.max(X1, u); Y0 = Math.min(Y0, v); Y1 = Math.max(Y1, v); }
      const u = (X0 + X1) / 2, v = (Y0 + Y1) / 2; x = u * C - v * S; y = u * S + v * C; size = Math.max(X1 - X0, Y1 - Y0);
    }
    return { sure, points, x, y, size, turn };
  }
  return {
    find(photo, marks = [], rough) {
      const { width: w, height: h } = photo, g = Math.min(1, GRID / Math.max(w, h)), gw = Math.max(8, Math.round(w * g)), gh = Math.max(8, Math.round(h * g)), n = gw * gh, all = new Float32Array(n * KINDS); for (let i = 0; i < all.length; i += KINDS) all[i] = 1;
      const around = (x: number, y: number, side: number) => { const a = Math.max(0, x - side / 2), b = Math.max(0, y - side / 2); label(photo, { x: a, y: b, w: Math.min(w, x + side / 2) - a, h: Math.min(h, y + side / 2) - b }, all, gw, gh); };
      label(photo, { x: 0, y: 0, w, h }, all, gw, gh, true);
      // People who take up a small part of the photo are looked at again from closer.
      { let x0 = gw, x1 = 0, y0 = gh, y1 = 0; for (let i = 0; i < n; i++) if (all[i * KINDS]! < 0.5) { const x = i % gw, y = (i / gw) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        if (x1 > x0 && y1 > y0) { const m = Math.max(x1 - x0, y1 - y0) * 0.12, a = Math.max(0, x0 - m) / g, b = Math.max(0, y0 - m) / g, W = Math.min(w, (x1 + m) / g) - a, H = Math.min(h, (y1 + m) / g) - b; if (W * H < 0.7 * w * h) label(photo, { x: a, y: b, w: W, h: H }, all, gw, gh); } }
      /** How much of the middle of a face is skin. */
      const flesh = (f: { x: number; y: number; size: number }) => { const R = Math.max(1.5, f.size * g * 0.36); let on = 0, of = 0; for (let y = Math.max(0, Math.round(f.y * g - R)); y < Math.min(gh, f.y * g + R); y++) for (let x = Math.max(0, Math.round(f.x * g - R)); x < Math.min(gw, f.x * g + R); x++) { if (Math.hypot(x - f.x * g, y - f.y * g) > R) continue; of++; on += all[(y * gw + x) * KINDS + FACE]!; } return of ? on / of : 0; };
      const same = (a: { x: number; y: number; size: number }, b: { x: number; y: number; size: number }) => Math.hypot(a.x - b.x, a.y - b.y) < 0.55 * Math.max(a.size, b.size);
      interface Seen extends Hit { points: Pt[] | null; sure?: number; marked?: boolean }
      const best: Seen[] = [], tries = new Map<Seen, number>();
      for (const m of marks) { const f = { x: m.x * w, y: m.y * h, size: m.size * h }; around(f.x, f.y + f.size * 0.7, f.size * 5); const look = [0, 0.7, -0.7, 1.5, -1.5].map((turn) => trace(photo, { ...f, turn })).filter((q) => same(q, f)).sort((a, b) => b.sure - a.sure)[0]; best.push(look && look.sure > 0.2 ? { ...look, score: 1, marked: true } : { ...f, turn: 0, score: 1, points: null, marked: true }); }
      const ways: Hit[] = []; for (const q of hits(photo)) if (!ways.some((o) => same(o, q) && Math.abs(bend(o.turn - q.turn)) < 0.4)) ways.push(q);
      for (const q of ways) {
        // A face pointed out by hand but not made out there: the one found near it lends its features.
        const blind = best.find((b) => b.marked && !b.points && same(b, q)); if (blind) { const f = trace(photo, q); if (same(q, f) && f.size < blind.size * 1.7 && f.size > blind.size * 0.55) Object.assign(blind, f); continue; }
        if (best.some((b) => b.marked && same(b, q))) continue; if (q.score > 0.75 && flesh(q) < 0.25 && q.size * g > 6) around(q.x, q.y + q.size * 0.7, q.size * 5);
        // Skin has to be there, unless the features are plain to see: a grey photo can hide the skin.
        const f = trace(photo, q); if (flesh(q) < 0.25 && !(q.score > 0.8 && f.sure > 0.9)) continue; if (!same(f, q) || f.size > q.size * 2 || f.size < q.size * 0.5) continue; const worth = f.sure + 0.4 * q.score + 0.2 * Math.cos(f.turn) - 0.3 * Math.abs(bend(f.turn - q.turn)), old = best.findIndex((b) => same(b, f) || same(b, q)), now: Seen = { ...f, score: q.score };
        if (old < 0) { best.push(now); tries.set(now, worth); } else if (worth > (tries.get(best[old]!) ?? 9)) { best[old] = now; tries.set(now, worth); }
      }
      for (const f of best.filter((f) => f.size * g < 70).slice(0, 5)) around(f.x, f.y + f.size * 0.3, f.size * 3.4);
      const kind = new Uint8Array(n); for (let i = 0; i < n; i++) { let b = 0; for (let k = 1; k < KINDS; k++) if (all[i * KINDS + k]! > all[i * KINDS + b]!) b = k; kind[i] = all[i * KINDS]! > 0.5 ? 0 : b || HAIR; }
      const sureFace = new Uint8Array(n); for (const f of best) if (f.points && (f.sure ?? 0) > 0.9) { const grey = flesh(f) < 0.25; fill(OVAL.map((i) => [f.points![i]![0] * g, f.points![i]![1] * g] as const), gw, gh, (i) => { if (grey) kind[i] = FACE; sureFace[i] = 1; if (kind[i]) all[i * KINDS] = Math.min(all[i * KINDS]!, 0.1); }); }
      // A pitch dark place beside someone is ground: the network guesses there. One inside them is a dark coat.
      const dark = new Uint8Array(n); for (let i = 0; i < n; i++) if (kind[i] && !sureFace[i]) { const o = (Math.min(h - 1, Math.floor((((i / gw) | 0) + 0.5) / g)) * w + Math.min(w - 1, Math.floor(((i % gw) + 0.5) / g))) * 4; if (photo.data[o]! + photo.data[o + 1]! + photo.data[o + 2]! < 30) dark[i] = 1; }
      for (const c of pieces(dark, gw, gh, (k) => k > 0)) { let bare = 0, rim = 0; for (const i of c.at) for (const j of [i % gw ? i - 1 : -1, i % gw < gw - 1 ? i + 1 : -1, i - gw, i + gw]) if (j >= 0 && j < n && !dark[j]) { rim++; if (!kind[j]) bare++; } if (c.at.length > n * 0.004 && bare > rim * 0.45) for (const i of c.at) { kind[i] = 0; all[i * KINDS] = 1; } }
      if (rough) for (const f of best) if (f.points && (f.sure ?? 0) > 0.5) { const C = Math.cos(f.turn), S = Math.sin(f.turn); for (let y = 0, i = 0; y < gh; y++) for (let x = 0; x < gw; x++, i++) { if (kind[i]) continue; const X = (x + 0.5) / g - f.x, Y = (y + 0.5) / g - f.y, u = (X * C + Y * S) / f.size, v = (Y * C - X * S) / f.size; if (v < 0.5 || Math.abs(u) > Math.min(1.5, 0.4 + v * 0.7) || rough.alpha[Math.min(rough.height - 1, Math.floor(((y + 0.5) / gh) * rough.height)) * rough.width + Math.min(rough.width - 1, Math.floor(((x + 0.5) / gw) * rough.width))]! < 170) continue; kind[i] = CLOTHES; all[i * KINDS] = 0.1; } }
      // Cloth beside and above a head that never reaches the body is a pillow, a curtain or a chair.
      for (const c of pieces(kind, gw, gh, (k) => k === CLOTHES)) {
        const x = (c.x0 + c.x1) / 2 / g, y = (c.y0 + c.y1) / 2 / g, f = best.filter((b) => b.points && b.size * g > 20).sort((a, b) => Math.hypot(a.x - x, a.y - y) / a.size - Math.hypot(b.x - x, b.y - y) / b.size)[0]; if (!f) continue;
        const C = Math.cos(f.turn), S = Math.sin(f.turn), place = (i: number) => { const X = (i % gw) / g - f.x, Y = ((i / gw) | 0) / g - f.y; return [(X * C + Y * S) / f.size, (Y * C - X * S) / f.size] as const; }; let low = 0, skin = 0;
        for (const i of c.at) { if (place(i)[1] > 0.55) low++; for (const j of [i - 2, i + 2, i - 2 * gw, i + 2 * gw]) if (kind[j] === BODY) skin++; }
        if (low < c.at.length * 0.1 && skin < 6) { const out = c.at.filter((i) => { const [u, v] = place(i); return Math.abs(u) > 0.62 || v < -1.05; }); for (const i of out.length > c.at.length * 0.15 ? c.at : out) { kind[i] = 0; all[i * KINDS] = 1; } }
      }
      // Skin of a face that no one found the features of: most of it is covered, or it is turned away.
      for (const c of pieces(kind, gw, gh, (k) => k === FACE)) { const f = { x: (c.x0 + c.x1 + 1) / 2 / g, y: (c.y0 + c.y1 + 1) / 2 / g, size: Math.max(c.x1 - c.x0, c.y1 - c.y0) / g }; if (c.at.length > n * 0.0008 && f.size > 0.35 * Math.max(0, ...best.map((b) => b.size)) && !best.some((b) => Math.hypot(b.x - f.x, b.y - f.y) < 0.6 * (b.size + f.size) / 1.6)) best.push({ ...f, turn: 0, score: 0, points: null }); }
      const people = pieces(kind, gw, gh, (k) => k > 0), most = Math.max(0, ...people.map((c) => c.at.length)), keep = new Uint8Array(n);
      for (const c of people) { let own = 0; for (const i of c.at) if (kind[i] === HAIR || kind[i] === BODY || kind[i] === FACE) own++; if (own > c.at.length * 0.03 && c.at.length > Math.max(n * 0.002, most * 0.06)) for (const i of c.at) keep[i] = 1; }
      for (const f of best) if (f.marked && flesh(f) < 0.25) for (let y = 0, i = 0; y < gh; y++) for (let x = 0; x < gw; x++, i++) if (Math.hypot((x / g - f.x) * 1.25, y / g - f.y) < f.size * 0.55) { keep[i] = 1; all[i * KINDS] = 0; all[i * KINDS + FACE] = 1; }
      let sum = 0; for (const v of keep) sum += v; if (sum < n * 0.004 || (!best.length && !kind.some((k, i) => keep[i] && (k === HAIR || k === BODY)))) return null;
      const alpha = new Uint8Array(n), skin = new Uint8Array(n), hair = new Uint8Array(n), worn = new Uint8Array(n); for (let i = 0; i < n; i++) if (keep[i]) { worn[i] = Math.round(255 * smoothstep(0.15, 0.5, all[i * KINDS + WORN]!)); alpha[i] = Math.round(255 * smoothstep(0.25, 0.75, 1 - all[i * KINDS]!)); skin[i] = kind[i] === FACE ? 255 : Math.round(255 * smoothstep(0.2, 0.6, all[i * KINDS + FACE]!)); hair[i] = Math.round(255 * smoothstep(0.3, 0.6, all[i * KINDS + HAIR]!)); }
      // A speck of hair far from any head is a fold or a fringe on a scarf.
      for (const c of pieces(hair, gw, gh, (v) => v > 100)) if (best.length && !best.some((f) => { const s = f.size * g, x = clamp(f.x * g, c.x0, c.x1), y = clamp(f.y * g, c.y0, c.y1); return c.at.length > 0.02 * s * s && Math.hypot(x - f.x * g, y - f.y * g) < s * 1.1; })) for (const i of c.at) hair[i] = 0;
      // Glasses, a hat, whatever is held to the face: painted nearly as finely.
      for (const f of best) for (let y = Math.max(0, Math.floor((f.y - f.size) * g)); y < Math.min(gh, (f.y + f.size * 0.8) * g); y++) for (let x = Math.max(0, Math.floor((f.x - f.size) * g)); x < Math.min(gw, (f.x + f.size) * g); x++) { const i = y * gw + x; if (keep[i] && kind[i] === WORN) skin[i] = Math.max(skin[i]!, 130); }
      const low = (f: Seen) => { let y = Math.min(gh - 1, Math.round((f.y + f.size * 0.6) * g)); for (; y > f.y * g - f.size * g * 0.3; y--) { let on = 0; for (let x = Math.max(0, Math.round((f.x - f.size * 0.4) * g)); x < Math.min(gw, (f.x + f.size * 0.4) * g); x++) if (kind[y * gw + x] === FACE) on++; if (on > f.size * g * 0.12) break; } return (y + 1) / gh; };
      return { alpha: { width: gw, height: gh, alpha }, skin: { width: gw, height: gh, alpha: skin }, hair: { width: gw, height: gh, alpha: hair }, worn: { width: gw, height: gh, alpha: worn }, faces: best.map((f) => ({ eyes: !!f.points && placeEyes(photo, f.points), x: f.x / w, y: f.y / h, size: f.size / h, turn: f.turn, low: low(f), points: f.points && f.points.map(([x, y]) => [x / w, y / h] as const) })) };
    },
  };
}
/** Round each eye, its corners from left to right, its middle above and below, and the first of its five iris places. */
const EYES = [
  { rim: [33, 246, 161, 160, 159, 158, 157, 173, 133, 155, 154, 153, 145, 144, 163, 7], left: 33, right: 133, up: 159, down: 145, iris: 468 },
  { rim: [362, 398, 384, 385, 386, 387, 388, 466, 263, 249, 390, 373, 374, 380, 381, 382], left: 362, right: 263, up: 386, down: 374, iris: 473 },
] as const;
/**
 * The network's iris places can lie well off the eye, so each iris is looked for in the photo: the dark disc between the lids.
 * Both get one size and the places in points are put right. False if either is unclear, or the two look different ways.
 */
export function placeEyes(p: Pixels, points: Pt[]): boolean {
  const light = (x: number, y: number) => { const o = (clamp(Math.round(y), 0, p.height - 1) * p.width + clamp(Math.round(x), 0, p.width - 1)) * 4; return (0.3 * p.data[o]! + 0.59 * p.data[o + 1]! + 0.11 * p.data[o + 2]!) / 255; };
  const eyes = EYES.map((e) => { const a = points[e.left]!, b = points[e.right]!, wide = Math.hypot(b[0] - a[0], b[1] - a[1]), up = points[e.up]!, down = points[e.down]!; return { e, wide, open: Math.hypot(up[0] - down[0], up[1] - down[1]) / Math.max(1e-6, wide), cx: (a[0] + b[0]) / 2, cy: (up[1] + down[1] + a[1] + b[1]) / 4, ux: (b[0] - a[0]) / wide, uy: (b[1] - a[1]) / wide }; });
  // Shut or laughing eyes are a line, and there is nothing to place.
  if (eyes.every((q) => q.open < 0.16)) return true;
  const [one, two] = eyes as [typeof eyes[0], typeof eyes[0]], alike = Math.min(one.wide, two.wide) / Math.max(one.wide, two.wide), mean = (one.wide + two.wide) / 2; if (mean < 7) return true;
  const found = eyes.map(({ e, wide, cx, cy, ux, uy }) => {
    const r = 0.21 * (alike > 0.75 ? mean : wide), cells: { x: number; y: number; L: number }[] = [], step = Math.max(0.5, wide / 40); fill(e.rim.map((i) => [(points[i]![0] - cx) / step + 64, (points[i]![1] - cy) / step + 64] as const), 128, 128, (i) => { const x = cx + (i % 128 - 63.5) * step, y = cy + (((i / 128) | 0) - 63.5) * step; if (x >= 0 && y >= 0 && x < p.width && y < p.height) cells.push({ x, y, L: light(x, y) }); });
    if (cells.length < 40) return null; const sorted = cells.map((c) => c.L).sort((a, b) => a - b), pale = sorted[Math.floor(sorted.length * 0.8)]!; let best = { u: 0, v: 0, gap: -1 };
    for (let u = -0.32; u <= 0.321; u += 0.02) for (let v = -0.14; v <= 0.141; v += 0.02) {
      const X = cx + (u * ux - v * uy) * wide, Y = cy + (u * uy + v * ux) * wide; let I = 0, i = 0, O = 0, o = 0; for (const c of cells) { const d = Math.hypot(c.x - X, c.y - Y); if (d < r) { I += Math.min(pale, c.L); i++; } else if (d > r * 1.12) { O += Math.min(pale, c.L); o++; } }
      if (i < cells.length * 0.18 || o < cells.length * 0.1) continue; const gap = O / o - I / i - 0.04 * Math.hypot(u, v); if (gap > best.gap) best = { u, v, gap };
    }
    return { ...best, r, X: cx + (best.u * ux - best.v * uy) * wide, Y: cy + (best.u * uy + best.v * ux) * wide, sure: best.gap > 0.1 };
  });
  const [l, r] = found; if (!l?.sure || !r?.sure || alike < 0.55 || Math.min(one.open, two.open) < 0.6 * Math.max(one.open, two.open) || Math.abs(l.u - r.u) > 0.16 || Math.abs(l.v - r.v) > 0.12) return false;
  found.forEach((q, i) => { const n = EYES[i]!.iris; points[n] = [q!.X, q!.Y]; [[1, 0], [0, -1], [-1, 0], [0, 1]].forEach(([a, b], j) => { points[n + 1 + j] = [q!.X + a! * q!.r, q!.Y + b! * q!.r]; }); });
  return true;
}
const bend = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
function pieces(kind: Uint8Array, w: number, h: number, on: (k: number) => boolean): { at: number[]; x0: number; x1: number; y0: number; y1: number }[] {
  const seen = new Uint8Array(kind.length), out: ReturnType<typeof pieces> = [], stack: number[] = [];
  for (let s = 0; s < kind.length; s++) {
    if (seen[s] || !on(kind[s]!)) continue; const c = { at: [] as number[], x0: w, x1: 0, y0: h, y1: 0 }; seen[s] = 1; stack.push(s);
    while (stack.length) { const i = stack.pop()!, x = i % w, y = (i / w) | 0; c.at.push(i); c.x0 = Math.min(c.x0, x); c.x1 = Math.max(c.x1, x); c.y0 = Math.min(c.y0, y); c.y1 = Math.max(c.y1, y); for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < kind.length && !seen[j] && on(kind[j]!)) { seen[j] = 1; stack.push(j); } }
    out.push(c);
  }
  return out;
}
