# Materials and textures

A material is a choice of wash, a direction, and what the dry marks do. Paint any large one with `h.ground`, its `angle` along that direction, and use the row for what makes it this material. Start from the row, then adjust to the scene's light. `p` is the palette in use.

| material | wash | dry marks | edge |
|---|---|---|---|
| short fur | 2 close colours, `patches: 0.1` | short hatch along the hair, two angles, `pressure: 0.5` | contour with small breaks; tufts at tail, cheek, elbow |
| long hair, mane | large silhouette first, 2 or 3 colours, `angle` along the fall | 5 to 12 long strokes, lighter and darker | locks as `limb` shapes at the ends; outline the tips only, or they read as fingers |
| feathers | body as fur; wing as rows of `limb` touches, longest at the tip | a line down some feathers | scalloped |
| skin | `patches: 0.1, pooling: 0.15` | soft hatch in the skin's shade | firm, few breaks |
| cotton, wool cloth | `patches: 0.4` | hatch across the folds; pattern as loose dabs or strokes that bend with the body | folds are strokes from the point of tension |
| silk, satin | 3 colours with a wider lightness gap | few, long, high pressure | sharp light shapes |
| wood | `dry: 0.25, angle` along the grain | long strokes, a few knots | corners worn, slightly off square |
| stone, plaster | `patches: 0.6, blooms: 1 or 2` | sideways chalk in a lighter and a darker tone | broken; some blocks drawn, most implied |
| brick, tile | one wash for the whole wall | draw one unit in five, in clusters near light or edges | never a full grid |
| metal | 2 flat washes with a hard edge between them | one narrow light stroke, one dark | precise contour, low `wobble` |
| car paint | body colour, then the sky's colour as a hard shape on upper surfaces | a single light line along the shoulder | long unbroken curves |
| glass, window | the colour of what is behind or reflected | two or three slanted chalk strokes | frame drawn, pane not outlined |
| running water | the pool's colours, `angle` along the fall; bend it over the form, wider as it lands, start it behind the pool's rim (`limb` with `cap: 0`) | long broken strokes along the flow, chalk where it breaks | no outline on the pool side |
| large wave, curling foam | one thick curling `limb` or `blob`, three blues along the curve; foam as a few unequal mounds, smaller towards the edge | long strokes that follow the curl | foam scallops, no two spirals alike |
| loose hair, beard ends | one mass, its end cut into 5 to 7 uneven flames that lean one way | long strokes from the root, stopping before the end | open at the tips: `breaks: 0.2`, or lines clot in the notches |
| moss | a ragged `blob` with `crumble: 0.9`, a `soft` lighter wash on top | loose tufts over the edge | none |
| umbrella | a dome with 5 to 7 shallow scallops along the near rim, panels in two values | ribs as thin strokes meeting at the tip | hold it well above the head, or it hides the face |
| still water | sky colours turned over, `angle: 0` | broken level strokes, reflections as vertical wobbling strokes | shore line light, broken |
| rough water, foam | 3 colours, `patches: 0.7` | chalk on crests, side pressure | dabs of foam |
| rain | none | long strokes at one angle, varied length and weight, in two depths; few over the faces | none |
| splash | from the contact point, 6 to 10 thin `limb` shapes of unequal length that rise, curve over and fall outward, longest behind the motion; a low ragged mound at their root | short strokes along the throw, dabs beyond | flat below, ragged above |
| wet road, puddle | the sky's colour; reflections: `place(shape, { sy: -1, oy: ground })` only to find where they fall, then paint them as 10 to 20 ragged level dabs of `limb` in a duller colour, longer and further apart towards us | level light strokes; two or three rings | ellipse, wide and flat |
| foliage | big clumps of `wash`, dark to light | directional hatch for light, then few leaf touches at the rim | the silhouette has holes |
| grass | wash of land | fans of 3 to 7 strokes from one root, varied height | crosses the feet of things |
| snow | pale wash with lilac and blue | almost none; chalk at rims | bare paper does the lights |
| smoke, steam, fog | three or four overlapping passes, `soft` 20 to 45, `opacity` 0.25 to 0.4 each | at most one line showing its drift | none |
| fire | nested shapes, dark orange to pale yellow, hard edges | a few strokes flying off | no dark contour |
| scales, shell | base wash | arcs in patches, denser at the turn of the form | crisp |

Test a doubtful material alone: a 400 x 400 study with one shape, zoomed with `look.mjs --crop`. Ask what it is made of before you remember what you meant.

Too much texture hides form. If the grey squint in the look sheet shows the subject as speckle, remove dry marks from it, not from the background first.
