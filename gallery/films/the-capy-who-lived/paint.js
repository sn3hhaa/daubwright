// Paints every drawing the film needs with the Skill's engine, one at a time, for paint.mjs to save.
import { createStage } from "./engine/index.js";
import { hand } from "./engine/hand.js";
import { art } from "./art.js";
const scale = Number(new URLSearchParams(location.search).get("scale") ?? 1);
const stage = await createStage({ width: 1920, height: 1080, scale, seed: "the capy who lived", paper: "#f1e6d0" }), h = hand(stage);
/** The paint keeps still from drawing to drawing; only the drawn lines are redrawn, so they breathe. */
const breathe = (s, b) => new Proxy(s, { get(o, k) { const v = o[k]; if (typeof v !== "function") return v; return (...a) => { if (b && (k === "contour" || k === "stroke") && a[1]?.seed) a[1] = { ...a[1], seed: a[1].seed + "~" + b }; const r = v.apply(o, a); return r === o ? breathe(o, b) : k === "view" ? breathe(r, b) : r; }; } });
window.paintOne = async (name, p) => {
  const t = performance.now();
  if (name === "grain") { const c = new OffscreenCanvas(1920, 1080), x = c.getContext("2d"), l = stage.layer({ w: 1920, h: 1080, seed: "grain" }); l.wash({ closed: true, pts: [[-20, -20], [1940, -20], [1940, 1100], [-20, 1100]] }, { color: ["#8d8a86", "#7c7974", "#96918a"], patches: 0, mottle: 1, variation: 1, seed: "sheet" }); l.hatch({ closed: true, pts: [[-20, -20], [1940, -20], [1940, 1100], [-20, 1100]] }, { color: "#a39d92", width: 26, spacing: 30, tooth: 1, pressure: 0.3, seed: "tooth" }); x.drawImage(l.toCanvas(), 0, 0); l.dispose(); return out(c, t); }
  const d = art[name], l = stage.layer({ w: d.w, h: d.h, seed: name }); d.paint(breathe(l, p.b ?? 0), h, p); const c = l.toCanvas(); l.dispose(); return out(c, t);
};
async function out(c, t) { const b = new Uint8Array(await (await c.convertToBlob({ type: "image/png" })).arrayBuffer()); let s = ""; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return { data: btoa(s), ms: performance.now() - t, w: c.width, h: c.height }; }
window.__daubwright ??= {}; window.paintReady = true;
