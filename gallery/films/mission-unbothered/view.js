import { art } from "./art.js";
import { flat } from "./flat.js";
import { FPS, FRAMES, H, W, frame, key } from "./story.js";
const from = Number(new URLSearchParams(location.search).get("from") ?? 0), to = Number(new URLSearchParams(location.search).get("to") ?? FRAMES);
/** Puts the drawings where the story says, on one canvas, and answers to capture.mjs. */
export async function film({ painted }) {
  const canvas = document.createElement("canvas"); canvas.width = W; canvas.height = H; document.body.append(canvas); const ctx = canvas.getContext("2d", { willReadFrequently: true }), cache = new Map(), frames = [];
  for (let f = from; f < to; f++) frames.push(frame(f));
  const need = new Map(); for (const l of frames) for (const d of l) d.rope ? need.set(d.rope + "{}", [d.rope, {}]) : need.set(key(d), [d.name, d.p]);
  if (painted) { const names = await (await fetch("./paint/index.json")).json(); await Promise.all([...need.keys()].map(async (k) => { const im = new Image(); im.src = "./paint/" + names[k]; await im.decode(); cache.set(k, await createImageBitmap(im)); })); }
  const get = (k, name, p) => { if (!cache.has(k)) cache.set(k, flat(art[name], p)); return cache.get(k); };
  const paper = painted ? await grain() : null;
  /** The painted rope laid along a line, its twist held to the rope and not to the screen. The end at the ring is where it is measured from. */
  const twine = (im, line, w) => { const pts = []; for (let i = line.length - 1; i > 0; i--) { const [a, b] = [line[i], line[i - 1]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 14)); for (let k = 0; k < n; k++) pts.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } pts.push(line[0]); const k = im.height / (w * 2.2); let u = 0;
    for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), sw = Math.min(im.width - 2, (l + 1.5) * k); if (l < 0.01) continue; if (u + sw > im.width) u = 0; const c = (b[0] - a[0]) / l, s = (b[1] - a[1]) / l; ctx.setTransform(c, s, -s, c, a[0], a[1]); ctx.globalAlpha = 1; ctx.drawImage(im, u, 0, sw, im.height, -0.5, -w * 1.1, l + 1.5, w * 2.2); u += l * k; } };
  const render = (n) => { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; ctx.fillStyle = "#141c28"; ctx.fillRect(0, 0, W, H); ctx.imageSmoothingQuality = "high";
    for (const d of frames[n]) {
      if (d.rope) { twine(get(d.rope + "{}", d.rope, {}), d.pts, d.w); continue; }
      const a = art[d.name], im = get(key(d), d.name, d.p); ctx.save();
      if (d.clip) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.beginPath(); ctx.rect(d.clip[0], d.clip[1], d.clip[2] - d.clip[0], d.clip[3] - d.clip[1]); ctx.clip(); }
      ctx.setTransform(...d.m); ctx.globalAlpha = Math.min(1, d.a); if (d.mode) ctx.globalCompositeOperation = d.mode;
      if (d.cut != null) { const w = Math.min(a.w, d.cut + a.ax); if (w > 1) ctx.drawImage(im, 0, 0, im.width * w / a.w, im.height, -a.ax, -a.ay, w, a.h); } else ctx.drawImage(im, -a.ax, -a.ay, a.w, a.h);
      ctx.restore(); }
    if (paper) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "soft-light"; ctx.drawImage(paper, 0, 0); ctx.globalCompositeOperation = "source-over"; } };
  render(0);
  window.__daubwright = { contract: 1, ready: true, kind: "film", width: W, height: H, fps: FPS, frames: frames.length, canvas, hold: false, render };
}
/** One sheet of paper under the whole film: its tooth stays still while everything moves. */
async function grain() { const names = await (await fetch("./paint/index.json")).json(), im = new Image(); im.src = "./paint/" + names["grain{}"]; await im.decode(); return im; }
