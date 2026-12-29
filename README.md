<!-- showcase:banner -->
<p align="center"><img src="gallery/studies/whale-village.webp" alt="A pale whale rises from a dark sea at sunset with a small village asleep on its back" width="100%"></p>
<!-- /showcase:banner -->

<h1 align="center">Daubwright</h1>

<p align="center"><i>Tell your AI agent what you want to see. It paints it for you in chalk and gouache, with code.</i></p>

<p align="center">
  <img src="https://img.shields.io/badge/licence-Apache--2.0-7c810c?style=flat-square" alt="Apache-2.0 licence">
  <img src="https://img.shields.io/badge/makes-PNG_%C2%B7_GIF_%C2%B7_MP4_%C2%B7_PDF_%C2%B7_HTML-d9654f?style=flat-square" alt="Makes PNG, GIF, MP4, PDF and HTML files">
  <img src="https://img.shields.io/badge/Node.js-22_or_newer-495720?style=flat-square" alt="Needs Node.js 22 or newer">
</p>

<p align="center">
  <a href="#install"><b>Install</b></a> ·
  <a href="#what-you-can-make">What you can make</a> ·
  <a href="#try-it-in-three-steps">Try it</a> ·
  <a href="gallery/README.md">Gallery</a> ·
  <a href="docs/tutorials/README.md">Tutorials</a>
</p>

<p align="center">
  Built with <a href="https://capy.ai">Capy</a> by Sneha Tiwari (<a href="https://github.com/sn3hhaa">@sn3hhaa</a>).<br>
  <sub>Disclosure: I'm a Capy Ambassador and get Capy Max free.</sub>
</p>

<!-- showcase:links -->
<!-- /showcase:links -->

## Install

Run this in your project's folder:

```sh
npx skills add sn3hhaa/daubwright
```

It asks which agent you use. If nobody is there to answer, for example when an agent runs it for you, use this for Claude Code:

```sh
npx skills add sn3hhaa/daubwright -a claude-code --copy -y
```

You need [Node.js](https://nodejs.org) 22 or newer, and Chrome, Chromium or Edge. Saving MP4 videos also needs [FFmpeg](https://ffmpeg.org). The painting engine comes with the Skill.

<details>
<summary>Install by hand</summary>
<br>

Copy the folder `skills/daubwright` into your agent's skills folder, for example `.claude/skills/` or `.agents/skills/`. It needs nothing outside itself.

</details>

<!-- showcase:pieces -->
## Made with Daubwright

<table>
<tr>
<td width="50%" valign="top"><img src="gallery/studies/tailor-of-fog.webp" alt="An old tailor bends to sew a red hem along a bank of fog that hangs like cloth" width="100%"><br><b>The fog tailor</b> · Still<br><sub>Painted with engine 0.2.0 · <a href="skills/daubwright/examples/still-tailor-of-fog">source</a></sub></td>
<td width="50%" valign="top"><img src="gallery/studies/hung-sea.gif" alt="A sheet of sea hangs on a washing line, with a small boat still sailing across it" width="100%"><br><b>The sea, hung out to dry</b> · Loop<br><sub>Painted with engine 0.2.0 · <a href="skills/daubwright/examples/loop-hung-sea">source</a></sub></td>
</tr>
<tr>
<td width="50%" valign="top"><img src="gallery/studies/soup-ferry.webp" alt="A small ferry crosses an enormous bowl of tomato soup" width="100%"><br><b>The late ferry</b> · Still<br><sub>Painted with engine 0.2.0 · <a href="skills/daubwright/examples/still-soup-ferry">source</a></sub></td>
<td width="50%" valign="top"><img src="gallery/studies/sleeping-cat.webp" alt="A child walks along the dark back of a giant sleeping cat" width="100%"><br><b>Do not wake the dark</b> · Game<br><sub>Painted with engine 0.2.0 · <a href="skills/daubwright/examples/world-sleeping-cat">source</a></sub></td>
</tr>
</table>
<!-- /showcase:pieces -->

## What you can make

| | Ask for something like |
|---|---|
| 🖼️ **Pictures** | "Paint my grandmother mending a net, late in the afternoon." |
| 💬 **Comics** | "Make a one-page comic about a snail who is late for school." |
| 🔁 **Loops** | "Make a four-second GIF of a tram in the rain." |
| 🎬 **Films** | "Make a short film of a paper boat crossing a city at night." |
| 🎮 **Games** | "Make a small game where a fox collects falling stars." |
| 🏝️ **3D places** | "Make a misty island I can walk around." |
| 📖 **Flipbooks from a video** | "Turn this video of my dog into a flipbook I can print." |
| 📸 **Photobooth strips** | "Make a photobooth strip from these photos, set under the sea." |

Any subject, any colours, any size. The hand-made look comes by itself, and you can ask for a different one. You can also start from a photo, a sketch or a screenshot.

## Try it in three steps

1. **Install** the Skill with the command above.
2. **Ask** your agent in plain words. One surprising idea helps: "a ferry crossing a bowl of soup" is more fun than "a ferry".
3. **Change it.** Say "make it night" or "rougher, with fewer outlines". The agent repaints it.

No agent at hand? Two tools open with a double click: `flipbook.html` in `skills/daubwright/assets/flipbook/` for your videos, and `photobooth.html` in `skills/daubwright/assets/photobooth/` for your photos. Everything stays on your computer.

## How it works

1. The agent reads the Skill and plans the big shapes.
2. It writes a small program. Every wash of paint, rub of chalk and loose line is a line of code.
3. A browser paints it. The agent looks at the picture, fixes the biggest faults and looks again.
4. You get the finished files and the program, so you can change one leaf and keep the rest.

No image generator is involved. To paint with the scripts yourself, follow the [quick start](docs/quick-start.md). For the details, read the [architecture](docs/architecture.md).

## Limits

- Hands and small faces are simple. In 3D, the ground near your feet looks smooth.
- An agent can still draw too much, too neatly. Asking for "rougher, fewer outlines" helps.
- There is no sound, and you can't bring in 3D models.
- It isn't made for photoreal, pixel-art or flat vector pictures.
- So far it has been tested on Linux with Chrome and Claude agents. See the [test report](docs/project/TEST_REPORT.md).

## Built with Capy

Daubwright was built with [Capy](https://capy.ai) by Sneha Tiwari ([@sn3hhaa](https://github.com/sn3hhaa)). One Captain, an agent that runs other agents, directed parallel threads for the engine, the Skill, the tests and the art.

Disclosure: I'm a Capy Ambassador and get Capy Max free.

Daubwright is an independent project, not an official Capy product.

## Licence

What you make with Daubwright is yours.

The code and the Skill are under [Apache-2.0](LICENSE). The pictures in `gallery/`, `docs/media/` and `docs/tutorials/images/` are under [CC BY 4.0](gallery/LICENSE). Work included from other projects is listed in [NOTICE](NOTICE) and the [licensing notes](docs/licensing.md).

[Contributing](CONTRIBUTING.md) · [Roadmap](ROADMAP.md) · [Changelog](CHANGELOG.md) · [Status](docs/project/PROJECT_STATUS.md) · [Decisions](docs/project/DECISIONS.md) · [Sources](docs/sources.md) · [Code of conduct](CODE_OF_CONDUCT.md)
