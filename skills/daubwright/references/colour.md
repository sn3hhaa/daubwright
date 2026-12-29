# Colour

Colour belongs to the piece, not to the style. Choose it from the subject's own world and the mood of the request: a soup is not the colours of a night train. Any palette can be painted in this look. If the brief names colours, start from those.

## What makes any palette look painted

- Each big area gets three to five **neighbours** (close in hue, a step apart in lightness, one a little warmer or cooler than the rest), not one colour. `h.ground` takes that list and adds its own darker and paler version.
- Mix colours as pigment does: slightly greyed, with one or two clean notes. Full saturation over a whole field looks digital; so does pure grey.
- One light field against one middle or dark one. One warm family against one cool one.
- One saturated dark for the line, one hot accent, both scarce.

`palettes` in the engine holds seven ready sets with the keys `air`, `mass`, `subject`, `shade`, `glow`, `deep`, `line`, `loop`, `chalk`, `accent`, `paper`: `night-harbour`, `desert-noon`, `winter-shore`, `deep-water`, `lamplight-room`, `city-candy`, `ink-and-one-red`. They are for a quick start; one built for the idea is better.

## Build your own

1. Pick the **mass** family: one hue, three lightness steps about 0.12 to 0.16 apart.
2. Pick **air** at the other end of the value scale and across the wheel in temperature: warm air over cool masses, or the reverse.
3. Pick **subject** to contrast with the mass behind it in lightness first (at least 0.25), then in hue.
4. Pick **line**: a saturated dark, L 0.30 to 0.50, chroma 0.10 or more, whose hue is far from the subject's. Shade is the same hue, lighter.
5. **Accent**: the hue most absent so far. Under 2 % of the picture. A one-colour poster may give its accent to the whole hero instead; then use it nowhere else.
6. Neighbouring colours in one wash stay close: under 0.2 apart in lightness and 60 degrees in hue, or the wash turns to mud. Larger jumps belong to separate shapes.

`mix(a, b, t)` and `tint(hex, { l, c, h })` work in OKLab, so a small change looks small.

## Light

Light is a choice of colours, not an effect.

- Lit side: the subject's lighter colour. Shade: scribbled in the line's hue. Cast shadow: a soft wash of `shade` at about 0.6 opacity, touching the thing that casts it.
- Warm light gives cool shade, and the reverse. Keep one rule per picture.
- A lamp or window: a soft `glow` shape on the surface it lights, the hottest colour at the source, and chalk rays or rings that stop short. Tint nearby masses toward it. Yellow laid thinly over blue turns grey: paint light on dark opaque, in a colour already mixed, `mix(glow, mass, 0.4)`.
- Night: raise the middle values. A dark contour vanishes on dark ground, so put the glow or a lighter mass behind the subject, or draw that stretch of the edge in a light chalk line. A readable night has masses near L 0.30 to 0.45, not 0.10.
- Backlight: subject in the mass colour, a chalk line of `glow` along the lit edge.

## Skin

`skins` holds six ramps from very light to very deep, each with a base pair, a violet or blue-violet shade and a flush. Rules:

- Choose from the brief. If it does not say, vary people within a group instead of defaulting to one tone.
- Put chroma in the shade of deep skin (`#403070`, `#2f2a66`), never grey or black, and use a lighter chalk of the same warmth for the lit planes.
- Peach air swallows light skin, and the default cobalt is only about 0.16 from the deeper tone of the middle skins. Check both with `toLab`; move the air, or take a darker line such as `#0b3a74`.
- A contour must stand 0.2 or more in lightness from the skin. On deep skin use a lighter or hotter line for features inside the face (coral, ochre, periwinkle) and keep the dark line for the outer edge.
- Tint toward the scene: `tint(skin, { h: -6, l: -0.04 })` at dusk, for example.

## Colours from a picture

```sh
node "$S/scripts/look.mjs" photo.png --colors 8
```

Prints hex, share, lightness, chroma and hue. Assign them to roles by share and lightness; then push the chroma up about 20 % and pull the darkest colours up to L 0.28 or more, because photographs hold greys that paint would not. PNG only: convert others with `ffmpeg -i photo.jpg photo.png`.
