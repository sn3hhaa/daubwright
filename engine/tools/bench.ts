// Measures both painters on the same work and prints a Markdown table: npm run bench
import { cpus } from "node:os";
import { bundle, launch, shoot } from "./page.ts";

const scenes = ["marks", "whale-village", "cloud-stairs", "night-train", "mending-the-sky", "tram", "dragon"], runs = 3;
const mid = (v: number[]) => v.sort((a, b) => a - b)[Math.floor(v.length / 2)]!;
const browser = await launch(), rows: string[] = [];
let gpu = "";
for (const name of scenes) {
  const cell: Record<string, number> = {};
  for (const backend of ["webgl2", "cpu"]) {
    const paint: number[] = [];
    for (let i = 0; i < runs; i++) { const page = await browser.newPage(); const s = await shoot(page, "engine/tests/scenes/" + name + ".ts", { backend }); paint.push(s.paint); if (s.gpu !== "none") gpu = s.gpu; await page.close(); }
    cell[backend] = mid(paint);
  }
  rows.push(`| ${name}, first picture | ${cell.webgl2!.toFixed(0)} | ${cell.cpu!.toFixed(0)} |`);
}
/** Work after the first picture: one more big wash, one more hatch, and a world of 4 planes and 30 sprites. */
const again: Record<string, { wash: number; hatch: number; world: number; hundred: number }> = {};
for (const backend of ["webgl2", "cpu"]) {
  const page = await browser.newPage();
  await page.setContent("<!doctype html><body>"); await page.addScriptTag({ content: await bundle("engine/src/index.ts") });
  again[backend] = await page.evaluate(async (backend) => {
    const d = (globalThis as any).scene, make = (seed: string) => d.createStage({ width: 1280, height: 720, seed, backend });
    const settle = (s: any) => { s.render(); if (s.backend === "webgl2") { const gl = s.canvas.getContext("webgl2"); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); } else s.canvas.getContext("2d").getImageData(0, 0, 1, 1); };
    const warm = await make("warm"); warm.wash(d.rect(0, 0, 1280, 720), { color: "#7c810c" }); settle(warm); warm.dispose();
    const s = await make("bench"), timed = (n: number, f: (i: number) => void) => { settle(s); const t = performance.now(); for (let i = 0; i < n; i++) f(i); settle(s); return (performance.now() - t) / n; };
    const wash = timed(8, (i) => s.wash(d.rect(20, 20, 1240, 680), { color: ["#7c810c", "#b9b110"], seed: i }));
    const hatch = timed(8, (i) => s.hatch(d.rect(300, 200, 500, 300), { color: "#1f3018", seed: i }));
    const planes = [0, 1, 2, 3].map((i) => { const p = s.plane("p" + i, { depth: i, parallax: 0.4 + i * 0.2, area: { x: 0, y: 0, w: 1920, h: 720 } }); p.wash(d.blob([[0, 200 + i * 120], [900, 160 + i * 120], [1900, 240 + i * 120], [1900, 710], [0, 710]]), { color: "#7c810c" }); return p; });
    const l = s.layer({ w: 160, h: 160 }); l.wash(d.ellipse(80, 80, 60), { color: "#c8dbdd" }).contour(d.ellipse(80, 80, 60), { color: "#0d4b8c" });
    const actors = Array.from({ length: 30 }, (_, i) => planes[3].sprite(l, { x: i * 40, y: 300, anchor: [80, 80] }));
    settle(s);
    const frames = 60, t0 = performance.now();
    for (let f = 0; f < frames; f++) { s.camera.x = f * 4; actors.forEach((a: any, i: number) => { a.y = 300 + Math.sin(f / 9 + i) * 40; a.rotation = Math.sin(f / 20 + i) * 0.2; }); settle(s); }
    const world = (performance.now() - t0) / frames;
    s.dispose();
    const h = await make("hundred"), t1 = performance.now();
    for (let i = 0; i < 100; i++) { const x = (i * 137) % 1100, y = (i * 211) % 560, b = d.ellipse(x + 90, y + 80, 90, 70); if (i % 4 === 0) h.wash(b, { color: ["#c8dbdd", "#fcd4b5"] }); else if (i % 4 === 1) h.contour(b, { color: "#0d4b8c" }); else if (i % 4 === 2) h.hatch(b, { color: "#e4e79a" }); else h.dabs(d.scatter(b, 12), { color: "#f89381" }); }
    settle(h);
    return { wash, hatch, world, hundred: performance.now() - t1 };
  }, backend);
  await page.close();
}
await browser.close();
const line = (label: string, k: "wash" | "hatch" | "world" | "hundred") => rows.push(`| ${label} | ${again.webgl2![k].toFixed(1)} | ${again.cpu![k].toFixed(1)} |`);
line("100 mixed marks at 1280 x 720", "hundred"); line("one full-page wash, 1240 x 680", "wash"); line("one hatch, 500 x 300", "hatch"); line("one frame: 4 wide planes, 30 turning sprites", "world");
console.log(`Machine: ${cpus()[0]?.model ?? "unknown CPU"}, ${cpus().length} threads. WebGL2 device: ${gpu}.\n\n| milliseconds, median of ${runs} for pictures | WebGL2 | CPU + Canvas 2D |\n|---|---|---|\n${rows.join("\n")}`);
