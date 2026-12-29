import type { ErrorCode } from "./types.ts";

export class DaubwrightError extends Error {
  readonly code: ErrorCode;
  constructor(code: ErrorCode, message: string) { super(message); this.name = "DaubwrightError"; this.code = code; }
}
export const bad = (message: string): never => { throw new DaubwrightError("bad-argument", message); };
