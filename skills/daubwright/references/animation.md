# Animation

Default: 3 to 6 seconds, 12 frames a second, seamless. Hand-painted motion looks better held than smooth.

## Method

1. Say what moves, why, and what stays still. One main action, one or two slow supporting ones, stillness elsewhere.
2. Paint still things once, on their own `stage.plane`.
3. Make each moving thing an actor: `stage.actor({ plane, at, sheet: { box, anchor, boil: 3, poses }, clips })`. A pose is a function that paints on the surface it is given, so `h.subject` works in it. 3 to 6 poses are plenty. Give paint and lines `seed` names that are the same in every pose.
4. In `update({ phase, frame, seconds })` only move things: actor `x`, `y`, `rotation`, `scaleX`, `opacity`, `play(clip)`; sprites; `stage.camera`. `phase` runs from 0 up to, not including, 1. Do not paint there.
5. Capture `--sheet` first. It takes eight even steps, which can all land on the same pose of a cycle, so name the frames of one cycle with `--sheet-frames 0,2,4,6,8,10`. Judge the poses side by side, then make the GIF or MP4.

For things that grow, are cut or come apart, paint the whole thing in 4 to 6 lengths, and give the cut its own drawn edge; the falling piece is a separate actor or sprite that starts exactly where it was.

## Closing the loop

- Every motion completes a whole number of turns: `wave(phase, 2)`. No clock, no accumulating state.
- Things that travel leave the frame and re-enter, or fade at both ends: `t = (phase + i / n) % 1`.
- `--twice` renders two runs and compares every byte. It proves repeatability, not that the join looks smooth: watch the last and first frames next to each other.

## Lines that breathe

`boil: 3` in an actor's sheet draws its lines three times, a hair apart, and swaps them a few times a second. The paint keeps still, so nothing flickers. Boil moving things only; use `boil: 1` for heavy or mechanical ones. A repeating clip must divide the loop: its holds, added up, go into `seconds * fps` a whole number of times, or `stage.loop` throws and says so.

## Moving well

- **Anticipate, act, settle.** Unequal holds: 4 frames before a jump, 1 or 2 in the air at speed, 3 on landing.
- **Arcs.** Hands, heads and tails travel in curves.
- **Drag.** Hair, ears, scarf and tail follow 1 to 3 frames late: `wave(phase, 1, -0.08)`.
- **Weight.** Heavy things have few poses and long holds.
- **Ready rigs.** `personRig`, `quadrupedRig` and `birdRig` with `stepPose` and `cycle` give walks, trots and wingbeats whose feet do not skate; `puppet` paints each part once and bends it. See `engine/engine-api.d.ts` and `index.js` for their options.
- **Walk**, 8 poses a cycle at 12 fps: contact, down, passing, up, then mirrored. The body is lowest at down, highest at up. The standing foot moves back exactly as fast as the ground.
- **Run**: 4 to 6 poses. People are in the air once per step; a galloping dog or horse twice per cycle or once.
- **Wings**: down fast, up folded and slower.
- **Idle**: breathing is 2 to 4 px of chest and shoulders; a blink is 2 frames, once in the loop.
- Turn a painted sprite by up to about 8 degrees; beyond that, paint another pose, or the paper grain turns with it.

## Ground that scrolls

`strip(stage, { length, height }, paint)` returns a layer whose ends join along a ragged brush edge; place it as sprites at the positions `repeats(-phase * length * turns, length, width)` gives. Paint outlines that are the same at `x` and `x + length`. Speed is `length * turns / frames` px a frame; a planted foot moves back by exactly that. Start splashes and dust on the frame the foot lands, at the foot, and let them travel with the ground.

## Clips that do not loop

A story, or anything with characters, cuts or a camera, is `film()`: see [stories.md](stories.md), "Shots must connect". That rule holds for a two-shot clip as well as for a film.

There is no sound.
