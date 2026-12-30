# The Case of the Stolen Colours: run the program

You need Node.js 22 or newer, Chrome, Chromium or Edge, FFmpeg, and Python 3 with NumPy and OpenCV (`pip install numpy opencv-python-headless`). From the top folder of this repository:

```sh
node skills/daubwright/scripts/new-study.mjs ../the-case-of-the-stolen-colours --kind film
cp gallery/films/the-case-of-the-stolen-colours/* ../the-case-of-the-stolen-colours/
node skills/daubwright/scripts/capture.mjs ../the-case-of-the-stolen-colours --timeout 2400 --out ../the-case-of-the-stolen-colours/paint.mp4
node skills/daubwright/scripts/capture.mjs ../the-case-of-the-stolen-colours/pencil.html --timeout 2400 --out ../the-case-of-the-stolen-colours/pencil.mp4
cd ../the-case-of-the-stolen-colours
node dump.mjs > track.json
python3 lift.py paint.mp4 pencil.mp4 track.json film.mp4
```

The film is painted twice, once in colour and once in pencil. `lift.py` then lays one over the other, so that the paint comes away from the pencil.

| file | |
|---|---|
| `time.js` | the timing |
| `cast.js` | the characters |
| `town.js` | the town, in paint and in pencil |
| `main.js`, `index.html`, `pencil.html` | the film, in paint and in pencil |
| `dump.mjs`, `lift.py` | where the colour lifts off, and putting the two films together |
