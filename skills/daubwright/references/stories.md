# Comics, books, films and storybooks

Read [characters.md](characters.md) first. A story lives or dies by recognising the same person on every page.

## The character comes first

1. Write a sheet of facts that never change: head count, silhouette, two or three colours, the one thing they always wear or carry. Give every main character a silhouette nobody else in the story has.
2. Draw the character with **one function** built on `h.subject`: `hero(surface, { x, y, size, pose, look, mood, id })`. Every panel, page and shot calls it. Never redraw them by hand in a panel. Pass `id` into the seeds so that each drawing keeps its own marks.
3. Give it 6 to 10 poses as angles or points, and 4 moods made only of brows, lids and mouth.
4. Render a model sheet first, as its own page file beside `main.js`: front, side, back, the poses, the moods, all characters in a row at true relative size. Fix it there. Compare each finished page with it.

## Plan in pictures

Write one line for each panel or shot: what changes. If nothing changes, cut it. For a one-page comic the order is: model sheet, all panels blocked in plain shapes, then paint. For a book, block all pages at once at a small size with plain shapes and look at them together before painting any.

- One idea a panel. Vary the distance: far to say where, middle for action, close for feeling. Do not use the same framing twice running.
- Reading order is left to right, top to bottom; for other scripts mirror the page. The eye should leave a panel in the direction of the next.
- Keep left and right constant: if she walks to the right, she walks to the right until the story turns.
- End a right-hand page on a question. Give the biggest moment the biggest panel.

## Comic strip, comic book

`new-study.mjs my-book --kind book`. `stage.pages([page1, page2])` takes functions that each paint one page on the surface they are given. A strip is one page.

| layout | `rows` for `panels({ x, y, w, h, rows, gutter, slant })` | for |
|---|---|---|
| strip | `[{ height: 1, cells: [1, 1, 1] }]` on a wide page | a joke, one beat each |
| steady | three rows of `[1, 1]` | talk, slow time |
| opening | `[{ height: 2, cells: [1] }, { height: 1, cells: [1, 1, 1] }]` | place, then people |
| chase | `[{ height: 1, cells: [2, 1] }, { height: 1, cells: [1, 2] }]` with `slant: 12` | speed |
| splash | one panel, or a bare page with no frame | the moment |

- Paint each panel through `s.view({ within: frame, seed })`, past its edges, then one contour of the frame. Keep panels simple: `h.ground` for the place, the character, at most two objects. A foot or a wing may cross the frame once in a book.
- Leave calm paint where words will go **before** painting. Words are read first at the top left.
- `say(surface, text, { x, y, to, kind, size, width })` sizes a balloon to its words. `kind` is `speech`, `thought` or `caption`; `to` is the mouth; the tail points at it and stops about a quarter short, so put the balloon to the side of the head, never straight above. Leave a space at both ends of a line that fills its balloon, and give lettering under 30 px a `width` of at least 3. Under 25 words a balloon, 3 balloons a panel. The first speaker sits higher and to the left. No balloon covers a face or a hand.
- Give `say` a place where the whole balloon fits its panel; it returns its box. `size` at least 1.6 % of the page's height, 2 % for young readers. `lettering` draws A to Z, digits and common marks as capitals. For any other script use `text(stage, words, { plane, at, font })` with a font that has it.
- Sound words are drawing: `lettering` large, in the accent colour, along the action.
- Export: `capture.mjs my-book --out out/page.png --out out/book.pdf --page-mm 170` writes `page-01.png` and so on (plain `page.png` if there is only one), and one PDF page each. Use `--scale 2` for print.
- Folded and stapled books need a page count that divides by 4, cover included.

## Animated story, short film

`new-study.mjs my-film --kind film` starts from a small finished film; keep its shape and replace what is drawn and what happens. **You write two things only: the cast, which is everything that is drawn, and the story, which says what is where at each moment.** `film()` does the rest: it paints each drawing once, keeps it, bends, shades, cuts and exports. Do not write a player, a paint store, a compositor or a canvas of your own.

```js
import { blob, film, keys } from "./engine/index.js";
import { hand } from "./engine/hand.js";
const cast = {
  street: { w: 2600, h: 720, paint(s, h) { /* the whole place, wider than the frame */ } },
  body: { w: 240, h: 300, anchor: [120, 280], paint(s, h) { h.subject(s, blob([...]), { color: ["#7d5236"], seed: "body" }); } },
  arm: { w: 160, h: 60, anchor: [20, 30], paint(s, h) { /* painted straight, from the shoulder to the right */ } },
  face: { w: 120, h: 90, anchor: [60, 45], paint(s, h, { mood }) { /* params: one painting for each mood used */ } },
};
const walk = (t) => keys(t, [[0, 200], [3, 1100, "linear"], [3.4, 1140, "out"]]);
film({
  width: 1280, height: 720, seconds: 8, seed: "my-film", hand, cast,
  world: { w: 2600, h: 720 }, cuts: [3.4],
  camera: (now) => now < 3.4 ? { x: walk(now) + 120, y: 360 } : { x: 1180, y: 300, zoom: 1.8 },
  story({ t, put, group, where, shadows }) {
    put("street"); shadows({ lean: -0.7 });
    group({ x: walk(t), y: 610, casts: true }, () => {
      put("body"); put("face", { y: -240 }, { mood: t < 4 ? "calm" : "glad" });
      group({ x: 40, y: -180, rotation: keys(t, [[4, 1.2], [4.6, -0.3]]) }, () => put("arm"));
    });
  },
});
```

**One world, one camera.** All shots happen in the same place at the same time, and a cut is the camera jumping: list its second in `cuts` and give `camera` another view from then on. That way nobody can change size, place or colour from one shot to the next. Another place is another part of the world, or another set of `put`s after the cut.

| to | write |
|---|---|
| move, turn, grow | `keys(t, [[second, value, how]])` for `x`, `y`, `rotation`, `scale`, `opacity`. `how`: smooth when left out, `"linear"`, `"in"`, `"out"`, `"hold"`, `"settle"`. Use `t` for what is drawn and `now` for the camera and what glides |
| joints | a `group` in a `group`: the arm in the body, the hand in the arm. A painted part turns about its `anchor` |
| legs with knees, feet that stay planted | `const rig = skeleton({ thigh: { at: [0, 0] }, shin: { at: [0, 60], parent: "thigh", tip: [0, 120] } })` in the group of the hip, then `const leg = solve(rig, reach(rig, {}, ["thigh", "shin"], foot, 1))`: `leg.joint("shin")` is the knee, `leg.tip("shin")` the foot. Give `foot` a place on the ground that stays while the body moves on |
| somebody who rides on another | put the rider inside the carrier's group, or at `where(...)` of the carrier; `along` a neck, at a point of the same line |
| turn round | paint the front or a turned head as a param and pass through it for two or three poses, or let the turn happen behind something or on a cut; `scale: [-1, 1]` flips |
| a long arm, neck, tail, rope | paint it straight, from its anchor to the right, and `put(name, { along: [[x, y], [x, y], [x, y]] })`; `repeat: true` for a chain or a road |
| bend a whole drawing | `put(name, { bend: ([x, y]) => [x2, y2] })`: cloth in wind, a breath, a sway; by joints with `skin(rig, solve(rig, pose), { bones })`; everything in a `group` as one picture, the same way |
| something held | `where([x, y])` inside the group gives the hand's place in the world; `put` the thing there |
| expressions, blinks, wing beats | `params`: each new set is another painting, so choose from a few, never a number that glides |
| near and far | `group({ parallax: 0.5 }, ...)` for hills, `1.3` for grass in front, `0` for a title that stays on the screen |
| long shadows | `casts: true` on whoever stands on the ground, and `shadows()` where they fall, after the ground and before the figures |
| night, a lamp | `dark({ lights: [[x, y, radius]] })`, then a soft drawing with `light: true` |
| colour that soaks through a subject | `put(name, { soak: { name, params, at, from } }, params)`: see "Colour that soaks" in [thick-paint.md](thick-paint.md) |
| words | a drawing like any other, with `h.letters`, in `group({ parallax: 0 })` |

Every option, with its default: `film` in `engine/engine-api.d.ts`.

**Shots must connect.** A film is one continuous action seen from several places, not a row of pictures. For every video, however short:

- **An action shows its start, its middle and its end.** A hand reaches, closes, lifts. If there is no time for all three, choose a smaller action.
- **Nobody teleports.** Whoever leaves on the right comes in from the left. If somebody is somewhere new, we saw them go, or the first thing in the shot shows how they came.
- **Something carries every cut** into the next shot: a movement that goes on, a look and then what is seen, a shape in the same place on the screen, or an object that passes through. Name it in the plan. If you cannot, it is not a cut yet.
- **Screen direction holds.** Whatever moves right keeps moving right after the cut, at about the same speed.
- **Nothing holds still for more than about half a second without life in it:** breath, a blink, hair, steam, a flicker.

**The method: move first, paint last.**

1. **Write the joins.** One line for each shot: `what happens, start / middle / end | what carries us into the next shot | direction`. Read only the middle column down the page; it should tell a chain of causes.
2. **Draw the cast and write the story**, then look at them flat. `--rough` shows the same drawings and the same story in plain shapes, in seconds:
   ```sh
   node "$S/scripts/capture.mjs" my-film --rough --sheet out/rough.png --sheet-every 0.25
   node "$S/scripts/capture.mjs" my-film --rough --joins out/joins.png --out out/rough.mp4
   ```
   `joins.png` has a row for each cut: every quarter second from one second before to one second after, with the first frame of the new shot in red. It also names any stretch longer than half a second in which nothing moves. Read each row as if it were one shot. Is the carrying thing on both sides of the red frame, on the same side of the screen, going the same way? Fix it until every row reads.
3. **Paint a few frames:** `--sheet out/paint.png --sheet-frames 12,70,130`. Only what those frames show is painted. Improve the drawings; what you do not change is not painted again, as long as `--scale` and the film's size stay the same.
4. **Paint a part** if you like, `--part 3,5 --out out/part.mp4`, then **the whole**: `--out out/film.mp4`. A cast of forty drawings at 1920 x 1080 took under two minutes to paint and one and a half to save thirty seconds, on four cores without a graphics card.
5. **Before sending,** make `--joins` again from the painted film, look at every row, and play it through once more. Say which joins are weakest.

Also:

- A shot lasts 2 to 6 seconds and holds one action. In each, move one thing well and one thing slowly.
- Keep to the drawings the story needs. A close shot needs its drawing finer; the tool sees that and paints it so.
- It must be clear without sound; there is none. Put captions on screen long enough to read twice.
- Shots made as separate pieces, or by a 3D page, are joined with `film.mjs`, and `--joins-at 36,72` tells `--joins` where they begin. A film of stage planes, with a `fade`, `wipe` or `bloom` between places, is `scenes(stage, { ... }).film([...])` in `stage.loop`.

**From a finished comic:** reuse the character function and the palette, not the page. Recompose each panel for the wide frame, split it into back, character and front layers, replace balloons with captions that appear one at a time, and add the movement the panel implied. Panning across the page itself is only an animatic.

## Flipbook drawn from scratch

Use `stage.pages` for turning pages, or `stage.loop` at 8 to 12 drawings a second for the flipping itself. Each page changes by one small step; 24 to 60 pages. Keep the action near the outer edge, where the thumb shows it, and the spine side quiet. The last page should send the reader back to the first. A book turned by dragging, and print sheets with cut marks, are in `assets/engine/flipbook.js`: see the end of [flipbook.md](flipbook.md).

## Flipbook from the person's own video

`scripts/flipbook.mjs` does this: see [flipbook.md](flipbook.md).

## Finger frame

Fingers that frame a painted view in the person's own video: see [finger-frame.md](finger-frame.md).

## Interactive storybook

`--kind world`, state `{ scene, time, done }`, and `scenes(stage, { ... })` with `show.view({ scene, from, progress, by: "wipe" })` called in `present`. Each scene has one thing to do that moves the story, reachable by pointer, touch and keyboard, and something small to find. Story text goes through `text`, which also puts a real element there to be read aloud. Offer back, next and, at the end, read again.
