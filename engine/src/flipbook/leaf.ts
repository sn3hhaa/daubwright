// One leaf of the book: an eighth of an A4 sheet, with a plain strip to bind on the left and a painting with a brushed edge.
import { blob, rect } from "../shapes.ts";
import type { Hex, Layer, Stage } from "../types.ts";

/** Millimetres. Two leaves across and four down fill A4 with no waste; rim keeps the picture off a home printer's bare edge. */
export const LEAF = { width: 105, height: 74.25, strip: 14, rim: 5 } as const;
const ART = { w: LEAF.width - LEAF.strip - LEAF.rim, h: LEAF.height - 2 * LEAF.rim };
/** Proportions of the picture on a leaf bound at the left; one bound at the top is this turned. */
export const PICTURE = ART.w / ART.h;
/** bound is the edge that is clipped or stapled. An upright film gets an upright leaf, bound at the top: the same eighth of a sheet, turned. */
export interface LeafPlan { bound: "left" | "top"; width: number; height: number; art: { x: number; y: number; w: number; h: number } }
/** The leaf around a painting this many px on its long side. 1016 px is 300 dpi in print. */
export function planLeaf(long = 1016, bound: "left" | "top" = "left"): LeafPlan {
  const k = long / ART.w, px = (mm: number) => Math.round(mm * k), width = px(LEAF.width), height = px(LEAF.height), h = px(ART.h), a = px(LEAF.strip), b = px(LEAF.rim);
  return bound === "top" ? { bound, width: height, height: width, art: { x: b, y: a, w: h, h: long } } : { bound, width, height, art: { x: a, y: b, w: long, h } };
}

/** What is seen on screen, and the picture alone on white for the printer. */
export interface Leaf { page: OffscreenCanvas; print: Blob }
export interface LeafMaker { finish(painting: Layer, i: number): Promise<Leaf>; cover(title: string, picture: OffscreenCanvas): Promise<Leaf>; ending(): Promise<Leaf> }

const HAND = "'Bradley Hand', 'Segoe Print', 'Chalkboard SE', 'Comic Neue', 'Comic Sans MS', cursive";
/** The stage must be the size of the leaf at scale 1. Its bare paper is used for every leaf. */
export function createLeafMaker(stage: Stage, plan: LeafPlan): LeafMaker {
  const { art } = plan, du = Math.min(art.w, art.h) / 1000, stock = new OffscreenCanvas(plan.width, plan.height), ink: Hex = "#0d4b8c";
  stage.render(); stock.getContext("2d")!.drawImage(stage.canvas, 0, 0, plan.width, plan.height);
  // Four brushed edges, taken in turn, so the border is redrawn as by hand.
  const edges = Array.from({ length: 4 }, (_, i) => {
    const l = stage.layer({ w: art.w, h: art.h, seed: "edge" + i }), o = { color: "#000000" as Hex, opacity: 1, mottle: 0, variation: 0, patches: 0, pooling: 0, seed: "e" };
    l.wash(rect(9 * du, 9 * du, art.w - 18 * du, art.h - 18 * du), { ...o, wobble: 6 * du, rough: 0.9 }).wash(rect(20 * du, 20 * du, art.w - 40 * du, art.h - 40 * du), { ...o, wobble: 3 * du, rough: 0.4, seed: "in" });
    const c = l.toCanvas(); l.dispose(); return c;
  });
  const bind = async (cut: OffscreenCanvas): Promise<Leaf> => {
    const page = new OffscreenCanvas(plan.width, plan.height), ctx = page.getContext("2d")!, bare = new OffscreenCanvas(art.w, art.h), b = bare.getContext("2d")!;
    ctx.drawImage(stock, 0, 0); ctx.drawImage(cut, art.x, art.y);
    b.fillStyle = "#fff"; b.fillRect(0, 0, art.w, art.h); b.drawImage(cut, 0, 0);
    return { page, print: await bare.convertToBlob({ type: "image/jpeg", quality: 0.93 }) };
  };
  const trim = (cut: OffscreenCanvas, i: number) => { const c = cut.getContext("2d")!; c.globalCompositeOperation = "destination-in"; c.drawImage(edges[Math.floor(i / 2) % 4]!, 0, 0); return cut; };
  const write = (ctx: OffscreenCanvasRenderingContext2D, text: string, y: number, most: number, wide: number) => { let size = most; do { ctx.font = `600 ${size}px ${HAND}`; size *= 0.94; } while (ctx.measureText(text).width > wide && size > 14 * du); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(text, art.w / 2, y); };
  /** A loose patch of paint to letter on. */
  const label = (y: number, h: number, seed: string): OffscreenCanvas => {
    const l = stage.layer({ w: art.w, h: art.h, seed }), x0 = art.w * 0.11, x1 = art.w * 0.89, shape = blob([[x0, y + h * 0.12], [art.w * 0.4, y - h * 0.04], [x1, y + h * 0.06], [x1 + 14 * du, y + h * 0.9], [art.w * 0.55, y + h * 1.04], [x0 - 12 * du, y + h * 0.92]]);
    l.wash(shape, { color: ["#ffecd0", "#fff6e6"], opacity: 1, rough: 0.5, wobble: 5 * du }).contour(shape, { color: ink, width: 6 * du }); const c = l.toCanvas(); l.dispose(); return c;
  };
  return {
    finish: (painting, i) => bind(trim(painting.toCanvas(), i)),
    cover(title, picture) {
      const cut = new OffscreenCanvas(art.w, art.h), ctx = cut.getContext("2d")!; ctx.drawImage(picture, art.x, art.y, art.w, art.h, 0, 0, art.w, art.h);
      ctx.drawImage(label(art.h * 0.66, art.h * 0.22, "cover"), 0, 0); ctx.fillStyle = ink; write(ctx, title, art.h * 0.772, 120 * du, art.w * 0.7);
      return bind(trim(cut, 0));
    },
    ending() {
      const cut = new OffscreenCanvas(art.w, art.h), ctx = cut.getContext("2d")!; ctx.drawImage(label(art.h * 0.36, art.h * 0.28, "ending"), 0, 0); ctx.fillStyle = ink; write(ctx, "The end", art.h * 0.5, 130 * du, art.w * 0.6);
      return bind(cut);
    },
  };
}
