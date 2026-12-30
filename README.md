<!-- showcase:banner -->
<p align="center">
  <img src="docs/media/banner.jpg" alt="A wide painting of an orca leaping over a small red boat at sunset, where a woman sits calmly under a green umbrella with her dog." width="100%">
</p>
<!-- /showcase:banner -->

<h1 align="center">DAUBWRIGHT — YOUR AGENT CAN PAINT</h1>

<p align="center">
  <i>An open-source Skill that gives AI agents chalk, crayon, thick paint and a loose hand. All of it is code.</i>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/image_generators-0-d9482b?style=flat-square" alt="No image generators">
  <img src="https://img.shields.io/badge/TypeScript_%2B_GLSL-WebGL2-14505c?style=flat-square" alt="TypeScript, GLSL and WebGL2">
  <img src="https://img.shields.io/badge/PNG_%C2%B7_GIF_%C2%B7_MP4-stills_to_films-1f7a80?style=flat-square" alt="PNG, GIF and MP4, from stills to films">
  <img src="https://img.shields.io/badge/Node.js-22%2B-14505c?style=flat-square" alt="Node.js 22 or newer">
  <img src="https://img.shields.io/badge/licence-Apache--2.0-c98f1e?style=flat-square" alt="Apache-2.0 licence">
</p>

<p align="center">
  <a href="#how-to-use-it"><b>How to use it</b></a> &nbsp;·&nbsp;
  <a href="#how-it-works"><b>How it works</b></a> &nbsp;·&nbsp;
  <a href="#built-with-capy"><b>How it was made</b></a> &nbsp;·&nbsp;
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
<td align="center"><img src="gallery/pictures/umbrella-weather/umbrella-weather.webp" alt="An orca arcs across a burning red-orange sky over a small red boat where a woman sits under a green umbrella with her dog, in front of a huge pale sun." width="290"><br><sub>Umbrella Weather</sub></td>
<td align="center"><img src="gallery/pictures/noon-in-the-river/noon-in-the-river.webp" alt="A dark water buffalo stands in a green river inside an arch on hot pink, a white egret on its back facing the other way." width="290"><br><sub>Noon in the River</sub></td>
<td align="center"><img src="gallery/pictures/goose-on-duty/goose-on-duty.webp" alt="A white goose in a yellow hi-vis vest stands guard beside a traffic cone and a small puddle on an empty road in low morning light." width="290"><br><sub>Goose on Duty</sub></td>
</tr>
<tr>
<td align="center"><img src="gallery/pictures/doing-its-best/doing-its-best.webp" alt="A polar bear sits on a small striped folding chair on a wide green lawn, eyes closed, enjoying the breeze from a tiny electric fan." width="290"><br><sub>Doing Its Best</sub></td>
<td align="center"><img src="gallery/pictures/the-long-way-home/the-long-way-home.webp" alt="An ostrich in a long yellow scarf drives a turquoise open car through a red desert at sunset, with a large egg strapped into the back seat." width="290"><br><sub>The Long Way Home</sub></td>
<td align="center"><img src="gallery/pictures/slow-light/slow-light.webp" alt="A giant snail wades through a stormy night sea carrying a red and white lighthouse on its shell, its beam sweeping over a tiny sailing boat." width="290"><br><sub>Slow Light</sub></td>
</tr>
</table>
<!-- /showcase:pieces -->

<p align="center"><a href="gallery/README.md"><b>See the gallery</b></a> · <a href="docs/daubwright-guide.pdf"><b>Read the full guide (PDF)</b></a></p>

<a id="install"></a>

## How to use it

A Skill is a folder of instructions and tools that your AI agent reads. You add it once, then ask for pictures in plain words.

1. **Check what you need.**
   - Your AI agent (one that can run commands and look at pictures).
   - [Node.js](https://nodejs.org) 22 or newer.
   - Chrome, Edge or Chromium: the Skill paints inside it, out of sight. Most computers already have one.
   - [FFmpeg](https://ffmpeg.org), only for MP4 videos.
2. **Make a new folder** and open a terminal in it.
3. **Add the Skill.** It asks which agent you use; pick yours.

   ```bash
   npx skills add sn3hhaa/daubwright
   ```

   If it asks to install a package called `skills`, say yes. That is the installer.

   If your agent app takes Skills as a ZIP, download [daubwright.zip](https://github.com/sn3hhaa/daubwright/releases/latest/download/daubwright.zip) and add it there instead.
4. **Start your agent in the same folder.**
5. **Ask for what you want, in your own words.** For example:
   - A picture: "Paint a fox asleep on a red armchair, late afternoon light."
   - A poster: "Paint a poster of a lemon tree with the words SUMMER MARKET, SATURDAY 10 TO 4."
   - From a photo: "Make this photo of my garden move, as a painting."
   - A short clip: "Paint a four-second looping GIF of a paper lantern swinging in the rain."
6. **Look at what it made and say what to change.** For example: "Make the fox bigger and the wall darker." Do this as often as you like.

**Update it**

- In the folder where you installed it, run `npx skills update daubwright`, then start a new chat.
- If you use the ZIP, download [daubwright.zip](https://github.com/sn3hhaa/daubwright/releases/latest/download/daubwright.zip) again and replace the old one.

**Before you ask**

- **Start a new chat after adding the Skill.** An old chat may not see it.
- **Check that it is being used.** If your agent doesn't mention Daubwright, start your request with "Use Daubwright to".
- **Say what matters:** the subject, the mood, the size, the length of a video, and any words to show. Leave out what you don't mind, and the agent chooses.
- **Name a style only if you want one.** Your agent works out what it means, and Daubwright paints it. With no style, you get the hand-painted look on this page.
- **With a photo, say what must stay the same,** such as the face, the pose or the clothes. The Skill uploads nothing, but your agent sees any photo you give it.
- **For a video, ask for a still first.** When you like it, ask for it to move.

**If something goes wrong**

- **The agent still doesn't use the Skill:** close it and start it again in the folder where you added it.
- **No browser found:** install Chrome, Chromium or Edge. If you have one already, tell your agent where it is.
- **FFmpeg is missing:** install it, or ask for a GIF. Pictures and GIFs work without it.

**Want more?**

- [Tutorials](docs/tutorials/README.md): five small projects to follow step by step.
- [Paint with code](docs/paint-with-code.md): a quick start for people who want to write the paint code themselves, without an agent.
- [The full guide (PDF)](docs/daubwright-guide.pdf): what the Skill does, prompts to copy, and how to build a Skill of your own.
- [All documents](docs/README.md), in reading order.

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
  classDef make fill:#dcefee,stroke:#1f7a80,color:#12323a
  classDef look fill:#fbe0d6,stroke:#d9482b,color:#12323a
  classDef out fill:#fdf0cf,stroke:#c98f1e,color:#12323a
  class ASK,AG,EN make
  class LOOK look
  class OUT out
  style END fill:none,stroke:none
```

| Part | How it works |
|---|---|
| Guides | [`SKILL.md`](skills/daubwright/SKILL.md) sets the order of work. The [`references`](skills/daubwright/references) cover composition, colour, characters, stories and more. |
| The hand | [`hand.js`](skills/daubwright/assets/engine/hand.js) is the house look: a few big washes, loose broken lines, calm open space. A style you name is painted in the same hand. |
| Thick paint | [`oil.ts`](engine/src/oil.ts) lays ridged strokes that follow a flow, with light on the ridges, still or moving. |
| Marks | [`marks.ts`](engine/src/marks.ts) turns each stroke into drawing, with wobble, line weight and brush touches. |
| Paint | [`shaders.ts`](engine/src/backend/shaders.ts) holds the paint itself as GLSL. [`cpu.ts`](engine/src/backend/cpu.ts) does the same sums without a graphics card. |
| Paper and grain | [`tiles.ts`](engine/src/tiles.ts) builds the paper tooth, edge grit and brush bristles from fixed seeds, so the same program paints the same picture again on your computer. |
| Movement | [`motion`](engine/src/motion) has the rigs, walks, cameras and cuts, and [`film`](engine/src/film) makes a whole film from a cast of drawings and a story. It moves finished paintings, so the paint doesn't flicker. |
| 3D | [`space`](engine/src/space) builds places you can walk into, made of paint. |
| Your own video and photos | [`repaint`](engine/src/repaint) paints your video again from its shapes, frame by frame. [`photo-clip.mjs`](skills/daubwright/scripts/photo-clip.mjs) paints one photo in the house look, chalk, pencil, watercolour or oil: as a picture, a clip that gently moves, or a film in which the real photo turns into its painting. [`photobooth.mjs`](skills/daubwright/scripts/photobooth.mjs) makes a painted photo strip. Both paint small faces closer to the photo by themselves, and say when a face is too small to paint well. The [flipbook](skills/daubwright/assets/flipbook) and [photobooth](skills/daubwright/assets/photobooth) pages open with a double click, and your files stay on your computer. |
| Checking and saving | [`look.mjs`](skills/daubwright/scripts/look.mjs) helps the agent judge a picture. [`capture.mjs`](skills/daubwright/scripts/capture.mjs) saves the files. |

More detail is in [How the engine works](docs/how-the-engine-works.md).

## Tech stack

| Where | Tools |
|---|---|
| Engine | TypeScript, bundled with esbuild |
| Paint | GLSL on WebGL2, with a CPU painter as fallback |
| 3D | The engine's own WebGL2 renderer |
| Rendering | Headless Chrome, Chromium or Edge, driven by Node.js |
| GIF and MP4 | gifenc (included), FFmpeg (yours) |
| Tests | Node's test runner, Playwright |
| Built with | AI agents in [Capy](https://capy.ai) |

The installed Skill has no packages to download and paints without a network. Only finger frames need a one-time download.

## Limits

- **A painted photo is simpler than the photo.** People can be recognised by hair, glasses, beard, pose and colours, not by every feature, and an eye behind glasses or a dark or half-hidden face can come out wrong. Ask for a realistic painting, or to keep the real photo, if that matters more.
- **Small faces and hands are simple.** In a photo or a photo strip, a small face is painted closer to the photo by itself, and you are told when one is too small to paint well. A closer crop helps most. Small hands, and the clothes of people who are small in the photo, stay loose.
- **Lettering is best in capitals.** The painted alphabets have no small letters; for words that need them, ask for a font.
- **It can come out too neat.** Asking for "rougher, fewer outlines" helps.
- **It takes time.** A picture takes several rounds of painting and fixing. A film takes much longer. Both use your agent's plan or credits. Exporting a 5-second 1280x720 video at 24 fps took about a minute on one Windows PC, not counting the agent's painting and fixing rounds.
- **You won't get the same picture twice.** An agent paints the same request differently each time. Keep the program it gives you if you want to make that picture again.
- **There is no sound.** Add it in a video editor.
- **Everything looks painted or drawn.** You can name any style, and it is painted in Daubwright's own hand unless you ask for the exact style. A photoreal picture will look like a careful painting, not a photograph.
- **A photo that moves, moves gently.** Breath, hair, a small tilt of the head, a held camera. It cannot turn a head to the side or make someone walk.
- **Finger frames are tested on computer-made hands only**, not yet on a real person's. They need good light and a one-time 17 MB hand-tracking download ([how](skills/daubwright/references/finger-frame.md)).
- **It is tested mainly on Linux.** On Windows there have been two small tests. On one laptop, installing, starting a piece and saving a picture worked. On one Windows 11 PC, the commands in tutorials 1 to 4 worked in Git Bash, except `serve.mjs`, which was not run. In PowerShell, only setting `$S` and running `look.mjs --help` was tried. It has not been tested on a Mac.

The [test report](docs/test-report.md) has the details.

## Repository layout

```
skills/daubwright/   the Skill, all that gets installed: guides, engine, tools, examples
engine/              the engine's TypeScript source and its tests
gallery/             pictures, posters, comics, a storybook, films and clips, each with its program
docs/                tutorials, guides, the test report and this page's banner
tests/               checks for the Skill, its tools and this page
tools/               the list of pictures on this page, and small scripts for maintainers
```

To help, read [Contributing](CONTRIBUTING.md).

## Built with Capy

Daubwright was built in [Capy](https://capy.ai). One Captain, an agent that runs other agents, took the direction and split the
work into parallel threads: the engine, the Skill, the tests and the art. Pictures came back, notes went in, and the threads
repainted until they were right.

## Credits and licence

- Art and creative direction: [@sn3hhaa](https://github.com/sn3hhaa) (X [@sn3hhaa](https://x.com/sn3hhaa)). Code written by agents in [Capy](https://capy.ai).
- Code and Skill: [Apache-2.0](LICENSE). Pictures: [CC BY 4.0](gallery/LICENSE). What you make with Daubwright is yours.
- Third-party work and its licences: [NOTICE](NOTICE) and the [licensing notes](docs/licensing.md).
- Daubwright is an independent project, not an official Capy product.
