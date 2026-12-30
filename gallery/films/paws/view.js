import { art } from "./art.js";
import { flat } from "./flat.js";
import { FPS, FRAMES, H, W, frame, key } from "./story.js";
const ask = new URLSearchParams(location.search), from = Number(ask.get("from") ?? 0), to = Number(ask.get("to") ?? FRAMES);
/** Puts the paintings where the story says, on one canvas, and answers to run.mjs and capture.mjs. */
export async function film({ painted }) {
  const canvas = document.createElement("canvas"); canvas.width = W; canvas.height = H; document.body.append(canvas); const ctx = canvas.getContext("2d", { willReadFrequently: true }), cache = new Map(), names = painted ? await (await fetch("./paint/index.json")).json() : null;
  const load = async (k) => { const im = new Image(); im.src = "./paint/" + names[k]; await im.decode(); return createImageBitmap(im); };
  if (painted) { const need = new Set(); for (let f = from; f < to; f++) for (const d of frame(f)) need.add(key(d)); await Promise.all([...need].map(async (k) => cache.set(k, await load(k)))); }
  const get = (d) => { const k = key(d); if (!cache.has(k)) cache.set(k, flat(art[d.name], d.p)); return cache.get(k); }, paper = painted ? await load("grain{}") : null;
  const render = (n) => { const f = from + n, t = f / FPS; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = "#17a9ad"; ctx.fillRect(0, 0, W, H); ctx.imageSmoothingQuality = "high";
    for (const d of frame(f)) { const a = art[d.name]; ctx.save(); if (d.clip) { const { y, x0, z } = d.clip; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.beginPath(); ctx.moveTo(-10, -4000); ctx.lineTo(-10, y); for (let x = -10; x <= W + 20; x += 10) { const w = (x - x0) / z; ctx.lineTo(x, y + z * (4 * Math.sin(w / 27 + t * 2.6) + 2.4 * Math.sin(w / 11 - t * 3.4))); } ctx.lineTo(W + 20, -4000); ctx.clip(); } ctx.setTransform(...d.m); ctx.globalAlpha = Math.min(1, d.a); ctx.drawImage(get(d), -a.ax, -a.ay, a.w, a.h); ctx.restore(); }
    if (paper) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "soft-light"; ctx.drawImage(paper, 0, 0, W, H); ctx.globalCompositeOperation = "source-over"; } };
  render(0); window.__daubwright = { contract: 1, ready: true, kind: "film", width: W, height: H, fps: FPS, frames: to - from, canvas, hold: false, render };
}
