import { contains, overlap, type Collider } from "./collide.ts";

export interface Spot { readonly id: string; readonly area: Collider; readonly enabled?: boolean }
export interface Meeting {
  /** Spots the body is in now. Keep this in the state and pass it back on the next step. */
  readonly inside: readonly string[];
  readonly entered: readonly string[]; readonly left: readonly string[];
  /** The spot that would answer: the nearest one in reach. */
  readonly focus: string | null;
  /** The spot used on this step, by the action or by touching it. */
  readonly used: string | null;
}

const middle = (c: Collider) => (c.kind === "circle" ? [c.x, c.y] as const : [c.x + c.w / 2, c.y + c.h / 2] as const);

/**
 * What a body meets on one step. Changes nothing, so the state stays the only memory.
 * `use` is the action's press; `touch` is a pointer press in world coordinates and reaches only spots the body is in,
 * unless `touchAnywhere` is set.
 */
export function meet(spots: readonly Spot[], { body, before = [], use = false, touch, touchAnywhere = false }: { body: Collider; before?: readonly string[]; use?: boolean; touch?: { x: number; y: number } | null; touchAnywhere?: boolean }): Meeting {
  const open = spots.filter((s) => s.enabled !== false), here = open.filter((s) => overlap(body, s.area)), inside = here.map((s) => s.id), [bx, by] = middle(body);
  const far = (s: Spot) => { const [x, y] = middle(s.area); return Math.hypot(x - bx, y - by); };
  const focus = here.length ? here.reduce((best, s) => (far(s) < far(best) ? s : best)).id : null;
  const touched = touch ? (touchAnywhere ? open : here).find((s) => contains(s.area, touch.x, touch.y))?.id : undefined;
  return { inside, entered: inside.filter((id) => !before.includes(id)), left: before.filter((id) => !inside.includes(id)), focus, used: touched ?? (use ? focus : null) };
}
