// Goose on Duty: a goose in a hi-vis vest guards a very small puddle on an empty road.
import { blob, createStage, curve, ellipse, limb, poly, union } from "./engine/index.js";
import { hand } from "./engine/hand.js";

const flat = (s, shapes, color, o = {}) => { const how = { color, variation: 0.12, mottle: 0.1, patches: 0, pooling: 0, family: 0, blooms: 0, wobble: 0.5, rough: 0.06, ...o }; s.wash(shapes, how); return s.wash(shapes, how); };   // two coats, so nothing shows through
const W = 1200, H = 1500, s = await createStage({ width: W, height: H, seed: "goose on duty", paper: "#e9e4d8" }), h = hand(s);
const all = poly([[-30, -30], [W + 30, -30], [W + 30, H + 30], [-30, H + 30]]);
const bare = h.bare({ amount: 1.2, seed: "torn" }), dusk = "#55303c";
h.ground(s, all, ["#7f8a9c", "#929aa6", "#6b7690", "#a59fae"], { strokes: 0, seed: "road", angle: -0.12, busy: 0.3, chalk: 0, without: bare });
s.wash(blob([[-40, 330], [420, 200], [1240, 60], [1240, 700], [760, 860], [-40, 1010]]), { color: ["#f6b48c", "#f9c9a0", "#e79a94"], soft: 90, opacity: 0.7, patches: 0, family: 0, mottle: 0.3, seed: "early sun", without: bare });
h.brush(s, blob([[-20, 420], [500, 300], [1220, 160], [1220, 560], [600, 760], [-20, 900]]), ["#f3b795", "#d9a6a0", "#fbd3ab", "#b59aa8"], { seed: "sun strokes", n: 46, len: [200, 460], wid: [20, 58], angle: -0.2, jitter: 0.1, dry: 0.55, opacity: 0.6, taper: true });
h.brush(s, blob([[-20, 980], [1220, 860], [1220, 1520], [-20, 1520]]), ["#66718c", "#8088a0", "#575f7c", "#98a0b2"], { seed: "near strokes", n: 44, len: [200, 460], wid: [24, 64], angle: -0.12, jitter: 0.1, dry: 0.5, opacity: 0.6, taper: true, without: bare });
h.rub(s, blob([[60, 560], [520, 420], [1160, 260], [1100, 460], [560, 640], [100, 780]]), "#ffe2c0", { seed: "tar catching light", angle: -0.22, press: 0.5, film: 0.05, width: 16 });
// road paint running away
const line = (a, b, c, d) => poly([a, b, c, d]);
s.wash([line([1086, 560], [1114, 560], [1140, 760], [1106, 760]), line([1050, 230], [1070, 230], [1086, 390], [1062, 390]), line([1024, 10], [1038, 10], [1050, 110], [1032, 110])], { color: ["#e8e4d6", "#d9d5c8"], crumble: 0.6, dry: 0.3, patches: 0, seed: "dashes" });
s.wash([poly([[-30, 1010], [150, -30], [176, -30], [-30, 1160]])], { color: ["#e2b23a", "#d6a232"], crumble: 0.7, dry: 0.2, patches: 0, family: 0, seed: "edge line" });
// puddle: the thing being guarded
const pud = blob([[868, 1232], [930, 1206], [1010, 1212], [1090, 1200], [1150, 1226], [1128, 1262], [1040, 1276], [990, 1300], [900, 1286], [880, 1258]]);
s.wash(pud, { color: ["#6f7a84", "#7b8790"], patches: 0, pooling: 0.5, wobble: 4, seed: "puddle" });
s.wash([limb([[900, 1262], [980, 1266], [1040, 1258]], [6, 12, 4]), limb([[1040, 1234], [1090, 1236], [1124, 1230]], [5, 14, 5])], { color: "#c9d3d6", patches: 0, within: pud, seed: "sky in it" });
s.wash([limb([[930, 1216], [990, 1220], [1050, 1214]], [16, 22, 14]), limb([[946, 1238], [986, 1241], [1026, 1236]], [6, 11, 5]), limb([[960, 1256], [988, 1258], [1010, 1255]], [3, 7, 3])], { color: "#b4553a", patches: 0, opacity: 0.85, within: pud, seed: "cone in it" });
s.wash(union([blob([[560, 1190], [640, 1210], [500, 1262], [330, 1330], [190, 1372], [90, 1376], [60, 1340], [150, 1282], [320, 1232]]), limb([[150, 1330], [40, 1372], [-60, 1400]], [70, 46, 40])]), { color: ["#454569", "#534a72"], patches: 0.4, pooling: 0.5, dry: 0.2, rough: 0.7, opacity: 0.85, seed: "long shadow" });
h.rub(s, blob([[600, 1200], [400, 1230], [120, 1310], [100, 1350], [420, 1280]]), dusk, { seed: "shadow chalk", angle: -0.25, press: 0.6, film: 0.2, width: 13 });
// cone
const cone = blob([[968, 960, 1], [1000, 958, 1], [1046, 1170, 1], [984, 1184], [920, 1172, 1]]);
s.wash(poly([[890, 1172], [1070, 1166], [1096, 1200], [872, 1208]]), { color: ["#c9431f", "#b63a1b"], patches: 0.1, seed: "cone foot" });
s.wash(cone, { color: ["#f0622b", "#e4551f"], angle: 1.4, patches: 0.2, seed: "cone" });
s.wash([blob([[951, 1036, 1], [984, 1044], [1018, 1034, 1], [1030, 1088, 1], [984, 1100], [938, 1090, 1]])], { color: ["#f1ece0", "#dcd8d0"], patches: 0.1, seed: "cone band" });
s.wash(blob([[1000, 960, 1], [1046, 1170, 1], [1010, 1182, 1], [990, 960, 1]]), { color: "#7c1f1e", mode: "glaze", opacity: 0.35, patches: 0, seed: "cone shade" });
s.wash(poly([[880, 1196], [950, 1200], [760, 1262], [640, 1300], [620, 1290], [720, 1240]]), { color: ["#454569", "#534a72"], dry: 0.2, rough: 0.6, patches: 0.3, opacity: 0.8, seed: "cone shadow" });
h.rub(s, blob([[930, 1120], [960, 1000], [980, 980], [976, 1160]]), "#ffb184", { seed: "cone chalk", angle: 1.4, press: 0.7, film: 0.1, width: 9, within: cone });
h.edge(s, cone, dusk, { width: 4, breaks: 0.6, tooth: 0.75, seed: "cone line" });
// legs
const leg = "#e8862c";
s.wash([limb([[664, 980], [672, 1080], [668, 1160]], [34, 20, 20]), blob([[652, 1152], [684, 1146], [730, 1156], [786, 1164, 1], [762, 1172], [766, 1184, 1], [734, 1182], [716, 1196, 1], [690, 1184], [652, 1174]])], { color: ["#c96a22", "#d47726"], patches: 0, seed: "far leg" });
s.wash([limb([[588, 990], [580, 1095], [582, 1185]], [40, 23, 23]), blob([[562, 1176], [596, 1164], [650, 1178], [716, 1188, 1], [688, 1198], [694, 1214, 1], [656, 1210], [634, 1228, 1], [606, 1212], [560, 1200], [546, 1190, 1]])], { color: [leg, "#f09a3c"], patches: 0, seed: "leg" });
s.stroke([curve([[604, 1176], [650, 1186], [704, 1190]]), curve([[602, 1182], [650, 1198], [684, 1210]]), curve([[596, 1186], [616, 1204], [634, 1222]])], { color: "#a9521c", width: 4, tooth: 0.2, seed: "toes" });
// goose
const goose = blob([[296, 796, 1], [380, 772], [480, 745], [580, 735], [660, 738], [704, 704], [722, 630], [722, 560], [714, 490], [718, 440], [742, 402], [786, 384], [830, 396], [858, 424], [852, 462], [818, 486], [796, 512], [792, 566], [804, 636], [826, 704], [840, 780], [828, 860], [788, 936], [716, 988], [620, 1010], [520, 1004], [430, 966], [372, 908], [336, 850]]);
s.wash(goose, { color: ["#f6f1e4", "#ece6da"], patches: 0.5, family: 0.08, pooling: 0.5, mottle: 1, rough: 0.4, wobble: 2, seed: "goose" });
const flow = (x, y) => (y < 720 ? 1.5 : 2.95 + (y - 760) / 700);
s.wash(blob([[330, 860], [430, 900], [560, 940], [700, 920], [840, 820], [830, 900], [700, 1030], [430, 1010]]), { color: "#a5a3b6", soft: 22, opacity: 0.75, patches: 0, within: goose, seed: "belly tone" });
s.wash(blob([[706, 440], [740, 470], [752, 560], [752, 680], [720, 740], [690, 740], [712, 620]]), { color: "#aeabbb", soft: 12, opacity: 0.7, patches: 0, within: goose, seed: "neck tone" });
s.wash(blob([[770, 480], [820, 486], [850, 470], [850, 500], [800, 530], [770, 520]]), { color: "#aeabbb", soft: 8, opacity: 0.7, patches: 0, within: goose, seed: "chin tone" });
s.stroke([[752, 540], [764, 536], [776, 542]].flatMap(([x, y], i) => [curve([[x, y], [x + 6, y + 70], [x + 14 + i * 5, y + 150]])]), { color: "#c4c0c8", width: 5, tooth: 0.7, pressure: 0.6, seed: "neck furrows" });
h.brush(s, blob([[720, 420], [860, 400], [800, 520], [800, 640], [840, 760], [700, 760], [730, 600]]), ["#fffaf0", "#ffe3c8", "#e2d8e2", "#fdf0dc"], { seed: "neck feathers", n: 30, len: [40, 100], wid: [10, 22], angle: (x, y) => (y < 470 ? 0.3 : 1.45), jitter: 0.25, dry: 0.45, within: goose });
h.rub(s, blob([[800, 500], [824, 500], [806, 600], [840, 740], [800, 740], [776, 600]]), "#ffd3a8", { seed: "sun on neck", angle: 1.5, press: 0.6, film: 0.3, width: 9, within: goose });
// tail below, long wing feathers folded over it
s.wash([limb([[470, 880], [380, 850], [300, 800]], [60, 44, 14]), limb([[470, 910], [390, 890], [322, 838]], [50, 36, 12])], { color: ["#e8e2d8", "#d8d3d0"], patches: 0, seed: "tail" });
s.wash([[[520, 838], [410, 818], [286, 782]], [[530, 810], [420, 794], [310, 768]], [[540, 782], [440, 770], [350, 756]]].map((q) => limb(q, [46, 36, 9])), { color: ["#fbf8f0", "#f1ece2"], patches: 0, pooling: 0.3, wobble: 1.4, seed: "wing" });
s.stroke([curve([[500, 852], [400, 834], [290, 786]]), curve([[500, 822], [410, 805], [316, 772]]), curve([[490, 794], [430, 782], [356, 760]]), curve([[480, 900], [390, 876], [326, 842]])], { color: "#8d8a9b", width: 3.6, tooth: 0.4, taper: 0.9, seed: "feather lines" });
// vest
const vest = blob([[662, 726, 1], [704, 744], [760, 752], [826, 716, 1], [848, 790], [838, 868], [798, 948], [724, 1002], [620, 1026], [524, 1018, 1], [494, 950], [474, 870], [474, 800], [494, 736, 1], [580, 724]]);
s.wash(vest, { color: ["#d8ec2c", "#c9e01f", "#e3f24a"], patches: 0.6, family: 0.06, pooling: 0.7, mottle: 1, variation: 1, angle: 1.3, wobble: 2.6, rough: 0.4, seed: "vest" });
h.brush(s, blob([[510, 930], [640, 960], [780, 900], [840, 820], [800, 950], [620, 1028], [520, 1018]]), ["#a3b51a", "#b4c61c"], { seed: "vest shade", n: 14, len: [80, 150], wid: [20, 40], angle: 0.1, within: vest });
const silver = ["#dfe3e2", "#c3cacc"];
s.wash([blob([[556, 722, 1], [604, 720, 1], [588, 800], [596, 900], [636, 1030, 1], [586, 1030, 1], [548, 910], [540, 810]])], { color: silver, patches: 0.2, family: 0, within: vest, seed: "band" });
s.wash([blob([[600, 800, 1], [700, 806], [790, 800], [860, 780, 1], [858, 826, 1], [780, 846], [690, 852], [592, 846, 1]])], { color: silver, patches: 0.2, family: 0, within: vest, seed: "band2" });
s.stroke([curve([[662, 728], [704, 746], [760, 754], [826, 718]]), curve([[494, 738], [474, 800], [474, 870], [494, 950], [524, 1016]])], { color: "#e8762a", width: 11, tooth: 0.15, wobble: 1.2, seed: "vest edge" });
s.stroke([curve([[530, 760], [520, 850], [545, 960]]), curve([[720, 880], [740, 930], [720, 980]])], { color: "#8a991c", width: 6, tooth: 0.5, seed: "folds" });
h.brush(s, blob([[690, 860], [800, 840], [846, 850], [800, 950], [690, 960]]), ["#eefc6a", "#f6ff9a"], { seed: "vest light", n: 9, len: [60, 130], wid: [10, 22], angle: 1.9, jitter: 0.15, dry: 0.55, taper: true, within: vest });
h.rub(s, blob([[480, 760], [560, 740], [560, 960], [520, 1010], [480, 900]]), "#7f8f1c", { seed: "vest dark chalk", angle: 1.2, press: 0.6, film: 0.35, width: 12, within: vest });
h.edge(s, union([goose, vest]), dusk, { width: 5, breaks: 0.5, tooth: 0.75, slip: 6, wobble: 4, seed: "hand line" });
// head
s.wash(blob([[850, 414, 1], [884, 424], [924, 444], [942, 462], [924, 474], [884, 478], [844, 474, 1], [838, 444]]), { color: ["#ee8a2d", "#f49c3f"], patches: 0, pooling: 0.1, seed: "bill" });
s.stroke(curve([[938, 464], [900, 460], [868, 466], [850, 460]]), { color: "#8f3f17", width: 4.5, tooth: 0.1, wobble: 0.5, seed: "bill line" });
s.dabs([[892, 438]], { color: "#8f3f17", size: 7, squash: 0.4, angle: 0.4, tooth: 0, seed: "nostril" });
flat(s, ellipse(808, 428, 12, 11), "#e8862c", { wobble: 0.2, rough: 0, seed: "eye ring" });
flat(s, ellipse(809, 428, 8, 8), "#1d1a24", { wobble: 0.2, rough: 0, seed: "eye" });
flat(s, ellipse(806, 425, 2, 2), "#f4f1ea", { wobble: 0, rough: 0, seed: "eye light" });
s.render();
