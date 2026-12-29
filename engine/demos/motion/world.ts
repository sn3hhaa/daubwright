import { speech, blob, button, createStage, curve, ellipse, meet, noRub, rub, scenes, slide, type Rub, type Solid } from "../../src/index.ts";
import type { Collider } from "../../src/types.ts";
import { keeper } from "./animals.ts";
import { coral, cream, ground, line } from "./hand.ts";

// Under the bed, where everything lost ends up: matches for lamp posts, odd socks for rocks, a watch as big as the moon.
const width = 960, height = 600, LONG = 1760, FLOOR = 478, POSTS = [560, 1010, 1470], ROCKS = [770, 1230], MOON = { x: 700, y: 118, r: 58 };
const stage = await createStage({ width, height, seed: "under-the-bed", paper: "#fbf0e0" });

const place = (name: string, night: boolean) => {
  const wide = Math.round(width + (LONG - width) * 0.35), air = stage.plane(name + " air", { depth: 0, parallax: 0 }), far = stage.plane(name + " far", { depth: 1, parallax: 0.35, area: { x: 0, y: 0, w: wide, h: height } }), near = stage.plane(name + " near", { depth: 2, area: { x: 0, y: 0, w: LONG, h: 240 } });
  near.y = 372;
  ground(air, { x: 10, y: 10, w: width - 20, h: 420, seed: name + "wall", ...(night ? { base: ["#3b4a72", "#4d5c84", "#62709a"], lobes: [["#2f3d63", "#3b4a72"], ["#6d6496", "#857cab"], ["#5f7590", "#7a8ea6"]], chalk: ["#c9d3ea", "#8f86c0"], lines: ["#f0909d", "#e8dcc8"] } : { base: ["#d5c3ae", "#e0d2bf", "#ebe0d0"], lobes: [["#c4ae98", "#d5c3ae"], ["#c9b8cc", "#d8ccd8"], ["#efe2ce", "#f7eedf"], ["#a9b6bf", "#bfc8cc"]], chalk: [cream, "#d98a78"], lines: ["#e58a7c", cream] }) });
  // The blanket hangs over the edge above, and two bed legs stand like towers.
  const hem = blob([[-20, -30, 1], [wide + 20, -30, 1], [wide + 20, 66], [wide * 0.86, 92], [wide * 0.7, 62], [wide * 0.52, 88], [wide * 0.36, 58], [wide * 0.18, 86], [-20, 60]]);
  for (const [i, x] of [330, 1010].entries()) { const leg = blob([[x - 34, 40, 1], [x + 36, 40, 1], [x + 28, 300], [x + 40, 430, 1], [x - 40, 432, 1], [x - 26, 300]]); far.wash(leg, { color: night ? ["#4a3f5c", "#5e5170"] : ["#a57a58", "#b98f6c", "#cba585"], opacity: 1, patches: 0.8, rough: 0.7, seed: "leg" + i }).stroke(curve([[x - 35, 50], [x - 27, 300], [x - 40, 430]]), { color: line, width: 6, tooth: 0.5, seed: "leg line" + i }); }
  far.wash(hem, { color: night ? ["#7a5a78", "#94708c"] : ["#d98f80", "#e6a898", "#efc2b2"], opacity: 1, patches: 0.8, mottle: 1, rough: 0.7, blooms: 4, seed: "hem" }).contour(hem, { color: line, width: 6, tooth: 0.42, breaks: 0.16, seed: "hem line" });
  for (let i = 0; i < 6; i++) far.stroke(curve([[90 + i * 210, -10], [100 + i * 210, 26], [84 + i * 210, 52]]), { color: night ? "#c9a3b8" : cream, width: 7, tooth: 0.75, seed: "fold" + i });
  ground(near, { x: -10, y: 74, w: LONG + 20, h: 170, seed: name + "floor", lobeCount: 14, ...(night ? { base: ["#4e4a5e", "#625d70", "#787286"], lobes: [["#403d52", "#4e4a5e"], ["#8a7f8c", "#a0949c"], ["#56607c", "#6c7894"]], chalk: ["#c9d3ea", "#2f3d63", "#c9a3b8"] } : { base: ["#b58a54", "#c69e6a", "#d6b687"], lobes: [["#9c7343", "#b58a54"], ["#dcc39a", "#e8d6b6"], ["#a98a7a", "#bda394"]], chalk: [cream, "#7a5a48", "#e0a48e"] }) });
  for (let i = 0; i < 4; i++) near.stroke(curve([[40 + i * 430, 128 + (i % 2) * 34], [230 + i * 430, 122 + (i % 2) * 34], [430 + i * 430, 131 + (i % 2) * 34]]), { color: night ? "#2a3252" : "#7a5a48", width: 5, tooth: 0.6, seed: "board" + i });
  return [air, far, near];
};
const evening = place("evening", false), night = place("night", true), moonlight = stage.plane("moon", { depth: 1.5, parallax: 0 }), things = stage.plane("things", { depth: 3 }), play = stage.plane("play", { depth: 4 }), words = stage.plane("words", { depth: 5, parallax: 0 });
const show = scenes(stage, { evening: { planes: evening }, night: { planes: [...night, moonlight] } });

const post = (lit: boolean) => {
  const layer = stage.layer({ w: 170, h: 250, seed: "post" }), tip = blob([[85, 40, 1], [103, 66], [101, 92], [85, 102], [69, 92], [68, 66]]);
  if (lit) layer.wash(ellipse(85, 70, 48), { color: ["#ffc766", "#ffdf9a"], soft: 24, opacity: 0.8, patches: 0, pooling: 0, seed: "glow" });
  const stick = blob([[78, 92, 1], [94, 92, 1], [97, 240, 1], [79, 241, 1]]); layer.wash(stick, { color: ["#e3cda4", "#f0dfbd"], opacity: 1, patches: 0.7, seed: "stick" }).contour(stick, { color: line, width: 4, tooth: 0.4, breaks: 0.14, seed: "stick line" });
  layer.wash(tip, { color: lit ? ["#ffb84f", "#ffe08a", "#fff3c8"] : ["#b9524a", "#cf6f62"], opacity: 1, rough: 0.6, seed: "tip" }).contour(tip, { color: line, width: 4, tooth: 0.36, seed: "tip line" });
  if (lit) layer.dabs([[85, 82]], { color: coral, size: 15, seed: "flame" });
  return layer;
};
const dark = post(false), bright = post(true), posts = POSTS.map((x) => things.sprite(dark, { x, y: FLOOR + 4, anchor: [85, 240] }));
const rock = stage.layer({ w: 130, h: 84, seed: "sock" }), stone = blob([[16, 74], [18, 34], [28, 20, 1], [62, 18, 1], [66, 42], [98, 46], [116, 60], [112, 75]]);
rock.wash(stone, { color: ["#8d9fb8", "#a9b6c6", "#c9d0d6"], opacity: 1, patches: 0.7, blooms: 1, seed: "wool" }).wash(blob([[88, 44], [120, 50], [120, 80], [92, 80]]), { within: stone, color: ["#d98a78", "#e8a898"], opacity: 1, rough: 0.7, seed: "toe" }).stroke([curve([[23, 30], [44, 34], [64, 29]]), curve([[21, 40], [44, 44], [65, 40]])], { color: cream, width: 6, tooth: 0.7, seed: "bands" }).contour(stone, { color: line, width: 4.4, tooth: 0.4, breaks: 0.1, seed: "rim" });
for (const x of ROCKS) things.sprite(rock, { x, y: FLOOR + 10, anchor: [66, 78] });
const disc = ellipse(80, 80, MOON.r), moon = stage.layer({ w: 160, h: 160, seed: "moon" }); moon.wash(disc, { color: ["#ffe9b8", "#fff6df", "#ffdf9a"], opacity: 1, patches: 0.7, seed: "moon" }).stroke([curve([[80, 82], [80, 44]]), curve([[80, 82], [106, 92]])], { color: line, width: 5, tooth: 0.4, seed: "hands" }).dabs([[80, 28], [132, 80], [80, 132], [28, 80]], { color: line, size: 7, seed: "hours" }).contour([disc, ellipse(80, 80, MOON.r - 9)], { color: "#a9782e", width: 5, tooth: 0.4, seed: "case" });
const mist = stage.layer({ w: 240, h: 200, seed: "mist" }); mist.wash(blob([[24, 100], [50, 50], [110, 26], [186, 40], [220, 96], [196, 158], [110, 176], [46, 156]]), { color: ["#8f8a94", "#a8a2a8", "#7d7888"], soft: 10, opacity: 0.97, patches: 0.6, seed: "mist" }).hatch(blob([[40, 96], [90, 40], [190, 60], [200, 130], [100, 160]]), { color: "#c9d3ea", width: 9, spacing: 12, angle: -0.3, pressure: 0.55, seed: "chalk" });
moonlight.sprite(moon, { x: MOON.x, y: MOON.y, anchor: [80, 80] });
const veil = moonlight.sprite(mist, { x: MOON.x, y: MOON.y, anchor: [120, 100] });
const plain = stage.actor({ ...keeper(stage, false, 3), plane: play, at: [150, FLOOR] });

const solids: Solid[] = [{ shape: { kind: "box", x: -500, y: FLOOR, w: LONG + 1000, h: 400 } }, { shape: { kind: "box", x: -40, y: -400, w: 40, h: 1200 } }, { shape: { kind: "box", x: LONG, y: -400, w: 40, h: 1200 } }, ...ROCKS.map((x): Solid => ({ shape: { kind: "box", x: x - 42, y: FLOOR - 40, w: 84, h: 60 } }))];
const fresh = () => ({ mode: "title" as "title" | "play" | "night" | "won", x: 150, y: FLOOR, vx: 0, vy: 0, grounded: true, face: 1, lit: POSTS.map(() => false), inside: [] as readonly string[], raising: 0, dusk: 0, rub: noRub as Rub });
const state = fresh();
const title = speech(stage, "Under the bed", { plane: words, at: [480, 84], size: 38, width: 500, kind: "caption" }), go = button(stage, "Start", { plane: words, at: [480, 196], id: "start", size: 28, fill: "#f7a583" }), again = button(stage, "Again", { plane: words, at: [300, 200], id: "start", size: 26, fill: "#f7a583" });
const help = speech(stage, "Arrow keys or hold the pointer to walk. Up to jump. Space, or a tap on a match, lights it.", { plane: words, at: [480, 566], size: 18, width: 860, kind: "caption" }), wipe = speech(stage, "Rub the dust off the watch.", { plane: words, at: [480, 566], size: 18, width: 400, kind: "caption" }), end = speech(stage, "There you are.", { plane: words, at: [300, 120], size: 26, kind: "speech" });
stage.camera.follow(plain, { ease: 0.1, bounds: { x: 0, y: 0, w: LONG, h: height } });

const W = 40, H = 150, near = (a: number, b: number, most: number) => a + Math.max(-most, Math.min(most, b - a));
stage.world({
  state,
  actions: { left: ["ArrowLeft", "KeyA"], right: ["ArrowRight", "KeyD"], jump: ["ArrowUp", "KeyW"], use: ["Space", "KeyE"], start: ["button:start"], touch: ["pointer"] },
  step(s, input, dt) {
    if (input.pressed("start")) { Object.assign(s, fresh(), { mode: "play" }); return; }
    const free = s.mode === "play" && s.raising <= 0, p = input.pointer;
    s.raising = Math.max(0, s.raising - dt);
    const spots = POSTS.map((x, i) => ({ id: String(i), enabled: !s.lit[i], area: { kind: "box", x: x - 60, y: FLOOR - 210, w: 120, h: 215 } satisfies Collider }));
    const met = meet(spots, { body: { kind: "box", x: s.x - W / 2, y: s.y - H, w: W, h: H }, before: s.inside, use: free && input.pressed("use"), touch: free && p.pressed ? { x: p.worldX, y: p.worldY } : null });
    s.inside = met.inside;
    if (met.used !== null && s.grounded) { s.lit[Number(met.used)] = true; s.raising = 1.1; s.vx = 0; }
    let want = free && met.used === null ? Number(input.held("right")) - Number(input.held("left")) : 0;
    if (free && met.used === null && p.down && Math.abs(p.worldX - s.x) > 24) want = Math.sign(p.worldX - s.x);
    if (want) s.face = want;
    s.vx = near(s.vx, want * 193, 1400 * dt);
    if (free && s.grounded && input.pressed("jump")) s.vy = -560;
    s.vy = Math.min(900, s.vy + 1500 * dt);
    const moved = slide({ kind: "box", x: s.x - W / 2, y: s.y - H, w: W, h: H }, s.vx * dt, s.vy * dt, solids);
    s.x = moved.x + W / 2; s.y = moved.y + H; s.grounded = moved.grounded;
    for (const h of moved.hits) { if (h.ny) s.vy = 0; if (h.nx) s.vx = 0; }
    if (s.mode === "play" && s.lit.every(Boolean) && s.raising <= 0) s.mode = "night";
    if (s.mode === "night") { s.dusk = Math.min(1, s.dusk + dt / 1.2); if (s.dusk === 1) s.rub = rub(s.rub, p, { kind: "circle", ...MOON }, { size: 40 }); if (s.rub.covered > 0.85) s.mode = "won"; }
  },
  present(s) {
    const late = s.mode === "night" || s.mode === "won", moving = Math.abs(s.vx) > 20;
    plain.x = s.x; plain.y = s.y + 4; plain.scaleX = s.face; plain.play(!s.grounded ? "jump" : s.raising > 0 ? "raise" : moving ? "walk" : "stand");
    posts.forEach((q, i) => { q.layer = s.lit[i] ? bright : dark; });
    show.view(late ? { scene: "night", from: "evening", progress: s.dusk, by: "bloom" } : { scene: "evening" });
    veil.opacity = 1 - Math.min(1, s.rub.covered / 0.85); title.visible = go.visible = s.mode === "title"; help.visible = s.mode === "play"; wipe.visible = s.mode === "night" && s.dusk === 1; end.visible = again.visible = s.mode === "won";
  },
  report: (s) => ({ mode: s.mode, x: Math.round(s.x), y: Math.round(s.y), lit: s.lit.filter(Boolean).length, covered: Number(s.rub.covered.toFixed(2)), camera: Math.round(stage.camera.x) }),
});
