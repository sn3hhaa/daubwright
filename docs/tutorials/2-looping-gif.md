# 2. A looping GIF

A paper boat rocks between two strips of water. The loop has no visible join.

## Start

```sh
S=skills/daubwright/scripts
node $S/new-study.mjs ../paper-boat --kind loop
```

## Paint once, then move

Replace everything in `../paper-boat/main.js` with this:

```js
import { blob, createStage, poly, union, wave } from "./engine/index.js";
import { hand } from "./engine/hand.js";

const W = 720, H = 720, SECONDS = 4, FPS = 12, line = "#2c2a5e";
const stage = await createStage({ width: W, height: H, seed: "paper-boat", paper: "#f6ead4" }), h = hand(stage);

// Four planes, back to front. Each is painted once. The water is wider than the page, so sliding it never shows an edge.
const wide = { x: -60, y: 0, w: W + 120, h: H + 40 };
const air = stage.plane("air", { depth: 0 }), far = stage.plane("far", { depth: 1, area: wide }), play = stage.plane("play", { depth: 2 }), near = stage.plane("near", { depth: 3, area: wide });
h.ground(air, blob([[-30, -30, 1], [750, -30, 1], [750, 520, 1], [-30, 520, 1]]), ["#e9c7a0", "#f1dcb9", "#d9a98c", "#cfc3b4"], { seed: "air", angle: -0.3, busy: 0.2, without: h.bare() });
const water = (plane, y, colors, seed) => h.ground(plane, blob([[-90, y, 1], [120, y - 16], [270, y + 8], [420, y - 14], [570, y + 8], [810, y - 6, 1], [810, 790, 1], [-90, 790, 1]]), colors, { seed, angle: 0.04, busy: 0.5 });
water(far, 440, ["#5f8f94", "#7fa9a6", "#4b757f"], "far");
water(near, 570, ["#2f5563", "#41707a", "#264453"], "near");

// The boat: the paint keeps one seed, and its line is drawn three times and swapped, so it breathes.
const sail = poly([[180, 20], [270, 200], [92, 200]], { round: 4 }), hull = poly([[10, 200], [350, 200], [280, 300], [80, 300]], { round: 4 });
const boat = stage.actor({
  plane: play, at: [360, 520],
  sheet: { box: { w: 360, h: 320 }, anchor: [180, 260], boil: 3, poses: { sail: (s) => h.subject(s, union([sail, hull]), { color: ["#f7efdd", "#e6d9c2"], line, shade: poly([[190, 50], [262, 196], [190, 196]]), inner: { closed: false, pts: [[96, 204], [180, 208], [268, 203]] } }) } },
  clips: { sail: { poses: ["sail"], holds: SECONDS * FPS, repeat: true } },
});
boat.play("sail");

// `phase` runs from 0 to 1. Whole turns of `wave` end where they began, so the loop closes by itself.
stage.loop({ seconds: SECONDS, fps: FPS, update({ phase }) {
  far.x = wave(phase) * 22; near.x = -wave(phase, 1, 0.1) * 32; near.y = wave(phase, 2, 0.5) * 5;
  boat.y = 520 + wave(phase, 2) * 8; boat.rotation = wave(phase, 1, 0.12) * 0.07;
} }).play();
```

How it works:

- **Planes** are sheets laid over each other. Everything is painted before the loop starts; `update` only moves things.
- **An actor** is a character with poses. `boil: 3` draws its line three times and swaps them, while its paint stays put.
- **`wave(phase, 2)`** makes two whole swings, so it ends where it began. Use whole numbers and the join closes.

## Check the motion, then export

```sh
node $S/capture.mjs ../paper-boat --sheet ../paper-boat/out/sheet.png
node $S/capture.mjs ../paper-boat --out ../paper-boat/out/boat.gif --gif-width 480
```

`sheet.png` shows eight moments side by side. The GIF has 48 frames and is about 2.7 MB. For a smaller file use `--gif-width 360`.

Next: [the same loop as an MP4](3-mp4.md).
