// Runs small networks on the CPU: a list of steps over one block of memory, channels last, with the slow steps in kernel.wasm.
import kernel from "./kernel.wasm";

type Dims = [b: number, h: number, w: number, c: number];
type Place = [at: number, dims: Dims];
/** kind, place, dims, inputs; with weights also kernel size, stride, padding, bend, place of the weights, place of the slopes. */
type Step = [number, number, Dims, Place[], number, number, [number, number], number, number, number];
interface Kernel { conv(...n: number[]): void; deep(...n: number[]): void }
export interface Net { readonly input: Float32Array; /** Views, good until the next run. */ run(): Float32Array[] }
const Do = { Conv: 0, Deep: 1, Copy: 2, Swap: 3, Add: 4, Mul: 5, Softmax: 6, Sum: 7, Smooth: 8, Near: 9, Spread: 10, Pool: 11, Pad: 12, Sigmoid: 13 } as const;

/** The networks in a file, each started on first use. */
export function openNets(file: Uint8Array): (() => Net)[] {
  const out: (() => Net)[] = [], view = new DataView(file.buffer, file.byteOffset);
  for (let p = 0; p < file.length; ) { const head = view.getUint32(p, true), body = view.getUint32(p + 4, true), a = p + 8; let net: Net | null = null; out.push(() => (net ??= start(JSON.parse(new TextDecoder().decode(file.subarray(a, a + head))) as Plan, file.slice(a + head, a + head + body).buffer))); p = a + head + body; }
  return out;
}
interface Plan { cells: number; input: Place; outputs: Place[]; steps: Step[] }
const count = ([b, h, w, c]: Dims) => b * h * w * c;

function start({ cells, input, outputs, steps }: Plan, file: ArrayBuffer): Net {
  const ROOM = 1 << 20; let top = ROOM + cells * 4 + 64, room = 0; const claim = (n: number) => { const at = top; top += Math.ceil(n / 4) * 16; return at; };
  const spots = steps.map(([kind, , [, , , co], ins, k]) => { if (kind !== Do.Conv && kind !== Do.Deep && kind !== Do.Spread) return [0, 0, 0] as const; const [, [, , w, ci]] = ins[0]!, wide = Math.ceil(co / 8) * 8; if (kind === Do.Conv) room = Math.max(room, k * k * ci * Math.max(w, 1)); return [claim(kind === Do.Deep ? k * k * wide : k * k * ci * wide), claim(wide), claim(wide)] as const; });
  const patch = claim(room), memory = new WebAssembly.Memory({ initial: Math.ceil((top + 64) / 65536) }), run = new WebAssembly.Instance(new WebAssembly.Module(kernel as BufferSource), { env: { memory } }).exports as unknown as Kernel, F = new Float32Array(memory.buffer), at = (cell: number) => ROOM + cell * 4;
  steps.forEach(([kind, , [, , , co], ins, k, , , act, from, slopes], i) => {
    if (!spots[i]![0]) return; const ci = ins[0]![1][3], each = k * k * (kind === Do.Deep ? 1 : ci), scale = new Float32Array(file, from, co), bias = new Float32Array(file, from + co * 4, co), q = new Int8Array(file, from + co * 8, co * each), [w, b, s] = spots[i]!.map((v) => v / 4) as [number, number, number], wide = Math.ceil(co / 4) * 4;
    F.set(bias, b); if (act === 2) F.set(new Float32Array(file, slopes, co), s);
    for (let o = 0; o < co; o++) for (let j = 0; j < each; j++) F[w + (kind === Do.Conv ? (o - (o % 8)) * each + j * 8 + (o % 8) : kind === Do.Deep ? j * wide + o : o * each + j)] = q[o * each + j]! * scale[o]!;
  });
  const step = ([kind, to, [B, H, W, C], ins, k, st, pad, act]: Step, i: number): void => {
    const [a, [b, h, w, c]] = ins[0]!, d = to + ROOM / 4, s = a + ROOM / 4, n = B * H * W * C, [weights, bias, slopes] = spots[i]!;
    if (kind === Do.Conv) run.conv(at(a), b * h, w, c, at(to), b * H, W, C, weights, bias, k, st, pad[0], pad[1], act, slopes, patch);
    else if (kind === Do.Deep) run.deep(at(a), b * h, w, c, at(to), b * H, W, weights, bias, k, st, pad[0], pad[1], act, slopes);
    else if (kind === Do.Copy) F.copyWithin(d, s, s + n);
    else if (kind === Do.Swap) { for (let q = 0, o = d; q < b; q++) for (let x = 0; x < w; x++) for (let y = 0; y < h; y++, o += c) { const f = s + ((q * h + y) * w + x) * c; F.copyWithin(o, f, f + c); } }
    else if (kind === Do.Add || kind === Do.Mul) {
      const [e, [, h2, w2, c2]] = ins[1]!, t = e + ROOM / 4;
      if (count(ins[1]![1]) === n && count(ins[0]![1]) === n) { if (kind === Do.Add) for (let j = 0; j < n; j++) F[d + j] = F[s + j]! + F[t + j]!; else for (let j = 0; j < n; j++) F[d + j] = F[s + j]! * F[t + j]!; }
      else for (let y = 0, o = d; y < H; y++) for (let x = 0; x < W; x++) { const p = s + ((h > 1 ? y : 0) * w + (w > 1 ? x : 0)) * c, r = t + ((h2 > 1 ? y : 0) * w2 + (w2 > 1 ? x : 0)) * c2; for (let z = 0; z < C; z++, o++) { const u = F[p + (c > 1 ? z : 0)]!, v = F[r + (c2 > 1 ? z : 0)]!; F[o] = kind === Do.Add ? u + v : u * v; } }
    } else if (kind === Do.Softmax) for (let o = 0; o < n; o += C) { let most = -Infinity, sum = 0; for (let z = 0; z < C; z++) most = Math.max(most, F[s + o + z]!); for (let z = 0; z < C; z++) sum += F[d + o + z] = Math.exp(F[s + o + z]! - most); for (let z = 0; z < C; z++) F[d + o + z]! /= sum; }
    else if (kind === Do.Sum) { F.fill(0, d, d + n); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let z = 0; z < c; z++) F[d + y * c + z]! += F[s + (y * w + x) * c + z]!; }
    else if (kind === Do.Smooth) {
      const along = (v: number, m: number, M: number) => { const p = Math.min(m - 1, Math.max(0, ((v + 0.5) * m) / M - 0.5)), f = Math.floor(p); return [f, Math.min(m - 1, f + 1), p - f] as const; }, xs = Array.from({ length: W }, (_, x) => along(x, w, W));
      for (let y = 0, o = d; y < H; y++) { const [y0, y1, v] = along(y, h, H); for (const [x0, x1, u] of xs) { const p = s + (y0 * w + x0) * c, q = s + (y0 * w + x1) * c, r = s + (y1 * w + x0) * c, t = s + (y1 * w + x1) * c, e = (1 - u) * (1 - v), f = u * (1 - v), g = (1 - u) * v, l = u * v; for (let z = 0; z < c; z++, o++) F[o] = F[p + z]! * e + F[q + z]! * f + F[r + z]! * g + F[t + z]! * l; } }
    } else if (kind === Do.Near) { for (let y = 0, o = d; y < H; y++) for (let x = 0; x < W; x++, o += c) { const f = s + (Math.floor(((y + 0.5) * h) / H) * w + Math.floor(((x + 0.5) * w) / W)) * c; F.copyWithin(o, f, f + c); } }
    else if (kind === Do.Spread) { const K = weights / 4, G = bias / 4; for (let y = 0, o = d; y < H; y++) for (let x = 0; x < W; x++) { const f = s + ((y >> 1) * w + (x >> 1)) * c, m = ((y & 1) * 2 + (x & 1)) * c; for (let z = 0; z < C; z++, o++) { let v = F[G + z]!; for (let j = 0, p = K + z * 4 * c + m; j < c; j++) v += F[f + j]! * F[p + j]!; F[o] = v; } } }
    else if (kind === Do.Pool) { for (let y = 0, o = d; y < H; y++) for (let x = 0; x < W; x++) for (let z = 0; z < c; z++, o++) { const p = s + (y * 2 * w + x * 2) * c + z, r = p + w * c; F[o] = Math.max(F[p]!, F[p + c]!, F[r]!, F[r + c]!); } }
    else if (kind === Do.Pad) { for (let o = 0, q = b * h * w; o < q; o++) { F.copyWithin(d + o * C, s + o * c, s + (o + 1) * c); F.fill(0, d + o * C + c, d + (o + 1) * C); } }
    else for (let j = 0; j < n; j++) F[d + j] = 1 / (1 + Math.exp(-F[s + j]!));
  };
  return { input: F.subarray(at(input[0]) / 4, at(input[0]) / 4 + count(input[1])), run() { steps.forEach(step); return outputs.map(([p, dims]) => F.subarray(at(p) / 4, at(p) / 4 + count(dims))); } };
}
