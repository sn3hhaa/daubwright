# Jurassic Pond: run the program

You need Node.js 22 or newer, Chrome, Chromium or Edge, and FFmpeg. From the top folder of this repository:

```sh
node skills/daubwright/scripts/new-study.mjs ../jurassic-pond --kind film
cp gallery/films/jurassic-pond/*.js gallery/films/jurassic-pond/index.html ../jurassic-pond/
node skills/daubwright/scripts/capture.mjs ../jurassic-pond --out ../jurassic-pond/film.mp4 --timeout 1800
```

To see the story quickly without the paint, run `node skills/daubwright/scripts/serve.mjs ../jurassic-pond` and add `?rough` to the address it gives.

| file | |
|---|---|
| `story.js` | what is where in every frame |
| `art.js` | every drawing |
| `main.js`, `index.html` | putting the film together |
