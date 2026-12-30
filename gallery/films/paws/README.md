# Paws: run the program

You need Node.js 22 or newer, Chrome, Chromium or Edge, and FFmpeg. From the top folder of this repository:

```sh
node skills/daubwright/scripts/new-study.mjs ../paws --kind film
cp gallery/films/paws/*.js gallery/films/paws/index.html ../paws/
node skills/daubwright/scripts/capture.mjs ../paws --out ../paws/film.mp4 --timeout 1800
```

To see the story quickly without the paint, add `--rough`.

| file | |
|---|---|
| `story.js` | what is where at each moment, and the camera |
| `art.js` | every drawing |
| `main.js`, `index.html` | putting the film together |
