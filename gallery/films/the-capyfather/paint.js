// Paints every drawing the film needs with the Skill's engine, one at a time, for paint.mjs to save.
import { createStage, mix } from "./engine/index.js";
import { hand } from "./engine/hand.js";
import { art } from "./art.js";
const scale = Number(new URLSearchParams(location.search).get("scale") ?? 2);
const stage = await createStage({ width: 1920, height: 1080, scale, seed: "capyfather", paper: "#e9d7b4" }), h = hand(stage);

/** Large forms get the Skill's thick oil over their coat: ridged strokes that run the way the form does. Then its dark side and its light. */
const soft = h.model; h.model = (s, shape, o) => { const { strokes, coat, angle = 0, n = 30, len = [60, 134], wid = [14, 30], shade, lit, dark, light, seed = "model" } = o, c = strokes ?? coat;
  soft(s, shape, { ...o, n: Math.round(n * 0.5), shade: undefined, lit: undefined });
  const mid = mix(c[0], c.at(-1), 0.5), near = [...c, coat[0]].map((q) => mix(q, mid, 0.34)), small = Math.min(1, len[1] / 130);
  s.oil(shape, { color: near, flow: angle, width: wid.map((v) => v * 0.55), length: len.map((v) => v * 1.15), cover: 0.78, ridge: 0.42 + 0.2 * small, load: 0.7, dry: 0.45, vary: 0.25, jitter: 0.13, edge: 3, opacity: 0.86, light: window.mirrored ? -0.94 : -2.2, seed: seed + " oil" });
  h.rub(s, shape, near[1], { seed: seed + " bloom", press: 0.34, film: 0.16, width: 9, within: shape, angle: typeof angle === "number" ? angle : 0.6 });
  if (shade) s.wash(shade, { color: dark ?? coat.at(-1), soft: 20, opacity: 0.5, patches: 0, mottle: 1, within: shape, seed: seed + " dark" }), h.rub(s, shade, dark ?? coat.at(-1), { seed: seed + " dark chalk", press: 0.45, film: 0.1, within: shape });
  if (lit) h.rub(s, lit, light ?? "#ffd98f", { seed: seed + " lit", press: 0.62, film: 0.22, within: shape, angle: typeof angle === "number" ? angle : 0.2 }); return s; };
window.paintOne = async (name, p) => {
  const t = performance.now();
  if (name === "grain") { const c = new OffscreenCanvas(1920 * scale, 1080 * scale), x = c.getContext("2d"), l = stage.layer({ w: 1920, h: 1080, seed: "grain" }); l.wash({ closed: true, pts: [[-20, -20], [1940, -20], [1940, 1100], [-20, 1100]] }, { color: ["#8d8a86", "#7c7974", "#96918a"], patches: 0, mottle: 1, variation: 1, seed: "sheet" }); l.hatch({ closed: true, pts: [[-20, -20], [1940, -20], [1940, 1100], [-20, 1100]] }, { color: "#a39d92", width: 26, spacing: 30, tooth: 1, pressure: 0.3, seed: "tooth" }); x.drawImage(l.toCanvas(), 0, 0); l.dispose(); return out(c, t); }
  const d = art[name], l = stage.layer({ w: d.w, h: d.h, seed: name }); window.mirrored = /^don[BHCLE]/.test(name); d.paint(l, h, p); const c = l.toCanvas(); l.dispose(); return out(c, t);
};
async function out(c, t) { const b = new Uint8Array(await (await c.convertToBlob({ type: "image/png" })).arrayBuffer()); let s = ""; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return { data: btoa(s), ms: performance.now() - t, w: c.width, h: c.height }; }
window.__daubwright ??= {}; window.paintReady = true;
