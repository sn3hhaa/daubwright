#!/usr/bin/env node
// Downloads MediaPipe's hand tracking once, checks it, and puts it beside the finger frame page.
import { createHash } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { isMain, run } from "./lib/cli.mjs";

const HELP = `get-hand-tracking: fetch the hand tracking the finger frame needs. About 17 MB, once.

  node get-hand-tracking.mjs [--force]

MediaPipe Tasks Vision 0.10.21 from jsDelivr and the Hand Landmarker model from Google, both Apache-2.0.
Nothing is sent. Later MediaPipe releases report usage to Google, so do not change the version.`;

const CODE = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/";
export const FILES = {
  vision: [CODE + "vision_bundle.mjs", "40f4123dfcd75cfa58add046919cc6f52fde66f009ff582997c09ba54c6ba27c"],
  loader: [CODE + "wasm/vision_wasm_internal.js", "4a97e2520ba506c680ecd6ba6acfb146888afa0e2746d57f205352bc6ebb82eb"],
  wasm: [CODE + "wasm/vision_wasm_internal.wasm", "f00ec4731faa23b3e714d00e88d4d10e2df5c0a427d3a2b4ae6e3526fdd14ef7"],
  model: ["https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task", "fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1"],
};
export const TARGET = path.join(path.dirname(path.dirname(fileURLToPath(import.meta.url))), "assets/finger-frame/hand-tracking.js");

export async function getHandTracking() {
  const pack = {};
  for (const [name, [url, sum]] of Object.entries(FILES)) {
    const r = await fetch(url).catch((e) => { throw new Error("cannot reach " + new URL(url).host + ": " + (e.cause?.message ?? e.message)); });
    if (!r.ok) throw new Error(url + " answered " + r.status);
    const bytes = Buffer.from(await r.arrayBuffer());
    if (createHash("sha256").update(bytes).digest("hex") !== sum) throw new Error(url + " does not match its checksum; nothing was saved");
    pack[name] = gzipSync(bytes, { level: 9 }).toString("base64");
  }
  writeFileSync(TARGET, "// MediaPipe Tasks Vision 0.10.21 and Hand Landmarker, Copyright The MediaPipe Authors, Apache-2.0. Gzipped, unmodified.\nwindow.__daubwrightHands=" + JSON.stringify(pack) + ";\n");
}

if (isMain(import.meta.url)) await run(HELP, { force: { type: "boolean" } }, async (opt) => {
  if (existsSync(TARGET) && !opt.force) { console.log("already here: " + TARGET); return; }
  await getHandTracking(); console.log("wrote " + TARGET);
});
