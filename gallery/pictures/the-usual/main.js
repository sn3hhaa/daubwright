import { blob, brush, createStage, curve, drawn, ellipse, hand, limb, makeRng, model, poly, resample, union } from "./shared.js";
const W = 1200, H = 1500, s = await createStage({ width: W, height: H, seed: "the usual", paper: "#f6ead4" }), h = hand(s), bare = h.bare({ amount: 0.8, seed: "torn b" });
const r = makeRng("shop"), full = poly([[-30, -30], [W + 30, -30], [W + 30, H + 30], [-30, H + 30]]);
// a small shop, mid-morning: pistachio above, bottle green below
h.ground(s, poly([[-30, -30], [W + 30, -30], [W + 30, 1010], [-30, 1010]]), ["#b9d2a4", "#cfe0b6", "#9fc094", "#e0e8c0"], { seed: "wall", angle: 1.35, busy: 0.35, chalk: 0.4, without: bare });
brush(s, poly([[-30, -30], [W + 30, -30], [W + 30, 1010], [-30, 1010]]), ["#dfeac2", "#97bb90", "#c6dbae", "#eef0cc"], { seed: "wall strokes", n: 60, len: [180, 440], wid: [22, 66], angle: 1.35, jitter: 0.16, dry: 0.5, taper: true, opacity: 0.75, without: bare });
s.wash(blob([[640, -40], [1260, -40], [1260, 620], [980, 760], [620, 420]]), { color: ["#fff3c0", "#ffe7a0"], soft: 100, opacity: 0.6, patches: 0, family: 0, seed: "window light" });
const low = poly([[-30, 1000], [W + 30, 990], [W + 30, H + 30], [-30, H + 30]]);
h.ground(s, low, ["#1f5a48", "#2a6e54", "#17463c", "#3a8060"], { seed: "dado", angle: 1.5, busy: 0.6, chalk: 0.5, without: bare });
brush(s, low, ["#3f8c68", "#123c34", "#2a6e54", "#5aa07a"], { seed: "dado strokes", n: 50, len: [120, 320], wid: [14, 40], angle: 1.5, jitter: 0.08, dry: 0.45, taper: true, without: bare });
s.wash(limb([[-20, 1004], [600, 1000], [1220, 992]], [22, 26, 22]), { color: ["#f0dca8", "#d8bc80"], patches: 0.4, pooling: 0.5, dry: 0.15, seed: "rail" });
// the pole
const pole = blob([[66, 560, 1], [146, 556, 1], [150, 900, 1], [70, 904, 1]]);
s.wash(pole, { color: ["#fff8ea", "#ece2d6"], patches: 0.4, pooling: 0.5, seed: "pole" });
s.wash([0, 1, 2, 3].map((i) => limb([[50, 640 + i * 86], [166, 580 + i * 86]], [27, 27])), { color: ["#d8382c", "#ee5636"], patches: 0.3, pooling: 0.4, within: pole, seed: "red turn" });
s.wash([0, 1, 2, 3].map((i) => limb([[50, 682 + i * 86], [166, 622 + i * 86]], [16, 16])), { color: ["#2c4c8c", "#3c62a4"], patches: 0.3, within: pole, seed: "blue turn" });
s.wash([limb([[52, 548], [160, 542]], [34, 34]), limb([[56, 914], [164, 908]], [34, 34]), ellipse(106, 516, 26, 24)], { color: ["#c8902c", "#e0ac48"], patches: 0.4, pooling: 0.5, seed: "brass" });

// ---- octopus
const oct = ["#f0603c", "#ff7a4c", "#d84636"], oS = ["#ff9a68", "#c83a38", "#ff7a4c", "#ffb486", "#e2523a"], od = "#7c1c3c";
const arm = (pts, w, id, flip = 1) => {
  const a = limb(pts, w); s.wash({ closed: true, pts: a.pts.map(([x, y]) => [x + 16, y + 20]) }, { color: "#2c4a40", soft: 14, opacity: 0.32, patches: 0, seed: id + "cast" });
  const line = resample(curve(pts), 6).pts, at = (x, y) => { let b = 1e9, k = 1; for (let i = 1; i < line.length; i += 2) { const d = (line[i][0] - x) ** 2 + (line[i][1] - y) ** 2; if (d < b) { b = d; k = i; } } return Math.atan2(line[k][1] - line[k - 1][1], line[k][0] - line[k - 1][0]); };
  model(s, h, a, { coat: oct, strokes: oS, taper: true, n: 34, len: [50, 130], wid: [9, 22], angle: at, seed: id });
  const cups = []; let i = Math.round(line.length * 0.2); while (i < line.length - 3) { const t = i / line.length, ww = w[Math.min(w.length - 1, Math.round(t * (w.length - 1)))], [x, y] = line[i], g = Math.atan2(line[i + 1][1] - line[i - 1][1], line[i + 1][0] - line[i - 1][0]); cups.push([x - Math.sin(g) * ww * 0.3 * flip, y + Math.cos(g) * ww * 0.3 * flip, ww * 0.15 + 2, g]); i += Math.max(3, Math.round(ww * 0.075)); }
  s.wash(cups.map(([x, y, k, g]) => ellipse(x, y, k, k * 0.75, g)), { color: ["#ffd8bc", "#ffc4a4"], patches: 0, wobble: 1, seed: id + "cups" }); s.dabs(cups.map(([x, y]) => [x, y]), { color: "#c84a48", size: 6, tooth: 0.1, seed: id + "cup holes" });
  drawn(s, a, od, { width: 4.5, breaks: 0.45, slip: 4, seed: id + "line" });
};
const steel = ["#e8eef0", "#b4c4cc"], dark = "#2a3448";
// tools that sit behind the arms that hold them
s.wash([limb([[176, 1040], [210, 1240], [236, 1440]], [15, 15, 15])], { color: ["#c08a48", "#a06c34"], patches: 0.2, seed: "broom" });
s.wash(blob([[196, 1410], [276, 1400], [310, 1520, 1], [180, 1520, 1]]), { color: ["#e8b84a", "#c8902c"], patches: 0.5, pooling: 0.4, seed: "bristles" });
arm([[520, 620], [330, 720], [170, 900], [90, 1080], [160, 1210], [236, 1180]], [104, 86, 66, 48, 34, 16], "broom arm");
arm([[690, 620], [880, 720], [1040, 880], [1120, 1040], [1060, 1170], [980, 1150]], [104, 86, 66, 48, 34, 16], "tea arm", -1);
s.wash([poly([[894, 1096], [990, 1092], [976, 1166], [908, 1168]], { round: 14 })], { color: ["#fff6e4", "#e8dcd0"], patches: 0.3, pooling: 0.5, seed: "cup" }); s.contour(ellipse(888, 1128, 16, 20), { color: "#d8c8bc", width: 9, vary: 0.3, tooth: 0.2, breaks: 0, seed: "handle" }); s.wash(ellipse(942, 1096, 42, 9), { color: "#8a4a24", patches: 0, seed: "tea" });
h.loose(s, [curve([[930, 1078], [918, 1040], [944, 1010], [930, 970]]), curve([[956, 1076], [968, 1046], [952, 1022]])], "#fffaf0", { seed: "steam", width: 7, press: 0.6 });
arm([[520, 590], [360, 560], [220, 460], [190, 320], [270, 262]], [98, 80, 60, 42, 18], "spray arm");
s.wash([poly([[262, 196], [340, 190], [350, 320], [258, 326]], { round: 18 })], { color: ["#5ab0c0", "#8cd0d4"], patches: 0.5, pooling: 0.6, mottle: 1, seed: "bottle" }); s.wash([poly([[282, 150], [322, 148], [324, 194], [282, 196]]), poly([[276, 134], [372, 128], [372, 152], [280, 158]]), limb([[300, 160], [272, 184]], [9, 7])], { color: [dark, "#3a4660"], patches: 0, seed: "nozzle" });
s.wash(limb([[232, 270], [296, 284], [356, 262]], [26, 26, 14]), { color: oct, patches: 0.2, seed: "spray grip" });
s.dabs(Array.from({ length: 20 }, () => { const t = r(); return [392 + t * 130, 146 + (r() - 0.35) * t * 150 + t * 40]; }), { color: "#ffffff", size: [4, 10], tooth: 0.3, seed: "mist" });
arm([[690, 590], [850, 560], [990, 460], [1020, 320], [930, 270]], [98, 80, 60, 42, 18], "mirror arm", -1);
s.wash([limb([[930, 300], [936, 226]], [20, 16]), ellipse(940, 150, 86, 92)], { color: ["#c8902c", "#e0ac48"], patches: 0.4, pooling: 0.5, seed: "mirror frame" }); const glass = ellipse(940, 150, 68, 74); s.wash(glass, { color: ["#cfe6e4", "#a8d0d4"], patches: 0.4, seed: "mirror" });
s.wash([ellipse(940, 176, 48, 46)], { color: ["#c8741e", "#e0922c"], patches: 0.4, within: glass, seed: "back of his head" }); s.wash([ellipse(910, 134, 13, 9), ellipse(940, 126, 14, 9), ellipse(970, 134, 13, 9)], { color: "#f07a9c", patches: 0, seed: "curlers from behind" }); s.stroke(curve([[898, 116], [920, 100]]), { color: "#ffffff", width: 9, tooth: 0.6, seed: "mirror glint" });
s.wash(limb([[980, 288], [930, 290], [896, 266]], [26, 24, 12]), { color: oct, patches: 0.2, seed: "mirror grip" });

arm([[540, 640], [330, 650], [210, 740], [240, 850], [330, 858]], [92, 74, 56, 38, 16], "comb arm");
arm([[668, 640], [880, 650], [1000, 740], [980, 850], [890, 860]], [92, 74, 56, 38, 16], "scissor arm", -1);
// the head: calm, professional
const head = blob([[470, 640], [452, 540], [410, 440], [396, 310], [440, 180], [530, 104], [620, 92], [712, 118], [790, 200], [816, 320], [796, 440], [756, 540], [740, 640], [680, 700], [600, 716], [524, 700]]);
s.wash({ closed: true, pts: head.pts.map(([x, y]) => [x + 22, y + 26]) }, { color: "#2c4a40", soft: 22, opacity: 0.35, patches: 0, seed: "head cast" });
model(s, h, head, { coat: oct, strokes: oS, taper: true, n: 90, len: [80, 190], wid: [14, 34], angle: (x, y) => 1.57 + (x - 605) / 420, lit: blob([[620, 120], [720, 150], [780, 260], [760, 360], [690, 240]]), light: "#ffe0b0", shade: blob([[410, 300], [470, 560], [480, 660], [540, 690], [500, 520], [440, 420]]), dark: od, seed: "head" });
s.wash([[500, 200, 26], [560, 160, 15], [460, 290, 18], [530, 270, 12], [660, 200, 16], [736, 330, 14]].map(([x, y, k]) => ellipse(x, y, k, k * 0.8, 0.4)), { color: "#c83a38", patches: 0, opacity: 0.6, rough: 0.5, wobble: 3, seed: "spots" });
drawn(s, head, od, { width: 5, breaks: 0.45, seed: "head line", without: blob([[460, 640], [760, 640], [760, 740], [460, 740]]) });
[[520, 1], [688, -1]].forEach(([x, m], i) => {
  s.wash(ellipse(x, 500, 47, 42), { color: ["#ff9a68", "#ffb486"], patches: 0.2, pooling: 0.4, seed: "brow" + i });
  s.wash(ellipse(x, 508, 35, 29), { color: "#fff4d4", patches: 0, wobble: 0.8, rough: 0, seed: "eye" + i });
  s.wash(poly([[x - 24, 510], [x + 24, 510], [x + 22, 526], [x - 22, 526]], { round: 6 }), { color: "#241228", patches: 0, wobble: 0.6, rough: 0, seed: "pupil, looking down" + i });
  s.wash(blob([[x - 42, 506], [x - 26, 470], [x + 26, 470], [x + 42, 506], [x, 500]]), { color: ["#f0603c", "#d84636"], patches: 0.2, wobble: 1, seed: "lid" + i });
  s.stroke(curve([[x - 40, 507], [x, 500], [x + 40, 507]]), { color: od, width: 6, tooth: 0.2, seed: "lid line" + i });
});
// a neat moustache of his own
s.wash([limb([[604, 596], [560, 584], [512, 602], [490, 588]], [12, 26, 16, 3]), limb([[604, 596], [650, 584], [698, 602], [720, 588]], [12, 26, 16, 3])], { color: ["#3a1a30", "#54263e"], patches: 0.2, wobble: 1.4, seed: "moustache" });

// ---- the customer
const mx = 604, my = 930, mane = blob(Array.from({ length: 34 }, (_, i) => { const a = (i / 34) * Math.PI * 2, k = i % 2 ? 0.9 : 1.04 + 0.05 * Math.sin(i * 2.3); return [mx + Math.cos(a) * 262 * k, my + Math.sin(a) * 236 * k]; }));
const cape = blob([[446, 1106], [600, 1070], [760, 1106], [880, 1190], [950, 1330], [990, 1530, 1], [216, 1530, 1], [256, 1330], [326, 1190]]);
model(s, h, cape, { coat: ["#fff6e4", "#ece0d8", "#fffaf0"], strokes: ["#ffffff", "#dccfd4", "#fff0d4", "#c8c4d8"], taper: true, n: 60, len: [110, 260], wid: [16, 38], angle: (x) => 1.57 - (x - 604) / 900, shade: blob([[250, 1340], [340, 1200], [420, 1140], [380, 1320], [340, 1520], [220, 1520]]), dark: "#7a78a4", seed: "cape" });
s.wash([-0.95, -0.62, -0.3, 0, 0.3, 0.62, 0.95].map((k) => limb([[604 + k * 130, 1096], [604 + k * 270, 1280], [604 + k * 372, 1530]], [9, 20, 28])), { color: ["#3c74a8", "#2c5c94", "#5a90bc"], patches: 0.4, pooling: 0.5, dry: 0.2, within: cape, seed: "stripes" });
drawn(s, cape, "#54486c", { width: 4.5, breaks: 0.45, seed: "cape line" });
arm([[450, 1000], [330, 1090], [326, 1180], [400, 1226], [478, 1204], [474, 1160]], [70, 58, 48, 36, 24, 11], "left hand on the shoulder");
arm([[758, 1000], [878, 1090], [882, 1180], [808, 1226], [730, 1204], [734, 1160]], [70, 58, 48, 36, 24, 11], "right hand on the shoulder", -1);
s.wash({ closed: true, pts: mane.pts.map(([x, y]) => [x + 10, y - 18]) }, { color: "#54203a", soft: 22, opacity: 0.45, patches: 0, seed: "mane cast" });
model(s, h, mane, { coat: ["#b8621c", "#d07e26", "#9c4c1c"], strokes: ["#e89a34", "#8c401c", "#f4b44c", "#c06a20", "#74321c"], taper: true, n: 170, len: [80, 170], wid: [11, 27], angle: (x, y) => Math.atan2(y - my, x - mx), dry: 0.3, seed: "mane" });
drawn(s, mane, "#5a2418", { width: 4.5, breaks: 0.5, seed: "mane line" });
const face = union([blob([[472, 860], [506, 800], [604, 780], [702, 800], [738, 860], [730, 950], [690, 1020], [640, 1064], [604, 1072], [568, 1064], [518, 1020], [478, 950]]), ellipse(470, 818, 36, 33), ellipse(740, 818, 36, 33)], { smooth: 2 });
model(s, h, face, { coat: ["#eeae48", "#f6c264", "#dc9434"], strokes: ["#ffd98a", "#d88c2c", "#f6c264", "#ffe6a8"], taper: true, n: 50, len: [40, 110], wid: [10, 22], angle: (x, y) => (y < 900 ? 1.57 + (x - 604) / 260 : 1.2 * Math.sign(604 - x) + 1.57), lit: blob([[540, 810], [660, 806], [650, 850], [560, 850]]), light: "#fff0b8", seed: "face" });
s.wash([ellipse(470, 820, 18, 17), ellipse(740, 820, 18, 17)], { color: "#a8502c", patches: 0, seed: "ears" });
s.wash(blob([[572, 850], [636, 850], [644, 930], [660, 968], [548, 968], [564, 930]]), { color: ["#ffd98a", "#f6c264"], patches: 0.3, pooling: 0.2, seed: "bridge" });
s.wash([ellipse(562, 1004, 54, 42, 0.15), ellipse(646, 1004, 54, 42, -0.15), ellipse(604, 1044, 36, 26)], { color: ["#fff4dc", "#f4dec0"], patches: 0.3, pooling: 0.4, seed: "muzzle" });
s.wash(blob([[562, 958], [604, 950], [646, 958], [630, 984], [604, 1000], [578, 984]]), { color: ["#a8403c", "#8c3038"], patches: 0.2, pooling: 0.4, seed: "nose" });
s.stroke([curve([[604, 998], [604, 1018]]), curve([[546, 1022], [576, 1032], [604, 1018], [632, 1032], [662, 1022]])], { color: "#5a2020", width: 7, tooth: 0.2, wobble: 1, seed: "mouth" });
s.stroke([curve([[508, 896], [534, 912], [566, 902]]), curve([[700, 896], [674, 912], [642, 902]])], { color: "#4a1c1c", width: 10, tooth: 0.15, seed: "eyes, shut" });
s.dabs([[530, 998], [546, 1010], [528, 1016], [678, 998], [662, 1010], [680, 1016]], { color: "#a8703c", size: 7, tooth: 0.1, seed: "whisker spots" });
// curlers
[[452, 762, -0.75], [520, 716, -0.38], [604, 700, 0], [690, 716, 0.38], [758, 762, 0.75]].forEach(([x, y, a], i) => { const q = Math.cos(a), k = Math.sin(a), P = (u, w) => [x + u * q - w * k, y + u * k + w * q], c = limb([P(-40, 0), P(0, -3), P(40, 0)], [40, 44, 40], { cap: 0 }); s.wash(c, { color: ["#f07a9c", "#ff9cb4", "#d85a84"], patches: 0.5, pooling: 0.6, seed: "curler" + i }); s.stroke([-24, -8, 8, 24].map((u) => curve([P(u, -20), P(u + 3, 0), P(u, 20)])), { color: "#a83464", width: 4, tooth: 0.5, seed: "curler bars" + i }); s.stroke(curve([P(-36, -12), P(30, -14)]), { color: "#ffe0e4", width: 6, tooth: 0.7, seed: "curler light" + i }); });
// the two arms doing the actual work, and two at rest
s.wash([limb([[300, 846], [440, 836]], [20, 17], { cap: 0 }), ...Array.from({ length: 10 }, (_, i) => limb([[318 + i * 12.5, 850], [321 + i * 12.5, 886]], [6, 4]))], { color: [dark, "#3a4660"], patches: 0, wobble: 1, seed: "comb" });
s.wash(limb([[268, 868], [316, 866], [346, 836]], [30, 26, 13]), { color: oct, patches: 0.2, seed: "comb grip" });
s.wash([limb([[872, 850], [800, 822], [742, 790]], [13, 15, 3]), limb([[872, 836], [800, 838], [738, 846]], [13, 15, 3])], { color: steel, patches: 0.2, pooling: 0.4, wobble: 0.8, seed: "blades" }); [[894, 826], [896, 868]].forEach(([x, y], i) => s.contour(ellipse(x, y, 22, 17, i ? 0.4 : -0.4), { color: dark, width: 9, vary: 0.3, tooth: 0.15, breaks: 0, slip: 0.5, wobble: 0.8, seed: "loops" + i })); s.wash(ellipse(806, 831, 6, 6), { color: dark, patches: 0, seed: "pivot" });
s.wash(limb([[950, 872], [904, 870], [884, 840]], [28, 24, 12]), { color: oct, patches: 0.2, seed: "scissor grip" });
// what has come off so far
s.stroke(Array.from({ length: 13 }, (_, i) => { const x = 400 + r() * 420, y = 1270 + r() * 200, a = r() * 6; return curve([[x, y], [x + Math.cos(a) * 14, y + Math.sin(a) * 14], [x + Math.cos(a + 0.9) * 26, y + Math.sin(a + 0.9) * 26]]); }), { color: "#c06a20", width: 8, tooth: 0.4, taper: 0.7, seed: "clippings" });
s.render();
