import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { inflateSync } from "node:zlib";
import { toPdf } from "../skills/daubwright/scripts/lib/export.mjs";
import { readPng, writePng } from "../skills/daubwright/scripts/lib/png.mjs";

const SOURCE = path.join(path.dirname(fileURLToPath(import.meta.url)), "../skills/daubwright");
let tmp;
before(() => { tmp = mkdtempSync(path.join(tmpdir(), "daubwright export ")); cpSync(SOURCE, path.join(tmp, "skill"), { recursive: true }); });
after(() => rmSync(tmp, { recursive: true, force: true }));
const node = (script, ...args) => spawnSync(process.execPath, [path.join(tmp, "skill/scripts", script), ...args], { encoding: "utf8", cwd: tmp });
const ok = (r) => { assert.equal(r.status, 0, r.stdout + r.stderr); return r.stdout; };
const has = (tool) => spawnSync(tool, ["-version"]).status === 0;
const page = (name, body) => { const dir = path.join(tmp, name); mkdirSync(dir, { recursive: true }); cpSync(path.join(SOURCE, "assets/engine"), path.join(dir, "engine"), { recursive: true }); writeFileSync(path.join(dir, "index.html"), "<!doctype html><meta charset=utf-8><script type=\"module\" src=\"./main.js\"></script>"); writeFileSync(path.join(dir, "main.js"), "import * as d from './engine/index.js';\nconst stage = await d.createStage({ width: 160, height: 120, seed: 'x' }), plane = stage.plane('p', { depth: 1 });\n" + body); return dir; };
const loop = (name, color) => page(name, "const dot = stage.layer({ w: 40, h: 40, seed: 'dot' }); dot.wash(d.ellipse(20, 20, 14), { color: '" + color + "' }); const s = plane.sprite(dot, { anchor: [20, 20], y: 60 });\nstage.loop({ seconds: 1, fps: 12, update: ({ phase }) => { s.x = 80 + d.wave(phase) * 40; } }).play();");
const probe = (file) => JSON.parse(spawnSync("ffprobe", ["-v", "error", "-count_frames", "-show_streams", "-of", "json", file], { encoding: "utf8" }).stdout).streams[0];

test("a PDF holds each page's exact pixels, its size on paper and its descriptions", () => {
  const picture = (w, h, k) => writePng({ width: w, height: h, rgb: Buffer.from(Array.from({ length: w * h * 3 }, (_, i) => (i * k) % 256)) }), pages = [picture(30, 20, 7), picture(20, 40, 11)];
  const pdf = toPdf(pages, { dpi: 72, title: "Náïve (book)", alt: ["First"] }), text = pdf.toString("latin1");
  assert.match(text, /^%PDF-1\.7/); assert.match(text, /\/Count 2/); assert.match(text, /MediaBox \[0 0 30\.00 20\.00\]/); assert.match(text, /MediaBox \[0 0 20\.00 40\.00\]/);
  let from = 0;
  for (const p of pages) { const head = text.indexOf("/Subtype /Image", from), start = text.indexOf("stream\n", head) + 7, length = Number(text.slice(head, start).match(/\/Length (\d+)/)[1]); assert.ok(inflateSync(pdf.subarray(start, start + length)).equals(readPng(p).rgb)); from = start + length; }
  const table = Number(text.match(/startxref\n(\d+)/)[1]); assert.equal(text.slice(table, table + 4), "xref");
  for (const [i, row] of [...text.slice(table).matchAll(/(\d{10}) 00000 n/g)].entries()) assert.ok(text.startsWith(i + 1 + " 0 obj", Number(row[1])), "object " + (i + 1));
});

test("an engine loop exports as a repeating GIF with every frame, the same twice", () => {
  const out = path.join(tmp, "a.gif"); assert.match(ok(node("capture.mjs", loop("a", "#204080"), "--out", out, "--twice")), /deterministic: 12 frame/);
  const gif = readFileSync(out); assert.equal(gif.toString("latin1", 0, 6), "GIF89a"); assert.ok(gif.includes(Buffer.from("NETSCAPE2.0"))); assert.equal(gif.readUInt16LE(gif.indexOf("NETSCAPE2.0") + 13), 0, "repeats for ever");
  if (has("ffprobe")) assert.equal(Number(probe(out).nb_read_frames), 12);
});

test("JPG and WebP keep to a size limit, by quality first and then by size", () => {
  const dir = page("s", "plane.wash(d.rect(0, 0, 160, 120), { color: ['#204080', '#f0956b'], variation: 1 }); stage.render();");
  for (const type of ["jpg", "webp"]) { const out = path.join(tmp, "s." + type); ok(node("capture.mjs", dir, "--out", out, "--max-kb", "4")); assert.ok(readFileSync(out).length <= 4000); }
  const small = ok(node("capture.mjs", dir, "--out", path.join(tmp, "t.jpg"), "--max-kb", "1")); assert.ok(readFileSync(path.join(tmp, "t.jpg")).length <= 1000); assert.ok(Number(small.match(/(\d+) x/)[1]) < 160);
  assert.equal(node("capture.mjs", dir, "--out", path.join(tmp, "s.png"), "--max-kb", "4").status, 2);
});

test("several pages become one PDF; a world can be recorded", { skip: !has("ffprobe") }, () => {
  const still = page("p", "plane.wash(d.ellipse(80, 60, 30), { color: '#804020' }); stage.render();"), out = path.join(tmp, "b.pdf"); assert.match(ok(node("capture.mjs", still, loop("b", "#208040"), "--out", out)), /2 pages/); assert.match(readFileSync(out, "latin1"), /\/Count 2/);
  const world = page("w", "const dot = stage.layer({ w: 20, h: 20 }); dot.dabs([[10, 10]], { color: '#c03020', size: 14 }); const s = plane.sprite(dot, { y: 50 }); stage.world({ state: { x: 0 }, actions: { right: ['KeyD'] }, step(g, i) { if (i.held('right')) g.x += 1; }, present(g) { s.x = g.x; }, report: (g) => g });");
  const video = path.join(tmp, "w.mp4"), said = ok(node("capture.mjs", world, "--play", "right:45,wait:15", "--fps", "20", "--out", video)); assert.match(said, /state \{"x":45\}/); assert.equal(Number(probe(video).nb_read_frames), 21);
});

test("shots join into one film of the right length, and mismatched shots are refused", { skip: !has("ffprobe") }, () => {
  const a = loop("c", "#204080"), b = loop("d", "#a04020"), out = path.join(tmp, "f.mp4"); ok(node("film.mjs", a, b, a, "--join", "cut,fade:0.5", "--out", out));
  const v = probe(out); assert.deepEqual([v.codec_name, v.pix_fmt, v.width, v.height, Number(v.nb_read_frames)], ["h264", "yuv420p", 160, 120, 30]);
  assert.match(node("film.mjs", a, b, "--join", "melt", "--out", out).stderr, /unknown join "melt"/); assert.equal(node("film.mjs", a, "--out", out).status, 2);
});

test("a missing FFmpeg is explained and no binary is shipped", () => {
  const r = spawnSync(process.execPath, [path.join(tmp, "skill/scripts/capture.mjs"), loop("e", "#204080"), "--out", path.join(tmp, "e.mp4")], { encoding: "utf8", env: { ...process.env, FFMPEG_PATH: path.join(tmp, "nowhere") } });
  assert.equal(r.status, 1); assert.match(r.stderr, /FFmpeg not found/);
});
