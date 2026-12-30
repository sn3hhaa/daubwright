import { art } from "./art.js";
import { flat } from "./flat.js";
import { FPS, FRAMES, H, W, frame, key } from "./story.js";
const from = Number(new URLSearchParams(location.search).get("from") ?? 0), to = Number(new URLSearchParams(location.search).get("to") ?? FRAMES);
/** Puts the drawings where the story says, on one canvas, and answers to run.mjs. */
export async function film({ painted }) {
  const make = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return c; }, canvas = make(), dark = make(); document.body.append(canvas);
  const ctx = canvas.getContext("2d", { willReadFrequently: true }), sh = dark.getContext("2d"), cache = new Map(), names = painted ? await (await fetch("./paint/index.json")).json() : null;
  const load = async (k) => { const im = new Image(); im.src = "./paint/" + names[k]; await im.decode(); return createImageBitmap(im); };
  if (painted) { const need = new Set(["shade{}"]); for (let f = from; f < to; f++) for (const d of frame(f)) if (d.name !== "shadows") need.add(key(d)); const all = [...need]; await Promise.all(Array.from({ length: 8 }, async () => { while (all.length) { const k = all.pop(); if (!names[k]) throw new Error("not painted: " + k); cache.set(k, await load(k)); } })); }
  const get = (d) => { const k = key(d); if (!cache.has(k)) cache.set(k, flat(art[d.name], d.p)); return cache.get(k); }, paper = painted ? await load("grain{}") : null, tone = painted ? cache.get("shade{}") : null;
  const draw = (c, d, m) => { const a = art[d.name]; c.save(); if (d.clip) { c.setTransform(1, 0, 0, 1, 0, 0); c.beginPath(); d.clip.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.clip(); } c.setTransform(...m); c.drawImage(get(d), -a.ax, -a.ay, a.w, a.h); c.restore(); };
  const render = (n) => {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; ctx.fillStyle = "#ead9b4"; ctx.fillRect(0, 0, W, H); ctx.imageSmoothingQuality = sh.imageSmoothingQuality = "high";
    const list = frame(n + from);
    for (const d of list) {
      if (d.name === "shadows") { // everybody's long shadow at once, cut from their own painted shapes, in violet paint
        sh.setTransform(1, 0, 0, 1, 0, 0); sh.globalCompositeOperation = "source-over"; sh.globalAlpha = 1; sh.clearRect(0, 0, W, H); for (const q of list) if (q.cast) { sh.globalAlpha = q.a; draw(sh, { ...q, clip: null }, q.cast); }
        sh.setTransform(1, 0, 0, 1, 0, 0); sh.globalAlpha = 1; sh.globalCompositeOperation = "source-in"; if (tone) { sh.setTransform(...d.m); sh.translate(-2700, -900); sh.scale(4, 4); sh.fillStyle = sh.createPattern(tone, "repeat"); sh.fillRect(-1024, -1024, 4096, 4096); } else { sh.fillStyle = "#6d5a9a"; sh.fillRect(0, 0, W, H); }
        ctx.globalAlpha = 0.72; ctx.globalCompositeOperation = "multiply"; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.filter = "blur(1.2px)"; ctx.drawImage(dark, 0, 0); ctx.filter = "none"; ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; continue; }
      ctx.globalAlpha = Math.min(1, d.a); if (d.mode) ctx.globalCompositeOperation = d.mode; draw(ctx, d, d.m); ctx.globalCompositeOperation = "source-over"; }
    if (paper) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 0.8; ctx.globalCompositeOperation = "soft-light"; ctx.drawImage(paper, 0, 0); ctx.globalCompositeOperation = "source-over"; } };
  render(0);
  window.__daubwright = { contract: 1, ready: true, kind: "film", width: W, height: H, fps: FPS, frames: to - from, canvas, hold: false, render };
}
