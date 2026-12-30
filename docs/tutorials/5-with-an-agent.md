# With an agent

You write a request. The agent plans, paints, looks and corrects. This page follows one real run: a fresh agent, given only the installed Skill and the plain request below.

## Install the Skill in a project

```sh
mkdir card-project && cd card-project
npx skills add sn3hhaa/daubwright
```

Choose your agent when asked, then start it in this folder. The [README](../../README.md#how-to-use-it) has the same steps in more detail. The agent must be able to run commands, and Chrome, Chromium or Edge must be on the machine. It should also be able to view images: looking at its own picture is most of the method.

## Update it

- In the folder where you installed it, run `npx skills update daubwright`, then start a new chat.
- If you use the ZIP, download [daubwright.zip](https://github.com/sn3hhaa/daubwright/releases/latest/download/daubwright.zip) again and replace the old one.

## Before you ask

- Start a new chat after adding the Skill. An old one may not see it.
- If your agent doesn't mention Daubwright, start your request with "Use Daubwright to".
- With a photo, say what must stay the same, such as the face, the pose or the clothes.
- Use a photo in which the faces are large. Small ones are painted closer to the photo by themselves, and the agent should tell you when one is too small to paint well. A closer crop helps most.
- For a video, ask for a still first. When you like it, ask for it to move.

The README lists the [limits](../../README.md#limits). One to know before you start: lettering is best in capitals. For words that must keep their small letters, ask for a font.

## Ask

> I need a birthday card picture for my dad. He loves old cars.

No style words are needed; the painted look is the default. If you want another style, name it. If you care about something, say it: who is doing what, where and when, the size, the file, a colour, any words to show. The rest is left open.

## What happened

1. The agent read the Skill, crossed out the obvious picture (an old car, side on) and chose an idea: the cake was a garage all along, and a 1930s car has just driven out of its side with the last candle still lit.
2. It blocked in the big shapes and looked at them before adding detail.
3. It took four rounds, each one a render, a look and a list of faults.
4. It rendered the last version twice to check that both files matched, and handed over PNG, JPG and PDF at 7 x 5 inches, with the program.

It also said what fell short: too many outlines and small parts, and a headlamp beam that looked like scribble. The Skill's defaults were loosened after that run. Your picture will differ, since an agent does not work the same way twice.

## Ask for changes

Say it in everyday words and point at one thing:

- "Make the window steamier near the bottom."
- "Calmer. Fewer chalk lines in the sky."
- "Keep everything, but give her a yellow scarf."
- "Now make a four-second GIF where the scarf moves."

Ask for the folder as well as the picture. With `main.js` you or another agent can return to it later.

## If it goes wrong

| you see | say |
|---|---|
| a prompt for an image generator | "Paint it with the skill's scripts." |
| the subject is hard to recognise | "Show me only the silhouette first." |
| a painted face is weak | "Paint the faces better. Do not use the real photo." or send a closer crop |
| too neat, like vector art | "Rougher: more brush patches and crayon, fewer closed outlines." |
| it says it cannot see images | open the look sheets yourself and describe what is wrong |
