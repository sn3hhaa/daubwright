// Opens small pages on the built-from-source engine in a real browser.
import { build } from "esbuild";
import type { Page } from "@playwright/test";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url)), shell = "<!doctype html><html lang=en><style>body{margin:0}canvas{display:block}</style><p id=loading>Painting…</p>";
const script = async (options: object) => (await build({ bundle: true, write: false, format: "esm", target: "es2022", logLevel: "warning", ...options })).outputFiles![0]!.text;

async function open(page: Page, code: string) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e))); page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.route("http://motion.test/", (r) => r.fulfill({ contentType: "text/html", body: shell + "<script type=module src=/main.js></script>" }));
  await page.route("http://motion.test/main.js", (r) => r.fulfill({ contentType: "text/javascript", body: code }));
  await page.route("http://motion.test/favicon.ico", (r) => r.fulfill({ status: 204 }));
  await page.goto("http://motion.test/");
  await page.waitForFunction(() => window.__daubwright?.ready || window.__daubwright?.error, null, { timeout: 90_000 });
  return errors;
}
export const openDemo = async (page: Page, name: string) => open(page, await script({ entryPoints: [path.join(here, "../../demos/motion", name + ".ts")] }));
/** Runs module code with the engine in scope as `d`. */
export const openCode = async (page: Page, code: string) => open(page, await script({ stdin: { contents: "import * as d from '../../src/index.ts';\n" + code, resolveDir: here, loader: "ts" } }));
/** A hash of the canvas. */
export const picture = (page: Page) => page.evaluate(() => { const c = window.__daubwright!.canvas, k = new OffscreenCanvas(c.width, c.height).getContext("2d")!; k.drawImage(c, 0, 0); let a = 1, b = 0; for (const v of k.getImageData(0, 0, c.width, c.height).data) { a = Math.imul(a ^ v, 16777619); b = (b + a) | 0; } return a + "/" + b; });
export const report = (page: Page) => page.evaluate(() => window.__daubwright!.report!() as Record<string, number | string>);
