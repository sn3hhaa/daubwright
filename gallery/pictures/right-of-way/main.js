import { bend, blob, bounds, brush, createStage, curve, drawn, ellipse, hand, limb, makeRng, model, poly, scatter, sliver, union } from "./shared.js";
const W = 1200, H = 1500, s = await createStage({ width: W, height: H, seed: "right of way", paper: "#efe6d2" }), h = hand(s);
const ink = "#0a1626", all = poly([[-30, -30], [W + 30, -30], [W + 30, H + 30], [-30, H + 30]]);
// the street, three feet under
h.ground(s, all, ["#123a4a", "#1a4d5c", "#0c2838", "#23626a"], { seed: "street", angle: 1.45, busy: 0.5, chalk: 0.3 });
s.wash([0, 1, 2, 3, 4, 5].map((i) => poly([[290 + i * 112, 60], [350 + i * 112, 56], [354 + i * 112, 250], [292 + i * 112, 254]])), { color: ["#7fa6a4", "#5f8c92"], opacity: 0.5, dry: 0.35, rough: 0.6, wobble: 5, patches: 0, seed: "crossing" });
s.wash([420, 700, 980, 1260].map((y) => poly([[590, y], [614, y], [616, y + 150], [592, y + 152]])), { color: ["#7fa6a4", "#5f8c92"], opacity: 0.45, dry: 0.4, rough: 0.6, wobble: 4, patches: 0, seed: "lane" });
brush(s, all, ["#0a2232", "#1f5a66", "#0f3344", "#2f7a7e"], { seed: "water", n: 170, len: [120, 340], wid: [10, 34], angle: 0.03, jitter: 0.12, dry: 0.4, taper: true, opacity: 0.8 });
// neon, let down into it from both sides
const r = makeRng("neon"), neon = (x0, x1, y0, y1, cs, n, id) => s.wash(Array.from({ length: n }, () => sliver(x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), r.range(70, 230), r.range(8, 22), r, r.range(-4, 4))), { color: cs, patches: 0, dry: 0.35, rough: 0.6, opacity: 0.9, seed: id });
for (const [x, y, c, i] of [[40, 300, "#e0357e", 0], [1160, 260, "#19b8b0", 1], [40, 1300, "#6a4ad0", 2], [1170, 1330, "#f0603a", 3], [600, 120, "#8a3aa8", 4]]) s.wash(ellipse(x, y, 260, 210), { color: c, soft: 90, opacity: 0.55, patches: 0, family: 0, mottle: 0.5, seed: "glow" + i });
neon(-20, 320, 120, 520, ["#ff5a96", "#ff8ab0"], 26, "pink"); neon(880, 1220, 60, 460, ["#3fe0cc", "#8af0dc"], 24, "mint"); neon(-20, 330, 1130, 1480, ["#8f74f0", "#b8a0ff"], 24, "violet"); neon(860, 1220, 1180, 1480, ["#ff8a58", "#ffc07a"], 24, "orange"); neon(380, 820, 20, 240, ["#c05ad8", "#ff8ab0"], 16, "plum");

// taxis, waiting
function taxi(cx, cy, turn, id, up = true) {
  const v = s.view({ x: cx, y: cy, rotate: turn + (up ? 0 : Math.PI), seed: id });
  v.wash([-1, 1].map((m) => blob([[m * 64 - 14, -190, 1], [m * 84 - 52, -340, 1], [m * 84 + 52, -340, 1], [m * 64 + 14, -190, 1]])), { color: ["#ffc24a", "#ffdf90"], soft: 14, opacity: 0.8, patches: 0, family: 0, mottle: 0.5, seed: "beams" });
  h.rub(v, blob([[-120, -340], [120, -340], [70, -200], [-70, -200]]), "#fff0b8", { seed: "beam chalk", angle: 0.03, press: 0.55, film: 0, width: 9 });
  v.wash(blob([[-116, -190], [0, -216], [116, -190], [124, 0], [118, 196], [0, 214], [-118, 196], [-124, 0]]), { color: ink, soft: 16, opacity: 0.75, patches: 0, seed: "dark round" });
  const b = blob([[-88, -168], [-60, -192], [0, -198], [60, -192], [88, -168], [96, -60], [96, 90], [90, 170], [60, 190], [0, 194], [-60, 190], [-90, 170], [-96, 90], [-96, -60]]);
  model(v, h, b, { coat: ["#f2b01e", "#ffc53a", "#dc9214"], strokes: ["#ffd968", "#c97c10", "#ffbe2e", "#ffe89a"], taper: true, n: 38, len: [70, 170], wid: [12, 26], angle: 1.55, seed: "body" });
  v.wash([blob([[-74, -86, 1], [0, -104], [74, -86, 1], [62, -34, 1], [0, -44], [-62, -34, 1]]), blob([[-60, 116, 1], [0, 108], [60, 116, 1], [70, 146, 1], [0, 156], [-70, 146, 1]]), blob([[-86, -66], [-72, -26], [-72, 104], [-86, 126]]), blob([[86, -66], [72, -26], [72, 104], [86, 126]])], { color: ["#16304a", "#24506a"], patches: 0.3, pooling: 0.4, seed: "glass" });
  v.stroke([curve([[-56, -80], [-34, -52]]), curve([[-36, -86], [-16, -58]])], { color: "#a8dcdc", width: 7, tooth: 0.7, seed: "glint" });
  v.wash(poly([[-26, 18], [26, 18], [26, 36], [-26, 36]]), { color: ["#fff6d0", "#ffe9a0"], patches: 0, seed: "roof lamp" });
  h.rub(v, ellipse(0, 27, 52, 32), "#fff0b0", { seed: "roof lamp glow", press: 0.5, film: 0.3, width: 8 });
  v.wash([ellipse(-64, -184, 18, 10), ellipse(64, -184, 18, 10)], { color: "#fffbe0", patches: 0, seed: "headlamps" });
  v.wash([ellipse(-64, 186, 17, 8), ellipse(64, 186, 17, 8)], { color: "#e8322c", patches: 0, seed: "tail lamps" });
  drawn(v, b, ink, { width: 4.5, breaks: 0.4, slip: 4, seed: "line" });
  h.loose(v, [curve([[-130, -150], [-140, 0], [-128, 170]]), curve([[128, -140], [142, 20], [126, 180]])], "#a8dcdc", { seed: "lapping", width: 7, press: 0.6 });
}
taxi(210, 420, 0.06, "t1"); taxi(176, 950, -0.07, "t2"); taxi(1010, 470, 0.05, "t3", false); taxi(1040, 985, -0.05, "t4", false);
// one passenger has got out to look: on the roof, under an umbrella
const um = (R, y = 1000) => Array.from({ length: 8 }, (_, i) => [178 + Math.cos(i * 0.785 + 0.2) * R, y + Math.sin(i * 0.785 + 0.2) * R]);
s.wash(poly(um(72, 1016)), { color: ink, soft: 12, opacity: 0.6, patches: 0, seed: "umbrella shadow" });
s.wash(limb([[178, 1000], [120, 1052], [112, 1070]], [30, 22, 14]), { color: ["#2c3a78", "#3c4c94"], patches: 0, seed: "a leg over the edge" });
s.wash(poly(um(68)), { color: ["#d8325a", "#f04a6c"], patches: 0.4, pooling: 0.5, seed: "umbrella" });
s.wash([0, 2, 4, 6].map((i) => poly([[178, 1000], um(68)[i], um(68)[(i + 1) % 8]])), { color: ["#ffe6d0", "#ffd0c0"], patches: 0.2, dry: 0.1, seed: "panels" });
s.stroke(um(70).map((p) => curve([[178, 1000], p])), { color: "#5a1838", width: 4, tooth: 0.4, seed: "ribs" });
drawn(s, poly(um(68)), "#5a1838", { width: 4, breaks: 0.3, slip: 2, wobble: 1.5, seed: "umbrella line" });

// the koi
const spine = curve([[880, 1400], [790, 1180], [600, 990], [520, 780], [590, 560], [690, 400], [690, 240]]), along = bend(spine, 1000), k = 1.12, at = (p) => along(p.map(([x, y, c]) => (c ? [x, y * k, c] : [x, y * k]))), L = (...p) => blob(at(p));
const body = L([996, -16], [975, -44], [930, -66], [860, -86], [760, -106], [640, -108], [500, -90], [360, -62], [240, -38], [160, -26], [160, 26], [240, 38], [360, 62], [500, 90], [640, 108], [760, 106], [860, 86], [930, 66], [975, 44], [996, 16]);
const tail = L([210, -28], [140, -44], [60, -110], [6, -190], [2, -150], [18, -80], [50, -18], [30, 30], [2, 100], [4, 176], [70, 130], [146, 50], [210, 28]);
const pec = (m) => L([830, 84 * m], [840, 140 * m], [800, 226 * m], [720, 262 * m], [690, 230 * m], [700, 160 * m], [752, 100 * m]), pel = (m) => L([500, 78 * m], [490, 124 * m], [440, 164 * m], [398, 150 * m], [410, 104 * m], [446, 70 * m]);
const sh = [body, tail, pec(1), pec(-1), pel(1), pel(-1)].map((q) => ({ closed: true, pts: q.pts.map(([x, y]) => [x + 30, y + 52]) }));
s.wash(sh, { color: "#061420", soft: 26, opacity: 0.7, patches: 0, seed: "depth" });
const dir = (x, y) => { let best = 1e9, a = 0; const p = spine.pts; for (let i = 1; i < p.length; i += 2) { const d = (p[i][0] - x) ** 2 + (p[i][1] - y) ** 2; if (d < best) { best = d; a = Math.atan2(p[i][1] - p[i - 1][1], p[i][0] - p[i - 1][0]); } } return a; };
const veil = ["#f8d8c4", "#fff0dc", "#f0b8a0"], veilS = ["#ffffff", "#f4a078", "#ffe2cc", "#ec8a68"];
[tail, pec(1), pec(-1), pel(1), pel(-1)].forEach((q, i) => { model(s, h, q, { coat: veil, strokes: veilS, taper: true, n: i ? 16 : 34, len: [70, 160], wid: [7, 17], angle: (x, y) => dir(x, y) + (i === 0 ? 0 : (i % 2 ? -0.75 : 0.75)), dry: 0.4, seed: "fin" + i }); drawn(s, q, "#7c2a3a", { width: 3.6, breaks: 0.55, slip: 4, seed: "fin line" + i }); });
model(s, h, body, { coat: ["#fff3e0", "#f8dfcc", "#ffffff"], strokes: ["#ffffff", "#e8ccd0", "#ffe8d0", "#cfd4e0"], taper: true, n: 90, len: [70, 170], wid: [14, 32], angle: dir, shade: L([200, 34], [500, 60], [800, 70], [960, 40], [900, 90], [640, 116], [360, 70]), dark: "#5a5a90", seed: "body" });
// the red, in islands
const red = [L([965, -28], [930, -58], [860, -78], [800, -70], [784, -10], [800, 50], [860, 66], [930, 46], [966, 20]), L([730, -110], [640, -112], [560, -102], [530, -50], [560, 10], [600, 70], [680, 84], [716, 40], [700, -20], [744, -60]), L([470, 92], [390, 72], [350, 20], [370, -50], [430, -80], [480, -40], [466, 20], [500, 60]), L([290, -50], [230, -40], [190, -10], [210, 34], [270, 44], [300, 10])];
red.forEach((q, i) => { s.wash(q, { color: ["#ee4a22", "#ff6a2c", "#d4321c"], patches: 0.6, pooling: 0.7, mottle: 1, family: 0.1, rough: 0.6, wobble: 5, within: body, seed: "red" + i }); brush(s, q, ["#ff8a48", "#c42818", "#ff6a2c"], { seed: "red strokes" + i, n: 16, len: [50, 120], wid: [9, 20], angle: dir, jitter: 0.15, dry: 0.4, taper: true, within: body }); });
s.wash([L([770, -70], [740, -86], [716, -64], [736, -44]), L([528, 70], [500, 84], [486, 60], [508, 44]), L([330, -46], [310, -56], [296, -36], [314, -26]), L([690, 90], [664, 98], [656, 78], [676, 70])], { color: ["#1c1c34", "#2c2a48"], patches: 0, rough: 0.6, wobble: 3, within: body, seed: "black" });
// scales, only where the light finds them
const scales = scatter(L([760, -80], [560, -90], [360, -46], [360, 30], [560, 60], [760, 70]), 90, { gap: 30, seed: "scales" }).map(([x, y]) => { const a = dir(x, y), q = Math.cos(a), t = Math.sin(a), P = (u, w) => [x + u * q - w * t, y + u * t + w * q]; return curve([P(4, -13), P(-9, 0), P(4, 13)]); });
s.stroke(scales, { color: "#fff6e4", width: 4.5, tooth: 0.75, taper: 0.5, pressure: 0.75, seed: "scales" });
const dorsal = L([700, -4], [640, -34], [520, -36], [420, -20], [396, 0], [440, 8], [560, 6]);
model(s, h, dorsal, { coat: veil, strokes: veilS, taper: true, n: 14, len: [50, 110], wid: [6, 13], angle: dir, seed: "dorsal" }); drawn(s, dorsal, "#7c2a3a", { width: 4, breaks: 0.4, slip: 3, seed: "dorsal line" });
s.wash([ellipse(...at([[922, -60]])[0], 13, 13), ellipse(...at([[922, 60]])[0], 13, 13)], { color: "#141828", patches: 0, wobble: 0.5, rough: 0, seed: "eyes" });
s.dabs(at([[927, -63], [927, 57]]), { color: "#fff6e0", size: 5, tooth: 0, seed: "eye light" });
s.stroke([curve(at([[996, -14], [1022, -34], [1034, -62]])), curve(at([[996, 14], [1022, 34], [1034, 62]])), curve(at([[850, -80], [830, -50], [836, -20]])), curve(at([[850, 80], [830, 50], [836, 20]]))], { color: "#8c3a34", width: 6, tooth: 0.4, taper: 0.7, seed: "barbels and gills" });
drawn(s, body, "#7c2a3a", { width: 5, breaks: 0.45, seed: "body line" });
// the bow wave it pushes at everybody
const ring = (R) => curve(Array.from({ length: 15 }, (_, i) => { const a = -Math.PI + (i / 14) * Math.PI; return [690 + Math.cos(a) * R * 1.25, 300 + Math.sin(a) * R]; }));
h.loose(s, [ring(130), ring(190), curve([[420, 700], [350, 860], [380, 1020], [480, 1160]]), curve([[800, 640], [760, 820], [820, 980], [930, 1120]])], "#c4ece4", { seed: "bow wave", width: 11, press: 0.7 });
h.sweep(s, curve([[760, 1480], [820, 1300], [700, 1120]]), ["#c4ece4", "#ff9ab8"], { seed: "wake", count: 5, spread: 120, press: 0.5, keep: [body, tail] });
s.render();
