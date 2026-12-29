export type Ease = (t: number) => number;

const out = (f: Ease): Ease => (t) => 1 - f(1 - t);
const both = (f: Ease): Ease => (t) => (t < 0.5 ? f(t * 2) / 2 : 1 - f((1 - t) * 2) / 2);
const quad: Ease = (t) => t * t, cubic: Ease = (t) => t * t * t, back: Ease = (t) => t * t * (2.70158 * t - 1.70158);

export const ease = {
  linear: ((t) => t) as Ease,
  in: quad, out: out(quad), inOut: both(quad),
  cubicIn: cubic, cubicOut: out(cubic), cubicInOut: both(cubic),
  /** Pulls back before it goes: anticipation. */
  anticipate: back,
  /** Goes past and returns: settle. */
  settle: out(back),
  /** Moves in n jumps, like poses held on paper. */
  steps: (n: number): Ease => (t) => (t >= 1 ? 1 : Math.floor(t * n + 1e-9) / n),
} as const;
