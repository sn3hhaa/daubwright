import { blob, curve, ellipse, film, keys, limb, rect } from "./engine/index.js";
import { hand } from "./engine/hand.js";

// One world, one camera. The cast is what is drawn, each thing painted once on its own sheet; the story is what happens when.
//   capture.mjs my-film --rough --sheet out/rough.png    flat, in seconds: get the movement and the cuts right here first
//   capture.mjs my-film --joins out/joins.png --rough    every cut, a quarter second at a time
//   capture.mjs my-film --out out/film.mp4               painted; what has not changed is not painted again
const W = 1280, H = 720, WORLD = { w: 2000, h: 720 }, GROUND = 600, SECONDS = 9, CUTS = [4];
const FUR = ["#7d5236", "#93643f", "#69442f"], LINE = "#3a2118";

const cast = {
  shore: { w: WORLD.w, h: WORLD.h, paint(s, h) {
    h.ground(s, rect(-30, -30, 2060, 400), ["#2f4667", "#40597a", "#6c6f8c", "#263a58"], { seed: "sky", angle: -0.15 });
    h.ground(s, rect(-30, 350, 2060, 170), ["#28505f", "#356877", "#1f414f"], { seed: "sea", angle: 0.02 });
    h.ground(s, blob([[-30, 480, 1], [700, 462], [2030, 486, 1], [2030, 750, 1], [-30, 750, 1]]), ["#8a7468", "#a08674", "#75625c"], { seed: "sand", angle: 0.04 });
  } },
  reeds: { w: 300, h: 420, anchor: [150, 400], paint(s, h) { h.thing(s, [0, 1, 2, 3, 4, 5].map((i) => limb([[60 + i * 34, 410], [66 + i * 30, 240], [30 + i * 48, 70 + (i % 3) * 50]], [15, 12, 3])), ["#1d2d33", "#263b3d"], { seed: "reeds", angle: 1.5 }); } },
  // The bear is a few drawings on joints: each is painted straight, and turns about its anchor.
  body: { w: 240, h: 280, anchor: [120, 240], paint(s, h) { h.subject(s, blob([[120, 14], [186, 60], [214, 160], [186, 256], [120, 270], [52, 256], [30, 160], [62, 56]]), { color: FUR, line: LINE, seed: "body" }); } },
  head: { w: 220, h: 200, anchor: [92, 150], paint(s, h) {
    h.subject(s, [ellipse(56, 48, 24, 24), ellipse(122, 40, 24, 24)], { color: FUR, line: LINE, seed: "ears" });
    h.subject(s, blob([[92, 24], [150, 50], [204, 98], [198, 130], [150, 148], [84, 164], [32, 126], [36, 62]]), { color: FUR, line: LINE, seed: "head" });
    s.dabs([[138, 84]], { color: "#1a1210", size: 14, tooth: 0.1, seed: "eye" }); s.dabs([[200, 102]], { color: "#1a1210", size: 21, tooth: 0.1, seed: "nose" });
    s.stroke(curve([[192, 126], [170, 138], [150, 132]]), { color: LINE, width: 5, seed: "mouth" });
  } },
  leg: { w: 100, h: 150, anchor: [44, 20], paint(s, h) { h.subject(s, blob([[14, 20], [44, 6], [74, 20], [68, 104], [92, 124], [86, 142], [20, 142], [16, 100]]), { color: FUR, line: LINE, seed: "leg" }); } },
  arm: { w: 70, h: 150, anchor: [35, 22], paint(s, h) { h.subject(s, limb([[35, 22], [33, 80], [37, 128]], [50, 40, 38]), { color: FUR, line: LINE, seed: "arm" }); } },
  lantern: { w: 90, h: 130, anchor: [45, 10], paint(s, h) { s.stroke(curve([[22, 44], [45, 8], [68, 44]]), { color: LINE, width: 6, seed: "handle" }); h.thing(s, rect(20, 44, 50, 66), ["#ffe08a", "#ffc65a"], { seed: "glass" }); h.thing(s, [rect(14, 36, 62, 12), rect(12, 106, 66, 14)], ["#5a4038", "#6b4d42"], { seed: "brass" }); } },
  glow: { w: 500, h: 500, anchor: [250, 250], paint(s, h) { h.light(s, ellipse(250, 250, 120, 120), "#ffb858", { seed: "glow", soft: 90 }); } },
  // Params make another painting of the same thing: two here, wings up and wings down.
  moth: { w: 90, h: 80, anchor: [45, 46], paint(s, h, { up }) { h.thing(s, up ? [blob([[45, 48], [10, 6], [34, 2]]), blob([[45, 48], [80, 6], [56, 2]])] : [blob([[45, 44], [4, 50], [16, 72]]), blob([[45, 44], [86, 50], [74, 72]])], ["#fff2d2", "#f1d9ad"], { seed: "wings" }); h.thing(s, ellipse(45, 48, 6, 14), ["#c79a68"], { seed: "moth" }); } },
};

// He walks right until 3.6 s, stands, and lifts the lantern: every shot looks at the same bear on the same shore.
const bearX = (t) => keys(t, [[0, 260], [3.6, 1240, "linear"], [4, 1270, "out"]]), STEP = 150;

function story({ t, now, put, group, where, shadows, dark }) {
  const x = bearX(t), walk = keys(t, [[3.5, 1], [4, 0]]), pace = (x / STEP) * Math.PI, lift = keys(t, [[4.5, 0], [5.5, 1]]), breath = Math.sin(t * 2.4) * 2;
  put("shore");
  shadows({ lean: -0.7, fall: 0.3, opacity: 0.4 });
  let hook = [0, 0];
  group({ x, y: GROUND, casts: true }, () => {
    const hip = -124 - Math.abs(Math.sin(pace)) * 8 * walk, legs = [Math.sin(pace), -Math.sin(pace)].map((v) => v * 0.45 * walk);
    put("leg", { x: 26, y: hip, rotation: legs[0] });
    put("body", { x: 0, y: hip + 24 + breath, rotation: 0.05 * walk });
    put("leg", { x: -26, y: hip, rotation: legs[1] });
    put("head", { x: 24, y: hip - 190 + breath, rotation: Math.sin(pace * 2) * 0.03 * walk - lift * 0.16 });
    // A group in a group is a joint: what is put at the hand stays in the hand.
    group({ x: 34, y: hip - 140 + breath, rotation: -0.7 - lift * 1.1 - legs[0] * 0.3 }, () => { put("arm"); hook = where([2, 110]); });
  });
  const light = [hook[0], hook[1] + 76];
  for (const [i, at] of [420, 980, 1620].entries()) group({ parallax: 1.25 }, () => put("reeds", { x: at, y: 740, rotation: Math.sin(t * 1.3 + i * 2) * 0.03 }));
  dark({ color: "#101a33", opacity: 0.5, lights: [[light[0], light[1], 330]] });
  put("glow", { x: light[0], y: light[1], light: true, opacity: 0.6 + 0.08 * Math.sin(now * 9) });
  put("lantern", { x: hook[0], y: hook[1], rotation: Math.sin(t * 3.2) * 0.08 });
  // The moth comes in from the right in shot 1, so that we know it in shot 2.
  const near = keys(t, [[2, 0], [5.6, 1]]), a = t * 3.1, moth = [light[0] + 620 * (1 - near) + Math.cos(a) * 105, light[1] - 190 * (1 - near) + Math.sin(a) * 58];
  put("moth", { x: moth[0], y: moth[1], rotation: Math.sin(a) * 0.3 }, { up: Math.floor(t * 12) % 2 === 0 });
}

// Shot 1 follows him. Shot 2 is the same moment from near by, on the lantern; then it draws back and lets them be.
const camera = (now) => now < CUTS[0] ? { x: bearX(now) + 130, y: 360, zoom: 1.05 } : { x: keys(now, [[6.6, 1370], [9, 1330]]), y: keys(now, [[4, 390], [5.5, 330], [6.6, 330], [9, 360]]), zoom: keys(now, [[6.6, 1.9], [9, 1.02]]) };

film({ width: W, height: H, seconds: SECONDS, seed: "my-film", world: WORLD, cuts: CUTS, hand, cast, story, camera });
