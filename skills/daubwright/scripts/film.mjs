#!/usr/bin/env node
import { execFile } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { JOINS, joinVideos } from "./lib/export.mjs";
import { run, usage } from "./lib/cli.mjs";

const HELP = `film: join several shots into one MP4. A shot is a loop page (its folder or HTML file). Needs FFmpeg installed.

  node film.mjs <shot 1> <shot 2> ... --out <film.mp4> [--join <list>]

  --join <list>   what goes between shots, in order: cut, or a kind with its seconds, e.g. cut,fade:0.5,wipe:0.8
                  kinds: ${Object.keys(JOINS).join(", ")}. One entry is used for every join. Default: cut
  --out <file>    the film. Shots need the same size and frame rate

For painted transitions between scenes of one page, use scenes().film() of the engine and capture that page instead.`;

await run(HELP, { out: { type: "string" }, join: { type: "string", default: "cut" } }, async ({ out, join }, shots) => {
  if (shots.length < 2 || !out) throw usage("name at least two shots and --out.\n\n" + HELP);
  if (path.extname(out).toLowerCase() !== ".mp4") throw usage("--out must end in .mp4");
  const list = join.split(",").map((j) => {
    const [kind, seconds = "0.5"] = j.trim().split(":");
    if (kind !== "cut" && !JOINS[kind]) throw usage("unknown join \"" + kind + "\": use cut, " + Object.keys(JOINS).join(", "));
    if (!(Number(seconds) > 0)) throw usage("--join " + j + ": seconds must be above 0");
    return { kind, seconds: Number(seconds) };
  }), joins = list.length === 1 ? shots.slice(1).map(() => list[0]) : list;
  if (joins.length !== shots.length - 1) throw usage(shots.length + " shots need " + (shots.length - 1) + " joins, got " + list.length);
  const dir = mkdtempSync(path.join(tmpdir(), "daubwright-film-")), capture = path.join(path.dirname(fileURLToPath(import.meta.url)), "capture.mjs");
  try {
    const made = [];
    for (const [i, shot] of shots.entries()) {
      const file = path.join(dir, i + ".mp4"), r = await promisify(execFile)(process.execPath, [capture, shot, "--out", file]).catch((e) => { throw new Error(shot + ": " + (e.stderr || e.message).trim()); });
      const [, w, h, frames, fps] = r.stdout.match(/(\d+)x(\d+), (\d+) frames at ([\d.]+) fps/);
      made.push({ file, size: w + "x" + h, fps: Number(fps), seconds: frames / fps });
      if (made[i].size !== made[0].size || made[i].fps !== made[0].fps) throw new Error(shot + " is " + made[i].size + " at " + fps + " fps, but the first shot is " + made[0].size + " at " + made[0].fps + " fps");
    }
    joins.forEach((j, i) => { if (j.kind !== "cut" && j.seconds >= Math.min(made[i].seconds, made[i + 1].seconds)) throw usage("the " + j.kind + " of " + j.seconds + " s is as long as a shot beside it"); });
    mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
    await joinVideos(made, joins, made[0].fps, path.resolve(out));
    console.log("wrote " + path.resolve(out) + ", " + shots.length + " shots");
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
