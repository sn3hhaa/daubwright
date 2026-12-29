import { blob, createStage, ellipse, limb, text, union } from "./engine/index.js";
import { hand } from "./engine/hand.js";

const W = 960, H = 600, WORLD = 1900, GROUND = 500;
const stage = await createStage({ width: W, height: H, seed: "my-world", paper: "#f4ead8" }), h = hand(stage);

// Painted once each; at run time only planes and sprites move.
const far = stage.plane("far", { depth: 0, parallax: 0.4, area: { x: 0, y: 0, w: 1400, h: H } }), near = stage.plane("near", { depth: 1, area: { x: 0, y: 0, w: WORLD, h: H } }), play = stage.plane("play", { depth: 2, area: { x: 0, y: 0, w: WORLD, h: H } }), words = stage.plane("words", { depth: 3, parallax: 0 });
h.ground(far, blob([[-30, -30, 1], [1430, -30, 1], [1430, H + 30, 1], [-30, H + 30, 1]]), ["#a8a2b8", "#c4b9bd", "#8d93ad", "#d6c5b0"], { seed: "evening air", angle: -0.4 });
h.ground(near, blob([[-30, 470, 1], [500, 450], [1200, 474], [WORLD + 30, 452, 1], [WORLD + 30, H + 30, 1], [-30, H + 30, 1]]), ["#5f4c55", "#7b6060", "#4a4159"], { seed: "floor", busy: 0.6 });

// Things to find: each has a dark and a lit picture, and the lit one fades in.
const line = "#2a2f5b", jar = union([blob([[24, 100], [20, 50], [50, 34], [80, 50], [78, 100], [50, 108]]), ellipse(50, 30, 22, 8)]);
const spots = [430, 860, 1290, 1700].map((x, i) => {
  const lit = stage.layer({ w: 100, h: 116, seed: "lit" + i }), dim = stage.layer({ w: 100, h: 116, seed: "lit" + i });
  h.subject(dim, jar, { color: ["#8a93a6", "#7a8198"], line }); h.subject(lit, jar, { color: ["#f6cf6d", "#f0a94f"], line });
  const at = { x, y: GROUND, anchor: [50, 106] };
  play.sprite(dim, at);
  return { id: "jar" + i, x, y: GROUND - 50, w: 90, h: 120, lit: play.sprite(lit, { ...at, opacity: 0 }) };
});

const body = union([blob([[40, 120], [48, 56], [80, 30], [112, 58], [120, 120], [80, 130]]), limb([[80, 36], [92, 8]], [12, 6])]);
const hero = stage.actor({
  plane: play, at: [140, GROUND],
  sheet: { box: { w: 160, h: 140 }, anchor: [80, 126], boil: 3, poses: { go: (s) => { h.subject(s, body, { color: ["#f0e2cb", "#dccab0"], line, shade: blob([[46, 80], [74, 76], [74, 130], [42, 122]]) }); s.dabs([[90, 74], [108, 74]], { color: line, size: 7, seed: "eyes" }); } } },
  clips: { go: { poses: ["go"], holds: 1, repeat: true } },
});
const note = text(stage, "Arrows or touch to walk. Wake the jars.", { plane: words, at: [W / 2, 48], size: 24, color: line });

stage.world({
  state: { x: 140, v: 0, t: 0, woken: [] },
  actions: { left: ["ArrowLeft", "KeyA"], right: ["ArrowRight", "KeyD"], point: ["pointer"] },
  step(w, input, dt) {
    const goal = input.pointer.down ? Math.sign(Math.round((input.pointer.worldX - w.x) / 12)) : (input.held("right") ? 1 : 0) - (input.held("left") ? 1 : 0);
    w.v += (goal * 250 - w.v) * Math.min(1, dt * 8); w.t += dt;
    w.x = Math.max(60, Math.min(WORLD - 60, w.x + w.v * dt));
    for (const s of spots) if (Math.abs(s.x - w.x) < 60 && !w.woken.includes(s.id)) w.woken.push(s.id);
  },
  present(w) {
    hero.x = w.x; hero.y = GROUND - Math.abs(Math.sin(w.t * 9)) * Math.min(1, Math.abs(w.v) / 120) * 7; hero.scaleX = w.v < -4 ? -1 : 1;
    stage.camera.x = Math.max(0, Math.min(WORLD - W, w.x - W / 2));
    for (const s of spots) s.lit.opacity += ((w.woken.includes(s.id) ? 1 : 0) - s.lit.opacity) * 0.12;
    note.visible = w.woken.length === 0;
  },
  report: (w) => ({ x: Math.round(w.x), woken: w.woken.length, won: w.woken.length === spots.length }),
});
