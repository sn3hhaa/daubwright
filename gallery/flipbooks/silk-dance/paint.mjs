// node paint.mjs <skill folder> <out folder> <page[:seed]> ...   paints pages to PNG, several at a time with --jobs=3
import { mkdirSync, writeFileSync, existsSync } from "node:fs"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
const [skill, out, ...rest] = process.argv.slice(2), jobs = Number(rest.find((a) => a.startsWith("--jobs="))?.slice(7) ?? 2), queue = rest.filter((a) => !a.startsWith("--"));
const { serve, openPage } = await import(pathToFileURL(path.resolve(skill, "scripts/lib/browser.mjs")));
mkdirSync(out, { recursive: true }); const server = await serve(path.dirname(fileURLToPath(import.meta.url)));
await Promise.all(Array.from({ length: jobs }, async () => {
  let tab = null;
  for (let q; (q = queue.shift()); ) { const [page, seed = ""] = q.split(":"), t = Date.now(); tab ??= await openPage(server.url + "/", { timeout: 900000 });
    for (let i = 0; i < 100 && !(await tab.evaluate("window.ready === true")); i++) await new Promise((r) => setTimeout(r, 100));
    writeFileSync(path.join(out, page.padStart(2, "0") + seed + ".png"), Buffer.from(await tab.evaluate(`paint(${page}, "${seed}")`), "base64")); if (tab.errors.length) throw new Error(tab.errors.join("\n")); console.log(q, ((Date.now() - t) / 1000).toFixed(1) + " s"); }
  await tab?.close(); }));
await server.close();
