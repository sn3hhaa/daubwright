import { film } from "./engine/index.js";
import { hand } from "./engine/hand.js";
import { art } from "./art.js";
import { capybaras } from "./capybaras.js";
import { camera, story } from "./story.js";
film({ width: 1920, height: 1080, fps: 24, seconds: 31, seed: "capsized", paper: "#f1e6d0", back: "#123440", hand, cast: { ...art, ...capybaras }, story, camera });
