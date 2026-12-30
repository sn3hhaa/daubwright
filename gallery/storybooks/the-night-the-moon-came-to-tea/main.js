// The Night the Moon Came to Tea. Everything is painted while the cover is open; after that the pages only move what is painted.
import { arc, button, createStage, rub, noRub, scenes, soak, text } from "./engine/index.js";
import { hand } from "./engine/hand.js";
import { ALEGREYA } from "./font.js";
import * as C from "./cast.js";
import * as P from "./places.js";

const { W, H } = P, SETUP = globalThis.bookSetup ?? {}, PRINT = SETUP.page !== undefined, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const fit = Math.min(innerWidth / W, innerHeight / H) * (devicePixelRatio || 1);
await document.fonts.add(await new FontFace("Alegreya", "url(" + ALEGREYA + ")", { weight: "500" }).load());
const stage = await createStage({ width: W, height: H, seed: "moon-tea", scale: SETUP.scale ?? Math.max(1, Math.min(1.5, fit)), paper: "#f6ead6" }), h = hand(stage);

const NAMES = ["cover", "well", "step", "kitchen", "window", "hill", "sky"], LAST = NAMES.length - 1, TEAS = ["rosehip", "mint", "honey"];
const clamp = (v) => Math.max(0, Math.min(1, v)), ease = (v) => { const t = clamp(v); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t, part = (t, a, b) => clamp((t - a) / (b - a));
const planes = Object.fromEntries(NAMES.map((n) => [n, stage.plane(n, { depth: 0 })])), top = stage.plane("top", { depth: 5 });

// Paint: each thing once, on a sheet of its own.
const sheets = new Map(), jobs = [], on = {};
const sheet = (name, d) => { if (!sheets.has(name)) { const l = stage.layer({ w: d.w, h: d.h, seed: name }); d.paint(l, h); sheets.set(name, l); } return sheets.get(name); };
const put = (page, id, name, d, x, y, scale = 1, more = {}) => jobs.push([page, () => { on[page + "." + id] = planes[page].sprite(sheet(name, d), { x, y, anchor: d.anchor ?? [0, 0], scaleX: scale, scaleY: scale, ...more }); }]);
const back = (page, paint) => jobs.push([page, () => paint(planes[page], h)]);
const full = (paint) => ({ w: W, h: H, paint });
const moonParts = (page, x, y, r, looks, teas = ["silver"]) => {
  for (const t of teas) put(page, "moon." + t, "moon " + t, C.moonBody(t), x, y, r / 100);
  for (const l of looks) put(page, "face." + l, "face " + l, C.face(l), x, y, r / 100);
};
const words = {}, ink = "#fff3d6", say = (page, id, words_, y, o = {}) => jobs.push([page, () => { words[page + "." + id] = text(stage, words_, { plane: planes[page], at: [o.x ?? 56, y], width: o.width ?? 400, size: o.size ?? 29, font: "Alegreya", weight: 500, align: "left", leading: 1.22, color: o.color ?? ink }); }]);
const press = (page, id, label, x, y, o = {}) => jobs.push([page, () => { words[page + "." + id] = button(stage, label, { id, plane: planes[page], at: [x, y], size: o.size ?? 22, weight: 1000, fill: o.fill ?? "#fff1d2", line: o.line ?? "#8a3b2c", color: o.line ?? "#7a2f26" }); }]);
const nav = (page) => { if (PRINT) return; press(page, "back", "BACK", 92, 794, { size: 19 }); press(page, page === "sky" ? "again" : "next", page === "sky" ? "READ AGAIN" : "NEXT", page === "sky" ? 1070 : 1096, 790, { fill: "#ffcf6e", size: 23 }); };
const act = (page, label, x, y) => { if (!PRINT) press(page, "act", label, x, y); };

// Cover
back("cover", P.cover);
put("cover", "cupBack", "big cup back", P.bigCupBack, 806, 730, 0.92); moonParts("cover", 806, 350, 192, ["shut"]); put("cover", "cupFront", "big cup front", P.bigCupFront, 806, 730, 0.92);
put("cover", "badger", "badger pour", C.badger("pour"), 470, 748, 0.72);
jobs.push(["cover", () => { const p = planes.cover, v = { colors: ["#ffe9bd", "#ffd98f"], under: "#0e2438", align: "left" }; h.letters(p, "THE NIGHT", { x: 58, y: 62, width: 430, seed: "t1", ...v }); h.letters(p, "THE MOON", { x: 58, y: 146, width: 500, seed: "t2", ...v, colors: ["#ffc65c", "#ffe08e"] }); h.letters(p, "CAME TO TEA", { x: 58, y: 242, width: 430, seed: "t3", ...v }); }]);
if (!PRINT) { press("cover", "next", "OPEN THE BOOK", 176, 372, { fill: "#ffcf6e", size: 25 }); say("cover", "wait", "The pages are still wet. One moment.", 372, { width: 460, size: 27 }); }

// 1 The well
const WELL = [850, 770];
back("well", P.yard(false)); put("well", "lit", "yard lit", full(P.yard(true)), 0, 0, 1, { opacity: 0 });
put("well", "wellBack", "well back", P.wellBack, ...WELL); put("well", "rope", "rope", P.rope, WELL[0], 344);
put("well", "bucketBack", "bucket back", C.bucketBack, WELL[0], 800); moonParts("well", WELL[0], 700, 92, ["shut"]);
[[-36, -30, 0.62], [40, 14, 0.7], [-20, 44, 0.6], [30, -52, 0.5]].forEach(([x, y, k], i) => put("well", "mud" + i, "mud" + i, C.mud(i), x, y, k));
put("well", "bucketFront", "bucket front", C.bucketFront, WELL[0], 800); put("well", "wellFront", "well front", P.wellFront, ...WELL);
put("well", "pull", "rope", P.rope, 668, 330); put("well", "roof", "well roof", P.wellRoof, WELL[0], 360, 1.12); put("well", "coil", "coil", P.coil, 668, 786);
put("well", "badger", "badger pull", C.badger("pull"), 520, 786); put("well", "glow", "glow", P.glow(C.TEAS.silver.glow), WELL[0], 480, 1.3, { light: true, opacity: 0 });
say("well", "a", "There was no moon that night. Badger went to the well for water, and the bucket would not come up. It was very heavy.", 118, { width: 430 });
say("well", "b", "It was the moon, cold and wet and covered in mud. “You had better come in,” said Badger.", 254, { width: 430 });
act("well", "PULL THE ROPE", 176, 240); nav("well");

// 2 The doorstep
const MUD = [[-70, -72, 0.95], [44, -92, 1], [104, 0, 0.95], [-112, 18, 0.9], [-26, -14, 1.05], [40, 34, 1], [-64, 84, 0.95], [28, 106, 0.95]], STEP = [600, 566];
back("step", P.doorstep); put("step", "badger", "badger wipe", C.badger("wipe"), 262, 796, 1.25); moonParts("step", ...STEP, 172, ["open", "glad"]);
MUD.forEach(([x, y, k], i) => put("step", "mud" + i, "mud" + i, C.mud(i), STEP[0] + x, STEP[1] + y, k)); put("step", "cloth", "cloth", C.cloth, 420, 640, 0.95);
say("step", "a", "She sat the moon on the step and fetched the good towel.", 92, { x: 120, width: 420 });
say("step", "b", "There was a face under the mud. It had been there all along, and it had nice manners.", 200, { x: 120, width: 440 });
act("step", "RUB THE MOON DRY", 280, 196); nav("step");

// 3 The kitchen
const CUPS = [300, 590, 880], SEAT = [590, 440], brown = "#4a2018";
back("kitchen", P.kitchen); put("kitchen", "chair", "chair", P.kitchenChair, 590, 690, 1.06); moonParts("kitchen", ...SEAT, 132, ["open", "sip", "glad"]);
const soaks = {}; for (const t of TEAS) jobs.push(["kitchen", () => { const d = [C.moonBody("silver"), C.moonBody(t)]; soaks[t] = soak(stage, { w: 260, h: 260, a: (s) => d[0].paint(s, h), b: (s) => d[1].paint(s, h), from: [130, 176] }); on["kitchen.soak." + t] = planes.kitchen.sprite(soaks[t].layer, { x: SEAT[0], y: SEAT[1], anchor: [130, 130], scaleX: 1.32, scaleY: 1.32, visible: false }); }]);
for (const l of ["open", "sip", "glad"]) put("kitchen", "over." + l, "face " + l, C.face(l), ...SEAT, 1.32);
put("kitchen", "badger", "badger pour", C.badger("pour"), 1010, 730, 1.12, { scaleX: -1.12 });
jobs.push(["kitchen", () => { const l = stage.layer({ w: W, h: H, seed: "table front" }); P.kitchenTable(l, h); planes.kitchen.sprite(l); }]);
TEAS.forEach((t, i) => { put("kitchen", "cup." + t, "cup " + t, C.cup(t), CUPS[i], 740); put("kitchen", "steam." + t, "steam", C.steam, CUPS[i], 650, 0.8); });
say("kitchen", "a", "“What do moons like in their tea?” asked Badger. The moon did not know. Nobody had ever asked.", 118, { width: 440, color: brown });
say("kitchen", "say-rosehip", "It chose rosehip, drank every drop, and went pink right to the edges.", 262, { width: 340, color: brown }); say("kitchen", "say-mint", "It chose mint, drank every drop, and went green right to the edges.", 262, { width: 340, color: brown }); say("kitchen", "say-honey", "It chose honey, drank every drop, and went gold right to the edges.", 262, { width: 340, color: brown });
for (const t of TEAS) jobs.push(["kitchen", () => sheet("empty " + t, C.cup(t, true))]);
if (!PRINT) TEAS.forEach((t, i) => press("kitchen", t, t.toUpperCase(), CUPS[i], 788, { size: 21 })); nav("kitchen");

// 4 The window
const { x: X, y: Y } = P.WIN, WHO = { owl: [208, 214, 1.05], fox: [330, 474, 1.35], hare: [160, 470, 1.25], hedgehog: [488, 470, 1.3] }, EYES = { owl: [208, 130, 15, "#ffe9a0"], fox: [330, 288, 11, "#ffd06a"], hare: [160, 335, 12, "#f4c49a"], hedgehog: [488, 423, 8, "#fff0c0"] };
back("window", P.parlour); put("window", "dark", "outside dark", P.outside(false), X, Y); put("window", "lit", "outside lit", P.outside(true), X, Y, 1, { opacity: 0 });
for (const [n, [x, y, k]] of Object.entries(WHO)) put("window", n, n, C[n], X + x, Y + y, k, { opacity: 0 });
for (const [n, [x, y, r, c]] of Object.entries(EYES)) put("window", "eyes." + n, "eyes " + n, P.eyes(r, c), X + x, Y + y);
put("window", "sill", "sill", P.sill, X, Y + P.WIN.h); put("window", "left", "shutter left", P.shutter(1), X - 4, Y - 4, 0.985); put("window", "right", "shutter right", P.shutter(-1), X + P.WIN.w + 4, Y - 4, 0.985);
moonParts("window", 172, 664, 108, ["open", "glad"], TEAS); put("window", "badger", "badger listen", C.badger("listen"), 392, 800, 1.02); put("window", "awake", "badger stand", C.badger("stand"), 392, 800, 1.02, { visible: false });
say("window", "a", "Something was scratching outside. Badger put down her cup and listened.", 118, { width: 320 });
say("window", "b", "It was everybody. With no moon in the sky, nobody could find the way to bed.", 288, { width: 320 });
act("window", "OPEN THE SHUTTERS", 206, 262); nav("window");

// 5 The hill
const ORDER = ["fox", "hare", "hedgehog", "owl"], K = 0.76, BASE = [716, 756], SPOT = { fox: [226, 772], hare: [404, 748], hedgehog: [940, 748], owl: [1100, 618] };
back("hill", P.hill); for (const t of TEAS) put("hill", "glow." + t, "glow " + t, P.glow(C.TEAS[t].glow), 0, 0, 1, { light: true });
put("hill", "badger", "badger up", C.badgerUp, ...BASE, K); for (const n of ORDER) put("hill", n, n, C[n], ...SPOT[n], K);
moonParts("hill", 560, 726, 60, ["open", "glad"], TEAS);
say("hill", "a", "“We had better put it back,” said Badger. So they all went up the hill, and the sky was still a long way off.", 128, { width: 430 });
say("hill", "b", "They stood on Badger, and on each other, and the moon climbed up to the top.", 272, { width: 410 });
act("hill", "CALL THE NEXT ONE", 230, 250); nav("hill");

// 6 The sky
const FOOT = [650, 668], TK = 0.4;
back("sky", (s) => P.valley(s, h)); for (const t of TEAS) put("sky", "lit." + t, "valley " + t, full((s) => P.valley(s, h, P.LIT[t])), 0, 0, 1, { opacity: 0 });
for (const t of TEAS) put("sky", "glow." + t, "glow " + t, P.glow(C.TEAS[t].glow), 0, 0, 1, { light: true });
put("sky", "badger", "badger up", C.badgerUp, ...FOOT, TK); for (const n of ORDER) put("sky", n, n, C[n], ...FOOT, TK); moonParts("sky", 0, 0, 40, ["open", "glad", "shut"], TEAS);
say("sky", "a", "“Thank you for the tea,” said the moon. It was the first thing it had said all night.", 100, { width: 400 });
say("sky", "b", "Then up it went, and the whole valley could see the way home.", 214, { width: 380 });
act("sky", "LET THE MOON GO", 220, 200); nav("sky");

// Where a finger or a mouse presses, a ring of chalk.
let ring; if (!PRINT) { const l = stage.layer({ w: 90, h: 90, seed: "ring" }); l.stroke(arc(45, 45, 30, 30, 0.2, 6.1), { color: "#fff6da", width: 7, tooth: 0.6, seed: "ring" }); ring = top.sprite(l, { anchor: [45, 45], opacity: 0 }); }

const fresh = (page = 0) => ({ page, from: null, turn: 1, t: 0, ready: PRINT, wet: 1, tea: "rosehip", order: ORDER, px: 0, py: 0, touch: 0, bump: 0, auto: false, pull: 0, clean: MUD.map(() => 1), rub: noRub, cx: 420, cy: 640, sip: 0, open: 0, called: [], hops: {}, climb: 0, go: 0, after: 0 });
const DONE = { cover: (w) => w.ready, well: (w) => w.pull >= 1, step: (w) => w.clean.every((c) => c <= 0), kitchen: (w) => w.sip >= 1, window: (w) => w.open >= 1, hill: (w) => w.climb >= 1, sky: (w) => w.go >= 1 };
const finished = (page) => Object.assign(fresh(page), { t: 40, after: 9, pull: 1, clean: MUD.map(() => 0), sip: 1, open: 1, called: [...ORDER], hops: Object.fromEntries(ORDER.map((n) => [n, 1])), climb: 1, go: 1, cx: 330, cy: 610 });
const near = (p, x, y, r) => Math.hypot(p.x - x, p.y - y) < r;

/** Start each page from its beginning, but keep the tea. */
const reset = (w, page) => { const { tea, order } = w; Object.assign(w, fresh(page), { tea, order, ready: true, wet: 0 }); };
const goTo = (w, page) => { const from = w.page; reset(w, page); w.from = from; w.turn = 0; };

const RULES = {
  cover() {},
  well(w, input, dt, p, use) {
    if (use) w.auto = true;
    if (p.down && p.x > 440 && p.x < 1060 && p.y > 200) w.pull += Math.max(0, p.dy) / 380;
    if (input.held("use") || w.auto) w.pull += dt / 2.6;
    w.pull = clamp(w.pull);
  },
  step(w, input, dt, p, use) {
    if (use) w.auto = true;
    if (p.down && Math.hypot(p.dx, p.dy) > 0) MUD.forEach(([x, y], i) => { if (near(p, STEP[0] + x, STEP[1] + y, 74)) w.clean[i] = Math.max(0, w.clean[i] - Math.min(40, Math.hypot(p.dx, p.dy)) / 150); });
    let to = [330, 640];
    if (p.down) { to = [p.x, p.y]; w.auto = false; }
    else if (w.auto) { const i = w.clean.findIndex((c) => c > 0); if (i >= 0) { const [x, y] = MUD[i]; to = [STEP[0] + x + Math.sin(w.t * 15) * 34, STEP[1] + y + Math.cos(w.t * 11) * 10]; if (Math.hypot(w.cx - STEP[0] - x, w.cy - STEP[1] - y) < 60) w.clean[i] = Math.max(0, w.clean[i] - dt * 2.6); } }
    const k = Math.min(1, dt * 14); w.cx += (to[0] - w.cx) * k; w.cy += (to[1] - w.cy) * k;
  },
  kitchen(w, input, dt, p) {
    if (!w.auto) TEAS.forEach((t, i) => { if (input.pressed(t) || (p.pressed && Math.abs(p.x - CUPS[i]) < 90 && p.y > 610 && p.y < 760)) { w.tea = t; w.auto = true; } });
    if (w.auto) w.sip = clamp(w.sip + dt / 3.5);
  },
  window(w, input, dt, p, use) {
    if (use || (p.pressed && p.x > X - 60 && p.x < X + P.WIN.w + 60 && p.y > Y - 40 && p.y < Y + P.WIN.h + 40)) w.auto = true;
    if (w.auto) w.open = clamp(w.open + dt / 2.8);
  },
  hill(w, input, dt, p, use) {
    const free = ORDER.filter((n) => !w.called.includes(n));
    const hit = p.pressed && free.find((n) => near(p, SPOT[n][0], SPOT[n][1] - 60, 84));
    if (hit || (use && free.length)) { const n = hit || free[0]; w.called.push(n); w.hops[n] = 0; }
    for (const n of w.called) w.hops[n] = clamp(w.hops[n] + dt / 0.95);
    if (w.called.length === 4) w.order = [...w.called];
    if (w.called.length === 4 && w.called.every((n) => w.hops[n] >= 1)) w.climb = clamp(w.climb + dt / 1.3);
  },
  sky(w, input, dt, p, use) {
    if (use || (p.pressed && near(p, FOOT[0], 380, 90)) || (p.down && p.dy < -2)) w.auto = true;
    if (w.auto) w.go = clamp(w.go + dt / 4);
  },
};

function step(w, input, dt) {
  w.t += dt;
  const q = input.pointer, held = w.touch === 1 && q.down, p = { x: q.x, y: q.y, down: q.down, pressed: q.pressed, dx: held ? q.x - w.px : 0, dy: held ? q.y - w.py : 0 }; w.px = p.x; w.py = p.y; w.touch = p.down ? 1 : Math.max(0, w.touch - dt * 3);
  if (w.turn < 1) { w.turn = Math.min(1, w.turn + dt / (still ? 0.01 : 0.85)); return; }
  w.from = null; if (!w.ready) { w.ready = ready; w.wet = left; }
  const name = NAMES[w.page], use = input.pressed("use") || input.pressed("act"), was = DONE[name](w);
  if (was) w.after += dt;
  if (w.page > 0 && (input.pressed("back") || input.pressed("left"))) return goTo(w, w.page - 1);
  if (was) { const on_ = input.pressed("next") || input.pressed("right") || input.pressed("again") || (use && w.after > 0.4); if (on_) return goTo(w, w.page === LAST ? 0 : w.page + 1); }
  if (!was || name === "step") RULES[name](w, input, dt, p, use && !was);
}

// ---- show
const set = (id, o) => { const s = on[id]; if (s) Object.assign(s, o); }, size = (k) => ({ scaleX: k, scaleY: k });
const pose = (page, looks, look, x, y, r, extra = {}, turn = 0, prefix = "face.") => { for (const l of looks) set(page + "." + prefix + l, { visible: l === look, x, y, rotation: turn, ...size(r / 100), ...extra }); };
const moon = (page, teas, tea, x, y, r, turn = 0) => { for (const t of teas) set(page + ".moon." + t, { visible: t === tea, x, y, rotation: turn, ...size(r / 100) }); };
const bob = (w, speed, by, at = 0) => (still ? 0 : Math.sin(w.t * speed + at) * by), breath = (w, k, at = 0) => k * (1 + bob(w, 2.2, 0.008, at));
const blink = (w, open) => (!still && w.t % 3.7 < 0.14 ? "glad" : open);
const SHOW = {
  cover(w) { const y = 350 + bob(w, 1.1, 5), a = bob(w, 0.8, 0.02); moon("cover", ["silver"], "silver", 806, y, 192, a); pose("cover", ["shut"], "shut", 806, y, 192, {}, a); set("cover.badger", { scaleY: breath(w, 0.72) }); },
  well(w) {
    const k = w.pull, up = mix(770, 640, ease(k)), z = mix(0.55, 1, ease(part(k, 0, 0.8))), g = ease(part(k, 0.45, 1)), moving = k > 0 && k < 1, tug = moving && !still ? Math.sin(k * 40) : 0, x = WELL[0] + (moving ? Math.sin(k * 18) * 4 : 0), a = moving ? Math.sin(k * 18) * 0.03 : bob(w, 1.3, 0.015);
    set("well.bucketBack", { x, y: up, rotation: a, ...size(z) }); set("well.bucketFront", { x, y: up, rotation: a, ...size(z) }); moon("well", ["silver"], "silver", x, up - 142 * z, 92 * z, a); pose("well", ["shut"], "shut", x, up - 142 * z, 92 * z, { opacity: 0 }, a);
    [[-36, -30, 0.62], [40, 14, 0.7], [-20, 44, 0.6], [30, -52, 0.5]].forEach(([mx, my, q], i) => set("well.mud" + i, { x: x + mx * z, y: up - (142 - my) * z, ...size(q * z) }));
    set("well.rope", { x, scaleY: (up - 190 * z - 344) / 480 }); set("well.pull", { y: 306 + ((k * 420) % 24) }); set("well.coil", { ...size(mix(0.7, 1.15, k)) });
    set("well.badger", { scaleY: breath(w, 1) * (1 - 0.035 * (tug + (moving ? 1 : 0))), rotation: moving ? -0.03 - 0.02 * tug : 0 }); set("well.lit", { opacity: g }); set("well.glow", { y: up - 142, opacity: g * (0.62 + bob(w, 1.4, 0.05)) });
  },
  step(w) {
    const done = DONE.step(w), a = done ? bob(w, 1.6, 0.03) : bob(w, 1.6, 0.01), y = STEP[1] - (done ? Math.abs(bob(w, 3, 5)) : 0); moon("step", ["silver"], "silver", STEP[0], y, 172, a); pose("step", ["open", "glad"], done && w.after < 1.6 && w.after > 0.1 ? "glad" : blink(w, "open"), STEP[0], y, 172, {}, a);
    w.clean.forEach((c, i) => set("step.mud" + i, { opacity: ease(c), ...size(MUD[i][2] * mix(0.8, 1, c)) })); set("step.cloth", { x: w.cx, y: w.cy, rotation: Math.sin((w.cx + w.cy) * 0.02) * 0.14 }); set("step.badger", { scaleY: breath(w, 1.25) });
  },
  kitchen(w) {
    const k = w.sip, i = TEAS.indexOf(w.tea), take = ease(part(k, 0, 0.22)), give = ease(part(k, 0.8, 1)), lean = ease(part(k, 0.2, 0.34)) * (1 - ease(part(k, 0.72, 0.84))), at = w.auto || k > 0, x = SEAT[0], y = SEAT[1] + lean * 26 + bob(w, 1.6, 3), look = k > 0.26 && k < 0.76 ? "sip" : k >= 0.8 ? "glad" : blink(w, "open");
    moon("kitchen", ["silver"], at ? "" : "silver", x, y, 132); pose("kitchen", ["open", "sip", "glad"], "", x, y, 132);
    for (const t of TEAS) { const s = on["kitchen.soak." + t]; if (!s) continue; s.visible = at && t === w.tea; if (s.visible) { s.x = x; s.y = y; const v = ease(part(k, 0.3, 0.86)); if (s.shown !== v) soaks[t].show(v), (s.shown = v); } }
    pose("kitchen", ["open", "sip", "glad"], look, x, y, 132, {}, 0, "over.");
    TEAS.forEach((t, n) => { const mine = at && n === i, out = mine ? take * (1 - give) : 0, cx = mix(CUPS[n], x - 8, out), cy = 740 - out * 92 - Math.sin(Math.PI * part(k, 0, 0.22)) * (mine ? 20 : 0); set("kitchen.cup." + t, { x: cx, y: cy, rotation: mine ? -lean * 0.12 : 0 }); if (sheets.has("empty " + t)) set("kitchen.cup." + t, { layer: sheets.get((mine && k > 0.6 ? "empty " : "cup ") + t) }); set("kitchen.steam." + t, { x: cx, y: cy - 92 + bob(w, 1.5, 4, n), scaleX: 0.8 + bob(w, 1.9, 0.1, n * 2), opacity: mine && k > 0.6 ? 0 : 0.75 - (still ? 0 : 0.2 * Math.sin(w.t * 1.2 + n)) }); });
    set("kitchen.badger", { scaleY: breath(w, 1.12) });
  },
  window(w) {
    const k = w.open, turn = ease(part(k, 0, 0.42)), g = ease(part(k, 0.6, 1)), s = Math.cos(turn * Math.PI * 0.62) * 0.985; set("window.left", { scaleX: s }); set("window.right", { scaleX: s }); set("window.lit", { opacity: g });
    ORDER.forEach((n, i) => { const b = EYES[n], e = !still && (w.t + i * 1.3) % 3.1 < 0.12 ? 0.1 : 1; set("window." + n, { opacity: g, scaleY: breath(w, WHO[n][2], i) }); set("window.eyes." + n, { opacity: 1 - ease(part(k, 0.62, 0.85)), scaleY: e, y: Y + b[1] }); });
    const mx = 172, my = 664 + bob(w, 1.5, 3); moon("window", TEAS, w.tea, mx, my, 108); pose("window", ["open", "glad"], k >= 1 && w.after < 1.4 ? "glad" : blink(w, "open"), mx, my, 108); set("window.badger", { visible: k === 0, scaleY: breath(w, 1.02) }); set("window.awake", { visible: k > 0, scaleY: breath(w, 1.02) });
  },
  hill(w) {
    let y = BASE[1] - C.HEIGHT.badger * K * 0.98; const sway = (at) => bob(w, 1.7, (BASE[1] - at) * 0.012), foot = {};
    for (const n of w.called) { foot[n] = y; y -= C.HEIGHT[n] * K; }
    set("hill.badger", { scaleY: K * (1 - 0.02 * w.called.filter((n) => w.hops[n] > 0.85).length * 0.4) });
    const newest = w.called.at(-1);
    ORDER.forEach((n, i) => { const [sx, sy] = SPOT[n]; if (!w.called.includes(n)) { set("hill." + n, { x: sx, y: sy, rotation: 0, ...size(K), scaleY: breath(w, K, i) }); return; }
      const v = w.hops[n], crouch = part(v, 0, 0.18), f = part(v, 0.18, 0.84), land = part(v, 0.84, 1), e = f * f * (3 - 2 * f), squash = f === 0 ? 1 - 0.16 * Math.sin(crouch * Math.PI / 2) : land > 0 && land < 1 ? 1 - 0.13 * Math.sin(land * Math.PI) : f < 1 ? 1.07 : 1, x = mix(sx, BASE[0], e) + sway(foot[n]) * e, yy = mix(sy, foot[n], e) - Math.sin(f * Math.PI) * 90; set("hill." + n, { x, y: yy, rotation: f < 1 ? Math.sin(f * Math.PI) * (sx < BASE[0] ? 0.16 : -0.16) : sway(foot[n]) * 0.002, scaleX: K * (2 - squash), scaleY: K * squash }); });
    const e = ease(w.climb), my = mix(712, y - 48, e), mx = mix(560, BASE[0], ease(part(w.climb, 0.35, 1))) - Math.sin(e * Math.PI) * 60 + sway(my) * e; moon("hill", TEAS, w.tea, mx, my, 52); pose("hill", ["open", "glad"], w.climb >= 1 ? "glad" : blink(w, "open"), mx, my, 52);
    for (const t of TEAS) set("hill.glow." + t, { visible: t === w.tea, x: mx, y: my, opacity: 0.6 + bob(w, 1.3, 0.05), ...size(1.05) }); void newest;
  },
  sky(w) {
    let y = FOOT[1] - C.HEIGHT.badger * TK * 0.98; const g = ease(part(w.go, 0.25, 1)), order = w.order;
    set("sky.badger", { scaleY: breath(w, TK) }); order.forEach((n, i) => { const v = w.go > 0 && !still ? Math.abs(Math.sin(w.t * 5 + i)) * 4 * (w.go < 1 ? 1 : 0) : 0; set("sky." + n, { x: FOOT[0] + bob(w, 1.7, 1.2 + i * 0.7), y: y - v }); y -= C.HEIGHT[n] * TK; });
    const e = ease(w.go), mx = mix(FOOT[0], 790, e) + Math.sin(e * Math.PI) * 46 + bob(w, 1.7, 3) * (1 - e), my = mix(y - 34, 226, e) + bob(w, 0.9, 4) * e, r = mix(38, 124, e); moon("sky", TEAS, w.tea, mx, my, r); pose("sky", ["open", "glad", "shut"], w.go >= 1 ? "shut" : w.go > 0 ? "glad" : blink(w, "open"), mx, my, r);
    for (const t of TEAS) { set("sky.lit." + t, { visible: t === w.tea, opacity: g }); set("sky.glow." + t, { visible: t === w.tea, x: mx, y: my, opacity: 0.55, ...size(mix(0.6, 1.25, e)) }); }
  },
};
const AFTER = { well: "b", step: "b", window: "b", hill: "b", sky: "b" };
function present(w) {
  const name = NAMES[w.page], shown = [w.page, ...(w.from === null ? [] : [w.from])], done = DONE[name](w);
  SHOW[name](w); if (w.from !== null && w.from !== w.page) SHOW[NAMES[w.from]](Object.assign(finished(w.from), { tea: w.tea, order: w.order, called: [...w.order], t: w.t }));
  for (const [key, o] of Object.entries(words)) {
    const [page, id] = key.split("."), i = NAMES.indexOf(page), here = i === w.page, fin = here ? done : true, late = here ? (PRINT ? 1 : ease(w.after / 0.6)) : 1;
    let see = shown.includes(i), k = 1;
    if (id === "next" || id === "again") { see &&= fin && (page !== "cover" || w.ready); k = page === "cover" ? 1 : late; }
    else if (id === "act") see &&= !fin && !(here && w.auto && page !== "hill") && !(here && page === "hill" && w.called.length === 4);
    else if (id === "wait") see &&= !w.ready;
    else if (id === AFTER[page]) { see &&= fin; k = late; }
    else if (TEAS.includes(id)) see &&= !fin && !(here && w.auto);
    else if (id.startsWith("say-")) { see &&= fin && id === "say-" + w.tea; k = late; }
    if (o.visible !== see) o.visible = see; o.sprite.opacity = k;
    if (id === "next" || id === "again") { const b = here && !still ? 1 + Math.sin(w.t * 3) * 0.02 : 1; o.sprite.scaleX = o.sprite.scaleY = b; }
  }
  if (ring) { ring.x = w.px; ring.y = w.py; ring.opacity = w.touch * 0.9; ring.scaleX = ring.scaleY = 1.35 - w.touch * 0.35; }
  book.view({ scene: name, from: w.from === null ? null : NAMES[w.from], progress: ease(w.turn), by: "wipe" });
}
const book = scenes(stage, Object.fromEntries(NAMES.map((n) => [n, { planes: [planes[n]] }])));

let ready = PRINT, left = 1;
const mine = PRINT ? jobs.filter(([page]) => page === NAMES[SETUP.page]) : jobs, first = mine.filter(([page]) => PRINT || page === "cover"), rest = mine.filter((j) => !first.includes(j));
for (const [, paint] of first) paint();
const whole = globalThis.__daubwrightCapture || SETUP.whole || PRINT; if (whole) { for (const [, paint] of rest) paint(); ready = true; }
stage.world({
  state: PRINT ? finished(SETUP.page) : fresh(),
  actions: { use: ["Space", "Enter"], act: ["button:act"], next: ["button:next"], again: ["button:again"], back: ["button:back"], left: ["ArrowLeft"], right: ["ArrowRight"], rosehip: ["Digit1", "Numpad1", "button:rosehip"], mint: ["Digit2", "Numpad2", "button:mint"], honey: ["Digit3", "Numpad3", "button:honey"], point: ["pointer"] },
  step, present,
  report: (w) => ({ page: NAMES[w.page], done: DONE[NAMES[w.page]](w), tea: w.tea, pull: +w.pull.toFixed(2), mud: +w.clean.reduce((a, b) => a + b, 0).toFixed(2), open: +w.open.toFixed(2), called: w.called.length, go: +w.go.toFixed(2) }),
});
if (!whole) { for (const [i, [, paint]] of rest.entries()) { await new Promise((r) => setTimeout(r, 12)); paint(); left = 1 - (i + 1) / rest.length; } ready = true; }
