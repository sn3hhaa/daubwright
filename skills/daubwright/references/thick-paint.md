# Thick paint that follows a flow

`oil` lays loaded strokes with ridges, close together, with light raking across them. It is for anything thick, swirling or plastered: a night sky, a stormy sea, a wheat field, fur, a face in heavy strokes, a whole picture in that manner. It brings its own coat, so nothing bare shows between the strokes.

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
| `flow` | `0` | an angle, or `(x, y) => angle`: `currents(...)`, or `follow(lines)`. Give each form its own: round a tower, down a cliff, along a wave |
| `width`, `length` | `[11, 21]`, `[56, 140]` | px for a short side of 1000. **Small things need small strokes**: a tower 60 px wide wants `width: [4, 8], length: [14, 34]` |
| `cover` | `1` | 1.5 packs strokes tighter; below 0.8 they lie apart on what is there, without a coat of their own |
| `ridge` | `0.8` | height of the paint: 0.3 soft, 1.4 plastered |
| `dry`, `load` | `0.18`, `0.85` | broken ends; paint on the brush |
| `vary`, `jitter`, `edge` | `0.5`, `0.18`, `4` | stray of colour, of direction, of the shape's rim |
| `light` | `-2.2` | where the light on the ridges comes from; one for the whole picture |
| `within`, `without`, `seed`, `opacity` | | as for every mark |

`currents`: `base` angle or field; `swirls: [{ x, y, r, turn: 1 or -1, draw }]` (`draw` above 0 spirals in); `along: [{ line, reach }]`, in the direction the line is drawn; `wave` and `size` of the wandering; `seed`.

Paint back to front: sky, far land, water, the subject, then a few open strokes for outlines, foam, rays. A dark, broken `s.oil(line, { width: 5 })` outlines better here than chalk.

## Moving it

```js
const sky = stage.plane("sky", { depth: 0 });
sky.live((p, { phase }) => p.oil(shape, { color, flow: wind, phase, travel: 80, turns: 3 }));
stage.loop({ seconds: 10, fps: 12, update({ phase }) { /* move sprites, actors, camera here */ } }).play();
```

Each stroke wells up, glides `travel` px along the flow and thins away, `turns` whole times in the loop. Order, colours and ridges stay with their stroke and the coat lies still, so nothing flickers and the loop closes. Speed is `travel * turns / seconds`: 15 to 40 px a second looks alive. Keep `flow`, the shape and the options the same in every frame; let `phase` do the moving. To swing a beam or heave a wave, change the shape with `wave(phase, n)` as well. Paint what stands still once, on planes of its own.

One second takes a few seconds to save on a laptop with a graphics card and up to about ten times that without one. Check two or three moments with `--sheet` first, and draft at half the width and height.
