#!/usr/bin/env node
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { engineFile } from "./lib/browser.mjs";
import { run, usage } from "./lib/cli.mjs";

const HELP = `bundle: one self-contained HTML file from a piece's folder, which opens by double click.

  node bundle.mjs <folder> --out <file.html>

Inlines the page's one module script and every module it imports. Images and other files are not inlined.`;
const IMPORT = /(\b(?:import|export)\b[^;'"]*?\bfrom\s*|\bimport\s*)(["'])(\.{1,2}\/[^"']+)\2/g;

await run(HELP, { out: { type: "string" } }, async ({ out }, [folder]) => {
  if (!folder || !out) throw usage("name a piece's folder and --out.\n\n" + HELP);
  const root = path.resolve(folder), html = readFileSync(path.join(root, "index.html"), "utf8");
  const tag = html.match(/<script\s+type="module"\s+src="([^"]+)"\s*><\/script>/);
  if (!tag) throw new Error("index.html needs one <script type=\"module\" src=\"...\"></script>");
  const modules = new Map(), visiting = new Set();
  const add = (file) => {
    const id = "study/" + path.relative(root, file).split(path.sep).join("/");
    if (modules.has(id) || visiting.has(id)) return id;
    if (id.startsWith("study/..")) throw new Error(file + " is outside " + root);
    visiting.add(id);
    const source = readFileSync(engineFile(root, file), "utf8").replace(IMPORT, (_, lead, q, spec) => lead + q + add(path.resolve(path.dirname(file), spec)) + q);
    modules.set(id, "data:text/javascript;base64," + Buffer.from(source).toString("base64"));
    return id;
  };
  const entry = add(path.resolve(root, tag[1]));
  const map = JSON.stringify({ imports: Object.fromEntries(modules) });
  const page = html.replace(tag[0], () => "<script type=\"importmap\">" + map + "</script>\n<script type=\"module\">import \"" + entry + "\";</script>");
  mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  writeFileSync(out, page);
  console.log("wrote " + path.resolve(out) + ", " + modules.size + " modules, " + Math.round(statSync(out).size / 1024) + " KB");
});
