# Licensing notes

Checked 2026-12-29. Not legal advice.

| part | licence |
|---|---|
| Code, Skill and documents | [Apache-2.0](../LICENSE), except the code of conduct |
| Pictures in `gallery/` and `docs/media/` | [CC BY 4.0](../gallery/LICENSE) |
| Code of conduct | CC BY-SA 4.0, from the Contributor Covenant |
| gifenc 1.0.3, included | MIT, [notice kept](../skills/daubwright/scripts/vendor/gifenc-LICENSE.md) |
| the pico face cascade and its method, ported | MIT, [notice kept](../skills/daubwright/scripts/vendor/pico-LICENSE.md) |
| U²-Netp, the small network that finds figures, repacked | Apache-2.0, [notice kept](../skills/daubwright/scripts/vendor/u2net-LICENSE.txt) |
| MediaPipe SelfieMulticlass and Face Landmarks, two networks in the photobooth, repacked | Apache-2.0, [listed](../NOTICE) |
| YuNet, the photobooth's face finder, repacked | MIT, [notice kept](../skills/daubwright/scripts/vendor/yunet-LICENSE.txt) |
| mp4-muxer 5.2.2, built into the finger frame page | MIT, [notice kept](../skills/daubwright/assets/finger-frame/mp4-muxer-LICENSE.txt) |
| MediaPipe Tasks Vision 0.10.21 and Hand Landmarker model | Apache-2.0; not included, downloaded only when the user asks |
| Finger frame test clip | hands MIT, background CC0; see [its sources](../engine/tests/fixtures/SOURCES.md) |
| What you make | yours; the project claims nothing |

Apache-2.0 was chosen over MIT for its express [patent grant](https://choosealicense.com/licenses/apache-2.0/). Creative Commons [advises against](https://creativecommons.org/faq/) using its licences for software, so pictures and code are kept apart.

## Rules for contributions

- **FFmpeg is never shipped or downloaded.** Many builds are GPL ([FFmpeg's legal page](https://ffmpeg.org/legal.html)). Daubwright runs the copy a user has installed, as a separate program.
- **The FFmpeg that Playwright downloads is no substitute.** The Linux build we ran (1013) encodes only PNG and VP9.
- **The engine has no runtime dependencies.** esbuild, TypeScript and Playwright are used to build and test it, and are not shipped.
- **Before adding a dependency, check the licence of what it installs, not only its npm label.** `@ffmpeg-installer/ffmpeg` is labelled LGPL-2.1, but its Linux x64 package is GPLv3. gifski is AGPL-3.0 or later. Neither may be bundled.
- **Bring in code or text from another project only if its licence allows it.** Keep its notice, list it in `NOTICE`, and log the file and commit.
- **Bring only pictures you have the right to share.** Do not trace or imitate a named living artist.

## Left open

- H.264 has its own [patent licensing](https://www.via-la.com/licensing-programs/avc-h-264/), separate from copyright. Shipping no encoder keeps this project further from it, but anyone distributing H.264 video at scale should check.
- How far copyright protects pictures made with AI help is unsettled. The US Copyright Office [ties it to human authorship](https://www.copyright.gov/newsnet/2025/1060.html). Record who directed each gallery piece and how it was made.
