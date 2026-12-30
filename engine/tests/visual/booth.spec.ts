// Steps into the built photobooth page, opened from disk as a person would.
import { expect, test } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url)), PAGE = pathToFileURL(path.join(here, "../../../skills/daubwright/assets/photobooth/photobooth.html")).href, dir = mkdtempSync(path.join(tmpdir(), "daubwright-booth-"));
/** Someone very round, on a plain wall. */
const made = (name: string, x: string, ...more: string[]) => { const file = path.join(dir, name); execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "lavfi", "-i", "color=0x7c810c:s=640x480:r=8:d=2", "-f", "lavfi", "-i", "color=0xddeaeb:s=240x240:r=8:d=2", "-filter_complex", `[1]format=yuva420p,geq=lum='lum(X,Y)':cb='cb(X,Y)':cr='cr(X,Y)':a='if(lt(hypot(X-120,Y-120),112),255,0)'[b];[0][b]overlay=x='${x}':y=120`, ...more, file]); return file; };

test("photos stay whole and in order on the strip, with what was chosen and nothing else, saved as PNG, PDF and MP4, with nothing sent", async ({ page }) => {
  test.setTimeout(300_000); const asked: string[] = [], errors: string[] = []; page.on("request", (r) => { if (!/^(file|blob|data):/.test(r.url())) asked.push(r.url()); }); page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(PAGE); await expect(page.getByText("Your pictures stay on this computer.")).toBeVisible(); const photo = made("me.png", "200", "-frames:v", "1");
  await page.locator("#file").setInputFiles(Array(9).fill(photo)); await expect(page.locator("#say")).toHaveText("Choose up to 8 photos.");
  const left = made("left.png", "0", "-frames:v", "1"); await page.locator("#file").setInputFiles([left, photo]); await expect(page.locator("#about")).toHaveText("2 photos."); await page.getByText("Flowers", { exact: true }).click(); await page.getByRole("button", { name: "Paint the strip" }).click(); await expect(page.locator("#ready")).toBeVisible({ timeout: 240_000 });
  // The figure has no face, so the page says so and leads back to where one can be marked.
  await expect(page.locator("#notes")).toContainText("Picture 1: no person was found");
  const save = async (name: string) => { const [d] = await Promise.all([page.waitForEvent("download", { timeout: 90_000 }), page.getByRole("button", { name }).click()]), file = path.join(dir, d.suggestedFilename()); await d.saveAs(file); return file; }, probe = (file: string) => JSON.parse(execFileSync("ffprobe", ["-v", "error", "-show_streams", "-of", "json", file], { encoding: "utf8" })).streams;
  const png = await save("Save PNG"), [p] = probe(png), H = 88 * 2 + 64 + 768 * 2; expect([path.basename(png), p.width, p.height]).toEqual(["left-photobooth.png", 1200, H]);
  // The pale figure is where each photo has it, on its own olive wall.
  const raw = execFileSync("ffmpeg", ["-loglevel", "error", "-i", png, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], { maxBuffer: 1e8 }), mean = (x: number, y: number) => { const s = [0, 0, 0]; for (let v = -30; v < 30; v++) for (let u = -30; u < 30; u++) for (let c = 0; c < 3; c++) s[c]! += raw[((y + v) * 1200 + x + u) * 3 + c]! / 3600; return s; };
  for (const [i, ball, wall] of [[0, 120, 480], [1, 320, 560]] as const) { const y = 88 + i * 832 + 240 * 1.6; expect(Math.min(...mean(88 + ball * 1.6, y))).toBeGreaterThan(170); const [r, g, b] = mean(88 + wall * 1.6, y); expect(Math.min(r!, g!) - b!, "the wall is still there").toBeGreaterThan(40); }
  await page.locator("#paper").selectOption("letter"); const pdf = readFileSync(await save("Save PDF to print"), "latin1"); expect(pdf).toMatch(/MediaBox \[0 0 612 792\]/); expect(pdf).toMatch(/\/Count 1 /);
  const film = probe(await save("Save MP4")); expect(film).toHaveLength(1); expect([film[0].width, film[0].height, Math.round(Number(film[0].duration) * 2) / 2]).toEqual([1080, 1350, 5.5]); expect(asked).toEqual([]); expect(errors).toEqual([]);
});

test("a short video gives four moments, a world can be added, and a picture of no one is refused kindly", async ({ page }) => {
  test.setTimeout(300_000); await page.goto(PAGE); await page.locator("#file").setInputFiles(made("walk.webm", "40+t*160", "-c:v", "libvpx-vp9", "-b:v", "1M", "-cpu-used", "8")); await expect(page.locator("#about")).toContainText("Four moments from your video.", { timeout: 90_000 }); expect(await page.evaluate("booth.count")).toBe(4);
  const moments = page.getByRole("button", { name: /^Moment at/ }), used = page.locator("#photos [aria-pressed=true]"); await expect(moments).toHaveCount(8); await expect(used).toHaveCount(4); const other = page.locator("#photos [aria-pressed=false]").first(), label = await other.getAttribute("aria-label"); await other.click(); await expect(used).toHaveCount(4); await expect(page.getByLabel(label!)).toHaveAttribute("aria-pressed", "true");
  const title = await page.evaluate(async () => { const b = (window as any).booth; b.add(({ rect }: any) => ({ title: "Mine", says: "Plain", paper: "#ffffff", ink: "#222222", light: "#ffffff", much: 0, behind: ({ layer, w, h }: any) => layer.wash(rect(0, 0, w, h), { color: "#b03020" }), before() {} })); await b.paint({ design: { world: "yours" } }); return (await b.save("png")).size; }); expect(title).toBeGreaterThan(500_000);
  const file = path.join(dir, "wall.png"); execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "lavfi", "-i", "color=0x808080:s=320x240", "-frames:v", "1", file]); await page.locator("#file").setInputFiles(file); await expect(page.locator("#about")).toHaveText("One photo."); await page.getByText("Put us somewhere else").click(); await page.getByText("The Deep End").click(); await page.getByRole("button", { name: "Paint the strip" }).click(); await expect(page.locator("#say")).toContainText("cannot tell who this picture is of", { timeout: 60_000 });
});

test("a missed face can be marked on the photo, and the mark taken away", async ({ page }) => {
  await page.goto(PAGE); await page.locator("#file").setInputFiles(made("round.png", "200", "-frames:v", "1")); const photo = page.getByRole("img", { name: "Photo 1" }), ink = () => photo.evaluate((c: HTMLCanvasElement) => { const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i]! > 230 && d[i + 1]! > 160 && d[i + 1]! < 195 && d[i + 2]! < 80) n++; return n; });
  await expect(photo).toBeVisible(); expect(await ink()).toBe(0); await photo.scrollIntoViewIfNeeded(); const b = (await photo.boundingBox())!, x = b.x + b.width / 2, y = b.y + b.height / 2; await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 40, y, { steps: 4 }); await page.mouse.up(); expect(await ink()).toBeGreaterThan(500); await page.mouse.click(x, y); expect(await ink()).toBe(0);
});

test("stickers keep off faces, a design of your own is painted, and nothing is written unless asked", async ({ page }) => {
  test.setTimeout(240_000); await page.goto(PAGE); await page.locator("#file").setInputFiles(made("one.png", "200", "-frames:v", "1")); await expect(page.locator("#about")).toHaveText("One photo.");
  const got = await page.evaluate(async () => {
    const b = (window as any).booth, look = async () => { const im = await createImageBitmap(await b.save("png")), c = new OffscreenCanvas(im.width, im.height), x = c.getContext("2d")!; x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, im.width, im.height).data; let blue = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 2]! - d[i]! > 90) blue++; return { h: im.height, blue: blue / (d.length / 4) }; };
    await b.paint({ design: {}, marks: [[{ x: 0.5, y: 0.5, size: 0.4 }]] }); const bare = await look();
    b.add(() => ({ stickers: [{ draw: (p: any) => p.fill(p.round(0, 0, 0.8), "#2040d0"), picture: 0, x: 0.5, y: 0.5, size: 0.14 }] })); await b.paint({ design: {}, marks: [[{ x: 0.5, y: 0.5, size: 0.4 }]] }); return { bare, own: await look(), notes: b.notes as string[] };
  });
  expect(got.bare.h).toBe(60 * 2 + 810); expect(got.bare.blue).toBe(0); expect(got.own.blue).toBeGreaterThan(0.005); expect(got.notes.join()).toContain("moved off a face");
});

test("one photo becomes a moving clip that is painted once and closes", async ({ page }) => {
  test.setTimeout(240_000); await page.goto(PAGE); await page.locator("#file").setInputFiles(made("clip.png", "200", "-frames:v", "1")); await expect(page.locator("#about")).toHaveText("One photo.");
  const got = await page.evaluate(async () => {
    const b = (window as any).booth, info = await b.move({ seconds: 2, size: 480, loop: true, blink: true, marks: [{ x: 0.5, y: 0.5, size: 0.4 }] });
    const look = async (i: number) => { const im = await createImageBitmap(new Blob([Uint8Array.from(atob(await b.frame(i)), (c) => c.charCodeAt(0))])), x = new OffscreenCanvas(im.width, im.height).getContext("2d")!; x.drawImage(im, 0, 0); return x.getImageData(0, 0, im.width, im.height).data; }, apart = (p: Uint8ClampedArray, q: Uint8ClampedArray) => { let n = 0; for (let i = 0; i < p.length; i++) n += Math.abs(p[i]! - q[i]!); return n / p.length; };
    const [a, next, half, last, again] = [await look(0), await look(1), await look(12), await look(23), await look(0)]; await b.move({ seconds: 1, size: 480, camera: "still", life: 0, keep: "photo" }); const real = await look(0); await b.move({ seconds: 1, size: 480, camera: "still", life: 0 }); const all = await look(0); return { painted: apart(real, all), info, same: apart(a, again), step: apart(a, next), half: apart(a, half), join: apart(last, a) };
  });
  expect(got.info).toMatchObject({ width: 480, height: 360, frames: 24, fps: 12 }); expect(got.info.notes.join()).toContain("stay open"); expect(got.same).toBeLessThan(0.01); expect(got.half).toBeGreaterThan(0.2); expect(got.join).toBeLessThan(Math.max(got.half, got.step * 2)); expect(got.painted).toBeGreaterThan(0.5);
});

test("a photo is painted in every look, keeps its colours and shapes, and turns from the photo into the painting", async ({ page }) => {
  test.setTimeout(400_000); await page.goto(PAGE); await page.locator("#file").setInputFiles(made("looks.png", "200", "-frames:v", "1")); await expect(page.locator("#about")).toHaveText("One photo.");
  const got = await page.evaluate(async () => {
    const b = (window as any).booth, look = async (i: number) => { const im = await createImageBitmap(new Blob([Uint8Array.from(atob(await b.frame(i)), (c) => c.charCodeAt(0))])), x = new OffscreenCanvas(im.width, im.height).getContext("2d")!; x.drawImage(im, 0, 0); return x.getImageData(0, 0, im.width, im.height); }, apart = (p: ImageData, q: ImageData) => { let n = 0; for (let i = 0; i < p.data.length; i++) n += Math.abs(p.data[i]! - q.data[i]!); return n / p.data.length; }, mean = (p: ImageData, x: number, y: number) => { const s = [0, 0, 0]; for (let v = -12; v < 12; v++) for (let u = -12; u < 12; u++) for (let c = 0; c < 3; c++) s[c]! += p.data[((Math.round(y * p.height) + v) * p.width + Math.round(x * p.width) + u) * 4 + c]! / 576; return s; };
    const marks = [{ x: 0.5, y: 0.5, size: 0.4 }], looks: Record<string, { ball: number[]; wall: number[]; frames: number }> = {}, pictures: ImageData[] = [];
    for (const l of ["gouache", "oil", "pastel", "pencil", "coloured-pencil", "watercolour", "mixed"]) { const info = await b.move({ still: true, size: 480, look: l, marks }), p = await look(0); pictures.push(p); looks[l] = { ball: mean(p, 0.5, 0.5), wall: mean(p, 0.1, 0.5), frames: info.frames }; }
    await b.move({ still: true, size: 480, look: "gouache", marks }); const again = apart(await look(0), pictures[0]!);
    const plan = { reveal: true, seconds: 2, fps: 6, size: 480, marks }, info = await b.move(plan), first = await look(0), middle = await look(6), last = await look(11); await b.move({ ...plan, keep: "photo" }); const real = await look(11), extras: Record<string, number> = {};
    for (const [k, v] of Object.entries({ outline: "chalk", dust: true, accents: "#e9b04a", glow: true, camera: "in" })) { await b.move({ ...plan, [k]: v }); extras[k] = apart(await look(11), last); }
    await b.move({ seconds: 1, size: 480, look: "pastel", film: true, marks }); const moved = apart(await look(0), await look(6)); let refused = ""; try { await b.move({ ...plan, loop: true }); } catch (e) { refused = String(e); }
    return { looks, again, info, begins: apart(first, real), middle: [apart(first, middle), apart(middle, last)], ends: apart(last, pictures[0]!), extras, moved, refused };
  });
  for (const [name, l] of Object.entries(got.looks)) { expect(l.frames).toBe(1); const light = (c: number[]) => (c[0]! + c[1]! + c[2]!) / 3; expect(light(l.ball), name + " keeps the pale figure").toBeGreaterThan(light(l.wall) + 40); if (name !== "pencil") expect(Math.min(l.wall[0]!, l.wall[1]!) - l.wall[2]!, name + " keeps the olive wall").toBeGreaterThan(20); else expect(Math.max(...l.wall) - Math.min(...l.wall), "pencil is grey").toBeLessThan(25); }
  expect(got.again).toBe(0); expect(got.info).toMatchObject({ frames: 12, fps: 6 }); expect(got.begins, "it begins with the photo itself").toBeLessThan(0.5); for (const v of got.middle) expect(v).toBeGreaterThan(0.5); expect(got.ends, "it ends as the painting").toBeLessThan(0.5);
  for (const [name, v] of Object.entries(got.extras)) expect(v, name + " shows when asked for").toBeGreaterThan(0.05); expect(got.moved).toBeGreaterThan(0.1); expect(got.refused).toContain("loop are for a photo that moves");
});
