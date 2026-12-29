# How to build a creative Agent Skill with Capy

Built with [Capy](https://capy.ai) by [@sn3hhaa](https://github.com/sn3hhaa).

Disclosure: I'm a Capy Ambassador and get Capy Max free.

An Agent Skill is a folder of instructions and code that teaches an AI agent to do something new. I made one called [Daubwright](https://github.com/sn3hhaa/daubwright). You ask your agent for a picture in plain words, and it paints it with code.

This guide shows you how to build your own creative Skill the same way, from an idea to a public repository. Yours could paint, animate, design posters or make small games.

Copy each prompt, fill in the `[brackets]` and send it to Capy. They are adapted from the real briefs behind Daubwright, so they work for other projects too.

## 1. What you'll make

You'll finish with a Skill that anyone can install, and a set of pieces made with it. This one was painted by Daubwright, with code:

![A small girl in a yellow dress stands on a dark hill and blows a dandelion. Its seeds turn into stars and stream across the violet night sky as a glowing pink and cream Milky Way.](media/banner.jpg)

The code is at [github.com/sn3hhaa/daubwright](https://github.com/sn3hhaa/daubwright).

## 2. Set up Capy

**Do this**

1. Create an empty repository on GitHub. Keep it private for now.
2. Sign in at [capy.ai](https://capy.ai) and connect GitHub. Give Capy access to that repository. The [quickstart](https://docs.capy.ai/quickstart) shows each screen.
3. Create a project in Capy and add the repository to it.
4. Choose **New Captain**, name it and pick your project. A [Captain](https://docs.capy.ai/captains) is an agent that plans the work and runs other threads for you. Those threads are its crew.

**Send this to your Captain**

```text
Save these in CREW.md, as rules for every crew thread:
- Look at every result yourself before calling it good.
- Never report a test, a commit or a feature that did not happen. Say what falls short.
- Never commit private files, passwords, keys or paths from your machines.
- No paid services and no public posts.
- Finish with a short report: what you made, how you checked it, what falls short.
```

**You should see:** the Captain confirms the rules are saved.

**Tip:** create the repository yourself. Capy could push to ours, but it wasn't allowed to create one.

## 3. Describe your idea and its style

**Do this:** write the style the way you'd describe it to a friend. For Daubwright, that could be: "Real chalk and thick paint on paper. Loose, broken lines. Simple figures, calm open space and a bit of bare paper showing."

**Send this**

```text
I want to make an open-source Agent Skill called [name]. It lets any AI agent [what it
does, such as "paint any subject by writing code"]. Anyone should be able to install it
and use it in plain words.

The style: [describe it as you would to a friend. What is it made with? Are the edges
clean or rough? Are the lines neat or loose? Is the picture busy or calm?]
The style is a default. The subject and colours are free, and people can ask for a
different style.

Before you build anything:
1. Check whether the name is already used on GitHub, npm, in app stores or in a quick
   look at public trademark searches. If it is, suggest three alternatives you have
   checked.
2. Recommend a licence, and check the licence of anything we are likely to build on.
3. Turn my description into a style guide an agent can follow: materials, marks, edges,
   lines, texture and empty space.

Give a link for each fact, and keep facts apart from guesses. Register and publish
nothing. Then show me the style guide and a short plan, and wait for my yes before you
build.
```

**You should see:** a name check, a licence, a style guide and a short plan. Read the style guide closely and correct anything that doesn't sound like your idea. Everything after this follows it.

**Tip:** check the name first. Our first one already belonged to a film studio, and changing it early was easy.

## 4. Build the first version

**Do this:** say yes to the plan and ask for a small Skill that works.

**Send this**

```text
The plan is good. Build the first version of the Skill in one thread.

- Put everything in skills/[name]/: a SKILL.md that says when to use the Skill and how,
  longer guides in references/, and code in scripts/.
- It must work in any agent that reads Agent Skills. It must not need Capy, my accounts
  or files outside its folder.
- Include a small working version of the drawing code, so the instructions can be tried
  now.
- Write down every call the full engine will need, in one file called the contract. Mark
  the ones that don't work yet.
- Then follow the Skill exactly as written to make six very different subjects. Fix
  whatever misled you.

Done means: the scripts run from a copy of the folder somewhere else, you have looked at
all six results, and you have shown them to me with what falls short. Then commit it and
merge it into the main branch, so the next threads start from it. Do not announce or
release it yet.
```

**You should see:** a `skills/[name]/` folder in your repository and six simple pieces. They can look rough. You are checking that an agent can follow the instructions.

**Tip:** don't skip the contract. It lets several threads build different parts that still fit together.

## 5. Give it a real engine

The engine is the code that does the drawing. This is where a crew helps, because the parts can be built at the same time.

**Do this:** split the engine into two or three parts. Ours were painting, motion and 3D.

**Send this**

```text
Now build the real engine, using parallel threads. Give each thread one part:
1. Drawing: [shapes, paint, lines and texture].
2. Motion and export: [loops, films, and saving as PNG, GIF and MP4].
3. [Any other part, such as 3D or games.]

Before they start, tell each thread which files it owns and what looked wrong in the
first version.

Every thread follows the contract. If it needs to change, the thread says what and why
instead of changing it quietly. The same input must always give the same result.

Done means: each part has tests that pass, and one finished example you have looked at.
Each thread opens a pull request.
```

**When every part is ready, send this**

```text
The parts are ready. Merge them, then have one thread join them into a single engine
inside skills/[name]/. Make every guide, script and example use it, and delete the small
first version. Run all the tests again from a fresh copy, and show me one new piece from
each part. Merge it when the tests pass.
```

**You should see:** one engine inside the Skill's folder, and a new piece from each part.

**Tip:** put the style in the engine's defaults. Then people get the look without knowing any art words.

## 6. Test it on different things

**Do this:** try the Skill on subjects that have little in common, with short requests like the ones real people type.

**Send this**

```text
Test the Skill the way a stranger would use it. Start new threads outside your crew, so
they don't see our rules or notes. Give each one a copy of the skills/[name]/ folder,
nothing else from the repository, and one short request:
- a portrait: [request]
- an animal: [request]
- a building: [request]
- an animation: [request]
- a comic: [request]
- a short video: [request]
- a small game: [request]

Leave out anything the Skill isn't meant to do. Don't mention style and don't help them.
Ask each one what confused it. Look at every result yourself, then show them all to me
with what works and what doesn't.
```

**You should see:** one result for each request.

These four pictures were made with Daubwright. The words in quotes are the request behind each one.

<table>
<tr>
<td width="50%" valign="top"><img src="media/fireflies-walked-him-home.webp" alt="In a dark green forest at night, glowing fireflies form the shape of a large gentle bear with closed eyes, walking behind a small brown cub." width="100%"><br><b>The Fireflies Walked Him Home</b><br>"Make a square painting of a night forest. A small bear cub walks home, and hundreds of fireflies walk beside him in the shape of a big, kind bear."</td>
<td width="50%" valign="top"><img src="media/close-enough-to-touch.webp" alt="A huge butter-yellow moon rests on a dark branch in a plum-coloured night. A small child in pale pyjamas reaches out and touches it, and rings of light spread from the hand." width="100%"><br><b>Close Enough to Touch</b><br>"Make a square painting of a huge moon caught in the branches of a tree at night. A small child in pyjamas stands on the branch and touches it, and the light ripples."</td>
</tr>
<tr>
<td width="50%" valign="top"><img src="media/under-the-edge-of-the-sea.webp" alt="On a sunny beach a small girl in a coral swimsuit lifts the foamy edge of the turquoise sea like a blanket. Underneath, a little pale blue whale is asleep." width="100%"><br><b>Under the Edge of the Sea</b><br>"Make a square painting of a bright morning beach. A small child lifts the edge of the sea like a blanket and finds a baby whale asleep underneath. Turquoise sea, warm sand, one coral swimsuit."</td>
<td width="50%" valign="top"><img src="media/bringing-the-clouds-down.webp" alt="Below a tall blue mountain with snow, a small shepherd in an orange poncho and straw hat walks ahead of five sheep that are fluffy white clouds. A sixth is still floating down from the sky." width="100%"><br><b>Bringing the Clouds Down</b><br>"Make a square painting of high mountains on a clear morning. A small shepherd in an orange poncho leads her flock home, and the sheep are little clouds. One of them is still floating."</td>
</tr>
</table>

**Then tell the Captain what to improve**

```text
[Piece] is the best one, because [what you like]. [Piece] isn't right, because [what you
see]. Keep [what must stay].

Fix the Skill or the engine's defaults, not the single piece, so everyone who installs
it gets the better result. Merge the fix, then run the same requests again in new
threads and show me.
```

Repeat until you'd be happy to share every result.

**Tip:** say what you see, not only that you don't like it. "The outlines are too neat" gives the Captain something to fix.

## 7. Publish it

**Do this:** send the prompt. When the Captain says the repository is ready, look through the files yourself, then make it public in its GitHub settings.

**Send this**

```text
Publish the Skill to github.com/[you]/[name].

1. Search every file and the whole git history for private files, keys and paths from
   your machines. Remove what you find, and start from one clean commit if you need to.
2. Add a README with one strong picture, how to install it, three requests to try, and
   what it can't do yet. Add the licence.
3. Push to main. I will make the repository public; tell me when it is ready, and wait.
4. In an empty folder, install it from GitHub with "npx skills add [you]/[name]", make
   one piece with it, and show me.
```

**You should see:** a public repository, and a new piece made from a fresh install.

Anyone can now add your Skill to their project. This is the command for ours:

```sh
npx skills add sn3hhaa/daubwright
```

It asks which agent you use. If an agent runs the command for you, use this for Claude Code:

```sh
npx skills add sn3hhaa/daubwright -a claude-code --copy -y
```

**Tip:** check the old commits as well as the files. A deleted file can still be in the history.

## 8. Make things with it

**Do this:** open your agent in the project where you installed the Skill, and ask in plain words. Try these with Daubwright:

| Make | Ask for |
|---|---|
| A picture | "Make a square painting of a sleeping mountain with a kind face in the snow at pink dusk. A small child wraps a very long yellow scarf round it." |
| An animation | "Make a four-second GIF of a tram in the rain." |
| A comic | "Make a one-page comic about a snail who is late for school." |
| A 3D world | "Make a misty island I can walk around, with a small tower on it." |
| A game | "Make a small game where a fox collects falling stars." |
| A flipbook from a video | "Turn this video into a painted flipbook I can print." |
| A photobooth strip | "Make a painted photobooth strip from these photos." |

**You should see:** the finished file and the code that made it, so you can ask for changes.

**Tip:** give it one surprising idea. "A mountain" is fine. "A sleeping mountain that needs a scarf" is much more fun.

That's the whole process: describe it, build it small, give it an engine, test it, share it. Now make yours.
