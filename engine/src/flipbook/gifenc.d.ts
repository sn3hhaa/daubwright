declare module "*/gifenc.esm.js" {
  export function GIFEncoder(): { writeFrame(index: Uint8Array, width: number, height: number, options: object): void; finish(): void; bytes(): Uint8Array<ArrayBuffer> };
  export function applyPalette(rgba: Uint8Array | Uint8ClampedArray, palette: number[][]): Uint8Array;
  export function quantize(rgba: Uint8Array, colours: number): number[][];
}
