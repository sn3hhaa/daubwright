# Capytanic: run the program

You need Node.js 22 or newer, Chrome, Chromium or Edge, and FFmpeg. From the top folder of this repository:

```sh
node skills/daubwright/scripts/new-study.mjs ../capytanic --kind film
cp gallery/films/capytanic/*.js gallery/films/capytanic/index.html ../capytanic/
node skills/daubwright/scripts/capture.mjs ../capytanic --out ../capytanic/film.mp4 --timeout 1800
```

To see the story quickly without the paint, add `--rough`.

| file | |
|---|---|
| `story.js` | what is where at each moment, and the camera |
| `capybaras.js` | the capybaras: body, head and arm on joints |
| `art.js` | every other drawing |
| `main.js`, `index.html` | putting the film together |
