import { blob, createStage, curve, ease, limb, scenes, timeline, union } from "./engine/index.js";
import { hand } from "./engine/hand.js";

const W = 960, H = 540, FPS = 12;
const stage = await createStage({ width: W, height: H, seed: "my-film", paper: "#f4ead8" }), h = hand(stage);

// One set of planes for each place. The first is painted wider than the frame, so the camera can travel along it.
const WIDE = 1300, street = stage.plane("street", { depth: 0, area: { x: 0, y: 0, w: WIDE, h: H } }), actors1 = stage.plane("on the street", { depth: 1 });
h.ground(street, blob([[-30, -30, 1], [WIDE + 30, -30, 1], [WIDE + 30, 390, 1], [700, 372], [-30, 398, 1]]), ["#c9b6a8", "#dcc9b4", "#b59a93", "#a9aeb4"], { seed: "houses", angle: -0.2 });
h.ground(street, blob([[-30, 404, 1], [640, 384], [WIDE + 30, 398, 1], [WIDE + 30, H + 30, 1], [-30, H + 30, 1]]), ["#4d5a6b", "#66727d", "#3d4559"], { seed: "road", angle: 0.03, busy: 0.6 });
const room = stage.plane("room", { depth: 0 }), actors2 = stage.plane("in the room", { depth: 1 });
h.ground(room, blob([[-30, -30, 1], [W + 30, -30, 1], [W + 30, H + 30, 1], [-30, H + 30, 1]]), ["#e3b778", "#d79a5e", "#efd3a0"], { seed: "room", angle: 0.8, without: h.bare() });

// The character is painted once per pose and used in both places. Its paint stays put; only its line is redrawn.
const coat = blob([[60, 262], [84, 130], [150, 96], [216, 130], [240, 262], [150, 276]]), face = blob([[104, 96], [112, 40], [156, 24], [198, 48], [196, 100], [150, 122]]);
const pose = (reach) => (s) => {
  h.subject(s, union([coat, limb([[206, 150], [250, reach ? 116 : 196], [272, reach ? 62 : 236]], [34, 28, 18])]), { color: ["#c4543f", "#a83f3b"], line: "#4a2013", seed: "coat", shade: blob([[70, 200], [130, 180], [130, 276], [60, 264]]) });
  h.subject(s, face, { color: ["#e9c3a0", "#dcab88"], line: "#4a2013", seed: "face", inner: curve([[160, 82], [172, 88], [184, 82]]) });
  s.dabs([[156, 66], [184, 66]], { color: "#4a2013", size: 7, seed: "eyes" });
};
const sheet = { box: { w: 300, h: 290 }, anchor: [150, 274], boil: 3, poses: { stand: pose(false), reach: pose(true) } }, clips = { stand: { poses: ["stand"], holds: 6, repeat: true }, reach: { poses: ["reach"], holds: 6, repeat: true } };
const outside = stage.actor({ sheet, clips, plane: actors1, at: [120, 480] }), inside = stage.actor({ sheet, clips, plane: actors2, at: [480, 520] });
inside.scaleX = inside.scaleY = 1.5;

const walk = timeline({ seconds: 3, tracks: { x: [[0, 160], [3, 900, ease.inOut]], camera: [[0, 0], [3, WIDE - W, ease.inOut]] } });
const show = scenes(stage, { street: { planes: [street, actors1] }, room: { planes: [room, actors2] } });

stage.loop(show.film([
  { scene: "street", seconds: 3, update({ seconds, frame }) { const t = walk.at(seconds); outside.x = t.x; outside.y = 480 - (Math.floor(frame / 2) % 2) * 5; stage.camera.x = t.camera; } },
  { scene: "room", seconds: 2, by: "bloom", over: 0.5, update({ seconds }) { inside.play(seconds > 0.9 ? "reach" : "stand"); } },
], { fps: FPS })).play();
