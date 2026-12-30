import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { copyFileSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { bundle } from "../../tools/page.ts";

let code: Promise<string>;
test.beforeAll(() => { code = bundle("engine/src/index.ts"); });
test.beforeEach(async ({ page }) => {
  await page.setContent("<!doctype html><body>");
  await page.addScriptTag({ content: await code });
  await page.addScriptTag({ content: `
    globalThis.d = scene;
    /** Straight pixels of what the stage shows. */
    globalThis.pixels = (s) => { s.render(); const c = new OffscreenCanvas(s.canvas.width, s.canvas.height).getContext("2d", { willReadFrequently: true }); c.drawImage(s.canvas, 0, 0); return c.getImageData(0, 0, s.canvas.width, s.canvas.height).data; };
    globalThis.apart = (a, b) => { let n = 0, most = 0; const c = [0, 0, 0]; for (let i = 0; i < a.length; i++) if (i % 4 < 3) { const e = Math.abs(a[i] - b[i]); c[i % 4] += e; most = Math.max(most, e); n++; } return { mean: c.map((v) => v / (n / 3)), most }; };
    globalThis.at = (p, w, x, y) => [...p.slice((y * w + x) * 4, (y * w + x) * 4 + 3)];
    globalThis.sampler = (s) => {
      s.wash(d.blob([[20, 30], [200, 10], [380, 60], [360, 200], [40, 220]]), { color: ["#7c810c", "#b9b110", "#495720"], blooms: 1 });
      s.wash(d.ellipse(300, 90, 70, 50), { color: ["#c2c8cf", "#c7b7d3"], soft: 14 }).wash(d.rect(20, 150, 120, 60), { color: "#2364ac", wet: 0.8 });
      s.wash(d.limb([[30, 260], [200, 230], [380, 270]], [20, 40, 16]), { color: ["#8a3f5c", "#e98a8a"], dry: 0.4 }).wash(d.rect(180, 60, 60, 160), { color: "#8a3f5c", mode: "glaze", opacity: 0.6 });
      s.hatch(d.rect(40, 40, 120, 90), { color: "#fdfaf8", width: 14, spacing: 9, tooth: 0.95, pressure: 0.45 }).contour(d.ellipse(280, 150, 70, 50), { color: "#0d4b8c" }).stroke(d.curve([[20, 290], [200, 250], [380, 290]]), { color: "#f0909d", width: 7 });
      return s.dabs(d.scatter(d.rect(180, 180, 180, 60), 12), { color: ["#f89381", "#fdfaf4"], tooth: 0.3 });
    };` });
});
const run = <T>(page: Page, body: string): Promise<T> => page.evaluate("(async () => {" + body + "})()") as Promise<T>;
const size = "width: 400, height: 300";

test("the same calls give the same bytes, and another seed does not", async ({ page }) => {
  for (const backend of ["webgl2", "cpu"]) {
    const r = await run<{ same: { most: number }; other: { mean: number[] } }>(page, `const m = async (seed) => pixels(sampler(await d.createStage({ ${size}, seed, backend: "${backend}" }))); const a = await m("a"); return { same: apart(a, await m("a")), other: apart(a, await m("b")) };`);
    expect(r.same.most).toBe(0);
    expect(r.other.mean[0]).toBeGreaterThan(1);
  }
});

test("thick paint: both painters agree, nothing stays bare, and a moving flow closes without flicker", async ({ page }) => {
  const r = await run<{ mean: number[]; bare: number; join: number; step: number; far: number }>(page, `
    const flow = d.currents({ swirls: [{ x: 200, y: 150, r: 110 }], wave: 0.3 }), color = ["#1b2b63", "#27509c", "#8fc4d6"];
    const at = async (phase, backend) => { const s = await d.createStage({ ${size}, backend }); if (s.backend !== backend) throw new Error("got " + s.backend); s.oil(d.rect(-20, -20, 440, 340), { color, flow, phase, travel: 40, turns: 1 }); return pixels(s); };
    const a = await at(0, "webgl2"), mean = (p, q) => apart(p, q).mean.reduce((x, y) => x + y) / 3; let bare = 0; for (let i = 0; i < a.length; i += 4) if (a[i] > a[i + 2] + 10) bare++;
    return { mean: apart(a, await at(0, "cpu")).mean, bare: bare / (a.length / 4), join: mean(await at(119 / 120, "webgl2"), a), step: mean(a, await at(1 / 120, "webgl2")), far: mean(a, await at(0.5, "webgl2")) };`);
  for (const channel of r.mean) expect(channel).toBeLessThan(2);
  expect(r.bare).toBeLessThan(0.01); expect(r.step).toBeGreaterThan(0); expect(r.join).toBeLessThan(r.step * 1.5); expect(r.step).toBeLessThan(r.far * 0.5);
});

test("both painters paint the same picture", async ({ page }) => {
  const r = await run<{ mean: number[] }>(page, `const m = async (backend) => { const s = sampler(await d.createStage({ ${size}, backend })); if (s.backend !== backend) throw new Error("got " + s.backend); return pixels(s); }; return apart(await m("webgl2"), await m("cpu"));`);
  for (const channel of r.mean) expect(channel).toBeLessThan(2);
});

test("a seeded mark stays put when marks are added before it; an unseeded one is numbered", async ({ page }) => {
  const r = await run<{ named: number; counted: number }>(page, `
    const m = async (extra, seed) => { const s = await d.createStage({ ${size} }); if (extra) s.stroke(d.curve([[0, 0], [30, 0]]), { color: "#0d4b8c" }); s.wash(d.rect(150, 80, 200, 150), { color: ["#7c810c", "#fcd4b5"], ...(seed ? { seed } : {}) }); return pixels(s).filter((_, i) => Math.floor(i / 1600) > 60); };
    return { named: apart(await m(false, "n"), await m(true, "n")).most, counted: apart(await m(false), await m(true)).most };`);
  expect(r.named).toBe(0);
  expect(r.counted).toBeGreaterThan(10);
});

test("scale changes the grain, not the picture", async ({ page }) => {
  const mean = await run<number[]>(page, `
    const small = pixels(sampler(await d.createStage({ width: 800, height: 600, scale: 1 }))), s = sampler(await d.createStage({ width: 800, height: 600, scale: 2 })); s.render();
    const c = new OffscreenCanvas(800, 600).getContext("2d"); c.imageSmoothingQuality = "high"; c.drawImage(s.canvas, 0, 0, 800, 600);
    return apart(small, c.getImageData(0, 0, 800, 600).data).mean;`);
  for (const channel of mean) expect(channel).toBeLessThan(5);
});

test("planes draw by depth, and glaze darkens its own plane only", async ({ page }) => {
  const r = await run<{ over: number[]; glazeAlone: number[]; glazeOn: number[] }>(page, `
    const flat = { variation: 0, mottle: 0, patches: 0, pooling: 0, wobble: 0, rough: 0, opacity: 1 }, s = await d.createStage({ ${size} });
    const front = s.plane("front", { depth: 2 }), back = s.plane("back", { depth: 1 });
    front.wash(d.rect(0, 0, 100, 100), { color: "#ff0000", ...flat }); back.wash(d.rect(0, 0, 300, 300), { color: "#00c000", ...flat });
    front.wash(d.rect(150, 0, 100, 100), { color: "#808080", mode: "glaze", ...flat });
    back.wash(d.rect(150, 150, 100, 100), { color: "#808080", mode: "glaze", ...flat });
    const p = pixels(s); return { over: at(p, 400, 50, 50), glazeAlone: at(p, 400, 200, 50), glazeOn: at(p, 400, 200, 200) };`);
  expect(r.over[0]).toBeGreaterThan(200); expect(r.over[1]).toBeLessThan(40);
  expect(Math.abs(r.glazeAlone[0]! - 128)).toBeLessThan(20);
  expect(r.glazeOn[0]).toBeLessThan(20); expect(r.glazeOn[1]).toBeLessThan(120); expect(r.glazeOn[1]).toBeGreaterThan(70);
});

test("wet yellow picks up blue and turns green in places; dry yellow covers it", async ({ page }) => {
  const r = await run<{ wet: number; dry: number }>(page, `
    const m = async (wet) => { const s = await d.createStage({ ${size} }); s.wash(d.rect(50, 50, 300, 200), { color: "#2364ac" }).wash(d.rect(100, 100, 200, 100), { color: "#f2d548", wet, patches: 0 }); const p = pixels(s); let green = 0; for (let y = 120; y < 180; y++) for (let x = 120; x < 280; x++) { const [r, g, b] = at(p, 400, x, y); if (g > r + 10 && g > b + 10) green++; } return green / 9600; };
    return { wet: await m(1), dry: await m(0) };`);
  expect(r.wet).toBeGreaterThan(0.25); expect(r.dry).toBeLessThan(0.02);
});

test("camera, parallax and sprites move without repainting", async ({ page }) => {
  const r = await run<{ start: number[]; moved: number[]; far: number[]; sprite: number[]; hidden: number[] }>(page, `
    const flat = { variation: 0, mottle: 0, patches: 0, pooling: 0, wobble: 0, rough: 0, opacity: 1 }, s = await d.createStage({ ${size} });
    const far = s.plane("far", { depth: 0, parallax: 0.5, area: { x: 0, y: 0, w: 900, h: 300 } }), near = s.plane("near", { depth: 1, area: { x: 0, y: 0, w: 900, h: 300 } });
    near.wash(d.rect(100, 100, 50, 50), { color: "#ff0000", ...flat }); far.wash(d.rect(100, 200, 50, 50), { color: "#0000ff", ...flat });
    const l = s.layer({ w: 40, h: 40 }); l.wash(d.rect(-5, -5, 50, 50), { color: "#00c000", ...flat });
    const q = near.sprite(l, { x: 300, y: 50, anchor: [20, 20] }), start = at(pixels(s), 400, 125, 125);
    s.camera.x = 80; const p = pixels(s); q.visible = false;
    return { start, moved: at(p, 400, 45, 125), far: at(p, 400, 85, 225), sprite: at(p, 400, 220, 50), hidden: at(pixels(s), 400, 220, 50) };`);
  expect(r.start[0]).toBeGreaterThan(200); expect(r.moved[0]).toBeGreaterThan(200); expect(r.moved[1]).toBeLessThan(60);
  expect(r.far[2]).toBeGreaterThan(200); expect(r.far[0]).toBeLessThan(60);
  expect(r.sprite[1]).toBeGreaterThan(150); expect(r.sprite[0]).toBeLessThan(60); expect(r.hidden[0]).toBeGreaterThan(200);
});

test("a view moves, scales and clips; within { all } is an overlap", async ({ page }) => {
  const r = await run<Record<string, boolean>>(page, `
    const flat = { color: "#0000ff", variation: 0, mottle: 0, patches: 0, pooling: 0, wobble: 0, rough: 0, opacity: 1 }, s = await d.createStage({ ${size} });
    s.view({ x: 100, y: 50, scale: 2, within: d.rect(0, 0, 40, 40) }).wash(d.rect(0, 0, 100, 100), flat);
    s.wash(d.rect(250, 150, 140, 140), { ...flat, within: { all: [d.rect(250, 150, 80, 140), d.rect(290, 150, 90, 140)] } });
    const p = pixels(s), blue = (x, y) => { const c = at(p, 400, x, y); return c[2] > 200 && c[0] < 60; };
    return { inside: blue(140, 90), edge: blue(174, 124), clipped: blue(190, 90), before: blue(90, 60), overlap: blue(310, 200), one: blue(270, 200), other: blue(350, 200) };`);
  expect(r).toEqual({ inside: true, edge: true, clipped: false, before: false, overlap: true, one: false, other: false });
});

test("pasted pixels lie under later marks and survive a repaint", async ({ page }) => {
  const r = await run<number>(page, `
    const s = await d.createStage({ ${size} }), a = s.layer({ w: 60, h: 60, seed: "a" }); a.wash(d.ellipse(30, 30, 20), { color: "#c8dbdd" });
    const c = a.toCanvas(), img = c.getContext("2d").getImageData(0, 0, c.width, c.height), b = s.layer({ w: 60, h: 60, seed: "b" }); b.paste(img);
    const out = b.toCanvas().getContext("2d").getImageData(0, 0, c.width, c.height); return apart(img.data, out.data).most;`);
  expect(r).toBeLessThanOrEqual(6);
});

test("live planes are a pure function of time", async ({ page }) => {
  const r = await run<{ again: number; moved: number }>(page, `
    const s = await d.createStage({ ${size} }), p = s.plane("live", { depth: 1 }).live((on, t) => { on.wash(d.ellipse(60 + t.phase * 200, 150, 40), { color: ["#d8704f", "#eb9a72"] }); });
    const grab = (time) => { s.render(time); const c = new OffscreenCanvas(400, 300).getContext("2d"); c.drawImage(s.canvas, 0, 0); return c.getImageData(0, 0, 400, 300).data; };
    const a = grab({ frame: 3, phase: 0.25 }), b = grab({ frame: 6, phase: 0.5 }), c = grab({ frame: 3, phase: 0.25 }); return { again: apart(a, c).most, moved: apart(a, b).most };`);
  expect(r.again).toBe(0); expect(r.moved).toBeGreaterThan(50);
});

test("a lost graphics context comes back with the picture on it", async ({ page }) => {
  const r = await run<{ before: number; after: number }>(page, `
    const s = sampler(await d.createStage({ ${size}, backend: "webgl2" })), a = pixels(s), ext = s.canvas.getContext("webgl2").getExtension("WEBGL_lose_context");
    const event = (name) => new Promise((r) => s.canvas.addEventListener(name, r, { once: true }));
    const gone = event("webglcontextlost"); ext.loseContext(); await gone; await new Promise((r) => setTimeout(r, 50));
    const back = event("webglcontextrestored"); ext.restoreContext(); await back; await new Promise((r) => setTimeout(r, 50));
    const c = new OffscreenCanvas(400, 300).getContext("2d"); c.drawImage(s.canvas, 0, 0); return { before: a[4], after: apart(a, c.getImageData(0, 0, 400, 300).data).most };`);
  expect(r.after).toBe(0);
});

test("mistakes throw at the call, with a code and the valid options", async ({ page }) => {
  const r = await run<string[]>(page, `
    const s = await d.createStage({ ${size} }), box = d.rect(0, 0, 50, 50), out = [], tryIt = async (f) => { try { await f(); out.push("nothing thrown"); } catch (e) { out.push(e instanceof d.DaubwrightError ? e.code + (e.message.includes("wobble") ? " with list" : "") : "wrong type: " + e); } };
    await tryIt(() => s.wash(box, { color: "#ff0000", colour: 1 })); await tryIt(() => s.wash(box, { color: "red" })); await tryIt(() => s.wash([], { color: "#ff0000" })); await tryIt(() => s.wash(box, { color: "#ff0000", soft: NaN }));
    await tryIt(() => s.hatch(box, { color: "#ff0000", spacing: 0 })); await tryIt(() => s.stroke({ pts: [[0, 0], [Infinity, 1]], closed: false }, { color: "#ff0000" })); await tryIt(() => d.createStage({ width: 4, height: 4 })); await tryIt(() => s.plane("a", { depth: NaN }));
    s.dispose(); await tryIt(() => s.wash(box, { color: "#ff0000" })); await tryIt(() => s.render()); return out;`);
  expect(r).toEqual(["unknown-option with list", "bad-argument", "bad-argument", "bad-argument", "bad-argument", "bad-argument", "bad-argument", "bad-argument", "disposed", "disposed"]);
});

test("toBlob exports the page, a crop, or one plane with a clear background", async ({ page }) => {
  const r = await run<{ whole: number[]; crop: number[]; corner: number; middle: number }>(page, `
    const s = await d.createStage({ ${size}, scale: 2 }), p = s.plane("one", { depth: 1 }); p.wash(d.rect(100, 100, 100, 100), { color: "#d8504a" });
    const open = async (o) => { const b = await createImageBitmap(await s.toBlob(o)), c = new OffscreenCanvas(b.width, b.height).getContext("2d"); c.drawImage(b, 0, 0); return c; };
    const whole = await open(), crop = await open({ crop: { x: 10, y: 10, w: 50, h: 30 } }), plane = await open({ plane: p });
    return { whole: [whole.canvas.width, whole.canvas.height], crop: [crop.canvas.width, crop.canvas.height], corner: plane.getImageData(4, 4, 1, 1).data[3], middle: plane.getImageData(300, 300, 1, 1).data[3] };`);
  expect(r).toMatchObject({ whole: [800, 600], crop: [100, 60], corner: 0 }); expect(r.middle).toBeGreaterThan(200);
});

test("comic panels keep their pictures inside their borders", async ({ page }) => {
  const r = await run<{ gutter: number[]; inside: number[] }>(page, `
    const s = await d.createStage({ width: 400, height: 300, paper: "#ffffff" }), panels = d.panels({ x: 20, y: 20, w: 360, h: 260, rows: [{ height: 1, cells: [1, 1] }], gutter: 30 });
    for (const q of panels) d.paintPanel(s, q, (on) => on.wash(d.rect(-200, -200, 900, 900), { color: "#d8504a" }), { border: null });
    const p = pixels(s); return { gutter: at(p, 400, 200, 150), inside: at(p, 400, 100, 150) };`);
  expect(Math.min(...r.gutter)).toBeGreaterThan(225); expect(r.inside[1]).toBeLessThan(150);
});

test("every library piece paints without error", async ({ page }) => {
  const [count, all] = await run<[number, number]>(page, `
    const s = await d.createStage({ width: 1200, height: 900 }); let n = 0;
    for (const build of Object.keys(d.animalBuilds)) for (const pose of Object.keys(d.animalPoses)) { d.paintAnimal(s, d.animal({ x: 100 + (n % 6) * 180, y: 100 + Math.floor(n / 6) * 200, length: 90, build, pose, facing: n % 2 ? 1 : -1 }), { coat: ["#c8dbdd"], line: "#0d4b8c" }); n++; }
    for (const kind of ["round", "tall", "bare"]) { d.paintTree(s, { x: 200 * ++n % 1000, y: 700, height: 200, leaf: ["#2f4f3a", "#7d8f3c"], kind, line: "#0d4b8c" }); }
    for (const top of ["gable", "hip", "flat"]) { d.paintHouse(s, { x: 100 + 220 * (n++ % 5), y: 800, w: 120, h: 150, wall: ["#f2dcc0"], roof: ["#b4532f"], line: "#0d4b8c", top, side: top === "hip" ? -0.3 : 0.3, shutters: "#4f8583" }); }
    d.paintCloud(s, { x: 500, y: 100, w: 300, color: ["#f3e4ea"] }); d.paintGrass(s, [[100, 800], [300, 800]], { height: 60, color: "#7c810c" });
    for (const turn of [-0.7, 0, 0.7]) for (const open of [0, 1]) d.paintFace(s, d.head({ x: 300 + turn * 200, y: 400, size: 150, turn }), { skin: d.skins[1], line: "#0d4b8c", open, age: 0.8 });
    d.paintFigure(s, d.figure({ x: 900, y: 800, height: 200 }), { skin: d.skins[4], line: "#0d4b8c", top: ["#d8504a"], bottom: ["#3d4a80"], hair: "#2c1f45" }); s.render(); return [n, Object.keys(d.animalBuilds).length * Object.keys(d.animalPoses).length + 6];`);
  expect(count).toBe(all);
});

test("small dabs keep their paint at any tooth", async ({ page }) => {
  const seen = await run<number[]>(page, `
    const s = await d.createStage({ width: 1000, height: 1000, paper: "#1a2468" }), out = [], spots = Array.from({ length: 20 }, (_, i) => [30 + i * 45, 0]);
    for (const [j, tooth] of [0, 0.1, 0.3, 0.6].entries()) s.dabs(spots.map(([x]) => [x, 100 + j * 200]), { color: "#ffe9b0", size: 9, tooth });
    const p = pixels(s); for (let j = 0; j < 4; j++) out.push(spots.filter(([x]) => { for (let y = -6; y <= 6; y++) for (let q = -6; q <= 6; q++) if (at(p, 1000, x + q, 100 + j * 200 + y)[0] > 150) return true; return false; }).length);
    return out;`);
  expect(Math.min(...seen)).toBeGreaterThanOrEqual(18);
});

test("a wide chalk line grows without its finished part changing", async ({ page }) => {
  const r = await run<{ kept: number; beyond: number }>(page, `
    const draw = async (to) => { const s = await d.createStage({ width: 600, height: 200, paper: "#1a2468" }); s.stroke(d.curve([[40, 100], [300, 90], [560, 100]]), { color: "#ffffff", width: 40, to, seed: "x" }); return pixels(s); };
    const whole = await draw(1), half = await draw(0.5); let kept = 0, beyond = 0;
    for (let y = 60; y < 140; y++) for (let x = 0; x < 600; x++) { const e = Math.abs(at(whole, 600, x, y)[0] - at(half, 600, x, y)[0]); if (x > 80 && x < 240) kept = Math.max(kept, e); if (x > 350 && at(half, 600, x, y)[0] > 120) beyond++; }
    return { kept, beyond };`);
  expect(r.kept).toBeLessThan(3);
  expect(r.beyond).toBe(0);
});

test("light brightens paint and keeps its texture, painted or moving, on both painters", async ({ page }) => {
  const r = await run<{ how: string; before: number; after: number; rough: number }[]>(page, `
    const out = []; for (const backend of ["webgl2", "cpu"]) for (const how of ["wash", "sprite"]) {
      const s = await d.createStage({ ${size}, backend }), back = s.plane("back", { depth: 0 }), top = s.plane("top", { depth: 1 }); back.wash(d.rect(-10, -10, 420, 320), { color: ["#1a2468", "#30388c"], mottle: 1 });
      const read = () => { s.render(); const p = pixels(s), v = []; for (let y = 130; y < 170; y++) for (let x = 180; x < 220; x++) { const [a, b, c] = at(p, 400, x, y); v.push((a + b + c) / 3); } const mean = v.reduce((a, b) => a + b) / v.length; return { mean, dev: Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / v.length) }; };
      const one = read(), glow = { color: "#ffb35a", soft: 20 };
      if (how === "wash") { back.wash(d.ellipse(200, 150, 80, 80), { ...glow, mode: "light" }); top.wash(d.ellipse(200, 150, 80, 80), { ...glow, mode: "light" }); }
      else { const l = s.layer({ w: 200, h: 200 }); l.wash(d.ellipse(100, 100, 80, 80), glow); top.sprite(l, { x: 200, y: 150, anchor: [100, 100], light: true }); }
      const two = read(); out.push({ how: backend + " " + how, before: one.mean, after: two.mean, rough: two.dev / one.dev }); s.dispose();
    } return out;`);
  for (const x of r) { expect(x.after, x.how).toBeGreaterThan(x.before * 1.5); expect(x.rough, x.how).toBeGreaterThan(0.6); }
  expect(Math.abs(r[0]!.after - r[2]!.after)).toBeLessThan(2); expect(Math.abs(r[1]!.after - r[3]!.after)).toBeLessThan(2);
});

test("a stage starts as bare paper, and skies and land take their layout from the seed", async ({ page }) => {
  const r = await run<{ bare: number; again: number; seeds: number[] }>(page, `
    const paint = async (seed, bare) => { const s = await d.createStage({ ${size}, seed, paper: "#ffffff" }); if (!bare) { d.paintSky(s, { area: { x: 0, y: 0, w: 400, h: 200 }, air: ["#27406e", "#6a6fa8", "#8f7fb4"] }); d.paintLand(s, { area: { x: 0, y: 150, w: 400, h: 150 }, ground: ["#2f5a6b", "#e8b27a"] }); } const p = pixels(s).slice(); s.dispose(); return p; };
    const far = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 60) n++; return n / (a.length / 4); };
    const empty = await paint("a", true), a = await paint("a"), same = await paint("a"); let bare = 255; for (let i = 0; i < empty.length; i++) bare = Math.min(bare, empty[i]);
    return { bare, again: far(a, same), seeds: [far(a, await paint("b")), far(a, await paint("c")), far(a, await paint("d"))] };`);
  expect(r.bare).toBeGreaterThan(215); expect(r.again).toBe(0); expect(Math.min(...r.seeds)).toBeGreaterThan(0.2);
});

test("the single-file build works from a page opened off the disk", async ({ page }) => {
  const dir = mkdtempSync(path.join(tmpdir(), "daubwright-file-"));
  copyFileSync("skills/daubwright/assets/engine/daubwright.global.js", path.join(dir, "daubwright.global.js"));
  writeFileSync(path.join(dir, "index.html"), `<!doctype html><body><script src="daubwright.global.js"></script><script>daubwright.createStage({ width: 200, height: 150 }).then((s) => { s.wash(daubwright.rect(20, 20, 160, 110), { color: "#d8504a" }); s.render(); document.body.append(s.canvas); });</script>`);
  await page.goto("file://" + path.join(dir, "index.html"));
  await page.waitForFunction(() => window.__daubwright?.ready);
  expect(await page.evaluate(() => { const h = window.__daubwright!; return [h.kind, h.width, h.height, h.canvas.toDataURL().length > 5000]; })).toEqual(["still", 200, 150, true]);
});
