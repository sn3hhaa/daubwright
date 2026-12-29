# Adding a piece to the README

The front page shows one wide banner and pictures in rows of three, all made by following the Skill. The rest belong in the [gallery](../../gallery/README.md). To swap a picture, change its entry in `pieces.json` and run the script again. The film has its own section in `README.md`, edited by hand.

1. Keep the program that made it in the repository, for example in `gallery/pictures/night-tram/`. The files a section shares, such as its brushes, sit beside its pieces.
2. Save a picture or GIF in `docs/media/`, 8 MB or less, or point to one already in `gallery/`. About 1200 px wide suits a still; 640 px and a few seconds suit a GIF.
3. The front page's one film is in `docs/media/`, silent, with a GIF. The watch links in `README.md` go through jsDelivr, pinned to a commit, because GitHub does not play videos of this size; update the commit when the film changes. Put any other video in a [GitHub release](https://docs.github.com/en/repositories/releasing-projects-on-github/managing-releases-in-a-repository) or on a video site. Nothing for the front page goes in `skills/`, because everyone who installs the Skill downloads that folder.
4. Add the piece to [`pieces.json`](pieces.json):

   ```json
   {
     "kind": "film",
     "title": "Night tram",
     "request": "A thirty-second film of the last tram crossing the city in the rain.",
     "alt": "A yellow tram crosses a wet square at night",
     "media": "docs/media/night-tram.gif",
     "source": "gallery/night-tram",
     "painter": "engine 0.2.0",
     "link": "https://example.com/night-tram.mp4",
     "action": "▶ Watch the film"
   }
   ```

5. Run `node tools/showcase.mjs` and look at the README on GitHub before merging.

| field | |
|---|---|
| `kind` | `banner` (one only, wide, animated if you like), `still`, `loop`, `comic`, `world`, `film`, `flipbook` or `game` |
| `request` | optional: the words that were really given to the agent. Leave it out if there were none; do not write one afterwards. Kept as a record, not shown |
| `source` | optional: the folder that holds the program, once it is in the repository |
| `alt` | what the picture shows, for people who cannot see it |
| `painter` | `engine x.y.z`, the version that painted it. Kept as a record, not shown |
| `link`, `action` | optional, together: where to watch or play, and the words of the link. They appear under the title |

Pieces appear in the order of the list, with only the title underneath. The script refuses missing files, videos, oversized media, and pieces not painted by the engine. `node tools/showcase.mjs --check` only compares.
