// Tulip bed, moving: a small sleeper, a slow stem, one drop.
import { along, blob, brush, chalk, coat, createStage, curve, dew, ellipse, hand, limb, line, melt, page, place0, shut } from "./soft.js";
import { puppet, skeleton } from "./engine/index.js";
import { resample } from "./shared.js";

const W = 1200, H = 1500, FPS = 15, SECONDS = 8, TAU = Math.PI * 2;
const stage = await createStage({ scale: 0.9, width: W, height: H, seed: "mouse in a tulip", paper: "#f7f1e2" }), h = hand(stage), bare = h.bare({ amount: 1, seed: "garden corner" });
const clamp = (v) => Math.max(0, Math.min(1, v)), ease = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t, hump = (f, a, b, c, d) => ease(clamp((f - a) / (b - a))) * (1 - ease(clamp((f - c) / (d - c)))), now = (l, f) => l.findLast(([a]) => f >= a)[1];
const single = (poses) => Object.fromEntries(Object.keys(poses).map((n) => [n, { poses: [n], holds: 1, repeat: true }]));
/** A thing painted once, in the picture's own coordinates, that can then move as one piece round a pivot. */
const part = (name, depth, [x, y, w, k], pivot, paint) => { const p = typeof paint === "function" ? { still: paint } : paint, poses = Object.fromEntries(Object.entries(p).map(([n, f]) => [n, (q) => f(q.view({ x: -x, y: -y }))])); return stage.actor({ plane: stage.plane(name, { depth }), at: pivot, sheet: { box: { w, h: k }, anchor: [pivot[0] - x, pivot[1] - y], boil: 1, poses }, clips: single(poses) }); };
const about = ([x, y], [ox, oy], a) => [ox + (x - ox) * Math.cos(a) - (y - oy) * Math.sin(a), oy + (x - ox) * Math.sin(a) + (y - oy) * Math.cos(a)];
const rose = "#b5606a", mink = "#7a5a58";
{ const s = stage.plane("garden", { depth: 0 });
place0(s, page(W, H), ["#cfe4d6", "#dcebd9", "#bfdad0", "#eef0da", "#c9dfe0"], { seed: "air", angle: (x, y) => 1.25 + (x - 600) / 1500, n: 90, wid: [50, 130], without: bare });
melt(s, [[250, 180, 420, 320, ["#fbf3d4", "#f6efcf"], 0.85], [1040, 420, 300, 420, ["#b7d5cc", "#c5dfd2"], 0.6], [150, 1300, 420, 260, ["#9cc3ad", "#aecdb4"], 0.75], [1000, 1360, 440, 260, ["#a7c8b8", "#93baa9"], 0.75]], { soft: 90, seed: "damp" });

h.sweep(s, curve([[60, 260], [340, 150], [700, 130]]), ["#fffbe6", "#f4efcc"], { seed: "first light", count: 5, spread: 120, press: 0.4 });
}
const bud = (s, x, y, k, c, i) => { s.stroke(curve([[x, y + 90 * k], [x + 12, y + 400 * k], [x - 14, 1540]]), { color: "#8fb79c", width: 20 * k, tooth: 0.2, taper: 0.1, pressure: 0.7, seed: "bud stem" + i }); const q = blob([[x, y - 130 * k, 1], [x + 58 * k, y - 60 * k], [x + 72 * k, y + 30 * k], [x + 26 * k, y + 104 * k], [x - 30 * k, y + 102 * k], [x - 74 * k, y + 26 * k], [x - 52 * k, y - 66 * k]]); s.wash(q, { color: c, soft: 7, opacity: 0.85, patches: 0, mottle: 0.4, family: 0, seed: "bud" + i }); brush(s, q, c, { seed: "bud strokes" + i, n: 16, len: [60, 130], wid: [10, 24], angle: 1.5, jitter: 0.25, dry: 0.4, taper: true, opacity: 0.5 }); };
const buds = [[1068, 330, 1.05, ["#f3cfc6", "#eebfbd"], 0], [112, 560, 0.9, ["#f6ddcb", "#f2cdc3"], 1], [1120, 860, 0.8, ["#f0c4c4", "#f5d6cd"], 2]].map(([x, y, k, c, i]) => part("bud" + i, 0.5 + i * 0.01, [x - 140, y - 190, 280, 1800 - y], [x, 1560], (s) => bud(s, x, y, k, c, i)));
const leaf = (s, p, w, i) => { const q = limb(p, w); s.wash(q, { color: ["#8dba95", "#a3c9a0", "#7fae90"], patches: 0.4, pooling: 0.5, mottle: 0.5, family: 0.05, seed: "leaf" + i }); brush(s, q, ["#b9d8ae", "#79a98c", "#cfe4bd", "#92bf9c"], { seed: "leaf strokes" + i, n: 60, len: [110, 260], wid: [9, 24], angle: along(p), jitter: 0.08, dry: 0.35, taper: true, opacity: 0.75 }); line(s, q, "#527f68", { seed: "leaf line" + i, breaks: 0.65 }); };
const greens = [part("leaf0", 1, [-60, 1050, 760, 560], [560, 1560], (s) => { leaf(s, [[560, 1560], [420, 1380], [270, 1210], [120, 1120], [30, 1130]], [120, 170, 150, 80, 8], 0); dew(s, [[214, 1206, 15], [330, 1290, 11]], ["#82b093", "#77a88c"], ["#f3fbe9"], "dew on green"); }), part("leaf1", 1, [540, 930, 640, 680], [640, 1560], (s) => { leaf(s, [[640, 1560], [800, 1400], [950, 1270], [1040, 1120], [1056, 1000]], [130, 170, 130, 70, 6], 1); dew(s, [[940, 1296, 16], [1030, 1130, 10]], ["#82b093", "#77a88c"], ["#f3fbe9"], "dew on green"); })];
const low = stage.plane("low mist", { depth: 7 }); chalk(low, [curve([[60, 1010], [150, 990], [230, 1006]]), curve([[960, 1190], [1060, 1170], [1160, 1186]])], "#fbfbea", { seed: "low mist" });

// Everything on the stem leans together, round the foot of the stem.
const FOOT = [595, 1560], riders = [], ride = (q, p) => { riders.push({ q, p, dx: 0, dy: 0, a: 0 }); return riders.at(-1); };
const stem = limb([[602, 1010], [612, 1200], [590, 1540]], [58, 50, 58]);
const fan = (x, y) => Math.atan2(y - 1180, x - 600);
function petal(s, q, base, strokes, i, o = {}) {
  s.wash(q, { color: base, patches: 0.3, pooling: 0.6, mottle: 0.5, variation: 1, family: 0.05, rough: 0.4, wobble: 3, angle: 1.4, seed: "petal" + i });
  brush(s, q, strokes, { seed: "petal strokes" + i, n: 90, len: [110, 260], wid: [14, 38], angle: fan, jitter: 0.12, dry: 0.3, taper: true, opacity: 0.7, bow: 0.08 });
  if (o.dark) s.wash(o.dark, { color: o.tone, soft: 34, opacity: o.op ?? 0.6, patches: 0, mottle: 0.3, family: 0, within: q, seed: "petal shade" + i });
  if (o.lit) h.rub(s, o.lit, "#fff3e6", { seed: "petal light" + i, angle: o.a ?? -1.2, press: 0.5, film: 0.2, width: 12, within: q });
  line(s, q, rose, { seed: "petal line" + i, width: 4.2, breaks: 0.45 });
}
const P1 = ["#f2b3ad", "#f6c5ba", "#eda5a6"], P2 = ["#f9d6c8", "#ee9fa2", "#fbe3d2", "#f4b9b2", "#e98f98"];
ride(part("back petals", 2, [120, 210, 960, 1390], FOOT, (s) => {
s.wash(stem, { color: ["#9cc79a", "#86b48c"], patches: 0.3, pooling: 0.5, seed: "stem" }); brush(s, stem, ["#c6e0b4", "#7dac88", "#aed2a4"], { seed: "stem strokes", n: 26, len: [90, 200], wid: [7, 16], angle: 1.56, jitter: 0.05, dry: 0.35, taper: true });
petal(s, blob([[600, 1000], [420, 840], [386, 560], [470, 400], [590, 268, 1], [724, 390], [820, 560], [790, 840]]), ["#eba3a5", "#f0b2ae"], ["#f4bfb6", "#e0909a", "#f7cfc2", "#e99fa3"], 0, { dark: blob([[380, 560], [820, 560], [800, 900], [400, 900]]), tone: "#c9707f", op: 0.7, lit: blob([[560, 320], [620, 330], [680, 460], [560, 470]]) });
petal(s, blob([[560, 1010], [290, 900], [176, 700], [196, 520], [240, 392, 1], [340, 470], [430, 620], [540, 800]]), P1, P2, 1, { dark: blob([[380, 560], [560, 760], [560, 1000], [340, 800]]), tone: "#d27c86", lit: blob([[210, 480], [260, 440], [330, 600], [250, 700], [200, 640]]) });
petal(s, blob([[640, 1010], [900, 910], [1026, 720], [1010, 540], [958, 420, 1], [866, 500], [780, 640], [660, 800]]), P1, P2, 2, { dark: blob([[830, 560], [660, 760], [660, 1000], [900, 800]]), tone: "#cf7884" });
dew(s, [[238, 566, 13], [662, 424, 12], [978, 604, 12]], ["#e9a3a6", "#e2979d"], ["#fff6f0"], "dew back");
}), FOOT);
// the sleeper
const fur = ["#cdb199", "#bfa28b", "#d9c0a8"], hair = ["#e9d6bf", "#ae8f7b", "#d3b89f", "#f2e4d0", "#bb9c86"];
const body = blob([[500, 860], [506, 700], [560, 590], [670, 540], [790, 556], [868, 640], [884, 760], [860, 880]]), hd = blob([[330, 726], [306, 708], [322, 686], [366, 640], [420, 594], [490, 572], [562, 596], [596, 660], [586, 730], [530, 780], [430, 782], [364, 756]]);
const bf = along([[560, 860], [560, 660], [680, 570], [820, 600], [870, 780]], [[700, 860], [700, 700], [780, 700], [800, 860]]), hf = along([[320, 706], [420, 630], [520, 620], [590, 700]], [[340, 740], [450, 740], [560, 760]]);
const HIP = [700, 890], NAPE = [560, 780], sleeper = ride(part("body", 3, [420, 460, 540, 480], HIP, (s) => {
coat(s, h, body, { base: fur, hair, flow: bf, n: 170, len: [34, 78], wid: [7, 16], shade: [blob([[480, 700], [570, 640], [610, 760], [600, 900], [480, 900]]), blob([[820, 640], [900, 640], [900, 900], [800, 900]])], dark: "#8f6f68", lit: blob([[590, 580], [700, 546], [800, 576], [760, 640], [640, 640]]), light: "#fbf0e0", seed: "body", edge: { len: [10, 22], wid: [2.5, 6], step: 7, lean: 0.7 } });
line(s, body, mink, { seed: "body line", breaks: 0.6, without: hd });
}), HIP);
const ear = (s, q, inn, i) => { s.wash(q, { color: ["#cdae9b", "#c2a08e"], patches: 0.2, pooling: 0.6, mottle: 0.4, seed: "ear" + i }); s.wash(inn, { color: ["#f0b9b2", "#e9a7a4"], soft: 4, patches: 0, mottle: 0.5, seed: "ear in" + i }); chalk(s, curve([[inn.pts[0][0] - 6, inn.pts[0][1] + 20], [inn.pts[0][0], inn.pts[0][1] + 44]]), "#fbe0d4", { seed: "ear chalk" + i, width: 6 }); line(s, q, mink, { seed: "ear line" + i, breaks: 0.4 }); };
const hd0 = ride(part("head", 4, [240, 460, 420, 380], NAPE, (s) => {
ear(s, ellipse(446, 566, 50, 56, -0.3), ellipse(444, 572, 33, 38, -0.3), 0);
coat(s, h, hd, { base: ["#d8bfa8", "#cbb099"], hair, flow: hf, n: 100, len: [24, 56], wid: [5, 12], shade: blob([[360, 750], [450, 740], [590, 700], [580, 800], [400, 800]]), dark: "#997870", lit: blob([[350, 676], [430, 600], [500, 584], [480, 630], [400, 680]]), light: "#fdf3e6", seed: "head", edge: { len: [8, 18], wid: [2, 5], step: 7, lean: 0.7 } });
ear(s, ellipse(548, 578, 66, 72, 0.25), ellipse(546, 586, 46, 52, 0.25), 1);
s.wash(ellipse(314, 706, 16, 13, -0.3), { color: "#d9777c", patches: 0, seed: "nose" });
shut(s, 412, 676, 44, "#5c3c42", { width: 7, tilt: -0.12, seed: "eye" });
s.stroke(curve([[326, 726], [348, 740], [376, 738]]), { color: mink, width: 4.5, tooth: 0.3, seed: "mouth" });
h.rub(s, ellipse(428, 724, 32, 20), "#f0a096", { seed: "cheek", press: 0.5, film: 0.4, width: 8, within: hd });
line(s, hd, mink, { seed: "head line", breaks: 0.55, without: ellipse(548, 590, 80, 90) });
}), NAPE);
ride(part("front petals", 5, [140, 600, 920, 540], FOOT, (s) => {
petal(s, blob([[600, 1062], [690, 1066], [820, 1024], [940, 930], [1000, 800], [992, 684, 1], [900, 742], [790, 780], [690, 800], [580, 850], [540, 960]]), P1, P2, 3, { dark: blob([[540, 860], [660, 820], [700, 1070], [540, 1070]]), tone: "#d37d88", lit: blob([[900, 760], [980, 720], [980, 830], [900, 940], [850, 900]]) });
petal(s, blob([[640, 1070], [500, 1064], [340, 990], [232, 870], [204, 740], [216, 668, 1], [300, 736], [400, 768], [520, 790], [620, 836], [700, 930], [694, 1030]]), ["#f6c4ba", "#f3b5b0", "#f9d2c6"], ["#fbe3d4", "#f3afae", "#fdeede", "#f7cbc0", "#ec9ba0"], 4, { dark: blob([[300, 1000], [500, 1000], [700, 940], [700, 1080], [420, 1080]]), tone: "#d8838b", op: 0.5, lit: blob([[230, 720], [330, 770], [470, 800], [420, 880], [280, 860]]) });
dew(s, [[284, 836, 16], [326, 934, 11], [762, 884, 14], [924, 806, 12]], ["#e9a3a6", "#e2979d"], ["#fff6f0"], "dew");
}), FOOT);
const paws = ride(part("paws", 6, [310, 710, 200, 140], [410, 780], (s) => {
for (const [x, y, i] of [[372, 774, 0], [446, 790, 1]]) { const q = blob([[x - 24, y - 26], [x + 22, y - 24], [x + 26, y + 8], [x + 12, y + 26], [x - 12, y + 26], [x - 26, y + 8]]); s.wash(q, { color: ["#ecc0b6", "#e4aca6"], patches: 0, pooling: 0.5, seed: "paw" + i }); line(s, q, mink, { seed: "paw line" + i, width: 3.4, breaks: 0.35, slip: 1.5, wobble: 1.4 }); s.stroke([curve([[x - 7, y + 8], [x - 8, y + 24]]), curve([[x + 7, y + 8], [x + 8, y + 24]])], { color: mink, width: 3, tooth: 0.3, seed: "toes" + i }); }
}), [410, 780]);
const whisk = ride(part("whiskers", 6.1, [160, 600, 230, 200], [334, 704], (s) => {
s.stroke([curve([[330, 700], [270, 690], [206, 700]]), curve([[332, 712], [274, 720], [222, 744]]), curve([[340, 694], [290, 664], [236, 650]])], { color: "#fffaf0", width: 3, tooth: 0.4, seed: "whiskers" });
}), [334, 704]);

// The tail is painted once, straight, and that painting is bent.
const tp = [[806, 676], [868, 724], [894, 850], [850, 960], [866, 1080], [946, 1130], [1000, 1078], [968, 1026], [930, 1052]], tight = [[806, 676], [868, 722], [893, 826], [860, 912], [880, 1004], [948, 1036], [996, 990], [976, 936], [926, 940], [920, 986], [952, 994]];
const evenly = (l, n) => { const p = resample(curve(l), 2).pts, c = [0]; for (let i = 1; i < p.length; i++) c.push(c[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return { length: c.at(-1), pts: Array.from({ length: n + 1 }, (_, k) => p[Math.max(0, c.findIndex((v) => v >= c.at(-1) * k / n - 1e-6))]) }; };
const BONES = 24, loose = evenly(tp, BONES), curled = evenly(tight, BONES), LEN = loose.length, SX = 50, SY = 100, OFF = [260, 620], step = LEN / BONES, bone = (i) => "t" + i;
const rig = skeleton(Object.fromEntries(Array.from({ length: BONES }, (_, i) => [bone(i), { at: [SX + i * step, SY], tip: [SX + (i + 1) * step, SY], ...(i && { parent: bone(i - 1) }) }])));
const LEVELS = 20, tailPoses = Object.fromEntries(Array.from({ length: LEVELS + 1 }, (_, k) => { const p = loose.pts.map((a, i) => { const t = ease(clamp(k / LEVELS * 1.6 - 0.6 * (1 - i / BONES))); return [mix(a[0], curled.pts[i][0], t) - OFF[0], mix(a[1], curled.pts[i][1], t) - OFF[1]]; }); let last = 0; const pose = {}; for (let i = 0; i < BONES; i++) { let a = Math.atan2(p[i + 1][1] - p[i][1], p[i + 1][0] - p[i][0]); while (a - last > Math.PI) a -= TAU; while (a - last < -Math.PI) a += TAU; pose[bone(i)] = i ? a - last : { rotate: a, x: p[0][0] - SX, y: p[0][1] - SY }; last = a; } return ["k" + k, pose]; }));
const cum = [0]; tp.forEach((p, i) => i && cum.push(cum[i - 1] + Math.hypot(p[0] - tp[i - 1][0], p[1] - tp[i - 1][1]))); const strip = cum.map((c) => [SX + c / cum.at(-1) * LEN, SY]);
const tailSheet = (seed, fill) => puppet(stage, { rig, box: { w: 900, h: 640 }, anchor: [tp[0][0] - OFF[0], tp[0][1] - OFF[1]], parts: { tail: { bones: Object.keys(rig.joints), stiffness: 3, fill } }, poses: tailPoses, boil: 1, seed });
const shade = ride(stage.actor({ plane: stage.plane("tail shadow", { depth: 5.5 }), at: tp[0], sheet: tailSheet("tail shadow", (s) => s.wash(limb(strip.slice(1, 5), [26, 26, 22, 10]), { color: "#b86674", soft: 9, patches: 0, family: 0, seed: "tail shadow" })), clips: single(tailPoses) }), tp[0]); shade.q.opacity = 0.45;
const tail = ride(stage.actor({ plane: stage.plane("tail", { depth: 6.2 }), at: tp[0], sheet: tailSheet("tail", (s) => { const q = limb(strip, [20, 34, 30, 26, 22, 18, 14, 11, 7]); s.wash(q, { color: ["#dfa9a2", "#d2978f", "#e9bcb2"], patches: 0.2, pooling: 0.6, mottle: 0.5, seed: "tail" }); chalk(s, curve(strip.map(([x, y]) => [x, y + 4])), "#fbe3d6", { seed: "tail light", width: 6 }); line(s, q, "#8f5c5c", { seed: "tail line", breaks: 0.45, without: ellipse(SX, SY, 46, 46) }); }), clips: single(tailPoses) }), tp[0]);
const root = ride(part("tail root", 6.3, [720, 590, 190, 180], tp[0], (s) => {
brush(s, ellipse(812, 676, 48, 40), hair, { seed: "tail root", n: 34, len: [30, 60], wid: [6, 12], angle: 0.9, dry: 0.25, taper: true, clip: false });
}), tp[0]);

// One drop: it lets go, runs down the petal, hangs, falls; and another gathers where it was.
const dropLayer = stage.layer({ w: 80, h: 80, seed: "drop" }); dew(dropLayer, [[40, 40, 18]], ["#e9a3a6", "#e2979d"], ["#fff6f0"], "dew");
const drop = stage.plane("drop", { depth: 6.4 }).sprite(dropLayer, { x: 0, y: 0, anchor: [40, 40] }), RUN = evenly([[548, 906], [550, 956], [562, 1014], [580, 1068]], 40).pts;
stage.loop({ seconds: SECONDS, fps: FPS, update({ frame, phase }) {
  const wave = (n, t = 0) => Math.sin((phase * n + t) * TAU), breath = wave(2), curl = hump(frame, 40, 66, 76, 106), spring = frame >= 66 && frame < 100 ? 0.0016 * Math.exp(-(frame - 66) / 9) * Math.sin((frame - 66) * 0.7) * (1 - ease(clamp((frame - 90) / 10))) : 0;
  const lean = 0.013 * wave(1) + 0.003 * wave(2, 0.3) + spring;
  sleeper.q.scaleY = 1 + 0.022 * breath; sleeper.q.scaleX = 1 + 0.006 * breath;
  hd0.dy = whisk.dy = -2.5 * breath; hd0.a = 0.012 * wave(2, -0.08); whisk.a = 0.012 * wave(2, -0.08) + 0.05 * Math.sin(frame * 1.6) * hump(frame, 94, 97, 101, 106); paws.dy = -0.8 * breath;
  const up = -(890 - 676) * 0.022 * breath; for (const q of [tail, shade, root]) q.dy = up; shade.dx = 12; shade.dy += 16;
  const k = "k" + Math.round(curl * LEVELS); tail.q.play(k); shade.q.play(k);
  riders.forEach(({ q, p, dx, dy, a }) => { [q.x, q.y] = about([p[0] + dx, p[1] + dy], FOOT, lean); q.rotation = lean + a; });
  buds.forEach((q, i) => { q.rotation = 0.009 * wave(1, 0.12 + i * 0.17); }); greens.forEach((q, i) => { q.rotation = 0.006 * wave(1, 0.2 + i * 0.3); });
  low.x = 16 * wave(1, 0.4);
  const run = clamp((frame - 24) / 30) ** 2.2, stretch = hump(frame, 54, 63, 65, 67), fall = Math.max(0, frame - 65), at = about(frame < 80 ? RUN[Math.round(run * 40)] : RUN[0], FOOT, lean), size = frame < 80 ? 1 : ease(clamp((frame - 82) / 32));
  drop.x = at[0]; drop.y = at[1] + 7 * stretch + 3.2 * fall * fall * (frame < 80 ? 1 : 0); drop.scaleX = size * (1 - 0.14 * stretch - 0.06 * run); drop.scaleY = size * (1 + 0.22 * stretch + 0.1 * run); drop.opacity = frame < 80 ? (drop.y < 1560 ? 1 : 0) : clamp((frame - 82) / 8);
} }).play();
