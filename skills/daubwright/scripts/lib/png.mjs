// 8-bit PNG read and write with Node's zlib. Enough for the frames capture.mjs writes and ordinary reference PNGs.
import { deflateSync, inflateSync } from "node:zlib";

const SIG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

/** Returns { width, height, rgb } with alpha laid over white. */
export function readPng(buf) {
  if (!buf.subarray(0, 8).equals(SIG)) throw new Error("not a PNG file (convert JPEG or WebP first, for example: ffmpeg -i in.jpg out.png)");
  let pos = 8, width, height, depth, type, lace, palette, alphaTable;
  const data = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos), name = buf.toString("latin1", pos + 4, pos + 8), body = buf.subarray(pos + 8, pos + 8 + len);
    if (name === "IHDR") { width = body.readUInt32BE(0); height = body.readUInt32BE(4); depth = body[8]; type = body[9]; lace = body[12]; }
    else if (name === "PLTE") palette = body; else if (name === "tRNS") alphaTable = body; else if (name === "IDAT") data.push(body); else if (name === "IEND") break;
    pos += len + 12;
  }
  if (depth !== 8 || lace) throw new Error("only 8-bit non-interlaced PNG is supported");
  const ch = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[type], raw = inflateSync(Buffer.concat(data)), stride = width * ch, px = Buffer.alloc(stride * height), rgb = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y++) {
    const f = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const v = raw[y * (stride + 1) + 1 + x], a = x >= ch ? px[y * stride + x - ch] : 0, b = y ? px[(y - 1) * stride + x] : 0, c = y && x >= ch ? px[(y - 1) * stride + x - ch] : 0;
      let p = 0;
      if (f === 1) p = a; else if (f === 2) p = b; else if (f === 3) p = (a + b) >> 1;
      else if (f === 4) { const q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c); p = pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      px[y * stride + x] = v + p;
    }
  }
  for (let i = 0; i < width * height; i++) {
    const o = i * ch;
    let r, g, b, a = 255;
    if (type === 3) { const k = px[o]; [r, g, b] = palette.subarray(k * 3, k * 3 + 3); a = alphaTable?.[k] ?? 255; }
    else if (ch < 3) { r = g = b = px[o]; if (ch === 2) a = px[o + 1]; }
    else { r = px[o]; g = px[o + 1]; b = px[o + 2]; if (ch === 4) a = px[o + 3]; }
    rgb[i * 3] = 255 + ((r - 255) * a) / 255; rgb[i * 3 + 1] = 255 + ((g - 255) * a) / 255; rgb[i * 3 + 2] = 255 + ((b - 255) * a) / 255;
  }
  return { width, height, rgb };
}

export function writePng({ width, height, rgb }) {
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y++) rgb.copy(raw, y * (width * 3 + 1) + 1, y * width * 3, (y + 1) * width * 3);
  const chunk = (name, body) => { const out = Buffer.alloc(body.length + 12); out.writeUInt32BE(body.length, 0); out.write(name, 4, "latin1"); body.copy(out, 8); out.writeUInt32BE(crc(out.subarray(4, body.length + 8)), body.length + 8); return out; };
  const head = Buffer.alloc(13); head.writeUInt32BE(width, 0); head.writeUInt32BE(height, 4); head[8] = 8; head[9] = 2;
  return Buffer.concat([SIG, chunk("IHDR", head), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}

/** Area-averaged resize. */
export function resize({ width, height, rgb }, w) {
  const h = Math.max(1, Math.round((height * w) / width)), out = Buffer.alloc(w * h * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const x0 = Math.floor((x * width) / w), x1 = Math.max(x0 + 1, Math.floor(((x + 1) * width) / w)), y0 = Math.floor((y * height) / h), y1 = Math.max(y0 + 1, Math.floor(((y + 1) * height) / h)), sum = [0, 0, 0];
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) for (let c = 0; c < 3; c++) sum[c] += rgb[(j * width + i) * 3 + c];
    for (let c = 0; c < 3; c++) out[(y * w + x) * 3 + c] = sum[c] / ((x1 - x0) * (y1 - y0));
  }
  return { width: w, height: h, rgb: out };
}
