// Paints a tiny world, saves its pictures, opens a second one from them and compares.
import { createSpace } from "../../src/space/index.ts";
import * as K from "../../src/index.ts";
let painted = 0;
async function make(prepared) {
  const stage = await K.createStage({ width: 480, height: 300, seed: "saved" }), space = await createSpace(stage, { prepared }), paint = (name, w, h, f) => space.paint(name, { w, h }, (s) => { painted++; f(s); });
  space.ground({ size: [30, 30], height: (x, z) => Math.sin(x * 0.3) * Math.cos(z * 0.3), paint: paint("land", 300, 300, (s) => s.wash(K.rect(-9, -9, 318, 318), { color: ["#6f7f96", "#efe4d2"], opacity: 1 })) });
  space.marks(paint("chalk", 200, 100, (s) => s.hatch(K.ellipse(100, 50, 90, 40), { color: "#fbf6ee" })), [{ x: 0, z: 4, w: 3 }, { x: 2, z: 1, w: 3, angle: 1 }]);
  space.card(paint("post", 100, 200, (s) => { const p = K.rect(30, 10, 40, 184); s.wash(p, { color: "#f89381", opacity: 1 }); s.contour(p, { color: "#0d4b8c" }); }), { x: 1, z: 3, w: 1 });
  space.camera.place([0, 2.5, 10], [0, 0, 0]); stage.render();
  const c = document.createElement("canvas"); c.width = 480; c.height = 300; const x = c.getContext("2d"); x.drawImage(space.canvas, 0, 0);
  return { space, stage, data: x.getImageData(0, 0, 480, 300).data };
}
const a = await make(), saved = await a.space.prepare(); a.stage.dispose(); painted = 0;
const b = await make(saved);
let sum = 0; for (let i = 0; i < a.data.length; i++) sum += Math.abs(a.data[i] - b.data[i]);
window.result = { painted, pictures: Object.keys(saved).length, meanDifference: sum / a.data.length }; window.mistakes = () => {
  const code = (f) => { try { f(); return "none"; } catch (e) { return e.code; } }, p = b.space.paint("dot", { w: 20, h: 20 }, (s) => s.dabs([[10, 10]], { color: "#f89381" }));
  return [code(() => b.space.card(p, { x: 0, z: 0, w: 1, size: 2 })), code(() => b.space.card(p, { x: NaN, z: 0, w: 1 })), code(() => b.space.paint("dot", { w: 9, h: 9 }, () => {})), code(() => b.space.field(p, [{ x: 0, z: 0, width: 1 }])), code(() => { b.space.dispose(); b.space.draw(); })];
};
window.ready = true;
