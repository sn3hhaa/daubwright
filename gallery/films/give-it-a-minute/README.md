# Give It a Minute: run the program

You need Node.js 22 or newer, Chrome, Chromium or Edge, and FFmpeg. From the top folder of this repository:

```sh
node skills/daubwright/scripts/new-study.mjs ../give-it-a-minute --kind film
cp gallery/films/give-it-a-minute/*.js gallery/films/give-it-a-minute/*.mjs gallery/films/give-it-a-minute/index.html ../give-it-a-minute/
node ../give-it-a-minute/frames.mjs skills/daubwright
```

The last line paints all 480 frames into `frames/`, then joins them into `give-it-a-minute.mp4`. That is slow: the finished film took about 40 minutes on four processor cores, with four copies running. If you stop it, run the same line again and it carries on.

To try a few frames first, add the first and last frame you want:

```sh
node ../give-it-a-minute/frames.mjs skills/daubwright 0 3
```

| file | |
|---|---|
| `scene.js` | every place in the film, and how each one turns into the next |
| `main.js` | the painting |
| `frames.mjs` | paints the frames and joins them |
