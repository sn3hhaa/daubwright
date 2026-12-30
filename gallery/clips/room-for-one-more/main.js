// Room for one more, moving: she breathes, they all go up and down, and one of them slips.
import { along, blob, brush, chalk, place0, coat, createStage, curve, ellipse, fringe, hand, limb, line, makeRng, melt, page, shut, sliver, union, veil } from "./soft.js";

const W = 1200, H = 1500, FPS = 15, SECONDS = 8, TAU = Math.PI * 2;
const stage = await createStage({ scale: 0.9, width: W, height: H, seed: "capybara ferry", paper: "#f8efdf" }), h = hand(stage), bare = h.bare({ amount: 1, seed: "pond corners" });
const clamp = (v) => Math.max(0, Math.min(1, v)), ease = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t, hump = (f, a, b, c, d) => ease(clamp((f - a) / (b - a))) * (1 - ease(clamp((f - c) / (d - c)))), now = (l, f) => l.findLast(([a]) => f >= a)[1];
const single = (poses) => Object.fromEntries(Object.keys(poses).map((n) => [n, { poses: [n], holds: 1, repeat: true }]));
/** A thing painted once, in the picture's own coordinates, that can then move as one piece round a pivot. */
const part = (name, depth, [x, y, w, k], pivot, paint) => { const p = typeof paint === "function" ? { still: paint } : paint, poses = Object.fromEntries(Object.entries(p).map(([n, f]) => [n, (q) => f(q.view({ x: -x, y: -y }))])); return stage.actor({ plane: stage.plane(name, { depth }), at: pivot, sheet: { box: { w, h: k }, anchor: [pivot[0] - x, pivot[1] - y], boil: 1, poses }, clips: single(poses) }); };
const about = ([x, y], [ox, oy], a) => [ox + (x - ox) * Math.cos(a) - (y - oy) * Math.sin(a), oy + (x - ox) * Math.sin(a) + (y - oy) * Math.cos(a)];
const ink = "#6b3f3c";
{ const s = stage.plane("morning", { depth: 0 });
// morning, laid wet from top to bottom
place0(s, page(W, H), ["#f6e6c4", "#efdcc0", "#e2e4cc", "#f5d6c2", "#d8e0c8"], { seed: "air", angle: -0.16, n: 80, without: bare });
melt(s, [[860, 330, 420, 340, ["#fde9b0", "#fff3d0"], 0.85], [180, 260, 380, 300, ["#cfdccb", "#dbe4d2"], 0.7], [300, 640, 520, 190, ["#f4c6b4", "#f7d5c0"], 0.7], [1020, 700, 420, 150, ["#c8d8ca", "#d9e0ce"], 0.7]], { soft: 90, seed: "dawn" });
melt(s, [[880, 300, 250, 240, ["#fcd7a4", "#fbdcb0"], 0.8]], { soft: 60, seed: "glow" });
s.wash(ellipse(880, 300, 128, 124), { color: ["#ffe9ae", "#ffdf9c", "#fff0c4"], family: 0, patches: 0.4, pooling: 0.6, mottle: 0.4, wobble: 5, rough: 0.5, seed: "sun" });
h.rub(s, ellipse(880, 300, 190, 180), "#fff3cf", { seed: "sun bloom", angle: -0.3, press: 0.45, film: 0.12, width: 15 });
// the far bank, half gone
for (const [y, c, o, k] of [[600, ["#bccdb9", "#cbd6c0"], 0.75, 0], [690, ["#a3bba6", "#b7c9b0"], 0.8, 1]]) s.wash(blob([[-40, y + 30], [120, y - 60 + k * 20], [300, y - 20], [480, y - 80 + k * 60], [700, y - 10], [900, y - 60 + k * 10], [1080, y - 20], [1240, y - 70], [1240, y + 150], [-40, y + 150]]), { color: c, soft: 16 - k * 8, opacity: o, patches: 0.4, mottle: 0.4, family: 0, wobble: 9, seed: "bank" + k });
veil(s, blob([[-40, 560], [600, 500], [1240, 540], [1240, 770], [-40, 780]]), ["#b3c8b2", "#9fb9a4", "#d5dcc4", "#f0cfbc"], { seed: "bank strokes", n: 34, len: [140, 340], wid: [18, 50], opacity: 0.5 });
const water = blob([[-40, 790, 1], [1240, 780, 1], [1240, 1540, 1], [-40, 1540, 1]]);
s.wash(water, { color: ["#c3d3c1", "#d9dcc6", "#aac4b8", "#ecd6c2"], soft: 14, patches: 0.5, mottle: 0.35, variation: 1, family: 0.05, pooling: 0, angle: 0, wobble: 6, seed: "water", without: bare });
veil(s, water, ["#a9c5bb", "#e9d9c0", "#c5d6c4", "#f0cdbb", "#97b7ae"], { seed: "water strokes", n: 62, len: [180, 460], wid: [14, 44], angle: 0, jitter: 0.04, opacity: 0.8, without: bare });
melt(s, [[870, 1330, 230, 150, ["#fbe8b8", "#fdf0cd"], 0.7], [240, 1390, 380, 130, ["#86aaa2", "#9dbcb0"], 0.55], [600, 780, 760, 56, ["#fbf0dc", "#f6e4d2"], 0.9]], { soft: 55, seed: "water pools" });
h.sweep(s, curve([[560, 200], [820, 170], [1120, 230]]), ["#fff6da", "#f9d9bd"], { seed: "sky chalk", count: 4, spread: 90, press: 0.35 });
}
const wide = { x: -80, y: 780, w: W + 160, h: 760 }, slides = [0, 1, 2].map((i) => { const s = stage.plane("slide" + i, { depth: 0.2 + i * 0.01, area: wide }); veil(s, blob([[-70, 850, 1], [W + 70, 850, 1], [W + 70, 1480, 1], [-70, 1480, 1]]), ["#a9c5bb", "#e9d9c0", "#c5d6c4", "#f0cdbb", "#97b7ae"], { seed: "slide" + i, n: 13, len: [180, 420], wid: [12, 34], angle: 0, jitter: 0.04, opacity: 0.6, groups: 2, without: bare }); return s; });
const refl = [0, 1, 2].map((i) => { const s = stage.plane("reflection" + i, { depth: 0.3 + i * 0.01 }); brush(s, blob([[150, 1010], [1050, 1010], [1010, 1160], [820, 1250], [420, 1240], [180, 1130]]), ["#a57f6c", "#b9937a", "#8d8274", "#c7a78c"], { seed: "reflection" + i, n: 25, len: [110, 300], wid: [10, 26], angle: 0, jitter: 0.03, bow: 0.04, dry: 0.4, taper: true, opacity: 0.6, groups: 2, clip: false }); return s; });

// The mother, all in one piece, without the eye.
const body = blob([[372, 1010, 1], [352, 900], [392, 800], [425, 640], [500, 596], [620, 610], [760, 612], [890, 634], [990, 706], [1046, 820], [1060, 930], [1050, 1010, 1]]);
const head = blob([[492, 640], [470, 566], [420, 532], [360, 532], [290, 552], [214, 584], [160, 616], [140, 660], [140, 722], [158, 774], [206, 800], [280, 812], [340, 838], [410, 860], [480, 800]]);
const ears = [blob([[428, 556], [424, 512], [440, 482], [470, 484], [484, 512], [474, 560]]), blob([[382, 540], [376, 508], [388, 484], [408, 486], [418, 512], [414, 540]])];
const all = union([body, head]), flow = along([[150, 690], [300, 660], [430, 660], [560, 720], [800, 720], [980, 780], [1050, 960]], [[180, 780], [330, 810], [420, 880], [600, 900], [900, 900], [1040, 1000]]);
const furB = ["#c0946f", "#b08261", "#cda37d"], hair = ["#d8b08a", "#a87a5a", "#c89a74", "#e4c09c", "#966a50"];
const LOW = [700, 1012], DUCKS = [[916, 652, 1.2, 1, "d4", 0.2], [748, 624, 1.24, -1, "d3", 0.02], [596, 644, 1.16, -1, "d2", -0.06], [318, 546, 0.82, -1, "d5", -0.2]];
const mother = part("mother", 1, [80, 430, 1040, 640], LOW, (s) => {
s.wash(ears[1], { color: ["#94685180".slice(0, 7), "#a4765c"], patches: 0, seed: "far ear" });
coat(s, h, all, { base: furB, hair, flow, n: 420, len: [46, 110], wid: [9, 22], op: 0.75, shade: [blob([[350, 900], [480, 870], [700, 930], [1060, 900], [1070, 1020], [350, 1020]]), blob([[190, 790], [330, 800], [470, 840], [440, 930], [350, 880]])], dark: ["#8a5b4a", "#7d5550"], lit: [blob([[500, 640], [760, 606], [960, 670], [1030, 780], [900, 720], [700, 680], [520, 700]]), blob([[170, 612], [300, 550], [440, 530], [470, 570], [330, 590], [190, 640]])], light: "#f8dfb8", seed: "mother" });
coat(s, h, ears[0], { base: ["#a87a5e", "#bb8d6c"], hair: ["#c89a74", "#966a50"], flow: -1.4, n: 10, len: [20, 40], wid: [5, 9], seed: "ear", edge: { len: [8, 16], wid: [3, 6] } });
s.wash(blob([[440, 548], [438, 514], [452, 498], [466, 512], [464, 548]]), { color: "#8a5752", patches: 0, opacity: 0.7, soft: 3, seed: "ear in" });
// her face: heavy muzzle, sleepy lid
s.wash(blob([[140, 640], [170, 612], [214, 612], [236, 650], [232, 720], [206, 760], [160, 762], [142, 716]]), { color: ["#8f6454", "#a1755f"], soft: 18, opacity: 0.55, patches: 0, within: head, seed: "muzzle" });
s.wash(blob([[156, 636], [176, 628], [186, 642], [172, 654], [158, 652]]), { color: "#5a3334", patches: 0, seed: "nostril" });
s.stroke([curve([[150, 730], [186, 748], [240, 744], [276, 726]])], { color: ink, width: 6, tooth: 0.3, taper: 0.7, seed: "mouth" });
h.rub(s, ellipse(300, 690, 44, 28), "#ec9f8a", { seed: "cheek", press: 0.5, film: 0.3, width: 10, within: head });
line(s, all, ink, { seed: "line", breaks: 0.55, without: [ellipse(700, 600, 340, 70), blob([[300, 960], [1100, 960], [1100, 1040], [300, 1040]])] });
for (const [x, y, k, , seed] of DUCKS.slice(0, 3)) h.rub(s, ellipse(x, y + 10 * k, 80 * k, 16 * k), "#7d5146", { seed: seed + "under", angle: 0, press: 0.5, film: 0.5, width: 9, within: all });
});
const EYE = [354, 606], eyeball = (gx, gy, lid = 0) => (s) => {
  if (lid === 2) { s.stroke(curve([[328, 606], [344, 616], [366, 617], [386, 609]]), { color: "#5a3334", width: 9, tooth: 0.15, seed: "lid" }); return; }
  if (gx || gy) s.wash(ellipse(354, 606, 17, 14, 0.1), { color: "#f0d8ba", patches: 0, seed: "eye white" });
  s.wash(ellipse(354 + gx, 606 + gy, gx || gy ? 12.5 : 15, gx || gy ? 12 : 13, 0.1), { color: "#3d2228", patches: 0, seed: "eye" });
  s.stroke(curve([[326, 608 - lid], [344, 598 - lid], [368, 598 - lid], [388, 608]]), { color: "#5a3334", width: 9, tooth: 0.15, seed: "lid" });
  s.dabs([[359 + gx * 1.2, 606 + gy * 1.3]], { color: "#fbe8cc", size: 5, squash: 0.95, tooth: 0, seed: "eye light" });
};
const eye = part("eye", 1.1, [280, 540, 150, 130], EYE, { rest: eyeball(0, 0), half: eyeball(-3, -2), up: eyeball(-5, -4, 3), shut: eyeball(0, 0, 2) });

// the passengers
const down = ["#f7dc8c", "#f2cd6c", "#fbe8ac"], downH = ["#fdeeb8", "#f4d274", "#e9bb58", "#fff4cf"], dl = "#a8683c";
function duckling(s, x, y, k, dir, seed, tip = 0) {
  const P = (u, v) => { const a = u * dir * k, b = v * k, q = Math.cos(tip), m = Math.sin(tip); return [x + a * q - b * m, y + a * m + b * q]; }, B = (l) => blob(l.map(([u, v, c]) => (c ? [...P(u, v), c] : P(u, v))));
  const bod = B([[-74, -30], [-88, -52, 1], [-58, -58], [-20, -78], [30, -80], [68, -56], [76, -20], [52, 6], [0, 12], [-50, 6]]), hd = B([[18, -66], [22, -100], [48, -120], [80, -114], [98, -88], [92, -58], [66, -42], [34, -46]]);
  const f = along([P(80, -60), P(0, -50), P(-90, -40)]);
  coat(s, h, bod, { base: down, hair: downH, flow: f, op: 0.6, n: 34, len: [16 * k, 40 * k], wid: [5 * k, 11 * k], shade: B([[-80, -14], [0, -10], [76, -20], [60, 20], [-60, 20]]), dark: ["#d9994e", "#cf8c52"], soft: 14, seed: seed + "b", edge: { len: [9, 19], wid: [2.5, 5], step: 6, lean: 0.35, flow: undefined } });
  s.stroke(curve([P(-52, -36), P(-26, -14), P(14, -16), P(30, -36)]), { color: dl, width: 4, tooth: 0.5, taper: 0.8, seed: seed + "wing" });
  coat(s, h, hd, { base: ["#fae39c", "#f6d67c"], hair: downH, flow: f, op: 0.5, n: 16, len: [12 * k, 28 * k], wid: [4 * k, 9 * k], shade: B([[24, -58], [60, -50], [92, -58], [70, -34], [30, -38]]), dark: ["#dda054"], soft: 10, seed: seed + "h", edge: { len: [7, 15], wid: [2, 4.5], step: 6, lean: 0.35, flow: undefined } });
  s.wash(B([[88, -82], [112, -74], [122, -62], [108, -56], [88, -60]]), { color: ["#e58f5c", "#d97a50"], patches: 0, seed: seed + "bill" });
  s.stroke(curve([P(92, -68), P(106, -65), P(118, -62)]), { color: "#a04f3c", width: 2.6, tooth: 0.2, seed: seed + "bill line" });
  shut(s, ...P(68, -82), 22 * k, "#6a3a34", { width: 5, tilt: 0.1 * dir, seed: seed + "eye" });
  h.rub(s, ellipse(...P(62, -62), 12 * k, 8 * k), "#f09a7c", { seed: seed + "cheek", press: 0.5, film: 0.4, width: 6, within: hd });
}

const ducks = DUCKS.map(([x, y, k, dir, seed, tip], i) => ({ x, y, i, q: part("duck" + i, 1.2 + i * 0.01, [x - 170, y - 210, 340, 280], [x, y], (s) => { if (i === 3) h.rub(s, ellipse(x + 4, y + 6, 66, 11, -0.25), "#7d5146", { seed: "d5under", angle: -0.25, press: 0.45, film: 0.4, width: 8 }); duckling(s, x, y, k, dir, seed, tip); }) }));

// where she meets the water, the mist that comes over it, and light coming along to her
const r = makeRng("ripples"), meets = [sliver(700, 1004, 860, 22, r), sliver(250, 1016, 420, 13, r), sliver(980, 1022, 440, 14, r)], path = Array.from({ length: 26 }, (_, i) => sliver(860 + (r() + r() - 1) * 190, 1070 + i * 15, r.range(70, 210), r.range(7, 17), r));
const edge = stage.plane("waterline", { depth: 2, area: { x: -60, y: 940, w: W + 120, h: 140 } }); edge.wash(meets, { color: ["#f7ecd4", "#e4e4d0"], patches: 0, dry: 0.35, rough: 0.6, seed: "waterline" });
const edgeChalk = stage.plane("waterline chalk", { depth: 2.1 }); h.rub(edgeChalk, blob([[300, 975], [700, 990], [1080, 972], [1120, 1020], [700, 1036], [280, 1020]]), "#fff6e2", { seed: "waterline chalk", angle: 0, press: 0.5, film: 0.2, width: 9 });
const ripples = [[[60, 1066], [200, 1050], [360, 1064]], [[120, 1140], [300, 1122], [520, 1142]], [[760, 1090], [930, 1074], [1120, 1094]], [[640, 1200], [860, 1180], [1080, 1204]], [[260, 1290], [420, 1278], [600, 1292]]].map((l, i) => { const s = stage.plane("ripple" + i, { depth: 2.2 }); chalk(s, curve(l), "#fff8e8", { seed: "ripples" + i, width: 8 }); return s; });
const glints = [0, 1, 2, 3].map((i) => { const s = stage.plane("glint" + i, { depth: 2.3 }); s.wash(path.filter((_, k) => k % 4 === i), { color: ["#fff0c4", "#fde0ae", "#fff7e0"], patches: 0, dry: 0.3, rough: 0.6, opacity: 0.85, seed: "sun path" + i }); return s; });
const mist = [0, 1].map((i) => { const s = stage.plane("mist" + i, { depth: 2.4, area: { x: -420, y: 660, w: W + 840, h: 860 } }); melt(s, [[380, 990, 200, 34, ["#f5ead6"], 0.6], [80, 960, 260, 60, ["#fbf1de"], 0.75], [1160, 950, 230, 70, ["#fbf1de"], 0.8], [600, 1420, 700, 60, ["#f3e6d2"], 0.4], [120, 760, 300, 34, ["#fbf1de"], 0.5], [1130, 740, 240, 30, ["#fbf1de"], 0.5]], { soft: 50, seed: "mist" }); return s; });
const reed = (list, tops, i) => (s) => { s.stroke(list.map(([a, b, c, d]) => curve([[a, b], [(a + c) / 2 - 8, (b + d) / 2], [c, d]])), { color: ["#7f9c84", "#94ad90"], width: 11, tooth: 0.35, taper: 0.8, seed: "reeds" + i }); s.wash(tops, { color: ["#a9795e", "#b98a68"], patches: 0, rough: 0.5, seed: "bulrush" + i }); };
const reeds = [part("reeds left", 3, [-80, 880, 280, 600], [60, 1450], reed([[60, 1420, 40, 980], [96, 1440, 120, 1040], [28, 1430, -10, 1060]], limb([[40, 990], [34, 930]], [18, 15]), 0)), part("reeds right", 3, [1040, 960, 260, 530], [1158, 1455], reed([[1140, 1450, 1168, 1060], [1176, 1450, 1130, 1130]], limb([[1168, 1070], [1174, 1016]], [17, 14]), 1))];

const LOOK = [[0, "rest"], [16, "shut"], [18, "rest"], [36, "half"], [39, "up"], [86, "half"], [89, "shut"], [92, "rest"]];
stage.loop({ seconds: SECONDS, fps: FPS, update({ frame, phase }) {
  const wave = (n, t = 0) => Math.sin((phase * n + t) * TAU), grow = 1 + 0.015 * wave(2), lift = (y) => (y - LOW[1]) * (grow - 1);
  slides.forEach((s, i) => { s.x = [22, -26, 18][i] * wave(1, i * 0.31); s.y = 3 * wave(2, i * 0.3); });
  refl.forEach((s, i) => { s.x = 11 * wave(1, i / 3); s.y = 3 * wave(2, i / 3); });
  mother.scaleY = grow; eye.play(now(LOOK, frame)); eye.y = EYE[1] + lift(EYE[1]);
  // The small one on her nose lets go in his sleep, then shuffles back up.
  const slip = clamp((frame - 28) / 13) ** 2 * (1 - ease(clamp((frame - 62) / 24))), shuffle = Math.sin((frame - 62) / 24 * Math.PI * 6) * hump(frame, 62, 66, 80, 87), nestle = hump(frame, 86, 90, 91, 98);
  ducks.forEach(({ x, y, i, q }) => { q.y = y + lift(y) + 2; q.scaleY = 1 + 0.018 * wave(2, -0.06 - i * 0.03); q.scaleX = 1 - 0.006 * wave(2, -0.06 - i * 0.03); if (i === 3) { q.x = x - 50 * slip + 2 * shuffle; q.y += 21 * slip - 3 * Math.abs(shuffle); q.rotation = -0.16 * slip + 0.07 * shuffle; q.scaleY -= 0.05 * nestle; q.scaleX += 0.03 * nestle; } });
  edge.x = 10 * wave(1); edgeChalk.x = -9 * wave(1, 0.2); edgeChalk.opacity = 0.8 + 0.2 * wave(2, 0.3);
  ripples.forEach((s, i) => { s.x = 14 * wave(1, i * 0.23); s.opacity = 0.75 + 0.25 * wave(2, i * 0.23); });
  glints.forEach((s, i) => { s.x = 6 * wave(1, i / 4); s.opacity = 0.7 + 0.3 * wave(2, i / 4); });
  mist.forEach((s, i) => { const u = (phase + i / 2) % 1; s.x = -95 + 190 * u; s.opacity = Math.sin(Math.PI * u) ** 2; });
  reeds.forEach((q, i) => { q.rotation = 0.014 * wave(1, 0.1 + i * 0.2); });
} }).play();
