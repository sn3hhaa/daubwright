#!/usr/bin/env node
// Fills the showcase blocks of README.md from docs/showcase/pieces.json: node tools/showcase.mjs [--check]
// docs/showcase/README.md explains the fields. With no pieces, the blocks stay empty.
import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), readme = path.join(root, "README.md");
const KINDS = ["banner", "still", "loop", "comic", "world", "film", "flipbook", "game"];
const FIELDS = ["kind", "title", "request", "alt", "media", "source", "painter", "link", "action"], LIMIT = 8 * 1024 * 1024;
const escape = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/\|/g, "&#124;");

function problems(pieces) {
  if (!Array.isArray(pieces)) return ["pieces.json must hold a list"];
  const found = [];
  pieces.forEach((p, i) => {
    const say = (text) => found.push("piece " + (i + 1) + (p.title ? " (" + p.title + ")" : "") + ": " + text), inside = (f) => !path.relative(root, path.resolve(root, f)).startsWith("..");
    for (const k of Object.keys(p)) if (!FIELDS.includes(k)) say("unknown field " + k);
    if (!KINDS.includes(p.kind)) say("kind must be one of " + KINDS.join(", "));
    if (p.request !== undefined && (typeof p.request !== "string" || !p.request.trim() || /[\r\n]/.test(p.request))) say("request must be the words given to the agent, on one line; leave the field out if there were none");
    for (const k of ["title", "alt", "media", "painter"]) if (typeof p[k] !== "string" || !p[k].trim() || /[\r\n]/.test(p[k])) say(k + " is needed, on one line");
    if (typeof p.media === "string") {
      const file = path.resolve(root, p.media);
      if (!/^(docs\/media|gallery)\/[\w./-]+\.(webp|png|jpg|gif)$/.test(p.media) || !inside(p.media)) say("media must be a .webp, .png, .jpg or .gif in docs/media/ or gallery/; link videos with \"link\"");
      else if (!existsSync(file)) say("missing file " + p.media);
      else if (statSync(file).size > LIMIT) say(p.media + " is over 8 MB; make it smaller or link to it");
    }
    if (p.source !== undefined && (typeof p.source !== "string" || !inside(p.source) || !existsSync(path.resolve(root, p.source)))) say("source must be a folder in this repository that holds the program");
    if (typeof p.painter === "string") {
      if (!/^engine \d+\.\d+\.\d+$/.test(p.painter)) say("painter must be \"engine x.y.z\"");
    }
    if (p.link !== undefined && !/^https:\/\/[^\s"<>]+$/.test(p.link)) say("link must start with https://");
    if (Boolean(p.link) !== Boolean(p.action)) say("link and action go together, for example \"Watch the film\"");
  });
  if (pieces.filter((p) => p.kind === "banner").length > 1) found.push("only one banner is allowed");
  return found;
}

function blocks(pieces) {
  const banner = pieces.find((p) => p.kind === "banner"), shown = pieces.filter((p) => p !== banner), columns = shown.length % 3 ? 2 : 3;
  const picture = (p, width) => {
    const image = "<img src=\"" + p.media + "\" alt=\"" + escape(p.alt) + "\" width=\"" + width + "\">";
    return p.link ? "<a href=\"" + escape(p.link) + "\">" + image + "</a>" : image;
  };
  const cell = (p) => "<td align=\"center\">" + picture(p, columns === 3 ? 290 : 430) + "<br><sub>" + escape(p.title) + "</sub>" + (p.link ? "<br><a href=\"" + escape(p.link) + "\"><b>" + escape(p.action) + "</b></a>" : "") + "</td>";
  const rows = [];
  for (let i = 0; i < shown.length; i += columns) rows.push("<tr>\n" + shown.slice(i, i + columns).map(cell).join("\n") + "\n</tr>");
  return {
    banner: banner ? "<p align=\"center\">\n  " + picture(banner, "100%") + "\n</p>" : "",
    pieces: rows.length ? "<table align=\"center\">\n" + rows.join("\n") + "\n</table>" : "",
  };
}

let pieces;
try { pieces = JSON.parse(readFileSync(path.join(root, "docs/showcase/pieces.json"), "utf8")); }
catch (e) { console.error("docs/showcase/pieces.json: " + e.message); process.exit(1); }
const found = problems(pieces);
if (found.length) { console.error(found.join("\n")); process.exit(1); }
const before = readFileSync(readme, "utf8");
let text = before;
for (const [name, body] of Object.entries(blocks(pieces))) {
  const start = "<!-- showcase:" + name + " -->", end = "<!-- /showcase:" + name + " -->", a = text.indexOf(start), b = text.indexOf(end);
  if (a < 0 || b < a) { console.error("README.md needs " + start + " and " + end); process.exit(1); }
  text = text.slice(0, a + start.length) + "\n" + (body ? body + "\n" : "") + text.slice(b);
}
if (process.argv.includes("--check")) {
  if (text !== before) { console.error("README.md is out of date: run node tools/showcase.mjs"); process.exit(1); }
  console.log("README.md matches " + pieces.length + " piece(s)");
} else { writeFileSync(readme, text); console.log("README.md shows " + pieces.length + " piece(s)"); }
