// The fog tailor: every autumn she hems the fog, so that it stops just short of the doorsteps. A large figure, kept loose.
import { blob, createStage, curve, ellipse, limb, union } from "./engine/index.js";
import { hand } from "./engine/hand.js";

const W = 1000, H = 1250, line = "#5a2a1a";
const s = await createStage({ width: W, height: H, seed: "hem", paper: "#f5ecda" }), h = hand(s), paper = h.bare({ amount: 1.3 });

// One wall of a street in thin pink light, and the fog coming down it like cloth.
h.ground(s, blob([[-30, -30, 1], [W + 30, -30, 1], [W + 30, 960, 1], [480, 985], [-30, 950, 1]]), ["#d8a99a", "#e6c3ac", "#c48d8b", "#dcb7b4"], { seed: "wall", angle: -1.2, busy: 0.2, without: paper });
h.ground(s, blob([[-30, 975, 1], [500, 1002], [W + 30, 978, 1], [W + 30, H + 30, 1], [-30, H + 30, 1]]), ["#80604e", "#9a7760", "#684b40"], { seed: "street", angle: 0.04, busy: 0.6, without: paper });
const fog = blob([[-30, 330, 1], [180, 300], [360, 380], [470, 560], [560, 760], [640, 900], [520, 1000], [300, 1030], [120, 1010], [-30, 1040, 1]]);
h.ground(s, fog, ["#dfe3e0", "#cbd5d8", "#eef0e8"], { seed: "fog", angle: 1.1, busy: 0.3, chalk: 0.9 });
h.rub(s, blob([[40, 380], [260, 390], [420, 640], [380, 900], [180, 860]]), "#fdfbf2", { seed: "folds", angle: 1.15, press: 0.6, width: 14 });

// Two things only: a lit door the fog must not reach, and the reel. No outlines.
h.thing(s, blob([[760, 560, 1], [900, 552, 1], [906, 968, 1], [764, 974, 1]]), ["#eebb5b", "#e3a243"], { seed: "door", angle: 1.5 });
h.rub(s, blob([[700, 1000], [940, 994], [960, 1090], [660, 1100]]), "#f0bf62", { seed: "doorlight", angle: 0.1, press: 0.55 });

// The tailor: a bent back, one arm out, one inside line. She is three shapes, a bun and two marks for a face.
h.rub(s, blob([[560, 1040], [860, 1030], [840, 1078], [600, 1092]]), "#43261c", { seed: "under her", angle: 0.04, press: 0.65 });
const skirt = blob([[640, 1052, 1], [628, 880], [650, 770], [740, 730], [820, 790], [850, 920], [856, 1050, 1], [740, 1064]]);
h.subject(s, skirt, { color: ["#6f7a3c", "#8a9150", "#596330"], line, seed: "skirt", light: "#c3c587", shade: blob([[770, 800], [850, 860], [860, 1050], [770, 1056]]) });
const back = union([blob([[652, 800], [640, 700], [676, 600], [752, 560], [822, 610], [836, 720], [812, 806], [730, 820]]), limb([[690, 640], [600, 730], [520, 800]], [74, 52, 34])]);
h.subject(s, back, { color: ["#efe4cf", "#dccdb6"], line, seed: "back", open: ellipse(735, 812, 90, 26), shade: blob([[770, 620], [838, 660], [826, 800], [770, 800]]), inner: curve([[700, 700], [676, 730], [630, 772]]) });
h.subject(s, blob([[492, 792], [520, 778], [546, 800], [528, 824], [498, 820]]), { color: "#8a5a3f", line, seed: "hand" });
const head = blob([[640, 556], [634, 500], [670, 462], [726, 466], [748, 514], [728, 566], [682, 584]]);
h.subject(s, head, { color: ["#8a5a3f", "#a06d4c"], line, seed: "head", light: false });
h.thing(s, [blob([[648, 486], [668, 448], [730, 446], [764, 494], [752, 560], [728, 524], [700, 486]]), ellipse(774, 470, 34, 30)], ["#cfcad2", "#e9e4e2"], { seed: "hair", angle: 0.6 });
s.stroke(curve([[656, 520], [664, 527], [674, 522]]), { color: line, width: 5, tooth: 0.3, seed: "eye, looking down" });
h.rub(s, ellipse(676, 548, 15, 12), "#d2604f", { seed: "cheek", width: 6, press: 0.8 });

// Her thread is the one hot line; the stitches are already in the hem.
h.loose(s, curve([[516, 800], [470, 700], [560, 620], [500, 500], [610, 380], [560, 250]]), "#c9402f", { seed: "thread", width: 6, press: 0.9 });
s.stroke([0, 1, 2, 3, 4].map((i) => curve([[190 + i * 66, 1012 - i * 3 + (i % 2) * 7], [216 + i * 66, 1000 - i * 4]])), { color: "#c9402f", width: 7, tooth: 0.5, seed: "stitches" });

// Last: fog dragged over everything it touches, her skirt included.
h.sweep(s, curve([[-20, 700], [260, 820], [560, 960], [900, 1010]]), ["#fdfbf2", "#cbd5d8"], { seed: "drift", count: 6, spread: 110, keep: head });
s.render();
