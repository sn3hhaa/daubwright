// What is where, and when. One world, one camera, five shots: nothing is painted here.
export const FPS = 24, SECONDS = 29.5, FRAMES = FPS * SECONDS, CUTS = [3, 6.75, 11.5, 20.5].map((t) => t * FPS);
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sm = (q) => q * q * (3 - 2 * q), D = Math.PI / 180;
/** Keys [time, value, easing]: "l" even, "i" speeds up, "o" slows down, otherwise both. */
export const kf = (t, k) => { if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t < k[i][0]) { const q = (t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]), e = k[i][2], w = e === "l" ? q : e === "i" ? q * q : e === "o" ? 1 - (1 - q) ** 2 : sm(q); return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * w; } return k.at(-1)[1]; };
// the giant's walk: its feet stay where they land
const STRIDE = 430, gx = (t) => kf(t, [[8, 2180], [10.6, 1120, "l"], [11.5, 1030, "o"], [12.9, 950], [20.1, 950], [20.6, 900, "i"], [23.3, -420, "l"], [23.9, -480, "o"]]);
const FEET = [["F", false, 0, 0], ["H", true, 0.25, 1180], ["F", true, 0.5, 90], ["H", false, 0.75, 1130]];
const step = (t, off) => { const p = (((-gx(t) / STRIDE + off) % 1) + 1) % 1; return p < 0.7 ? { x: -150 + (300 * p) / 0.7, y: 0, down: true } : { x: 150 - 300 * sm((p - 0.7) / 0.3), y: -78 * Math.sin(((p - 0.7) / 0.3) * Math.PI), down: false }; };
export const THUMPS = [[3.75, 0.6], [5.0, 1], [6.2, 1.25], [7.3, 1.4]], LANDED = [];
for (let f = 1; f < FRAMES; f++) for (const [kind, far, off, at] of FEET) { const t = f / FPS; if (gx(t) !== gx(t - 1 / FPS) && step(t, off).down && !step(t - 1 / FPS, off).down) { LANDED.push([t, gx(t) + at - 150, far]); if (kind === "F") THUMPS.push([t, t > 20 ? 0.45 : 1.1]); } }
THUMPS.push([24.25, 1]);
const jolt = (t) => THUMPS.reduce((n, [a, k]) => { const d = t - a; return d < 0 || d > 1 ? n : n + k * Math.exp(-d * 6.5) * Math.abs(Math.sin(d * 15)); }, 0);

export function frame(f) {
  const t = f / FPS, shot = CUTS.filter((c) => f >= c).length, j = jolt(t), cam = [
    () => ({ x: kf(t, [[0, 280], [1.2, 260], [3, 47, "i"]]), y: kf(t, [[0, -290], [1.2, -292], [3, -352, "i"]]), z: kf(t, [[0, 1.12], [1.2, 1.15], [3, 1.8, "i"]]) }),
    () => ({ x: kf(t, [[3, 128], [6.75, 138, "l"]]), y: -286, z: kf(t, [[3, 3.5], [4, 3.75, "o"], [6.75, 4, "l"]]) }),
    () => ({ x: kf(t, [[6.75, 560], [8.2, 640], [10.6, 760]]), y: kf(t, [[6.75, -380], [8.2, -430], [10.6, -560]]), z: kf(t, [[6.75, 0.86], [8.2, 0.8], [10.6, 0.64], [11.5, 0.65, "l"]]) }),
    () => ({ x: kf(t, [[11.5, 420], [13.1, 262], [18, 262], [19, 252]]), y: kf(t, [[11.5, -600], [13.1, -372], [18, -372], [19, -330]]), z: kf(t, [[11.5, 0.98], [13.1, 1.4], [18, 1.42, "l"], [19, 1.62], [20.5, 1.62]]) }),
    () => ({ x: kf(t, [[20.5, 330], [23.5, 40], [24.8, 20], [27, 60]]), y: kf(t, [[20.5, -500], [23.5, -470], [24.7, -440], [27.0, -680]]), z: kf(t, [[20.5, 0.72], [24.7, 0.68], [27.0, 0.56], [29.5, 0.55, "l"]]) }),
  ][shot]();
  cam.y += j * (shot === 1 ? 2 : 7);
  const hop = -j * 13, low = kf(t, [[23.6, 0], [24.25, 1, "i"]]), settled = t > 24.25 ? Math.sin((t - 24.25) * 9) * 14 * Math.exp(-(t - 24.25) * 4) : 0, breath = Math.sin(t * 1.9);
  // the head: rotation about the shoulder, degrees, nose down is negative; and how far it sinks
  const sniff = kf(t, [[13.3, 0], [14.5, 1], [14.8, 1], [15.0, 0, "o"]]), ah = kf(t, [[16.05, 0], [16.75, 1]]) * (t < 16.85 ? 1 : 0), choo = t >= 16.85 ? Math.exp(-(t - 16.85) * 3.4) : 0;
  const tilt = kf(t, [[8, 2], [11.5, 1], [13.0, -33], [18, -33], [18.7, -30], [20.0, -30], [20.6, -14, "i"], [21.4, 0], [23.9, 0], [25.0, -13]]) + sniff * 3 + ah * 9 - choo * 5 + (gx(t) !== gx(t - 0.04) ? Math.sin(t * 7) * 1.1 : breath * 0.4);
  const sink = kf(t, [[11.6, 0], [13.0, 160], [18, 160], [18.7, 124], [20.0, 124], [20.7, 0], [23.6, 0], [24.25, 330, "i"], [25.0, 520]]) - sniff * 14 - ah * 46 + choo * 12, body = { x: gx(t), y: low * 322 + kf(t, [[11.7, 0], [13, 46], [20, 46], [20.7, 0]]) + settled + breath * 3, r: kf(t, [[11.7, 0], [13, -2.5], [20, -2.5], [20.7, 0]]) };
  const P = [60, -820], a = tilt * D, onHead = ([x, y]) => [body.x + P[0] + (x - P[0]) * Math.cos(a) - (y - P[1]) * Math.sin(a), P[1] + sink + settled + (x - P[0]) * Math.sin(a) + (y - P[1]) * Math.cos(a)];
  const giant = { shown: t > 7.9, body, head: { x: body.x + P[0], y: P[1] + sink + settled, r: tilt }, nose: onHead([-728, -1006]), lip: onHead([-766, -866]), eye: onHead([-446, -1050]),
    hole: 0.42 + sniff * 0.75 + (t > 14.4 && t < 14.95 ? 0.3 : 0) + ah * 0.3 + (t > 14.85 && t < 16 ? Math.sin(t * 9) * 0.03 : 0) + choo * 0.4,
    lid: (t > 15.3 && t < 15.55) || (t > 16.4 && t < 17.15) || t > 26 || (t > 18.95 && t < 20.05) ? 2 : (t > 15.2 && t < 15.65) || (t > 16.2 && t < 17.3) || t > 25.2 || (t > 9.9 && t < 10.05) || (t > 18.7 && t < 20.2) ? 1 : 1,
    dark: kf(gx(t), [[1250, 0], [1700, 0.9]]), legs: FEET.map(([kind, far, off, at]) => { const s = step(t, off), q = 1 - low; return { kind, far, x: gx(t) + at, r: -Math.asin((s.x * q) / 520), y: s.y * q }; }), lying: low };
  // the tongue: out, in the tea twice, home
  const tg = kf(t, [[18.75, 0], [19.05, 1], [19.25, 0.55], [19.45, 1], [19.65, 0.55], [19.8, 1], [20.05, 0, "i"]]), sip = [19.05, 19.45, 19.8].filter((x) => t >= x).at(-1);
  // the hat
  const lift = kf(t, [[13.5, 0], [14.15, 1]]), inn = kf(t, [[14.15, 0], [14.42, 0.72, "i"], [14.72, 0.76], [14.86, 1, "i"]]), out = kf(t, [[16.88, 0], [17.35, 1, "o"]]), home = [44, -372 + hop], hat = t < 14.86 ? { x: home[0] + lift * 26 + (giant.nose[0] - 70) * inn * 1 - inn * 26 * 0, y: home[1] - lift * 20, r: lift * (8 + Math.sin(t * 40) * 5) - 4 + inn * 30, s: 1, on: true } : t < 16.88 ? { on: false } : null;
  if (hat?.on && inn > 0) { hat.x = home[0] + 26 + (giant.nose[0] + 6 - home[0] - 26) * inn; hat.y = home[1] - 20 + (giant.nose[1] - home[1] + 20) * inn - Math.sin(inn * Math.PI) * 20; hat.s = 1 - 0.72 * inn ** 2; }
  const back = { x: giant.nose[0] + (home[0] - giant.nose[0]) * out, y: giant.nose[1] + (home[1] + 6 - giant.nose[1]) * out - Math.sin(out * Math.PI) * 130, r: -360 * (1 - out) + 11 * kf(t, [[17.35, 1], [21, 1], [24.9, 0.3]]) + (t > 17.35 ? Math.sin((t - 17.35) * 18) * 9 * Math.exp(-(t - 17.35) * 5) : 0), s: 0.35 + 0.65 * Math.min(1, out * 1.8), on: true };
  const mood = t < 3.78 ? "calm" : t < 14.8 ? "wide" : t < 16.85 ? "puff" : t < 24.7 ? "wide" : "glad", look = t < 3.78 ? [1, 0.2] : t < 5.25 ? [0.9, 0.9] : t < 9 ? [1, 0] : t < 12.6 ? [0.9, -0.9] : t < 14.6 ? [1, -0.2] : t < 17.3 ? [1, 0] : t < 20.3 ? [1, 0.7] : t < 24.7 ? [-0.2, -1] : [1, 0];
  const blown = choo, lean = -kf(t, [[11.8, 0], [13, 7], [14.6, 9], [16.8, 9], [18.3, 8], [19.2, 0], [20.6, 0], [21.2, 4], [24.6, 0]]) - blown * 15 + sniff * 7, still = t > 14.7 && t < 16.85;
  const crew = { mood, look, hop, lean, sway: still ? 0 : Math.sin(t * 2.6), pull: sniff, blown, wing: t > 14.9 && t < 17.2 ? 1 : 0,
    ears: kf(t, [[3.78, -38], [3.92, 4, "o"], [4.7, -16], [5.02, -14], [5.14, 8, "o"], [6.2, 0], [13.3, 0], [14.5, 40], [14.8, 4], [16.85, 4], [16.95, -88, "o"], [17.8, -50], [18.8, -6], [24.8, -4], [25.6, -30]]), tuck: kf(t, [[6.22, 0], [6.4, 0.5, "o"], [8.6, 0.3], [9.4, 0.62, "o"], [13, 0.62], [14.6, 0.4], [16.86, 0.4], [16.95, 1, "o"], [18.7, 1], [19.3, 0.45], [20.5, 0.35], [24.6, 0.5], [25.3, 0]]), palm: kf(t, [[25.0, 0], [25.5, 1], [27.6, 1], [28.2, 0]]) };
  const rings = [[3.75, 0.7], [5.0, 1], [6.2, 1.1]].flatMap(([a, k]) => [0, 0.2, 0.4, 0.6].map((d) => ({ q: (t - a - d) / 0.85, k }))).concat(sip ? [{ q: (t - sip) / 0.4, k: 0.8 }] : []).filter((r) => r.q > 0 && r.q < 1);
  // the wires go slack one after another, from the top
  const wires = [0, 1, 2, 3].map((i) => { const d = t - 7.32 - i * 0.16; return d < 0 ? (j > 0.3 ? 1 : 0) : Math.min(6, 1 + Math.floor(kf(d, [[0, 1], [0.34, 6.6, "i"], [0.46, 4.4], [0.62, 6], [0.7, 6]]))); });
  const part = kf(t, [[7.9, 0], [9.0, 1], [9.3, 0.94]]), crane = kf(t, [[24.7, 0], [27.0, 1]]);
  return { t, f, shot, cam, giant, hat: hat ?? back, tail: t > 14.86 && t < 16.88 ? (Math.floor(t * 6) % 3) : -1, tongue: tg, crew, rings, full: t < 19.95, wires, part, shake: j, crane, cup: { x: 206, y: -243 + hop * 1.1, r: j * 5 }, puffs: LANDED.filter(([a]) => t >= a && t - a < 0.4).map(([a, x, far]) => ({ x, far, v: Math.min(2, Math.floor((t - a) * 9)) })), spray: t >= 16.86 && t < 17.3 ? Math.min(2, Math.floor((t - 16.86) * 9)) : -1, suck: sniff, title: [kf(t, [[26.5, 0], [26.9, 1]]), kf(t, [[26.9, 0], [27.3, 1]])] };
}
