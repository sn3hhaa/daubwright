import { film, mix } from "./engine/index.js";
import { hand } from "./engine/hand.js";
import { art } from "./art.js";
import { CUTS, FPS, H, SECONDS, W, WH, WW, story, view } from "./story.js";
/** Large forms get thick oil over their coat, then a dark side and a light. */
let mirrored = false;
const thick = (stage) => { const h = hand(stage); const soft = h.model; h.model = (s, shape, o) => { const { strokes, coat, angle = 0, n = 30, len = [60, 134], wid = [14, 30], shade, lit, dark, light, seed = "model" } = o, c = strokes ?? coat;
  soft(s, shape, { ...o, n: Math.round(n * 0.5), shade: undefined, lit: undefined });
  const mid = mix(c[0], c.at(-1), 0.5), near = [...c, coat[0]].map((q) => mix(q, mid, 0.34)), small = Math.min(1, len[1] / 130);
  s.oil(shape, { color: near, flow: angle, width: wid.map((v) => v * 0.55), length: len.map((v) => v * 1.15), cover: 0.78, ridge: 0.42 + 0.2 * small, load: 0.7, dry: 0.45, vary: 0.25, jitter: 0.13, edge: 3, opacity: 0.86, light: mirrored ? -0.94 : -2.2, seed: seed + " oil" });
  h.rub(s, shape, near[1], { seed: seed + " bloom", press: 0.34, film: 0.16, width: 9, within: shape, angle: typeof angle === "number" ? angle : 0.6 });
  if (shade) s.wash(shade, { color: dark ?? coat.at(-1), soft: 20, opacity: 0.5, patches: 0, mottle: 1, within: shape, seed: seed + " dark" }), h.rub(s, shade, dark ?? coat.at(-1), { seed: seed + " dark chalk", press: 0.45, film: 0.1, within: shape });
  if (lit) h.rub(s, lit, light ?? "#ffd98f", { seed: seed + " lit", press: 0.62, film: 0.22, within: shape, angle: typeof angle === "number" ? angle : 0.2 }); return s; };
 return h; };
const cast = Object.fromEntries(Object.entries(art).map(([name, d]) => [name, { w: d.w, h: d.h, anchor: [d.ax, d.ay], ...(d.bend && { reach: d.bend }), paint(s, h, p) { mirrored = /^don[BHCLE]/.test(name); d.paint(s, h, p); } }]));
film({ width: W, height: H, fps: FPS, seconds: SECONDS, seed: "capyfather", paper: "#e9d7b4", back: "#14100b", grain: 0.6, world: { w: WW, h: WH }, cuts: CUTS, camera: view, hand: thick, cast, story });
