import { finished } from "./actor.ts";
import { clipLength } from "./clip.ts";
import { fail } from "./errors.ts";
import { inner } from "./inner.ts";
import { readPixels } from "./puppet.ts";
import type { Clip, PoseSheet, Stage } from "../types.ts";
import type { Pixels } from "./warp.ts";

/** What `stage.actor` needs of a character. Anything else kept beside it, such as a stride, is saved too if it is plain data. */
export interface Character { readonly sheet: PoseSheet; readonly clips: Readonly<Record<string, Clip>> }

/** One drawing, cut to its painted part: where that lies, in px of the file's scale, and a PNG. Null when nothing is painted. */
type Kept = readonly [x: number, y: number, w: number, h: number, png: string] | null;
interface File {
  readonly daubwright: "character"; readonly version: 1; readonly scale: number;
  readonly box: { w: number; h: number }; readonly anchor: readonly [number, number]; readonly boil: number; readonly bare: number;
  readonly clips: Readonly<Record<string, Clip>>; readonly poses: Readonly<Record<string, { readonly lines: readonly Kept[]; readonly paint: readonly Kept[] }>>; readonly more: Readonly<Record<string, unknown>>;
}

const sheetOf = (width: number, height: number) => { const canvas = new OffscreenCanvas(width, height); return { canvas, ctx: canvas.getContext("2d", { willReadFrequently: true }) ?? fail("no-backend", "character: no 2D canvas") }; };

async function pack({ width, height, data }: Pixels): Promise<Kept> {
  let left = width, top = height, right = -1, bottom = -1;
  for (let y = 0, i = 3; y < height; y++) for (let x = 0; x < width; x++, i += 4) if (data[i]) { if (x < left) left = x; if (x > right) right = x; if (y < top) top = y; bottom = y; }
  if (right < 0) return null;
  const w = right - left + 1, h = bottom - top + 1, { canvas, ctx } = sheetOf(w, h);
  ctx.putImageData(new ImageData(new Uint8ClampedArray(data), width, height), -left, -top);
  const bytes = new Uint8Array(await (await canvas.convertToBlob({ type: "image/png" })).arrayBuffer());
  let text = "";
  for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return [left, top, w, h, btoa(text)];
}

async function unpack(kept: Kept, width: number, height: number, by: number): Promise<Pixels> {
  if (!kept) return { width, height, data: new Uint8ClampedArray(width * height * 4) };
  const [x, y, w, h, png] = kept, { ctx } = sheetOf(width, height);
  const picture = await createImageBitmap(new Blob([Uint8Array.from(atob(png), (c) => c.charCodeAt(0))], { type: "image/png" }), { colorSpaceConversion: "none" }).catch(() => fail("bad-argument", "loadCharacter: a drawing in the file is damaged"));
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(picture, x * by, y * by, w * by, h * by);
  picture.close();
  return { width, height, data: ctx.getImageData(0, 0, width, height).data };
}

/**
 * Keeps a character as one file, so that it looks the same in another project, whatever that project's seed. The file holds
 * its finished drawings: it plays the clips it has, and new poses need the code that made it. Save it from a stage whose
 * scale is the largest it will be shown at.
 */
export async function saveCharacter(stage: Pick<Stage, "scale">, character: Character): Promise<Blob> {
  const { sheet, clips, ...more } = character, drawings = inner(stage).drawings ?? fail("bad-argument", "saveCharacter: the first argument must be a stage from createStage");
  let plain: Record<string, unknown>;
  try { plain = JSON.parse(JSON.stringify(more)) as Record<string, unknown>; } catch { return fail("bad-argument", "saveCharacter: what is kept beside sheet and clips must be plain data"); }
  const poses: Record<string, { lines: Kept[]; paint: Kept[] }> = {};
  for (const [name, { lines, paint }] of Object.entries(drawings(sheet))) { const all = { lines: [] as Kept[], paint: [] as Kept[] }; for (const l of lines) all.lines.push(await pack(readPixels(l))); for (const l of paint) all.paint.push(await pack(readPixels(l))); poses[name] = all; }
  const file: File = { daubwright: "character", version: 1, scale: stage.scale, box: { ...sheet.box }, anchor: sheet.anchor, boil: sheet.boil ?? 1, bare: sheet.bare ?? 0, clips, poses, more: plain };
  return new Blob([JSON.stringify(file)], { type: "application/json" });
}

/** Opens a saved character for `stage.actor`. Takes the file, its text, or its parsed JSON, which a page opened from disk can import. */
export async function loadCharacter<C extends Character = Character>(stage: Pick<Stage, "scale">, saved: Blob | string | object): Promise<C> {
  const wrong = (why: string): never => fail("bad-argument", "loadCharacter: " + why);
  let file: File;
  try { file = (saved instanceof Blob ? JSON.parse(await saved.text()) : typeof saved === "string" ? JSON.parse(saved) : saved) as File; } catch { return wrong("this is not a saved character"); }
  if (file?.daubwright !== "character") return wrong("this is not a saved character");
  if (file.version !== 1) return wrong("the file is version " + file.version + "; this engine reads version 1");
  const { box, anchor, boil, bare, clips, poses } = file;
  if (!(box?.w > 0 && box.h > 0 && file.scale > 0) || !poses || !clips || !Object.values(poses).every((p) => p.lines?.length === boil && p.paint?.length === bare)) return wrong("the file is incomplete");
  for (const [name, clip] of Object.entries(clips)) { clipLength(clip, name); for (const pose of clip.poses) if (!Object.hasOwn(poses, pose)) return wrong("clip \"" + name + "\" needs the missing pose \"" + pose + "\""); }
  const width = Math.max(1, Math.round(box.w * stage.scale)), height = Math.max(1, Math.round(box.h * stage.scale)), by = stage.scale / file.scale, open = (list: readonly Kept[]) => Promise.all(list.map((k) => unpack(k, width, height, by)));
  const drawn: Record<string, { lines: Pixels[]; paint: Pixels[] }> = {};
  for (const [name, p] of Object.entries(poses)) drawn[name] = { lines: await open(p.lines), paint: await open(p.paint) };
  const sheet: PoseSheet = { box, anchor, boil, ...(bare ? { bare } : {}), poses: Object.fromEntries(Object.keys(poses).map((n) => [n, () => undefined])) };
  finished.set(sheet, drawn);
  return { ...file.more, sheet, clips } as unknown as C;
}
