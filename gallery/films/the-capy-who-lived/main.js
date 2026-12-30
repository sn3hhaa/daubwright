// The Capy Who Lived. cast: everything that is drawn. story: what is where at each second. film() does the rest.
import { film } from "./engine/index.js";
import { hand } from "./engine/hand.js";
import { cast as everybody } from "./cast.js";
import { places } from "./places.js";
import { CUTS, FPS, H, SECONDS, W, camera, story } from "./story.js";
film({ width: W, height: H, fps: FPS, poses: FPS, seconds: SECONDS, seed: "the capy who lived", paper: "#f1e6d0", back: "#1a0c1c", grain: 1, cuts: CUTS, hand, cast: { ...everybody, ...places }, camera, story });
