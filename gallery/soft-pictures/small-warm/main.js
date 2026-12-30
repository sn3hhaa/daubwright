import { along, blob, brush, chalk, coat, createStage, curve, ellipse, hand, limb, line, makeRng, melt, page, place0, poly, shut, veil } from "./soft.js";
const W = 1200, H = 1500, s = await createStage({ width: W, height: H, seed: "fox and lantern", paper: "#f3ecec" }), h = hand(s), bare = h.bare({ amount: 1, seed: "snow corner" });
// lilac dusk between birches
place0(s, page(W, H), ["#6d73a6", "#5d669c", "#7d7eb0", "#5a6f9e", "#8a82b2"], { seed: "dusk", angle: 1.35, n: 90, wid: [50, 130], without: bare });
melt(s, [[620, 560, 620, 330, ["#a893b6", "#b89cb6"], 0.7], [150, 160, 420, 260, ["#4a558c", "#566098"], 0.65], [1080, 220, 340, 300, ["#505d94", "#5e689d"], 0.6]], { soft: 90, seed: "air" });
[[110, 74, 0], [300, 46, 1], [905, 56, 2], [1090, 86, 3]].forEach(([x, w, i]) => { const q = limb([[x, -40], [x + 10, 300], [x - 8, 760]], [w * 0.8, w, w * 1.15], { cap: 0 }); s.wash(q, { color: ["#aaa8cc", "#9a9ac3", "#b9b1ce"], soft: i % 3 ? 9 : 4, opacity: i % 3 ? 0.6 : 0.8, patches: 0, mottle: 0.4, family: 0, seed: "birch" + i }); brush(s, q, ["#666a9c", "#575c90"], { seed: "bark" + i, n: 12, len: [16, 50], wid: [5, 11], angle: 0.05, dry: 0.4, taper: true, opacity: 0.6 }); });
// snow, the first of it
const snow = blob([[-40, 700, 1], [200, 660], [520, 690], [860, 650], [1240, 700, 1], [1240, 1540, 1], [-40, 1540, 1]]);
s.wash(snow, { color: ["#a9abd2", "#bab6d8", "#9399c6"], soft: 10, patches: 0.4, mottle: 0.3, family: 0, pooling: 0, wobble: 8, seed: "snow", without: bare });
veil(s, snow, ["#c4c0de", "#868fbf", "#b0aed4", "#d9c4d0", "#7f8aba"], { seed: "snow strokes", n: 70, len: [160, 420], wid: [18, 60], angle: (x, y) => (x - 600) / 3800, jitter: 0.07, opacity: 0.7, without: bare });
melt(s, [[620, 1010, 620, 330, ["#f6cfa4", "#f9dbb6"], 0.85], [600, 1140, 520, 90, ["#7a6a9c", "#8874a4"], 0.7]], { soft: 60, seed: "glow on snow" });
// the fox
const ln = "#7c3f38", fb = ["#db9468", "#cf8459", "#e5a679"], fh = ["#efbd90", "#c67850", "#e2a274", "#f6cfa6", "#b56a49"];
const body = blob([[178, 960], [196, 800], [290, 670], [450, 596], [640, 574], [820, 610], [960, 706], [1024, 860], [994, 1010], [860, 1090], [600, 1110], [330, 1080]]);
const bf = along([[200, 960], [230, 780], [440, 630], [660, 606], [880, 680], [990, 860], [960, 1040]], [[330, 1000], [380, 800], [640, 710], [850, 800], [890, 1000]]);
coat(s, h, body, { base: fb, hair: fh, flow: bf, n: 420, len: [46, 110], wid: [9, 21], shade: blob([[180, 940], [170, 800], [290, 660], [440, 590], [400, 700], [290, 860], [260, 1000]]), dark: ["#93577a", "#a4627a"], shadeOp: 0.35, soft: 50, seed: "body", edge: { len: [14, 32], wid: [3, 7], step: 7, lean: 0.75 } });
s.wash(ellipse(650, 880, 210, 170), { color: ["#ffc987", "#ffd79a"], soft: 60, opacity: 0.6, patches: 0, mottle: 0.2, family: 0, within: body, seed: "warm flank" });
brush(s, ellipse(650, 820, 330, 210), ["#ffd9a0", "#e9a06c", "#f6bb82", "#d98a5c"], { seed: "warm hair", n: 190, len: [46, 100], wid: [7, 15], angle: bf, dry: 0.4, taper: true, opacity: 0.6, within: body });
line(s, body, ln, { seed: "body line", breaks: 0.6, width: 4.6 });
// the lantern in the hollow
h.rub(s, ellipse(650, 870, 150, 150), "#fff0c0", { seed: "halo", angle: -0.5, press: 0.35, film: 0.2, width: 14 });
const gl = blob([[590, 960, 1], [578, 880], [596, 800, 1], [704, 800, 1], [722, 880], [710, 960, 1]]);
s.wash(gl, { color: ["#ffe6a0", "#ffd577", "#fff3cc"], patches: 0.2, mottle: 0.3, family: 0, seed: "glass" }); s.wash(ellipse(650, 884, 44, 56), { color: ["#fffbe6"], soft: 14, patches: 0, seed: "light" });
s.wash(blob([[650, 838, 1], [668, 880], [662, 912], [650, 918], [638, 912], [632, 880]]), { color: ["#ffb866", "#ffc97a"], soft: 3, patches: 0, seed: "flame" });
const metal = [poly([[574, 958], [726, 958], [738, 994], [562, 994]], { round: 6 }), blob([[580, 806, 1], [612, 760], [650, 746], [690, 760], [720, 806, 1]])];
s.wash(metal, { color: ["#6f6a94", "#5f5a86", "#837ba4"], patches: 0.3, pooling: 0.5, seed: "metal" }); s.stroke([curve([[590, 960], [580, 880], [598, 806]]), curve([[710, 960], [720, 880], [702, 806]]), curve([[650, 806], [650, 836]])], { color: "#5f5a86", width: 6, tooth: 0.2, seed: "bars" });
s.stroke(curve([[606, 768], [590, 700], [650, 664], [710, 700], [694, 768]]), { color: "#5f5a86", width: 6, tooth: 0.3, seed: "handle" }); chalk(s, [curve([[600, 790], [640, 756], [690, 772]]), curve([[576, 970], [650, 968], [720, 972]])], "#f3e3e6", { seed: "metal light", width: 6 });
// tail for a pillow
const tp = [[990, 900], [962, 1040], [830, 1120], [660, 1136], [480, 1120], [330, 1076], [250, 1030]], tail = limb(tp, [90, 170, 196, 200, 176, 110, 16]), tf = along(tp);
coat(s, h, tail, { base: fb, hair: fh, flow: tf, n: 240, len: [50, 120], wid: [9, 21], shade: blob([[1040, 1060], [860, 1170], [640, 1210], [420, 1190], [440, 1250], [900, 1250]]), dark: "#a05f74", lit: blob([[600, 1040], [800, 1030], [840, 1080], [640, 1096]]), light: "#ffe6b8", seed: "tail", edge: { len: [18, 40], wid: [4, 8], step: 7, lean: 0.75 } });
const tip = blob([[540, 1010], [500, 1060], [540, 1110], [490, 1160], [520, 1230], [380, 1220], [200, 1060], [260, 980]]);
s.wash(tip, { color: ["#fbeadb", "#f3dcd2"], soft: 8, patches: 0, mottle: 0.3, family: 0, within: tail, seed: "tip" }); brush(s, tip, ["#fff8ea", "#ecd2cd", "#f9e4cf", "#dcc4cf"], { seed: "tip hair", n: 70, len: [40, 90], wid: [8, 17], angle: tf, dry: 0.3, taper: true, opacity: 0.8, within: tail });
line(s, tail, ln, { seed: "tail line", breaks: 0.55, width: 4.6 });
// head, asleep towards the light
const ear = (q, inn, i) => { coat(s, h, q, { base: fb, hair: fh, flow: -1.2 - i * 0.3, n: 16, len: [30, 60], wid: [7, 13], seed: "ear" + i, edge: { len: [8, 18], wid: [3, 5], step: 8 } }); s.wash(inn, { color: ["#6d4358", "#845468"], soft: 5, patches: 0, opacity: 0.85, seed: "ear in" + i }); line(s, q, ln, { seed: "ear line" + i, breaks: 0.45 }); };
ear(blob([[318, 800], [330, 700], [362, 628, 1], [410, 720], [420, 820]]), blob([[346, 790], [352, 710], [364, 672, 1], [390, 740], [396, 800]]), 0);
const hd = blob([[176, 950], [160, 870], [196, 790], [280, 752], [370, 772], [440, 838], [510, 906], [566, 950], [566, 978], [530, 1000], [450, 1016], [350, 1044], [240, 1026]]), hf = along([[560, 960], [440, 880], [300, 800], [190, 860]], [[550, 984], [400, 1000], [220, 1000]]);
coat(s, h, hd, { base: ["#e29d70", "#d58c60", "#ebae82"], hair: fh, flow: hf, n: 180, len: [32, 76], wid: [7, 15], shade: blob([[150, 960], [150, 840], [210, 780], [240, 860], [230, 1000]]), dark: "#a8605f", soft: 40, shadeOp: 0.35, lit: blob([[360, 790], [450, 850], [530, 930], [440, 900], [350, 850]]), light: "#ffe9be", seed: "head", edge: { len: [12, 26], wid: [3, 6], step: 7, lean: 0.75 } });
const chk = blob([[560, 984], [500, 956], [430, 940], [360, 930], [280, 940], [210, 900], [170, 950], [240, 1040], [360, 1050], [470, 1020]]);
s.wash(chk, { color: ["#fdeedd", "#f7ddcb"], soft: 5, patches: 0, mottle: 0.3, family: 0, within: hd, seed: "cheek" }); brush(s, chk, ["#fffaee", "#f0d0c0", "#fbe5cd"], { seed: "cheek hair", n: 44, len: [30, 66], wid: [7, 14], angle: hf, dry: 0.3, taper: true, opacity: 0.8, within: hd });
ear(blob([[186, 830], [178, 720], [214, 626, 1], [286, 700], [318, 780]]), blob([[214, 800], [208, 724], [222, 676, 1], [266, 724], [282, 778]]), 1);
s.wash(blob([[544, 946], [566, 940], [582, 954], [576, 974], [556, 978], [544, 964]]), { color: "#4b2c3c", patches: 0, seed: "nose" });
shut(s, 408, 888, 62, "#5a2f38", { width: 8, tilt: 0.22, seed: "eye" }); s.stroke(curve([[556, 984], [510, 996], [464, 990]]), { color: ln, width: 4.5, tooth: 0.3, seed: "mouth" });
line(s, hd, ln, { seed: "head line", breaks: 0.55, width: 4.6, without: ellipse(250, 770, 90, 50) });
// it has started to settle
h.rub(s, blob([[430, 606], [640, 574], [830, 616], [820, 646], [640, 610], [450, 640]]), "#fffafa", { seed: "settled", angle: 0.03, press: 0.75, film: 0.6, width: 12, within: body }); h.rub(s, blob([[600, 770], [650, 744], [700, 768], [650, 764]]), "#fffafa", { seed: "cap", angle: 0, press: 0.8, film: 0.7, width: 9 });
const r = makeRng("flakes"), fl = []; while (fl.length < 84) { const x = r.range(20, 1180), y = r.range(20, 1450); if (y > 760 && x > 170 && x < 1010 && y < 1220) continue; fl.push([x, y]); }
s.dabs(fl.slice(0, 56), { color: ["#fffafa", "#f4eef8"], size: [6, 13], squash: 0.85, tooth: 0.5, seed: "far flakes" }); s.dabs(fl.slice(56), { color: "#fffdfb", size: [13, 25], squash: 0.85, tooth: 0.45, seed: "near flakes" });
s.dabs([[300, 860], [740, 700], [880, 780], [930, 1100], [700, 1080]], { color: "#fffafa", size: [9, 15], squash: 0.8, tooth: 0.4, seed: "on the coat" });
const star = (x, y, k) => [0, 1, 2].map((i) => { const a = i * Math.PI / 3 + 0.3; return curve([[x - Math.cos(a) * k, y - Math.sin(a) * k], [x + Math.cos(a) * k, y + Math.sin(a) * k]]); });
s.stroke(star(560, 932, 17), { color: "#ffffff", width: 5, tooth: 0.2, taper: 0.4, pressure: 1, seed: "one on the nose" });
chalk(s, [curve([[80, 1290], [280, 1270], [470, 1292]]), curve([[700, 1330], [900, 1310], [1120, 1336]]), curve([[260, 1390], [420, 1380], [560, 1396]])], "#fffaf6", { seed: "drift", width: 9 });
s.render();
