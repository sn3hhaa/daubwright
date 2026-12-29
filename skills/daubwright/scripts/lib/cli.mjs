import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

export const isMain = (url) => Boolean(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(url));

export async function run(help, options, main) {
  let parsed;
  try { parsed = parseArgs({ options: { ...options, help: { type: "boolean", short: "h" } }, allowPositionals: true }); }
  catch (e) { console.error(e.message + "\n\n" + help); process.exitCode = 2; return; }
  if (parsed.values.help) { console.log(help); return; }
  try { await main(parsed.values, parsed.positionals); }
  catch (e) { console.error("error: " + e.message); process.exitCode = e.usage ? 2 : 1; }
}
export function usage(message) { const e = new Error(message); e.usage = true; return e; }
export function number(value, name, { min = -Infinity, max = Infinity } = {}) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < min || n > max) throw usage("--" + name + " must be a number" + (min > -Infinity ? " from " + min : "") + (max < Infinity ? " to " + max : "") + ", got " + value);
  return n;
}
