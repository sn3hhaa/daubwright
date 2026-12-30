import { art } from "./art.js";
import { flat } from "./flat.js";
import { FPS, FRAMES, H, W, frame, key, walk } from "./story.js";
const q = new URLSearchParams(location.search), from = Number(q.get("from") ?? 0), to = Number(q.get("to") ?? FRAMES);
const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
/** Puts the drawings where the story says. Each drawing is painted once; it is only moved, turned or bent, so its strokes stay on it. */
export async function film({ painted }) {
  const canvas = document.createElement("canvas"); canvas.width = W; canvas.height = H; document.body.append(canvas); const ctx = canvas.getContext("2d", { willReadFrequently: true }), cache = new Map(), tmp = document.createElement("canvas"); tmp.width = tmp.height = 900; const tx = tmp.getContext("2d");
  const need = new Map(); for (let f = from; f < to; f++) walk(frame(f), (d) => need.set(key(d), d));
  if (painted) { const names = await (await fetch("./paint/index.json")).json(); need.set("grain{}", { name: "grain", p: {} }); for (const k of need.keys()) { const im = new Image(); im.src = "./paint/" + names[k]; await im.decode(); cache.set(k, await createImageBitmap(im)); } }
  const get = (d) => { const k = key(d); if (!cache.has(k)) cache.set(k, flat(art[d.name], d.p)); return cache.get(k); };
  /** Horizontal strips of a picture, each on its own piece of a bent spine. */
  const strips = (c, m, im, w, h, ax, ay, bend) => { const n = Math.ceil(h / 7), k = im.width / w; for (let i = n - 1; i >= 0; i--) { const y0 = i * 7, y1 = Math.min(h, y0 + 7), up = ay - (y0 + y1) / 2, b = bend(up); if (y1 <= y0) continue; c.setTransform(...mul(m, b)); const e = 1.2; c.drawImage(im, 0, Math.max(0, y0 - e) * k, im.width, (y1 - y0 + e * 2) * k, -ax, -(y1 - y0) / 2 - e, w, y1 - y0 + e * 2); } };
  const draw = (c, list, base) => { for (const d of list) { c.globalAlpha = Math.min(1, d.a ?? 1); c.globalCompositeOperation = d.op ?? "source-over"; const m = base ? mul(base, d.m) : d.m;
    if (d.group) { tx.setTransform(1, 0, 0, 1, 0, 0); tx.clearRect(0, 0, 900, 900); draw(tx, d.group, [1, 0, 0, 1, 450, 760]); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; strips(c, m, tmp, 900, 900, 450, 760, d.bend); continue; }
    const a = art[d.name], im = get(d); if (d.bend) strips(c, m, im, a.w, a.h, a.ax, a.ay, d.bend); else { c.setTransform(...m); c.drawImage(im, -a.ax, -a.ay, a.w, a.h); } } };
  const render = (n) => { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; ctx.fillStyle = "#1d1440"; ctx.fillRect(0, 0, W, H); ctx.imageSmoothingQuality = tx.imageSmoothingQuality = "high"; draw(ctx, frame(from + n));
    if (painted) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 0.8; ctx.globalCompositeOperation = "soft-light"; ctx.drawImage(cache.get("grain{}"), 0, 0); } };
  render(0); window.__daubwright = { contract: 1, ready: true, kind: "film", width: W, height: H, fps: FPS, frames: to - from, canvas, hold: false, render };
}
