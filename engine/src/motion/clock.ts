export const STEP = 1 / 60;
export const MAX_STEPS = 6;

/** Turns displayed time into whole 1/60 s steps. A long stall is dropped, not replayed. */
export function fixedClock(maxSteps = MAX_STEPS): { steps(milliseconds: number): number; reset(): void } {
  let owed = 0;
  return {
    steps(ms) {
      if (!(ms > 0)) return 0;
      owed += (ms / 1000) * 60;
      const due = Math.floor(owed + 1e-6);
      if (due > maxSteps) { owed = 0; return maxSteps; }
      owed = Math.max(0, owed - due);
      return due;
    },
    reset() { owed = 0; },
  };
}
