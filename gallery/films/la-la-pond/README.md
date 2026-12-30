# La La Pond: run the program

You need Node.js 22 or newer, Chrome, Chromium or Edge, and FFmpeg. From the top folder of this repository:

```sh
node skills/daubwright/scripts/new-study.mjs ../la-la-pond --kind film
cp gallery/films/la-la-pond/*.js gallery/films/la-la-pond/index.html ../la-la-pond/
node skills/daubwright/scripts/capture.mjs ../la-la-pond --out ../la-la-pond/film.mp4 --timeout 1800
```

To see the story quickly without the paint, add `--rough`.

| file | |
|---|---|
| `story.js` | what is where in every frame |
| `art.js` | every drawing |
| `main.js`, `index.html` | putting the film together |
