// Jurassic Pond. Every drawing is painted once with the engine; the film only moves the drawings and the camera.
import { createStage, makeRng, place } from "./engine/index.js";
import { hand } from "./engine/hand.js";
import { art, WIRES } from "./art.js";
import { CUTS, FPS, SECONDS, frame } from "./story.js";
const q = new URLSearchParams(location.search), ROUGH = q.has("rough"), W = 1920, H = 1080, RX = 200, D = Math.PI / 180;
const stage = await createStage({ width: W, height: H, scale: ROUGH ? 0.34 : 1, seed: "jurassic pond", paper: "#0a1a17" }), painted = hand(stage);
const one = (c) => (Array.isArray(c) ? c[0] : c), fill = (s, sh, c, o = {}) => s.wash(sh, { color: one(c), patches: 0, mottle: 0, family: 0, ...o }), line = (s, sh, c, w = 5) => s.stroke(sh, { color: one(c), width: w, tooth: 0 });
const flat = { rough: true, ground: (s, sh, c) => fill(s, sh, c), brush() {}, sweep() {}, model: (s, sh, o) => fill(s, sh, o.coat), edge: (s, sh, c) => line(s, sh, c), thing: (s, sh, c) => fill(s, sh, c), rub: (s, sh, c) => fill(s, sh, c, { opacity: 0.3 }), light: (s, sh, c) => fill(s, sh, c, { opacity: 0.5 }), subject: (s, sh, o) => { fill(s, sh, o.color); line(s, sh, o.line, 4); }, loose: (s, l, c, o) => line(s, l, c, o?.width), letters: (s, w, o) => painted.letters(s, w, o) }, h = ROUGH ? flat : painted;

const layers = new Map();
/** One painted drawing, made the first time it is asked for. */
function drawing(name, p = {}) { const id = name + JSON.stringify(p); if (!layers.has(id)) { const { box: [x0, y0, x1, y1], k, paint } = art[name], l = stage.layer({ w: (x1 - x0) * k, h: (y1 - y0) * k, seed: name }), K = (sh) => place(sh.pts && !sh.closed && sh.closed !== false ? { ...sh, closed: false } : sh, { scale: k }); paint(l.view({ x: -x0 * k, y: -y0 * k }), h, K, p); layers.set(id, { l, k, anchor: [-x0 * k, -y0 * k] }); } return layers.get(id); }
const plane = (name, depth, parallax = 1) => { const p = stage.plane(name, { depth, parallax, area: { x: 0, y: 0, w: 16, h: 16 } }); return Object.assign(p, { par: parallax }); };
/** A thing on a plane that can show any of its drawings. */
function thing(pl, name, variants = [{}]) { const all = new Map(variants.map((p) => { const d = drawing(name, p); return [JSON.stringify(p), { d, sp: pl.sprite(d.l, { anchor: d.anchor, visible: false }) }]; })), ref = [RX - W / 2, -400 - H / 2];
  return (p, x, y, { r = 0, s = 1, sx = s, sy = s, o = 1, light = false, pivot: [px, py] = [0, 0] } = {}) => { for (const [id, { d, sp }] of all) { const on = p && id === JSON.stringify(p) && o > 0.003; sp.visible = !!on; if (on) Object.assign(sp, { anchor: [d.anchor[0] + px * d.k, d.anchor[1] + py * d.k], x: x - ref[0] * (1 - pl.par), y: y - ref[1] * (1 - pl.par), rotation: r * D, scaleX: sx / d.k, scaleY: sy / d.k, opacity: Math.min(1, o), light }); } }; }
const many = (n, pl, name, v) => Array.from({ length: n }, () => thing(pl, name, v)), X = {};

const far = plane("sky", 0, 0.25), lakeP = plane("lake", 1, 0.5), back = plane("jungle", 2, 0.8), land = plane("land", 3), wet = plane("far rain", 4, 0), giantP = plane("giant", 5), front = plane("near trees", 6), beamP = plane("beam", 7), carP = plane("car", 8), rainP = plane("rain", 9, 0), leafP = plane("leaves", 10, 1.35), words = plane("title", 11, 0);
X.sky = thing(far, "sky"); X.lake = thing(lakeP, "lake");
const SOAK = [[-900, 330, 0.72, -1, { towel: 1 }], [900, 260, 0.64, 1, {}], [-430, 150, 0.42, 1, {}], [60, 150, 0.36, -1, { only: 1 }]].sort((a, b) => a[1] - b[1]); X.soak = SOAK.map((q) => thing(lakeP, "soaker", [q[4]]));
X.steam = many(12, lakeP, "steam", [{ v: 0 }]); X.steam2 = many(5, back, "steam", [{ v: 1 }]);
X.wallL = thing(back, "wallL"); X.wallR = thing(back, "wallR"); X.ground = thing(land, "ground"); X.posts = many(5, land, "post"); const SAG = [0, 9, 40, 100, 180, 260, 300].map((sag) => ({ sag })); X.wires = Array.from({ length: 5 }, () => WIRES.map(() => thing(land, "wire", SAG)));
X.treeL = thing(back, "tree", [{ side: "L", lit: 1 }]); X.farRain = Array.from({ length: 34 }, (_, i) => thing(wet, "rain", [{ v: i % 3, far: 1 }]));
X.legsFar = [thing(giantP, "legH", [{ far: 1 }]), thing(giantP, "legF", [{ far: 1 }])]; X.legsNear = [thing(giantP, "legH", [{}]), thing(giantP, "legF", [{}])]; X.body = thing(giantP, "body"); X.head = thing(giantP, "head"); X.lid = thing(giantP, "lid", [{ shut: 0 }, { shut: 1 }]); X.hole = thing(giantP, "nostril"); X.tail = thing(giantP, "tail", [0, 1, 2].map((v) => ({ v: v - 1 }))); X.dark = thing(giantP, "dark"); X.paw = many(2, giantP, "paw");
X.backDrops = many(12, giantP, "drop", [{ v: 0 }, { v: 1 }]); X.treeR = thing(front, "tree", [{ side: "R", lit: 1 }]); X.puffs = many(4, front, "splash", [{ v: 0 }, { v: 1 }, { v: 2 }]);
X.beam = thing(beamP, "beam"); X.glow = thing(beamP, "glow");
const looks = [[1, 0.2], [0.9, 0.9], [1, 0], [0.9, -0.9], [1, -0.2], [1, 0.7], [-0.2, -1]], FACES = [{ m: "calm", l: [1, 0.2] }, ...looks.map((l) => ({ m: "wide", l })), { m: "puff", l: [1, 0] }, { m: "glad", l: [1, 0] }];
X.carBack = thing(carP, "carBack"); X.tort = thing(carP, "tort", FACES); X.shell = thing(carP, "shell"); X.earFar = thing(carP, "ear", [{ far: 1 }]); X.hare = thing(carP, "hare", FACES); X.ear = thing(carP, "ear", [{}]); X.hen = thing(carP, "hen", FACES); X.wing = thing(carP, "wing"); X.arm = thing(carP, "arm"); X.car = thing(carP, "car");
X.cup = thing(carP, "cup", [{ full: true }]); X.cupLow = thing(carP, "cupLow", [{ full: true }, { full: false }]); X.rings = many(8, carP, "ring"); X.wisp = thing(carP, "wisp", [-1, 0, 1].map((v) => ({ v }))); const TONGUE = Array.from({ length: 7 }, (_, i) => ({ at: [-62 * i / 6, 56 * i / 6].map(Math.round) })); X.tongue = thing(carP, "tongue", TONGUE); X.spray = thing(carP, "spray", [{ v: 0 }, { v: 1 }, { v: 2 }]); X.hat = thing(carP, "hat"); X.air = thing(carP, "air"); X.drops = many(26, carP, "drop", [{ v: 0 }, { v: 1 }]);
X.rain = Array.from({ length: 30 }, (_, i) => thing(rainP, "rain", [{ v: i % 4 }])); X.leaves = [0, 1].map((v) => thing(leafP, "leaves", [{ v }])); X.words = [thing(words, "title1"), thing(words, "title2")];

function update(time) {
  const F = frame(time.frame), { t, cam, giant: G, crew: C, shake: j } = F, wind = Math.sin(t * 0.9), S0 = {}, on = (v, p = S0) => (v ? p : null), c = F.crane;
  stage.camera.x = cam.x - W / 2; stage.camera.y = cam.y - H / 2; stage.camera.zoom = cam.z;
  const fixed = (x, y) => [x + (RX - W / 2), y + (-400 - H / 2)];   // a point of the screen, for planes that do not move
  X.sky(S0, 0, -c * 60); X.lake(S0, 0, -560 - c * 250);
  SOAK.forEach(([x, y, s, m], i) => X.soak[i](SOAK[i][4], x, -560 - c * 250 + y + Math.sin(t * 0.8 + i) * 4, { sx: s * m, sy: s, o: Math.min(1, c * 4) }));
  X.steam.forEach((put, i) => { const r = makeRng("s" + i), u = (t * 0.11 + r()) % 1; put({ v: 0 }, r.range(-1500, 1900) + u * 130, -560 - c * 250 + r.range(20, 420) - u * 260, { s: 0.55 + u * 0.8, o: Math.sin(u * Math.PI) * (0.75 - c * 0.35) }); });
  const drop = c * 1060; X.wallL(S0, -c * 90, 40 + drop + j * 5, { r: wind * 0.25 }); X.wallR(S0, c * 60, 40 + drop + j * 5, { r: -wind * 0.25 });
  X.steam2.forEach((put, i) => { const r = makeRng("g" + i), u = (t * 0.16 + r()) % 1; put({ v: 1 }, 760 + r.range(-160, 200), -200 - u * 560, { s: 0.7 + u * 0.7, o: Math.sin(u * Math.PI) * F.part * (1 - c) * 0.8 }); });
  X.ground(S0, 0, 0); const POST = [-1560, -520, 520]; POST.forEach((x, i) => X.posts[i](S0, x, -58, { r: Math.sin(t * 30) * j * 0.3 })); X.posts[3](S0, 2600, -58); X.posts[4](S0, 1560, -58);
  X.wires.forEach((set, k) => set.forEach((put, i) => { const x = [-1560, -520, 520, 1560, -2600][k]; const w = F.wires[i], sag = SAG[Math.min(6, w)]; put(sag, x, -58 + WIRES[i] + (w > 1 ? Math.min(1, (w - 1) / 5) * 0 : j * 6 * Math.sin(t * 60 + i))); }));
  X.treeL(on(1, { side: "L", lit: 1 }), 700 - F.part * 330 - c * 300, -50 + c * 1150, { r: -F.part * 13 + wind * 0.5 - j * 1.2 }); X.treeR({ side: "R", lit: 1 }, 1290 + F.part * 560 + c * 900, -40, { r: F.part * 11 - wind * 0.5 + j * 1.2, s: 1.06 });
  const g = G.shown; [["H", 1, 0], ["F", 1, 1]].forEach(([k, , i]) => { const l = G.legs.find((q) => q.kind === k && q.far), n = G.legs.find((q) => q.kind === k && !q.far); X.legsFar[i](on(g, { far: 1 }), l.x + 40, -560 + l.y - 26, { r: l.r / D, pivot: [40, -560] }); X.legsNear[i](on(g), n.x + 40, -560 + n.y, { r: n.r / D, pivot: [40, -560] }); });
  X.body(on(g), G.body.x, G.body.y, { r: G.body.r }); X.head(on(g), G.head.x, G.head.y, { r: G.head.r, pivot: [60, -820] }); X.lid(on(g && G.lid, { shut: G.lid - 1 }), ...G.eye, { r: G.head.r }); X.hole(on(g), ...G.nose, { r: G.head.r, s: G.hole });
  X.tail(on(F.tail >= 0, { v: F.tail - 1 }), G.nose[0] - 2, G.nose[1] + 4, { r: G.head.r * 0.4 }); X.dark(on(g && G.dark > 0), G.body.x, G.body.y, { o: G.dark }); X.paw[0](on(G.lying > 0.5), G.body.x + 60, 14, { o: (G.lying - 0.5) * 2 }); X.paw[1](on(G.lying > 0.5), G.body.x + 1180, 10, { s: 1.15, o: (G.lying - 0.5) * 2 });
  X.backDrops.forEach((put, i) => { const r = makeRng("b" + i + Math.floor(t * 3.2 + i * 0.37)), u = (t * 3.2 + i * 0.37) % 1, x = r.range(0, 1400), y = -1090 - 46 * Math.sin((x / 1400) * Math.PI) + Math.max(0, x - 1100) * 0.55; put(on(g && G.dark < 0.3 && u < 0.6, { v: u < 0.3 ? 0 : 1 }), G.body.x + x, G.body.y + y, { s: 1.2 }); });
  X.puffs.forEach((put, i) => { const p = F.puffs[i]; put(on(p, { v: p?.v }), p?.x ?? 0, p?.far ? -26 : 4, { s: 0.9 }); });
  X.beam(S0, 0, C.hop, { light: true, o: 0.93 + Math.sin(t * 11) * 0.02 }); X.glow(S0, 340, -168 + C.hop, { light: true, s: 1.1 });
  // car and crew
  const car = { r: j * 0.9 }, up = C.hop, face = { m: C.mood, l: C.mood === "puff" || C.mood === "glad" ? [1, 0] : C.look }, L = C.lean; X.carBack(S0, 0, up, car); X.car(S0, 0, up, car);
  const tk = C.tuck; X.tort(face, -204 + L * 1.2 - tk * 44, -276 + up + tk * 92 + C.sway * 2, { r: L * 0.7 - tk * 10 }); X.shell(S0, -232, -150 + up, { r: L * 0.4 });
  const hx = -104, hy = -178 + up * 1.2, hr = L * 1.1 + C.sway * 0.8, turn = (x, y, r) => [hx + x * Math.cos(r * D) - y * Math.sin(r * D), hy + x * Math.sin(r * D) + y * Math.cos(r * D)]; X.earFar({ far: 1 }, ...turn(8, -160, hr), { r: hr + C.ears * 0.85 + 10 }); X.hare(face, hx, hy, { r: hr, sy: 1 + C.pull * 0.05 }); X.ear(S0, ...turn(-14, -158, hr), { r: hr + C.ears - 6 }); X.arm(on(C.palm > 0.02), hx + 16, hy - 48, { r: -62 * C.palm + 20 + Math.sin(t * 5) * 3 });
  const nx = 40, ny = -178 + up * 1.35, nr = L + C.sway * 0.7 + C.pull * 2; X.hen(face, nx, ny, { r: nr, sy: 1 + C.pull * 0.06 }); X.wing(S0, nx - 26 * (1 - C.wing) - 22 * C.wing, ny - 50 - 50 * C.wing, { r: C.wing ? -62 : 34 - C.blown * 120 + C.pull * -30 + Math.sin(t * 2.6) * 2, s: C.wing ? 1 : 0.85 });
  const free = !F.hat.on ? null : S0, stuck = t < 13.6 || t > 17.35, a = (nr * Math.PI) / 180; X.hat(free, F.hat.x + (stuck ? (nx - 40) + 190 * Math.sin(a) : 0), F.hat.y + (stuck ? up * 0.35 + 190 * (1 - Math.cos(a)) : 0), { r: F.hat.r + (stuck ? nr : 0), s: F.hat.s });
  const close = F.shot === 1; X.cup(on(close, { full: true }), F.cup.x, F.cup.y, { r: F.cup.r }); X.cupLow(on(!close, { full: F.full }), F.cup.x, F.cup.y, { r: F.cup.r });
  X.rings.forEach((put, i) => { const r = F.rings[i]; put(on(r), F.cup.x, F.cup.y - 21, { s: 0.12 + 0.83 * (r?.q ?? 0), o: Math.sin((r?.q ?? 0) * Math.PI) ** 0.6 * (r?.k ?? 0) }); });
  X.wisp(on(F.full, { v: Math.floor(t * 4) % 3 - 1 }), F.cup.x, F.cup.y - 30, { o: 0.75, s: 0.9, r: C.pull * 40 }); const ti = Math.round(F.tongue * 6); X.tongue(on(ti > 0, TONGUE[ti]), G.lip[0], G.lip[1], {});
  X.spray(on(F.spray >= 0, { v: F.spray }), G.nose[0], G.nose[1], { r: -8 }); X.air(on(F.suck > 0.15), G.nose[0] - 8 + ((t * 160) % 40), G.nose[1] + 10, { o: F.suck * 0.8 });
  // rain
  const lay = G.lying, sc = [1, 1.9, 0.85, 1.15, 0.85][F.shot], drift = (put, i, v, n, far) => { const r = makeRng((far ? "f" : "n") + i), sp = far ? 1150 : 1900, Lx = W + 500, Ly = H + 700, y = ((r() * Ly + t * sp) % Ly) - 350, x = ((((r() * Lx - t * sp * 0.26) % Lx) + Lx) % Lx) - 250, wx = (x - W / 2) / cam.z + cam.x, wy = (y - H / 2) / cam.z + cam.y, dry = !far && lay > 0 && wx > -560 && wx < 1050 && wy > -800 ? 1 - lay : 1; put(v, ...fixed(x, y), { s: sc * r.range(0.8, 1.15), o: (far ? 0.75 : 0.8) * dry }); };
  X.farRain.forEach((put, i) => drift(put, i, { v: i % 3, far: 1 }, 34, true)); X.rain.forEach((put, i) => drift(put, i, { v: i % 4 }, 30, false));
  X.drops.forEach((put, i) => { const n = t * 3.4 + i * 0.29, r = makeRng("d" + i + Math.floor(n)), u = n % 1, onCar = i < 6, x = onCar ? r.range(-320, 300) : r.range(-1500, 2100), y = onCar ? (x > 120 ? -212 : -200) : r.range(-40, 260), dry = lay > 0.3 && x > -560 && x < 1050 && y < 60; put(on(u < 0.6 && !dry && !(close && !onCar), { v: u < 0.3 ? 0 : 1 }), x, y, { s: onCar ? 0.55 : 0.8 + y / 500 }); });
  const lv = F.shot === 1 ? 0 : 1; X.leaves[0](on(lv, { v: 0 }), cam.x - 1020 / cam.z - 60 + wind * 8, cam.y + 560 / cam.z, { s: 0.75 / cam.z ** 0.8, r: 14 + wind * 1.2 }); X.leaves[1](on(lv, { v: 1 }), cam.x + 1050 / cam.z + 60 - wind * 8, cam.y + 600 / cam.z, { s: 0.7 / cam.z ** 0.8, r: -16 - wind });
  X.words[0](on(F.title[0] > 0), ...fixed(210, 70 + (1 - F.title[0]) * 24), { o: F.title[0] }); X.words[1](on(F.title[1] > 0), ...fixed(1190, 70 + (1 - F.title[1]) * 24), { o: F.title[1] });
}
stage.loop({ seconds: SECONDS, fps: FPS, once: true, joins: CUTS, update }).play();
