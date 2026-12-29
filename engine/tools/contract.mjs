// Writes the signatures of every export the hand-written contract does not declare into engine-api.d.ts, from the source.
//   node engine/tools/contract.mjs          rewrite the generated part
//   node engine/tools/contract.mjs --check  fail if it is out of date
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, "../.."), contract = path.join(root, "skills/daubwright/assets/engine/engine-api.d.ts");
const MARK = "// Generated from engine/src by `npm run build`. Do not edit below this line.\n";
// Clearer than the file name a clash would add.
const CALLED = { "read#FrameSource": "VideoSource" };
const START = /^(?:export )?(?:declare )?(?:abstract )?(function|const|class|interface|type|enum) (\w+)/;

/** Top-level statements of a declaration file, each with its comment. */
function statements(text) {
  const all = [];
  let note = [], open = null, inNote = false;
  for (const line of text.split("\n")) {
    if (open) { open.lines.push(line); if (/^(\}|\S.*;|[)\]>}].*;)$/.test(line)) open = null; continue; }
    if (inNote || line.startsWith("/**")) { note.push(line); inNote = !line.includes("*/"); continue; }
    const m = START.exec(line);
    if (!m) { if (line.trim()) note = []; continue; }
    const one = { name: m[2], note, lines: [line] };
    all.push(one); note = [];
    if (!/(;|\})$/.test(line)) open = one;
  }
  return all.map(({ name, note: n, lines }) => ({ name, text: [...n, ...lines].join("\n").replace(/^export declare /m, "export ").replace(/^declare /m, "") }));
}

function build() {
  const out = mkdtempSync(path.join(tmpdir(), "daubwright-dts-"));
  try {
    execFileSync(process.execPath, [path.join(root, "node_modules/typescript/lib/tsc.js"), "-p", path.join(root, "engine"), "--noEmit", "false", "--noCheck", "--declaration", "--emitDeclarationOnly", "--outDir", out], { stdio: ["ignore", "inherit", "inherit"] });
    const files = new Map();
    const load = (file) => {
      if (files.has(file)) return files.get(file);
      const text = readFileSync(file.replace(/\.ts$/, ".d.ts"), "utf8"), from = new Map();
      for (const [, kind, names, to] of text.matchAll(/^(import|export)(?: type)? \{([^}]*)\} from "(\.[^"]+)"/gm)) for (const part of names.split(",")) {
        const [given, local = given] = part.trim().replace(/^type /, "").split(" as ");
        if (given) from.set(local, { name: given, file: path.resolve(path.dirname(file), to), kind });
      }
      const stars = [...text.matchAll(/^export \* from "(\.[^"]+)"/gm)].map((m) => path.resolve(path.dirname(file), m[1]));
      const made = { list: statements(text), from, stars };
      files.set(file, made);
      return made;
    };
    const find = (name, file) => {
      if (!file.startsWith(out)) return null;
      const f = load(file), own = f.list.filter((s) => s.name === name);
      if (own.length) return { file, name, text: own.map((s) => s.text).join("\n") };
      const via = f.from.get(name);
      return via ? find(via.name, via.file) : null;
    };
    const index = path.join(out, "src/index.ts"), wanted = [];
    const exportsOf = (file) => { const f = load(file); for (const s of f.list) if (/^(\/\*\*[^]*?\*\/\n)?export /.test(s.text)) wanted.push([s.name, file]); for (const [name, v] of f.from) if (v.kind === "export") wanted.push([name, file]); f.stars.forEach(exportsOf); };
    exportsOf(index);

    const hand = readFileSync(contract, "utf8").split(MARK)[0].trimEnd() + "\n", declared = new Set(statements(hand).map((s) => s.name));
    const named = new Map(), chosen = new Map(), queue = [];
    const take = (found, open) => {
      const key = found.file + "#" + found.name;
      if (chosen.has(key)) return chosen.get(key).as;
      const stem = path.basename(found.file, ".ts"), as = CALLED[stem + "#" + found.name] ?? (named.has(found.name) || (!open && declared.has(found.name)) ? stem[0].toUpperCase() + stem.slice(1) + found.name : found.name);
      if (named.has(as)) throw new Error("contract: two things are called " + as);
      const item = { ...found, as, open };
      named.set(as, key); chosen.set(key, item); queue.push(item);
      return as;
    };
    for (const [name, file] of wanted) if (!declared.has(name)) { const found = find(name, file); if (!found) throw new Error("contract: no declaration for " + name); take(found, true); }
    const done = [];
    for (let item = queue.shift(); item; item = queue.shift()) {
      const f = load(item.file), swap = new Map([[item.name, item.as]]);
      const code = item.text.replace(/\/\*\*[^]*?\*\//g, "");
      for (const word of new Set(code.match(/\b[A-Za-z_]\w*\b/g))) {
        if (word === item.name || !(f.from.has(word) || f.list.some((s) => s.name === word)) || !/^[A-Z]/.test(word)) continue;
        const found = find(word, item.file);
        if (!found) { if (!declared.has(word)) throw new Error("contract: " + item.name + " uses " + word + ", which is declared nowhere"); continue; }
        const same = declared.has(found.name) && found.file.endsWith("src/types.ts");
        if (!same) swap.set(word, take(found, false));
      }
      const parts = item.text.split(/(\/\*\*[^]*?\*\/)/);
      const text = parts.map((p) => p.startsWith("/**") ? p : p.replace(/(?<![.\w"])([A-Za-z_]\w*)\b(?!"|\??:)/g, (w) => swap.get(w) ?? w)).join("");
      done.push({ file: path.relative(path.join(out, "src"), item.file), text });
    }
    const order = [...new Set(done.map((d) => d.file))].sort((a, b) => Number(a.startsWith("motion")) - Number(b.startsWith("motion")) || a.localeCompare(b));
    const body = order.map((file) => "\n// " + file.replace(/\.ts$/, "").replace(/^(motion|library)\//, "") + "\n" + done.filter((d) => d.file === file).map((d) => d.text.replace(/^ {4,}/gm, (s) => " ".repeat(s.length / 2))).join("\n")).join("\n");
    return hand + "\n" + MARK + body + "\n";
  } finally { rmSync(out, { recursive: true, force: true }); }
}

const next = build();
if (process.argv.includes("--check")) { if (next !== readFileSync(contract, "utf8")) { console.error("engine-api.d.ts is out of date: run npm run build"); process.exit(1); } }
else writeFileSync(contract, next);
