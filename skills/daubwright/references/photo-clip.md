# One photo, painted

`photo-clip.mjs` paints one photo with the engine, of a person, a pet or a place, as a Daubwright picture: plain areas, washes, loose strokes along the forms, finer strokes only on eyes, mouth and glasses, broken outlines. The people can still be recognised. It makes three things: a film in which **the real photo turns into its painting**, a painted clip that gently moves, or a finished picture. It finds the faces, follows the forms, mixes the colours, traces the lines and times the film by itself: choose its options, and do not read the photo or lay strokes in code of your own.

**Painted, or real?** Whatever is made from a photo, the photo itself is painted, unless their words say to keep it real: "keep it real", "don't change the photo", or add to it, draw on it, put something around it. Then the photo stays untouched and only the new things are painted ([workflows](workflows.md)). "Keep our faces the same" alone still means painted and recognisable. If it could be either, choose the likelier and say in one line what you chose and how to ask for the other.

```sh
node "$S/scripts/photo-clip.mjs" photo.jpg --reveal --camera in --seconds 10 --fps 24 --sheet .daubwright/clip/sheet.png    # the photo becomes a painting: eight moments first
node "$S/scripts/photo-clip.mjs" photo.jpg --reveal --camera in --seconds 10 --fps 24 --out film.mp4                        # then the film
node "$S/scripts/photo-clip.mjs" photo.jpg --reveal --look watercolour --outline pencil --out film.mp4                      # pencil lines draw on first, then the washes
node "$S/scripts/photo-clip.mjs" photo.jpg --look pastel --paper dark --still --out picture.png                             # a finished picture
node "$S/scripts/photo-clip.mjs" photo.jpg --film --blink --keep photo --out clip.mp4                                       # an old home film with the real photo in it
```

| option | |
|---|---|
| `--reveal` | begins with the real photo and paints over it, faces first, until it is the whole painting. Use it for "turn this photo into a painting" as a film, a memory film, "start with the real picture" |
| `--look` | `gouache` (the house look: washes, loose strokes, chalk; the default), `oil`, `pastel` (chalk), `pencil`, `coloured-pencil`, `watercolour`, `mixed` (chalk, pencil and watercolour together) |
| `--realistic` | close to the photo. Only when they ask for a realistic, exact or lifelike painting |
| `--closer` | faces too small to paint well. `auto` (default): each is painted closer to the photo than the rest, from an enlarged part of it, with a soft edge, and the script says which and how small. `off`: like the rest |
| `--paper` | `light`, `dark` or #rrggbb. Pastel and mixed are on dark paper unless told |
| `--still` | one finished picture, .png |
| `--outline` | lines traced from the photo: `chalk`, `pencil` or #rrggbb. With `--reveal` they draw on before the paint |
| `--dust`, `--accents #rrggbb`, `--glow` | chalk dust in the air; loose brush strokes round the picture, off every face; a soft warm glow, at the end of a reveal |
| `--film` | old home film: warm faded colours, grain, dust, a gate that is not quite steady |
| `--keep` | what stays as the photo has it: `none` (default, all of it painted), `face`, `person` (the place is painted round them), or `photo` (all of it: the engine adds light, colour, grain, dust and movement) |
| `--blink` | two blinks, only where the eyes can be placed; it says so when they cannot |
| `--camera` | `hand`, `in`, `out`, `still`. Default `hand`; `still` with `--reveal` |
| `--life` | 0 still, 1 a light breeze, 2 more |
| `--detail` | how closely eyes, mouth and glasses follow the photo: 0 loose to 1 fine. The rest of the picture stays simple |
| `--loop` | ends where it began |
| `--face x,y,size` | a face it missed: its middle and height, as shares of the photo |

`--film`, `--blink`, `--loop` and `--life` are for a photo that moves, not for `--reveal` or `--still`.

**Take only what they asked for.** Lines, dust, accents, glow and a moving camera are each off in a reveal until their words call for them. A material they name is the `--look`; none named is the house look. Every look is the same painter in another material. A named artist or style is painted in the same hand ([visual-language.md](visual-language.md)): pick the material and paper nearest to it, and say what you chose. If the style needs its own colours or stroke movement, which these options do not have, draw the scene anew from the photo ([workflows](workflows.md)).

**Choose `--keep` from their words.** "Keep the photo real", "don't change the picture": `--keep photo`; the people real in a painted place: `person`. Without such words, `none`. **Small faces.** A face lower than about a sixth of the picture's shorter side is too small for the usual brush. It is found and painted closer to the photo by itself. A `look:` line names it on the first still or sheet: tell the person then, before a long film, and offer what helps most, a photo cropped closer round the people. Bodies, clothes and hands stay loose. Large faces are painted as always.

**If a painted face is weak, improve the paint:** a closer crop, a larger `--size`, `--detail 1`, `--face` on one it missed, then `--realistic` for the whole picture. Never put the real photo, or `--keep`, in its place unless they asked to keep it real. When something is not right, change these options: do not grade the clip again or add effects with a script of your own.

Open the sheet beside the photo before saving the clip: would a friend know who it is, and is nothing torn at the edge of the figure? Read every `look:` line.

It cannot turn a head to the side, open a mouth, walk or make a new gesture: a photo does not show what is behind. If those are asked for, say so, or draw the scene anew with an actor ([workflows](workflows.md)).
