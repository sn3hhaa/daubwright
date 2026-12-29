---
name: daubwright
description: Makes pictures, animations and games with code that look hand-painted in gouache, chalk and crayon. Use whenever someone asks for an illustration, poster, card, cover, comic, storybook, portrait, character, animal, landscape, looping GIF, short video or animation, flipbook, small browser game, 3D place to walk through, or pictures for a website, in plain words and without naming a style ("make a poster for our jazz night", "draw my dog", "a video of a boat at sea"). Also when they bring a photo, sketch, video or screenshot to be redrawn, turned into an animation or comic, or made into a flipbook, painted film or photo booth strip (with kawaii stickers, a border or words if they ask), or a clip of fingers framing a view. The result always looks painted by hand, at any size and in any colours, unless they ask for another drawn style. Not for photoreal pictures or photo retouching, pixel art, flat vector logos and icons, charts and diagrams, or building an ordinary website or app.
license: Apache-2.0
compatibility: Needs Node.js 22 or newer and Chrome, Chromium or Edge to render. MP4 also needs FFmpeg installed by the user. No packages to install.
metadata:
  version: "0.2.1"
---

# Daubwright

Paint with code: opaque uneven gouache, chalk and crayon rubbed over it, one loose broken line in a darker shade of the thing's own colour. The result should pass for a photograph of a painting made by hand.

**That look is the default for every request**, however short, and the person need not know any style words. Subject, place, colours, mood, size and format come from their request. Another style only if they ask for one. Any subject is welcome.

**Make what was asked, all of it and nothing extra.** The person's words, photos and video decide the subject, story, wording, style details, size and format. Add no story, title, world, character, caption or sticker that nobody asked for. Where something is not said, choose the plainest thing that serves the request, and say in one line what you chose. A photo or video stays theirs: the same people, the same action, the same order, still recognisable, now painted. An open request, such as "surprise me", is an invitation to invent. Words they give are used exactly as given, spelling and all.

`$S` below is the absolute path of this folder. Everything runs on the person's machine with the painting engine in `$S/assets/engine/`. Do not answer a request with a prompt for an image generator.

**The result is a finished file, saved where the person is working**, not in a temporary folder or only inside the piece's own folder: a PNG for a picture, an MP4 for a clip, animation or film, a PDF or PNGs for a comic or book, unless they name another format. Give it a plain name from the request (`jazz-night-poster.png`) and say its full path. Make the file yourself with the scripts; send the person to one of the ready-made pages only if they want to do it by hand. An HTML page alone is the result only when they ask for a page, a game or a place to explore; then save it as one file with `bundle.mjs`. If MP4 is asked for or implied and FFmpeg is missing, save a GIF, say so, and say how to get the MP4.

## Someone brings a video or photos of themselves

To turn a film into a hand-painted flipbook, read [references/flipbook.md](references/flipbook.md): `scripts/flipbook.mjs` makes it, or the person opens `assets/flipbook/flipbook.html` and drops the film there. It works offline and is painted by the engine. For a photo booth strip, with or without stickers, read [references/photobooth.md](references/photobooth.md): `scripts/photobooth.mjs` paints their own photos, whole and in order, and adds only what they asked for.

## Make something

1. **Start a folder.** It runs at once and carries its own copy of the engine.
   ```sh
   node "$S/scripts/new-study.mjs" my-piece --kind still    # or loop, film, book (comics), world (scenes and games), space (real 3D)
   ```
2. **Fill `my-piece/BRIEF.md`.** Quote the request and list everything it names; all of it must be in the result. Then choose what it leaves open: the moment, viewpoint, light and colours that show this subject best. Only if the request is open ("surprise me", "something striking") or asks for a story or an idea, find one with [references/ideas.md](references/ideas.md). Ask the person only what you cannot sensibly choose.
3. **Read** [references/visual-language.md](references/visual-language.md), "Start from the light" in [references/colour.md](references/colour.md), and one or two pages the subject needs from the table below, not all of them. [references/painting.md](references/painting.md) has every call.
4. **Block in**, by editing the template's `main.js`: two or three `h.ground` areas and the hero's silhouette through `h.subject`. No detail. Capture and look (for motion add `--sheet out/sheet.png`; for a film `--joins out/joins.png`, and move everything as rough shapes before painting: [references/stories.md](references/stories.md)).
   ```sh
   node "$S/scripts/capture.mjs" my-piece --out my-piece/out/1.png
   node "$S/scripts/look.mjs" my-piece/out/1.png --out my-piece/out/1-look.png
   ```
   Open both images. If a stranger could not name the subject from its silhouette, redraw it now; no texture will save it.
5. **Paint** in the order below, then stop early. Unfinished looks better than tidy.
6. **Look rounds.** Ask of each render: could this be a photograph of a painting on paper? Put it beside a render of the worked example (`new-study.mjs guide --example still-soup-ferry`, or `still-tailor-of-fog` if yours has a person or animal in it, then capture it), and beside the person's own style image if they gave one: `look.mjs out.png --beside other.png --out both.png`. Write the three largest problems as "problem -> change", fix the largest first, render again. Expect at least three rounds. Zoom on faces, hands and joins with `--crop x,y,w,h`.
7. **Check and export** with [references/evaluation.md](references/evaluation.md) and [references/export.md](references/export.md). Write the finished file straight to the folder the person is working in, then open it to check it.
   ```sh
   node "$S/scripts/capture.mjs" my-piece --out ./jazz-night-poster.png     # a clip or film: --out ./boat-at-sea.mp4
   ```
   First read the request once more: is everything it names there, and nothing it did not ask for? Tell the person what it is, what you chose where they had not said, where the files are, and what still falls short.

If you cannot view images, say so in the handover: the numbers do not replace looking.

## How a picture is built

`const h = hand(stage)` from `engine/hand.js` holds the look. Use its calls for everything large, and plain marks only for small extras.

| order | what | call |
|---|---|---|
| 1 | paper, bare at a torn corner or two | `const paper = h.bare()`, passed as `without: paper` |
| 2 | the place: two or three big areas that run off the page | `h.ground(s, shape, [three to five neighbouring colours], { angle })`: a calm blotchy wash. `busy: 0.6` for ground underfoot, foliage, rough water |
| 3 | dust, mist, a dark patch under the hero; light, above all yellow light on blue | `h.rub(s, shape, color)`; `h.light(s, shape, color)` |
| 4 | the few other things, no outline | `h.thing(s, shapes, colors)` |
| 5 | the hero: a few simple shapes joined with `union`, one loose line, shade on one side | `h.subject(s, shapes, { color, shade, inner })` |
| 6 | its few inner marks: eyes as dabs, a cheek, a fold | `s.dabs`, `h.rub`, `inner` |
| 7 | two or three free lines, each standing for something | `h.loose(s, line, color)` |
| 8 | one or two clumps of thick touches | `h.touches(s, line, count, colors)` |
| 9 | chalk dragged across finished shapes and their edges | `h.sweep(s, line, colors, { keep: face })` |

## What the good pieces have in common

- **A few large areas**, two to four, that run off the page. Walls, skies, mist and still water stay calm; only one or two places are worked over.
- **One pale, simple figure** against them, nearly empty inside.
- **A broken outline**, heavy on the shaded side, gone where light falls.
- **Bare paper** at a corner or along an edge.
- **Chalk that follows a form**: down a fold, along a back, with the wind. Never an even patch.

## Rules that hold the look together

1. **Big areas go through `h.ground`, never a bare `wash`.** A flat or smooth background is the commonest way to lose the look.
2. **Few objects.** Two or three besides the hero. At least a third of the page is calm paint. A busy subject (a street, a market, a kitchen) is two or three large masses of paint with a few things picked out, not many drawn objects.
3. **Only the hero and what it holds get an outline** (a landscape has none: see [references/environments.md](references/environments.md)). Everything else goes through `h.thing`: paint and chalk with no line, even when the idea depends on it. Outlining it all is the commonest way to end up with a tidy picture book.
4. **Simple figures.** Plain shapes, dab eyes, a short mouth. No glossy eyes, lashes or buttons. Hands are mittens from `h.arm`, or hidden; never separate fingers.
5. **Shade once.** One scribbled patch on the dark side. Hatching is not a pattern.
6. **Colours are mixed, not pure**, and belong to this subject. Choose the hour and light first, then the palette. **An outline is a darker shade of the thing's own colour**, which `h.subject` picks when you give no `line`: brown round a brown animal, never one blue or violet for everything, never black. Evening, a teal or grey-green wall and a violet or indigo line is a habit, not the look: use it only when the request asks. See "Start from the light" in [references/colour.md](references/colour.md).
7. **Nothing is stamped or lined up.** Vary size, spacing, angle and silhouette of anything repeated.
8. **Seeds, not chance.** No `Math.random` or clock. Give every call its own `seed` name, so that it stays put while you edit others. If one patch lands badly, change that seed, or lower `busy` and `chalk` there; look at the whole picture again, since a new seed can also shift how light the area is.
9. **The look is not a scene.** Never fall back on green hills, a sunset, loops in the sky or dotted flowers, and never reuse an example's place, colours or layout.

If the brief asks for another style, keep the workflow, choose which rules to drop and what replaces them, and write that in `BRIEF.md`. See "Another style" in [references/visual-language.md](references/visual-language.md).

## Read what you need

| for | read |
|---|---|
| an idea, when the request leaves it to you; keeping a set varied | [references/ideas.md](references/ideas.md) |
| the look: real materials, a loose hand, and how it goes wrong | [references/visual-language.md](references/visual-language.md) |
| palettes, light, skin, a palette from a photo | [references/colour.md](references/colour.md) |
| lines, crayon, hatching, dabs | [references/brushwork.md](references/brushwork.md) |
| fur, glass, metal, cloth, stone, water, wood | [references/materials.md](references/materials.md) |
| framing, value plan, any aspect ratio | [references/composition.md](references/composition.md) |
| people, portraits, groups, animals, creatures | [references/characters.md](references/characters.md) |
| landscapes (a mountain, a beach, a forest, a night sky), buildings, interiors, vehicles, objects | [references/environments.md](references/environments.md) |
| loops, GIF, MP4 | [references/animation.md](references/animation.md) |
| comic strips and books, balloons, short films, flipbooks, storybooks | [references/stories.md](references/stories.md) |
| interactive scenes and games | [references/interactive.md](references/interactive.md) |
| a real 3D world to walk into, or a film with a travelling camera | [references/space.md](references/space.md) |
| starting from a photo, sketch, painting or screenshot; series; revisions | [references/workflows.md](references/workflows.md) |
| photos into a painted photo booth strip: stickers, borders, words, or another place if asked | [references/photobooth.md](references/photobooth.md) |
| turning someone's own video into a painted flipbook: page, script, printing | [references/flipbook.md](references/flipbook.md) |
| a video of a finger frame, all painted, with another world inside | [references/finger-frame.md](references/finger-frame.md) |
| judging the result | [references/evaluation.md](references/evaluation.md) |
| files, sizes, sharing | [references/export.md](references/export.md) |
| every painting call, shapes, people and animal scaffolds | [references/painting.md](references/painting.md) |
| engine calls and what works today | [references/engine-api.md](references/engine-api.md) |

Worked examples, to read or start from with `new-study.mjs my-piece --example <name>`: `still-soup-ferry` (the look in full: start here), `still-tailor-of-fog` (how loose a large person should be, on a calm wall), `still-whale-village` (plain marks, a scene with one movement), `loop-hung-sea` (held poses, seamless), `world-sleeping-cat` (a small game with an ending). Take their methods, never their places, colours or layouts.

Not in this version: sound. Say so if asked; do not imitate it.

## When something fails

- Every script has `--help`, exits non-zero on failure and prints the page's own error. An unknown option throws with the list of valid ones.
- No browser found: set `CHROME_PATH`. Container without a sandbox: set `DAUBWRIGHT_NO_SANDBOX=1`. No FFmpeg: PNG and GIF still work; ask the person to install it for MP4.
- `Runtime.evaluate timed out`: the picture was still painting. A still takes from a few seconds to a few minutes, depending on the machine and what else it is doing. Draft with `--scale 0.5` and raise `--timeout 600`. If it is slow on an idle machine, look for a loop calling marks hundreds of times; pass an array of shapes to one call instead.
