# Engine folder

| file | use |
|---|---|
| `index.js` | the engine, an ES module. Built from `engine/src/`; do not edit |
| `hand.js` | the house look, made of the engine's marks. Written by hand |
| `daubwright.global.js` | the engine as a classic script that sets `window.daubwright` |
| `space.js`, `space.global.js` | real 3D, loaded only by pieces that use it |
| `engine-api.d.ts`, `space-api.d.ts` | signatures |

It paints with WebGL2 and falls back to a CPU painter with the same arithmetic. No dependencies and no network access.
