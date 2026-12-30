// One photo as a moving picture: the place and the person painted apart by the engine, then moved like something remembered. The paint is made once, so it never flickers.
import { createPeopleFinder } from "../people/index.ts";
import { createFinder, createRepainter } from "../repaint/index.ts";
import { warp } from "../motion/warp.ts";
import { clamp, makeRng, smoothstep } from "../math.ts";
import { curve, ellipse } from "../shapes.ts";
import { heads, smallFaces, smallNotes } from "./closer.ts";
import { find } from "./index.ts";
import { accents, study, traced } from "./drawn.ts";
import { floating, glowing, inkOf, paintHeads, paintPhoto, revealPhoto } from "./reveal.ts";
import type { Look } from "./drawn.ts";
import type { Sitting } from "./index.ts";
import type { Alpha } from "../repaint/index.ts";
import type { Pixels } from "../motion/warp.ts";
import type { Hex, Layer, Stage, StageOptions } from "../types.ts";

export interface MovingOptions { seconds?: number; fps?: number; /** Longer side in px. */ size?: number; /** Old film: warm faded colours, grain, dust, an unsteady gate. */ film?: boolean; /** Hair, breath and head: 0 still, 1 a light breeze. */ life?: number; /** Two blinks, if the eyes can be placed. */ blink?: boolean; /** still, in, out or hand: what the camera does. */ camera?: "still" | "in" | "out" | "hand"; /** What stays as the photo has it, with the paint round it: nothing, the faces, the people, or the whole photo, which leaves light, colour, grain, dust and movement to the engine. */ keep?: "none" | "face" | "person" | "photo"; detail?: number; loop?: boolean; seed?: string; /** What it is painted in. Default oil, or gouache when it turns into its painting. */ look?: Look; /** light, dark or a colour. */ paper?: string; /** Close to the photo, for when that is asked for. Without it the photo becomes a Daubwright picture. */ realistic?: boolean; /** Paint faces too small for the brush closer to the photo. Default true. */ closer?: boolean; /** Turn the real photo into its painting. */ reveal?: boolean; /** One finished picture: nothing moves. */ still?: boolean; /** Lines traced from the photo: chalk, pencil or a colour. */ outline?: string; dust?: boolean; /** Loose strokes round the picture, in this colour. */ accents?: Hex; glow?: boolean }
export interface Moving { width: number; height: number; frames: number; fps: number; notes: string[]; draw(i: number): OffscreenCanvas }

const TAU = Math.PI * 2, UPPER = [[33, 246, 161, 160, 159, 158, 157, 173, 133], [362, 398, 384, 385, 386, 387, 388, 466, 263]] as const, LOWER = [[33, 7, 163, 144, 145, 153, 154, 155, 133], [362, 382, 381, 380, 374, 373, 390, 249, 263]] as const;
const canvas = (w: number, h: number) => { const x = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true })!; x.imageSmoothingQuality = "high"; return x; };
/** The place without the person: what is round them, spread inward. They cover it but for a sliver when they move. */
function emptied(photo: OffscreenCanvas, person: OffscreenCanvas): OffscreenCanvas {
  const { width: w, height: h } = photo, x = canvas(w, h), wide = canvas(w, h), r = Math.max(4, Math.min(w, h) * 0.012);
  for (let i = 0; i < 12; i++) wide.drawImage(person, Math.cos((i / 12) * TAU) * r, Math.sin((i / 12) * TAU) * r); x.drawImage(photo, 0, 0); x.globalCompositeOperation = "destination-out"; x.drawImage(wide.canvas, 0, 0);
  const holed = canvas(w, h); holed.drawImage(x.canvas, 0, 0); x.globalCompositeOperation = "destination-over"; let last = holed.canvas;
  for (let k = 2; k <= 256 && Math.min(w, h) / k > 2; k *= 2) { const s = canvas(Math.ceil(w / k), Math.ceil(h / k)); s.drawImage(last, 0, 0, s.canvas.width, s.canvas.height); last = s.canvas; x.drawImage(last, 0, 0, w, h); x.drawImage(last, 0, 0, w, h); }
  return x.canvas;
}

export async function movePhoto(createStage: (o: StageOptions) => Promise<Stage>, s: Sitting, o: MovingOptions = {}): Promise<Moving> {
  if (o.reveal || o.still) return revealPhoto(createStage, s, { ...o, look: o.look ?? "gouache" });
  const { seconds = 9, fps = 12, size = 1280, film = false, life = 1, blink = false, camera = "hand", keep: kept = "none", detail = 0.85, loop = false, seed = "moving", look: medium = "gouache" } = o, k = Math.min(1.5, size / Math.max(s.width, s.height)), W = Math.round((s.width * k) / 2) * 2, H = Math.round((s.height * k) / 2) * 2, frames = Math.max(1, Math.round(seconds * fps)), u = Math.min(W, H) / 1000, notes: string[] = [];
  const photo = canvas(W, H); photo.drawImage(s.frames[0]!, 0, 0, W, H); const px = photo.getImageData(0, 0, W, H), tools = { people: createPeopleFinder(), any: () => createFinder() }, seen = find(tools, s.frames[0]!, s.width, s.height, s.marks, null), small = kept === "none" ? smallFaces(seen.faces, W, H) : []; notes.push(...smallNotes(small, s.height, o.closer !== false));
  const cover = (c: OffscreenCanvas): Alpha => { const x = canvas(W, H); x.drawImage(c, 0, 0, W, H); const d = x.getImageData(0, 0, W, H).data, alpha = new Uint8Array(W * H); for (let i = 0; i < alpha.length; i++) alpha[i] = d[i * 4 + 3]!; return { width: W, height: H, alpha }; };
  if (!seen.faces.length) notes.push("no face was found, so only what stands out moves. If a face shows, mark it with --face");
  const stage = await createStage({ width: W, height: H, seed, paper: "#f6ead2" }), plane = stage.plane("all", { depth: 1 });
  const faded = (r: number, g: number, b: number) => { const l = r * 0.3 + g * 0.6 + b * 0.1, m = 0.8, f = (v: number, lift: number, top: number) => lift + ((l + (v - l) * m) / 255) * (top - lift); return [f(r, 34, 252), f(g, 24, 238), f(b, 26, 208)] as const; }, look = { width: W, height: H, sight: 700, seed, ...(film && { recolour: faded, light: false }) };
  const own = medium === "oil" && !!o.realistic, near = o.closer === false ? [] : heads(s.frames[0]!, W, H, small, (c, marks) => find(tools, c, c.width, c.height, marks, null), own && film ? faded : undefined);
  const mask = cover(seen.mask), person = canvas(W, H), ground = canvas(W, H), figure = canvas(W, H); person.drawImage(seen.mask, 0, 0, W, H);
  // Another medium is one whole picture: the person is cut from it, and the place behind them spread from the paint round them.
  if (!own) {
    const art = paintPhoto(stage, px, seen, medium, { paper: o.paper, detail, seed, close: !!o.realistic, near });
    if (film) { const x = art.canvas.getContext("2d")!, d = x.getImageData(0, 0, W, H); for (let i = 0; i < d.data.length; i += 4) { const [r, g, b] = faded(d.data[i]!, d.data[i + 1]!, d.data[i + 2]!); d.data[i] = r; d.data[i + 1] = g; d.data[i + 2] = b; } x.putImageData(d, 0, 0); }
    figure.drawImage(art.canvas, 0, 0); figure.globalCompositeOperation = "destination-in"; figure.drawImage(person.canvas, 0, 0); figure.globalCompositeOperation = "source-over"; ground.drawImage(emptied(art.canvas, person.canvas), 0, 0); ground.globalCompositeOperation = "destination-over"; ground.drawImage(art.canvas, 0, 0); ground.globalCompositeOperation = "source-over";
  } else {
  const place = createRepainter(stage, { ...look, detail: detail * 0.8, line: false }), back = plane.sprite(place.paint(canvas2pixels(emptied(photo.canvas, person.canvas)), { figure: { width: 1, height: 1, alpha: new Uint8Array([255]) }, ground: false, fresh: true })); stage.render();
  ground.drawImage(stage.canvas, 0, 0, W, H); back.remove(); place.dispose();
  const painter = createRepainter(stage, { ...look, detail, line: "own", seed: seed + "figure" }); figure.drawImage(painter.paint(px, { figure: mask, ground: false, fresh: true, ...(seen.skin && { fine: cover(seen.skin), faces: seen.faces }), ...(seen.hair && { hair: cover(seen.hair) }) }).toCanvas(), 0, 0, W, H); painter.dispose();
  for (const c of paintHeads(stage, W, H, near, "oil", { paper: o.paper, detail, seed })) figure.drawImage(c.canvas, 0, 0);
  }
  if (kept !== "none") {
    const own = canvas(W, H), d = new ImageData(new Uint8ClampedArray(px.data), W, H); if (film) for (let i = 0; i < d.data.length; i += 4) { const [r, g, b] = faded(d.data[i]!, d.data[i + 1]!, d.data[i + 2]!); d.data[i] = r; d.data[i + 1] = g; d.data[i + 2] = b; } own.putImageData(d, 0, 0);
    if (kept === "photo") ground.drawImage(own.canvas, 0, 0);
    const where = canvas(W, H); if (kept === "face") { for (const f of seen.faces) { const r = f.size * H * 0.62, g = where.createRadialGradient(0, 0, r * 0.72, 0, 0, r); g.addColorStop(0, "#000"); g.addColorStop(1, "#0000"); where.setTransform(0.86, 0, 0, 1, f.x * W, f.y * H); where.fillStyle = g; where.fillRect(-r, -r, r * 2, r * 2); } where.setTransform(1, 0, 0, 1, 0, 0); where.globalCompositeOperation = "destination-in"; }
    else figure.clearRect(0, 0, W, H); where.drawImage(person.canvas, 0, 0); own.globalCompositeOperation = "destination-in"; own.drawImage(where.canvas, 0, 0); figure.drawImage(own.canvas, 0, 0);
  }
  if (o.outline || o.accents) { const s2 = study(photo.getImageData(0, 0, W, H), { mask, skin: seen.skin && cover(seen.skin), hair: seen.hair && cover(seen.hair), faces: seen.faces }, seed), paint = (n: string, draw: (l: Layer) => void) => { const l = stage.layer({ w: W, h: H, seed: seed + n }); draw(l); const c = l.toCanvas(); l.dispose(); return c; }; for (const c of [...(o.outline ? [traced(s2, paint, inkOf(o.outline), seed)] : []), ...(o.accents ? [accents(s2, paint, o.accents, seed)] : [])]) { ground.drawImage(c.canvas, 0, 0); figure.globalCompositeOperation = "source-atop"; figure.drawImage(c.canvas, 0, 0); figure.globalCompositeOperation = "source-over"; } }
  const air = o.dust ? floating(stage, W, H, seconds, seed) : null, shine = o.glow ? glowing(ground.canvas) : null;
  const body = figure.getImageData(0, 0, W, H) as Pixels, main = [...seen.faces].sort((a, b) => b.size - a.size)[0], faces = seen.faces.map((f) => ({ x: f.x * W, y: f.y * H, r: f.size * H * 0.5 }));
  // How far each place gives way to the air: loose hair most, and nothing near the features of a face.
  const gw = 96, gh = Math.max(8, Math.round((gw * H) / W)), soft = canvas(gw, gh); if (seen.hair) { soft.filter = "blur(1.5px)"; soft.drawImage(seen.hair, 0, 0, gw, gh); } const locks = soft.getImageData(0, 0, gw, gh).data;
  const loose = (x: number, y: number) => { const i = (clamp(Math.floor((y / H) * gh), 0, gh - 1) * gw + clamp(Math.floor((x / W) * gw), 0, gw - 1)) * 4 + 3; let free = 1; for (const f of faces) free = Math.min(free, smoothstep(0.85, 1.7, Math.hypot(x - f.x, (y - f.y) * 0.85) / f.r)); return (locks[i]! / 255) * free; };
  const layers: Layer[] = [], keep = (paint: (l: Layer) => void): OffscreenCanvas => { const l = stage.layer({ w: W, h: H, seed: seed + "film" + layers.length }); layers.push(l); paint(l); return l.toCanvas(); }, r = makeRng(seed + "dust");
  const sun = keep((l) => l.wash(ellipse(W * 0.5, H * 0.45, W * 0.34, H * 0.5), { color: ["#ffdf9e", "#ffc27a"], soft: 190 * u, patches: 0, pooling: 0, opacity: 0.9 }));
  const lids = blink ? shut() : null;
  const grain = film ? [0, 1, 2].map((n) => keep((l) => { const q = makeRng(seed + "grain" + n), many = Math.min(9000, Math.round((W * H) / (40 * u * u))); for (const c of ["#241a16", "#fff6e4"] as const) l.dabs(Array.from({ length: many }, () => [q() * W, q() * H] as const), { color: c, size: [1.5 * u, 3.6 * u], seed: "grain" + c + n }); })) : [], dust = film ? [0, 1, 2, 3, 4].map((n) => keep((l) => { l.dabs(Array.from({ length: 1 + Math.floor(r() * 4) }, () => [r() * W, r() * H] as const), { color: n % 2 ? "#fff6e2" : "#2b1d18", size: [2 * u, 7 * u], seed: "dust" + n }); if (n % 2) { const x = r() * W, y = r() * H; l.stroke(curve([[x, y], [x + 18 * u, y - 24 * u], [x + 40 * u, y - 8 * u]]), { color: "#2b1d18", width: 1.8 * u, seed: "hair" + n }); } })) : [];
  const rim = dim();
  for (const l of layers) l.dispose(); stage.dispose();

  /** A lens darkens its corners evenly: no brush marks over a photo kept real. */
  function dim(): OffscreenCanvas { const x = canvas(W, H), g = x.createRadialGradient(0, 0, 0.62, 0, 0, 1.42); g.addColorStop(0, "#ffffff"); g.addColorStop(1, "#6b4a36"); x.setTransform(W / 2, 0, 0, H / 2, W / 2, H / 2); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); return x.canvas; }
  /** Closed eyes for each face whose eyes could be placed, in the paint beside them. */
  function shut(): OffscreenCanvas | null {
    const good = seen.faces.filter((f) => f.points && f.size > 0.08); if (!good.length) { notes.push("the eyes could not be placed well enough to blink, so they stay open"); return null; }
    // Small eyes are painted large and set in small, or the brush could not follow them.
    const wide = Math.min(...good.flatMap((f) => UPPER.map((q) => Math.hypot((f.points![q[8]]![0] - f.points![q[0]]![0]) * W, (f.points![q[8]]![1] - f.points![q[0]]![1]) * H)))), z = clamp(90 / Math.max(1, wide), 1, 3.5), l = stage.layer({ w: W * z, h: H * z, seed: seed + "lids" }), all = canvas(W, H); layers.push(l);
    for (const [n, f] of good.entries()) for (const [i, up] of UPPER.entries()) {
      const at = (q: number): [number, number] => [f.points![q]![0] * W * z, f.points![q]![1] * H * z], top = up.map(at), low = LOWER[i]!.map(at), a = top[0]!, b = top.at(-1)!, long = Math.hypot(b[0] - a[0], b[1] - a[1]), lift = long * 0.16, skin = [0.3, 0.5, 0.7].map((t) => { const p = top[Math.round(t * 8)]!, x = Math.round(p[0] / z), y = Math.round((p[1] - long * 0.3) / z), c = (clamp(y, 0, H - 1) * W + clamp(x, 0, W - 1)) * 4; return ("#" + [0, 1, 2].map((q) => body.data[c + q]!.toString(16).padStart(2, "0")).join("")) as Hex; });
      l.wash(curve([...top.map(([x, y]) => [x, y - lift] as [number, number]), ...[...low].reverse().map(([x, y]) => [x, y + lift * 0.35] as [number, number])], { closed: true }), { color: skin, patches: 0, pooling: 0, soft: lift * 0.7, opacity: 1, seed: "lid" + n + i });
      l.stroke(curve(low.map(([x, y], q) => [x, y - lift * 0.2 * Math.sin((q / 8) * Math.PI)] as [number, number])), { color: "#3a2520", width: Math.max(1.6 * u, long * 0.085), tooth: 0.3, opacity: 0.85, seed: "lash" + n + i });
    }
    all.drawImage(l.toCanvas(), 0, 0, W, H); return all.canvas;
  }
  // Every movement is a few slow waves: whole turns when the clip has to close.
  const wave = (t: number, every: number, at = 0) => Math.sin(((loop ? (t / seconds) * Math.max(1, Math.round(seconds / every)) : t / every) + at) * TAU), blinks = [0.24, 0.71].map((t) => Math.round(t * frames)), out = canvas(W, H), moved = canvas(W, H), dressed = canvas(W, H);
  return { width: W, height: H, frames, fps, notes, draw(i) {
    const t = i / fps, breath = wave(t, 3.8), closed = lids && blinks.some((b) => i >= b && i < b + Math.max(1, Math.round(fps * 0.14)));
    let source = body; if (closed) { dressed.clearRect(0, 0, W, H); dressed.drawImage(figure.canvas, 0, 0); dressed.globalCompositeOperation = "source-atop"; dressed.drawImage(lids, 0, 0); dressed.globalCompositeOperation = "source-over"; source = dressed.getImageData(0, 0, W, H) as Pixels; }
    const px = new ImageData(W, H), chin = main ? { x: main.x * W, y: (main.y + main.size * 0.52) * H } : { x: W / 2, y: H * 0.6 }, tall = main ? main.size * H : H * 0.3, tilt = life * 0.011 * (wave(t, 5.6, 0.1) + 0.4 * wave(t, 2.9, 0.4)), c = Math.cos(tilt), q = Math.sin(tilt);
    warp(source, px as unknown as Pixels, ([x, y]) => {
      const head = main ? 1 - smoothstep(-0.1, 0.55, (y - chin.y) / tall) : 0, chest = smoothstep(0.1, 1.2, (y - chin.y) / tall), dx = x - chin.x, dy = y - chin.y, air = loose(x, y) * life * 9 * u, late = y / (260 * u);
      return [x + head * (dx * c - dy * q - dx) + air * (wave(t, 2.6, -late * 0.35) + 0.5 * wave(t, 1.45, -late * 0.6 + x / (500 * u))), y + head * (dx * q + dy * c - dy) - chest * life * breath * 2.6 * u + head * life * breath * -1.1 * u + air * 0.3 * wave(t, 1.9, -late * 0.4)];
    }, { cell: Math.max(8, 14 * u) });
    moved.putImageData(px, 0, 0);
    const go = loop ? 0.5 - 0.5 * Math.cos((i / frames) * TAU) : smoothstep(0, 1, i / Math.max(1, frames - 1)), near = camera === "in" || camera === "hand" ? go : camera === "out" ? 1 - go : 0, hand = camera === "hand" ? 1 : 0, zoom = 1.035 + 0.055 * near, X = hand * u * 7 * (wave(t, 4.7) + 0.5 * wave(t, 1.9, 0.3)), Y = hand * u * 5.5 * (wave(t, 3.9, 0.2) + 0.5 * wave(t, 1.6, 0.6)), turn = hand * 0.0035 * wave(t, 5.3, 0.7), j = makeRng(seed + "gate" + i), jx = film ? j.range(-1.3, 1.3) * u : 0, jy = film ? j.range(-2, 2) * u : 0;
    const put = (what: OffscreenCanvas, share: number) => { const z = 1 + (zoom - 1) * share; out.setTransform(1, 0, 0, 1, W / 2 + X * share + jx, H / 2 + Y * share + jy); out.rotate(turn); out.scale(z, z); out.drawImage(what, -W / 2, -H / 2); };
    out.setTransform(1, 0, 0, 1, 0, 0); out.globalAlpha = 1; out.globalCompositeOperation = "source-over"; put(ground.canvas, 0.8); put(moved.canvas, 1.12);
    out.setTransform(1, 0, 0, 1, 0, 0); out.globalCompositeOperation = "soft-light"; out.globalAlpha = 0.34 + 0.08 * wave(t, 4.4); out.drawImage(sun, W * 0.28 * wave(t, 9, 0.6), -H * 0.12); if (film || kept === "none") { out.globalCompositeOperation = "multiply"; out.globalAlpha = 1; out.drawImage(rim, 0, 0); }
    if (film) { out.globalCompositeOperation = "overlay"; out.globalAlpha = 0.3; const g = grain[i % grain.length]!, gx = Math.floor(j() * W), gy = Math.floor(j() * H); for (const [a, b] of [[0, 0], [-W, 0], [0, -H], [-W, -H]] as const) out.drawImage(g, a + gx, b + gy); out.globalCompositeOperation = "source-over"; out.globalAlpha = 0.6; if (j() < 0.3) out.drawImage(dust[Math.floor(j() * dust.length)]!, 0, 0); out.globalCompositeOperation = "soft-light"; out.globalAlpha = 0.05 + 0.06 * j(); out.fillStyle = "#fff0d0"; out.fillRect(0, 0, W, H); }
    out.globalAlpha = 1; out.globalCompositeOperation = "source-over"; shine?.(out, 1); air?.(out, t, 1); return out.canvas;
  } };
}
const canvas2pixels = (c: OffscreenCanvas): ImageData => c.getContext("2d")!.getImageData(0, 0, c.width, c.height);
