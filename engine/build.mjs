// Bundles the engine into the Skill, so an installed Skill needs nothing else.
//   index.js             ES module, for pages served over http
//   daubwright.global.js  classic script setting window.daubwright, for pages opened from disk
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url)), out = process.argv[2] ?? path.join(here, "../skills/daubwright/assets/engine");
const banner = { js: "// Daubwright engine. Built from engine/src by `npm run build`; do not edit. Apache-2.0." };
const shared = { entryPoints: [path.join(here, "src/index.ts")], bundle: true, target: "es2022", charset: "utf8", banner, logLevel: "warning", legalComments: "none" };
await build({ ...shared, format: "esm", minifySyntax: true, outfile: path.join(out, "index.js") });
await build({ ...shared, format: "iife", globalName: "daubwright", minify: true, outfile: path.join(out, "daubwright.global.js") });

// Optional 3D, kept out of the main file.
const space = path.join(here, "src/space/index.ts");
if (existsSync(space)) {
  await build({ ...shared, entryPoints: [space], format: "esm", minifySyntax: true, outfile: path.join(out, "space.js") });
  await build({ ...shared, entryPoints: [space], format: "iife", globalName: "daubwrightSpace", minify: true, outfile: path.join(out, "space.global.js") });
}
