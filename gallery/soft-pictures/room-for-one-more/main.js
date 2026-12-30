import { along, blob, brush, chalk, place0, coat, createStage, curve, ellipse, fringe, hand, limb, line, makeRng, melt, page, shut, sliver, union, veil } from "./soft.js";
const W = 1200, H = 1500, s = await createStage({ width: W, height: H, seed: "capybara ferry", paper: "#f8efdf" }), h = hand(s), bare = h.bare({ amount: 1, seed: "pond corners" });
const ink = "#6b3f3c", WL = 985;
// morning, laid wet from top to bottom
place0(s, page(W, H), ["#f6e6c4", "#efdcc0", "#e2e4cc", "#f5d6c2", "#d8e0c8"], { seed: "air", angle: -0.16, n: 80, without: bare });
melt(s, [[860, 330, 420, 340, ["#fde9b0", "#fff3d0"], 0.85], [180, 260, 380, 300, ["#cfdccb", "#dbe4d2"], 0.7], [300, 640, 520, 190, ["#f4c6b4", "#f7d5c0"], 0.7], [1020, 700, 420, 150, ["#c8d8ca", "#d9e0ce"], 0.7]], { soft: 90, seed: "dawn" });
melt(s, [[880, 300, 250, 240, ["#fcd7a4", "#fbdcb0"], 0.8]], { soft: 60, seed: "glow" });
s.wash(ellipse(880, 300, 128, 124), { color: ["#ffe9ae", "#ffdf9c", "#fff0c4"], family: 0, patches: 0.4, pooling: 0.6, mottle: 0.4, wobble: 5, rough: 0.5, seed: "sun" });
h.rub(s, ellipse(880, 300, 190, 180), "#fff3cf", { seed: "sun bloom", angle: -0.3, press: 0.45, film: 0.12, width: 15 });
// the far bank, half gone
for (const [y, c, o, k] of [[600, ["#bccdb9", "#cbd6c0"], 0.75, 0], [690, ["#a3bba6", "#b7c9b0"], 0.8, 1]]) s.wash(blob([[-40, y + 30], [120, y - 60 + k * 20], [300, y - 20], [480, y - 80 + k * 60], [700, y - 10], [900, y - 60 + k * 10], [1080, y - 20], [1240, y - 70], [1240, y + 150], [-40, y + 150]]), { color: c, soft: 16 - k * 8, opacity: o, patches: 0.4, mottle: 0.4, family: 0, wobble: 9, seed: "bank" + k });
veil(s, blob([[-40, 560], [600, 500], [1240, 540], [1240, 770], [-40, 780]]), ["#b3c8b2", "#9fb9a4", "#d5dcc4", "#f0cfbc"], { seed: "bank strokes", n: 34, len: [140, 340], wid: [18, 50], opacity: 0.5 });
// water
const water = blob([[-40, 790, 1], [1240, 780, 1], [1240, 1540, 1], [-40, 1540, 1]]);
s.wash(water, { color: ["#c3d3c1", "#d9dcc6", "#aac4b8", "#ecd6c2"], soft: 14, patches: 0.5, mottle: 0.35, variation: 1, family: 0.05, pooling: 0, angle: 0, wobble: 6, seed: "water", without: bare });
veil(s, water, ["#a9c5bb", "#e9d9c0", "#c5d6c4", "#f0cdbb", "#97b7ae"], { seed: "water strokes", n: 90, len: [180, 460], wid: [14, 44], angle: 0, jitter: 0.04, opacity: 0.8, without: bare });
melt(s, [[870, 1330, 230, 150, ["#fbe8b8", "#fdf0cd"], 0.7], [240, 1390, 380, 130, ["#86aaa2", "#9dbcb0"], 0.55], [600, 780, 760, 56, ["#fbf0dc", "#f6e4d2"], 0.9]], { soft: 55, seed: "water pools" });
// her reflection, broken into level strokes
brush(s, blob([[150, 1010], [1050, 1010], [1010, 1160], [820, 1250], [420, 1240], [180, 1130]]), ["#a57f6c", "#b9937a", "#8d8274", "#c7a78c"], { seed: "reflection", n: 74, len: [110, 300], wid: [10, 26], angle: 0, jitter: 0.03, bow: 0.04, dry: 0.4, taper: true, opacity: 0.6, clip: false });
// mother
const body = blob([[372, 1010, 1], [352, 900], [392, 800], [425, 640], [500, 596], [620, 610], [760, 612], [890, 634], [990, 706], [1046, 820], [1060, 930], [1050, 1010, 1]]);
const head = blob([[492, 640], [470, 566], [420, 532], [360, 532], [290, 552], [214, 584], [160, 616], [140, 660], [140, 722], [158, 774], [206, 800], [280, 812], [340, 838], [410, 860], [480, 800]]);
const ears = [blob([[428, 556], [424, 512], [440, 482], [470, 484], [484, 512], [474, 560]]), blob([[382, 540], [376, 508], [388, 484], [408, 486], [418, 512], [414, 540]])];
const all = union([body, head]), flow = along([[150, 690], [300, 660], [430, 660], [560, 720], [800, 720], [980, 780], [1050, 960]], [[180, 780], [330, 810], [420, 880], [600, 900], [900, 900], [1040, 1000]]);
const furB = ["#c0946f", "#b08261", "#cda37d"], hair = ["#d8b08a", "#a87a5a", "#c89a74", "#e4c09c", "#966a50"];
s.wash(ears[1], { color: ["#94685180".slice(0, 7), "#a4765c"], patches: 0, seed: "far ear" });
coat(s, h, all, { base: furB, hair, flow, n: 420, len: [46, 110], wid: [9, 22], op: 0.75, shade: [blob([[350, 900], [480, 870], [700, 930], [1060, 900], [1070, 1020], [350, 1020]]), blob([[190, 790], [330, 800], [470, 840], [440, 930], [350, 880]])], dark: ["#8a5b4a", "#7d5550"], lit: [blob([[500, 640], [760, 606], [960, 670], [1030, 780], [900, 720], [700, 680], [520, 700]]), blob([[170, 612], [300, 550], [440, 530], [470, 570], [330, 590], [190, 640]])], light: "#f8dfb8", seed: "mother" });
coat(s, h, ears[0], { base: ["#a87a5e", "#bb8d6c"], hair: ["#c89a74", "#966a50"], flow: -1.4, n: 10, len: [20, 40], wid: [5, 9], seed: "ear", edge: { len: [8, 16], wid: [3, 6] } });
s.wash(blob([[440, 548], [438, 514], [452, 498], [466, 512], [464, 548]]), { color: "#8a5752", patches: 0, opacity: 0.7, soft: 3, seed: "ear in" });
// her face: heavy muzzle, sleepy lid
s.wash(blob([[140, 640], [170, 612], [214, 612], [236, 650], [232, 720], [206, 760], [160, 762], [142, 716]]), { color: ["#8f6454", "#a1755f"], soft: 18, opacity: 0.55, patches: 0, within: head, seed: "muzzle" });
s.wash(blob([[156, 636], [176, 628], [186, 642], [172, 654], [158, 652]]), { color: "#5a3334", patches: 0, seed: "nostril" });
s.stroke([curve([[150, 730], [186, 748], [240, 744], [276, 726]])], { color: ink, width: 6, tooth: 0.3, taper: 0.7, seed: "mouth" });
s.wash(ellipse(354, 606, 15, 13, 0.1), { color: "#3d2228", patches: 0, seed: "eye" });
s.stroke(curve([[326, 608], [344, 598], [368, 598], [388, 608]]), { color: "#5a3334", width: 9, tooth: 0.15, seed: "lid" });
s.dabs([[359, 606]], { color: "#fbe8cc", size: 5, squash: 0.95, tooth: 0, seed: "eye light" });
h.rub(s, ellipse(300, 690, 44, 28), "#ec9f8a", { seed: "cheek", press: 0.5, film: 0.3, width: 10, within: head });
line(s, all, ink, { seed: "line", breaks: 0.55, without: [ellipse(700, 600, 340, 70), blob([[300, 960], [1100, 960], [1100, 1040], [300, 1040]])] });
// the passengers
const down = ["#f7dc8c", "#f2cd6c", "#fbe8ac"], downH = ["#fdeeb8", "#f4d274", "#e9bb58", "#fff4cf"], dl = "#a8683c";
function duckling(x, y, k, dir, seed, tip = 0) {
  const P = (u, v) => { const a = u * dir * k, b = v * k, q = Math.cos(tip), m = Math.sin(tip); return [x + a * q - b * m, y + a * m + b * q]; }, B = (l) => blob(l.map(([u, v, c]) => (c ? [...P(u, v), c] : P(u, v))));
  const bod = B([[-74, -30], [-88, -52, 1], [-58, -58], [-20, -78], [30, -80], [68, -56], [76, -20], [52, 6], [0, 12], [-50, 6]]), hd = B([[18, -66], [22, -100], [48, -120], [80, -114], [98, -88], [92, -58], [66, -42], [34, -46]]);
  const f = along([P(80, -60), P(0, -50), P(-90, -40)]);
  h.rub(s, ellipse(...P(0, 10), 80 * k, 16 * k), "#7d5146", { seed: seed + "under", angle: 0, press: 0.5, film: 0.5, width: 9, within: all });
  coat(s, h, bod, { base: down, hair: downH, flow: f, op: 0.6, n: 34, len: [16 * k, 40 * k], wid: [5 * k, 11 * k], shade: B([[-80, -14], [0, -10], [76, -20], [60, 20], [-60, 20]]), dark: ["#d9994e", "#cf8c52"], soft: 14, seed: seed + "b", edge: { len: [9, 19], wid: [2.5, 5], step: 6, lean: 0.35, flow: undefined } });
  s.stroke(curve([P(-52, -36), P(-26, -14), P(14, -16), P(30, -36)]), { color: dl, width: 4, tooth: 0.5, taper: 0.8, seed: seed + "wing" });
  coat(s, h, hd, { base: ["#fae39c", "#f6d67c"], hair: downH, flow: f, op: 0.5, n: 16, len: [12 * k, 28 * k], wid: [4 * k, 9 * k], shade: B([[24, -58], [60, -50], [92, -58], [70, -34], [30, -38]]), dark: ["#dda054"], soft: 10, seed: seed + "h", edge: { len: [7, 15], wid: [2, 4.5], step: 6, lean: 0.35, flow: undefined } });
  s.wash(B([[88, -82], [112, -74], [122, -62], [108, -56], [88, -60]]), { color: ["#e58f5c", "#d97a50"], patches: 0, seed: seed + "bill" });
  s.stroke(curve([P(92, -68), P(106, -65), P(118, -62)]), { color: "#a04f3c", width: 2.6, tooth: 0.2, seed: seed + "bill line" });
  shut(s, ...P(68, -82), 22 * k, "#6a3a34", { width: 5, tilt: 0.1 * dir, seed: seed + "eye" });
  h.rub(s, ellipse(...P(62, -62), 12 * k, 8 * k), "#f09a7c", { seed: seed + "cheek", press: 0.5, film: 0.4, width: 6, within: hd });
}
duckling(916, 652, 1.2, 1, "d4", 0.2); duckling(748, 624, 1.24, -1, "d3", 0.02); duckling(596, 644, 1.16, -1, "d2", -0.06);
duckling(318, 546, 0.82, -1, "d5", -0.2);
// where she meets the water, and the mist that comes over it
const r = makeRng("ripples");
s.wash([sliver(700, 1004, 860, 22, r), sliver(250, 1016, 420, 13, r), sliver(980, 1022, 440, 14, r)], { color: ["#f7ecd4", "#e4e4d0"], patches: 0, dry: 0.35, rough: 0.6, seed: "waterline" });
h.rub(s, blob([[300, 975], [700, 990], [1080, 972], [1120, 1020], [700, 1036], [280, 1020]]), "#fff6e2", { seed: "waterline chalk", angle: 0, press: 0.5, film: 0.2, width: 9 });
chalk(s, [curve([[60, 1066], [200, 1050], [360, 1064]]), curve([[120, 1140], [300, 1122], [520, 1142]]), curve([[760, 1090], [930, 1074], [1120, 1094]]), curve([[640, 1200], [860, 1180], [1080, 1204]]), curve([[260, 1290], [420, 1278], [600, 1292]])], "#fff8e8", { seed: "ripples", width: 8 });
melt(s, [[380, 990, 200, 34, ["#f5ead6"], 0.6], [80, 960, 260, 60, ["#fbf1de"], 0.75], [1160, 950, 230, 70, ["#fbf1de"], 0.8], [600, 1420, 700, 60, ["#f3e6d2"], 0.4]], { soft: 50, seed: "mist" });
// light coming along the water to her
s.wash(Array.from({ length: 26 }, (_, i) => sliver(860 + (r() + r() - 1) * 190, 1070 + i * 15, r.range(70, 210), r.range(7, 17), r)), { color: ["#fff0c4", "#fde0ae", "#fff7e0"], patches: 0, dry: 0.3, rough: 0.6, opacity: 0.85, seed: "sun path" });
// reeds
const reeds = [[60, 1420, 40, 980], [96, 1440, 120, 1040], [28, 1430, -10, 1060], [1140, 1450, 1168, 1060], [1176, 1450, 1130, 1130]];
s.stroke(reeds.map(([a, b, c, d]) => curve([[a, b], [(a + c) / 2 - 8, (b + d) / 2], [c, d]])), { color: ["#7f9c84", "#94ad90"], width: 11, tooth: 0.35, taper: 0.8, seed: "reeds" });
s.wash([limb([[40, 990], [34, 930]], [18, 15]), limb([[1168, 1070], [1174, 1016]], [17, 14])], { color: ["#a9795e", "#b98a68"], patches: 0, rough: 0.5, seed: "bulrush" });
h.sweep(s, curve([[560, 200], [820, 170], [1120, 230]]), ["#fff6da", "#f9d9bd"], { seed: "sky chalk", count: 4, spread: 90, press: 0.35 });
s.render();
