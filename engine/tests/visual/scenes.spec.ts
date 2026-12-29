// Each scene is painted at half size and compared with the picture in golden/. After an intended change of look, open the new
// pictures, judge them by eye, and accept them with: UPDATE_GOLDEN=1 npm run test:visual
import { expect, test } from "@playwright/test";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { shoot } from "../../tools/page.ts";

const golden = "engine/tests/visual/golden/";
for (const name of ["whale-village", "cloud-stairs", "night-train", "mending-the-sky", "tram", "dragon", "marks"]) test(name + " still looks the way it was approved", async ({ page }) => {
  const shot = await shoot(page, "engine/tests/scenes/" + name + ".ts", { scale: 0.5 }), file = golden + name + ".webp";
  const pack = (png: Buffer) => page.evaluate(async (b64) => { const img = await createImageBitmap(await (await fetch("data:image/png;base64," + b64)).blob()), c = new OffscreenCanvas(img.width, img.height); c.getContext("2d")!.drawImage(img, 0, 0); const blob = await c.convertToBlob({ type: "image/webp", quality: 0.92 }), bytes = new Uint8Array(await blob.arrayBuffer()); let s = ""; for (const v of bytes) s += String.fromCharCode(v); return btoa(s); }, png.toString("base64"));
  if (process.env.UPDATE_GOLDEN) { mkdirSync(golden, { recursive: true }); writeFileSync(file, Buffer.from(await pack(shot.png), "base64")); return; }
  expect(existsSync(file), "no golden picture for " + name).toBe(true);
  const r = await page.evaluate(async ([now, then]) => {
    const load = async (type: string, b64: string) => createImageBitmap(await (await fetch("data:image/" + type + ";base64," + b64)).blob()), a = await load("png", now!), b = await load("webp", then!);
    if (a.width !== b.width || a.height !== b.height) return { mean: 255, block: 255 };
    const px = (i: ImageBitmap) => { const c = new OffscreenCanvas(i.width, i.height).getContext("2d")!; c.drawImage(i, 0, 0); return c.getImageData(0, 0, i.width, i.height).data; }, p = px(a), q = px(b), cells = new Map<number, [number, number]>();
    let sum = 0;
    for (let i = 0; i < p.length; i++) { if (i % 4 === 3) continue; const e = Math.abs(p[i]! - q[i]!), at = i >> 2, k = Math.floor(Math.floor(at / a.width) / 32) * 1000 + Math.floor((at % a.width) / 32), c = cells.get(k) ?? [0, 0]; c[0] += e; c[1]++; cells.set(k, c); sum += e; }
    return { mean: sum / ((p.length * 3) / 4), block: Math.max(...[...cells.values()].map(([s, n]) => s / n)) };
  }, [shot.png.toString("base64"), readFileSync(file).toString("base64")]);
  expect(r.mean).toBeLessThan(5);
  expect(r.block, "one part of the picture has changed").toBeLessThan(22);
});
