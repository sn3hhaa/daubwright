import { art } from "./art.js";
import { flat } from "./flat.js";
import { FPS, FRAMES, H, W, frame, key } from "./story.js";
const from = Number(new URLSearchParams(location.search).get("from") ?? 0), to = Number(new URLSearchParams(location.search).get("to") ?? FRAMES);
/** Puts the drawings where the story says, on one canvas, and answers to capture.mjs. */
export async function film({ painted }) {
  const night = new OffscreenCanvas(W, H), canvas = document.createElement("canvas"); canvas.width = W; canvas.height = H; document.body.append(canvas); const ctx = canvas.getContext("2d", { willReadFrequently: true }), cache = new Map(), frames = [];
  for (let f = from; f < to; f++) frames.push(frame(f));
  const need = new Map(); for (const l of frames) for (const d of l) d.shade ? 0 : d.rope ? need.set(d.rope + "{}", [d.rope, {}]) : need.set(key(d), [d.name, d.p]);
  if (painted) { const names = await (await fetch("./paint/index.json")).json(); await Promise.all([...need.keys()].map(async (k) => { const im = new Image(); im.src = "./paint/" + names[k]; await im.decode(); cache.set(k, await createImageBitmap(im)); })); }
  const get = (k, name, p) => { if (!cache.has(k)) cache.set(k, flat(art[name], p)); return cache.get(k); };
  const paper = painted ? await grain() : null;
  const render = (n) => { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; ctx.fillStyle = "#2a2438"; ctx.fillRect(0, 0, W, H); ctx.imageSmoothingQuality = "high";
    for (const d of frames[n]) {
      if (d.shade) { // darkness, with soft holes where something gives light
        const k = night.getContext("2d"); k.setTransform(1, 0, 0, 1, 0, 0); k.globalCompositeOperation = "copy"; k.fillStyle = `rgba(${d.tint},${d.shade})`; k.fillRect(0, 0, W, H); k.globalCompositeOperation = "destination-out";
        for (const [x, y, r, a] of d.holes) { const g = k.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(0.45, `rgba(0,0,0,${a * 0.55})`); g.addColorStop(1, "rgba(0,0,0,0)"); k.fillStyle = g; k.fillRect(x - r, y - r, r * 2, r * 2); }
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(night, 0, 0); continue; }
      if (d.rope) { const im = get(d.rope + "{}", d.rope, {}); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = Math.min(1, d.a ?? 1); ctx.strokeStyle = ctx.createPattern(im, "repeat"); ctx.lineWidth = d.w; ctx.lineCap = ctx.lineJoin = "round"; ctx.beginPath(); d.pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); continue; }
      const a = art[d.name], im = get(key(d), d.name, d.p); ctx.save(); if (d.clip) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.beginPath(); if (d.clip.r) ctx.arc(d.clip.x, d.clip.y, d.clip.r, 0, 7); else ctx.rect(...d.clip); ctx.clip(); } ctx.setTransform(...d.m); ctx.globalAlpha = Math.min(1, d.a); if (d.light) ctx.globalCompositeOperation = "screen"; ctx.drawImage(im, -a.ax, -a.ay, a.w, a.h); ctx.restore(); }
    if (paper) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "soft-light"; ctx.drawImage(paper, 0, 0); ctx.globalCompositeOperation = "source-over"; } };
  render(0);
  window.__daubwright = { contract: 1, ready: true, kind: "film", width: W, height: H, fps: FPS, frames: frames.length, canvas, hold: false, render };
}
/** One sheet of paper under the whole film: its tooth stays still while everything moves. */
async function grain() { const names = await (await fetch("./paint/index.json")).json(), im = new Image(); im.src = "./paint/" + names["grain{}"]; await im.decode(); return im; }
