import { along, blob, brush, chalk, coat, createStage, curve, dew, ellipse, hand, limb, line, melt, page, place0, shut } from "./soft.js";
const W = 1200, H = 1500, s = await createStage({ width: W, height: H, seed: "mouse in a tulip", paper: "#f7f1e2" }), h = hand(s), bare = h.bare({ amount: 1, seed: "garden corner" });
const rose = "#b5606a", mink = "#7a5a58";
// a cool garden before anybody is up
place0(s, page(W, H), ["#cfe4d6", "#dcebd9", "#bfdad0", "#eef0da", "#c9dfe0"], { seed: "air", angle: (x, y) => 1.25 + (x - 600) / 1500, n: 90, wid: [50, 130], without: bare });
melt(s, [[250, 180, 420, 320, ["#fbf3d4", "#f6efcf"], 0.85], [1040, 420, 300, 420, ["#b7d5cc", "#c5dfd2"], 0.6], [150, 1300, 420, 260, ["#9cc3ad", "#aecdb4"], 0.75], [1000, 1360, 440, 260, ["#a7c8b8", "#93baa9"], 0.75]], { soft: 90, seed: "damp" });
// other tulips, still shut and nearly lost
const bud = (x, y, k, c, i) => { s.stroke(curve([[x, y + 90 * k], [x + 12, y + 400 * k], [x - 14, 1540]]), { color: "#8fb79c", width: 20 * k, tooth: 0.2, taper: 0.1, pressure: 0.7, seed: "bud stem" + i }); const q = blob([[x, y - 130 * k, 1], [x + 58 * k, y - 60 * k], [x + 72 * k, y + 30 * k], [x + 26 * k, y + 104 * k], [x - 30 * k, y + 102 * k], [x - 74 * k, y + 26 * k], [x - 52 * k, y - 66 * k]]); s.wash(q, { color: c, soft: 7, opacity: 0.85, patches: 0, mottle: 0.4, family: 0, seed: "bud" + i }); brush(s, q, c, { seed: "bud strokes" + i, n: 16, len: [60, 130], wid: [10, 24], angle: 1.5, jitter: 0.25, dry: 0.4, taper: true, opacity: 0.5 }); };
bud(1068, 330, 1.05, ["#f3cfc6", "#eebfbd"], 0); bud(112, 560, 0.9, ["#f6ddcb", "#f2cdc3"], 1); bud(1120, 860, 0.8, ["#f0c4c4", "#f5d6cd"], 2);
// stem and strap leaves
const stem = limb([[602, 1010], [612, 1200], [590, 1540]], [58, 50, 58]);
const leaf = (p, w, i) => { const q = limb(p, w); s.wash(q, { color: ["#8dba95", "#a3c9a0", "#7fae90"], patches: 0.4, pooling: 0.5, mottle: 0.5, family: 0.05, seed: "leaf" + i }); brush(s, q, ["#b9d8ae", "#79a98c", "#cfe4bd", "#92bf9c"], { seed: "leaf strokes" + i, n: 60, len: [110, 260], wid: [9, 24], angle: along(p), jitter: 0.08, dry: 0.35, taper: true, opacity: 0.75 }); line(s, q, "#527f68", { seed: "leaf line" + i, breaks: 0.65 }); };
leaf([[560, 1560], [420, 1380], [270, 1210], [120, 1120], [30, 1130]], [120, 170, 150, 80, 8], 0);
leaf([[640, 1560], [800, 1400], [950, 1270], [1040, 1120], [1056, 1000]], [130, 170, 130, 70, 6], 1);
s.wash(stem, { color: ["#9cc79a", "#86b48c"], patches: 0.3, pooling: 0.5, seed: "stem" }); brush(s, stem, ["#c6e0b4", "#7dac88", "#aed2a4"], { seed: "stem strokes", n: 26, len: [90, 200], wid: [7, 16], angle: 1.56, jitter: 0.05, dry: 0.35, taper: true });
// petals: colour pulled up from the foot, each stroke towards the tip
const fan = (x, y) => Math.atan2(y - 1180, x - 600);
function petal(q, base, strokes, i, o = {}) {
  s.wash(q, { color: base, patches: 0.3, pooling: 0.6, mottle: 0.5, variation: 1, family: 0.05, rough: 0.4, wobble: 3, angle: 1.4, seed: "petal" + i });
  brush(s, q, strokes, { seed: "petal strokes" + i, n: 90, len: [110, 260], wid: [14, 38], angle: fan, jitter: 0.12, dry: 0.3, taper: true, opacity: 0.7, bow: 0.08 });
  if (o.dark) s.wash(o.dark, { color: o.tone, soft: 34, opacity: o.op ?? 0.6, patches: 0, mottle: 0.3, family: 0, within: q, seed: "petal shade" + i });
  if (o.lit) h.rub(s, o.lit, "#fff3e6", { seed: "petal light" + i, angle: o.a ?? -1.2, press: 0.5, film: 0.2, width: 12, within: q });
  line(s, q, rose, { seed: "petal line" + i, width: 4.2, breaks: 0.45 });
}
const P1 = ["#f2b3ad", "#f6c5ba", "#eda5a6"], P2 = ["#f9d6c8", "#ee9fa2", "#fbe3d2", "#f4b9b2", "#e98f98"];
petal(blob([[600, 1000], [420, 840], [386, 560], [470, 400], [590, 268, 1], [724, 390], [820, 560], [790, 840]]), ["#eba3a5", "#f0b2ae"], ["#f4bfb6", "#e0909a", "#f7cfc2", "#e99fa3"], 0, { dark: blob([[380, 560], [820, 560], [800, 900], [400, 900]]), tone: "#c9707f", op: 0.7, lit: blob([[560, 320], [620, 330], [680, 460], [560, 470]]) });
petal(blob([[560, 1010], [290, 900], [176, 700], [196, 520], [240, 392, 1], [340, 470], [430, 620], [540, 800]]), P1, P2, 1, { dark: blob([[380, 560], [560, 760], [560, 1000], [340, 800]]), tone: "#d27c86", lit: blob([[210, 480], [260, 440], [330, 600], [250, 700], [200, 640]]) });
petal(blob([[640, 1010], [900, 910], [1026, 720], [1010, 540], [958, 420, 1], [866, 500], [780, 640], [660, 800]]), P1, P2, 2, { dark: blob([[830, 560], [660, 760], [660, 1000], [900, 800]]), tone: "#cf7884" });
// the sleeper
const fur = ["#cdb199", "#bfa28b", "#d9c0a8"], hair = ["#e9d6bf", "#ae8f7b", "#d3b89f", "#f2e4d0", "#bb9c86"];
const body = blob([[500, 860], [506, 700], [560, 590], [670, 540], [790, 556], [868, 640], [884, 760], [860, 880]]), hd = blob([[330, 726], [306, 708], [322, 686], [366, 640], [420, 594], [490, 572], [562, 596], [596, 660], [586, 730], [530, 780], [430, 782], [364, 756]]);
const bf = along([[560, 860], [560, 660], [680, 570], [820, 600], [870, 780]], [[700, 860], [700, 700], [780, 700], [800, 860]]), hf = along([[320, 706], [420, 630], [520, 620], [590, 700]], [[340, 740], [450, 740], [560, 760]]);
coat(s, h, body, { base: fur, hair, flow: bf, n: 170, len: [34, 78], wid: [7, 16], shade: [blob([[480, 700], [570, 640], [610, 760], [600, 900], [480, 900]]), blob([[820, 640], [900, 640], [900, 900], [800, 900]])], dark: "#8f6f68", lit: blob([[590, 580], [700, 546], [800, 576], [760, 640], [640, 640]]), light: "#fbf0e0", seed: "body", edge: { len: [10, 22], wid: [2.5, 6], step: 7, lean: 0.7 } });
line(s, body, mink, { seed: "body line", breaks: 0.6, without: hd });
const ear = (q, inn, i) => { s.wash(q, { color: ["#cdae9b", "#c2a08e"], patches: 0.2, pooling: 0.6, mottle: 0.4, seed: "ear" + i }); s.wash(inn, { color: ["#f0b9b2", "#e9a7a4"], soft: 4, patches: 0, mottle: 0.5, seed: "ear in" + i }); chalk(s, curve([[inn.pts[0][0] - 6, inn.pts[0][1] + 20], [inn.pts[0][0], inn.pts[0][1] + 44]]), "#fbe0d4", { seed: "ear chalk" + i, width: 6 }); line(s, q, mink, { seed: "ear line" + i, breaks: 0.4 }); };
ear(ellipse(446, 566, 50, 56, -0.3), ellipse(444, 572, 33, 38, -0.3), 0);
coat(s, h, hd, { base: ["#d8bfa8", "#cbb099"], hair, flow: hf, n: 100, len: [24, 56], wid: [5, 12], shade: blob([[360, 750], [450, 740], [590, 700], [580, 800], [400, 800]]), dark: "#997870", lit: blob([[350, 676], [430, 600], [500, 584], [480, 630], [400, 680]]), light: "#fdf3e6", seed: "head", edge: { len: [8, 18], wid: [2, 5], step: 7, lean: 0.7 } });
ear(ellipse(548, 578, 66, 72, 0.25), ellipse(546, 586, 46, 52, 0.25), 1);
s.wash(ellipse(314, 706, 16, 13, -0.3), { color: "#d9777c", patches: 0, seed: "nose" });
shut(s, 412, 676, 44, "#5c3c42", { width: 7, tilt: -0.12, seed: "eye" });
s.stroke(curve([[326, 726], [348, 740], [376, 738]]), { color: mink, width: 4.5, tooth: 0.3, seed: "mouth" });
h.rub(s, ellipse(428, 724, 32, 20), "#f0a096", { seed: "cheek", press: 0.5, film: 0.4, width: 8, within: hd });
line(s, hd, mink, { seed: "head line", breaks: 0.55, without: ellipse(548, 590, 80, 90) });
// blankets
petal(blob([[600, 1062], [690, 1066], [820, 1024], [940, 930], [1000, 800], [992, 684, 1], [900, 742], [790, 780], [690, 800], [580, 850], [540, 960]]), P1, P2, 3, { dark: blob([[540, 860], [660, 820], [700, 1070], [540, 1070]]), tone: "#d37d88", lit: blob([[900, 760], [980, 720], [980, 830], [900, 940], [850, 900]]) });
petal(blob([[640, 1070], [500, 1064], [340, 990], [232, 870], [204, 740], [216, 668, 1], [300, 736], [400, 768], [520, 790], [620, 836], [700, 930], [694, 1030]]), ["#f6c4ba", "#f3b5b0", "#f9d2c6"], ["#fbe3d4", "#f3afae", "#fdeede", "#f7cbc0", "#ec9ba0"], 4, { dark: blob([[300, 1000], [500, 1000], [700, 940], [700, 1080], [420, 1080]]), tone: "#d8838b", op: 0.5, lit: blob([[230, 720], [330, 770], [470, 800], [420, 880], [280, 860]]) });
// what would not stay in: two paws and a tail
for (const [x, y, i] of [[372, 774, 0], [446, 790, 1]]) { const q = blob([[x - 24, y - 26], [x + 22, y - 24], [x + 26, y + 8], [x + 12, y + 26], [x - 12, y + 26], [x - 26, y + 8]]); s.wash(q, { color: ["#ecc0b6", "#e4aca6"], patches: 0, pooling: 0.5, seed: "paw" + i }); line(s, q, mink, { seed: "paw line" + i, width: 3.4, breaks: 0.35, slip: 1.5, wobble: 1.4 }); s.stroke([curve([[x - 7, y + 8], [x - 8, y + 24]]), curve([[x + 7, y + 8], [x + 8, y + 24]])], { color: mink, width: 3, tooth: 0.3, seed: "toes" + i }); }
const tp = [[806, 676], [868, 724], [894, 850], [850, 960], [866, 1080], [946, 1130], [1000, 1078], [968, 1026], [930, 1052]], tail = limb(tp, [20, 34, 30, 26, 22, 18, 14, 11, 7]);
s.wash(limb(tp.slice(1, 6).map(([x, y]) => [x + 12, y + 16]), [26, 26, 24, 20, 14]), { color: "#b86674", soft: 9, opacity: 0.45, patches: 0, family: 0, seed: "tail shadow" });
s.wash(tail, { color: ["#dfa9a2", "#d2978f", "#e9bcb2"], patches: 0.2, pooling: 0.6, mottle: 0.5, seed: "tail" });
chalk(s, curve(tp.map(([x, y]) => [x - 5, y - 2])), "#fbe3d6", { seed: "tail light", width: 6 }); line(s, tail, "#8f5c5c", { seed: "tail line", breaks: 0.45, without: ellipse(812, 680, 50, 46) });
brush(s, ellipse(812, 676, 48, 40), hair, { seed: "tail root", n: 34, len: [30, 60], wid: [6, 12], angle: 0.9, dry: 0.25, taper: true, clip: false });
s.stroke([curve([[330, 700], [270, 690], [206, 700]]), curve([[332, 712], [274, 720], [222, 744]]), curve([[340, 694], [290, 664], [236, 650]])], { color: "#fffaf0", width: 3, tooth: 0.4, seed: "whiskers" });
dew(s, [[284, 836, 16], [326, 934, 11], [548, 906, 18], [762, 884, 14], [924, 806, 12], [238, 566, 13], [662, 424, 12], [978, 604, 12]], ["#e9a3a6", "#e2979d"], ["#fff6f0"], "dew");
dew(s, [[214, 1206, 15], [330, 1290, 11], [940, 1296, 16], [1030, 1130, 10]], ["#82b093", "#77a88c"], ["#f3fbe9"], "dew on green");
h.sweep(s, curve([[60, 260], [340, 150], [700, 130]]), ["#fffbe6", "#f4efcc"], { seed: "first light", count: 5, spread: 120, press: 0.4 });
chalk(s, [curve([[60, 1010], [150, 990], [230, 1006]]), curve([[960, 1190], [1060, 1170], [1160, 1186]])], "#fbfbea", { seed: "low mist" });
s.render();
