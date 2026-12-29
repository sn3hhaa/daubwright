import { expect, test } from "@playwright/test";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { openCode, openDemo, picture } from "./motion-page.ts";

const shown = `
const level = (x, y, w = 1, h = 1) => { const c = stage.canvas, k = new OffscreenCanvas(c.width, c.height).getContext("2d"); k.drawImage(c, 0, 0); const { data } = k.getImageData(x, y, w, h), out = [0, 0, 0]; for (let i = 0; i < data.length; i += 4) for (let j = 0; j < 3; j++) out[j] += data[i + j] / (data.length / 4); return out; };
Object.assign(globalThis, { stage, d, level });
`;

test("a real clip is shown to the exact picture, in any order", async ({ page }) => {
  test.skip(spawnSync("ffmpeg", ["-version"]).status !== 0, "needs FFmpeg to make the clip");
  const file = path.join(mkdtempSync(path.join(tmpdir(), "clip-")), "steps.mp4");
  execFileSync("ffmpeg", ["-loglevel", "error", "-f", "lavfi", "-i", "nullsrc=s=160x120:r=30:d=2,format=yuv420p,geq=lum='30+3*N':cb=128:cr=128", "-c:v", "libx264", "-crf", "4", "-y", file]);
  await page.route("http://motion.test/steps.mp4", (r) => r.fulfill({ contentType: "video/mp4", body: readFileSync(file) }));
  const errors = await openCode(page, `
const stage = await d.createStage({ width: 160, height: 120, seed: "v" }), plane = stage.plane("video", { depth: 1 }), over = stage.plane("over", { depth: 2 });${shown}
const clip = await d.openVideo(await (await fetch("/steps.mp4")).blob(), { fps: 30 }), real = d.footage(stage, clip, { plane });
over.dabs([[20, 20]], { color: "#e8505a", size: 24 });
Object.assign(globalThis, { real, frames: clip.frames });
stage.loop({ seconds: 2, fps: 12, once: true, update: ({ seconds }) => real.at(seconds) });`);
  expect(await page.evaluate(() => (globalThis as any).frames)).toBe(60);
  const at = (f: number) => page.evaluate(async (n) => { await window.__daubwright!.render!(n); return [(globalThis as any).real.frameAt(n / 12), (globalThis as any).level(80, 60, 20, 20)[0], (globalThis as any).level(20, 20)]; }, f) as Promise<[number, number, number[]]>;
  for (const f of [0, 1, 2, 3, 11, 23, 5, 17, 0]) {
    const [n, seen, red] = await at(f), wanted = ((30 + 3 * n - 16) * 255) / 219;
    expect(n).toBe(Math.floor((f / 12) * 30 + 1e-4));
    expect(Math.abs(seen - wanted), "film frame " + f + " shows clip picture " + n + ": " + seen + " for " + wanted).toBeLessThan(1.7);
    expect(red[0]! - red[2]!, "paint lies over the video").toBeGreaterThan(60);
  }
  expect(errors).toEqual([]);
});

test("a morph starts and ends as each painting, and its paint stays inside the outline", async ({ page }) => {
  const errors = await openCode(page, `
const stage = await d.createStage({ width: 200, height: 160, seed: "m", paper: "#ffffff" }), plane = stage.plane("p", { depth: 1 });${shown}
const m = d.morph(stage, { box: { w: 200, h: 160 }, anchor: [0, 0], steps: 7, boil: 1, from: { shape: d.ellipse(60, 80, 40, 40), fill: (s) => { s.wash(d.ellipse(60, 80, 40, 40), { color: "#d02020", opacity: 1, seed: 1 }); } }, to: { shape: d.rect(110, 30, 70, 100), fill: (s) => { s.wash(d.rect(110, 30, 70, 100), { color: "#2040d0", opacity: 1, seed: 1 }); } } });
stage.actor({ sheet: m.sheet, plane, clips: { go: { poses: m.sheet.poses ? Object.keys(m.sheet.poses) : [], holds: 1 } } });
stage.loop({ seconds: 7 / 12, fps: 12, once: true });`);
  const seen = async (f: number) => page.evaluate((n) => { window.__daubwright!.render!(n); const l = (globalThis as any).level; return { left: l(50, 70, 20, 20), right: l(135, 70, 20, 20), middle: l(95, 70, 16, 20), corner: l(4, 4, 12, 12), edge: l(184, 4, 12, 12) }; }, f) as Promise<Record<string, number[]>>;
  const first = await seen(0), half = await seen(3), last = await seen(6), red = (c: number[]) => c[0]! - c[2]!;
  expect(red(first.left!)).toBeGreaterThan(80); expect(first.right![2]).toBeGreaterThan(225);
  expect(red(last.right!)).toBeLessThan(-80); expect(last.left![0]).toBeGreaterThan(225);
  expect(Math.min(...half.middle!), "the middle is painted half way").toBeLessThan(190);
  for (const f of [first, half, last]) for (const c of [f.corner!, f.edge!]) expect(Math.min(...c)).toBeGreaterThan(225);
  expect(errors).toEqual([]);
});

test("a line that draws itself leaves what is drawn alone", async ({ page }) => {
  await openCode(page, `
const stage = await d.createStage({ width: 400, height: 100, seed: "l" }), plane = stage.plane("p", { depth: 1 });${shown}
globalThis.show = (to) => { plane.clear().stroke(d.curve([[20, 50], [150, 30], [380, 60]]), { color: "#0d4b8c", width: 12, tooth: 0.8, seed: "a", to }); stage.render(); const c = new OffscreenCanvas(400, 100).getContext("2d"); c.drawImage(stage.canvas, 0, 0); return [...c.getImageData(0, 0, 150, 100).data].join(); };
globalThis.show(1);`);
  const [half, whole] = await page.evaluate(() => [(globalThis as any).show(0.5), (globalThis as any).show(1)]);
  expect(half === whole).toBe(true);
});

test("the kettle loop is the same however a frame is reached", async ({ page }) => {
  const errors = await openDemo(page, "change"); await page.evaluate(() => { window.__daubwright!.hold = true; });
  const at = async (f: number) => { await page.evaluate((n) => window.__daubwright!.render!(n), f); return picture(page); };
  const a = await at(14), b = await at(45); await at(3);
  expect(await at(45)).toBe(b); expect(await at(14)).toBe(a); expect(a).not.toBe(b); expect(errors).toEqual([]);
});
