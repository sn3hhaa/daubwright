import { expect, test } from "@playwright/test";
import { openCode, openDemo, picture, report } from "./motion-page.ts";

const ACTOR = `
const stage = await d.createStage({ width: 240, height: 160, seed: "t" }), plane = stage.plane("p", { depth: 1 });
const sheet = { box: { w: 60, h: 60 }, anchor: [30, 30] as const, boil: 3, poses: Object.fromEntries(["a", "b"].map((n, i) => [n, (s) => { s.wash(d.ellipse(30, 30, 18 + i * 5), { color: "#f0956b", seed: "body" }).contour(d.ellipse(30, 30, 18 + i * 5), { color: "#0d4b8c", width: 3, seed: "line" }); }])) };
const actor = stage.actor({ sheet, plane, at: [60, 80], clips: { go: { poses: ["a", "b"], holds: 3, repeat: true }, odd: { poses: ["a", "b"], holds: [2, 3], repeat: true } } });
Object.assign(globalThis, { stage, actor, d });
`;

test("the interactive scene is finished and restarted with keys, button, taps and rubbing", async ({ page }) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 1100, height: 700 });
  const errors = await openDemo(page, "world"), at = async (x: number, y: number) => { const b = (await page.locator("canvas").boundingBox())!, camera = (await report(page)).camera as number; return [b.x + ((x - camera) / 960) * b.width, b.y + (y / 600) * b.height] as const; };
  const until = (what: string) => page.waitForFunction(new Function("return (" + what + ")(window.__daubwright.report())") as () => boolean, null, { timeout: 60_000, polling: 30 });
  expect(await report(page)).toMatchObject({ mode: "title", x: 150, lit: 0 });
  await page.keyboard.down("ArrowRight"); await page.waitForTimeout(300); await page.keyboard.up("ArrowRight");
  expect((await report(page)).x, "nothing moves before Start").toBe(150);

  await page.getByRole("button", { name: "Start" }).focus(); await page.keyboard.press("Enter"); await until("(r) => r.mode === 'play'");
  await expect(page.getByRole("button", { name: "Start" })).toBeHidden();
  await page.keyboard.down("ArrowRight"); await until("(r) => r.x > 520"); await page.keyboard.up("ArrowRight");
  await page.keyboard.press("Space"); await until("(r) => r.lit === 1");

  await page.waitForTimeout(1300); await page.keyboard.down("ArrowRight"); await until("(r) => r.x === 708"); await page.waitForTimeout(300);
  expect((await report(page)).x, "the rock is solid").toBe(708);
  await page.keyboard.down("ArrowUp"); await until("(r) => r.y < 440"); await page.keyboard.up("ArrowUp"); await until("(r) => r.x > 960"); await page.keyboard.up("ArrowRight");
  expect((await report(page)).camera, "the camera follows").toBeGreaterThan(300);
  await page.waitForTimeout(700); await page.mouse.click(...await at(1010, 330)); await until("(r) => r.lit === 2");

  await page.waitForTimeout(1300); await page.mouse.move(...await at(1240, 460)); await page.mouse.down(); await until("(r) => r.x > 1150");
  await page.keyboard.press("KeyW"); await page.waitForTimeout(100); await page.mouse.move(...await at(1500, 460)); await until("(r) => r.x > 1300"); await page.mouse.up();
  await page.keyboard.down("KeyD"); await until("(r) => r.x > 1430"); await page.evaluate(() => window.dispatchEvent(new Event("blur"))); await page.waitForTimeout(500);
  const stopped = (await report(page)).x; await page.waitForTimeout(300); expect((await report(page)).x, "losing focus lets go of the key").toBe(stopped); await page.keyboard.up("KeyD");
  await page.keyboard.press("KeyE"); await until("(r) => r.mode === 'night'"); await page.waitForTimeout(2000);

  const box = (await page.locator("canvas").boundingBox())!, moon = (x: number, y: number) => [box.x + ((700 + x) / 960) * box.width, box.y + ((118 + y) / 600) * box.height] as const;
  await page.mouse.move(...moon(-60, -50)); await page.mouse.down();
  for (let y = -50; y <= 60; y += 14) { await page.mouse.move(...moon(-60, y), { steps: 4 }); await page.mouse.move(...moon(60, y), { steps: 8 }); }
  await page.mouse.up(); await until("(r) => r.mode === 'won'");
  await expect(page.getByText("There you are.")).toBeAttached();
  await page.getByRole("button", { name: "Again" }).click(); await until("(r) => r.mode === 'play' && r.lit === 0");
  expect(errors).toEqual([]);
});

test("a loop frame is the same however it is reached, and the last meets the first", async ({ page }) => {
  const errors = await openCode(page, ACTOR + "stage.camera.follow(actor); stage.loop({ seconds: 2, fps: 12, update: ({ phase, frame }) => { actor.x = 120 + d.wave(phase) * 40; if (frame === 0) actor.rotation = 0; actor.rotation += 0.01; } });");
  const at = async (f: number) => { await page.evaluate((n) => window.__daubwright!.render!(n), f); return picture(page); }, forward: string[] = [];
  for (let f = 0; f < 24; f++) forward.push(await at(f));
  expect(new Set(forward).size).toBeGreaterThan(20);
  for (const f of [23, 5, 17, 0, 6, 24, 47, -1]) expect(await at(f), "frame " + f).toBe(forward[((f % 24) + 24) % 24]);
  expect(errors).toEqual([]);
});

test("a clip that does not fit the loop is refused by name", async ({ page }) => {
  await openCode(page, ACTOR + "stage.render();");
  const said = await page.evaluate(() => { const { stage, actor, d } = globalThis as any; actor.play("odd"); try { stage.loop({ seconds: 2, fps: 12 }); } catch (e: any) { return [e instanceof d.DaubwrightError, e.code, e.message]; } return null; });
  expect(said).toEqual([true, "bad-argument", 'clip "odd" lasts 5 frames and does not divide the loop\'s 24']);
});

test("boil moves the line and leaves the paint alone", async ({ page }) => {
  await openCode(page, ACTOR + "stage.loop({ seconds: 3, fps: 12 });");
  const r = await page.evaluate(() => {
    const h = window.__daubwright!, k = new OffscreenCanvas(240, 160).getContext("2d", { willReadFrequently: true })!;
    const grab = (f: number) => { h.render!(f); k.drawImage(h.canvas, 0, 0); return k.getImageData(0, 0, 240, 160).data; };
    const a = grab(0), found = { inside: 0, line: 0, paper: 0, seen: 0 };
    for (const f of [6, 12, 18, 24, 30]) { const b = grab(f); let any = false; for (let y = 0; y < 160; y++) for (let x = 0; x < 240; x++) { const i = (y * 240 + x) * 4, d = Math.abs(a[i]! - b[i]!) + Math.abs(a[i + 1]! - b[i + 1]!) + Math.abs(a[i + 2]! - b[i + 2]!), q = Math.hypot(x - 60, y - 80); if (d) any = true; if (d > 6) found[q < 12 ? "inside" : q > 25 ? "paper" : "line"]++; } if (any) found.seen++; }
    return found;
  });
  expect(r.inside, "paint inside").toBe(0); expect(r.paper, "paper outside").toBe(0); expect(r.line).toBeGreaterThan(20); expect(r.seen).toBeGreaterThan(2);
});

test("reduced motion turns the boil off in a world", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openCode(page, ACTOR + "stage.world({ state: {}, actions: {}, step() {} });");
  const still = await page.evaluate(() => { const h = window.__daubwright!; h.hold = true; const seen = new Set<string>(); for (let i = 0; i < 4; i++) { h.advance!(12 * 15); seen.add(h.canvas.toDataURL()); } return seen.size; });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const lively = await page.evaluate(() => { const h = window.__daubwright!, seen = new Set<string>(); for (let i = 0; i < 4; i++) { h.advance!(12 * 15 + 18); seen.add(h.canvas.toDataURL()); } return seen.size; });
  expect(still).toBe(1); expect(lively).toBeGreaterThan(1);
});

test("a puppet's paint travels with it and is the same in every scene that reuses it", async ({ page }) => {
  await openCode(page, `
    const stage = await d.createStage({ width: 300, height: 160, seed: "t" });
    const rig = d.skeleton({ hip: { at: [60, 60], tip: [60, 120] } }), sheet = d.puppet(stage, { rig, box: { w: 120, h: 140 }, anchor: [60, 60], boil: 1, parts: { leg: { bones: ["hip"], fill: (s) => s.wash(d.rect(50, 50, 20, 70), { color: ["#204080", "#f0956b"], variation: 1, seed: "leg" }) } }, poses: { rest: {}, moved: { hip: { x: 30, y: 4 } } } });
    const at = (plane, x, pose) => stage.actor({ sheet, plane, at: [x, 70], clips: { c: { poses: [pose], holds: 1 } } });
    at(stage.plane("one", { depth: 1 }), 70, "rest"); at(stage.plane("two", { depth: 2 }), 170, "moved"); stage.render();`);
  const worst = await page.evaluate(() => { const k = new OffscreenCanvas(300, 160).getContext("2d")!; k.drawImage(window.__daubwright!.canvas, 0, 0); const a = k.getImageData(62, 70, 16, 50).data, b = k.getImageData(192, 74, 16, 50).data; let m = 0; for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i]! - b[i]!)); return m; });
  expect(worst).toBeLessThanOrEqual(2);
});

test("a film cuts, mixes and shows its words in the picture and on the page", async ({ page }) => {
  await openCode(page, `
    const stage = await d.createStage({ width: 200, height: 120, seed: "f" }), plane = (n, color) => { const p = stage.plane(n, { depth: 1 }); p.wash(d.rect(-10, -10, 220, 140), { color, opacity: 1, wobble: 0 }); return p; };
    const show = d.scenes(stage, { red: { planes: [plane("red", "#c03020")] }, blue: { planes: [plane("blue", "#2040a0")] } }), words = stage.plane("words", { depth: 9 });
    const said = d.speech(stage, "Hello", { plane: words, at: [100, 60], size: 20 });
    const film = show.film([{ scene: "red", seconds: 1, update: () => { said.visible = true; } }, { scene: "blue", seconds: 1, by: "wipe", over: 0.5, update: () => { said.visible = false; } }], { fps: 12 });
    stage.loop(film);`);
  const r = await page.evaluate(() => { const h = window.__daubwright!, k = new OffscreenCanvas(200, 120).getContext("2d", { willReadFrequently: true })!; const share = (f: number) => { h.render!(f); k.drawImage(h.canvas, 0, 0); const d = k.getImageData(0, 0, 200, 120).data; let red = 0, pale = 0; for (let i = 0; i < d.length; i += 4) { if (d[i]! > 200 && d[i + 2]! > 180) pale++; else if (d[i]! > d[i + 2]!) red++; } return [red / 24000, pale / 24000] as const; }; return { frames: h.frames, start: share(0), mixed: [6, 7, 8, 9, 10, 11].map((f) => share(f)[0]), end: share(17) }; });
  expect(r.frames).toBe(18); expect(r.start[0]).toBeGreaterThan(0.5); expect(r.start[1], "balloon in the picture").toBeGreaterThan(0.05); expect(r.end[0]).toBeLessThan(0.02);
  for (let i = 1; i < r.mixed.length; i++) expect(r.mixed[i]!).toBeLessThan(r.mixed[i - 1]!);
  await expect(page.getByText("Hello")).toBeAttached();
});
