<!-- showcase:banner -->
<!-- /showcase:banner -->

<h1 align="center">Daubwright</h1>

<p align="center"><i>Paint with code: uneven gouache, rubbed chalk and loose coloured lines, from a plain request to your AI agent.</i></p>

<p align="center">
  <img src="https://img.shields.io/badge/version-0.2.0-0d4b8c?style=flat-square" alt="Version 0.2.0">
  <img src="https://img.shields.io/badge/licence-Apache--2.0-7c810c?style=flat-square" alt="Apache-2.0 licence">
  <img src="https://img.shields.io/badge/Node.js-22_or_newer-495720?style=flat-square" alt="Node.js 22 or newer">
  <img src="https://img.shields.io/badge/exports-PNG_%C2%B7_GIF_%C2%B7_MP4_%C2%B7_PDF_%C2%B7_HTML-d9654f?style=flat-square" alt="Exports PNG, GIF, MP4, PDF and HTML">
</p>

<!-- showcase:links -->
<!-- /showcase:links -->

<p align="center">
  <a href="#install">Install</a> ·
  <a href="#first-use">First use</a> ·
  <a href="docs/tutorials/README.md">Tutorials</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#limits">Limits</a> ·
  <a href="ROADMAP.md">Roadmap</a>
</p>

![A pale whale rises from a dark sea at sunset with a small village asleep on its back](gallery/studies/whale-village.webp)

![An old tailor bends to sew a red hem along a bank of fog that hangs like cloth](gallery/studies/tailor-of-fog.webp)

Daubwright is an Agent Skill. You say what you want, or give a photo, a sketch or a screenshot, and your agent paints it with real code: pictures, comics, looping GIFs, short films, browser scenes, small games and 3D places to walk through. Any subject, any colours, any size. The hand-made look comes by itself, and you can ask for a different style.

The painting engine is inside the Skill, so there is nothing else to install. More pictures are in the [gallery](gallery/README.md).

<!-- showcase:pieces -->
<!-- /showcase:pieces -->

## Install

You need Node.js 22 or newer, and Chrome, Chromium or Edge. GIF works out of the box. MP4 also needs [FFmpeg](https://ffmpeg.org), which you install yourself.

With the [`skills` CLI](https://github.com/vercel-labs/skills), from your project's folder:

```sh
npx skills add sn3hhaa/daubwright
```

It asks which agents to install for. Add `-g` to install for your user instead of one project.

By hand: clone this repository and copy the folder `skills/daubwright` into your agent's skills folder, for example `.claude/skills/` or `.agents/skills/`. The folder needs nothing outside itself.

## First use

Ask your agent in plain words:

- "Paint my grandmother mending a net, late afternoon."
- "A four-second loop of a tram in the rain, as a GIF."
- "Here is my sketch of a dragon. Make it a poster, dark blue and silver only."
- "A one-page comic about a snail who is late for school."
- "A small game where a fox collects falling stars."
- "Turn this video of my dog into a flipbook I can print."

Or use the scripts yourself:

```sh
git clone https://github.com/sn3hhaa/daubwright
cd daubwright
node skills/daubwright/scripts/new-study.mjs ../my-piece --kind still
node skills/daubwright/scripts/capture.mjs ../my-piece --out ../my-piece/out/first.png
```

Open `../my-piece/out/first.png`, then edit `../my-piece/main.js` and capture again. The [quick start](docs/quick-start.md) continues from here.

## Turn your own video into a flipbook

Open `skills/daubwright/assets/flipbook/flipbook.html` with a double click, drop in a video, and get it back painted, page by page. Flip it by dragging, or save an MP4, a GIF, or a PDF to print, cut and staple. Your video stays on your computer: no upload, account or tracking. An agent can do the same with `scripts/flipbook.mjs`.

## Step into a painted photobooth

Open `skills/daubwright/assets/photobooth/photobooth.html`, drop in one to four photos or a short video, and pick a painted world. You get a strip of four pictures to save, print or share as a short film. Ask your agent for a world of your own and it paints one from your words. Your photos stay on your computer.

## How it works

1. The agent reads the Skill, writes down your request and plans the big shapes.
2. It writes a small program. Every mark is a call with a shape, colours and a seed: large areas of paint, rubbed chalk, one loose outline, a few thick touches.
3. A browser paints it. The agent looks at the picture, names the largest faults, fixes them and looks again.
4. You get the files and the program, so you can change one leaf without losing the rest.

Because each mark is code, the same picture comes out every time on the same machine, and can be moved, enlarged or played with. [Architecture](docs/architecture.md) has the details.

| part | where |
|---|---|
| guidance: ideas, look, colour, people, places, stories, motion, games, 3D | `skills/daubwright/SKILL.md`, `references/` |
| the engine, the house look and starters | `skills/daubwright/assets/` ([every painting call](skills/daubwright/references/painting.md)) |
| tools: start, capture, look, film, bundle, serve | `skills/daubwright/scripts/` |
| three stills, a loop and a small game to start from | `skills/daubwright/examples/` |
| the engine's source and tests | `engine/` |

## Limits

- Ground near your feet in 3D looks smooth. Hands and small faces are simple.
- An agent can still draw too much and too neatly. "Rougher, fewer outlines" helps.
- Not here: sound, imported 3D models.
- Tested on Linux with Chrome only. See the [test report](docs/project/TEST_REPORT.md).
- It is not for photoreal, pixel-art or flat vector work.

## Project

[Status](docs/project/PROJECT_STATUS.md) · [Tasks](docs/project/TASK_LEDGER.md) · [Decisions](docs/project/DECISIONS.md) · [Test report](docs/project/TEST_REPORT.md) · [Changelog](CHANGELOG.md) · [Contributing](CONTRIBUTING.md) · [Code of conduct](CODE_OF_CONDUCT.md)

## What you make is yours

The project claims no rights in pictures, animations or games you make with it.

## Licence

Code and Skill: [Apache-2.0](LICENSE). Pictures in `gallery/`, `docs/media/` and `docs/tutorials/images/`: [CC BY 4.0](gallery/LICENSE). GIF writing uses [gifenc](https://github.com/mattdesl/gifenc) (MIT), included with its licence. See [NOTICE](NOTICE) and the [licensing notes](docs/licensing.md).

## Credits

The method of a skill that bundles its own renderer, templates and checking scripts, and sends the agent back to look at its own frames, is influenced by [Pixelcore](https://github.com/xikhar/pixelcore) (MIT). Daubwright's text and code were written independently; none of Pixelcore's is included. Other sources are in [docs/sources.md](docs/sources.md).
