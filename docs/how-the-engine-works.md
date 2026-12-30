# How the engine works

Daubwright is one folder, `skills/daubwright/`, that an agent or a person can use on its own. The rest of the repository supports it.

```mermaid
flowchart LR
  A[Agent or person] --> B[SKILL.md and references]
  B --> C[main.js in a piece's folder]
  H[hand.js: the look] --> C
  E[index.js: the engine] --> H
  E --> C
  D[space.js: 3D, only when used] -.-> C
  C --> P[page in a browser]
  P --> X[capture.mjs]
  X --> O[PNG, JPG, WebP, GIF, MP4, PDF]
  C --> U[bundle.mjs] --> W[single HTML file]
```

## Parts

| part | where |
|---|---|
| Guidance | `SKILL.md`, `references/` |
| Engine: marks, shapes, planes, actors, loops, films, worlds, words | `assets/engine/index.js`, built from `engine/src/` |
| Films: a cast painted once, a story, one camera; colour that soaks | `film`, `keys` and `soak` in `index.js`, built from `engine/src/film/` |
| The house look, made of the engine's marks | `assets/engine/hand.js` |
| Real 3D | `assets/engine/space.js`, built from `engine/src/space/`; a piece gets it only if it imports it |
| A person's own video or photos: repainting, the turning book, the photobooth | `assets/engine/repaint.js` and `flipbook.js`, the pages in `assets/flipbook/` and `assets/photobooth/`, built from `engine/src/repaint/`, `flipbook/` and `booth/` |
| Tools: new-study, capture, look, film, flipbook, photobooth, photo-clip, bundle, serve | `scripts/` |
| Starters and examples | `assets/templates/`, `examples/` |

## How a piece runs

1. `new-study.mjs` copies a starter and the engine into a new folder, so a finished piece keeps working when the Skill changes.
2. `main.js` makes a stage, paints with `hand` and the engine's marks, and ends with one of `render`, `loop`, `pages` or `world`.
3. The stage puts a small object on the page, `window.__daubwright`. `capture.mjs` opens the page in a headless browser and drives it: ask for frame 12, press "right" for 90 steps.
4. PNG frames come back. gifenc, which is included, writes the GIF. The user's own FFmpeg writes the MP4.

## Rules the code keeps

- **Repeatable.** Marks take their randomness from seeds, never from `Math.random` or the clock. The same program gives the same bytes on the same machine and browser.
- **Paint first, move later.** Painting happens once. Loops and games only move finished planes and sprites.
- **Self-contained.** No runtime packages and no network. The Skill never refers to files outside its folder.
- **Fail with a fix.** An unknown option throws and lists the valid ones; scripts exit non-zero.

The engine paints with WebGL2 and falls back to a CPU painter. 3D needs WebGL2. Behaviour to rely on is in the [engine notes](../skills/daubwright/references/engine-api.md).
