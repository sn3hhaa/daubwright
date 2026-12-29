import { expect, test, type Page } from "@playwright/test";
import { serveSpace } from "../space/serve.ts";

test.describe.configure({ timeout: 240_000 });
test.use({ hasTouch: true, viewport: { width: 640, height: 400 } });
let server: { url: string; close(): void };
test.beforeAll(async () => { server = await serveSpace(); });
test.afterAll(() => server.close());

const faults = new WeakMap<Page, string[]>();
async function open(page: Page, name: string, capture = false) {
  const errors: string[] = [];
  faults.set(page, errors);
  page.on("pageerror", (e) => errors.push(e.message)); page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  if (capture) await page.addInitScript(() => { (globalThis as any).__daubwrightCapture = { scale: 1 }; });
  await page.goto(server.url + "/" + name);
  await page.waitForFunction("window.ready || false", null, { timeout: 200_000 });
}
test.afterEach(({ page }) => { expect(faults.get(page) ?? []).toEqual([]); });
const report = (page: Page) => page.evaluate("__daubwright.report()") as Promise<{ x: number; z: number; look: number; opened: number }>;
/** Share of pixels that differ clearly between two states of the same page. */
const changed = (page: Page, before: string, after: string) => page.evaluate(([a, b]) => {
  const w = window as any, grab = () => { w.stage.render({ seconds: 2 }); const c = document.createElement("canvas"), s = w.space.canvas; c.width = s.width; c.height = s.height; const x = c.getContext("2d")!; x.drawImage(s, 0, 0); return x.getImageData(0, 0, c.width, c.height).data; };
  (0, eval)(a!); const p = grab(); (0, eval)(b!); const q = grab();
  let n = 0;
  for (let i = 0; i < p.length; i += 4) if (Math.abs(p[i]! - q[i]!) + Math.abs(p[i + 1]! - q[i + 1]!) + Math.abs(p[i + 2]! - q[i + 2]!) > 40) n++;
  return n / (p.length / 4);
}, [before, after]);

test("marks stay on their own piece of ground when the camera moves", async ({ page }) => {
  await open(page, "swim", true);
  const views = [{}, { from: [[0, 3.4, 12], [1, 0, 0]], to: [[0.1, 3.3, 11.4], [1, 0, 0]] }, { from: [[0, 3.4, 12], [1, 0, 0]], to: [[0, 3.4, 12], [1.25, 0, 0]] }];
  for (const view of views) for (const detail of [true, false]) {
    const r = await page.evaluate((o) => (window as any).swim(o), { ...view, detail }) as { windows: number; groundMovedPx: number; slip90Px: number; slippedOver1Px: number };
    expect(r.windows).toBeGreaterThan(100); expect(r.groundMovedPx).toBeGreaterThan(8); expect(r.slip90Px).toBeLessThanOrEqual(1); expect(r.slippedOver1Px).toBeLessThan(0.03);
  }
  const control = await page.evaluate(() => (window as any).swim({ detail: false, method: "screen" })) as { slippedOver1Px: number };
  expect(control.slippedOver1Px).toBeGreaterThan(0.8);
});

test("the starter is walked with keys, mouse and touch", async ({ page }) => {
  const errors: string[] = [];
  faults.set(page, errors); page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(server.url + "/starter"); await page.waitForFunction("window.__daubwright?.ready", null, { timeout: 200_000 });
  const start = await report(page), slow = { timeout: 90_000 };
  await page.keyboard.down("KeyW"); await expect.poll(async () => start.z - (await report(page)).z, slow).toBeGreaterThan(1.2); await page.keyboard.up("KeyW");
  const walked = await report(page);
  await page.mouse.move(300, 150); await page.mouse.down(); await page.mouse.move(420, 160, { steps: 6 });
  await expect.poll(async () => (await report(page)).look, slow).toBeLessThan(walked.look - 0.3); await page.mouse.up();
  await page.waitForTimeout(1500);
  for (const [tap, x, y] of [["mouse", 180, 300], ["touch", 470, 300]] as const) {
    const from = await report(page);
    if (tap === "mouse") await page.mouse.click(x, y); else await page.touchscreen.tap(x, y);
    await expect.poll(async () => { const r = await report(page); return Math.hypot(r.x - from.x, r.z - from.z); }, slow).toBeGreaterThan(0.6);
  }
});

test("the place answers: mist opens, pins rise, reeds part, walls and edges stop you", async ({ page }) => {
  await open(page, "place", true);
  const look = "space.camera.place([-6, 4, 14], [-6, 0.5, 2]);", all = (c: string, v: number) => "space.trace.fill('" + c + "', " + v + ");", zero = ["clear", "bloom", "press"].map((c) => all(c, 0)).join("");
  expect(await changed(page, look + zero, "")).toBe(0);
  expect(await changed(page, look + zero, all("clear", 1))).toBeGreaterThan(0.05);
  expect(await changed(page, look + zero, all("bloom", 1))).toBeGreaterThan(0.0005);
  expect(await changed(page, look + zero, "for (let x = -14; x < 4; x += 2) for (let z = 0; z < 9; z += 2) space.trace.stamp('press', x + z % 3, z, { radius: 1.2 });")).toBeGreaterThan(0.002);
  const [tower, rim] = await page.evaluate(() => { const s = (window as any).space, go = (p: { x: number; z: number }, dx: number, dz: number) => { for (let i = 0; i < 900; i++) p = s.walk(p, dx, dz, { climb: 9 }); return { ...p, on: s.land.contains(p.x, p.z) }; }; return [go({ x: 7, z: 2 }, 0, -0.05), go({ x: 0, z: 5 }, 0, 0.05)]; });
  expect(Math.hypot(tower.x - 7, tower.z + 5)).toBeGreaterThan(2.3); expect(rim.on).toBe(true); expect(rim.z).toBeLessThan(24);
});

test("everything on the ground goes with it when it moves, and the sky and outer mist do not", async ({ page }) => {
  await open(page, "place", true);
  const move = "Object.assign(space.frame, { x: 3, y: 5, z: -2, yaw: 0.4, pitch: 0.1, roll: -0.08 });", still = "Object.assign(space.frame, { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0 });";
  // Riding, with sky and outer mist away and haze level: a rigid move must not change a single picture element.
  await page.evaluate(() => { const s = (window as any).space; const { sea } = window as any; s.dome = null; sea.visible = false; s.air.low.density = 0; s.trace.fill("clear", 0); s.camera.place([-6, 4, 14], [4, 1, -3]); });
  expect(await changed(page, still, move)).toBeLessThan(0.002);
  // Watching from outside, the same move must show.
  await page.evaluate(() => { const { space, sea } = window as any, c = space.camera; c.on = sea; c.place([-20, 9, 40], [0, 0, 0]); });
  expect(await changed(page, still, move)).toBeGreaterThan(0.1);
  const r = await page.evaluate(() => {
    const { space: s, walker, stage } = window as any, before = s.land.at(0, 5);
    s.camera.on = s; s.camera.place([-4, 5, 12], [0, 1, 4]); s.land.swell = [{ amount: 0.5, length: 40, angle: 0.3, phase: 0.2 }]; stage.render();
    const q = s.toScreen([walker.x, s.land.at(walker.x, walker.z), walker.z]), p = s.pick(q[0], q[1]);
    return { lifted: s.land.at(0, 5) - before, miss: Math.hypot(p[0] - walker.x, p[2] - walker.z) };
  });
  expect(Math.abs(r.lifted)).toBeGreaterThan(0.05); expect(r.miss).toBeLessThan(0.05);
});

test("a film frame is the same however it is reached, and survives a lost context", async ({ page }) => {
  await open(page, "film?w=480&h=300", true);
  const shot = (frame: number) => page.evaluate((f) => { const h = (window as any).__daubwright; h.render(f); return h.canvas.toDataURL() as string; }, frame);
  const a = await shot(90); await shot(130); await shot(20);
  expect(await shot(90)).toBe(a);
  await page.evaluate(async () => { const s = (window as any).space, x = s.canvas.getContext("webgl2").getExtension("WEBGL_lose_context"), back = new Promise((r) => s.canvas.addEventListener("webglcontextrestored", r)); x.loseContext(); await new Promise((r) => setTimeout(r, 200)); x.restoreContext(); await back; });
  expect(await shot(90)).toBe(a);
});

test("a world opens from saved paint and looks the same", async ({ page }) => {
  await open(page, "saved", true);
  const r = await page.evaluate(() => (window as any).result) as { painted: number; pictures: number; meanDifference: number };
  expect(r.pictures).toBeGreaterThan(2); expect(r.painted).toBe(0); expect(r.meanDifference).toBeLessThan(3);
});

test("mistakes are named", async ({ page }) => {
  await open(page, "saved", true);
  expect(await page.evaluate(() => (window as any).mistakes())).toEqual(["unknown-option", "bad-argument", "bad-argument", "unknown-option", "disposed"]);
});
