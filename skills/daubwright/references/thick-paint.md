# Thick paint that follows a flow

`oil` lays loaded strokes with ridges, close together, with light raking across them. It is for anything thick, swirling or plastered: a sky, water, a field, bark, fur, a face in heavy strokes, a whole picture in that manner. It brings its own coat, so nothing bare shows between the strokes.

```js
import { blob, createStage, currents, curve } from "./engine/index.js";
const s = await createStage({ width: 1280, height: 720, seed: "hill", paper: "#e9dcc0" });
const wind = currents({ base: 0.1, wave: 0.4, swirls: [{ x: 420, y: 230, r: 200 }, { x: 930, y: 180, r: 140, turn: -1 }], along: [{ line: ridge, reach: 90 }] });
s.oil(sky, { color: ["#1b2b63", "#27509c", "#3f7fc0", "#8fc4d6"], flow: wind });
s.oil(hill, { color: ["#5b6a2a", "#8a8f35", "#c2a83e"], flow: currents({ along: [{ line: ridge, reach: 300 }], wave: 0.2 }), seed: "hill" });
s.oil(curve([[80, 560], [300, 520], [520, 570]]), { color: "#f4f1dc", width: 14 });   // an open line: one loaded stroke, in touches
```

| option | default | |
|---|---|---|
| `color` | | a colour; a list, dark to light or neighbours, that strokes drift through; or `(x, y) => colour or list`: a glow round a lamp, the colours of a photo |
| `flow` | `0` | an angle, or `(x, y) => angle`: `currents(...)`, or `follow(lines)`. Give each form its own: round a trunk, down a slope, along a back |
| `width`, `length` | `[11, 21]`, `[56, 140]` | px for a short side of 1000. **Small things need small strokes**: a tree trunk 60 px wide wants `width: [4, 8], length: [14, 34]` |
| `cover` | `1` | 1.5 packs strokes tighter; below 0.8 they lie apart on what is there, without a coat of their own |
| `ridge` | `0.8` | height of the paint: 0.3 soft, 1.4 plastered |
| `dry`, `load` | `0.18`, `0.85` | broken ends; paint on the brush |
| `vary`, `jitter`, `edge` | `0.5`, `0.18`, `4` | stray of colour, of direction, of the shape's rim |
| `light` | `-2.2` | where the light on the ridges comes from; one for the whole picture |
| `within`, `without`, `seed`, `opacity` | | as for every mark |

`currents`: `base` angle or field; `swirls: [{ x, y, r, turn: 1 or -1, draw }]` (`draw` above 0 spirals in); `along: [{ line, reach }]`, in the direction the line is drawn; `wave` and `size` of the wandering; `seed`.

Paint back to front: sky, far land, water, the subject, then a few open strokes for outlines and lights. A dark, broken `s.oil(line, { width: 5 })` outlines better here than chalk.

**Fur, faces and small rounded things:** oil at full cover looks like wood chips there. Paint the form with `s.wash` or `h.model`, then lay oil over it at `cover: 0.15` to `0.2` with `under: false` and small strokes that follow the form.

## Moving it

```js
const sky = stage.plane("sky", { depth: 0 });
sky.live((p, { phase }) => p.oil(shape, { color, flow: wind, phase, travel: 80, turns: 3 }));
stage.loop({ seconds: 10, fps: 12, update({ phase }) { /* move sprites, actors, camera here */ } }).play();
```

Each stroke wells up, glides `travel` px along the flow and thins away, `turns` whole times in the loop. Order, colours and ridges stay with their stroke and the coat lies still, so nothing flickers and the loop closes. Speed is `travel * turns / seconds`: 15 to 40 px a second looks alive. Keep `flow`, the shape and the options the same in every frame; let `phase` do the moving. To sway or swell a form, change the shape with `wave(phase, n)` as well. Paint what stands still once, on planes of its own.

One second takes a few seconds to save on a laptop with a graphics card and up to about ten times that without one. Check two or three moments with `--sheet` first, and draft at half the width and height.

## Colour that soaks

One painted subject turns into another as if the new colour ran through wet paint: a thin stain goes ahead, a ragged front follows the brush, and behind it the paint is wet, then dry. Both are drawn in the same box with the same outline, and the strokes stay on the subject however it moves.

```js
// In a film: the same drawing with other params, or another drawing of the same size with `name`.
put("fish", { x, y, soak: { params: { skin: "stripes" }, at: keys(t, [[1, 0], [2.5, 1, "linear"]]), from: [40, 120] } }, { skin: "plain" });

// On a stage, in a loop: a layer for a sprite.
const change = soak(stage, { w: 400, h: 300, from: [40, 120], a: (s) => paintFish(s, "plain"), b: (s) => paintFish(s, "stripes") });
const fish = plane.sprite(change.layer, { x: 100, y: 200 });
stage.loop({ seconds: 4, fps: 24, update({ phase }) { change.show(1 - Math.abs(1 - 2 * phase)); } }).play();
```

`from` is where it starts: a point, from which it runs through the subject itself, round a curled tail too; a line to run along; or an angle, to cross it. Left out, it runs to the right. `brush: [thin, thick]` is the width of the wet strokes, `wet` how far behind the front it is still wet, `ragged` how uneven the front is, 1 by itself. When `at` reaches 1, put the new one plainly and start the next colour from there. For a loop, end on the first.
