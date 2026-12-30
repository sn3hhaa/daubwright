# The Heron and the Snail: run the program

You need Node.js 22 or newer, Chrome, Chromium or Edge, and FFmpeg. From the top folder of this repository:

```sh
node skills/daubwright/scripts/new-study.mjs ../the-heron-and-the-snail --kind film
cp gallery/films/the-heron-and-the-snail/*.js gallery/films/the-heron-and-the-snail/index.html ../the-heron-and-the-snail/
node skills/daubwright/scripts/capture.mjs ../the-heron-and-the-snail --out ../the-heron-and-the-snail/film.mp4 --timeout 1800
```

| file | |
|---|---|
| `main.js`, `index.html` | every drawing, the story and the cuts |
