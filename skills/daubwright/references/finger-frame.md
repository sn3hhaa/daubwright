# Finger frame: another world between someone's fingers

Someone films themselves making a frame with thumbs and first fingers. In the finished video everything is paint: their hands, the place behind them, the sky. Through the frame there is somewhere else, with its own light, colours and size of things. The place outside is pale and quiet so the world inside is the brightest thing in the picture.

Follow *Make what was asked* in [SKILL.md](../SKILL.md): this effect needs another world inside the frame, so use the one they describe. If they did not say, ask, or choose one and tell them which. Add no title and no words.

Everything runs on the person's machine. The page is barred by its own security policy from sending anything; the only thing it may fetch is the hand tracking download.

## Run it

For a person: open `assets/finger-frame/index.html` by double-click in Chrome or Edge. Drop in a clip, or press "Film it now", choose a world, press "Paint it".

For an agent:

```sh
node "$S/scripts/get-hand-tracking.mjs"          # once, about 17 MB
node "$S/scripts/finger-frame.mjs" clip.mp4 --out out --world lantern-tide --shape vertical
```

Without `--shape` it writes vertical 1080 x 1920, square 1080 x 1080 and landscape 1920 x 1080 in one pass. At most 15 seconds are used; `--from` and `--seconds` choose which.

| world | what is through the frame |
|---|---|
| `lantern-tide` | deep night; a glowing jellyfish as big as a hill over a tiny town (default) |
| `moon-orchard` | green night; small moons ripen on trees, a moth tows one home |
| `long-summer` | red evening; a snail the size of a hill, a goose on watch |
| `red-tide` | a warm red sea lit from below; a pale whale goes by |

Choose the one least like where the person stands: night against a bright day, red against a blue lake.

`--filmed` keeps the hands and the scene as they were filmed and paints only the inside.

How it is drawn: the hands are painted from their tracked points, in colours mixed from the person's own skin and sleeve. The place is one painting, made once from the clip with the hands taken out, and moved with the camera, so it never boils. People or cars that pass behind are left out of it.

## Ask the person to film it like this

- Both hands fully in the picture, sleeves back, some light on the hands.
- Thumbs and first fingers straight and flat to the camera, tips touching or nearly.
- Start with hands apart. Bring them together, hold still for a second, move and tilt the frame slowly, then squeeze it shut.
- Point it at something: a street, a shelf, a window, trees, the sky. A clear skyline paints best: hills, roofs, trees against sky. Tangled twigs and fences turn into loose patches.
- 6 to 12 seconds, landscape or upright. Upright fills a vertical post; a landscape clip in a vertical post is set on painted paper if the hands would be cut.

## Judge the result

Watch it once at full speed, then step through it. The other world must stay behind the fingers, bloom when the frame closes round the view, and vanish when it is squeezed shut. Each hand needs a thumb and four fingers that keep their shape, and the place must hold still. If the script reports only one hand or no frame, the message says what to film differently; do not lower the bar.

Known limits: tested on computer-made hands, and in private on a few stock clips and photos of real hands, not yet on a clip filmed for it, so tell the person theirs is an early try. Hands very close to the camera or cut off by its edge can be lost; the frame does not open while fingertips are far apart; bare arms can be given sleeves; dim, noisy clips with a busy background can lose a hand; one frame, two hands, one person; rings, nails and tattoos are not painted. With `--filmed`, a finger the same colour as what is right behind it has a softer edge. New drawings come 15 times a second (10 with `--filmed`). Sound is kept: as AAC where the browser can write it, otherwise as Opus, which some players and sites refuse (`ffmpeg -i in.mp4 -c:v copy -c:a aac out.mp4` changes it). Without a graphics card, 8 seconds of film took 6 to 9 minutes on 4 cores, for two or three shapes. Live painting of a camera picture is not offered: one drawing takes far longer than a frame.

## Add a world

A world is an entry in `engine/src/frame/worlds.ts` in the repository: a `set` painted once and a `cast` painted again for every drawing, both placed by the middle of the opening and its height. Give it a light, a palette and a scale that no ordinary view has. Run `npm run build` afterwards.

## Licences

Hand tracking is MediaPipe Tasks Vision 0.10.21 and Google's Hand Landmarker model, both Apache-2.0, downloaded unmodified and checked against fixed checksums. The version is pinned on purpose: later releases (seen in 1.5.0) send usage figures to Google. The MP4 writer is mp4-muxer 5.2.2 (MIT), built into the page.
