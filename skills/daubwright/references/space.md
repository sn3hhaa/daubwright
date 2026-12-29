# A painted world in 3D

For places to walk into and films with a moving camera. If the view only slides sideways, use planes: they are simpler and cheaper.

`assets/engine/space.js` is separate from `index.js`; load it only for 3D. Start from `assets/templates/space/`. Every call and default is in [../assets/engine/space-api.d.ts](../assets/engine/space-api.d.ts). Needs WebGL2.

```js
import { createStage } from "./engine/index.js";
import { cameraPath, createSpace, poseAt, replay } from "./engine/space.js";
const stage = await createStage({ width: 1280, height: 720, seed: "valley" });
const space = await createSpace(stage, { quality: "auto" });
```

Distances are metres: x east, y up, z towards us. Yaw 0 looks along -z and positive yaw turns right. The world draws itself on every `stage.render()`, so `stage.loop`, `stage.world`, `capture.mjs` and `film.mjs` work as usual.

## How the paint holds still

Nothing is filtered. You paint pictures with the normal marks, and each picture belongs to a place in the world: on the ground, on a wall, or on an upright card. Paper tooth is fixed to the ground too, and changes size in steps with distance. So strokes move with the land instead of crawling over it.

## Build in this order

| step | call | advice |
|---|---|---|
| paint a picture | `space.paint(name, { w, h }, (s) => ...)` | give about 200 px for each metre seen close up |
| air | `space.sky(paint)` | a strip round the whole horizon; at 16:9 about a fifth of it shows at once, so keep shapes small |
| land | `space.ground({ size, height, paint })` | seen from straight above; broad colour only |
| marks | `space.marks(paints, spots)` | broken paint, rubbed chalk, long lines, flower beds. Thousands are fine: they are laid once |
| small things | `space.field(paints, spots)` | grass, flowers, reeds. Two to five pictures each |
| large things | `space.card(paint, { x, z, w, solid })` | trees, stones, far hills; turns to the viewer about its foot |
| built things | `space.panel(paint, { corners })`, `space.sheet(paint, { shape })` | flat faces and curved ones. Add `space.block` so walkers go round |
| paths in the air | `space.ribbon(paint, { points, flat: true })` | a painted stroke. Raise `drawn` and it paints itself; flat ones carry walkers as far as they are drawn |
| weather | `space.fall(paint, { speed, size })` | rain, snow, sparks. `speed: [0, 5, 0]` falls up |
| light | `space.lamp({ x, z, radius, color })`, `space.air.tone` | lamps light their own spot; the tone lights everything. The nearest six lamps count |
| air near the ground | `space.mist(paint, { x, z, w })` | soft pale washes in the low places; also `haze.low` |
| who lives there | `space.figure({ poses })` | see below |

The ground is seen at a slant, so round shapes flatten. Paint flat things 1.5 to 2 times longer in z.

## A figure seen from every side

Each pose is a function `(surface, yaw)`. Describe the body as points in 3D, pass them through `camera({ yaw })`, then build `limb` and `ellipse` shapes from the results, `union` them, and paint as usual. Yaw 0 faces right, a quarter turn faces us. Eight directions suit most subjects; use 12 when the camera circles closely. Hide the face when `Math.sin(yaw)` is well below 0. Every pose is painted once per direction, so keep poses few.

## Several places in one world

`space` is the first place. `space.place(name, { x, y, z, roll, on })` makes another, with its own ground, its own up and the same calls: `isle.ground(...)`, `isle.card(...)`.

- Change `isle.frame` in your step and everything on the isle moves: a raft, a lift, a creature's back. `on: raft` makes a place go where the raft goes.
- `roll: Math.PI` hangs a place upside down. Two grounds back to back make a slab with two sides.
- To cross, call `hero.board(isle)` and `space.camera.board(isle)`. Nothing jumps, and `camera.follow` swings the view until the isle's up is up. After walking over an edge, turn `hero.heading` to face inwards.
- Outer mist and far things that must stay still go on a place of their own without ground.
- Paint and build an isle when the visitor comes near. `isle.visible = false` and `isle.unload()` give its graphics memory back; showing it again brings it back. `space.load(saved)` takes in one isle's saved paint at a time.

`camera.size` is the visitor's size. At 0.1, with `hero.size = 0.1` and small steps, a table is a plain and a cup is a lake.

## Isometric worlds

```js
space.camera.isometric([0, 0, 0], { span: 14 });
const room = space.place("kitchen", { x: 5 });
room.room({ size: [4, 2.4, 4], floor, walls: [blue, red] });
room.asleep = { color: "#d3cfdb", amount: 0.9, from: [0, 0, 0], awake: 0 };
// in step
if (input.pointer.pressed) { const f = space.find(input.pointer.x, input.pointer.y); if (f?.place === room) { room.asleep.from = f.at; s.woken = true; } }
if (s.woken) room.asleep.awake += dt * 4;
```

Walls are painted on the inside, and one between you and the room is left out, from every corner. A sleeping place shows one quiet colour; raise `awake` and its own colours soak out from the point touched. Start its movement in the same step. Distance haze is off in a parallel view.

`space.find(x, y)` names what is under the pointer: a figure, a card, a wall or the ground, in any place.

## Making it answer

`space.trace` holds four maps over the ground. Your `step` stamps them and the world reads them:

| channel | effect | fades |
|---|---|---|
| `press` | grass bends away | quickly |
| `clear` | mist opens | slowly |
| `bloom` | fields with `bloom: true` grow | stays |
| `paint` | colour replaces the ground's `cover` picture | stays |

Ground can move too: `land.raise(x, z, { radius, amount })` lifts it under a touch, `land.relax(dt)` lets it sink back, and `land.swell` runs slow waves through it.

Call `space.trace.step(dt)` once per step. `space.pick(x, y)` gives the ground under a pointer. `Object.assign(s, space.walk(s, dx, dz))` slides round solid things; keep the `y` it returns, since it tells a bridge from the ground below. `space.camera.follow(...)` trails a figure.

## Among painted planes

By default the 3D picture covers the stage. Pass `plane: { depth: 1 }` to `createSpace` and it becomes `space.plane`, an ordinary plane with painted ones behind and in front. It also takes part in scenes, so a flat cartoon can open into a world:

```js
const show = scenes(stage, { cartoon: { planes: [paper, cast] }, town: { planes: [space.plane] } });
show.view({ scene: "town", from: "cartoon", progress, by: "bloom" });
```

A hidden world is not drawn.

## Film

```js
const move = cameraPath([{ at: 0, eye: [-9, 3, 18], target: [0, 1, 0] }, { at: 4, eye: [2, 2, 12], target: [1, 1, 0] }, { at: 4.1, eye: [6, 5, 9], target: [0, 1, 0], cut: true }]);
const run = replay({ reset() { space.trace.reset(); hero.x = 0; }, step(dt, tick) { hero.x += 2 * dt; hero.pose = poseAt(WALK, tick); } });
stage.loop({ seconds: 8, fps: 24, once: true, update: ({ seconds }) => { run(seconds); move(space.camera, seconds); } });
```

`replay` runs the scene in fixed steps, so a frame is the same however it is reached. For a vertical film make a new stage and frame it again; do not crop. A seamless loop needs every motion to close: set mist `drift: [0, 0]` and `sway: 0`, or make a film instead.

## Speed

- Upright pieces and mist cost the most, since they overlap. Lower `reach`, or use fewer and wider mist banks.
- `quality: "auto"` lowers the resolution while frames are slow. It is off during capture.
- To open without painting, save `await space.prepare()` once and pass it back as `prepared`.
- Without a graphics card a browser draws 3D in software at a few frames a second. Judge smoothness on a real device and name it.

## When it looks wrong

| you see | do |
|---|---|
| smooth or blurred ground at your feet | more small `marks`, 1 to 3 m wide; the land picture is too coarse to help |
| flat digital land | lay `marks` that are real washes: overlapping pools 2 to 6 m wide with `pooling` and `blooms`, then a few dry drags. Leave calm ground between them |
| dotted, even speckle | lower `form.tooth`, and lower `haze.broken` |
| hatching everywhere | gather chalk in a few places; one loose contour and one rub of shade is enough for a stone or a figure |
| ordinary 3D with a texture | break the ridges with grass, vary the land's colours in big shapes, let chalk cross from one hill to the next |
| grey soup | less `haze.most`, warmer `far`, mist only in hollows |
| the figure pops as it turns | more `directions` |
