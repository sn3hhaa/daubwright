// node engine/tools/render.ts <scene.ts> <out.png> [--scale 1] [--backend auto]
import { writeFileSync } from "node:fs";
import { launch, shoot } from "./page.ts";

const args = process.argv.slice(2), flag = (name: string) => { const i = args.indexOf("--" + name); return i < 0 ? undefined : args.splice(i, 2)[1]; };
const scale = Number(flag("scale") ?? 1), backend = flag("backend") ?? "auto", [file, out] = args;
if (!file || !out) { console.error("usage: node engine/tools/render.ts <scene.ts> <out.png> [--scale 1] [--backend auto]"); process.exit(2); }
const browser = await launch(), page = await browser.newPage();
page.on("console", (m) => console.log(m.text())); page.on("pageerror", (e) => console.error(e.message));
try { const s = await shoot(page, file, { scale, backend }); writeFileSync(out, s.png); console.log(`${out}: painted in ${s.paint.toFixed(0)} ms, ${s.frame.toFixed(2)} ms a frame, ${s.backend} on ${s.gpu}`); }
finally { await browser.close(); }
