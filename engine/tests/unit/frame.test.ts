import assert from "node:assert/strict";
import { test } from "node:test";
import { apply, cameraMove, chain, spread, thumb, undo } from "../../src/frame/camera.ts";
import { toLab } from "../../src/colour.ts";
import { bloomTimes, findOpening, followEach, followHands, handSize, handsToDraw } from "../../src/frame/geometry.ts";
import { cutHands, shapeHands } from "../../src/frame/matte.ts";
import { mixSkin } from "../../src/frame/painted-hands.ts";
import { skyline } from "../../src/frame/scene.ts";
import { quiet } from "../../src/frame/surroundings.ts";
import type { Hand, Pt } from "../../src/frame/geometry.ts";
import type { Picture } from "../../src/frame/matte.ts";

const W = 320, H = 240;
/** Half a frame: index from its knuckle along +x, thumb up, other fingers curled. flip makes the other half. */
function half(cx: number, cy: number, flip: 1 | -1, s = 90): Hand {
  const p = (x: number, y: number): Pt => [cx + flip * x * s, cy + flip * y * s];
  const pts: Pt[] = [p(-0.95, 0.15), p(-0.6, -0.1), p(-0.25, -0.2), p(-0.2, -0.45), p(-0.2, -0.75), p(0, 0), p(0.4, 0), p(0.7, 0), p(1, 0)];
  for (let f = 1; f < 4; f++) pts.push(p(-0.05, 0.2 * f), p(0.2, 0.2 * f), p(0.15, 0.2 * f + 0.08), p(0, 0.2 * f + 0.08));
  return { score: 0.9, pts };
}
const frame = (gapY = 0.62, dx = 0): Hand[] => [half(110 + dx, 150, 1), half(110 + 0.82 * 90 + dx, 150 - gapY * 90, -1)];
/** Skin-coloured fingers over a two-colour scene. */
function picture(hands: readonly Hand[], shift = 0): Picture {
  const data = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const up = y < 110 + 10 * Math.sin((x - shift) / 25), k = (Math.sin((x - shift) * 0.21 + Math.sin(y * 0.05) * 3) + Math.sin(y * 0.17 + (x - shift) * 0.09)) * 11; let c = up ? [120 + k, 160 + k, 210 + k] : [60 + k, 90 + k, 60 + k];
    for (const h of hands) { const s = handSize(h); for (const [a, b, r] of [[5, 8, 0.1], [2, 4, 0.11], [2, 5, 0.14], [0, 5, 0.2], [0, 9, 0.22]] as const) { const p = h.pts[a]!, q = h.pts[b]!, ux = q[0] - p[0], uy = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * ux + (y - p[1]) * uy) / (ux * ux + uy * uy))); if (Math.hypot(x - p[0] - t * ux, y - p[1] - t * uy) < r * s) c = [196, 140, 108]; } }
    data.set([c[0]!, c[1]!, c[2]!, 255], (y * W + x) * 4);
  }
  return { width: W, height: H, data };
}

test("two L shapes make a frame; flat, single or distant hands do not", () => {
  const [a, b] = frame() as [Hand, Hand];
  assert.ok(findOpening([a, b])!.sure > 0.9);
  assert.equal(findOpening(null), null);
  assert.equal(findOpening([a, half(110 + 3 * 90, 60, -1)])!.sure, 0);
  const shut: Hand = { ...a, pts: a.pts.map((p, i) => (i === 8 || i === 7 ? a.pts[5]! : p)) };
  assert.equal(findOpening([shut, b])!.sure, 0);
});

test("the cut-out keeps paint off the fingers and fills the opening", () => {
  const hands = frame() as [Hand, Hand], pic = picture(hands), m = cutHands(pic, hands, findOpening(hands)!), r = m.region;
  let onSkin = 0, skin = 0, onScene = 0, scene = 0;
  for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) { const i = y * r.w + x; if (m.inside[i]! < 0.9) continue; const red = pic.data[((y + r.y) * W + x + r.x) * 4]! === 196, paint = m.inside[i]! * (1 - m.hand[i]!); if (red) { skin++; onSkin += paint; } else { scene++; onScene += paint; } }
  assert.ok(onSkin / skin < 0.04, "paint on skin " + onSkin / skin); assert.ok(onScene / scene > 0.96, "scene painted " + onScene / scene);
});

test("a squeezed frame has no room in it, however big its corners", () => {
  const room = (gap: number) => { const h = frame(gap) as [Hand, Hand]; return cutHands(picture(h), h, findOpening(h)!).clear; };
  assert.ok(room(0.62) > 0.12, String(room(0.62))); assert.ok(room(0.22) < 0.1, String(room(0.22)));
});

test("painted hands open and close the frame by their own shapes, whatever is seen through it", () => {
  const room = (gap: number) => { const h = frame(gap) as [Hand, Hand]; return shapeHands(h, findOpening(h)!, W, H).clear; };
  assert.ok(room(0.62) > 0.135, String(room(0.62))); assert.ok(room(0.22) < 0.1, String(room(0.22)));
});

test("trembling points are steadied without lag, short losses are filled, and one misreading is ignored", () => {
  const rng = (i: number) => Math.sin(i * 127.1) * 1.4, clean = Array.from({ length: 60 }, (_, i) => frame(0.62, i * 1.5)), rough = clean.map((f, i) => f.map((h, k) => ({ ...h, pts: h.pts.map(([x, y], q): Pt => [x + rng(i * 43 + q + k * 7), y + rng(i * 59 + q * 3 + k)]) })));
  rough[20] = [rough[20]![0]!]; rough[21] = []; rough[22] = [rough[22]![1]!];
  rough[40] = [rough[40]![0]!, { score: 0.9, pts: rough[40]![1]!.pts.map((p, i) => (i > 5 && i < 9 ? rough[40]![1]!.pts[5]! : p)) }];
  const pairs = followHands([rough], 30); assert.ok(pairs.every(Boolean));
  const off = pairs.map((p, i) => p![0].pts[8]![0] - clean[i]![0]!.pts[8]![0]), mean = off.reduce((a, b) => a + b) / off.length;
  assert.ok(Math.abs(mean) < 0.4, "lag " + mean); assert.ok(off.slice(5, 55).every((d) => Math.abs(d) < 1.6));
  assert.ok(pairs[40]![1].pts[8]![0] < pairs[40]![1].pts[5]![0] - 60);
});

test("the painting blooms in, forgives a blink, and is gone when the frame breaks", () => {
  const sure = [...Array(10).fill(0), ...Array(60).fill(1), ...Array(10).fill(0)], clear = Array(80).fill(0.2); sure[30] = 0;
  const b = bloomTimes(sure, clear, 30);
  assert.equal(b[9]!.grow, 0); assert.ok(b[12]!.grow > 0 && b[12]!.grow < 0.5); assert.equal(b[40]!.grow, 1); assert.equal(b[30]!.visit, 1);
  assert.ok(b[69]!.grow < 0.3); assert.equal(b[70]!.grow, 0);
  assert.ok(bloomTimes(sure, clear.map((c, i) => (i > 45 ? 0.03 : c)), 30).slice(46).every((x) => x.grow === 0));
});

test("a frame held only briefly still opens fully before it shuts", () => {
  for (const long of [12, 20, 34]) { const b = bloomTimes([...Array(5).fill(0), ...Array(long).fill(1), ...Array(5).fill(0)], Array(long + 10).fill(0.2), 30); assert.ok(b.filter((x) => x.grow === 1).length >= 0.2 * long, String(long)); assert.ok(b[5]!.grow < 0.5 && b[4 + long]!.grow < 0.5); }
});

test("the camera's move is found behind moving hands, and moves can be undone", () => {
  const a = picture(frame()), b = picture(frame(0.62, 9), 4), m = cameraMove(thumb(a), thumb(b), (x, y) => x > 20 && x < 260 && y > 40 && y < 215), [x, y] = apply(m, 160, 120);
  assert.ok(Math.abs(x - 164) < 0.8 && Math.abs(y - 120) < 0.8, x + "," + y);
  const q = { a: 1.02, b: 0.05, tx: 7, ty: -3 }, [u, v] = apply(chain(q, undo(q)), 50, 60); assert.ok(Math.hypot(u - 50, v - 60) < 1e-9);
});

test("what a hand always hid is filled from round about, and nothing else is touched", () => {
  const w = 40, h = 30, rgb = new Float32Array(w * h * 3).fill(90), known = new Float32Array(w * h).fill(1); for (let y = 10; y < 20; y++) for (let x = 12; x < 25; x++) { known[y * w + x] = 0; rgb[(y * w + x) * 3] = 250; }
  const out = spread(rgb, known, w, h); for (let i = 0; i < w * h; i++) assert.ok(Math.abs(out[i * 4]! - 90) <= 1);
});

test("a painted hand never blinks and always faces the same way", () => {
  const clean = Array.from({ length: 60 }, (_, i) => frame(0.62, i * 0.5)), gone = clean.map((f, i) => (i > 20 && i < 45 ? [f[0]!] : f)), { pairs, tracks } = followEach([gone], 30), drawn = handsToDraw(pairs, tracks, 30, W, H);
  assert.ok(drawn.every((d) => d.length === 2)); for (const slot of [0, 1]) assert.equal(new Set(drawn.map((d) => d[slot]!.front)).size, 1);
});

test("painted skin stays warm and keeps light and dark people apart", () => {
  const [a] = frame() as [Hand, Hand], of = (c: [number, number, number]) => { const data = new Uint8ClampedArray(W * H * 4); for (let i = 0; i < W * H; i++) data.set([...c, 255], i * 4); const n = parseInt(mixSkin([{ picture: { width: W, height: H, data }, hand: a }]).body[0]!.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255] as const; };
  const pale = of([226, 190, 170]), deep = of([84, 56, 42]); for (const [r, , b] of [pale, deep, of([120, 130, 160])]) assert.ok(r > b + 20, r + "," + b); assert.ok(pale[0] + pale[1] > deep[0] + deep[1] + 100);
});

test("a painted hand's outline is a darker shade of its own colour, on every skin", () => {
  const a = half(230, 110, 1), hue = (c: string) => { const [, x, y] = toLab(c); return (Math.atan2(y, x) * 180) / Math.PI; };
  for (const c of [[245, 215, 198], [226, 190, 170], [198, 146, 110], [150, 102, 74], [110, 72, 52], [84, 56, 42], [48, 32, 26], [120, 130, 160]]) {
    const data = new Uint8ClampedArray(W * H * 4); for (let i = 0; i < W * H; i++) data.set([...c, 255], i * 4);
    const { body, line, sleeveLine } = mixSkin([{ picture: { width: W, height: H, data }, hand: a }]), skin = body[0]!, turn = Math.abs(hue(line) - hue(skin)), [r, , b] = [1, 3, 5].map((i) => parseInt(line.slice(i, i + 2), 16)) as [number, number, number];
    assert.ok(toLab(line)[0] < toLab(skin)[0] - 0.14, skin + " " + line); assert.ok(Math.min(turn, 360 - turn) < 25, skin + " turned to " + line); assert.ok(r > b + 15, line + " is not warm"); assert.equal(sleeveLine, line);
  }
});

test("a skyline is found over hills, and not where there is none", () => {
  const w = 640, h = 360, make = (land: (x: number) => number): Picture => { const data = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const low = y > land(x), g = low ? 60 + ((x * 7919 + y * 104729) % 41) : 0; data.set(low ? [g, g + 15, g, 255] : [150, 185, 235, 255], (y * w + x) * 4); } return { width: w, height: h, data }; };
  const hill = (x: number) => 150 + 40 * Math.sin(x / 60), p = make(hill), line = skyline(p)!; assert.ok(line); let off = 0; for (let x = 0; x < w; x++) off += Math.abs(line[x]! * h - hill(x)) / w; assert.ok(off < 4, "off by " + off);
  assert.equal(skyline(make(() => -1)), null); assert.equal(skyline(make(() => h)), null);
  const q = quiet(p, line), light = (y: number) => { let s = 0; for (let x = 0; x < w; x++) s += (q.data[(y * w + x) * 4]! + q.data[(y * w + x) * 4 + 1]!) / w; return s; }; assert.ok(light(40) > light(330) + 60, light(40) + "," + light(330));
});
