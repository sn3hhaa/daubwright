# 4. An interactive scene

![A moth has lit two of five lanterns on a shelf in the dark](images/lanterns.webp)

You steer a moth. Lanterns light when it touches them. When all five burn, a button starts again.

## Start

```sh
S=skills/daubwright/scripts
node $S/new-study.mjs ../lanterns --kind world
```

## The scene

Replace everything in `../lanterns/main.js` with this:

```js
import { blob, button, createStage, curve, ellipse, limb, text } from "./engine/index.js";
import { hand } from "./engine/hand.js";

const W = 960, H = 600, line = "#1d2147";
const stage = await createStage({ width: W, height: H, seed: "night-kitchen", paper: "#efe3cc" }), h = hand(stage);

// A dark shelf wall, painted once.
const back = stage.plane("back", { depth: 0 }), play = stage.plane("play", { depth: 1 }), words = stage.plane("words", { depth: 2 });
h.ground(back, blob([[-30, -30, 1], [990, -30, 1], [990, 630, 1], [-30, 630, 1]]), ["#3a4270", "#4c5788", "#2d3359", "#665f8c"], { seed: "wall", angle: 0.8, busy: 0.3, without: h.bare() });
h.ground(back, blob([[-30, 500, 1], [480, 488], [990, 502, 1], [990, 630, 1], [-30, 630, 1]]), ["#6b3f45", "#83504c", "#55333f"], { seed: "shelf", angle: 0.03, busy: 0.5 });

// Each lantern has a dark and a lit picture; the lit one lies on top and fades in.
const lamp = blob([[24, 120], [16, 60], [44, 26], [80, 28], [104, 62], [96, 120], [60, 130]]);
const lanterns = [[120, 500], [300, 492], [480, 490], [660, 492], [840, 498]].map(([x, y], i) => {
  const picture = (name, color) => { const l = stage.layer({ w: 120, h: 140, seed: name + i }); h.subject(l, lamp, { color, line, seed: "lamp" }); return play.sprite(l, { x, y, anchor: [60, 128] }); };
  picture("dark", ["#59648f", "#4a5480"]);
  const lit = picture("lit", ["#f6cc68", "#ee9f4c"]); lit.opacity = 0;
  return { x, y: y - 66, lit };
});

// The moth you steer.
const moth = stage.actor({
  plane: play, at: [480, 200],
  sheet: { box: { w: 120, h: 90 }, anchor: [60, 45], boil: 3, poses: {
    up: (s) => { h.subject(s, [limb([[58, 52], [36, 30], [16, 14]], [10, 34, 12]), limb([[62, 52], [84, 30], [104, 14]], [10, 34, 12])], { color: "#efe2cc", line, seed: "wings" }); s.wash(ellipse(60, 54, 8, 18), { color: "#c98a5b", seed: "body" }); },
    down: (s) => { h.subject(s, [limb([[58, 48], [34, 58], [14, 70]], [10, 32, 12]), limb([[62, 48], [86, 58], [106, 70]], [10, 32, 12])], { color: "#efe2cc", line, seed: "wings" }); s.wash(ellipse(60, 50, 8, 18), { color: "#c98a5b", seed: "body" }); },
  } },
  clips: { fly: { poses: ["up", "down"], holds: 8, repeat: true } },
});
moth.play("fly");
const start = text(stage, "Light the lanterns. Arrow keys, or press and hold.", { plane: words, at: [480, 50], size: 22, color: "#f6ead0" });
const end = text(stage, "All awake.", { plane: words, at: [480, 50], size: 26, color: "#f6ead0" }), again = button(stage, "Again", { id: "again", plane: words, at: [480, 116], size: 22 });
const fresh = () => ({ x: 480, y: 200, vx: 0, vy: 0, lit: [false, false, false, false, false] });

stage.world({
  state: fresh(),
  actions: { left: ["ArrowLeft", "KeyA"], right: ["ArrowRight", "KeyD"], up: ["ArrowUp", "KeyW"], down: ["ArrowDown", "KeyS"], point: ["pointer"], again: ["button:again", "KeyR"] },
  // The rules. Runs 60 times a second and draws nothing.
  step(w, input, dt) {
    const p = input.pointer, done = w.lit.every(Boolean);
    if (done && input.pressed("again")) { Object.assign(w, fresh()); return; }
    let x = input.held("right") - input.held("left"), y = input.held("down") - input.held("up");
    if (p.down) { x = p.worldX - w.x; y = p.worldY - w.y; }
    const far = Math.hypot(x, y), speed = p.down ? Math.min(260, far * 4) : 260, ease = Math.min(1, dt * 7);
    w.vx += ((far ? x / far : 0) * speed - w.vx) * ease; w.vy += ((far ? y / far : 0) * speed - w.vy) * ease;
    w.x = Math.max(40, Math.min(W - 40, w.x + w.vx * dt)); w.y = Math.max(40, Math.min(H - 40, w.y + w.vy * dt));
    lanterns.forEach((l, i) => { if (Math.hypot(w.x - l.x, w.y - l.y) < 50) w.lit[i] = true; });
  },
  // The picture. Changes no rules.
  present(w) {
    moth.x = w.x; moth.y = w.y;
    lanterns.forEach((l, i) => { l.lit.opacity += ((w.lit[i] ? 1 : 0) - l.lit.opacity) * 0.12; });
    const done = w.lit.every(Boolean); start.visible = !w.lit.some(Boolean); end.visible = again.visible = done;
  },
  report: (w) => ({ x: Math.round(w.x), y: Math.round(w.y), lit: w.lit.filter(Boolean).length }),
});
```

The parts:

- **Layers and sprites.** Each lantern is painted twice, dark and lit. The lit one lies on top and only its opacity changes.
- **`step` holds the rules** and runs 60 times a second. **`present` shows them** and changes none. Keeping them apart is what lets a script play the scene.
- **Keyboard and pointer both work.** `actions` gives names to keys; `input.pointer` covers mouse and touch.
- **`button`** paints a button and also puts a real one there, for keyboards and screen readers.
- **`report`** returns the facts worth testing.

## Play it

```sh
node $S/serve.mjs ../lanterns
```

Open the address it prints, and stop it with Ctrl+C.

## Test it without hands

```sh
node $S/capture.mjs ../lanterns --play "at 120 434:120,at 300 426:90" --out ../lanterns/out/two.png
```

This holds the pointer at two places and prints `"lit":2`. Playing all five and then `again:2` ends with `"lit":0`.

## Share it

```sh
node $S/bundle.mjs ../lanterns --out ../lanterns/out/lanterns.html
```

One file of about 460 KB that opens by double click.

Next: [ask an agent instead](5-with-an-agent.md).
