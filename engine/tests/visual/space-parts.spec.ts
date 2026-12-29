import { expect, test, type Page } from "@playwright/test";
import { serveSpace } from "../space/serve.ts";

test.describe.configure({ timeout: 240_000 });
test.use({ hasTouch: true, viewport: { width: 960, height: 600 } });
let server: { url: string; close(): void };
test.beforeAll(async () => { server = await serveSpace(); });
test.afterAll(() => server.close());
const errors: string[] = [];
test.beforeEach(({ page }) => { errors.length = 0; page.on("pageerror", (e) => errors.push(e.message)); page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); }); });
test.afterEach(() => { expect(errors).toEqual([]); });
async function open(page: Page, name: string, capture = true) {
  if (capture) await page.addInitScript(() => { (globalThis as any).__daubwrightCapture = { scale: 1 }; });
  await page.goto(server.url + "/" + name); await page.waitForFunction("window.ready || false", null, { timeout: 200_000 });
  // Pixels of the finished picture after running some code; box limits them to a part of the page.
  await page.evaluate(() => {
    const w = window as any;
    w.grab = (code: string, seconds = 2) => { (0, eval)(code); w.stage.render({ seconds }); if (w.space.plane) { w.__daubwright.render(0); w.__daubwright.render(1); } const s = w.space.plane ? w.stage.canvas : w.space.canvas, c = document.createElement("canvas"); c.width = s.width; c.height = s.height; const x = c.getContext("2d")!; x.drawImage(s, 0, 0); return x.getImageData(0, 0, c.width, c.height); };
    w.differ = (a: ImageData, b: ImageData) => { let n = 0, up = 0; for (let i = 0; i < a.data.length; i += 4) if (Math.abs(a.data[i]! - b.data[i]!) + Math.abs(a.data[i + 1]! - b.data[i + 1]!) + Math.abs(a.data[i + 2]! - b.data[i + 2]!) > 40) { n++; up += i / 4 / a.width; } return { share: n / (a.data.length / 4), row: up / n / a.height }; };
  });
}
const compare = (page: Page, a: string, b: string, t = 2) => page.evaluate(([a, b, t]) => { const w = window as any; return w.differ(w.grab(a), w.grab(b, t)); }, [a, b, t] as [string, string, number]) as Promise<{ share: number; row: number }>;

test("each place has its own ground, and a hidden or unloaded one comes back the same", async ({ page }) => {
  await open(page, "parts");
  expect((await compare(page, "far.visible = true; space.camera.place([10, 5, 16], [14, 0, 0]);", "far.visible = false;")).share).toBeGreaterThan(0.02);
  expect((await compare(page, "far.visible = true;", "far.unload(); under.unload(); space.unload();")).share).toBe(0);
  const r = await page.evaluate(() => { const { space, far, walker } = window as any, before = space.stats.places, code = (f: () => void) => { try { f(); return "none"; } catch (e) { return (e as { code: string }).code; } }; walker.board(far); space.camera.on = far; const stuck = code(() => far.remove()); space.camera.on = space; walker.board(space); far.remove(); (window as any).stage.render(); return { before, stuck, after: space.stats.places, twice: code(() => space.place("under")) }; });
  expect(r).toEqual({ before: 3, stuck: "bad-argument", after: 2, twice: "bad-argument" });
});

test("a bridge carries you only as far as it is painted", async ({ page }) => {
  await open(page, "parts");
  const go = (drawn: number) => page.evaluate((d) => { const { space, bridge, walker } = window as any; bridge.drawn = d; Object.assign(walker, { x: 5, z: 0, y: 0 }); for (let i = 0; i < 400; i++) Object.assign(walker, space.walk(walker, 0.05, 0)); return { x: walker.x, y: walker.y, off: space.walk(walker, 0, 3).z }; }, drawn);
  const none = await go(0), half = await go(6), all = await go(99);
  expect(none.x).toBeLessThan(9); expect(half.x).toBeGreaterThan(10.5); expect(half.x).toBeLessThan(12.5); expect(all.x).toBeGreaterThan(18.5); expect(all.y).toBeGreaterThan(1.3); expect(half.off).toBe(0);
  expect((await compare(page, "space.camera.place([10, 5, 14], [12, 1, 0]); bridge.drawn = 0;", "bridge.drawn = 7;")).share).toBeGreaterThan(0.004);
});

test("rain falls the way it is told, lamps light their own spot, the light changes and ground rises", async ({ page }) => {
  await open(page, "parts");
  const drift = await page.evaluate(() => {
    const w = window as any; w.rain.visible = true; w.space.camera.place([0, 3, 12], [0, 4, 0]);
    // Match the picture a moment later against itself moved up and down.
    const speed = (v: number) => { w.rain.speed = [0, v, 0]; const a = w.grab("", 2), b = w.grab("", 2.02), score = (dy: number) => { let s = 0; for (let y = 40; y < 180; y++) for (let x = 0; x < a.width; x++) s += Math.abs(a.data[(y * a.width + x) * 4]! - b.data[((y + dy) * a.width + x) * 4]!); return s; }; return [-6, -5, -4, -3, -2, 0, 2, 3, 4, 5, 6].reduce((m, d) => (score(d) < score(m) ? d : m), 0); };
    return [speed(5), speed(-5)];
  });
  expect(drift[0]).toBeLessThan(0); expect(drift[1]).toBeGreaterThan(0);
  await page.evaluate("rain.visible = false");
  const lit = await compare(page, "space.air.tone = '#5a6090'; space.camera.place([0, 6, 14], [0, 0, 0]);", "lamp.amount = 1;");
  expect(lit.share).toBeGreaterThan(0.03); expect(lit.share).toBeLessThan(0.5);
  expect((await compare(page, "lamp.amount = 0; space.air.tone = '#ffffff';", "space.air.tone = '#8088c0';")).share).toBeGreaterThan(0.3);
  expect((await compare(page, "space.air.tone = '#ffffff';", "space.land.raise(0, 2, { radius: 4, amount: 2 });")).share).toBeGreaterThan(0.03);
});

test("the pointer finds what is painted, in any place, and goes through what is not", async ({ page }) => {
  await open(page, "parts");
  const r = await page.evaluate(() => {
    const { space, far, under, posts, walker, stage } = window as any, name = (f: any) => f && [f.place.name, f.kind, f.thing === posts[0] ? "post 0" : f.thing === posts[2] ? "post 2" : f.thing === walker ? "walker" : null], at = (p: number[], place: any) => name(space.find(...(space.toScreen(p, place) as [number, number])));
    space.camera.place([8, 6, 20], [8, 0, 0]); stage.render();
    const out = [at([-3, 1, -3], space), at([0, 1.5, 0], far), at([0, 0.6, 0], space), at([3, 0, 3], space), name(space.find(320, 2)), at([-3 + 0.49, 2.4, -3], space)?.[2] ?? null];
    space.camera.on = under; space.camera.place([0, 5, 14], [0, 0, 0]); out.push(at([-4, 0, 3], under));
    return out;
  });
  expect(r).toEqual([["home", "card", "post 0"], ["far", "card", "post 2"], ["home", "figure", "walker"], ["home", "ground", null], null, null, ["under", "ground", null]]);
});

test("rooms sleep until they are clicked or tapped, and only that room wakes", async ({ page }) => {
  await open(page, "rooms", false);
  const spot = (i: number) => page.evaluate((n) => { const { space, rooms, stage } = window as any, [x, y] = space.toScreen([0, 0, 0], rooms[n]), b = stage.canvas.getBoundingClientRect(); return [b.left + (x * b.width) / 960, b.top + (y * b.height) / 600] as [number, number]; }, i), report = () => page.evaluate("__daubwright.report()") as Promise<{ woken: string[]; awake: number[] }>;
  expect((await report()).woken).toEqual([]);
  await page.mouse.click(...(await spot(4))); await expect.poll(async () => (await report()).woken, { timeout: 60_000 }).toEqual(["room4"]);
  await page.touchscreen.tap(...(await spot(8))); await expect.poll(async () => (await report()).woken, { timeout: 60_000 }).toEqual(["room4", "room8"]);
  await expect.poll(async () => (await report()).awake[4], { timeout: 90_000 }).toBe(-1);
  expect((await report()).awake[0]).toBe(0);
});

test("walls get out of the way from every corner", async ({ page }) => {
  await open(page, "rooms");
  const seen = await page.evaluate(() => { const { space, rooms, stage } = window as any; return [0.25, 0.75, 1.25, 1.75].map((q) => { space.camera.isometric([0, 0.6, 0], { span: 15, yaw: q * Math.PI }); stage.render(); const [x, y] = space.toScreen([0, 0, 0], rooms[4]); const f = space.find(x, y); return [f.place.name, Math.hypot(f.at[0], f.at[2]) < 1.9]; }); });
  expect(seen).toEqual(Array(4).fill(["room4", true]));
});

test("a 3D picture is one plane among painted ones and takes part in scenes", async ({ page }) => {
  await open(page, "parts?layered");
  const colour = (code: string) => page.evaluate((c) => { const g = (window as any).grab(c) as ImageData, at = (x: number, y: number) => [...g.data.slice((y * g.width + x) * 4, (y * g.width + x) * 4 + 3)]; return { sky: at(500, 20), front: at(90, 330) }; }, code);
  const solid = await colour("now = { scene: 'solid' }; space.camera.place([0, 5, 14], [0, 0, 0]);"), flat = await colour("now = { scene: 'flat' };");
  expect(Math.hypot(solid.sky[0]! - 0xdf, solid.sky[1]! - 0xe2, solid.sky[2]! - 0xea)).toBeLessThan(6);
  expect(solid.front[0]! - solid.front[2]!).toBeGreaterThan(60); expect(flat.sky[0]! - flat.sky[2]!).toBeGreaterThan(80);
  const draws = await page.evaluate(() => { const w = window as any; w.space.stats.draws = 0; w.stage.render(); return w.space.stats.draws; }); expect(draws).toBe(0);
  const mixed = await compare(page, "now = { scene: 'solid' };", "now = { scene: 'solid', from: 'flat', progress: 0.5, by: 'bloom' };");
  expect(mixed.share).toBeGreaterThan(0.2); expect(mixed.share).toBeLessThan(0.8);
});

test("a small visitor sees a big world, and one sky soaks into the next", async ({ page }) => {
  await open(page, "parts");
  const r = await page.evaluate(() => {
    const { space, walker, stage, K, grab, differ } = window as any, tall = () => { stage.render(); const p = space.toScreen([walker.x, walker.card.y, walker.z]), q = space.toScreen([walker.x, walker.card.y + walker.card.h, walker.z]); return p[1] - q[1]; }, settle = () => { space.camera.place([walker.x, 3, walker.z + 6], [walker.x, 1, walker.z]); for (let i = 0; i < 300; i++) space.camera.follow([walker.x, 0, walker.z], { yaw: 0 }); };
    settle(); const big = tall(), away = space.camera.z - walker.z; walker.size = space.camera.size = 0.1; settle(); const small = tall(), near = space.camera.z - walker.z;
    walker.size = space.camera.size = 1; space.camera.place([0, 3, 12], [0, 6, 0]);
    const strip = (name: string, color: string) => space.paint(name, { w: 600, h: 200 }, (s: any) => s.wash(K.rect(-20, -20, 640, 240), { color, opacity: 1, wobble: 0 })), sky = space.sky(strip("day", "#9fc4d8"), { next: strip("night", "#2b2b50") }), day = grab("");
    const shares = [0.5, 1].map((m) => { sky.mix = m; return differ(day, grab("")).share; });
    return { same: small / big, closer: near / away, half: shares[0] / shares[1], all: shares[1] };
  });
  expect(r.same).toBeGreaterThan(0.9); expect(r.same).toBeLessThan(1.1); expect(r.closer).toBeCloseTo(0.1, 1); expect(r.all).toBeGreaterThan(0.4); expect(r.half).toBeGreaterThan(0.2); expect(r.half).toBeLessThan(0.8);
});
