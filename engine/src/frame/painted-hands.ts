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
  return { body: [skin, tint(skin, { l: 0.045 }), mix(skin, "#e8765a", 0.22)], shade: mix(skin, deep ? "#3a2348" : "#b4553f", 0.5), light: mix(skin, "#fff1dc", deep ? 0.42 : 0.62), line: deep ? "#9db4ee" : "#1f3c8c", sleeve: [sleeve, tint(sleeve, { l: 0.06 }), tint(sleeve, { l: -0.05 })], cuff: bare ? skin : tint(sleeve, { l: 0.13 }), sleeveLine: toLab(sleeve)[0] < 0.42 ? "#9db4ee" : "#1f3c8c" };
}
function warm(c: Hex): Hex {
  const n = parseInt(c.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255, l = 0.3 * r + 0.59 * g + 0.11 * b;
  // Keep how light or dark the skin is; make sure it is a warm colour whatever the lamp was.
  const up = l < 70 ? 70 / Math.max(l, 1) : l > 205 ? 205 / l : 1, L = l * Math.min(up, 1.7), k = L / 150;
  return mix(hex(r * L / l, g * L / l, b * L / l), hex(L + 62 * k, L - 12 * k, L - 52 * k), 0.55);
}

export interface HandShapes { back: Shape; curled: Shape[]; arm: Shape; cuff: Shape; palm: boolean }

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
  const far = reach / s, back = union([...plates, web, thumb, finger(5, 1), ...([9, 13, 17] as const).map((i, n) => limb([knuckle(i), p[i + 1]!], [0.27 * s, [0.21, 0.2, 0.18][n]! * s], { cap: 1 }))], { smooth: s * 0.1 });
  return { back, curled: [9, 13, 17].map((i, n) => union([finger(i, [1.02, 0.98, 0.88][n]!, 1)], { smooth: s * 0.05 })), arm: limb([go(w, 0.1), go(w, 0.62), go(w, 0.62 + far)], [0.5 * s, 0.7 * s, 0.95 * s], { cap: 0 }), cuff: limb([go(w, 0.42), go(w, 0.62)], [0.76 * s, 0.8 * s], { cap: 0 }), palm: h.front };
}

/** k: painting px to a picture px. Coordinates of the surface are the painting's. */
export function paintHand(s: Surface, h: DrawnHand, skin: Skin, k: number, reach: number, seed: string): void {
  const big: DrawnHand = { ...h, pts: h.pts.map(([x, y]): Pt => [x * k, y * k]) }, u = handSize(big), q = handShapes(big, reach * k), w = u * 0.024, o = outwards(big), turn = Math.atan2(o[1], o[0]);
  const line = (shape: Shape | Shape[], color: Hex, name: string, width = w) => s.contour(shape, { color, width, slip: w * 0.35, wobble: w * 0.35, breaks: 0.06, overshoot: w * 3, tooth: 0.36, pressure: 0.95, vary: 1, seed: seed + name });
  const coat = (shape: Shape | Shape[], color: Hex[], name: string) => s.wash(shape, { color, variation: 0.8, mottle: 0.6, patches: 0.5, pooling: 0.35, rough: 0.3, wobble: w * 0.3, angle: turn, family: 0.12, seed: seed + name });
  coat(q.arm, skin.sleeve, "arm"); s.hatch(q.arm, { color: tint(skin.sleeve[1]!, { l: 0.1 }), within: q.arm, width: u * 0.06, spacing: u * 0.16, angle: turn + 0.2, tooth: 0.95, pressure: 0.42, jitter: 1, fade: 0.9, smudge: 0.3, seed: seed + "nap" }); line(q.arm, skin.sleeveLine, "arml");
  const fingers = () => { for (const [i, f] of [...q.curled.entries()].reverse()) { coat(f, i % 2 ? skin.body : [skin.body[1]!, skin.body[0]!], "f" + i); line(f, skin.line, "fl" + i, w * 0.62); } };
  if (!q.palm) fingers();
  coat(q.back, skin.body, "back");
  const p = big.pts, mid = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], heel = mid(p[0]!, p[17]!, 0.55);
  s.wash(ellipse(heel[0], heel[1], u * 0.42, u * 0.24, turn + 0.4), { color: skin.shade, within: q.back, opacity: 0.4, soft: u * 0.06, patches: 0, seed: seed + "sh" });
  s.hatch(limb([mid(p[5]!, p[0]!, 0.75), mid(p[5]!, p[0]!, 0.3), p[6]!, p[7]!], [u * 0.12, u * 0.2, u * 0.1, u * 0.07]), { color: skin.light, within: q.back, width: u * 0.035, spacing: u * 0.045, angle: turn, tooth: 0.92, pressure: 0.55, jitter: 1, fade: 0.8, smudge: 0.25, seed: seed + "li" });
  line(q.back, skin.line, "l");
  if (q.palm) fingers(); else s.stroke([9, 13].map((i) => { const a = mid(p[i]!, p[i + 4]!, 0.5), b = mid(a, p[0]!, 0.22); return curve([a, mid(a, b, 0.5), b]); }), { color: skin.line, width: w * 0.7, tooth: 0.5, taper: 0.9, seed: seed + "kn" });
  s.dabs([mid(p[3]!, p[4]!, 0.95), mid(p[7]!, p[8]!, 0.95)], { color: skin.light, size: u * 0.06, tooth: 0.4, opacity: 0.8, seed: seed + "nail" });
  coat(q.cuff, [skin.cuff, tint(skin.cuff, { l: -0.04 })], "cuff"); line(q.cuff, skin.sleeveLine, "cl");
}
