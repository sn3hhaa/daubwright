# Interactive scenes and games

Start with `new-study.mjs my-world --kind world`. A scene responds; a game adds a goal, a way to fail or finish, and a restart.

## Structure

- **Paint first, play after.** Paint planes, layers and actors once while loading. During play only move them: no `wash`, no `h.` calls in `step` or `present`.
- `stage.world({ state, actions, step, present, report })`. `step(state, input, dt)` runs 60 times a second at a fixed `dt`; all rules live there. `present(state)` moves actors, sprites and `stage.camera` to match, and changes no rule.
- `actions: { jump: ["Space", "KeyW"] }` maps names to `KeyboardEvent.code` values. Read `input.held("jump")`, `input.pressed("jump")`, `input.pointer.down`, `.worldX`, `.worldY`. Always offer pointer or touch as well.
- `report(state)` returns the few facts worth testing: position, score, won.
- `text(stage, words, { plane, at, size, width })` and `button(stage, label, { id, plane, at })` paint words into the picture with a real element over them. A button presses the action code `button:<id>`.
- Two pictures of one thing (dim and lit, shut and open) with their `opacity` crossed over is the cheapest way to make the world answer.

## Planes

| plane | moves with the camera | content |
|---|---|---|
| sky | 0.1 to 0.4 | air, no contour |
| far | 0.4 to 0.7 | silhouettes |
| play | 1 | ground, things to touch |
| front | 1.2 to 1.5 | few large grasses or frames, never hiding play |

`stage.plane(name, { depth, parallax, area })`: a plane that scrolls at rate r needs an `area` of width view + (world - view) x r. Keep one under about 4000 x 1000 px and join sections beyond that. Shapes that must reach the edge run 30 px past it. `parallax: 0` for words.

## Making the look playable

- Anything the player can touch goes through `h.subject` or has the accent colour; scenery is `h.ground` and `h.rub` only. Test it on the grey squint.
- Collision shapes are simple and a little smaller than the art for dangers, a little larger for rewards.
- Sprites: 3 to 6 painted poses per action, chosen by state. Flip for direction with `actor.scaleX = -1`.
- Feedback within 100 ms: a pose, a small pop in scale, a dab of colour.
- Movement: approach the wanted speed, do not set it. For jumps allow a press 0.1 s early and 0.1 s after leaving a ledge.

## Design

1. The verb: glide, gather, jump, sort, grow, follow, hide.
2. The first ten seconds teach it with no text beyond one line.
3. One rising pressure or one unfolding surprise.
4. An ending the player notices, then restart by key and by pointer.

For a scene without goals: three discoveries at least, each a response to approach, touch or waiting.

## People can use it

Keyboard and pointer or touch both work, including restart. Text is real text, at least 16 px, on a calm area. Nothing depends on colour alone. Offer less motion when `matchMedia("(prefers-reduced-motion: reduce)").matches`: stop boil, bob and shake. No flashing above 3 times a second. Do not start sound without a gesture.

## Space you can walk into

Two ways. **Layers**, when the view only slides: five or more planes, near ones moving faster, mist as pale `soft` washes between them, and things that swap to a closer drawing as the visitor approaches. **Real 3D**, when they walk in, turn round or the camera travels: start with `new-study.mjs my-place --kind space` and read [space.md](space.md).

## Designing a dream

A dream is not a realistic place with odd colours. It has rules of its own, and the visitor finds them out with their hands. For each place in the world write one line for each of these:

| | ask | example |
|---|---|---|
| one broken rule | which law of the ordinary world does not hold here? Only one, and it always behaves the same way | shadows stay behind when you walk away, and can be stood on |
| how it is found | what will they do by accident in the first ten seconds that shows it? No text explains it | the path leads past a lamp, so that their own shadow is left on the wall |
| one clear thing to do | a verb that uses the broken rule | leave shadows as steps up to the window |
| its own light and palette | where does the light come from, and which colours exist only here? | one low lamp; plum, brass, a single green |
| the way on | what do they do to travel, and what of the next place shows before they arrive? | climb through the window; the sound of rain is drawn on its glass |

- Three to five places are enough. No two share a rule, a light, a floor or a horizon. Vary closeness: a cupboard after a plain.
- Everything apart from the broken rule stays dependable: controls, what can be touched, how to go back.
- Carry one thing through all places (a companion, an object, a colour) so that they add up to one dream. Let the last place use two earlier rules together.
- Nothing punishes. Falling lands somewhere interesting.
- In 3D: a landmark in every view, slow turning, no forced rolling of the camera, a setting for less motion. Mist hides the edge of the world and thins where they go. Marks belong to surfaces, never to the screen.
- Test with somebody who was told nothing: they should find the rule within half a minute and say it in their own words.

## Test

```sh
node "$S/scripts/capture.mjs" my-world --play "right:90,act:5,wait:30" --out out/a.png
```

This presses actions for a number of steps and prints `report()`. `right+jump:12` presses together; `at 300 200:40` holds the pointer there. Play the whole game to its end this way at least once, and restart it. Test the ending and restart by pointer as well as by key. Real frame rate and real touch need a real browser: `serve.mjs my-world`.

Share as one file with `bundle.mjs`.
