import { skeleton, skin, solve } from "./engine/index.js";
// The horse as joints, seen from the side and facing right. A pose is a set of angles in degrees; each part is painted once and laid along these joints.
const { sin, cos, PI } = Math, D = PI / 180, mix = (a, b, t) => a + (b - a) * t;
export const mixPose = (a, b, t) => t <= 0 ? a : t >= 1 ? b : Object.fromEntries(Object.keys(a).map((k) => [k, Array.isArray(a[k]) ? a[k].map((v, i) => mix(v, b[k][i], t)) : mix(a[k], b[k], t)]));
const round = (steps, p) => { p = ((p % 1) + 1) % 1; let i = steps.length - 1; while (steps[i][0] > p) i--; const a = steps[i], b = steps[i + 1] ?? [1, ...steps[0].slice(1)], q = (p - a[0]) / (b[0] - a[0]), e = q * q * (3 - 2 * q) * 0.5 + q * 0.5; return a.slice(1).map((v, j) => mix(v, b[j + 1], e)); };
// Angles from straight down, forward positive: forearm, cannon, pastern / thigh, gaskin, cannon, pastern.
const FORE = [[0, 36, 32, 50], [0.12, 2, 0, 38], [0.25, -36, -40, -12], [0.36, -28, -112, -150], [0.54, 30, -84, -122], [0.7, 70, -28, -60], [0.86, 64, 46, 30]];
const HIND = [[0, 66, 2, 34, 52], [0.12, 40, -34, 4, 36], [0.27, 6, -54, -44, -24], [0.4, 4, -74, -84, -114], [0.57, 42, -66, -44, -96], [0.77, 78, -42, -4, -26], [0.9, 80, -10, 34, 26]];
const WALKF = [[0, 24, 20, 40], [0.3, 2, 0, 32], [0.6, -20, -26, 4], [0.72, -8, -62, -80], [0.86, 26, -22, -40]], WALKH = [[0, 48, -20, 18, 40], [0.3, 28, -38, -2, 28], [0.6, 6, -48, -28, 0], [0.73, 24, -58, -38, -60], [0.88, 50, -42, -6, -4]];
export const LAND = { hf: 0, hn: 0.12, ff: 0.36, fn: 0.48 };
export const gallop = (p) => ({ pitch: -5.5 * cos((p - 0.08) * 2 * PI), neck: 50 + 8 * cos((p - 0.05) * 2 * PI), head: 34 + 7 * cos((p - 0.12) * 2 * PI), ear: 24, tail: 1, wave: p, hf: round(HIND, p - LAND.hf), hn: round(HIND, p - LAND.hn), ff: round(FORE, p - LAND.ff), fn: round(FORE, p - LAND.fn) });
export const stand = { pitch: 0, neck: 44, head: 62, ear: 0, tail: 0, wave: 0, hf: [34, -34, 4, 26], hn: [24, -40, -4, 26], ff: [6, 3, 30], fn: [-3, -2, 28] };
export const airborne = { pitch: -3, neck: 58, head: 40, ear: 20, tail: 1, wave: 0, hf: [4, -66, -62, -92], hn: [-4, -78, -78, -110], ff: [74, 10, -10], fn: [62, -34, -64] };
export const walk = (p) => ({ ...stand, pitch: sin(p * 4 * PI) * 0.8, neck: 50 + sin(p * 4 * PI) * 3, head: 60, wave: p, tail: 0.15, hn: round(WALKH, p), fn: round(WALKF, p - 0.25), hf: round(WALKH, p - 0.5), ff: round(WALKF, p - 0.75) });
/** The pose the body is painted in. */
export const REST = { ...stand, neck: 54, head: 46 };
/** bx, by: how long and deep the body is; fore, hind: the bones of a leg; thick: how thick it is. */
export const BUILD = { mare: { bx: 1, by: 1, fore: [84, 64, 25], hind: [80, 90, 74, 26], neck: 150, thick: 1, head: 1 }, foal: { bx: 0.6, by: 0.62, fore: [96, 78, 25], hind: [66, 96, 84, 24], neck: 86, thick: 0.66, head: 0.9 } };
/** Where every joint is, from the middle of the body. */
export function joints(who, p) {
  const k = BUILD[who], a = p.pitch * D, B = (x, y) => [x * k.bx * cos(a) - y * k.by * sin(a), x * k.bx * sin(a) + y * k.by * cos(a)];
  const chain = (top, from, turns, bones) => { const out = [top, from]; turns.forEach((v, i) => { const [x, y] = out.at(-1); out.push([x + sin(v * D) * bones[i], y + cos(v * D) * bones[i]]); }); return out; };
  const fore = (turns, dx) => chain(B(104 + dx, 6), B(100 + dx, 34), turns, k.fore), hind = (turns, dx) => chain(B(-112 + dx, -22), B(-104 + dx, -14), turns, k.hind);
  const legs = { hf: hind(p.hf, 10), hn: hind(p.hn, 0), ff: fore(p.ff, 8), fn: fore(p.fn, 0) }, root = B(98, -34), up = (p.neck + p.pitch * 0.5) * D, poll = [root[0] + sin(up) * k.neck, root[1] - cos(up) * k.neck];
  const hd = (x, y) => [poll[0] + (x * cos(p.head * D) - y * sin(p.head * D)) * k.head, poll[1] + (x * sin(p.head * D) + y * cos(p.head * D)) * k.head];
  const w = who === "foal" ? 0.6 : 1, n = [cos(p.neck * D), sin(p.neck * D)], crest = (q) => [mix(root[0] - 60 * w, poll[0] - 14 * w, q) - n[0] * mix(20, 26, q) * w, mix(root[1] - 24 * w, poll[1] - 6, q) - n[1] * mix(20, 26, q) * w];
  return { k, B, legs, root, poll, hd, crest, n, w, low: Math.max(...Object.values(legs).map((l) => l.at(-1)[1])) + (who === "foal" ? 9 : 12) };
}
export const depth = (who, p) => joints(who, p).low;
/** Bends the painted body to a pose: the neck turns on the shoulders, the head on the neck. */
const RIGS = Object.fromEntries(Object.keys(BUILD).map((who) => { const j = joints(who, REST); return [who, skeleton({ chest: { at: [0, 0], tip: j.B(110, -10) }, rump: { at: [0, 0], parent: "chest", tip: j.B(-150, -20) }, neck: { at: j.root, parent: "chest", tip: j.poll }, head: { at: j.poll, parent: "neck", tip: j.hd(112, 4) } })]; }));
export function bodyBend(who, p) { const neck = p.neck + p.pitch * 0.5 - REST.neck, move = skin(RIGS[who], solve(RIGS[who], { chest: p.pitch * D, neck: (neck - p.pitch) * D, head: (p.head - REST.head - neck) * D }), { bones: ["chest", "rump", "neck", "head"] }), [ax, ay] = BODY; return ([x, y]) => { const q = move([x - ax, y - ay]); return [q[0] + ax, q[1] + ay]; }; }
export const BODY = [230, 260];
/** A strand of the tail, from its root to its tip. */
export const strand = (who, p, i) => { const { B } = joints(who, p), o = B(-150, -52), long = who === "foal" ? 62 : 210; return Array.from({ length: 7 }, (_, j) => { const q = j / 6, a = mix(-1.42, -0.1 + i * 0.1, p.tail) + q * mix(0.1, 0.16, p.tail), l = long * q * (1 - i * 0.07), wave = sin((p.wave * 2 - q * 1.1 + i * 0.13) * PI) * (10 + 26 * q) * (0.35 + p.tail * 0.65); return [o[0] - cos(a) * l - (1 - p.tail) * sin(q * 3) * 16, o[1] - sin(a) * l + wave * q]; }); };
/** A lock of the mane: where it grows, half way, and its tip. */
export const lock = (who, p, i) => { const foal = who === "foal", q = 0.06 + i * (foal ? 0.115 : 0.07), o = joints(who, p).crest(q), l = (foal ? 24 : 92) * (0.8 + 0.28 * sin(i * 2.4)), a = (foal ? -0.9 : mix(1.9, 0.12, p.tail)) + sin((p.wave * 2 + i * 0.16) * PI) * 0.22; return [o, [o[0] - cos(a) * l * 0.5, o[1] + sin(a) * l * 0.35 + 3], [o[0] - cos(a) * l, o[1] + sin(a) * l + sin((p.wave * 2 + i * 0.3) * PI) * 12 * p.tail]]; };
/** The stars that make a foal, and which of them are joined. The heart is the gap. */
export function starFoal(p) {
  const { B, hd, crest, legs: L } = joints("foal", p), pts = { nose: hd(118, 4), brow: hd(56, -26), ear: hd(-2, -60), crest: crest(0.45), withers: B(66, -90), back: B(-20, -74), croup: B(-108, -86), rump: B(-158, -26), tail: strand("foal", p, 1)[5], hock: L.hn[3], hoof1: L.hn[5], hock2: L.hf[3], hoof2: L.hf[5], flank: B(-60, 48), girth: B(60, 74), knee: L.fn[2], hoof3: L.fn[4], knee2: L.ff[2], hoof4: L.ff[4], chest: B(156, 6), jaw: hd(26, 42) };
  const lines = ["nose brow ear crest withers back croup rump hock hoof1", "rump tail", "flank hock2 hoof2", "flank girth knee hoof3", "chest knee2 hoof4", "chest jaw nose", "heart withers", "heart flank", "heart chest"].flatMap((l) => { const w = l.split(" "); return w.slice(1).map((v, i) => [w[i], v]); });
  return { pts, heart: B(50, -4), lines };
}
