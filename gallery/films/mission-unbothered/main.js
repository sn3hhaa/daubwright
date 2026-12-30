import { film } from "./engine/index.js";
import { hand } from "./engine/hand.js";
import { cast } from "./art.js";
import { camera, story } from "./story.js";
film({ width: 1920, height: 1080, fps: 24, poses: 24, seconds: 30, seed: "unbothered", paper: "#f2ede2", back: "#141c28", grain: 1, hand, cast, camera, story });
