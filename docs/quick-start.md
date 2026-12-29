# Quick start

From a copy of this repository to a picture, a loop and a playable page. You need Node.js 22 or newer and Chrome, Chromium or Edge. There is nothing to `npm install`. [The test report](project/TEST_REPORT.md) says what was run where.

## 1. Paint something

Run these from the repository's root. `S` is a shortcut to the scripts.

```sh
S=skills/daubwright/scripts
node $S/new-study.mjs ../my-piece --kind still
node $S/capture.mjs ../my-piece --out ../my-piece/out/1.png
```

`../my-piece` now holds `main.js` (the painting), `engine/` (its own copy of the painter), `BRIEF.md` (a place to plan) and your first picture: a white teapot.

## 2. Change it

In `../my-piece/main.js`, change the lists of colours called `wall`, `floor` and `body`. Then:

```sh
node $S/capture.mjs ../my-piece --out ../my-piece/out/2.png --twice
node $S/look.mjs ../my-piece/out/2.png --out ../my-piece/out/2-look.png
```

`--twice` renders again and fails unless both files match byte for byte. `look.mjs` makes a sheet with a grey version and close crops, and prints measurements. A line marked LOOK is a hint, not an error.

## 3. Try the examples

```sh
node $S/new-study.mjs ../sea --example loop-hung-sea
node $S/capture.mjs ../sea --out ../sea/out/sea.gif --gif-width 480

node $S/new-study.mjs ../cat --example world-sleeping-cat
node $S/bundle.mjs ../cat --out ../cat/out/cat.html
```

`cat.html` is a small game in one file. Open it by double click; walk with the arrow keys and hold space to stroke. The others are `still-whale-village`, `still-tailor-of-fog` and `still-soup-ferry`.

## 4. Other starters

`--kind` is `still`, `loop`, `film`, `book` (comics), `world` (scenes and games) or `space` (real 3D).

## 5. Go further

Follow the [tutorials](tutorials/README.md), or let [your agent](tutorials/5-with-an-agent.md) do the painting.

## If something fails

| you see | do |
|---|---|
| no browser found | set `CHROME_PATH` to your Chrome, Chromium or Edge |
| the browser will not start in a container | set `DAUBWRIGHT_NO_SANDBOX=1` |
| `FFmpeg not found` | install it from [ffmpeg.org](https://ffmpeg.org) or your package manager, or set `FFMPEG_PATH`. PNG and GIF work without it |
| `already has files in it` | give `new-study.mjs` a new folder name |
| a blank page when you open `index.html` by double click | browsers block modules from `file://`. Use `node $S/serve.mjs ../my-piece` or `bundle.mjs` |
| `unknown option` | the message lists the valid ones |

Every script has `--help`.
