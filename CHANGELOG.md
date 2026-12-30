# Changelog

Follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/spec/v2.0.0.html). The first tagged release is 0.2.1. `npx skills add` installs what is on the `main` branch.

## [0.2.5](https://github.com/sn3hhaa/daubwright/releases/tag/v0.2.5), 2026-12-30

### Added

- `photo-clip.mjs` and `photobooth.mjs` say when a face is too small to paint well: which face, how small, what was done and what else helps. It is said with the first still, sheet or strip.
- Small faces are painted closer to the photo by themselves, from an enlarged part of it, with a soft edge into the rest. Large faces and everything else are painted as before. `--closer off` turns it off.
- `photobooth.mjs --realistic`: a strip in which every picture is painted close to its photo.
- The full guide as a PDF, linked from the README.
- How to update the Skill, in the README and the agent tutorial.

### Changed

- The guides say to improve a weak painted face with these options, and to use the real photo only when the person asks for it.

## [0.2.4](https://github.com/sn3hhaa/daubwright/releases/tag/v0.2.4), 2026-12-30

### Added

- `photo-clip.mjs` paints a photo in gouache, pastel, pencil, coloured pencil, watercolour or a mix, on light or dark paper, besides oil (`--look`, `--paper`), and makes finished pictures (`--still`). The photo becomes a Daubwright picture: plain areas, washes, loose strokes, finer strokes only on eyes, mouth and glasses. `--realistic` stays close to the photo.
- Guide to drawing on a photo that stays real. Whatever else is made from a photo is painted, unless the person asks to keep it real.
- `photo-clip.mjs --reveal`: the real photo turns into its painting, stroke by stroke, faces first. Lines traced from the photo (`--outline`), chalk dust, accent strokes and a closing glow, each only when asked for.
- `film()`: a whole film from a cast of drawings and a story that says what is where at each moment. Each drawing is painted once and kept until it changes. Joints, bending, long shadows, darkness and lamps, near and far, camera, cuts and paper grain are part of it. `keys()` gives values between moments.
- `capture.mjs --rough` shows a film flat, from the same drawings and story, in seconds. Also `--sheet-every`, `--part`, `--jobs`, and `--scale` for films.
- `soak`: colour runs through a painted subject and turns it into another, in a film or a loop.
- The turning book takes a `tape` colour.
- Eight films, three clips and a flipbook in the gallery, painted with 0.2.3 and 0.2.4.
- Windows PowerShell shortcut and Windows test results in the docs, one measured export time in the README, and automatic checks on pull requests and `main`.

### Changed

- A named style is painted in Daubwright's own hand. The agent works out the style's colours, strokes, light, materials and composition; the washes, loose strokes, paper grain and broken outlines stay. Ask for the exact style to get it without them.
- The film guide and the film starter show one running scene with camera cuts, made with `film()`.
- `--sheet` paints only the frames it shows. Films are written to MP4 frame by frame, so length no longer fills the memory.
- Guide to thick paint: how much oil to lay on fur and faces.

### Fixed

- Flipbook: the binding no longer lies over the back of a page that has turned, and is brown, not always blue.
- `beast`: outlines are a darker shade of the coat, and feet and hooves are brown. They were blue and violet.
- Lines from about 13 px wide stay one line. They used to split into thin threads.
- Broken colour no longer turns cream and yellow paint green.

## [0.2.3](https://github.com/sn3hhaa/daubwright/releases/tag/v0.2.3), 2026-12-30

### Added

- Thick paint: `oil` lays close, ridged strokes that follow a flow, with light on the ridges and a coat under them, so nothing stays bare. `currents` makes the flow from swirls, lines and waves. With `phase` the strokes move, and the loop closes without flicker. A guide to thick paint.
- `photo-clip.mjs`: one photo becomes a painted clip that gently moves, with an old-film look if wanted. `--keep` leaves the face, the person or the whole photo as it is. A guide to it.
- `capture.mjs` says how many frames are painted and about how long is left.

### Changed

- The Skill answers any request for something to look at, in any style, whether or not it mentions paint. The engine always makes the art; hand-painted gouache and chalk is only the look when no other is asked for.
- `SKILL.md` is shorter: three rules, one way of working for every request, and a table from what a thing does to the call that makes it.
- Working inside a website, a game or another project: where the study goes, where the finished files go, and how to match what is there.

### Fixed

- `capture.mjs` stops after about 12 seconds, and says what to do, when a page paints nothing with the engine or never says it is ready. It used to wait for the whole time limit.
- Photo strip: hair is painted in locks and strands of its own colour, not as one flat cap. A hijab, a scarf or a hood stays cloth.
- Photo strip: each iris is looked for in the photo, and both eyes get one size and one colour. Eyes the tool cannot place, or that look different ways, are kept close to the photo, and it says so.

## [0.2.2](https://github.com/sn3hhaa/daubwright/releases/tag/v0.2.2), 2026-12-30

### Added

- Thick, visible brushwork: `h.brush` lays separate loaded strokes, `h.model` paints a large form in layers along its shape, and `h.edge` draws one broken line round it. `h.ground` and `h.subject` now leave brush strokes by themselves; `strokes: 0` turns them off.
- `h.letters`: large words painted with a wide brush for posters, covers and titles, with every letter, digits, punctuation, currency signs and accents. A guide to large words and thick paint.
- `$` and `%` in the hand lettering.
- Films, clips and a photo strip in the gallery, and the prompt behind every piece.
- More pictures, clips and a film in the gallery, and a section for soft pictures. The first eight pictures now show the request as it was recorded.
- Moving previews in the gallery are small WebP files, and the videos are in the [gallery-videos release](https://github.com/sn3hhaa/daubwright/releases/tag/gallery-videos), so the repository stays light.
- Six films, videos of three painted worlds and a finger frame film in the gallery.

### Changed

- New worked examples: `still-umbrella-weather`, `still-noon-in-the-river`, `still-goose-on-duty`, `loop-robin-in-snow` and `world-catching-apples`. They replace the five earlier ones.
- Speech balloons are outlined in a warm dark brown unless you give a `line`; it was blue.

### Fixed

- Apostrophes and quotation marks in the hand lettering no longer shrink to dots.

## [0.2.1](https://github.com/sn3hhaa/daubwright/releases/tag/v0.2.1), 2026-12-30

### Added

- Your own video as a painted flipbook (MP4, GIF, sheets to print) or a painted film, and your own photos as a painted photobooth strip: two pages that open with a double click, and `flipbook.mjs` and `photobooth.mjs`.
- `h.light`, for light falling on a surface: yellow stays clean over blue, where a thin coat used to turn green.
- `h.arm` and `mitten`: an arm and a simple hand in one outline, resting, holding, pointing or waving.
- "Start from the light" in the colour guide, a landscape guide for a mountain, a beach, a forest and a night sky, and a section on hands.
- `capture.mjs --joins`: a sheet of frames every quarter second around each cut of a film, and a warning where nothing moves.
- Step-by-step "How to use it" instructions and a list of limits in the README.
- An index of the documents in `docs/README.md`.

### Changed

- The person's words decide: the guide now says to make what was asked, all of it and nothing extra, and to invent only when the request leaves the idea open. The brief and the idea page follow it.
- The Skill's description answers plain requests that name no style, and says what it is not for.
- Films must connect: the guide has a rule for actions and cuts and a method (rough moving version, check the joins, then paint), and the film starter shows it.
- An outline is now a darker shade of the thing's own colour unless you give a `line`, instead of one colour for the whole picture; `ownLine` gives the colour.
- Starters, examples and ready palettes no longer share violet and navy lines or grey-green walls, which agents were copying into every picture.
- The guide no longer tells agents to build hands from separate fingers.
- Pale areas take less dark mottling, so cream, sand and white no longer look stained. Faces have `plain: true`, and arms and hands use it, so skin stays even.
- A capture that runs out of time says how to give it more.
- The documents have plainer names, and working notes and old demos are gone.
- The scripts also find a Chromium installed by Playwright, in `PLAYWRIGHT_BROWSERS_PATH`, `/opt/pw-browsers` or its cache folder, as in some online sandboxes.
- `node tools/zip.mjs` builds `daubwright.zip`, the Skill as one download, and checks its size, name and description.

### Fixed

- Video: the reader could take the old picture just after a seek, and an export could draw its first frame before the picture had arrived.
- Photo strip: it now shows the person's own photos, whole and in order, with stickers, a border, words or another place only if they ask. Everyone is found and painted with their features, at any angle, and the tool says when a face is missed and how to mark it.
- Video: a flipbook video or GIF ends by holding its last picture instead of turning to an empty page. The printed book keeps its bare last page.
- Video: the flipbook writes no title or last words unless asked, outlines take each thing's own colour, and a figure no longer flickers between light and dark.

## 0.2.0, 2026-12-29

### Added

- The Daubwright Agent Skill, version 0.2.0, with its painting engine inside: gouache, chalk, crayon and loose lines on WebGL2, with a CPU fallback.
- `hand.js`, the house look as a few calls, used by every starter. Walls and skies are calm unless you ask for `busy`.
- Loops, films, comics and books, browser scenes and games, painted words, and real 3D places in `space.js`.
- Ready-painted horse and capybara, and characters that can be saved for another project.
- Export to PNG, JPG, WebP, GIF, PDF, MP4 (with your own FFmpeg) and single HTML files.
- Six starters and five examples.
- Quick start, five tutorials, architecture and licensing notes, contribution guide, code of conduct and project records.
- A README showcase, filled from `tools/showcase.json` by `tools/showcase.mjs`.
- A README with a wide banner, painted pictures and a flowchart, which says how Daubwright was built with Capy.
- A gallery of pictures, posters and comics, each with its request and its program.
- Finger frame: a page and a script that turn a clip of someone framing a view with their fingers into a painting, hands and scenery included, with another world inside the frame. Four worlds; an option keeps the surroundings as filmed; vertical, square and landscape MP4. Tested on computer-made hands only.

### Removed

- The study kit, a small painter used before the engine was ready.

### Fixed

- On Node.js 22, removing the browser's temporary folder could fail and hide a script's real result.
