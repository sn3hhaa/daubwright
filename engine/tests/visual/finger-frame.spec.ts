// The finger frame page, opened from disk as a person would. The clip is synthetic: see tests/fixtures/SOURCES.md.
import { expect, test } from "@playwright/test";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url)), skill = path.join(here, "../../../skills/daubwright"), folder = path.join(skill, "assets/finger-frame"), page0 = pathToFileURL(path.join(folder, "index.html")).href, clip = path.join(here, "../fixtures/finger-frame.mp4");

test("without hand tracking the page says what to get, and nothing can be painted", async ({ page }) => {
  const bare = mkdtempSync(path.join(tmpdir(), "daubwright finger "));
  try {
    cpSync(folder, bare, { recursive: true, filter: (f) => !f.endsWith("hand-tracking.js") });
    await page.goto(pathToFileURL(path.join(bare, "index.html")).href);
    await expect(page.locator("#need")).toBeVisible(); await expect(page.locator("#make")).toBeDisabled();
    await page.setInputFiles("#file", path.join(folder, "index.html")); await expect(page.locator("#say")).toContainText("cannot read that file");
  } finally { rmSync(bare, { recursive: true, force: true }); }
});

test.describe("with hand tracking", () => {
  test.beforeAll(() => { if (!existsSync(path.join(folder, "hand-tracking.js"))) spawnSync(process.execPath, [path.join(skill, "scripts/get-hand-tracking.mjs")]); test.skip(!existsSync(path.join(folder, "hand-tracking.js")), "hand tracking could not be downloaded"); });

  test("a dropped clip comes back painted in three shapes, with no network traffic", async ({ page }) => {
    test.setTimeout(900_000);
    const traffic: string[] = [], errors: string[] = []; page.on("request", (r) => { if (/^(https?|wss?):/.test(r.url())) traffic.push(r.url()); }); page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(page0); await expect(page.locator("#need")).toBeHidden();
    const data = await page.evaluateHandle((b64) => { const d = new DataTransfer(); d.items.add(new File([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], "frame.mp4", { type: "video/mp4" })); return d; }, readFileSync(clip).toString("base64"));
    await page.dispatchEvent("#drop", "drop", { dataTransfer: data }); await expect(page.locator("#make")).toBeEnabled();
    await page.click("#make"); await expect(page.locator("#done")).toBeVisible({ timeout: 850_000 });
    const links = page.locator("#files a"); await expect(links).toHaveCount(3);
    const sizes: string[] = [];
    for (let i = 0; i < 3; i++) sizes.push(await links.nth(i).evaluate(async (a: HTMLAnchorElement) => { const v = document.createElement("video"); v.src = a.href; await new Promise((r, j) => { v.onloadeddata = r; v.onerror = j; }); return v.videoWidth + "x" + v.videoHeight + " " + v.duration.toFixed(1); }));
    expect(sizes).toEqual(["1080x1920 1.5", "1080x1080 1.5", "1920x1080 1.5"]);
    expect(traffic).toEqual([]); expect(errors).toEqual([]);
    // Nothing may leave, even if some code tried.
    expect(await page.evaluate(() => fetch("https://example.com/").then(() => "sent", () => "blocked"))).toBe("blocked");
  });
});
