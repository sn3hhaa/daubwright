# Characters

People, portraits, groups, animals and creatures. In the house look they are **simple**: a few plain shapes in one opaque value, one loose line, almost nothing inside. Put the care into the silhouette and the pose; stop before it turns into a cartoon. Go further into faces only for a portrait, a close-up, or when the story turns on a look.

`head()`, `figure()`, `quadruped()` and `bird()` give positions, not a finished drawing: `union` their shapes, change the silhouette with hair, clothes and gesture, and pass the result to `h.subject`.

```js
const f = figure({ x: 500, y: 760, height: 380, heads: 5.5, lean: 8, armR: [80, 120], legL: [-20, -34], legR: [16, 4] });
const coat = blob([f.joints.shL, f.joints.shR, [560, 640], [430, 640]]);            // clothes are wider than the body
h.subject(s, [union([f.legL, f.footL]), union([f.legR, f.footR])], { color: "#6b5a78", seed: "legs" });
h.subject(s, union([coat, f.armL, f.armR]), { color: ["#e0a24c", "#c98436"], seed: "coat", shade: blob([[430, 560], [480, 560], [480, 650], [425, 650]]) });
h.subject(s, union([f.neck, f.head.skull]), { color: skins[3].base, plain: true, seed: "face" });
s.dabs([f.head.eyes.left, f.head.eyes.right], { color: ownLine(skins[3].base), size: 7, seed: "eyes" });
h.rub(s, ellipse(...f.head.cheeks.right, 9, 7), skins[3].flush, { seed: "cheek", width: 5, press: 0.8 });
```

## Order for any character

1. **Gesture**: one curve from head to weight-bearing foot. Lean, twist, reach. Stiff vertical figures are the commonest fault.
2. **Silhouette**: draw it as shapes, fill with one colour, capture, look. Someone else should be able to name it.
3. **Overlaps**, back to front: far arm and leg, body, clothes, head, hair, near arm.
4. **Shade** on one side only: far limbs, under the chin.
5. **Contour** of the union, then a few inner lines.
6. **Face** last, in few marks.

## Faces

`head({ x, y, size, turn, tilt })` returns the skull outline and landmarks for eyes, brows, nose, mouth, cheeks, ears, hairline and nape. Up to a turn of 0.8.

**Profile**, facing right, in head heights from the centre of the head; multiply by the size and flip x to face left. Draw it as one `blob`, then neck, hair and ear as shapes of their own:

```js
const P = (u, v) => [x + u * size, y + v * size];
const skull = blob([P(-0.4, -0.08), P(-0.3, -0.4), P(0.02, -0.5), P(0.29, -0.36), P(0.33, -0.12), P(0.31, -0.04), P(0.43, 0.13), P(0.34, 0.17), P(0.35, 0.27), P(0.3, 0.42), P(0.18, 0.49), P(-0.02, 0.33), P(-0.3, 0.24)]);
// eye P(0.2, -0.02), ear P(-0.06, 0.04), mouth from P(0.35, 0.25) back to P(0.22, 0.26), cheek P(0.14, 0.16)
```

- Eyes sit halfway down the head. The gap between them is one eye. The far eye is narrower.
- Small faces (under 60 px): two dabs with `tooth: 0`, the nose as one short hook, `s.stroke(curve([bridge, tip, base]))` at width 3, never part of the outline, a short mouth, one cheek. No more. On deep skin draw them in a lighter or hotter line than the outline, or they vanish.
- Medium: upper lid as a thick curved stroke, iris as a dab touching it, brow as a stroke with its own angle, nose as the shadow side or a small hook, mouth as the line between the lips and a touch of colour below.
- Portraits: paint the shaded side of the face as a wash shape with one hard edge along nose and cheekbone. Lids have thickness; leave a light dab in the eye. Shape the lips as washes and do not outline them all round. Add the neck's shadow under the jaw. Ears line up between brow and nose base.
- Expression lives in brows, lids and mouth corners. Tilt the head against the shoulders.
- Likeness comes from proportion, hairline and habit of posture, not from detail. Work from what the person gave you.
- Hair is one silhouette with volume beyond the skull by 8 to 20 %, then locks at its edge, then a few strokes. Draw the part behind the neck before the head, the fringe after it. Coils and tight curls: a scalloped edge and small looping strokes. Braids: a chain of overlapping `blob` links. Straight hair: long strokes with `angle` along the fall. Scarves, hijabs, turbans and hats wrap round the skull: folds follow the head.

- To aim the eyes at a point on a tilted head, turn the direction back by the head's tilt before moving the iris. Kind eyes are round below, the inner corner slightly raised, the iris low; a flat upper lid makes a smirk.
- For faces use `h.subject` with `free: 0.4, plain: true`, so that no dark patch reads as stubble, or `contour` with `wobble: 1, slip: 1, breaks: 0.02`.
- Gaze: move the iris, not the head; both irises shift the same way and touch the lids. Two people talking look at each other's eyes.
- Mouths: open and laughing is a dark shape first, upper teeth as one band, tongue low; cheeks rise and lids close from below. A full mouth is a bulge on one cheek with the lips shut or nearly; laughing with it full, keep the bulge and show food behind the upper teeth, coloured so that it cannot be taken for teeth.
- Age: in children, features sit lower and the forehead is large. In old age, lids hang over the outer eye, lines run from nose to mouth corner and at the outer eye, ears and nose are longer, the neck shows cords. Three or four lines are enough; more look like scars.
- Beards and moustaches are shapes like hair, with the mouth placed under them.
- Wrapped cloth has bulk: a turban may add half to a full head height and be wider than the ears. Paint one solid base shape first, then bands `within` it that overlap in one direction, running past its edge so that no band end shows; then one contour of the base.
- Shade faces with washes at any size: soft, plus one hard-edged plane on a portrait. Hatching reads as stubble when small and as scars when large.

## Mouths and expressions

An expression is brows, lids and mouth agreeing. Change one alone and it reads as doubt or irony.

| feeling | brows | eyes | mouth |
|---|---|---|---|
| joy | up, relaxed | lower lid pushes up, crescent | corners back and up, cheeks round |
| sadness | inner ends up | upper lid slopes outward, look down | corners down, lower lip out |
| anger | inner ends down and together | narrowed from above | pressed flat, or square with lower teeth |
| fear | up and drawn together | wide, white above the iris | open, stretched sideways |
| surprise | high, curved | round, iris free of both lids | small oval, jaw dropped |
| disgust | down | half shut | upper lip raised on one side, nose lines |
| tenderness | level, soft | half closed, looking at someone | closed, one corner slightly deeper |
| effort | down | shut tight | teeth together, or tongue tip out |

**Opening the jaw.** The skull's top and the upper teeth do not move. The jaw swings down and slightly back from a hinge in front of the ear, so the face grows longer, the chin travels furthest, the cheeks flatten and hollow, and the lower lip follows the chin.

1. `head()` draws a closed mouth. For an open one lower the chin by `drop`: 0.04 of the head for speech, 0.1 for laughing, 0.18 for a shout. Add a jaw shape and `union` it with `skull`:
   ```js
   const h = head({ x, y, size, turn }), drop = 0.1, o = h.at(0, 0);
   const from = ([cx, cy]) => (u, v) => { const p = h.at(u, v); return [cx + p[0] - o[0], cy + p[1] - o[1]]; };      // head units, measured from a landmark
   const m = from(h.mouth.centre), c = from(h.chin);
   const jaw = blob([c(-0.2, -0.3), c(0.2, -0.3), c(0.2, -0.16 + drop / 2), c(0.13, -0.03 + drop), c(0, drop), c(-0.13, -0.03 + drop), c(-0.2, -0.16 + drop / 2)]);
   const face = union([h.skull, jaw]);
   const open = blob([m(-0.13, -0.03), m(0, -0.01), m(0.13, -0.03), m(0.09, drop * 0.8), m(0, drop), m(-0.09, drop * 0.8)]);
   ```
2. Inside, in this order, all `within: open`: the dark (a coloured dark, not black), the tongue as a low mound, the upper teeth as one band touching the upper lip. Lower teeth only in a shout or a snarl. Never draw lines between teeth.
3. Line the upper lip firmly and the lower one lightly, and let the line stop at the corners. Add a short shadow under the lower lip.

Check on a real render that chin, neck and collar moved with it.

**Talking.** Five shapes are enough: closed (m, b, p), a little open (most sounds), wide (ah), round and small (oh, oo), teeth on lip (f, v). Hold each for two or more drawings, open on the vowels, and close before a pause. The head and brows move more than the mouth does.

**Animals.** The corner of the mouth sits below or behind the eye, and the lower jaw is thinner than the upper. Ears and neck carry most of the feeling.

## Bodies

`figure({ x, y, height, heads, lean, turn, armL, armR, legL, legR })` returns joints and limb shapes. Angles are measured from straight down, positive towards frame right; the second number is the forearm's or shin's own angle, not the bend. `heads`: 7 to 7.5 realistic adult, 6 to 6.5 storybook adult, 5 child, 4 toddler or cute. `seat` sets the hip height for sitting.

- Weight: hips tilt up over the standing leg, shoulders tilt the other way.
- Clothes are shapes of their own, wider than the body: `blob` a coat or skirt using the joints as guides. Hems curve round the body. A sleeve is a `limb` wider than the arm from shoulder to cuff; draw only the forearm that comes out of it, and give the cuff a small ellipse.
- **Hands: `h.arm`.** It joins sleeve, forearm and a mitten hand, with one or two finger lines at most. See "Hands" below.
- Seated towards us: the thighs shorten to one third or less, so draw each knee as a large round front with the shin hanging from it, and show the edge of the seat. Kneeling, crawling and crouching are not in `figure()`: place hip, knee, ankle and shoulder, elbow, wrist yourself and use `limb`.
- Feet point where the weight goes and sit on the ground at different heights if the ground recedes. Add a contact shadow.
- Bodies differ in age, size, build, ability. A wheelchair, cane or prosthesis is drawn with the same care as a face. Plan it first, since it sets the pose; paint it in overlap order (far wheel, person, near wheel). A wheelchair's big wheel reaches from the ground to about the seat or a little above, the hub sits under the shoulder, front casters are small, feet rest on plates.

## Hands

Viewers look at faces first and hands second, so a badly drawn hand spoils a good picture and a plain one never does. Use the ready hand; do not build one from separate fingers.

```js
const joints = [[620, 420], [560, 560], [440, 580]];                      // shoulder, elbow, wrist; or [f.joints.shR, f.joints.elR, f.joints.wrR]
const { grip } = mitten(joints[1], joints[2], { size: 70, pose: "hold" });  // import { hand, mitten, ownLine } from "./engine/hand.js"
h.thing(s, limb([[grip[0] - 70, grip[1] + 50], [grip[0] + 30, grip[1] - 20]], [8, 16]), "#a8402f", { seed: "tool" });   // the held thing first
h.arm(s, joints, { color: skins[2].base, sleeve: ["#d8c9a4", "#efe4c8"], size: 70, pose: "hold", seed: "right arm" });
```

- `pose`: `rest` (on a table, a lap, a shoulder), `hold` (closed round a handle, a string, another hand), `point`, `wave`. `flip: true` puts the thumb on the other side: up when the hand is on a table, towards the body when it hangs. `turn` bends the wrist, up to about 0.5.
- `size` is the hand's length: three quarters of the face, chin to brow. Too small looks weaker than too large.
- **First ask whether the hand is needed.** If the picture is not about it, hide it: behind the thing it holds, in a pocket, under a sleeve, behind the body, outside the frame. One hand that acts and one that is hidden is better than two on show.
- **A sleeve or bare shoulder that must run into the body:** `union` the shirt with a `limb` for the sleeve as one subject, and paint only the forearm and hand with `h.subject(s, mitten(elbow, wrist, { size, pose }).shape, { plain: true, ... })` before it. Give a sleeve lying over the body a step of lightness from it, or it vanishes.
- Small figures (face under 40 px): let the arm `limb` end round and add nothing.
- Holding something large, such as a box or a baby: paint the thing over the palm and show only the mitten's end round its edge, `without` the thing's shape.
- Look at each hand with `--crop`. If it does not read, simplify it or hide it; never add fingers.

## The same person at different ages

Write two lists before drawing.

- **Never changes:** the shape of the ears, the spacing and tilt of the eyes, the nose's base shape, the chin, any mark or gap in the teeth, the side the hair parts or the cowlick falls, left or right hand, and one habit of posture. Give them two marked features, not one.
- **Changes with age:** head count (toddler 4, child 5 to 6, teenager 7, adult 7 to 7.5, old age about 6.5 with the head carried forward), how low the features sit in the skull, jaw and brow, hair amount and colour, skin folds, weight, clothes.

Draw one function with `age` as an input, so that the fixed features come from the same numbers. Keep one thing through the years: a colour, a badge, the way a scarf is tied. Render all ages in one row, same eye level, same turn of the head; then cover the hair and clothes. If they are no longer one person, strengthen the fixed features rather than adding wrinkles. A likeness of a real person works from the photos they gave you, and only for what they asked.

## Groups

0. In a `camera` scene, find each person's scale from the scene: feet at `at(x, 0, z)`, the height of one unit from there to `at(x, 1, z)`. Paint all ground marks, shadows, puddles and reflections first, then people from far to near.
1. Draw the group as one silhouette with an uneven top line. Overlap people; leave one gap.
2. Give each person one distinct shape (tall coat, round shawl, child on a hip) and one distinct action. They look at each other or at one thing, not at the viewer in a row.
3. Head sizes shrink with distance; eye levels stay on the horizon if everyone stands on the same ground and the viewer stands too.
4. Full contour on the people who carry the story, up to three. The rest get partial lines and closer values.
5. Repeat one colour across the group to tie it together.
6. **A crowd** is one mass, not many people: a ragged `h.ground` in the clothes' colours, then 8 to 15 people on its near edge as `h.thing`, a coat shape and a head each, no faces, no lines. Write at least four different shapes (stooped, carrying, tall, with a child) and mix them; one pose repeated reads as a stamp. Give two or three of them a reaction to the hero.

## Animals

`quadruped()` and `bird()` in [painting.md](painting.md) give a side view that stands correctly. Used bare, every animal looks like the same toy: change the head, neck, ears, tail and coat until its silhouette alone names it. For a view from the front, above or three quarters, place shoulder, elbow, wrist, paw and hip, knee, hock, paw as points, then `limb` through them.

- Start with the ribcage and pelvis as two masses, the spine as a curve, then head size against body. Get those three right and any animal reads.
- Four legs: the elbow is level with the chest; the hind leg goes knee forward, hock back, foot. Do not bend all legs alike. Far legs are higher on the page and darker.
- Sitting dog, fox or cat: the back slopes about 50 degrees, front legs stay straight, the thigh is an egg lying on its side with the foot flat in front of it. `quadruped()` has no such pose; keep its head and ears. Leaning on a sill or a table: hide everything below it, both forelegs hang or fold over the edge as two `limb` shapes with `open` at the shoulder, and the head comes forward past the paws.
- Follow the line's rule here too: let grass, shadow or light break an animal's outline in two or three places.
- A gallop in six poses: hind feet land, push, stretched in the air, front feet land, pass over, gathered in the air.
- Running: gathered or stretched, seldom in between. Off the ground it needs a shadow below.
- Species in three marks: a horse has a deep jaw, mane and long tail hair; a cat a short muzzle and low shoulders; a goat horns, beard and square rump; a bear a shoulder hump and no visible neck; a deer a thin neck and white rump. Fluff is a scalloped `blob`, not a line pattern.
- Dog, head in profile: a skull ball, then a muzzle as long as the skull is deep and half its height, set low with a clear step at the brow; nose at the very tip, mouth line reaching to below the eye, ear hung from the back of the skull. A short step and thin muzzle turns it into a deer. The breed is in muzzle length, ear and chest: ask, or work from their photo.
- Head: draw the muzzle as its own volume. Eye placement tells prey (side) from hunter (front).
- Bird: egg body, tail counterweight, legs under the centre of mass, wing folded as one shape. Beak, neck and legs tell the species. Wading birds need a neck of their own: a `limb` in an S from the shoulder to the head. In flight the legs fold or trail; draw the far wing first, paler.
- Use reference facts for the species: ears, tail, hooves or paws, markings.

## Riders

Cyclist: wheels 1.5 to 1.7 diameters apart, saddle about 1.4 wheel diameters high for an adult, grips level with it or a little higher, cranks between the wheels just under hub height. Hips on the saddle, one knee high and one leg almost straight, hands closed round the grips. Paint far leg, bicycle, body, near leg, then clothes over the leg.

Hanging or falling: a hanging body is one long curve from the gripping hand to the feet, shoulder pulled up to the ear; clothes and hair fall straight down. `figure()` does not do these; place the joints yourself.

Mount and rider are one silhouette with one complete outline. The seat sinks into the back; thighs follow the barrel; one hand holds something.

## Creatures and invented beings

Give it a body plan that could stand: choose a real skeleton for the trunk, a second source for the head or limbs, and one feature nobody expects. Connect wings at the shoulder with muscle, horns to a brow. Keep to three ideas. Show its scale with a familiar thing beside it, and give it an action and a mood. Repeat a texture (scales, moss, plates) only where the form turns. Design the silhouette first: if it could be a horse with stickers, start again.
