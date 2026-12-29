# Colour

Colour belongs to the piece, not to the style. Choose it from the subject's own world and the mood of the request: a soup is not the colours of a night train. Any palette can be painted in this look. If the brief names colours, start from those.

## Start from the light

Decide the hour, where the light comes from and the weather before any colour, and let the request decide them. A request that names none of them is not a dusk scene: most of life happens in daylight. These are examples of how far apart pictures can be, not a list to pick from:

| light | big areas |
|---|---|
| hard noon | bleached cream, straw, short warm shadows |
| early sun through a kitchen | butter yellow, pale pink, warm white |
| overcast street | putty, dove grey, wet stone |
| after rain, sun out | lemon, fresh green, clean pale blue |
| snow light | near-white, faint pink and blue |
| fire or forge | orange, brick, brown dark |
| shop lights at night | pink, tomato, deep brown |
| heat haze | apricot, sand, dusty rose |
| under leaves | yellow green, moss, spots of cream |

**The habit to break.** Left alone, one palette turns up for every request: evening, a teal or grey-green wall, a warm cream, brown or orange subject, and a plum, violet or indigo line. If two of those are in your plan and the request did not ask for them, cross the palette out as you did the first idea, and start again from the light. "It makes the lamp glow" is not a reason: a glow also reads on brown, brick, olive or deep red.

## What makes any palette look painted

- Each big area gets three to five **neighbours** (close in hue, a step apart in lightness, one a little warmer or cooler than the rest), not one colour. `h.ground` takes that list and adds its own darker and paler version.
- Mix colours as pigment does: slightly greyed, with one or two clean notes. Full saturation over a whole field looks digital; so does pure grey.
- One light field against one middle or dark one. Contrast in lightness does the work; warm against cool is one way to help it, and an all-warm or all-cool picture with one small stranger is another.
- Lines in each thing's own darker shade; one hot accent. Both scarce.

`palettes` in the engine holds seven ready sets with the keys `air`, `mass`, `subject`, `shade`, `glow`, `deep`, `line`, `loop`, `chalk`, `accent`, `paper`: `night-harbour`, `desert-noon`, `winter-shore`, `deep-water`, `lamplight-room`, `city-candy`, `ink-and-one-red`. Their `line` is for a poster drawn in one line colour; leave it out otherwise. They are for a quick start; one built for the idea is better.

## Build your own

1. Pick the **mass** family: one hue, three lightness steps about 0.12 to 0.16 apart.
2. Pick **air** at the other end of the value scale. In hue it may sit across the wheel, beside the mass, or in the same family; do not reach for the opposite every time.
3. Pick **subject** to contrast with the mass behind it in lightness first (at least 0.25), then in hue.
4. **The line is each thing's own colour, darker**: deep brown round a brown bear, warm ochre round a cream shirt, wine round a red coat. `h.subject` and `h.arm` do this when you give no `line`, so leave it out. Never draw one colour, least of all blue or violet, round everything. Give a `line` only for a reason you can say: a two-colour poster, enamel with a blue rim, a glowing edge at night. Shade is scribbled in the same colour.
5. **Accent**: the hue most absent so far. Under 2 % of the picture. A one-colour poster may give its accent to the whole hero instead; then use it nowhere else.
6. Neighbouring colours in one wash stay close: under 0.2 apart in lightness and 60 degrees in hue, or the wash turns to mud. Larger jumps belong to separate shapes.

`mix(a, b, t)` and `tint(hex, { l, c, h })` work in OKLab, so a small change looks small.

## Light

Light is a choice of colours, not an effect.

- Lit side: the subject's lighter colour. Shade: scribbled in the line's hue. Cast shadow: a soft wash of `shade` at about 0.6 opacity, touching the thing that casts it.
- Warm light often gives cooler shade, and the reverse. Cooler can mean olive or brown beside orange; it need not be blue or violet. Keep one rule per picture.
- A lamp or window: a soft `glow` shape on the surface it lights, the hottest colour at the source, and chalk rays or rings that stop short. Tint nearby masses toward it. Use `h.light(s, shape, color)` for the lit patch.
- **Yellow over blue turns green**, as it does with real paint: a thin coat mixes with what is below, and a plain `wash` of yellow also lays strokes of a greener neighbour. `h.light` avoids both, with an opaque peach coat first and yellow chalk on it. With plain marks, do the same: `wash` at full opacity with `family: 0, patches: 0`, in a peach or cream rather than a lemon, then `h.rub(..., { film: 0 })`. Paint the light before anything that stands in it.
- Night: raise the middle values. A dark contour vanishes on dark ground. `ownLine` gives a nearly black thing a lighter shade of itself; for the rest put the glow or a lighter mass behind the subject, or draw that stretch of the edge in a light chalk line. A readable night has masses near L 0.30 to 0.45, not 0.10.
- Backlight: subject in the mass colour, a chalk line of `glow` along the lit edge.

## Skin

`skins` holds six ramps from very light to very deep, each with a base pair, a shade and a flush. The ready shades lean violet; when the line is another hue, shade with the line instead. Rules:

- Choose from the brief. If it does not say, vary people within a group instead of defaulting to one tone.
- Put chroma in the shade of deep skin (maroon, deep green, blue), never grey or black, and use a lighter chalk of the same warmth for the lit planes.
- Peach air swallows light skin, and a mid-dark line can sit too near the deeper tone of the middle skins. Check both with `toLab`; move the air, or take a darker line.
- A contour must stand 0.2 or more in lightness from the skin. On deep skin use a lighter or hotter line for features inside the face (coral, ochre, periwinkle) and keep the dark line for the outer edge.
- Each `base` holds two colours; tint one at a time: `tint(skins[3].base[0], { h: -6, l: -0.04 })` at dusk, for example.

## Colours from a picture

```sh
node "$S/scripts/look.mjs" photo.png --colors 8
```

Prints hex, share, lightness, chroma and hue. Assign them to roles by share and lightness; then push the chroma up about 20 % and pull the darkest colours up to L 0.28 or more, because photographs hold greys that paint would not. PNG only: convert others with `ffmpeg -i photo.jpg photo.png`.
