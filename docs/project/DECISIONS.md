# Decisions

Newest last. All dated 2026-12-29.

1. **Skill first, engine second.** The guidance came before the code that has to serve it. A small study kit stood in for the engine until it was ready.
2. **The name is Daubwright.** The working title was already used by a studio and by several apps. "Daubwright", a maker of daubs, had no matching package, repository or app in our searches. India's official trademark register was not searched.
3. **Apache-2.0 for code and Skill, CC BY 4.0 for gallery pictures.** Reasons are in the [licensing notes](../licensing.md). What people make with Daubwright belongs to them.
4. **GIF through gifenc, included. MP4 through the user's own FFmpeg.** Common FFmpeg builds are GPL, and the one Playwright downloads can write neither format.
5. **Say what is included from others.** Code and models from other projects keep their notices and are listed in [NOTICE](../../NOTICE).
6. **The Skill lives in `skills/daubwright/`.** The Agent Skills specification wants the folder named after the skill, and the `skills` CLI looks in `skills/`.
7. **Self-contained and agent-neutral.** No packages, network, accounts or machine paths. It installs by CLI or by copying a folder.
8. **The house style is a default, not a limit.** Any subject is welcome, and a brief can change palette and style.
9. **Only the engine paints.** The gallery holds nothing but its renders. An earlier study kit is gone (see 13).
10. **No project website.** This repository is the home of the documents.
11. **Painted 3D joins engine version 1.** It was out of scope in the first contract. It ships inside the same Skill and loads only when a piece uses it.
12. **Tutorials carry their whole program.** Each page can be followed by copy and paste, and checked the same way.
13. **The engine replaced the study kit.** Every starter, example, script and guide uses the engine. The kit was removed so that nobody lands on the older painter.
14. **The look is materials and hand, not colours or scenes.** Palette and place are chosen for each piece. The look lives in `hand.js`, so a plain request gets it without style words.
15. **One way to make a film:** `stage.loop(show.film([...]))`.
