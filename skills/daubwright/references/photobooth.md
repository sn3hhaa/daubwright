# Painted photobooth

One to four photos of people or a pet, or a video up to a minute, become a strip of four painted pictures in one painted world: PNG, a PDF with three 2 × 6 inch strips, and an 8 second MP4 in which the paint moves.

**By hand**: `assets/photobooth/photobooth.html` opens with a double click. It has four worlds: Tea with the Moon, The Deep End, Small Today, The Number 9 to Nowhere. It cannot paint a world from words.

**By script**, with those or with a world you write for the person:

```sh
node "$S/scripts/photobooth.mjs" me.jpg --world bus --out strip.png --out strip.pdf --out strip.mp4
node "$S/scripts/photobooth.mjs" a.jpg b.jpg c.jpg --world library.js --title "Overdue" --out strip.png
```

## A world from the person's words

Write a file and paint it. Picture an odd, specific place with a small story in four steps; let something come closer, grow or arrive.

```js
export default ({ curve, ellipse, rect }) => ({
  title: "Overdue", says: "A library where the books fly", paper: "#fff3df", ink: "#5a1630",
  light: "#ffe0b0", much: 0.15,                       // light on the figure, 0 to 0.4
  behind({ layer, w, h, u, i, phase, seed }) {         // i: picture 0 to 3. phase: 0, 1, 2, for small movement
    layer.wash(rect(-20, -20, w + 40, h + 40), { color: ["#7a4a3a", "#a86a4a"], variation: 1, blooms: 2, seed });
    for (const y of [0.3, 0.62]) layer.wash(rect(-20, h * y, w + 40, 22), { color: "#4a2436" });
    const covers = ["#e8604c", "#f2b632", "#2f8f8b", "#e58fb0", "#5b6fd0"];
    for (let k = 0; k < 14; k++) { const x = w * (0.02 + (k % 7) * 0.145), y = h * (k < 7 ? 0.3 : 0.62), tall = h * (0.15 + 0.03 * ((k * 5) % 3));
      if (k % 4 < 4 - i) layer.wash(rect(x, y - tall, w * 0.05, tall), { color: covers[k % 5], seed: "book" + k }); }
    for (let k = 0; k < i * 2 + 1; k++) {               // each picture, more books take off
      const x = w * [0.14, 0.86, 0.3, 0.7, 0.08, 0.92, 0.5][k], y = h * [0.24, 0.3, 0.12, 0.14, 0.55, 0.6, 0.09][k], s = w * 0.07, flap = s * (0.3 + 0.25 * phase);
      for (const d of [-1, 1]) {
        layer.wash(curve([[x, y + 8], [x + d * s, y - flap + 10], [x + d * s, y + s * 0.6 - flap], [x, y + s * 0.6]], { closed: true, tension: 0.2 }), { color: covers[k % 5], seed: "flying" + k })
          .wash(curve([[x, y], [x + d * s * 0.9, y - flap], [x + d * s * 0.9, y + s * 0.45 - flap], [x, y + s * 0.45]], { closed: true, tension: 0.2 }), { color: "#fff3df", seed: "page" + k });
      }
      layer.contour(curve([[x, y], [x, y + s * 0.5]]), { color: "#5a1630", width: 5 });
    }
  },
  before({ layer, w, h }) { layer.wash(rect(-20, h * 0.88, w + 40, h * 0.2), { color: "#3f2a4a" }); },
  // spots: four of { x, size, top, tilt, flip } to place the figure yourself
});
```

`layer` takes every mark in [engine-api.md](engine-api.md). Keep the middle fairly calm, cover the bottom edge in `before`, and leave faces uncovered.

## Look before you hand it over

- Everyone in the photo must be there and recognisable. The booth finds people and their faces by itself: tilted, lying down, half covered, small or from the side. Look at each picture beside its photo.
- When it misses someone, the script prints a line starting `look:` and the page shows the same words. Mark the face and paint again: `--face 2:0.4,0.3,0.2` is a face in photo 2, its middle 40% across and 30% down, a fifth of the photo tall. On the page, press on the middle of the face and drag to its edge.
- Very dark photos, silhouettes and backs of heads have no face to paint. Ask for another photo. In a photo where people are small, their faces are small in the strip too.
- With a video, look at its frames yourself and pass four times with a clear face, `--at 1.2,3,4.8,7`. The booth's own choice is sharp and uncut but does not know a face from a back. The page shows the moments to tap.
- The booth keeps the pose in the photo. With one photo the four pictures change the view, the tilt and what happens around the figure. Do not promise new poses. For four poses, ask for four photos or a short video.
- Photos stay on the computer. Ask before you publish a picture of someone else.
- It took 100 to 110 seconds on a 4-core cloud computer without a graphics card.
