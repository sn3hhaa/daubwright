# The Night the Moon Came to Tea: run the program

You need Node.js 22 or newer, Chrome, Chromium or Edge, and FFmpeg. From the top folder of this repository:

```sh
node skills/daubwright/scripts/new-study.mjs ../moon-book
cp gallery/storybooks/the-night-the-moon-came-to-tea/* ../moon-book/
node skills/daubwright/scripts/bundle.mjs ../moon-book --out ../moon-book/book.html
cd ../moon-book
node ../daubwright/skills/daubwright/scripts/capture.mjs p0.html p1.html p2.html p3.html p4.html p5.html p6.html --out book.pdf --page-mm 297
node ../daubwright/skills/daubwright/scripts/capture.mjs video.html --play "$(cat video-play.txt)" --fps 30 --timeout 900 --out video.mp4
```

The first command after copying makes the book as one HTML file, the next the pages to print, the last the video. If your copy of this repository isn't in a folder called `daubwright`, change that name.

| file | |
|---|---|
| `main.js` | the story and the controls |
| `cast.js` | who and what is drawn |
| `places.js` | the six places |
| `p0.html` to `p6.html` | the cover and the pages, opened for printing |
| `video.html`, `video-play.txt` | the video and what is pressed in it |
| `font.js`, `font-licence.txt` | the reading font, Alegreya, and its licence, the SIL Open Font License |
