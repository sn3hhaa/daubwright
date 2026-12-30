// Who lives here: the night watchman, painted from every side, and the small creatures, painted once and turned to face us.
import { blob, camera, curve, ellipse, limb, makeRng, union } from "./engine/index.js";

const RUSSET = "#7c2f25";

export function cast(space, { h, many }) {
  // The watchman: a coat too long for him, a nightcap with a tail, a lantern held out in front.
  const pose = (swing) => (s, yaw) => {
    const at = camera({ px: 190, py: 424, scale: 262, yaw, pitch: 0.08 }), front = Math.sin(yaw), side = Math.cos(yaw), bob = Math.abs(swing) * 0.015;
    const feet = [-0.09, 0.09].map((z) => limb([at(swing * Math.sign(z) * 0.1 - 0.02, 0.1, z), at(swing * Math.sign(z) * 0.13 + 0.08, 0.035, z)], [40, 30]));
    s.wash(feet, { color: ["#5b3b34", "#7a5142"], opacity: 1, seed: "feet" });
    const arm = limb([at(0.03, 0.83 + bob, -0.09), at(0.11, 0.69 + bob, -0.2), at(0.2, 0.72 + bob, -0.31)], [36, 30, 21]);
    const lamp = at(0.21, 0.56 + bob, -0.34), lantern = () => {
      h.rub(s, ellipse(lamp[0], lamp[1] + 6, 58, 58), "#ffdf8e", { seed: "halo", press: 0.4, film: 0.5, width: 9 });
      s.stroke(curve([[lamp[0] - 14, lamp[1] - 16], [lamp[0], lamp[1] - 38], [lamp[0] + 14, lamp[1] - 16]]), { color: RUSSET, width: 6, tooth: 0.3, seed: "handle" });
      s.wash(blob([[lamp[0] - 20, lamp[1] - 16], [lamp[0] + 20, lamp[1] - 16], [lamp[0] + 24, lamp[1] + 28], [lamp[0] - 24, lamp[1] + 28]]), { color: ["#ffe28f", "#f9bd4b"], opacity: 1, seed: "lamp" });
      s.stroke([curve([[lamp[0] - 24, lamp[1] - 16], [lamp[0] + 24, lamp[1] - 17]]), curve([[lamp[0] - 27, lamp[1] + 30], [lamp[0] + 27, lamp[1] + 29]])], { color: RUSSET, width: 8, tooth: 0.3, seed: "rims" });
    };
    const reach = () => h.subject(s, arm, { color: ["#efdfc2", "#e2cba4"], line: RUSSET, width: 6, free: 0.6, seed: "arm", open: ellipse(...at(0.02, 0.83, -0.09), 22, 20) });
    if (front < -0.1) { lantern(); reach(); }
    const foot = at(0, 0, 0)[0], rung = (y, wide, sway = 0) => [foot + wide * 262 + sway, at(0, y + bob, 0)[1]], skew = swing * side * 9;
    const coat = blob([rung(0.05, -0.23, -skew), rung(0.45, -0.165), rung(0.86, -0.115), rung(0.99, 0), rung(0.86, 0.115), rung(0.45, 0.165), rung(0.05, 0.235, -skew), rung(0.025, 0.02)]);
    h.subject(s, coat, { color: ["#f3e6cb", "#e6d1ab"], line: RUSSET, width: 7, free: 0.8, seed: "coat", shade: limb([rung(0.74, side >= 0 ? -0.07 : 0.07), rung(0.1, side >= 0 ? -0.15 : 0.15)], [26, 58]) });
    if (front > 0.25) s.dabs([0.72, 0.54, 0.36].map((y) => at(0.16, y, 0.02)), { color: RUSSET, size: 8, squash: 0.95, seed: "buttons" });
    const face = ellipse(...at(0.025, 1.13 + bob, 0), 33, 37);
    h.subject(s, face, { color: ["#c78659", "#d99c6d"], line: RUSSET, width: 6, free: 0.4, light: false, seed: "face" });
    const [cx, cy] = at(0, 1.205 + bob, 0), back = Math.abs(side) < 0.5 ? -0.75 : -side;
    const cap = union([blob([[cx - 38, cy + 6], [cx - 31, cy - 24], [cx - 6, cy - 40], [cx + 24, cy - 29], [cx + 37, cy + 3], [cx, cy + 10]]), limb([[cx - 2 + back * 6, cy - 24], [cx + back * 36, cy - 22], [cx + back * 54, cy + 14], [cx + back * 58, cy + 52]], [38, 28, 17, 6])]);
    h.subject(s, cap, { color: ["#c98a2e", "#d9a648"], line: RUSSET, width: 6, free: 0.7, seed: "cap", light: "#f7dc97" });
    s.stroke(limb([[cx - 35, cy + 5], [cx, cy + 10], [cx + 35, cy + 2]], [3, 3, 3]), { color: "#b5672c", width: 9, tooth: 0.4, seed: "brim" });
    if (front > -0.3) {
      const eyes = [-0.05, 0.05].filter((z) => front > 0.3 || z * Math.sign(side || 1) > 0).map((z) => at(0.12, 1.115 + bob, z));
      s.dabs(eyes, { color: "#3d1d1a", size: 7, squash: 0.95, seed: "eyes" });
      s.dabs([at(0.1, 1.07 + bob, -0.075), at(0.1, 1.07 + bob, 0.075)].slice(front > 0.4 ? 0 : side > 0 ? 1 : 0, front > 0.4 || side > 0 ? 2 : 1), { color: "#b9694b", size: 9, seed: "cheeks" });
    }
    if (front >= -0.1) { lantern(); reach(); }
  };
  const hero = space.figure({ name: "watchman", w: 380, h: 440, tall: 2, anchor: [190, 424], poses: { stand: pose(0), left: pose(1), right: pose(-1) } });

  // Soot moths: shut, half, open. Darker than the lamplight they love, with pale chalk on the wings.
  const moth = [0.25, 0.7, 1].map((open, i) => space.paint("moth" + i, { w: 200, h: 160 }, (s) => {
    const wing = (d) => blob([[100, 84], [100 + d * 34 * open, 34], [100 + d * 84 * open, 22], [100 + d * 88 * open, 66], [100 + d * 50 * open, 92], [100 + d * 58 * open, 124], [100 + d * 22 * open, 120]]);
    h.thing(s, [wing(-1), wing(1)], ["#5a4a52", "#7b6260", "#463a49"], { seed: "wings", light: "#d9c3a4" });
    s.dabs([[100 - 52 * open, 56], [100 + 54 * open, 55]], { color: "#f1c877", size: 17, seed: "spots" });
    s.wash(limb([[100, 60], [100, 112]], [20, 13]), { color: ["#e8d6b6", "#cdb48f"], opacity: 1, seed: "body" });
    s.stroke([curve([[97, 60], [88, 40], [76, 34]]), curve([[103, 60], [113, 41], [124, 36]])], { color: "#463a49", width: 4, seed: "feelers" });
    s.dabs([[95, 64], [105, 64]], { color: "#2c1f27", size: 7, squash: 0.95, seed: "eyes" });
  }));

  // Puddle hares: ears like reeds, wet and slate blue. Sitting, leaping, diving, and only the ears above the water.
  const HB = "#25415a", wet = ["#c9d6d8", "#aebfc6"], ear = (x, y, a, l = 74) => limb([[x, y], [x + Math.sin(a) * l * 0.55, y - Math.cos(a) * l * 0.55], [x + Math.sin(a) * l, y - Math.cos(a) * l]], [15, 23, 7]);
  const hare = {
    sit: space.paint("hare-sit", { w: 220, h: 260 }, (s) => {
      h.subject(s, union([blob([[56, 238], [48, 184], [76, 146], [122, 140], [158, 180], [168, 238], [110, 246]]), ellipse(134, 122, 38, 32), ear(120, 100, -0.28, 88), ear(142, 98, 0.12, 92)]), { color: wet, line: HB, width: 6, seed: "sit", shade: blob([[60, 180], [96, 170], [92, 240], [54, 240]]) });
      s.dabs([[148, 118]], { color: HB, size: 11, squash: 0.95, seed: "eye" }); s.dabs([[168, 129]], { color: "#c77c5c", size: 10, seed: "nose" }); h.rub(s, ellipse(66, 226, 17, 15), "#fbf6ea", { seed: "tail", press: 0.9 });
    }),
    leap: space.paint("hare-leap", { w: 300, h: 220 }, (s) => {
      h.subject(s, union([limb([[74, 146], [140, 108], [208, 104]], [62, 76, 48]), ellipse(226, 88, 34, 28), ear(208, 74, -1.25, 82), ear(222, 66, -0.95, 86), limb([[82, 160], [44, 182], [14, 186]], [38, 22, 14]), limb([[200, 118], [246, 140], [284, 136]], [30, 18, 12])]), { color: wet, line: HB, width: 6, seed: "leap", shade: blob([[70, 150], [150, 140], [190, 132], [130, 160], [80, 176]]) });
      s.dabs([[238, 84]], { color: HB, size: 11, squash: 0.95, seed: "eye" }); h.rub(s, ellipse(56, 136, 16, 14), "#fbf6ea", { seed: "tail", press: 0.9 });
    }),
    ears: space.paint("hare-ears", { w: 220, h: 200 }, (s) => {
      h.subject(s, union([blob([[70, 196, 1], [74, 158], [110, 134], [146, 158], [150, 196, 1]]), ear(94, 146, -0.32, 106), ear(126, 146, 0.24, 108)]), { color: wet, line: HB, width: 6, seed: "ears", light: false });
      s.dabs([[94, 166], [128, 166]], { color: HB, size: 12, squash: 0.95, seed: "eyes" }); s.dabs([[111, 178]], { color: "#c77c5c", size: 11, seed: "nose" });
      s.stroke([curve([[40, 192], [110, 199], [182, 190]]), curve([[58, 184], [70, 189]])], { color: "#eef3f0", width: 6, tooth: 0.7, seed: "ring" });
    }),
  };

  // Button mice: a bead of a body, a button on the back, a thread for a tail.
  const mouse = many("mouse", { w: 200, h: 130 }, [["#d7574a", 0], ["#e9b949", 1], ["#6f9aa8", 0], ["#d7574a", 1]], (s, [button, step]) => {
    s.stroke(curve([[52, 92], [30, 84], [24, 62], [8, 58]]), { color: button, width: 5, tooth: 0.4, seed: "thread" });
    s.wash([[72, 104 + step * 4], [124, 108 - step * 4]].map(([x, y]) => ellipse(x + step * 7, y, 12, 8)), { color: "#b98d80", opacity: 1, seed: "feet" });
    h.subject(s, union([limb([[56, 86], [100, 74], [146, 86], [172, 96]], [44, 62, 46, 12]), ellipse(124, 54, 17, 18)]), { color: ["#f2e4d2", "#e0c8b4"], line: "#5d2b46", width: 5, free: 0.6, seed: "mouse" });
    s.wash(ellipse(88, 66, 21, 17), { color: [button, button], opacity: 1, family: 0.1, seed: "button" }); s.dabs([[82, 65], [94, 66]], { color: "#5d2b46", size: 6, squash: 0.95, seed: "holes" });
    s.dabs([[150, 82]], { color: "#3a1b2c", size: 9, squash: 0.95, seed: "eye" }); s.dabs([[173, 95]], { color: "#d7574a", size: 9, seed: "nose" });
  });
  return { hero, moth, hare, mouse };
}
