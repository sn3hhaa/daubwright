# Test report

2026-12-29, Skill 0.2.0. Run from a fresh clone of the release tree; only this report changed afterwards. The Windows test was added later and is marked as such.

Machine: Ubuntu 24.04, x86-64, no graphics card. Chrome, FFmpeg 6.1.1.

## Automated tests

| what | result |
|---|---|
| Node.js 24.22.3, `npm test` | 90 tests: 89 passed, 0 failed, 1 skipped, about 5 minutes |
| Node.js 22.24.0, the same tests | 90 tests: 89 passed, 0 failed, 1 skipped, about 5 minutes |
| `npm run test:visual` | 61 tests, all passed, about 6 minutes |
| `npm run typecheck`, `npm run validate`, `skills-ref` validator | clean |
| `npm run build` | changes no committed file |

- **Skipped:** animal poses in the Node tests; they need a browser and are covered in the browser tests.
- **Seen once, earlier:** the browser test that shows a real video to the exact picture failed in one run and has passed in every run since. The cause is not known.

## Install

| way | result |
|---|---|
| `npx skills add <local copy> -a claude-code --copy -y` | installed, the same as the source file for file |
| every starter and example, started and captured from that install | all painted; the 3D files are copied only into the 3D piece |
| the example game, by scripted keys from that install | played to its end |

These were run on the version before the final brushes; the installing files have not changed since.

## Windows, a first small test

Added later on 2026-12-29: one Windows laptop with Node.js 26. Installing the Skill, starting a new piece and saving a picture all worked. Nothing else was tried there: no GIF, MP4, game, 3D piece or automated tests.

## Documents

Every command in the quick start and tutorials 1 to 4 was copied out of the pages and run in order, except `serve.mjs`, which waits for a visitor. All succeeded. Tutorial 4 lights two lanterns with the pointer, all five with a longer script, and none after "Again". Every link inside the repository resolves; external links were not checked again. Tutorial 5 tells of a run made before the default hand was loosened.

## Plain requests to fresh agents

Five new agents, each with a clean install and one plain sentence with no style words: a dog at a window, a birthday card with old cars, a cooking loop, a one-page comic, a busy street. All finished, and each had its own place, colours and idea. **The look did not pass:** the car, the cook and the comic were too tidy, with closed outlines and many small parts. The default hand was then loosened, the brushes were rebuilt and the guidance was corrected. This test has not been repeated yet.

## Not tested

- macOS, Firefox, Safari, phones and tablets
- Edge, and Windows beyond the small test above
- a computer with a graphics card, so no claim about speed there
- agents other than Claude
- motion was judged from still frames
