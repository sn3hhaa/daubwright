// Colour that travels through finished paint. The engine paints every sheet and bends them; this only says how far the
// new colour has got, and which painted sheet shows where. It works in the animal's resting shape, so strokes stay on him.
import { warp } from "./engine/index.js";
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const read = (layer) => { const c = layer.toCanvas(); return c.getContext("2d").getImageData(0, 0, c.width, c.height).data; };

/** How far paint has to travel through him from his nose to reach each pixel, and which way it is going there. */
export function travel(alpha, w, h, k, nose, { solid = 90 } = {}) {
  const C = 3, gw = Math.ceil(w / C), gh = Math.ceil(h / C), inside = new Uint8Array(gw * gh), d = new Float32Array(gw * gh).fill(1e9);
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) inside[y * gw + x] = alpha[(Math.min(h - 1, y * C + 1) * w + Math.min(w - 1, x * C + 1)) * 4 + 3] > solid ? 1 : 0;
  const near = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4142], [-1, 1, 1.4142], [1, -1, 1.4142], [-1, -1, 1.4142], [2, 1, 2.236], [1, 2, 2.236], [-2, 1, 2.236], [-1, 2, 2.236], [2, -1, 2.236], [1, -2, 2.236], [-2, -1, 2.236], [-1, -2, 2.236]];
  const start = Math.round(nose[1] * k / C) * gw + Math.round(nose[0] * k / C), buckets = [[start]]; d[start] = 0;
  for (let b = 0; b < buckets.length; b++) for (const i of buckets[b] ?? []) { if (Math.floor(d[i]) !== b) continue; const x = i % gw, y = (i / gw) | 0; for (const [dx, dy, l] of near) { const X = x + dx, Y = y + dy, j = Y * gw + X; if (X < 0 || Y < 0 || X >= gw || Y >= gh || !inside[j]) continue; const n = d[i] + l; if (n < d[j] - 1e-4) { d[j] = n; const q = Math.floor(n); (buckets[q] ??= []).push(j); } } }
  let a = d; const grow = (from, times) => { let a = from; for (let t = 0; t < times; t++) { const o = a.slice(); for (let y = 1; y < gh - 1; y++) for (let x = 1; x < gw - 1; x++) { const i = y * gw + x; if (a[i] < 1e8) continue; let s = 0, n = 0; for (const j of [i - 1, i + 1, i - gw, i + gw]) if (a[j] < 1e8) { s += a[j]; n++; } if (n) o[i] = s / n; } a = o; } return a; };
  a = grow(d, 6);
  for (let t = 0; t < 14; t++) { const o = a.slice(); for (let y = 1; y < gh - 1; y++) for (let x = 1; x < gw - 1; x++) { const i = y * gw + x; if (a[i] > 1e8) continue; let s = a[i] * 2, n = 2; for (const j of [i - 1, i + 1, i - gw, i + gw]) if (Math.abs(a[j] - a[i]) < 14) { s += a[j]; n++; } o[i] = s / n; } a = o; }
  const far = new Float32Array(w * h); let most = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = clamp((x - 1) / C, 0, gw - 1.01), v = clamp((y - 1) / C, 0, gh - 1.01), i = u | 0, j = v | 0, p = u - i, q = v - j, m = j * gw + i, A = a[m], B = a[m + 1], D = a[m + gw], E = a[m + gw + 1], base = Math.min(A, B, D, E), o = y * w + x; if (base > 1e8) { far[o] = 1e6; continue; }
    const f = (t) => (t > base + 12 ? base : t), z = (f(A) * (1 - p) + f(B) * p) * (1 - q) + (f(D) * (1 - p) + f(E) * p) * q; far[o] = z * C / k; if (far[o] > most) most = far[o]; }
  const at = (x, y) => { const i = clamp(Math.round(x * k / C), 3, gw - 4), j = clamp(Math.round(y * k / C), 3, gh - 4), m = a[j * gw + i], g = (p, q) => (Math.abs(p - m) < 20 ? p : m) - (Math.abs(q - m) < 20 ? q : m); return m > 1e8 ? 0 : Math.atan2(g(a[(j + 3) * gw + i], a[(j - 3) * gw + i]), g(a[j * gw + i + 3], a[j * gw + i - 3])); };
  return { far, most, way: at };
}
/** Lightness of a painted sheet, 0 to 1: where its strokes are dark, the colour comes late. */
export const lightness = (px, w, r) => { const o = new Float32Array(px.length / 4); for (let i = 0; i < o.length; i++) o[i] = (px[i * 4] + px[i * 4 + 1] + px[i * 4 + 2]) / 765;
  const pass = (a, by) => { const b = new Float32Array(a.length); for (let i = 0; i < a.length; i++) { let v = 0; for (let j = -r; j <= r; j++) v += a[clamp(i + j * by, 0, a.length - 1)]; b[i] = v / (2 * r + 1); } return b; };
  return pass(pass(pass(pass(o, 1), w), 1), w);   // wet edges are round
};

/** Lay the painted sheets one over the other: old skin, thin stain running ahead, dark lip, wet paint, new skin. */
export function soak(out, { from, to, wet, lip, stain, front, far, late, box, w }) {
  if (front < -1e4) { out.set(to); return out; }
  for (let y = box[1]; y < box[3]; y++) for (let x = box[0], o = y * w + x, i = o * 4; x < box[2]; x++, o++, i += 4) {
    if (far[o] > 1e5) { out[i + 3] = 0; continue; }
    const d = front - far[o] + late[o];
    if (d < -170) { out[i] = from[i]; out[i + 1] = from[i + 1]; out[i + 2] = from[i + 2]; out[i + 3] = from[i + 3]; continue; }
    if (d > 420) { out[i] = to[i]; out[i + 1] = to[i + 1]; out[i + 2] = to[i + 2]; out[i + 3] = to[i + 3]; continue; }
    const a = from[i + 3], b = to[i + 3], cover = step(-5, 6, d), dry = step(110, 400, d), rim = 1 - step(12, 44, d), ahead = stain[i + 3] / 255 * step(-165, -20, d) * 0.9;
    for (let q = 0; q < 3; q++) { let v = from[i + q], n = to[i + q] + (wet[i + q] - to[i + q]) * wet[i + 3] / 255; v += (stain[i + q] - v) * ahead; n += (lip[i + q] - n) * rim * lip[i + 3] / 255; n += (to[i + q] - n) * dry; out[i + q] = v + (n - v) * cover; }
    out[i + 3] = a + (b - a) * cover;
  }
  return out;
}

/** Turn an eye in its socket: the engine bends the painted turret as if it were a ball. */
export function turn(px, { w, h, x, y, r, yaw, pitch, lid, mask }) {
  const n = Math.ceil(r * 2) + 4, X0 = Math.round(x - n / 2), Y0 = Math.round(y - n / 2), cut = new Uint8ClampedArray(n * n * 4), out = new Uint8ClampedArray(n * n * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const s = ((j + Y0) * w + i + X0) * 4, t = (j * n + i) * 4, m = lid[s + 3] / 255; for (let q = 0; q < 3; q++) cut[t + q] = px[s + q] + (lid[s + q] - px[s + q]) * m; cut[t + 3] = Math.max(px[s + 3], lid[s + 3]); }
  warp({ width: n, height: n, data: cut }, { width: n, height: n, data: out }, ([u, v]) => { const a = (u + X0 - x) / r, b = (v + Y0 - y) / r, q = Math.hypot(a, b); if (q >= 0.995) return [u, v]; const hold = 1 - step(0.62, 1, q), z = Math.sqrt(1 - q * q), A = yaw * hold, B = pitch * hold, X = a * Math.cos(A) + z * Math.sin(A), Z = z * Math.cos(A) - a * Math.sin(A); return [X * r + x - X0, (b * Math.cos(B) + Z * Math.sin(B)) * r + y - Y0]; }, { cell: 3 });
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const s = ((j + Y0) * w + i + X0) * 4, t = (j * n + i) * 4, m = out[t + 3] / 255 * (mask ? 1 - mask[s + 3] / 255 : 1) * (Math.hypot(i + X0 - x, j + Y0 - y) < r ? 1 : 0); for (let q = 0; q < 3; q++) px[s + q] += (out[t + q] - px[s + q]) * m; }
}
