// Five apples: they let go one at a time. Stand under each with the basket. Nothing is lost; a missed one is back on its twig.
import { blob, button, createStage, curve, ellipse, limb, rect, skins, text, union } from "./engine/index.js";
import { hand } from "./engine/hand.js";

const W = 960, H = 600, GROUND = 540, ink = "#5a2f22";
const stage = await createStage({ width: W, height: H, seed: "orchard", paper: "#fbf1de" }), h = hand(stage), paper = h.bare();

// The orchard is painted once.
const back = stage.plane("orchard", { depth: 0 });
h.ground(back, rect(-30, -30, W + 60, H + 60), ["#cfe3e6", "#dfebe4", "#bcd6e0"], { seed: "morning", angle: -0.2, busy: 0.1, without: paper });
h.ground(back, blob([[-30, 486, 1], [280, 470], [620, 488], [W + 30, 466, 1], [W + 30, H + 30, 1], [-30, H + 30, 1]]), ["#d8c45e", "#e6d47c", "#c2ae4a"], { seed: "dry grass", busy: 0.55, without: paper });
h.thing(back, union([limb([[800, 520], [790, 380], [760, 240], [700, 120]], [64, 46, 40, 30]), limb([[776, 290], [640, 210], [430, 170], [180, 160]], [30, 26, 20, 9]), limb([[772, 300], [860, 210], [930, 160]], [26, 18, 8])]), ["#8a5a48", "#9c6c54"], { seed: "tree", angle: 1.3 });
h.ground(back, blob([[60, 90], [170, 20, 1], [480, -30, 1], [W + 30, -30, 1], [W + 30, 180], [860, 214], [740, 176], [600, 200], [470, 150], [330, 178], [190, 150], [90, 150]]), ["#7f9a4e", "#96ad5c", "#6a8644", "#b3bd6a"], { seed: "leaves", busy: 0.6, chalk: 0.8 });

// Five apples, in the order they fall.
const play = stage.plane("play", { depth: 1 }), TWIGS = [[380, 176], [650, 194], [210, 156], [520, 170], [850, 206]];
const apple = (id) => {
  const s = stage.layer({ w: 60, h: 66, seed: "apple" + id });
  s.stroke(curve([[30, 20], [32, 10], [38, 3]]), { color: ink, width: 5, tooth: 0.2, seed: "stalk" });
  h.subject(s, blob([[30, 19], [46, 14], [56, 32], [46, 56], [30, 58], [14, 56], [4, 32], [14, 14]]), { color: [["#d3452f", "#e2603c"], ["#e0872f", "#d9532f"]][id % 2], seed: "skin", free: 0.4 });
  return s;
};
const apples = TWIGS.map(([x, y], i) => play.sprite(apple(i), { x, y, anchor: [30, 6] }));

// A child seen from the front, so that one picture serves both ways.
const child = (step) => (s) => {
  const skin = skins[3].base;
  h.subject(s, [limb([[78, 188], [76 - step * 5, 226]], [22, 18]), limb([[104, 188], [106 + step * 5, 226]], [22, 18])], { color: ["#7a4636"], seed: "boots", light: false, free: 0.5 });
  h.subject(s, blob([[70, 98], [92, 90], [114, 98], [132, 192, 1], [92, 200], [52, 192, 1]]), { color: ["#3f6f9e", "#5585b0"], seed: "coat", light: "#a9c8de", free: 0.6 });
  h.thing(s, blob([[56, 60], [62, 26], [92, 12], [122, 26], [130, 62], [124, 88], [60, 88]]), ["#3a2620", "#4e352b"], { seed: "hair", light: false });
  h.subject(s, ellipse(92, 58, 27, 28), { color: skin, seed: "face", light: false, free: 0.4, plain: true });
  s.wash(blob([[64, 48], [70, 26], [92, 20], [116, 28], [120, 48], [104, 38], [82, 40]]), { color: "#3a2620", patches: 0, seed: "fringe" });
  s.dabs([[83, 58], [102, 58]], { color: "#241812", size: 6, squash: 0.95, tooth: 0, seed: "eyes" });
  h.rub(s, ellipse(111, 69, 7, 5), "#d86a52", { seed: "cheek", press: 0.8, width: 4 });
  h.subject(s, blob([[34, 132, 1], [92, 140], [150, 132, 1], [138, 178], [92, 186], [46, 178]]), { color: ["#d9a75c", "#e6bd78"], seed: "basket", light: "#f4dca6", inner: [curve([[42, 150], [92, 160], [144, 150]]), curve([[46, 166], [92, 174], [138, 166]])], free: 0.6 });
  h.subject(s, [ellipse(42, 146, 11, 10), ellipse(142, 146, 11, 10)], { color: skin, seed: "mittens", light: false, free: 0.4, plain: true });
};
const hero = stage.actor({
  plane: play, at: [480, GROUND], sheet: { box: { w: 184, h: 240 }, anchor: [92, 230], boil: 2, poses: { stand: child(0), left: child(-1), right: child(1) } },
  clips: { stand: { poses: ["stand"], holds: 1, repeat: true }, walk: { poses: ["left", "stand", "right", "stand"], holds: 5, repeat: true } },
});

const words = stage.plane("words", { depth: 2 }), say = (t, size, y) => text(stage, t, { plane: words, at: [400, y], size, width: 460, color: ink });
const start = say("Arrows or touch to walk. Catch the apples.", 24, 262), end = say("Five. Home for a pie.", 32, 250), again = button(stage, "Again", { id: "again", plane: words, at: [400, 306], size: 24 });
const RIM = GROUND - 98, fresh = () => ({ x: 480, v: 0, t: 0, next: 0, wait: 1.6, y: 0, fall: 0, won: false });

stage.world({
  state: fresh(),
  actions: { left: ["ArrowLeft", "KeyA"], right: ["ArrowRight", "KeyD"], point: ["pointer"], again: ["button:again", "KeyR"] },
  step(w, input, dt) {
    w.t += dt;
    if (w.won && input.pressed("again")) { Object.assign(w, fresh()); return; }
    const far = input.pointer.worldX - w.x, goal = w.won ? 0 : input.pointer.down ? (Math.abs(far) > 10 ? Math.sign(far) : 0) : (input.held("right") ? 1 : 0) - (input.held("left") ? 1 : 0);
    w.v += (goal * 300 - w.v) * Math.min(1, dt * 9); w.x = Math.max(70, Math.min(W - 70, w.x + w.v * dt));
    if (w.won) return;
    if (w.wait > 0) { w.wait -= dt; return; }
    w.fall += 420 * dt; w.y += w.fall * dt;
    const [x, y] = TWIGS[w.next], low = y + w.y + 40;
    if (low >= RIM && low < RIM + 40 && Math.abs(x - w.x) < 58) { w.next += 1; w.wait = 1.3; w.y = w.fall = 0; w.won = w.next === TWIGS.length; }
    else if (low > GROUND) { w.wait = 1.3; w.y = w.fall = 0; }
  },
  present(w) {
    hero.x = w.x; hero.y = GROUND - Math.abs(Math.sin(w.t * 9)) * Math.min(1, Math.abs(w.v) / 120) * 5; hero.play(Math.abs(w.v) > 30 ? "walk" : "stand");
    apples.forEach((a, i) => {
      const [x, y] = TWIGS[i], home = i < w.next, falling = i === w.next && !w.won;
      a.x = home ? w.x - 36 + i * 18 : x; a.y = home ? hero.y - 122 - (i % 2) * 8 : y + (falling ? w.y : 0); a.scale = home ? 0.6 : 1;
      a.rotation = home ? (i - 2) * 0.2 : falling && w.wait > 0 && w.wait < 0.8 ? Math.sin(w.t * 34) * 0.16 : 0;
    });
    start.visible = w.next === 0 && !w.won; end.visible = again.visible = w.won;
  },
  report: (w) => ({ x: Math.round(w.x), caught: w.next, won: w.won }),
});
