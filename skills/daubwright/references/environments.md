# Environments, buildings, vehicles, objects

## Landscapes

A landscape has no hero to carry it. Light, distance and colour do that work, so decide these three before drawing anything.

**1. One event of light.** Name it in a sentence: "the sun has reached only the top third", "a gap in the cloud lights one strip of sea". That place gets the lightest, warmest or cleanest paint and the strongest edge against a dark; everything else is quieter and a step closer together. The same light then falls on every plane from the same side: a lit face, a shaded face, a cast shadow. Light that falls evenly is the commonest reason a landscape looks dull.

**2. Distance, in four to six planes.** Mix each plane toward the colour of the air, `mix(land, air, t)`: 0.75 far, 0.5, 0.25, 0 near. Start each plane from its own clean colour, and lift the chroma again after mixing, or the whole land turns grey. With distance, contrast falls, edges soften, marks shrink and detail stops. Planes overlap, differ in height and never run parallel. Let mist or a paler foot separate two of them. Something dark and near, cropped by the frame, makes all the rest far: a branch, a rock, a bank of grass. Give the eye one bent way in: a path, a stream, a shoreline, a row of footprints.

**3. One family of colour.** Two thirds of the page are neighbours; the rest is one contrast, saved for the light. Put the sky's colour into the land's shaded sides and into every water and wet surface, and a little land colour into the low sky. Then nothing looks pasted together. Choose the hour freely: morning, noon, storm, snow and moonlight are as good as evening.

Then: the horizon at a third or lower, or high; never the middle. One shape clearly the largest, taking about half the page. The sky is a picture too: `h.ground`, then two or three cloud masses of unequal size with a lit and a shaded side, or one long gradient of separate strokes. A landscape has no outlined hero, whatever the build table in SKILL.md says. The line colour appears as a few `h.loose` strokes along a ridge, a trunk or a bank, or as the very broken outline of one near thing. Something tiny gives the scale: a hut, a boat, two birds.

```js
const air = ["#f3dcc0", "#efc9a8", "#f7ead2"];
h.ground(s, sky, air, { seed: "sky", angle: 0.1 });
[[far, "#6f8fc4", 0.6], [middle, "#5f8a5a", 0.4], [close, "#6f8a35", 0.18], [bank, "#4d4a22", 0]].forEach(([shape, land, t], i) => {   // each plane has its own colour
  const c = tint(mix(land, air[1], t), { c: 1.35 });                    // mixing dulls: give the colour back
  h.ground(s, shape, [c, tint(c, { l: 0.04, h: 12 }), tint(c, { l: -0.04, h: -10 })], { seed: "plane" + i, angle: 0.1 + i * 0.2, busy: 0.1 + i * 0.18, chalk: 0.1 + i * 0.15 });
});
h.light(s, litPart, "#ffe2a0", { seed: "sun", within: middle });      // the one event of light, cut to the plane it falls on
```

| | build it from | what makes it beautiful | what spoils it |
|---|---|---|---|
| **mountain** | one great mass off centre with a broken ridge line running down from the summit; a lit side and a shaded side meet along it, each brushed down its own slope: paint the whole mountain in shade, then the lit side over it, so that no sky shows between them. Gullies are angular shadows that widen downhill and stop at different heights. Lower ranges in front and behind | light on one side only, down to a hard shadow edge; snow as patches that follow gullies, blue or lilac in shade; the foot lost in mist, so that it stands taller | a symmetrical triangle; a zigzag snow cap; three equal peaks |
| **beach, sea** | a dead level horizon, as a plain `wash` strip with `wobble: 0, rough: 0.1`, because `h.ground` tears its edge; then unequal bands that bend and pinch out: deep water, a lighter shoal, foam, wet sand, dry sand. The shoreline sweeps in from a corner | wet sand carries the sky's colour; water is darkest at the horizon and clearest near the shore, light shines through a rising wave; foam is broken lace, thick near us, thin far off | straight parallel stripes; the same wave line repeated; blue sea with no sky in it |
| **forest** | upright trunks in three depths: near ones wide, dark and cropped top and bottom, far ones thin and pale. Unequal gaps, some leaning. Leaves are a few big masses, never single leaves, with their edges broken by `h.rub` and a few `s.dabs`. Paint thin trunks as `s.wash(limb(...), { rough: 0.2, wobble: 3 })` | a pale opening deep inside, with light spilling from it on ground and trunk edges; shafts or pools of light across a dark floor; green mixed with ochre, blue and rust | a row of equal poles; one green; foliage as dots |
| **night sky** | sky at least two thirds, and lighter than the land: several blues, plums, browns or greens, paler toward the horizon. Land a low dark shape with one small warm light | depth from a soft uneven band of light or a moon's halo, `h.rub` over `h.ground`; stars in clumps with empty places between, three sizes, a few with a colour; the glow comes back in water, snow or roofs | black; evenly scattered dots; a big yellow crescent with a face |

Before finishing, look at it as a thumbnail and in grey (`look.mjs`). You should find the light in one second and count at least three distances. If not, darken what surrounds the light and push the far planes toward the air; adding detail will not help.

More shapes:

Terraces, ploughed land and streams follow contours: draw each level line with `curve`, close it down to the next one, and shrink the steps with distance. Paint in the order things hide each other: on a slope rising away from us, far steps first; on a slope falling away, lowest steps first. Edge each step with a dark bank and a light rim.

Trees: trunk as a `limb` that forks, crown as two to four clumps with sky holes; the trunk shows between clumps. Water, snow, rock and foliage: see [materials.md](materials.md).

## Buildings and streets

- Choose the view: face on (stage-like, simple), corner view, or from above.
- Set perspective with `face`: mark the four corners of a wall, floor, roof or road as they appear, then pass every point on it through the function.
  ```js
  const front = face([[200, 300], [620, 360], [620, 660], [200, 700]]);   // corners from top left, clockwise
  const door = poly([front(0.4, 0.5), front(0.55, 0.5), front(0.55, 1), front(0.4, 1)]);
  const floor = face([[300, 520], [900, 520], [1300, 840], [-60, 840]]);  // v runs from the back wall to us
  for (let i = 1; i < 9; i++) s.stroke(curve([floor(i / 9, 0), floor(i / 9, 1)]), { color: p.line });
  ```
- Values by plane: roof, lit wall, shaded wall. Three clear tones before any window.
- Windows and doors have depth: a dark reveal on one side, a sill. Vary what is behind them: curtain, lamp, dark, reflection. Draw fewer than there are.
- Slight lean and sag make a house drawn; more than about 3 degrees makes it a cartoon. Choose.
- Ground it: steps, plants, shadow, kerb, someone at the door.
- A whole street: put one vanishing point on the horizon, off centre. Each side is one long `face` running to it; treat the row of houses as a single `h.ground` in close colours, then mark a few roofs, doors and lit windows on it.
- **Busy places** (traffic, markets, stations): three masses, not fifty things. Paint road, crowd and buildings as areas, bring out a few things where the eye should go, and leave one area empty.
- Cast shadows are dry and hard-edged here: `h.rub` or a `wash` with `dry: 0.3` in a dark neighbour of the ground. A `soft` one looks like a digital drop shadow.

## Interiors

- A room is floor, back wall and one side. Place the light source first and paint the shape it throws.
- One foreground object cropped by the frame gives depth. Then the table or chair where life happens, then the wall.
- Put use into it: a cup, an open book, shoes, a pet. Things overlap and lean.
- Rugs, tiles and floorboards follow the room's perspective through `face` on the floor's four corners.
- Leave a wall calm: `h.ground` without `busy`. A working room (kitchen, workshop) tempts you to list its contents: choose the one thing in use and two that say where we are, and let the rest be colour.

## Vehicles

Machines fail when the drawing is loose in the wrong place: loosen the paint, keep the structure.

1. Measure in wheels. A small car is about 3 wheel diameters between axles and 2 to 2.5 high; a bicycle 1.5 between axles; a bus 4 to 5; a steam engine differs by type. Look up the real one if you are unsure.
2. Side view: body `poly` with `round`, cabin on top, wheels cut in by arches. Wheels are true `ellipse` shapes on the same ground line, with a dark gap between tyre and arch.
3. Three-quarter view: use `camera`, with one unit as a wheel's diameter. Put wheels, floor, roof and lamps in at their real positions, paint faces from far to near, then round the corners. A wheel is a circle of points passed through it:
   ```js
   const at = camera({ px: 600, py: 640, scale: 120, yaw: 0.6, pitch: 0.15 });   // yaw above 0 shows the +x end; roll leans it on a bend
   const wheel = (x, z, r = 0.5) => ({ closed: true, pts: Array.from({ length: 40 }, (_, i) => at(x + Math.cos(i / 20 * Math.PI) * r, 0.5 + Math.sin(i / 20 * Math.PI) * r, z)) });
   const tyre = union([wheel(1.2, 0.8), wheel(1.2, 0.5)]);          // near and far rim together give it depth
   const hub = wheel(1.2, 0.8, 0.28);
   const side = poly([at(-1.8, 0.4, 0.8), at(1.8, 0.4, 0.8), at(1.8, 1.4, 0.8), at(-1.8, 1.4, 0.8)], { round: 14 });
   ```
4. Glass is one dark or sky-coloured band with a light slash. Draw the pillars.
5. Paint vehicles in the setting with `h.thing`, no outline, no two alike: change length, height, load and lean. If the vehicle is the hero, `h.subject` with `free: 0.4` and at most four inner lines; let chalk, dust, steam and reflections be free.
6. It carries something and goes somewhere: driver, luggage, tilt on a bend, smoke streaming back, shadow under it.
7. A car of the 1920s to 40s: long bonnet, upright radiator in front of the axle, cabin set back over the rear wheels, separate wings sweeping over each wheel and joined by a running board, lamps on stalks, tall thin wheels. Four of those are enough.

Boats sit in the water: paint the hull, or a swimming body, `without` the water's shape instead of covering it afterwards, then add a broken light line where they meet and the reflection. Aircraft need cloud or ground below for height. Invented craft follow the creature rule: working structure plus one surprise.

## Objects and plants

- Find the axis and the ellipses first. Ellipses open more the further they are below eye level; the base curves more than the rim.
- Group things in threes or fives of different height; overlap; one apart.
- Cast shadows join objects to the table and to each other.
- Plants: stem gesture, then leaf rhythm, then flowers facing different ways. A leaf is one brush touch that bends.
- One hero object gets the finest drawing.
