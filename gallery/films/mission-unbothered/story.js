// The whole film as one unbroken shot: what is where at each moment. (0, 0) is on the museum floor, below the skylight.
import { keys, rect } from "./engine/index.js";
const D = Math.PI / 180, cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sm = (t) => t * t * (3 - 2 * t), lerp = (a, b, t) => a + (b - a) * t;
const on = (t, a, b) => t >= a && t < b, wob = (t, at, amp, f, d) => t > at ? Math.sin((t - at) * f) * amp * Math.exp(-(t - at) * d) : 0;
/** A place for put and group: x, y, degrees, width, height. */
const T = (x = 0, y = 0, r = 0, sx = 1, sy = sx) => ({ x, y, rotation: r * D, scale: [sx, sy] });
const Q = { slip: 5.1, caught: 6.35, drop: 7.75, nose: 8.75, stretch: 11.7, land: 17.0, alarm: 17.9, door: 18.6, stop: 20.0, rise: 21.4, crack: 22.72, give: 23.95, tug: 24.8, heap: 25.95, title: 26.85 };
const CS = 0.92, STAND = -159, WHEEL = [28, -1290];
/** [from, to]: the light starts at `from`. The first five cross the way down, and each lights a lamp when it is broken. */
const BEAMS = [[[-1250, -505], [1250, -395]], [[1250, -470], [-1250, -262]], [[-1250, -330], [1250, -232]], [[1250, -285], [-1250, -108]], [[-1250, -172], [1250, -62]],
  [[-1250, -640], [-430, -1000]], [[1250, -650], [560, -1000]], [[-1250, -860], [-620, -1000]], [[-640, -1000], [-330, 40]], [[-1010, -1000], [-560, 40]], [[760, -1000], [640, 40]]];
const LAMPS = [12.83, 14.38, 14.83, 16.0, 16.46];

export function camera(now) {
  const shake = wob(now, Q.heap, 13, 46, 6) + wob(now, Q.door + 0.05, 5, 50, 8);
  return { x: keys(now, [[0, 130], [3.3, 70], [4.5, 385], [5.2, 385], [6.4, 250], [7.8, 250], [8.75, 170], [11.3, 150], [12.9, 40], [17.9, 40], [19.6, 385], [22.0, 392], [24.7, 394], [25.7, 225], [30, 235]]),
    y: shake + keys(now, [[0, -505], [3.3, -590], [4.5, -1270], [7.75, -1262], [8.8, -690, "in"], [9.1, -678, "out"], [11.3, -684], [12.9, -692], [17.9, -690], [19.6, -318], [24.7, -326], [25.6, -480], [30, -478]]),
    zoom: keys(now, [[0, 0.99], [3.3, 1.08], [4.5, 1.42], [7.6, 1.55], [8.8, 1.62], [11.3, 1.72], [12.9, 0.69], [17.9, 0.69], [19.6, 1.22], [21.2, 1.28], [24.7, 1.3], [25.6, 0.95], [30, 0.97]]) };
}

export function story({ t, put, group, where }) {
  /** Fills the last of a row of joints, each held by the one before; and says where a point of it lies in the room. */
  const inside = (joints, fill) => joints.reduceRight((f, j) => () => group(j, f), fill)();
  const spot = (joints, x, y) => { let p; inside(joints, () => { p = where([x, y]); }); return p; };
  /** A limb painted straight down from its joint, turned and stretched a little to reach a point. */
  const reach = (name, params, j, to, len, s = 1) => { const dx = to[0] - j[0], dy = to[1] - j[1]; put(name, T(j[0], j[1], Math.atan2(dy, dx) / D - 90, s, cl(Math.hypot(dx, dy) / len, 0.55, 1.6)), params); };

  // ---------- where everybody is ----------
  const lit = keys(t, [[Q.alarm, 0], [Q.alarm + 0.16, 1]]), slide = keys(t, [[0.15, 0], [1.0, 1]]);
  const drag = keys(t, [[4.75, 0], [Q.slip, 12], [Q.slip + 0.35, 92, "in"], [Q.slip + 0.65, 108, "out"], [Q.caught, 220, "in"]]);
  const hang = keys(t, [[0.7, -1240], [1.35, -1080], [1.5, -1092], [2.15, -990], [2.3, -998], [3.1, -900]]) + drag + wob(t, Q.caught, 26, 15, 3) + wob(t, 3.1, 8, 14, 3);
  const sink = keys(t, [[Q.stretch, 0], [13.6, 0.36], [14.25, 0.36], [15.1, 0.62], [15.6, 0.62], [Q.land, 1]]);
  const cy = lerp(hang, STAND, sink), air = t < Q.land, sway = air ? Math.sin(t * 1.5) * 1.6 * (1 - sink) : 0;
  const rise = keys(t, [[Q.rise, 0], [Q.rise + 0.85, 1]]), lean = keys(t, [[Q.give - 0.1, 0], [Q.give + 0.55, 1], [25.2, 1], [25.9, 0.25]]);
  const cx = rise * 176 + lean * 62 + sway * 3, turn = -46 * rise + lean * 13 + sway, breath = Math.sin(t * 2.1) * 0.6;

  // ---------- night, building, light ----------
  group({ parallax: 0.9 }, () => { put("sky", T(141, 77)); put("moon", T(786, -1220)); });
  put("house", {}, { t: "night" }); put("house", { opacity: lit }, { t: "lit" });
  const swing = keys(t, [[Q.door, 1], [Q.door + 0.13, -0.62, "in"], [Q.door + 0.3, -0.42], [Q.door + 0.5, -0.5]]);
  put("door", T(880, -95, 0, swing, 1 + (1 - Math.abs(swing)) * 0.06), { t: lit > 0.5 ? "lit" : "night" });
  // alarm: the whole room breathes red
  if (t > Q.alarm) put("alarm", { ...T(0, -500), opacity: keys(t, [[Q.alarm, 1], [23, 0.85], [24.6, 0.5], [26.4, 0.1]]) * (0.65 - 0.35 * Math.cos((t - Q.alarm) * 5.2)), blend: "multiply" });
  put("shaft", { opacity: lerp(0.4, 0.95, slide) * (1 - lit * 0.75) });
  put("pane", T(-lerp(0, 672, slide), 0)); put("davit");

  // ---------- capybara: joints ----------
  const root = T(cx, cy + (rise ? 0 : wob(t, Q.land, 5, 20, 7)), 0, CS), body = [root, T(-150, 30, turn), T(150, -30)], J = (x, y) => spot(body, x, y);
  const hip = spot([root], -150, 30), ring = J(28, -112), shoulder = J(98, 44), farShoulder = J(122, 38), neck = J(118, -26);
  const splay = air ? 1 - sm(cl((sink - 0.86) / 0.14)) : 0, step = rise > 0 && rise < 1 ? Math.sin(rise * Math.PI * 2) * 26 : 0;
  const nod = keys(t, [[8.55, 0], [8.95, 5], [9.6, 5], [10.3, 0]]) + keys(t, [[Q.rise, 0], [Q.rise + 0.8, 4], [Q.crack + 0.5, 12], [Q.give + 0.4, 5], [25.5, 0]]);
  const chew = t > 25.5 ? Math.sin(t * 9) * 1.6 : 0, blink = [4.9, 10.0, 17.45, 20.75, 28.9].some((b) => on(t, b, b + (b === 10.0 ? 0.55 : 0.21)));
  const face = t > 25.5 ? (Math.floor(t * 1.4) % 4 === 3 ? "calm" : "chew") : blink ? "closed" : on(t, 8.6, 9.45) || on(t, Q.rise + 0.4, Q.give + 0.1) ? "down" : "calm";
  const head = [T(neck[0], neck[1], nod + sway * 0.4 + breath + chew, CS), T(72, -40)];

  // ---------- dog: joints ----------
  const dx = keys(t, [[Q.door + 0.05, 1560], [Q.door + 0.75, 985, "linear"], [Q.stop - 0.3, 902, "out"], [Q.stop, 908]]) + keys(t, [[24.2, 0], [24.62, -98], [25.2, -30]]), out = keys(t, [[Q.door + 0.05, 0], [Q.door + 0.75, 1]]);
  const run = t < Q.door + 0.95, skid = on(t, Q.door + 0.95, Q.stop + 0.1), ph = t * 21, bark = on(t, Q.door, Q.stop - 0.35) && Math.sin(t * 24) > -0.2, dogHere = t > Q.door;
  const dogY = lerp(-84, 0, out) - (run ? Math.abs(Math.sin(ph / 2)) * 30 : 0), dogS = lerp(0.9, 1.02, out), dog = T(dx, dogY, skid ? 5 : run ? Math.sin(ph) * 3 : 0, -dogS, dogS);
  const mood = t < Q.stop - 0.35 ? (bark ? "bark" : "stern") : t < Q.crack + 0.05 ? "stern" : t < 24.6 ? "soft" : "bite";
  const dogNod = mood === "bark" ? -9 : mood === "stern" ? keys(t, [[Q.stop, 6], [20.6, 10], [21.6, 10], [22.4, -2]]) : mood === "soft" ? keys(t, [[Q.crack, -14], [Q.crack + 0.4, -6], [Q.give + 0.3, 2], [24.6, 8]]) : keys(t, [[24.6, 8], [25.1, -8], [25.5, -4]]) + (t > 25.7 ? Math.sin(t * 8) * 2.5 : 0);
  const dogHead = [dog, T(128, -232, dogNod)];

  // ---------- melon ----------
  const hold = keys(t, [[22.05, 0], [22.45, 46]]), split = keys(t, [[Q.crack, 0], [Q.crack + 0.09, 0.42, "out"], [Q.crack + 0.4, 0.5], [Q.crack + 0.8, 1]]), give = keys(t, [[Q.give, 0], [Q.give + 0.6, 1]]), taken = keys(t, [[24.55, 0], [24.95, 1]]), eat = keys(t, [[25.1, 0], [25.5, 1]]);
  const whole = t < Q.crack, melon = [446, -283 - hold + (on(t, 22.45, Q.crack) ? Math.sin(t * 60) * 2.5 : 0)], flip = sm(cl(split * 2 - 1)), mouth = spot(head, 128, 22), jaws = spot(dogHead, 116, 44);
  const small = [lerp(lerp(melon[0] - 40, 338, split), mouth[0] + 16, eat), lerp(lerp(melon[1], -236, split), mouth[1] + 40, eat), lerp(lerp(90, 14, flip), -26, eat)];
  const big = [lerp(lerp(melon[0] + 44, 474, split) + give * 26, jaws[0], taken), lerp(lerp(melon[1], -322, split) + give * 14, jaws[1], taken), lerp(-90, -8, flip)];

  // ---------- red light: each beam stops at the first round thing that stands in it ----------
  const blocks = [], add = ([x, y], r) => blocks.push([x, y, r]), legTurn = (k, sp) => sp * splay + (air ? Math.sin(t * 1.9 + k) * 2.5 * splay : 0);
  for (const [x, y, r] of [[-140, 0, 92], [-50, 0, 98], [40, 0, 94], [105, -8, 80]]) add(J(x, y), r * CS);
  add(spot(head, 0, -16), 66 * CS); add(spot(head, 88, -16), 56 * CS);
  if (!rise) { const hind = [T(hip[0], hip[1], legTurn(0, 58), CS)], fore = [T(shoulder[0], shoulder[1], -legTurn(0, 58), CS)]; add(spot(hind, 0, 60), 34); add(spot(hind, 0, 118), 15); for (const l of [40, 80, 112]) add(spot(fore, 0, l), l > 100 ? 14 : 22); }
  if (dogHere && dx < 1120) { for (const [x, y, r] of [[-90, -165, 58], [20, -165, 70], [100, -180, 72], [100, -60, 26], [-110, -60, 26]]) add(spot([dog], x, y), r); add(spot(dogHead, 40, -20), 75); }
  const beam = lerp(1, 0.6, lit) * (1 - keys(t, [[25.2, 0], [26.6, 1]]));
  BEAMS.forEach(([a, b], i) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L; let end = L;
    for (const [x, y, r] of blocks) { const q = (x - a[0]) * ux + (y - a[1]) * uy, off = Math.abs((x - a[0]) * uy - (y - a[1]) * ux); if (off < r) end = Math.min(end, q - Math.sqrt(r * r - off * off) + 10); }
    group(T(a[0], a[1], Math.atan2(uy, ux) / D), () => { put("beam", { opacity: beam * (0.93 + 0.07 * Math.sin(t * 1.7 + i)), clip: rect(-10, -30, end + 10, 60) }, { k: i % 3 }); put("spot", { scale: 0.8, opacity: beam }); put("spot", { x: end, scale: end < L ? 1.25 : 0.7, opacity: beam }); });
    if (i < 5) put("lamp", { x: 845 + i * 80, y: -545, opacity: keys(t, [[LAMPS[i], 0], [LAMPS[i] + 0.12, 1]]) });
  });

  // ---------- pedestal and floor shadows ----------
  put("shadow", { ...T(446, 4, 0, 0.62, 0.8), opacity: 0.7 }); put("pedestal", { x: 446 }, { t: "night" }); put("pedestal", { x: 446, opacity: lit }, { t: "lit" });
  const low = cl(1 - (STAND - cy) / 520), doorway = out < 1 ? { clip: rect(-3000, -3000, 4130, 3900) } : {}; put("shadow", { ...T(cx - 10 + rise * -70, 6, 0, lerp(1.2, 1.05 - rise * 0.35, low), 1), opacity: low * 0.85 });
  if (dogHere) put("shadow", { ...T(dx, 6 + dogY * 0.6, 0, 0.95), opacity: out * 0.8, ...doorway });

  // ---------- raccoons ----------
  const falls = t > Q.tug, slips = on(t, Q.slip, Q.caught + 0.1);
  const pulled = [keys(t, [[Q.tug, 0], [Q.tug + 0.28, -210, "in"], [Q.tug + 0.5, -470, "linear"], [Q.heap, -650, "out"]]), keys(t, [[Q.tug + 0.02, 0], [Q.tug + 0.3, -240, "in"], [Q.tug + 0.6, -640, "linear"], [Q.heap + 0.16, -1010, "out"]])];
  const pair = [0, 1].map((k) => {
    const at = Q.heap + (k ? 0.12 : 0), land = t > at, feet = slips ? Math.sin(t * 34 + k * 2) * 40 : 0, shiver = on(t, 3.6, Q.tug) ? Math.sin(t * 47 + k * 2) * (sink > 0 && air ? 2.4 : 1.3) : 0;
    const back = (k ? 24 : 20) + (slips ? -16 + Math.sin(t * 17 + k) * 9 : 0) + keys(t, [[Q.caught, 0], [Q.caught + 0.3, k ? 6 : 12]]) + Math.sin(t * 1.9 + k) * 1.5 - sink * (k ? 5 : 8) + keys(t, [[Q.alarm, 0], [Q.alarm + 0.15, -10], [Q.alarm + 0.8, -4]]);
    const x = (k ? 835 : 632) - drag * (k ? 1.08 : 1) - sink * (k ? 46 : 0) + shiver + pulled[k];
    const y = -1080 + (k ? keys(t, [[Q.tug + 0.12, 0], [Q.tug + 0.4, -90, "out"], [Q.heap + 0.12, 1050, "in"]]) : keys(t, [[Q.tug + 0.05, 0], [Q.tug + 0.3, -80, "out"], [Q.heap, 1026, "in"]])) + (land ? -Math.abs(wob(t, at, 40, 11, 5)) : 0) - (slips ? Math.abs(Math.sin(t * 17 + k)) * 6 : 0);
    const r = !falls ? back : k ? keys(t, [[Q.tug, back], [Q.tug + 0.3, -50], [Q.heap - 0.1, -330], [Q.heap + 0.12, -354, "linear"]]) : keys(t, [[Q.tug, back], [Q.tug + 0.3, -40], [Q.heap, -92, "linear"]]);
    const s = k ? 0.98 : 1.04, flail = Math.sin(t * 26 + k) * 34, M = [T(x, y, r, -s, s)];
    const hands = land ? (k ? [[92, -118], [70, -100]] : [[104, -205], [66, -100]]) : falls ? [[k ? 128 : 116, -180 + flail], [k ? 96 : 82, -172 - flail]] : [[k ? 128 : 116, -140], [k ? 96 : 82, -132]];
    const e = land ? "dazed" : falls || slips || on(t, Q.caught, Q.caught + 0.5) || t > Q.alarm || (sink > 0.36 && Math.floor(t * 1.1 + k * 0.5) % 2) || sink > 0.7 ? "panic" : "strain";
    const legs = land ? (k ? [-74, -58] : [4, -10]) : falls ? [Math.sin(t * 24) * 40, -Math.sin(t * 24) * 40] : slips ? [feet, -feet] : [k ? -14 : -26, k ? 14 : 6];
    return { k, M, x, hands, e, legs, land, tail: Math.sin(t * (slips ? 20 : 3) + k) * (slips ? 14 : 5) };
  });
  const arm = (k, j, h) => put("rarm", T(j[0], j[1], Math.atan2(h[1] - j[1], h[0] - j[0]) / D - 90, 1, cl(Math.hypot(h[0] - j[0], h[1] - j[1]) / 100, 0.5, 1.4)), { k });
  const raccoon = ({ k, M, hands, e, legs, tail, land }) => inside(M, () => {
    put("rtail", T(k ? -52 : -34, -92, tail), { k }); put("rleg", T(-14, -88, legs[0]), { k }); arm(k, [34, -178], hands[0]);
    put("rbody", {}, { k }); put("rleg", T(14, -86, legs[1]), { k }); put("rhead", T(16, -208, land ? (k ? 14 + Math.sin(t * 2.6) * 7 : -80 + Math.sin(t * 2.2) * 2) : Math.sin(t * 5 + k) * 3 - 4), { k, e }); });
  const nearArm = ({ k, M, hands }) => inside(M, () => arm(k, [4, -166], hands[1])), [r1, r2] = pair, grip = (r, i) => spot(r.M, ...r.hands[i]);

  // ---------- the rope, always one line from the ring on its back to the raccoons' hands ----------
  const wheel = Array.from({ length: 9 }, (_, i) => { const a = (-62 - i * 14.75) * D; return [WHEEL[0] + Math.cos(a) * 27, WHEEL[1] + Math.sin(a) * 27]; }).reverse();
  const rope = (pts, thin = 1) => group({ scale: thin }, () => put("rope", { along: { closed: false, pts: pts.map(([x, y]) => [x / thin, y / thin]) }, repeat: true }));
  const drawRope = () => {
    const h = [grip(r1, 0), grip(r1, 1), grip(r2, 0), grip(r2, 1)];
    if (t < Q.tug + 0.34) { const e = h[3], end = Array.from({ length: 8 }, (_, i) => [e[0] + 14 + i * 17, lerp(e[1], -1090, sm(i / 7)) + Math.sin(i * 1.7 + t * 3) * 4]); rope([ring, [0, WHEEL[1] + 8], ...wheel, ...h, ...(falls ? [] : end)], (11 - sink * 5.2) / 11); return; }
    const q = cl((t - Q.tug - 0.34) / 0.75), a = h[0], sag = Array.from({ length: 16 }, (_, i) => { const u = 1 - i / 15; return [lerp(a[0], ring[0], u) + Math.sin(u * 9) * 14 * q, Math.min(4, lerp(a[1], ring[1], u) + Math.sin(u * Math.PI) * q * 300)]; }); rope([...sag, ...h]); };
  if (!falls) { raccoon(r2); raccoon(r1); drawRope(); nearArm(r2); nearArm(r1); }

  // ---------- the capybara, back to front ----------
  const up = sm(cl((rise - 0.35) / 0.65)), mixP = (a, b, q) => [lerp(a[0], b[0], q), lerp(a[1], b[1], q)], idle = (j) => [j[0] + 70, j[1] + 116], free = keys(t, [[24.95, 0], [25.35, 1]]), apart = sm(cl(split * 1.3));
  const pawL = [lerp(352, small[0] - 26, apart), lerp(melon[1] + 18, small[1] + 34, apart)], pawR = [lerp(378, big[0] - 48, apart), lerp(melon[1] - 62, big[1] + 36, apart)];
  const hangs = (name, j, k, sp) => put(name, T(j[0], j[1], legTurn(k, sp) - rise * 60, CS)), half = () => put("half", T(big[0], big[1], big[2] - dogNod * taken), { k: "big", b: 0 });
  if (whole) put("melon", T(melon[0], melon[1], hold * -0.05));
  if (rise < 0.35) hangs("forefar", farShoulder, 2, -66); else { if (!whole && taken < 0.5) half(); reach("forefar", {}, farShoulder, mixP(idle(farShoulder), mixP(pawR, [378, -214], free), up), 128 * CS, CS); }
  put("hindfar", T(hip[0] + 22, hip[1] - 2, legTurn(1, 50) - step, CS));
  inside(head, () => put("head", {}, { e: face })); inside(body, () => put("torso"));
  put("hind", T(hip[0], hip[1], legTurn(0, 62) + step, CS));
  if (falls) drawRope();
  if (rise < 0.35) hangs("fore", shoulder, 3, -54); else reach("fore", {}, shoulder, mixP(idle(shoulder), pawL, up), 128 * CS, CS);
  if (!whole) put("half", T(small[0], small[1], small[2]), { k: "small", b: t > 25.5 ? 1 : 0 });
  if (on(t, Q.crack, Q.crack + 0.7)) { const q = (t - Q.crack) / 0.7; for (let i = 0; i < 9; i++) { const a = -2.7 + i * 0.29; put("juice", { ...T(melon[0] + Math.cos(a) * 250 * q, melon[1] + Math.sin(a) * 210 * q + 330 * q * q, i * 40 + q * 120, 0.9), opacity: cl((1 - q) * 4) }, { k: i % 3 }); } }

  // ---------- dog ----------
  if (dogHere) group(doorway, () => {
    const sw = run ? Math.sin(ph) * 42 : 0, br = skid ? 26 : 0, wag = t > Q.crack + 0.4 ? Math.sin(t * 17) * 20 : run ? Math.sin(ph) * 8 : -6;
    group(dog, () => { put("dtail", T(-138, -200, wag)); put("dleg", T(104, -126, sw - br), { far: 1, h: 0 }); put("dleg", T(-104, -126, -sw - br), { far: 1, h: 1 }); put("dbody"); put("dleg", T(-122, -122, sw * 0.9 - br), { h: 1 }); put("dleg", T(84, -122, -sw * 0.9 - br), { h: 0 }); });
    if (taken >= 0.5) half();
    inside(dogHead, () => put("dhead", {}, { e: mood }));
  });
  if (skid) for (let i = 0; i < 3; i++) { const q = (t - Q.door - 0.95 - i * 0.12) / 0.5; if (q > 0 && q < 1) put("puff", { ...T(dx - 90 + i * 60 + q * 60, -8 - q * 34, q * 40, 0.4 + q * 0.5), opacity: (1 - q) * 0.8 }, { k: i }); }

  if (falls) { raccoon(r1); nearArm(r1); raccoon(r2); nearArm(r2); }
  // slipping feet, the heap's dust
  if (on(t, Q.slip, Q.caught + 0.4)) for (let i = 0; i < 9; i++) { const q = (t - Q.slip - 0.05 - i * 0.14) / 0.45; if (q > 0 && q < 1) put("puff", { ...T((i % 2 ? r2.x : r1.x) + 40 + q * 70, -1088 - q * 30, i * 50, 0.3 + q * 0.4), opacity: (1 - q) * 0.75 }, { k: i % 3 }); }
  if (on(t, Q.heap - 0.03, Q.heap + 1)) for (let i = 0; i < 8; i++) { const q = (t - Q.heap + 0.03) / (0.75 + (i % 3) * 0.12), a = i * 0.45 + 3.1; if (q < 1) put("puff", { ...T(-370 + Math.cos(a) * 260 * Math.sqrt(q) * (i % 2 ? 1 : 0.7), -26 + Math.sin(a) * 120 * Math.sqrt(q), i * 70 + q * 50, 0.7 + q * 0.7), opacity: (1 - q) * 0.9 }, { k: i % 3 }); }
  // sweat: small drops thrown off all through, then the one that matters
  if (on(t, 4.3, Q.tug)) for (const r of pair) for (let i = 0; i < 3; i++) { const per = 0.85, v = t + i * 0.29 + r.k * 0.13, u = (v % per) / per, side = (Math.floor(v / per) + i) % 2 ? 1 : -1, s0 = spot(r.M, 6, -330); if (u < 0.7) put("drop", { ...T(s0[0] + side * (30 + u * 70) + 16, s0[1] - 26 * Math.sin(u * 3.4) + u * u * 90, side * 30, 0.5), opacity: cl((0.7 - u) * 6) }); }
  const nose = spot(r1.M, 132, -238), born = Q.drop - 0.75;
  if (on(t, born, Q.nose + 0.75)) { const fall = Math.max(0, t - Q.drop), dy = fall < 1 ? 575 * fall ** 1.75 : 575 + (fall - 1) * 760; put("drop", T(fall ? lerp(nose[0], 346, cl(fall * 5)) : nose[0], nose[1] + dy + 10, 0, 0.35 + sm(cl((t - born) / 0.7)) * 0.75), { big: 1 }); }
  if (t > Q.title) group(T(200, -760), () => put("title", { clip: rect(-700, -210, keys(t, [[Q.title, 0], [Q.title + 1.0, 1400, "linear"]]), 420) }));
}
