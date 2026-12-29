import { beast, createStage, rect } from "../../src/index.ts";

// The ready-made animals, to check rather than to watch: side views above, coming at the viewer below.
const stage = await createStage({ width: 1200, height: 800, seed: "beasts", paper: "#f3ead9" });
const back = stage.plane("back", { depth: 0 }), play = stage.plane("play", { depth: 1 });
back.wash(rect(0, 0, 1200, 800), { color: ["#e9d9bd", "#dfcfc0", "#efe2c8"], opacity: 0.9, seed: "ground" });
const put = (options: Parameters<typeof beast>[1], x: number, y: number) => { const { sheet, clips } = beast(stage, options); stage.actor({ sheet, clips, plane: play, at: [x, y] }).play(options.clips?.[0] ?? "gallop"); };
put({ build: "horse", height: 165, clips: ["gallop"] }, 250, 350); put({ build: "capybara", height: 130, clips: ["gallop"] }, 640, 350); put({ build: "capybara", height: 130, clips: ["sit"], holds: 2 }, 990, 350);
put({ build: "horse", height: 165, view: 0.6 }, 210, 730); put({ build: "horse", height: 165, view: "front" }, 510, 730); put({ build: "horse", height: 165, view: -0.6 }, 790, 730); put({ build: "capybara", height: 140, view: "front" }, 1060, 730);
stage.loop({ seconds: 2, fps: 12 });
