import { bad } from "./errors.ts";
import { clamp, lerp, smoothstep } from "./math.ts";
import type { Color, Hex } from "./types.ts";

export type Triple = [number, number, number];

export function hexToRgb(hex: string): Triple {
  const m = typeof hex === "string" ? /^#([0-9a-f]{6})$/i.exec(hex) : null;
  if (!m) return bad("colour must be #rrggbb, got " + JSON.stringify(hex));
  const v = parseInt(m[1]!, 16);
  return [(v >> 16) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
}
const toLin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toSrgb = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

export function toLab(hex: string): Triple {
  const [r, g, b] = hexToRgb(hex).map(toLin) as Triple;
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
export function labToRgb([L, a, b]: readonly [number, number, number]): Triple {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map((v) => clamp(toSrgb(clamp(v)))) as Triple;
}
const labToHex = (lab: Triple): Hex => ("#" + labToRgb(lab).map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("")) as Hex;

/** Mix two colours the way neighbouring paint reads (OKLab). */
export function mix(a: Hex, b: Hex, t = 0.5): Hex { const p = toLab(a), q = toLab(b); return labToHex(p.map((v, i) => lerp(v, q[i]!, t)) as Triple); }
/** Shift a colour: l adds lightness (-1..1), c scales chroma, h turns hue in degrees. */
export function tint(hex: Hex, { l = 0, c = 1, h = 0 }: { l?: number; c?: number; h?: number } = {}): Hex {
  const [L, a, b] = toLab(hex), C = Math.hypot(a, b) * c, H = Math.atan2(b, a) + (h * Math.PI) / 180;
  return labToHex([clamp(L + l), C * Math.cos(H), C * Math.sin(H)]);
}

export const colorList = (color: Color): readonly Hex[] => (Array.isArray(color) ? color : [color]) as readonly Hex[];

/** How many paints a palette mixes from each colour it is given. */
export const KIN = 6;
/**
 * The paints a hand mixes around each given colour, KIN for each in turn: a deep one, a neighbour turned to the cool side, the
 * colour itself, a quiet grey that leans the other way, a neighbour turned to the warm side, and a light one. reach is 0 to 1.
 */
export function family(color: Color, reach: number): Hex[] {
  return colorList(color).flatMap((hex) => {
    const [L, a, b] = toLab(hex), C = Math.hypot(a, b), H = Math.atan2(b, a), near = (to: number, by: number) => { const d = Math.atan2(Math.sin(to - H), Math.cos(to - H)); return H + Math.sign(d) * Math.min(Math.abs(d), by); };
    // A yellow or a cream turned that far would be green, so it only leans.
    const cool = near(4.4, 0.62 * reach * (1 - 0.8 * smoothstep(0.7, 1.2, H) * (1 - smoothstep(2, 2.5, H)))), warm = near(1.1, 0.5 * reach), k = reach * Math.min(1, 0.35 + C * 7);
    const at = (l: number, c: number, h: number): Hex => labToHex([clamp(l), c * Math.cos(h), c * Math.sin(h)]);
    return [at(L * (1 - 0.3 * k), C * (1 - 0.25 * k), cool), at(L - 0.03 * k, C * (1 - 0.12 * k), cool), hex, at(lerp(L, 0.68, 0.3 * k), C * (1 - 0.68 * k), cool), at(L + 0.035 * k, C, warm), at(lerp(L, 0.95, 0.3 * k), C * (1 - 0.25 * k), warm)];
  });
}

export const RAMP = 64;
export const SHADES = 33;
/**
 * Every colour one paint can take, as an RGBA float image: across, the position between the given pigments; down, from a
 * thick dark deposit (row 0) through the plain colour (middle row) to a thin pale one. Dark deposits gain chroma, thin ones lose it.
 */
export function pigmentRamp(color: Color): Float32Array {
  const labs = colorList(color).map(toLab), out = new Float32Array(RAMP * SHADES * 4);
  if (!labs.length) bad("color: the list is empty");
  for (let j = 0; j < SHADES; j++) {
    const s = (j / (SHADES - 1)) * 2 - 1;
    for (let i = 0; i < RAMP; i++) {
      const f = (i / (RAMP - 1)) * (labs.length - 1), k = Math.min(Math.max(0, labs.length - 2), Math.floor(f)), t = f - k;
      const A = labs[k]!, B = labs[Math.min(labs.length - 1, k + 1)]!, L = lerp(A[0], B[0], t);
      const dL = s < 0 ? s * (0.12 + 0.24 * L) : s * (1 - L) * 0.5, chroma = s < 0 ? 1 - s * 0.24 : 1 - s * 0.1;
      out.set([...labToRgb([clamp(L + dL), lerp(A[1], B[1], t) * chroma, lerp(A[2], B[2], t) * chroma]), 1], (j * RAMP + i) * 4);
    }
  }
  return out;
}
