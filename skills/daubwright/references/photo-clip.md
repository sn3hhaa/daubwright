# One photo that moves

`photo-clip.mjs` paints one photo with the engine, the place and the person apart, and moves the paint: a held camera coming slowly closer, breath, a small turn of the head, loose hair in a light breeze. The paint is made once, so it never flickers, and the person stays who they are. Use it before writing a clip from a photo by hand.

```sh
node "$S/scripts/photo-clip.mjs" photo.jpg --sheet .daubwright/clip/sheet.png                        # eight moments first
node "$S/scripts/photo-clip.mjs" photo.jpg --film --blink --out clip.mp4               # an old home film
node "$S/scripts/photo-clip.mjs" photo.jpg --film --blink --keep photo --out clip.mp4               # the same, with the real photo in it
node "$S/scripts/photo-clip.mjs" photo.jpg --camera still --life 0.6 --loop --seconds 6 --out calm.gif
```

| option | |
|---|---|
| `--film` | old home film: warm faded colours, grain, dust, a gate that is not quite steady |
| `--keep` | what stays as the photo has it: `none` (default, all of it painted), `face`, `person` (the place is painted round them), or `photo` (all of it: the engine adds light, colour, grain, dust and movement) |
| `--blink` | two blinks, only where the eyes can be placed; it says so when they cannot |
| `--camera` | `hand` (default), `in`, `out`, `still` |
| `--life` | 0 still, 1 a light breeze, 2 more |
| `--detail` | 0 loose to 1 fine; higher keeps a small face closer to the photo |
| `--loop` | ends where it began |
| `--face x,y,size` | a face it missed: its middle and height, as shares of the photo |

**Choose `--keep` from their words.** "Keep the face the same", "a real moment", "don't change the picture": `--keep photo`, or `person` when they also want paint. "Paint this", "as a painting": none. A small or half-hidden face that loses its likeness in paint: `person`, or `face` with a higher `--detail`. When something is not right, change these options. The film look, the grain, the blink and the shake are all in here: do not grade the clip again or add them with a script of your own.

Open the sheet beside the photo before saving the clip: is it plainly the same person, and is nothing torn at the edge of the figure? Read every `look:` line.

It cannot turn a head to the side, open a mouth, walk or make a new gesture: a photo does not show what is behind. If those are asked for, say so, or draw the scene anew with an actor ([workflows](workflows.md)).
