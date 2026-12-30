import { blob, curve, ellipse, film, keys, limb, rect } from "./engine/index.js";
import { hand } from "./engine/hand.js";

const W = 1280, H = 720, WORLD = { w: 2000, h: 900 }, G = 745, SECONDS = 20, CUTS = [4.2, 7, 10.4, 12.9, 16.2];
const SLATE = ["#64809a", "#7890a5", "#526d88"], PALE = ["#f3efe4", "#e6e6e0", "#fbf7ec"], INK = "#26323f";
const LEG = ["#6a6238", "#7d7344", "#58512f"], BILL = ["#e59a35", "#f0b04c", "#d3832a"];
const PUDDLE = blob([[698, 748], [738, 722], [812, 716], [880, 700], [985, 706], [1050, 696], [1140, 714], [1206, 718], [1236, 744], [1204, 770], [1130, 776], [1066, 802], [960, 806], [890, 788], [800, 794], [736, 774]]);

const cast = {
  lane: { w: WORLD.w, h: WORLD.h, paint(s, h) {
    h.ground(s, rect(-30, -30, 2060, 650), ["#9ccad4", "#aed6db", "#8bbccb", "#b9dcdc"], { seed: "sky", angle: -0.1, busy: 0.3 });
    h.ground(s, blob([[-40, 420], [120, 380], [260, 440], [420, 462], [560, 420], [660, 436], [760, 396], [880, 420], [960, 470], [1100, 490], [1240, 520], [1240, 600], [-40, 600]]), ["#f6ecd2", "#efe3c6", "#fbf4e0"], { seed: "cloud", angle: 0.1 });
    h.ground(s, blob([[1400, 470], [1500, 400], [1610, 410], [1720, 340], [1860, 370], [2040, 320], [2040, 560], [1400, 560]]), ["#f6ecd2", "#efe3c6", "#fbf4e0"], { seed: "cloud2", angle: -0.1 });
    h.ground(s, blob([[-40, 500], [120, 440], [300, 470], [430, 520], [640, 505], [820, 540], [1100, 530], [1320, 545], [1500, 480], [1680, 430], [1860, 470], [2040, 440], [2040, 640], [-40, 640]]), ["#a9c39a", "#97b590", "#bccfa4"], { seed: "trees", angle: -0.5, busy: 0.4 });
    h.ground(s, blob([[-40, 590, 1], [500, 574], [1100, 590], [1600, 570], [2040, 584, 1], [2040, 700, 1], [-40, 700, 1]]), ["#b7c05a", "#a3b450", "#cbcb6c", "#8fa64a"], { seed: "meadow", angle: 0.05, busy: 0.6 });
    h.thing(s, [[330, 520, -4], [560, 530, 3], [1470, 522, 4], [1720, 512, -5]].map(([x, y, l]) => limb([[x + l, y], [x, 672]], [15, 19], { cap: 0 })), ["#8a7a66", "#9c8b74"], { seed: "posts", angle: 1.5 });
    h.ground(s, blob([[-40, 660, 1], [400, 648], [980, 662], [1500, 646], [2040, 658, 1], [2040, 940, 1], [-40, 940, 1]]), ["#cf9f80", "#c08c6e", "#dbb294", "#b98468"], { seed: "clay", angle: 0.03, busy: 0.6 });
    h.ground(s, blob([[654, 752], [700, 716], [800, 704], [876, 684], [990, 694], [1060, 680], [1150, 700], [1230, 706], [1290, 742], [1236, 788], [1146, 792], [1076, 822], [950, 826], [880, 806], [790, 814], [706, 794]]), ["#a06f57", "#94644e", "#ac7a60"], { seed: "wet", angle: 0.02 });
    h.ground(s, PUDDLE, ["#7fb4cb", "#98c7d6", "#6ba3bf", "#a9d2da"], { seed: "water", angle: 0, busy: 0.2 });
    h.light(s, [blob([[850, 724], [900, 714], [968, 720], [1010, 716], [1046, 724], [990, 731], [930, 728], [890, 733]]), blob([[1070, 738], [1120, 733], [1150, 739], [1110, 743]])], "#fbf2d6", { seed: "glint", angle: 0, within: PUDDLE });
    const tuft = (x, y, k) => [-3, -2, -1, 0, 1, 2, 3].map((i) => limb([[x + i * 6 * k, y], [x + i * 9 * k, y - (34 - Math.abs(i) * 5) * k], [x + i * 15 * k, y - (62 - Math.abs(i) * 11) * k]], [8 * k, 6 * k, 2]));
    h.thing(s, [...tuft(410, 676, 0.9), ...tuft(1385, 674, 1), ...tuft(1560, 680, 0.8), ...tuft(150, 678, 1)], ["#7e9440", "#93a84e", "#6d8438"], { seed: "tufts", angle: 1.4 });
  } },
  front: { w: WORLD.w, h: 200, anchor: [0, 190], paint(s, h) {
    const tuft = (x, k) => [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => limb([[x + i * 8 * k, 200], [x + i * 11 * k, 150 - (4 - Math.abs(i)) * 8 * k], [x + i * 20 * k, 110 - (4 - Math.abs(i)) * 14 * k]], [12 * k, 9 * k, 2]));
    h.thing(s, [...tuft(440, 0.8), ...tuft(540, 0.55), ...tuft(1500, 0.85), ...tuft(1420, 0.5), ...tuft(130, 1), ...tuft(1800, 1)], ["#5f7a34", "#71893d", "#839a48"], { seed: "near grass", angle: 1.4 });
  } },
  // The heron faces left. Its neck is painted straight, from the shoulder to the head.
  body: { w: 360, h: 220, anchor: [180, 125], paint(s, h) {
    h.subject(s, blob([[34, 88], [66, 46], [130, 30], [210, 46], [290, 84], [350, 122, 1], [286, 134], [230, 158], [176, 176], [110, 160], [56, 126]]), { color: SLATE, line: INK, seed: "body", angle: 0.3 });
    h.brush(s, blob([[86, 74], [150, 54], [230, 74], [330, 118], [250, 128], [150, 122]]), ["#4a637d", "#8ea5b7", "#3d546c", "#6c87a0"], { seed: "wing", n: 16, len: [60, 120], wid: [10, 20], angle: 0.35, taper: true });
    h.thing(s, [limb([[200, 118], [270, 122], [344, 124]], [16, 14, 4]), limb([[180, 104], [260, 108], [330, 118]], [14, 12, 4])], ["#2c3b4c", "#38495c"], { seed: "quills", angle: 0.1 });
    h.brush(s, blob([[36, 86], [70, 80], [100, 130], [80, 146], [50, 122]]), ["#e8e8e2", "#d5dadb"], { seed: "breast", n: 8, len: [36, 64], wid: [8, 14], angle: 1.1, taper: true });
  } },
  neck: { w: 310, h: 90, anchor: [20, 45], reach: 270, paint(s, h) {
    h.subject(s, limb([[14, 45], [70, 45], [170, 45], [294, 45]], [66, 50, 36, 32]), { color: ["#dfe2df", "#cfd6d8", "#eceae0"], line: "#5b6975", seed: "neck", angle: 0, open: [ellipse(14, 45, 26, 44), ellipse(296, 45, 16, 30)] });
    h.thing(s, [70, 104, 136, 170, 204, 236].map((x, i) => limb([[x, 33 + (i % 2) * 5], [x + 20, 35 + (i % 2) * 4]], [7, 3])), ["#33404d"], { seed: "streaks", light: false });
  } },
  head: { w: 260, h: 110, anchor: [196, 52], paint(s, h, { eye }) {
    s.stroke(curve([[190, 32], [222, 50], [250, 82]]), { color: INK, width: 8, seed: "plume" });
    h.subject(s, blob([[14, 62, 1], [80, 46], [138, 34], [142, 66], [80, 66]]), { color: BILL, line: "#8a4d1c", seed: "bill", angle: 0.1, free: 0.5 });
    s.stroke(curve([[30, 62], [90, 57], [136, 56]]), { color: "#8a4d1c", width: 3, seed: "gape" });
    h.subject(s, blob([[126, 42], [146, 24], [176, 20], [206, 34], [214, 56], [196, 74], [160, 76], [132, 66]]), { color: PALE, line: "#5b6975", seed: "skull", plain: true, free: 0.5 });
    h.thing(s, limb([[158, 27], [184, 26], [214, 44]], [5, 13, 8]), [INK, "#34424f"], { seed: "crown", light: false });
    if (eye === "shut") s.stroke(curve([[143, 48], [152, 53], [162, 48]]), { color: INK, width: 4, seed: "lid" });
    else { s.wash(ellipse(152, 48, 9.5, 9), { color: "#f3c63d", patches: 0, seed: "iris" }); s.dabs([[eye === "low" ? 149 : 150, eye === "low" ? 51 : eye === "up" ? 44 : 48]], { color: "#15181c", size: 9, squash: 0.95, tooth: 0, seed: "pupil" }); }
  } },
  thigh: { w: 60, h: 130, anchor: [30, 14], paint(s, h, { far }) { h.subject(s, blob([[12, 8], [48, 8], [44, 50], [35, 82], [35, 116], [25, 116], [24, 82], [16, 50]]), { color: far ? ["#56697b", "#4c5f70"] : ["#8b9ead", "#7b90a1"], line: INK, seed: "thigh", width: 3.6 }); } },
  shin: { w: 40, h: 150, anchor: [20, 10], paint(s, h, { far }) { h.subject(s, limb([[20, 10], [20, 70], [20, 136]], [15, 10, 11]), { color: far ? ["#4d482c", "#575133"] : LEG, line: "#332e1a", seed: "shin", width: 3, angle: 1.5 }); } },
  foot: { w: 110, h: 40, anchor: [74, 14], paint(s, h, { far }) { h.subject(s, [limb([[74, 12], [40, 22], [8, 28]], [10, 8, 4]), limb([[74, 12], [48, 28], [24, 36]], [10, 8, 4]), limb([[74, 12], [90, 22], [104, 25]], [9, 6, 3])], { color: far ? ["#4d482c", "#575133"] : LEG, line: "#332e1a", seed: "foot", width: 2.6 }); } },
  // The snail faces right.
  slug: { w: 190, h: 120, anchor: [90, 106], paint(s, h) {
    h.subject(s, blob([[8, 106, 1], [40, 88], [90, 78], [128, 74], [146, 52], [166, 46], [180, 58], [176, 78], [162, 96], [150, 107, 1], [80, 108]]), { color: ["#ecc98a", "#f3d9a4", "#dfb671"], line: "#7c5426", seed: "slug", angle: -0.1, free: 0.6 });
    s.stroke(curve([[164, 74], [171, 77], [178, 73]]), { color: "#7c5426", width: 3, seed: "smile" });
  } },
  shell: { w: 120, h: 110, anchor: [62, 90], paint(s, h) {
    h.subject(s, blob([[14, 82], [6, 50], [26, 16], [62, 6], [98, 22], [112, 54], [102, 84], [60, 96]]), { color: ["#cf4a38", "#de6248", "#b83c33"], line: "#6e1f1f", seed: "shell", angle: -0.8, free: 0.7 });
    s.stroke(curve([[100, 82], [94, 40], [62, 24], [32, 40], [30, 68], [54, 80], [76, 66], [70, 46], [54, 48], [52, 60]]), { color: "#f3c9a0", width: 7, tooth: 0.5, seed: "whorl" });
  } },
  stalk: { w: 70, h: 30, anchor: [6, 15], paint(s, h) { h.subject(s, limb([[6, 15], [50, 15]], [9, 6]), { color: ["#ecc98a", "#f3d9a4"], line: "#7c5426", seed: "stalk", width: 2.6, free: 0.5 }); s.wash(ellipse(56, 15, 8.5, 8.5), { color: "#2a1a14", patches: 0, seed: "eyeball" }); s.dabs([[58, 12]], { color: "#fff6e0", size: 4, tooth: 0, seed: "spark" }); } },
  ring: { w: 240, h: 60, anchor: [120, 30], paint(s) { s.stroke(ellipse(120, 30, 108, 22), { color: "#f7fbf4", width: 5, tooth: 0.5, seed: "ring" }); } },
  splash: { w: 160, h: 110, anchor: [80, 100], paint(s, h) {
    h.thing(s, [[-52, 44], [-34, 70], [-12, 88], [14, 72], [38, 78], [56, 40]].map(([dx, up]) => limb([[80 + dx * 0.4, 100], [80 + dx * 0.7, 100 - up * 0.8], [80 + dx, 100 - up]], [13, 8, 3])), ["#cfe8ec", "#a5d0dc", "#eaf6f2"], { seed: "splash", angle: 1.4 });
    s.dabs([[20, 40], [48, 16], [104, 14], [138, 36], [82, 4]], { color: "#eaf6f2", size: 9, seed: "drops" });
  } },
};

const mixP = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const turn = ([x, y], r) => [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r)];
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const smooth = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };

// Every step of the heron: when it lifts, when it lands, and where.
const STEPS = {
  near: { from: 1635, list: [[0.05, 0.75, 1490], [1.65, 2.35, 1340], [8.45, 9.05, 1195], [16.15, 16.6, 1000], [17.05, 17.5, 780], [17.95, 18.35, 590]] },
  far: { from: 1565, list: [[0.85, 1.55, 1415], [2.45, 3.1, 1278], [7.85, 8.45, 1135], [15.7, 16.15, 1080], [16.6, 17.05, 890], [17.5, 17.95, 655]] },
};
function foot(leg, t) {
  let x = STEPS[leg].from;
  for (const [a, b, to] of STEPS[leg].list) {
    if (t >= b) { x = to; continue; }
    if (t > a) { const k = (t - a) / (b - a); return { x: x + (to - x) * smooth(k), y: G - Math.sin(k * Math.PI) * 58, up: Math.sin(k * Math.PI) }; }
    break;
  }
  return { x, y: G, up: 0 };
}
const wet = (x) => x > 720 && x < 1225;
const LANDINGS = Object.values(STEPS).flatMap(({ list }) => list.map(([, b, x]) => [b, x])).filter(([, x]) => wet(x));

function heron(t) {
  const near = foot("near", t), far = foot("far", t), breath = Math.sin(t * 2.2) * 2;
  const crouch = keys(t, [[9, 0], [10.1, 1], [12.9, 1], [13.6, 0.75], [15.3, 0.75], [15.8, 0]]);
  const hip = [(near.x + far.x) / 2 + 6, G - 205 + crouch * 62 - Math.max(near.up, far.up) * 7 + breath];
  const tilt = keys(t, [[0, 0.42], [9, 0.42], [10.1, 0.02], [12.9, 0.02], [13.6, 0.4], [15.3, 0.4], [15.9, 0.34]]);
  const shoulder = add(hip, turn([-96, -36], tilt));
  const bob = Math.sin((near.up - far.up) * 1.4) * 9;
  // The back of the head: carried with the body, or laid on the far bank.
  const carried = add(shoulder, [bob + keys(t, [[3.2, -20], [3.9, -46], [7, -46], [7.4, -30], [13, -30], [13.6, -96], [15.4, -96], [15.9, -40], [18.3, -40], [18.6, 26]]), keys(t, [[3.2, -170], [3.9, -138], [7.1, -150], [7.5, -168], [13, -168], [13.6, -196], [15.4, -196], [15.9, -168], [18.7, -176], [19, -146], [19.35, -176]])]);
  const reach = keys(t, [[9, 0], [10.25, 1], [12.75, 1], [13.6, 0]]), down = [858, 682 + breath * 0.3];
  const nape = add(mixP(carried, down, reach), [0, -Math.sin(reach * Math.PI) * 50]);
  const rot = keys(t, [[3.2, 0], [3.9, -0.36], [7.2, -0.36], [7.6, 0.12], [8, -0.2], [9, -0.2], [10.2, -0.3], [12.7, -0.3], [13.5, 0.04], [15.4, 0.04], [15.8, -0.22], [16.4, -0.05], [18.7, 0], [19, 0.34], [19.35, 0]]);
  const sway = [keys(t, [[9, 46], [10.1, 14], [12.9, 14], [13.6, 12], [15.4, 12], [15.9, 46]]), keys(t, [[9, -34], [10.1, -8], [12.9, -8], [13.6, -8], [15.4, -8], [15.9, -34]])];
  const d = [nape[0] - shoulder[0], nape[1] - shoulder[1]], l = Math.hypot(...d), n = [d[1] / l, -d[0] / l];
  const neck = curve([shoulder, add(mixP(shoulder, nape, 0.34), [n[0] * sway[0], n[1] * sway[0]]), add(mixP(shoulder, nape, 0.72), [n[0] * sway[1], n[1] * sway[1]]), nape]).pts.map((p) => [p[0], p[1]]);
  const back = t >= 18.45;
  const blink = [[1.2, 1.35], [7.35, 7.5], [11.7, 11.85], [14.1, 14.25], [17.4, 17.55], [18.92, 19.17]].some(([a, b]) => t >= a && t < b);
  const eye = blink ? "shut" : t > 11.85 && t < 13.5 ? "up" : (t > 3.4 && t < 4.3) || (t > 7.5 && t < 10.4) ? "low" : "open";
  return { near, far, hip, tilt, shoulder, neck, nape, rot, eye, back };
}

function drawHeron({ put, group }, b) {
  for (const [f, far] of [[b.far, true], [b.near, false]]) {
    const A = 100, B = 124, top = add(b.hip, [far ? -10 : 10, 14]), ankle = [f.x, f.y - 4];
    const dx = ankle[0] - top[0], dy = ankle[1] - top[1], d = Math.min(Math.hypot(dx, dy), A + B - 1), along = Math.atan2(dy, dx);
    const bend = Math.acos((A * A + d * d - B * B) / (2 * A * d)), knee = add(top, [Math.cos(along - bend) * A, Math.sin(along - bend) * A]);
    put("foot", { x: ankle[0], y: ankle[1] - 4, rotation: -f.up * 0.7 }, { far });
    put("shin", { x: knee[0], y: knee[1], rotation: Math.atan2(ankle[1] - knee[1], ankle[0] - knee[0]) - Math.PI / 2 }, { far });
    put("thigh", { x: top[0], y: top[1], rotation: along - bend - Math.PI / 2 }, { far });
  }
  put("neck", { along: b.neck });
  put("body", { x: b.hip[0], y: b.hip[1], rotation: b.tilt });
  put("head", { x: b.nape[0], y: b.nape[1], rotation: b.rot, scale: b.back ? [-1, 1] : 1 }, { eye: b.eye });
}

// The snail's road: over the clay, up the bill, over the head, down the neck, along the back, off the tail.
function road(b) {
  const onHead = ([x, y]) => add(b.nape, turn([x - 196, y - 52], b.rot)), onBody = ([x, y]) => add(b.hip, turn([x - 180, y - 125], b.tilt));
  const up = b.neck.map((p, i) => { const q = b.neck[Math.min(i + 1, b.neck.length - 1)], o = b.neck[Math.max(i - 1, 0)], l = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1, w = 27 - 12 * i / b.neck.length; return [p[0] - (q[1] - o[1]) / l * w, p[1] + (q[0] - o[0]) / l * w]; }).reverse();
  return [[[640, G], [690, G]], [[690, G], ...[[60, 50], [100, 41], [138, 31], [168, 18], [196, 24]].map(onHead)], up, [[110, 34], [160, 34], [210, 46], [290, 84], [346, 120]].map(onBody)];
}
function onRoad(parts, p) {
  const pts = [], stops = [0]; let len = 0;
  for (const part of parts) { for (const q of part) { const o = pts.at(-1); if (o) len += Math.hypot(q[0] - o[0], q[1] - o[1]); pts.push([q[0], q[1], len]); } stops.push(len); }
  const i = Math.min(Math.floor(p), parts.length - 1), at = stops[i] + (stops[i + 1] - stops[i]) * (p - i);
  const find = (d) => { d = Math.max(0, Math.min(len, d)); let k = 1; while (k < pts.length - 1 && pts[k][2] < d) k++; const a = pts[k - 1], c = pts[k], f = (d - a[2]) / ((c[2] - a[2]) || 1); return mixP(a, c, f); };
  const a = find(at - 34), c = find(at + 34), m = find(at);
  return { x: (m[0] * 2 + a[0] + c[0]) / 4, y: (m[1] * 2 + a[1] + c[1]) / 4, r: Math.atan2(c[1] - a[1], c[0] - a[0]) };
}
const LAND = 1368;
function snail(t, b) {
  const lift = keys(t, [[0, 0], [3, 0], [3.6, 16], [4.5, 12], [5, -14], [5.25, -14], [5.4, 6], [6, 4], [6.5, 22], [10.3, 20], [10.7, 2], [13.2, 2], [13.7, 18], [14, 10], [15.4, 0], [16, 12], [18.9, 14], [19.1, 14], [19.35, -24], [19.65, 14]]);
  const reach = keys(t, [[3, 0], [4.4, 4], [5, 34], [5.25, 34], [5.38, -20, "out"], [6, -14], [6.5, 4], [10.4, 0]]);
  const stalk = keys(t, [[5.22, 1], [5.36, 0.3], [5.9, 0.35], [6.35, 1.15, "settle"], [15.3, 1.1], [15.45, 0.55], [15.9, 1.1, "settle"]]);
  const look = keys(t, [[0, -0.75], [3, -0.75], [3.6, -1.05], [4.5, -0.6], [5, 0.1], [5.4, -1.3], [6, -1.4], [6.5, -0.85], [10, -0.75], [13, -0.8], [13.7, -1.2], [14, -1.2], [14.3, -2.4], [15.2, -2.5], [15.5, -0.6], [16.2, -1], [17.2, -1.2], [17.5, -1.5], [18, -0.95]]);
  const s = { lift, reach, stalk, look, on: false, squash: 0, crawl: 0 };
  if (t < 10.45) return { ...s, x: keys(t, [[0, 470], [3.3, 640, "linear"], [3.7, 646, "out"], [5, 652], [5.4, 636, "out"], [10.3, 640]]), y: G, r: 0, crawl: t < 3.4 ? 1 : 0.2 };
  if (t < 15.05) return { ...s, ...onRoad(road(b), keys(t, [[10.45, 0], [11.05, 1, "linear"], [12.9, 1.8, "linear"], [13.4, 1.88], [14, 1.92], [14.6, 3, "in"], [15.05, 4, "linear"]])), on: true, crawl: t < 13 ? 1 : 0.2 };
  const end = onRoad(road(heron(15.04)), 4), k = Math.min(1, (t - 15.05) / 0.4);
  return { ...s, x: end.x + (LAND - end.x) * k + keys(t, [[16, 0], [17.2, 26]]), y: end.y + (G - end.y) * k * k - Math.sin(k * Math.PI) * 34, r: end.r * (1 - k), on: k < 1, squash: keys(t, [[15.42, 0], [15.52, 0.3, "out"], [15.95, 0, "settle"]]) + (k < 1 ? -0.1 : 0), crawl: t > 16 && t < 17.2 ? 1 : 0.2, face: Math.cos(Math.PI * keys(t, [[17.25, 0], [17.85, 1]])) };
}
function drawSnail({ put, group, t }, a) {
  const pulse = Math.sin(t * 7) * 0.045 * a.crawl, breath = Math.sin(t * 2.7);
  group({ x: a.x, y: a.y + 1, rotation: a.r, scale: [0.76 * (Math.abs(a.face ?? 1) < 0.3 ? 0.3 * Math.sign(a.face || 1) : a.face ?? 1) * (1 + pulse + a.squash * 0.6), 0.76 * (1 - pulse * 0.6 - a.squash)] }, () => {
    const bend = ([x, y]) => { const k = smooth((x - 100) / 66); return [x + a.reach * k, y - (a.lift + breath * 1.5) * k * smooth((112 - y) / 50 + 0.15)]; };
    const head = bend([164, 54]), at = [head[0] - 90, head[1] - 106];
    put("stalk", { x: at[0] - 8, y: at[1] + 1, rotation: a.look - 0.24 + Math.sin(t * 2.1) * 0.07, scale: [a.stalk * 0.94, 0.94] });
    put("slug", { bend });
    put("stalk", { x: at[0] + 6, y: at[1] + 3, rotation: a.look + 0.2 + Math.sin(t * 2.6 + 1) * 0.07, scale: [a.stalk, 1] });
    put("shell", { x: -26 - a.reach * 0.08, y: -14 + breath * 0.6, rotation: pulse * 1.2 - a.lift * 0.003 });
  });
}

function story(tell) {
  const { t, now, put, group, shadows } = tell, b = heron(t), a = snail(t, b);
  put("lane");
  group({ clip: PUDDLE }, () => {
    group({ y: G * 1.42, scale: [1, -0.42], opacity: 0.3 }, () => { drawHeron(tell, b); drawSnail(tell, a); });
    const rings = [...LANDINGS.flatMap(([at, x]) => [[at, x, 1], [at + 0.35, x, 0.8]]), [5.02, 726, 0.6], [5.3, 726, 0.75], [5.7, 726, 0.6]];
    for (const [at, x, k] of rings) { const age = now - at; if (age > 0 && age < 2.2) put("ring", { x, y: G + 5, scale: (0.15 + age * 0.75) * k, opacity: 0.9 * (1 - age / 2.2) }); }
    for (const [i, x] of [820, 950, 1090].entries()) put("ring", { x: x + Math.sin(now * 0.7 + i) * 14, y: 768 + (i % 2) * 12, scale: [0.42, 0.13], opacity: 0.4 + 0.25 * Math.sin(now * 1.6 + i * 2) });
  });
  shadows({ lean: 0.5, fall: 0.16, opacity: 0.3, color: "#5b3b3a" });
  group({ casts: G }, () => drawHeron(tell, b));
  group({ casts: a.on ? false : G }, () => drawSnail(tell, a));
  for (const [at, x] of LANDINGS) { const age = now - at + 0.04; if (age > 0 && age < 0.42) put("splash", { x: x - 6, y: G + 8, scale: [0.7 + age * 1.5, 0.2 + Math.sin(age / 0.42 * Math.PI) * 0.6], opacity: 1 - (age / 0.42) ** 3 }); }
  put("front", { x: 0, y: 900 });
}

const camera = (now) => {
  if (now < CUTS[0]) return { x: 965, y: 530, zoom: keys(now, [[0, 1], [4.2, 1.06]]) };
  if (now < CUTS[1]) return { x: keys(now, [[4.2, 742], [7, 760]]), y: 690, zoom: keys(now, [[4.2, 2.35], [7, 2.5]]) };
  if (now < CUTS[2]) return { x: keys(now, [[7, 1190], [8.8, 1090], [10.2, 850]]), y: keys(now, [[7, 490], [9, 510], [10.2, 630]]), zoom: keys(now, [[7, 1.32], [9, 1.28], [10.2, 1.7]]) };
  if (now < CUTS[3]) return { x: keys(now, [[10.4, 760], [12.9, 830]]), y: keys(now, [[10.4, 672], [12.9, 640]]), zoom: 2.3 };
  if (now < CUTS[4]) return { x: keys(now, [[12.9, 960], [14, 1040], [15.3, 1190]]), y: keys(now, [[12.9, 520], [13.6, 478], [14.2, 478], [15.3, 510]]), zoom: keys(now, [[12.9, 1.4], [13.6, 1.18], [16.2, 1.22]]) };
  return { x: 985, y: 530, zoom: keys(now, [[16.2, 1.08], [20, 1]]) };
};

film({ width: W, height: H, seconds: SECONDS, seed: "puddle", world: WORLD, cuts: CUTS, hand, cast, story, camera });
