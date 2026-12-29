// Nine isometric rooms, asleep until they are clicked. Two of the walls are always out of the way.
import { createSpace } from "../../src/space/index.ts";
import * as K from "../../src/index.ts";
const INK = "#4a2540", BONE = "#efe4d2", COLORS = [["#6f7f96", "#9fb0c4"], ["#b4552f", "#e0905f"], ["#6d3f63", "#a87a9c"], ["#d9a02f", "#efcf86"], ["#4f7c78", "#8db5ab"]];
const stage = await K.createStage({ width: 960, height: 600, seed: "rooms" }), space = await createSpace(stage, { background: "#e6e2ea" }), r = K.makeRng("rooms");
const walls = COLORS.map((c, i) => space.paint("wall" + i, { w: 480, h: 300 }, (s) => {
  s.wash(K.rect(-20, -20, 520, 340), { color: c, opacity: 1, wobble: 0, patches: 0.7 }); s.hatch(K.rect(20, 160, 440, 130), { color: BONE, width: 9, spacing: 17, angle: -0.5, tooth: 0.95, pressure: 0.5 });
  const w = K.rect(170, 60, 130, 120, { round: 14 }); s.wash(w, { color: BONE, opacity: 1 }).contour(w, { color: INK, width: 6 }); s.stroke(K.curve([[235, 62], [234, 178]]), { color: INK, width: 5 }); s.contour(K.rect(3, 3, 474, 294), { color: INK, width: 7 });
}));
const floor = space.paint("floor", { w: 480, h: 480 }, (s) => { s.wash(K.rect(-20, -20, 520, 520), { color: [BONE, "#dccdb8"], opacity: 1, wobble: 0, patches: 0.6 }); for (let i = 1; i < 8; i++) s.stroke(K.curve([[i * 60, 0], [i * 60 + 3, 240], [i * 60 - 2, 480]]), { color: "#a58d7c", width: 4 }); s.contour(K.rect(3, 3, 474, 474), { color: INK, width: 7 }); });
const things = [0, 1, 2].map((k) => space.paint("thing" + k, { w: 200, h: 240 }, (s) => { const b = [K.rect(40, 90, 120, 140, { round: 12 }), K.limb([[100, 226], [100, 60]], [110, 50]), K.union([K.ellipse(100, 90, 76, 70), K.rect(86, 120, 28, 112)])][k]; s.wash(b, { color: COLORS[(k * 2 + 1) % 5], opacity: 1 }); s.hatch(b, { color: INK, width: 5, spacing: 14, tooth: 0.9, pressure: 0.4 }).contour(b, { color: INK, width: 6 }); }));
const rooms = [];
for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
  const room = space.place("room" + rooms.length, { x: (i - 1) * 5, z: (j - 1) * 5 });
  room.room({ size: [4, 2.4, 4], floor, walls: walls[(i + j * 2) % 5] });
  for (let k = 0; k < 2; k++) room.card(things[(i + j + k) % 3], { x: k * 1.7 - 0.8, z: k * 1.3 - 0.9, w: 1.1, y: 0.02 });
  room.asleep = { color: "#d3cfdb", amount: 0.92, from: [0, 0, 0], awake: 0 }; rooms.push(room);
}
space.camera.isometric([0, 0.6, 0], { span: 15 });
document.body.style.margin = "0"; document.body.append(stage.canvas);
stage.world({
  state: { woken: [] }, actions: {},
  step(s, input, dt) {
    if (input.pointer.pressed) { const f = space.find(input.pointer.x, input.pointer.y); if (f?.place.asleep && !s.woken.includes(f.place.name)) { f.place.asleep.from = f.at; s.woken.push(f.place.name); } }
    for (const p of rooms) if (p.asleep && s.woken.includes(p.name)) { p.asleep.awake += dt * 4; if (p.asleep.awake > 9) p.asleep = null; }
  },
  report: (s) => ({ woken: s.woken, awake: rooms.map((p) => p.asleep?.awake ?? -1) }),
});
Object.assign(window, { stage, space, rooms, ready: true });
