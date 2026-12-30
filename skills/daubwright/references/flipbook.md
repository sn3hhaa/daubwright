# Video to painted video or flipbook

Turns a person's own film into painted leaves that flip by dragging, plus an MP4, a GIF and sheets to print; or repaints the whole film, up to 60 seconds, with the same people, movement, framing and length. Every frame is repainted with washes, brush touches, crayon and contours placed from its shapes; nothing is laid over the film.

**By hand**: send the person to `assets/flipbook/flipbook.html`. It is one file and opens with a double click in Chrome, Edge, Safari or Firefox. They drop a video, choose a flipbook (up to 30 seconds, 14 to 118 pages) or the whole video painted (up to 60 seconds), try one page, paint, flip, save. Copy it anywhere; it needs no other file and no internet.

**By script**:

```sh
node "$S/scripts/flipbook.mjs" dog.mp4 --start 4 --seconds 3 --out dog.pdf --one-sheet dog-one-sheet.pdf --out dog-book.mp4 --page 2=look.png
```

For the whole film as one painted video:

```sh
node "$S/scripts/flipbook.mjs" phone.mp4 --film phone-painted.mp4 --drawings 12
```

It shows 12 paintings a second (8 is quicker to make, and choppier). Paint `--seconds 2` first and look.

Follow *Make what was asked* in [SKILL.md](../SKILL.md): the whole of what happens in their film, in its order, with no title, story or effect of your own. The cover shows a picture from the film and no words unless you pass `--title`; the last page is bare unless you pass `--ending`. That bare page is only for the printed book: the MP4 and GIF end by holding the last picture for about a second.

## Do it well

1. Look at the film first and choose the section with one clear action: a jump, a turn, a wave. 2 to 4 seconds is plenty; a longer film spreads its pages thinner.
2. Paint few pages (`--pages 14 --page 2=a.png --page 9=b.png`; page 1 is the cover) and open them beside the film. Then paint the whole.
3. Fix what you see:

| problem | change |
|---|---|
| something important melts into the ground | `--keep x,y,size,at,seconds` on it: it is cut out by its own colours and gets an outline. Repeat for each place it jumps to |
| a face or hand is hard to read | `--keep x,y,size,at` on it, from the second it matters, `--detail 0.8`, or a section where it is larger |
| too busy | `--detail 0.4` |
| movement jumps | more pages for the same seconds; 8 to 12 a second reads well |
| dull or muddy | a brighter section, or `--colours lamplight-room` |
| the action leaves the picture | `--aim x,y,zoom,at`, one for each shot |

Faces that look at the camera are found and get finer strokes. Profiles, animals and hands far from a face may need `--keep`. People smaller than about a tenth of the picture will not keep their features.

## Printing

The PDF is A4 (or `--paper letter`), one side, eight equal leaves of about 105 × 74 mm to a sheet, at 300 dpi. Every leaf has a number and a plain strip to bind; there is a cover, a last page, and a last sheet that says how to do it. Wide films get wide leaves bound at the left. Upright films get upright leaves bound at the top, on sheets that lie on their side, so a person keeps head and feet; about three quarters of a 9:16 frame is shown. Pages fill whole sheets by default.

Print at 100%, keep the sheets in order, cut the whole pile along the lines, stack pile A on B and so on, clip or staple. Heavier paper, 120 to 160 g, flicks better. `--one-sheet` puts the eight moments that differ most on a single page. Choose your own with `--best 24,3,10`: painted page numbers, the first also for the cover.

## Say to the person

- The film stays on their computer. There is no upload, account or tracking.
- The sound is left out.
- Ask before you publish a film of other people.
- Painting took 6 to 8 seconds a page, so 6 to 8 minutes for a full book, on a 4-core cloud computer without a graphics card. Try one page for the time on theirs.

If the browser cannot read a film (often HEVC from a phone, AVI or MKV), the script converts it with the person's FFmpeg; the page explains what to do instead.

For your own scenes, `assets/engine/repaint.js` paints one frame into a layer, inside a mask if you give one, and `assets/engine/flipbook.js` has the turning book and the print sheets for any pictures; `tape` in `createFlipbook` and `drawBook` is the colour of its binding.
