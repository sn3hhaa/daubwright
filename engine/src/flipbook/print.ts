// Eight leaves to a sheet, two across and four down, or the same sheet on its side for leaves bound at the top, as a PDF: pictures, cut lines, numbers, a strip to bind, and how to put it together.
import { LEAF } from "./leaf.ts";

export interface PrintOptions {
  count: number;
  /** Picture i as a JPEG, all of one size. Any proportions; it is fitted beside the strip as large as it goes. */
  picture(i: number): Promise<Blob>;
  /** Size of every JPEG in pixels. */
  width: number; height: number;
  paper: "a4" | "letter";
  /** Edge to bind. Default left. With top, sheets lie on their side and leaves stand upright. */
  bound?: "left" | "top";
  title?: string;
  /** A last sheet that says how to print, cut and bind. Default true. */
  guide?: boolean;
}
export interface Sheets { cols: number; rows: number; paper: [number, number]; leaf: [number, number]; sheets: number; /** Which picture lies in each place of a sheet, or -1. */ place(sheet: number, cell: number): number; /** Where a picture sits in its leaf, in points from the leaf's lower left. */ art: { x: number; y: number; w: number; h: number } }

export const MM = 72 / 25.4;
export const SIZES = { a4: [210 * MM, 297 * MM], letter: [612, 792] } as const;
const CELLS = 8;

/** Each place on the sheet holds a run of numbers, so the pile is cut in one go and the eight small piles stack in order. */
export function layOut({ count, width, height, paper, bound = "left" }: Pick<PrintOptions, "count" | "width" | "height" | "paper" | "bound">): Sheets {
  const top = bound === "top", [short, long] = SIZES[paper], pw = top ? long : short, ph = top ? short : long, cols = top ? 4 : 2, rows = CELLS / cols, w = pw / cols, h = ph / rows, sheets = Math.ceil(count / CELLS), strip = LEAF.strip * MM, rim = LEAF.rim * MM, roomW = w - rim - (top ? rim : strip), roomH = h - rim - (top ? strip : rim), k = Math.min(roomW / width, roomH / height), aw = width * k, ah = height * k;
  return { cols, rows, paper: [pw, ph], leaf: [w, h], sheets, place: (s, c) => { const i = c * sheets + s; return i < count ? i : -1; }, art: { x: (top ? rim : strip) + (roomW - aw) / 2, y: rim + (roomH - ah) / 2, w: aw, h: ah } };
}

const plain = (s: string) => s.replace(/[^\x20-\x7e]/g, "?").replace(/[\\()]/g, "\\$&"), utf16 = (s: string) => "<FEFF" + Array.from({ length: s.length }, (_, i) => s.charCodeAt(i).toString(16).padStart(4, "0")).join("").toUpperCase() + ">", n = (v: number) => v.toFixed(3).replace(/\.?0+$/, "");
const say = (x: number, y: number, size: number, text: string, font = "F") => `BT /${font} ${size} Tf ${n(x)} ${n(y)} Td (${plain(text)}) Tj ET\n`;

function guide({ paper, sheets, cols, rows }: Sheets, count: number): string {
  const top = cols === 4, [pw, ph] = [Math.min(...paper), Math.max(...paper)], edge = top ? "top" : "left";
  const x = 25 * MM; let y = ph - 30 * MM, out = `0.05 0.29 0.55 rg ${say(x, y, 26, "Make your flipbook", "B")}0.2 g `;
  const steps: [string, string[]][] = [
    ["Print", [`Print the ${sheets} picture sheet${sheets > 1 ? "s" : ""} at 100% ("Actual size"), on one side only. Do not choose "Fit to page".`, "Thicker paper, 120 to 160 g, flicks best. Leave this sheet out of the pile."]],
    ["Cut", ["Keep the sheets in order, first on top, edges level. Cut the whole pile, or a few sheets at a time,", `along the dashed lines: once ${top ? "across" : "down"} the middle, three times ${top ? "down" : "across"}. You get eight small piles.`]],
    ["Stack", [count > CELLS ? "The letters in the corners are the piles. Put A on top of B, B on top of C, and so on to H." : "Put the leaves in the order of their numbers, 1 on top.", `The numbers then run from 1, the cover, to ${count}.`]],
    ["Bind", [`Tap the plain ${edge} edge on a table until it is level. Clip it with a bulldog clip,`, "or staple twice on the grey marks. Use a strong stapler for more than 20 leaves."]],
    ["Flip", [`Hold the ${edge} edge, bend the ${top ? "bottom" : "right"} edge with your thumb and let the pages go.`]],
  ];
  y -= 16 * MM;
  steps.forEach(([name, lines], i) => { out += say(x, y, 15, `${i + 1}. ${name}`, "B"); lines.forEach((l, j) => { out += say(x + 7 * MM, y - (j + 1) * 6 * MM, 10.5, l); }); y -= (lines.length * 6 + 13) * MM; });
  // The cut, drawn small.
  const s = 0.2, w = paper[0] * s, h = paper[1] * s, foot = y - h; if (foot > 24 * MM) { out += `0.3 G 0.8 w ${n(x)} ${n(foot)} ${n(w)} ${n(h)} re S [3 2] 0 d `; for (let c = 1; c < cols; c++) out += `${n(x + (w * c) / cols)} ${n(foot)} m ${n(x + (w * c) / cols)} ${n(foot + h)} l `; for (let r = 1; r < rows; r++) out += `${n(x)} ${n(foot + (h * r) / rows)} m ${n(x + w)} ${n(foot + (h * r) / rows)} l `; out += "S [] 0 d\n"; for (let c = 0; c < CELLS; c++) out += say(x + ((c % cols) + 0.45) * (w / cols), foot + h - (Math.floor(c / cols) + 0.6) * (h / rows), 11, "ABCDEFGH"[c]!, "B"); }
  // A ruler to check the size.
  const bar = pw - x - 50 * MM; out += `0.3 G 0.8 w ${n(bar)} ${n(y - 12 * MM)} m ${n(bar + 50 * MM)} ${n(y - 12 * MM)} l ${n(bar)} ${n(y - 14 * MM)} m ${n(bar)} ${n(y - 10 * MM)} l ${n(bar + 50 * MM)} ${n(y - 14 * MM)} m ${n(bar + 50 * MM)} ${n(y - 10 * MM)} l S\n` + say(bar, y - 19 * MM, 9, "This line is 50 mm at the right size.");
  return out;
}

interface Page { size: readonly [number, number]; draw: string; /** Pictures it shows, by number, as /L0, /L1 and so on. */ uses: readonly number[] }
/** A PDF of JPEG pictures and drawn pages. Fonts are /F Helvetica and /B its bold. */
export async function writePdf(pictures: { count: number; width: number; height: number; get(i: number): Promise<Blob> }, pages: readonly Page[], title: string): Promise<Blob> {
  const encode = new TextEncoder(), parts: BlobPart[] = [], offsets: number[] = []; let size = 0;
  const push = (b: string | Uint8Array<ArrayBuffer>) => { const u = typeof b === "string" ? encode.encode(b) : b; parts.push(u); size += u.length; };
  const object = (id: number, head: string, stream?: Uint8Array<ArrayBuffer>) => { offsets[id] = size; push(id + " 0 obj\n" + head + "\n"); if (stream) { push("stream\n"); push(stream); push("\nendstream\n"); } push("endobj\n"); };
  push("%PDF-1.4\n%\u00e2\u00e3\n");
  const first = 6, picId = (i: number) => first + i, pageId = (s: number) => first + pictures.count + s * 2;
  for (let i = 0; i < pictures.count; i++) { const jpeg = new Uint8Array(await (await pictures.get(i)).arrayBuffer()); object(picId(i), `<< /Type /XObject /Subtype /Image /Width ${pictures.width} /Height ${pictures.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>`, jpeg); }
  pages.forEach(({ size: [pw, ph], draw, uses }, s) => { const body = encode.encode(draw); object(pageId(s), `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n(pw)} ${n(ph)}] /Resources << /Font << /F 3 0 R /B 4 0 R >> /XObject <<${uses.map((i) => ` /L${i} ${picId(i)} 0 R`).join("")} >> >> /Contents ${pageId(s) + 1} 0 R >>`); object(pageId(s) + 1, `<< /Length ${body.length} >>`, body); });
  object(1, "<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /PrintScaling /None /Duplex /Simplex /DisplayDocTitle true >> >>");
  object(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, s) => pageId(s) + " 0 R").join(" ")}] >>`);
  object(3, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>"); object(4, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
  object(5, `<< /Producer (Daubwright) /Title ${utf16(title)} >>`);
  const table = size, total = offsets.length;
  push(`xref\n0 ${total}\n0000000000 65535 f \n` + offsets.slice(1).map((o) => String(o).padStart(10, "0") + " 00000 n \n").join("") + `trailer\n<< /Size ${total} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${table}\n%%EOF\n`);
  return new Blob(parts, { type: "application/pdf" });
}

export async function printSheets(options: PrintOptions): Promise<Blob> {
  const plan = layOut(options), { sheets, art, cols, rows } = plan, top = cols === 4, [pw, ph] = plan.paper, [w, h] = plan.leaf, pages: Page[] = [];
  for (let s = 0; s < sheets; s++) {
    let draw = ""; const uses: number[] = [];
    for (let c = 0; c < CELLS; c++) {
      const i = plan.place(s, c), x = (c % cols) * w, y = ph - (Math.floor(c / cols) + 1) * h, inset = (LEAF.strip / 2 + 1) * MM, mid = x + inset, line = y + h - inset; if (i < 0) continue;
      uses.push(i);
      draw += `q ${n(art.w)} 0 0 ${n(art.h)} ${n(x + art.x)} ${n(y + art.y)} cm /L${i} Do Q\n`;
      const label = String(i + 1); draw += "0.25 g " + (top ? say(x + w - 7 * MM - label.length * 4.2, line - 2.5, 7.5, label) : say(mid - label.length * 2.1, y + 7 * MM, 7.5, label)) + (sheets > 1 ? "0.6 g " + (top ? say(x + 7 * MM, line - 2.2, 6.5, "ABCDEFGH"[c]!) : say(mid - 2.2, y + h - 9 * MM, 6.5, "ABCDEFGH"[c]!)) : "");
      draw += "0.72 G 0.6 w " + [0.3, 0.7].map((f) => (top ? `${n(x + w * f - 6 * MM)} ${n(line)} m ${n(x + w * f + 6 * MM)} ${n(line)} l ` : `${n(mid)} ${n(y + h * f - 6 * MM)} m ${n(mid)} ${n(y + h * f + 6 * MM)} l `)).join("") + "S\n";
    }
    draw += `q 0.5 G 0.35 w [4 3] 0 d `; for (let c = 1; c < cols; c++) draw += `${n(c * w)} 0 m ${n(c * w)} ${n(ph)} l `; for (let r = 1; r < rows; r++) draw += `0 ${n(r * h)} m ${n(pw)} ${n(r * h)} l `; draw += "S Q\n";
    pages.push({ size: plan.paper, draw, uses });
  }
  if (options.guide !== false) pages.push({ size: [Math.min(pw, ph), Math.max(pw, ph)], draw: guide(plan, options.count), uses: [] });
  return writePdf({ count: options.count, width: options.width, height: options.height, get: options.picture }, pages, options.title || "Flipbook");
}
