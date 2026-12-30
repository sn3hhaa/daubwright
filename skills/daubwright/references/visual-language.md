# The look

The house look is a **medium and a hand**: gouache, chalk and crayon on toothy paper, put down fast by somebody confident. It should pass for a photograph of a real painting. It is not a set of colours and not a kind of scene: both come from the request, new each time.

You get it by painting with `hand.js` in the order of the template. This page says what those calls are aiming at, so that you can judge the result and add marks of your own that belong.

## Real chalk and crayon

- Dry and crumbly. The stick rides on the paper's tooth, so the paint beneath shows through in flecks.
- Pressure changes along one stroke: solid where the hand leaned, dust where it lifted. Strokes stop short.
- Rubbed areas are a thin smeared film **and** close strokes on top. Flecks without a film look like digital speckle; a film without flecks looks like an airbrush.
- Laid over paint that is already dry, in a neighbour of the colour below, in a few places. Bare calm paint between them.

## Real gouache

- Thick and opaque in one place, thin in the next. Single strokes of a loaded brush can be counted, and they follow the thing painted.
- Later patches overlap earlier ones; some edges dried hard and slightly darker, some melted while wet.
- Water marks, blooms, colours that mixed on the paper. Never one flat fill, never an even gradient.
- Paint stops where the hand stopped: a torn corner of paper, a sliver between two areas.

## A quick, loose hand

- A few big simple shapes. The subject is one readable silhouette with one broken line in a darker shade of its own colour, never black, never one blue for everything.
- The line swells, thins, lifts, is gone over in places, and misses the paint by up to its own width.
- Very few marks inside: a fold, an ear, a cheek. Eyes are dabs. No glossy eyes, eyelashes, highlights or buttons unless the story needs them.
- Shade is scribbled in the line's own colour on one side only.
- Two or three free chalk lines, each standing for something.
- Calm areas beside worked ones: a sky or road can keep its strokes long, few and close in colour. If every part of the page is worked as hard, nothing stands out.

## What it is not

| you see | because | do |
|---|---|---|
| tidy picture-book art | every object has a closed outline, a clean fill and details | outline only the subject; drop half the objects; `h.ground` under everything |
| a pattern of hatching | `hatch` used to fill shapes | use `h.rub` once on the shaded side, and leave the rest |
| digital speckle | chalk at one pressure, no film below | `h.rub`, not a bare `hatch` with high `tooth` |
| a sticker on a backdrop | nothing touches the subject | `h.rub` a dark neighbour under it; let one shape cross its foot |
| a clean, flat, vector look nobody asked for | shapes filled evenly, edges all alike | `h.model` or `h.brush` on every large form, `h.edge` instead of an even outline |
| flat colour behind fine drawing | a plain `wash` for the background | `h.ground` with three to five neighbouring colours |
| camouflage | too many hard patches | `busy: 0.1`, or colours closer together |
| cartoon face | big glossy eyes, lashes, teeth | two dabs, one short line, one rubbed cheek |
| a blue or violet line round a brown animal | one line colour for the whole picture | leave out `line`; each thing gets its own darker shade |
| teal wall, violet line, evening, again | nobody chose the light | "Start from the light" in [colour.md](colour.md) |
| the same picture as the example | its place, light or layout was copied | choose the place, hour and light from this request |

## Measured, as a share of the frame's short side

Subject's line 0.4 to 0.6 %, thinning to half and swelling to 1.5 times. Free lines 0.7 to 1.1 %. Crayon strokes 0.6 to 1.2 %. Touches 1 to 3 %, most of them small. Bare paper 2 to 6 % of the page. The line covers about 0.5 % of the page and the hottest accent 0.3 %: they look strong because they are scarce.

## Another style

The person's style wins, and the same engine paints it. Name what makes that style and give each part a call: thick strokes `s.oil`; thin see-through layers `s.wash` with `mode: "glaze"`; flat printed areas `s.wash` with `patches: 0, mottle: 0.1, variation: 0.1, pooling: 0`; a graded print, the same with a soft darker wash `within` the shape; line `s.contour`, `s.stroke` or, for ink of changing width, `limb` shapes filled with a wash; dots `s.dabs`; pastel `h.rub` and `s.hatch`. Leave out the calls whose look the style does not have. Write the choice in `BRIEF.md`, keep one paper for everything, and paint shapes before lines. "Without outlines" in [brushwork.md](brushwork.md) covers flat and angular work.
