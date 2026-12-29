# Changelog

Follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/spec/v2.0.0.html). Nothing has been released yet.

## Unreleased

### Added

- The Daubwright Agent Skill, version 0.2.0, with its painting engine inside: gouache, chalk, crayon and loose lines on WebGL2, with a CPU fallback.
- `hand.js`, the house look as a few calls, used by every starter. Walls and skies are calm unless you ask for `busy`.
- Loops, films, comics and books, browser scenes and games, painted words, and real 3D places in `space.js`.
- Ready-painted horse and capybara, and characters that can be saved for another project.
- Your own video as a painted flipbook (MP4, GIF, sheets to print) or a painted film, and your own photos as a painted photobooth strip: two pages that open with a double click, and `flipbook.mjs` and `photobooth.mjs`.
- Export to PNG, JPG, WebP, GIF, PDF, MP4 (with your own FFmpeg) and single HTML files.
- Six starters and five examples.
- Quick start, five tutorials, architecture and licensing notes, contribution guide, code of conduct and project records.
- A README showcase, filled from `docs/showcase/pieces.json` by `tools/showcase.mjs`.
- A README with a wide banner, painted pictures and a flowchart, which says how Daubwright was built with Capy.
- Step-by-step "How to use it" instructions and a list of limits in the README.
- A gallery of pictures, posters and comics, each with its request and its program.
- A guide to building a creative Agent Skill with Capy, in `docs/built-with-capy.md`.
- Finger frame: a page and a script that turn a clip of someone framing a view with their fingers into a painting, hands and scenery included, with another world inside the frame. Four worlds; an option keeps the surroundings as filmed; vertical, square and landscape MP4. Tested on computer-made hands only.

### Removed

- The study kit, a small painter used before the engine was ready.

### Fixed

- On Node.js 22, removing the browser's temporary folder could fail and hide a script's real result.
