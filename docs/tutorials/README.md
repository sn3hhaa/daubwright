# Tutorials

Five small projects to follow step by step.

## With an agent

**Start here if you don't write code.** [Ask an agent for a picture](5-with-an-agent.md): add the Skill, ask in plain words, then say what to change. The page follows one real run.

## For people who code

In these four you write the paint code yourself and run the scripts. Do tutorial 2 before tutorial 3; the others stand alone.

| | you make |
|---|---|
| [1. A first still](1-first-still.md) | a pear, as a PNG |
| [2. A looping GIF](2-looping-gif.md) | a paper boat, four seconds, with no visible join |
| [3. An MP4](3-mp4.md) | the same boat as a video |
| [4. An interactive scene](4-interactive-scene.md) | a shelf of lanterns to light with a moth, in one HTML file |

Every command and program in these four was copied from the page and run. The [test report](../test-report.md) has the details.

### Before you start

You need Node.js 22 or newer and Chrome, Chromium or Edge. Get a copy of this repository and set a shortcut to the scripts:

```sh
git clone https://github.com/sn3hhaa/daubwright
cd daubwright
S=skills/daubwright/scripts
```

In Windows PowerShell, set `S` like this instead:

```powershell
$S = "skills/daubwright/scripts"
```

Run every command from that folder, in the same terminal. If you open a new terminal, set `S` again. The commands are written for a Linux or Mac style terminal; on Windows, Git Bash is the closest match. On 2026-12-30, on one Windows 11 PC with Node.js 26.13, the commands in tutorials 1 to 4 were run in Git Bash and worked, except `serve.mjs`, which was not run. In PowerShell, only setting `$S` and running `look.mjs --help` with it was tried.

There is no tutorial for 3D yet. The [3D guide](../../skills/daubwright/references/space.md) explains it, and `--kind space` gives you a small place to start from.
