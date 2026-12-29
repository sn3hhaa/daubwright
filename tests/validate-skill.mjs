// Checks skills/daubwright against the Agent Skills specification and its own links. Prints problems, exits 1 if any.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export function validate(dir) {
  const problems = [], text = readFileSync(path.join(dir, "SKILL.md"), "utf8"), m = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) return ["SKILL.md has no frontmatter"];
  const fields = {};
  for (const line of m[1].split("\n")) { const f = line.match(/^([a-z-]+):\s*(.*)$/); if (f) fields[f[1]] = f[2].replace(/^"(.*)"$/, "$1"); else if (!/^\s+\S/.test(line)) problems.push("frontmatter line not understood: " + line); }
  const allowed = ["name", "description", "license", "compatibility", "metadata", "allowed-tools"];
  for (const k of Object.keys(fields)) if (!allowed.includes(k)) problems.push("field not in the specification: " + k);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(fields.name ?? "") || fields.name.length > 64) problems.push("bad name");
  if (fields.name !== path.basename(path.resolve(dir))) problems.push("name differs from folder");
  if (!fields.description || fields.description.length > 1024) problems.push("description must be 1 to 1024 characters");
  if (/: /.test(fields.description ?? "")) problems.push("description holds \": \" and would break YAML unquoted");
  if ((fields.compatibility ?? "").length > 500) problems.push("compatibility over 500 characters");
  if (text.split("\n").length > 500) problems.push("SKILL.md over 500 lines");
  const walk = (d) => readdirSync(d).flatMap((n) => { const p = path.join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
  for (const file of walk(dir)) {
    const body = /\.(md|m?js|ts|html|json)$/.test(file) ? readFileSync(file, "utf8") : "", rel = path.relative(dir, file);
    if (/\/home\/|\/Users\/|\.capy|capy\.ai/i.test(body)) problems.push(rel + " mentions a machine path or Capy");
    if (/\bTODO\b|\bFIXME\b/.test(body)) problems.push(rel + " has an unfinished note");
    if (file.endsWith(".md")) for (const [, link] of body.matchAll(/\]\(([^)#\s]+)[^)]*\)/g)) if (!/^https?:/.test(link)) { const to = path.resolve(path.dirname(file), link); if (!existsSync(to)) problems.push(rel + " links to missing " + link); if (path.relative(dir, to).startsWith("..")) problems.push(rel + " links outside the skill: " + link); }
  }
  for (const n of readdirSync(path.join(dir, "references"))) if (!text.includes("references/" + n)) problems.push("SKILL.md does not mention references/" + n);
  return problems;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = path.resolve(process.argv[2] ?? path.join(path.dirname(fileURLToPath(import.meta.url)), "../skills/daubwright")), problems = validate(dir);
  console.log(problems.length ? problems.join("\n") : "valid: " + dir);
  process.exitCode = problems.length ? 1 : 0;
}
