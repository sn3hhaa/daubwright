// Counting Humans: who is where, and in what pose, on each of 240 drawings. Nothing here knows how to paint.
export const FPS = 15, N = 240, W = 1200, H = 1500, BASE = 1150, FENCE = 600;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t, ramp = (f, a, b) => ease(clamp((f - a) / (b - a))), hump = (f, a, b, c, d) => ramp(f, a, b) * (1 - ramp(f, c, d));
const mod = (v, n) => ((v % n) + n) % n;
// a pose: lean, head, two arms [shoulder, elbow], two legs [hip, knee]; angles from hanging straight down, forward positive
const P = (lean, head, la, ra, ll, rl) => ({ lean, head, la, ra, ll, rl });
export const POSE = {
  stand: P(0.02, 0, [0.1, 0.15], [-0.08, 0.15], [0.06, 0.05], [-0.06, 0.05]),
  crouch: P(0.45, -0.2, [-1.0, 0.4], [-0.8, 0.4], [1.0, 1.5], [0.2, 1.0]),
  hurdle: P(0.5, -0.35, [1.7, 0.3], [-1.9, 0.5], [1.55, 0.25], [-0.55, 1.75]),
  tuck: P(0.3, -0.2, [1.25, 0.5], [0.95, 0.6], [1.7, 1.9], [1.3, 1.9]),
  star: P(0.1, -0.1, [2.6, 0.2], [-2.5, -0.2], [0.8, 0.3], [-0.8, 0.3]),
  dive: P(1.45, -0.7, [3.0, 0.05], [2.7, 0.1], [-1.2, 0.25], [-1.5, 0.15]),
  land: P(0.75, -0.3, [0.9, 0.7], [-0.7, 0.4], [1.15, 1.75], [0.85, 1.6]),
  carry: P(0.08, 0, [1.75, 1.25], [-1.75, -1.25], [0.1, 0.1], [-0.1, 0.1]),
  yawn: P(-0.18, -0.45, [2.7, 0.7], [-2.6, -0.8], [0.12, 0.1], [-0.12, 0.1]),
  droop: P(0.3, 0.6, [0.35, 0.1], [0.2, 0.1], [0.25, 0.4], [0.1, 0.35]),
  lie: P(0.05, 0.25, [0.5, 1.1], [-0.4, 0.6], [0.5, 0.9], [0.1, 0.4]),
  lie2: P(-0.05, -0.2, [2.6, 0.7], [0.2, 0.2], [0.2, 0.2], [-0.35, 0.3]),
  kneel: P(0.3, 0.45, [0.9, 1.2], [0.7, 1.2], [1.35, 2.5], [1.1, 2.45]),
  curl: P(0.62, 0.12, [1.1, 1.25], [0.75, 1.2], [1.95, 2.25], [1.65, 2.3]),
  shock: P(-0.2, -0.3, [2.3, 0.6], [-2.2, -0.6], [0.15, 0.1], [-0.2, 0.1]),
  fist: P(0.25, 0.1, [2.1, 1.0], [-0.5, 1.6], [0.35, 0.3], [-0.25, 0.1]),
  look: P(0.05, -0.15, [0.1, 1.9], [-0.1, 0.2], [0.05, 0.05], [-0.05, 0.05]),
};
export const blendPose = (a, b, t) => P(mix(a.lean, b.lean, t), mix(a.head, b.head, t), a.la.map((v, i) => mix(v, b.la[i], t)), a.ra.map((v, i) => mix(v, b.ra[i], t)), a.ll.map((v, i) => mix(v, b.ll[i], t)), a.rl.map((v, i) => mix(v, b.rl[i], t)));
const stride = (p, k = 1, arms = 1) => { const s = Math.sin(p * 6.283), c = Math.cos(p * 6.283); return P(0.22 * k, -0.08, [-0.95 * s * arms * k, 1.3 * k], [0.95 * s * arms * k, 1.3 * k], [0.12 + 0.78 * s * k, 0.2 + 1.15 * Math.max(0, c) * k], [0.12 - 0.78 * s * k, 0.2 + 1.15 * Math.max(0, -c) * k]); };
export const SIZE = { torso: 88, neck: 30, thigh: 66, shin: 68, upper: 50, fore: 50 };
/** Joints of a figure whose lowest foot stands at (x, y - up). */
export function figure(pose, x, y, { up = 0, turn = 0, k = 1.12, flip = 1, wide = 1 } = {}) {
  const S = SIZE, d = (a, l) => [Math.sin(a) * l, Math.cos(a) * l], add = (p, q) => [p[0] + q[0], p[1] + q[1]];
  const leg = ([h, n]) => { const kn = d(h, S.thigh), an = add(kn, d(h - n, S.shin)); return [kn, an, add(an, d(h - n + 1.45, 24))]; };
  const neck = [Math.sin(pose.lean) * S.torso, -Math.cos(pose.lean) * S.torso], sh = [neck[0] * 0.92, neck[1] * 0.92], arm = ([a, e]) => { const el = add(sh, d(a + pose.lean * 0.3, S.upper)); return [sh, el, add(el, d(a + pose.lean * 0.3 + e, S.fore))]; };
  const t = pose.lean + pose.head, head = add(neck, [Math.sin(t) * 38, -Math.cos(t) * 38]), L = leg(pose.ll), R = leg(pose.rl), J = { hip: [0, 0], neck, sh, head, la: arm(pose.la), ra: arm(pose.ra), ll: [[0, 0], ...L], rl: [[0, 0], ...R] };
  const spin = ([u, v]) => { const q = Math.cos(turn), m = Math.sin(turn); return [u * q - v * m, u * m + v * q]; };
  const all = (fn) => Object.fromEntries(Object.entries(J).map(([n, p]) => [n, Array.isArray(p[0]) ? p.map(fn) : fn(p)]));
  const S1 = all(spin), low = Math.max(...S1.ll.map((p) => p[1]), ...S1.rl.map((p) => p[1]), S1.neck[1] + 10, S1.hip[1] + 24, S1.head[1] + 24);
  for (const n of Object.keys(J)) J[n] = S1[n];
  const out = all(([u, v]) => [x + u * k * flip, y - up + (v - low) * k]); return { ...out, turn, tilt: t, k, flip, lean: pose.lean, x, y };
}

// ---- the ones who jump: take-off drawing, seconds in the air, what they do there
const TAKE = 455, LAND = 800;
export const JUMPERS = [
  { id: "suit", t0: 0, air: 11, rise: 270, v: 47, over: "hurdle", weight: 15 },
  { id: "bride", t0: 31, air: 11, rise: 262, v: 46, over: "star", weight: 14 },
  { id: "keeper", t0: 52, air: 12, rise: 300, v: 50, over: "dive", weight: 18, belly: true },
  { id: "mover", t0: 75, air: 12, rise: 225, v: 36, over: "carry", weight: 42 },
];
function jumper(o, f) {
  const e = f - o.t0, y = BASE, run = o.id === "mover" ? (p) => ({ ...stride(p, 0.75), la: POSE.carry.la, ra: POSE.carry.ra }) : (p) => stride(p);
  if (e < 0) { const x = TAKE + e * o.v; if (x < -260) return null; const c = ramp(e, -4, -1); return figure(blendPose(run(e * 0.105 + 0.2), o.id === "mover" ? { ...POSE.crouch, la: POSE.carry.la, ra: POSE.carry.ra } : POSE.crouch, c), x, y, { up: c > 0.5 ? 0 : 10 * Math.abs(Math.sin(e * 0.66)) }); }
  if (e < o.air) { const u = e / o.air, over = POSE[o.over], a = o.id === "mover" ? { ...POSE.crouch, la: POSE.carry.la, ra: POSE.carry.ra } : POSE.crouch, b = o.belly ? POSE.dive : o.id === "mover" ? a : POSE.land; const p = u < 0.35 ? blendPose(a, over, ease(u / 0.35)) : u < 0.72 ? over : blendPose(over, b, ease((u - 0.72) / 0.28)); return figure(p, mix(TAKE, LAND, u), y, { up: o.rise * 4 * u * (1 - u) + (o.belly ? 40 * (1 - u) * 0 : 0) }); }
  const g = e - o.air, x = LAND + o.v * (g < 3 ? g * 0.55 : g - 1.35); if (x > W + 330) return null;
  if (o.belly) return figure(POSE.dive, LAND + 62 * g * Math.max(0.72, 1 - g * 0.02), y, { up: 16 * Math.abs(Math.sin(g * 0.9)) * Math.exp(-g / 5) });
  const c = 1 - ramp(g, 1, 5), base = o.id === "mover" ? { ...POSE.land, la: POSE.carry.la, ra: POSE.carry.ra } : POSE.land; return figure(blendPose(run(g * 0.105), base, c), x, y, { up: c < 0.4 ? 10 * Math.abs(Math.sin(g * 0.66)) : 0 });
}
// ---- the one who does not
export const GATE = { x: 590, y: 1262 };
function neat(f) {
  const y = GATE.y - 14, walk = (x0, x1, a, b) => { const u = clamp((f - a) / (b - a)); return [mix(x0, x1, u), stride((f - a) * 0.075, 0.55, 0.7)]; };
  if (f < 90) return null;
  if (f < 106) { const [x, p] = walk(-150, 470, 90, 106); return figure(p, x, y); }
  if (f < 124) { const at = ramp(f, 106, 109), us = ramp(f, 114, 116) * (1 - ramp(f, 121, 123)); return { ...figure(blendPose(POSE.stand, POSE.look, at * (1 - us)), 470, y), us: us > 0.5, gaze: f < 114 ? -1 : 0 }; }
  if (f < 129) return { ...figure({ ...POSE.stand, la: [1.35, 0.15] }, 470 + 4 * (f - 124), y), push: true };
  if (f < 138) { const [x, p] = walk(490, 740, 129, 138); return figure({ ...p, la: [1.2, 0.2] }, x, y); }
  if (f < 145) { const u = hump(f, 138, 140, 143, 145); return { ...figure(blendPose(POSE.stand, { ...POSE.stand, la: [-1.2, -0.1] }, u), 740, y), back: true }; }
  const x = 740 + 34 * (f - 145); return x > W + 200 ? null : figure(stride((f - 145) * 0.075, 0.6, 0.7), x, y);
}
export const gate = (f) => 1.25 * ramp(f, 124, 130) * (1 - ramp(f, 139, 144));   // how far it stands open

// ---- the twelve who stay. Each comes in from the left, yawns where we can see it, kneels, and curls up on one side.
// x, y: where the hips come to rest. side 1 sleeps with the head to the right. far: has the fence to jump.
const CAST = [
  ["chef", 1050, 1238, -1, 118, 335, 143], ["ballerina", 965, 1130, -1, 122, 215, 148], ["diver", 862, 1040, -1, 127, 95, 153],
  ["swimmer", 735, 1236, 1, 153, 0, 0], ["bride", 700, 1052, -1, 159, 0, 0], ["waiter", 690, 1242, -1, 164, 0, 0], ["nightcap", 640, 1130, 1, 168, 0, 0],
  ["postman", 270, 1130, 1, 156, 0, 0], ["painter", 410, 1050, 1, 148, 0, 0], 
  ["mover", 560, 1135, -1, 174, 0, 0], ["suit", 335, 1244, -1, 179, 0, 0], ["keeper", 190, 1072, 1, 183, 0, 0]];
export const LANE = 1165, FLICK = 211;
export const SLEEPERS = CAST.map(([kind, x, y, side, enter, queue, leave], i) => ({ id: "s" + i, i, kind, x, y, side, enter, queue, leave: queue ? leave : enter, far: x > 560, v: i < 3 ? 48 : 54, beat: (i * 0.37) % 1, lay: [-0.12, 0.14, -0.2, 0.05, 0.16, -0.1, -0.16, 0.12, -0.22, -0.05, -0.14, 0.15][i], yawnFor: i < 3 ? 10 : i < 8 ? 8 : 7 }));
export const plan = (o) => { const x0 = o.queue || -150, stop = o.far ? 455 : Math.max(x0 + 1, o.x - 60), t1 = (stop - x0) / o.v, air = o.far ? 10 : 0, lx = o.far ? 735 : stop, t2 = t1 + air, t3 = t2 + o.yawnFor, t4 = t3 + 8; return { x0, stop, t1, air, lx, t2, t3, t4 }; };
function sleeper(o, f) {
  if (f < o.enter) return null; const { x0, stop, t1, air, lx, t2, t3, t4 } = plan(o), flip = (g) => (g >= t2 + 3 ? o.side : 1);
  if (o.queue && f < o.leave) { const t = f - o.enter, n = (o.queue + 150) / 44, mad = hump(f, 127 + o.i * 2, 130 + o.i * 2, 139 + o.i * 2, 143 + o.i * 2); if (t < n) return figure(stride(t * 0.1), -150 + 44 * t, LANE, { up: 8 * Math.abs(Math.sin(t * 0.6)) }); const shake = Math.sin(f * 1.9 + o.i); return { ...figure(blendPose(POSE.stand, { ...(o.i % 2 ? POSE.fist : POSE.shock), la: [2.3 + 0.35 * shake, 0.6] }, mad), o.queue, LANE, { up: mad * 12 * Math.max(0, Math.sin(f * 1.3 + o.i * 2)) }), cross: mad > 0.3 }; }
  const g = f - o.leave;
  if (g < t1) { const c = o.far ? ramp(g, t1 - 3, t1) : 0; return figure(blendPose(stride(g * 0.11 + o.beat), POSE.crouch, c), x0 + o.v * g, LANE, { up: c > 0.5 ? 0 : 8 * Math.abs(Math.sin(g * 0.7)) }); }
  if (g < t2) { const u = (g - t1) / air, w = POSE[["tuck", "hurdle"][o.i % 2]]; return figure(u < 0.35 ? blendPose(POSE.crouch, w, ease(u / 0.35)) : u < 0.75 ? w : blendPose(w, POSE.land, ease((u - 0.75) / 0.25)), mix(stop, lx, u), LANE, { up: 185 * 4 * u * (1 - u) }); }
  if (g < t3) { const u = (g - t2) / (t3 - t2), y = hump(g, t2 + 1.5, t2 + 4, t3 - 2, t3 + 1), from = o.far ? POSE.land : stride(t1 * 0.11 + o.beat); return { ...figure(blendPose(blendPose(from, stride((g - t2) * 0.06, 0.3), ramp(g, t2, t2 + 3)), POSE.yawn, y), mix(lx, o.x, ease(u)), mix(LANE, o.y, ease(u)), { flip: flip(g) }), yawn: y > 0.45, sleepy: true }; }
  const a = ramp(g, t3, t3 + 4), b = ramp(g, t3 + 3, t4), end = plan(o).t4 + o.leave;
  let q = figure(blendPose(blendPose(POSE.droop, POSE.kneel, a), POSE.curl, b), o.x, o.y, { turn: (1.02 + o.lay) * b, flip: flip(g) }); q = { ...q, sleepy: true, asleep: b > 0.3, settled: f >= end };
  if (f >= FLICK) { const s = f - (FLICK + 2 + (o.x / W) * 5); if (s > 0) { const dx = 14 * s * s + 52 * s; if (o.x + dx > W + 300) return null; q = { ...figure(POSE.curl, o.x + dx, o.y, { turn: 1.02 + o.lay + 0.22 * s * o.side, up: 200 * Math.sin(Math.PI * clamp(s / 9)), flip: o.side }), asleep: true, settled: true, flying: true }; } }
  return q;
}
export const HITS = [...JUMPERS.map((o) => [o.t0 + o.air, o.weight]), ...SLEEPERS.map((o) => [Math.round(o.leave + plan(o).t2), o.i < 3 ? 13 : o.far ? 8 : 0])].filter((h) => h[1]);
/** How far the mattress is pushed down, and how far she leaves it. */
export const bed = (f) => HITS.reduce((a, [h, w]) => { const t = mod(f - h, N); return t < 26 ? a + w * Math.exp(-t / 5) * Math.cos(t * 1.0) : a; }, 0);
export const hop = (f) => HITS.reduce((a, [h, w]) => { const t = mod(f - h, N) - 1, n = 5 + w / 9; return t > 0 && t < n ? Math.max(a, w * 1.7 * Math.sin(Math.PI * t / n)) : a; }, 0);

export function people(f) { const out = []; for (const o of JUMPERS) for (const g of [f, f - N]) { const q = jumper(o, g); if (q) out.push({ ...q, id: o.id, kind: o.id, y: BASE, f: g - o.t0 }); } const n = neat(f); if (n) out.push({ ...n, id: "neat", kind: "neat", y: GATE.y }); for (const o of SLEEPERS) { const q = sleeper(o, f); if (q) out.push({ ...q, id: o.id, kind: o.kind, y: o.y }); } return out.sort((a, b) => a.y - b.y); }
export const trail = (f) => [0, 1.5, 3, 4.5, 6, 7.5].map((d, i) => { const q = jumper(JUMPERS[1], f - d); return q ? [q.hip[0] - 14 * i, mix(q.hip[1], Math.max(q.ll.at(-1)[1], q.rl.at(-1)[1]), i ? 0.75 : 0.1)] : null; }).filter(Boolean);
export const ball = (f) => { const e = f - 52, q = jumper(JUMPERS[2], f); if (!q) return null; const hand = q.la[2], u = clamp((e + 3) / 8); return e < -3 ? null : e < 5 ? [mix(330, hand[0] + 16, u) , mix(360, hand[1], u) - 0] : [hand[0] + 18, hand[1]]; };
export const fence = (f) => HITS.reduce((a, [h, w]) => { const t = f - h; return t >= 0 && t < 14 ? a + w * 0.0022 * Math.exp(-t / 4) * Math.sin(t * 2.2) : a; }, 0);

// ---- her
// One big number on the wall: written over a..b, rubbed out over c..d.
export const NUMBERS = [[1, 10, 18, 37, 41], [2, 42, 49, 59, 63], [3, 64, 71, 84, 88], [4, 90, 97, 103, 106], [5, 107, 114, 131, 141], [5, 160, 167, 196, 203]], AT = [856, 288];
export const lampOn = (f) => !(f >= 206 && f < 226);
// mood: how long each lasts. bored, keen, alarm, hurt, tired, awake
const MOODS = [[0, "bored"], [26, "keen"], [67, "alarm"], [92, "keen"], [108, "bored"], [120, "keen"], [126, "hurt"], [147, "bored"], [154, "keen"], [166, "tired"], [190, "awake"], [226, "awake"], [234, "bored"]];
export function sheep(f) {
  const act = people(f).filter((p) => !p.sleepy), hero = act.find((p) => ["suit", "bride", "keeper", "mover"].includes(p.id)), nt = act.find((p) => p.kind === "neat"), late = people(f).filter((p) => !p.asleep).at(-1), who = f < 100 || f > 220 ? hero : f < 143 ? nt : f < 200 ? late : null;
  const duck = hump(f, 75, 80, 87, 94), y = -hop(f) + 150 * duck, gx = who ? clamp((who.head[0] - 600) / 420, -1, 1) : f < 200 ? 0 : f < 205 ? 0 : f < 212 ? -0.8 : f < 222 ? 0.4 : f < 228 ? -0.6 : -0.8;
  const sL = [512, 668 + y], sR = [690, 668 + y], restL = [462, 778], restR = [742, 778]; let hL = restL, hR = restR, crayon = 0; const go = (p, q, t) => [mix(p[0], q[0], t), mix(p[1], q[1], t)], to = (q, t) => { if (t > 0) hR = go(hR, q, t); };
  for (const [n, a, b, c, d] of NUMBERS) { const u = clamp((f - a) / (b - a)), k = hump(f, a - 5, a, b, b + 5), e = hump(f, c - 4, c, d, a === 107 || a === 160 ? d + 6 : d + 1); to([AT[0] + 45 * Math.sin(u * 7), AT[1] - 85 + 170 * u + 34], k); to([AT[0] + 72 * Math.sin((f - c) * 1.7), AT[1] + 30 + 62 * Math.cos((f - c) * 1.05)], e); }
  const l = Math.max(hump(f, 202, 205, 206, 210), hump(f, 221, 225, 226, 231)); if (l > 0) hL = go(restL, [212, 668], l);
  const q = hump(f, 209, 212, 217, 221); if (q > 0) { const s = 150 * Math.sin((f - 209) * 0.75); if (l < 0.3) hL = go(hL, [440, 800 - s], q); hR = go(hR, [770, 800 - s], q); }
  const mood = MOODS.findLast(([a]) => f >= a)[1];
  return { x: 600, y, look: gx, lookY: duck > 0.4 ? -0.9 : mood === "awake" ? 0 : 0.45, tilt: 0.09 * gx + 0.02 * Math.sin(f / N * 6.283 * 4) + (mood === "hurt" ? 0.06 : 0), arms: [[sL, hL], [sR, hR]], blink: [24, 25, 58, 59, 106, 107, 152, 153, 199, 200, 232, 233].includes(f), mood };
}
/** The fence goes down gently under the first to lean on it, and is stood up again by the quilt. */
export const fallen = (f) => ramp(f, 187, 197) * (1 - ramp(f, 214, 219));
/** The spare quilt at the foot of the bed: 0 folded, 1 pulled up over them all. */
export const cover = (f) => ramp(f, 188, 203) * (1 - ramp(f, 212, 217));
export const quilt = (f) => (f >= FLICK && f < FLICK + 13 ? { at: -100 + (f - FLICK) * 125, high: 150 * Math.sin(Math.PI * clamp((f - FLICK) / 12)) } : null);
