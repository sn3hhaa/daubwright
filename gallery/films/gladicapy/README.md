# Gladicapy: run the program

You need Node.js 22 or newer, Chrome, Chromium or Edge, and FFmpeg. From the top folder of this repository:

```sh
node skills/daubwright/scripts/new-study.mjs ../gladicapy --kind film
cp gallery/films/gladicapy/*.js gallery/films/gladicapy/index.html ../gladicapy/
node skills/daubwright/scripts/capture.mjs ../gladicapy --out ../gladicapy/film.mp4 --timeout 1800
```

To see the story quickly without the paint, add `--rough`.

| file | |
|---|---|
| `story.js` | what is where in every frame, and the cuts |
| `art.js` | every drawing |
| `shapes.js` | the poses the animals are drawn in, and the measures of the arena |
| `main.js`, `index.html` | putting the film together |
