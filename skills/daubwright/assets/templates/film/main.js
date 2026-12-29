import { blob, createStage, curve, limb, scenes, timeline, union } from "./engine/index.js";
import { hand } from "./engine/hand.js";

// 1. true: flat shapes and real timing, until every join works (capture.mjs --joins joins.png).  2. false: paint.
const ROUGH = false;

const W = 960, H = 540, FPS = 12, line = "#4a2013";
const stage = await createStage({ width: W, height: H, seed: "my-film", paper: "#f4ead8" }), h = hand(stage);
const flat = (s, shapes, color) => s.wash(shapes, { color: [color].flat()[0], patches: 0, mottle: 0, family: 0 });
const place = (s, shape, colors, o) => (ROUGH ? flat(s, shape, colors) : h.ground(s, shape, colors, o)), thing = (s, shape, colors, o) => (ROUGH ? flat(s, shape, colors) : h.thing(s, shape, colors, o)), hero = (s, shape, o) => (ROUGH ? flat(s, shape, o.color) : h.subject(s, shape, o));

// Colours belong to places, not to shots: the doorway shows the room's wall outside, and the street's wall inside.
const HOUSES = ["#c9b6a8", "#dcc9b4", "#b59a93", "#a9aeb4"], ROOM = ["#b07a45", "#c49058", "#99673a"];
const door = (x) => blob([[x - 78, 404, 1], [x - 74, 170], [x, 128], [x + 74, 170], [x + 78, 404, 1]]);

// Shot 1's place, painted wider than the frame, so that the camera can follow.
const WIDE = 1300, street = stage.plane("street", { depth: 0, area: { x: 0, y: 0, w: WIDE, h: H } }), actors1 = stage.plane("on the street", { depth: 1 });
place(street, blob([[-30, -30, 1], [WIDE + 30, -30, 1], [WIDE + 30, 390, 1], [700, 372], [-30, 398, 1]]), HOUSES, { seed: "houses", angle: -0.2 });
thing(street, door(1130), ROOM, { seed: "way in", angle: 1.4 });
place(street, blob([[-30, 404, 1], [640, 392], [WIDE + 30, 398, 1], [WIDE + 30, H + 30, 1], [-30, H + 30, 1]]), ["#4d5a6b", "#66727d", "#3d4559"], { seed: "road", angle: 0.03, busy: 0.6 });

// Shot 2's place: the other side of the same door.
const room = stage.plane("room", { depth: 0 }), actors2 = stage.plane("in the room", { depth: 1 });
place(room, blob([[-30, -30, 1], [W + 30, -30, 1], [W + 30, 400, 1], [-30, 400, 1]]), ROOM, { seed: "room", angle: 0.8 });
thing(room, door(90), HOUSES, { seed: "way out", angle: 1.4 });
place(room, blob([[-30, 400, 1], [480, 392], [W + 30, 402, 1], [W + 30, H + 30, 1], [-30, H + 30, 1]]), ["#6e4a34", "#83593d", "#5b3b2a"], { seed: "boards", angle: 0.02, busy: 0.5 });
const shade = blob([[70, 110, 1], [96, 50], [144, 50], [170, 110, 1]]), lit = stage.layer({ w: 250, h: 240, seed: "lit" });
const lampAt = room.view({ x: 486, y: 60 });
thing(lampAt, shade, ["#7b4a3a", "#8f5a45"], { seed: "lamp" });
lampAt.stroke(curve([[120, 110], [122, 160], [119, 202]]), { color: line, width: 4, seed: "cord" });
if (ROUGH) flat(lit, shade, "#ffdf8c"); else { h.light(lit, blob([[20, 120], [70, 60], [170, 60], [222, 120], [190, 180], [50, 180]]), "#ffd978", { seed: "glow", soft: 24 }); h.thing(lit, shade, ["#ffe7a8", "#ffd676"], { seed: "lamp" }); }
const lamp = room.sprite(lit, { x: 486, y: 60, anchor: [0, 0], opacity: 0 });

// One character, painted once per pose and used, at one size, in both places. Its paint stays put; its line breathes.
const coat = blob([[60, 262], [84, 130], [150, 96], [216, 130], [240, 262], [150, 276]]), face = blob([[104, 96], [112, 40], [156, 24], [198, 48], [196, 100], [150, 122]]);
const pose = (arm) => (s) => {
  hero(s, union([coat, limb([[206, 150], ...arm], [34, 28, 18])]), { color: ["#c4543f", "#a83f3b"], line, seed: "coat", shade: blob([[70, 200], [130, 180], [130, 276], [60, 264]]) });
  hero(s, face, { color: ["#e9c3a0", "#dcab88"], line, plain: true, seed: "face", inner: curve([[160, 82], [172, 88], [184, 82]]) });
  s.dabs([[156, 66], [184, 66]], { color: line, size: 7, seed: "eyes" });
};
const sheet = { box: { w: 300, h: 290 }, anchor: [150, 274], boil: 3, poses: { stand: pose([[250, 196], [272, 236]]), raise: pose([[256, 160], [290, 142]]), pull: pose([[250, 116], [272, 62]]) } };
const clips = Object.fromEntries(["stand", "raise", "pull"].map((name) => [name, { poses: [name], holds: 6, repeat: true }]));
const outside = stage.actor({ sheet, clips, plane: actors1, at: [160, 480] }), inside = stage.actor({ sheet, clips, plane: actors2, at: [90, 480] });
const step = (frame) => 480 - (Math.floor(frame / 2) % 2) * 5;

// Shot 1: she sets off / crosses the street / goes in at the door. Carried by: her walk, to the right, through the door.
// Shot 2: she walks on in / reaches up and pulls the cord / the lamp is lit, and she looks at it.
const cross = timeline({ seconds: 3, tracks: { x: [[0, 160], [0.4, 160], [3, 1130]], camera: [[0, 0], [0.6, 0], [2.6, WIDE - W], [3, WIDE - W]] } });
const enter = timeline({ seconds: 3, tracks: { x: [[0, 105], [0.9, 440], [1.2, 486], [3, 486]], light: [[0, 0], [2, 0], [2.1, 1], [3, 1]] } });
const show = scenes(stage, { street: { planes: [street, actors1] }, room: { planes: [room, actors2] } });

stage.loop(show.film([
  { scene: "street", seconds: 3, update({ seconds, frame }) { const t = cross.at(seconds); outside.x = t.x; outside.y = seconds < 0.4 ? 480 : step(frame); stage.camera.x = t.camera; } },
  { scene: "room", seconds: 3, update({ seconds, frame }) { const t = enter.at(seconds); inside.x = t.x; inside.y = seconds < 1.2 ? step(frame) : 480; inside.play(seconds < 1.4 || seconds > 2.5 ? "stand" : seconds < 1.6 || seconds > 2.3 ? "raise" : "pull"); lamp.opacity = t.light; } },
], { fps: FPS })).play();
