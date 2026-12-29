// Opens a scene in headless Chromium. A scene file exports default (engine, options) => Promise<Stage>.
import { build } from "esbuild";
import { chromium } from "@playwright/test";
import type { Browser, Page } from "@playwright/test";
import { existsSync } from "node:fs";

const CHROMES = [process.env.CHROME_PATH, "/usr/local/bin/google-chrome", "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/local/bin/chromium"];
export const chromePath = (): string | undefined => CHROMES.find((p) => p && existsSync(p));
export const chromeArgs = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--force-color-profile=srgb"];

export async function bundle(entry: string): Promise<string> {
  const out = await build({ entryPoints: [entry], bundle: true, write: false, format: "iife", globalName: "scene", target: "es2022", logLevel: "warning" });
  return out.outputFiles[0]!.text;
}
export const launch = (): Promise<Browser> => { const executablePath = chromePath(); return chromium.launch({ ...(executablePath ? { executablePath } : {}), args: chromeArgs }); };

export interface Shot { png: Buffer; paint: number; frame: number; backend: string; gpu: string }
export async function shoot(page: Page, file: string, options: { scale?: number; backend?: string } = {}): Promise<Shot> {
  await page.setContent("<!doctype html><body>");
  await page.addScriptTag({ content: await bundle(file) });
  const r = await page.evaluate(async (o) => {
    const settle = (s: any) => { const gl = s.backend === "webgl2" ? s.canvas.getContext("webgl2") : null; if (gl) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); return gl; };
    const t0 = performance.now(), stage = await (globalThis as any).scene.default(o);
    stage.render(); const gl = settle(stage), t1 = performance.now();
    for (let i = 0; i < 20; i++) stage.render();
    settle(stage); const t2 = performance.now(), info = gl?.getExtension("WEBGL_debug_renderer_info");
    return { url: stage.canvas.toDataURL("image/png") as string, paint: t1 - t0, frame: (t2 - t1) / 20, backend: stage.backend as string, gpu: info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "none" };
  }, options);
  return { png: Buffer.from(r.url.split(",")[1]!, "base64"), paint: r.paint, frame: r.frame, backend: r.backend, gpu: r.gpu };
}
