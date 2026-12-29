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

test("a photo becomes a strip that keeps its figure, saved as PNG, PDF and MP4, with nothing sent", async ({ page }) => {
  test.setTimeout(300_000); const asked: string[] = [], errors: string[] = []; page.on("request", (r) => { if (!/^(file|blob|data):/.test(r.url())) asked.push(r.url()); }); page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(PAGE); await expect(page.getByText("Your pictures stay on this computer.")).toBeVisible(); const photo = made("me.png", "200", "-frames:v", "1");
  await page.locator("#file").setInputFiles([photo, photo, photo, photo, photo]); await expect(page.locator("#say")).toHaveText("The strip has four pictures. Choose up to four photos.");
  await page.locator("#file").setInputFiles(photo); await expect(page.locator("#about")).toHaveText("One photo, four pictures."); await page.getByText("The Deep End").click(); await page.locator("#title").fill("Hello"); await page.getByRole("button", { name: "Paint the strip" }).click(); await expect(page.locator("#ready")).toBeVisible({ timeout: 240_000 });
  // The figure has no face, so the page says so and leads back to where one can be marked.
  await expect(page.locator("#notes")).toContainText("no person was found");
  const save = async (name: string) => { const [d] = await Promise.all([page.waitForEvent("download", { timeout: 90_000 }), page.getByRole("button", { name }).click()]), file = path.join(dir, d.suggestedFilename()); await d.saveAs(file); return file; }, probe = (file: string) => JSON.parse(execFileSync("ffprobe", ["-v", "error", "-show_streams", "-of", "json", file], { encoding: "utf8" })).streams;
  const png = await save("Save PNG"), [p] = probe(png); expect([path.basename(png), p.width, p.height]).toEqual(["me-photobooth.png", 1200, 3600]);
  // The pale figure is in every picture, near its middle.
  const raw = execFileSync("ffmpeg", ["-loglevel", "error", "-i", png, "-f", "rawvideo", "-pix_fmt", "rgb24", "-vf", "scale=120:360", "-"], { maxBuffer: 1e7 });
  for (let i = 0; i < 4; i++) { let pale = 0, n = 0; for (let y = 8 + i * 82; y < 80 + i * 82; y++) for (let x = 20; x < 100; x++) { const q = (y * 120 + x) * 3; n++; if (Math.min(raw[q]!, raw[q + 1]!, raw[q + 2]!) > 165) pale++; } expect(pale / n).toBeGreaterThan(0.08); }
  await page.locator("#paper").selectOption("letter"); const pdf = readFileSync(await save("Save PDF to print"), "latin1"); expect(pdf).toMatch(/MediaBox \[0 0 612 792\]/); expect(pdf).toMatch(/\/Count 1 /);
  const film = probe(await save("Save MP4")); expect(film).toHaveLength(1); expect([film[0].width, film[0].height, Math.round(Number(film[0].duration))]).toEqual([1080, 1350, 8]); expect(asked).toEqual([]); expect(errors).toEqual([]);
});

test("a short video gives four moments, a world can be added, and a picture of no one is refused kindly", async ({ page }) => {
  test.setTimeout(300_000); await page.goto(PAGE); await page.locator("#file").setInputFiles(made("walk.webm", "40+t*160", "-c:v", "libvpx-vp9", "-b:v", "1M", "-cpu-used", "8")); await expect(page.locator("#about")).toContainText("Four moments from your video.", { timeout: 90_000 }); expect(await page.evaluate("booth.count")).toBe(4);
  const moments = page.getByRole("button", { name: /^Moment at/ }), used = page.locator("#photos [aria-pressed=true]"); await expect(moments).toHaveCount(8); await expect(used).toHaveCount(4); const other = page.locator("#photos [aria-pressed=false]").first(), label = await other.getAttribute("aria-label"); await other.click(); await expect(used).toHaveCount(4); await expect(page.getByLabel(label!)).toHaveAttribute("aria-pressed", "true");
  const title = await page.evaluate(async () => { const b = (window as any).booth; b.add(({ rect }: any) => ({ title: "Mine", says: "Plain", paper: "#ffffff", ink: "#222222", light: "#ffffff", much: 0, behind: ({ layer, w, h }: any) => layer.wash(rect(0, 0, w, h), { color: "#b03020" }), before() {} })); await b.paint({ world: "yours" }); return (await b.save("png")).size; }); expect(title).toBeGreaterThan(500_000);
  const file = path.join(dir, "wall.png"); execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "lavfi", "-i", "color=0x808080:s=320x240", "-frames:v", "1", file]); await page.locator("#file").setInputFiles(file); await expect(page.locator("#about")).toHaveText("One photo, four pictures."); await page.getByRole("button", { name: "Paint the strip" }).click(); await expect(page.locator("#say")).toContainText("cannot tell who this picture is of", { timeout: 60_000 });
});

test("a missed face can be marked on the photo, and the mark taken away", async ({ page }) => {
  await page.goto(PAGE); await page.locator("#file").setInputFiles(made("round.png", "200", "-frames:v", "1")); const photo = page.getByRole("img", { name: "Photo 1" }), ink = () => photo.evaluate((c: HTMLCanvasElement) => { const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i]! > 230 && d[i + 1]! > 160 && d[i + 1]! < 195 && d[i + 2]! < 80) n++; return n; });
  await expect(photo).toBeVisible(); expect(await ink()).toBe(0); await photo.scrollIntoViewIfNeeded(); const b = (await photo.boundingBox())!, x = b.x + b.width / 2, y = b.y + b.height / 2; await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 40, y, { steps: 4 }); await page.mouse.up(); expect(await ink()).toBeGreaterThan(500); await page.mouse.click(x, y); expect(await ink()).toBe(0);
});
