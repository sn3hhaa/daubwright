import { fail } from "./errors.ts";
import type { InputState } from "../types.ts";
/** Action names to KeyboardEvent.code values and "pointer". */
export type Actions<A extends string> = Readonly<Record<A, readonly string[]>>;

export interface Controls<A extends string> {
  readonly state: InputState<A>;
  key(code: string, down: boolean): boolean;
  pointer(x: number, y: number, down?: boolean): void;
  press(action: A): void;
  release(action: A): void;
  releaseAll(): void;
  /** Take the next tick's input. Call once before each step. */
  tick(camera?: { x: number; y: number; zoom?: number; width?: number; height?: number }): void;
}

/**
 * Input as named actions. Presses queue until a tick reads them, so a tap shorter than a frame is never lost:
 * it is held and pressed for one tick and released on the next.
 */
export function controls<A extends string>(actions: Actions<A>): Controls<A> {
  const names = Object.keys(actions) as A[], byCode = new Map<string, A[]>();
  for (const name of names) for (const code of actions[name]) byCode.set(code, [...(byCode.get(code) ?? []), name]);
  const sources = new Map<A, Set<string>>(names.map((n) => [n, new Set()])), tapped = new Set<A>(), stopped = new Set<A>();
  let held = new Set<A>(), pressed = new Set<A>(), released = new Set<A>(), tappedPointer = false;
  const pointer = { x: 0, y: 0, worldX: 0, worldY: 0, down: false, pressed: false, dx: 0, dy: 0, dragX: 0, dragY: 0 };
  const live = { x: 0, y: 0, down: false }, grip = { x: 0, y: 0 };
  let seen: { x: number; y: number } | null = null;
  const known = (a: A) => { const s = sources.get(a); if (!s) fail("bad-argument", "no action \"" + a + "\". Actions: " + names.join(", ")); return s; };
  const set = (action: A, source: string, down: boolean) => {
    const on = known(action), before = on.size;
    if (down) { on.add(source); if (!before) tapped.add(action); } else if (on.delete(source) && !on.size) stopped.add(action);
  };
  const key = (code: string, down: boolean) => { const hit = byCode.get(code) ?? []; for (const a of hit) set(a, code, down); return hit.length > 0; };
  return {
    state: { held: (a) => (known(a), held.has(a)), pressed: (a) => (known(a), pressed.has(a)), released: (a) => (known(a), released.has(a)), pointer },
    key,
    pointer(x, y, down = live.down) {
      live.x = x; live.y = y; seen ??= { x, y };
      if (down !== live.down) { live.down = down; if (down) { tappedPointer = true; grip.x = x; grip.y = y; } key("pointer", down); }
    },
    press: (a) => set(a, "call", true),
    release: (a) => set(a, "call", false),
    releaseAll() { for (const name of names) { const s = sources.get(name)!; if (s.size) { s.clear(); stopped.add(name); } } live.down = false; },
    tick({ x: cx, y: cy, zoom = 1, width = 0, height = 0 } = { x: 0, y: 0 }) {
      const before = held;
      held = new Set(names.filter((n) => sources.get(n)!.size > 0 || tapped.has(n)));
      pressed = new Set(tapped);
      released = new Set(names.filter((n) => before.has(n) && (!held.has(n) || (stopped.has(n) && tapped.has(n)))));
      tapped.clear(); stopped.clear();
      const down = live.down || tappedPointer;
      Object.assign(pointer, { dx: seen ? live.x - seen.x : 0, dy: seen ? live.y - seen.y : 0, dragX: down ? live.x - grip.x : 0, dragY: down ? live.y - grip.y : 0 }, { x: live.x, y: live.y, worldX: (live.x - width / 2) / zoom + width / 2 + cx, worldY: (live.y - height / 2) / zoom + height / 2 + cy, down, pressed: tappedPointer });
      if (seen) seen = { x: live.x, y: live.y };
      tappedPointer = false;
    },
  };
}

/** Connect a canvas and its window to controls. Returns the function that disconnects them. */
export function listen<A extends string>(to: Controls<A>, canvas: HTMLCanvasElement, size: { width: number; height: number }): () => void {
  const stop = new AbortController(), on = { signal: stop.signal };
  let active: number | null = null;
  const place = (e: PointerEvent, down?: boolean) => {
    const r = canvas.getBoundingClientRect();
    to.pointer(((e.clientX - r.left) / r.width) * size.width, ((e.clientY - r.top) / r.height) * size.height, down);
  };
  const typing = (e: KeyboardEvent) => e.target instanceof HTMLElement && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName));
  window.addEventListener("keydown", (e) => { if (e.ctrlKey || e.metaKey || e.altKey || typing(e)) return; if (to.key(e.code, true)) e.preventDefault(); }, on);
  window.addEventListener("keyup", (e) => { to.key(e.code, false); }, on);
  window.addEventListener("blur", () => { active = null; to.releaseAll(); }, on);
  document.addEventListener("visibilitychange", () => { if (document.hidden) { active = null; to.releaseAll(); } }, on);
  canvas.style.touchAction = "none";
  canvas.addEventListener("pointerdown", (e) => { if (active !== null || e.button !== 0) return; active = e.pointerId; canvas.setPointerCapture(e.pointerId); canvas.focus({ preventScroll: true }); place(e, true); }, on);
  canvas.addEventListener("pointermove", (e) => { if (active === null || active === e.pointerId) place(e); }, on);
  for (const type of ["pointerup", "pointercancel"] as const) canvas.addEventListener(type, (e) => { if (e.pointerId === active) { active = null; place(e, false); } }, on);
  return () => stop.abort();
}
