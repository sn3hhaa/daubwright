# Painted photo strip

Photos of people or a pet, or a short video, become a painted photo booth strip: PNG, a PDF to print and cut, and an MP4 in which the paint moves a little.

Follow *Make what was asked* in [SKILL.md](../SKILL.md). Here it means: the strip is the person's own photos, whole, in their order, with their real backgrounds, and everyone in them recognisable. Their words decide the rest. No stickers, title, theme, place or story unless they asked. The result is painted; say so in a line if they did not ask for paint.

```sh
B="$S/scripts/photobooth.mjs"
node $B 1.jpg 2.jpg 3.jpg 4.jpg --out strip.png                                   # "make a photo strip from these"
node $B 1.jpg 2.jpg 3.jpg 4.jpg --stickers kawaii --out strip.png --out strip.pdf  # "a photo booth strip with kawaii stickers"
```

| they say | do |
|---|---|
| nothing about decoration | no options |
| kawaii, cute, hearts, flowers, stars or space stickers | `--stickers kawaii`, `hearts`, `flowers` or `stars`. Each brings a matching card |
| any other stickers, a border, a drawing, "our cat", a theme | a design file, below |
| colours | `--colours "#d3e6f3,#9fc6e2,#e8604c"`: card, pattern, then bows and hearts |
| plain, checked, striped, dotted | `--pattern plain`, `gingham`, `stripes`, `dots` |
| words, a date, names | `--words "Goa, 2026"`, exactly as they wrote it |
| two columns, side by side | `--across 2` |
| realistic, exact, lifelike | `--realistic`: every picture painted close to its photo. The paint then holds still in an MP4 |
| "put us on the moon", another place | `--world`, below |

One to eight photos. For someone who would rather do it by hand, `assets/photobooth/photobooth.html` opens with a double click and has the same choices.

## Stickers and borders from their words

Write a file and pass it with `--design`. Paint what they named, not what you think goes with it. Everything is painted by the engine and none of it covers a face: a sticker that would is moved, and the script says so.

```js
// "with frogs and a green border"
export default ({ rect }) => {
  const frog = (p) => {                                    // places run from -1 to 1
    for (const d of [-1, 1]) p.fill(p.round(d * 0.45, -0.45, 0.28), "#8fc46a");
    p.fill(p.blob(0, -0.4, 0.8, -0.05, 0.75, 0.6, 0, 0.8, -0.75, 0.6, -0.8, -0.05), "#8fc46a");
    for (const d of [-1, 1]) p.dot(d * 0.45, -0.48, 0.12, "#33402a");
    p.line([-0.35, 0.25, 0, 0.42, 0.35, 0.25], "#4d6b35", 0.06);
  };
  return {
    colours: ["#dcebc8", "#a9cf86"], pattern: "stripes",
    stickers: [                                            // picture counts from 0; x and y are shares of that picture
      { draw: frog, picture: 0, x: 0, y: 0.1, size: 0.17, tilt: -10 }, { draw: "daisy", picture: 0, x: 1, y: 0.9, size: 0.12 },
      { draw: frog, picture: 1, x: 1, y: 0.15, size: 0.15, tilt: 8 },
    ],
    // card({ layer, w, h, pictures }) { layer.wash(rect(...), { color }) }  to paint the card yourself
  };
};
```

A pen `p` has `fill(shape, colour)`, `blob(x, y, ...)` for a soft closed shape, `shape(x, y, ...)` for corners, `round(x, y, rx, ry, turn)`, `line([x, y, ...], colour, width)`, `dot(x, y, r, colour)`, `face(x, y, size)` for two eyes, a mouth and cheeks, `accent(colour)` for a colour the person chose, and `layer` for every other mark. Ready to use by name: bunny, bear, cat, boba, strawberry, cherries, cloud, star, heart, bow, flower, daisy, leaf, tulip, moon, planet, sparkle.

Put stickers over the edges of the pictures and in empty corners, three to five to a picture, of two or three sizes, not in rows. Look at each: a stranger should name it at once.

## Another place, only if they ask to be put somewhere

`--world moon`, `deep` (under the sea), `garden` (small among flowers) or `bus` cuts the people out of their photos and paints a place round them, four pictures. For the place they named, write one:

```js
export default ({ curve, rect }) => ({
  title: "Library", says: "Among the shelves", paper: "#fff3df", ink: "#5a1630",
  light: "#ffe0b0", much: 0.15,                       // light on the people, 0 to 0.4
  behind({ layer, w, h, i, phase, seed }) {            // i: picture 0 to 3. phase: 0, 1, 2, for small movement
    layer.wash(rect(-20, -20, w + 40, h + 40), { color: ["#7a4a3a", "#a86a4a"], variation: 1, blooms: 2, seed });
    for (const y of [0.3, 0.62]) for (let k = 0; k < 9; k++) layer.wash(rect(w * (0.02 + k * 0.11), h * (y - 0.16), w * 0.05, h * 0.16), { color: ["#e8604c", "#f2b632", "#2f8f8b"][k % 3], seed: "book" + y + k });
  },
  before({ layer, w, h }) { layer.wash(rect(-20, h * 0.9, w + 40, h * 0.2), { color: "#3f2a4a" }); },
});
```

`layer` takes every mark in [engine-api.md](engine-api.md). Leave faces uncovered.

## Look before you hand it over

- Open the strip beside the photos. Everyone there? Eyes, nose and mouth, glasses and beard as they are? Did they ask for everything you see that is not in a photo?
- A line starting `look:` names a face the tool missed. Mark it and paint again: `--face 2:0.4,0.3,0.2` is a face in photo 2, its middle 40% across and 30% down, a fifth of the photo tall. On the page, press on the middle of the face and drag to its edge. A line about eyes kept close to the photo needs no fix, only a look: they are not drawn, but taken from the photo with soft edges.
- Very dark photos, silhouettes and backs of heads have no face to paint. People who are small in a photo have small faces in the strip.
- A face too small to paint well is painted closer to the photo by itself, and a `look:` line says which and how small. Tell the person. `--closer off` paints it like the rest. If it is still weak: a photo cropped closer round the people, one picture across, or `--realistic`. All of it is in this tool, so paint no picture elsewhere, and never put the real photo in its place unless they asked to keep it real.
- With a video, look at its frames yourself and pass times with a clear face: `--at 1.2,3,4.8,7`.
- Photos stay on the computer. Ask before you publish a picture of someone else.
- Four photos took 80 to 130 seconds on a 4-core cloud computer without a graphics card.
