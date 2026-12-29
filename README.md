<!-- showcase:banner -->
<p align="center">
  <img src="docs/media/banner.jpg" alt="A small girl in a yellow dress stands on a dark hill and blows a dandelion. Its seeds turn into stars and stream across the violet night sky as a glowing pink and cream Milky Way." width="100%">
</p>
<!-- /showcase:banner -->

<h1 align="center">DAUBWRIGHT — YOUR AGENT CAN PAINT</h1>

<p align="center">
  <i>An open-source Skill that gives AI agents chalk, crayon, thick paint and a loose hand. All of it is code.</i>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/image_generators-0-c9628a?style=flat-square" alt="No image generators">
  <img src="https://img.shields.io/badge/TypeScript_%2B_GLSL-WebGL2-2e2a78?style=flat-square" alt="TypeScript, GLSL and WebGL2">
  <img src="https://img.shields.io/badge/PNG_%C2%B7_GIF_%C2%B7_MP4-stills_to_films-6b4bab?style=flat-square" alt="PNG, GIF and MP4, from stills to films">
  <img src="https://img.shields.io/badge/Node.js-22%2B-2e2a78?style=flat-square" alt="Node.js 22 or newer">
  <img src="https://img.shields.io/badge/licence-Apache--2.0-c98f1e?style=flat-square" alt="Apache-2.0 licence">
</p>

<p align="center">
  <a href="#install"><b>Install</b></a> &nbsp;·&nbsp;
  <a href="#how-it-works"><b>How it works</b></a> &nbsp;·&nbsp;
  <a href="#built-with-capy"><b>How it was made</b></a> &nbsp;·&nbsp;
  <a href="docs/built-with-capy.md"><b>Build your own</b></a> &nbsp;·&nbsp;
  <a href="#credits-and-licence"><b>Credits</b></a>
</p>

<p align="center">
  <sub>Built with <a href="https://capy.ai">Capy</a> by <a href="https://github.com/sn3hhaa">@sn3hhaa</a>. Disclosure: I'm a Capy Ambassador and get Capy Max free.</sub>
</p>

<br>

## What it is

Daubwright is a Skill you add to your AI agent. Tell the agent what you imagine, in plain words, and it paints it: washes
that dry at the edges, chalk that catches on the paper, lines that wobble like a hand drew them. **There is no image
generator. Every mark is code, and anyone can ask for anything: any subject, any colours, any size.**

The agent plans the picture, writes a small program, looks at what it painted and fixes what is wrong. You get the finished
piece and the program behind it, so you can change one leaf and keep everything else.

<!-- showcase:pieces -->
<table align="center">
<tr>
<td align="center"><img src="docs/media/fireflies-walked-him-home.webp" alt="In a dark green forest at night, glowing fireflies form the shape of a large gentle bear with closed eyes, walking behind a small brown cub." width="290"><br><sub>The Fireflies Walked Him Home</sub></td>
<td align="center"><img src="docs/media/close-enough-to-touch.webp" alt="A huge butter-yellow moon rests on a dark branch in a plum-coloured night. A small child in pale pyjamas reaches out and touches it, and rings of light spread from the hand." width="290"><br><sub>Close Enough to Touch</sub></td>
<td align="center"><img src="docs/media/waterfalls-plait.webp" alt="Between coral cliffs, a waterfall is braided like hair and tied with a yellow ribbon above a turquoise pool. A small girl in a blue dress stands on a plank, plaiting it." width="290"><br><sub>The Waterfall's Plait</sub></td>
</tr>
<tr>
<td align="center"><img src="docs/media/under-the-edge-of-the-sea.webp" alt="On a sunny beach a small girl in a coral swimsuit lifts the foamy edge of the turquoise sea like a blanket. Underneath, a little pale blue whale is asleep." width="290"><br><sub>Under the Edge of the Sea</sub></td>
<td align="center"><img src="docs/media/the-mountain-was-cold.webp" alt="A big blue mountain with a snowy cap sleeps with a smile under a pink sky. A small child in a green coat and red hat tucks a long yellow striped scarf around it." width="290"><br><sub>The Mountain Was Cold</sub></td>
<td align="center"><img src="docs/media/bringing-the-clouds-down.webp" alt="Below a tall blue mountain with snow, a small shepherd in an orange poncho and straw hat walks ahead of five sheep that are fluffy white clouds. A sixth is still floating down from the sky." width="290"><br><sub>Bringing the Clouds Down</sub></td>
</tr>
</table>
<!-- /showcase:pieces -->

## Install

```bash
npx skills add sn3hhaa/daubwright                               # asks which agent you use
npx skills add sn3hhaa/daubwright -a claude-code --copy -y      # Claude Code, no questions
```

Then tell your agent what you want to see. You need [Node.js](https://nodejs.org) 22 or newer and Chrome, Chromium or Edge.
Saving MP4 files also needs [FFmpeg](https://ffmpeg.org). The painting engine comes with the Skill.

New to it? Start with the [tutorials](docs/tutorials/README.md), or paint without an agent using the
[quick start](docs/quick-start.md).

## How it works

```mermaid
flowchart LR
  ASK["Your words"]
  AG["Agent + Skill<br/>writes a program"]
  EN["Paint engine<br/>wash · chalk · line"]
  LOOK["Agent looks<br/>finds the faults"]
  OUT["🎨 Your piece<br/>PNG · GIF · MP4"]
  ASK --> AG --> EN --> LOOK --> OUT
  LOOK -->|repaint| AG
  OUT ~~~ END["&nbsp;<br/>&nbsp;<br/>&nbsp;"]
  classDef make fill:#e8e3f6,stroke:#6b4bab,color:#231f4d
  classDef look fill:#fae3ec,stroke:#c9628a,color:#231f4d
  classDef out fill:#fdf0cf,stroke:#c98f1e,color:#231f4d
  class ASK,AG,EN make
  class LOOK look
  class OUT out
  style END fill:none,stroke:none
```

| Part | How it works |
|---|---|
| Guides | [`SKILL.md`](skills/daubwright/SKILL.md) sets the order of work. The [`references`](skills/daubwright/references) cover composition, colour, characters, stories and more. |
| The hand | [`hand.js`](skills/daubwright/assets/engine/hand.js) is the house look: a few big washes, loose broken lines, calm open space. You can ask for another look. |
| Marks | [`marks.ts`](engine/src/marks.ts) turns each stroke into drawing, with wobble, line weight and brush touches. |
| Paint | [`shaders.ts`](engine/src/backend/shaders.ts) holds the paint itself as GLSL. [`cpu.ts`](engine/src/backend/cpu.ts) does the same sums without a graphics card. |
| Paper and grain | [`tiles.ts`](engine/src/tiles.ts) builds the paper tooth, edge grit and brush bristles from fixed seeds, so the same program paints the same picture again on your computer. |
| Movement | [`motion`](engine/src/motion) has the rigs, walks, cameras and cuts. It moves finished paintings, so the paint doesn't flicker. |
| 3D | [`space`](engine/src/space) builds places you can walk into, made of paint. |
| Your own video and photos | [`repaint`](engine/src/repaint) paints your video again from its shapes, frame by frame. The [flipbook](skills/daubwright/assets/flipbook) and [photobooth](skills/daubwright/assets/photobooth) pages open with a double click, and your files stay on your computer. |
| Checking and saving | [`look.mjs`](skills/daubwright/scripts/look.mjs) helps the agent judge a picture. [`capture.mjs`](skills/daubwright/scripts/capture.mjs) saves the files. |

More detail is in the [architecture notes](docs/architecture.md).

## Tech stack

| Where | Tools |
|---|---|
| Engine | TypeScript, bundled with esbuild |
| Paint | GLSL on WebGL2, with a CPU painter as fallback |
| 3D | The engine's own WebGL2 renderer |
| Rendering | Headless Chrome, Chromium or Edge, driven by Node.js |
| GIF and MP4 | gifenc (included), FFmpeg (yours) |
| Tests | Node's test runner, Playwright |
| Built with | Claude agents in [Capy](https://capy.ai) |

The installed Skill has no packages to download and paints without a network. Only finger frames need a one-time download.

## Where it falls short

- Hands and small faces are simple.
- An agent can still draw too neatly. Asking for "rougher, fewer outlines" helps.
- Finger frames are tested on computer-made hands and a few stock clips of real ones, not yet on a clip filmed for it. They need good light and a one-time 17 MB hand-tracking download ([how](skills/daubwright/references/finger-frame.md)).
- There is no sound, and it isn't made for photoreal, pixel-art or flat vector pictures.
- So far it has been tested only on Linux, with Chrome and Claude agents.

## Repository layout

```
skills/daubwright/   the Skill, all that gets installed: guides, engine, tools, examples
engine/              the engine's TypeScript source, demos and tests
gallery/             the programs that painted the pictures on this page
docs/                tutorials, the Capy guide, architecture, README media and project notes
tests/               checks for the Skill, its tools and this page
tools/               fills in the pictures on this page
```

To help, read [Contributing](CONTRIBUTING.md) and the [roadmap](ROADMAP.md).

## Built with Capy

Daubwright was built in [Capy](https://capy.ai). One Captain, an agent that runs other agents, took the direction and split the
work into parallel threads: the engine, the Skill, the tests and the art. Pictures came back, notes went in, and the threads
repainted until they were right.

**Want to make your own Skill this way?** Follow [How to build a creative Agent Skill with Capy](docs/built-with-capy.md).

## Credits and licence

- Art and creative direction: [@sn3hhaa](https://github.com/sn3hhaa) (X [@sn3hhaa](https://x.com/sn3hhaa)). Code written by agents in [Capy](https://capy.ai).
- Code and Skill: [Apache-2.0](LICENSE). Pictures: [CC BY 4.0](gallery/LICENSE). What you make with Daubwright is yours.
- Third-party work and its licences: [NOTICE](NOTICE) and the [licensing notes](docs/licensing.md).
- Daubwright is an independent project, not an official Capy product.
