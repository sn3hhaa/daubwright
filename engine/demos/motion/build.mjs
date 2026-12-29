// Bundles a motion demo into a folder that scripts/capture.mjs and any static host can open.
import { build } from "esbuild";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const [out, ...names] = process.argv.slice(2), here = path.dirname(new URL(import.meta.url).pathname);
for (const name of names) {
  const dir = path.join(path.resolve(out), name);
  mkdirSync(dir, { recursive: true });
  await build({ entryPoints: [path.join(here, name + ".ts")], bundle: true, format: "esm", target: "es2022", outfile: path.join(dir, "main.js"), logLevel: "warning" });
  writeFileSync(path.join(dir, "index.html"), "<!doctype html>\n<html lang=\"en\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width\"><title>Daubwright motion: " + name + "</title>\n<style>body{margin:0;background:#efe6d8}canvas{display:block;margin:0 auto;max-width:100vw;max-height:100vh}</style>\n<p id=\"loading\">Painting…</p>\n<script type=\"module\" src=\"./main.js\"></script></html>\n");
}
