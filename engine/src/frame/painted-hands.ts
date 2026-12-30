// Hands drawn from their tracked points: a few warm shapes, five fingers, one loose line.
import { mix, tint, toLab } from "../colour.ts";
import { curve, ellipse, limb, union } from "../shapes.ts";
import { handSize } from "./geometry.ts";
import type { DrawnHand, Hand, Pt } from "./geometry.ts";
import type { Picture } from "./matte.ts";
import type { Hex, Shape, Surface } from "../types.ts";

export interface Skin { body: Hex[]; shade: Hex; light: Hex; line: Hex; sleeve: Hex[]; cuff: Hex; sleeveLine: Hex }

const hex = (r: number, g: number, b: number): Hex => ("#" + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("")) as Hex;
const middle = (l: number[]) => l.sort((a, b) => a - b)[l.length >> 1] ?? 128;
function sampleAt(p: Picture, spots: readonly Pt[], r: number): Hex {
  const c: number[][] = [[], [], []];
  for (const [x, y] of spots) for (let v = -r; v <= r; v += 2) for (let u = -r; u <= r; u += 2) { const X = Math.round(x + u), Y = Math.round(y + v); if (X < 0 || Y < 0 || X >= p.width || Y >= p.height) continue; const i = (Y * p.width + X) * 4; for (let k = 0; k < 3; k++) c[k]!.push(p.data[i + k]!); }
  return hex(middle(c[0]!), middle(c[1]!), middle(c[2]!));
}
/** The way the arm leaves the hand, as a unit vector. */
const outwards = (h: Hand): Pt => { const [wx, wy] = h.pts[0]!, a = h.pts[9]!, b = h.pts[13]!, x = wx - (a[0] + b[0]) / 2, y = wy - (a[1] + b[1]) / 2, l = Math.hypot(x, y) || 1; return [x / l, y / l]; };

/** Paints mixed from the person's own skin and sleeve, warmed. */
export function mixSkin(views: readonly { picture: Picture; hand: Hand }[]): Skin {
  const skins: Hex[] = [], sleeves: Hex[] = [];
  for (const { picture, hand: h } of views) { const s = handSize(h), o = outwards(h), at = (i: number, j: number): Pt => [(h.pts[i]![0] + h.pts[j]![0]) / 2, (h.pts[i]![1] + h.pts[j]![1]) / 2]; skins.push(sampleAt(picture, [at(0, 5), at(0, 9), at(5, 6), at(9, 13)], Math.max(2, Math.round(s * 0.05)))); sleeves.push(sampleAt(picture, [1.05, 1.3, 1.6].map((d): Pt => [h.pts[0]![0] + o[0] * s * d, h.pts[0]![1] + o[1] * s * d]), Math.max(2, Math.round(s * 0.1)))); }
  const pick = (l: Hex[]) => [...l].sort((a, b) => toLab(a)[0] - toLab(b)[0])[l.length >> 1]!, skin = tint(warm(pick(skins)), { l: 0.05 }) as Hex, cloth = pick(sleeves), [l] = toLab(skin), deep = l < 0.5, bare = Math.abs(toLab(cloth)[0] - toLab(pick(skins))[0]) + 2 * Math.hypot(toLab(cloth)[1] - toLab(pick(skins))[1], toLab(cloth)[2] - toLab(pick(skins))[2]) < 0.09;
  const sleeve = bare ? skin : (tint(cloth, { l: toLab(cloth)[0] < 0.45 ? 0.08 : 0, c: 1.35 }) as Hex);
  return { body: [skin, tint(skin, { l: 0.045 }), mix(skin, "#e8765a", 0.22)], shade: mix(skin, deep ? "#3a2348" : "#b4553f", 0.5), light: mix(skin, "#fff1dc", deep ? 0.42 : 0.62), line: darker(skin), sleeve: [sleeve, tint(sleeve, { l: 0.06 }), tint(sleeve, { l: -0.05 })], cuff: bare ? skin : tint(sleeve, { l: 0.13 }), sleeveLine: bare ? darker(skin) : darker(sleeve) };
}
/** The line round a thing is a deeper mix of its own paint. Cloth too dark to take one gets a lighter mix. */
const darker = (c: Hex): Hex => { const [l] = toLab(c); return tint(c, { l: l < 0.3 ? 0.24 : Math.min(0.46, l * 0.62) - l, c: 1.1 }); };
function warm(c: Hex): Hex {
  const n = parseInt(c.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255, l = 0.3 * r + 0.59 * g + 0.11 * b;
  // Keep how light or dark the skin is; make sure it is a warm colour whatever the lamp was.
  const up = l < 70 ? 70 / Math.max(l, 1) : l > 205 ? 205 / l : 1, L = l * Math.min(up, 1.7), k = L / 150;
  return mix(hex(r * L / l, g * L / l, b * L / l), hex(L + 62 * k, L - 12 * k, L - 52 * k), 0.55);
}

export interface HandShapes { back: Shape; curled: Shape[]; /** Middle knuckle, last knuckle and tip of each folded finger. */ folds: [Pt, Pt, Pt][]; arm: Shape; cuff: Shape; palm: boolean }

const thick = [0.235, 0.215, 0.2, 0.165];
/** palm: the inside of the hand faces us, so its curled fingers lie on top. */
export function handShapes(h: DrawnHand, reach: number): HandShapes {
  const s = handSize(h), p = h.pts, o = outwards(h), w = p[0]!, go = (from: Pt, d: number, side = 0): Pt => [from[0] + o[0] * s * d - o[1] * s * side, from[1] + o[1] * s * d + o[0] * s * side];
  const past = (a: Pt, b: Pt, d: number): Pt => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [b[0] + ((b[0] - a[0]) / l) * s * d, b[1] + ((b[1] - a[1]) / l) * s * d]; };
  const finger = (i: number, k: number, from = 0): Shape => limb([p[i + from]!, ...[1, 2, 3].filter((q) => q > from).map((q) => p[i + q]!), past(p[i + 2]!, p[i + 3]!, 0.03)].map(([x, y]) => [x, y] as const), thick.slice(from).concat(0.12).map((t) => t * s * k), { cap: 1 });
  const thumb = limb([p[0]!, p[1]!, p[2]!, p[3]!, past(p[3]!, p[4]!, 0.03)].map(([x, y]) => [x, y] as const), [0.3, 0.34, 0.27, 0.235, 0.17].map((t) => t * s), { cap: 1 });
  const heel = go(w, 0.12), knuckle = (i: number): Pt => { const q = p[i]!; return [q[0] - o[0] * s * 0.03, q[1] - o[1] * s * 0.03]; };
  const plates = ([[5, 0.3], [9, 0.32], [13, 0.32], [17, 0.28]] as const).map(([i, t]) => limb([heel, [(heel[0] + p[i]![0]) / 2, (heel[1] + p[i]![1]) / 2], knuckle(i)], [0.42 * s, (0.38 + t * 0.2) * s, t * s], { cap: 1 }));
  const web = limb([p[2]!, [(p[2]![0] * 0.5 + p[5]![0] * 0.5) - 0, (p[2]![1] * 0.5 + p[5]![1] * 0.5)], p[5]!], [0.24 * s, 0.2 * s, 0.24 * s], { cap: 1 });
  // Seen from the front a folded finger is short and thick: keep its two ends far enough apart to show the bend.
  const folds = [9, 13, 17].map((i): [Pt, Pt, Pt] => { const a = p[i + 1]!, t = p[i + 3]!, l = Math.hypot(t[0] - a[0], t[1] - a[1]) || 1, long = Math.max(l, s * 0.36), c: Pt = [a[0] + ((t[0] - a[0]) / l) * long, a[1] + ((t[1] - a[1]) / l) * long], b = p[i + 2]!, up = [p[5]![0] - p[17]![0], p[5]![1] - p[17]![1]], q = Math.hypot(up[0]!, up[1]!) || 1; return [a, [b[0] * 0.5 + (a[0] + c[0]) * 0.25 + (up[0]! / q) * s * 0.03, b[1] * 0.5 + (a[1] + c[1]) * 0.25 + (up[1]! / q) * s * 0.03], c]; });
  const far = reach / s, back = union([...plates, web, thumb, finger(5, 1), ...([9, 13, 17] as const).map((i, n) => limb([knuckle(i), p[i + 1]!], [0.27 * s, [0.21, 0.2, 0.18][n]! * s], { cap: 1 }))], { smooth: s * 0.1 });
  return { back, curled: folds.map(([a, b, c], n) => limb([a, b, c], [0.285, 0.25, 0.185].map((t) => t * s * [1, 0.95, 0.84][n]!), { cap: 1 })), folds, arm: limb([go(w, 0.1), go(w, 0.62), go(w, 0.62 + far)], [0.5 * s, 0.7 * s, 0.95 * s], { cap: 0 }), cuff: limb([go(w, 0.42), go(w, 0.62)], [0.76 * s, 0.8 * s], { cap: 0 }), palm: h.front };
}

/** k: painting px to a picture px. Coordinates of the surface are the painting's. */
export function paintHand(s: Surface, h: DrawnHand, skin: Skin, k: number, reach: number, seed: string): void {
  const big: DrawnHand = { ...h, pts: h.pts.map(([x, y]): Pt => [x * k, y * k]) }, u = handSize(big), q = handShapes(big, reach * k), w = u * 0.024, thin = w * 0.68, o = outwards(big), turn = Math.atan2(o[1], o[0]);
  const line = (shape: Shape | Shape[], color: Hex, name: string, width = thin) => s.contour(shape, { color, width, slip: w * 0.35, wobble: w * 0.35, breaks: 0.14, overshoot: w * 3, tooth: 0.36, pressure: 0.95, vary: 1, seed: seed + name });
  const coat = (shape: Shape | Shape[], color: Hex[], name: string) => s.wash(shape, { color, variation: 0.8, mottle: 0.6, patches: 0.5, pooling: 0.35, rough: 0.3, wobble: w * 0.3, angle: turn, family: 0.12, seed: seed + name });
  coat(q.arm, skin.sleeve, "arm"); s.hatch(q.arm, { color: tint(skin.sleeve[1]!, { l: 0.1 }), within: q.arm, width: u * 0.06, spacing: u * 0.16, angle: turn + 0.2, tooth: 0.95, pressure: 0.42, jitter: 1, fade: 0.9, smudge: 0.3, seed: seed + "nap" }); line(q.arm, skin.sleeveLine, "arml");
  const p = big.pts, mid = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], pen = (pts: readonly Pt[], name: string, width: number, extra = {}) => s.stroke(curve(pts), { color: skin.line, width, tooth: 0.42, pressure: 0.9, taper: 0.85, wobble: w * 0.3, seed: seed + name, ...extra });
  /** One folded finger: it comes over the edge of the hand at its middle knuckle and lies back across the palm. The line is left open where it joins. */
  const folded = (n: number) => {
    const r = u * [0.125, 0.119, 0.105][n]!, [k, j, t] = q.folds[n]!, f = q.curled[n]!, l = Math.hypot(t[0] - k[0], t[1] - k[1]) || 1, d: Pt = [(t[0] - k[0]) / l, (t[1] - k[1]) / l];
    // Which side of the finger looks towards the wrist's lower edge: the side away from the first finger.
    const side = Math.sign(-d[1] * (p[17]![0] - p[5]![0]) + d[0] * (p[17]![1] - p[5]![1])) || 1, e: Pt = [-d[1] * side, d[0] * side], at = (o: Pt, x: number, y: number): Pt => [o[0] + d[0] * x * r + e[0] * y * r, o[1] + d[1] * x * r + e[1] * y * r];
    s.wash(limb([at(k, 0.4, 0.75), at(j, 0, 0.8), at(t, -0.1, 0.7)], [r * 1.7, r * 1.8, r * 1.3], { cap: 1 }), { color: skin.shade, within: q.back, opacity: 0.55, soft: r * 0.35, patches: 0.2, seed: seed + "under" + n });
    coat(f, n % 2 ? skin.body : [skin.body[1]!, skin.body[0]!], "f" + n);
    s.wash(ellipse(...at(k, 0.1, 0.1), r * 0.95, r * 0.8, turn), { color: mix(skin.body[0]!, skin.shade, 0.55), within: f, soft: r * 0.5, opacity: 0.55, patches: 0, seed: seed + "bend" + n });
    s.hatch(limb([at(k, 1, -0.35), at(j, 0, -0.35), at(t, -0.4, -0.2)], [r * 0.7, r * 0.6, r * 0.4]), { color: skin.light, within: f, width: r * 0.24, spacing: r * 0.34, angle: Math.atan2(d[1], d[0]), tooth: 0.92, pressure: 0.6, jitter: 1, fade: 0.8, smudge: 0.2, seed: seed + "fl" + n });
    // Round the finger's own edge, lifted where it meets the palm on its upper side and once more under the knuckle.
    const ring = f.pts, near = (o: Pt) => { let best = 0, d = Infinity; ring.forEach(([x, y], i) => { const e = Math.hypot(x - o[0], y - o[1]); if (e < d) { d = e; best = i; } }); return best; }, N = ring.length, part = (a: number, b: number, forward: boolean) => { const out: Pt[] = [], step = Math.max(1, Math.round(N / 40)); for (let i = 0, m = forward ? (b - a + N) % N : (a - b + N) % N; i <= m; i += step) { const [x, y] = ring[(a + (forward ? i : -i) + 2 * N) % N]!; out.push([x, y]); } return out; };
    const top = near(at(j, 0.3, -1)), tip = near(at(t, 1, 0)), under = near(at(k, 1, 1)), knee = near(at(k, -1, 0)), way = (tip - top + N) % N < (knee - top + N) % N;
    pen(part(near(at(t, -0.5, -1)), near(at(j, -0.5, 1)), way), "low" + n, thin * 0.95); pen(part(near(at(k, 0.9, -1)), under, !way), "kn" + n, thin * 1.1);
  };
  const fingers = () => { for (const n of [2, 1, 0]) folded(n); };
  coat(q.back, skin.body, "back");
  const heel = mid(p[0]!, p[17]!, 0.55);
  s.wash(ellipse(heel[0], heel[1], u * 0.42, u * 0.24, turn + 0.4), { color: skin.shade, within: q.back, opacity: 0.4, soft: u * 0.06, patches: 0, seed: seed + "sh" });
  s.hatch(limb([mid(p[5]!, p[0]!, 0.75), mid(p[5]!, p[0]!, 0.3), p[6]!, p[7]!], [u * 0.12, u * 0.2, u * 0.1, u * 0.07]), { color: skin.light, within: q.back, width: u * 0.035, spacing: u * 0.045, angle: turn, tooth: 0.92, pressure: 0.55, jitter: 1, fade: 0.8, smudge: 0.25, seed: seed + "li" });
  line(q.back, skin.line, "l");
  if (q.palm) fingers(); else {
    // The backs of the folded fingers: a line between each two, from the fold up towards the knuckles.
    for (const [n, i] of ([9, 13] as const).entries()) { const fold = mid(p[i + 1]!, p[i + 5]!, 0.5), root = mid(p[i]!, p[i + 4]!, 0.5), out: Pt = [fold[0] - o[0] * u * 0.32, fold[1] - o[1] * u * 0.32]; pen([out, mid(out, root, 0.4), mid(out, root, 0.8)], "gap" + n, thin * 0.85, { within: q.back }); }
  }
  s.dabs([mid(p[3]!, p[4]!, 0.95), mid(p[7]!, p[8]!, 0.95)], { color: skin.light, size: u * 0.06, tooth: 0.4, opacity: 0.8, seed: seed + "nail" });
  coat(q.cuff, [skin.cuff, tint(skin.cuff, { l: -0.04 })], "cuff"); line(q.cuff, skin.sleeveLine, "cl");
}
