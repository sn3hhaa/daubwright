# Engine source

`npm run build` bundles `src/` into `skills/daubwright/assets/engine/`. `npm run typecheck`, `npm run test:unit`, `npm run test:visual` and `npm run bench` do what they say.

| path | |
|---|---|
| `src/marks.ts`, `src/surface.ts` | what a hand does with each mark; no pixels |
| `src/backend/` | two painters with the same arithmetic: change `shaders.ts` and `cpu.ts` together |
| `src/stage.ts` | paper, planes, layers, sprites, camera, export |
| `src/library/` | people, animals, places, comic pages; drawn only when called |
| `src/motion/` | actors, loops, films, worlds, input, rigs, words |
| `src/film/` | `film()`: each drawing painted once and kept, a flat rough version of the same, the compositor; `soak()` |
| `src/video/` | reads the person's own video, frame by frame |
| `src/space/` | optional 3D, built to a separate `space.js` |
| `tests/scenes/` | pictures painted by the look test and the benchmark |
| `tests/motion/` | a small game and a shape change that the motion tests open |
| `tests/visual/golden/` | approved pictures. After an intended change, look at the new ones, then `UPDATE_GOLDEN=1 npm run test:visual` |

## Why WebGL2 first

Both painters were built and measured on the same work. WebGL2 paints faster, even on a software GPU, and both paint the same picture. So WebGL2 is the default and the CPU painter, with Canvas 2D for the final compositing, is the fallback. A real GPU has not been measured, so 60 frames a second is not claimed.

Machine: AMD EPYC, 4 threads. WebGL2 device: ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver).

| milliseconds, median of 3 for pictures | WebGL2 | CPU + Canvas 2D |
|---|---|---|
| marks, first picture | 1858 | 4146 |
| whale-village, first picture | 2530 | 5141 |
| cloud-stairs, first picture | 2108 | 5120 |
| night-train, first picture | 2738 | 6473 |
| mending-the-sky, first picture | 2402 | 5842 |
| tram, first picture | 2956 | 7581 |
| dragon, first picture | 3158 | 6861 |
| 100 mixed marks at 1280 x 720 | 1182.2 | 2048.4 |
| one full-page wash, 1240 x 680 | 479.4 | 1381.4 |
| one hatch, 500 x 300 | 38.7 | 106.2 |
| one frame: 4 wide planes, 30 turning sprites | 50.2 | 33.4 |

A full-page wash lays about a hundred strokes, which is most of the cost of a first picture. Moving planes and sprites reuse the paint; that is the one row where the CPU painter was faster here.
