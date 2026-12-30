# Silk Dance: run the program

You need Node.js 22 or newer, Chrome, Chromium or Edge, FFmpeg, and Python 3 with four packages (`pip install numpy scipy opencv-python-headless scikit-image`). From the top folder of this repository:

```sh
node skills/daubwright/scripts/new-study.mjs ../silk-dance
cp skills/daubwright/assets/engine/*.js ../silk-dance/engine/
cp gallery/flipbooks/silk-dance/* ../silk-dance/
curl -L -o ../silk-dance/clip.mp4 https://tile.loc.gov/storage-services/service/mbrs/ntscrm/00046291/00046291.mp4
mkdir -p ../silk-dance/film ../silk-dance/data
ffmpeg -ss 19.49 -i ../silk-dance/clip.mp4 -vf "select='not(mod(n,2))'" -fps_mode vfr -frames:v 46 ../silk-dance/film/%02d.png
node ../silk-dance/adjust.mjs
python3 ../silk-dance/shapes.py ../silk-dance/clip.mp4 19.49 ../silk-dance/data
node ../silk-dance/paint.mjs skills/daubwright ../silk-dance/pages $(seq 1 46) 46:b 34:c --jobs=4
node ../silk-dance/book.mjs skills/daubwright ../silk-dance/out
```

The videos and the pages to print are then in `out/`. The film is [Crissie Sheridan](https://www.loc.gov/item/96514903/), 1897, from the Library of Congress. No picture from it is used in the painting.

| file | |
|---|---|
| `shapes.py` | reads the silk from the film: its outline, light and folds |
| `figure.json` | what was placed by eye: her head, her legs and the thinnest silk |
| `paint.js`, `index.html`, `paint.mjs` | painting the pages |
| `book.js`, `book.html`, `book.mjs` | binding the book, the two videos and the pages to print |
| `adjust.mjs` | a larger book, with warm tape and paper backs |
