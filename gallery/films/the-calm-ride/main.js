import { createStage, ellipse, limb, makeRng } from "./engine/index.js";
import { hand } from "./engine/hand.js";
import * as C from "./cast.js"; import * as L from "./land.js"; import * as Q from "./ride.js";
const { T, D, FPS, SECONDS, clamp, lerp, ss, POSE, S, base, road, yLake, R, WB, LAKE, bob, jumpAt } = Q;
const W = 1080, H = 1080, k = 1.6;
const stage = await createStage({ width: W, height: H, seed: "calm-ride", paper: "#f5e6c8" }), h = hand(stage), P = C.painter(h, false);
const pl = (n, d) => stage.plane(n, { depth: d, parallax: 0 });
const back = pl("back", 0), props = pl("props", 1), cast = pl("cast", 2), front = pl("front", 3);

const capy = C.capybara(stage, h, P, k), rigs = { goat: C.goat(stage, h, P, k), cat: C.cat(stage, h, P, k), duck: C.duck(stage, h, P, k), frog: C.frog(stage, h, P, k), heron: C.heron(stage, h, P, k) };
const bike = L.bicycle(stage, h, P, k), umbrella = L.umbrellas(stage, h, P, k), bits = L.waterBits(stage, h), airy = L.airBits(stage, h);
const eyes = [1, 0.55, 0.3, 0].map((o) => { const l = stage.layer({ w: 64, h: 64, seed: "eye" }); C.capyEye(l.view({ x: -194 * k, y: 452 * k, scale: k }), o); return l; });
const SKY = L.sky(stage, h), HILLS = L.hills(stage, h), FIELDS = L.fields(stage, h), ROADS = L.roads(stage, h), CL = L.clumps(stage, h), PROPS = L.props(stage, h), LK = L.lake(stage, h);

// ---------- placing ----------
let cam = Q.camera(0);
const px = (x, y, p = 1) => { const z = 1 + (cam.z - 1) * p; return [540 + (x - cam.x * p) * z, cam.foot + (y - cam.y * p) * z, z]; };
const still = (plane, s) => ({ s, sprite: plane.sprite(s.l, { visible: false }) });
const showSheet = (o, p = 1) => { const [x, y, z] = px(o.s.x, o.s.y, p), k2 = z / o.s.res, w = o.s.w * z, hh = o.s.h * z; Object.assign(o.sprite, { x, y, scaleX: k2, scaleY: k2, visible: x < W && y < H && x + w > 0 && y + hh > 0 }); };
/** Put a small painted sheet with its own (0,0) at a world point. */
const putSheet = (o, x, y, { p = 1, rot = 0, sx = 1, sy = 1, opacity = 1, layer } = {}) => { const [a, b, z] = px(x, y, p), s = layer ?? o.s; o.sprite.layer = s.l; o.sprite.anchor = [-s.x * s.res, -s.y * s.res]; Object.assign(o.sprite, { x: a, y: b, rotation: rot, scaleX: (sx * z) / s.res, scaleY: (sy * z) / s.res, opacity, visible: opacity > 0.01 && a > -500 && a < W + 500 && b > -600 && b < H + 500 }); };
const skyO = still(back, SKY), hillO = still(back, HILLS), lakeB = still(back, LK.back), fieldO = FIELDS.map((s) => still(back, s)), roadO = ROADS.map((s) => still(props, s)), propO = Object.fromEntries(Object.keys(PROPS).map((n) => [n, still(props, PROPS[n])]));
const behindRing = Array.from({ length: 8 }, () => still(props, bits.ringA));

const rng = makeRng("puffs"), puffs = [];
const add = (layer) => cast.sprite(layer, { visible: false });
const dust = Array.from({ length: 14 }, (_, i) => still(cast, airy.puff[i % 2]));
const goatBack = add(capy.draw("far", {})), catBack = add(capy.draw("far", {})), heronBack = add(capy.draw("far", {}));                                  // the heron before he lands, behind everybody
const wheelR = still(cast, bike.wheel), wheelF = still(cast, bike.wheel), crankF = still(cast, bike.crankF), pedF = still(cast, bike.pedal), capyFar = add(capy.draw("far", {})), frameS = add(bike.frame.draw("all", {})), crankN = still(cast, bike.crankN), pedN = still(cast, bike.pedal), umbLow = still(cast, umbrella[0]);
const crownB = Array.from({ length: 7 }, () => still(cast, bits.crowns[0]));
const heronS = add(rigs.heron.draw("all", {})), goatS = add(rigs.goat.draw("all", {})), capyNear = add(capy.draw("near", {})), eyeS = add(eyes[1]), catS = add(rigs.cat.draw("all", {})), duckS = add(rigs.duck.draw("all", {})), frogS = add(rigs.frog.draw("all", {})), umbS = still(cast, umbrella[0]), bellS = still(cast, bike.bell), dingS = still(cast, bits.ding), squeak = Array.from({ length: 5 }, () => still(cast, bits.ding));
const lakeF = still(front, LK.front), wetS = still(front, bits.wet), ringsF = Array.from({ length: 12 }, () => still(front, bits.ringA)), crownF = Array.from({ length: 7 }, () => still(front, bits.crowns[0])), drops = Array.from({ length: 70 }, (_, i) => still(front, bits.drop[i % 3])), feathers = Array.from({ length: 5 }, () => still(front, airy.feather)), winds = Array.from({ length: 9 }, (_, i) => still(front, airy.wind[i % 3]));
const cr = makeRng("clumps"), near = [], PN = 1.35;
for (let x = -500; x < PN * (Q.xLip + 260); x += cr.range(120, 300)) { const at = x / PN, kind = at < S(5.4) ? "poppy" : at < S(8.8) ? "green" : "gold", s = cr.pick(CL[kind]); near.push({ ...still(front, s), x, dy: at < S(1.9) + 300 ? cr.range(225, 262) : cr.range(150, 225), k: cr.range(0.85, 1.35), ph: cr.range(0, 6), flip: cr() < 0.5 ? -1 : 1 }); }

{ const early = near.filter((c) => c.x / PN < S(1.9) + 300), later = near[early.length].x; early.forEach((c) => (c.sprite.visible = false)); near.splice(0, early.length);
  for (const [x, i, dy, k] of [[-300, 3, 118, 1.1], [-95, 0, 122, 1.0], [130, 2, 114, 1.0], [365, 1, 134, 0.95], [520, 4, 128, 1.05], [790, 2, 122, 0.9], [985, 0, 116, 1.08]]) if (x < later - 120) near.push({ ...still(front, CL.firsts[i]), x, dy, k, ph: x / 90, flip: 1 }); }

const apply = (m, [x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
const ANCH = { duck: [2, 0], frog: [4, 0], cat: [0, 0], goat: [0, 0], heron: [2, 0] };
const goatAnchor = (seat) => [lerp(0, -46, seat), lerp(0, -92, seat)];
/** A point of an animal's painted pose, in the world. */
function pointOn(name, st, joint, p) { const solved = rigs[name].solve(st.pose), q = joint ? apply(solved.transforms[joint], p) : p, a = name === "goat" ? goatAnchor(st.seat ?? 0) : ANCH[name], s = Q.SCALE[name] * (st.scale ?? 1), sx = s * st.sc[0], sy = s * st.sc[1], c = Math.cos(st.rot), n = Math.sin(st.rot), dx = (q[0] - a[0]) * sx, dy = (q[1] - a[1]) * sy; return [st.pos[0] + dx * c - dy * n, st.pos[1] + dx * n + dy * c, st.rot]; }
const find = { duckHead: (d) => { const p = pointOn("duck", d, "head", [43, -126]); return [p[0], p[1], d.rot]; }, goatHead: (g) => { const p = pointOn("goat", g, "head", [92, -234]); return [p[0], p[1] + 9, g.rot]; }, beak: (b) => pointOn("heron", b, "head", [96, -206]) };
// The heron waits in the river, which lies on the field's layer.
Q.heronStart.scale = 0.62;
Q.heronStart.at = (t) => { const c = Q.camera(t), z = 1 + (c.z - 1) * L.PF, sx = 540 + (L.heronX - c.x * L.PF) * z, sy = c.foot + (L.riverY(L.heronX) + 34 - c.y * L.PF) * z; return [c.x + (sx - 540) / c.z, c.y + (sy - c.foot) / c.z]; };

function putRig(sprite, name, st) { const r = rigs[name], a = name === "goat" ? goatAnchor(st.seat ?? 0) : ANCH[name], s = (Q.SCALE[name] * (st.scale ?? 1)) / r.k, [x, y, z] = px(st.pos[0], st.pos[1]); sprite.layer = r.draw("all", st.pose, st.hide); sprite.anchor = r.anchor(...a); Object.assign(sprite, { x, y, rotation: st.rot, scaleX: s * z * st.sc[0], scaleY: s * z * st.sc[1], visible: x > -400 && x < W + 400 && y > -400 && y < H + 400 }); }
function putAt(sprite, r, layer, anchor, pos, rot, scale) { const [x, y, z] = px(pos[0], pos[1]); sprite.layer = layer; sprite.anchor = r.anchor(...anchor); Object.assign(sprite, { x, y, rotation: rot, scaleX: (scale * z) / r.k, scaleY: (scale * z) / r.k, visible: true }); }

// ---------- capybara ----------
const reach = (await import("./engine/index.js")).reach;
function capyPose(t) {
  const rs = Q.rush(t), sg = Q.sag(t), a = S(t) / R, pose = { root: { rotate: 0.012 * Math.sin(a * 2) - 0.03 * rs, y: sg }, neck: 0.02 * Math.sin(a * 2 + 1) + 0.02 * rs, head: { rotate: 0.015 * Math.sin(a * 2 + 2) }, ear: 0.06 * Math.sin(t * 2.1) - rs * (0.75 + 0.16 * Math.sin(t * 33)) };
  // A flick of the ear when somebody lands.
  for (const n of ["duck", "frog", "cat", "goat", "heron"]) { const u = t - T[n][1]; if (u > 0 && u < 0.6) pose.ear += -0.45 * Math.exp(-6 * u) * Math.cos(26 * u); }
  const ped = (o) => [C.PED[0] + C.CRANK * Math.cos(a + o), C.PED[1] + C.CRANK * Math.sin(a + o)];
  const out = [["thighN", "shinN", 0, "footN", 0], ["thighF", "shinF", Math.PI, "footF", 8]].reduce((p, [u, l, o, f]) => { const q = ped(o), ank = [q[0] - 12 - 3 * Math.sin(a + o), q[1] - 13]; const r = reach(capy.rig, p, [u, l], ank, u === "thighN" || u === "thighF" ? -1 : -1); const turn = (r[u].rotate ?? r[u] ?? 0) + (r[l].rotate ?? r[l] ?? 0) + (r.root.rotate ?? 0); return { ...r, [f]: -turn + 0.22 * Math.sin(a + o) }; }, pose);
  const g = [209, -206 + sg]; return reach(capy.rig, reach(capy.rig, out, ["armN", "handN"], g, 1), ["armF", "handF"], [g[0] + 8, g[1]], 1);
}
const capyFloat = (t) => D({ root: 4 * Math.sin(t * 1.3), neck: 4, head: -6, ear: 8 * Math.sin(t * 2), thighN: -30 + 10 * Math.sin(t * 1.7), shinN: 30, footN: 10, thighF: 22 + 10 * Math.sin(t * 1.5 + 1), shinF: 24, footF: 10, armN: -34 + 8 * Math.sin(t * 1.6 + 2), handN: -10, armF: -70 + 8 * Math.sin(t * 1.4), handF: -10 });

// ---------- after the bump ----------
const at0 = Q.riders(jumpAt, find), F = {}, bikeRot = Q.pitch(jumpAt), o0 = Q.origin(jumpAt);
const J = (n, keys, land) => (F[n] = Q.flight([...(at0[n]?.pos ?? land.from), at0[n]?.rot ?? land.rot ?? 0], keys, land));
F.capy = Q.flight([...o0, bikeRot], [[13.3, -110, -110, 0.02], [14.1, -150, -170, -0.12], [15.0, -160, -140, 0.05], [15.8, -170, -40, 0.1]], { t: T.capy, x: -200, y: 326, a: 0.06, vy: 1000 });
F.bike = Q.flight([...o0, bikeRot], [[13.3, -20, 60, 0.25], [14.1, 130, -50, 1.1], [15.0, 170, 30, 2.5], [15.8, -120, 40, 3.8]], { t: T.bike, x: -375, y: 60, a: 4.85, vy: 950 });
J("goat", [[13.3, -300, -330, -0.25], [14.1, -430, -390, -0.5], [15.0, -450, -330, -0.1], [15.9, -360, -330, 0.15]], { t: T.goat2, x: -196, y: 22, a: 0.02, vy: 800 });
J("cat", [[13.3, 30, -640, -0.3], [14.1, 60, -780, -0.9], [15.0, 40, -740, -0.3], [16.1, -60, -520, 0]], { t: T.cat2, x: -112, y: 2, a: 0.02, vy: 800 });
J("duck", [[13.3, 330, -330, -0.2], [14.1, 440, -470, 0.25], [15.0, 440, -430, -0.15], [16.4, 240, -400, 0]], { t: T.duck2, x: 92, y: -92, a: 0, vy: 420 });
J("frog", [[13.3, 360, -560, -0.4], [14.1, 380, -760, -1.4], [15.0, 300, -790, -3.2], [16.4, 220, -600, -5.2]], { t: T.frog2, x: 132, y: -196, a: -2 * Math.PI, vy: 700 });
J("heron", [[13.3, -250, -640, -0.2], [14.1, -330, -700, 0.12], [15.0, -310, -680, 0], [16.6, -230, -520, 0.05]], { t: T.heron2, x: -120, y: -165, a: 0, vy: 130 });
const bell0 = Q.onBike(jumpAt, 232, -216); F.bell = Q.flight([bell0[0], bell0[1], bikeRot], [[13.3, 420, -200, 1], [14.1, 560, -300, 3.4], [15.0, 520, -620, 6], [16.4, 160, -820, 9], [18.4, 0, -900, 11.6]], { t: T.bell, x: -18, y: -112, a: 4 * Math.PI, vy: 900 });
const umb0 = Q.onBike(jumpAt, 66, -132); F.umb = Q.flight([umb0[0], umb0[1], bikeRot + -1.55], [[13.3, -170, -330, -1.6], [13.9, -200, -620, -4.0], [14.45, -240, -840, -6.1]], { t: 15.2, x: 0, y: -900, a: -6.28, vy: 0 });

const LANDS = [[T.capy - 0.15, 0, 1.5], [T.bike, -330, 0.8], [T.goat2, -200, 0.95], [T.cat2, -112, 0.6], [T.duck2, 90, 0.28], [T.frog2, 128, 0.22], [T.bell, 0, 0]];
const capyBob = (t) => { const u = t - T.capy; if (u < 0) return 0; const plunge = 150 * Math.sin(Math.PI * clamp(u / 0.62)) ** 0.8 * (u < 0.62 ? 1 : 0) - 26 * Math.max(0, Math.sin((u - 0.62) * 6.5)) * Math.exp(-2.6 * Math.max(0, u - 0.62)); const hit = [[T.goat2, 15], [T.cat2, 10], [T.duck2, 8], [T.frog2, 5], [T.heron2, 7], [T.bell, 7]].reduce((s, [a, d]) => s + (t > a ? d * Math.exp(-3.2 * (t - a)) * Math.sin(9 * (t - a)) : 0), 0); return plunge + hit + 3 * Math.sin(u * 1.9) * ss(0.8, 1.6, u); };
const sq = (t, at, a = 0.2) => { const v = t > at ? a * Math.exp(-7 * (t - at)) * Math.cos(16 * (t - at)) : 0; return [1 + 0.8 * v, 1 - v]; };

function update({ frame: asked }) { const frame = asked; if (window.__want !== undefined && window.__want !== asked) return;
  const t = frame / FPS; cam = Q.camera(t);
  const onRoad = t <= jumpAt, inLake = t > 14.6;
  // place
  { const [x, y] = [540 + (SKY.x - cam.x * 0.095), cam.foot + (SKY.y - cam.y * 0.3)], z = 1 / SKY.res; Object.assign(skyO.sprite, { x, y, scaleX: z, scaleY: z, visible: true }); }
  showSheet(hillO, 0.28); fieldO.forEach((o) => { showSheet(o, L.PF); if (inLake) o.sprite.visible = false; }); roadO.forEach((o) => { showSheet(o); if (inLake) o.sprite.visible = false; });
  showSheet(lakeB); showSheet(lakeF); if (!inLake) lakeB.sprite.visible = lakeF.sprite.visible = false;
  for (const n of Object.keys(propO)) putSheet(propO[n], Q.PERCH[n], road(Q.PERCH[n]) - 14);
  for (const c of near) { const wx = c.x, wy = PN * base(c.x / PN) + c.dy, rs = Q.rush(t); putSheet(c, wx, wy, { p: PN, rot: 0.05 * Math.sin(t * 2 + c.ph) - 0.22 * rs - 0.05 * rs * Math.sin(t * 24 + c.ph), sx: c.k * c.flip, sy: c.k }); if (t > 14) c.sprite.visible = false; }

  let st = Q.riders(Math.min(t, jumpAt), find), a = S(t) / R, bikePos, bikeA, sg = Q.sag(Math.min(t, jumpAt));
  let cp, cPos, cRot, eye = 1, umb, bellP;
  if (onRoad) {
    bikePos = Q.origin(t); bikeA = Q.pitch(t); cp = capyPose(t); cPos = bikePos; cRot = bikeA;
    bellP = Q.onBike(t, 236, -217); umb = [...Q.onBike(t, 66, -132).slice(0, 2), bikeA - 1.55, 0];
  } else {
    const u = clamp((t - jumpAt) / 0.35), e = u * u * (3 - 2 * u), g = LAKE(t), W0 = capyBob(t);
    const airS = (n, at, rest) => (t < at ? F[n](t) : rest);
    { const f = t < T.capy ? F.capy(t) : [g - 200, yLake + 326 + W0, 0.06 * Math.exp(-3 * (t - T.capy)) + 0.012 * Math.sin(t * 1.7)]; cPos = f; cRot = f[2]; cp = mixPose2(capyPose(jumpAt), capyFloat(t), e); const settle = ss(T.capy - 0.1, T.capy + 0.4, t); cp = mixPose2(cp, D({ root: 16, neck: -8, head: -8, ear: 0, thighN: -10, shinN: 40, thighF: 20, shinF: 40, armN: -30, armF: -50 }), settle); for (const at of [T.goat2, T.cat2, T.duck2, T.frog2, T.heron2, T.bell]) { const v = t - at; if (v > 0 && v < 0.7) cp = { ...cp, ear: (cp.ear ?? 0) - 0.5 * Math.exp(-6 * v) * Math.cos(26 * v) }; } }
    { const v = t - T.bike; const f = v < 0 ? F.bike(t) : [g - 375 - 12 * ss(0, 2, v), yLake + 60 + 200 * Math.exp(-3.2 * v) * Math.sin(5 * v) + 128 * ss(0, 1.0, v) + 2.5 * Math.sin(t * 1.8), 4.85 + 0.1 * Math.exp(-2 * v) * Math.sin(7 * v)]; bikePos = f; bikeA = f[2]; }
    sg = lerp(sg, 0, e);
    // everyone else: in the air they paddle at nothing, then each takes his old place
    const float = { goat: "goat", cat: "cat", duck: "duck", frog: "frog", heron: "heron" };
    const place = { goat: [T.goat2, () => [g - 196, yLake + 22 + W0 * 0.8, 0.02 * Math.sin(t * 1.7 + 1)], mixPose2(POSE.goat.sit, POSE.goat.swim, 0.35)], cat: [T.cat2, () => [g - 112, yLake + 2 + W0 * 0.9, 0.02 * Math.sin(t * 1.7 + 2)], POSE.cat.sit], duck: [T.duck2, () => [g + 92, yLake - 92 + W0, 0.03 * Math.sin(t * 1.9)], POSE.duck.sit] };
    for (const n of ["goat", "cat", "duck"]) { const [at, seat, rest] = place[n], r = t < at ? F[n](t) : seat(), fl = { ...POSE[n].floaty }; const w = t < at ? 1 - ss(at - 0.4, at, t) : 0; for (const j of Object.keys(fl)) if (typeof fl[j] === "number") fl[j] += 0.16 * Math.sin(t * 2.3 + j.length * 1.7 + j.charCodeAt(0)); st[n] = { ...st[n], pos: r, rot: r[2], pose: mixPose2(st[n].pose, mixPose2(rest, fl, w), e), sc: sq(t, at), seat: n === "goat" ? 1 : 0, hide: n === "duck" ? (t > at + 0.35 ? { wingN: 1, wingF: 1 } : { folded: 1 }) : {} }; }
    if (t < T.duck2 + 0.35) { const f = 0.5 + 0.5 * Math.sin(t * (t > 16.3 ? 30 : 9)); st.duck.pose = mixPose2(st.duck.pose, { ...st.duck.pose, wingN: 0.5 - 2.3 * f, wingF: 0.8 - 2.2 * f }, e * (1 - ss(T.duck2 + 0.05, T.duck2 + 0.35, t))); }
    { const at = T.frog2, d = find.duckHead(st.duck), r = t < at ? F.frog(t) : d, fly = ss(at - 0.25, at, t); if (t > 17.3 && t < at) { const v = ss(17.3, at, t); r[0] = lerp(r[0], d[0], v); r[1] = lerp(r[1], d[1], v * v); } st.frog = { ...st.frog, pos: r, rot: t < at ? r[2] : d[2], pose: mixPose2(st.frog.pose, mixPose2(POSE.frog.floaty, POSE.frog.sit, fly), e), sc: sq(t, at, 0.26), hide: {} }; }
    { const at = T.heron2, gh = find.goatHead(st.goat), r = t < at ? F.heron(t) : gh; if (t > 17.2 && t < at) { const v = ss(17.2, at, t); r[0] = lerp(r[0], gh[0], v); r[1] = lerp(r[1], gh[1], v); } const w = 0.12 * Math.sin(t * 2.2), hangP = { ...POSE.heron.hang, wingN: POSE.heron.hang.wingN + w * 2, wingF: POSE.heron.hang.wingF + w * 2, legN: POSE.heron.hang.legN + w, legF: POSE.heron.hang.legF - w }; st.heron = { ...st.heron, scale: 1, pos: r, rot: t < at ? r[2] : 0.02 * Math.sin(t * 1.7), pose: mixPose2(st.heron.pose, mixPose2(hangP, POSE.heron.bask, ss(at - 0.35, at + 0.35, t)), e), hide: t > at + 0.38 ? { wingN: 1, wingF: 1 } : {}, sc: sq(t, at, 0.08) }; }
    { const b = find.beak(st.heron), grab = ss(14.2, 14.5, t), f = t < 14.5 ? F.umb(t) : [0, 0, 0]; umb = [lerp(f[0], b[0], grab), lerp(f[1], b[1], grab), lerp(t < 14.5 ? f[2] : -6.283, -6.283, grab) + (t > 14.4 ? 0.07 * Math.sin(t * 2.1) : 0) + 0.1 * ss(15, 18, t), t < T.umbrella ? 0 : t < T.umbrella + 0.067 ? 1 : t < T.umbrella + 0.134 ? 2 : t < T.umbrella + 0.267 ? 3 : 4]; }
    bellP = t < T.bell ? F.bell(t) : null;
    const v = t - T.blink; eye = v < 0 || v > 0.3 ? 1 : v < 0.067 ? 2 : v < 0.2 ? 3 : 2;
  }
  // bicycle
  const bp = (x, y) => { const c = Math.cos(bikeA), s = Math.sin(bikeA); return [bikePos[0] + x * c - y * s, bikePos[1] + x * s + y * c]; }, lakeSlow = t < T.bike ? 1 : 0, roll = onRoad ? a : S(jumpAt) / R + 9 * (Math.min(t, 19.6) - jumpAt) * 0.8 - (t > 17 ? 2.2 * (Math.min(t, 19.6) - 17) ** 2 * 0.5 : 0);
  putSheet(wheelR, ...bp(0, -R), { rot: roll + bikeA }); putSheet(wheelF, ...bp(WB, -R), { rot: roll + 1 + bikeA });
  const pa = onRoad ? a : S(jumpAt) / R + 2 * (t - jumpAt), pd = (o) => bp(C.PED[0] + C.CRANK * Math.cos(pa + o), C.PED[1] + C.CRANK * Math.sin(pa + o));
  putSheet(crankN, ...bp(...C.PED), { rot: pa + bikeA }); putSheet(crankF, ...bp(...C.PED), { rot: pa + Math.PI + bikeA }); putSheet(pedN, ...pd(0), { rot: bikeA }); putSheet(pedF, ...pd(Math.PI), { rot: bikeA });
  putAt(frameS, bike.frame, bike.frame.draw("all", { top: { y: Math.round(sg * 2) / 2 } }), [0, 0], bikePos, bikeA, 1);
  // cast
  putAt(capyFar, capy, capy.draw("far", cp), [0, 0], cPos, cRot, 1); putAt(capyNear, capy, capy.draw("near", cp), [0, 0], cPos, cRot, 1);
  { const m = capy.solve(cp).transforms.head, e = apply(m, [194, -452]), c = Math.cos(cRot), s = Math.sin(cRot), [x, y, z] = px(cPos[0] + e[0] * c - e[1] * s, cPos[1] + e[0] * s + e[1] * c); Object.assign(eyeS, { layer: eyes[eye], anchor: [0, 0], x, y, rotation: cRot + Math.atan2(m[1], m[0]), scaleX: z / k, scaleY: z / k, visible: true });
    if (!bellP) { const v = t - T.bell, q = apply(m, [184, -468]), hopY = -16 * Math.abs(Math.sin(v * 13)) * Math.exp(-5 * v); bellP = [cPos[0] + q[0] * c - q[1] * s, cPos[1] + q[0] * s + q[1] * c + hopY, 0.3 * Math.exp(-3 * v) * Math.sin(18 * v)]; putSheet(dingS, bellP[0], bellP[1] - 8, { sx: 0.6 + 0.9 * ss(0, 0.25, v), sy: 0.6 + 0.9 * ss(0, 0.25, v), opacity: 1 - ss(0.2, 0.55, v) }); } else dingS.sprite.visible = false; }
  const gb = t < T.goat[0], cb = t < T.cat[0]; putRig(gb ? goatBack : goatS, "goat", st.goat); (gb ? goatS : goatBack).visible = false; putRig(cb ? catBack : catS, "cat", st.cat); (cb ? catS : catBack).visible = false; putRig(duckS, "duck", st.duck); putRig(frogS, "frog", st.frog);
  const behind = t < T.heron[1] - 0.45; putRig(behind ? heronBack : heronS, "heron", st.heron); (behind ? heronS : heronBack).visible = false;
  putSheet(onRoad ? umbLow : umbS, umb[0], umb[1], { rot: umb[2], layer: umbrella[umb[3]], sx: umb[3] ? 0.86 : 0.74, sy: umb[3] ? 0.86 : 0.74 }); (onRoad ? umbS : umbLow).sprite.visible = false;
  putSheet(bellS, ...bellP.slice(0, 2), { rot: bellP[2] });

  // the squeak: a few ticks at the back axle, each time the load grows
  squeak.forEach((o, i) => { const v = t - [T.duck, T.frog, T.cat, T.goat, T.heron][i][1] - 0.04; if (v < 0 || v > 0.42) { o.sprite.visible = false; return; } const q = bp(-34, -R - 26); putSheet(o, ...q, { rot: -0.55, sx: 0.5 + v, sy: 0.5 + v, opacity: 1 - ss(0.2, 0.42, v) }); });
  // dust under the wheels
  dust.forEach((o, i) => { const hits = [...Object.keys(T).filter((n) => Array.isArray(T[n])).map((n) => T[n][1]), T.bump + 0.03], hi = Math.floor(i / 2), at = hits[hi], v = t - at; if (at === undefined || v < 0 || v > 0.55 || t > 13.4) { o.sprite.visible = false; return; } const x0 = S(at) + (i % 2 ? WB : 0) - 20, big = [0.5, 0.4, 0.6, 1.1, 0.5, 1.4][hi]; putSheet(o, x0 - 30 * v, road(x0) - 8 - 40 * v * big, { sx: big * (0.6 + 1.8 * v), sy: big * (0.6 + 1.6 * v), opacity: 0.9 * (1 - v / 0.55) }); });
  // wind
  winds.forEach((o, i) => { const rs = Q.rush(t), span = 1500, x = ((((i * 397) % span) - S(t) * 0.75) % span + span) % span - 760, y = -120 - ((i * 173) % 560); const sl = 0.24 * rs; putSheet(o, cam.x + x, cam.y + y + x * sl * 0.8, { rot: sl, sx: 1.5, sy: 1.1, opacity: 0.95 * ss(0.3, 0.9, rs) }); });
  feathers.forEach((o, i) => { const v = t - 12.95 - i * 0.05; if (v < 0 || t > 16.6) { o.sprite.visible = false; return; } const q = Q.origin(t), e = ss(0, 0.8, v); putSheet(o, q[0] + 40 + (i % 2 ? 1 : -1) * (330 + 60 * i) * e + 30 * Math.sin(t * 2 + i), q[1] - 420 - ((i * 97) % 260) * e + 60 * Math.max(0, v - 0.8), { rot: Math.sin(t * 2 + i * 2) * 0.7 + i, opacity: ss(0.3, 0.6, v) * (1 - ss(16, 16.5, t)) }); });

  // water
  putSheet(wetS, LAKE(t) - 48, yLake + 2 + 0.25 * capyBob(t) * (t > 17.2 ? 1 : 0), { opacity: ss(17.1, 18.2, t), sx: 1.1 + 0.012 * Math.sin(t * 2) }); if (!inLake) wetS.sprite.visible = false;
  let dr = 0, rg = 0; const g = LAKE(t);
  LANDS.forEach(([at, dx, big], i) => {
    const v = t - at, on = v >= 0 && big > 0;
    [crownB, crownF].forEach((set, q) => { const o = set[i]; if (!on || v > 0.62 || big < 0.25) { o.sprite.visible = false; return; } const n = v < 0.07 ? 0 : v < 0.16 ? 1 : 2, rise = 1 - ss(0.26, 0.62, v); putSheet(o, g + dx, yLake + (q ? 8 : -4), { layer: bits.crowns[n], sx: (q ? 1 : 1.25) * big * (0.8 + 0.5 * v), sy: (q ? 0.62 : 1) * big * (0.35 + 0.65 * rise), opacity: 1 - ss(0.42, 0.62, v) }); });
    for (let j = 0; j < 2; j++) { const o = ringsF[rg++ % 12], w = v - j * 0.28; if (i > 5) continue; if (w < 0 || w > 2.2 || !big) { if (i < 6) o.sprite.visible = false; continue; } const m = big > 0.5 ? 1 : 0.6; putSheet(o, g + dx, yLake + 10, { sx: m * (0.35 + 1.25 * Math.sqrt(w)), sy: m * (0.35 + 1.0 * Math.sqrt(w)), opacity: 0.95 * (1 - ss(0.5, 2.2, w)) }); }
    const n = Math.round(big * 14); for (let j = 0; j < n && dr < drops.length; j++, dr++) { const o = drops[dr], r = makeRng("dr" + i + "/" + j), vx = r.range(-1, 1) * 300 * Math.sqrt(big), vy = -r.range(260, 720) * Math.sqrt(big), y = vy * v + 900 * v * v; if (!on || y > 14) { o.sprite.visible = false; continue; } const z = r.range(0.5, 1.4); putSheet(o, g + dx + r.range(-40, 40) + vx * v, yLake + y, { sx: z, sy: z }); }
  });
}
import { mixPose as mixPose2 } from "./rig.js";
stage.loop({ seconds: SECONDS, fps: FPS, once: true, update });
