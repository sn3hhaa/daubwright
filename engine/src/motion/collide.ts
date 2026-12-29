import { clamp } from "./time.ts";

/** A circle's x and y are its centre; a box's are its top left. */
import type { Collider } from "../types.ts";
export type { Collider };

const centre = (c: Collider) => (c.kind === "circle" ? { x: c.x, y: c.y } : { x: c.x + c.w / 2, y: c.y + c.h / 2 });
/** Everything two shapes need to know about each other: `a` shrunk to a point against `b` grown by `a`. */
const grown = (a: Collider, b: Collider) => {
  const p = centre(a), q = centre(b);
  return { x: p.x - q.x, y: p.y - q.y, hw: (a.kind === "box" ? a.w / 2 : 0) + (b.kind === "box" ? b.w / 2 : 0), hh: (a.kind === "box" ? a.h / 2 : 0) + (b.kind === "box" ? b.h / 2 : 0), r: (a.kind === "circle" ? a.r : 0) + (b.kind === "circle" ? b.r : 0) };
};

/** The shortest move that takes `a` out of `b`, or null when they do not overlap. Touching is not overlapping. */
export function overlap(a: Collider, b: Collider): { x: number; y: number } | null {
  const { x, y, hw, hh, r } = grown(a, b), nx = clamp(x, -hw, hw), ny = clamp(y, -hh, hh), dx = x - nx, dy = y - ny, d = Math.hypot(dx, dy);
  if (d > 0) return d < r - 1e-9 ? { x: (dx / d) * (r - d), y: (dy / d) * (r - d) } : null;
  const ex = hw + r - Math.abs(x), ey = hh + r - Math.abs(y);
  if (ex <= 1e-9 || ey <= 1e-9) return null;
  return ex < ey ? { x: x < 0 ? -ex : ex, y: 0 } : { x: 0, y: y < 0 ? -ey : ey };
}
export const contains = (c: Collider, x: number, y: number): boolean => overlap({ kind: "circle", x, y, r: 0 }, c) !== null || (c.kind === "circle" && Math.hypot(x - c.x, y - c.y) < c.r);

export interface Hit { readonly at: number; readonly nx: number; readonly ny: number }

/** First contact when `a` moves by (dx, dy): the share of the move covered, and the surface's direction. Nothing is tunnelled through. */
export function sweep(a: Collider, dx: number, dy: number, b: Collider): Hit | null {
  const { x, y, hw, hh, r } = grown(a, b);
  let best: Hit | null = null;
  const offer = (at: number, nx: number, ny: number) => { if (at >= -1e-9 && at <= 1 && dx * nx + dy * ny < -1e-12 && (!best || at < best.at)) best = { at: Math.max(0, at), nx, ny }; };
  const face = (p: number, d: number, edge: number, q: number, e: number, half: number, nx: number, ny: number) => { if (d) { const t = (edge - p) / d; if (Math.abs(q + e * t) < half + (r ? 1e-9 : -1e-9)) offer(t, nx, ny); } };
  face(x, dx, -hw - r, y, dy, hh, -1, 0); face(x, dx, hw + r, y, dy, hh, 1, 0);
  face(y, dy, -hh - r, x, dx, hw, 0, -1); face(y, dy, hh + r, x, dx, hw, 0, 1);
  if (r) for (const cx of hw ? [-hw, hw] : [0]) for (const cy of hh ? [-hh, hh] : [0]) {
    const px = x - cx, py = y - cy, qa = dx * dx + dy * dy, qb = px * dx + py * dy, disc = qb * qb - qa * (px * px + py * py - r * r);
    if (qa && disc >= 0) { const t = (-qb - Math.sqrt(disc)) / qa, nx = (px + dx * t) / r, ny = (py + dy * t) / r; if (nx * cx >= -1e-9 && ny * cy >= -1e-9) offer(t, nx, ny); }
  }
  return best;
}

export interface Solid { readonly shape: Collider; /** Stands on top, passes through from below and the sides. */ readonly oneWay?: boolean }
export interface Moved { readonly x: number; readonly y: number; readonly hits: readonly { readonly solid: Solid; readonly nx: number; readonly ny: number }[]; readonly grounded: boolean }

/** Move a shape through solids, sliding along what it meets. Returns the shape's new x and y. */
export function slide(body: Collider, dx: number, dy: number, solids: readonly Solid[]): Moved {
  const at = { ...body }, hits: { solid: Solid; nx: number; ny: number }[] = [], GAP = 1e-4;
  for (const s of solids) if (!s.oneWay) { const out = overlap(at, s.shape); if (out) { at.x += out.x; at.y += out.y; } }
  for (let turn = 0; turn < 4 && (dx || dy); turn++) {
    let first: (Hit & { solid: Solid }) | null = null;
    for (const solid of solids) {
      const hit = sweep(at, dx, dy, solid.shape);
      if (!hit || (solid.oneWay && (hit.ny > -0.7 || overlap(at, solid.shape)))) continue;
      if (!first || hit.at < first.at) first = { ...hit, solid };
    }
    if (!first) { at.x += dx; at.y += dy; break; }
    at.x += dx * first.at + first.nx * GAP; at.y += dy * first.at + first.ny * GAP;
    const rest = 1 - first.at, into = (dx * first.nx + dy * first.ny) * rest;
    hits.push({ solid: first.solid, nx: first.nx, ny: first.ny });
    dx = dx * rest - into * first.nx; dy = dy * rest - into * first.ny;
  }
  return { x: at.x, y: at.y, hits, grounded: hits.some((h) => h.ny < -0.7) };
}
