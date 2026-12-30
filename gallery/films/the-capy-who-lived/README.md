# The Capy Who Lived: run the program

You need Node.js 22 or newer, Chrome, Chromium or Edge, and FFmpeg. From the top folder of this repository:

```sh
node skills/daubwright/scripts/new-study.mjs ../the-capy-who-lived --kind film
cp gallery/films/the-capy-who-lived/*.js gallery/films/the-capy-who-lived/index.html ../the-capy-who-lived/
node skills/daubwright/scripts/capture.mjs ../the-capy-who-lived --out ../the-capy-who-lived/film.mp4 --timeout 3600
```

To see the story quickly without the paint, add `--rough`.

| file | |
|---|---|
| `story.js` | what is where at each second, the camera and the cuts |
| `cast.js`, `places.js` | every drawing: the characters, then the places, props and weather |
| `kit.js` | the shared colours and brush habits |
| `main.js`, `index.html` | handing them to `film()` |
