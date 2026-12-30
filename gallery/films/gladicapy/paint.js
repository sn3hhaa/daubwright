// Paints every drawing the film needs with the Skill's engine, one at a time, for paint.mjs to save.
import { createStage } from "./engine/index.js";
import { hand } from "./engine/hand.js";
import { art } from "./art.js";
const stages = {}, stageAt = async (k) => stages[k] ??= await createStage({ width: 1920, height: 1080, scale: k, seed: "gladicapy", paper: "#f3e6c8" });
window.paintOne = async (name, p) => {
  const t = performance.now(), d = art[name], stage = await stageAt(d.scale ?? 1), l = stage.layer({ w: d.w, h: d.h, seed: name });
  d.paint(l, hand(stage), p); const c = l.toCanvas(); l.dispose();
  const b = new Uint8Array(await (await c.convertToBlob({ type: "image/png" })).arrayBuffer()); let s = ""; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768));
  return { data: btoa(s), ms: performance.now() - t };
};
