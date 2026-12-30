// A bound pad of leaves: how one moment of it looks, and turning it by hand.
import { clamp, smoothstep } from "../math.ts";

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type Picture = CanvasImageSource & { readonly width: number; readonly height: number };
export interface BookView {
  /** Leaves in order from the top. leaf may give null while a picture is still being fetched. */
  count: number; leaf(i: number): Picture | null;
  /** Proportions of one leaf. */
  width: number; height: number;
  /** The edge the leaves turn over. Default left. */
  bound?: "left" | "top";
  /** Colour behind the book, or null to leave it clear. */
  ground?: string | null;
  /** Colour of the cloth strip that holds the leaves together. Default a warm brown. */
  tape?: string;
}

/** A picture with its rows and columns exchanged. A book bound at the top is a book bound at the left seen in that mirror, so one way of turning serves both. The last few are kept. */
const turned: { of: Picture; as: OffscreenCanvas }[] = [];
function mirror(p: Picture | null): Picture | null {
  if (!p) return null; const known = turned.find((t) => t.of === p); if (known) return known.as;
  const as = new OffscreenCanvas(p.height, p.width), x = as.getContext("2d")!; x.setTransform(0, 1, 1, 0, 0, 0); x.drawImage(p, 0, 0); turned.push({ of: p, as }); if (turned.length > 6) turned.shift(); return as;
}

/** Where the leaf at rest sits on a canvas of w x h, with room for one in the air. */
export function restingPlace(w: number, h: number, width: number, height: number): { x: number; y: number; w: number; h: number } {
  const k = Math.min((w * 0.84) / width, (h * 0.86) / height), W = width * k, H = height * k;
  return { x: (w - W) * 0.62, y: (h - H) * 0.55, w: W, h: H };
}

/** Draw the book at a position: 3 is the fourth leaf lying flat, 3.5 is that leaf halfway over its binding. */
export function drawBook(ctx: Ctx, book: BookView, position: number): void {
  const over = book.bound === "top", { width: cw, height: ch } = ctx.canvas, at = over ? restingPlace(ch, cw, book.height, book.width) : restingPlace(cw, ch, book.width, book.height), leaf = (i: number) => (over ? mirror(book.leaf(i)) : book.leaf(i)), last = book.count - 1, p = clamp(position, 0, last), i = Math.min(last, Math.floor(p + 1e-6)), t = clamp(p - i);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cw, ch);
  if (book.ground) { ctx.fillStyle = book.ground; ctx.fillRect(0, 0, cw, ch); }
  if (over) ctx.setTransform(0, 1, 1, 0, 0, 0);
  // The pad: a soft shadow, then the edges of what is left to turn.
  const pile = at.w * 0.022 * Math.min(1, book.count / 40), left = pile * ((last - i) / Math.max(1, last));
  ctx.save(); ctx.shadowColor = "rgba(60,45,40,.38)"; ctx.shadowBlur = at.w * 0.05; ctx.shadowOffsetY = at.w * 0.016; ctx.fillStyle = "#e9dcc6"; ctx.fillRect(at.x, at.y, at.w + left, at.h + left); ctx.restore();
  const sheets = Math.min(9, last - i);
  for (let s = sheets; s > 0; s--) { const d = (left * s) / sheets; ctx.fillStyle = s % 2 ? "#efe4cf" : "#dccfb8"; ctx.fillRect(at.x + d * 0.4, at.y + d, at.w + d * 0.6, at.h); }
  const under = leaf(t > 0 ? i + 1 : i), top = t > 0 ? leaf(i) : null;
  if (under) ctx.drawImage(under, at.x, at.y, at.w, at.h); else { ctx.fillStyle = "#fff6e6"; ctx.fillRect(at.x, at.y, at.w, at.h); }
  // The cloth strip lies over a leaf that is lifting, and under one that has come over to the other side.
  const strip = at.w * 0.035, passed = t > 0.5, tape = () => {
    ctx.fillStyle = book.tape ?? "#7a3b2e"; ctx.fillRect(at.x - strip * 0.55, at.y - 1, strip, at.h + left + 2);
    ctx.fillStyle = "rgba(255,255,255,.16)"; ctx.fillRect(at.x - strip * 0.35, at.y - 1, strip * 0.18, at.h + left + 2);
  };
  if (passed) tape();
  if (t > 0 && t < 1) turn(ctx, top, at, t);
  if (!passed) tape();
  ctx.restore();
}

const STRIPS = 44;
/** One leaf in the air, bent by the thumb that lifts it. */
function turn(ctx: Ctx, picture: Picture | null, at: { x: number; y: number; w: number; h: number }, t: number): void {
  const swing = Math.PI * 1.02 * (t * t * (3 - 2 * t)), bend = 1.5 * Math.sin(Math.PI * t) ** 0.8, ds = at.w / STRIPS, mid = at.y + at.h / 2, eye = at.w * 3.1;
  const xs = [0], zs = [0], lean: number[] = [];
  for (let s = 0; s < STRIPS; s++) { const a = clamp(swing + bend * ((s + 0.5) / STRIPS - 0.62), 0, Math.PI); lean.push(a); xs.push(xs[s]! + Math.cos(a) * ds); zs.push(zs[s]! + Math.sin(a) * ds); }
  const near = (s: number) => eye / (eye - zs[s]!), X = (s: number) => at.x + xs[s]! * near(s), H = (s: number) => (at.h / 2) * near(s);
  // Its shadow falls on the leaf below.
  const reach = Math.max(...xs), fall = clamp(reach / at.w + 0.12), dark = 0.34 * Math.sin(Math.PI * t) + 0.06;
  if (reach > 0) { const g = ctx.createLinearGradient(at.x, 0, at.x + at.w * fall, 0); g.addColorStop(0, `rgba(50,35,45,${dark})`); g.addColorStop(0.75, `rgba(50,35,45,${dark * 0.7})`); g.addColorStop(1, "rgba(50,35,45,0)"); ctx.fillStyle = g; ctx.fillRect(at.x, at.y, at.w * fall, at.h); }
  const order = Array.from({ length: STRIPS }, (_, s) => s).sort((a, b) => zs[a]! + zs[a + 1]! - zs[b]! - zs[b + 1]!);
  for (const s of order) {
    const x0 = X(s), x1 = X(s + 1), a = lean[s]!, back = x1 < x0, h = (H(s) + H(s + 1)) / 2, l = Math.min(x0, x1) - 0.4, w = Math.abs(x1 - x0) + 0.8;
    if (back || !picture) { ctx.fillStyle = "#fff3df"; ctx.fillRect(l, mid - h, w, h * 2); }
    else ctx.drawImage(picture, (s / STRIPS) * picture.width, 0, picture.width / STRIPS, picture.height, l, mid - h, w, h * 2);
    const shade = back ? 0.05 + 0.2 * Math.sin(a) : 0.3 * Math.sin(a) ** 2;
    ctx.fillStyle = `rgba(55,40,50,${shade.toFixed(3)})`; ctx.fillRect(l, mid - h, w, h * 2);
  }
}

/** Where a steady flip has got to: each leaf rests a moment, then goes over. seconds runs from 0; rate is leaves a second. */
export function flipAt(seconds: number, rate: number, count: number): number {
  const p = Math.max(0, seconds * rate), i = Math.floor(p), rest = clamp(0.58 - rate * 0.03, 0.2, 0.5);
  return i >= count - 1 ? count - 1 : i + smoothstep(rest, 1, p - i);
}

/** The book at the film's own timing: leaf i lies on top from times[i]. */
export function flipOn(seconds: number, times: readonly number[]): number {
  let i = 0; while (i < times.length - 1 && times[i + 1]! <= seconds) i++;
  if (i >= times.length - 1) return times.length - 1;
  const gap = times[i + 1]! - times[i]!, turn = Math.min(0.3, gap * 0.7); return i + smoothstep(times[i + 1]! - turn, times[i + 1]!, seconds);
}

export interface FlipbookOptions extends Omit<BookView, "leaf"> { leaf: BookView["leaf"]; /** Leaves a second for play(). */ rate?: number; onMove?: (position: number) => void }
export interface Flipbook { position: number; rate: number; readonly playing: boolean; play(rate?: number): void; pause(): void; redraw(): void; dispose(): void }

/**
 * Turn the book on this canvas: drag left (or up, when it is bound at the top) for the next leaf and back for the one before, as slowly or as fast as you like; a flick keeps going.
 * Arrow keys, Home, End, Space and the wheel work too. The canvas's own pixel size decides sharpness.
 */
export function createFlipbook(canvas: HTMLCanvasElement, options: FlipbookOptions): Flipbook {
  const ctx = canvas.getContext("2d")!, last = options.count - 1, gone = new AbortController(), on = <K extends keyof HTMLElementEventMap>(type: K, fn: (e: HTMLElementEventMap[K]) => void, passive = true) => canvas.addEventListener(type, fn, { signal: gone.signal, passive });
  let position = 0, goal: number | null = null, speed = 0, rate = options.rate ?? 8, playing = 0, since = 0, frame = 0, before = 0, held: { x: number; from: number; id: number; moves: { x: number; at: number }[] } | null = null;
  const show = () => { drawBook(ctx, options, position); canvas.setAttribute("aria-valuenow", String(Math.round(position) + 1)); options.onMove?.(position); };
  const wake = () => { if (!frame && !gone.signal.aborted) { before = performance.now(); frame = requestAnimationFrame(tick); } };
  const tick = (now: number) => {
    frame = 0; const dt = Math.min(0.05, (now - before) / 1000); before = now;
    if (playing) { since += dt; position = flipAt(since, rate, options.count); if (position >= last) playing = 0; }
    else if (!held && speed) { position += speed * dt; speed *= Math.exp(-dt * 2.2); if (Math.abs(speed) < 1.6 || position <= 0 || position >= last) { goal = clamp(speed > 0 ? Math.ceil(position) : Math.floor(position), 0, last); speed = 0; } }
    else if (goal !== null) { const d = goal - position; if (Math.abs(d) < 0.004) { position = goal; goal = null; } else position += d * Math.min(1, dt * 9); }
    position = clamp(position, 0, last); show();
    if (playing || speed || goal !== null) { frame = requestAnimationFrame(tick); }
  };
  const settle = (to: number) => { playing = 0; speed = 0; goal = clamp(to, 0, last); wake(); };
  const book: Flipbook = {
    get position() { return position; }, set position(v) { playing = 0; speed = 0; goal = null; position = clamp(v, 0, last); show(); },
    get rate() { return rate; }, set rate(v) { since = (since * rate) / v; rate = v; },
    get playing() { return playing > 0; },
    play(r) { if (r) rate = r; if (position >= last - 0.01) position = 0; since = position / rate; playing = 1; speed = 0; goal = null; wake(); },
    pause() { if (playing) settle(Math.round(position)); },
    redraw: show,
    dispose() { gone.abort(); cancelAnimationFrame(frame); },
  };
  const over = options.bound === "top", along = (e: PointerEvent) => (over ? e.clientX + e.clientY : e.clientX), span = () => { const b = canvas.getBoundingClientRect(); return (over ? b.height : b.width) * 0.11; };
  canvas.style.touchAction = over ? "none" : "pan-y"; canvas.tabIndex = 0;
  for (const [k, v] of Object.entries({ role: "slider", "aria-label": "Flipbook page", "aria-valuemin": "1", "aria-valuemax": String(options.count) })) canvas.setAttribute(k, v);
  on("pointerdown", (e) => { if (e.button) return; canvas.setPointerCapture(e.pointerId); playing = 0; speed = 0; goal = null; held = { x: along(e), from: position, id: e.pointerId, moves: [{ x: along(e), at: e.timeStamp }] }; });
  on("pointermove", (e) => {
    if (!held || e.pointerId !== held.id) return;
    // One leaf for about a tenth of the book's width: a full sweep riffles through many.
    const per = span(); position = clamp(held.from + (held.x - along(e)) / per, 0, last);
    held.moves.push({ x: along(e), at: e.timeStamp }); while (held.moves.length > 2 && e.timeStamp - held.moves[0]!.at > 90) held.moves.shift();
    show();
  });
  const drop = (e: PointerEvent) => {
    if (!held || e.pointerId !== held.id) return;
    const { moves, x, from } = held, a = moves[0]!, per = span(), dt = (e.timeStamp - a.at) / 1000; held = null;
    if (Math.abs(along(e) - x) < 5) { const box = canvas.getBoundingClientRect(); return settle(e.clientX > box.left + box.width / 2 ? Math.floor(from) + 1 : Math.ceil(from) - 1); }
    speed = dt > 0.012 && dt < 0.2 ? clamp((a.x - along(e)) / per / dt, -40, 40) : 0;
    if (Math.abs(speed) < 1.6) settle(Math.round(position)); else wake();
  };
  on("pointerup", drop); on("pointercancel", drop);
  on("wheel", (e) => { e.preventDefault(); playing = 0; speed = 0; goal = null; position = clamp(position + (e.deltaY + e.deltaX) / 260, 0, last); show(); clearTimeout(rest); rest = window.setTimeout(() => settle(Math.round(position)), 160); }, false);
  let rest = 0;
  on("keydown", (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, PageDown: 10, ArrowLeft: -1, ArrowUp: -1, PageUp: -10, Home: -1e9, End: 1e9 }[e.key];
    if (step) { e.preventDefault(); settle(Math.round(goal ?? position) + step); } else if (e.key === " ") { e.preventDefault(); if (playing) book.pause(); else book.play(); }
  });
  show();
  return book;
}
