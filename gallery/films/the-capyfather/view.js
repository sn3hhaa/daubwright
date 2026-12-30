import { art } from "./art.js";
import { flat } from "./flat.js";
import { FPS, FRAMES, H, W, frame, key } from "./story.js";
const from = Number(new URLSearchParams(location.search).get("from") ?? 0), to = Number(new URLSearchParams(location.search).get("to") ?? FRAMES);
/** Lays the finished paintings where the story says, on one canvas, and answers to capture.mjs. All the painting is the engine's. */
export async function film({ painted }) {
  const canvas = document.createElement("canvas"); canvas.width = W; canvas.height = H; document.body.append(canvas); const ctx = canvas.getContext("2d", { willReadFrequently: true }), cache = new Map(), frames = [];
  for (let f = from; f < to; f++) frames.push(frame(f));
  const need = new Map(); for (const l of frames) for (const d of l) need.set(key(d), [d.name, d.p]);
  const load = async (src) => { const im = new Image(); im.src = src; await im.decode(); return createImageBitmap(im); }; let paper = null;
  if (painted) { const names = await (await fetch("./paint/index.json")).json(); await Promise.all([...need.keys()].map(async (k) => names[k] ? cache.set(k, await load("./paint/" + names[k])) : cache.set(k, flat(art[need.get(k)[0]], need.get(k)[1])))); paper = await load("./paint/" + names["grain{}"]); }
  else for (const [k, [n, p]] of need) cache.set(k, flat(art[n], p));
  const render = (n) => { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; ctx.fillStyle = "#14100b"; ctx.fillRect(0, 0, W, H); ctx.imageSmoothingQuality = "high";
    for (const d of frames[n]) { const a = art[d.name], im = cache.get(key(d)); ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, d.a)); if (d.mode) ctx.globalCompositeOperation = d.mode;
      if (d.clip) { const c = frames[n][0].m; ctx.setTransform(...c); ctx.beginPath(); ctx.rect(...d.clip); ctx.clip(); }
      if (d.bend) bent(im, a, d); else { ctx.setTransform(...d.m); ctx.drawImage(im, -a.ax, -a.ay, a.w, a.h); } ctx.restore(); }
    if (paper) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 0.6; ctx.globalCompositeOperation = "soft-light"; ctx.drawImage(paper, 0, 0, W, H); ctx.globalCompositeOperation = "source-over"; } };
  /** A straight painted tube, laid along a line in thin overlapping slices. */
  function bent(im, a, d) { const p = d.bend, len = [0]; for (let i = 1; i < p.length; i++) len.push(len[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const L = len.at(-1), rx = im.width / a.w, st = 3, st2 = a.w; const at = (s) => { const u = Math.min(L, Math.max(0, s)); let i = 1; while (i < p.length - 1 && len[i] < u) i++; const q = (u - len[i - 1]) / (len[i] - len[i - 1] || 1), dir = (j) => { const x = p[Math.min(p.length - 1, j + 1)], y = p[Math.max(0, j - 1)]; return [x[0] - y[0], x[1] - y[1]]; }, e = dir(i - 1), g = dir(i), tx = e[0] + (g[0] - e[0]) * q, ty = e[1] + (g[1] - e[1]) * q, m = Math.hypot(tx, ty); let x = p[i - 1][0] + (p[i][0] - p[i - 1][0]) * q, y = p[i - 1][1] + (p[i][1] - p[i - 1][1]) * q; x += (tx / m) * (s - u); y += (ty / m) * (s - u); return [x, y, tx / m, ty / m]; };
    const k = L / a.bend; for (let x = 0; x < st2; x += st) { const [X, Y, c, s] = at((x - a.ax + st / 2) * k), v = d.k * (d.flip ? -1 : 1), w = Math.min(st * 2.4, st2 - x); ctx.setTransform(c * k, s * k, -s * v, c * v, X, Y); ctx.drawImage(im, x * rx, 0, w * rx, im.height, -st / 2, -a.ay, w, a.h); } }
  render(0);
  window.__daubwright = { contract: 1, ready: true, kind: "film", width: W, height: H, fps: FPS, frames: frames.length, canvas, hold: false, render };
}
