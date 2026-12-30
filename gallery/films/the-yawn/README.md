# The Yawn: run the program

You need Node.js 22 or newer, Chrome, Chromium or Edge, and FFmpeg. From the top folder of this repository:

```sh
node skills/daubwright/scripts/new-study.mjs ../the-yawn --kind film
cp gallery/films/the-yawn/*.js gallery/films/the-yawn/*.mjs gallery/films/the-yawn/index.html ../the-yawn/
node ../the-yawn/frames.mjs skills/daubwright
```

The last line paints all 768 frames into `frames/`, then joins them into `the-yawn.mp4`. That is slow: the finished film took about 70 minutes on four processor cores, with four copies running. If you stop it, run the same line again and it carries on.

To try a few frames first, add the first and last frame you want:

```sh
node ../the-yawn/frames.mjs skills/daubwright 0 3
```

| file | |
|---|---|
| `scene.js` | every place in the film, and how each one turns into the next |
| `main.js` | the painting |
| `frames.mjs` | paints the frames and joins them |
