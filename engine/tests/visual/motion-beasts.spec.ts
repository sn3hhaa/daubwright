import { expect, test } from "@playwright/test";
import { openCode } from "./motion-page.ts";

const start = (seed: string, size = "width: 700, height: 300") => `
const stage = await d.createStage({ ${size}, seed: "${seed}", paper: "#ffffff" }), plane = stage.plane("p", { depth: 1 });
const painted = (x, y, w, h) => { const c = stage.canvas, k = new OffscreenCanvas(c.width, c.height).getContext("2d"); k.drawImage(c, 0, 0); const { data } = k.getImageData(x, y, w, h); let n = 0; for (let i = 0; i < data.length; i += 4) if (Math.min(data[i], data[i + 1], data[i + 2]) < 170) n++; return n / (w * h); };
Object.assign(globalThis, { d, stage, plane, painted });
`;

test("a horse and a capybara are painted from the side and from ahead, in every clip", async ({ page }) => {
  const errors = await openCode(page, start("beasts") + `
const cast = [["horse", "side", 180], ["capybara", "side", 480]].map(([build, view, x]) => { const b = d.beast(stage, { build, view, height: 90, boil: 1, clips: ["stand", "walk", "trot", "gallop", ...(build === "capybara" ? ["sit"] : [])] }); return { b, a: stage.actor({ sheet: b.sheet, clips: b.clips, plane, at: [x, 250] }), x }; });
const ahead = d.beast(stage, { build: "horse", view: "front", height: 90, boil: 1 }), front = stage.actor({ sheet: ahead.sheet, clips: ahead.clips, plane, at: [640, 250] });
globalThis.cast = cast; globalThis.front = front;
stage.loop({ seconds: 8, fps: 12, once: true });`);
  const seen = await page.evaluate(() => { const g = globalThis as any, out: Record<string, number> = {}; for (const { b, a, x } of g.cast) for (const clip of Object.keys(b.clips)) { a.play(clip, { restart: true }); g.stage.render(); out[x + clip] = g.painted(x - 60, 150, 120, 100); } out.front = g.painted(600, 120, 80, 130); return out; });
  for (const [name, share] of Object.entries(seen)) { expect(share, name).toBeGreaterThan(0.2); expect(share, name).toBeLessThan(0.95); }
  expect(await page.evaluate(() => { const g = globalThis as any; return g.cast.map((c: any) => c.b.stride.gallop); }).then(([horse, capybara]) => horse > capybara * 1.3), "short legs take short steps").toBe(true);
  const refuse = (o: string) => page.evaluate((code) => { const g = globalThis as any; try { g.d.beast(g.stage, JSON.parse(code)); } catch (e: any) { return e.message; } }, o);
  expect(await refuse('{"build":"sofa","height":90}')).toMatch(/horse, capybara/); expect(await refuse('{"build":"horse","height":90,"view":"front","clips":["sit"]}')).toMatch(/side only/); expect(await refuse('{"build":"horse","height":90,"view":2}')).toMatch(/-0.9 to 0.9/);
  expect(errors).toEqual([]);
});

test("a saved character is the same in a project with another seed, with its lines, paint and clips", async ({ page, context }) => {
  const made = await openCode(page, start("first", "width: 300, height: 200") + `
const b = d.beast(stage, { build: "capybara", height: 70, clips: ["walk"], boil: 2, bare: 3 });
globalThis.text = await (await d.saveCharacter(stage, b)).text(); stage.loop({ seconds: 1, fps: 12, once: true });`);
  const file = await page.evaluate(() => (globalThis as any).text as string);
  const other = await context.newPage(), errors = await openCode(other, start("second", "width: 300, height: 200") + `
const file = ${JSON.stringify(file)}, one = await d.loadCharacter(stage, file); globalThis.one = one;
globalThis.again = await (await d.saveCharacter(stage, one)).text();
globalThis.a = stage.actor({ sheet: one.sheet, clips: one.clips, plane, at: [150, 170] }); stage.loop({ seconds: 2, fps: 8 });
globalThis.bad = async (v) => { try { await d.loadCharacter(stage, v); } catch (e) { return e.message; } };`);
  expect(await other.evaluate(() => (globalThis as any).again as string)).toBe(file);
  expect(await other.evaluate(() => (globalThis as any).one.stride.walk)).toBeGreaterThan(10);
  const full = await other.evaluate(() => (globalThis as any).painted(90, 90, 120, 80)), bare = await other.evaluate(() => { const g = globalThis as any; g.a.paint = 0; g.stage.render(); return g.painted(90, 90, 120, 80); });
  expect(full).toBeGreaterThan(0.3); expect(bare).toBeGreaterThan(0.01); expect(bare).toBeLessThan(full / 2);
  const bad = (v: unknown) => other.evaluate((x) => (globalThis as any).bad(x), v);
  expect(await bad("{}")).toMatch(/not a saved character/); expect(await bad("nonsense")).toMatch(/not a saved character/); expect(await bad({ ...JSON.parse(file), version: 9 })).toMatch(/version 9/); expect(await bad({ ...JSON.parse(file), poses: {} })).toMatch(/missing pose/);
  expect(made).toEqual([]); expect(errors).toEqual([]);
});
