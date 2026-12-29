#!/usr/bin/env node
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { run, usage } from "./lib/cli.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url)), SKILL = path.dirname(HERE);
const HELP = `new-study: a folder that runs at once, with its own copy of the engine.

  node new-study.mjs <folder> --kind still|loop|film|book|world|space
  node new-study.mjs <folder> --example <name>     start from one of examples/

A comic strip or comic book starts from book, a short film from film, a playable game from world.`;

await run(HELP, { kind: { type: "string", default: "still" }, example: { type: "string" } }, async ({ kind, example }, [folder]) => {
  if (!folder) throw usage("name a new folder.\n\n" + HELP);
  if (!["still", "loop", "film", "book", "world", "space"].includes(kind)) throw usage("--kind must be still, loop, film, book, world or space" + (kind === "game" ? "; a game starts from world" : ""));
  const names = readdirSync(path.join(SKILL, "examples"), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
  if (example && !names.includes(example)) throw usage("--example must be one of: " + names.join(", "));
  const out = path.resolve(folder);
  if (existsSync(out) && readdirSync(out).length) throw new Error(out + " already has files in it; choose a new folder");
  mkdirSync(out, { recursive: true });
  cpSync(example ? path.join(SKILL, "examples", example) : path.join(SKILL, "assets/templates", kind), out, { recursive: true });
  cpSync(path.join(SKILL, "assets/templates/BRIEF.md"), path.join(out, "BRIEF.md"));
  const in3d = readdirSync(out).some((f) => f.endsWith(".js") && readFileSync(path.join(out, f), "utf8").includes("engine/space.js"));
  for (const f of ["index.js", "hand.js", "engine-api.d.ts", ...(in3d ? ["space.js", "space-api.d.ts"] : [])]) cpSync(path.join(SKILL, "assets/engine", f), path.join(out, "engine", f));
  console.log("made " + out + " (" + (example ?? kind) + ")\nfill BRIEF.md, edit main.js, then:\n  node " + JSON.stringify(path.join(HERE, "capture.mjs")) + " " + JSON.stringify(out) + " --out " + JSON.stringify(path.join(out, "out", "first.png")));
});
