# Environments, buildings, vehicles, objects

## Landscapes

1. Horizon height first: low for sky and space, high for ground and path. Not in the middle.
2. Air: three to six overlapping lobes in different sizes, one or two colours each, some `soft`, one or two hard. A brushed diagonal band (`dry: 0.4`) gives wind.
3. Land in three planes. Each has its own colour pair, its own angle of brush, and its own edge: smooth hill, broken trees, sharp rock. A dark plane against a light one marks each step.
4. Weather and hour change the palette, not only the sky.
5. Give the ground a route for the eye, and let near marks grow larger.
6. Something small that lives there: smoke, a gate, birds, a person. It sets the scale.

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
