// node adjust.mjs   makes the book larger and gives it warm tape and paper backs, in the copied engine/flipbook.js
import { readFileSync, writeFileSync } from "node:fs";
const file = new URL("./engine/flipbook.js", import.meta.url), changes = [
  [
    "  let k = Math.min(w * 0.84 / width, h * 0.86 / height), W = width * k, H2 = height * k;",
    "  let k = Math.min(w * 0.92 / width, h * 0.93 / height), W = width * k, H2 = height * k;"
  ],
  [
    "  under ? ctx.drawImage(under, at2.x, at2.y, at2.w, at2.h) : (ctx.fillStyle = \"#fff6e6\", ctx.fillRect(at2.x, at2.y, at2.w, at2.h)), t > 0 && t < 1 && turn(ctx, top, at2, t);\n  let strip = at2.w * 0.035;\n  ctx.fillStyle = \"#0d4b8c\", ctx.fillRect(at2.x - strip * 0.55, at2.y - 1, strip, at2.h + left + 2), ctx.fillStyle = \"rgba(255,255,255,.16)\", ctx.fillRect(at2.x - strip * 0.35, at2.y - 1, strip * 0.18, at2.h + left + 2), ctx.restore();",
    "  under ? ctx.drawImage(under, at2.x, at2.y, at2.w, at2.h) : (ctx.fillStyle = \"#fff6e6\", ctx.fillRect(at2.x, at2.y, at2.w, at2.h));\n  let strip = at2.w * 0.035, across = t > 0.5, tape = () => {\n    ctx.fillStyle = \"#7a3b2e\", ctx.fillRect(at2.x - strip * 0.55, at2.y - 1, strip, at2.h + left + 2), ctx.fillStyle = \"rgba(255,255,255,.16)\", ctx.fillRect(at2.x - strip * 0.35, at2.y - 1, strip * 0.18, at2.h + left + 2);\n  };\n  across && tape(), t > 0 && t < 1 && turn(ctx, top, at2, t), across || tape(), ctx.restore();"
  ],
  [
    "    back || !picture ? (ctx.fillStyle = \"#fff3df\", ctx.fillRect(l, mid - h, w, h * 2)) : ctx.drawImage(picture, s / STRIPS * picture.width, 0, picture.width / STRIPS, picture.height, l, mid - h, w, h * 2);",
    "    back || !picture ? (ctx.fillStyle = \"#b49a7f\", ctx.fillRect(l, mid - h, w, h * 2)) : ctx.drawImage(picture, s / STRIPS * picture.width, 0, picture.width / STRIPS, picture.height, l, mid - h, w, h * 2);"
  ]
];
let text = readFileSync(file, "utf8");
for (const [from, to] of changes) { if (!text.includes(from)) throw new Error("engine/flipbook.js has changed, so this part was not found: " + from.trim().slice(0, 60)); text = text.replace(from, () => to); }
writeFileSync(file, text);
