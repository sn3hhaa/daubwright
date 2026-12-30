# Engine notes

Signatures are in [../assets/engine/engine-api.d.ts](../assets/engine/engine-api.d.ts), which is also copied into every piece. This page gives the behaviour to rely on.

## Status

| part | status |
|---|---|
| marks, shapes, colour, planes, layers, sprites, camera, actors, loops, films, scenes, books, worlds, input, painted words and buttons, rigs and gaits, `toBlob` | works |
| `hand.js` | works; made of the engine's own marks |
| `space.js`: walkable 3D places with painted ground, cards, mist, figures, weather, lamps, isometric rooms, camera, film | works; see [space.md](space.md) |
| the motion calls listed under "More motion calls" below | work |
| a painted flipbook from the person's video; a finger-frame video | `flipbook.mjs`: [flipbook.md](flipbook.md); [finger-frame.md](finger-frame.md) |
| sound, multiplayer, level editor, imported 3D models | outside this version |

## Behaviour

**Coordinates.** Design pixels, origin top left, y down, radians, positive turns clockwise on screen. `scale` multiplies output only: the same program at scale 1 and 2 gives the same picture, with finer grain edges.

**Defaults.** Mark defaults scale with the stage's short side and are listed in [painting.md](painting.md).

**Broken colour.** A `wash` lays opaque brush strokes over a thin coat. In a large area each stroke is loaded from a small family round the colours given: a deep one, cooler and warmer neighbours, a quiet grey and a light one. Small things and limbs stay close to their own colour. Set `family` from 0 (only the colours given) to 1. A wash with `soft` has no drawn edge; its strokes make the edge and may reach past the shape, so pass `within` where they must not.

**Direction.** `createStage({ flow: follow([line, line]) })` gives the picture its movement: `follow` turns a few lines of the scene (a ridge, a leap, a gust) into a direction at every point. Washes, scumbles and hatches without their own `angle` or `flow` run along it, except small hard-edged washes, which are brushed along their own form. Layers do not inherit it.

**Density.** `scumble` gathers its patches in two places taken from the seed and leaves the rest quiet. Pass `focus: [[x, y]]` to put the work by the subject.

**Chalk.** A `stroke` or `hatch` 13 px wide or more is made of several narrow passes side by side over a thin smear.

**Light.** `wash` with `mode: "light"` brightens the paint already on the same plane and leaves bare parts of the plane alone. To move a glow, paint a soft wash on its own plane or sprite and set `light: true`: it brightens everything behind it. Use a strong colour with `soft`, and keep `opacity` for its strength.

**No picture of its own.** A new stage is bare paper. Setting, light and layout come from the brief. Seed a stage from its brief, or two pictures with the same calls will share a layout.

**Comic pages.** `panels` lays out a page and `paintPanel` paints into one panel, clipped, with a hand-drawn border. Export the page with `toBlob()`, or one panel with `toBlob({ crop: { x: panel.x, y: panel.y, w: panel.w, h: panel.h } })`.

**Paper.** One tooth field per stage, fixed to the paper. Marks on a moving plane or actor sample the tooth once, when painted, so grain does not swim under a sprite.

**Order.** Marks land in call order in their plane. A plane never affects one behind it. `glaze` multiplies what is on its own plane only.

**Determinism.** Same version, backend, options and calls give the same bytes on the same machine and browser build. Across GPUs the target is a visual match: mean absolute difference under 2 of 255 per channel. No `Math.random`, no clock, no dependence on frame rate. `render(time)` depends on `time` and actor state only. With `stage.loop`, frame `n` is the same however it was reached.

**Mark identity.** With `seed`, a mark depends on the stage seed, its own seed, its kind, shape and options. Without, on its number in the plane.

**Loops.** `seconds * fps` must be a whole number of 2 or more; anything else throws. Clips inside a loop restart their count at frame 0; a repeating clip whose length does not divide the loop throws in `stage.loop`, naming the clip and both lengths.

**Worlds.** `step` runs at 60 Hz with an accumulator limited to 6 steps per displayed frame. `pressed` holds for one tick, even when several run in a frame, and is not lost when none does. Losing focus releases every action. Keyboard, pointer and touch reach the same actions. `prefers-reduced-motion` turns boil off.

**Films and pages.** Film frames are numbered from 0 across all shots; frame `n` is the same however it was reached. A shot shorter than its transition throws. `pages` paints a page when first shown and keeps it. The page hook reports kind `film` or `pages` and its `frames`; `capture.mjs` turns pages into numbered PNGs and a PDF.

**Scenes.** Only the shown scene is drawn, stepped and in memory at full size. `prepare` paints ahead in slices under 12 ms. `show` resolves when the fade ends; input is ignored during it.

**Text.** `stage.text` makes HTML over the canvas: real text for screen readers, zoom and any script; a `button` is reachable by keyboard. It is not in PNG or video frames, so painted words use `lettering`.

**Space.** Marks belong to the ground, never to the screen: with the camera moving, a named mark stays on its ground point and its grain does not swim. Cards turn about their foot and fade before they show edge-on. The same frame number and state give the same picture, so a scripted camera exports as a film. Everything works from one HTML file opened from disk.

**Errors.** All throw `DaubwrightError` with a `code`, at the call and not at render time. An unknown option throws and lists valid ones. Non-finite numbers, an empty shape, or a colour other than `#rrggbb` throw. A lost WebGL context is restored by repainting from the recorded marks; if that fails, the page hook's `error` is set.

**Lifetime.** `dispose()` stops timers and listeners and frees GPU memory. Any later call throws `disposed`.

**Packaging.** ES modules, no runtime dependencies, no network access, works from any static host and from the single-file bundle. Browsers with WebGL2; the CPU backend works without it and in headless Chrome.

## More motion calls

Exported from `index.js`; signatures are in `engine-api.d.ts`.

| need | call |
|---|---|
| a film, a story with characters | `film({ cast, story, camera })`, `keys(t, [[second, value, how]])`: [stories.md](stories.md) |
| colour that soaks through a subject | `soak(stage, { w, h, a, b, from })`, then `.show(0 to 1)`: [thick-paint.md](thick-paint.md) |
| keyframes in a loop | `timeline({ seconds, tracks: { x: [[0, 10], [1, 40, ease.out]] }, loop, marks })`, then `.at(seconds)`; `ease` |
| motion that closes | `wave`, `wander(seed)`, `travel`, `repeats`, `through` |
| scrolling ground | `strip(stage, { length, height, overlap }, paint)`: a layer whose ends join |
| jointed characters | `puppet(stage, { rig, box, anchor, parts, poses, ink, boil, seed })` gives the `sheet` for `stage.actor`; rigs `personRig`, `quadrupedRig`, `birdRig`; `cycle`, `stepPose` |
| a horse or capybara, ready painted, from the side or coming at us | `beast(stage, { build: "horse", height, view, clips, coat, mane, line })` gives `sheet`, `clips`, `stride` for `stage.actor`; `view` `"side"`, `"front"` or -0.9 to 0.9 radians; clips stand, walk, trot, gallop, sit |
| keep a character for another project | `await saveCharacter(stage, { sheet, clips })`, `await loadCharacter(stage, file)`; it plays only the clips it was saved with |
| one painted shape becoming another | `morph` |
| a line that draws itself | `from` and `to` on `stroke` and `contour` |
| the person's video as a layer | `openVideo(file, { fps })`, then `footage`. This shows the video; it does not paint it |
| endless zoom | `zoom(stage, levels, { plane })`, then `.at(phase)` |
| take one colour out and give it back | `pigments(stage, { red: "#d03828" }, { except })`, then `.set({ red: 0 })` |
| paint leaves, lines stay | `bare` steps on the pose sheet, then `actor.paint` from 1 to 0 |
| cut a moving sprite to a shape; a picture on four corners | `cutter`; `onto` |
| camera zoom | `stage.camera.zoom`, scaled by each plane's parallax |
| collision, interaction | `overlap`, `slide(body, dx, dy, solids)`, `contains`; `meet(spots, { body, before, use, touch })`; `drag`, `rub` |
| does a loop join? | `capture.mjs piece --check-join` |

`sweep` and `rub` exist twice: here for collisions and gestures, and as `h.sweep` and `h.rub` for chalk.
