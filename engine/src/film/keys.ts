import { bad } from "../errors.ts";
import { lerp } from "../math.ts";
import { ease, type Ease } from "../motion/ease.ts";

/** Seconds, value, and how it gets there from the key before: smoothly unless named otherwise. "hold" keeps the old value until then. */
export type KeyAt<V extends number | readonly number[]> = readonly [seconds: number, value: V, how?: Ease | Exclude<keyof typeof ease, "steps"> | "hold"];
type Widen<V> = V extends number ? number : readonly number[];
const smooth: Ease = (t) => t * t * (3 - 2 * t);

/** The value at a moment between keys: `keys(t, [[0, 100], [1.2, 400], [1.5, 380, "out"]])`. Before the first key and after the last it stays. Lists blend number by number. */
export function keys<V extends number | readonly number[]>(t: number, list: readonly KeyAt<V>[]): Widen<V> {
  if (!list.length || !Number.isFinite(t)) bad("keys: give a time and at least one key");
  if (t <= list[0]![0]) return list[0]![1] as Widen<V>;
  for (let i = 1; i < list.length; i++) {
    const [at, value, how] = list[i]!, [from, before] = list[i - 1]!;
    if (at < from) bad("keys: the key at " + at + " s comes after the one at " + from + " s");
    if (t >= at) continue;
    if (typeof how === "string" && how !== "hold" && !(how in ease)) bad('keys: no easing "' + how + '". Easings: hold, ' + Object.keys(ease).filter((n) => n !== "steps").join(", "));
    if (how === "hold") return before as Widen<V>;
    const q = (how === undefined ? smooth : typeof how === "string" ? (ease[how] as Ease) : how)((t - from) / (at - from));
    if (typeof before === "number" && typeof value === "number") return lerp(before, value, q) as Widen<V>;
    return (before as readonly number[]).map((v, k) => lerp(v, (value as readonly number[])[k]!, q)) as unknown as Widen<V>;
  }
  return list.at(-1)![1] as Widen<V>;
}
