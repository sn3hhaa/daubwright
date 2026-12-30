# The Capy Who Lived: run the program

You need Node.js 22 or newer, Chrome, Chromium or Edge, and FFmpeg. From the top folder of this repository:

```sh
node skills/daubwright/scripts/new-study.mjs ../the-capy-who-lived --kind film
cp gallery/films/the-capy-who-lived/*.js gallery/films/the-capy-who-lived/*.html ../the-capy-who-lived/
node gallery/films/the-capy-who-lived/paint.mjs ../the-capy-who-lived
node gallery/films/the-capy-who-lived/run.mjs ../the-capy-who-lived film.html ../the-capy-who-lived/film.mp4 --frames 1551
```

The first two lines make a folder with the engine and the film's files. `paint.mjs` paints the film's 165 drawings and keeps them in `paint/`. `run.mjs` puts them together into the film.

To see the story quickly without the paint, use `rough.html` instead of `film.html` and skip `paint.mjs`.

| file | |
|---|---|
| `story.js` | what is where in every frame |
| `art.js`, `cast.js`, `places.js` | every drawing: the characters, then the places, props and weather |
| `kit.js` | the shared colours and brush habits |
| `paint.js`, `paint.html`, `paint.mjs` | painting the drawings |
| `view.js`, `film.html`, `run.mjs` | putting the film together |
| `flat.js`, `rough.html` | the quick version, in flat colour |
