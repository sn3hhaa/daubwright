import assert from "node:assert/strict";
import { test } from "node:test";
import { flipAt } from "../../src/flipbook/book.ts";
import { shown } from "../../src/flipbook/export.ts";
import { planLeaf } from "../../src/flipbook/leaf.ts";
import { layOut, printSheets } from "../../src/flipbook/print.ts";
import { figure } from "../../src/repaint/figure.ts";
import { strands } from "../../src/repaint/hair.ts";
import { follow } from "../../src/repaint/follow.ts";
import { grain, look, mixColours } from "../../src/repaint/see.ts";
import { lines, patches } from "../../src/repaint/trace.ts";

const picture = (w: number, h: number, at: (x: number, y: number) => readonly [number, number, number]) => { const data = new Uint8ClampedArray(w * h * 4).fill(255); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) data.set(at(x, y), (y * w + x) * 4); return { width: w, height: h, data }; };

test("a frame is cropped to fill, centred, and masked pixels never lend their colour", () => {
  const f = picture(300, 100, (x) => (x < 100 ? [255, 0, 0] : x < 200 ? [128, 128, 128] : [0, 0, 255]));
  const middle = look(f, 50, 50, null).picture; for (let i = 0; i < 2500; i++) assert.ok(Math.abs(middle.a[i]!) < 0.001 && Math.abs(middle.b[i]!) < 0.001);
  const alpha = new Uint8Array(300 * 100).fill(255); for (let i = 0; i < alpha.length; i++) if (i % 300 < 100) alpha[i] = 0;
  const { picture: p, use } = look(f, 60, 20, { width: 300, height: 100, alpha }); assert.equal(use[0], 0); assert.equal(use[59], 1); assert.equal(p.a[0], 0); assert.ok(p.b[59]! < -0.2);
});

test("movement is followed to within half a pixel, in any direction", () => {
  const w = 160, h = 120, scene = (dx: number, dy: number) => Float32Array.from({ length: w * h }, (_, i) => { const x = (i % w) - dx, y = Math.floor(i / w) - dy; return 0.5 + 0.2 * Math.sin(x * 0.21 + y * 0.08) + 0.2 * Math.cos(y * 0.19 - x * 0.06) + 0.08 * Math.sin(x * 0.5) * Math.cos(y * 0.45); });
  for (const [dx, dy] of [[5, 0], [-4, 6], [9, -3]] as const) { const f = follow(scene(0, 0), scene(dx, dy), w, h); let off = 0, n = 0; for (let y = 25; y < h - 25; y++) for (let x = 25; x < w - 25; x++) { off += Math.hypot(f.u[y * w + x]! - dx, f.v[y * w + x]! - dy); n++; } assert.ok(off / n < 0.5, `${dx},${dy} was off by ${(off / n).toFixed(2)}`); }
});

test("patches are outlined whole and specks are folded in", () => {
  const w = 40, h = 30, l = new Uint8Array(w * h); for (let y = 8; y < 20; y++) for (let x = 10; x < 25; x++) l[y * w + x] = 1; l[5 * w + 35] = 2;
  const { patches: p } = patches(l, w, h, 6); assert.deepEqual(p.map((q) => [q.label, q.area]), [[0, w * h - 180], [1, 180]]);
  assert.equal(p[1]!.box, 180); assert.deepEqual([Math.min(...p[1]!.pts.map((q) => q[0])), Math.max(...p[1]!.pts.map((q) => q[1]))], [10, 20]);
});

test("a disc gives one long contour near its rim, not a double one", () => {
  const w = 120, h = 120, f = picture(w, h, (x, y) => (Math.hypot(x - 60, y - 60) < 35 ? [230, 230, 240] : [90, 70, 40])), p = look(f, w, h, null).picture, found = lines(grain(p, 1), w, h, 0.4, 0.2, 12, new Float32Array(w * h).fill(1));
  const long = found.reduce((s, l) => s + l.pts.length, 0); assert.ok(long > 130 && long < 300, "length " + long); for (const l of found) for (const [x, y] of l.pts) assert.ok(Math.abs(Math.hypot(x - 60, y - 60) - 35) < 3);
});

test("a steady flip visits every leaf, only forwards, and stops on the last", () => {
  let last = 0; const seen = new Set<number>(); for (let t = -0.5; t < 6; t += 1 / 120) { const p = flipAt(t, 8, 30); assert.ok(p >= last); last = p; if (Number.isInteger(p)) seen.add(p); }
  assert.equal(seen.size, 30); assert.equal(last, 29);
});

test("print sheets hold every leaf once, eight to a sheet, in runs that stack in order", () => {
  for (const [paper, wide, high] of [["a4", 210, 297], ["letter", 215.9, 279.4]] as const) for (const [width, height] of [[1016, 759], [640, 1000]] as const) for (const count of [8, 30, 64]) {
    const s = layOut({ count, width, height, paper }), all: number[] = [], mm = 25.4 / 72;
    for (let c = 0; c < 8; c++) for (let k = 0; k < s.sheets; k++) { const i = s.place(k, c); if (i >= 0) all.push(i); }
    assert.deepEqual(all, Array.from({ length: count }, (_, i) => i)); assert.equal(s.sheets, Math.ceil(count / 8));
    assert.ok(Math.abs(s.leaf[0] * mm - wide / 2) < 0.01 && Math.abs(s.leaf[1] * mm - high / 4) < 0.01);
    assert.ok(s.art.x * mm >= 13.99, "a plain strip to bind"); assert.ok(s.art.y * mm >= 4.99 && (s.leaf[0] - s.art.x - s.art.w) * mm >= 4.99, "a printer's margin"); assert.ok(Math.abs(s.art.w / s.art.h - width / height) < 1e-6);
  }
});

test("a painting 1016 px wide prints at 300 dpi or more on A4", () => {
  const p = planLeaf(), s = layOut({ count: 8, width: p.art.w, height: p.art.h, paper: "a4" }); assert.ok(p.art.w / (s.art.w / 72) >= 299.5);
});

test("an upright film gets upright leaves cut from the same eighths, bound at the top", () => {
  const p = planLeaf(1016, "top"), s = layOut({ count: 64, width: p.art.w, height: p.art.h, paper: "a4", bound: "top" }), mm = 25.4 / 72, side = planLeaf();
  assert.deepEqual([p.width, p.height, p.art.w, p.art.h], [side.height, side.width, side.art.h, side.art.w]); assert.deepEqual([s.cols, s.rows, s.sheets], [4, 2, 8]);
  assert.ok(Math.abs(s.leaf[0] * mm - 74.25) < 0.01 && Math.abs(s.leaf[1] * mm - 105) < 0.01); assert.ok((s.leaf[1] - s.art.y - s.art.h) * mm >= 13.99); assert.ok(p.art.w / (s.art.w / 72) >= 299);
});

test("the PDF is well formed: every offset, number and page is there", async () => {
  const pdf = await printSheets({ count: 13, width: 40, height: 30, paper: "letter", title: "Naïve", picture: async (i) => new Blob([new Uint8Array([255, 216, i, 255, 217])]) }), text = Buffer.from(await pdf.arrayBuffer()).toString("latin1");
  assert.match(text, /\/Count 3/); assert.match(text, /MediaBox \[0 0 612 792\]/); assert.match(text, /\/PrintScaling \/None/); for (let i = 1; i <= 13; i++) assert.ok(text.includes(`(${i}) Tj`)); assert.equal(text.match(/\/DCTDecode/g)!.length, 13); assert.match(text, /\[4 3\] 0 d/); assert.match(text, /Make your flipbook/);
  const table = Number(text.match(/startxref\n(\d+)/)![1]); assert.equal(text.slice(table, table + 4), "xref"); for (const [i, row] of [...text.slice(table).matchAll(/(\d{10}) 00000 n/g)].entries()) assert.ok(text.startsWith(i + 1 + " 0 obj", Number(row[1])), "object " + (i + 1));
});

test("a figure is told from its ground, with a finder's mask and without", () => {
  const w = 180, h = 150, f = picture(w, h, (x, y) => (Math.hypot(x - 95, y - 75) < 30 ? [240, 235, 215] : [90 + (x % 7), 120 + (y % 5), 40])), p = look(f, w, h, null).picture, use = new Float32Array(w * h).fill(1), pots = mixColours(p, use, 12, null);
  const seen = Float32Array.from({ length: w * h }, (_, i) => (Math.hypot((i % w) - 95, Math.floor(i / w) - 75) < 28 ? 0.9 : 0.05));
  for (const told of [seen, null]) { const m = figure(p, use, pots, 12, null, told, null, []); let miss = 0; for (let i = 0; i < m.length; i++) if (m[i]! > 0.5 !== Math.hypot((i % w) - 95, Math.floor(i / w) - 75) < 30) miss++; assert.ok(miss < 260, "wrong pixels: " + miss); }
});

test("a moving flipbook ends on its last picture, and on the last page only when it has words", () => {
  const leaves = ["cover", "one", "two", "last"] as unknown as OffscreenCanvas[], times = [0, 1, 1.5, 2];
  assert.deepEqual(shown({ leaves, times, ending: "" }), { leaves: leaves.slice(0, 3), times: [0, 1, 1.5], ending: "" });
  assert.deepEqual(shown({ leaves, times, ending: "Bye" }), { leaves, times, ending: "Bye" }); assert.equal(leaves.length, 4);
});

test("hair is painted in long strands that run its way, in its own lights and darks, and stay on it", () => {
  const w = 200, h = 200, n = w * h, p = { w, h, L: new Float32Array(n), a: new Float32Array(n), b: new Float32Array(n) }, hair = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = i % w, y = (i / w) | 0; hair[i] = x > 40 && x < 160 && y > 20 && y < 180 ? 1 : 0; p.L[i] = hair[i] ? 0.55 + 0.18 * Math.sin(x * 0.7) : 0.95; }
  const list = strands(p, hair, 120, "t"), covered = new Uint8Array(n); assert.ok(list.length > 60);
  let down = 0; for (const s of list) { const a = s.pts[0]!, b = s.pts[s.pts.length - 1]!; if (Math.abs(b[1] - a[1]) > 3 * Math.abs(b[0] - a[0])) down++; for (const [x, y] of s.pts) { assert.ok(x > 35 && x < 165 && y > 15 && y < 185); for (let d = -3; d <= 3; d++) covered[Math.floor(y) * w + Math.floor(x) + d] = 1; } }
  assert.ok(down > list.length * 0.85, `${down} of ${list.length} run down`); const L = list.map((s) => s.L); assert.ok(Math.max(...L) - Math.min(...L) > 0.25); assert.ok(Math.max(...L) < 0.9, "the pale wall does not get into the hair");
  assert.deepEqual(strands(p, hair, 120, "t"), list); assert.deepEqual(strands(p, new Float32Array(n), 120, "t"), []);
});
