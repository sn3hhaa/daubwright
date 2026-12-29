# Gallery

The pictures on the [front page](../README.md) were painted by the Daubwright engine, by following the Skill. These are their programs.

| Picture | Program |
|---|---|
| One Breath | [`one-breath/main.js`](one-breath/main.js) |
| The Fireflies Walked Him Home | [`fireflies-walked-him-home/main.js`](fireflies-walked-him-home/main.js) |
| Close Enough to Touch | [`close-enough-to-touch/main.js`](close-enough-to-touch/main.js) |
| The Waterfall's Plait | [`waterfalls-plait/main.js`](waterfalls-plait/main.js) |
| Under the Edge of the Sea | [`under-the-edge-of-the-sea/main.js`](under-the-edge-of-the-sea/main.js) |
| The Mountain Was Cold | [`the-mountain-was-cold/main.js`](the-mountain-was-cold/main.js) |
| Bringing the Clouds Down | [`bringing-the-clouds-down/main.js`](bringing-the-clouds-down/main.js) |

To paint one yourself, start a new piece, put the program in it and save the picture:

```sh
node skills/daubwright/scripts/new-study.mjs ../plait
cp gallery/waterfalls-plait/main.js ../plait/main.js
node skills/daubwright/scripts/capture.mjs ../plait --out ../plait/plait.png
```

They were painted with an earlier build of engine 0.2.0, so small details can differ. Licence for the pictures: [CC BY 4.0](LICENSE).
