# Export

```sh
node "$S/scripts/capture.mjs" piece --out out/piece.png --twice           # still, checked for repeatability
node "$S/scripts/capture.mjs" piece --sheet out/sheet.png --out out/f.png --frame 12
node "$S/scripts/capture.mjs" piece --out out/piece.gif --gif-width 480 --out out/piece.mp4 --repeat 4
node "$S/scripts/bundle.mjs" piece --out out/piece.html                   # one file, opens by double click
node "$S/scripts/serve.mjs" piece                                         # try it in your own browser
```

`piece` is the folder, or a path to its HTML page.

| want | do |
|---|---|
| larger picture | `capture.mjs piece --scale 2 --out big.png` for stills, or `createStage({ scale: 2 })` for loops, films and worlds. Design coordinates stay; output is multiplied |
| print | decide size in mm; px = mm / 25.4 x 300. Keep `width` and `height` near 1200 and raise `scale`. Colours are sRGB; the printer's profile is separate. A PDF of one picture at a real size: `--page-mm 178`. For a print shop add 3 mm on every side and keep faces and words 5 mm inside the trim. Cards: 7 x 5 in, A6 (148 x 105 mm), A5 folded |
| transparent sprite | paint on `stage.layer({ w, h })` and save `layer.toCanvas()` in the page's own code with `convertToBlob`. `capture.mjs` captures the whole stage |
| GIF | under 6 s, 480 to 640 px, 12 fps. Written by the bundled gifenc, no other tool needed. GIF timing is in hundredths of a second, so at 12 fps the frame lengths alternate between 80 and 90 ms and the total stays right. 256 colours, no dithering: check soft skies |
| MP4 | needs FFmpeg with an H.264 encoder, installed by the person; it is not bundled. If it is missing, say so, give the GIF, and offer the MP4 once they have installed it. The FFmpeg that Playwright downloads cannot write MP4 or GIF. H.264, yuv420p, plays everywhere. Odd sizes gain one pixel. `--repeat` for sites that do not loop |
| JPG or WebP under a size | `--out piece.jpg --max-kb 200`. The best quality that fits, then a smaller picture if it must. 1 KB is 1000 bytes |
| PDF | `capture.mjs page1 page2 page3 --out book.pdf --title "Name" --alt "page 1" --alt "page 2"`. One picture to a page, no loss. Text in it cannot be selected |
| a game as video | `--play "right:90,use:5" --fps 30 --out play.mp4` |
| a film made with `film()` | `--rough` flat, in seconds; `--sheet-every 0.25` the whole of it as pages of 24 frames; `--part 3,5` a stretch of it; `--jobs 2` fewer browsers at once if memory is short; `--scale 0.5` a draft. Its paint is kept in the study's `paint/` folder and used again until a drawing changes |
| a check of every cut | `capture.mjs film --joins joins.png`: a quarter second apart, a row for each cut |
| several shots in one film | `film.mjs shot1 shot2 shot3 --join cut,fade:0.5 --out film.mp4`. Same size and frame rate for all |
| comic pages | `capture.mjs book --out page.png --out book.pdf --page-mm 170 --title "Name"`: numbered PNGs and one PDF, lossless; `--scale 2` for print |
| social sizes | 1080 x 1350, 1080 x 1080, 1080 x 1920, 1200 x 630. Paint for the shape |
| web page | the bundled HTML, or the piece's folder on any static host. Modules do not load from `file://`; the bundle does |
| page with images | `bundle.mjs` inlines scripts only; put images in a module as data URLs first |
| editable delivery | the piece's folder: `main.js`, `engine/`, `BRIEF.md` |

For a tablet or phone, a link is safer than an attached HTML file: file previews often do not run scripts. The bundle needs a browser with import maps (2023 or later).

Time: `--scale 2` takes about four times as long as 1, `--twice` doubles it, and a loop repaints every pose. Two minutes for a final export is normal, so allow for it. Ask for several files in one command by repeating `--out`; separate commands paint again.

Before sending: open the exported file itself, not the page. Check first and last frame of a loop. Check file size against where it is going. Give stills and videos a one-sentence description for people who cannot see them.

The colours in GIF and MP4 shift slightly from the PNG; PNG is the master.
