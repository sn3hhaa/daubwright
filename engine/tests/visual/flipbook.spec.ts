// Drops real films on the built page, opened from disk as a person would.
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url)), PAGE = pathToFileURL(path.join(here, "../../../skills/daubwright/assets/flipbook/flipbook.html")).href, dir = mkdtempSync(path.join(tmpdir(), "daubwright-films-"));
const ff = (...args: string[]) => execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...args]), probe = (file: string) => JSON.parse(execFileSync("ffprobe", ["-v", "error", "-count_frames", "-show_streams", "-of", "json", file], { encoding: "utf8" })).streams[0];
/** A pale ball crossing a green field, made here. */
const film = (name: string, size: string, seconds: number, codec: string[], sound = false) => {
  const file = path.join(dir, name), [w, h] = size.split("x").map(Number) as [number, number];
  ff("-f", "lavfi", "-i", `color=0x7c810c:s=${size}:r=24:d=${seconds}`, "-f", "lavfi", "-i", `color=0xddeaeb:s=${Math.round(Math.min(w, h) / 3 / 2) * 2}x${Math.round(Math.min(w, h) / 3 / 2) * 2}:r=24:d=${seconds}`, ...(sound ? ["-f", "lavfi", "-i", `sine=d=${seconds}`] : []), "-filter_complex", `[1]format=yuva420p,geq=lum='lum(X,Y)':cb='cb(X,Y)':cr='cr(X,Y)':a='if(lt(hypot(X-W/2,Y-H/2),W/2.1),255,0)'[b];[0][b]overlay=x='(W-w)*(0.1+0.8*t/${seconds})':y='(H-h)/2+sin(t*4)*h/4'[v]`, "-map", "[v]", ...(sound ? ["-map", "2:a"] : []), ...codec, file);
  return file;
};
const VP9 = ["-c:v", "libvpx-vp9", "-b:v", "1M", "-cpu-used", "8"];

async function open(page: Page) { const asked: string[] = [], errors: string[] = []; page.on("request", (r) => { if (!/^(file|blob|data):/.test(r.url())) asked.push(r.url()); }); page.on("pageerror", (e) => errors.push(String(e))); await page.goto(PAGE); return { asked, errors }; }
/** A true drop event carrying the file's bytes. */
async function drop(page: Page, file: string, type = "") {
  const data = await page.evaluateHandle(({ b, name, type }) => { const t = new DataTransfer(); t.items.add(new File([Uint8Array.from(atob(b), (c) => c.charCodeAt(0))], name, { type })); return t; }, { b: readFileSync(file).toString("base64"), name: path.basename(file), type });
  await page.dispatchEvent("#drop", "drop", { dataTransfer: data });
}
const slide = (page: Page, id: string, v: number) => page.locator("#" + id).evaluate((e, x) => { (e as HTMLInputElement).value = String(x); e.dispatchEvent(new Event("input", { bubbles: true })); }, v);

test("a dropped film is painted, flipped by dragging and saved as MP4, GIF and PDF, with nothing sent", async ({ page }) => {
  test.setTimeout(600_000);
  const { asked, errors } = await open(page); await expect(page.getByText("Your video stays on this computer.")).toBeVisible();
  await drop(page, film("ball.webm", "320x240", 2, VP9)); await expect(page.locator("#plan")).toBeVisible();
  await slide(page, "length", 1); await slide(page, "pages", 14); await page.getByRole("button", { name: "Paint the flipbook" }).click(); await expect(page.locator("#book")).toBeVisible({ timeout: 360_000 });
  await expect(page.locator("#where")).toHaveText("16 of 16", { timeout: 20_000 });
  const pad = (await page.locator("#pad").boundingBox())!, y = pad.y + pad.height / 2, at = (share: number) => pad.x + pad.width * share, where = async () => Number((await page.locator("#pad").getAttribute("aria-valuenow")));
  await page.mouse.move(at(0.2), y); await page.mouse.down(); await page.mouse.move(at(0.5), y, { steps: 12 }); await page.waitForTimeout(250); await page.mouse.move(at(0.51), y); await page.waitForTimeout(250); await page.mouse.up(); await page.waitForTimeout(600); const back = await where(); expect(back).toBeGreaterThanOrEqual(12); expect(back).toBeLessThanOrEqual(14);
  await page.mouse.move(at(0.9), y); await page.mouse.down(); await page.mouse.move(at(0.3), y, { steps: 5 }); await page.mouse.up(); await expect.poll(where).toBe(16);
  await page.locator("#pad").focus(); await page.keyboard.press("Home"); await expect.poll(where).toBe(1); await page.keyboard.press("ArrowRight"); await expect.poll(where).toBe(2);
  const save = async (name: string) => { const [d] = await Promise.all([page.waitForEvent("download", { timeout: 90_000 }), page.getByRole("button", { name, exact: true }).click()]), file = path.join(dir, d.suggestedFilename()); await d.saveAs(file); return file; };
  const mp4 = await save("Save MP4"), v = probe(mp4); expect(["h264", "vp9"]).toContain(v.codec_name); expect(v.width % 2 + v.height % 2).toBe(0); expect(Number(v.nb_read_frames)).toBeGreaterThan(60); expect(path.basename(mp4)).toBe("ball-flipbook.mp4");
  expect(JSON.parse(execFileSync("ffprobe", ["-v", "error", "-show_streams", "-of", "json", mp4], { encoding: "utf8" })).streams).toHaveLength(1);
  const gifFile = await save("Save GIF"), gif = probe(gifFile); expect([gif.codec_name, Number(gif.nb_read_frames)]).toEqual(["gif", 29]);
  // Both end on the last picture, not on the bare last page: the middle of the frame is green field or pale ball, never cream paper.
  const still = (of: string) => { const rgb = execFileSync("ffmpeg", ["-loglevel", "error", "-i", of, "-vf", "scale=64:48", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], { maxBuffer: 1e9 }).subarray(-64 * 48 * 3), at = (38 * 64 + 30) * 3; return rgb[at]! - rgb[at + 2]!; };
  expect(still(mp4)).toBeGreaterThan(50); expect(still(gifFile)).toBeGreaterThan(50);
  await page.locator("#paper").selectOption("letter"); const pdf = readFileSync(await save("Save PDF to print"), "latin1"); expect(pdf).toMatch(/^%PDF-1\.4/); expect(pdf).toMatch(/MediaBox \[0 0 612 792\]/); expect(pdf.match(/DCTDecode/g)).toHaveLength(16); expect(pdf).toMatch(/\/Count 3/);
  const one = readFileSync(await save("One sheet, 8 best"), "latin1"); expect(one.match(/DCTDecode/g)).toHaveLength(8); expect(one).toMatch(/\/Count 1 /);
  expect(asked).toEqual([]); expect(errors).toEqual([]);
});

test("an upright film becomes an upright book, and the whole film a painted video of the same length", async ({ page }) => {
  test.setTimeout(240_000); const { errors } = await open(page); await drop(page, film("tall.webm", "180x320", 1, VP9, true)); await expect(page.locator("#plan")).toBeVisible();
  const r = await page.evaluate(async () => { const f = (window as any).flipbook; await f.paint({ from: 0, seconds: 1, pages: 6, size: 480 }); const l = f.leaf(1); const pdf = await (await f.save("pdf")).file.text(); const { file } = await f.film({ from: 0, seconds: 1, drawings: 6, size: 320 }); return { shape: l.width / l.height, pdf: pdf.includes("/MediaBox [0 0 841.89 595.276]"), film: Array.from(new Uint8Array(await file.arrayBuffer())) as number[] }; });
  expect(r.shape).toBeCloseTo(74.25 / 105, 2); expect(r.pdf).toBe(true); const out = path.join(dir, "tall-painted.mp4"); writeFileSync(out, Buffer.from(r.film)); const v = probe(out); expect([v.width, v.height, Number(v.nb_read_frames)]).toEqual([180, 320, 24]); expect(errors).toEqual([]);
});

test("the painting is the ball where the film has it, and holds still where the film does", async ({ page }) => {
  test.setTimeout(240_000); await open(page); await drop(page, film("still.webm", "320x240", 2, VP9));
  await expect(page.locator("#plan")).toBeVisible();
  const r = await page.evaluate(async () => {
    const f = (window as any).flipbook; await f.paint({ from: 0, seconds: 1.8, pages: 9, size: 640 });
    const px = (i: number) => { const c = f.leaf(i + 1) as OffscreenCanvas; return { w: c.width, h: c.height, d: c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data }; }, pale: number[] = [], first = px(0); let change = 0, n = 0;
    for (let i = 0; i < 9; i++) { const { w, h, d } = px(i); let s = 0, k = 0; for (let y = Math.round(h * 0.2); y < h * 0.8; y += 2) for (let x = Math.round(w * 0.2); x < w * 0.92; x += 2) { const q = (y * w + x) * 4; if (d[q + 2]! > 175) { s += x; k++; } } pale.push(s / k / w); }
    const second = px(1); for (let y = Math.round(first.h * 0.8); y < first.h * 0.92; y++) for (let x = Math.round(first.w * 0.3); x < first.w * 0.9; x++) { const q = (y * first.w + x) * 4; change += Math.abs(first.d[q]! - second.d[q]!) + Math.abs(first.d[q + 1]! - second.d[q + 1]!) + Math.abs(first.d[q + 2]! - second.d[q + 2]!); n += 3; }
    return { pale, change: change / n };
  });
  for (let i = 1; i < 9; i++) expect(r.pale[i]!, "page " + (i + 1)).toBeGreaterThan(r.pale[i - 1]!);
  expect(r.pale[8]! - r.pale[0]!).toBeGreaterThan(0.25); expect(r.change, "levels of change in the still field").toBeLessThan(9);
});

test("upright, long, silent and sounding films open; others are refused in plain words", async ({ page }) => {
  const { errors } = await open(page), say = page.locator("#say"), about = page.locator("#about");
  const other = path.join(dir, "letter.txt"); writeFileSync(other, "Dear all"); await drop(page, other, "text/plain"); await expect(say).toContainText("is not a video");
  const broken = path.join(dir, "broken.mp4"); writeFileSync(broken, Buffer.alloc(4000, 7)); await drop(page, broken, "video/mp4"); await expect(say).toContainText("cannot read the video in broken.mp4"); await expect(say).toContainText("H.264 MP4");
  const empty = path.join(dir, "empty.mp4"); writeFileSync(empty, ""); await drop(page, empty, "video/mp4"); await expect(say).toContainText("is empty");
  const avi = film("old.avi", "160x120", 1, ["-c:v", "mpeg4"]); await drop(page, avi, "video/x-msvideo"); await expect(say).toContainText("AVI"); await expect(page.locator("#open")).toBeVisible();
  await drop(page, film("long.webm", "180x320", 35, VP9, true)); await expect(page.locator("#plan")).toBeVisible(); await expect(say).toBeHidden(); await expect(about).toContainText("0:35.0, 180 × 320"); await expect(about).toContainText("up to 30 seconds");
  const shape = await page.locator("#film").evaluate((c) => (c as HTMLCanvasElement).width / (c as HTMLCanvasElement).height); expect(shape).toBeCloseTo(180 / 320, 1);
  expect(errors).toEqual([]);
});

test("a mask keeps paint out of the hole, and one seed gives one painting", async ({ page }) => {
  const { build } = await import("esbuild"), code = (await build({ stdin: { contents: "export * from '../../src/index.ts'; export * from '../../src/repaint/index.ts';", resolveDir: here, loader: "ts" }, bundle: true, write: false, format: "iife", globalName: "d", target: "es2022", loader: { ".bin": "binary", ".wasm": "binary" } })).outputFiles[0]!.text;
  await page.setContent("<body>"); await page.addScriptTag({ content: code });
  const r = await page.evaluate(async () => {
    const d = (globalThis as any).d, w = 240, h = 160, data = new Uint8ClampedArray(w * h * 4).fill(255), alpha = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) { const x = i % w, open = x >= 120; data.set(open ? [90, 130, 200] : [255, 0, 0], i * 4); alpha[i] = open ? 255 : 0; }
    const once = async () => { const s = await d.createStage({ width: w, height: h }), p = d.createRepainter(s, { width: w, height: h, line: false }), c = p.paint({ width: w, height: h, data }, { mask: { width: w, height: h, alpha } }).toCanvas(), o = c.getContext("2d")!.getImageData(0, 0, w, h).data; s.dispose(); return o; };
    const a = await once(), b = await once(); let left = 0, right = 0, red = 0, off = 0; for (let i = 0; i < w * h; i++) { const x = i % w; if (x < 118) left += a[i * 4 + 3]!; else if (x > 124) { right += a[i * 4 + 3]!; if (a[i * 4]! > a[i * 4 + 2]! + 30 && a[i * 4 + 3]! > 100) red++; } } for (let i = 0; i < a.length; i++) off = Math.max(off, Math.abs(a[i]! - b[i]!));
    return { left, right: right / (115 * h) / 255, red, off };
  });
  expect(r.left).toBe(0); expect(r.right).toBeGreaterThan(0.9); expect(r.red, "no red bleeds in").toBe(0); expect(r.off).toBe(0);
});

test("a title is drawn by hand only when there is one, on two lines if long, and any script is accepted", async ({ page }) => {
  test.setTimeout(240_000); const { errors } = await open(page); await drop(page, film("title.webm", "320x240", 1, VP9)); await expect(page.locator("#plan")).toBeVisible();
  const ink = await page.evaluate(async () => {
    const f = (window as any).flipbook, out: number[] = [];
    for (const title of ["", "Got you", "The long way home through the rain", "मेरी बिल्ली"]) { await f.paint({ from: 0, seconds: 1, pages: 6, size: 480, title }); const c = f.leaf(0) as OffscreenCanvas, w = c.width, h = c.height, d = c.getContext("2d")!.getImageData(0, Math.round(h * 0.68), w, Math.round(h * 0.16)).data; let blue = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 2]! - d[i]! > 60) blue++; out.push(blue / (d.length / 4)); }
    return out;
  });
  expect(ink.shift(), "no title was asked for").toBeLessThan(0.002);
  for (const share of ink) { expect(share).toBeGreaterThan(0.01); expect(share).toBeLessThan(0.3); } expect(errors).toEqual([]);
});

test("the binding lies over a leaf that lifts and under one that has turned, in the colour asked for", async ({ page }) => {
  const code = readFileSync(path.join(here, "../../../skills/daubwright/assets/engine/flipbook.js"), "utf8"); await page.goto("about:blank");
  const seen = await page.evaluate(async (code) => {
    const { drawBook, restingPlace } = await import(URL.createObjectURL(new Blob([code], { type: "text/javascript" }))), leaf = new OffscreenCanvas(200, 100); leaf.getContext("2d")!.fillRect(0, 0, 200, 100);
    const c = new OffscreenCanvas(600, 300), x = c.getContext("2d")!, at = restingPlace(600, 300, 200, 100), look = (position: number, tape?: string) => { drawBook(x, { count: 3, width: 200, height: 100, leaf: () => leaf, ground: "#ffffff", tape }, position); return [...x.getImageData(Math.round(at.x - at.w * 0.005), Math.round(at.y + at.h / 2), 1, 1).data].slice(0, 3); };
    return { rest: look(0, "#00ff00"), lifting: look(0.2, "#00ff00"), over: look(0.9, "#00ff00"), plain: look(0) };
  }, code);
  const green = ([r, g, b]: number[]) => g! > 200 && r! < 90 && b! < 90;
  expect(green(seen.rest)).toBe(true); expect(green(seen.lifting)).toBe(true); expect(green(seen.over)).toBe(false); expect(seen.plain[0]!).toBeGreaterThan(seen.plain[2]!);
});
