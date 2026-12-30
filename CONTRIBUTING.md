# Contributing

Bug reports, fixes, clearer guidance and new examples are all welcome. By taking part you agree to the [code of conduct](CODE_OF_CONDUCT.md).

## Set up

You need Node.js 22 or newer, Chrome, Chromium or Edge, and FFmpeg if you want the MP4 test to run. The Skill itself has nothing to install; `npm ci` is for the engine's build and type check.

```sh
git clone https://github.com/sn3hhaa/daubwright
cd daubwright
npm ci
npm test          # about 5 minutes; opens headless browsers
npm run typecheck
npm run validate  # checks the Skill's format and links
```

## Report a problem

Open an issue with the command, the full message, your system, and the versions of Node.js and your browser. If a picture looks wrong, attach it with its `main.js`. If an agent went astray, add the request you gave it and the line of the Skill that misled it.

## Change something

1. For anything larger than a fix, open an issue first.
2. Branch from `main` and keep one subject per pull request.
3. Run the checks above. Add a test when you change a script or the engine. After changing `engine/src/`, run `npm run build` and commit the built files.
4. If a change affects pictures, look at them and attach before and after.
5. Add a line to [CHANGELOG.md](CHANGELOG.md) under Unreleased.

## House rules

- **The Skill folder stands alone.** No packages, no links to files outside it, and no network, apart from the one-time hand-tracking download for finger frames.
- **Repeatable output.** No `Math.random` and no clock in anything that paints.
- **Tell the truth about status.** Mark what is not built. A mockup or a generated image is never called engine output.
- **Signatures and notes move together.** When a call changes, update `engine-api.d.ts` or `space-api.d.ts`, and the page in `references/` that explains it.
- **Guidance is tested by use.** After changing the Skill's text, give a fresh agent a plain request and see what it makes.

## Pictures

Add pieces to the [gallery](gallery/README.md) only if you made them and agree to CC BY 4.0. Put each one in its own folder in the section it belongs to, with its program and the request behind it. Keep videos out of the repository: add a moving WebP preview of about 1.5 MB or less, and a maintainer will put the video in the [gallery-videos release](https://github.com/sn3hhaa/daubwright/releases/tag/gallery-videos). Leave out photos of private people, and anything traced from work you do not own.

To change the pictures in the README, follow [these steps](tools/README.md).

## Licence

Code and text you contribute are under [Apache-2.0](LICENSE). See the [licensing notes](docs/licensing.md) before adding a dependency.
