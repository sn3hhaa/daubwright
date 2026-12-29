import { DaubwrightError } from "../errors.ts";
import type { ErrorCode } from "../types.ts";

export function fail(code: ErrorCode, message: string): never { throw new DaubwrightError(code, message); }
