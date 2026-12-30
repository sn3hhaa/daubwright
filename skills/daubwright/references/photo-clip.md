# One photo that moves

`photo-clip.mjs` paints one photo with the engine, the place and the person apart, and moves the paint: a held camera coming slowly closer, breath, a small turn of the head, loose hair in a light breeze. The paint is made once, so it never flickers, and the person stays who they are. Use it before writing a clip from a photo by hand.

```sh
node "$S/scripts/photo-clip.mjs" photo.jpg --sheet .daubwright/clip/sheet.png                        # eight moments first
node "$S/scripts/photo-clip.mjs" photo.jpg --film --blink --seconds 9 --out memory.mp4               # an old home film
node "$S/scripts/photo-clip.mjs" photo.jpg --camera still --life 0.6 --loop --seconds 6 --out calm.gif
```

| option | |
|---|---|
| `--film` | old home film: warm faded colours, grain, dust, a gate that is not quite steady |
| `--blink` | two blinks, only where both eyes can be placed; it says so when they cannot |
| `--camera` | `hand` (default), `in`, `out`, `still` |
| `--life` | 0 still, 1 a light breeze, 2 more |
| `--detail` | 0 loose to 1 fine; higher keeps a small face closer to the photo |
| `--loop` | ends where it began |
| `--face x,y,size` | a face it missed: its middle and height, as shares of the photo |

Open the sheet beside the photo before saving the clip: is it plainly the same person, and is nothing torn at the edge of the figure? Read every `look:` line.

It cannot turn a head to the side, open a mouth, walk or make a new gesture: a photo does not show what is behind. If those are asked for, say so, or draw the scene anew with an actor ([workflows](workflows.md)). If the person wants the photo itself kept unpainted, say that this Skill paints, and offer paint round it.
