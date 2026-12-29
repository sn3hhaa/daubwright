// The optional hand tracking download: where it comes from, how it is checked, and where the browser keeps it.
import { DaubwrightError } from "../errors.ts";
import type { HandsPack } from "./hands.ts";

/** Pinned: later releases of this library send usage figures to Google; 0.10.21 holds no such code. */
const CODE = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/";
export const packFiles: Record<keyof HandsPack, { url: string; bytes: number; sha256: string }> = {
  vision: { url: CODE + "vision_bundle.mjs", bytes: 137735, sha256: "40f4123dfcd75cfa58add046919cc6f52fde66f009ff582997c09ba54c6ba27c" },
  loader: { url: CODE + "wasm/vision_wasm_internal.js", bytes: 204284, sha256: "4a97e2520ba506c680ecd6ba6acfb146888afa0e2746d57f205352bc6ebb82eb" },
  wasm: { url: CODE + "wasm/vision_wasm_internal.wasm", bytes: 9574032, sha256: "f00ec4731faa23b3e714d00e88d4d10e2df5c0a427d3a2b4ae6e3526fdd14ef7" },
  model: { url: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task", bytes: 7819105, sha256: "fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1" },
};
const KEY = "mediapipe-0.10.21";

const db = (): Promise<IDBDatabase> => new Promise((ok, no) => { const r = indexedDB.open("daubwright-hands", 1); r.onupgradeneeded = () => r.result.createObjectStore("packs"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const ask = async <T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> => { const d = await db(); try { return await new Promise((ok, no) => { const r = f(d.transaction("packs", mode).objectStore("packs")); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); } finally { d.close(); } };

/** From hand-tracking.js beside the page, or from an earlier download. */
export async function savedPack(): Promise<HandsPack | null> {
  const beside = (globalThis as { __daubwrightHands?: HandsPack }).__daubwrightHands; if (beside) return beside;
  try { return (await ask("readonly", (s) => s.get(KEY))) ?? null; } catch { return null; }
}

export async function fetchPack(progress: (share: number) => void): Promise<HandsPack> {
  const names = Object.keys(packFiles) as (keyof HandsPack)[], total = names.reduce((s, n) => s + packFiles[n].bytes, 0), out = {} as Record<keyof HandsPack, string>;
  let got = 0;
  for (const name of names) {
    const { url, sha256 } = packFiles[name];
    let bytes: Uint8Array<ArrayBuffer>;
    try {
      const r = await fetch(url); if (!r.ok || !r.body) throw new Error(String(r.status));
      const parts: Uint8Array<ArrayBuffer>[] = [], reader = r.body.getReader();
      for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); got += value.length; progress(Math.min(1, got / total)); }
      bytes = new Uint8Array(await new Blob(parts).arrayBuffer());
    } catch { throw new DaubwrightError("no-backend", "Hand tracking could not be downloaded. Check the connection and try again."); }
    const sum = [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))].map((b) => b.toString(16).padStart(2, "0")).join("");
    if (sum !== sha256) throw new DaubwrightError("no-backend", "The hand tracking download did not match its checksum, so it was not used.");
    const zipped = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer());
    let s = ""; for (let i = 0; i < zipped.length; i += 32768) s += String.fromCharCode(...zipped.subarray(i, i + 32768));
    out[name] = btoa(s);
  }
  try { await ask("readwrite", (s) => s.put(out, KEY)); } catch { /* Kept for this visit only. */ }
  return out;
}
