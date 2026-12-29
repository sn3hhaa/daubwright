// Skies and land. Every layout comes from the seed: where clouds gather, what kind they are, how hills roll and
// where drawn lines run. Nothing here holds a fixed composition, and the engine never paints one unasked: the brief
// decides whether there is a sky or any land at all, and brings the colours.
import { tint } from "../colour.ts";
import { bad } from "../errors.ts";
import { TAU, clamp, lerp, lineNoise, makeRng } from "../math.ts";
import { blob, curve, drift, limb, rect } from "../shapes.ts";
import type { Rng } from "../math.ts";
import type { Hex, Point, Rect, Seed, Shape, Surface } from "../types.ts";

type Pt = [number, number];
const checkArea = (who: string, a: Rect | undefined): Rect => { if (!a || ![a.x, a.y, a.w, a.h].every(Number.isFinite) || !(a.w > 0 && a.h > 0)) bad(who + ": area needs x, y, w and h"); return a!; };
const checkColors = (who: string, name: string, list: readonly Hex[] | undefined, least: number): void => { if (!Array.isArray(list) || list.length < least) bad(who + ": " + name + " needs at least " + least + " colour" + (least > 1 ? "s" : "")); };

/** The round heads of a cloud bank standing on y, widest in the middle or to one side. */
function heads(r: Rng, x: number, y: number, w: number, h: number): { x: number; y: number; r: number }[] {
  const n = Math.max(2, Math.round(r.range(2.4, 5.6))), lean = r.range(0.25, 0.75), out: { x: number; y: number; r: number }[] = [];
  let at = 0;
  const steps = Array.from({ length: n }, () => r.range(0.55, 1.5)), total = steps.reduce((a, b) => a + b, 0);
  for (const step of steps) {
    const t = (at + step / 2) / total, rise = Math.max(0.12, 1 - Math.abs(t - lean) / Math.max(lean, 1 - lean)) ** r.range(0.6, 1.1), radius = (w * step) / total * r.range(0.56, 0.74);
    out.push({ x: x - w / 2 + t * w, y: y - Math.max(0, h * rise * r.range(0.8, 1.08) - radius), r: radius });
    at += step;
  }
  return out;
}
/** The skyline of a row of heads: arcs that meet in creases. */
function skyline(row: ReturnType<typeof heads>, y: number, grow = 1): Shape {
  const x0 = Math.min(...row.map((c) => c.x - c.r * grow)), x1 = Math.max(...row.map((c) => c.x + c.r * grow)), n = 40, pts: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const x = lerp(x0, x1, i / n);
    let top = y;
    for (const c of row) { const d = 1 - ((x - c.x) / (c.r * grow)) ** 2; if (d > 0) top = Math.min(top, c.y - c.r * grow * Math.sqrt(d)); }
    pts.push([x, top]);
  }
  return blob([...pts, [lerp(x0, x1, 0.8), y + (y - Math.min(...pts.map((p) => p[1]))) * 0.12], [lerp(x0, x1, 0.4), y + (y - Math.min(...pts.map((p) => p[1]))) * 0.05]]);
}
/** One drawn arc over a head, by a hand that starts and stops where it likes, sometimes running into a curl. */
function arcOver(r: Rng, c: { x: number; y: number; r: number }, curl: boolean): Shape {
  const from = r.range(-3.3, -2.6), to = r.range(-0.75, 0.25), grow = r.range(1.02, 1.3), squash = r.range(0.85, 1.15), dx = r.range(-0.16, 0.16) * c.r, dy = r.range(-0.18, 0.06) * c.r, flip = r() < 0.5 ? -1 : 1, pts: Pt[] = [];
  for (let i = 0; i <= 9; i++) { const a = lerp(from, to, i / 9), q = c.r * grow * r.range(0.96, 1.04); pts.push([c.x + dx + flip * Math.cos(a) * q, c.y + dy + Math.sin(a) * q * squash]); }
  if (curl) { const [ex, ey] = pts[pts.length - 1]!, k = c.r * r.range(0.14, 0.26); for (let i = 1; i <= 7; i++) { const a = (i / 7) * TAU * 0.95; pts.push([ex + flip * (k * (Math.cos(a) - 1) - i * k * 0.12), ey + k * Math.sin(a) + i * k * 0.18]); } }
  return curve(pts);
}

export interface CloudOptions {
  /** Middle of the cloud's foot. */ x: number; y: number; w: number; h?: number; color: readonly Hex[]; chalk?: Hex; line?: Hex | readonly Hex[] | null; seed?: Seed;
}
/** A heaped cloud: a melted body, chalk rubbed over the lit heads, and arcs drawn loosely round some of them. */
export function paintCloud(s: Surface, { x, y, w, h = w * 0.42, color, chalk = "#fdfaf8", line = "#c3cdee", seed = "cloud@" + Math.round(x) + "," + Math.round(y) }: CloudOptions): void {
  if (![x, y, w, h].every(Number.isFinite) || !(w > 0 && h > 0)) bad("paintCloud: x, y, w and h must be numbers, w and h above 0");
  const id = (n: string | number) => seed + "/" + n, r = makeRng(s.seed + "/" + id("r")), row = heads(r, x, y, w, h), body = skyline(row, y), lit = skyline(row.map((c) => ({ ...c, y: c.y - c.r * 0.05 })), y - h * 0.12, 0.86), a = r.range(-0.95, -0.3) * r.sign();
  s.wash(body, { color, soft: w * 0.022, opacity: 0.72, patches: 0.4, mottle: 0.5, angle: a, seed: id("body") });
  s.hatch(lit, { color: chalk, within: body, width: w * 0.075, spacing: w * 0.045, angle: a, pressure: 0.5, smudge: 0.75, bend: 0.14, fade: 0.4, scribble: 0.5, seed: id("rub") });
  const best = row.reduce((p, c) => (c.y - c.r < p.y - p.r ? c : p)), glow = blob(Array.from({ length: 7 }, (_, i): Pt => [best.x + Math.cos((i / 7) * TAU) * best.r * r.range(0.55, 0.85), best.y - best.r * 0.25 + Math.sin((i / 7) * TAU) * best.r * r.range(0.4, 0.62)]));
s.hatch(glow, { color: chalk, width: clamp(w * 0.03, 4, 12), spacing: clamp(w * 0.03, 4, 12) * 1.25, angle: a + r.range(0.15, 0.5), pressure: 0.62, bend: 0.2, fade: 0.5, scribble: 0.8, seed: id("glow") });
  if (line) row.forEach((c, i) => { if (i % 2 === 0 || r() < 0.7) s.stroke(arcOver(r, c, r() < 0.16), { color: typeof line === "string" ? line : r.pick(line), width: clamp(w * 0.021, 3.5, 11), tooth: r.range(0.45, 0.8), pressure: r.range(0.7, 0.95), seed: id("line" + i) }); });
}

export type CloudKind = "heaped" | "streaked" | "scattered" | "soft" | "none";
export interface SkyOptions {
  /** Where the sky is painted; let it run a little past the page and the horizon. */ area: Rect;
  /** Two colours or more, the main one first. */ air: readonly Hex[];
  /** What the brief's weather asks for. Left out, the seed picks one. */ clouds?: CloudKind;
  /** How much cloud, 0 to 1. Default from the seed. */ cover?: number;
  cloud?: readonly Hex[]; chalk?: Hex;
  /** Colours of the loose drawn lines. Default: taken from the air. An empty list leaves them out. */ lines?: readonly Hex[];
  /** Direction the air moves, in radians. Default from the seed. */ wind?: number;
  seed?: Seed;
}
/** Air worked over in patches, then weather. Returns the clouds painted, so a scene can place things round them. */
export function paintSky(s: Surface, { area, air, clouds, cover, cloud, chalk = tint(air[0]!, { l: 0.14, c: 0.35 }), lines = [chalk, tint(air[air.length - 1]!, { l: 0.12, c: 1.3 }), tint(air[0]!, { l: -0.12, c: 1.3 })], wind, seed = "sky" }: SkyOptions): Rect[] {
  const { x, y, w, h } = checkArea("paintSky", area);
  checkColors("paintSky", "air", air, 2);
  if (clouds !== undefined && !["heaped", "streaked", "scattered", "soft", "none"].includes(clouds)) bad('paintSky: clouds is "heaped", "streaked", "scattered", "soft" or "none"');
  if (cover !== undefined && !(cover >= 0 && cover <= 1)) bad("paintSky: cover is a number from 0 to 1");
  const id = (n: string | number) => seed + "/" + n, r = makeRng(s.seed + "/" + id("layout")), kind = clouds ?? r.pick<CloudKind>(["heaped", "heaped", "streaked", "scattered", "soft"]), full = cover ?? r.range(0.35, 0.8), blow = wind ?? r.range(-0.75, 0.75), size = Math.sqrt(w * h), all = rect(x, y, w, h), body = cloud ?? [tint(air[air.length - 1]!, { l: 0.1 }), tint(air[0]!, { l: 0.09, c: 0.6 }), chalk], done: Rect[] = [];
  const turn = lineNoise(s.seed + id("turn")), lean = (px: number, py: number) => blow + 0.55 * turn((px * 0.8 + py) / size * 2.2);
  s.wash(all, { color: air.slice(0, 2), wobble: 0, patches: 0.5, mottle: 0.6, angle: blow, seed: id("base") });
  // Big lobes of the other colours, massed on one side of the sky.
  const heart: Pt = [x + w * r.range(0.1, 0.9), y + h * r.range(0, 0.7)], n = Math.round(r.range(4, 7.4));
  for (let i = 0; i < n; i++) {
    const near = r() < 0.6, cx = near ? lerp(heart[0], x + r() * w, 0.5) : x + r() * w, cy = near ? lerp(heart[1], y + r() * h, 0.5) : y + r() * h, big = size * r.range(0.16, 0.34), flat = r.range(0.5, 0.95), a = lean(cx, cy), c = Math.cos(a), q = Math.sin(a), k = 7 + Math.floor(r() * 3), hue = air[1 + Math.floor(r() * (air.length - 1))]!, melts = r() < 0.4;
    s.wash(blob(Array.from({ length: k }, (_, j): Pt => { const t = (j / k) * TAU, d = big * r.range(0.62, 1.15), u = Math.cos(t) * d, v = Math.sin(t) * d * flat; return [cx + u * c - v * q, cy + u * q + v * c]; })), { color: [tint(hue, { l: -0.03 }), hue, tint(hue, { l: 0.04, h: 6 })], within: all, opacity: 0.88, patches: 0.5, mottle: 0.7, pooling: melts ? 0 : 0.5, rough: 0.6, wobble: size * 0.01, soft: melts ? big * 0.13 : 0, angle: a, seed: id("lobe" + i) });
  }
  s.scumble(all, { color: [...air], size: size * 0.19, angle: lean, spread: 0.4, count: Math.round(clamp((26 * Math.max(w, h)) / Math.min(w, h) / 1.6, 14, 60)), softness: 0.45, seed: id("worked") });

  const loose = (shape: Shape, tag: string, width = r.range(0.007, 0.011)) => { if (lines.length) s.stroke(shape, { color: r.pick(lines), width: size * width, tooth: r.range(0.45, 0.88), pressure: r.range(0.66, 0.95), within: all, seed: id(tag) }); };
  if (kind === "heaped" || kind === "scattered") {
    const count = kind === "heaped" ? Math.max(1, Math.round(full * r.range(1.6, 3.6))) : Math.max(2, Math.round(full * r.range(5, 9))), slots = Array.from({ length: count }, (_, i) => i).sort(() => r() - 0.5), first = r();
    slots.forEach((slot, i) => {
      const cw = w * (kind === "heaped" ? r.range(0.24, 0.52) * (i ? 0.72 : 1) : r.range(0.08, 0.17)), ch = Math.min(cw * r.range(0.32, 0.62), h * 0.6), cx = x + w * (((slot + first + r.range(-0.18, 0.18)) / count) % 1), cy = kind === "heaped" ? y + h * r.range(0.5, 0.96) : y + h * r.range(0.22, 0.9);
      paintCloud(s.view({ within: all }), { x: cx, y: cy, w: cw, h: ch, color: body, chalk, line: lines.length ? lines : null, seed: id("cloud" + i) });
      done.push({ x: cx - cw / 2, y: cy - ch, w: cw, h: ch });
    });
  } else if (kind === "streaked") {
    const count = Math.max(2, Math.round(full * r.range(5, 9)));
    for (let i = 0; i < count; i++) {
      const cx = x + w * r(), cy = y + h * r.range(0.06, 0.94), l = w * r.range(0.16, 0.4), t = l * r.range(0.07, 0.15), a = lean(cx, cy) * 0.8, bow = r.range(-0.16, 0.16) * l, on = (u: number, v: number): Pt => [cx + u * l * Math.cos(a) - (v + bow * (1 - 4 * u * u)) * Math.sin(a), cy + u * l * Math.sin(a) + (v + bow * (1 - 4 * u * u)) * Math.cos(a)];
      const streak = limb([on(-0.5, 0), on(-0.15, 0), on(0.2, 0), on(0.5, 0)], [t * 0.4, t, t * 0.8, t * 0.15]);
      s.wash(streak, { color: body, within: all, dry: r.range(0.25, 0.55), opacity: 0.85, angle: a, seed: id("streak" + i) });
      if (r() < 0.75) s.hatch(streak, { color: chalk, within: all, width: t * 0.6, spacing: t * 0.4, angle: a + 0.12, pressure: r.range(0.36, 0.56), tooth: 0.85, bend: 0.1, fade: 0.5, seed: id("rub" + i) });
      if (r() < 0.5) loose(curve([on(-0.62, -t), on(-0.2, -t * 1.5), on(0.25, -t * 1.1), on(r.range(0.5, 0.75), -t * r.range(-0.6, 1))]), "line" + i);
      const ends = [on(-0.5, 0), on(0.5, 0)] as const;
      done.push({ x: Math.min(ends[0][0], ends[1][0]), y: Math.min(ends[0][1], ends[1][1]) - t / 2, w: Math.abs(ends[1][0] - ends[0][0]), h: Math.abs(ends[1][1] - ends[0][1]) + t });
    }
  } else if (kind === "soft") {
    for (let i = 0, count = Math.max(2, Math.round(full * 6)); i < count; i++) { const cx = x + w * r(), cy = y + h * r(), l = size * r.range(0.14, 0.3), patch = blob(Array.from({ length: 7 }, (_, j): Pt => { const t = (j / 7) * TAU, d = l * r.range(0.7, 1.1); return [cx + Math.cos(t) * d, cy + Math.sin(t) * d * 0.5]; })); s.wash(patch, { color: body, within: all, soft: l * 0.22, opacity: 0.7, angle: lean(cx, cy), seed: id("haze" + i) }); done.push({ x: cx - l, y: cy - l / 2, w: l * 2, h: l }); }
  }
  // A few lines that answer the wind and belong to no cloud.
  if (kind !== "none") for (let i = 0, count = Math.round(r.range(1.6, 4.6)); i < count; i++) {
    const l = w * r.range(0.12, 0.3), cx = x + w * r(), cy = y + h * r.range(0.1, 0.8), a = lean(cx, cy), rise = l * r.range(0.12, 0.42) * r.sign();
    loose(curve([0, 0.25, 0.5, 0.75, 1].map((t): Pt => { const u = (t - 0.5) * l, v = Math.sin(t * Math.PI * r.range(0.9, 1.5)) * rise; return [cx + u * Math.cos(a) - v * Math.sin(a), cy + u * Math.sin(a) + v * Math.cos(a)]; })), "free" + i);
  }
  return done;
}

export interface LandOptions {
  /** From the highest ground to the foot of the page. */ area: Rect;
  /** Two colours or more, dark to light. */ ground: readonly Hex[];
  /** Ridges, back to front. Default from the seed, 2 to 4. */ ridges?: number;
  /** 0 flat to 1 steep. Default from the seed. */ relief?: number;
  /** Bare paper left along the furthest crest. Pass null for none. */ paper?: Hex | null;
  /** Rubbed marks. Default: lights and darks of the ground. */ chalk?: readonly Hex[];
  /** Colours of loose lines over the swells. Default none. */ lines?: readonly Hex[];
  /** Colours of flower drifts. Default none. */ flowers?: readonly Hex[];
  seed?: Seed;
}
/** One ridge: stand things on it with crest(x). */
export interface Ridge { shape: Shape; crest: (x: number) => number }
/** Rolling land worked over along its own fall. Returns the ridges, back to front. */
export function paintLand(s: Surface, { area, ground, ridges, relief, paper = "#fdf6ec", chalk = [tint(ground[ground.length - 1]!, { l: 0.14, c: 0.75 }), tint(ground[0]!, { l: -0.12 })], lines = [], flowers = [], seed = "land" }: LandOptions): Ridge[] {
  const { x, y, w, h } = checkArea("paintLand", area);
  checkColors("paintLand", "ground", ground, 2);
  const id = (n: string | number) => seed + "/" + n, r = makeRng(s.seed + "/" + id("layout")), count = ridges ?? 2 + Math.floor(r() * 3), steep = relief ?? r.range(0.35, 0.9), size = Math.sqrt(w * h), out: Ridge[] = [];
  if (!(Number.isInteger(count) && count >= 1 && count <= 8)) bad("paintLand: ridges is a whole number from 1 to 8");
  if (!(steep >= 0 && steep <= 1)) bad("paintLand: relief is a number from 0 to 1");
  let tilt = r.sign();
  for (let k = 0; k < count; k++) {
    const depth = count > 1 ? k / (count - 1) : 0, foot = y + h * (0.12 + 0.6 * (k / count) ** 1.15), rise = h * 0.36 * steep * lerp(1, 0.75, depth), waves = [r.range(0.35, 0.8), r.range(0.9, 1.7), r.range(2.1, 3.4)].map((f, i) => ({ f, p: r() * TAU, a: [0.6, 0.34, 0.1][i]! * r.range(0.7, 1.25) })), slope = tilt * r.range(0.15, 0.8);
    tilt = r() < 0.7 ? (-tilt as 1 | -1) : tilt;
    const crest = (px: number): number => { const t = (px - x) / w; return foot - rise * (waves.reduce((sum, v) => sum + v.a * Math.sin(t * v.f * TAU + v.p), 0) + slope * (t - 0.5) * 2); };
    const fall = (px: number, py: number): number => Math.atan2(crest(px + w * 0.01) - crest(px - w * 0.01), w * 0.02) * clamp(1 - ((py - crest(px)) / h) * 0.9, 0.25, 1) + 0.12 * Math.sin(px / size * 9 + py / size * 5 + waves[0]!.p);
    const m = 14, top = Array.from({ length: m + 1 }, (_, i): Point => { const px = lerp(x - 6, x + w + 6, i / m); return [px, crest(px), i === 0 || i === m ? 1 : 0]; }), shape = blob([...top, [x + w + 6, y + h + 6, 1], [x - 6, y + h + 6, 1]]), at = lerp(0, ground.length - 1, depth), base = ground[Math.round(at)]!, next = ground[Math.min(ground.length - 1, Math.round(at) + 1)]!, prior = ground[Math.max(0, Math.round(at) - 1)]!;
    if (k === 0 && paper) s.wash(blob([...top.map(([px, py, hard]): Point => [px, py - h * r.range(0.004, 0.022), hard ?? 0]), [x + w + 6, foot + h * 0.1, 1], [x - 6, foot + h * 0.1, 1]]), { color: paper, opacity: 0.92, wobble: size * 0.004, patches: 0.1, pooling: 0, seed: id("paper") });
    s.wash(shape, { color: [prior, base, next], patches: 0.8, mottle: 0.9, pooling: 0.4, wobble: size * 0.005, angle: fall(x + w / 2, foot), seed: id("ridge" + k) });
    const band = (k + 1 < count ? 0.75 : 1) * (y + h - foot);
    s.scumble(blob([...top, [x + w + 6, foot + band, 1], [x - 6, foot + band, 1]]), { color: [prior, base, next, ground[Math.floor(r() * ground.length)]!, tint(next, { l: 0.05, h: 8 })], within: shape, size: size * lerp(0.13, 0.24, depth), angle: fall, spread: 0.2, softness: 0.3, dry: 0.5, count: Math.round(clamp((w / size) * 20, 12, 40)), seed: id("worked" + k) });
    const spot = (lo: number, hi: number): Pt => { const px = x + w * r.range(0.02, 0.98); return [px, crest(px) + band * r.range(lo, hi)]; };
    for (let i = 0, rubs = Math.round(r.range(1.6, 4.2)); chalk.length && i < rubs; i++) {
      const [cx, cy] = spot(0.05, 0.75), l = w * r.range(0.09, 0.22), t = h * r.range(0.03, 0.08) * lerp(0.7, 1.4, depth), a = fall(cx, cy), upright = depth > 0.6 && r() < 0.35;
      s.hatch(limb([[cx - (l / 2) * Math.cos(a), cy - (l / 2) * Math.sin(a)], [cx, cy - t * 0.2], [cx + (l / 2) * Math.cos(a), cy + (l / 2) * Math.sin(a)]], [t * 0.5, t * 1.5, t * 0.6]), { color: r.pick(chalk), within: shape, width: size * r.range(0.008, 0.017), spacing: size * r.range(0.01, 0.014), ...(upright ? { angle: r.range(-1.35, -1.05) } : { flow: fall }), pressure: upright ? 0.7 : r.range(0.36, 0.52), tooth: upright ? 0.6 : 0.92, bend: 0.12, fade: 0.6, seed: id("rub" + k + "-" + i) });
    }
    if (r() < 0.75) { const from = r.range(0, 0.55), to = from + r.range(0.25, 0.5); s.stroke(curve(Array.from({ length: 8 }, (_, i): Pt => { const px = x + w * lerp(from, to, i / 7); return [px, crest(px) + r.range(0, 3)]; })), { color: tint(ground[0]!, { l: -0.1 }), width: size * 0.006, tooth: 0.5, seed: id("crease" + k) }); }
    for (let i = 0, n = Math.round(r.range(0.2, 2.2) * lerp(0.4, 1.3, depth)); lines.length && i < n; i++) { const [cx, cy] = spot(0.15, 0.6), l = w * r.range(0.16, 0.4), up = Math.min(band * 0.4, l * r.range(0.14, 0.36)), a = fall(cx, cy), side = r.sign(), drop = r.range(0.3, 1.5), kick = r() < 0.4; s.stroke(curve([[-0.5, 0.12], [-0.26, -0.42], [0.02, -0.52], [0.27, -0.16], [0.42, drop * 0.6], ...(kick ? [[0.5, drop * 0.72], [0.62, drop * 0.45], [0.8, drop * 0.5]] : [[0.47, drop]])].map(([u, v]): Pt => [cx + side * u! * l * r.range(0.96, 1.04), cy + v! * up + side * u! * l * Math.sin(a)])), { color: r.pick(lines), within: shape, width: size * r.range(0.006, 0.009), tooth: r.range(0.55, 0.85), pressure: 0.8, seed: id("loop" + k + "-" + i) }); }
    if (flowers.length && depth >= 0.5) for (let i = 0, n = Math.round(r.range(1.5, 3.5)); i < n; i++) {
      const [cx, cy] = spot(0.12, 0.8), l = w * r.range(0.12, 0.3), a = fall(cx, cy), path = curve([[cx - l / 2, cy - Math.sin(a) * l * 0.5], [cx - l * 0.1, cy + h * r.range(-0.03, 0.03)], [cx + l / 2, cy + Math.sin(a) * l * 0.5]]), color = r.pick(flowers);
      if (r() < 0.6) s.stroke(path, { color: tint(color, { l: -0.04, h: -14 }), within: shape, width: size * 0.02, tooth: 0.95, pressure: 0.5, taper: 0.4, seed: id("bloom" + k + "-" + i) });
      s.dabs(drift(path, Math.round(r.range(8, 22)), { spread: h * 0.035, seed: s.seed + id("drift" + k + "-" + i) }), { color: [color, tint(color, { l: 0.04 })], within: shape, size: [size * 0.01, size * lerp(0.02, 0.036, depth)], squash: 0.8, tooth: r() < 0.4 ? 0.3 : 0, seed: id("dabs" + k + "-" + i) });
    }
    out.push({ shape, crest });
  }
  return out;
}
