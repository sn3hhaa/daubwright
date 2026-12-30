import { art } from "./art.js";
import { flat } from "./flat.js";
import { FPS, FRAMES, H, W, frame, key } from "./story.js";
const from = Number(new URLSearchParams(location.search).get("from") ?? 0), to = Number(new URLSearchParams(location.search).get("to") ?? FRAMES);
/** Puts the drawings where the story says, on one canvas, and answers to run.mjs. */
export async function film({ painted }) {
  const canvas = document.createElement("canvas"); canvas.width = W; canvas.height = H; document.body.append(canvas); const ctx = canvas.getContext("2d", { willReadFrequently: true }), cache = new Map(), frames = new Map();
  const names = painted ? await (await fetch("./paint/index.json")).json() : null, load = async (k) => { const im = new Image(); im.src = "./paint/" + names[k]; await im.decode(); return createImageBitmap(im); };
  const paper = painted ? await load("grain{}") : null;
  /** Drawings are loaded when a frame first needs them and dropped a while after the last use. */
  const ready = async (n) => { const l = frame(n + from); frames.set(n, l); for (const d of l) { const k = d.rope ? d.rope + "{}" : key(d); if (!cache.has(k)) cache.set(k, { im: painted ? await load(k) : flat(art[d.rope ?? d.name], d.p ?? {}), n }); cache.get(k).n = n; } for (const [k, v] of cache) if (n - v.n > 40) { v.im.close?.(); cache.delete(k); } return l; };
  const render = async (n) => { const l = await ready(n); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; ctx.fillStyle = "#1a0c1c"; ctx.fillRect(0, 0, W, H); ctx.imageSmoothingQuality = "high";
    for (const d of l) { ctx.save(); for (const c of d.clip ?? []) { ctx.setTransform(...c.m); ctx.beginPath(); c.pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.clip(); }
      ctx.globalAlpha = Math.min(1, d.a ?? 1); if (d.blend) ctx.globalCompositeOperation = d.blend;
      if (d.rope) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.strokeStyle = ctx.createPattern(cache.get(d.rope + "{}").im, "repeat"); ctx.lineWidth = d.w; ctx.lineCap = ctx.lineJoin = "round"; ctx.beginPath(); d.pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); }
      else { const a = art[d.name]; ctx.setTransform(...d.m); ctx.drawImage(cache.get(key(d)).im, -a.ax, -a.ay, a.w, a.h); }
      ctx.restore(); }
    if (paper) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "soft-light"; ctx.drawImage(paper, 0, 0, W, H); ctx.globalCompositeOperation = "source-over"; } };
  await render(0);
  window.__daubwright = { contract: 1, ready: true, kind: "film", width: W, height: H, fps: FPS, frames: to - from, canvas, hold: false, render };
}
