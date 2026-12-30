# Paint with code

A quick start for people who want to write the paint code themselves, without an agent. To ask an agent for pictures instead, follow [How to use it](../README.md#how-to-use-it).

You need Node.js 22 or newer and Chrome, Chromium or Edge. There is nothing to `npm install`. The commands are written for a Linux or Mac style terminal; on Windows, Git Bash is the closest match. On 2026-12-30, on one Windows 11 PC with Node.js 26.13, the commands in [tutorials](tutorials/README.md) 1 to 4 were run in Git Bash and worked, except `serve.mjs`, which was not run. In PowerShell, only setting `$S` and running `look.mjs --help` with it was tried. The [test report](test-report.md) says what was run where.

## 1. Paint something

Get a copy of this repository, then run everything from its folder. `S` is a shortcut to the scripts.

```sh
git clone https://github.com/sn3hhaa/daubwright
cd daubwright
S=skills/daubwright/scripts
node $S/new-study.mjs ../my-piece --kind still
node $S/capture.mjs ../my-piece --out ../my-piece/out/1.png
```

In Windows PowerShell, set `S` like this instead:

```powershell
$S = "skills/daubwright/scripts"
```

`../my-piece` now holds `main.js` (the painting), `engine/` (its own copy of the painter), `BRIEF.md` (a place to plan) and your first picture: a white teapot.

## 2. Change it

In `../my-piece/main.js`, change the lists of colours called `wall`, `floor` and `body`. Then:

```sh
node $S/capture.mjs ../my-piece --out ../my-piece/out/2.png --twice
node $S/look.mjs ../my-piece/out/2.png --out ../my-piece/out/2-look.png
```

`--twice` renders again and fails unless both files match byte for byte. `look.mjs` makes a sheet with a grey version and close crops, and prints measurements. A line marked LOOK is a hint, not an error.

## 3. Other starters

The `--kind` in step 1 can be `still`, `loop`, `film`, `book` (comics), `world` (scenes and games) or `space` (real 3D).

## 4. Go further

Follow the [tutorials](tutorials/README.md).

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
