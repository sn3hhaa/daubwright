import { film } from "./engine/index.js";
import { hand } from "./engine/hand.js";
import { cast } from "./art.js";
import { CUTS, H, W, camera, story } from "./story.js";
film({ width: W, height: H, fps: 24, poses: 24, seconds: 30, seed: "gladicapy", paper: "#f3e6c8", back: "#ead9b4", grain: 0.8, cuts: CUTS, hand, cast, camera, story });
