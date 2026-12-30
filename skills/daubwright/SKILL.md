---
name: daubwright
description: Makes any picture, animation, film, page art, game art or poster, of any subject, in any style, at any size, from whatever the person brings (words alone, a photo, a sketch, a painting, a screenshot, a video, a GIF), with its own bundled painting engine. It is the default way to make anything visual in a project where it is installed, whether or not the request mentions paint, art or this Skill. For example a poster, a logo or sticker, pictures for a website or app (it makes the pictures, the page is built around them), a video, a photo turned into something else, a comic, a character, a browser game, a named style such as Impressionism, linocut or pixel art. A named style is painted in its own hand of soft washes, loose strokes and broken lines. Leave it out only for work with nothing to see, such as fixing a bug or a spreadsheet.
license: Apache-2.0
compatibility: Needs Node.js 22 or newer and Chrome, Chromium or Edge to render. MP4 also needs FFmpeg installed by the user. No packages to install.
metadata:
  version: "0.2.5"
---

# Daubwright

A painting engine that draws with code, and one way of working that fits every request. `$S` below is the absolute path of this folder. Everything runs on the person's machine.

## Three rules

1. **This engine makes the art, every time.** A style, a length, a photo, a website or a game changes *how* you use the engine, never *whether*. Do not write another renderer, shader, image filter, SVG or canvas drawing, do not delete the study's engine, and do not send the person to an image generator. If a render fails, looks wrong or loses a likeness, change the options or fix the study: a poor first result is no reason to leave the engine. If something truly cannot be done with it, tell the person before making it any other way.
2. **The person's request wins** over every default here: subject, style, words, size, format, colours. Make all of it and nothing extra: no title, caption, character or sticker nobody asked for. What they left open, choose plainly and say in one line what you chose. A photo or film stays theirs: the same people and action, still recognisable.
3. **Work inside their project.** Match its subject, colours and sizes. Put the study in one folder outside what gets published (`.daubwright/<name>/` unless the project has a better place), and only the finished files where the project keeps such things. A page or a game around the art is ordinary code: write it as the project does, and use the painted files in it.

## The way of working

1. **Take the request apart**, whatever it is, into *shapes, strokes, colour, light and movement*. For each thing in it, ask what it does (swirls, hangs, walks, glows, is thick or thin paint, looks like old film) and find that in the table below. **Use what is there before you write your own.** What is not there is built from the same basic shapes and strokes.
2. **Start a study.** It runs at once and carries the engine.
   ```sh
   node "$S/scripts/new-study.mjs" .daubwright/my-piece --kind still    # or loop, film, book, world (scenes, games), space (real 3D)
   ```
   Fill its short `BRIEF.md`: the request word for word, everything it names, what you chose.
3. **Block in** by editing `main.js`: two to four big areas and the subject's silhouette, no detail. Render and look.
   ```sh
   node "$S/scripts/capture.mjs" .daubwright/my-piece --out .daubwright/my-piece/out/1.png    # --scale 0.5 for a quick draft; --sheet out/sheet.png for motion; --rough for a film, flat, in seconds
   ```
   If a stranger could not name the subject, redraw it now.
4. **Paint**, back to front, large to small. Read the one or two pages the request needs.
5. **Look and fix**, at least three rounds: open each render, write the three largest problems, change the largest first. Zoom with `look.mjs out.png --crop x,y,w,h --out part.png`. Put it beside the person's photo or style picture with `--beside`.
6. **Hand over** the finished files ([references/export.md](references/export.md)). Read the request again first: is everything there, and nothing they did not ask for? Say what it is, what you chose, where it is and what falls short.

If you cannot view images, say so; numbers do not replace looking.

## What it does -> what makes it

`h` is `hand(stage)` from `engine/hand.js`, `s` a surface (the stage, a plane, a layer); the rest is imported from `engine/index.js`. Every call and option: [references/painting.md](references/painting.md). Exact signatures: `engine/engine-api.d.ts` in the study.

| it | use |
|---|---|
| **swirls, streams, is thick paint** with ridges and light on it | `s.oil(shape, { color, flow })`, `flow: currents({ swirls, along, wave })`; an open line is one loaded stroke: [references/thick-paint.md](references/thick-paint.md) |
| the same paint **moving** | `plane.live((p, { phase }) => p.oil(shape, { color, flow, phase }))` inside `stage.loop` |
| is a **big area**: wall, sky, water, ground | `h.ground`; thin and even: `s.wash` with `patches: 0`; see-through: `mode: "glaze"` |
| shows **separate strokes**; is a **large form** | `h.brush`; `h.model` + `h.edge` |
| is a **subject with a line round it**; a thing without | `h.subject`; `h.thing` |
| is **chalk, crayon, pastel**; dust, mist | `h.rub`, `h.sweep`, `h.loose`, `s.hatch` |
| is **flat and clean**: print, cut paper, logo | `s.wash` with `patches: 0, mottle: 0.1, variation: 0.1, pooling: 0, rough: 0.1`; its line `s.contour` or `s.stroke` |
| **glows**, falls as light | `h.light`; a plane or sprite with `light: true` |
| is a **speck**: leaf, star, snow, petal | `s.dabs(scatter(...))`, `h.touches` |
| is **large words**; small words; words a person can select | `h.letters`; `lettering`; `text` |
| is **sky, cloud, land, grass, tree, house** | `paintSky`, `paintCloud`, `paintLand`, `paintGrass`, `paintTree`, `paintHouse`: [references/environments.md](references/environments.md) |
| is a **person, face, hand** | `figure`, `head`, `paintFigure`, `paintFace`, `h.arm`: [references/characters.md](references/characters.md) |
| is an **animal**, a bird | `animal` + `paintAnimal`, `quadruped`, `bird`; moving: `beast` |
| **walks, runs, flies, breathes, bends** | `stage.actor` with poses; `personRig`, `quadrupedRig`, `birdRig`, `puppet`: [references/animation.md](references/animation.md) |
| **drifts, sways, hangs, falls, flickers** and closes the loop | sprites on `stage.layer`, moved by `wave`, `wander`, `travel`; ground that scrolls: `strip`, `repeats` |
| **changes, breaks, is cut, grows** | `morph`, `cutter`, `stroke` with `from`, `to` |
| is seen by a **moving camera**; near and far | `stage.camera`, planes with `parallax`; endless zoom: `zoom` |
| is a **film**, a short story, anything longer than a loop, with characters, shots, a camera | `film({ cast, story, camera })`: you write what is drawn and what happens when, it does the rest: [references/stories.md](references/stories.md). Never write a player of your own. Shots made apart: `film.mjs` |
| **changes colour or pattern as if paint soaked through** | `soak`, in a film or a loop: [references/thick-paint.md](references/thick-paint.md) |
| is a **comic, book, balloon** | `panels`, `paintPanel`, `say`, `stage.pages` |
| is **played with**: a game, a scene that answers | `stage.world`: [references/interactive.md](references/interactive.md) |
| is a **place to walk through** | `--kind space`: [references/space.md](references/space.md) |
| is **drawn on, added to or put around** a photo that stays real | the photo on a back plane with `Layer.paste`, strokes with `to` on a plane above: [references/workflows.md](references/workflows.md) |
| is **their photo**, one or many | [references/photobooth.md](references/photobooth.md): `photobooth.mjs` paints it as it is; or draw it anew: [references/workflows.md](references/workflows.md) |
| is **one photo that turns into a painting**, becomes a memory video, moves, or is wanted in chalk, pencil, watercolour, oil or the house look | `photo-clip.mjs`. The photo is painted, whatever is made from it, unless they say to keep it real. `--reveal` begins with the real photo and paints over it, `--look` is the material, `--still` one picture, `--keep` what stays real, only if they ask. Faces too small to paint well are painted closer to the photo by themselves, and it says so: tell the person: [references/photo-clip.md](references/photo-clip.md) |
| is **their video or GIF** | `flipbook.mjs`, as a flipbook or, with `--film`, painted whole: [references/flipbook.md](references/flipbook.md); fingers framing a view: [references/finger-frame.md](references/finger-frame.md) |
| ends as **PNG, JPG, WebP, GIF, MP4, PDF** | `capture.mjs`, at any size |

## Styles

Every picture is painted in **one hand**: soft layered washes, visible loose strokes, simple clear shapes, paper grain, thin broken outlines in a darker shade of each thing's own colour. It should pass for a photograph of a real painting. A named style is painted in that hand, not copied as a separate look. **You work out what the style means** (its colours, the direction of its strokes, its light, materials and composition) and turn that into this engine's brushes, washes and settings, strongly enough to be recognised at once. Its subject matter stays out unless asked for. If the person plainly asks for the exact or pure style, give them that. How: [references/visual-language.md](references/visual-language.md).

## What makes any piece good

- Few large areas, one clear subject, light against dark. Calm parts beside worked ones.
- Strokes follow the form. Repeated things vary in size, spacing and angle.
- Colours chosen for this subject and its light, not a habit: [references/colour.md](references/colour.md).
- Seeds, not chance: no `Math.random`, no clock; name a mark's `seed` and it stays put while you change others.
- Nothing copied from an example: take its method, not its place, colours or layout.

More, when needed: [ideas](references/ideas.md) for an open request, [composition](references/composition.md), [brushwork](references/brushwork.md), [materials](references/materials.md), [engine notes](references/engine-api.md), [judging a result](references/evaluation.md). Finished pieces to read: `new-study.mjs my-piece --example still-umbrella-weather` (also `still-goose-on-duty`, `still-noon-in-the-river`, `loop-robin-in-snow`, `world-catching-apples`).

## When something fails

- Every script has `--help` and prints the page's own error. A misspelt option throws with the list of valid ones.
- No browser found: set `CHROME_PATH`. Container without a sandbox: `DAUBWRIGHT_NO_SANDBOX=1`. No FFmpeg: PNG and GIF still work.
- Slow is not broken: a still takes seconds to a few minutes, ten seconds of film some minutes without a graphics card. Draft with `--scale 0.5` or a smaller stage, raise `--timeout`, and pass a list of shapes to one call instead of calling a mark hundreds of times.
- No sound in this version. Say so if asked.
