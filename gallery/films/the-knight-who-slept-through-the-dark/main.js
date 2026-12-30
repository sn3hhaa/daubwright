// The Knight Who Slept Through the Dark. cast: everything that is drawn. story: what is where at each second. film() does the rest.
import { film } from "./engine/index.js";
import { hand } from "./engine/hand.js";
import { cast } from "./cast.js";
import { FPS, H, SECONDS, W, WORLD, camera, story } from "./story.js";
film({ width: W, height: H, fps: FPS, poses: FPS, seconds: SECONDS, seed: "knight", paper: "#f1e6d0", back: "#2a2438", grain: 1, world: WORLD, hand, cast, camera, story });
