#!/usr/bin/env node
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { number, run, usage } from "./lib/cli.mjs";
import { readPng, resize, writePng } from "./lib/png.mjs";

const HELP = `look: put a render in front of you the way a painter checks a picture, and measure it.

  node look.mjs <render.png> --out <sheet.png> [--crop x,y,w,h ...] [--zoom 3]
  node look.mjs <render.png> --beside <style.png> --out <sheet.png>   same-size comparison with a style image
  node look.mjs <picture.png> --colors 8          the main colours of a reference or photo, as hex with roles

The sheet shows: the render, a grey squint (blurred values), and zoomed crops. Your own crops are fitted to their cell, so
choose areas about 4:3; --zoom sets the size of the automatic ones. With --beside, --crop applies to your picture. Without --crop it picks the
three busiest areas; --crop counts in the pixels of the file. The numbers are guides with the house look in mind, never a verdict: a night scene or
a different style may rightly sit outside them. Look at the sheet; that is the check.`;

const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const LIN = Float64Array.from({ length: 256 }, (_, i) => lin(i));
function oklch(r, g, b) {
  r = LIN[r]; g = LIN[g]; b = LIN[b];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, A, B, Math.hypot(A, B)];
}

function measure({ width: w, height: h, rgb }) {
  const L = new Float32Array(w * h), C = new Float32Array(w * h), lab = [];
  for (let i = 0; i < w * h; i++) { const c = oklch(rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]); L[i] = c[0]; C[i] = c[3]; if (i % 97 === 0) lab.push([c[0], c[1], c[2], rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]]); }
  const sorted = Float32Array.from(L).sort(), csorted = Float32Array.from(C).sort(), q = (a, p) => a[Math.floor(p * (a.length - 1))];
  let grain = 0, n = 0, flat = 0, blocks = 0;
  for (let y = 1; y < h - 1; y += 2) for (let x = 1; x < w - 1; x += 2) { const i = y * w + x; grain += Math.abs(4 * L[i] - L[i - 1] - L[i + 1] - L[i - w] - L[i + w]) / 4; n++; }
  const B = Math.max(8, Math.round(Math.min(w, h) / 50));
  for (let y = 0; y + B <= h; y += B) for (let x = 0; x + B <= w; x += B) { let lo = 1, hi = 0; for (let j = 0; j < B; j += 2) for (let k = 0; k < B; k += 2) { const v = L[(y + j) * w + x + k]; if (v < lo) lo = v; if (v > hi) hi = v; } blocks++; if (hi - lo < 0.012) flat++; }
  return { L, lab, stats: { dark: q(sorted, 0.01), low: q(sorted, 0.05), mid: q(sorted, 0.5), high: q(sorted, 0.95), chroma: q(csorted, 0.5), vivid: q(csorted, 0.95), black: sorted.findIndex((v) => v >= 0.2) / sorted.length, grain: grain / n, flat: flat / blocks } };
}

function clusters(lab, k) {
  let centres = [lab[0]];
  while (centres.length < k) { let far = lab[0], best = -1; for (const p of lab) { const d = Math.min(...centres.map((c) => (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2)); if (d > best) { best = d; far = p; } } centres.push(far); }
  let count;
  for (let it = 0; it < 14; it++) {
    const sum = centres.map(() => [0, 0, 0, 0, 0, 0]); count = centres.map(() => 0);
    for (const p of lab) { let b = 0, bd = 9; centres.forEach((c, i) => { const d = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2; if (d < bd) { bd = d; b = i; } }); count[b]++; p.forEach((v, i) => { sum[b][i] += v; }); }
    centres = centres.map((c, i) => (count[i] ? sum[i].map((v) => v / count[i]) : c));
  }
  return centres.map((c, i) => ({ hex: "#" + c.slice(3).map((v) => Math.round(v).toString(16).padStart(2, "0")).join(""), share: count[i] / lab.length, L: c[0], C: Math.hypot(c[1], c[2]), H: (Math.atan2(c[2], c[1]) * 180 / Math.PI + 360) % 360 })).sort((a, b) => b.share - a.share);
}

function blit(dst, src, dx, dy, dw, dh, sx = 0, sy = 0, sw = src.width, sh = src.height) {
  const shrink = sw > dw;
  for (let y = 0; y < dh; y++) for (let x = 0; x < dw; x++) {
    const o = ((dy + y) * dst.width + dx + x) * 3, x0 = Math.floor(sx + (x * sw) / dw), y0 = Math.floor(sy + (y * sh) / dh), x1 = shrink ? Math.max(x0 + 1, Math.floor(sx + ((x + 1) * sw) / dw)) : x0 + 1, y1 = shrink ? Math.max(y0 + 1, Math.floor(sy + ((y + 1) * sh) / dh)) : y0 + 1;
    let r = 0, g = 0, b = 0, n = 0;
    for (let yy = y0; yy < Math.min(y1, src.height); yy++) for (let xx = x0; xx < Math.min(x1, src.width); xx++) { const p = (yy * src.width + xx) * 3; r += src.rgb[p]; g += src.rgb[p + 1]; b += src.rgb[p + 2]; n++; }
    if (n) { dst.rgb[o] = r / n; dst.rgb[o + 1] = g / n; dst.rgb[o + 2] = b / n; }
  }
}

function squint(src, L) {
  const cells = 72, s = Math.max(1, src.width / cells), hh = Math.max(1, Math.round(src.height / s)), small = { width: cells, height: hh, rgb: Buffer.alloc(cells * hh * 3) };
  for (let y = 0; y < hh; y++) for (let x = 0; x < cells; x++) { let sum = 0, n = 0; for (let j = Math.floor(y * s); j < Math.min(src.height, (y + 1) * s); j += 2) for (let i = Math.floor(x * s); i < Math.min(src.width, (x + 1) * s); i += 2) { sum += L[j * src.width + i]; n++; } small.rgb.fill(Math.round((sum / (n || 1)) * 255), (y * cells + x) * 3, (y * cells + x) * 3 + 3); }
  return small;
}

function soft(dst, src, dx, dy, dw, dh) {
  for (let y = 0; y < dh; y++) for (let x = 0; x < dw; x++) {
    const fx = Math.min(src.width - 1.001, Math.max(0, ((x + 0.5) * src.width) / dw - 0.5)), fy = Math.min(src.height - 1.001, Math.max(0, ((y + 0.5) * src.height) / dh - 0.5)), i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j, at = (a, b) => src.rgb[(b * src.width + a) * 3];
    const g = (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v, o = ((dy + y) * dst.width + dx + x) * 3;
    dst.rgb[o] = dst.rgb[o + 1] = dst.rgb[o + 2] = g;
  }
}

function busiest(src, L, cw, ch) {
  const found = [];
  for (let y = 0; y + ch <= src.height; y += ch >> 2) for (let x = 0; x + cw <= src.width; x += cw >> 2) { let e = 0; for (let j = 0; j < ch - 4; j += 4) for (let i = 0; i < cw - 4; i += 4) { const p = (y + j) * src.width + x + i; e += Math.abs(L[p] - L[p + 4]) + Math.abs(L[p] - L[p + 4 * src.width]); } found.push([e, x, y]); }
  found.sort((a, b) => b[0] - a[0]);
  const out = [];
  for (const [, x, y] of found) { if (out.every(([a, b]) => Math.abs(a - x) >= cw * 0.8 || Math.abs(b - y) >= ch * 0.8)) out.push([x, y, cw, ch]); if (out.length === 3) break; }
  return out;
}

await run(HELP, { out: { type: "string" }, crop: { type: "string", multiple: true }, zoom: { type: "string", default: "3" }, colors: { type: "string" }, beside: { type: "string" } }, async (opt, [file]) => {
  if (!file) throw usage("name a PNG.\n\n" + HELP);
  if (!opt.out && !opt.colors) throw usage("give --out for a sheet, or --colors for a palette");
  if (opt.beside) {
    if (!opt.out) throw usage("--beside needs --out");
    const a = readPng(readFileSync(opt.beside)), b = readPng(readFileSync(file)), W = 1440, half = 714, fitted = (p) => Math.min(half, Math.round((760 * p.width) / p.height)), high = (p) => Math.round((fitted(p) * p.height) / p.width), top = Math.max(high(a), high(b)), rows = 3, sheet = { width: W, height: top + 12 + rows * 492, rgb: Buffer.alloc(W * (top + 12 + rows * 492) * 3, 120) };
    [a, b].forEach((p, side) => {
      blit(sheet, p, side * (half + 12), 0, fitted(p), high(p));
      const unit = Math.min(p.width, p.height), w = Math.round(unit * 0.42), h = Math.round((w * 480) / half), spots = side && opt.crop ? opt.crop.map((c) => c.split(",").map(Number)) : busiest(p, measure(p).L, w, h);
      spots.slice(0, rows).forEach(([x, y, cw, ch], i) => { const k = Math.min(half / cw, 480 / ch); blit(sheet, p, side * (half + 12), top + 12 + i * 492, Math.floor(cw * k), Math.floor(ch * k), x, y, cw, ch); });
    });
    mkdirSync(path.dirname(path.resolve(opt.out)), { recursive: true });
    writeFileSync(opt.out, writePng(sheet));
    console.log("left: " + opt.beside + "\nright: " + file + "\ncrops cover the same share of each picture\nwrote " + path.resolve(opt.out));
    return;
  }
  const src = readPng(readFileSync(file)), { L } = measure(src), base = Math.min(src.width, src.height) > 1100 ? resize(src, Math.round((src.width * 1000) / Math.min(src.width, src.height))) : src, { lab, stats: s } = measure(base);
  const list = clusters(lab, opt.colors ? number(opt.colors, "colors", { min: 2, max: 24 }) : 8);
  console.log(src.width + "x" + src.height);
  for (const c of list) console.log("  " + c.hex + "  " + (c.share * 100).toFixed(1).padStart(5) + "%  L " + c.L.toFixed(2) + "  C " + c.C.toFixed(3) + "  H " + c.H.toFixed(0));
  if (!opt.out) return;
  const zoom = number(opt.zoom, "zoom", { min: 1, max: 12 }), cw = Math.min(src.width, Math.floor(480 / zoom)), ch = Math.min(src.height, Math.floor(360 / zoom));
  const crops = opt.crop?.map((c) => { const v = c.split(",").map(Number); if (v.length !== 4 || v.some((n) => !Number.isFinite(n)) || v[2] < 4 || v[3] < 4 || v[0] < 0 || v[1] < 0 || v[0] + v[2] > src.width || v[1] + v[3] > src.height) throw usage("--crop " + c + " must be x,y,w,h inside " + src.width + "x" + src.height); return v; }) ?? busiest(src, L, cw, ch);
  const W = 1440, half = Math.min(714, Math.round((1000 * src.width) / src.height)), wide = src.width > src.height * 1.15, big = wide ? 960 : half, bh = Math.round((big * src.height) / src.width), sw = wide ? W - big - 12 : half, sh = Math.round((sw * src.height) / src.width);
  const rows = Math.ceil(crops.length / 3), sheet = { width: W, height: bh + 12 + rows * 372, rgb: Buffer.alloc(W * (bh + 12 + rows * 372) * 3, 120) };
  blit(sheet, src, 0, 0, big, bh);
  soft(sheet, squint(src, L), big + 12, 0, sw, sh);
  crops.forEach(([x, y, w, h], i) => { const k = Math.min(472 / w, 360 / h); blit(sheet, src, (i % 3) * 484, bh + 12 + Math.floor(i / 3) * 372, Math.floor(w * k), Math.floor(h * k), x, y, w, h); });
  mkdirSync(path.dirname(path.resolve(opt.out)), { recursive: true });
  writeFileSync(opt.out, writePng(sheet));
  const row = (name, v, lo, hi, low, high) => { const r = Math.round(v * 1000) / 1000; console.log("  " + name.padEnd(28) + v.toFixed(3) + "   house " + lo + " to " + hi + (r < lo ? "   LOOK: " + low : r > hi ? "   LOOK: " + high : "")); };
  row("darkest 1% lightness", s.dark, 0.2, 0.42, "near black; the look's darks are coloured", "no deep note; the picture may read washed out");
  row("value span (5% to 95%)", s.high - s.low, 0.35, 0.7, "values close together", "values far apart; harsh?");
  row("median chroma", s.chroma, 0.03, 0.13, "grey overall", "loud overall");
  row("vivid 5% chroma", s.vivid, 0.1, 0.22, "no strong colour anywhere", "very strong colour, or a lot of it");
  row("share under L 0.20", s.black, 0, 0.01, "", "large near-black area");
  row("fine grain", s.grain, 0.006, 0.05, "smoother than the house look (about 0.016); expected in a block-in or a misty scene", "noisy surface");
  row("dead flat blocks", s.flat, 0, 0.12, "", "large areas without any paint texture");
  console.log("crops: " + crops.map((c) => c.join(",")).join("  ") + "\nwrote " + path.resolve(opt.out));
});
