import type { StageCore } from "../types.ts";

/** Real elements laid over the canvas: text for screen readers and search, buttons for keys and fingers. */
function overlay(stage: StageCore): HTMLElement | null {
  const { canvas } = stage;
  if (typeof HTMLCanvasElement === "undefined" || !(canvas instanceof HTMLCanvasElement) || !canvas.isConnected) return null;
  const old = [...(canvas.parentElement?.children ?? [])].find((e) => (e as HTMLElement).dataset?.daubwright === "words");
  if (old) return old as HTMLElement;
  const box = document.createElement("div");
  box.dataset.daubwright = "words";
  Object.assign(box.style, { position: "absolute", pointerEvents: "none", margin: "0", containerType: "size" });
  canvas.after(box);
  const fit = () => { const c = canvas.getBoundingClientRect(), p = (box.offsetParent ?? document.documentElement).getBoundingClientRect(); Object.assign(box.style, { left: c.left - p.left + "px", top: c.top - p.top + "px", width: c.width + "px", height: c.height + "px" }); };
  const watch = new ResizeObserver(fit), stop = new AbortController();
  watch.observe(canvas); addEventListener("resize", fit, { signal: stop.signal }); fit();
  stage.onDispose(() => { watch.disconnect(); stop.abort(); box.remove(); });
  return box;
}
/** Lays an element over a part of the picture, as soon as the canvas is on the page. */
export function place(stage: StageCore, element: HTMLElement, box: { x: number; y: number; w: number; h?: number }) {
  const pc = (v: number, of: number) => (v / of) * 100 + "%";
  Object.assign(element.style, { position: "absolute", left: pc(box.x, stage.width), top: pc(box.y, stage.height), width: pc(box.w, stage.width), margin: "0", ...(box.h === undefined ? {} : { height: pc(box.h, stage.height) }) });
  const attach = () => { const host = overlay(stage); host?.append(element); return host !== null; };
  if (attach()) return;
  const off = stage.beforeRender(() => { if (attach()) off(); });
  setTimeout(() => { if (attach()) off(); });
}
