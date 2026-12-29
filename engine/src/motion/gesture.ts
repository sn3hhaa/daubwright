import type { Collider } from "../types.ts";
import { contains } from "./collide.ts";
import { fail } from "./errors.ts";

interface PointerNow { readonly x: number; readonly y: number; readonly down: boolean; readonly pressed: boolean }

/** A pointer drag, JSON-safe. Keep it in the state and pass it back on every step. */
export interface Drag { readonly active: boolean; /** Where it began. */ readonly fromX: number; readonly fromY: number; readonly x: number; readonly y: number; /** Movement on this step. */ readonly dx: number; readonly dy: number; /** Furthest it has been from its start. */ readonly reach: number; readonly ticks: number; readonly ended: boolean; /** It ended without moving: a tap. */ readonly tap: boolean }
export const noDrag: Drag = { active: false, fromX: 0, fromY: 0, x: 0, y: 0, dx: 0, dy: 0, reach: 0, ticks: 0, ended: false, tap: false };

/** `pointer` is `input.pointer`, or `{ ...input.pointer, x: worldX, y: worldY }` to drag in the world. */
export function drag(before: Drag, pointer: PointerNow, { slack = 8 }: { slack?: number } = {}): Drag {
  const { x, y } = pointer;
  if (pointer.pressed && !before.active) return { ...noDrag, active: true, fromX: x, fromY: y, x, y, ticks: 1 };
  if (!before.active) return before.ended ? noDrag : before;
  const reach = Math.max(before.reach, Math.hypot(x - before.fromX, y - before.fromY));
  return { ...before, x, y, dx: x - before.x, dy: y - before.y, reach, ticks: before.ticks + 1, active: pointer.down, ended: !pointer.down, tap: !pointer.down && reach <= slack };
}

/** Rubbing over an area: how much of it has been covered, how far the pointer went, and how often it turned back. JSON-safe. */
export interface Rub { readonly cells: readonly number[]; readonly covered: number; readonly travel: number; readonly turns: number; readonly last: readonly [number, number] | null; readonly way: readonly [number, number] }
export const noRub: Rub = { cells: [], covered: 0, travel: 0, turns: 0, last: null, way: [0, 0] };

/** For wiping, scratching, polishing, petting and warming. `size` is the width rubbed, in px. */
export function rub(before: Rub, pointer: PointerNow, area: Collider, { size = 24 }: { size?: number } = {}): Rub {
  if (!(size > 0)) fail("bad-argument", "rub: size must be above 0, got " + size);
  if (!pointer.down) return before.last ? { ...before, last: null, way: [0, 0] } : before;
  const box = area.kind === "box" ? area : { x: area.x - area.r, y: area.y - area.r, w: area.r * 2, h: area.r * 2 }, cell = size / 2, cols = Math.max(1, Math.ceil(box.w / cell)), rows = Math.max(1, Math.ceil(box.h / cell));
  const middle = (i: number) => [box.x + ((i % cols) + 0.5) * (box.w / cols), box.y + (Math.floor(i / cols) + 0.5) * (box.h / rows)] as const;
  const { x, y } = pointer, [ax, ay] = pointer.pressed || !before.last ? [x, y] : before.last, dx = x - ax, dy = y - ay, length = dx * dx + dy * dy, cells = new Set(before.cells);
  let all = 0, met = false;
  for (let i = 0; i < cols * rows; i++) {
    const [cx, cy] = middle(i);
    if (!contains(area, cx, cy)) continue;
    all++;
    const t = length ? Math.max(0, Math.min(1, ((cx - ax) * dx + (cy - ay) * dy) / length)) : 0;
    if (Math.hypot(cx - ax - dx * t, cy - ay - dy * t) <= size / 2) { met = true; cells.add(i); }
  }
  const moved = Math.sqrt(length), back = moved > 1 && dx * before.way[0] + dy * before.way[1] < 0;
  return { cells: cells.size === before.cells.length ? before.cells : [...cells].sort((a, b) => a - b), covered: all ? cells.size / all : 0, travel: before.travel + (met ? moved : 0), turns: before.turns + (met && back ? 1 : 0), last: [x, y], way: moved > 1 ? [dx, dy] : before.way };
}
