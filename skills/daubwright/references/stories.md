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

`new-study.mjs my-film --kind film`. There is one way to make a film: `show = scenes(stage, { street: { planes }, room: { planes } })`, then `stage.loop(show.film([{ scene, seconds, by, over, update }], { fps }))`. `by` is `cut`, `fade`, `wipe` or `bloom`, and `over` its length in seconds. Reuse one character sheet for actors in every scene.

**Shots must connect.** A film is one continuous action seen from several places, not a row of pictures. For every video, however short:

- **An action shows its start, its middle and its end.** A hand reaches, closes, lifts. If there is no time for all three, choose a smaller action.
- **Nobody teleports.** Whoever leaves on the right comes in from the left. If somebody is somewhere new, we saw them go, or the first thing in the shot shows how they came.
- **Something carries every cut** into the next shot: a movement that goes on, a look and then what is seen, a shape in the same place on the screen, or an object that passes through. Name it in the plan. If you cannot, it is not a cut yet.
- **Screen direction holds.** Whatever moves right keeps moving right after the cut, at about the same speed.
- **The same thing looks the same.** A place, a frame, a prop and a character keep their shape, size and colours from shot to shot. Paint each once and reuse it. A closer view is the camera coming nearer to everything, not one thing growing.
- **Nothing holds still for more than about half a second without life in it:** breath, a blink, hair, steam, a flicker, a line that boils.

**The method: move first, paint last.**

1. **Write the joins.** One line for each shot: `what happens, start / middle / end | what carries us into the next shot | direction`. Read only the middle column down the page; it should tell a chain of causes.
2. **Rough version.** Build the whole film with flat shapes and real timing. The film starter has `const ROUGH = true` for this. No detail.
3. **Check the joins** before any painting:
   ```sh
   node "$S/scripts/capture.mjs" my-film --joins out/joins.png --out out/rough.mp4
   ```
   `joins.png` has a row for each cut: every quarter second from one second before to one second after, with the first frame of the new shot in red. It also names any stretch longer than half a second in which nothing moves. Read each row from left to right as if it were one shot. Is the carrying thing on both sides of the red frame, on the same side of the screen, going the same way? Fix it and capture again until every row reads.
4. **Play the rough film through** if you can play video; otherwise read the whole of it as `--sheet` pages of up to 24 frames, a quarter of a second apart.
5. **Paint.** Set `ROUGH` to false and paint places, props and characters over the shapes that already work. Do not change timing now.
6. **Before sending,** make `--joins` again from the painted film, look at every row, and play it through once more. Say which joins are weakest.

Also:

- `update` only moves things; planes and poses are painted before the film starts. Painting before the page is ready has a limit of 120 seconds; raise it with `--timeout`.
- A shot lasts 2 to 6 seconds and holds one action. Use `fade` or `bloom` only for a change of time or place; it does not excuse a join that has nothing to carry it.
- In each shot move one thing well and one thing slowly. A slow slide over layers at different speeds gives depth; keep it under a tenth of the frame's width a second, unless it follows somebody.
- A thing held, a string or a leash is drawn to the same named point in every pose, such as `mouth`, and that point is where the prop goes.
- It must be clear without sound; there is none. Put captions on screen long enough to read twice.
- Shots joined with `film.mjs` or made by a 3D page do not know their cuts: give them with `--joins-at 36,72`, counted in frames.

**From a finished comic:** reuse the character function and the palette, not the page. Recompose each panel for the wide frame, split it into back, character and front layers, replace balloons with captions that appear one at a time, and add the movement the panel implied. Panning across the page itself is only an animatic.

## Flipbook drawn from scratch

Use `stage.pages` for turning pages, or `stage.loop` at 8 to 12 drawings a second for the flipping itself. Each page changes by one small step; 24 to 60 pages. Keep the action near the outer edge, where the thumb shows it, and the spine side quiet. The last page should send the reader back to the first. A page turned by dragging and print sheets with cut marks are not here yet.

## Flipbook from the person's own video

`scripts/flipbook.mjs` does this: see [flipbook.md](flipbook.md).

## Finger frame

> **NOT IMPLEMENTED in this version.** The idea: someone makes a frame with their fingers in a video, and inside it the world is painted.

- The painted part belongs to the space between the fingers: it follows their four corners in perspective, and the fingers stay in front of it.
- The surprise is the difference. Inside the frame show the same place changed by one idea, lined up with the real one at two or three edges.
- Let the frame open slowly, hold still for at least a second, and end on a change: it widens to fill the picture, or something steps out.
- Film with hands clearly lit against a plain area, thumbs and first fingers fully in view, with little camera shake.
- Until it exists, offer a drawn version: paint the hands and the frame as an ordinary film.

## Interactive storybook

`--kind world`, state `{ scene, time, done }`, and `scenes(stage, { ... })` with `show.view({ scene, from, progress, by: "wipe" })` called in `present`. Each scene has one thing to do that moves the story, reachable by pointer, touch and keyboard, and something small to find. Story text goes through `text`, which also puts a real element there to be read aloud. Offer back, next and, at the end, read again.
