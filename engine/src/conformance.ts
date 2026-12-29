// Fails the type check when the engine and its written contract part ways. Never bundled.
import type * as Contract from "../../skills/daubwright/assets/engine/engine-api.d.ts";
import type * as Engine from "./index.ts";

type Fits<A extends B, B> = A;
export type Conforms = Fits<Omit<typeof Engine, "DaubwrightError">, Omit<typeof Contract, "DaubwrightError">>;
export type Fails = Fits<Engine.DaubwrightError, Contract.DaubwrightError>;
