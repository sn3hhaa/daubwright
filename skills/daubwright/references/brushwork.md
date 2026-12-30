# Brushwork and contours

Start with the calls in `hand.js`; they already hold these habits. Read on when you add single marks of your own. Call details are in [painting.md](painting.md). Sizes assume a short side of 1000 px.

| you want | call | turn |
|---|---|---|
| a wall, sky, floor, sea, field, table | `h.ground` | calm by default; `angle` along the thing; `busy: 0.6` or more for ground underfoot, foliage, rough water |
| light, dust, mist, shadow, fur, glow, foam | `h.rub` | `press` 0.35 dusty, 0.7 leaned on; `film: 0` for strokes alone |
| the hero, and what it holds | `h.subject` | `shade` one side; `inner` at most four lines; `open` where parts join |
| anything else with a shape | `h.thing` | no outline; `light: false` when small |
| wind, fog, rain, dust, hurry, over finished shapes | `h.sweep` | the direction of the picture; `keep` the face |
| steam, wind, a rope, a far edge | `h.loose` | `press`, `width` |
| petals, sparks, crumbs, lit windows | `h.touches` | `count` under 20 for a page |

## Thick paint

What makes a picture read as painted at first glance is strokes you can count. `h.ground` and `h.subject` leave some by themselves; add the ones that matter with `h.brush` and `h.model`.

- **Follow the form.** Along a back, down a neck, round a chest, level on water. For a body that turns, give `angle` as a function: `(x) => (x < 330 ? -1 : x < 860 ? 0.1 : 0.8)`. A bent animal is easiest drawn straight and laid along a line with `bend(spine, length)`.
- **Three or four neighbours, one surprise.** The coat's own colours, a step darker, a step lighter, and a little of the light's colour on the side it comes from: warm sky on a dark back, water on a belly.
- **Three sizes.** Wide wet strokes first (`dry: 0.1`), longer thinner ones over them (`dry: 0.3`, `taper: true`), a few dragged last (`dry: 0.55`). Strokes of one size look like tiles.
- **Leave some of the ground.** Strokes laid side by side with the colour below showing between them are livelier than a filled shape. `examples/still-noon-in-the-river` does this everywhere.
- **Keep the face, the eye and the silhouette clear.** Fewer, smaller strokes there; then `h.edge` round the outside, broken, in one light or one dark colour.
- **Few strokes on small things.** Under about 90 px, `h.subject` or `h.thing` is enough.

## Large words

`h.letters` paints capitals with the same wide brush, for posters, covers and titles. Use exactly the words given.

- Decide where the words go before the picture: a calm band of sky, water or wall, or a colour of their own. Measure with `paint: false`.
- Strong contrast in light, not only in colour; `under` a dark glow if the place is lively. Two sizes at most.
- One line fills the width when `size` is left out; short words on two lines read further than one long line.
- Small print (a date, a place, a price) below about 40 px goes in `lettering`, or `h.letters` at one size with a calm ground.

## Washes

- Give a wash two or three close colours. One flat colour is for small opaque things only.
- `angle` is the brush direction. Turn it with the form: along a road, round a cheek, down a wall. The default is almost horizontal.
- Hard and soft edges belong next to each other. Paint the cloud's lit top hard and its underside `soft: 25`.
- `scumble` works a painted area over with overlapping brush patches, some hard, some melting, some dry. It is what makes ground, sky, water and walls look painted. Lay a plain wash first, then `scumble` the same shape in 4 to 6 neighbouring colours. `size` about a third of the shape's length for land, half the frame for a calm sky, with `count: 10`. Many small patches look like camouflage. On walls, cloth and stone keep every colour close in hue and keep `count` low, or single dark blots appear. Look at each patch in calm areas: one that reads as an object (a fin, a slab, a cloud with eyes) needs another `seed`. `angle` may be a function `(x, y) => radians` that follows the ground.
- `patches` lays the visible brush strokes and overlap edges inside a fill; 0 leaves none, for a quiet room or sky. Raise it on land, walls and big cloth (0.6), lower it on skin and small things (0.1 to 0.25).
- `dry` drags the paint so earlier layers show: 0.2 to 0.3 for boards, bark and road; 0.5 for a last broken stroke.
- A single visible brush touch is a `wash` on a `limb` of two or three points: leaves, tiles, planks, feathers, window bars.
- `mode: "glaze"` multiplies: use it for a shadow or a coloured light across several things at once.

## Contour

The subject's line is drawn by one hand in one go.

- Merge parts first: `contour(union([torso, arm, leg]))`. Then add inner strokes only where one form passes in front of another: armpit, folded elbow, jaw over neck.
- To put one part in front of another, wash and contour the back part, then wash and contour the front part. To hide a line where two parts join, pass `without: otherPart`, or `open` in `h.subject`.
- `vary` sets thick against thin: 0.75 by default, 1.7 for a brush, 0.3 for a technical pen. Above 0.5 a stretch is sometimes drawn twice.
- On dark ground put a broken pale line under the subject before its wash, so that slivers of light show beside the paint: `contour(body, { color: pale, width: 5, tooth: 0.6, breaks: 0.45 })`. `halo: pale` does it in one call, wider.
- Defaults give slight slip and a few lifts. For a freer line raise `slip` to 3 or 4 and `passes` to 2. For a precise thing such as an instrument, drop `slip` and `wobble` to 0.5.
- Leave `breaks` low on faces and hands.
- Secondary things: skip the contour, or draw one or two `stroke` lines on their shaded side.

## Crayon and chalk

- `pressure` is how much tooth fills in: 0.6 dusty, 0.75 normal, 0.9 firm. `tooth` is how grainy the mark may be: 0.2 pencil, 0.5 crayon line, 0.6 crayon hatching, 0.85 side of the chalk on wide rubbed areas. Strokes must still read as strokes. If they break into crumbs, raise `pressure` or lower `tooth`.
- **Small shapes** (under about 120 px: faces, cups, hands): speckle reads as rash or stubble. Shade with a small `wash`, or `hatch` with `tooth: 0.4, width: 3`.
- `spacing` under `width` gives a rubbed area (cloud, fur, glow). About 1.5 times gives hatching. Over 2.5 gives separate lines (grass, rain).
- Hatching follows form. On a cylinder, hatch across it and slightly bent. On ground, nearly flat. On cloth, down the fall of the fold. Leave faces to washes. Hatch the shaded third of a figure, never all of it.
- Light chalk on dark paint and dark crayon on light paint. The reverse vanishes.
- Overlap two chalk colours at different angles for rich shadow or meadow: olive with pale yellow, dark green with orchid.
- Clip only when needed. `within` keeps marks inside; a few strokes escaping the edge look drawn.

## Loose enough?

The usual miss is a picture too tidy for this look: smooth fills, closed outlines, chalk in one neat patch. Good ground is worked over: broad broken brush strokes in a neighbouring colour, then crayon in long strokes that follow the land, then a line or two. For each big mass use `scumble`, or place two or three wide `limb` washes by hand (`dry: 0.3` to `0.5`, `pooling: 0.05, wobble: 8`), and at least one long sweep of crayon that crosses from one mass into the next. Then stop.

## Without outlines

Separate shapes by light against dark, swapping where the background changes (counterchange), and leave a thin gap where values meet. Set `pooling: 0.05`, since the pooled rim reads as a line. For angular work use `poly`, `wobble: 0.5`, `rough: 0.1`; build bent bars from `poly`, not `limb`.

## Free lines

They draw things paint did not: the far curl of a cloud, the next hill, wind behind a runner, steam, music, a scarf's path, the turn of a wing. Before adding one, say what it is. Two to six is plenty. Vary them: an open arc, a full loop that crosses itself, a hook, a long lazy line. A loop alone in a sky can read as a 6 or an 8; open it. Let one of them cross the horizon or the frame of a window.

## Dabs

White dabs are chalk: `tooth: 0.4` crumbles their edge. Coral ones are thick paint: leave `tooth` alone.

Use `drift` along a curve for flowers, sparks, windows, snow in wind, and `scatter` for areas. Mix sizes, group them, leave gaps. Put a few large ones near the viewer. An even sprinkle looks like confetti.
