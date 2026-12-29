# Sources

Read on 2026-12-29.

| source | used for |
|---|---|
| [Agent Skills specification](https://agentskills.io/specification) | frontmatter fields and limits, folder name equal to `name`, `scripts/`, `references/`, `assets/`, SKILL.md under 500 lines and about 5000 tokens, references one level deep |
| [Claude skill authoring best practices](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices) | third-person description that says what and when, progressive disclosure, testing with fresh agents |
| [`skills` CLI README](https://github.com/vercel-labs/skills), its `docs/creating-skills.md` and `docs/commands.md` | discovery in `skills/<name>/SKILL.md`, local path install, copy or symlink |
| [Pixelcore](https://github.com/xikhar/pixelcore) at `d136d716`, v0.4.0, MIT: `SKILL.md`, README, file layout, opening parts of its scripts | method only |
| [pico](https://github.com/nenadmarkus/pico) and [picojs](https://github.com/nenadmarkus/picojs), MIT | the frontal-face cascade and the method of running it, ported to TypeScript, in `engine/src/repaint/faces.ts` |
| [U²-Net](https://github.com/xuebinqin/U-2-Net), Apache-2.0, as `u2netp.onnx` from [rembg](https://github.com/danielgatis/rembg) release v0.0.0 | the small network that finds figures, repacked in `engine/src/repaint/finder` |
| [gifenc](https://github.com/mattdesl/gifenc) 1.0.3, MIT | GIF encoder, included unmodified apart from a header line and the source map comment |

What was learned from Pixelcore: ship the renderer inside the skill; start from a page that already runs; decide in writing before code; look after every change; let failures print what to do; say what falls short. What Daubwright does differently: a much shorter reading path, free painterly marks instead of a lit pixel pipeline, and no time budget or gate that can refuse a handover.

`examples/` is not one of the folders named by the specification, which allows additional ones.
