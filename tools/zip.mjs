#!/usr/bin/env node
// Builds daubwright.zip: the skill folder alone, with daubwright/ at the top. Leaves out hand-tracking.js, which each person fetches. The same files always give the same bytes.
//   node tools/zip.mjs [out.zip]      default: out/daubwright.zip
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { crc32, deflateRawSync } from "node:zlib";
import { validate } from "../tests/validate-skill.mjs";

const SKILL = path.join(path.dirname(path.dirname(fileURLToPath(import.meta.url))), "skills/daubwright"), out = path.resolve(process.argv[2] ?? "out/daubwright.zip"), LIMIT = 30e6;
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1)).flatMap((d) => ([".DS_Store", "hand-tracking.js"].includes(d.name) ? [] : d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]));
const files = walk(SKILL).map((f) => ({ name: "daubwright/" + path.relative(SKILL, f).split(path.sep).join("/"), data: readFileSync(f) })), size = files.reduce((n, f) => n + f.data.length, 0);

const head = readFileSync(path.join(SKILL, "SKILL.md"), "utf8").split(/^---$/m)[1] ?? "", field = (k) => head.match(new RegExp("^" + k + ": *(.*)$", "m"))?.[1] ?? "";
const wrong = [...validate(SKILL)];
if (field("name") !== "daubwright") wrong.push("the name in SKILL.md is not the folder's: " + field("name"));
if (!field("description") || field("description").length > 1024) wrong.push("the description has " + field("description").length + " characters; 1 to 1024 are allowed");
if (/[<>]/.test(field("description"))) wrong.push("the description holds < or >, which some uploads refuse");
if (size > LIMIT) wrong.push("unpacked it is " + (size / 1e6).toFixed(1) + " MB; the limit is 30 MB");
if (files.filter((f) => /(^|\/)skill\.md$/i.test(f.name)).length !== 1) wrong.push("there must be exactly one SKILL.md");
if (wrong.length) { console.error(wrong.join("\n")); process.exit(1); }

const parts = [], index = []; let at = 0;
for (const { name, data } of files) {
  const packed = deflateRawSync(data, { level: 9 }), title = Buffer.from(name), common = Buffer.alloc(26);
  common.writeUInt16LE(20, 0); common.writeUInt16LE(0x800, 2); common.writeUInt16LE(8, 4); common.writeUInt16LE(0, 6); common.writeUInt16LE(0x21, 8);   // 1 January 1980
  common.writeUInt32LE(crc32(data), 10); common.writeUInt32LE(packed.length, 14); common.writeUInt32LE(data.length, 18); common.writeUInt16LE(title.length, 22);
  const local = Buffer.concat([Buffer.from("PK\x03\x04"), common, title, packed]), rest = Buffer.alloc(14);
  rest.writeUInt32LE((0o100644 << 16) >>> 0, 6); rest.writeUInt32LE(at, 10);
  index.push(Buffer.concat([Buffer.from("PK\x01\x02\x14\x03"), common, rest, title])); parts.push(local); at += local.length;
}
const list = Buffer.concat(index), end = Buffer.alloc(18); end.writeUInt16LE(files.length, 4); end.writeUInt16LE(files.length, 6); end.writeUInt32LE(list.length, 8); end.writeUInt32LE(at, 12);
mkdirSync(path.dirname(out), { recursive: true }); writeFileSync(out, Buffer.concat([...parts, list, Buffer.from("PK\x05\x06"), end]));
console.log("wrote " + out + ": " + files.length + " files, " + (size / 1e6).toFixed(1) + " MB unpacked, description " + field("description").length + " characters");
