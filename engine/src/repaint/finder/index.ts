// Finds the main figures in a frame, whatever they are, with a small network that runs here on the CPU. U²-Netp, Apache-2.0, see NOTICE.
import kernel from "./kernel.wasm";
import net from "./net.bin";
import type { Pixels } from "../../../../skills/daubwright/assets/engine/engine-api.d.ts";
import type { Alpha } from "../see.ts";

type Box = [at: number, c: number, h: number, w: number];
/** kind, place, channels, height, width, inputs; for a convolution also kernel size, dilation, relu, place in the file. */
type Step = [number, number, number, number, number, Box[], number, number, number, number];
interface Kernel { conv(...n: number[]): void; pool(...n: number[]): void; resize(...n: number[]): void }
export interface Finder { /** 255 where a figure is, 0 for ground, over the whole frame. */ find(frame: Pixels): Alpha }
const MEAN = [0.485, 0.456, 0.406], SPREAD = [0.229, 0.224, 0.225], ROOM = 2 << 20;

/** Takes about 60 MB while it is kept. */
export function createFinder(): Finder {
  const n = new DataView(net.buffer, net.byteOffset).getUint32(0, true), { size, cells, input, output, steps } = JSON.parse(new TextDecoder().decode(net.subarray(4, 4 + n))) as { size: number; cells: number; input: number; output: number; steps: Step[] }, file = net.slice(4 + n).buffer;
  let weights = 0, widest = 0; for (const [op, , co, , , ins, k, d] of steps) if (!op) { const [, ci, h, w] = ins[0]!; weights += co * ci * k * k + co; widest = Math.max(widest, ci * (w + 2 * d) * (h + 2 * d)); }
  const first = ROOM + cells * 4 + 64, pad = first + weights * 4 + 64, memory = new WebAssembly.Memory({ initial: Math.ceil((pad + widest * 4 + 64) / 65536) }), run = new WebAssembly.Instance(new WebAssembly.Module(kernel as BufferSource), { env: { memory } }).exports as unknown as Kernel, F = new Float32Array(memory.buffer), at = (cell: number) => ROOM + cell * 4;
  let put = first / 4;
  const places = steps.map(([op, , co, , , ins, k, , , from]): [number, number] => {
    if (op) return [0, 0]; const each = ins[0]![1] * k * k, many = co * each, start = put, scale = new Float32Array(file, from, co), q = new Int16Array(file, from + co * 8, many);
    for (let i = 0; i < many; i++) F[put + i] = q[i]! * scale[(i / each) | 0]!; F.set(new Float32Array(file, from + co * 4, co), put + many); put += many + co; return [start * 4, (start + many) * 4];
  });
  const look = ({ width, height, data }: Pixels, lift: number): { alpha: Uint8Array; mean: number } => {
      const o = at(input) / 4, n = size * size, sx = width / size, sy = height / size, taps = Math.max(1, Math.min(4, Math.round(Math.max(sx, sy)))); let top = 1, sum = 0;
      for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i++) {
        let r = 0, g = 0, b = 0; for (let v = 0; v < taps; v++) for (let u = 0; u < taps; u++) { const j = (Math.min(height - 1, Math.floor((y + (v + 0.5) / taps) * sy)) * width + Math.min(width - 1, Math.floor((x + (u + 0.5) / taps) * sx))) * 4; r += data[j]!; g += data[j + 1]!; b += data[j + 2]!; }
        F[o + i] = r / taps ** 2; F[o + n + i] = g / taps ** 2; F[o + 2 * n + i] = b / taps ** 2; top = Math.max(top, F[o + i]!, F[o + n + i]!, F[o + 2 * n + i]!);
      }
      for (let c = 0; c < 3; c++) for (let i = o + c * n; i < o + (c + 1) * n; i++) { const v = Math.min(1, (F[i]! / top) * lift); sum += v; F[i] = (v - MEAN[c]!) / SPREAD[c]!; }
      steps.forEach(([op, out, c, h, w, ins, k, d, relu], i) => {
        const [a, ci, hi, wi] = ins[0]!;
        if (op === 0) run.conv(at(a), ci, hi, wi, at(out), c, places[i]![0], places[i]![1], k, d, relu, pad);
        else if (op === 1) run.pool(at(a), ci, hi, wi, at(out));
        else if (op === 2) run.resize(at(a), ci, hi, wi, at(out), h, w);
        else if (op === 3) { let to = at(out) / 4; for (const [p, cc, hh, ww] of ins) { F.copyWithin(to, at(p) / 4, at(p) / 4 + cc * hh * ww); to += cc * hh * ww; } }
        else { const to = at(out) / 4, from = at(a) / 4, m = c * h * w; if (op === 4) { const q = at(ins[1]![0]) / 4; for (let j = 0; j < m; j++) F[to + j] = F[from + j]! + F[q + j]!; } else for (let j = 0; j < m; j++) F[to + j] = 1 / (1 + Math.exp(-F[from + j]!)); }
      });
      const e = at(output) / 4; return { alpha: overhead(Uint8Array.from(F.subarray(e, e + n), (v) => Math.round(v * 255)), size), mean: sum / (3 * n) };
  };
  return {
    find(frame) {
      const { alpha, mean } = look(frame, 1);
      // A dark frame hides things from it: look again with the light up, and keep what either look found.
      if (mean < 0.36) { const more = look(frame, Math.min(2.4, 0.42 / Math.max(0.05, mean))).alpha; for (let i = 0; i < alpha.length; i++) alpha[i] = Math.max(alpha[i]!, more[i]!); }
      return { width: size, height: size, alpha };
    },
  };
}
/** A large thing that comes in from the top and a side and never reaches the bottom is a roof, a ceiling or a sky, not a figure. */
function overhead(a: Uint8Array, n: number): Uint8Array {
  const seen = new Uint8Array(a.length), stack: number[] = [];
  for (let s = 0; s < n; s++) {
    if (seen[s] || a[s]! < 90) continue; const part = [s]; seen[s] = 1; stack.push(s); let top = 0, side = 0, foot = 0;
    while (stack.length) { const i = stack.pop()!, x = i % n, y = (i / n) | 0; if (y < 2) top++; if (x < 2 || x > n - 3) side++; if (y > n - 3) foot++; for (const j of [x ? i - 1 : -1, x < n - 1 ? i + 1 : -1, i - n, i + n]) if (j >= 0 && j < a.length && !seen[j] && a[j]! >= 90) { seen[j] = 1; stack.push(j); part.push(j); } }
    if (top > n * 0.25 && side > n * 0.1 && foot < n * 0.1 && part.length > a.length * 0.12) for (const i of part) a[i] = 0;
  }
  return a;
}
