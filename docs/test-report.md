# Test report

2026-12-30, Skill 0.2.1. Run from a fresh clone of the commit before this page was last edited. Afterwards only this page changed and new gallery pictures were merged in from `main`.

Machine: Ubuntu 24.04, x86-64, 2 processors, no graphics card. Chrome, FFmpeg 6.1.1.

## Automated tests

| what | result |
|---|---|
| Node.js 24.22.3, `npm test` | 113 tests: 112 passed, 0 failed, 1 skipped |
| Node.js 22.24.0, the same tests | 113 tests: 112 passed, 0 failed, 1 skipped |
| `npm run test:visual` | 71 passed, 0 failed |
| `npm run typecheck`, `npm run validate`, `skills-ref` validator | clean |
| `npm run build` | changes no committed file |

- **Skipped:** animal poses in the Node tests; they need a browser and are covered in the browser tests.
- **Fixed in 0.2.1:** the browser test that shows a real video to the exact picture used to fail now and then. There were two faults, both real: the video reader could take the old picture just after a seek, and an export could draw its first frame before the picture had arrived. After the fixes the test passed 40 times out of 40.

- **Changed limit:** the browser test that drops a film on the flipbook page now waits up to six minutes for the painting. It takes about a minute and a half here on its own, before and after 0.2.1, but passed the old two-minute limit when the machine was busy.

## 0.2.5, small faces in photos

2026-12-30. A small check of the new parts only, on a 4-core cloud computer without a graphics card. The counts above are from 0.2.1 and were not repeated in full.

- `photo-clip.mjs --still` on one private photo of two people standing full length, each face about 7% of its height: both faces were named in the warning, painted from an enlarged part, and could be recognised. Their clothes stayed loose, without the pattern. With `--closer off` the picture was the same, byte for byte, as before the change.
- A private photo with two large faces came out the same, byte for byte, as before the change, with no warning.
- `photobooth.mjs` made one strip of both photos, and one of the first photo with `--realistic`.
- Not tried: `--reveal` and moving clips with small faces, looks other than gouache, strips from a video or in a painted place with small faces, and a request to a fresh agent.

## Install

| way | result |
|---|---|
| `npx skills add sn3hhaa/daubwright`, from GitHub, in a terminal | asks which agent, installs, the same as the source file for file |
| the same command without a terminal | stops at the question and installs nothing |
| `npx skills add sn3hhaa/daubwright -a claude-code --copy -y`, from GitHub | installed, the same as the source file for file |
| the folder copied by hand | the same as the source file for file |
| one new picture painted from the last two | painted, and the same on a second run |

These were run on 2026-12-29 with version 0.2.0; the files that installing depends on have not changed since.

## Windows, two small tests

2026-12-29, one Windows laptop with Node.js 26. Installing the Skill, starting a new piece and saving a picture all worked. Nothing else was tried in that test: no GIF, MP4, game, 3D piece or automated tests.

2026-12-30, one Windows 11 PC with Node.js 26.13. The commands in tutorials 1 to 4 were run in Git Bash and worked, except `serve.mjs`, which was not run. In PowerShell, only setting `$S` and running `look.mjs --help` with it was tried.

## Documents

Every command in [Paint with code](paint-with-code.md) and tutorials 1 to 4 was copied out of the pages and run in order, except `serve.mjs`, which waits for a visitor. All succeeded. Tutorial 4 lights two lanterns with the pointer, all five with a longer script, and none after "Again". Every link inside the repository resolves; external links were not checked again. Tutorial 5 tells of a run made before the default hand was loosened.

## Plain requests to fresh agents

Each agent got a clean install and one plain sentence with no style words.

1. **First round, before 0.2.0.** Five agents. The look did not pass: a car, a cook and a comic were too tidy. The default hand was loosened and the brushes rebuilt.
2. **Second round, 0.2.0 from GitHub, by agents outside the project.** A grandfather mending a radio, a scooter at a tea stall, a hedgehog making pancakes, a comic about a lost umbrella, a game with a penguin postman. The four pictures and films that were judged passed for medium and hand; the game was not judged here. Two habits showed: most had a teal or grey-green wall with a violet or indigo line, and the grandfather had separate sausage fingers and a wrist that did not join.
3. **Third round, 0.2.1 before release, by agents inside the project** who were not told what was being tested. The grandfather, the scooter and the hedgehog again, a sister finishing a marathon, a bowl of lemons, and four plain landscapes: a mountain, a beach, a forest, a night sky. No picture had a teal wall with a violet line. Every one had its own light and place, eight of the nine in daylight, with lines in cobalt, maroon, iron red, oxblood, tea brown or rust. Hands joined their arms. The landscapes had one clear light and several distances.

What the third round found wrong, and what was done: grey-olive stains on pale paint and patches like stubble on faces (fixed in `hand.js`; the pictures were painted again and looked at), a time limit reached without saying how to raise it, and advice about outlines that contradicted itself for landscapes (both corrected). Still open: some results are tidier than the examples, foliage can look like cut paper, and foam is too solid.

After that round the outline was changed again: it is now a darker shade of the thing's own colour unless a program gives one. This was checked on a brown bear, the brown hedgehog, a pale figure and a black cat and a white figure at night. No fresh agent has worked with it yet, nor with the rule to make what was asked and nothing extra.

The film guidance and the film starter are new in 0.2.1. The starter's cut was checked with `--joins`; no fresh agent had made a film with them then.

**0.2.4, a film by a fresh agent.** One agent with a clean copy of the Skill got "Make me a 20 second film about a heron and a snail who both want to cross the same puddle". It used `film()` and wrote no player, and was done in about 15 minutes: 20 seconds at 1920 x 1080, six shots, each cut checked with `--joins`. Weak: both animals turn round too suddenly, one cut is carried by a look alone, and the heron walks stiffly. It judged the film from still frames.

## Known weak spots

- Small faces are simple. Hands are plain mittens, and a bent arm in a sleeve sometimes needs drawing by hand.
- In 3D, ground close to the camera looks smooth.
