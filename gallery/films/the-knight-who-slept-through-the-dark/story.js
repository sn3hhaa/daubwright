// The story of The Knight Who Slept Through the Dark, one shot without a cut: what is where at each second, and what the camera sees.
import { keys } from "./engine/index.js";
import { CLUMPS, DARK } from "./cast.js";
export const W = 1920, H = 1080, FPS = 24, SECONDS = 28, WORLD = { w: 2300, h: 1250 };
const D = Math.PI / 180, deg = (d) => d * D, cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, sm = (t) => t * t * (3 - 2 * t);
const noise = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const mix = (a, b, q) => { const o = {}; for (const k in a) o[k] = Array.isArray(a[k]) ? a[k].map((v, i) => lerp(v, b[k][i], q)) : typeof a[k] === "number" ? lerp(a[k], b[k], q) : q < 0.5 ? a[k] : b[k]; return o; };
const G = 940, TREE = 1600, BLOCK = 560, TOP = 822, KX = 800, CLANG = [3.9, 4.6, 5.3], POUR = 9.0, WAKE = 10.0, CHARGE = 11.9, HIDE = 13.4, BLOW = 18.3, HANG = 19.3, RISE = 21.0, OUT = 21.1, LET = 20.45, SCALE = 0.72;

// ---- the knight
const sit = { back: -20, head: 26, armN: [20, 62], armF: [10, 50], legN: [84, 88], legF: [122, 28], toeN: -50, toeF: 0, sword: 82, wind: 0, visor: 0 };
const crouch = { ...sit, back: 26, head: -8, armN: [40, 80], armF: [30, 60], legN: [70, -30], legF: [88, 6], toeN: 0, toeF: 0, sword: 70 };
const fight = { ...sit, back: 6, head: -4, armN: [112, 104], armF: [40, 96], legN: [-14, -20], legF: [24, 6], toeN: 0, toeF: 0, sword: 58, wind: 0.4 };
const doze = { ...sit, back: 9, head: 30, armN: [22, 34], armF: [6, 20], legN: [-4, -6], legF: [12, 4], toeN: 0, toeF: 0, sword: 124, wind: 0 };
const slump = { ...sit, back: 6, head: 30, armN: [30, 64], armF: [20, 60], sword: 86 };
const run = (ph) => { const l = (o) => { const a = ph * 2 * Math.PI + o, th = 6 + 40 * Math.sin(a); return [th, th - 12 - 52 * Math.max(0, Math.cos(a))]; }; return { ...fight, back: 16, head: -10, legN: l(0), legF: l(Math.PI), wind: 1, armN: [112 + 8 * Math.sin(ph * 12.6), 104] }; };
export function knightPose(t) {
  let p = t < WAKE + 0.5 ? sit : mix(mix(sit, crouch, sm(cl((t - WAKE - 0.5) / 0.45))), fight, sm(cl((t - WAKE - 1.05) / 0.5)));
  if (t > CHARGE) p = mix(mix(p, run((t - CHARGE) * 2.1), sm(cl((t - CHARGE) / 0.25))), fight, sm(cl((t - 13.35) / 0.35)));
  if (t > 14.3) p = mix(p, doze, sm(cl((t - 14.3) / 1.0)));
  if (t > 21.4) p = mix(p, slump, sm(cl((t - 21.4) / 0.9)));
  const asleep = t < WAKE || t > 15.2, br = asleep ? Math.sin(t * 2.6) : 0, jolt = CLANG.reduce((a, c) => a + (t > c ? Math.exp(-(t - c) * 7) * Math.sin((t - c) * 40) : 0), 0), shake = t > POUR + 0.55 && t < WAKE + 0.6 ? Math.sin(t * 55) * cl((t - POUR - 0.55) / 0.5) : 0;
  p = { ...p, breath: br, head: p.head + br * 2.5 + jolt * 9 + shake * 5, visor: keys(t, [[8.05, 0], [8.35, 0.95], [14.7, 0.95], [14.95, 0]]), eyes: t > WAKE && t < 14.6 };
  return p; }
const kx = (t) => keys(t, [[WAKE + 0.5, KX], [WAKE + 1.5, KX + 110], [CHARGE, KX + 110], [CHARGE + 0.5, KX + 210, "in"], [13.2, 1150, "linear"], [13.7, 1205, "out"], [21.4, 1205], [22.3, 1150]]);
/** Where the joints are, from the hips. Angles are from straight down, forward positive. */
function joints(p) { const go = ([x, y], a, l) => [x + Math.sin(a * D) * l, y + Math.cos(a * D) * l], up = 180 - p.back, neck = go([0, 0], up, 178), sh = go([0, 0], up, 140), chain = (from, [a, b], l, m) => { const mid = go(from, a, l); return [from, mid, go(mid, b, m)]; }; return { neck, armN: chain(sh, p.armN, 86, 82), armF: chain(sh, p.armF, 86, 82), legN: chain([-4, 8], p.legN, 98, 96), legF: chain([12, 8], p.legF, 98, 96) }; }
function knight(t) { const p = knightPose(t), k = joints(p); return { p, k, x: kx(t), y: G - 21 - Math.max(k.legN[2][1], k.legF[2][1], 40) }; }
function drawKnight({ p, k, x, y }) {
  const leg = (n, toe) => { const [a, b, c] = k["leg" + n], [u, v] = p["leg" + n]; put("foot" + n, { x: c[0], y: c[1], rotation: toe * D }); put("shin" + n, { x: b[0], y: b[1], rotation: -v * D }); put("thigh" + n, { x: a[0], y: a[1], rotation: -u * D }); put("knee", { x: b[0], y: b[1] }); };
  const arm = (n) => { const [a, b, c] = k["arm" + n], [u, v] = p["arm" + n]; put("upper" + n, { x: a[0], y: a[1], rotation: -u * D }); put("fore" + n, { x: b[0], y: b[1], rotation: -v * D }); put("fist", { x: c[0], y: c[1] }); }, body = (fill) => group({ rotation: p.back * D }, fill), blow = p.wind;
  group({ x, y }, () => {
    body(() => put("cloak", { bend: ([a, b]) => { const u = a - 340, v = b - 270, f = blow * sm(cl((-u - 20) / 90)) * cl((v + 130) / 220); return [a - 150 * f, b - 95 * f]; } }));
    arm("F"); leg("F", p.toeF); leg("N", p.toeN); body(() => put("torso", { scale: [1 + 0.02 * p.breath, 1] }));
    group({ x: k.neck[0] + 6, y: k.neck[1] - 6, rotation: p.head * D }, () => { put("helm"); if (p.visor > 0.04) put("inside", {}, { eyes: p.eyes }); put("visor", { x: -18, y: -44, rotation: -p.visor * 62 * D }); put("nest"); });
    put("sword", { x: k.armN[2][0], y: k.armN[2][1], rotation: p.sword * D }); arm("N"); body(() => put("pauldron"));
  });
}
const onHelm = ({ p, k, x, y }, u, v) => { const a = p.head * Math.PI / 180; return [x + k.neck[0] + 6 + u * Math.cos(a) - v * Math.sin(a), y + k.neck[1] - 6 + u * Math.sin(a) + v * Math.cos(a)]; };

// ---- the Dark: place, stretch and lean
function darkness(t) {
  const flinch = CLANG.reduce((a, c) => a + (t > c ? Math.exp(-(t - c) * 4) : 0), 0), x = keys(t, [[0, 1120], [2.2, 1120], [3.6, 1210], [6, 1210], [7.2, 1250], [WAKE + 0.8, 1250], [CHARGE, 1262], [HIDE, TREE + 14], [20.4, TREE + 14], [OUT, 1965], [RISE + 2.5, 1500]]) + flinch * 24;
  const grow = keys(t, [[6, SCALE], [8.6, 0.98], [WAKE + 0.8, 0.98], [CHARGE, 0.62], [HIDE, 0.6], [OUT, 0.6], [22.1, 0.98], [RISE + 2.7, 2.5, "in"]]), squash = keys(t, [[WAKE + 0.8, 1], [CHARGE, 0.8], [HIDE, 0.84], [OUT, 0.84], [21.9, 1.0]]) * (1 - flinch * 0.06);
  const l = keys(t, [[0, -330], [2.4, -330], [3.6, -150], [5.9, -150], [7, 0], [8.8, 0], [WAKE + 0.6, -90], [CHARGE, 60], [HIDE - 0.5, 200], [HIDE + 0.3, 0], [14.4, -420], [HANG + 0.3, -420], [RISE, 0]]);
  const shiver = t > HIDE && t < HANG ? Math.sin(t * 44) * 3.2 * keys(t, [[HIDE, 0], [13.9, 1], [18.6, 1], [HANG, 0]]) : 0;
  const y = keys(t, [[0, G - 30], [RISE, G - 30], [RISE + 2.6, G - 60, "in"]]);
  const petalEye = t < 1.7, lx = petalEye ? keys(t, [[0, 0.2], [1.2, -0.2]]) : keys(t, [[1.7, -0.2], [2.1, -1], [5.8, -1], [6.4, 0.9], [8.8, 0.6], [WAKE, -1], [16.6, -1], [17.4, -0.8], [HANG, -0.6], [HANG + 0.5, 0.2]]), ly = petalEye ? keys(t, [[0, -1], [1.2, -0.6]]) : keys(t, [[1.7, 0.3], [2.1, 1], [5.8, 0.8], [6.4, -1], [8.8, -0.6], [WAKE, 0.6], [15.2, 0.3], [17, 1], [HANG + 0.5, 1], [RISE - 0.4, -0.6]]);
  let eye = keys(t, [[0, 0.9], [WAKE - 0.1, 0.8], [WAKE + 0.4, 1.3], [HIDE + 0.6, 1.2], [16, 1], [HANG, 1], [HANG + 0.4, 1.25], [21.6, 0.9], [22.2, 0]]); for (const b of [2.6, 7.9, 15.5, 18.0, 20.3]) if (Math.abs(t - b) < 0.09) eye = 0;
  return { x: x + shiver, y, sx: grow, sy: grow * squash, l, eye, lx, ly }; }
const lay = (a, b, q) => [lerp(a[0], b[0], q), lerp(a[1], b[1], q)];
/** A place in the Dark as it leans now, in its own px and in the scene. */
const leant = (d, u, v) => { const [x, y] = DARK(u, v); return [x + d.l * v * v, y]; }, inDark = (d, u, v) => { const [x, y] = leant(d, u, v); return [d.x + x * d.sx, d.y + y * d.sy]; };
function drawDark(d, t, opacity) {
  group({ x: d.x, y: d.y, scale: [d.sx, d.sy], opacity }, () => {
    put("dark", { bend: ([a, b]) => { const v = (1010 - b) / 880, u = (a - 550) / 380; return [a + d.l * v * Math.abs(v) + Math.sin(t * 2 + v * 7) * 7 * u * cl(v * 3), b + Math.sin(t * 1.6 + u * 3) * 7 * cl(v)]; } });
    [[-0.4, 0.77], [0.02, 0.79]].forEach(([u, v], i) => { const [x, y] = leant(d, u, v); if (d.eye < 0.12) { put("darkLid", { x, y }); return; } put("darkEye", { x, y, scale: [1, d.eye] }); if (d.eye > 0.3) put("darkPupil", { x: x + d.lx * 14, y: y + d.ly * 14 * Math.min(1, d.eye) }); put("darkBrow", { x, y: y - 64 * d.eye - 9, scale: [i ? -1 : 1, 1] }); });
  });
}

// ---- Pip
const PIPX = [[2.1, 60], [3.25, 470, "linear"], [3.6, 542, "out"], [6.5, 542], [6.75, 506], [7.55, 506], [8.1, 648], [10.0, 648], [10.35, 540, "out"], [12.3, 540], [12.6, 700, "in"], [14.0, 960, "linear"], [16.3, 1355, "linear"], [16.7, 1372, "out"], [21.5, 1372], [22.5, 1300]];
function pip(t) {
  const x = keys(t, PIPX), v = Math.abs(keys(t + 0.04, PIPX) - keys(t - 0.04, PIPX)) / 0.08, hop = (a, b, h) => t > a && t < b ? h * 4 * ((t - a) / (b - a)) * (1 - (t - a) / (b - a)) : 0;
  const up = keys(t, [[3.05, 0], [3.35, 1], [12.4, 1], [12.7, 0]]), y = lerp(985, TOP + 14, up) - hop(3.05, 3.45, 60) - hop(12.4, 12.8, 50) - hop(10.0, 10.35, 60) - hop(20.4, 20.7, 26) - Math.abs(Math.sin(x / 26)) * Math.min(1, v / 120) * 9;
  let arm = 78, ladle = -30; for (const c of CLANG) { arm = t > c - 0.4 && t < c + 0.32 ? keys(t, [[c - 0.4, arm], [c - 0.12, 158], [c, 98, "in"], [c + 0.1, 112, "out"], [c + 0.32, 78]]) : arm; ladle = t > c - 0.4 && t < c + 0.32 ? keys(t, [[c - 0.4, ladle], [c - 0.12, -95], [c, -6, "in"], [c + 0.1, -28, "out"], [c + 0.32, -30]]) : ladle; }
  if (t > 6.5 && t < 10.4) { arm = keys(t, [[6.5, 78], [6.85, 62], [7.1, 40], [7.5, 95], [8.05, 128], [8.35, 150], [8.7, 140], [9.7, 140], [10.2, 80]]); ladle = keys(t, [[6.5, -30], [6.85, 10], [7.1, 34], [7.5, 0], [8.05, -8], [8.35, -34], [8.7, -36], [POUR, -36], [POUR + 0.2, -12], [9.75, -12], [10.2, -20]]); }
  if (t > 16.7) { arm = keys(t, [[16.7, 78], [17.2, 34], [17.5, 40], [18.0, 84], [18.8, 84], [HANG, 142], [19.6, 138], [20.2, 80]]); ladle = keys(t, [[16.7, -30], [17.2, 40], [17.5, 20], [18.0, -2], [18.8, -2], [HANG, -40], [19.6, -40], [20.2, -30]]); }
  const flip = (t > 6.62 && t < 7.55) || (t > 21.5 && t < 22.55), rest = t > 22.6;
  return { x, y, flip, p: { legs: Math.sin(x / 26) * cl((v - 20) / 80), wind: cl(v / 330), nod: keys(t, [[5.6, 0], [6.0, -22], [6.4, -22], [6.6, 0], [6.9, 14], [7.4, 0], [9.9, 0], [10.2, -14], [12, -10], [12.6, 0], [16.6, 0], [17.1, 20], [17.7, 6], [BLOW - 0.15, -8], [BLOW, 8], [18.8, 6], [HANG, -14], [20.8, -20], [22.4, -24], [23.4, -20], [24.6, 16]]), arm, ladle: rest ? null : ladle, soup: t > 7.15 && t < POUR + 0.45, shut: t > 24.4 || Math.abs(t - 15) < 0.07, puff: t > BLOW - 0.1 && t < BLOW + 0.45 } }; }
function drawPip({ x, y, flip, p }) {
  group({ x, y, scale: [flip ? -1 : 1, 1] }, () => {
    put("pipLeg", { x: -14, y: -46, rotation: p.legs * 0.62 }, { far: true }); put("pipLeg", { x: 14, y: -46, rotation: -p.legs * 0.62 }, { far: false });
    put("pipCloth", { bend: ([a, b]) => { const f = p.wind * cl((160 - a) / 60) * cl((b - 20) / 108); return [a - 46 * f, b - 8 * f]; } });
    put("pipHead", { x: 10, y: -152, rotation: p.nod * D }, { shut: p.shut, puff: p.puff });
    const a = p.arm * D; if (p.ladle !== null) put("ladle", { x: 18 + Math.sin(a) * 52, y: -96 + Math.cos(a) * 52, rotation: p.ladle * D }, { soup: p.soup }); put("pipArm", { x: 18, y: -96, rotation: -a });
  });
}
const bowl = (n) => { const f = n.flip ? -1 : 1, a = n.p.arm * Math.PI / 180, g = (n.p.ladle ?? 0) * Math.PI / 180, wx = 18 + Math.sin(a) * 52, wy = -96 + Math.cos(a) * 52; return [n.x + f * (wx + 107 * Math.cos(g) + 6 * Math.sin(g)), n.y + wy + 107 * Math.sin(g) - 8 * Math.cos(g)]; };

const swallow = [6.3, 6.75, 7.2, 7.7, 8.2], clump = (k) => [TREE + CLUMPS[k][0], G - 10 + CLUMPS[k][1]];
const INNER = Array.from({ length: 34 }, (_, i) => ({ u: -0.72 + 1.4 * noise(i + 3), v: 0.1 + 0.62 * noise(i + 41), k: i % 5, s: 0.55 + noise(i + 9) * 0.6 })).filter((q) => !(q.v > 0.62 && q.u < 0.4)), HUNG = [-0.6, 0.3];

/** One long camera move, with a knock at each blow of the ladle. */
export function camera(t) {
  const zoom = keys(t, [[0, 1.62], [1.8, 1.55], [3.4, 1.22], [5.5, 1.2], [6.7, 1], [7.1, 1], [8.3, 1.5], [WAKE + 0.2, 1.5], [11.4, 1.04], [12.6, 1.08], [14.6, 1.5], [16.6, 1.42], [18, 1.75], [19.6, 1.7], [RISE, 1.18], [21.9, 1.05], [23.2, 0.9], [28, 0.88]]), knock = CLANG.reduce((a, c) => a + (t > c ? Math.exp(-(t - c) * 9) * Math.sin((t - c) * 60) * 5 : 0), 0);
  return { zoom, x: keys(t, [[0, 900], [1.8, 890], [3.4, 850], [5.5, 860], [6.7, 1150], [7.1, 1150], [8.3, 900], [WAKE + 0.2, 900], [11.4, 1080], [12.6, 1240], [14.6, 1480], [16.6, 1440], [18, 1500], [19.6, 1510], [RISE, 1520], [21.9, 1500], [23.4, 1180]]), y: keys(t, [[0, 470], [1.8, 500], [3.4, 610], [5.5, 610], [6.7, 540], [7.1, 540], [8.3, 640], [WAKE + 0.2, 640], [11.4, 600], [14.6, 700], [18, 760], [19.6, 740], [RISE, 600], [23.2, 600]]) - knock / zoom };
}
let put, group; // from film(), handed over by story()
export function story(tell) {
  ({ put, group } = tell); const { t } = tell, lights = [], glow = (x, y, r, a) => { if (a > 0.01) lights.push([x, y, r, cl(a)]); }, night = keys(t, [[RISE + 0.7, 0], [23.6, 1]]), d = darkness(t), kn = knight(t), n = pip(t);

  put("sky"); put("night", { opacity: night }); put("stars", { opacity: keys(t, [[22.8, 0], [24.2, 1]]), light: true });
  put("ruin"); put("scope", { x: 640, y: G - 6 });
  CLUMPS.forEach((_, k) => { const [x, y] = clump(k), gone = keys(t, [[swallow[k], 0], [swallow[k] + 0.7, 1]]), sway = Math.sin(t * 0.9 + k) * 1.2; put("bloom", { x, y, rotation: deg(sway), opacity: cl(gone * 1.6) }, { k, lit: 0 }); put("bloom", { x, y, rotation: deg(sway), scale: 1 - gone * 0.12, opacity: 1 - gone }, { k, lit: 1 }); glow(x, y, 520, 0.8 * (1 - gone)); });
  const lamp = keys(t, [[BLOW, 0], [BLOW + 0.4, 0.5], [HANG + 0.4, 0.7], [RISE, 1], [23.4, 0.6]]); glow(t < HANG ? bowl(n)[0] : d.x, t < HANG ? bowl(n)[1] : d.y - 300, 700, lamp); glow(kn.x, kn.y - 60, 480, 0.35);
  const dead = keys(t, [[6.4, 0], [8.8, 1]]); put("light", { opacity: 1 - dead, light: true }, { k: 0 });
  const mood = [0, 1, 2].map((i) => Math.round(lerp(lerp([40, 22, 60][i], [26, 40, 48][i], dead), [20, 14, 72][i], night))); tell.dark({ color: "#" + mood.map((v) => v.toString(16).padStart(2, "0")).join(""), opacity: keys(t, [[0, 0.1], [6.4, 0.12], [8.8, 0.54], [18.3, 0.56], [RISE, 0.46], [23.6, 0.42]]), lights }); put("light", { opacity: 0.6 * night, light: true }, { k: 1 });

  for (let i = 0; i < 16; i++) { const s0 = noise(i + 90) * 5.5, life = 3.6, q = (t - s0) / life, [cx, cy] = clump(i % 5); if (q > 0 && q < 1) put("petal", { x: cx - 200 + noise(i + 7) * 300 + q * 200 + Math.sin(q * 11 + i) * 30, y: cy + 60 + q * (820 - cy), rotation: deg(q * 400 + i * 70), scale: 0.9, opacity: 1 - cl((q - 0.85) / 0.15) }, { on: t < 6.6 + noise(i) }); }

  // the Dark, behind the trunk and in front of its flowers
  const fade = 1 - keys(t, [[22.5, 0], [23.7, 1]]); const body = () => drawDark(d, t, fade); const front = t < CHARGE || t >= OUT; if (!front) body(); else { put("tree", { x: TREE, y: G - 10 }); body(); }
  // what it has swallowed, and what lights up again inside it
  const hung = inDark(d, ...HUNG); INNER.forEach((q, i) => { const at = inDark(d, q.u, q.v), t0 = swallow[q.k] + noise(i + 70) * 0.5, e = cl((t - t0) / 0.75); if (e > 0 && e < 1) { const [cx, cy] = clump(q.k), sx = cx + (noise(i) - 0.5) * 260, sy = cy + (noise(i + 5) - 0.5) * 120, s = sm(e); put("petal", { x: lerp(sx, at[0], s) + Math.sin(e * 6 + i) * 24, y: lerp(sy, at[1], s) - Math.sin(e * 3.14) * 50, rotation: deg(t * 240 + i * 60), scale: q.s * 1.5 }, { on: e < 0.72 }); }
    const far = Math.hypot(q.u - HUNG[0], (q.v - HUNG[1]) * 1.4), l0 = HANG + 0.25 + far * 0.75, on = cl((t - l0) / 0.3); if (t > l0) { const go = keys(t, [[RISE + 0.5 + noise(i) * 0.4, 0], [23.4 + noise(i + 2) * 0.5, 1]]), X = lerp(at[0], 140 + ((i * 0.618) % 1) * 2020, go), Y = lerp(at[1], 40 + noise(i + 17) * 270, go), s = on * q.s * lerp(1.15, 0.95, go) * (1 + 0.1 * Math.sin(t * 4 + i)); put("petal", { x: X, y: Y, rotation: deg(i * 47 + t * 8), scale: s }, { on: true }); } });
  // the petal Pip saves
  const seat = bowl(n), saved = () => { if (t > 13 && t < 25) { const got = 17.32, on = t > BLOW + 0.12; let X = 1492, Y = 1000; if (t >= got && t < HANG) [X, Y] = seat; if (t >= HANG) { const go = keys(t, [[RISE + 0.5, 0], [23.6, 1]]), h0 = lay(bowl(pip(HANG)), hung, sm(cl((t - HANG) / 1.2))); X = lerp(h0[0], 1020, go); Y = lerp(h0[1], 215, go); } put("petal", { x: X, y: Y, rotation: deg(20), scale: on ? 1.5 + 0.4 * Math.exp(-((t - HANG - 0.1) ** 2) * 14) : 1.3, opacity: keys(t, [[13, 0], [13.6, 1]]) }, { on }); } };
  if (t >= HANG + 0.4) saved();
  // its two worried hands
  const wr = Math.sin(t * 7) * 8, grip = keys(t, [[HIDE - 0.35, 0], [HIDE + 0.1, 1], [LET, 1], [20.9, 0]]), reach = keys(t, [[6, 0], [6.5, 1], [8.7, 1], [9.4, 0]]), alarm = keys(t, [[WAKE + 0.3, 0], [WAKE + 0.7, 1], [HIDE - 0.4, 1], [HIDE, 0]]), sh = t > HIDE && t < HANG ? Math.sin(t * 50) * 5 : 0;
  const mid = inDark(d, -0.1, 0.42); let h1 = [mid[0] - 34 * d.sx - 26 + wr, mid[1] + wr * 0.6], h2 = [mid[0] + 34 * d.sx + 26 - wr, mid[1] - wr * 0.4]; const next = swallow.findIndex((s) => t < s + 0.45), at = clump(next < 0 ? 4 : next); h1 = lay(h1, [lerp(d.x, at[0], 0.75) - 60, at[1] + 130 + 40 * Math.sin(t * 9)], reach); h2 = lay(h2, [at[0] + 40, at[1] + 150 - 40 * Math.sin(t * 9)], reach); h1 = lay(h1, inDark(d, -0.95, 0.84), alarm); h2 = lay(h2, inDark(d, 1.05, 0.84), alarm); const slip = keys(t, [[20.15, 0], [LET, 1]]) * 34; h1 = lay(h1, [TREE - 78 - slip, 640], grip); h2 = lay(h2, [TREE + 84 + slip, 668], grip);
  const drawHands = (arms, hands) => { const opacity = 1 - keys(t, [[22.1, 0], [22.9, 1]]); [[-0.62, 0.62, h1, -1], [0.55, 0.6, h2, 1]].forEach(([u, v, [hx, hy], side]) => { const a = inDark(d, u, v), x = hx + sh * grip; if (arms) put("darkArm", { along: [a, [(a[0] + x) / 2 + side * 30 * d.sx, (a[1] + hy) / 2 + 40 * d.sy], [x, hy]], opacity }); if (hands) put("darkHand", { x, y: hy, scale: [-side * d.sx, d.sy], opacity }); }); };
  if (!front) drawHands(true, t >= LET); // its arms go behind the trunk, its hands hold on in front
  if (!front) put("tree", { x: TREE, y: G - 10 });
  if (t < LET || front) drawHands(front, true);

  // petals always falling, left to right; the first one lands on the Dark's brow and goes out
  { const e = cl(t / 1.35), to = inDark(d, -0.18, 0.93); if (t < 2.5) { const out = t > 1.5, X = t < 1.35 ? lerp(700, to[0], e) + Math.sin(e * 9) * 34 : to[0], Y = t < 1.35 ? lerp(150, to[1], e ** 1.2) : to[1]; put("petal", { x: X, y: Y, rotation: deg(Math.sin(t * 5) * 60), scale: 1.7, opacity: 1 - cl((t - 2.1) / 0.4) }, { on: !out }); if (out && t < 2.4) put("steam", { x: X, y: Y, scale: 0.16 + (t - 1.5) * 0.1, opacity: 0.8 * (1 - (t - 1.5) / 0.9) }, { k: 0 }); } }

  put("block", { x: BLOCK, y: G + 16 }); put("pot", { x: 418, y: TOP + 8 });
  if (t < 12) put("steam", { x: 418, y: TOP - 70, scale: 0.3, opacity: 0.5 }, { k: Math.floor(t * 4) % 3 });
  // the bird leaves her nest at the first blow, and comes home at the end
  const nest = onHelm(kn, 6, -138); if (t < CLANG[0] + 0.05) put("bird", { x: nest[0], y: nest[1] + 6, scale: 0.95 }, { fly: 0 }); else if (t < 5.8) { const e = (t - CLANG[0]) / 1.8; put("bird", { x: nest[0] + e * 1500, y: nest[1] - 330 * Math.sin(Math.min(1, e * 1.3) * 1.57) - e * 220, rotation: deg(-12), scale: 0.95 }, { fly: 1, up: Math.floor(t * 9) % 2 }); } else if (t > 24) { const e = sm(cl((t - 24) / 1.5)); put("bird", { x: lerp(60, nest[0], e), y: lerp(330, nest[1] + 6, e ** 1.6), scale: 0.95 }, e < 1 ? { fly: 1, up: Math.floor(t * 8) % 2 } : { fly: 0 }); }
  drawKnight(kn);
  // snores
  if (t < 9.3 || t > 15.4) { const home = onHelm(kn, 92, -30), c = 2.4; for (let j = 0; j < 2; j++) { const q = ((t + j * 1.2) % c) / c; if (!(t < 9.3 && t > 8.6)) put("snore", { x: home[0] + 20 + q * 70, y: home[1] - 6 - q * 90, scale: 0.35 + q * 0.45, opacity: Math.sin(q * 3.14) * (t > 15.4 ? cl((t - 15.4) / 0.5) : 1) * 0.9 }); } }
  // the gong
  CLANG.forEach((c) => { const a = t - c; if (a > 0 && a < 0.4) { const b = bowl(pip(c)); put("clang", { x: b[0], y: b[1], opacity: 1 - cl((a - 0.2) / 0.2) }, { g: a < 0.12 ? 0.2 : a < 0.24 ? 0.6 : 1 }); } });
  if (t < HANG + 0.4) saved();
  // hot soup, then steam
  if (t > POUR + 0.1 && t < POUR + 0.75) { const b = bowl(n), m = onHelm(kn, 34, -22), e = cl((t - POUR - 0.1) / 0.18), z = cl((t - POUR - 0.5) / 0.25), P = (q) => [lerp(b[0] + 8, m[0], q), lerp(b[1], m[1], q * q)]; if (e - z > 0.05) put("soup", { along: Array.from({ length: 5 }, (_, i) => P(lerp(z, e, i / 4))) }); }
  if (t > POUR + 0.7 && t < 13) { const a = keys(t, [[POUR + 0.7, 0], [WAKE - 0.2, 1], [WAKE + 0.8, 0.9], [12.4, 0]]), m = onHelm(kn, 40, -50); put("steam", { x: m[0], y: m[1], rotation: deg(14), scale: 0.35 + a * 0.55, opacity: a }, { k: Math.floor(t * 8) % 3 }); }
  drawPip(n);
  // the cloak over them both
  { const e = keys(t, [[22.7, 0], [23.6, 1]]); if (e > 0) put("cover", { x: lerp(1010, 1218, e), y: G + 34, scale: [lerp(0.35, 0.82, e), lerp(0.75, 0.8, e) - Math.sin(e * 3.14) * -0.18], opacity: cl(e * 6) }); }
  group({ parallax: 0 }, () => put("title", { x: 960, y: 955, opacity: keys(t, [[24.6, 0], [25.6, 1]]) }));
}
