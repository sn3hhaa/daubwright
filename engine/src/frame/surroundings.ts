// The place the person filmed, as one painting: the hands taken out, painted once, and moved with the camera so it never boils.
import { paintScene, skyline } from "./scene.ts";
import { apply, chain, spread, still, undo } from "./camera.ts";
import { fingerBones } from "./geometry.ts";
import { boxBlur } from "./matte.ts";
import type { Box, Move } from "./camera.ts";
import type { Hand } from "./geometry.ts";
import type { Look, Study } from "./study.ts";
import type { Picture } from "./matte.ts";
import type { Stage } from "../types.ts";

/** 1 where hands or sleeves cover the scene. */
export function covered(look: Look): (x: number, y: number) => number {
  const { hands, matte: m, opening: o } = look; if (!hands.length) return () => 0;
  // A hand that was not seen but worked out from its neighbours may be some way off.
  const loose = (h: Hand) => (h.score ? 1 : 2.8), arms = hands.map((h) => { const [wx, wy] = h.pts[0]!, [mx, my] = h.pts[9]!, l = Math.hypot(wx - mx, wy - my) || 1; return { x: wx, y: wy, dx: (wx - mx) / l, dy: (wy - my) / l, r: l * 0.72 * loose(h) }; }), bones = hands.flatMap((h) => fingerBones(h).map((b) => ({ ...b, ra: b.ra * loose(h), rb: b.rb * loose(h) })));
  const wide = m ? boxBlur(m.hand, m.region.w, m.region.h, Math.max(2, Math.round(o!.size * 0.055))) : null;
  return (x, y) => {
    for (const a of arms) { const t = (x - a.x) * a.dx + (y - a.y) * a.dy, d = Math.abs((x - a.x) * a.dy - (y - a.y) * a.dx); if (t > -a.r && d < a.r + Math.max(0, t) * 0.18) return 1; }
    if (m) { const r = m.region, u = Math.floor(x - r.x), v = Math.floor(y - r.y); if (u >= 2 && v >= 2 && u < r.w - 2 && v < r.h - 2) { const i = v * r.w + u; if (m.inside[i]! > 0.5) return wide![i]! > 0.03 ? 1 : 0; } }
    for (const { a, b, ra, rb } of bones) { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))), r = (ra + (rb - ra) * t) * 1.6; if ((x - a[0] - t * dx) ** 2 + (y - a[1] - t * dy) ** 2 < r * r) return 1; }
    return 0;
  };
}

type Tones = readonly (readonly [number, number, number])[];
/** Dark to light: slate, dusty blue, sage, straw, cream; and for the sky: pale blue, lilac, peach, cream. */
const LAND: Tones = [[100, 118, 168], [134, 160, 190], [166, 194, 188], [204, 212, 192], [253, 246, 232]], SKY: Tones = [[190, 207, 228], [214, 212, 228], [245, 216, 200], [253, 238, 218]];

/**
 * Paler and quieter than life, so the world between the fingers is the brightest thing in the picture.
 * Tones that lie close together are drawn apart, against the whole picture and against what is beside them, or dark hills would sink into dark water. The sky has its own paints, so white peaks do not sink into white cloud.
 */
export function quiet(p: Picture, ridge: Float32Array | null): Picture {
  const { width: w, height: h } = p, n = w * h, light = new Float32Array(n), data = new Uint8ClampedArray(n * 4), up = (i: number) => !!ridge && Math.floor(i / w) / h < ridge[Math.min(ridge.length - 1, Math.floor(((i % w) * ridge.length) / w))]!;
  for (let i = 0; i < n; i++) light[i] = 0.3 * p.data[i * 4]! + 0.59 * p.data[i * 4 + 1]! + 0.11 * p.data[i * 4 + 2]!;
  for (const sky of ridge ? [true, false] : [false]) {
    const bins = new Float32Array(256), mine = new Float32Array(n), even = new Float32Array(n), tones = sky ? SKY : LAND, reach = Math.round(Math.min(w, h) * 0.08); let count = 0, sum = 0;
    for (let i = 0; i < n; i++) if (up(i) === sky) { mine[i] = 1; bins[Math.round(light[i]!)]!++; count++; }
    const rank = bins.map((v) => { sum += v; return (sum - v / 2) / count; }); for (let i = 0; i < n; i++) if (mine[i]) even[i] = rank[Math.round(light[i]!)]!;
    const near = boxBlur(boxBlur(even, w, h, reach), w, h, reach), weight = boxBlur(boxBlur(mine, w, h, reach), w, h, reach), local = sky ? 0.2 : 0.7, keep = sky ? 0.12 : 0.3;
    for (let i = 0; i < n; i++) {
      if (!mine[i]) continue;
      const t = Math.max(0, Math.min(1, 0.06 + 0.84 * even[i]! + local * (even[i]! - near[i]! / weight[i]!))), f = t * (tones.length - 1), k = Math.min(tones.length - 2, Math.floor(f)), own = [p.data[i * 4]!, p.data[i * 4 + 1]!, p.data[i * 4 + 2]!], much = Math.max(...own) - Math.min(...own), some = keep * Math.min(1, 60 / (much + 1) + 0.25);
      for (let c = 0; c < 3; c++) data[i * 4 + c] = tones[k]![c]! + (tones[k + 1]![c]! - tones[k]![c]!) * (f - k) + (own[c]! - light[i]!) * some;
      data[i * 4 + 3] = 255;
    }
  }
  return { width: w, height: h, data };
}

export interface Surroundings {
  /** Lay the painting behind frame n. k: canvas px to a picture px. */
  under(ctx: OffscreenCanvasRenderingContext2D, n: number, k: number): Promise<void>;
  dispose(): void;
}
const MOST = 2.2e6;

/** The scene without hands over a stretch of frames, in the px of the frame it is placed by. alive: the share of it that changes on its own. */
export async function clearScene(study: Study, from: number, to: number, since: readonly Move[], box: Box): Promise<{ picture: Picture; known: Float32Array; alive: number; scale: number }> {
  const scale = Math.min(1, Math.sqrt(MOST / (box.w * box.h))), w = Math.round(box.w * scale), h = Math.round(box.h * scale), few = Math.min(27, to - from + 1), n = w * h, seen: Uint8Array[] = [];
  for (let s = 0; s < few; s++) {
    const i = Math.round(from + ((to - from) * s) / Math.max(1, few - 1)), p = await study.picture(i), hide = covered(study.looks[i]!), m = since[i]!, out = new Uint8Array(n * 4);
    for (let y = 0, j = 0; y < h; y++) for (let x = 0; x < w; x++, j++) {
      const [X, Y] = apply(m, x / scale + box.x, y / scale + box.y), u = Math.round(X), v = Math.round(Y);
      if (u < 1 || v < 1 || u >= p.width - 1 || v >= p.height - 1 || hide(u, v)) continue;
      const q = (v * p.width + u) * 4; out[j * 4] = p.data[q]!; out[j * 4 + 1] = p.data[q + 1]!; out[j * 4 + 2] = p.data[q + 2]!; out[j * 4 + 3] = 1;
    }
    seen.push(out);
  }
  const rgb = new Float32Array(n * 3), known = new Float32Array(n), list: number[][] = [[], [], []]; let moving = 0, judged = 0;
  for (let j = 0; j < n; j++) {
    for (const l of list) l.length = 0;
    for (const s of seen) if (s[j * 4 + 3]) for (let c = 0; c < 3; c++) list[c]!.push(s[j * 4 + c]!);
    const m = list[0]!.length; if (!m) continue;
    for (let c = 0; c < 3; c++) { const l = list[c]!.sort((a, b) => a - b); rgb[j * 3 + c] = (l[(m - 1) >> 1]! + l[m >> 1]!) / 2; }
    known[j] = 1; if (m > 5) { judged++; if (list[1]![Math.floor(m * 0.85)]! - list[1]![Math.floor(m * 0.15)]! > 46) moving++; }
  }
  return { picture: { width: w, height: h, data: spread(rgb, known, w, h) }, known, alive: judged ? moving / judged : 0, scale };
}

/** sharp: painting px to a picture px. */
export async function paintSurroundings(stage: Stage, study: Study, sharp: number, seed: string): Promise<Surroundings> {
  const { width: W, height: H, looks, fps } = study, since: Move[] = [still]; for (let i = 1; i < looks.length; i++) since.push(chain(since[i - 1]!, looks[i]!.move));
  // One painting covers as much of a pan as it sensibly can; a longer one gets another, faded across.
  interface Part { from: number; to: number; box: Box; art: OffscreenCanvas | null; scale: number }
  const corners = (i: number) => { const b = undo(since[i]!); return ([[0, 0], [W, 0], [0, H], [W, H]] as const).map(([x, y]) => apply(b, x, y)); }, parts: Part[] = [], fade = Math.round(fps * 0.4);
  for (let i = 0; i < looks.length; i++) {
    const c = corners(i), xs = c.map((p) => p[0]), ys = c.map((p) => p[1]), last = parts.at(-1), b = last?.box, x = Math.min(...xs, b?.x ?? Infinity), y = Math.min(...ys, b?.y ?? Infinity), x1 = Math.max(...xs, b ? b.x + b.w : -Infinity), y1 = Math.max(...ys, b ? b.y + b.h : -Infinity), box = { x, y, w: x1 - x, h: y1 - y };
    if (last && box.w * box.h < W * H * 3.2) { last.box = box; last.to = i; } else parts.push({ from: i, to: i, box: { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }, art: null, scale: 1 });
  }
  for (const p of parts) p.box = { x: Math.floor(p.box.x) - 2, y: Math.floor(p.box.y) - 2, w: Math.ceil(p.box.w) + 5, h: Math.ceil(p.box.h) + 5 };
  async function art(p: Part): Promise<OffscreenCanvas> {
    if (p.art) return p.art;
    const { picture, known } = await clearScene(study, p.from, p.to, since, p.box), k = Math.min(sharp, 4000 / Math.max(p.box.w, p.box.h)), w = Math.round(p.box.w * k), h = Math.round(p.box.h * k);
    const ridge = skyline(picture, known), layer = paintScene(stage, quiet(picture, ridge), ridge, w, h, seed + p.from); p.art = layer.toCanvas(); p.scale = w / p.box.w; layer.dispose(); return p.art;
  }
  const lay = async (ctx: OffscreenCanvasRenderingContext2D, p: Part, n: number, k: number) => {
    const a = await art(p), m = since[n]!, q = 1 / p.scale;
    ctx.setTransform(k * m.a * q, k * m.b * q, -k * m.b * q, k * m.a * q, k * (m.a * p.box.x - m.b * p.box.y + m.tx), k * (m.b * p.box.x + m.a * p.box.y + m.ty)); ctx.drawImage(a, 0, 0); ctx.setTransform(1, 0, 0, 1, 0, 0);
  };
  return {
    async under(ctx, n, k) {
      const i = parts.findIndex((p) => n >= p.from && n <= p.to), p = parts[i]!, next = parts[i + 1];
      ctx.imageSmoothingQuality = "high"; ctx.fillStyle = "#f7efe2"; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); await lay(ctx, p, n, k);
      if (next && p.to - n < fade) { ctx.globalAlpha = 1 - (p.to - n) / fade; await lay(ctx, next, n, k); ctx.globalAlpha = 1; }
      for (const q of parts.slice(0, i)) q.art = null;
    },
    dispose() { for (const p of parts) p.art = null; },
  };
}
