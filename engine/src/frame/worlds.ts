// The worlds on the other side of the fingers. None of them looks like where the person stands: another light, another palette, another size of things.
import { makeRng } from "../math.ts";
import { blob, curve, ellipse, limb, poly } from "../shapes.ts";
import { goose, hare, moonTow, seeds, shoal, snail, stars, whale } from "./creatures.ts";
import type { Coat } from "./creatures.ts";
import type { Hex, Point, Shape, Surface } from "../types.ts";

/** Where to paint: the middle of the opening, and u, its height in px. The opening shows about 0.9 u to each side and 0.5 u up and down; the set reaches wide and tall past it. */
export interface Spot { x: number; y: number; u: number; wide: number; tall: number }
export interface World {
  readonly name: string; readonly about: string;
  /** Paper round a mounted picture, dark to light. */
  readonly paper: readonly [Hex, Hex, Hex];
  /** The wet colour that runs in first. */
  readonly rim: Hex;
  /** The place itself, painted once. */
  readonly set: (s: Surface, at: Spot) => void;
  /** What moves in it, painted again for every drawing. t is in seconds. */
  readonly cast: (s: Surface, at: Spot, t: number) => void;
}

const wave = (t: number, rate: number, shift = 0) => Math.sin((t * rate + shift) * Math.PI * 2);
type P = (x: number, y: number) => [number, number];
const frameOf = ({ x, y, u }: Spot): P => (X, Y) => [x + X * u, y + Y * u];
const through = (p: P, pts: readonly Point[]): Point[] => pts.map(([x, y, c]) => [...p(x, y), c ?? 0] as unknown as Point);
/** Everything from the line down, or up, to the edge of the set. */
const below = (p: P, { wide, tall }: Spot, line: readonly Point[]): Shape => blob(through(p, [[-wide, line[0]![1], 1], ...line, [wide, line.at(-1)![1], 1], [wide, tall, 1], [-wide, tall, 1]]));
const all = (p: P, { wide, tall }: Spot): Shape => poly([p(-wide, -tall), p(wide, -tall), p(wide, tall), p(-wide, tall)]);
const glow = (s: Surface, x: number, y: number, r: number, color: readonly Hex[], seed: string, opacity = 0.5) => s.wash(ellipse(x, y, r, r * 0.92), { color, soft: r * 0.55, opacity, patches: 0, pooling: 0, mottle: 1, variation: 1, seed });

/** A jellyfish of lamplight. x, y: the middle of its rim. r: half its width. */
function lampJelly(s: Surface, x: number, y: number, r: number, t: number, seed: string, bright = true): void {
  const beat = wave(t, 0.36), w = r * (1 + 0.045 * beat), h = r * (0.92 - 0.06 * beat), at = (X: number, Y: number): [number, number] => [x + X * w, y + Y * h];
  if (bright) glow(s, x, y - h * 0.3, r * 1.55, ["#f2785c", "#f7a35e", "#c94f86"], seed + "aura", 0.42);
  const tails = [-0.78, -0.5, -0.2, 0.08, 0.36, 0.62, 0.84].map((X, i) => { const long = [0.85, 1.25, 1, 1.45, 1.1, 1.3, 0.8][i]!, k = (q: number) => 0.1 * q * wave(t, 0.3, i * 0.17 - q * 0.45); return limb([at(X, 0.02), at(X * 0.95 + k(0.5), long * 0.35), at(X * 0.9 + k(0.9), long * 0.7), at(X * 0.9 + k(1.3), long)], [r * 0.085, r * 0.07, r * 0.05, r * 0.02], { cap: 1 }); });
  s.wash(tails.filter((_, i) => i % 2 === 0), { color: ["#ff8f6b", "#ffc777"], rough: 0.4, dry: 0.15, seed: seed + "ta" });
  s.wash(tails.filter((_, i) => i % 2 === 1), { color: ["#ffe1a0", "#ff9fa0"], rough: 0.4, dry: 0.15, seed: seed + "tb" });
  const bell = blob([at(-1, 0.04), at(-0.96, -0.42), at(-0.62, -0.88), at(0, -1.06), at(0.62, -0.88), at(0.96, -0.42), at(1, 0.04), at(0.76, 0.13), at(0.52, 0.01), at(0.27, 0.15), at(0, 0.02), at(-0.27, 0.15), at(-0.52, 0.01), at(-0.76, 0.13)]);
  s.wash(bell, { color: ["#ff8a55", "#ffb45f", "#f56a6a"], variation: 1, mottle: 0.7, patches: 0.6, pooling: 0.5, rough: 0.3, seed: seed + "bell" });
  s.wash(blob([at(-0.62, -0.1), at(-0.5, -0.55), at(0, -0.8), at(0.5, -0.55), at(0.62, -0.1), at(0, 0)]), { color: ["#ffe9a8", "#ffd071"], within: bell, soft: r * 0.12, opacity: 0.9, patches: 0.2, seed: seed + "heart" });
  s.hatch(blob([at(-0.8, -0.35), at(-0.45, -0.85), at(0.05, -0.98), at(-0.2, -0.7), at(-0.55, -0.3)]), { color: "#fff7de", within: bell, width: r * 0.06, spacing: r * 0.09, angle: -0.8, tooth: 0.95, pressure: 0.6, jitter: 1, fade: 0.7, smudge: 0.2, seed: seed + "chalk" });
  s.contour(bell, { color: "#a3264f", width: r * 0.034, slip: r * 0.02, wobble: r * 0.016, breaks: 0.16, overshoot: r * 0.1, vary: 1.2, tooth: 0.45, seed: seed + "line" });
  s.stroke([-0.5, 0, 0.5].map((X) => curve([at(X * 0.25, -0.86), at(X * 0.8, -0.5), at(X, -0.1)])), { color: "#d9485f", width: r * 0.022, tooth: 0.75, pressure: 0.7, taper: 0.9, seed: seed + "ribs" });
}

const town = (s: Surface, p: P, u: number, ridge: (x: number) => number, from: number, to: number) => {
  const r = makeRng("town"), walls: Hex[] = ["#7d86d8", "#a06fc0", "#5f8fd0"], roofs: Hex[] = ["#e0566a", "#2a1c66"];
  for (let x = from, i = 0; x < to; i++) {
    const w = r.range(0.085, 0.13), h = r.range(0.1, 0.2) * (i % 4 === 2 ? 1.5 : 1), y = ridge(x + w / 2), top = 0.07 + 0.05 * r(), q = (X: number, Y: number) => p(x + X * w, y - Y);
    s.wash(poly([q(0, -0.04), q(0.03, h), q(0.98, h - 0.008), q(1, -0.04)]), { color: [walls[i % 3]!, "#8f7ad0"], rough: 0.3, seed: "wall" + i }); s.wash(poly([q(-0.16, h - 0.008), q(0.46, h + top), q(1.16, h - 0.015)]), { color: roofs[i % 2]!, rough: 0.3, seed: "roof" + i });
    s.dabs((h > 0.17 ? [[0.32, h * 0.7], [0.68, h * 0.62], [0.45, h * 0.28]] : [[0.5, h * 0.5]]).map(([X, Y]) => q(X!, Y!)), { color: ["#ffd76a", "#ffb84d"], size: [u * 0.034, u * 0.048], squash: 0.9, tooth: 0.2, seed: "lamp" + i });
    x += w + r.range(0.01, 0.12);
  }
};

const pale: Coat = { body: ["#cfcbe0", "#e8e1e6", "#bdbfdd"], shade: "#6f74ac", line: "#171d4a", chalk: "#fff4dc", warm: "#ef9a72" };
const sun: Coat = { body: ["#ece3d2", "#fbf3e4", "#dcd9d6"], shade: "#a9a3b8", line: "#22489a", chalk: "#fffaf0", warm: "#ea6f55" };
const sea: Coat = { body: ["#f3e6cf", "#fbf3e4", "#e6d3d0"], shade: "#c58f9c", line: "#7a2148", chalk: "#fffaf1", warm: "#ff9a5c" };

const list = {
  "lantern-tide": {
    name: "Lantern tide", about: "Deep night. A jellyfish as big as a hill drifts over a tiny town, lit from inside like a lamp.",
    paper: ["#c9c3dc", "#dcd6e6", "#f1e6dc"], rim: "#5b4aa8",
    set(s, at) {
      const p = frameOf(at), { u, wide } = at, ridge = (x: number) => 0.335 + 0.025 * Math.sin(x * 2.3) + 0.02 * Math.sin(x * 5 + 1);
      s.wash(all(p, at), { color: ["#141a52", "#222a78", "#2c1f63"], variation: 1, patches: 0.7, mottle: 0.7, rough: 0.5, angle: -0.15, seed: "night" });
      s.wash(blob(through(p, [[-wide, 0.05], [-0.9, -0.02], [0, 0.08], [0.9, 0], [wide, 0.06], [wide, 0.6, 1], [-wide, 0.6, 1]])), { color: ["#6a3486", "#b0467c", "#493089"], soft: u * 0.07, patches: 0.5, opacity: 0.9, seed: "low" });
      s.hatch(limb(through(p, [[-1.5, -0.32], [-0.8, -0.42], [0.1, -0.36]]), [u * 0.04, u * 0.12, u * 0.03]), { color: "#6d78d6", width: u * 0.022, spacing: u * 0.034, angle: -0.2, tooth: 0.95, pressure: 0.45, jitter: 1, fade: 0.8, seed: "cloud" });
      s.dabs(([[-0.72, -0.3], [-0.55, -0.12], [0.62, -0.34], [0.78, -0.16], [-1.1, -0.2], [1.15, -0.36], [-0.86, 0.03], [0.9, 0.08], [-1.4, -0.42], [1.5, -0.1]] as const).map(([x, y]) => p(x, y)), { color: ["#fff2cc", "#cdd6ff"], size: [u * 0.012, u * 0.026], tooth: 0.4, seed: "stars" });
      s.wash(below(p, at, [-1, -0.5, 0, 0.5, 1].map((x) => [x * wide * 0.8, 0.25 + 0.05 * Math.sin(x * 4)] as const)), { color: ["#231c5e", "#33267a"], rough: 0.5, seed: "far" });
      town(s, p, u, ridge, -wide * 0.9, wide * 0.9);
      s.wash(below(p, at, Array.from({ length: 9 }, (_, i) => { const x = (i / 4 - 1) * wide * 0.9; return [x, ridge(x)] as const; })), { color: ["#0e1440", "#1b2461"], rough: 0.5, seed: "near" });
      s.stroke(curve(Array.from({ length: 9 }, (_, i) => { const x = (i / 4 - 1) * wide * 0.8; return p(x, ridge(x) + 0.03); })), { color: "#e06a72", width: u * 0.012, tooth: 0.85, pressure: 0.7, seed: "rim" });
    },
    cast(s, at, t) {
      const p = frameOf(at), { u } = at, far = p(0.72 + 0.02 * wave(t, 0.1), -0.2 + 0.03 * wave(t, 0.2, 0.3)), away = p(-0.8 + 0.03 * wave(t, 0.09, 0.4), -0.05 + 0.025 * wave(t, 0.23));
      lampJelly(s, far[0], far[1], u * 0.095, t + 0.8, "b", false); lampJelly(s, away[0], away[1], u * 0.07, t + 1.7, "c", false);
      const big = p(-0.03 + 0.07 * wave(t, 0.07), -0.05 + 0.035 * wave(t, 0.18)); lampJelly(s, big[0], big[1], u * 0.4, t, "a");
    },
  },
  "moon-orchard": {
    name: "Moon orchard", about: "Small moons ripen on the trees. A moth is towing one home, and a hare has noticed.",
    paper: ["#b9cfc6", "#d3dfd2", "#f1ead6"], rim: "#2f7f86",
    set(s, at) {
      const p = frameOf(at), { u, wide } = at;
      s.wash(all(p, at), { color: ["#0b3a45", "#11525a", "#0c2c40"], variation: 1, patches: 0.7, mottle: 0.7, rough: 0.5, angle: 0.1, seed: "night" });
      s.wash(below(p, at, [[-1.4, 0.12], [-0.5, 0.05], [0.4, 0.13], [1.4, 0.06]]), { color: ["#1c6f68", "#2f8a72"], soft: u * 0.03, seed: "far" });
      s.wash(below(p, at, [[-1.4, 0.3], [-0.4, 0.34], [0.5, 0.27], [1.4, 0.33]]), { color: ["#0d2f33", "#174740"], rough: 0.5, seed: "near" });
      for (const [i, x] of [-1.55, -0.78, 0.74, 1.5].entries()) {
        if (Math.abs(x) > wide) continue;
        const lean = i % 2 ? 0.05 : -0.04; s.wash([limb([p(x, 0.36), p(x + lean, 0.1), p(x + lean * 2, -0.22)], [u * 0.07, u * 0.045, u * 0.03]), limb([p(x + lean, 0.06), p(x - 0.17, -0.12), p(x - 0.27, -0.13)], [u * 0.03, u * 0.022, u * 0.012]), limb([p(x + lean, 0), p(x + 0.17, -0.18), p(x + 0.29, -0.17)], [u * 0.03, u * 0.022, u * 0.012])], { color: ["#0a1f2b", "#22303f"], rough: 0.4, seed: "tree" + i });
        for (const [j, [X, Y, r]] of ([[-0.27, -0.04, 0.055], [0.29, -0.07, 0.065], [0.02, -0.3, 0.06], [-0.13, 0.03, 0.04]] as const).entries()) { const [mx, my] = p(x + X, Y); glow(s, mx, my, u * r * 2.1, ["#e9c56a", "#f3df9a"], "g" + i + j, 0.4); s.wash(ellipse(mx, my, u * r, u * r), { color: ["#fbe39a", "#fff3cf", "#f3c869"], variation: 1, rough: 0.35, seed: "moon" + i + j }); }
      }
    },
    cast(s, at, t) {
      const p = frameOf(at), { u } = at, [sx, sy] = p(0, -0.18), go = ((t + 1.2) / 7) % 1, [mx, my] = p(-1.15 + go * 2.1, -0.06 + 0.04 * wave(t, 0.2)), rise = Math.min(1, Math.max(0, (t - 0.5) / 0.6)), [hx, hy] = p(-0.33, 0.34);
      stars(s, sx, sy, u * 0.8, t, pale); moonTow(s, mx, my, u * 0.5, t, pale, 1); hare(s, hx, hy, u * 0.27, t, rise * (0.9 + 0.1 * wave(t, 0.3)), pale, 1);
    },
  },
  "long-summer": {
    name: "Long summer", about: "Evening that never ends. A snail the size of a hill carries its garden past, and a goose keeps watch.",
    paper: ["#eec3a8", "#f4d8bd", "#fbeed9"], rim: "#b8455a",
    set(s, at) {
      const p = frameOf(at), { u } = at;
      s.wash(all(p, at), { color: ["#d9432f", "#ee7340", "#c93a4c"], variation: 1, patches: 0.7, mottle: 0.7, rough: 0.5, angle: -0.1, seed: "sky" });
      s.wash(below(p, at, [[-1.4, -0.12], [-0.4, -0.05], [0.5, -0.14], [1.4, -0.06]]), { color: ["#f7a83e", "#ffc75a"], soft: u * 0.05, seed: "low" });
      const [x, y] = p(0.62, -0.1); s.wash(ellipse(x, y, u * 0.17, u * 0.17), { color: ["#fff0b8", "#ffe07e"], rough: 0.35, seed: "sun" });
      s.wash(below(p, at, [[-1.4, 0.3], [-0.4, 0.24], [0.5, 0.31], [1.4, 0.25]]), { color: ["#7b2f4d", "#a3425a", "#5d2a55"], rough: 0.5, seed: "ground" });
      s.hatch(limb(through(p, [[-1.3, 0.38], [0, 0.34], [1.3, 0.4]]), [u * 0.05, u * 0.1, u * 0.05]), { color: "#ffb35c", width: u * 0.02, spacing: u * 0.04, angle: -1.2, tooth: 0.95, pressure: 0.6, jitter: 1, fade: 0.8, seed: "stubble" });
    },
    cast(s, at, t) {
      const p = frameOf(at), { u } = at, [gx, gy] = p(-0.18 + 0.03 * t, 0.3), [bx, by] = p(0.66, 0.36), [fx, fy] = p(0, -0.2);
      seeds(s, fx, fy, u * 0.8, t, sun, 1); snail(s, gx, gy, u * 0.78, t, sun, 1); goose(s, bx, by, u * 0.2, t, Math.min(1, Math.max(0, (t - 0.6) / 0.6)), sun, -1);
    },
  },
  "red-tide": {
    name: "Red tide", about: "A warm red sea with the light coming up from below. A pale whale goes by.",
    paper: ["#e8bcae", "#f1d2c0", "#fbeadb"], rim: "#a8405e",
    set(s, at) {
      const p = frameOf(at), { u } = at;
      s.wash(all(p, at), { color: ["#5c1238", "#7d1c40", "#430f3a"], variation: 1, patches: 0.7, mottle: 0.7, rough: 0.5, angle: 0.12, seed: "deep" });
      s.wash(below(p, at, [[-1.4, 0.05], [-0.4, 0.14], [0.5, 0.04], [1.4, 0.12]]), { color: ["#c23a3c", "#e8613f"], soft: u * 0.09, seed: "warm" });
      s.wash(below(p, at, [[-1.4, 0.34], [-0.4, 0.3], [0.5, 0.36], [1.4, 0.32]]), { color: ["#ff9a4d", "#ffc56a"], soft: u * 0.03, seed: "floor" });
      for (const [i, x] of [-0.95, -0.6, 0.52, 0.86, 1.2, -1.3].entries()) { const h = 0.2 + 0.07 * (i % 3); s.wash([limb([p(x, 0.5), p(x + 0.02, 0.4 - h * 0.5), p(x - 0.03, 0.4 - h)], [u * 0.05, u * 0.035, u * 0.03], { cap: 1 }), limb([p(x + 0.01, 0.38), p(x + 0.1, 0.36 - h * 0.5), p(x + 0.11, 0.36 - h * 0.8)], [u * 0.035, u * 0.03, u * 0.025], { cap: 1 })], { color: i % 2 ? ["#3b1038", "#571a48"] : ["#8b1f4e", "#b0345a"], rough: 0.4, seed: "coral" + i }); }
    },
    cast(s, at, t) {
      const p = frameOf(at), { u } = at, go = ((t + 1.6) / 9) % 1, [x, y] = p(-1.2 + 2.4 * go, -0.1 + 0.03 * wave(t, 0.2)), [fx, fy] = p(0.35 - 0.1 * t, 0.24);
      whale(s, x, y, u * 0.95, t, sea, 1); shoal(s, fx, fy, u * 0.3, t, sea, -1);
    },
  },
} satisfies Record<string, World>;
export type WorldName = keyof typeof list;
export const worlds: Record<WorldName, World> = list;
