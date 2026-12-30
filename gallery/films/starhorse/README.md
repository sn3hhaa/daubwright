# Starhorse: run the program

You need Node.js 22 or newer, Chrome, Chromium or Edge, and FFmpeg. From the top folder of this repository:

```sh
node skills/daubwright/scripts/new-study.mjs ../starhorse --kind film
cp gallery/films/starhorse/*.js gallery/films/starhorse/index.html ../starhorse/
node skills/daubwright/scripts/capture.mjs ../starhorse --out ../starhorse/film.mp4 --timeout 1800
```

To see the story quickly without the paint, add `--rough`.

| file | |
|---|---|
| `story.js` | what is where in every frame |
| `horse.js` | the joints and poses of the mare and the foal |
| `art.js` | every drawing |
| `main.js`, `index.html` | putting the film together |
