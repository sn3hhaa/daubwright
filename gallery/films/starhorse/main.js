import { film } from "./engine/index.js";
import { hand } from "./engine/hand.js";
import { cast } from "./art.js";
import { camera, story } from "./story.js";
film({ width: 1920, height: 1080, seconds: 26, fps: 24, poses: 24, seed: "starhorse", paper: "#f1e6d0", back: "#07040b", grain: 1, hand, cast, camera, story });
