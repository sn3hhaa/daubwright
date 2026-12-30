// Paints every drawing the film needs with the Skill's engine, one at a time, for paint.mjs to save.
import { createStage } from "./engine/index.js";
import { hand } from "./engine/hand.js";
import { art } from "./art.js";
const stage = await createStage({ width: 1920, height: 1080, seed: "la la pond", paper: "#f3e6d2" }), h = hand(stage), page = { closed: true, pts: [[-20, -20], [1940, -20], [1940, 1100], [-20, 1100]] };
window.paintOne = async (name, p) => { const t = performance.now(), d = art[name] ?? { w: 1920, h: 1080, ax: 0, ay: 0, paint(s) { s.wash(page, { color: ["#8d8a86", "#7c7974", "#96918a"], patches: 0, mottle: 1, variation: 1, seed: "sheet" }); s.hatch(page, { color: "#a39d92", width: 26, spacing: 30, tooth: 1, pressure: 0.3, seed: "tooth" }); } };
  const l = stage.layer({ w: d.w, h: d.h, seed: name }); d.paint(l.view({ x: d.ax, y: d.ay }), h, p); const c = l.toCanvas(); l.dispose(); const b = new Uint8Array(await (await c.convertToBlob({ type: "image/png" })).arrayBuffer()); let s = ""; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return { data: btoa(s), ms: performance.now() - t }; };
