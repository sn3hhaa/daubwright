// The rules of the archipelago. Everything that answers the visitor is decided in step(), so that a film of it can be made again.
import { clamp, makeRng } from "./engine/index.js";
import { createSpace, poseAt } from "./engine/space.js";
import { cast } from "./cast.js";
import { buildCity, PIER, street, TOWER } from "./city.js";
import { kit } from "./kit.js";
import { buildQuilt, col, row } from "./quilt.js";
import { buildRain, R } from "./rain.js";
import { AIRS, buildSky } from "./sky.js";

const WALK = { poses: ["left", "stand", "right", "stand"], holds: 8, repeat: true }, TAU = Math.PI * 2;
const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, turnTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
const mixHex = (a, b, t) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("");
/** Seconds of a crossing: the bell, the way down, the moment nothing can be seen, the way up. */
export const DIVE = { sink: 1.4, blind: 5.4, up: 6.2, end: 10.5 };

export async function buildWorld(stage, options = {}, tell = () => {}) {
  const space = await createSpace(stage, { background: "#8394b8", haze: { ...AIRS.whale, broken: 0.35, low: { density: 0.7, level: -13, thickness: 3, from: 14 } }, fade: { clear: 0.12 }, ...options }), k = kit(stage, space);
  const pause = async (t) => { tell(t); await new Promise((f) => setTimeout(f, 0)); };
  await pause(0.05); const sky = buildSky(space, k); await pause(0.25); const city = buildCity(space, k); await pause(0.5); const who = cast(space, k); await pause(0.6); const rain = buildRain(space, k); await pause(0.75); const quilt = buildQuilt(space, k); await pause(0.95);
  const { whale } = city, hero = who.hero, places = { whale, rain: rain.top, under: rain.under, quilt: quilt.land };
  const gang = space.paint("gangway", { w: 700, h: 260 }, (s) => { const r = makeRng("gang"); for (let i = 0; i < 9; i++) s.wash(k.pool(r, 44 + i * 77, 130, 31, 108), { color: [["#e8d3a4", "#d6b982"], ["#cfae78", "#e2c897"]][i % 2], opacity: 1, pooling: 0.6, seed: "plank" + i }); });
  // The way ashore is on the island and starts at the whale's side.
  const shore = (isle, lx, z1) => { const f = isle.frame, start = [lx, whale.land.at(...PIER) - f.y + 0.1, PIER[1] + 0.2 - f.z], end = [lx, 0, z1]; end[1] = isle.land.at(lx, z1) + 0.3; return { ribbon: isle.ribbon(gang, { points: [start, [lx + 0.5, (start[1] + end[1]) / 2 - 0.25, (start[2] + z1) / 2], end], width: 1.7, flat: true, repeat: 4.4, drawn: 0 }), start, end }; };
  const ways = { rain: shore(rain.top, 0, -R + 2.8), quilt: shore(quilt.land, -9, -22.5) };

  const moths = Array.from({ length: 9 }, (_, i) => whale.card(who.moth[0], { x: 0, z: 0, y: 0, w: 0.42, anchor: [0.5, 0.5] }));
  const hares = [0, 1, 2, 3, 4].map(() => [rain.top, rain.under].map((p) => p.card(who.hare.sit, { x: 0, z: 0, w: 1 })));
  const mice = Array.from({ length: 8 }, (_, i) => quilt.land.card(who.mouse[i % 4], { x: 0, z: 0, w: 0.8 }));

  const fresh = () => { const r = makeRng("start"); return {
    t: 0, ticks: 0, at: "whale", stop: null, dive: null, x: city.start.x, z: city.start.z, y: null, heading: Math.PI / 2, look: Math.PI / 2, speed: 0, steps: 0, still: 0, goal: null, grab: null, rang: -9, stuck: 0, tries: 0, lit: city.lamps.map(() => false), touch: 0, tickled: 0, turn: null, crossed: 0, look2: 0,
    moths: moths.map((_, i) => ({ home: 1 + (i % 6), x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, mood: "asleep", since: 0, p: i * 1.7 })),
    hares: hares.map((_, i) => ({ hole: [0, 1, 2, 3, 5][i], side: i === 3 ? 1 : 0, mood: "sit", since: i, x: 0, z: 0, a: i * 2.2 + 0.5, flip: i % 2 === 1 })),
    mice: mice.map((_, i) => { const col = 1 + ((i * 3) % 9), row = 2 + ((i * 5) % 10); return { i: col, j: row, ti: col, tj: row, p: 1, wait: r.range(0, 2), v: 0, x: 0, z: 0, flip: false }; }),
    flowers: rain.flowers.map(() => ({ nod: 0, near: false })), drops: rain.drops.map((l) => l.map(() => ({ life: 0, x: 0, y: 0, z: 0 }))),
  }; };
  const board = (s, name, x, z, y = null) => { s.at = name; s.x = x; s.z = z; s.y = y; s.goal = null; hero.board(places[name]); space.camera.board(places[name]); };

  function reset(s = fresh()) {
    for (const p of [whale, rain.top, rain.under, quilt.land]) p.trace.reset();
    city.lamps.forEach((l) => { city.lit(l, false); l.light.amount = 0; });
    hero.board(whale); space.camera.on = whale; show(null); light(s, "whale", "whale", 0); sky.sky.paint = sky.paints.whale; sky.sky.mix = 0; sky.dress("whale"); quilt.head.frame.yaw = Math.PI; quilt.land.land.swell = [];
    s.moths.forEach((m, i) => { const l = city.lamps[m.home], a = i * 2.1; Object.assign(m, { x: l.x + Math.cos(a) * 0.3, y: l.y + 0.1 + (i % 3) * 0.16, z: l.z + Math.sin(a) * 0.3 }); });
    s.hares.forEach((q) => rest(q));
    return s;
  }
  const show = (name) => { rain.top.visible = rain.under.visible = name === "rain"; quilt.land.visible = quilt.head.visible = name === "quilt"; };
  function light(s, from, to, t, blind = 0) {
    const a = AIRS[from], b = AIRS[to], air = space.air;
    for (const q of ["near", "far", "tone"]) air[q] = mixHex(a[q], b[q], t);
    for (const q of ["start", "reach", "most"]) air[q] = a[q] + (b[q] - a[q]) * t;
    air.start *= 1 - blind; air.reach = air.reach * (1 - blind) + 5 * blind; air.most += (1 - air.most) * blind;
    air.low.level = -13 + 15 * blind; air.broken = 0.35 * (1 - blind);
  }
  const rest = (q) => { const [x, z, w] = rain.puddles[q.hole], X = q.side ? -x : x; q.x = X + Math.cos(q.a) * w * 0.68; q.z = z + Math.sin(q.a) * w * 0.68; };

  /** input: { side, ahead, run, act, touch: [x, y, z] | null } */
  function step(s, input, dt) {
    s.t += dt; s.ticks++;
    const t = s.t, r = () => { const v = Math.sin((s.ticks % 9973) * 12.9898 + (s.pick = (s.pick ?? 0) + 1) * 78.233) * 43758.5453; return v - Math.floor(v); };
    s.pick = 0;
    // The visitor.
    let want = null; const here = places[s.at];
    if (input.side || input.ahead) { s.goal = null; want = s.look + Math.atan2(input.side, input.ahead); }
    else if (s.goal && Math.hypot(s.goal[0] - s.x, s.goal[2] - s.z) > 0.4) want = Math.atan2(s.goal[0] - s.x, s.z - s.goal[2]); else s.goal = null;
    if (s.goal !== s.bound) { s.bound = s.goal; s.tries = 0; s.stuck = 0; s.detour = null; }
    if (s.goal && want !== null && s.detour?.until > t) want += s.detour.by;
    if (want !== null) s.heading = turnTo(s.heading, want, 0.15);
    s.speed += ((want === null ? 0 : input.run ? 6 : 3) - s.speed) * 0.12;
    const before = { x: s.x, z: s.z };
    if (s.speed > 0.05) Object.assign(s, here.walk(s, Math.sin(s.heading) * s.speed * dt, -Math.cos(s.heading) * s.speed * dt));
    if (s.goal && s.speed > 1 && near(before, s) < s.speed * dt * 0.15) { if (++s.stuck > 8) { s.stuck = 0; s.tries++; s.detour = { until: t + 0.5 + s.tries * 0.15, by: s.tries % 2 ? 1.5 : -1.5 }; if (s.tries > 6) s.goal = null; } } else s.stuck = 0;
    s.steps = s.speed > 0.4 ? s.steps + 1 : 0; s.still = s.speed > 0.4 ? 0 : s.still + dt;
    if (s.y === undefined) s.y = null;

    // The whale breathes, swims, and goes under when the bell rings.
    if (s.at === "whale" && !s.dive && (input.act && near(s, { x: TOWER[0], z: TOWER[1] }) < 6 || input.ring)) { s.dive = { at: t, from: s.stop, to: s.stop === "rain" ? "quilt" : "rain", swapped: false }; s.rang = t; }
    const sea = s.stop ? 0.35 : 1; let sink = 0, pitch = 0, blind = 0;
    if (s.dive) {
      const q = t - s.dive.at, { from, to } = s.dive, a = from ?? "whale";
      sink = q < DIVE.up ? smooth((q - DIVE.sink) / (DIVE.blind - DIVE.sink)) : 1 - smooth((q - DIVE.up) / (DIVE.end - DIVE.up));
      pitch = (q < DIVE.up ? -1 : 1) * 0.13 * Math.sin(Math.PI * clamp(sink)); blind = smooth((sink - 0.35) / 0.6);
      if (from) ways[from].ribbon.drawn = Math.max(0, ways[from].ribbon.length * (1 - q / 1.2));
      if (q > DIVE.blind && !s.dive.swapped) { s.dive.swapped = true; s.stop = to; show(to); sky.dress(to); }
      if (q <= DIVE.blind) { sky.sky.next = sky.paints.mist; sky.sky.mix = blind; } else { sky.sky.paint = sky.paints.mist; sky.sky.next = sky.paints[to]; sky.sky.mix = 1 - blind; }
      light(s, a, to, smooth((q - DIVE.sink) / (DIVE.up - DIVE.sink)), blind);
      if (q > DIVE.end) { sky.sky.paint = sky.paints[to]; sky.sky.next = null; sky.sky.mix = 0; s.dive = null; s.came = t; light(s, to, to, 0); }
    }
    Object.assign(whale.frame, { y: Math.sin(t * 0.55) * 0.3 * sea - sink * 15, roll: Math.sin(t * 0.41) * 0.014 * sea, pitch: 0 });
    // The whale points along +x, so its nose goes down with roll, and its flanks rock with pitch.
    whale.frame.roll += pitch; whale.frame.pitch = Math.sin(t * 0.33) * 0.012 * sea;
    whale.land.swell = [{ amount: 0.07, length: 46, angle: 0, phase: -t * 0.13 }];
    city.tail.roll = Math.sin(t * 0.8) * 0.14 + pitch * 1.6; city.fins.forEach((f, i) => { f.pitch = (i ? 1 : -1) * (0.12 + Math.sin(t * 0.6 + 0.4) * 0.16); });
    const swing = t - s.rang; city.bell.turn = swing < 6 ? Math.sin(swing * 5.2) * 0.6 * Math.exp(-swing * 0.55) : 0;
    if (s.stop && !s.dive) ways[s.stop].ribbon.drawn = Math.min(ways[s.stop].ribbon.length, (t - s.came) * 5);

    // Going ashore and coming back.
    if (s.stop && !s.dive) {
      const w = ways[s.stop], open = w.ribbon.drawn > w.ribbon.length - 0.1;
      if (s.at === "whale" && open && Math.hypot(s.x - PIER[0], s.z - PIER[1]) < 1.3) { const p = w.start; board(s, s.stop, p[0], p[2] + 1.4, w.ribbon.at(1.4)[1]); s.heading = s.look = Math.PI; }
      else if (s.at === s.stop && s.z < w.start[2] + 0.7) { board(s, "whale", PIER[0], PIER[1] - 1.3); s.heading = s.look = 0; }
    }
    // The planks are narrow: whoever heads for them from a little to one side is led on to them.
    if (s.stop && s.at === s.stop && s.speed > 0.5 && Math.cos(s.heading) > 0.4) { const w = ways[s.stop], off = w.end[0] - s.x; if (Math.abs(off) < 2.4 && s.z < w.end[2] + 1.6) s.x += off * 0.07; }
    // Round the rim of the rain: keep walking and you are underneath.
    if ((s.at === "rain" || s.at === "under") && t - s.crossed > 1.5) {
      const side = s.at === "under", e = rain.round(s.x, s.z, side), out = Math.sin(s.heading) * s.x - Math.cos(s.heading) * s.z;
      const bridge = !side && s.z < 0 && Math.abs(s.x) < 1.9;
      if (e > 0.945 && out > 0 && s.speed > 1 && !bridge) { board(s, side ? "rain" : "under", -s.x * 0.97, s.z * 0.97); s.crossed = t; s.heading = Math.atan2(-s.x, s.z); s.look = s.heading; }
    }
    if (!s.dive && (s.at === "rain" || s.at === "under")) { s.low = clamp((s.low ?? 0) + (s.at === "under" ? 1 : -1) * dt * 0.7); light(s, "rain", "under", smooth(s.low)); } else if (!s.dive && s.low) s.low = 0;

    // Lamps wake as he comes by; windows and chimney flowers with them.
    city.lamps.forEach((l, i) => { if (s.at === "whale" && !s.lit[i] && near(l, s) < 3.9) { s.lit[i] = t; city.lit(l, true); } if (s.lit[i]) { const q = clamp((t - s.lit[i]) * 1.6); l.light.amount = q * (0.86 + 0.06 * Math.sin(t * 2.3 + i)); const pop = 1 + 0.45 * Math.sin(Math.PI * clamp((t - s.lit[i]) * 2)) ; l.globe.w = 0.95 * pop; l.globe.h = 0.95 * pop; for (const f of l.flowers) { const g = 1.3 * (1 + 0.3 * Math.sin(Math.PI * clamp((t - s.lit[i] - 0.15) * 1.8))); f.w = g; f.h = g * 1.308; } } });
    for (const p of [here]) { p.trace.stamp("press", s.x, s.z, { radius: 1.1 }); p.trace.stamp("clear", s.x, s.z, { radius: 4.5 }); if (s.at === "quilt" && s.speed > 0.4) p.trace.stamp("bloom", s.x, s.z, { radius: 1.5 }); p.trace.step(dt); }

    // Moths: asleep on lamps; they follow a walker's lantern in a loose line and scatter from a runner.
    if (s.at === "whale" || s.dive) s.moths.forEach((m, i) => {
      const d = Math.hypot(m.x - s.x, m.z - s.z), ground = whale.land.at(m.x, m.z); m.since += dt;
      if (s.speed > 4.4 && d < 5 && m.mood !== "gone") { m.mood = "gone"; m.since = 0; const a = Math.atan2(m.z - s.z, m.x - s.x) + (r() - 0.5); m.vx = Math.cos(a) * 7; m.vz = Math.sin(a) * 7; m.vy = 3.5 + r() * 2; }
      else if (m.mood === "asleep" && d < 3.4 && s.lit[m.home]) { m.mood = "follow"; m.since = 0; }
      else if (m.mood === "gone" && m.since > 4 && s.speed < 4.4) m.mood = "follow";
      let to = null;
      if (m.mood === "follow") { const back = 0.45 + i * 0.2, a = t * 1.5 + m.p; to = [s.x - Math.sin(s.heading) * back + Math.cos(a) * 0.55, whale.land.at(s.x, s.z) + 1.5 + 0.35 * Math.sin(a * 1.3) + i * 0.07, s.z + Math.cos(s.heading) * back + Math.sin(a * 0.9) * 0.55]; }
      if (m.mood === "gone") { m.vx *= 0.985; m.vz *= 0.985; m.vy = m.vy * 0.98 + Math.sin(t * 5 + m.p) * 0.06; }
      if (to) { m.vx += ((to[0] - m.x) * 2.4 - m.vx) * 0.07; m.vy += ((to[1] - m.y) * 2.4 - m.vy) * 0.07; m.vz += ((to[2] - m.z) * 2.4 - m.vz) * 0.07; }
      if (m.mood !== "asleep") { m.x += m.vx * dt; m.y = Math.max(ground + 0.3, m.y + m.vy * dt); m.z += m.vz * dt; }
    });

    // Hares: into the puddle when something comes, and out of the same puddle on the other side. They come back to someone who waits.
    if (s.stop === "rain") s.hares.forEach((q, i) => {
      q.since += dt; const same = (s.at === "under" ? 1 : 0) === q.side && s.at !== "whale", d = Math.hypot(q.x - s.x, q.z - s.z), [px, pz] = rain.puddles[q.hole], X = q.side ? -px : px;
      if (q.mood === "sit" && same && (d < 4 && s.speed > 1 || s.speed > 4.4 && d < 7)) { q.mood = "leap"; q.since = 0; q.fx = q.x; q.fz = q.z; }
      else if (q.mood === "leap" && q.since > 0.55) { q.mood = "down"; q.since = 0; }
      else if (q.mood === "down" && q.since > 0.9) { q.mood = "peek"; q.since = 0; q.side = 1 - q.side; }
      else if (q.mood === "peek" && q.since > (s.still > 1.5 ? 1.6 : 3.5) && !(same && s.speed > 1 && d < 6)) { q.mood = "sit"; q.since = 0; q.a = Math.atan2(s.z - pz, (same ? s.x : 0) - (q.side ? -px : px)); rest(q); }
      else if (q.mood === "peek" && same && s.speed > 1 && Math.hypot(X - s.x, pz - s.z) < 2.2) { q.mood = "down"; q.since = 0; }
      if (q.mood === "leap") { const u = q.since / 0.55; q.x = q.fx + (X - q.fx) * u; q.z = q.fz + (pz - q.fz) * u; q.up = Math.sin(Math.PI * u) * 1; } else if (q.mood !== "sit") { q.x = q.side ? -px : px; q.z = pz; }
      if (q.mood === "sit" && same && s.still > 2 && d > 1.7 && d < 7) { q.x += ((s.x - q.x) / d) * dt * 0.9; q.z += ((s.z - q.z) / d) * dt * 0.9; q.up = Math.abs(Math.sin(t * 5 + i)) * 0.18; } else if (q.mood === "sit") q.up = 0;
    });
    if (s.stop === "rain") rain.flowers.forEach((f, i) => { const q = s.flowers[i], on = (s.at === "under" ? 1 : 0) === f.side && s.at !== "whale", d = on ? Math.hypot(f.x - s.x, f.z - s.z) : 9; if (d < 1.5 && !q.near && s.speed > 0.4) { q.near = true; q.at = t; const list = s.drops[f.side], drop = list.reduce((a, b) => (a.life < b.life ? a : b)); Object.assign(drop, { life: 2.6, x: f.x, z: f.z, y: (f.side ? rain.under : rain.top).land.at(f.x, f.z) + 0.8, v: 0 }); } if (d > 2.4) q.near = false; q.nod = q.at === undefined ? 0 : Math.sin((t - q.at) * 7) * 0.55 * Math.exp(-(t - q.at) * 1.7); });
    s.drops.forEach((list, side) => list.forEach((d) => { if (d.life > 0) { d.life -= dt; d.v += (side ? -5 : 5) * dt; d.y += d.v * dt; if (side && d.y < rain.under.land.at(d.x, d.z)) d.life = 0; } }));

    // The Quilt breathes. A touch raises it; enough touching and the sleeper turns over.
    if (s.stop === "quilt") {
      const land = quilt.land.land, calm = s.turn === null ? 1 : 1 - 0.7 * Math.exp(-(((t - s.turn - 2) / 2) ** 2));
      land.swell = [{ amount: 0.26 * calm, length: 64, angle: Math.PI / 2, phase: -t * 0.16 }];
      const press = (x, z, a) => { const left = clamp(1 - (land.at(x, z) - quilt.height(x, z)) / 2.7); land.raise(x, z, { radius: 3.4, amount: a * left, limit: 6 }); if (s.turn === null) s.tickled += a; s.touched = t; };
      if (s.at === "quilt" && input.act) s.poke = t;
      if (s.poke !== undefined && t - s.poke < 0.45 && s.at === "quilt") press(s.x + Math.sin(s.heading) * 2.4, s.z - Math.cos(s.heading) * 2.4, dt * 3.4);
      if (input.touch) press(input.touch[0], input.touch[2], dt * 3.4);
      s.tickled = Math.max(0, s.tickled - dt * 0.06);
      if (s.turn === null && s.tickled > 4.2) s.turn = t;
      const u = s.turn === null ? 0 : t - s.turn;
      if (u > 0 && u < 5) { const g = Math.sin(Math.PI * u / 5); for (let i = 0; i < 6; i++) { const z = -16 + i * 6, lag = clamp(u / 1.2 - (5 - i) * 0.25); land.raise(-4.5 + u * 1.9, z, { radius: 4.6, amount: dt * 1.25 * g * lag, limit: 2.4 }); } }
      if (u > 5 || s.turn === null) land.relax(dt, s.turn === null ? 0.32 : 0.12);
      const giggle = s.touched !== undefined && s.turn === null ? Math.exp(-(t - s.touched) * 1.6) * clamp(s.tickled / 3) : 0;
      quilt.head.frame.yaw = Math.PI * (1 - smooth((u - 0.6) / 4)) + giggle * 0.07 * Math.sin(t * 17); quilt.head.frame.roll = -0.2 * smooth((u - 0.6) / 4) + Math.sin(t * 1) * 0.012; quilt.head.frame.y = 6.7 + 0.18 * Math.sin(t * 1);
      quilt.mist.forEach((m) => { const b = Math.sin(t * 1 - m.z * 0.05); m.card.z = m.z - 2.2 * b; m.card.x = m.x + 0.8 * b; m.card.opacity = 0.34 + 0.22 * b; });
      // Mice keep to the seams. A runner sends them off along the stitches; whoever stands still gets visited.
      s.mice.forEach((m, n) => {
        const d = Math.hypot(m.x - s.x, m.z - s.z), there = s.at === "quilt"; m.wait -= dt;
        const scared = there && s.speed > 1 && d < (s.speed > 4 ? 6.5 : 2.6) || s.touched === t && d < 5, visit = there && s.still > 1.8 && d < 16;
        if (m.p >= 1 && (m.wait <= 0 || scared) && !(visit && d < 1.8)) {
          const ways2 = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [m.i + a, m.j + b]).filter(([i, j]) => i > 0 && i < 11 && j > 1 && j < 13); let best = ways2[Math.floor(r() * ways2.length)];
          if (scared || visit) { const cost = ([i, j]) => Math.hypot((i - 5.5) * 4 - s.x, (j - 7) * 4 - s.z) * (scared ? -1 : 1); best = ways2.reduce((a, b) => (cost(b) < cost(a) ? b : a)); if (visit && !scared && cost(best) > d) best = null; }
          if (best) { m.fi = m.i; m.fj = m.j; [m.i, m.j] = best; m.p = 0; m.v = scared ? 7 : visit ? 3 : 1.6; } m.wait = scared ? 0 : visit ? 0.1 : 0.6 + r() * 2.2;
        }
        const at = (i, j) => { const z0 = (j - 7) * 4, x0 = col(i, z0); return [x0, row(j, x0)]; };
        if (m.p < 1 && m.fi !== undefined) { if (scared) m.v = 7; m.p = Math.min(1, m.p + (m.v * dt) / 4); const [ax, az] = at(m.fi, m.fj), [bx, bz] = at(m.i, m.j); let x = ax + (bx - ax) * m.p, z = az + (bz - az) * m.p; if (m.fi === m.i) x = col(m.i, z); else z = row(m.j, x); const right = (x - m.x) * Math.cos(s.look) + (z - m.z) * Math.sin(s.look); if (Math.abs(right) > 0.002) m.flip = right < 0; m.x = x; m.z = z; }
        else if (m.fi === undefined) [m.x, m.z] = at(m.i, m.j);
      });
    }
    present(s);
  }
  function present(s) {
    const t = s.t, y = s.y ?? null; Object.assign(hero, { x: s.x, z: s.z, y, heading: s.heading, pose: s.steps ? poseAt(WALK, s.steps) : "stand" });
    s.moths.forEach((m, i) => { const c = moths[i]; Object.assign(c, { x: m.x, y: m.y, z: m.z, turn: m.mood === "asleep" ? 0 : Math.sin(t * 3 + m.p) * 0.3 }); c.paint = who.moth[m.mood === "asleep" ? 0 : [0, 1, 2, 1][Math.floor(t * (m.mood === "gone" ? 16 : 10) + m.p) % 4]]; });
    s.hares.forEach((q, i) => hares[i].forEach((c, side) => {
      c.visible = side === q.side; if (!c.visible) return; const land = (side ? rain.under : rain.top).land, g = land.at(q.x, q.z), k2 = { sit: ["sit", 1, 260 / 220], leap: ["leap", 1.36, 220 / 300], down: ["ears", 1, 200 / 220], peek: ["ears", 1, 200 / 220] }[q.mood];
      c.paint = who.hare[k2[0]]; c.w = k2[1]; c.h = k2[1] * k2[2]; c.x = q.x; c.z = q.z; const sunk = q.mood === "down" ? clamp(q.since / 0.4) : q.mood === "peek" ? 1 - smooth(q.since / 0.6) : 0; c.y = g + (q.up && (q.mood === "leap" || q.mood === "sit") ? q.up : 0) - sunk * 1.1 - 0.04; c.opacity = sunk > 0.98 ? 0 : 1;
      const dx = q.mood === "leap" ? rain.puddles[q.hole][0] * (side ? -1 : 1) - q.fx : s.x - q.x, dz = q.mood === "leap" ? rain.puddles[q.hole][1] - q.fz : s.z - q.z; if (q.mood !== "peek") c.flip = dx * Math.cos(s.look) + dz * Math.sin(s.look) < 0;
    }));
    if (s.stop === "rain") { rain.flowers.forEach((f, i) => { f.card.turn = s.flowers[i].nod; }); rain.drops.forEach((l, side) => l.forEach(({ card }, i) => { const d = s.drops[side][i]; card.visible = d.life > 0; card.opacity = clamp(d.life * 2); Object.assign(card, { x: d.x, y: d.y, z: d.z }); })); }
    if (s.stop === "quilt") s.mice.forEach((m, i) => { const run = m.p < 1; Object.assign(mice[i], { x: m.x, z: m.z, y: quilt.land.land.at(m.x, m.z) - 0.03 + (run ? Math.abs(Math.sin(t * 14 + i)) * 0.05 : 0), flip: m.flip, paint: who.mouse[run ? Math.floor(t * 9 + i) % 4 : i % 4] }); });
  }
  /** How far back the view may trail before a house gets in the way. */
  const room = (s, yaw, most = 7) => { if (s.at !== "whale") return most; for (let d = 1.2; d < most; d += 0.3) { const x = s.x - Math.sin(yaw) * d, z = s.z + Math.cos(yaw) * d; if (city.homes.some((q) => Math.hypot(q.x - x, q.z - z) < 2.5) || Math.hypot(TOWER[0] - x, TOWER[1] - z) < 2.4) return Math.max(1.7, d - 0.4); } return most; };
  /** The trailing view's eye and target in the world, for gliding into it from outside. */
  const trail = (s) => { const f = places[s.at].frame, y = groundY(s), d = room(s, s.look); return [f.toWorld([s.x - Math.sin(s.look) * d, y + 3.4, s.z + Math.cos(s.look) * d]), f.toWorld([s.x, y + 1.2, s.z])]; };
  const groundY = (s) => s.y ?? places[s.at].land.at(s.x, s.z);
  await pause(1);
  return { whaleTop: whale.land.at(TOWER[0], TOWER[1]), space, sky, city, rain, quilt, who, places, ways, room, trail, fresh, reset, step, present, board, groundY, show, light };
}
