# Gladicapy: run the program

You need Node.js 22 or newer, Chrome, Chromium or Edge, and FFmpeg. From the top folder of this repository:

```sh
node skills/daubwright/scripts/new-study.mjs ../gladicapy --kind film
cp gallery/films/gladicapy/*.js gallery/films/gladicapy/*.html ../gladicapy/
node gallery/films/gladicapy/paint.mjs ../gladicapy
node gallery/films/gladicapy/run.mjs ../gladicapy film.html ../gladicapy/film.mp4 --frames 720
```

The first two lines make a folder with the engine and the film's files. `paint.mjs` paints the film's 268 drawings and keeps them in `paint/`. `run.mjs` puts them together into the film.

To see the story quickly without the paint, use `rough.html` instead of `film.html` and skip `paint.mjs`.

| file | |
|---|---|
| `story.js` | what is where in every frame |
| `art.js` | every drawing |
| `rig.js` | the animals' joints |
| `paint.js`, `paint.html`, `paint.mjs` | painting the drawings |
| `view.js`, `film.html`, `run.mjs` | putting the film together |
| `flat.js`, `rough.html` | the quick version, in flat colour |
