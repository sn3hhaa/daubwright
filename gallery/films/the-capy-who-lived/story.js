// The story of The Capy Who Lived: what is where at each second, and what the camera sees.
import { keys, poly } from "./engine/index.js";
export const W = 1920, H = 1080, FPS = 24;
let put, group; // from film(), handed over in story() at the end
const D = Math.PI / 180, deg = (d) => d * D, cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sm = (t) => t * t * (3 - 2 * t), lerp = (a, b, t) => a + (b - a) * t, sin = Math.sin, abs = Math.abs;
const on = (t, a, b) => t >= a && t < b, rnd = (n) => { const v = sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const pick = (t, k) => { let v = k[0][1]; for (const [a, b] of k) if (t >= a) v = b; return v; };
const glow = (t, x, y, s, a) => put("glow", { x, y, scale: s, opacity: a, light: true }, { t });
const flame = (x, y, t, i, s = 0.55) => { put("flame", { x, y, rotation: deg(4 * sin(t * 3.1 + i)), scale: [s * (1 + 0.06 * sin(t * 7 + i * 2)), s * (1 + 0.1 * sin(t * 5.3 + i * 1.7))] }); };
const shade = (x, y, s, a = 0.55) => put("shadow", { x, y, scale: [s, s * 0.8], opacity: a, blend: "multiply" });

const vignette = (t, a = 0.85) => group({ parallax: 0 }, () => put("vignette", { scale: 2, opacity: a, blend: "multiply" }, { t }));

/** The hero. (x, y) is the ground under him. pose: loaf, stand, sit, ride. He looks to the right. */
function hero(t, x, y, s, o = {}) {
  const { pose = "stand", look = 0, lid = 1, step = null, cape = true, hat = null, blush = 0, yawn = 0, r = 0, folded = false, broom = null, hatR = 0, hatS = 1, hatSq = 0, dy = 0 } = o, br = sin(t * 2.3), bob = step !== null ? -abs(sin(step)) * 9 : 0;
  group({ x, y, rotation: deg(r), scale: s }, () => {
    if (pose === "stand" || pose === "ride") { const by = -205 + bob + br * 1.5, a = (k) => step === null ? (pose === "ride" ? (k % 2 ? 26 : -20) + sin(t * 3 + k) * 5 : 0) : sin(step + (k === 0 || k === 3 ? 0 : Math.PI)) * 23, lift = (k) => step === null ? 0 : -Math.max(0, Math.cos(step + (k === 0 || k === 3 ? 0 : Math.PI))) * 16;
      put("leg", { x: -112, y: by + 58 + lift(0), rotation: deg(a(0)) }, { k: "hind", far: 1 }); put("leg", { x: 158, y: by + 58 + lift(1), rotation: deg(a(1)) }, { k: "fore", far: 1 });
      if (broom) put("broom", { x: 20, y: by + 96, rotation: deg(o.broomR ?? 0), scale: 1.12 }, broom);
      put("body", { y: by, scale: [1, 1 + br * 0.008] }); put("leg", { x: -152, y: by + 56 + lift(2), rotation: deg(a(2)) }, { k: "hind" }); put("leg", { x: 118, y: by + 56 + lift(3), rotation: deg(a(3)) }, { k: "fore" });
      if (cape) put("cape", { y: by, scale: [1, 1 + br * 0.008] }, { k: "stand" }); headAt(200, by - 85 + bob * 0.4); }
    if (pose === "loaf") { put("loaf", { scale: [1, 1 + br * 0.014] }); if (cape) put("cape", { scale: [1, 1 + br * 0.014] }, { k: "loaf" }); headAt(206, -88 - br * 1.6); }
    if (pose === "sit") { put("sit", { scale: [1, 1 + br * 0.008] }); if (cape) put("cape", { y: -178 }, { k: "sit" }); headAt(46, -318 - br * 2); }
  });
  function headAt(hx, hy) { group({ x: hx, y: hy + dy, rotation: deg(look + br * 0.8) }, () => { const tw = Math.max(0, sin(t * 1.1 + 0.6)) ** 30 * 26; put("ear", { x: 6, y: -84, rotation: deg(8 - tw * 0.4), scale: 0.9 }, { far: 1 }); put("head", {}, { lid, ...(blush && { blush: 1 }), ...(yawn && { yawn: 1 }) }); if (folded) put("folded", { x: 30, y: -82, rotation: deg(3), scale: 0.72 }); put("ear", { x: -36, y: -70, rotation: deg(-14 - tw) }); if (hat) hatAt(hat, 2, -86, 0.76 * hatS, -7 + hatR, t, hatSq); }); }
}
function hatAt(m, x, y, s, r, t, sq = 0) { const b = m === "sleep" ? sin(t * 1.9) * 0.035 : m === "think" ? sin(t * 26) * 0.02 : 0; put("hat", { x, y, rotation: deg(r + (m === "think" ? sin(t * 31) * 1.4 : 0)), scale: [s * (1 - b * 0.5 - sq * 0.5), s * (1 + b + sq)] }, { m }); }
/** A pupil. (x, y) is the ground between the feet. */
function kid(t, who, x, y, s, o = {}) { const { mood = "calm", arms = "down", step = null, sx = 1, r = 0, sq = 0, legs = true } = o, run = step === null ? 0 : sin(step), jit = mood === "fear" && step === null ? sin(t * 38) * 1.6 : 0;
  group({ x: x + jit, y: y - (legs ? 26 * s * Math.cos(r * D) : 0) - (step === null ? 0 : abs(Math.cos(step)) * 12 * s), rotation: deg(r), scale: [s * sx * (1 - sq * 0.5), s * (1 + sq)] }, () => { if (legs) { put("kleg", { x: -16, y: -40, rotation: deg(run * -40) }, { who, far: 1 }); put("kleg", { x: 18, y: -40, rotation: deg(run * 40) }, { who }); } put("kid", { scale: [1, 1 + sin(t * 2.6 + who.length) * 0.012] }, { who, mood, arms }); }); }
const rider = (t, who, x, y, r, s, mood = "fear", sx = 1) => group({ x, y, rotation: deg(r), scale: [s * sx, s] }, () => { put("broom", { x: 10, scale: 0.8 }); kid(t, who, 0, 62, 0.95, { mood, arms: "fore" }); });
const bubble = (x, y, s, a = 1) => put("bubble", { x, y, scale: s, opacity: a });

// ---------------------------------------------------------------- 1. the cupboard, and the letters
function house(u) {
  const t = u;
  const level = keys(u, [[2.3, 1470], [3.4, 1150, "linear"], [5.3, 600, "linear"], [5.7, 560, "out"], [6.75, 560], [8.0, 1060, "in"]]), burst = Math.max(0, u - 6.75), slide = burst * burst * 330;
  
    put("house"); flame(1582, 730, t, 0); glow("gold", 1500, 860, 1.25 + 0.03 * sin(t * 4), 0.75);
    if (burst > 0) put("doorway", { x: 2290, y: 1180, opacity: 1 });
    const peck = (i, a = 1.9) => u < a ? 0 : u > 6.6 ? keys(u, [[6.6, 0.6], [6.9, 0]]) : cl((u - a) * 5) * (0.55 + 0.45 * sin(u * 11 + i * 2.1)), P = [[236, 560, 8, 0.95, 1, 90], [985, -70, 84, 1, 1, 120], [2470, 905, 0, 0.62, -1, 110], [1850, -60, 62, 1, 1, 90]];
    P.forEach(([x, y, r, s, d, far], i) => { const k = peck(i, 1.7 + i * 0.22), open = k > 0.72; if (k > 0) { const c = [() => put("pelhead", { x: x + (Math.cos(r * D) * far * k - 40) * d, y: y + sin(r * D) * far * k, rotation: deg(r * d), scale: [s * d, s] }, { open: open ? 1 : 0 })]; if (i === 0) group({ clip: poly(Array.from({ length: 24 }, (_, j) => [300 + 142 * Math.cos(j / 24 * 6.283) + (j < 7 || j > 17 ? 500 : 0), 520 + 142 * sin(j / 24 * 6.283)])) }, c[0]); else if (i === 2) group({ clip: poly([[1200, 852], [2380, 852], [2380, 910], [2380, 1100], [1200, 1100]]) }, c[0]); else c[0](); } });
    // letters in the air
    const src = [[620, 560, 300, -160], [990, 330, 30, 60], [2190, 900, -420, -260], [2010, 240, 60, 60]];
    if (u < 7) for (let n = 0; n < 88; n++) { const born = 1.85 + n * 0.052, i = n % 4, age = u - born; if (age < 0 || born > 6.2) continue; const [x, y, vx, vy] = src[i], ly = y + vy * age + 560 * age * age; if (ly > level + 60 && ly > 300 || ly > 1220) continue; put("letter", { x: x + (vx + (rnd(n) - 0.5) * 420) * age, y: ly, rotation: deg((rnd(n + 9) - 0.5) * 500 * age + n * 40), scale: [0.8 * Math.cos(age * 6 + n) * 0.35 + 0.62, 0.85] }, { k: n % 3 }); }
    // the first few come down through the stairs, one lands on his head
    for (const [a, x0, x1, y1, r] of [[0.35, 1176, 1196, 966, -8], [0.95, 1420, 1500, 992, 16], [1.3, 1300, 1330, 926, 4]]) { const q = keys(u, [[a, 0], [a + 0.55, 1, "in"]]); if (u > a && level > 1168) put("letter", { x: lerp(x0, x1, q) + sin(q * 9) * 16 * (1 - q), y: lerp(840, y1, q), rotation: deg(r + (1 - q) * 70), scale: 0.62, opacity: cl((u - a) * 8) }, { k: 0 }); }
    if (level < 1440) put("heap", { x: 1300 + slide * 1.4, y: level - 24 });
    const hx = keys(u, [[3.3, 1290], [4.4, 1830]]) + slide * 1.55, hy = Math.min(1168, level + 78) + Math.min(burst * 60, 90), look = keys(u, [[0, 3], [5.35, 3], [5.6, -14], [5.85, 15], [6.05, 6], [6.2, 15], [6.45, 3]]);
    group({ clip: poly([[-200, -200], [2434, -200], [2434, 1500], [-200, 1500]]) }, () => { if (level > 1168) shade(1290, 1170, 1.0); hero(t, hx, hy, 0.95, { pose: "loaf", lid: on(u, 5.5, 6.35) ? 0.5 : 0, look, r: keys(u, [[3.2, 0], [3.6, -5], [4.3, 4], [4.8, 0], [6.9, 0], [7.4, 10]]) + (level < 1168 && u < 5.9 ? sin(u * 6) * 2.2 : 0) });
      if (u > 5.8) put("letter", { x: hx + 232, y: hy - 12, rotation: deg(6), scale: 1.05 }, { k: 0 }); });
    if (level < 1440) put("heap", { x: 1120 + slide * 1.6, y: level + 62 });
    if (burst > 0) for (let n = 0; n < 16; n++) { const q = burst - 0.1 - rnd(n) * 0.5; if (q > 0) put("letter", { x: 1900 + q * (500 + rnd(n + 3) * 500), y: 600 - q * 300 * rnd(n + 5) + q * q * 700, rotation: deg(q * 400 * (rnd(n) - 0.3)), scale: 0.8 }, { k: n % 3 }); }
   vignette("gold");
}
// ---------------------------------------------------------------- 2. the station
function station(u) {
  const t = u + 8, GY = 960;
  const aside = keys(u, [[3.75, 0], [4.55, 1]]), wx = lerp(1500, 1290, aside), wy = lerp(GY - 14, 896, aside), ws = lerp(0.98, 0.8, aside), tip = on(u, 3.75, 4.55) ? abs(sin((u - 3.75) * 11.8)) * 20 : 0;
  const hitF = 0.85, hitH = 1.6, shake = [hitF, hitH].reduce((a, h) => a + (u > h ? sin((u - h) * 50) * 7 * Math.exp(-(u - h) * 9) : 0), 0);
  
    put("station"); [440, 1060, 1680].forEach((x, i) => glow("gold", x, 392, 0.95 + 0.02 * sin(t * 3 + i), 0.6)); glow("gold", 2160, 560, 1.7, 0.55 + 0.3 * aside);
    const wall = () => { shade(wx, wy + 6, ws * 0.95, 0.7); if (tip || aside > 0) { put("wallfoot", { x: wx - 90 * ws, y: wy - 26, rotation: deg(tip ? sin(u * 23) * 14 : 0), scale: ws }); put("wallfoot", { x: wx + 80 * ws, y: wy - 26, rotation: deg(tip ? -sin(u * 23) * 14 : 0), scale: ws }); } put("wall", { x: wx + shake, y: wy - tip - (aside > 0 ? 26 : 0), rotation: deg(-tip * 0.12 + (u > 4.55 ? keys(u, [[4.55, 0], [4.75, -5], [5.1, -5], [5.4, 0]]) : 0) + shake * 0.12), scale: ws }, { m: pick(u, [[0, "shut"], [3.4, "wide"], [3.85, "smile"]]) }); };
    wall();
    // two of them try it the hard way
    const run = (who, a, hit, x0, y, back) => { const hitX = 1258, x = u < hit ? keys(u, [[a, x0], [hit, hitX, "in"]]) : keys(u, [[hit, hitX], [hit + 0.12, hitX], [hit + 0.6, back, "out"]]), air = u > hit + 0.12 ? sin(cl((u - hit - 0.12) / 0.48) * Math.PI) * 90 : 0, fl = on(u, hit - 0.02, hit + 0.12), down = keys(u, [[hit + 0.12, 0], [hit + 0.6, 1]]); shade(x, y + 6, 0.42, 0.6);
      kid(t, who, x, y - air - down * 6, 0.92, { mood: u < hit ? "fear" : u < 4.4 ? "dazed" : "fear", arms: u < a ? "down" : u < hit ? "fore" : u < hit + 0.7 ? "up" : "down", step: on(u, a, hit) ? u * 26 : null, r: u < hit ? (u > a ? 10 : 0) : u < 4.6 ? down * -20 * keys(u, [[4.2, 1], [4.6, 0]]) + (u > hit + 0.6 ? sin(u * 5) * 4 : 0) : 0, sq: 0, sx: fl ? 0.55 : 1 }); if (fl) for (const k of [-1, 1]) put("puff", { x: 1306, y: y - 120 + k * 60, scale: 0.4 }, { t: "gold" }); if (on(u, hit, hit + 0.45)) put("puff", { x: 1306 - (u - hit) * 130, y: y - 150 - (u - hit) * 90, scale: 0.4 + (u - hit) * 0.7, opacity: 1 - (u - hit) / 0.45 }, { t: "gold" }); };
    kid(t, "goat", keys(u, [[4.9, 640], [5.8, 1000, "in"]]), 918, 0.86, { mood: u < 4.6 ? "fear" : "calm", arms: "up", step: u > 4.9 ? u * 13 : null }); kid(t, "mole", keys(u, [[4.9, 770], [5.8, 1130, "in"]]), 916, 0.84, { mood: u < 4.6 ? "fear" : "calm", arms: "down", step: u > 4.9 ? u * 13 : null });
    run("frog", 0.25, hitF, 930, 944, 1080); run("hog", 1.0, hitH, 850, 936, 930);
    // in he comes on the letters
    const mx = keys(u, [[0, -330], [0.95, 300, "out"]]), hx = keys(u, [[0, -290], [0.95, 340, "out"], [1.75, 340], [3.2, 1010, "linear"], [4.5, 1010], [5.8, 1960]]), up = u > 1.7, walk = on(u, 1.75, 3.2) || u > 4.5, lean = keys(u, [[3.15, 0], [3.4, 1], [3.85, 1], [4.15, 0]]), my = keys(u, [[1.7, 940], [2.2, 1024]]);
    put("mound", { x: mx, y: 1076, rotation: deg(keys(u, [[0.8, 4], [1.0, -2], [1.2, 0]])), scale: 0.74 }); if (up) shade(hx, my + 4, 0.85, 0.7);
    hero(t, hx + lean * 16, up ? my : 960 + keys(u, [[0, -40], [0.95, -14]]) , 0.84, { pose: up ? "stand" : "loaf", lid: up ? (lean > 0.6 && u < 3.7 ? 0 : 1) : u > 1.2 ? 0.5 : 0, step: walk ? u * 9.6 : null, look: u < 1.7 ? keys(u, [[0, 3], [0.95, 3], [1.5, -8]]) : 1 + lean * -6 + (u > 3.85 && u < 4.5 ? -7 : 0), r: lean * 4.5 });
    if (u < 1.2) for (let n = 0; n < 9; n++) put("letter", { x: mx + 360 + n * 30 + keys(u, [[0, 120], [0.9, 0, "out"]]), y: 1010 - abs(sin(u * 5 + n)) * 130 * (1 - cl(u)), rotation: deg(n * 50 + u * 200 * (1 - cl(u))), scale: 0.85 }, { k: n % 3 }); else for (let n = 0; n < 9; n++) put("letter", { x: mx + 360 + n * 30, y: 1010 + (n % 3) * 14, rotation: deg(n * 50 + 180), scale: 0.85 }, { k: n % 3 });
   vignette("gold");
}
// ---------------------------------------------------------------- 3. over the marsh
const TX = 2250, TY = 945, TS = 0.72, TREE = 1250;
function marshSky(t, tones) { for (const [k, a] of tones) if (a > 0) put("marsh", { opacity: a }, { t: k }); }
function towerAt(t, st, snow = 0) { put("tower", { x: TX, y: TY, scale: TS, opacity: 1 }, { t: "dusk" }); if (st > 0) put("tower", { x: TX, y: TY, scale: TS, opacity: st }, { t: "storm" }); if (snow > 0) put("snowcap", { x: TX, y: TY, scale: TS, opacity: snow }); glow("gold", TX, TY - 120, 0.62, 0.8); for (const [i, x, y] of [[0, -230, -870], [1, 300, -640]]) { const q = (t * 0.33 + i * 0.5) % 1; for (const d of [0, 0.5]) { const p = (q + d) % 1; put("wisp", { x: TX + (x + p * 90) * TS, y: TY + (y - p * 130) * TS, scale: 0.35 + p * 0.4, opacity: sin(p * Math.PI) * 0.7 }, { t: st > 0.5 ? "teal" : "gold" }); } } }
function treeAt(t, o) { const X = TREE, Y = 1016, S = 0.72; const b = (dx, dy, r, k, s = 0.84) => put("bough", { x: X + dx * S, y: Y + dy * S, rotation: deg(r), scale: s }, { k }); shade(X, Y + 8, 0.9, 0.7); (o.back ?? []).forEach((v) => b(...v)); put("trunk", { x: X + (o.dx ?? 0), y: Y, rotation: deg(o.r ?? 0), scale: S }, { m: o.m }); o.mid?.(); (o.front ?? []).forEach((v) => b(...v)); }
function marsh(u) {
  const t = u + 13.4;  marshSky(t, [["dusk", 1]]); glow("gold", 900, 540, 1.1, 0.7); treeAt(t, { m: "soft", back: [[-150, -560, -128, 0, 0.6], [150, -560, -50, 1, 0.6]], front: [] }); towerAt(t, 0);
    group({ clip: poly([[0, 0], [2310, 0], [2310, 1400], [0, 1400]]) }, () => { ["mole", "hog", "goat", "frog"].forEach((who, i) => kid(t, who, 1160 + i * 118 + u * 205, 948, 0.42, { mood: "calm", step: u * 10 + i })); shade(1790 + u * 215, 952, 0.4); hero(t, 1790 + u * 215, 950, 0.42, { step: u * 9.6, look: -4 }); });  vignette("gold");
}
// ---------------------------------------------------------------- 4. the hat
function hall(u) {
  const t = u + 15.4, GY = 1010, hop = cl((u - 1.15) / 0.35), seated = u >= 1.5, lift = Math.max(0, u - 5.6), S = 0.76, bx = 1230;
  const hatM = pick(u, [[0, "grumpy"], [2.75, "think"], [4.35, "grumpy"], [4.55, "sleep"]]), swell = keys(u, [[2.75, 0], [4.2, 0.2], [4.35, -0.1, "linear"], [4.55, 0.05, "linear"], [4.7, -0.16, "out"], [5.0, 0]]);
  
    put("hall"); const lights = [600, 676, 740, 830, 1560, 1640, 1740, 1810, 1880]; lights.forEach((x, i) => flame(x + 2, 702 - 68 * (0.8 + (i * 7 % 5) * 0.16), t, i, 0.5)); [970, 1060, 1150, 1300, 1390, 1480].forEach((x, i) => flame(x + 2, 220, t, i + 9, 0.55)); glow("gold", 1230, 240, 1.35, 0.8); glow("gold", 700, 650, 0.85, 0.7); glow("gold", 1720, 650, 0.95, 0.7);
    const off = [["frog", 640, 5.62], ["hog", 790, 5.5], ["goat", 1690, 5.74], ["mole", 1830, 5.62]]; off.forEach(([w, x, a]) => { if (u < a) kid(t, w, x, 962 + (u > a - 0.2 ? 10 * sin((u - a + 0.2) * 15.7) : 0), 0.7, { sx: x < 1200 || u > a - 0.2 ? 1 : -1, mood: on(u, 1.6, 4.6) ? "fear" : "calm", arms: on(u, 2.9, 4.6) ? "up" : "down" }); });
    shade(bx, GY + 4, 0.62, 0.8); put("bucket", { x: bx + lift * lift * 60, y: GY, rotation: deg(keys(u, [[5.6, 0], [5.9, -12], [6.2, 5]])), scale: 0.92 });
    const seat = GY - 148, x = seated ? bx + lift ** 2 * 1500 + keys(u, [[5.55, 0], [5.75, 26]]) : lerp(keys(u, [[0, 640], [1.15, 1070, "linear"]]), bx, sm(hop)), y = seated ? seat - keys(u, [[5.55, 0], [6.0, 40], [6.4, 120]]) : lerp(GY, seat, sm(hop)) - sin(hop * Math.PI) * 70;
    if (u < 1.5) shade(x, GY + 4, 0.7, 0.7 * (1 - hop));
    const worn = u > 2.42, ride = u > 5.62; if (u > 5.2 && !ride) put("broom", { x: keys(u, [[5.2, 200], [5.62, 1200, "linear"]]), y: seat + 20, scale: 0.85 });
    // the others are off already
    off.forEach(([w, x0, a], i) => { const q = u - a; if (q > 0) { rider(t, w, x0 + q * 260 + q * q * 3600, 912 - q * (420 + i * 60) + q * q * 120, -16 + q * 12, 0.7 + q * 0.4, w === "frog" ? "glad" : "calm"); if (q < 0.4) put("puff", { x: x0, y: 950, scale: 0.5 + q, opacity: 1 - q / 0.4 }, { t: "gold" }); } });
    hero(t, x, ride ? y + 168 : y, S, { pose: ride ? "ride" : seated ? "sit" : "stand", broom: ride ? {} : null, step: u < 1.15 ? u * 9.6 : null, look: seated ? keys(u, [[1.5, 0], [2.0, -5], [2.45, 5], [2.7, 0], [4.55, 0], [4.8, 4]]) : 0, lid: pick(u, [[0, 1], [3.3, 0.5], [3.45, 1], [5.0, 0.5]]), hat: worn ? hatM : null, hatS: 1 + swell * 0.6, hatR: hatM === "sleep" ? 3 : 0 });
    // the heron brings the hat in its bill and lets go
    if (on(u, 1.35, 3.3)) { const q = keys(u, [[1.35, 1], [2.3, 0, "out"], [2.55, 0], [3.3, 1.1, "in"]]), tx = bx + 46 * S + 50, ty = seat - 318 * S - 86 * S - 188, hx = tx - q * 640, hy = ty - q * 330; if (!worn) put("hat", { x: hx - 32, y: hy + 188, rotation: deg(-7 + q * 14), scale: 0.76 * S }, { m: "grumpy" }); put("heron", { x: hx - 690 * 0.92, y: hy + 90 * 0.92, rotation: deg(-q * 6), scale: 0.92 }); }
    if (on(u, 3.3, 4.5)) for (const k of [0, 1, 2]) { const p = ((u - 3.3) * 1.5 + k / 3) % 1; put("wisp", { x: bx + 40 + (k - 1) * 60, y: seat - 545 - p * 90, rotation: deg((k - 1) * 22), scale: 0.3 + p * 0.25, opacity: sin(p * Math.PI) * 0.8 }, { t: "gold" }); }
    if (u > 4.7) { const p = keys(u, [[4.7, 0], [5.3, 1], [5.6, 0.75], [6.1, 1]]); bubble(x + 130, y - 420 + (ride ? 50 : 0), 0.12 + p * 0.42); }
   vignette("gold", 0.95);
}
// ---------------------------------------------------------------- 5. flying lesson
function meadow(u) {
  const t = u + 21.8, GY = 955, FX = 1960, S = 0.72;
  const x = keys(u, [[0, 260], [0.9, 960, "linear"], [1.5, 1140, "out"], [3.9, 1760, "linear"], [5.8, 2650, "in"]]), high = keys(u, [[0, 330], [0.5, 300], [1.0, 230], [1.55, 22, "in"], [1.75, 40], [2.0, 26]]), touch = FX - 205, won = u > 3.88;
  
    put("field"); glow("gold", 1500, 430, 1.5, 0.75); put("tower", { x: 2640, y: 925, scale: 0.9 }, { t: "dusk" }); glow("gold", 2640, 770, 0.8, 0.8);
    // frog: into the pond
    const FR = 2.45; if (u < FR) { const q = u / FR; rider(t, "frog", lerp(420, 2170, q), 270 + sin(q * 15) * 110 + q ** 6 * 390, sin(q * 15 + 1.4) * 30 + q ** 5 * 40, 0.62, "fear"); } else { group({ clip: poly([[1900, 300], [2500, 300], [2500, 782], [1900, 782]]) }, () => kid(t, "frog", 2170, 850 + keys(u, [[FR, 90], [FR + 0.4, -10, "out"], [FR + 0.7, 0]]) + sin(t * 3) * 3, 0.62, { mood: "dazed" })); put("ripple", { x: 2170, y: 786, scale: 0.6 + (t % 1) * 0.3, opacity: 1 - (t % 1) }, { t: "warm" }); if (u < FR + 0.7) put("splash", { x: 2170, y: 786 + Math.max(0, u - FR - 0.25) ** 2 * 700, scale: 0.6, opacity: 1 - keys(u, [[FR + 0.45, 0], [FR + 0.7, 1]]) }, { t: "gold", g: u < FR + 0.12 ? 0.5 : 1 }); }
    // goat: two loops and a haystack
    const GO = 1.8, hayX = 1560, hit = u > GO; if (!hit) { const q = u / GO, a = q * 9.4; rider(t, "goat", lerp(820, 1500, q) + sin(a) * 170, 420 - Math.cos(a) * 150 + 150 * q ** 4, -a / D * 1 % 360, 0.62, "fear"); } else kid(t, "goat", hayX - 10, 548 + sin(t * 9) * 3, 0.66, { mood: "dazed", r: 180 + sin(t * 9) * 5, step: t * 9 }); put("hay", { x: hayX, y: 880, rotation: deg(hit ? sin((u - GO) * 20) * 5 * Math.exp(-(u - GO) * 5) : 0), scale: 0.9 }); if (on(u, GO, GO + 0.6)) put("puff", { x: hayX, y: 660 - (u - GO) * 60, scale: 0.8 + (u - GO), opacity: 1 - (u - GO) / 0.6 }, { t: "gold" });
    // far post, with the hedgehog wound round it
    const HO = 3.1, hq = u / HO; put("post", { x: FX + 60, y: 880, rotation: deg(u > HO ? sin((u - HO) * 24) * 6 * Math.exp(-(u - HO) * 3) : 0), scale: 0.78 }); if (u < HO) rider(t, "hog", lerp(-900, 1990, hq), 520 - sin(hq * 9) * 150, sin(hq * 9 + 1.6) * -24, 0.62, "fear"); else { kid(t, "hog", FX + 40, 640 + keys(u, [[HO, 0], [5.4, 190, "linear"]]), 0.62, { mood: "dazed", arms: "fore", r: 14 }); if (u < HO + 0.4) put("puff", { x: FX + 60, y: 520, scale: 0.7 + u - HO, opacity: 1 - (u - HO) / 0.4 }, { t: "gold" }); }
    // the ribbon
    const A = [FX + 62, 745], B = [FX - 30, 765], nose = Math.max(FX + 14, x + 205), hang = 14 + sin(t * 4) * 4; if (!won) put("ribbon", { along: [A, [FX + 30, 752 + hang], [FX, 762 + hang], [FX - 30, 775 + hang * 0.6], [FX - 58, 780]] }); else { const q = u - 3.88, fl = (k) => sin(t * 9 + k) * 12; put("ribbon", { along: [A, [FX + 80 + q * 20, 770 + fl(0)], [FX + 94, 800 + fl(1)], [FX + 78, 836 + q * 30]] }); }
    // the hero, at a walking pace
    shade(x, GY + 6, 0.8 - high * 0.0008, 0.75 - high * 0.0015); for (let k = 0; k < 5; k++) if (u > 1.6) { const p = (u * 1.6 + k / 5) % 1; put("puff", { x: x - 280 - p * 130, y: GY - 6 - p * 26, scale: 0.16 + p * 0.22, opacity: (1 - p) * 0.6 }, { t: "gold" }); }
    group({ clip: poly([[-500, -500], [2712, -500], [2712, 1500], [-500, 1500]]) }, () => hero(t, x, GY - high + 24, S, { pose: "ride", broom: high < 200 ? { sag: 1 } : {}, broomR: keys(u, [[0, -3], [1.0, 3], [1.55, 0]]), hat: "sleep", look: keys(u, [[0, -4], [1.5, 6], [1.8, 0], [3.7, 0], [4.0, 4], [4.4, 0]]), lid: pick(u, [[0, 1], [1.7, 0.5], [2.9, 0], [3.05, 0.5]]), r: keys(u, [[0, -4], [0.7, 0], [1.4, 4], [1.7, 0]]) + (u > 1.7 ? sin(u * 7) * 0.8 : 0) }));
    if (u > 1.8 && u < 5.4) bubble(x + 60, GY - high - 420, 0.3 + 0.12 * sin(u * 2.6)); if (won) { const y = GY - 215; put("ribbon", { along: [...Array.from({ length: 12 }, (_, i) => [x - 330 + i * 46 + sin(t * 5 + i) * 6, y + 70 - i * 5 + sin(t * 8 - i * 1.1) * (26 - i * 2)])] }); }
    // mole: straight down
    const MO = 2.1; if (u < MO) { const q = u / MO; rider(t, "mole", lerp(300, 1330, q), 250 + sin(q * 5) * -90 + q ** 5 * 760, q ** 4 * 100, 0.66, "fear"); } else kid(t, "mole", 1330, 872 + sin(t * 8) * 3, 0.66, { r: 180, step: t * 8 }); if (u > MO) put("dirt", { x: 1330, y: 1040, scale: 0.95 * keys(u, [[MO, 0.5], [MO + 0.15, 1.1], [MO + 0.3, 1]]) }); if (on(u, MO, MO + 0.6)) put("puff", { x: 1330, y: 930 - (u - MO) * 80, scale: 0.9 + (u - MO), opacity: 1 - (u - MO) / 0.6 }, { t: "gold" });
    put("post", { x: FX - 62, y: 1040, scale: 0.92 });
   vignette("gold", 0.8);
}
// ---------------------------------------------------------------- 6. three heads
function dog(u) {
  const t = u + 27.6, GY = 962, S = 0.72, asleep = u > 3.7;
  const swing = keys(u, [[0.95, -1], [1.35, 0.3, "out"], [3.05, 0.3], [3.3, -1, "in"], [4.25, -1], [4.9, 0.3]]);
  const knock = on(u, 3.45, 4.2) ? sin(u * 44) * 5 * abs(sin(u * 8)) : 0;
  
    put("corridor"); flame(562, 404, t, 1, 0.65); flame(2062, 404, t, 2, 0.65); glow("gold", 562, 380, 1.05, 0.85); glow("gold", 2062, 380, 1.05, 0.85);
    const hole = [[1000, 914], [998, 400], [1070, 226], [1240, 132], [1450, 136], [1620, 232], [1684, 400], [1680, 914]];
    const see = swing > -0.98; if (see) {
      group({ clip: poly(hole) }, () => { put("den", { x: 1340, y: 905 }); glow("gold", 1340, 640, 1.3, asleep ? 0.75 : 0.45); put("dogbody", { x: 1360, y: asleep ? 1080 : 935, scale: [0.95, (asleep ? 0.86 : 0.95) * (1 + sin(t * (asleep ? 1.7 : 7)) * 0.012)] }); });
      if (!asleep) { const out = keys(u, [[1.15, 0], [1.6, 1, "out"], [2.4, 1], [2.9, 0.55]]), m = u < 2.35 ? "mad" : "calm", g = m === "mad" ? sin(t * 40) * 2.2 : 0; group({ clip: poly([[620, 60], [1684, 60], [1684, 1000], [620, 1000]]) }, () => { put("doghead", { x: 1430 - out * 110, y: 330 - out * 14 + g, rotation: deg(-6 + g * 0.6 + sin(t * 6) * 2), scale: [-0.96, 0.96] }, { k: "b", m }); put("doghead", { x: 1330 - out * 130, y: 520 + g, rotation: deg(-2 - g * 0.6 + sin(t * 5 + 2) * 2), scale: [-1, 1] }, { k: "a", m }); put("doghead", { x: 1500 - out * 60, y: 680 - g, rotation: deg(4 + g * 0.5 + sin(t * 5.5 + 4) * 2), scale: [-1, 1] }, { k: "c", m }); }); }
    }
    const inside = u > 2.55, x = keys(u, [[0, 180], [0.95, 700, "linear"], [1.1, 684], [2.55, 684], [3.15, 1330, "linear"]]), HM = pick(u, [[0, "sleep"], [1.5, "shock"], [3.7, "sleep"]]), H = { hat: HM, hatR: HM === "sleep" ? 3 : 0 };
    const ride = u < 2.35, draw = () => { shade(x, GY + 4, 0.75, 0.7); hero(t, x, ride ? GY - 4 : GY, S, { ...H, pose: ride ? "ride" : "stand", broom: ride ? { sag: 1 } : null, step: inside ? u * 11 : null, look: keys(u, [[1.3, 0], [1.7, -16], [2.45, -16], [2.7, 0]]), lid: on(u, 1.95, 2.35) ? 0 : 1, yawn: on(u, 1.95, 2.35) ? 1 : 0 }); };
    if (!ride) put("broom", { x: 700, y: GY - 14, scale: 0.8 }, { sag: 1 }); if (u < 3.3) draw();
    if (asleep && see) { const b = sin(t * 1.7), c = sin(t * 1.7 + 1.2); group({ clip: poly([[1000, 100], [1684, 100], [1684, 1040], [1000, 1040]]) }, () => { put("doghead", { x: 1080, y: 742 + b * 4, rotation: deg(9), scale: 0.8 }, { k: "b", m: "sleep" }); shade(1310, 936, 0.8, 0.8); hero(t, 1300, 934, 0.8, { pose: "loaf", lid: 0, look: 3, hat: "sleep", hatR: 6, hatSq: -0.34 }); put("doghead", { x: 1030, y: 890 + c * 4, rotation: deg(5), scale: 0.82 }, { k: "a", m: "sleep" }); put("doghead", { x: 1668, y: 716 + b * 3, rotation: deg(-5), scale: [-0.84, 0.84] }, { k: "c", m: "sleep" }); }); }
    // the door
    put("leaf", { x: 1684 + knock, y: 914, scale: [swing, 1 + (swing + 1) * 0.045], opacity: 1 }); if (on(u, 3.3, 3.9)) for (const k of [-1, 0, 1]) put("puff", { x: 1340 + k * 260 * (1 + u - 3.3), y: 916, scale: 0.45 + (u - 3.3) * 0.5, opacity: 1 - (u - 3.3) / 0.6 }, { t: "gold" });
    if (u > 4.7) { const grow = keys(u, [[4.8, 0.1], [5.25, 0.6], [5.45, 0.45], [5.85, 0.95]]), go = Math.max(0, u - 5.85); bubble(1400 + go * 150, 500 - go * 150 + (go ? 0 : b2(t)), grow); }
   vignette("gold", 0.95);
}
const b2 = (t) => sin(t * 1.7) * 5;
// ---------------------------------------------------------------- 7. a year goes by; the tree
function tree(u) {
  const t = u + 34, snow = keys(u, [[0.25, 0], [0.7, 1], [1.0, 1], [1.5, 0]]), storm = keys(u, [[1.0, 0], [1.6, 1]]), LAND = 3.25, stop = 4.85;
  const hit = u > LAND ? sin((u - LAND) * 26) * 16 * Math.exp(-(u - LAND) * 5) : 0, wild = keys(u, [[1.6, 0.35], [LAND, 0.55], [LAND + 0.25, 1], [stop - 0.2, 1], [stop, 0, "in"]]), rock = keys(u, [[6.0, 0], [6.5, 1], [8.0, 1], [8.4, 0]]) * sin((u - 6.0) * 3.9) * 10;
  const give = keys(u, [[8.15, 0], [9.5, 1, "in"]]), gx = sm(give), tubX = u < LAND ? keys(u, [[1.5, 180], [LAND, TREE, "linear"]]) : TREE + sin(rock * D) * 160 + gx * 850, tubY = u < LAND ? keys(u, [[1.5, 150], [2.4, 235], [2.8, 215], [LAND, 398, "in"]]) + sin(u * 7) * 14 * (u < 2.9) : 398 - abs(hit) * 1.6 + abs(rock) * 1.2 - sin(give * Math.PI) * 60 + gx * 60, tubR = u < LAND ? sin(u * 5) * 6 + keys(u, [[2.7, 0], [LAND, 12]]) : hit * 0.9 + rock + (wild > 0.9 ? sin(u * 21) * 3.4 : 0) + give * 4, TS2 = 0.6 - gx * 0.12;
  
    marshSky(t, [["dusk", storm < 1 ? 1 : 0], ["snow", snow], ["storm", storm]]); glow(storm > 0.5 ? "teal" : "gold", 900, 540, 1.1, 0.5 * (1 - storm)); towerAt(t, storm, snow);
    const m = u < stop ? (u < 1.7 ? "soft" : "mad") : u < 6.0 ? "look" : "soft", fl = (k, a, w) => a + wild * (sin(u * 11 + k * 2) * w + sin(u * 7.3 + k) * w * 0.4), hug = keys(u, [[stop, 0], [6.2, 1]]);
    // two boughs behind the bath, two in front
    const lb = lerp(fl(0, -150, 44), lerp(-166, -112, hug), keys(u, [[stop - 0.1, 0], [stop + 0.1, 1]])), rb = lerp(fl(1, -34, 46), lerp(-18, -70, hug), keys(u, [[stop - 0.1, 0], [stop + 0.1, 1]])), calm = keys(u, [[stop - 0.15, 0], [stop + 0.12, 1]]), aim = lerp(fl(2, -62, 60), lerp(-46, -24, hug), calm), aim2 = lerp(fl(3, -118, 58), lerp(-150, -156, hug), calm);
    const reach = give > 0 ? gx : 0;
    const bath = () => group({ x: tubX, y: tubY, rotation: deg(tubR), scale: TS2 }, () => { put("tubback"); hero(t, -20, 150, 0.94, { pose: "loaf", hat: "sleep", hatR: hit * 1.4 + sin(u * 5) * 2, lid: pick(u, [[0, 0.5], [stop, 1], [5.55, 0.5], [6.2, 0]]), look: keys(u, [[0, 0], [stop, -2], [stop + 0.25, -7], [6, 2]]) }); put("tubfront"); });
    if (u < 1.5) treeAt(t, { m, back: [[-150, -560, -128, 0, 0.6], [150, -560, -50, 1, 0.6]] }); else treeAt(t, { m, dx: wild * sin(u * 13) * 9, r: wild * sin(u * 9) * 2.4 + rock * 0.25 + reach * 3, back: [[-60, -600, lb, 0, 0.8], [70, -600, rb + reach * 34, 1, 0.8 + reach * 0.35]], mid: () => { if (u > LAND) bath(); }, front: [[-170, -500, aim2 + rock * 0.4, 1, 0.74], [180, -500, aim + rock * 0.4 + reach * 10, 0, 0.74 + reach * 0.5]] });
    if (u > 1.4 && u <= LAND) bath();
    // leaves, and rain on the slant
    if (u > 2.2) for (let n = 0; n < 34; n++) { const born = n < 16 ? LAND + rnd(n) * 0.2 : 2.2 + rnd(n) * 2.6, q = u - born; if (q > 0 && q < 1.6) put("leafbit", { x: TREE + (rnd(n + 7) - 0.4) * 760 * q + (rnd(n + 3) - 0.5) * 300, y: 540 - 340 * q * rnd(n + 1) + q * q * 330, rotation: deg(q * 400 * (rnd(n + 2) - 0.5)), scale: 0.8, opacity: 1 - q / 1.6 }); }
    if (on(u, LAND, LAND + 0.5)) put("puff", { x: TREE, y: 560, scale: 1.6 + (u - LAND) * 2, opacity: 0.9 - (u - LAND) * 1.8 }, { t: "teal" });
    if (snow > 0) for (let n = 0; n < 46; n++) put("puff", { x: 900 + (rnd(n) * 2100 + u * 160) % 2100, y: (rnd(n + 50) * 1100 + u * 330) % 1100 + 200, scale: 0.05 + rnd(n + 4) * 0.05, opacity: snow }, { t: "teal" }); if (storm > 0) for (let n = 0; n < 42; n++) { const y = (rnd(n) * 1500 + u * 1500) % 1500 - 100, x = 500 + rnd(n + 20) * 2300 - y * 0.25; put("rain", { x, y, rotation: 1.81, opacity: storm * 0.55 * (1 - 0.6 * keys(u, [[stop, 0], [6.4, 1]])) }); }
    if (u < 2.4) bubble(1886 + u * 330, 384 - u * 62 + sin(u * 4) * 12, 0.98 * 1.28 / 0.92);
   vignette("teal");
}
// ---------------------------------------------------------------- 8. something in the pipes
function pipes(u) {
  const t = u + 43.4, GY = 922, S = 0.8, X = keys(u, [[0.95, 640], [1.5, 890], [2.0, 890], [2.6, 1150, "linear"], [3.45, 1150], [5.4, 2280, "in"]]), down = Math.max(0, X - 1690), Y = GY + down * 0.8, tilt = keys(X, [[1560, 0], [1760, 28]]);
  const path = (d) => d < 1650 ? [d, 620, 0] : d < 1900 ? [d, 620 + ((d - 1650) / 250) ** 2 * 115, 26] : [d, 735 + (d - 1900) * 0.79, 38], bd = keys(u, [[1.0, 200], [2.3, 1330, "linear"], [3.6, 1700], [5.4, 2700, "in"]]);
   const rat = on(u, 1.0, 5.4) ? sin(u * 52) * 2.2 : 0; put("pipes"); glow("teal", 300, 480, 1.2, 0.5); glow("pink", 2900, 1650, 2.4, 0.9); glow("pink", 1180, 640, 1.1, keys(u, [[2.5, 0], [3.0, 0.75], [4.2, 0.4]]));
    if (u > 1.0) { const [bx, by, br] = path(bd); put("bulge", { x: bx, y: by + rat, rotation: deg(br), scale: [1, 1.12 + sin(u * 17) * 0.06] }); }
    for (const [x, a] of [[517, 1.15], [997, 1.7], [1417, 2.2]]) for (const k of [0, 1, 2]) { const p = (u - a - k * 0.22) / 0.8; if (p > 0 && p < 1) put("wisp", { x: x + (k - 1) * 14, y: 580 - p * 50, rotation: deg((k - 1) * 24), scale: 0.35 + p * 0.45, opacity: sin(p * Math.PI) }, { t: "teal" }); }
    if (u > 2.5) for (const k of [0, 1, 2]) { const p = (u * 0.8 + k / 3) % 1; put("wisp", { x: 1200 + k * 90, y: 585 - p * 60, scale: 0.3 + p * 0.4, opacity: sin(p * Math.PI) * 0.8 * cl(u - 2.5) }, { t: "pink" }); }
    // the bath comes in through the window, on the tree's own fist
    const inn = keys(u, [[0, 0], [0.7, 1, "out"]]), tx = lerp(330, 560, inn), ty = lerp(540, 748, inn) - sin(inn * Math.PI) * 50, pat = keys(u, [[0.7, 0], [0.85, 1], [1.0, 0], [1.15, 1], [1.3, 0]]), leave = keys(u, [[1.3, 0], [1.9, 1, "in"]]);
    const inBath = u < 0.95, hopQ = cl((u - 0.95) / 0.55); shade(tx, 918, 0.7, 0.7 * inn); const him = () => hero(t, X, u < 1.5 ? lerp(770, GY, hopQ) - sin(hopQ * Math.PI) * 130 : Y, S, { step: u > 2.0 && u < 2.6 || u > 3.45 ? u * 11 : null, hat: "sleep", hatR: 3, r: tilt, lid: pick(u, [[0, 1], [2.75, 0], [3.4, 0.5], [3.7, 1]]), look: keys(u, [[1.5, 0], [1.8, -8], [2.6, -8], [2.85, -14], [3.1, -8], [3.3, -14], [3.55, 0]]) - tilt * 0.4, blush: on(u, 2.75, 3.6) ? 1 : 0 });
    group({ x: tx, y: ty, rotation: deg((1 - inn) * -10), scale: 0.62 }, () => { put("tubback"); if (inBath) hero(t, -20, 150, 0.94, { pose: "loaf", hat: "sleep", lid: u < 0.75 ? 0 : 1, look: pat * 5 }); put("tubfront"); });
    if (leave < 1) group({ clip: poly([[110, 200], [1400, 200], [1400, 900], [496, 900], [300, 678], [190, 640], [110, 480]]) }, () => put("bough", { x: lerp(190, -330, leave), y: 440 - (1 - leave) * 40, rotation: deg(lerp(20, 4, inn) + pat * 7), scale: 0.86 }, { k: 0 }));
    const away = (front) => [["frog", 1290, 0], ["goat", 1440, 0.12], ["hog", 1600, 0.2], ["mole", 1750, 0.05]].forEach(([w, x0, d], i) => { if ((i % 2 === 1) !== front) return; const go = 1.95 + d, x = keys(u, [[go, x0], [go + 1.9, x0 - 1900, "in"]]); if (x > -260) { if (i % 2) shade(x, 1002, 0.4, 0.6); kid(t, w, x, 925 + (i % 2) * 74, 0.86, { sx: -1, mood: u > 1.35 ? "fear" : "calm", arms: u > 1.6 ? "up" : "down", step: u > go ? u * 24 + i : null, r: u > go ? -8 : 0 }); } });
    away(false); if (!inBath) { if (X < 1640) shade(X, GY + 4, 0.8, 0.7); him(); } away(true); // the pupils go the other way
   vignette("teal");
}
// ---------------------------------------------------------------- 9. the stare
const CU1 = Math.round(4.9 * FPS) / FPS, CU2 = Math.round(6.2 * FPS) / FPS, CU3 = Math.round(8.4 * FPS) / FPS;
function chamber(u) {
  const t = u + 48.8, S = 0.8;
  if (on(u, CU1, CU2)) { const q = u - CU1;  put("chamber", { x: -900, y: -1250, scale: 2 }, { t: "cold" }); glow("teal", 1500, 420, 2.2, 0.6); put("steam", { x: 1250 - q * 30, y: 900, scale: 1.6, opacity: 0.5 }, { t: "teal", k: 1 }); group({ x: 820, y: 770 + sin(t * 2.3) * 3, rotation: deg(sin(t * 2.3) * 0.4) }, () => { put("bigchest"); put("bigear", { x: 20, y: -270, rotation: deg(8), scale: 0.92 }); put("bighead", {}, { lid: 1 }); const tw = q > 0.7 && q < 0.95 ? sin((q - 0.7) * 25) * 14 : 0; put("bigear", { x: -122, y: -236, rotation: deg(-14 - tw) }); put("hat", { x: 4, y: -286, rotation: deg(-7 + sin(t * 40) * 0.8), scale: 1.95 }, { m: "shock" }); });  vignette("teal", 1); return; }
  if (on(u, CU2, CU3)) { const q = u - CU2, m = q < 0.7 ? "stare" : q < 1.5 ? "tear" : "blink", tr = q < 1.5 ? sin(t * 37) * (1 + q * 4) : 0, dr = q - 1.0;  put("chamber", { x: -2600, y: -900, scale: 1.7 }, { t: "cold" }); glow("teal", 500, 300, 2.2, 0.6); group({ x: 1370 + tr, y: 700 + sin(t * 2) * 4 + (m === "blink" ? 14 : 0), rotation: deg(tr * 0.12) }, () => { put("bigsnake", {}, { m }); if (dr > 0 && dr < 0.75) put("drop", { x: -590, y: -20 + dr * dr * 1100, scale: 0.9 }); if (m === "tear") for (const k of [0, 1]) put("drop", { x: -330 - k * 190, y: 6 + sin(t * 9 + k) * 5, scale: 0.4 + (q - 0.75) * 0.5 }); });  vignette("teal", 1); return; }
  const after = u >= CU3, a = u - CU3, X = keys(u, [[0, 60], [1.5, 800, "linear"]]), Y = X < 640 ? 600 + (X - 40) * 0.88 : keys(X, [[600, 1093], [700, 1150]]), sit = u > 1.55, warm = after ? keys(a, [[0.05, 0], [0.7, 1]]) : 0;
  const rise = keys(u, [[1.7, 0], [3.0, 1, "out"]]), lean = keys(u, [[3.0, 0], [3.9, 1]]), hx = lerp(1960, 1660, lean) + sin(t * 1.3) * 7, hy = lerp(1560, 330, rise) + lean * 330 + sin(t * 1.7) * 7;
  
    put("chamber", {}, { t: "cold" }); if (warm) put("chamber", { opacity: warm }, { t: "warm" }); glow("teal", 1800, 640, 2.2, 0.6 * (1 - warm)); glow("pink", 1000, 1050, 2.6, 0.25 + warm * 0.6); if (warm) glow("gold", 1300, 700, 3, warm * 0.5);
    put("steam", { x: 1500 + u * 26, y: 960, scale: 1.7, opacity: 0.4 * (1 - warm) }, { t: "teal", k: 0 }); put("steam", { x: 2400 - u * 22, y: 900, scale: 1.6, opacity: 0.4 * (1 - warm) }, { t: "teal", k: 1 });
    if (u > 1.75) { const hu = (d, x, s, sx = 1) => { const q = keys(u, [[1.7 + d, 0], [2.7 + d, 1, "out"]]); put("hump", { x, y: 1560 - q * 340 + sin(t * 1.4 + d * 5) * 9, scale: [s * sx, s] }); }; hu(0.3, 2560, 1.0); hu(0.1, 2160, 1.05, -1); const m = after ? "happy" : "stare"; put("snakeneck", { x: hx + 60, y: hy + 30, rotation: deg(lean * 5), scale: 0.94 }); put("snakehead", { x: hx, y: hy, rotation: deg(lerp(-14, 3, lean) + (after ? sin(a * 9) * 3 * Math.exp(-a) : 0)), scale: 0.94 }, { m }); }
    put("pool", { x: 1020, y: 1200 }, { t: "cold" }); if (warm) put("pool", { x: 1020, y: 1200, opacity: warm }, { t: "warm" });
    if (u > 1.4 && !after) for (const k of [0, 1, 2]) { const p = (u * 0.7 + k / 3) % 1; put("ripple", { x: hx + 140, y: 1230 + p * 50, scale: 1.4 + p * 1.6, opacity: (1 - p) * 0.9 }, { t: "cold" }); } if (on(u, 1.75, 2.6)) { const q = u - 1.75; put("splash", { x: 2050, y: 1220 + Math.max(0, q - 0.35) ** 2 * 1200, scale: 1.4, opacity: 1 - keys(q, [[0.5, 0], [0.85, 1]]) }, { t: "teal", g: q < 0.15 ? 0.5 : 1 }); }
    shade(X, Y + 4, 0.8, 0.7); hero(t, X, Y, S, { pose: sit ? "sit" : "stand", step: sit ? null : u * 11, r: X < 600 ? 27 : keys(X, [[600, 27], [700, 0]]), hat: after ? (a > 0.35 ? "smile" : "shock") : pick(u, [[0, "sleep"], [2.2, "shock"]]), hatR: u > 2.2 ? sin(t * 34) * 0.9 * !after : 3, lid: after ? (a > 0.55 ? 0 : 1) : 1, look: X < 600 ? -12 : keys(u, [[1.6, 0], [2.4, -13], [3.2, -13], [4.0, -4]]), blush: after && a > 0.55 ? 1 : 0 });
    if (after) for (let n = 0; n < 12; n++) { const q = cl((a - n * 0.05) / 0.8); if (q > 0) put("steam", { x: 620 + (n * 397) % 1500, y: 1340 - q * 800 * (0.45 + rnd(n) * 0.75), scale: 0.7 + q * 1.7, opacity: cl(q * 1.9) }, { t: "pink", k: n % 3 }); }
   if (after && a > 0.55) { group({ parallax: 0 }, () => { for (let n = 0; n < 6; n++) put("steam", { x: 250 + (n % 3) * 720, y: 280 + Math.floor(n / 3) * 520, scale: 2.1, opacity: keys(a, [[0.55, 0], [1.0, 1]]) }, { t: "pink", k: n % 3 }); }); }
  vignette(warm > 0.5 ? "pink" : "teal", 0.9);
}
// ---------------------------------------------------------------- 10. everybody in
function bath(u) {
  const t = u + 58.2, b = (k, a = 6) => sin(t * 1.5 + k) * a;
  
    put("spring"); [[96, 96, 2], [478, 290, 0], [918, 262, 1], [1304, 270, 2], [1838, 90, 1]].forEach(([x, y, k], i) => { put("cord", { along: [[x + 4, -20], [x, y]] }); put("lantern", { x, y: y - 6, rotation: deg(sin(t * 1.2 + i) * 4), scale: 0.9 }, { k }); glow("gold", x, y + 60, 0.42, 0.7); });
    put("hump", { x: 1500, y: 720 + b(1, 4), scale: 0.78 }); put("wall", { x: 1150, y: 790 + b(5, 4), scale: 0.55 }, { m: "smile" }); put("heron", { x: 560, y: 730 + b(6, 4), rotation: deg(-26), scale: 0.62 });
    put("snakeneck", { x: 1796, y: 506 + b(2), scale: 0.62 }); put("snakehead", { x: 1775, y: 500 + b(2), rotation: deg(2 + b(2, 1)), scale: 0.62 }, { m: "happy" }); put("folded", { x: 1700, y: 318 + b(2), rotation: deg(6 + b(2, 1)), scale: 1.05 });
    put("doghead", { x: 150, y: 480 + b(3), rotation: deg(-4), scale: 0.78 }, { k: "b", m: "sleep" }); put("doghead", { x: 330, y: 560 + b(3.6), rotation: deg(3), scale: 0.8 }, { k: "a", m: "sleep" }); put("doghead", { x: 110, y: 660 + b(4.1), scale: 0.8 }, { k: "c", m: "sleep" }); put("folded", { x: 200, y: 372 + b(3), rotation: deg(-4), scale: 0.8 });
    put("pool", { x: -400 + b(0, 14), y: 690, scale: 0.95 }, { t: "warm" });
    [["goat", 560, 770, 1], ["frog", 745, 742, 1], ["mole", 975, 690, 1], ["hog", 1375, 770, -1]].forEach(([w, x, y, d], i) => { kid(t, w, x, y + 74 + b(i), 0.92, { mood: "bliss", sx: d, legs: false }); put("folded", { x: x + d * 2, y: y + 74 - 208 + b(i) - (w === "goat" ? 22 : w === "frog" ? 24 : 6), scale: 0.62 }); });
    put("pelfloat", { x: 1590, y: 846 + b(7), scale: 0.84 }, { bliss: 1 }); put("pelfloat", { x: 330, y: 850 + b(8), scale: [-0.84, 0.84] }, { bliss: 1 });
    put("pool", { x: -700 + b(9, 18), y: 812, scale: 1.0 }, { t: "warm" });
    hero(t, 850, 1018 + b(11, 3), 1.34, { pose: "loaf", cape: false, folded: true, lid: 0, look: 3, blush: 0 });
    put("hat", { x: 1440, y: 984 + b(12), rotation: deg(6 + b(12, 3)), scale: 0.72 }, { m: "smile" }); put("ripple", { x: 1440, y: 980 + b(12), scale: 0.62 }, { t: "warm" });
    put("pool", { x: -240 + b(13, 20), y: 952 }, { t: "warm" }); put("ripple", { x: 900, y: 962, scale: 1.75 + 0.05 * sin(t * 1.5) }, { t: "warm" }); glow("gold", 960, 620, 2.0, 0.12);
    [[330, 640, 0, 1.1], [1330, 620, 1, 1.1], [840, 560, 2, 1.2], [1720, 1000, 0, 1.0], [180, 1020, 1, 1.0]].forEach(([x, y, k, s], i) => put("steam", { x: x + sin(t * 0.4 + i) * 60, y: y - (u * 10), scale: s, opacity: 0.17 }, { t: "pink", k }));
  
  const cl2 = keys(u, [[0, 0], [1.9, 1, "linear"]]); if (cl2 < 1) group({ parallax: 0 }, () => { for (let n = 0; n < 6; n++) { const q = cl(cl2 * 1.5 - (n % 3 === 1 ? 0 : 0.25)); put("steam", { x: 250 + (n % 3) * 720 + (n % 3 - 1) * q * 700, y: 280 + Math.floor(n / 3) * 520 - q * 260, scale: 2.1 + q * 0.5, opacity: 1 - sm(q) }, { t: "pink", k: n % 3 }); } });
  vignette("pink", 0.7); group({ parallax: 0 }, () => put("title", { x: 960, y: 96 - (1 - keys(u, [[1.7, 0], [2.5, 1, "out"]])) * -14, scale: 0.92, opacity: keys(u, [[1.7, 0], [2.4, 1]]) }));
}
// ---------------------------------------------------------------- the camera, shot by shot
/** Never looks past the edges of a place w by h. */
const inside = (w, h, x, y, zoom) => { const z = Math.max(zoom, W / w, H / h); return { x: cl(x, W / 2 / z, w - W / 2 / z), y: cl(y, H / 2 / z, h - H / 2 / z), zoom: z }; };
const VIEW = {
  house: (u) => inside(2560, 1440, keys(u, [[1.4, 1260], [2.7, 1280], [4.4, 1280], [5.4, 1760]]), keys(u, [[1.4, 905], [2.7, 720], [4.4, 720], [5.4, 600], [6.7, 610], [8, 820]]), keys(u, [[1.4, 1.62], [2.7, 0.75], [4.4, 0.75], [5.4, 1.2]])),
  station: (u) => inside(2900, 1240, keys(u, [[0, 1010], [3.0, 1080], [4.3, 1120], [5.8, 1660]]), keys(u, [[0, 640], [3.6, 640], [5.8, 660]]), keys(u, [[0, 0.98], [2.4, 1.02], [3.6, 1.16], [4.4, 1.1], [5.8, 1.2]])),
  marsh: (u) => inside(3200, 1400, keys(u, [[0, 1930], [2.1, 2110]]), keys(u, [[0, 800], [2.1, 850]]), keys(u, [[0, 0.95], [2.1, 1.5, "in"]])),
  hall: (u) => inside(2500, 1250, keys(u, [[0, 1120], [1.5, 1220], [5.5, 1220], [6.4, 1380]]), keys(u, [[0, 660], [2.4, 640], [3.2, 560], [5.2, 560], [5.9, 660]]), keys(u, [[0, 0.98], [2.4, 1.08], [3.2, 1.5], [5.2, 1.5], [5.9, 1.0]])),
  meadow: (u) => inside(3600, 1200, keys(u, [[0, 1010], [0.9, 1130], [1.6, 1230], [3.9, 1720], [5.8, 2330]]), keys(u, [[0, 590], [2, 640], [5.8, 660]]), keys(u, [[0, 0.9], [2.2, 0.98], [3.9, 1.05], [5.8, 1.15]])),
  dog: (u) => { const close = keys(u, [[4.5, 0], [6.4, 1]]), thump = u > 3.3 ? sin((u - 3.3) * 60) * 9 * Math.exp(-(u - 3.3) * 8) : 0; return inside(2600, 1250, 1340 + close * 6, lerp(640, 690, close) + thump, 0.94 + close * 0.34); },
  tree: (u) => { const wild = on(u, 3.5, 4.65) ? 5 : 0; return inside(3200, 1400, keys(u, [[0, 1700], [1.2, 1680], [2.5, 1320], [8.1, 1320], [9.4, 1760]]) + sin(u * 47) * wild, keys(u, [[0, 760], [1.3, 700], [2.5, 590], [8, 590], [9.4, 560]]) + sin(u * 39) * wild, keys(u, [[0, 0.92], [2.5, 0.98], [5.2, 1.16], [8.0, 1.2], [9.4, 1.12]])); },
  pipes: (u) => inside(3400, 2500, keys(u, [[0, 880], [1.6, 960], [3.5, 1120], [5.4, 2300, "in"]]), keys(u, [[0, 590], [3.7, 590], [5.4, 1190, "in"]]), keys(u, [[0, 1.0], [2.4, 1.0], [3.3, 1.16], [5.4, 1.0]])),
  chamber: (u) => on(u, CU1, CU2) ? { x: 960, y: 540, zoom: 1 + (u - CU1) * 0.035 } : on(u, CU2, CU3) ? { x: 960, y: 540, zoom: 1 + (u - CU2) * 0.03 }
    : inside(3000, 1600, keys(u, [[0, 780], [1.7, 1160], [3.0, 1280], [CU1, 1160]]), keys(u, [[0, 720], [1.7, 760], [3.0, 720], [CU1, 830]]), keys(u, [[0, 1.0], [1.7, 0.94], [3.0, 0.88], [CU1, 1.22]])),
  bath: (u) => ({ x: 960, y: 540, zoom: keys(u, [[0, 1.05], [5.8, 1.0, "out"]]) }),
};
const SHOTS = [["house", 8.0, house], ["station", 5.8, station], ["marsh", 2.1, marsh], ["hall", 6.4, hall], ["meadow", 5.8, meadow], ["dog", 6.4, dog], ["tree", 9.4, tree], ["pipes", 5.4, pipes], ["chamber", 9.5, chamber], ["bath", 5.8, bath]];
let end = 0; const PLAN = SHOTS.map(([name, seconds, scene]) => { const from = end; end = Math.round((end + seconds) * FPS) / FPS; return { name, from, scene }; }), at = (now) => PLAN.findLast((s) => now >= s.from - 1e-6);
export const SECONDS = end, CUTS = [...PLAN.slice(1).map((s) => s.from), ...[CU1, CU2, CU3].map((c) => PLAN[8].from + c)];
export const camera = (now) => { const s = at(now); return VIEW[s.name](now - s.from + 1e-6); };
export function story(tell) { ({ put, group } = tell); const s = at(tell.t); s.scene(tell.t - s.from + 1e-6); }
