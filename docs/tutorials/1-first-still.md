# 1. A first still

![A yellow pear with a loose purple outline on a dark blue table](images/pear.webp)

## Start

```sh
S=skills/daubwright/scripts
node $S/new-study.mjs ../pear --kind still
```

## Paint

Replace everything in `../pear/main.js` with this:

```js
import { blob, createStage, curve, ellipse, limb } from "./engine/index.js";
import { hand } from "./engine/hand.js";

const W = 1200, H = 840, line = "#5b2350";
const s = await createStage({ width: W, height: H, seed: "pear", paper: "#f4ead8" });
const h = hand(s), paper = h.bare();

// The place: a wall and a table. Both run off the page.
h.ground(s, blob([[-30, -30, 1], [W + 30, -30, 1], [W + 30, 540, 1], [560, 516], [-30, 548, 1]]), ["#9fb4c9", "#c3cfd8", "#8199b4", "#d8d2dc"], { seed: "wall", angle: 1.1, busy: 0.2, without: paper });
h.ground(s, blob([[-30, 560, 1], [600, 530], [W + 30, 552, 1], [W + 30, H + 30, 1], [-30, H + 30, 1]]), ["#2f3d57", "#45566f", "#25304a", "#5f738a"], { seed: "table", angle: 0.04, busy: 0.5, without: paper });

// Light from the window, and a dark patch to stand on.
h.rub(s, blob([[760, 40], [1080, 90], [1010, 430], [700, 390]]), "#f3e6d2", { seed: "window", angle: 1.1, press: 0.55 });
h.rub(s, blob([[470, 690], [760, 676], [930, 706], [640, 752]]), "#161d33", { seed: "shadow", angle: 0.05, press: 0.6 });

// Something else on the table, without an outline.
h.thing(s, blob([[880, 640], [930, 604], [990, 616], [1004, 660], [950, 690], [890, 680]]), ["#a8483c", "#c4614a"], { seed: "plum" });

// The pear: paint, shade on one side, one loose line.
const pear = blob([[590, 250], [640, 262], [672, 350], [742, 470], [738, 610], [640, 690], [510, 676], [448, 570], [470, 450], [540, 350]]);
h.subject(s, pear, { color: ["#e9b44c", "#f2cd74", "#d8a03c"], line, seed: "pear", shade: blob([[680, 420], [750, 480], [740, 620], [640, 690], [600, 670], [690, 560]]) });
h.rub(s, ellipse(520, 560, 44, 56), "#d8704f", { seed: "blush", press: 0.5, within: pear });
s.wash(limb([[596, 262], [590, 210], [616, 160]], [12, 12, 18]), { color: line, seed: "stem" });
h.thing(s, limb([[606, 214], [690, 160], [790, 180]], [6, 54, 4]), ["#5f8f7a", "#9dbf9a"], { seed: "leaf" });

// One free line, then chalk dragged across the finished shapes.
h.loose(s, curve([[90, 120], [250, 90], [320, 200], [290, 360], [340, 500]]), "#fffaf0", { seed: "curtain" });
h.sweep(s, curve([[120, 720], [480, 660], [820, 700], [1140, 660]]), ["#8fa6bd", "#e6c79a"], { seed: "dust", count: 4 });
s.render();
```

Three things to notice:

- **`hand(stage)` holds the look.** `ground` lays large areas of gouache, `rub` is chalk or crayon, `subject` is the one thing with an outline, `thing` is everything else.
- **Order is depth.** Later marks cover earlier ones, as with real gouache. The last call drags chalk across finished shapes, so that nothing sits in a box of its own.
- **Colours come in neighbours.** Each large area takes three to five close colours and wanders between them. Distant ones turn to mud.

## Capture and look

```sh
node $S/capture.mjs ../pear --out ../pear/out/pear.png --twice
node $S/look.mjs ../pear/out/pear.png --out ../pear/out/look.png
```

`--twice` paints again and fails unless both files match byte for byte. Open both pictures. In `look.png`, check that the pear still reads in grey.

## Make it yours

- Change one point of `pear`, such as `[738, 610]`, and see line, shade and paint follow it.
- Give one call another `seed`, such as `"wall 2"`. Only that part is painted differently.
- For print, add `--scale 2`: the same picture with twice the pixels each way.

Next: [make something move](2-looping-gif.md).
