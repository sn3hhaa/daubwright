# The Knight Who Slept Through the Dark: run the program

You need Node.js 22 or newer, Chrome, Chromium or Edge, and FFmpeg. From the top folder of this repository:

```sh
node skills/daubwright/scripts/new-study.mjs ../the-knight-who-slept-through-the-dark --kind film
cp gallery/films/the-knight-who-slept-through-the-dark/*.js gallery/films/the-knight-who-slept-through-the-dark/index.html ../the-knight-who-slept-through-the-dark/
node skills/daubwright/scripts/capture.mjs ../the-knight-who-slept-through-the-dark --out ../the-knight-who-slept-through-the-dark/film.mp4 --timeout 1800
```

To see the story quickly without the paint, add `--rough`.

| file | |
|---|---|
| `story.js` | what is where at each second, and the camera |
| `cast.js` | every drawing |
| `main.js`, `index.html` | handing them to `film()` |
