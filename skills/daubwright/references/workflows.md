# Creative workflows

## From words

1. Keep the person's words. Underline the subject, the verb, the feeling, and any colour, size or format.
2. Make that, all of it and nothing extra. Choose the moment, viewpoint, light and colours that show it best. Only when they leave the idea to you, find one with [ideas.md](ideas.md).
3. If the person seems unsure, show three quick block-ins at 600 px and let them choose. Otherwise pick and say why in a line.

With a plain request from someone who does not code, do everything yourself, show the picture, and offer changes in everyday words: calmer, warmer, closer, less busy.

| they say | change |
|---|---|
| calmer | fewer dry marks and accents, wider masses, closer values |
| livelier | diagonals, more value contrast at the subject, stronger free lines |
| more painterly | fewer contours and details, higher `busy` and `chalk` on the large areas, more bare paper |
| cleaner | `chalk: 0.2`, `busy: 0.1`, lower `wobble` and `slip` on the line |
| warmer or cooler | air and glow first, then masses; leave the line |
| more like a children's book | bigger heads, simpler faces, clearer silhouettes |
| more serious | realistic proportions, fewer accents, narrower palette |

## From a photo

Whatever is made from a photo, a picture, film, moving clip, comic, poster, card or game, **the photo is painted in Daubwright's hand**. It stays real only when their words say so: keep it real, don't change it, or add to it, draw on it, put something around it.

To keep the photo as it is, painted, use `photobooth.mjs` ([photobooth.md](photobooth.md)), one photo or several; for one photo in chalk, pencil, watercolour, oil or the house look, as a picture, a moving clip or a film that paints over the real photo, `photo-clip.mjs` ([photo-clip.md](photo-clip.md)). For anything else, such as another pose, a cuter or simpler version or a new place, look at it and draw it anew with the engine; do not paste or filter it.

Both scripts paint faces that are too small for the brush closer to the photo by themselves and say so in a `look:` line. Pass that on with the first picture. A weak painted face is improved with their options, or a closer crop, not swapped for the real photo.

**Drawing on a photo that stays real:** put the photo on a back plane and paint the new things on a plane above it, off the eyes and mouths. A line draws itself with `to`. In a video the doodles keep moving to the end: each line is drawn again about eight times a second, so it wobbles.

```js
const picture = await createImageBitmap(await (await fetch("./photo.jpg")).blob()), photo = stage.layer({ w: W, h: H });
const { width, height } = photo.toCanvas(), c = new OffscreenCanvas(width, height).getContext("2d"); c.drawImage(picture, 0, 0, width, height);   // give the stage the photo's proportions
photo.paste(c.getImageData(0, 0, width, height)); stage.plane("photo", { depth: 0 }).sprite(photo);
const doodles = stage.plane("doodles", { depth: 1 });
doodles.live((s, { seconds: t }) => s.stroke(line, { color: "#fffaf0", width: 9, wobble: 4, to: Math.min(1, t / 0.6), seed: "sun" + (Math.floor(t * 8) % 4) }));
stage.loop({ seconds: 5, fps: 24, once: true }).play();
```

1. `look.mjs photo.png --colors 8` for colour, and `--out` for the squint: note the three or four value shapes.
2. Write down the proportions that make it this person or place: ratios and angles, in fractions of the frame.
3. Decide what to leave out. Usually half.
4. Compare side by side, feature by feature. For a portrait check the eye line, nose length, jaw width, hairline, tilt.

Photos of people are private: keep them on the person's machine and out of anything you publish.

## From a sketch

The sketch owns the composition and the character of the line. Read off the main points as fractions, rebuild them with `curve` and `blob`, and keep its oddities; they are usually the point. Ask about parts you cannot read.

## From a painting or a style image

Take the behaviour, not the picture: palette by role, value plan, edge types, how lines meet paint, mark sizes as a share of the frame. Write these into `BRIEF.md` under Style, replacing the default. Copy the manner, not the composition of a known picture. If the artist is living, describe the qualities instead of the name.

## From a screenshot of their game or site

Match before inventing: size, viewpoint, outline weight, contrast, palette. Deliver at their pixel size, with transparent sprites through `layer.toCanvas()`.

## For a website, a game or another project

Read the project first: what it is about, its colours and type, where its images are, the size and shape of the place the picture goes. Paint at twice that size for sharp screens, leave calm paint where text will lie, and save as WebP or JPG with `--max-kb`. Put the file where the project keeps its images, name it as they are named, add it to the page with `alt` text, and look at the page itself. Change nothing else.

## A series

For comics, books and films see [stories.md](stories.md). Fix in one shared file: palette, line width, paper, character shapes, horizon rule. Vary viewpoint, value plan and hour. Place the pictures next to each other before calling any finished.

## Changes to a finished piece

Change what was asked and nothing else. Name the seeds of important marks early, since unnamed marks after an inserted one receive new seeds. Keep each delivered version.

## With helpers

If you can start another agent, give a fresh one only the request and the picture, and ask what it sees first, what the subject is doing, and what looks wrong. Its first sentence is the test.
