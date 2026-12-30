# Painting reference

```js
import { createStage, blob, curve, union } from "./engine/index.js";   // marks, shapes, motion
import { hand } from "./engine/hand.js";                                // the house look
const s = await createStage({ width: 1200, height: 840, seed: "name", paper: "#f4ead8" }), h = hand(s);
```

Browser modules, no dependencies. Coordinates and sizes are design pixels, y down, angles in radians unless stated; 0 is level and positive turns clockwise, so `-0.9` rises to the right. Every call returns its surface.

## The hand: use these first

Each takes the surface first: the stage, a plane, a layer, a view, or the surface given to a pose or a page. Every one has a `seed` name: give each use its own, or two of them share their marks.

| call | paints | options, with defaults |
|---|---|---|
| `h.ground(s, shape, colors, o)` | one large shape (not a list). By default calm: a blotchy wash, pools with dried edges, a little chalk. `colors`: 3 to 5 neighbours | `angle 0` way of the brush; `busy 0.25`: below 0.5 calm, for walls, skies, mist, still water; 0.5 to 1 the strokes and drags show, for ground underfoot, foliage, rough water; `chalk` how much is rubbed on top, 0.3 calm, 0.5 busy; `strokes 0.6` how many loaded brush strokes stay visible, 0 for none, 1 for a page worked with a wide brush; `within`, `without` |
| `h.brush(s, shape, colors, o)` | separate loaded brush strokes that stay in a shape, with the paint below left between them: the thick, visible brushwork | `n 40`; `len [50, 120]`, `wid [15, 34]`; `angle 0`, or `(x, y) => angle` to follow a form; `jitter 0.25`; `dry 0.1` wet to 0.6 dragged; `taper: true` pointed, for water, hide and hair; `bow 0.12`; `opacity`; `within`, `without`. `colors`: neighbours of what is below, one or two lighter or darker |
| `h.model(s, shape, o)` | one large form painted thick: a pooled coat, strokes along the form, a dark side, chalk where light falls. No line: add `h.edge` | `coat` colours, required; `strokes` colours; `angle` as in `h.brush`; `n 30`, `len`, `wid`, `dry 0.25`; `shade` and `lit` shapes, `dark` and `light` their colours |
| `h.edge(s, shape, color, o)` | one broken line round such a form, missing the paint a little. A light colour makes a lit edge | `width 4.2`, `breaks 0.3`, `slip`, `tooth 0.6`, `without` |
| `h.letters(s, words, o)` | large words painted with a wide brush: capitals, digits, punctuation, currency signs, accents. Returns `{ x, y, w, h, size, lines }` | `x`, `y`, `width` the box; `size` capital height, left out: the longest line fills the width; given: a line too long for `width` wraps, so read `lines` and `h` before placing what comes below; `"\n"` breaks a line; `align "center"`; `colors` two or three neighbours; `under` a glow behind; `weight 0.22`; `leading 1.24`; `paint: false` only measures |
| `bend(spine, length)`, `sliver(x, y, w, h, r)` from `hand.js` | a body drawn straight, then bent along a line; a long pointed shape for a wave or a glint | |
| `h.rub(s, shape, color, o)` | chalk or crayon rubbed over: a smeared film with broken strokes on it | `angle -0.6`; `press 0.5` 0.3 dusty to 0.8 leaned on; `film 0.3`; `width` of the stick; `within`, `without`. On a narrow shape it breaks into flecks: put a `wash` under it |
| `h.light(s, shape, color, o)` | light falling on a surface, a glow, a beam: an opaque warm coat, then chalk in `color`. Stays clean over blue, where a thin yellow turns green | `angle -0.6`, `press 0.6`, `soft` edge, `within`, `without` |
| `h.thing(s, shapes, colors, o)` | everything that is not the hero: furniture, houses, cars, trees, passers-by. Solid paint and a little chalk, **no outline** | `angle -0.5`; `light` chalk colour, `false` for none; `within`, `without` |
| `h.subject(s, shapes, o)` | the hero: opaque paint brushed along the form, chalk where light falls, scribbled shade, one loose line | `color` required; `line` defaults to a darker shade of `color`, see `ownLine`; `shade` a shape or list on the dark side; `inner` lines inside; `light` chalk colour near the top, `false` for none; `open` shapes where the line is left out; `plain: true` calm paint for faces and skin; `free 1` looseness of the line, 0.4 for a face, a hand or a machine; `angle -1`; `width 4.6`; `halo` a pale line underneath, for dark places; `within`, `without` |
| `h.arm(s, [shoulder, elbow, wrist], o)` | an arm and a simple mitten hand in one joined outline, then its sleeve. Returns `{ shape, lines, grip }`; `mitten(elbow, wrist, o)` from `hand.js` gives the same before painting | `color` required; `line` defaults to the skin's and the sleeve's own darker shades; `pose "rest"`, or `hold`, `point`, `wave`; `size` hand length; `sleeve` colours, none for a bare arm; `cuff 0.75`; `turn`, `flip`, `width` |
| `ownLine(colors)` from `hand.js` | the darker shade itself, for eyes, folds, whiskers and `s.contour` | |
| `h.loose(s, line, color, o)` | one free chalk line, gone over and broken | `width 8`, `press 0.6`, `within` |
| `h.touches(s, line, count, colors, o)` | thick dabs in uneven clumps along a line, chalk under them | `size [8, 24]`, `spread 24`, `chalk: false` for six dabs or fewer |
| `h.sweep(s, line, colors, o)` | last: chalk dragged fast across finished shapes and their edges, along `line` | optional; `count 5`, `spread 90`, `press 0.45`, `keep` shapes to stay clear, such as a face or a finished trunk; `within` |
| `h.bare({ amount, seed })` | shapes of a torn corner or two. Pass as `without` to every `h.ground` that reaches the edge | `amount 1`; another `seed` picks other corners |

One contour goes round each shape in `h.subject`, so `union` parts that belong together. For an arm across a body or a leg across a chest in the same colour, draw it as its own subject with `open: ellipse(...)` over the shoulder, or it becomes a closed sausage. Things under about 60 px need no `shade`.

## Marks

For anything the hand does not cover, and for other styles.

Every mark needs `color`: a `#rrggbb`, or a list that varies across the mark. Any may take `within` or `without` (a shape, or a list, which means all of them together), `opacity`, `seed`. For the overlap of several shapes use `within: { all: [a, b] }`. The first argument is one shape or a list; a list is painted as one mark and is much faster than many calls. An unknown option throws and lists the valid ones.

| call | options, with defaults (px values are for a 1000 px short side) |
|---|---|
| `wash(shapes, o)` | `variation 0.6` how far it wanders through the colours, `mottle 0.5` unevenness, `patches 0.4` overlap edges, `pooling 0.4` darker rim, `blooms 0` water marks, `wobble 2.2` px, `rough 0.35` edge tooth, `soft 0` px of blur, `dry 0` broken paint, `crumble 0` chalky edge, `angle 0.12`, `flow` `(x, y) => angle` instead of one angle, `family` 0 to 1 how far strokes stray into neighbouring colours and greys (by itself: much in large areas, little in small things), `wet 0` mixes with the paint below, `mode` `"gouache"`, `"glaze"` (darkens what is below) or `"light"` (brightens it) |
| `scumble(shapes, o)` | `size` of a patch or `[low, high]`, `count`, `angle` or `(x, y) => angle`, `spread 0.35`, `softness 0.25` share that melt, `dry 0.45` share dragged, `glaze 0.12` share that multiply, `crayon 0.25` share gone over with crayon, `focus [[x, y]]` where patches gather |
| `stroke(shape, o)` | `width 6`, `pressure 0.85`, `tooth 0.7`, `taper 0.7`, `wobble 1.2`, `from 0`, `to 1` the part shown, `smudge 0` to 1 rubbed in |
| `contour(shape, o)` | `width 5.3`, `vary 0.75` thick against thin, `halo`, `pressure 0.95`, `tooth 0.34`, `wobble 2.4`, `slip 2.2`, `breaks 0.05`, `overshoot 22`, `passes 1` |
| `hatch(shapes, o)` | `width 5`, `spacing` 1.5 x width, `angle -0.9`, `pressure 0.74`, `tooth 0.62`, `overshoot 4`, `jitter 0.35`, `bend 0.06`, `fade 0.3`, `scribble 0` strokes that turn back, `flow (x, y) => angle`, `smudge 0` to 1: lying on the tooth, or rubbed in like soft pastel |
| `dabs(points, o)` | `size [10, 20]`, or a number `n` meaning 0.7 n to 1.2 n, `squash 0.66`, `angle` random, `tooth 0.32`. For eyes set `squash: 0.95`; for large eyes wash an `ellipse` |

For a flat calm `wash` of your own, pass `patches: 0`: it lays no brush strokes. `family: 0` keeps the strokes but not their neighbouring colours.

Seeds: a mark without `seed` takes the next number, so inserting one changes later ones. Name the seeds that matter.

## Shapes

A shape is `{ pts, closed }`.

| call | gives |
|---|---|
| `curve(points, { closed })` | smooth line through points; `[x, y, 1]` is a sharp corner |
| `blob(points)` | the same, closed |
| `poly(points, { round })`, `rect(x, y, w, h, { round })` | straight sides |
| `ellipse(cx, cy, rx, ry, rotate)`, `arc(cx, cy, rx, ry, from, to)` | |
| `limb(points, widths, { cap })` | a tapered tube: arms, necks, trunks, leaves, brush touches. One full width per point. `cap: 0` flat ends |
| `ring(cx, cy, rx, ry, thickness, rotate)` | a band with a hole, for tyres and rims. Wash it; contour its two ellipses |
| `face([topLeft, topRight, bottomRight, bottomLeft])` | a function `(u, v) => [x, y]` with true perspective on that flat face: walls, floors, roads, signs |
| `camera({ px, py, scale, yaw, pitch, roll, distance })` | a function `(x, y, z) => [px, py]` for boxy things such as vehicles and houses. x runs right, y up, z towards us; `pitch` above 0 looks down on it, a little below 0 looks up at a thing on a hill. On the +x end face larger z is further left, so mirror lettering there |
| `svg("M... Z")` | the first subpath of an SVG path |
| `union(shapes, { smooth 3, detail 1000 })` | one outline round overlapping shapes. Use `smooth: 1` for small heads and hands, or ears and noses melt. The largest piece only, holes ignored; pieces left out are reported in a warning; `union(shapes, { name: "cook" })` says which call |
| `place(shape, { x, y, scale, sx, sy, rotate, ox, oy })` | moved copy: scaled and turned about `(ox, oy)` first, then shifted by `(x, y)`; also takes lists and objects of shapes. `sx` and `sy` replace `scale`, so flip a scaled copy with `sx: -k, sy: k` |
| `resample(shape, step)`, `bounds(shape)`, `inside(shape, x, y)` | helpers |
| `scatter(shape, n, { gap, seed, accept })`, `drift(curve, n, { spread, seed })` | points for `dabs` or for placing things. `accept(x, y)` returns false to refuse a point |
| `makeRng(seed)`, `lerp`, `clamp`, `smoothstep` | `const r = makeRng("grass"); r(); r.range(2, 9); r.pick(list)` |

## Colour

`palettes[name]`, `skins[0..5]`, `mix(a, b, t)`, `tint(hex, { l, c, h })`, `toLab(hex)`. See [colour.md](colour.md).

## People

To paint the people of a photo as they are, use `photo-clip.mjs` ([photo-clip.md](photo-clip.md)) or `photobooth.mjs` ([photobooth.md](photobooth.md)): both paint small faces closer to the photo by themselves. What follows is for people you draw.

`head({ x, y, size, turn, tilt, nod, jaw, cheeks })` returns `skull` (shape) and landmarks: `eyes.left/right/width/farScale/far`, `brows`, `nose.bridge/tip/base`, `mouth.centre/left/right`, `cheeks`, `ears.left/right/hidden`, `crown`, `hairline`, `chin`, `nape`, and `at(u, v)`: a point in head units, where the head is 1 tall and `(0, 0)` its centre. `turn` runs from -0.8 (towards frame left) through 0 (facing us) to 0.8 (right). `tilt` is in degrees, clockwise on screen: above 0 a head facing right looks down and one facing left looks up. `nod` runs from -1 (up) to 1 (down). Left and right are the viewer's.

`figure({ x, y, height, heads, build, lean, turn, tilt, nod, shoulders, hips, armL, armR, legL, legR, seat })` returns `joints` (`neck, shL, shR, elL, elR, wrL, wrR, pelvis, hipL, hipR, knL, knR, anL, anR`), `head`, `headSize`, and shapes `neck, torso, armL, armR, handL, handR, legL, legR, footL, footR`. Angles in degrees. See [characters.md](characters.md).

```js
const f = figure({ x: 500, y: 800, height: 420, lean: 6, turn: 0.4, armR: [70, 110], legL: [-24, -40], legR: [18, 6] });
const body = union([f.torso, f.neck, f.armR, f.handR, f.legL, f.legR, f.footL, f.footR]);
```

## Animals and birds

`quadruped({ x, y, height, build, stance, facing, lift })`: a side view. `(x, y)` is the ground under its middle, `height` the shoulder height. `build`: `dog, cat, horse, deer, goat, bear, elephant`, or your own numbers over one: `{ like: "goat", ear: 0.3, tail: 0.5 }`. `stance`: `stand, walk, stretch, gather, graze`, or `{ like: "walk", neck: 60 }`. Returns shapes `body, neck, head, earNear, earFar, tail, frontNear, frontFar, hindNear, hindFar, feet.*`, `trunk` for the elephant, points `eye, cheek, nose, mouth`, `joints`, and `headAt(along, up)` in shoulder heights from the back of the skull.

`bird({ x, y, height, facing, lean, wing, leg, neck, beak, tail, plump, look, lift })`: `lean` in degrees from upright, `wing` `folded`, `up` or `down`. Returns `body, head, neck, beak.upper/lower, tail, wing, legs, feet, hips, belly, eye, cheek, joints.shoulder, headAt`.

```js
const a = quadruped({ x: 500, y: 700, height: 300, build: { like: "goat", ear: 0.24 }, stance: "stretch", lift: 60 });
h.subject(s, [a.frontFar, a.hindFar], { color: dim, seed: "far legs" });          // far legs first
const near = union([a.body, a.neck, a.head, a.frontNear, a.hindNear, a.feet.frontNear, a.feet.hindNear, a.tail]);
h.subject(s, near, { color });
```


## Pages and words

Large words on a poster, a cover or a title are `h.letters`. Small words are `lettering`, thin pen capitals. Both draw every letter as a capital: words that must keep their small letters go in `text(stage, words, { plane, at, font })`, which keeps them as written.

For comics, `panels`, `balloon`, `lettering`, `say` are in [stories.md](stories.md). `text`, `button`: see [interactive.md](interactive.md).

## Stage

| call | for |
|---|---|
| `s.render()` | a still: once, last |
| `stage.plane(name, { depth, parallax, area })` | a sheet of its own, drawn in depth order |
| `stage.layer({ w, h, seed })`, `plane.sprite(layer, { x, y, anchor, opacity })` | paint off the page, shown anywhere |
| `s.view({ x, y, scale, rotate, sx, within, seed })` | the same surface moved, flipped or cut to a shape, for things made of many marks |
| `stage.actor({ plane, at, sheet, clips })` | a character with poses: [animation.md](animation.md) |
| `stage.loop({ seconds, fps, update }).play()` | a seamless loop, or a film |
| `stage.pages([paint, ...])` | a comic page or a book |
| `stage.world({ state, actions, step, present, report })` | a scene or a game: [interactive.md](interactive.md) |

End with exactly one of `render`, `loop`, `pages`, `world`; `capture.mjs` waits for it. All signatures are in `engine/engine-api.d.ts`.

A 1200 x 840 still takes a few seconds on an idle machine, minutes on a small or busy one (then draft with `--scale 0.5` and raise `--timeout`); `--scale 2` about four times that, and `--twice` doubles it. If it takes minutes, look for a loop calling marks hundreds of times; pass an array of shapes to one call instead.
