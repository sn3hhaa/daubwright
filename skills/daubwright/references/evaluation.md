# Quality evaluation

Look first at delivery size, then zoomed, then at numbers.

## The look sheet

```sh
node "$S/scripts/look.mjs" out.png --out look.png                       # picture, grey squint, three busy areas
node "$S/scripts/look.mjs" out.png --out face.png --crop 400,180,160,120  # areas you choose
```

## Beside a guide picture

```sh
node "$S/scripts/look.mjs" out.png --beside guide.png --out both.png
```

The guide goes on the left, your picture on the right, at the same size, then three crops of each covering the same share of the frame. The guide is the person's style image if they gave one; for the house look, use a render of `examples/still-umbrella-weather`, or `still-goose-on-duty` if yours is a figure on a plain ground. Compare how the marks behave, never the subject, the colours or the layout. Keep a private guide and every comparison made from it out of anything you publish.

**The question:** could this be a photograph of a painting somebody made with gouache, chalk and crayon? For the house look each line must hold at full size **and** in the crops:

| look at | passes | fails |
|---|---|---|
| fills | blotchy, visible brush strokes that follow the thing, some paint pooled at edges | an even gradient, or one flat colour |
| chalk and crayon | a smeared film with flecks on it; pressure changes along a stroke; direction can be read | even speckle, solid lines, or hatching used as a pattern |
| subject's line | swells, thins, lifts, doubles somewhere, misses the fill by under its own width | the same width all round; outlines on everything |
| figures | plain silhouettes with a handful of inner marks; hands are mittens that grow out of the arm, or hidden | cartoon faces, glossy eyes, fine detail in every part; separate fingers, a break at the wrist |
| landscapes | one brightest place; land fades with distance; colours share the light | even light all over; near and far equally strong; bands stacked like a flag |
| space | at least a third of the page is calm, blotchy paint | every part worked, many small objects |
| free lines | a few, crossing painted edges | none, or arches repeated |
| paint edges | hard, soft and crumbly ones near each other | all clean, or all blurred |
| accents | one hot or pale colour, thick, in uneven clumps | an even sprinkle |
| paper | bare in a corner and in slivers (dark or full scenes: slivers, or a light edge along the line) | an even border; by day, none at all |

Two or more failures: do not add marks. Check that each large area went through `h.ground` and the hero through `h.subject`, then remove objects, outlines and details.

## Seven questions

Answer each with something you can point at in the image. Score 0 to 2.

| | question | 2 means |
|---|---|---|
| 1 | Brief | every named thing is there and doing what was asked |
| 2 | Read | a stranger names the subject and action in a second, also in grey |
| 3 | Drawing | proportions, joints, perspective and contact with the ground convince; oddities are chosen |
| 4 | Paint | wet and dry media both visible; edges vary; no dead flat or uniformly noisy areas |
| 5 | Line and colour | the line has life and a hue; each line is a darker shade of the thing it goes round; light and palette were chosen for this subject and would not suit the last piece; accents are scarce |
| 6 | Composition | unequal shapes, overlaps, calm areas, no tangents |
| 7 | Itself | everything the request names is there and nothing it did not ask for; place, light and layout belong to this subject and repeat no earlier piece |

Ship at 11 or more with no zero. A zero in 1 to 3 means redrawing, not adding texture. Be strict on question 3: faces, hands, legs and wheels are where viewers stop believing.

For motion add: the loop closes, nothing flickers, holds are deliberate and alive. For films add: every row of `--joins` reads as one continuous action, in one direction, with the same places and people looking the same. For games add: it can be finished and restarted, the player always sees what can be touched, keyboard and pointer both work.

For several pieces, put them side by side as thumbnails and use the check in [ideas.md](ideas.md): no shared background, horizon height or layout.

## The numbers

`look.mjs` prints measurements beside the house range. They catch slips: near-black darks, missing accents, dead flat areas. `--crop` counts in the file's own pixels, so double the numbers for a `scale: 2` file. The automatic crops go to the busiest places, often text; choose your own for faces and hands. A line marked LOOK is a place to look, not a fault; a night or a two-colour piece will leave the range on purpose. Passing them all proves little.

## Common faults, by where they start

| fault | go back to |
|---|---|
| cannot tell what it is | silhouette |
| stiff | gesture line, lean, weight on one leg |
| floating | contact shadow, something overlapping the feet |
| flat | light patch, value step between planes, `h.rub` under the subject |
| busy | remove dry marks from calm areas; drop outlines on secondary things |
| too tidy, looks like vector art | "Loose enough?" in brushwork.md |
| looks like the example | viewpoint and palette, not details |

## Handing over

Say what was made, the files, and the size. Name what falls short, in plain words. Never claim a check you did not run.
