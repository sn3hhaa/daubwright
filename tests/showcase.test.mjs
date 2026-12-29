import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), tmp = mkdtempSync(path.join(tmpdir(), "daubwright showcase "));
after(() => rmSync(tmp, { recursive: true, force: true }));
for (const f of ["README.md", "tools/showcase.mjs", "docs/showcase/pieces.json"]) cpSync(path.join(root, f), path.join(tmp, f));
mkdirSync(path.join(tmp, "docs/media")); mkdirSync(path.join(tmp, "gallery/tram"), { recursive: true });
writeFileSync(path.join(tmp, "docs/media/tram.gif"), "GIF89a");
const piece = { kind: "film", title: "Tram <1>", request: "The last tram | in rain", alt: "A tram", media: "docs/media/tram.gif", source: "gallery/tram", painter: "engine 0.2.0", link: "https://example.com/t.mp4", action: "Watch" };
const run = (pieces, ...args) => { writeFileSync(path.join(tmp, "docs/showcase/pieces.json"), JSON.stringify(pieces)); return spawnSync(process.execPath, [path.join(tmp, "tools/showcase.mjs"), ...args], { encoding: "utf8" }); };
const readme = () => readFileSync(path.join(tmp, "README.md"), "utf8");

test("the committed README matches the showcase list", () => {
  const r = spawnSync(process.execPath, [path.join(root, "tools/showcase.mjs"), "--check"], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
});

test("pieces fill the README, an empty list clears it again", () => {
  assert.equal(run([]).status, 0);
  const empty = readme(); assert.ok(!empty.includes("## Made with Daubwright"));
  assert.equal(run([piece, { ...piece, kind: "banner" }]).status, 0);
  assert.match(readme(), /## Made with Daubwright/); assert.match(readme(), /Tram &lt;1&gt;/); assert.match(readme(), /Painted with engine 0\.2\.0/); assert.match(readme(), /tram &#124; in rain/);
  assert.equal(run([], "--check").status, 1);
  assert.equal(run([]).status, 0); assert.equal(readme(), empty);
});

test("untrue or heavy pieces are refused", () => {
  const refuses = (change, message) => { const r = run([{ ...piece, ...change }]); assert.equal(r.status, 1); assert.match(r.stderr, message); };
  refuses({ painter: "an image generator" }, /painter must be/);
  refuses({ media: "docs/media/tram.mp4" }, /link videos/);
  refuses({ media: "docs/media/none.gif" }, /missing file/);
  refuses({ source: "gallery/none" }, /source must be/);
  refuses({ link: "javascript:alert(1)" }, /https/);
  writeFileSync(path.join(tmp, "docs/media/big.gif"), Buffer.alloc(9 * 1024 * 1024)); refuses({ media: "docs/media/big.gif" }, /over 8 MB/);
});
