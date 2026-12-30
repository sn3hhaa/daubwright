// Holding paws, moving: the water takes them a little way apart, and they do not let go.
import { along, blob, brush, chalk, coat, createStage, curve, ellipse, hand, limb, line, melt, page, place0, shut, union } from "./soft.js";

const W = 1200, H = 1500, FPS = 15, SECONDS = 8, TAU = Math.PI * 2;
const stage = await createStage({ scale: 0.9, width: W, height: H, seed: "otters asleep", paper: "#fbeedd" }), h = hand(stage), bare = h.bare({ amount: 1, seed: "tide corner" });
const clamp = (v) => Math.max(0, Math.min(1, v)), ease = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t, hump = (f, a, b, c, d) => ease(clamp((f - a) / (b - a))) * (1 - ease(clamp((f - c) / (d - c)))), now = (l, f) => l.findLast(([a]) => f >= a)[1];
const single = (poses) => Object.fromEntries(Object.keys(poses).map((n) => [n, { poses: [n], holds: 1, repeat: true }]));
/** A thing painted once, in the picture's own coordinates, that can then move as one piece round a pivot. */
const part = (name, depth, [x, y, w, k], pivot, paint) => { const p = typeof paint === "function" ? { still: paint } : paint, poses = Object.fromEntries(Object.entries(p).map(([n, f]) => [n, (q) => f(q.view({ x: -x, y: -y }))])); return stage.actor({ plane: stage.plane(name, { depth }), at: pivot, sheet: { box: { w, h: k }, anchor: [pivot[0] - x, pivot[1] - y], boil: 1, poses }, clips: single(poses) }); };
const about = ([x, y], [ox, oy], a) => [ox + (x - ox) * Math.cos(a) - (y - oy) * Math.sin(a), oy + (x - ox) * Math.sin(a) + (y - oy) * Math.cos(a)];
{ const s = stage.plane("evening", { depth: 0 });
const flow = (x, y) => { const u = (x - 600) / 520, v = (y - 800) / 760; return Math.atan2(u / 520, -v / 760) * 1 + 0.1; };
place0(s, page(W, H), ["#f9cfae", "#f6bfa2", "#fbdcbc", "#f3b3a2", "#f8d3c0"], { seed: "water", angle: flow, n: 110, len: [180, 420], wid: [30, 90], jitter: 0.12, without: bare });
melt(s, [[980, 180, 420, 280, ["#fdeac2", "#fff1d0"], 0.85], [130, 1300, 420, 340, ["#d9a9b4", "#e2b6b8"], 0.7], [160, 300, 320, 300, ["#f4b6a4", "#f7c4b0"], 0.6], [1120, 1200, 300, 360, ["#e3b0b4", "#edbfb8"], 0.6], [600, 820, 330, 420, ["#dd9c96", "#e5a99c"], 0.6]], { soft: 90, seed: "evening" });
brush(s, page(W, H), ["#fdeccb", "#e8a79e", "#fbdcb8", "#d7a2ac"], { seed: "ripples", n: 95, len: [110, 330], wid: [7, 22], angle: 0, jitter: 0.07, dry: 0.45, taper: true, opacity: 0.85, bow: 0.2, without: bare });
h.sweep(s, curve([[760, 120], [960, 170], [1140, 280]]), ["#fffbe8", "#fde6b8"], { seed: "low sun", count: 6, spread: 120, press: 0.5 });
}
const slides = [0, 1, 2, 3].map((i) => { const s = stage.plane("slide" + i, { depth: 0.1 + i * 0.01, area: { x: -80, y: -40, w: W + 160, h: H + 80 } }); brush(s, page(W, H), ["#fdeccb", "#e8a79e", "#fbdcb8", "#d7a2ac"], { seed: "ripples" + i, n: 19, len: [110, 330], wid: [7, 22], angle: 0, jitter: 0.07, dry: 0.45, taper: true, opacity: 0.85, bow: 0.2, groups: 2, without: bare }); return s; });
const ring = (k, a, b) => curve(Array.from({ length: 14 }, (_, i) => { const t = a + (b - a) * i / 13; return [600 + Math.cos(t) * 470 * k, 800 + Math.sin(t) * 640 * k]; }));
const rings = [[1.02, -2.7, -1.9], [1.06, -1.1, -0.35], [1.0, 0.3, 0.9], [1.08, 2.3, 3.0], [1.22, -2.4, -1.75], [1.2, 0.75, 1.15], [1.2, 1.9, 2.4]].map((a, i) => part("ring" + i, 0.3, [-60, -60, W + 120, H + 200], [600, 800], (s) => chalk(s, ring(...a), "#fff6e2", { seed: "rings" + i, width: 9, wobble: 4 })));
function otter(cx, cy, rot, dir, tone, id, nod) {
  const q = Math.cos(rot), k = Math.sin(rot), P = (u, v) => [cx + u * q - v * k, cy + u * k + v * q], B = (l) => blob(l.map(([u, v]) => P(u, v))), C = (l) => curve(l.map(([u, v]) => P(u, v)));
  const [base, hair, dark, ln, face] = tone;
  const under = (s) => {
  s.wash(B([[-150, 60], [0, 20], [160, 80], [190, 380], [130, 700], [40, 860], [-60, 860], [-120, 680], [-180, 380]]), { color: "#b4707a", soft: 40, opacity: 0.5, patches: 0, family: 0, mottle: 0.2, seed: id + "under" });
  }, body0 = (s) => {
  const tp = [P(0, 560), P(10 * dir, 700), P(34 * dir, 820), P(76 * dir, 900)], tail = limb(tp, [120, 88, 56, 12]);
  coat(s, h, tail, { base, hair, flow: along(tp), n: 50, len: [40, 80], wid: [8, 16], seed: id + "tail", edge: { len: [10, 22], wid: [3, 6], step: 8 } }); line(s, tail, ln, { seed: id + "tail line" });
  const body = B([[-74, 70], [-128, 170], [-152, 320], [-146, 460], [-104, 580], [-40, 628], [40, 628], [104, 580], [146, 460], [152, 320], [128, 170], [74, 70]]), bf = along([P(-60, 60), P(-130, 300), P(-60, 620)], [P(60, 60), P(130, 300), P(60, 620)], [P(0, 60), P(0, 620)]);
  coat(s, h, body, { base, hair, flow: bf, n: 210, len: [40, 90], wid: [8, 18], shade: B([[90 * dir, 80], [170 * dir, 200], [170 * dir, 520], [70 * dir, 640], [110 * dir, 420]]), dark, seed: id + "body", edge: { len: [10, 24], wid: [3, 7], step: 8 } });
  const belly = B([[-52, 110], [-88, 220], [-98, 350], [-80, 470], [0, 540], [80, 470], [98, 350], [88, 220], [52, 110]]);
  s.wash(belly, { color: face, soft: 16, opacity: 0.6, patches: 0, family: 0, mottle: 0.4, seed: id + "belly" }); brush(s, belly, [...face, "#f8e6cd"], { seed: id + "belly hair", n: 70, len: [36, 80], wid: [7, 15], angle: bf, jitter: 0.25, dry: 0.4, taper: true, opacity: 0.55 });
  line(s, body, ln, { seed: id + "body line", breaks: 0.5 });
  // feet, up in the air as otters keep them
  [-1, 1].forEach((d, i) => { const f = B([[d * 40, 560], [d * 24, 610], [d * 30, 668], [d * 52, 690], [d * 72, 682], [d * 92, 690], [d * 108, 664], [d * 104, 610], [d * 84, 566]]); coat(s, h, f, { base: dark, hair: [base[0], dark[0]], flow: () => rot + 1.57, n: 16, len: [26, 50], wid: [6, 11], seed: id + "foot" + i, edge: { len: [6, 12], wid: [2, 4], step: 8 } }); line(s, f, ln, { seed: id + "foot line" + i, breaks: 0.35 }); s.stroke([C([[d * 52, 640], [d * 52, 682]]), C([[d * 76, 636], [d * 74, 678]])], { color: ln, width: 3.5, tooth: 0.4, seed: id + "toes" + i }); });
  }, head0 = (s) => {
  // head
  const t = rot + nod, qq = Math.cos(t), kk = Math.sin(t), Q = (u, v) => [cx + u * qq - v * kk, cy + u * kk + v * qq], BB = (l) => blob(l.map(([u, v]) => Q(u, v)));
  [-1, 1].forEach((d, i) => { const e = ellipse(...Q(d * 104, -52), 26, 24, t); s.wash(e, { color: base, patches: 0, pooling: 0.5, seed: id + "ear" + i }); s.wash(ellipse(...Q(d * 104, -48), 14, 12, t), { color: dark, patches: 0, opacity: 0.7, seed: id + "ear in" + i }); line(s, e, ln, { seed: id + "ear line" + i, breaks: 0.3 }); });
  const hd = BB([[0, -122], [-68, -108], [-114, -54], [-128, 14], [-112, 76], [-60, 116], [0, 126], [60, 116], [112, 76], [128, 14], [114, -54], [68, -108]]), hf = (x, y) => Math.atan2(y - Q(0, 24)[1], x - Q(0, 24)[0]);
  coat(s, h, hd, { base, hair, flow: hf, n: 120, len: [26, 60], wid: [7, 14], lit: BB([[-70, -96], [0, -118], [70, -96], [50, -60], [-50, -60]]), light: "#fbe3c6", seed: id + "head", edge: { len: [10, 20], wid: [3, 6], step: 8 } });
  const mask = BB([[0, -24], [-50, -34], [-98, -8], [-106, 44], [-76, 92], [0, 112], [76, 92], [106, 44], [98, -8], [50, -34]]);
  s.wash(mask, { color: face, soft: 9, opacity: 0.85, patches: 0, family: 0, mottle: 0.4, within: hd, seed: id + "mask" }); brush(s, mask, [...face, "#fbeedb"], { seed: id + "mask hair", n: 44, len: [22, 48], wid: [5, 11], angle: hf, jitter: 0.25, dry: 0.35, taper: true, opacity: 0.6, within: hd });
  s.wash(BB([[-52, 40], [-28, 18], [0, 26], [28, 18], [52, 40], [44, 72], [14, 80], [0, 70], [-14, 80], [-44, 72]]), { color: ["#fdf3e2", "#f8e7d0"], patches: 0, pooling: 0.3, soft: 3, seed: id + "muzzle" });
  s.wash(BB([[-24, 10], [0, 4], [24, 10], [20, 26], [0, 38], [-20, 26]]), { color: ["#7d4a48", "#6b3d40"], patches: 0, seed: id + "nose" }); s.dabs([Q(-8, 13)], { color: "#e6b3a4", size: 6, tooth: 0, seed: id + "nose light" });
  s.stroke([curve([Q(0, 38), Q(0, 56)]), curve([Q(-26, 58), Q(-12, 66), Q(0, 56), Q(12, 66), Q(26, 58)])], { color: ln, width: 4.5, tooth: 0.25, seed: id + "mouth" });
  shut(s, ...Q(-56, 0), 42, "#5b3638", { width: 7.5, tilt: t + 0.12, seed: id + "eyeL" }); shut(s, ...Q(56, 0), 42, "#5b3638", { width: 7.5, tilt: t - 0.12, seed: id + "eyeR" });
  [-1, 1].forEach((d) => h.rub(s, ellipse(...Q(d * 78, 40), 22, 15), "#ee9484", { seed: id + "cheek" + d, press: 0.5, film: 0.45, width: 8, within: hd }));
  s.stroke([[-1, 40, 34], [-1, 52, 56], [1, 40, 34], [1, 52, 56]].map(([d, y, y2]) => curve([Q(d * 40, y + 6), Q(d * 90, y2), Q(d * 146, y2 + 10)])), { color: "#fffaf0", width: 3, tooth: 0.4, seed: id + "whiskers" });
  line(s, hd, ln, { seed: id + "head line", breaks: 0.45 });
  };
  return { P, rot, under, body: body0, head: head0 };
}
const brown = [["#b98767", "#a87558", "#c6977a"], ["#d3a684", "#9a6a50", "#c39272", "#e0ba98", "#875a47"], ["#8a5a4c", "#7d5048"], "#6d4039", ["#f0d6b8", "#e8c8a6"]];
const cocoa = [["#a3867c", "#927469", "#b2968a"], ["#c0a698", "#836459", "#ab8d80", "#cfb8a9", "#755850"], ["#745650", "#6a4d4a"], "#573e40", ["#eedccb", "#e2cbb8"]];
const A = otter(372, 440, 0.12, -1, brown, "a", 0.16), O = otter(828, 470, -0.13, 1, cocoa, "b", -0.2);
const arm = (s, p, w, t, id) => { const q = limb(p, w); coat(s, h, q, { base: t[0], hair: t[1], flow: along(p), n: 44, len: [28, 62], wid: [6, 13], seed: id, edge: { len: [8, 18], wid: [2.5, 5], step: 8 } }); line(s, q, t[3], { seed: id + "line", breaks: 0.45, without: ellipse(...p[0], 78, 78) }); };
const toe = (s, pts, c, id) => s.stroke(pts.map((q) => curve(q)), { color: c, width: 5, tooth: 0.25, taper: 0.4, seed: id });
const make = (k, id, x, y, tone, d) => { const mid = k.P(0, 330), nape = k.P(0, 80), box = [x, y, 560, 1130];
  return { mid, nape, k, under: part(id + " shade", 1, box, mid, k.under), body: part(id + " body", 2, box, mid, (s) => { k.body(s); arm(s, [k.P(-d * 112, 190), k.P(-d * 120, 300), k.P(-d * 40, 330), k.P(-d * -6, 296)], [74, 66, 52, 44], tone, id + " out"); toe(s, [-12, 0, 12].map((e) => [k.P(d * 24, 292 + e), k.P(d * 12, 294 + e), k.P(d * 2, 298 + e)]), d < 0 ? "#4c3536" : "#5f3530", "tucked" + id); }), head: part(id + " head", 2.5, [x, y, 560, 460], nape, k.head) }; };
const left = make(A, "a", 60, 270, brown, 1), right = make(O, "b", 580, 290, cocoa, -1);

// one strand of kelp for a blanket, tucked round them both
const weed = ["#a8a56c", "#b8b27c", "#949760"], weedS = ["#d0c993", "#898c58", "#c1b981", "#a3a066"], weedL = "#6a6a40";
const ribbon = (s, p, w, i, o = {}) => { const q = limb(p, w); s.wash(limb(p.map(([x, y]) => [x + 4, y + 15]), w), { color: "#8b5558", soft: 9, opacity: 0.45, patches: 0, family: 0, seed: "weed shade" + i, ...o }); s.wash(q, { color: weed, patches: 0.2, pooling: 0.6, mottle: 0.5, family: 0.05, wobble: 5, seed: "weed" + i, ...o }); brush(s, q, weedS, { seed: "weed strokes" + i, n: 26, len: [50, 130], wid: [6, 14], angle: along(p), jitter: 0.1, dry: 0.35, taper: true, opacity: 0.75, ...o }); line(s, q, weedL, { seed: "weed line" + i, breaks: 0.55, width: 3.6 }); };
const MID = [610, 940], loose = [[[196, 930], [40, 860, 220, 460], 0], [[1012, 950], [940, 880, 260, 370], 1], [[590, 960], [500, 890, 190, 500], 2], [[640, 960], [570, 890, 200, 300], 3]].map(([p, box, i]) => ({ p, q: part("strand" + i, 3 + i * 0.01, box, p, [
  (s) => ribbon(s, [[196, 930], [130, 990], [96, 1080], [126, 1160], [84, 1250]], [34, 46, 40, 34, 6], 0),
  (s) => ribbon(s, [[1012, 950], [1080, 1010], [1088, 1100], [1128, 1180]], [30, 44, 34, 5], 1),
  (s) => ribbon(s, [[590, 960], [566, 1050], [610, 1130], [578, 1230], [612, 1320]], [26, 48, 40, 36, 6], 2),
  (s) => ribbon(s, [[640, 960], [690, 1040], [672, 1120]], [22, 38, 5], 3)
][i]) }));
const blanket = part("blanket", 3.5, [120, 820, 980, 280], MID, (s) => {
ribbon(s, [[184, 884], [260, 946], [360, 962], [440, 940], [520, 926], [610, 960], [700, 940], [770, 958], [860, 972], [950, 948], [1026, 892]], [40, 66, 74, 66, 50, 46, 50, 66, 74, 66, 40], 4);
ribbon(s, [[200, 960], [280, 1010], [380, 1020], [468, 976]], [20, 40, 40, 14], 5);
ribbon(s, [[742, 984], [820, 1026], [920, 1016], [1006, 958]], [14, 40, 40, 20], 6);
});
// The arms between them reach from a shoulder to the held paws, wherever those are.
const reach = (name, depth, p, w, tone, id) => { const a = Math.atan2(p.at(-1)[1] - p[0][1], p.at(-1)[0] - p[0][0]), len = Math.hypot(p.at(-1)[0] - p[0][0], p.at(-1)[1] - p[0][1]), l = p.map((v) => { const [x, y] = about(v, p[0], -a); return [x - p[0][0] + 110, y - p[0][1] + 120]; }); return { from: p[0], to: p.at(-1), len, q: stage.actor({ plane: stage.plane(name, { depth }), at: p[0], sheet: { box: { w: Math.ceil(len) + 220, h: 240 }, anchor: [110, 120], boil: 1, poses: { still: (s) => arm(s, l, w, tone, id) } }, clips: single({ still: 0 }) }) }; };
const CLASP = [612, 716], armB = reach("arm b", 4, [O.P(-104, 190), [668, 712], [604, 722]], [74, 58, 50], cocoa, "b in"), armA = reach("arm a", 4.1, [A.P(104, 190), [532, 706], [606, 712]], [74, 58, 52], brown, "a in");
const clasp = part("clasp", 4.2, [540, 640, 150, 150], CLASP, (s) => {
toe(s, [[[632, 698], [620, 696], [606, 700]], [[636, 712], [622, 711], [606, 713]], [[630, 727], [618, 725], [604, 726]]], "#5f3530", "clasp");
toe(s, [[[590, 738], [598, 746], [612, 746]], [[606, 736], [612, 742], [624, 741]]], "#45302f", "clasp under");
});
const laps = [[[190, 640], [170, 780], [160, 900]], [[1010, 640], [1040, 780], [1046, 860]], [[470, 1010], [520, 1060], [600, 1080], [690, 1050], [730, 1000]], [[540, 560], [600, 590], [660, 566]]].map((l, i) => { const s = stage.plane("lap" + i, { depth: 5 }); chalk(s, curve(l), "#fff3dc", { seed: "lap" + i, width: 9 }); return s; });

stage.loop({ seconds: SECONDS, fps: FPS, update({ frame, phase }) {
  const wave = (n, t = 0) => Math.sin((phase * n + t) * TAU), apart = hump(frame, 18, 56, 64, 98), close = hump(frame, 90, 100, 104, 118), drift = 30 * apart - 5 * close;
  slides.forEach((s, i) => { s.x = [20, -24, 17, -20][i] * wave(1, i * 0.27); s.y = 5 * wave(1, i * 0.27 + 0.25); });
  rings.forEach((q, i) => { q.scaleX = q.scaleY = 1 + 0.012 * wave(1, i * 0.13) + 0.012 * apart; q.opacity = 0.75 + 0.25 * wave(1, i * 0.29); });
  const place = (o, side, t) => { const c = [o.mid[0] + side * drift, o.mid[1] + 6 * wave(2, t)], a = -side * 0.045 * apart + 0.012 * wave(1, t + 0.1), T = (p) => { const v = about(p, o.mid, a); return [v[0] + c[0] - o.mid[0], v[1] + c[1] - o.mid[1]]; };
    for (const q of [o.under, o.body]) { q.x = c[0]; q.y = c[1]; q.rotation = a; } o.body.scaleX = 1 + 0.007 * wave(2, t + 0.3);
    [o.head.x, o.head.y] = T(o.nape); o.head.rotation = a + side * 0.05 * apart - side * 0.03 * close + 0.012 * wave(2, t + 0.15); return T; };
  const TA = place(left, -1, 0), TO = place(right, 1, 0.12), ya = 6 * wave(2), yo = 6 * wave(2, 0.12), held = [CLASP[0] + 2 * wave(1, 0.2), CLASP[1] + (ya + yo) / 2 - 3 * apart];
  for (const [o, T] of [[armA, TA], [armB, TO]]) { const s = T(o.from), e = [o.to[0] + held[0] - CLASP[0], o.to[1] + held[1] - CLASP[1]]; [o.q.x, o.q.y] = s; o.q.rotation = Math.atan2(e[1] - s[1], e[0] - s[0]); o.q.scaleX = Math.hypot(e[0] - s[0], e[1] - s[1]) / o.len; }
  clasp.x = held[0]; clasp.y = held[1];
  const wide = 1 + drift / 236, tip = (yo - ya) / 456, K = (p) => { const v = about([MID[0] + (p[0] - MID[0]) * wide, p[1]], MID, tip); return [v[0], v[1] + (ya + yo) / 2]; };
  [blanket.x, blanket.y] = K(MID); blanket.scaleX = wide; blanket.rotation = tip;
  loose.forEach(({ p, q }, i) => { [q.x, q.y] = K(p); q.rotation = tip + 0.05 * wave(1, i * 0.21) + 0.02 * wave(2, i * 0.3) - [-0.05, 0.05, 0, 0][i] * apart; });
  laps.forEach((s, i) => { s.x = [-drift, drift, 0, 0][i] + 5 * wave(1, i * 0.3); s.y = 4 * wave(2, i * 0.3); s.opacity = 0.75 + 0.25 * wave(2, i * 0.27); });
} }).play();
