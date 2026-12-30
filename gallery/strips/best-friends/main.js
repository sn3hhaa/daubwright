// "Paint a photo booth strip of two best friends being silly, four pictures, with kawaii stickers."
import { createStage } from "./engine/index.js";
import { createRepainter } from "./engine/repaint.js";
import { arrange, paintCard, paintMounts, paintStickers } from "./kawaii.js";
import { H as h, W as w, model, rain } from "./friends.js";

const width = 1200, edge = 88, gap = 64, W = width - 2 * edge, H = Math.round((W * h) / w), height = edge * 2 + H * 4 + gap * 3;
const frames = [0, 1, 2, 3].map((i) => ({ x: edge, y: edge + i * (H + gap), w: W, h: H }));
// Faces as shares of each picture: x, y and height. The brush is finest here, and no sticker lands on one.
const FACES = [[[0.27, 0.57, 0.8], [0.72, 0.52, 0.85]], [[0.28, 0.42, 0.5], [0.72, 0.4, 0.55]], [[0.28, 0.5, 0.6], [0.73, 0.46, 0.65]], [[0.305, 0.57, 0.56], [0.685, 0.54, 0.6]]];
const design = { stickers: "kawaii" }, canvas = (cw, ch) => new OffscreenCanvas(cw, ch), whole = { width: 1, height: 1, alpha: new Uint8Array([255]) };

const pictures = [], placed = [];
for (const [i, frame] of frames.entries()) {
  const small = await createStage({ canvas: canvas(w, h), width: w, height: h, seed: "friends" + i, paper: "#fbf6ea" }), place = small.layer({ w, h, seed: "place" }), friends = small.layer({ w, h, seed: "friends" });
  model(i, place, friends);
  const both = canvas(w, h), x = both.getContext("2d", { willReadFrequently: true }); x.fillStyle = "#fbf6ea"; x.fillRect(0, 0, w, h); x.drawImage(place.toCanvas(), 0, 0, w, h); x.drawImage(friends.toCanvas(), 0, 0, w, h);
  const cut = canvas(w, h), q = cut.getContext("2d", { willReadFrequently: true }); q.drawImage(friends.toCanvas(), 0, 0, w, h);
  const px = x.getImageData(0, 0, w, h), a = q.getImageData(0, 0, w, h).data, alpha = Uint8Array.from({ length: w * h }, (_, k) => a[k * 4 + 3]);
  small.dispose();

  // Repaint it stroke by stroke: the place broadly, then the friends more closely inside their own shapes.
  const stage = await createStage({ canvas: canvas(W, H), width: W, height: H, seed: "booth" + i, paper: "#fbf6ea" }), plane = stage.plane("booth", { depth: 1 }), o = { width: W, height: H, line: false, light: false };
  const far = createRepainter(stage, { ...o, detail: 0.7, seed: "place" + i }), near = createRepainter(stage, { ...o, detail: 0.95, seed: "friends" + i });
  plane.sprite(far.paint(px, { figure: whole, ground: false, fresh: true }));
  plane.sprite(near.paint(px, { figure: { width: w, height: h, alpha }, ground: false, fresh: true, keep: FACES[i].map(([fx, fy, size]) => ({ x: fx, y: fy, size })) }));
  if (i === 3) { const wet = stage.layer({ w: W, h: H, seed: "rain" }); rain(wet, W, H, FACES[i]); plane.sprite(wet); }
  stage.render(); const c = canvas(W, H); c.getContext("2d").drawImage(stage.canvas, 0, 0, W, H); pictures.push(c); far.dispose(); near.dispose(); stage.dispose();
  placed.push({ ...frame, faces: FACES[i].map(([fx, fy, size]) => ({ x: frame.x + fx * W, y: frame.y + fy * H, r: size * H * 0.56 })), person: (X, Y) => { const u = Math.round(((X - frame.x) / W) * w), v = Math.round(((Y - frame.y) / H) * h); return u < 0 || v < 0 || u >= w || v >= h ? 0 : alpha[v * w + u] / 255; } });
}

// The card, white mounts, the pictures with a brushed edge, and the stickers over everything.
const s = await createStage({ width, height, seed: "booth", paper: "#fbf6ea" }), base = s.plane("card", { depth: 1 }), card = s.layer({ w: width, h: height, seed: "card" }), top = s.layer({ w: width, h: height, seed: "top" });
paintCard(card, design, width, height, frames); paintMounts(card, frames); base.sprite(card);
const all = canvas(width, height), t = all.getContext("2d", { willReadFrequently: true });
for (const [i, f] of frames.entries()) {
  const l = s.layer({ w: W, h: H, seed: "edge" + i }), e = canvas(W, H), x = e.getContext("2d"), { rect } = await import("./engine/index.js");
  l.wash(rect(9, 9, W - 18, H - 18), { color: "#000000", mottle: 0, variation: 0, patches: 0, pooling: 0, wobble: 5, rough: 0.9 }); x.drawImage(l.toCanvas(), 0, 0, W, H); x.globalCompositeOperation = "source-in"; x.drawImage(pictures[i], 0, 0); t.drawImage(e, f.x, f.y); l.dispose();
}
const stickers = arrange(design, width, height, placed, "friends", []), last = frames[3];
// Anything that landed on the umbrella goes to the foot of the picture instead.
for (const p of stickers) if (p.r > 50 && Math.hypot(p.x - (last.x + W / 2), p.y - (last.y + H * 0.1)) < W * 0.17 + p.r) { p.x = last.x + W * 0.8; p.y = last.y + H; }
paintStickers(s, stickers, design, "friends")(t, 0);
top.paste(t.getImageData(0, 0, width, height)); base.sprite(top); s.render();
