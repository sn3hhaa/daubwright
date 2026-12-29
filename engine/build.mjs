// Bundles the engine into the Skill, so an installed Skill needs nothing else.
//   index.js             ES module, for pages served over http
//   daubwright.global.js  classic script setting window.daubwright, for pages opened from disk
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url)), out = process.argv[2] ?? path.join(here, "../skills/daubwright/assets/engine");
const banner = { js: "// Daubwright engine. Built from engine/src by `npm run build`; do not edit. Apache-2.0." };
const shared = { entryPoints: [path.join(here, "src/index.ts")], bundle: true, target: "es2022", charset: "utf8", banner, logLevel: "warning", legalComments: "none", loader: { ".bin": "binary", ".wasm": "binary" } };
await build({ ...shared, format: "esm", minifySyntax: true, outfile: path.join(out, "index.js") });
await build({ ...shared, format: "iife", globalName: "daubwright", minify: true, outfile: path.join(out, "daubwright.global.js") });

// Optional 3D, kept out of the main file.
const space = path.join(here, "src/space/index.ts");
if (existsSync(space)) {
  await build({ ...shared, entryPoints: [space], format: "esm", minifySyntax: true, outfile: path.join(out, "space.js") });
  await build({ ...shared, entryPoints: [space], format: "iife", globalName: "daubwrightSpace", minify: true, outfile: path.join(out, "space.global.js") });
}
// Frame repainting and flipbooks, for pages that need them, and the video-to-flipbook page as one file that opens from disk.
for (const name of ["repaint", "flipbook"]) { const entry = path.join(here, "src", name, "index.ts"); if (existsSync(entry)) await build({ ...shared, entryPoints: [entry], format: "esm", minifySyntax: true, outfile: path.join(out, name + ".js") }); }
for (const [from, name] of [["flipbook", "flipbook"], ["booth", "photobooth"]]) {
const page = path.join(here, "src", from, "page"), made = await build({ ...shared, entryPoints: [path.join(page, "main.ts")], format: "iife", minify: true, write: false, banner: {} }), put = path.join(out, "..", name);
mkdirSync(put, { recursive: true });
writeFileSync(path.join(put, name + ".html"), readFileSync(path.join(page, "index.html"), "utf8").replace("/*STYLE*/", () => readFileSync(path.join(here, "src/flipbook/page/style.css"), "utf8")).replace("/*SCRIPT*/", () => made.outputFiles[0].text.replace(/<\/script/gi, "<\\/script")));
}

// The finger frame page: one classic script beside its index.html, so it opens by double-click.
await build({ ...shared, entryPoints: [path.join(here, "src/frame/page.ts")], format: "iife", minify: true, supported: { "dynamic-import": true }, legalComments: "inline", outfile: path.join(out, "../finger-frame/finger-frame.js") });
