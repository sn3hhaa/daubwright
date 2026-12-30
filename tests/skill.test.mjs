import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { readPng, writePng } from "../skills/daubwright/scripts/lib/png.mjs";
import { bird, bounds, camera, curve, drift, face, inside, keys, lettering, limb, panels, place, poly, quadruped, scatter, toLab } from "../skills/daubwright/assets/engine/index.js";
import { brushLetters, hand, ownLine } from "../skills/daubwright/assets/engine/hand.js";
import { validate } from "./validate-skill.mjs";

const SOURCE = path.join(path.dirname(fileURLToPath(import.meta.url)), "../skills/daubwright");
let tmp, skill;
before(() => { tmp = mkdtempSync(path.join(tmpdir(), "daubwright test ")); skill = path.join(tmp, "installed", "daubwright"); cpSync(SOURCE, skill, { recursive: true }); });
after(() => rmSync(tmp, { recursive: true, force: true }));
const node = (script, ...args) => spawnSync(process.execPath, [path.join(skill, "scripts", script), ...args], { encoding: "utf8", cwd: tmp });
const ok = (r) => { assert.equal(r.status, 0, r.stdout + r.stderr); return r.stdout; };
const page = (name, body, kind = "still") => { const dir = path.join(tmp, name); ok(node("new-study.mjs", dir, "--kind", kind)); if (body) writeFileSync(path.join(dir, "main.js"), "import * as F from './engine/index.js';\nimport { hand } from './engine/hand.js';\n" + body); return dir; };
const hasFfmpeg = spawnSync("ffmpeg", ["-version"]).status === 0;

test("skill folder is valid", () => assert.deepEqual(validate(SOURCE), []));

test("shapes: corners, tubes, placing and scattering", () => {
  const c = curve([[0, 0], [10, 0, 1], [10, 10]]);
  assert.deepEqual(c.pts[0], [0, 0]); assert.deepEqual(c.pts.at(-1), [10, 10]);
  const b = bounds(limb([[0, 0], [100, 0]], [20, 20], { cap: 0 }));
  assert.ok(Math.abs(b.h - 20) < 0.5 && Math.abs(b.w - 100) < 0.5, JSON.stringify(b));
  assert.deepEqual(bounds(place(poly([[0, 0], [10, 0], [10, 5]]), { sx: -1, x: 20 })), { x: 10, y: 0, w: 10, h: 5, cx: 15, cy: 2.5 });
  const area = poly([[0, 0], [200, 0], [100, 150]]), pts = scatter(area, 30, { gap: 8 });
  assert.equal(pts.length, 30); assert.ok(pts.every(([x, y]) => inside(area, x, y)));
  assert.deepEqual(drift(c, 5, { spread: 3, seed: 1 }), drift(c, 5, { spread: 3, seed: 1 }));
  assert.throws(() => limb([[0, 0], [1, 1]], [1, 2, 3]), /2 spine points but 3 widths/);
});

test("face keeps corners and foreshortens; camera shows the +x end for positive yaw", () => {
  const f = face([[0, 0], [100, 25], [100, 75], [0, 100]]), near = (a, b) => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6, a + " / " + b);
  near(f(0, 0), [0, 0]); near(f(1, 0), [100, 25]); near(f(1, 1), [100, 75]); near(f(0, 1), [0, 100]);
  near(f(0.5, 0.5), [200 / 3, 50]);
  const at = camera({ px: 0, py: 0, scale: 10, yaw: 0.6, pitch: 0.2 }), corner = at(2, 0, 1), back = at(2, 0, -1);
  assert.ok(back[0] > corner[0], "the end face opens to the right"); near(at(0, 0, 0), [0, 0]);
});

test("png reads what it writes", () => {
  const rgb = Buffer.from(Array.from({ length: 5 * 4 * 3 }, (_, i) => (i * 37) % 256)), back = readPng(writePng({ width: 5, height: 4, rgb }));
  assert.equal(back.width, 5); assert.ok(back.rgb.equals(rgb));
});

test("a still renders the same bytes twice, from a copied folder whose path has spaces", () => {
  const dir = page("a still"), out = path.join(tmp, "still.png");
  assert.match(ok(node("capture.mjs", dir, "--out", out, "--twice")), /deterministic: 1 frame/);
  const { width, height } = readPng(readFileSync(out)); assert.deepEqual([width, height], [1200, 840]);
  assert.match(ok(node("look.mjs", out, "--out", path.join(tmp, "look.png"))), /darkest 1%/);
  assert.match(ok(node("look.mjs", out, "--colors", "5")), /#[0-9a-f]{6}/);
});

test("marks land where asked: wash inside, contour line, clipping, paper left bare", () => {
  const dir = page("marks", "const s = await F.createStage({ width: 300, height: 300, seed: 't', paper: '#ffecd0' });\ns.wash(F.rect(60, 60, 180, 180), { color: '#204080', within: F.rect(0, 0, 150, 300) });\ns.render();"), out = path.join(tmp, "marks.png");
  ok(node("capture.mjs", dir, "--out", out));
  const { rgb } = readPng(readFileSync(out)), at = (x, y) => [...rgb.subarray((y * 300 + x) * 3, (y * 300 + x) * 3 + 3)];
  assert.ok(at(100, 150)[2] > at(100, 150)[0] + 40, "wash is blue: " + at(100, 150)); assert.ok(at(200, 150)[0] > 235, "clipped half is paper: " + at(200, 150)); assert.ok(at(20, 20)[0] > 235);
});

test("capture scales stills, clips to an overlap and passes warnings on", () => {
  const dir = page("scaled", "const s = await F.createStage({ width: 200, height: 100, seed: 't', paper: '#ffecd0' }), a = F.rect(0, 0, 120, 100), b = F.rect(80, 0, 120, 100);\nF.union([F.ellipse(30, 30, 10), F.ellipse(160, 60, 30)]);\ns.wash(F.rect(0, 0, 200, 100), { color: '#204080', within: { all: [a, b] } });\ns.render();"), out = path.join(tmp, "s2.png");
  assert.match(ok(node("capture.mjs", dir, "--out", out, "--scale", "2")), /warning: union: shape 0 does not touch/);
  const { width, rgb } = readPng(readFileSync(out)), red = (x) => rgb[(100 * width + x) * 3];
  assert.equal(width, 400); assert.ok(red(200) < 90 && red(80) > 235 && red(320) > 235, [red(80), red(200), red(320)].join());
});

test("errors reach the terminal", () => {
  const bad = node("capture.mjs", page("typo", "(await F.createStage({ width: 100, height: 100 })).wash(F.ellipse(50, 50, 20), { colour: '#112233' });"), "--out", path.join(tmp, "x.png"));
  assert.equal(bad.status, 1); assert.match(bad.stderr, /unknown option "colour"/);
  assert.equal(node("capture.mjs", tmp, "--out", "x.bmp").status, 2);
  assert.equal(node("new-study.mjs", path.join(tmp, "typo")).status, 1);
  assert.match(node("capture.mjs", path.join(tmp, "a still"), "--out", path.join(tmp, "x.gif")).stderr, /need a loop/);
});

test("a page that will never be ready fails soon and says what to do, and a slow one is waited for", () => {
  const go = (name, body) => node("capture.mjs", page(name, body), "--out", path.join(tmp, name + ".png")), start = "const s = await F.createStage({ width: 100, height: 100, seed: 't' }); s.wash(F.ellipse(50, 50, 20), { color: '#803020' });";
  const other = go("no engine", "document.body.append(document.createElement('canvas'));"); assert.equal(other.status, 1); assert.match(other.stderr, /nothing was painted with the engine/);
  const stuck = go("no end", start); assert.equal(stuck.status, 1); assert.match(stuck.stderr, /never said it was ready/);
  ok(go("slow", start + " for (const end = performance.now() + 15000; performance.now() < end;); s.render();"));
});

test("a random picture fails --twice", () => {
  const r = node("capture.mjs", page("random", "const s = await F.createStage({ width: 100, height: 100, seed: 't' }); s.wash(F.ellipse(50, 50, 10 + Math.random() * 30), { color: '#803020' }); s.render();"), "--out", path.join(tmp, "r.png"), "--twice");
  assert.equal(r.status, 1); assert.match(r.stderr, /not deterministic/);
});

test("GIF needs no FFmpeg, and MP4 says how to get it", () => {
  const dir = page("bare loop", null, "loop"), env = { ...process.env, FFMPEG_PATH: path.join(tmp, "none") }, go = (out) => spawnSync(process.execPath, [path.join(skill, "scripts/capture.mjs"), dir, "--out", out, "--gif-width", "200"], { encoding: "utf8", env });
  ok(go(path.join(tmp, "b.gif")));
  assert.equal(readFileSync(path.join(tmp, "b.gif")).toString("latin1", 0, 6), "GIF89a");
  const mp4 = go(path.join(tmp, "b.mp4")); assert.equal(mp4.status, 1); assert.match(mp4.stderr, /FFmpeg not found: install it/);
});

test("loop exports GIF and MP4 with every frame", { skip: !hasFfmpeg && "ffmpeg missing" }, () => {
  const dir = page("a loop", null, "loop"), gif = path.join(tmp, "l.gif"), mp4 = path.join(tmp, "l.mp4"), sheet = path.join(tmp, "l.png");
  ok(node("capture.mjs", dir, "--out", gif, "--gif-width", "240", "--out", mp4, "--repeat", "2", "--sheet", sheet));
  const count = (f) => Number(spawnSync("ffprobe", ["-v", "error", "-count_frames", "-select_streams", "v:0", "-show_entries", "stream=nb_read_frames", "-of", "csv=p=0", f], { encoding: "utf8" }).stdout);
  assert.equal(count(gif), 36); assert.equal(count(mp4), 72); assert.equal(readPng(readFileSync(sheet)).width, 1920);
});

test("the example game can be won and restarted, and bundles into one file", () => {
  const dir = path.join(skill, "examples/world-catching-apples"), html = path.join(tmp, "one file.html");
  ok(node("bundle.mjs", dir, "--out", html));
  assert.ok(!/from\s+["']\.\//.test(readFileSync(html, "utf8")));
  const win = "at 380 500:170,at 650 500:150,at 210 500:150,at 520 500:150,at 850 500:150,wait:20";
  assert.match(ok(node("capture.mjs", html, "--play", win, "--out", path.join(tmp, "won.png"))), /"caught":5,"won":true/);
  assert.match(ok(node("capture.mjs", dir, "--play", "at 900 330:30,right:5", "--out", path.join(tmp, "p.png"), "--twice")), /match byte for byte/);
  assert.match(ok(node("capture.mjs", html, "--play", win + ",wait:30,again:2", "--out", path.join(tmp, "again.png"))), /"caught":0,"won":false/);
});

test("scumble, halo and chalk dabs paint, and stay inside their shape", () => {
  const dir = page("worked", "const s = await F.createStage({ width: 300, height: 300, seed: 't', paper: '#ffecd0' }), a = F.rect(60, 60, 180, 180);\ns.scumble(a, { color: ['#204080', '#406020'], size: 90, softness: 0 });\ns.contour(F.ellipse(150, 150, 40), { color: '#0d4b8c', halo: '#ffffff', vary: 1.5 });\ns.dabs([[150, 150]], { color: '#f07f7a', size: 40, tooth: 0.4 });\ns.render();"), out = path.join(tmp, "worked.png");
  ok(node("capture.mjs", dir, "--out", out, "--twice"));
  const { rgb } = readPng(readFileSync(out)), at = (x, y) => [...rgb.subarray((y * 300 + x) * 3, (y * 300 + x) * 3 + 3)];
  assert.ok(at(150, 150)[0] > 200 && at(150, 150)[1] < 170, "dab: " + at(150, 150)); assert.ok(at(30, 150)[0] > 235 && at(270, 150)[0] > 235, "outside is paper");
  let covered = 0; for (let y = 70; y < 230; y += 4) for (let x = 70; x < 230; x += 4) covered += at(x, y)[0] < 200; assert.ok(covered > 800, covered + " of 1600");
});

test("animals stand on the ground they are given, either way round", () => {
  for (const build of ["dog", "cat", "horse", "deer", "goat", "bear", "elephant"]) for (const stance of ["stand", "walk", "graze"]) for (const facing of [1, -1]) {
    const a = quadruped({ x: 500, y: 700, height: 200, build, stance, facing }), low = Math.max(...Object.values(a.feet).map((f) => { const b = bounds(f); return b.y + b.h; }));
    assert.ok(Math.abs(low - 700) < 16, build + " " + stance + " feet at " + low); assert.ok((a.nose[0] - 500) * facing > 0, build + " faces the wrong way");
  }
  assert.ok(quadruped({ x: 0, y: 0, height: 100, build: "elephant" }).trunk); assert.throws(() => quadruped({ x: 0, y: 0, height: 9, build: "yak" }), /unknown build "yak"/);
  const b = bird({ x: 100, y: 300, height: 100, facing: -1 }); assert.deepEqual(b.feet.map((f) => f[1]), [300, 300]); assert.ok(b.eye[0] < 100); assert.throws(() => bird({ x: 1, y: 1, height: 9, wing: "out" }), /folded, up or down/);
});

test("panels fill the page in reading order; lettering wraps and names what it cannot draw", () => {
  const ps = panels({ x: 10, y: 10, w: 300, h: 210, rows: [{ height: 1, cells: [1] }, { height: 1, cells: [2, 1] }], gutter: 10 });
  assert.deepEqual(ps.map(({ x, y, w, h }) => [x, y, Math.round(w), h]), [[10, 10, 300, 100], [10, 120, 193, 100], [213.33333333333334, 120, 97, 100]]);
  assert.ok(lettering("one two three four", { size: 20, width: 120 }).lines > 1); assert.throws(() => lettering("नमस्ते"), /no hand-drawn form/);
});

test("a book becomes numbered pages and a PDF; a film becomes frames with a cut and a fade", () => {
  ok(node("capture.mjs", page("book start", null, "book"), "--out", path.join(tmp, "one.png"))); assert.equal(readPng(readFileSync(path.join(tmp, "one.png"))).width, 900);
  const book = page("a book", "const s = await F.createStage({ width: 200, height: 300 }), P = (c) => (page) => page.wash(F.rect(20, 20, 160, 260), { color: c });\ns.pages([P('#204080'), P('#803020')]);", "book"), pdf = path.join(tmp, "book.pdf");
  assert.match(ok(node("capture.mjs", book, "--out", path.join(tmp, "p.png"), "--out", pdf, "--twice")), /p-01\.png/);
  assert.equal(readPng(readFileSync(path.join(tmp, "p-02.png"))).width, 200); const raw = readFileSync(pdf).toString("latin1"); assert.ok(raw.startsWith("%PDF-") && raw.trimEnd().endsWith("%%EOF")); assert.equal(raw.match(/\/Type \/Page\b/g)?.length, 2);
  const film = page("a film", "const s = await F.createStage({ width: 64, height: 64 }), P = (n, c) => { const p = s.plane(n, { depth: 0 }); p.wash(F.rect(-20, -20, 104, 104), { color: c, opacity: 1, patches: 0, mottle: 0, wobble: 0 }); return { planes: [p] }; };\nconst show = F.scenes(s, { a: P('a', '#d02020'), b: P('b', '#2020d0') });\ns.loop(show.film([{ scene: 'a', seconds: 0.5 }, { scene: 'b', seconds: 0.7, by: 'fade', over: 0.2 }], { fps: 10 })).play();", "film"), px = (n) => { const f = path.join(tmp, "f" + n + ".png"); ok(node("capture.mjs", film, "--frame", String(n), "--out", f)); return [...readPng(readFileSync(f)).rgb.subarray((32 * 64 + 32) * 3, (32 * 64 + 32) * 3 + 3)]; };
  const first = px(1), last = px(9); assert.ok(first[0] > 150 && first[2] < 90, "first shot: " + first); assert.ok(last[2] > 150 && last[0] < 90, "last shot: " + last);
  ok(node("capture.mjs", page("film start", null, "film"), "--sheet", path.join(tmp, "fs.png"), "--sheet-frames", "0,20,40,53"));
});

test("look puts a picture beside a guide", () => {
  const out = path.join(tmp, "both.png"); ok(node("look.mjs", path.join(tmp, "still.png"), "--beside", path.join(tmp, "marks.png"), "--out", out)); assert.equal(readPng(readFileSync(out)).width, 1440);
});

test("every example paints", () => {
  for (const name of ["still-umbrella-weather", "still-noon-in-the-river", "still-goose-on-duty", "loop-robin-in-snow"]) { const dir = path.join(tmp, "ex " + name); ok(node("new-study.mjs", dir, "--example", name)); ok(node("capture.mjs", dir, "--out", path.join(tmp, name + ".png"))); }
});

test("small dabs are painted, not lost", () => {
  const dir = page("dots", "const s = await F.createStage({ width: 1000, height: 1000, seed: 't', paper: '#ffecd0' });\n[4, 6, 8, 12].forEach((size, r) => [0, 0.12, 0.4].forEach((tooth, c) => s.dabs([0, 1, 2, 3, 4].map((i) => [100 + c * 300 + i * 40, 200 + r * 200]), { color: '#0d4b8c', size, tooth })));\ns.render();"), out = path.join(tmp, "dots.png");
  ok(node("capture.mjs", dir, "--out", out)); const { rgb } = readPng(readFileSync(out));
  [4, 6, 8, 12].forEach((size, r) => [0, 1, 2].forEach((c) => { for (let i = 0; i < 5; i++) { let low = 255; for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) low = Math.min(low, rgb[((200 + r * 200 + y) * 1000 + 100 + c * 300 + i * 40 + x) * 3]); assert.ok(low < 170, "size " + size + " column " + c + " dab " + i + ": " + low); } }));
});

test("a balloon stays inside its panel", () => {
  const dir = page("words", "const s = await F.createStage({ width: 400, height: 300, seed: 't', paper: '#ffecd0' }), f = F.panels({ x: 50, y: 50, w: 300, h: 200, rows: [{ height: 1, cells: [1] }] })[0], b = F.say(s, 'A long caption that would leave the frame', { x: 70, y: 70, width: 220, kind: 'caption', size: 16 });\nif (b.x < 50 || b.y < 50 || b.x + b.w > 350 || b.y + b.h > 250) throw new Error('outside ' + JSON.stringify(b));\ns.render();");
  ok(node("capture.mjs", dir, "--out", path.join(tmp, "words.png")));
});

test("the hand paints uneven gouache, chalk with gaps and a line, the same way every time", () => {
  const dir = page("hand", "const s = await F.createStage({ width: 600, height: 400, seed: 'h', paper: '#ffffff' }), h = hand(s);\nh.ground(s, F.rect(20, 20, 270, 360), ['#6f86a6', '#93a5b8', '#56688f'], { seed: 'a' });\nh.rub(s, F.rect(330, 40, 110, 110), '#204080', { film: 0, seed: 'b' });\nh.subject(s, F.ellipse(480, 280, 80, 70), { color: '#f0e0c0', line: '#a01020', seed: 'c' });\ns.render();"), out = path.join(tmp, "hand.png");
  ok(node("capture.mjs", dir, "--out", out, "--twice")); const { rgb } = readPng(readFileSync(out)), at = (x, y) => [...rgb.subarray((y * 600 + x) * 3, (y * 600 + x) * 3 + 3)];
  const tones = new Set(); for (let y = 60; y < 340; y += 5) for (let x = 60; x < 250; x += 5) tones.add(at(x, y).map((v) => v >> 3).join()); assert.ok(tones.size > 60, "ground has " + tones.size + " tones");
  let bare = 0, solid = 0; for (let y = 50; y < 140; y++) for (let x = 340; x < 430; x++) { const v = at(x, y)[0]; bare += v > 225; solid += v < 110; } assert.ok(bare > 600 && solid > 600, "chalk: " + bare + " bare, " + solid + " solid");
  let red = 0; for (let y = 200; y < 360; y++) for (let x = 390; x < 570; x++) { const [r, g] = at(x, y); red += r > 120 && g < 70; } assert.ok(red > 300, "line: " + red);
});

test("light over blue stays warm, and a hand grows out of its arm in every pose", () => {
  const dir = page("light", "const { mitten } = await import('./engine/hand.js');\nconst s = await F.createStage({ width: 600, height: 400, seed: 'l', paper: '#ffffff' }), h = hand(s);\ns.wash(F.rect(-20, -20, 640, 440), { color: '#4b5e94', family: 0 });\n['#ffe36e', '#f6cf6a', '#f2d024'].forEach((c, i) => h.light(s, F.rect(30 + i * 190, 30, 160, 150), c, { seed: 'l' + i }));\nfor (const pose of ['rest', 'hold', 'point', 'wave']) for (const flip of [false, true]) { const m = mitten([0, 0], [100, 0], { size: 60, pose, flip }), b = F.bounds(m.shape); if (b.x > 5 || b.w < 130 || b.w > 185 || !F.inside(m.shape, 100, 0)) throw new Error(pose + ' is not one arm and hand: ' + JSON.stringify(b)); }\nh.arm(s, [[60, 220], [120, 330], [240, 340]], { color: '#c98a5e', line: '#5a2a1a', sleeve: ['#c4543f'], pose: 'hold' });\nh.arm(s, [[360, 220], [400, 330], [500, 330]], { color: '#c98a5e', line: '#5a2a1a', pose: 'wave' });\ns.render();"), out = path.join(tmp, "light.png");
  ok(node("capture.mjs", dir, "--out", out, "--twice")); const { rgb } = readPng(readFileSync(out));
  let green = 0, all = 0; for (let i = 0; i < 3; i++) for (let y = 60; y < 150; y += 2) for (let x = 60 + i * 190; x < 160 + i * 190; x += 2) { const j = (y * 600 + x) * 3; all++; green += rgb[j + 1] > rgb[j] + 4; } assert.ok(green < all * 0.01, green + " green pixels of " + all);
});

test("a film shows its cuts a quarter second apart, and says where nothing moves", () => {
  const out = path.join(tmp, "joins.png"), said = ok(node("capture.mjs", page("film joins", null, "film"), "--joins", out));
  assert.doesNotMatch(said, /nothing moves/); const { width, height } = readPng(readFileSync(out)); assert.equal(width, 2700); assert.ok(height < 220, "one row for one cut: " + height);
  const still = page("film still", "const s = await F.createStage({ width: 320, height: 180, seed: 'f', paper: '#ffffff' }), a = s.plane('a', { depth: 0 }), b = s.plane('b', { depth: 0 }); a.wash(F.rect(20, 20, 60, 60), { color: '#a03020' }); b.wash(F.rect(20, 20, 60, 60), { color: '#2040a0' });\nconst show = F.scenes(s, { a: { planes: [a] }, b: { planes: [b] } });\ns.loop(show.film([{ scene: 'a', seconds: 1 }, { scene: 'b', seconds: 1 }], { fps: 12 })).play();");
  assert.match(ok(node("capture.mjs", still, "--joins", out)), /nothing moves from 0\.00 s to 1\.00 s[^]*nothing moves from 1\.00 s to 2\.00 s/);
  assert.equal(node("capture.mjs", still, "--joins", out, "--joins-at", "40").status, 1); assert.equal(node("capture.mjs", page("no cuts", null, "loop"), "--joins", out).status, 1);
});

test("keys: before, between, held, lists, and a plain error", () => {
  const list = [[1, 10], [2, 20, "linear"], [3, 40, "hold"], [4, 40]];
  assert.deepEqual([0, 1.5, 2.9, 3, 9].map((t) => keys(t, list)), [10, 15, 20, 40, 40]); assert.deepEqual(keys(0.5, [[0, [0, 10]], [1, [10, 30]]]), [5, 20]);
  assert.throws(() => keys(1.5, [[1, 0], [2, 1, "even"]]), /no easing "even"/);
});

const FILM = (extra = "", red = "#c02020") => "const flat = (color) => (s) => s.wash(F.rect(4, 4, 72, 72), { color, patches: 0, mottle: 0, variation: 0, family: 0 });\nF.film({ width: 200, height: 120, seconds: 2, fps: 12, grain: 0, paper: '#ffffff', cuts: [1], camera: (now) => now < 1 ? {} : { x: 40, y: 60, zoom: 1.2 }, cast: { red: { w: 80, h: 80, paint: flat('" + red + "') }, blue: { w: 80, h: 80, paint: flat('#2030b0') } }, story({ t, put }) { put('red', { x: F.keys(t, [[0, 0], [1, 100, 'linear']]), y: 20 }); " + extra + " } });";
const middle = (file, x, y = 60) => { const { width, rgb } = readPng(readFileSync(file)); return [...rgb.subarray((y * width + x) * 3, (y * width + x) * 3 + 3)]; };

test("film(): a cast painted once and kept, moved by a story, flat with --rough, and only what is looked at is painted", () => {
  const dir = page("a cast", FILM("if (t > 1.5) put('blue', { x: 0, y: 20 });"), "film"), out = path.join(tmp, "cast.png"), go = (...a) => ok(node("capture.mjs", dir, "--out", out, ...a)), kept = () => (existsSync(path.join(dir, "paint")) ? readdirSync(path.join(dir, "paint")).filter((f) => f.endsWith(".png")) : []);
  go("--rough"); assert.deepEqual(kept(), []); const rough = middle(out, 40); assert.ok(rough[0] > 150 && rough[2] < 80, "flat red: " + rough);
  assert.match(go("--frame", "0"), /1 to paint/); assert.equal(kept().length, 1); const red = middle(out, 40); assert.ok(red[0] > 150 && red[2] < 80, "red: " + red); assert.ok(middle(out, 150)[2] > 230, "paper where nothing is");
  assert.doesNotMatch(go("--frame", "6"), /to paint/); assert.ok(middle(out, 100)[0] > 150 && middle(out, 20)[2] > 230, "it moved");
  writeFileSync(path.join(dir, "main.js"), readFileSync(path.join(dir, "main.js"), "utf8").replace("#c02020", "#20a040")); assert.match(go(), /1 to paint/, "a changed drawing is painted again"); assert.ok(middle(out, 40)[1] > 120);
});

test("film(): a stretch of it as MP4, and pages of small frames", { skip: !hasFfmpeg }, () => {
  const dir = page("a stretch", FILM(), "film"), mp4 = path.join(tmp, "part.mp4"), sheet = path.join(tmp, "every.png");
  ok(node("capture.mjs", dir, "--rough", "--part", "0.5,1.5", "--out", mp4)); assert.equal(spawnSync("ffprobe", ["-v", "error", "-count_frames", "-show_entries", "stream=nb_read_frames", "-of", "csv=p=0", mp4], { encoding: "utf8" }).stdout.trim(), "12");
  assert.match(ok(node("capture.mjs", dir, "--rough", "--sheet", sheet, "--sheet-every", "0.0834")), /every-?0?1\.png|every\.png/);
});

test("film(): colour soaks from one drawing into another, from the side it is told", () => {
  const dir = page("soaked", FILM("put('red', { x: 110, y: 20, soak: { name: 'blue', at: 0.5, from: 0, ragged: 0.2, wet: 6 } });").replace("cuts: [1], ", "").replace("camera: (now) => now < 1 ? {} : { x: 40, y: 60, zoom: 1.2 }, ", ""), "film"), out = path.join(tmp, "soaked.png"); ok(node("capture.mjs", dir, "--out", out));
  const a = middle(out, 120), b = middle(out, 180); assert.ok(a[2] > a[0] + 40, "the new colour came in on the left: " + a); assert.ok(b[0] > b[2] + 40, "and has not reached the right: " + b);
});

test("film(): what the story gets wrong is said plainly", () => {
  const fails = (name, extra) => { const r = node("capture.mjs", page(name, FILM(extra), "film"), "--rough", "--out", path.join(tmp, "no.png")); assert.equal(r.status, 1); return r.stderr; };
  assert.match(fails("no such drawing", "put('green');"), /puts "green" at 0\.00 s, which is not in the cast\. Cast: red, blue/); assert.match(fails("no such option", "put('blue', { left: 3 });"), /unknown option "left"/);
});

test("lines from 13 px stay one line, and cream and mustard stay free of green", () => {
  const dir = page("notes", "const s = await F.createStage({ width: 1000, height: 1000, seed: 'n', paper: '#ffffff' });\nfor (const [i, w] of [14, 18, 22].entries()) s.stroke(F.curve([[100, 100 + i * 100], [900, 100 + i * 100]]), { color: '#201510', width: w, wobble: 0, seed: 'l' + i });\ns.wash(F.rect(50, 450, 420, 500), { color: '#f3e6cc', seed: 'c' }); s.wash(F.rect(530, 450, 420, 500), { color: '#d9a520', seed: 'm' });\ns.render();"), out = path.join(tmp, "notes.png"); ok(node("capture.mjs", dir, "--out", out));
  const { width, rgb } = readPng(readFileSync(out)), at = (x, y) => [...rgb.subarray((y * width + x) * 3, (y * width + x) * 3 + 3)];
  for (let i = 0; i < 3; i++) { let ink = 0; for (let x = 200; x < 800; x += 4) for (let y = -4; y <= 4; y += 2) ink += at(x, 100 + i * 100 + y)[0] < 140; assert.ok(ink > 150 * 5 * 0.6, "line " + i + " is broken: " + ink); }
  let green = 0; for (let y = 480; y < 920; y += 4) for (let x = 80; x < 920; x += 4) { const [r, g] = at(x, y); green += g > r + 2; } assert.ok(green < 40, green + " green pixels");
});

test("an outline is a darker shade of the thing's own colour, and lighter only when the thing is nearly black", () => {
  const hue = (c) => { const [, a, b] = toLab(c); return Math.atan2(b, a) * 180 / Math.PI; }, turn = (a, b) => Math.abs(((hue(a) - hue(b) + 540) % 360) - 180);
  for (const c of ["#8a5a3a", "#f3ead6", "#c4543f", "#8fb4d8", "#6f8a4a", "#dfe6ea", "#573426", "#f2cd74"]) { const line = ownLine([c]), [L] = toLab(line); assert.ok(L < 0.47 && L < toLab(c)[0] - 0.09, c + " " + line); assert.ok(turn(c, line) < 48, c + " turned to " + line); }
  assert.ok(toLab(ownLine("#2b2530"))[0] > 0.45); assert.match(ownLine("#888888"), /^#[0-9a-f]{6}$/);
});

test("a Chromium kept by Playwright is found when none is on PATH", { skip: process.platform !== "linux" }, () => {
  const root = path.join(tmp, "pw browsers"), find = () => spawnSync(process.execPath, ["--input-type=module", "-e", "import { findChrome } from " + JSON.stringify(new URL("../skills/daubwright/scripts/lib/browser.mjs", import.meta.url).href) + "; process.stdout.write(findChrome());"], { encoding: "utf8", env: { PATH: "/nowhere", HOME: tmp, PLAYWRIGHT_BROWSERS_PATH: root } }).stdout;
  const put = (...p) => { const f = path.join(root, ...p); mkdirSync(path.dirname(f), { recursive: true }); writeFileSync(f, ""); return f; };
  const shell = put("chromium_headless_shell-1300", "chrome-linux", "headless_shell"); assert.equal(find(), shell);
  put("chromium-999", "chrome-linux", "chrome"); const newer = put("chromium-1200", "chrome-linux64", "chrome"); assert.equal(find(), newer);
  const plain = put("chromium"); assert.equal(find(), plain);
});

test("the ZIP holds the skill folder and nothing else, within its limits", () => {
  const out = path.join(tmp, "daubwright.zip"), r = spawnSync(process.execPath, [path.join(SOURCE, "../../tools/zip.mjs"), out], { encoding: "utf8" });
  assert.match(ok(r), /daubwright\.zip/); const raw = readFileSync(out); assert.equal(raw.readUInt32LE(0), 0x04034b50); assert.ok(raw.includes("daubwright/SKILL.md"));
});

test("poster letters fit their width, wrap, take accents and currency, and name what they cannot paint", () => {
  const h = hand({ width: 1000, height: 1000, seed: "t" }), size = (words, o) => h.letters({ seed: "t" }, words, { x: 50, width: 900, paint: false, ...o });
  for (const ch of "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,!?:;'\"-+=/&()#*$%@€£₹") assert.ok(brushLetters.includes(ch), ch);
  const one = size("jazz night"); assert.ok(Math.abs(one.w - 900) < 1 && one.lines === 1); assert.equal(size("Crème brûlée, it’s 5% off – £3").lines, 1);
  const two = size("one two three four", { size: 200 }); assert.ok(two.lines > 1 && two.w <= 901 && two.h > 400); assert.throws(() => size("नमस्ते"), /no brush form/);
  assert.equal(lettering("IT'S 20% OFF, $5").lines, 1);
});

test("photo-clip names what it cannot do before opening a browser, and paints a still and a reveal", () => {
  const photo = path.join(tmp, "a photo.png"), rgb = Buffer.alloc(320 * 240 * 3); for (let y = 0; y < 240; y++) for (let x = 0; x < 320; x++) rgb.set(Math.hypot(x - 160, y - 120) < 70 ? [226, 170, 140] : [70, 96, 120], (y * 320 + x) * 3); writeFileSync(photo, writePng({ width: 320, height: 240, rgb }));
  const go = (...args) => node("photo-clip.mjs", photo, ...args), no = (match, ...args) => { const r = go(...args); assert.equal(r.status, 2, r.stdout + r.stderr); assert.match(r.stderr, match); };
  no(/--look is gouache/, "--look", "crayola", "--out", "x.png"); no(/--paper is light, dark/, "--paper", "blue", "--out", "x.png"); no(/--accents is a colour/, "--accents", "gold", "--out", "x.png"); no(/--still makes a \.png/, "--still", "--out", "x.gif"); no(/leave them out with --reveal/, "--reveal", "--loop", "--out", "x.gif");
  const still = path.join(tmp, "still photo.png"); ok(go("--look", "watercolor", "--still", "--size", "480", "--out", still)); assert.equal(readPng(readFileSync(still)).width, 480);
  const gif = path.join(tmp, "reveal.gif"); assert.match(ok(go("--reveal", "--seconds", "1", "--fps", "4", "--size", "320", "--out", gif)), /4 frames at 4 a second/); assert.equal(readFileSync(gif).toString("latin1", 0, 6), "GIF89a");
});
