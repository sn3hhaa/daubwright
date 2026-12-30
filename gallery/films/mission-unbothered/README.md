# Mission: Unbothered: run the program

You need Node.js 22 or newer, Chrome, Chromium or Edge, and FFmpeg. From the top folder of this repository:

```sh
node skills/daubwright/scripts/new-study.mjs ../mission-unbothered --kind film
cp gallery/films/mission-unbothered/*.js gallery/films/mission-unbothered/index.html ../mission-unbothered/
node skills/daubwright/scripts/capture.mjs ../mission-unbothered --out ../mission-unbothered/film.mp4 --timeout 1800
```

To see the story quickly without the paint, add `--rough`.

| file | |
|---|---|
| `story.js` | what is where in every frame, and the cuts |
| `art.js` | every drawing |
| `main.js`, `index.html` | putting the film together |
