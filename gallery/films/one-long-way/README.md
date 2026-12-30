# One Long Way: run the program

You need Node.js 22 or newer, Chrome, Chromium or Edge, and FFmpeg. From the top folder of this repository:

```sh
node skills/daubwright/scripts/new-study.mjs ../one-long-way --kind film
cp gallery/films/one-long-way/*.js gallery/films/one-long-way/*.mjs gallery/films/one-long-way/index.html ../one-long-way/
node ../one-long-way/frames.mjs skills/daubwright
```

The last line paints all 624 frames into `frames/`, then joins them into `one-long-way.mp4`. The finished film took 17 to 33 minutes on four processor cores, with four copies running. If you stop it, run the same line again and it carries on.

To try a few frames first, add the first and last frame you want:

```sh
node ../one-long-way/frames.mjs skills/daubwright 0 3
```

| file | |
|---|---|
| `scene.js` | every place in the film, and how each one turns into the next |
| `main.js` | the painting |
| `frames.mjs` | paints the frames and joins them |
