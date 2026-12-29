import { expect, test } from "@playwright/test";
import { openCode, picture } from "./motion-page.ts";

const start = (w: number, h: number) => `
const stage = await d.createStage({ width: ${w}, height: ${h}, seed: "e", paper: "#ffffff" });
const level = (x, y, w = 1, h = 1) => { const c = stage.canvas, k = new OffscreenCanvas(c.width, c.height).getContext("2d"); k.drawImage(c, 0, 0); const { data } = k.getImageData(x, y, w, h), out = [0, 0, 0]; for (let i = 0; i < data.length; i += 4) for (let j = 0; j < 3; j++) out[j] += data[i + j] / (data.length / 4); return out; };
Object.assign(globalThis, { stage, d, level });
`;
const flat = "{ opacity: 1, wobble: 0, rough: 0, patches: 0, mottle: 0, variation: 0, pooling: 0, seed: 1 }";
const paint = (color: string) => `{ ...${flat}, color: "${color}" }`;
const white = (c: number[]) => Math.min(...c) > 235;
type Level = (x: number, y: number, w?: number, h?: number) => number[];

test("a zoom closes, and every depth is a fresh painting", async ({ page }) => {
  const errors = await openCode(page, start(240, 240) + `
const levels = ["#c04030", "#3050b0"].map((color, i) => ({ hole: { x: 90 + i * 20, y: 80, w: 60 }, paint: (s) => { s.wash(d.rect(-60, -60, 360, 360), ${flat.replace("{", "{ color,")}).contour(d.ellipse(60, 180, 30), { color: "#000000", width: 4, seed: "ring" }); } }));
const z = d.zoom(stage, levels, { plane: stage.plane("z", { depth: 1 }) });
globalThis.z = z; globalThis.bad = (hole) => { try { d.zoom(stage, [{ paint() {}, hole, window: d.ellipse(hole.x + hole.w / 2, hole.y + hole.w / 2, hole.w / 2) }], { plane: stage.plane("bad", { depth: 2 }) }); } catch (e) { return e.message; } };
stage.loop({ seconds: 4, fps: 12, update: ({ phase }) => z.at(phase) });`);
  const see = (phase: number) => page.evaluate((p) => { const g = globalThis as any; g.z.at(p); g.stage.render(); return { all: g.level(0, 0, 240, 240), corner: g.level(4, 4, 20, 20), middle: g.level(96, 86, 6, 6) } as Record<string, number[]>; }, phase);
  const first = await see(0), mid = await see(0.5), near = await see(0.9999);
  expect(first.corner![0]).toBeGreaterThan(first.corner![2]!); expect(first.middle![2], "the next picture shows in the hole").toBeGreaterThan(first.middle![0]!);
  expect(mid.corner![2], "half way the second picture fills the stage").toBeGreaterThan(mid.corner![0]!);
  for (let i = 0; i < 3; i++) expect(Math.abs(first.all![i]! - near.all![i]!)).toBeLessThan(3);
  expect(await page.evaluate(() => (globalThis as any).z.paintings)).toBeGreaterThan(12);
  expect(await page.evaluate(() => (globalThis as any).bad({ x: 60, y: 60, w: 60 }))).toMatch(/cuts off a corner/);
  await page.evaluate(() => window.__daubwright!.render!(17)); const once = await picture(page); await page.evaluate(() => { window.__daubwright!.render!(40); window.__daubwright!.render!(17); }); expect(await picture(page)).toBe(once);
  expect(errors).toEqual([]);
});

test("one colour leaves and returns; the others and the words stay", async ({ page }) => {
  const errors = await openCode(page, start(240, 120) + `
const wall = stage.plane("wall", { depth: 1 }), words = stage.plane("words", { depth: 2 });
wall.wash(d.rect(10, 20, 60, 80), ${paint("#d03828")}).wash(d.rect(90, 20, 60, 80), ${paint("#2858c0")}).wash(d.rect(170, 20, 60, 80), ${paint("#e0a818")});
words.wash(d.rect(30, 50, 20, 20), ${paint("#d03828")});
globalThis.ink = d.pigments(stage, { red: "#d03828", blue: "#2858c0" }, { except: [words], stain: 0 }); stage.loop({ seconds: 1, fps: 12 });`);
  const see = (amounts: object) => page.evaluate((a) => { const g = globalThis as any, l = g.level as Level; g.ink.set(a); window.__daubwright!.render!(0); return { red: l(12, 24, 14, 70), word: l(35, 55, 10, 10), blue: l(100, 30, 40, 60), yellow: l(180, 30, 40, 60) }; }, amounts);
  const all = await see({}), gone = await see({ red: 0 }), both = await see({ blue: 0 }), back = await see({ red: 1, blue: 1 });
  expect(white(all.red)).toBe(false); expect(white(gone.red)).toBe(true); expect(gone.word).toEqual(all.word); expect(gone.blue).toEqual(all.blue);
  expect(white(both.blue)).toBe(true); both.yellow.forEach((v, i) => expect(Math.abs(v - all.yellow[i]!), "a colour with no name stays").toBeLessThan(0.5)); expect(back).toEqual(all);
  expect(await page.evaluate(() => { try { (globalThis as any).ink.set({ green: 1 }); } catch (e: any) { return e.message; } })).toMatch(/no colour "green"/);
  expect(errors).toEqual([]);
});

test("paint leaves an actor and its lines stay; the clip keeps its step", async ({ page }) => {
  const errors = await openCode(page, start(200, 100) + `
const plane = stage.plane("p", { depth: 1 }), box = { w: 80, h: 80 }, pose = (n) => (s) => s.wash(d.rect(15, 15, 50, 50), ${paint("#d03828")}).contour(d.rect(15, 15, 50, 50), { color: "#103080", width: 5, seed: "l" });
globalThis.a = stage.actor({ sheet: { box, anchor: [40, 40], bare: 6, poses: { a: pose(0), b: pose(1) } }, plane, at: [50, 50], clips: { go: { poses: ["a", "b"], holds: 2, repeat: true } } });
globalThis.b = stage.actor({ sheet: { box, anchor: [40, 40], poses: { a: pose(0) } }, plane, at: [150, 50], clips: { go: { poses: ["a"], holds: 1 } } });
globalThis.paint = 1; stage.loop({ seconds: 1, fps: 12, update() { a.paint = globalThis.paint; } });`);
  const see = (paint: number) => page.evaluate((v) => { const g = globalThis as any; g.paint = v; window.__daubwright!.render!(1); window.__daubwright!.render!(0); return { fill: g.level(35, 35, 30, 30), all: g.level(10, 10, 80, 80), other: g.level(110, 10, 80, 80) }; }, paint);
  const full = await see(1), half = await see(0.5), none = await see(0);
  expect(white(full.fill)).toBe(false); expect(white(none.fill)).toBe(true); expect(white(none.all), "the lines are still there").toBe(false); expect(half.fill[1]!).toBeGreaterThan(full.fill[1]! + 15); expect(half.fill[1]!).toBeLessThan(none.fill[1]! - 15);
  expect(none.other).toEqual(full.other); expect(await see(1)).toEqual(full);
  expect(await page.evaluate(() => { const g = globalThis as any; g.b.paint = 0; try { g.stage.render(); } catch (e: any) { return e.message; } finally { g.b.paint = 1; } })).toMatch(/bare steps/);
  await page.evaluate(() => { const g = globalThis as any; g.b.within = g.d.rect(100, 0, 50, 100); g.stage.render(); });
  expect(white(await page.evaluate(() => (globalThis as any).level(156, 30, 14, 40)))).toBe(true); expect(white(await page.evaluate(() => (globalThis as any).level(128, 30, 14, 40)))).toBe(false);
  expect(errors).toEqual([]);
});

test("the camera zooms about the middle by parallax; a picture lies on four corners", async ({ page }) => {
  const errors = await openCode(page, start(200, 200) + `
stage.plane("near", { depth: 1 }).wash(d.rect(80, 80, 40, 40), ${paint("#d03828")}); stage.plane("words", { depth: 2, parallax: 0 }).wash(d.rect(0, 0, 20, 20), ${paint("#2858c0")});
const sheet = stage.layer({ w: 40, h: 40 }); sheet.wash(d.rect(0, 0, 20, 40), ${paint("#2858c0")}).wash(d.rect(20, 0, 20, 40), ${paint("#e0a818")});
globalThis.laid = d.onto(stage, sheet, [[10, 150], [60, 140], [50, 190], [20, 190]], { plane: stage.plane("paper", { depth: 3, parallax: 0 }) }); stage.render();`);
  const l = (x: number, y: number, w = 4, h = 4) => page.evaluate((a) => (globalThis as any).level(...a) as number[], [x, y, w, h]);
  expect(white(await l(66, 98))).toBe(true); expect((await l(22, 165))[2]).toBeGreaterThan(150); expect((await l(46, 165))[0]).toBeGreaterThan(200); expect(white(await l(12, 186))).toBe(true);
  await page.evaluate(() => { const g = globalThis as any; g.stage.camera.zoom = 2; g.stage.render(); });
  expect(white(await l(66, 98))).toBe(false); expect(white(await l(52, 98))).toBe(true); expect(white(await l(26, 6))).toBe(true); expect(white(await l(6, 6))).toBe(false);
  expect(errors).toEqual([]);
});

test("a film opens through a moving shape, and a book shows its pages", async ({ page }) => {
  const errors = await openCode(page, start(200, 100) + `
const red = stage.plane("red", { depth: 1 }), blue = stage.plane("blue", { depth: 1 }); red.wash(d.rect(0, 0, 200, 100), ${paint("#d03828")}); blue.wash(d.rect(0, 0, 200, 100), ${paint("#2858c0")});
const show = d.scenes(stage, { red: { planes: [red] }, blue: { planes: [blue] } });
stage.loop(show.film([{ scene: "red", seconds: 1 }, { scene: "blue", seconds: 1, over: 0.5, by: (t) => d.rect(0, 0, 200 * t, 100) }], { fps: 12, repeat: true }));`);
  const at = (f: number) => page.evaluate((n) => { window.__daubwright!.render!(n); const g = globalThis as any; return [g.level(10, 40, 6, 6), g.level(180, 40, 6, 6)] as number[][]; }, f), isRed = (c: number[]) => c[0]! > c[2]!;
  expect((await at(2)).map(isRed)).toEqual([true, true]); expect((await at(9)).map(isRed)).toEqual([false, true]); expect((await at(17)).map(isRed)).toEqual([false, false]); expect(errors).toEqual([]);

  await page.unrouteAll();
  await openCode(page, start(100, 100) + `const book = stage.pages(["#d03828", "#2858c0"].map((color) => (s) => s.wash(d.rect(0, 0, 100, 100), ${flat.replace("{", "{ color,")}))); globalThis.book = book;`);
  expect(await page.evaluate(() => [window.__daubwright!.kind, window.__daubwright!.frames])).toEqual(["pages", 2]);
  const seen = async (n: number) => isRed(await page.evaluate((p) => { window.__daubwright!.render!(p); return (globalThis as any).level(40, 40, 9, 9) as number[]; }, n));
  expect(await seen(0)).toBe(true); expect(await seen(1)).toBe(false); expect(await seen(0)).toBe(true);
});

test("a world fades to another scene with input held off, and its text is real", async ({ page }) => {
  const errors = await openCode(page, start(200, 100) + `
const one = stage.scene("one", (s) => { s.plane("p", { depth: 1 }).wash(d.rect(0, 0, 200, 100), ${paint("#d03828")}); }), two = stage.scene("two", (s) => { globalThis.built = true; s.plane("p", { depth: 1 }).wash(d.rect(0, 0, 200, 100), ${paint("#2858c0")}); });
const label = stage.text("Read me", { x: 10, y: 10, w: 100, size: 20 }), press = stage.text("Go on", { x: 10, y: 60, w: 80, button: () => { globalThis.clicked = true; } }); globalThis.label = label;
stage.world({ state: { hits: 0 }, actions: { go: ["Space"] }, step(s, input) { if (input.pressed("go")) { s.hits++; if (s.hits === 1) stage.show(two, { fade: 0.5 }).then(() => { globalThis.done = true; }); } }, report: (s) => s });`);
  const run = (n: number, press = false) => page.evaluate(([ticks, p]) => { const h = window.__daubwright!; h.hold = true; if (p) h.press!("go"); h.advance!(ticks as number); if (p) h.release!("go"); return { hits: (h.report!() as any).hits, c: (globalThis as any).level(150, 40, 9, 9) as number[], done: Boolean((globalThis as any).done) }; }, [n, press] as const);
  expect(await page.evaluate(() => (globalThis as any).built)).toBeUndefined();
  expect((await run(1, true)).hits).toBe(1); const mid = await run(14, true); expect(mid.hits, "input waits for the fade").toBe(1); expect(mid.c[0]).toBeGreaterThan(80); expect(mid.c[2]).toBeGreaterThan(80);
  const end = await run(20); expect(end.done || (await run(0)).done).toBe(true); expect(end.c[2]).toBeGreaterThan(end.c[0]! + 80); expect((await run(1, true)).hits).toBe(2);
  await expect(page.getByText("Read me")).toBeVisible(); await page.getByRole("button", { name: "Go on" }).click(); expect(await page.evaluate(() => (globalThis as any).clicked)).toBe(true);
  await page.evaluate(() => { (globalThis as any).label.visible = false; }); await expect(page.getByText("Read me")).toBeHidden(); expect(errors).toEqual([]);
});
