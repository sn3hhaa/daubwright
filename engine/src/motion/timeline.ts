import { fail } from "./errors.ts";
import { ease, type Ease } from "./ease.ts";
import { finite, lerp, wrap } from "./time.ts";

export type Value = number | readonly number[] | string | boolean;
type Widen<V> = V extends number ? number : V extends readonly number[] ? readonly number[] : V extends boolean ? boolean : V extends string ? V : never;
/** Seconds, value, and the easing used to arrive at it. Text and booleans are held, never blended. */
export type Key<V extends Value = Value> = readonly [seconds: number, value: V, ease?: Ease];

export interface TimelineOptions<T extends Record<string, readonly Key[]>> {
  seconds: number;
  tracks: T;
  /** After the last key each track travels back to its first, so the end meets the start. */
  loop?: boolean;
  /** Named moments, in seconds, read with `marks`. */
  marks?: Readonly<Record<string, number>>;
}
export interface Timeline<T extends Record<string, readonly Key[]>> {
  readonly seconds: number;
  /** Every track at a moment. Depends on nothing else. */
  at(seconds: number): { [K in keyof T]: Widen<T[K][number][1]> };
  /** Marks passed after `from`, up to and including `to`, in order. In a loop, `to` below `from` means the end was crossed. */
  marks(from: number, to: number): string[];
}

function blend(a: Value, b: Value, t: number, name: string): Value {
  if (typeof a === "number" && typeof b === "number") return lerp(a, b, t);
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) fail("bad-argument", "timeline: track \"" + name + "\" mixes lists of different lengths");
    return a.map((v: number, i: number) => lerp(v, b[i], t));
  }
  if (typeof a !== typeof b || Array.isArray(a) !== Array.isArray(b)) fail("bad-argument", "timeline: track \"" + name + "\" mixes kinds of value");
  return t >= 1 ? b : a;
}

export function timeline<const T extends Record<string, readonly Key[]>>({ seconds, tracks, loop = false, marks = {} }: TimelineOptions<T>): Timeline<T> {
  if (!(finite(seconds, "seconds") > 0)) fail("bad-argument", "timeline: seconds must be above 0");
  for (const [name, keys] of Object.entries(tracks)) {
    if (!keys.length) fail("bad-argument", "timeline: track \"" + name + "\" has no keys");
    keys.forEach(([at, value], i) => {
      if (finite(at, name + " key time") < 0 || at > seconds) fail("bad-argument", "timeline: track \"" + name + "\" has a key at " + at + " s, outside 0 to " + seconds);
      if (loop && at === seconds) fail("bad-argument", "timeline: a looping track may not have a key at its end; the first key of \"" + name + "\" is the end");
      if (i && at <= keys[i - 1]![0]) fail("bad-argument", "timeline: keys of \"" + name + "\" must go forward in time");
      for (const v of Array.isArray(value) ? value : [value]) if (typeof v === "number") finite(v, name + " value");
      blend(keys[0]![1], value, 0, name);
    });
  }
  for (const [name, at] of Object.entries(marks)) if (finite(at, "mark " + name) < 0 || at > seconds || (loop && at === seconds)) fail("bad-argument", "timeline: mark \"" + name + "\" is outside the timeline");
  const ordered = Object.entries(marks).sort((a, b) => a[1] - b[1]);

  const read = (name: string, keys: readonly Key[], t: number): Value => {
    const n = keys.length, first = keys[0]!, last = keys[n - 1]!;
    if (t < first[0] || t >= last[0]) {
      if (!loop || n === 1) return t < first[0] ? first[1] : last[1];
      const span = first[0] + seconds - last[0], gone = t >= last[0] ? t - last[0] : t + seconds - last[0];
      return blend(last[1], first[1], (first[2] ?? ease.linear)(gone / span), name);
    }
    let i = 1;
    while (keys[i]![0] <= t) i++;
    const a = keys[i - 1]!, b = keys[i]!;
    return blend(a[1], b[1], (b[2] ?? ease.linear)((t - a[0]) / (b[0] - a[0])), name);
  };
  return {
    seconds,
    at(when) {
      const t = loop ? wrap(finite(when, "seconds"), seconds) : finite(when, "seconds");
      return Object.fromEntries(Object.entries(tracks).map(([name, keys]) => [name, read(name, keys, t)])) as never;
    },
    marks(from, to) {
      const between = (a: number, b: number) => ordered.filter(([, at]) => at > a && at <= b).map(([name]) => name);
      return loop && to < from ? [...between(from, seconds), ...between(-1, to)] : between(from, to);
    },
  };
}
