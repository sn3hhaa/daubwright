// Binds the painted pages: the turning book, the film beside it, the sheets to print. Uses Daubwright's leaves, book and print sheets.
import { createStage, rect } from "./engine/index.js";
import { createLeafMaker, drawBook, flipOn, planLeaf, printSheets } from "./engine/flipbook.js";
const PAGES = 46, FPS = 60, BEAT = 2 / 19, HOLD = 2.2, OPEN = 0.9;   // a page is two film frames, and the film ran at 19 a second
const plan = planLeaf(1440, "left"), stage = await createStage({ width: plan.width, height: plan.height, seed: "paper", paper: "#e2cfb2" }), maker = createLeafMaker(stage, plan);
const load = async (url) => createImageBitmap(await (await fetch(url)).blob()), two = (n) => String(n).padStart(2, "0");
const leaves = [], prints = [];
for (const name of ["34c", ...Array.from({ length: PAGES }, (_, i) => two(i + 1)), "46b"]) {   // cover, the dance, and the last pose once more to rest on
  const p = await load("./pages/" + name + ".png"), c = new OffscreenCanvas(plan.art.w, plan.art.h); c.getContext("2d").drawImage(p, 0, (1080 - plan.art.h) / 2, 1440, plan.art.h, 0, 0, plan.art.w, plan.art.h); p.close();
  const leaf = await maker.finish({ toCanvas: () => c }, leaves.length), trim = Math.round(plan.art.x * 0.45), small = new OffscreenCanvas(Math.round((plan.width - trim) * 0.85), Math.round(plan.height * 0.85)), x = small.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(leaf.page, trim, 0, plan.width - trim, plan.height, 0, 0, small.width, small.height); leaves.push(small); prints.push(leaf.print);
}
const times = leaves.map((_, i) => i === 0 ? 0 : OPEN + (i - 1) * BEAT), seconds = times.at(-1) + HOLD;
const wood = await createStage({ width: 1440, height: 1620, seed: "table", paper: "#5d4a42" }); wood.oil(rect(-40, -40, 1520, 1700), { color: ["#5b4840", "#5f4c43", "#57453d", "#63503f"], flow: 0.04, width: [50, 110], length: [400, 900], cover: 1.1, ridge: 0.2, dry: 0.6, vary: 0.08, seed: "table" }); wood.render();
const table = new OffscreenCanvas(1440, 1620).getContext("2d").createPattern(wood.canvas, "no-repeat"), book = { count: leaves.length, leaf: (i) => leaves[i] ?? null, width: leaves[0].width, height: leaves[0].height, bound: "left", ground: null };
const film = [], filmAt = (i) => film[i] ??= load("./film/" + two(i) + ".png");
const canvas = new OffscreenCanvas(1440, 1440), ctx = canvas.getContext("2d"), pair = new OffscreenCanvas(1080, 1620), px = pair.getContext("2d"), pad = new OffscreenCanvas(1080, 800), pc = pad.getContext("2d");
const send = async (c, type, quality) => { const u = new Uint8Array(await (await c.convertToBlob({ type, quality })).arrayBuffer()); let t = ""; for (let i = 0; i < u.length; i += 32768) t += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(t); };
window.frames = Math.round(seconds * FPS);
window.bookFrame = async (i, type = "image/jpeg") => { drawBook(ctx, { ...book, ground: table }, flipOn(i / FPS, times)); return send(canvas, type, 0.96); };
window.pairFrame = async (i) => {
  const p = flipOn(i / FPS, times), k = Math.max(1, Math.min(PAGES, Math.round(p))), f = await filmAt(k); px.fillStyle = table; px.fillRect(0, 0, 1080, 1620);
  px.drawImage(f, 70, 70, 940, 705); drawBook(pc, book, p); px.drawImage(pad, 0, 795); return send(pair, "image/jpeg", 0.96);
};
const blob64 = async (b) => { const u = new Uint8Array(await b.arrayBuffer()); let t = ""; for (let i = 0; i < u.length; i += 32768) t += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(t); };
window.pdf = async (set) => blob64(await printSheets({ count: set ? set.length : prints.length, width: plan.art.w, height: plan.art.h, bound: "left", paper: "a4", title: "Serpentine flipbook", guide: !set, picture: async (i) => prints[set ? set[i] : i] }));
stage.render(); window.ready = true;
