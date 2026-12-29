# Composition

## Before any mark

1. **One sentence**: who or what, doing what, where. The verb gives the pose and the diagonal.
2. **One first look.** Everything else is quieter.
3. **Three or four values.** Assign light, middle, dark to the big shapes. Pale subject on a middle or dark field, or a dark subject on a light one.
4. **Big shapes in fractions of the frame**, unequal: about 60, 30 and 10 % of the area, for instance.

## Placing

- Put the subject's centre off the middle unless symmetry is the idea. A moving subject gets more room in front than behind.
- Scale is mood: a portrait fills 60 to 85 % of the height; a figure in a story 40 to 60 %; a group 55 to 80 %; a lone thing in a landscape 8 to 20 %.
- Overlap three times: something in front of the subject, the subject in front of the middle, the middle in front of the far.
- Lead in with a path of marks (road, drift of flowers, fence, light), entering from a corner, not along an edge.
- Avoid tangents: outlines that just touch the horizon, frame or each other. Cross clearly or leave a gap.
- The light patch behind the subject is an uneven shape of its own, not a halo that repeats the outline. Give it a cause: a window on the wall, a break in cloud, a lit stall, the far bank in sun.
- Bare paper: torn corners, slivers, a gap at the horizon. An equal border on four sides is a decision; the default is not to have one. Let some paint run off the page: carry shapes 20 px past the edge, and stop one short with an irregular curve where paper should show. In dark scenes paper corners can read as snow; leave them out.

## Tone, movement, weight

Check these on a thumbnail 300 px wide, before any detail.

- **Full range.** Name the near-black, the bright and the white, and where each goes. A picture that sits in the middle looks faded.
- **One movement.** Draw two to four lines the scene moves along (land, wind, the leap) and pass them to `follow`.
- **Quiet subject, broken ground.** Keep the figure pale or plain inside and let the background carry the colour.
- **Few busy places.** Pile marks up in one or two spots and leave the rest calm. Strokes on a flat wall or an empty sky read as noise: keep `busy` under 0.5 there.
- **Chalk follows a form.** Down a fold, round a belly, along the wind. If you cannot say what a chalk patch lies on, leave it out.
- **Gesture before outline.** Start a figure from one bent line through the whole body, then hang the weight on it.

## Unusual viewpoints

- **Looking steeply down:** verticals converge towards a point below the frame, lit strips run away from us, people underneath are tiny and seen mostly as heads and shoulders, birds fly below. Nothing level may sit under a hanging figure, or it becomes a floor.
- **From straight above:** a person is an oval of shoulders with the head in the middle; noses, hands and shoes stick out and tell the direction. Their cast shadow carries the silhouette, so draw it with care. Umbrellas are polygons, tables are true shapes.
- **From below:** chins, soles, undersides; the horizon is under the frame.
- One light, one shadow direction for the whole picture: draw an arrow on the plan first.

## Depth

Far things: lighter, cooler or greyer, fewer marks, no contour. Near things: larger marks, warmer, stronger chalk. Between two planes leave a change in value or a sliver of paper.

## Any shape of page

Set `width` and `height` to the deliverable and plan for it; do not crop a landscape into a phone screen.

| shape | what helps |
|---|---|
| wide, 16:9 to 3:1 | several height changes along the horizon; subject at a third; travel from left to right or back |
| square | one strong shape, diagonal; good for loops |
| tall, 4:5 to 9:16 | stack planes; use a tree, tower, figure or stair to climb; keep 12 % clear at top and bottom for phone interfaces |
| very small, under 400 px | subject at 70 % of the frame; double line and dab sizes; drop grass and fine hatch |
| print, 2000 px and up | design at about 1200 px short side and raise `scale`; marks keep their share |

For text, reserve a calm wash and keep dry marks out of it. Set real type in HTML over the canvas, or draw letters as shapes when they are part of the picture: build each from `poly` strokes of one width, set them on one slanted or level baseline, give them the strongest contrast after the subject, and plan their space before the figure.

## Check

Look at the grey squint. Point to the subject within a second. If you cannot: raise the contrast in value there, and lower it elsewhere, before adding any line.
