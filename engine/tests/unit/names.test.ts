import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import * as engine from "../../src/index.ts";
import * as space from "../../src/space/index.ts";

const declared = (file: string) => [...readFileSync(new URL("../../../skills/daubwright/assets/engine/" + file, import.meta.url), "utf8").matchAll(/^export (?:declare )?(?:function|const|class) (\w+)/gm)].map((m) => m[1]!);

test("every declared name is exported, and one name never means two things", () => {
  const flat = declared("engine-api.d.ts"), deep = declared("space-api.d.ts");
  assert.ok(flat.length > 20 && deep.length > 2);
  assert.deepEqual(flat.filter((n) => !(n in engine)), []);
  assert.deepEqual(Object.keys(engine).filter((n) => !flat.includes(n)), [], "exported without a signature: run npm run build");
  assert.deepEqual(Object.keys(space).filter((n) => !deep.includes(n)), []);
  assert.deepEqual(deep.filter((n) => !(n in space)), []);
  for (const name of Object.keys(space)) if (name in engine) assert.equal(space[name as keyof typeof space], engine[name as keyof typeof engine] as unknown, name);
});
