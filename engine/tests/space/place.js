// The starter's place without its controls, for tests that set the state by hand.
import { createStage } from "../../src/index.ts";
import { buildPlace } from "../../../skills/daubwright/assets/templates/space/place.js";
const stage = await createStage({ width: +(new URLSearchParams(location.search).get("w") ?? 640), height: +(new URLSearchParams(location.search).get("h") ?? 400), seed: "my-place" }), place = await buildPlace(stage);
document.body.append(stage.canvas); stage.render();
Object.assign(window, { stage, ...place, ready: true });
