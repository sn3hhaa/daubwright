// The whole ride as a pure function of time. Units: 1 = 1 px at zoom 1; y down; the bicycle's origin is the ground under its rear hub.
import { mixPose } from "./rig.js";
export const FPS = 30, SECONDS = 20.4, R = 64, WB = 250;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const deg = Math.PI / 180, D = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === "number" ? v * deg : { ...v, ...(v.rotate !== undefined && { rotate: v.rotate * deg }) }]));
export { clamp, lerp, ss, D };
/** Smooth track through [t, v] keys, with optional slopes. */
export function track(keys) {
  const m = keys.map((k, i) => { if (k[2] !== undefined) return k[2]; const a = keys[i - 1], b = keys[i + 1]; if (!a || !b) return 0; const p = (k[1] - a[1]) / (k[0] - a[0]), q = (b[1] - k[1]) / (b[0] - k[0]); return p * q <= 0 ? 0 : (2 * p * q) / (p + q); });
  return (t) => { if (t <= keys[0][0]) return keys[0][1]; const n = keys.length - 1; if (t >= keys[n][0]) return keys[n][1]; let i = 0; while (t > keys[i + 1][0]) i++; const h = keys[i + 1][0] - keys[i][0], u = (t - keys[i][0]) / h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * keys[i][1] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * keys[i + 1][1] + (u3 - u2) * h * m[i + 1]; };
}
export const T = { duck: [1.6, 2.2], frog: [2.98, 3.5], cat: [5.45, 6.0], goat: [6.95, 7.6], heron: [8.1, 9.65], slope: 10.0, bump: 12.7, umbrella: 14.55, capy: 16.45, bike: 16.75, goat2: 17.0, cat2: 17.3, duck2: 17.6, frog2: 17.92, heron2: 18.65, bell: 19.2, blink: 19.5 };
const speed = track([[0, 300], [6, 310], [9.8, 320], [10.6, 420], [12.7, 900], [13.15, 420], [14.0, 170], [15.6, 170], [16.6, 110], [17.6, 30], [21, 22]]);
const N = 240, dist = [0]; for (let i = 1; i <= 24 * N; i++) dist.push(dist[i - 1] + speed((i - 0.5) / N) / N);
export const S = (t) => { const x = Math.max(0, t) * N, i = Math.min(dist.length - 2, Math.floor(x)); return lerp(dist[i], dist[i + 1], x - i); };
export { speed };

// The road.
export const xSlope = S(T.slope) + 150, xLip = S(T.bump) + WB, STEEP = 0.27, xShore = xLip + 130;
const slopeAt = (x) => STEEP * ss(xSlope, xSlope + 620, x) * (1 - ss(xLip - 200, xLip - 30, x));
const x0 = -1500, dx = 5, ys = [0]; for (let x = x0; x < 9000; x += dx) ys.push(ys.at(-1) + slopeAt(x) * dx);
export const base = (x) => { const u = clamp((x - x0) / dx, 0, ys.length - 2), i = Math.floor(u); return lerp(ys[i], ys[i + 1], u - i); };
export const road = (x) => base(x) + 5 * Math.sin(x / 210) + 3 * Math.sin(x / 97 + 1) - 26 * Math.exp(-(((x - xLip) / 36) ** 2)) + 170 * ss(xShore, xShore + 330, x);
export const yLake = base(xLip) + 70;

// Bounces: each landing gives the bicycle and everybody on it a knock.
const HITS = [[T.duck[1], 0.5], [T.frog[1], 0.35], [T.cat[1], 0.7], [T.goat[1], 1.5], [T.heron[1], 0.5]], LOAD = [3, 2, 3.5, 7, 3];
const ring = (t, at, w, d) => (t < at ? 0 : Math.exp(-d * (t - at)) * Math.sin(w * (t - at)));
export function sag(t) { let s = 0; HITS.forEach(([at, k], i) => { if (t > at) { s += LOAD[i] * (1 - Math.exp(-14 * (t - at))) + 9 * k * ring(t, at, 17, 5); } }); return s + 1.2 * Math.sin(S(t) / 24) * Math.min(1, t); }
const knock = (t, from = 0) => HITS.reduce((s, [at, k]) => s + (at >= from ? k * ring(t, at, 11, 2.6) : 0), 0);
const wheelie = (t) => { const u = t - T.goat[1]; if (u < 0 || u > 0.75) return 0; return -0.17 * Math.sin(Math.PI * Math.min(1, u / 0.62)) ** 1 * (u < 0.62 ? 1 : 0) - 0.03 * Math.max(0, Math.sin(Math.PI * (u - 0.62) / 0.13)); };
export const rush = (t) => ss(10.6, 12.2, t) * (1 - ss(12.75, 13.3, t));

// Where the ride is. O is the bicycle's origin on the road; after the bump, the point the camera follows.
const jumpT = T.bump + 0.05;
const air = track([[jumpT, 0, -1100], [13.35, -960], [14.6, -1950, -120], [15.15, -1830], [16.6, 0, 0]]);
export function origin(t) { if (t <= jumpT) { const x = S(t); return [x, road(x)]; } const y0 = road(S(jumpT)), k = ss(14.7, 16.5, t); return [S(t), lerp(y0, yLake, k) + air(t)]; }
export function pitch(t) { const u = Math.min(t, jumpT), x = S(u); return Math.atan2(road(x + WB) - road(x), WB) + wheelie(u); }
export const zoom = track([[0, 1.62], [1.0, 1.6], [2.6, 1.42], [4.2, 1.34], [5.8, 1.27], [7.6, 1.19], [9.6, 1.17], [11, 1.15], [12.7, 1.08], [13.8, 0.78], [15.6, 0.76], [17.2, 1.0], [18.8, 1.17], [20.4, 1.2]]);
const lead = track([[0, 148], [1.3, 186], [3.6, 180], [6, 124], [9.6, 96], [12.7, 120], [13.6, 60], [16.4, 0], [18.4, -58], [21, -66]]), foot = track([[0, 842], [2.5, 820], [6, 842], [9.6, 872], [12.6, 850], [13.5, 900], [15.4, 905], [17.4, 815], [21, 805]]);
const camSmoothY = (t) => { if (t > jumpT + 0.3) return origin(t)[1]; let s = 0, w = 0; for (let i = -6; i <= 6; i++) { const u = t + i * 0.035, k = 7 - Math.abs(i); s += k * (u < jumpT ? base(S(u)) : origin(u)[1]); w += k; } return lerp(s / w, origin(t)[1], ss(jumpT, jumpT + 0.3, t)); };
export function camera(t) { return { x: S(t) + lead(t), y: camSmoothY(t), z: zoom(t), foot: foot(t) }; }

// ---------- poses, in degrees from the painted pose ----------
export const POSE = {
  duck: {
    stand: D({}), look: D({ neck: 8, head: -8 }), crouch: D({ body: { rotate: 10, y: 9 }, neck: 30, head: -34, legN: { sy: 0.6 }, legF: { sy: 0.6 } }),
    up: D({ body: -14, neck: 14, head: 0, wingN: 34, tipN: 8, wingF: 46, legN: 34, legF: 26 }), down: D({ body: -10, neck: 10, head: 0, wingN: -112, tipN: -30, wingF: -96, legN: 40, legF: 32 }),
    sit: D({ body: { rotate: -4, y: 3 } }), rush: D({ body: { rotate: 8, y: 6 }, neck: 22, head: -26, tail: -14 }), floaty: D({ body: -10, neck: -8, head: 14, wingN: 20, wingF: 50, legN: 40, legF: -10 }), swim: D({ body: { rotate: -3, y: 20 }, legN: { sy: 0.1 }, legF: { sy: 0.1 } }),
  },
  frog: {
    sit: D({}), crouch: D({ body: { y: 4, rotate: 6 } }), leap: D({ body: -28, thighN: 158, shinN: -150, footN: 60, thighF: 146, shinF: -140, footF: 60, armN: -70, armF: -90 }), land: D({ body: { y: 3, rotate: 10 }, armN: -10 }),
    rush: D({ body: { rotate: -2, y: 3 }, armN: 8, armF: 0 }), floaty: D({ body: -14, thighN: 130, shinN: -70, footN: 20, thighF: 60, shinF: -20, armN: -120, armF: -150 }),
  },
  cat: {
    stand: D({ tail1: 6, tail2: 6 }), watch: D({ head: -12, tail1: 14, tail2: -16, tail3: 22 }), crouch: D({ hip: { rotate: -10, y: 12 }, chest: { rotate: 16, y: 8 }, head: -8, tail1: -34, tail2: -20, tail3: -20, hindN: -34, hockN: 40, hindF: -34, hockF: 40, foreN: 14, kneeN: -34, foreF: 14, kneeF: -34 }),
    leap: D({ hip: -8, chest: -6, head: 10, tail1: -20, tail2: -30, tail3: -20, hindN: 58, hockN: 8, hindF: 48, hockF: 8, foreN: -62, kneeN: 0, foreF: -74, kneeF: 0 }), land: D({ hip: { rotate: -26, y: 14 }, chest: { rotate: 14 }, head: 10, tail1: 10, hindN: -22, hockN: 40, hindF: -22, hockF: 40, foreN: -10, foreF: -16 }),
    sit: D({ hip: { rotate: -52, y: 26 }, chest: { rotate: -6 }, head: 54, tail1: 14, tail2: 34, tail3: 34, hindN: { rotate: -14 }, hockN: 58, hindF: { rotate: -14 }, hockF: 58, foreN: 55, foreF: 55 }),
    rush: D({ hip: { rotate: -38, y: 24 }, chest: { rotate: 0 }, head: 32, tail1: -14, tail2: -28, tail3: -36, hindN: -26, hockN: 56, hindF: -26, hockF: 56, foreN: 22, foreF: 16 }),
    floaty: D({ hip: -14, chest: 12, head: 0, tail1: 24, tail2: 20, tail3: 30, hindN: 40, hockN: -14, hindF: 66, hockF: 4, foreN: -48, foreF: -84 }),
  },
  goat: {
    stand: D({}), watch: D({ neck: -8, head: 10, ear: -10 }), crouch: D({ hip: { rotate: -6, y: 20 }, chest: 8, neck: 22, head: -10, ear: 20, hindN: -28, hockN: 38, hindF: -28, hockF: 38, foreN: 26, kneeN: -40, foreF: 26, kneeF: -40, tail: 14 }),
    leap: D({ hip: -24, chest: 0, neck: 14, head: 14, ear: -40, tail: -20, hindN: 62, hockN: -10, hindF: 48, hockF: -10, foreN: -40, kneeN: 60, foreF: -62, kneeF: 62 }),
    sit: D({ hip: { rotate: -78 }, chest: { rotate: -4 }, neck: 34, head: 42, ear: 0, tail: 34, hindN: 2, hockN: 66, hindF: -10, hockF: 70, foreN: 14, kneeN: -4, foreF: 4, kneeF: 0 }),
    rush: D({ hip: { rotate: -70 }, chest: { rotate: 2 }, neck: 30, head: 32, ear: 26, tail: 10, hindN: -4, hockN: 50, hindF: -14, hockF: 56, foreN: 4, kneeN: 0, foreF: -6, kneeF: 0 }),
    floaty: D({ hip: -10, chest: 6, neck: -14, head: 8, ear: 50, tail: 20, hindN: 34, hockN: 24, hindF: -30, hockF: 30, foreN: -58, kneeN: 40, foreF: 20, kneeF: 30 }),
    swim: D({ hip: { rotate: -30, y: 0 }, chest: { rotate: -6 }, neck: 20, head: 14, ear: 0, hindN: 0, foreN: 20, foreF: 10 }),
  },
  heron: {
    stand: D({}), crouch: D({ body: { rotate: 8, y: 16 }, n1: 20, n3: -10, head: -14, legN: -14, kneeN: 26, legF: -14, kneeF: 26 }),
    up: D({ body: -4, n1: 20, n2: 40, n3: -20, head: -30, wingN: 40, tipN: 6, wingF: 52, tipF: 6, legN: 74, kneeN: 6, legF: 70, kneeF: 6 }), down: D({ body: -8, n1: 18, n2: 38, n3: -20, head: -28, wingN: -96, tipN: -38, wingF: -84, tipF: -34, legN: 72, kneeN: 8, legF: 66, kneeF: 8 }),
    brake: D({ body: -30, n1: 6, n2: 10, head: 14, wingN: 44, tipN: 0, wingF: 60, tipF: 0, legN: 0, kneeN: 14, legF: -14, kneeF: 20 }), perch: D({ legF: -30, kneeF: 96, n1: 0 }), rush: D({ body: 10, n1: 30, n2: -12, n3: -6, head: -22, legF: -30, kneeF: 96 }),
    hang: D({ body: -16, n1: 22, n2: 26, n3: -16, head: -34, wingN: 24, tipN: -10, wingF: 60, tipF: 0, legN: 16, kneeN: -6, legF: 30, kneeF: -10 }), bask: D({ n1: -6, n2: -14, n3: 4, head: -32, legF: -30, kneeF: 96 }),
  },
};
const seq = (t, keys) => { if (t <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) { const [a, p] = keys[i - 1], [b, q, e] = keys[i]; const u = clamp((t - a) / (b - a)); return mixPose(p, q, e === "in" ? u * u : e === "lin" ? u : u * u * (3 - 2 * u)); } return keys.at(-1)[1]; };
const flap = (t, A, B, hz, at = 0) => { const u = ((t - at) * hz) % 1, k = u < 0.42 ? ss(0, 0.42, u) : 1 - ss(0.42, 1, u); return mixPose(A, B, k); };

/** Bicycle point to world. */
export function onBike(t, x, y, sagShare = 1) { const [ox, oy] = origin(Math.min(t, jumpT)), a = pitch(t), c = Math.cos(a), s = Math.sin(a), yy = y + sagShare * sag(t); return [ox + x * c - yy * s, oy + x * s + yy * c, a]; }

// Seats. The frog sits on the duck and the heron on the goat; main.js finds those heads and passes them in.
export const SEAT = { duck: [262, -204], cat: [84, -368], goat: [-70, -182] };
export const SCALE = { duck: 0.95, frog: 0.86, cat: 1.02, goat: 1.08, heron: 0.92 };
const LAUNCH = { duck: [372, -92], frog: [404, -58], cat: [-150, -150], goat: [-330, -118] };
export const PERCH = Object.fromEntries(Object.keys(LAUNCH).map((n) => [n, S(T[n][0]) + LAUNCH[n][0]]));
export const perchY = (n) => road(PERCH[n]) - 14 + LAUNCH[n][1] + 14;
export const heronStart = { x: 0, y: 0 }; // set by main.js from the river layer

function hop(t, n, seat, h) {
  const [a, b] = T[n], u = clamp((t - a) / (b - a)), px = PERCH[n], py = perchY(n), e = u;
  return [lerp(px, seat[0], e), lerp(py, seat[1], e) - h * 4 * e * (1 - e)];
}
const squash = (t, at, k = 1) => { const v = 0.24 * k * (t > at ? Math.exp(-7 * (t - at)) * Math.cos(16 * (t - at)) : 0); return [1 + v * 0.8, 1 - v]; };
const antic = (t, a) => { const v = 0.12 * ss(a - 0.3, a - 0.08, t) * (1 - ss(a - 0.08, a + 0.04, t)) - 0.14 * ss(a - 0.05, a + 0.06, t) * (1 - ss(a + 0.06, a + 0.4, t)); return [1 + v, 1 - v]; };

export function riders(t, find) {
  const out = {}, P = POSE, rs = rush(t), wob = (n, amp, ph) => { const on = ss(T[n][1], T[n][1] + 0.6, t); return amp * on * Math.sin(t * 2.7 + ph) * (1 + 0.5 * rs) + (t > T[n][1] ? 0.09 * knock(t, T[n][1]) : 0); };
  const bikeT = t;
  { const [a, b] = T.duck, s = onBike(bikeT, ...SEAT.duck); let pos, pose, rot, hide, sc = [1, 1];
    if (t < b) { pos = hop(t, "duck", s, 95); hide = t > a - 0.06 ? { folded: 1 } : { wingN: 1, wingF: 1 }; pose = t < a - 0.06 ? seq(t, [[a - 0.9, P.duck.stand], [a - 0.6, P.duck.look], [a - 0.36, P.duck.look], [a - 0.12, P.duck.crouch]]) : seq(t, [[a - 0.06, P.duck.crouch], [a + 0.08, flap(t, P.duck.up, P.duck.down, 6.5, a)], [b - 0.05, flap(t, P.duck.up, P.duck.down, 6.5, a)], [b, P.duck.up]]); rot = s[2] * ss(a, b, t); sc = antic(t, a); }
    else { const fold = t > b + 0.42, r2 = rs > 0.25; pos = s; rot = s[2] + wob("duck", 0.05, 0.4) - 0.04 * rs; hide = fold && !r2 ? { wingN: 1, wingF: 1 } : { folded: 1 }; pose = fold && !r2 ? mixPose(P.duck.sit, P.duck.rush, clamp(rs * 4)) : r2 ? mixPose(P.duck.rush, D({ body: { rotate: 4, y: 6 }, neck: 24, head: -28, wingN: -6 + 16 * Math.sin(t * 34), wingF: 6 + 14 * Math.sin(t * 34 + 1), tail: -14 }), clamp((rs - 0.25) * 3)) : seq(t, [[b, P.duck.up], [b + 0.1, P.duck.down], [b + 0.24, P.duck.up], [b + 0.42, D({ wingN: -40, wingF: -40 })]]); sc = squash(t, b); }
    out.duck = { pos, rot, pose, hide, sc }; }
  { const [a, b] = T.frog, d = find.duckHead(out.duck); let pos, pose, rot, sc;
    if (t < b) { pos = hop(t, "frog", d, 120); pose = seq(t, [[a - 0.35, P.frog.sit], [a - 0.08, P.frog.crouch], [a + 0.07, P.frog.leap], [b - 0.16, P.frog.leap], [b, P.frog.land]]); rot = lerp(-0.35, 0.3, ss(a, b, t)) * ss(a - 0.02, a + 0.08, t) * (1 - ss(b - 0.12, b, t)); sc = antic(t, a); if (t < a) { const g = 1 + 0.03 * Math.sin(t * 9); sc = [sc[0] * g, sc[1] / g]; } }
    else { pos = d; rot = d[2] + wob("frog", 0.05, 1.4); pose = mixPose(seq(t, [[b, P.frog.land], [b + 0.3, P.frog.sit]]), P.frog.rush, rs); sc = squash(t, b, 1.2); }
    out.frog = { pos, rot, pose, hide: {}, sc }; }
  { const [a, b] = T.cat, s = onBike(bikeT, ...SEAT.cat); let pos, pose, rot, sc;
    if (t < b) { pos = hop(t, "cat", s, 60); const wig = 0.05 * Math.sin(t * 40) * ss(a - 0.4, a - 0.3, t) * (1 - ss(a - 0.1, a - 0.04, t)); pose = seq(t, [[a - 1.4, P.cat.stand], [a - 1.1, P.cat.watch], [a - 0.6, P.cat.watch], [a - 0.35, P.cat.crouch], [a - 0.05, P.cat.crouch], [a + 0.1, P.cat.leap], [b - 0.14, P.cat.leap], [b, P.cat.land]]); rot = wig + lerp(-0.4, 0.15, ss(a, b, t)) * ss(a - 0.02, a + 0.1, t) * (1 - ss(b - 0.12, b, t)); sc = antic(t, a); }
    else { pos = s; rot = s[2] * 0.6 + wob("cat", 0.055, 2.2); pose = mixPose(seq(t, [[b, P.cat.land], [b + 0.3, P.cat.land], [b + 0.75, P.cat.sit]]), P.cat.rush, rs); if (rs < 1) pose = mixPose(pose, D({ ...{} , tail3: 0 }), 0); sc = squash(t, b, 0.8); }
    out.cat = { pos, rot, pose: { ...pose, tail3: (pose.tail3 ?? 0) + 0.25 * Math.sin(t * 3.1), tail2: (pose.tail2 ?? 0) + (0.12 + 0.12 * rs) * Math.sin(t * (3.1 + 9 * rs) - 0.6) }, hide: {}, sc }; }
  { const [a, b] = T.goat, s = onBike(bikeT, ...SEAT.goat); let pos, pose, rot, sc;
    if (t < b) { const p = hop(t, "goat", s, 90); pos = p; pose = seq(t, [[a - 1.3, P.goat.stand], [a - 1.0, P.goat.watch], [a - 0.55, P.goat.watch], [a - 0.24, P.goat.crouch], [a - 0.05, P.goat.crouch], [a + 0.12, P.goat.leap], [b - 0.2, P.goat.leap], [b, P.goat.sit]]); rot = 0; sc = antic(t, a); }
    else { pos = s; rot = s[2] * 0.75 + wob("goat", 0.04, 3.3); pose = mixPose(seq(t, [[b, P.goat.sit], [b + 0.12, mixPose(P.goat.sit, P.goat.crouch, 0.25)], [b + 0.5, P.goat.sit]]), P.goat.rush, rs); sc = squash(t, b, 0.8); }
    // On his feet the goat hangs from his hooves; seated, from his hip.
    const e = t < a ? 0 : ss(a, b, t); out.goat = { pos, rot, pose: { ...pose, ear: (pose.ear ?? 0) + 0.1 * Math.sin(t * 5) + rs * 0.35 * Math.sin(t * 31), neck: (pose.neck ?? 0) + 0.04 * Math.sin(t * 2.7 + 2.6) * ss(b, b + 0.5, t) }, hide: {}, sc, seat: e }; }
  { const [a, b] = T.heron, g = find.goatHead(out.goat); let pos, pose, rot = 0, hide = { wingN: 1, wingF: 1 }, sc = [1, 1], scale = 1;
    const hs = heronStart.at?.(t) ?? [0, 0], far = heronStart.scale ?? 0.7;
    if (t < a) { pos = hs; scale = far; pose = seq(t, [[a - 0.5, P.heron.stand], [a - 0.14, P.heron.crouch]]); if (t > a - 0.14) hide = {}; }
    else if (t < b) { hide = {}; const u = (t - a) / (b - a), k = ss(0, 0.85, u), h0 = heronStart.at(a); pos = [lerp(hs[0], g[0], k) - 70 * Math.sin(Math.PI * k), lerp(lerp(h0[1] + (hs[1] - h0[1]), g[1], ss(0.1, 1, u)), 0, 0) - 222 * Math.sin(Math.PI * Math.min(1, u)) ** 0.9]; scale = lerp(far, 1, ss(0, 0.6, u)); const f = flap(t, P.heron.up, P.heron.down, 2.6, a); pose = seq(t, [[a, P.heron.crouch], [a + 0.16, f], [b - 0.5, f], [b - 0.25, P.heron.brake], [b - 0.05, P.heron.brake], [b, mixPose(P.heron.brake, P.heron.perch, 0.4)]]); rot = -0.12 * Math.sin(Math.PI * u); }
    else { pos = g; const fold = t > b + 0.34; hide = fold ? { wingN: 1, wingF: 1 } : {}; rot = (t > b ? pitch(t) * 0.5 : 0) + wob("heron", 0.07, 4.2) - 0.08 * rs; pose = mixPose(seq(t, [[b, mixPose(P.heron.brake, P.heron.perch, 0.4)], [b + 0.34, mixPose(P.heron.brake, P.heron.perch, 0.9)], [b + 0.7, P.heron.perch]]), P.heron.rush, rs); sc = squash(t, b, 0.5); }
    pose = { ...pose, n2: (pose.n2 ?? 0) + 0.05 * Math.sin(t * 2.7 + 5) }; out.heron = { pos, rot, pose, hide, sc, scale }; }
  return out;
}

// ---------- in the air, and in the lake ----------
/** Tracks for one thing after the bump: keys are [t, x, y, turn] from the point the camera follows; the last is where it lands in the lake. */
export function flight(from, keys, land) {
  const [ox, oy] = origin(jumpT), o = origin(land.t), o2 = origin(land.t - 0.02), vo = [(o[0] - o2[0]) / 0.02, (o[1] - o2[1]) / 0.02];
  const all = (i, start, end, slope) => track([[jumpT, start, i === 1 ? -260 : 0], ...keys.map((k) => [k[0], k[i + 1]]), [land.t, end, slope]]);
  const X = all(0, from[0] - ox, LAKE() + land.x - o[0], land.vx ?? -vo[0]), Y = all(1, from[1] - oy, yLake + land.y - o[1], (land.vy ?? 900) - vo[1]), A = all(2, from[2], land.a ?? 0, 0);
  return (t) => { const [px, py] = origin(t); return [px + X(t), py + Y(t), A(t)]; };
}
/** The middle of the group in the lake: it drifts on, slowly, after the ride. */
export const LAKE = (t = 17) => S(17.6) + 22 * (t - 17.6);
export const jumpAt = jumpT;
export const bob = (t, at, depth, w = 6.2, d = 2.1) => (t < at ? 0 : depth * Math.exp(-d * (t - at)) * Math.sin(w * (t - at)) + 3 * Math.sin((t - at) * 1.9) * ss(at, at + 1.5, t));
