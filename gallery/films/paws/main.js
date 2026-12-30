import { film } from "./engine/index.js";
import { hand } from "./engine/hand.js";
import { art } from "./art.js";
import { CUTS, camera, story } from "./story.js";
film({ width: 1920, height: 1080, fps: 24, seconds: 30, seed: "paws", paper: "#f1e6d0", back: "#17a9ad", hand, cast: art, cuts: CUTS, camera, story });
