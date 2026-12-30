import { film } from "./engine/index.js";
import { hand } from "./engine/hand.js";
import { cast } from "./art.js";
import { camera, story } from "./story.js";
film({ width: 1920, height: 1080, seconds: 29, fps: 24, poses: 24, seed: "la la pond", paper: "#f3e6d2", back: "#1d1440", grain: 0.8, hand, cast, camera, story });
