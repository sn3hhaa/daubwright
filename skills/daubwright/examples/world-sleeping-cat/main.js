// Do not wake the dark: the night is a cat asleep across the room. Walk along its back and stroke each knot until it purrs.
import { blob, button, createStage, curve, limb, text, union } from "./engine/index.js";
import { hand, ownLine } from "./engine/hand.js";

const W = 960, H = 600, LONG = 2300, line = "#4a1a1c", warm = "#ffd98a";
const stage = await createStage({ width: W, height: H, seed: "night cat", paper: "#f4e6c8" }), h = hand(stage);
const back = (x) => 452 - 66 * Math.sin((x / LONG) * Math.PI) - 16 * Math.sin(x / 190);

// A lamplit room, close and warm. It moves slowly, the cat at full speed.
const room = stage.plane("room", { depth: 0, parallax: 0.35, area: { x: 0, y: 0, w: 1440, h: H } });
h.ground(room, blob([[-30, -30, 1], [1470, -30, 1], [1470, H + 30, 1], [-30, H + 30, 1]]), ["#d8a24a", "#e7bd6c", "#c28342", "#efd193"], { seed: "wall", angle: 0.7, busy: 0.2 });
h.rub(room, blob([[1190, 40], [1420, 60], [1430, 330], [1230, 350], [1130, 200]]), "#fff0c4", { seed: "lamp", angle: 1, press: 0.6, film: 0.5 });
h.subject(room, [blob([[1255, 150, 1], [1295, 70], [1365, 70], [1405, 150, 1]]), limb([[1330, 150], [1330, 400]], [10, 12])], { color: ["#b5533c", "#cf7450"], seed: "standing lamp" });

// The cat is the ground: its back, two ears far off to the right, one shut eye that will open.
const cat = stage.plane("cat", { depth: 1, area: { x: 0, y: 0, w: LONG, h: H + 30 } }), top = Array.from({ length: 24 }, (_, i) => [(i / 23) * (LONG + 80) - 40, back((i / 23) * (LONG + 80) - 40)]);
const body = union([blob([...top.map(([x, y], i) => (i === 0 || i === 23 ? [x, y, 1] : [x, y])), [LONG + 40, H + 40, 1], [-40, H + 40, 1]]), blob([[1940, back(1940) + 20], [1972, 300, 1], [2050, back(2050) + 16]]), blob([[2130, back(2130) + 20], [2186, 306, 1], [2236, back(2236) + 16]])], { detail: 2300 });
h.ground(cat, body, ["#4a3c66", "#5d4b77", "#392f57", "#76608a"], { seed: "fur", angle: 0.08, busy: 0.8, chalk: 1 });
cat.contour(body, { color: ownLine(["#4a3c66", "#76608a"]), width: 6, seed: "spine" });
const eye = curve([[2050, 492], [2090, 508], [2136, 494]]), open = stage.plane("eye", { depth: 2, area: { x: 0, y: 0, w: LONG, h: H + 30 } });
h.loose(cat, eye, "#e9d4c0", { width: 8, press: 0.9, seed: "lid" });
open.opacity = 0;
h.subject(open, blob([[2044, 494, 1], [2090, 462], [2142, 494, 1], [2092, 522]]), { color: ["#f3d25e", "#dba83c"], seed: "open eye", inner: curve([[2092, 468], [2098, 492], [2092, 518]]) });

// Knots of fur: tangled, then combed smooth and warm.
const play = stage.plane("play", { depth: 3, area: { x: 0, y: 0, w: LONG, h: H + 30 } });
const knots = [420, 790, 1160, 1530, 1860].map((x, i) => {
  const y = back(x), tangle = stage.layer({ w: 120, h: 70, seed: "tangle" + i }), smooth = stage.layer({ w: 190, h: 90, seed: "smooth" + i });
  h.loose(tangle, curve([[14, 58], [34, 34], [62, 24], [84, 38], [74, 58], [48, 60], [36, 42], [54, 28], [80, 30], [92, 48], [70, 62], [44, 54], [50, 36], [72, 40], [64, 52], [104, 60]]), "#e8a59a", { width: 7, press: 0.9, seed: "knot" });
  h.rub(smooth, blob([[14, 58], [60, 26], [150, 26], [178, 58], [90, 76]]), warm, { seed: "glow", angle: 0.05, press: 0.7, film: 0.5 });
  return { x, combed: 0, tangle: play.sprite(tangle, { x, y: y + 6, anchor: [60, 56] }), smooth: play.sprite(smooth, { x, y: y + 22, anchor: [95, 46], opacity: 0 }) };
});

// The visitor, no taller than the fur is deep.
const coat = blob([[30, 118], [40, 66], [64, 50], [90, 68], [98, 118], [64, 126]]), face = blob([[42, 50], [46, 22], [68, 12], [90, 26], [88, 52], [66, 62]]);
const visitor = (hold) => (s) => {
  s.stroke([curve([[52, 118], [50, 140]]), curve([[76, 118], [78, 140]])], { color: line, width: 6, seed: "legs" });
  h.subject(s, union([coat, limb(hold ? [[78, 76], [104, 96], [116, 120]] : [[78, 76], [92, 94], [92, 108]], [18, 14, 11])]), { color: ["#dfe6dd", "#bccfcf"], seed: "coat", width: 3, shade: blob([[30, 90], [56, 84], [54, 126], [28, 122]]) });
  h.subject(s, face, { color: ["#b97b55", "#a66a49"], seed: "face", width: 3 });
  s.wash(blob([[38, 42], [42, 14], [70, 4], [94, 20], [92, 32], [66, 24]]), { color: line, seed: "hair" }).dabs([[72, 38], [84, 38]], { color: line, size: 5, seed: "eyes" });
};
const hero = stage.actor({ plane: play, at: [150, back(150)], sheet: { box: { w: 130, h: 150 }, anchor: [64, 142], boil: 3, poses: { walk: visitor(false), stroke: visitor(true) } }, clips: { walk: { poses: ["walk"], holds: 1, repeat: true }, stroke: { poses: ["stroke"], holds: 1, repeat: true } } });

const words = stage.plane("words", { depth: 4, parallax: 0 });
const start = text(stage, "The night is a cat. Its fur is in knots. Walk to one, then hold to stroke it.", { plane: words, at: [W / 2, 60], size: 25, width: 640, color: line });
const end = text(stage, "It purrs. Morning can wait.", { plane: words, at: [W / 2, 60], size: 30, color: line }), again = button(stage, "Again", { id: "again", plane: words, at: [W / 2, 130], size: 24 });
const fresh = () => ({ x: 150, v: 0, t: 0, combed: [0, 0, 0, 0, 0], stroking: false, won: false, awake: 0 });

stage.world({
  state: fresh(),
  actions: { left: ["ArrowLeft", "KeyA"], right: ["ArrowRight", "KeyD"], stroke: ["Space", "ArrowDown", "KeyS", "Enter"], point: ["pointer"], again: ["button:again", "KeyR"] },
  step(w, input, dt) {
    w.t += dt;
    if (w.won) { w.awake = Math.min(1, w.awake + dt * 0.7); if (input.pressed("again")) Object.assign(w, fresh()); return; }
    const near = knots.findIndex((k, i) => Math.abs(k.x - w.x) < 60 && w.combed[i] < 1), far = input.pointer.worldX - w.x;
    w.stroking = near >= 0 && (input.held("stroke") || (input.pointer.down && Math.abs(far) < 90));
    const goal = w.stroking ? 0 : input.pointer.down ? (Math.abs(far) > 14 ? Math.sign(far) : 0) : (input.held("right") ? 1 : 0) - (input.held("left") ? 1 : 0);
    w.v += (goal * 230 - w.v) * Math.min(1, dt * 9); w.x = Math.max(50, Math.min(LONG - 90, w.x + w.v * dt));
    if (w.stroking) w.combed[near] = Math.min(1, w.combed[near] + dt / 1.2);
    w.won = w.combed.every((c) => c >= 1);
  },
  present(w) {
    const purr = w.stroking || w.won ? Math.sin(w.t * 60) * 1.2 : 0, breath = Math.sin(w.t * 1.1) * 3;
    cat.y = open.y = play.y = Math.round((breath + purr) * 2) / 2;
    hero.x = w.x; hero.y = back(w.x) + 6 - Math.abs(Math.sin(w.t * 8)) * Math.min(1, Math.abs(w.v) / 100) * 5; hero.scaleX = w.v < -4 ? -1 : 1; hero.play(w.stroking ? "stroke" : "walk");
    knots.forEach((k, i) => { k.smooth.opacity = w.combed[i]; k.tangle.opacity = 1 - w.combed[i]; });
    open.opacity = w.awake; start.visible = !w.won && w.x < 330; end.visible = again.visible = w.won && w.awake > 0.6;
    stage.camera.x = Math.max(0, Math.min(LONG - W, w.x - W * 0.42));
  },
  report: (w) => ({ x: Math.round(w.x), combed: w.combed.filter((c) => c >= 1).length, won: w.won }),
});
