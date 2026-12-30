// Daubwright engine. Built from engine/src by `npm run build`; do not edit. Apache-2.0.

// engine/src/math.ts
var TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, smoothstep = (a, b, v) => {
  let t = clamp((v - a) / (b - a || 1e-9));
  return t * t * (3 - 2 * t);
};
function hashSeed(value) {
  let s = String(value), h = 2166136261;
  for (let i = 0; i < s.length; i++)
    h ^= s.charCodeAt(i), h = Math.imul(h, 16777619);
  return h ^= h >>> 15, h = Math.imul(h, 2246822507), h ^= h >>> 13, h >>> 0;
}
function makeRng(seed) {
  let a = hashSeed(seed), next = (() => {
    a = a + 1831565813 >>> 0;
    let t = a;
    return t = Math.imul(t ^ t >>> 15, t | 1), t ^= t + Math.imul(t ^ t >>> 7, t | 61), ((t ^ t >>> 14) >>> 0) / 4294967296;
  });
  return next.range = (lo, hi) => lo + (hi - lo) * next(), next.pick = (list) => list[Math.floor(next() * list.length)], next.sign = () => next() < 0.5 ? -1 : 1, next;
}
function lineNoise(seed, period = 0) {
  let h = hashSeed(seed), at = (n) => {
    let i = period ? (n % period + period) % period : n, v = Math.imul(i ^ h, 668265261);
    return v ^= v >>> 15, v = Math.imul(v, 2246822507), v ^= v >>> 13, v = Math.imul(v, 3266489909), ((v ^ v >>> 16) >>> 0) / 2147483648 - 1;
  };
  return (t) => {
    let i = Math.floor(t), f = t - i, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    return clamp(b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))), -1, 1);
  };
}

// engine/src/errors.ts
var DaubwrightError = class extends Error {
  code;
  constructor(code, message) {
    super(message), this.name = "DaubwrightError", this.code = code;
  }
}, bad = (message) => {
  throw new DaubwrightError("bad-argument", message);
};

// engine/src/motion/errors.ts
function fail(code, message) {
  throw new DaubwrightError(code, message);
}

// engine/src/motion/time.ts
var wrap = (value, length = 1) => {
  let v = value % length;
  return v < 0 ? v + length : v === 0 ? 0 : v;
};
function finite(value, name) {
  return (typeof value != "number" || !Number.isFinite(value)) && fail("bad-argument", name + " must be a finite number, got " + value), value;
}
function frameCount(seconds, fps) {
  finite(seconds, "seconds"), finite(fps, "fps");
  let frames = Math.round(seconds * fps);
  return (frames < 2 || Math.abs(seconds * fps - frames) > 1e-6) && fail("bad-argument", "a loop needs a whole number of at least 2 frames; " + seconds + " s at " + fps + " fps gives " + seconds * fps), frames;
}
function timeAt(frame, frames, fps) {
  let f = wrap(Math.floor(frame), frames);
  return { frame: f, seconds: f / fps, phase: f / frames };
}

// engine/src/motion/patches.ts
function patches(seed, size2) {
  let rng = makeRng(seed + "/patches"), n = 64, grid = Float32Array.from({ length: n * n }, () => rng()), at = (x, y) => {
    let i = Math.floor(x), j = Math.floor(y), s = (v) => v * v * (3 - 2 * v), fx = s(x - i), fy = s(y - j), g = (a, b) => grid[(b % n + n) % n * n + (a % n + n) % n];
    return (g(i, j) * (1 - fx) + g(i + 1, j) * fx) * (1 - fy) + (g(i, j + 1) * (1 - fx) + g(i + 1, j + 1) * fx) * fy;
  };
  return (x, y) => clamp((at(x / size2, y / (size2 * 0.5)) * 0.62 + at(x / (size2 * 0.3) + 9, y / (size2 * 0.12) + 5) * 0.28 + at(x / 3 + 3, y / 2) * 0.1 - 0.2) / 0.6);
}

// engine/src/motion/bare.ts
var wear = /* @__PURE__ */ new WeakMap();
function leaving(width, height, scale, seed, angle) {
  let map = new Float32Array(width * height), patch = patches(seed, Math.max(30, Math.min(width, height) / scale * 0.22)), c = Math.cos(angle ?? 0), s = Math.sin(angle ?? 0), reach2 = (Math.abs(c) * width + Math.abs(s) * height) / 2 || 1;
  for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i++) {
    let p = patch(x / scale, y / scale), along = (((x - width / 2) * c + (y - height / 2) * s) / reach2 + 1) / 2;
    map[i] = angle === void 0 ? p : clamp(along * 0.76 + p * 0.24);
  }
  return map;
}
var MARKS = ["wash", "scumble", "contour", "stroke", "hatch", "dabs", "oil", "paste"];
function only(surface, wanted) {
  let self = new Proxy(surface, { get(target, key) {
    if (MARKS.includes(key) && !wanted(key)) return () => self;
    if (key === "view") return (options) => only(target.view(options), wanted);
    let value = Reflect.get(target, key);
    return typeof value == "function" ? (...args) => {
      let back2 = value.apply(target, args);
      return back2 === target ? self : back2;
    } : value;
  } });
  return self;
}
function thinned({ width, height, data }, order2, amount) {
  let out2 = new Uint8ClampedArray(data), line = amount * 1.16 - 0.08;
  for (let i = 0; i < width * height; i++) {
    if (!out2[i * 4 + 3]) continue;
    let at = order2 instanceof Float32Array ? order2[i] : order2.data[i * 4] / 255, t = clamp((line - at) / 0.12 + 0.5);
    out2[i * 4 + 3] = out2[i * 4 + 3] * t * t * (3 - 2 * t);
  }
  return { width, height, data: out2 };
}

// engine/src/motion/boil.ts
var TAU2 = Math.PI * 2;
function redraw(shape, variant, { amount = 1, seed = "line", span: span2 = 90 } = {}) {
  if (!variant || !amount) return shape;
  let { pts, closed } = shape, along = [0];
  for (let i = 1; i < pts.length + (closed ? 1 : 0); i++) {
    let a = pts[i - 1], b = pts[i % pts.length];
    along.push(along[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  let total = along.at(-1) || 1, next = makeRng(seed + "/redraw/" + variant), turns = Math.max(1, Math.round(total / span2)), parts = [0, 1].map(() => [0, 1, 2].map((k2) => ({ turns: Math.max(1, turns - k2), shift: next(), size: 0.4 + next() * 0.6 }))), push = (axis, t) => {
    let p = parts[axis];
    return p.reduce((s, q) => s + Math.sin((t * q.turns + q.shift) * TAU2) * q.size, 0) / p.reduce((s, q) => s + q.size, 0);
  }, k = amount / Math.SQRT2;
  return { closed, pts: pts.map(([x, y], i) => {
    let t = along[i] / total;
    return [x + push(0, t) * k, y + push(1, t) * k];
  }) };
}
function boilPlan(frames, { states = 3, rate = 4, fps = 12, offset = 0 } = {}) {
  if (states < 2) return new Array(frames).fill(0);
  let wanted = Math.max(1, fps / rate), options = [];
  for (let h = 1; h <= frames / 2; h++) frames % h === 0 && options.push(h);
  let hold = options.reduce((best, h) => Math.abs(h - wanted) < Math.abs(best - wanted) ? h : best, options[0] ?? 1), holds = frames / hold, order2 = Array.from({ length: holds }, (_, i) => i % states);
  return holds > 1 && order2[holds - 1] === order2[0] && states > 2 && (order2[holds - 1] = order2.findIndex((_, s) => s !== order2[0] && s !== order2[holds - 2])), Array.from({ length: frames }, (_, f) => order2[Math.floor(wrap(f + offset, frames) / hold)]);
}
var boilAt = (tick, { states = 3, rate = 4, offset = 0 } = {}) => states < 2 ? 0 : wrap(Math.floor((tick + offset) * rate / 60 + 1e-9), states);

// engine/src/motion/clip.ts
var holdOf = (clip, i) => typeof clip.holds == "number" ? clip.holds : clip.holds[i];
function clipLength(clip, name = "clip") {
  clip.poses.length || fail("bad-argument", 'clip "' + name + '" has no poses'), typeof clip.holds != "number" && clip.holds.length !== clip.poses.length && fail("bad-argument", 'clip "' + name + '" has ' + clip.poses.length + " poses but " + clip.holds.length + " holds");
  let total = 0;
  for (let i = 0; i < clip.poses.length; i++) {
    let h = holdOf(clip, i);
    (!Number.isInteger(h) || h < 1) && fail("bad-argument", 'clip "' + name + '": holds must be whole numbers of at least 1, got ' + h), total += h;
  }
  return total;
}
function poseAt(clip, tick) {
  let total = clipLength(clip), t = clip.repeat ? wrap(tick, total) : Math.min(Math.max(0, tick), total - 1), i = 0;
  for (; t >= holdOf(clip, i); ) t -= holdOf(clip, i++);
  return clip.poses[i];
}
function assertCloses(name, clip, frames) {
  let length = clipLength(clip, name);
  clip.repeat && frames % length && fail("bad-argument", 'clip "' + name + '" lasts ' + length + " frames and does not divide the loop's " + frames);
}

// engine/src/motion/inner.ts
var known = /* @__PURE__ */ new WeakMap();
function inner(stage) {
  let found = known.get(stage);
  return found || known.set(stage, found = { controls: null, drawings: null, prepare: /* @__PURE__ */ new Set(), passes: /* @__PURE__ */ new Set(), waits: /* @__PURE__ */ new Set(), planes: /* @__PURE__ */ new Set(), curtains: /* @__PURE__ */ new Set() }), found;
}
function draw(stage, time) {
  for (let pass of inner(stage).passes) pass(time);
  stage.render(time);
}

// engine/src/motion/cover.ts
var soft = (a, b, v) => {
  let t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
function noise(seed, cols, rows) {
  let next = makeRng(seed), grid = Float32Array.from({ length: (cols + 1) * (rows + 1) }, () => next());
  return (u, v) => {
    let x = Math.min(cols - 1e-6, u * cols), y = Math.min(rows - 1e-6, v * rows), i = Math.floor(x), j = Math.floor(y), fx = soft(0, 1, x - i), fy = soft(0, 1, y - j), o = j * (cols + 1) + i;
    return (grid[o] * (1 - fx) + grid[o + 1] * fx) * (1 - fy) + (grid[o + cols + 1] * (1 - fx) + grid[o + cols + 2] * fx) * fy;
  };
}
function order(by, width, height, seed) {
  let map = new Float32Array(width * height), n = (key, c, r) => noise(seed + "/" + by + "/" + key, c, r), lanes = 7, reach2 = n("reach", 1, lanes * 3), bristle = n("bristle", 5, 150), broad = n("broad", 4, 3), blot = n("blot", 13, 9), fine = n("fine", 60, 42), pushX = n("pushX", 22, 15), pushY = n("pushY", 22, 15), hair = n("hair", 140, 98);
  for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i++) {
    let u = x / width, v = y / height;
    if (by === "wipe") map[i] = u * 0.72 + (1 - Math.abs((v * lanes + u * 0.5) % 1 - 0.5) * 2) * -0.08 + reach2(0, v) * 0.16 + bristle(u, v) * 0.17 + 0.05;
    else if (by === "bloom") {
      let p = clamp(u + (pushX(u, v) - 0.5) * 0.1 + (hair(u, v) - 0.5) * 0.02), q = clamp(v + (pushY(u, v) - 0.5) * 0.14 + (hair(v, u) - 0.5) * 0.02);
      map[i] = broad(p, q) * 0.6 + blot(p, q) * 0.32 + fine(p, q) * 0.08;
    }
  }
  let lo = 1 / 0, hi = -1 / 0;
  for (let v of map)
    v < lo && (lo = v), v > hi && (hi = v);
  if (hi > lo) for (let i = 0; i < map.length; i++) map[i] = (map[i] - lo) / (hi - lo);
  return map;
}
function grab(canvas) {
  let { width, height } = canvas, copy = new OffscreenCanvas(width, height).getContext("2d", { willReadFrequently: !0 });
  return copy.drawImage(canvas, 0, 0), { width, height, data: copy.getImageData(0, 0, width, height).data };
}
function opening(shapes, width, height, scale, grit) {
  let list = Array.isArray(shapes) ? shapes : [shapes], w = Math.ceil(width / 3), h = Math.ceil(height / 3), small = new OffscreenCanvas(w, h).getContext("2d"), full = new OffscreenCanvas(width, height).getContext("2d", { willReadFrequently: !0 }), k = scale / 3;
  small.beginPath();
  for (let s of list)
    s.pts.forEach(([x, y], i) => i ? small.lineTo(x * k, y * k) : small.moveTo(x * k, y * k)), small.closePath();
  small.fill(), full.imageSmoothingQuality = "high", full.drawImage(small.canvas, 0, 0, w * 3, h * 3);
  let { data } = full.getImageData(0, 0, width, height), out2 = new Float32Array(width * height);
  for (let i = 0; i < out2.length; i++) {
    let a = data[i * 4 + 3] / 255;
    out2[i] = a <= 0 || a >= 1 ? a : soft(0.3, 0.7, a + (grit(i) - 0.5) * 0.7);
  }
  return out2;
}
function mixer(stage, seed, name) {
  let top = stage.plane(name, { depth: 1e6, parallax: 0 }), maps = /* @__PURE__ */ new Map(), cover = null, kept = null, rough = null;
  return {
    clear() {
      kept = null, cover && (cover.sprite.visible = !1);
    },
    /** The picture being left is painted once per key, or for every frame when `moving`. */
    mix({ key, moving, by, progress, time, leave, arrive }) {
      cover && (cover.sprite.visible = !1), (kept?.key !== key || moving) && (leave(), draw(stage, time), kept = { key, ...grab(stage.canvas) }), arrive();
      let { width, height, data } = kept, masked = new Uint8ClampedArray(data), t = clamp(progress);
      if (typeof by == "function") {
        let grit = rough ??= order("bloom", width, height, seed + "/edge"), seen = opening(by(t), width, height, stage.scale, (i) => grit[i] * 9 % 1);
        for (let i = 0; i < width * height; i++) masked[i * 4 + 3] = 255 * (1 - seen[i]);
      }
      typeof by == "string" && by !== "fade" && !maps.has(by) && maps.set(by, order(by, width, height, seed));
      let map = typeof by == "string" ? maps.get(by) : void 0, edge = by === "wipe" ? 0.02 : 0.05, line = t * (1 + edge * 2) - edge;
      if (typeof by == "string") for (let i = 0; i < width * height; i++) masked[i * 4 + 3] = 255 * (map ? soft(line - edge, line + edge, map[i]) : 1 - t);
      if (!cover) {
        let layer2 = stage.layer({ w: stage.width, h: stage.height, seed: name });
        cover = { layer: layer2, sprite: top.sprite(layer2) }, inner(stage).curtains.add(cover.sprite);
      }
      cover.layer.clear(), cover.layer.paste({ width, height, data: masked }), cover.sprite.visible = !0;
    }
  };
}
function schedule(what, fps, shots) {
  shots.length || fail("bad-argument", what + ": needs at least one shot");
  let end = 0, plan2 = shots.map(({ shot, seconds, over: wanted }, i) => {
    let frames = Math.round(seconds * fps), over = i ? Math.round(wanted * fps) : 0, before = i ? Math.round(shots[i - 1].seconds * fps) : 0;
    (!(frames >= 1) || Math.abs(seconds * fps - frames) > 1e-6) && fail("bad-argument", what + ": shot " + i + " lasts " + seconds + " s, which is not a whole number of frames at " + fps + " fps"), (!(over >= 0) || over >= frames || i && over >= before) && fail("bad-argument", what + ": the transition into shot " + i + " is as long as a shot beside it");
    let start = end - over;
    return end = start + frames, { shot, frames, over, start };
  });
  return plan2.forEach((p, i) => {
    let next = plan2[i + 1];
    next && i && p.over + next.over > p.frames && fail("bad-argument", what + ": the transitions at both ends of shot " + i + " overlap");
  }), { frames: end, joins: plan2.slice(1).map((p) => p.start + Math.floor(p.over / 2)), at(frame) {
    let i = plan2.length - 1;
    for (; plan2[i].start > frame; ) i--;
    let here = plan2[i];
    return { here, last: i > 0 && frame < here.start + here.over ? plan2[i - 1] : null, progress: (frame - here.start + 1) / (here.over + 1) };
  } };
}

// engine/src/motion/loop.ts
var TAU3 = Math.PI * 2, whole = (n, name) => (Number.isInteger(n) || fail("bad-argument", name + " must be a whole number or the loop will not close, got " + n), n), wave = (phase, turns = 1, offset = 0) => Math.sin((phase * whole(turns, "turns") + offset) * TAU3);
function wander(seed, { detail = 3 } = {}) {
  let next = makeRng("wander/" + seed), parts = Array.from({ length: whole(detail, "detail") }, (_, i) => ({ turns: i + 1, shift: next(), size: (0.6 + 0.4 * next()) / (i + 1) })), total = parts.reduce((sum, p) => sum + p.size, 0);
  return (phase, offset = 0) => parts.reduce((sum, p) => sum + Math.sin((phase * p.turns + p.shift + offset * p.turns) * TAU3) * p.size, 0) / total;
}
function travel(phase, { from, to, turns = 1, offset = 0, fade = 0 }) {
  let t = wrap(phase * whole(turns, "turns") + offset);
  return { at: lerp(from, to, t), alpha: fade > 0 ? Math.min(1, t / fade, (1 - t) / fade) : 1 };
}
function repeats(shift, length, view) {
  finite(length, "length") > 0 || fail("bad-argument", "length must be above 0");
  let out2 = [];
  for (let x = wrap(shift, length) - length; x < view; x += length) x + length > 0 && out2.push(x);
  return out2;
}
function through(values, phase) {
  let n = values.length, f = wrap(phase) * n, i = Math.floor(f), t = f - i, at = (k) => values[(k + n) % n];
  n || fail("bad-argument", "through: no values");
  let a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
}

// engine/src/motion/rig.ts
var SOLID = [1, 0, 0, 1, 0, 0], apply = (m, [x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]], compose = (m, n) => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5]
], turnOf = (t) => typeof t == "number" ? { rotate: t, x: 0, y: 0, sx: 1, sy: 1 } : { rotate: 0, x: 0, y: 0, sx: 1, sy: 1, ...t };
function skeleton(joints) {
  let names = Object.keys(joints), order2 = [], state = /* @__PURE__ */ new Map(), visit = (name, from) => {
    if (joints[name] || fail("bad-argument", 'skeleton: "' + from + '" has an unknown parent "' + name + '"'), state.get(name) === 2) return;
    state.get(name) === 1 && fail("bad-argument", 'skeleton: "' + name + '" is its own ancestor'), state.set(name, 1);
    let { parent, at } = joints[name];
    finite(at[0], name + " x"), finite(at[1], name + " y"), parent !== void 0 && visit(parent, name), state.set(name, 2), order2.push(name);
  };
  names.forEach((n) => visit(n));
  let tips = Object.fromEntries(names.map((n) => [n, joints[n].tip ?? joints[names.find((c) => joints[c].parent === n) ?? n].at]));
  return { joints, order: order2, tips };
}
function solve(rig, pose) {
  for (let name of Object.keys(pose)) name in rig.joints || fail("bad-argument", 'pose: no joint "' + name + '". Joints: ' + rig.order.join(", "));
  let transforms = {};
  for (let name of rig.order) {
    let { at, parent } = rig.joints[name], t = turnOf(pose[name]), c = Math.cos(t.rotate), s = Math.sin(t.rotate), linear = [c * t.sx, s * t.sx, -s * t.sy, c * t.sy, 0, 0], [px, py] = apply(linear, at), own = [linear[0], linear[1], linear[2], linear[3], at[0] + t.x - px, at[1] + t.y - py];
    transforms[name] = parent === void 0 ? own : compose(transforms[parent], own);
  }
  return { transforms, joint: (n) => apply(transforms[n], rig.joints[n].at), tip: (n) => apply(transforms[n], rig.tips[n]) };
}
function mixPoses(a, b, t) {
  let out2 = {};
  for (let name of /* @__PURE__ */ new Set([...Object.keys(a), ...Object.keys(b)])) {
    let p = turnOf(a[name]), q = turnOf(b[name]);
    out2[name] = { rotate: lerp(p.rotate, q.rotate, t), x: lerp(p.x, q.x, t), y: lerp(p.y, q.y, t), sx: lerp(p.sx, q.sx, t), sy: lerp(p.sy, q.sy, t) };
  }
  return out2;
}
function cyclePoses(poses, phase) {
  let out2 = {}, names = new Set(poses.flatMap((p) => Object.keys(p)));
  for (let name of names) {
    let all = poses.map((p) => turnOf(p[name])), along = (k) => through(all.map((t) => t[k]), phase);
    out2[name] = { rotate: along("rotate"), x: along("x"), y: along("y"), sx: along("sx"), sy: along("sy") };
  }
  return out2;
}
function reach(rig, pose, [upper, lower], target, bend2 = 1) {
  rig.joints[lower].parent !== upper && fail("bad-argument", 'reach: "' + lower + '" is not a child of "' + upper + '"');
  let a = rig.joints[upper].at, b = rig.joints[lower].at, c = rig.tips[lower], l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]);
  l1 > 0 && l2 > 0 || fail("bad-argument", 'reach: both bones need a length; give "' + lower + '" a tip');
  let straight = solve(rig, { ...pose, [upper]: { ...turnOf(pose[upper]), rotate: 0 }, [lower]: 0 }), from = straight.joint(upper), flat = straight.joint(lower), dx = target[0] - from[0], dy = target[1] - from[1], d = clamp(Math.hypot(dx, dy), Math.abs(l1 - l2) + 1e-6, l1 + l2 - 1e-6), inner2 = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), aim = Math.atan2(dy, dx) - bend2 * inner2, elbow = [from[0] + Math.cos(aim) * l1, from[1] + Math.sin(aim) * l1], end = [from[0] + Math.cos(Math.atan2(dy, dx)) * d, from[1] + Math.sin(Math.atan2(dy, dx)) * d], near = (r) => Math.atan2(Math.sin(r), Math.cos(r)), tip = straight.tip(lower), r1 = near(aim - Math.atan2(flat[1] - from[1], flat[0] - from[0])), r2 = near(Math.atan2(end[1] - elbow[1], end[0] - elbow[0]) - Math.atan2(tip[1] - flat[1], tip[0] - flat[0]) - r1);
  return { ...pose, [upper]: { ...turnOf(pose[upper]), rotate: r1 }, [lower]: r2 };
}
function toBone([x, y], a, b) {
  let dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? clamp(((x - a[0]) * dx + (y - a[1]) * dy) / l) : 0;
  return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t);
}
function skin(rig, solved, { bones, stiffness = 3 }) {
  bones.length || fail("bad-argument", "skin: name at least one bone");
  for (let b of bones) b in rig.joints || fail("bad-argument", 'skin: no joint "' + b + '". Joints: ' + rig.order.join(", "));
  let parts = bones.map((b) => ({ m: solved.transforms[b] ?? SOLID, a: rig.joints[b].at, b: rig.tips[b] }));
  return parts.length === 1 ? (p) => apply(parts[0].m, p) : (p) => {
    let x = 0, y = 0, sum = 0;
    for (let { m, a, b } of parts) {
      let w = 1 / (toBone(p, a, b) + 1) ** stiffness, q = apply(m, p);
      x += q[0] * w, y += q[1] * w, sum += w;
    }
    return [x / sum, y / sum];
  };
}
var bend = (shape, move) => ({ closed: shape.closed, pts: shape.pts.map((p) => move(p)) });

// engine/src/motion/warp.ts
function warp(source, out2, move, { cell = 12 } = {}) {
  let used = bounds(source);
  if (!used) return;
  let cols = Math.max(1, Math.ceil((used.x1 - used.x0) / cell)), rows = Math.max(1, Math.ceil((used.y1 - used.y0) / cell)), from = [], to = [];
  for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) {
    let p = [used.x0 + (used.x1 - used.x0) * c / cols, used.y0 + (used.y1 - used.y0) * r / rows];
    from.push(p), to.push(move(p));
  }
  let layer2 = new Float32Array(out2.width * out2.height * 4), filled = new Uint8Array(out2.width * out2.height), triangle = (i, j, k) => {
    let a = to[i], b = to[j], c = to[k], det = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (Math.abs(det) < 1e-9) return;
    let x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]) - 0.5)), x1 = Math.min(out2.width - 1, Math.ceil(Math.max(a[0], b[0], c[0]) - 0.5)), y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]) - 0.5)), y1 = Math.min(out2.height - 1, Math.ceil(Math.max(a[1], b[1], c[1]) - 0.5)), p = from[i], q = from[j], s = from[k];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      let o = y * out2.width + x, px = x + 0.5 - a[0], py = y + 0.5 - a[1], v = (px * (c[1] - a[1]) - py * (c[0] - a[0])) / det, w = (py * (b[0] - a[0]) - px * (b[1] - a[1])) / det;
      v < -1e-7 || w < -1e-7 || v + w > 1 + 1e-7 || (sample(source, p[0] + (q[0] - p[0]) * v + (s[0] - p[0]) * w, p[1] + (q[1] - p[1]) * v + (s[1] - p[1]) * w, layer2, o * 4, filled[o] === 1), filled[o] = 1);
    }
  };
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    let i = r * (cols + 1) + c;
    triangle(i, i + 1, i + cols + 1), triangle(i + 1, i + cols + 2, i + cols + 1);
  }
  for (let o = 0; o < filled.length; o++) {
    let a = layer2[o * 4 + 3];
    if (!filled[o] || a <= 0) continue;
    let d = out2.data, i = o * 4, under = d[i + 3] / 255, all = a + under * (1 - a);
    for (let k = 0; k < 3; k++) d[i + k] = (layer2[i + k] + d[i + k] * under * (1 - a)) / all;
    d[i + 3] = all * 255;
  }
}
function bounds({ width, height, data }) {
  let x0 = width, y0 = height, x1 = 0, y1 = 0;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) data[(y * width + x) * 4 + 3] && (x < x0 && (x0 = x), x >= x1 && (x1 = x + 1), y < y0 && (y0 = y), y >= y1 && (y1 = y + 1));
  return x1 > x0 ? { x0, y0, x1, y1 } : null;
}
function sample({ width, height, data }, x, y, out2, o, keepStronger) {
  let xf = Math.floor(x - 0.5), yf = Math.floor(y - 0.5), fx = x - 0.5 - xf, fy = y - 0.5 - yf, r = 0, g = 0, b = 0, a = 0;
  for (let k = 0; k < 4; k++) {
    let sx = xf + (k & 1), sy = yf + (k >> 1), w = (k & 1 ? fx : 1 - fx) * (k >> 1 ? fy : 1 - fy);
    if (sx < 0 || sy < 0 || sx >= width || sy >= height || w <= 0) continue;
    let i = (sy * width + sx) * 4, wa = w * data[i + 3] / 255;
    r += data[i] * wa, g += data[i + 1] * wa, b += data[i + 2] * wa, a += wa;
  }
  keepStronger && a <= out2[o + 3] || (out2[o] = r, out2[o + 1] = g, out2[o + 2] = b, out2[o + 3] = a);
}

// engine/src/motion/puppet.ts
function readPixels(layer2) {
  let canvas = layer2.toCanvas(), ctx = canvas.getContext("2d");
  if (!ctx) return fail("no-backend", "puppet: a layer's canvas could not be read");
  let { width, height, data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return { width, height, data };
}
function ordered(paint, scale, seed, angle) {
  let map = leaving(paint.width, paint.height, scale, seed, angle), data = new Uint8ClampedArray(paint.data);
  for (let i = 0; i < map.length; i++)
    data[i * 4] = map[i] * 255;
  return { width: paint.width, height: paint.height, data };
}
function puppet(stage, { rig, box, anchor, parts, poses, ink, boil = 3, seed = "puppet", bare }) {
  let names = Object.keys(parts), k = stage.scale, paint = null, bent2 = /* @__PURE__ */ new Map(), fills = () => paint ??= Object.fromEntries(names.map((name) => {
    let layer2 = stage.layer({ ...box, seed: seed + "/" + name });
    parts[name].fill(layer2);
    let pixels = readPixels(layer2);
    return layer2.dispose(), [name, pixels];
  })), made = { poses: Object.fromEntries(Object.keys(poses).map((name) => {
    let solved = solve(rig, poses[name]), moves = Object.fromEntries(names.map((p) => [p, skin(rig, solved, parts[p])]));
    return [name, (surface) => {
      let picture = bent2.get(name);
      if (!picture) {
        let source = fills(), { width, height } = source[names[0]];
        picture = { width, height, data: new Uint8ClampedArray(width * height * 4) };
        for (let part2 of names) warp(source[part2], picture, ([x, y]) => {
          let [mx, my] = moves[part2]([x / k, y / k]);
          return [mx * k, my * k];
        }, { cell: Math.max(4, 8 * k) });
        bent2.set(name, picture);
      }
      surface.paste(picture), ink?.(surface, (part2, shape) => bend(shape, moves[part2]), solved, name);
    }];
  })), box, anchor, boil, ...bare ? { bare: typeof bare == "number" ? bare : bare.steps } : {} };
  if (bare) {
    let rest = Object.fromEntries(names.map((name) => [name, null])), angle = typeof bare == "number" ? void 0 : bare.angle;
    wear.set(made, { lines: ["contour", "stroke", "hatch", "dabs"], order(pose) {
      let solved = solve(rig, poses[pose]), source = fills(), { width, height } = source[names[0]], out2 = { width, height, data: new Uint8ClampedArray(width * height * 4) };
      for (let part2 of names) {
        let move = skin(rig, solved, parts[part2]), from = rest[part2] ??= ordered(source[part2], k, seed, angle);
        warp(from, out2, ([x, y]) => {
          let [mx, my] = move([x / k, y / k]);
          return [mx * k, my * k];
        }, { cell: Math.max(4, 8 * k) });
      }
      return out2;
    } });
  }
  return made;
}

// engine/src/motion/cut.ts
function cutter(stage) {
  let read = /* @__PURE__ */ new WeakMap(), out2 = null, grit = null;
  return (layer2, { x, y, rotation, scaleX, scaleY, anchor }, shapes, { inside: inside3 = !0 } = {}) => {
    if (!scaleX || !scaleY) return layer2;
    let pixels = read.get(layer2);
    pixels || read.set(layer2, pixels = readPixels(layer2));
    let { width, height } = pixels, c = Math.cos(rotation), s = Math.sin(rotation), local = (Array.isArray(shapes) ? shapes : [shapes]).map((shape) => ({ closed: !0, pts: shape.pts.map(([px, py]) => {
      let dx = px - x, dy = py - y;
      return [(dx * c + dy * s) / scaleX + anchor[0], (-dx * s + dy * c) / scaleY + anchor[1]];
    }) }));
    (!grit || grit.length !== width * height) && (grit = order("bloom", width, height, "cut"));
    let g = grit, seen = opening(local, width, height, stage.scale, (i) => g[i] * 9 % 1), data = new Uint8ClampedArray(pixels.data);
    for (let i = 0; i < seen.length; i++) data[i * 4 + 3] = data[i * 4 + 3] * (inside3 ? seen[i] : 1 - seen[i]);
    return (!out2 || out2.width !== layer2.width || out2.height !== layer2.height) && (out2?.dispose(), out2 = stage.layer({ w: layer2.width, h: layer2.height, seed: "cut" })), out2.clear(), out2.paste({ width, height, data });
  };
}
function perspective(w, h, [a, b, c, d]) {
  let dx1 = b[0] - c[0], dx2 = d[0] - c[0], dy1 = b[1] - c[1], dy2 = d[1] - c[1], sx = a[0] - b[0] + c[0] - d[0], sy = a[1] - b[1] + c[1] - d[1], det = dx1 * dy2 - dx2 * dy1;
  Math.abs(det) < 1e-9 && fail("bad-argument", "onto: the four corners do not make a flat picture");
  let g = (sx * dy2 - dx2 * sy) / det, i = (dx1 * sy - sx * dy1) / det;
  return [(b[0] - a[0] + g * b[0]) / w, (d[0] - a[0] + i * d[0]) / h, a[0], (b[1] - a[1] + g * b[1]) / w, (d[1] - a[1] + i * d[1]) / h, a[1], g / w, i / h, 1];
}
var inverse = ([a, b, c, d, e, f, g, h, i]) => [e * i - f * h, c * h - b * i, b * f - c * e, f * g - d * i, a * i - c * g, c * d - a * f, d * h - e * g, b * g - a * h, a * e - b * d];
function onto(stage, painting, corners2, { plane }) {
  let k = stage.scale, W = Math.round(stage.width * k), H = Math.round(stage.height * k), layer2 = stage.layer({ w: stage.width, h: stage.height, seed: "onto" }), sprite = plane.sprite(layer2), sizes = [], half = ({ width, height, data }) => {
    let w = Math.max(1, width >> 1), h = Math.max(1, height >> 1), out2 = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let a = 0, rgb = [0, 0, 0];
      for (let j = 0; j < 4; j++) {
        let o = ((y * 2 + (j >> 1)) * width + x * 2 + (j & 1)) * 4, q = data[o + 3];
        a += q;
        for (let i = 0; i < 3; i++) rgb[i] += data[o + i] * q;
      }
      if (a) {
        let o = (y * w + x) * 4;
        for (let i = 0; i < 3; i++) out2[o + i] = rgb[i] / a;
        out2[o + 3] = a / 4;
      }
    }
    return { width: w, height: h, data: out2 };
  }, self = {
    sprite,
    refresh() {
      for (sizes = [readPixels(painting)]; sizes.at(-1).width > 32 && sizes.at(-1).height > 32 && sizes.length < 5; ) sizes.push(half(sizes.at(-1)));
    },
    to(next) {
      next.some((p) => !Number.isFinite(p[0]) || !Number.isFinite(p[1])) && fail("bad-argument", "onto: corners must be numbers");
      let at = next.map(([x, y]) => [x * k, y * k]), full = sizes[0], area2 = Math.abs(at.reduce((s, p, i) => {
        let q = at[(i + 1) % 4];
        return s + p[0] * q[1] - q[0] * p[1];
      }, 0)) / 2, level2 = Math.max(0, Math.min(sizes.length - 1, Math.round(Math.log2(Math.sqrt(full.width * full.height / Math.max(1, area2)))))), { width, height, data } = sizes[level2], m = inverse(perspective(width, height, at)), out2 = new Uint8ClampedArray(W * H * 4), x0 = Math.max(0, Math.floor(Math.min(...at.map((p) => p[0])))), x1 = Math.min(W, Math.ceil(Math.max(...at.map((p) => p[0])))), y0 = Math.max(0, Math.floor(Math.min(...at.map((p) => p[1])))), y1 = Math.min(H, Math.ceil(Math.max(...at.map((p) => p[1]))));
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        let px = x + 0.5, py = y + 0.5, w = m[6] * px + m[7] * py + m[8], u = (m[0] * px + m[1] * py + m[2]) / w - 0.5, v = (m[3] * px + m[4] * py + m[5]) / w - 0.5;
        if (!(u > -1 && v > -1 && u < width && v < height)) continue;
        let i = Math.floor(u), j = Math.floor(v), fx = u - i, fy = v - j, o = (y * W + x) * 4, r = 0, g = 0, b = 0, a = 0;
        for (let q = 0; q < 4; q++) {
          let sx = i + (q & 1), sy = j + (q >> 1);
          if (sx < 0 || sy < 0 || sx >= width || sy >= height) continue;
          let s = (sy * width + sx) * 4, t = (q & 1 ? fx : 1 - fx) * (q >> 1 ? fy : 1 - fy) * data[s + 3];
          r += data[s] * t, g += data[s + 1] * t, b += data[s + 2] * t, a += t;
        }
        a && (out2[o] = r / a, out2[o + 1] = g / a, out2[o + 2] = b / a, out2[o + 3] = a);
      }
      layer2.clear(), layer2.paste({ width: W, height: H, data: out2 });
    }
  };
  return self.refresh(), self.to(corners2), self;
}

// engine/src/motion/actor.ts
var finished = /* @__PURE__ */ new WeakMap();
function shaky(layer2, variant, amount, marks = { count: 0 }) {
  if (!variant) return layer2;
  let line = (shapes) => {
    let mark = marks.count++;
    return Array.isArray(shapes) ? shapes.map((s, i) => redraw(s, variant, { amount, seed: mark + "/" + i })) : redraw(shapes, variant, { amount, seed: mark + "/0" });
  }, surface = new Proxy(layer2, { get(target, key) {
    if (key === "contour" || key === "stroke") return (shapes, options) => (target[key](line(shapes), options), surface);
    if (key === "view") return (options) => shaky(target.view(options), variant, amount, marks);
    let value = Reflect.get(target, key);
    return typeof value == "function" ? (...args) => {
      let back2 = value.apply(target, args);
      return back2 === target ? surface : back2;
    } : value;
  } });
  return surface;
}
function cast(core) {
  let actors = /* @__PURE__ */ new Set(), sheets = /* @__PURE__ */ new WeakMap(), calm = typeof matchMedia == "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null, amount = Math.min(core.width, core.height) * 13e-4, now = 0, run2 = null, painted = 0, order2 = 0, paint = (sheet) => {
    let done = sheets.get(sheet);
    if (done) return done;
    let boil = sheet.boil ?? 1, seed = "sheet" + painted++;
    (!Number.isInteger(boil) || boil < 1) && fail("bad-argument", "actor: boil must be a whole number of at least 1, got " + boil), Object.keys(sheet.poses).length || fail("bad-argument", "actor: the sheet has no poses");
    let ready = finished.get(sheet);
    if (ready) {
      let lay = (pixels) => pixels.map((p) => core.layer({ w: sheet.box.w, h: sheet.box.h, seed }).paste(p)), kept = Object.fromEntries(Object.entries(ready).map(([name, d]) => [name, { lines: lay(d.lines), paint: lay(d.paint) }]));
      return sheets.set(sheet, kept), kept;
    }
    let steps = sheet.bare ?? 0, worn = wear.get(sheet), line = (kind) => (worn?.lines ?? ["contour", "stroke"]).includes(kind), { w, h } = sheet.box;
    (!Number.isInteger(steps) || steps < 0) && fail("bad-argument", "actor: bare must be a whole number of steps, got " + steps);
    let whole2 = steps && !worn ? leaving(Math.round(w * core.scale), Math.round(h * core.scale), core.scale, seed) : null, made = Object.fromEntries(Object.entries(sheet.poses).map(([name, painter]) => {
      let lines = Array.from({ length: boil }, (_, variant) => {
        let layer2 = core.layer({ w, h, seed });
        return painter(steps ? only(shaky(layer2, variant, amount), line) : shaky(layer2, variant, amount)), layer2;
      });
      if (!steps) return [name, { lines, paint: [] }];
      let full = core.layer({ w, h, seed });
      painter(only(full, (kind) => !line(kind)));
      let pixels = readPixels(full), order3 = worn?.order(name) ?? whole2;
      return [name, { lines, paint: [...Array.from({ length: steps - 1 }, (_, i) => core.layer({ w, h, seed: seed + "/bare" }).paste(thinned(pixels, order3, (i + 1) / steps))), full] }];
    }));
    return sheets.set(sheet, made), made;
  };
  return {
    actor({ sheet, clips, plane, at = [0, 0] }) {
      let names = Object.keys(clips);
      names.length || fail("bad-argument", "actor: needs at least one clip");
      for (let name of names) {
        clipLength(clips[name], name);
        for (let pose of clips[name].poses) pose in sheet.poses || fail("bad-argument", 'actor: clip "' + name + '" names an unknown pose "' + pose + '". Poses: ' + Object.keys(sheet.poses).join(", "));
      }
      let layers = paint(sheet), states = sheet.boil ?? 1, slot = order2++, first = layers[clips[names[0]].poses[0]], under = first.paint.length ? plane.sprite(first.paint[0], { anchor: sheet.anchor }) : null, sprite = plane.sprite(first.lines[0], { x: at[0], y: at[1], anchor: sheet.anchor }), cuts = null, hidden = null, clip = names[0], since = now, plan2 = null, variant = () => states < 2 || calm?.matches ? 0 : run2 ? (plan2?.of !== run2 && (plan2 = { of: run2, list: boilPlan(run2.frames, { states, fps: run2.fps, offset: slot }) }), plan2.list[now]) : boilAt(now, { states, offset: slot * 5 }), self = {
        x: at[0],
        y: at[1],
        rotation: 0,
        scaleX: 1,
        scaleY: 1,
        visible: !0,
        opacity: 1,
        paint: 1,
        within: null,
        get clip() {
          return clip;
        },
        play(name, { restart = !1 } = {}) {
          return clips[name] || fail("bad-argument", 'actor: no clip "' + name + '". Clips: ' + names.join(", ")), run2 && !run2.once && assertCloses(name, clips[name], run2.frames), (name !== clip || restart) && (clip = name, since = now), self;
        },
        remove() {
          sprite.remove(), under?.remove(), actors.delete(entry);
        }
      }, entry = {
        snapshot: () => ({ x: self.x, y: self.y, rotation: self.rotation, scaleX: self.scaleX, scaleY: self.scaleY, visible: self.visible, opacity: self.opacity, paint: self.paint, within: self.within, clip, since: 0 }),
        restore(s) {
          ({ clip, since } = s);
          let { clip: _c, since: _s, ...fields } = s;
          Object.assign(self, fields);
        },
        check: (frames) => assertCloses(clip, clips[clip], frames),
        show() {
          let still = !self.rotation && Math.abs(self.scaleX) === 1 && Math.abs(self.scaleY) === 1, snap = (v) => still ? Math.round(v * core.scale) / core.scale : v;
          Number.isFinite(self.paint) || fail("bad-argument", "actor: paint must be a number from 0 to 1, got " + self.paint);
          let pose = layers[poseAt(clips[clip], now - since)], amount2 = clamp(self.paint), level2 = amount2 >= 1 ? pose.paint.length : Math.min(pose.paint.length - 1, Math.round(amount2 * pose.paint.length));
          if (!under && amount2 < 1 && fail("bad-argument", "actor: this sheet keeps its paint. Give the sheet bare steps, such as puppet(stage, { bare: 8 })"), Object.assign(sprite, { layer: pose.lines[variant()], x: snap(self.x), y: snap(self.y), rotation: self.rotation, scaleX: self.scaleX, scaleY: self.scaleY, visible: self.visible, opacity: self.opacity }), self.within) {
            let cut = cuts ??= [cutter(core), cutter(core)];
            if (sprite.layer = cut[0](sprite.layer, sprite, self.within), under?.layer && level2) {
              let { x, y, rotation, scaleX, scaleY, anchor } = sprite;
              hidden = cut[1](pose.paint[level2 - 1], { x, y, rotation, scaleX, scaleY, anchor }, self.within);
            }
          } else hidden = null;
          if (under) {
            let { x, y, rotation, scaleX, scaleY, opacity } = sprite;
            Object.assign(under, { x, y, rotation, scaleX, scaleY, opacity, visible: self.visible && level2 > 0, layer: hidden ?? pose.paint[Math.max(0, level2 - 1)] });
          }
        }
      };
      return actors.add(entry), entry.show(), self;
    },
    use(next) {
      if (run2 = next, next && !next.once) for (let a of actors) a.check(next.frames);
    },
    at(tick) {
      now = tick;
    },
    drawings: paint,
    show() {
      for (let a of actors) a.show();
    },
    save() {
      let kept = [...actors].map((a) => [a, a.snapshot()]);
      return () => {
        for (let [a, s] of kept) a.restore(s);
      };
    }
  };
}

// engine/src/motion/camera.ts
function follower(at, view) {
  let target = null, share = 0.12, limits, hold = (v, lo, room) => room <= 0 ? lo + room / 2 : clamp(v, lo, lo + room), go = (k) => {
    if (!target) return;
    let x = target.x - view.width / 2, y = target.y - view.height / 2;
    limits && (x = hold(x, limits.x, limits.w - view.width), y = hold(y, limits.y, limits.h - view.height)), at.x += (x - at.x) * k, at.y += (y - at.y) * k;
  };
  return {
    follow(next, { ease: ease2 = 0.12, bounds: bounds3 } = {}) {
      ease2 > 0 && ease2 <= 1 || fail("bad-argument", "camera.follow: ease must be above 0 and at most 1, got " + ease2), target = next, share = ease2, limits = bounds3;
    },
    tick: () => go(share),
    snap: () => go(1)
  };
}

// engine/src/motion/clock.ts
var STEP = 0.016666666666666666, MAX_STEPS = 6;
function fixedClock(maxSteps = MAX_STEPS) {
  let owed = 0;
  return {
    steps(ms) {
      if (!(ms > 0)) return 0;
      owed += ms / 1e3 * 60;
      let due = Math.floor(owed + 1e-6);
      return due > maxSteps ? (owed = 0, maxSteps) : (owed = Math.max(0, owed - due), due);
    },
    reset() {
      owed = 0;
    }
  };
}

// engine/src/motion/input.ts
function controls(actions) {
  let names = Object.keys(actions), byCode = /* @__PURE__ */ new Map();
  for (let name of names) for (let code of actions[name]) byCode.set(code, [...byCode.get(code) ?? [], name]);
  let sources = new Map(names.map((n) => [n, /* @__PURE__ */ new Set()])), tapped = /* @__PURE__ */ new Set(), stopped = /* @__PURE__ */ new Set(), held = /* @__PURE__ */ new Set(), pressed = /* @__PURE__ */ new Set(), released = /* @__PURE__ */ new Set(), tappedPointer = !1, pointer = { x: 0, y: 0, worldX: 0, worldY: 0, down: !1, pressed: !1, dx: 0, dy: 0, dragX: 0, dragY: 0 }, live = { x: 0, y: 0, down: !1 }, grip = { x: 0, y: 0 }, seen = null, known2 = (a) => {
    let s = sources.get(a);
    return s || fail("bad-argument", 'no action "' + a + '". Actions: ' + names.join(", ")), s;
  }, set2 = (action, source, down) => {
    let on = known2(action), before = on.size;
    down ? (on.add(source), before || tapped.add(action)) : on.delete(source) && !on.size && stopped.add(action);
  }, key = (code, down) => {
    let hit = byCode.get(code) ?? [];
    for (let a of hit) set2(a, code, down);
    return hit.length > 0;
  };
  return {
    state: { held: (a) => (known2(a), held.has(a)), pressed: (a) => (known2(a), pressed.has(a)), released: (a) => (known2(a), released.has(a)), pointer },
    key,
    pointer(x, y, down = live.down) {
      live.x = x, live.y = y, seen ??= { x, y }, down !== live.down && (live.down = down, down && (tappedPointer = !0, grip.x = x, grip.y = y), key("pointer", down));
    },
    press: (a) => set2(a, "call", !0),
    release: (a) => set2(a, "call", !1),
    releaseAll() {
      for (let name of names) {
        let s = sources.get(name);
        s.size && (s.clear(), stopped.add(name));
      }
      live.down = !1;
    },
    tick({ x: cx, y: cy, zoom: zoom2 = 1, width = 0, height = 0 } = { x: 0, y: 0 }) {
      let before = held;
      held = new Set(names.filter((n) => sources.get(n).size > 0 || tapped.has(n))), pressed = new Set(tapped), released = new Set(names.filter((n) => before.has(n) && (!held.has(n) || stopped.has(n) && tapped.has(n)))), tapped.clear(), stopped.clear();
      let down = live.down || tappedPointer;
      Object.assign(pointer, { dx: seen ? live.x - seen.x : 0, dy: seen ? live.y - seen.y : 0, dragX: down ? live.x - grip.x : 0, dragY: down ? live.y - grip.y : 0 }, { x: live.x, y: live.y, worldX: (live.x - width / 2) / zoom2 + width / 2 + cx, worldY: (live.y - height / 2) / zoom2 + height / 2 + cy, down, pressed: tappedPointer }), seen && (seen = { x: live.x, y: live.y }), tappedPointer = !1;
    }
  };
}
function listen(to, canvas, size2) {
  let stop = new AbortController(), on = { signal: stop.signal }, active = null, place3 = (e, down) => {
    let r = canvas.getBoundingClientRect();
    to.pointer((e.clientX - r.left) / r.width * size2.width, (e.clientY - r.top) / r.height * size2.height, down);
  }, typing = (e) => e.target instanceof HTMLElement && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName));
  window.addEventListener("keydown", (e) => {
    e.ctrlKey || e.metaKey || e.altKey || typing(e) || to.key(e.code, !0) && e.preventDefault();
  }, on), window.addEventListener("keyup", (e) => {
    to.key(e.code, !1);
  }, on), window.addEventListener("blur", () => {
    active = null, to.releaseAll();
  }, on), document.addEventListener("visibilitychange", () => {
    document.hidden && (active = null, to.releaseAll());
  }, on), canvas.style.touchAction = "none", canvas.addEventListener("pointerdown", (e) => {
    active !== null || e.button !== 0 || (active = e.pointerId, canvas.setPointerCapture(e.pointerId), canvas.focus({ preventScroll: !0 }), place3(e, !0));
  }, on), canvas.addEventListener("pointermove", (e) => {
    (active === null || active === e.pointerId) && place3(e);
  }, on);
  for (let type of ["pointerup", "pointercancel"]) canvas.addEventListener(type, (e) => {
    e.pointerId === active && (active = null, place3(e, !1));
  }, on);
  return () => stop.abort();
}

// engine/src/motion/overlay.ts
function overlay(stage) {
  let { canvas } = stage;
  if (typeof HTMLCanvasElement > "u" || !(canvas instanceof HTMLCanvasElement) || !canvas.isConnected) return null;
  let old = [...canvas.parentElement?.children ?? []].find((e) => e.dataset?.daubwright === "words");
  if (old) return old;
  let box = document.createElement("div");
  box.dataset.daubwright = "words", Object.assign(box.style, { position: "absolute", pointerEvents: "none", margin: "0", containerType: "size" }), canvas.after(box);
  let fit = () => {
    let c = canvas.getBoundingClientRect(), p = (box.offsetParent ?? document.documentElement).getBoundingClientRect();
    Object.assign(box.style, { left: c.left - p.left + "px", top: c.top - p.top + "px", width: c.width + "px", height: c.height + "px" });
  }, watch = new ResizeObserver(fit), stop = new AbortController();
  return watch.observe(canvas), addEventListener("resize", fit, { signal: stop.signal }), fit(), stage.onDispose(() => {
    watch.disconnect(), stop.abort(), box.remove();
  }), box;
}
function place(stage, element, box) {
  let pc = (v, of) => v / of * 100 + "%";
  Object.assign(element.style, { position: "absolute", left: pc(box.x, stage.width), top: pc(box.y, stage.height), width: pc(box.w, stage.width), margin: "0", ...box.h === void 0 ? {} : { height: pc(box.h, stage.height) } });
  let attach = () => {
    let host = overlay(stage);
    return host?.append(element), host !== null;
  };
  if (attach()) return;
  let off = stage.beforeRender(() => {
    attach() && off();
  });
  setTimeout(() => {
    attach() && off();
  });
}

// engine/src/motion/sets.ts
function sets(core, host) {
  let all = /* @__PURE__ */ new Map(), stage = core, shown = null, cover = null, passing2 = null, mix2 = () => cover ??= mixer(stage, "sets", "scene change"), look2 = (set2) => {
    if (shown !== set2) {
      if (shown) for (let p of shown.planes.keys())
        shown.planes.set(p, p.visible), p.visible = !1;
      set2.build(), shown = set2;
      for (let [p, on] of set2.planes) p.visible = on;
    }
  }, find = (what, scene) => all.get(scene) ?? fail("bad-argument", what + ": that scene is not on this stage, or was disposed");
  inner(core).prepare.add((time) => {
    if (!passing2) return;
    let { from, to, at, ticks } = passing2;
    mix2().mix({ key: from.scene.name + ">" + to.scene.name, moving: !1, by: "fade", progress: at / ticks, time, leave: () => look2(from), arrive: () => look2(to) });
  });
  let tick = () => {
    if (!passing2) return !1;
    if (++passing2.at >= passing2.ticks) {
      let { to, done } = passing2;
      passing2 = null, mix2().clear(), look2(to), done();
    }
    return !0;
  };
  return {
    tick,
    scene(name, build) {
      (!name || [...all.keys()].some((s) => s.name === name)) && fail("bad-argument", "scene: " + (name ? 'there is already a scene named "' + name + '"' : "a name is required"));
      let planes = /* @__PURE__ */ new Map(), built = !1, scene = {
        name,
        plane(own, options) {
          let p = core.plane(name + "/" + own, options);
          return planes.set(p, !0), shown !== set2 && (p.visible = !1), p;
        },
        actor: (options) => host.cast.actor(options),
        async prepare() {
          await new Promise((next) => setTimeout(next)), set2.build();
        },
        dispose() {
          shown === set2 && (shown = null), all.delete(scene);
          for (let p of planes.keys())
            p.visible = !1, p.live(null), p.clear();
          planes.clear();
        }
      }, set2 = { scene, planes, build() {
        built || (built = !0, build(scene));
      } };
      return all.set(scene, set2), shown || look2(set2), scene;
    },
    show(scene, { fade = 0 } = {}) {
      let to = find("show", scene), from = shown;
      if (fade >= 0 && Number.isFinite(fade) || fail("bad-argument", "show: fade must be 0 or more seconds, got " + fade), (host.kind() === "film" || host.kind() === "loop") && fail("bad-argument", "show: a " + host.kind() + " chooses its scene by frame. Join scenes with scenes() and loop(show.film([...]))"), passing2) {
        let { to: last, done } = passing2;
        passing2 = null, mix2().clear(), look2(last), done();
      }
      let ticks = Math.round(fade * 60);
      return !ticks || !from || shown === to ? (look2(to), host.kind() !== "world" && host.redraw(), Promise.resolve()) : (to.build(), new Promise((done) => {
        if (passing2 = { from: shown, to, at: 0, ticks, done }, host.kind() === "world") return;
        let last = null, owed = 0, step = (now) => {
          if (!(core.disposed || !passing2)) {
            for (owed += last === null ? 0 : Math.min(100, now - last) * 0.06, last = now; owed >= 1; owed--) tick();
            host.redraw(), passing2 && requestAnimationFrame(step);
          }
        };
        if (typeof requestAnimationFrame == "function") requestAnimationFrame(step);
        else {
          for (; tick(); ) ;
          host.redraw();
        }
      }));
    },
    pages(paint) {
      paint.length || fail("bad-argument", "pages: needs at least one page"), host.start("pages");
      let plane = core.plane("pages", { depth: 0 }), made = [], show = (n) => {
        if ((!Number.isInteger(n) || n < 0 || n >= paint.length) && fail("bad-argument", "pages.show: no page " + n + ". Pages are 0 to " + (paint.length - 1)), !made[n]) {
          let layer2 = core.layer({ w: core.width, h: core.height, seed: "page" + n });
          paint[n](layer2), made[n] = plane.sprite(layer2);
        }
        made.forEach((s, i) => {
          s.visible = i === n;
        }), host.redraw();
      };
      return host.publish({ kind: "pages", frames: paint.length, render: show }), show(0), { show, count: paint.length };
    },
    text(words, { x, y, w, size: size2 = 22, align = "left", button: button2 }) {
      typeof document > "u" && fail("bad-argument", "text: needs a page to lay the text on"), (![x, y, w, size2].every(Number.isFinite) || !(w > 0 && size2 > 0)) && fail("bad-argument", "text: x, y, w and size must be numbers, w and size above 0");
      let element = document.createElement(button2 ? "button" : "p");
      return element.textContent = words, Object.assign(element.style, { margin: "0", whiteSpace: "pre-wrap", textAlign: align, fontSize: size2 / core.width * 100 + "cqw", lineHeight: "1.35", pointerEvents: "auto", userSelect: "text" }), button2 && (element.type = "button", element.style.touchAction = "manipulation", element.addEventListener("click", button2)), place(core, element, { x, y, w }), { get text() {
        return element.textContent ?? "";
      }, set text(v) {
        element.textContent = v;
      }, get visible() {
        return element.style.display !== "none";
      }, set visible(on) {
        element.style.display = on ? "" : "none";
      }, element, remove() {
        element.remove();
      } };
    }
  };
}

// engine/src/motion/attach.ts
function mount(canvas) {
  document.getElementById("loading")?.remove(), Object.assign(canvas.style, { display: "block", margin: "0 auto", maxWidth: "100vw", maxHeight: "100vh" }), document.body.append(canvas);
}
var attachMotion = (core) => {
  let actors = cast(core), eye = follower(core.camera, core), shared = inner(core);
  shared.drawings = actors.drawings;
  let running = null, timer = 0, addPlane = core.plane;
  core.plane = (name, options) => {
    let plane = addPlane(name, options);
    return shared.planes.add(plane), plane;
  }, core.camera.follow = eye.follow, core.beforeRender(() => actors.show());
  let paint = (time) => {
    for (let prepare of shared.prepare) prepare(time);
    if (!shared.waits.size) {
      draw(core, time);
      return;
    }
    let due = [...shared.waits];
    return shared.waits.clear(), Promise.all(due).then(() => {
      if (!core.disposed) return paint(time);
    });
  };
  core.onDispose(() => {
    timer && cancelAnimationFrame(timer);
  });
  let start = (kind) => {
    core.disposed && fail("disposed", "stage." + kind + ": the stage was disposed"), running && fail("bad-argument", "stage." + kind + ": this stage already runs a " + running), running = kind;
  }, publish = (hook) => {
    let { canvas } = core, made = { contract: 1, ready: !0, width: canvas.width, height: canvas.height, canvas, hold: !!globalThis.__daubwrightCapture, ...hook };
    return typeof HTMLCanvasElement < "u" && canvas instanceof HTMLCanvasElement && !canvas.isConnected && mount(canvas), typeof window < "u" && (window.__daubwright = made), made;
  }, every = (tick) => {
    let next = (now) => {
      timer = requestAnimationFrame(next), tick(now);
    };
    typeof requestAnimationFrame == "function" && (timer = requestAnimationFrame(next));
  }, parts = sets(core, { cast: actors, publish: (hook) => publish(hook), start, kind: () => running, redraw: () => {
    paint({ frame: 0, seconds: 0, phase: 0 });
  } }), { tick: _tick, ...shown } = parts;
  return {
    ...shown,
    actor: (options) => (core.disposed && fail("disposed", "stage.actor: the stage was disposed"), actors.actor(options)),
    loop({ seconds, fps = 12, update, once: once2 = !1, repeat = !once2, joins = [] }) {
      let frames = frameCount(seconds, fps);
      actors.use({ frames, fps, once: once2 }), start(once2 ? "film" : "loop");
      let restore = actors.save(), home = { x: core.camera.x, y: core.camera.y, zoom: core.camera.zoom }, shown2 = -1, drawing = null, playing = !1, origin = null, enter = (f) => {
        actors.at(f), update?.(timeAt(f, frames, fps)), eye.snap();
      }, seek = (frame) => {
        Number.isFinite(frame) || fail("bad-argument", "loop.seek: frame must be a number, got " + frame);
        let f = wrap(Math.floor(frame), frames);
        if (f !== shown2)
          for (f !== shown2 + 1 && (actors.at(0), restore(), Object.assign(core.camera, home), shown2 = -1); shown2 < f; ) enter(++shown2);
        else if (drawing) return drawing;
        let later = paint(timeAt(f, frames, fps));
        drawing = later ? later.finally(() => {
          drawing === mine && (drawing = null);
        }) : null;
        let mine = drawing;
        return drawing ?? void 0;
      }, hook = publish({ kind: once2 ? "film" : "loop", fps, frames, joins, render: seek }), busy = !1, live = (f) => {
        let later = seek(f);
        later && (busy = !0, later.catch((error) => {
          playing = !1, window.__daubwright = { ...hook, error: String(error) };
        }).finally(() => {
          busy = !1;
        }));
      };
      return live(0), every((now) => {
        if (!playing || hook.hold) {
          origin = null;
          return;
        }
        if (busy) return;
        origin ??= now - shown2 / fps * 1e3;
        let due = Math.floor((now - origin) / 1e3 * fps + 1e-6), f = repeat ? wrap(due, frames) : Math.min(due, frames - 1);
        f !== shown2 && live(f);
      }), { frames, play() {
        playing = !0;
      }, pause() {
        playing = !1;
      }, seek(frame) {
        live(frame), origin = null;
      } };
    },
    world({ state, actions, step, present, report }) {
      start("world");
      let input = shared.controls = controls(actions), clock = fixedClock(), stage = core, ticks = 0, paused = !1, last = null, show = () => paint({ frame: ticks, seconds: ticks * STEP, phase: 0 }), quiet = { held: () => !1, pressed: () => !1, released: () => !1, get pointer() {
        return { ...input.state.pointer, down: !1, pressed: !1, dx: 0, dy: 0, dragX: 0, dragY: 0 };
      } }, once2 = () => {
        input.tick({ x: core.camera.x, y: core.camera.y, zoom: core.camera.zoom, width: core.width, height: core.height }), step(state, parts.tick() ? quiet : input.state, STEP), actors.at(++ticks), present?.(state, stage), eye.tick();
      }, advance = (n) => {
        (!Number.isInteger(n) || n < 0) && fail("bad-argument", "world.advance: ticks must be a whole number, got " + n);
        for (let i = 0; i < n; i++) once2();
        return show();
      }, { canvas } = core;
      typeof HTMLCanvasElement < "u" && canvas instanceof HTMLCanvasElement && (canvas.tabIndex < 0 && (canvas.tabIndex = 0), core.onDispose(listen(input, canvas, core)));
      let name = (action) => action;
      present?.(state, stage), eye.snap();
      let hook = publish({ kind: "world", press: (a) => input.press(name(a)), release: (a) => input.release(name(a)), point: (x, y, down) => input.pointer(x, y, down), advance, report: () => report?.(state) ?? null });
      return show(), every((now) => {
        let passed = last === null ? 0 : now - last;
        if (last = now, paused || hook.hold) {
          clock.reset();
          return;
        }
        let due = clock.steps(passed);
        for (let i = 0; i < due; i++) once2();
        due && show();
      }), { state, pause() {
        paused = !0, input.releaseAll();
      }, resume() {
        paused = !1;
      }, advance };
    }
  };
};

// engine/src/colour.ts
function hexToRgb(hex) {
  let m = typeof hex == "string" ? /^#([0-9a-f]{6})$/i.exec(hex) : null;
  if (!m) return bad("colour must be #rrggbb, got " + JSON.stringify(hex));
  let v = parseInt(m[1], 16);
  return [(v >> 16) / 255, (v >> 8 & 255) / 255, (v & 255) / 255];
}
var toLin = (c) => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4, toSrgb = (c) => c <= 31308e-7 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055;
function toLab(hex) {
  let [r, g, b] = hexToRgb(hex).map(toLin), l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
function labToRgb([L, a, b]) {
  let l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map((v) => clamp(toSrgb(clamp(v))));
}
var labToHex = (lab) => "#" + labToRgb(lab).map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("");
function mix(a, b, t = 0.5) {
  let p = toLab(a), q = toLab(b);
  return labToHex(p.map((v, i) => lerp(v, q[i], t)));
}
function tint(hex, { l = 0, c = 1, h = 0 } = {}) {
  let [L, a, b] = toLab(hex), C = Math.hypot(a, b) * c, H = Math.atan2(b, a) + h * Math.PI / 180;
  return labToHex([clamp(L + l), C * Math.cos(H), C * Math.sin(H)]);
}
var colorList = (color) => Array.isArray(color) ? color : [color], KIN = 6;
function family(color, reach2) {
  return colorList(color).flatMap((hex) => {
    let [L, a, b] = toLab(hex), C = Math.hypot(a, b), H = Math.atan2(b, a), near = (to, by) => {
      let d = Math.atan2(Math.sin(to - H), Math.cos(to - H));
      return H + Math.sign(d) * Math.min(Math.abs(d), by);
    }, cool = near(4.4, 0.62 * reach2 * (1 - 0.8 * smoothstep(0.7, 1.2, H) * (1 - smoothstep(2, 2.5, H)))), warm = near(1.1, 0.5 * reach2), k = reach2 * Math.min(1, 0.35 + C * 7), at = (l, c, h) => labToHex([clamp(l), c * Math.cos(h), c * Math.sin(h)]);
    return [at(L * (1 - 0.3 * k), C * (1 - 0.25 * k), cool), at(L - 0.03 * k, C * (1 - 0.12 * k), cool), hex, at(lerp(L, 0.68, 0.3 * k), C * (1 - 0.68 * k), cool), at(L + 0.035 * k, C, warm), at(lerp(L, 0.95, 0.3 * k), C * (1 - 0.25 * k), warm)];
  });
}
var RAMP = 64, SHADES = 33;
function pigmentRamp(color) {
  let labs = colorList(color).map(toLab), out2 = new Float32Array(RAMP * SHADES * 4);
  labs.length || bad("color: the list is empty");
  for (let j = 0; j < SHADES; j++) {
    let s = j / (SHADES - 1) * 2 - 1;
    for (let i = 0; i < RAMP; i++) {
      let f = i / (RAMP - 1) * (labs.length - 1), k = Math.min(Math.max(0, labs.length - 2), Math.floor(f)), t = f - k, A = labs[k], B = labs[Math.min(labs.length - 1, k + 1)], L = lerp(A[0], B[0], t), dL = s < 0 ? s * (0.12 + 0.24 * L) : s * (1 - L) * 0.5, chroma = s < 0 ? 1 - s * 0.24 : 1 - s * 0.1;
      out2.set([...labToRgb([clamp(L + dL), lerp(A[1], B[1], t) * chroma, lerp(A[2], B[2], t) * chroma]), 1], (j * RAMP + i) * 4);
    }
  }
  return out2;
}

// engine/src/raster.ts
function canvas2d(w, h) {
  let ctx = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: !0 });
  if (!ctx) throw new DaubwrightError("out-of-memory", "no 2D canvas of " + w + " x " + h + " could be made");
  return ctx;
}
var pool = {};
function scratch(name, w, h) {
  let ctx = pool[name] ??= canvas2d(1, 1);
  return ctx.canvas.width = w, ctx.canvas.height = h, ctx;
}
function fill(ctx, shapes, box, origin, scale) {
  ctx.setTransform(scale, 0, 0, scale, origin[0] - box.x, origin[1] - box.y), ctx.beginPath();
  for (let s of shapes) {
    let turn = 0;
    for (let i = 0, j = s.pts.length - 1; i < s.pts.length; j = i++) turn += s.pts[j][0] * s.pts[i][1] - s.pts[i][0] * s.pts[j][1];
    let n = s.pts.length;
    for (let i = 0; i < n; i++) {
      let p = s.pts[turn < 0 ? n - 1 - i : i];
      i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]);
    }
    ctx.closePath();
  }
  ctx.fill(), ctx.setTransform(1, 0, 0, 1, 0, 0);
}
function boxBlur(src, w, h, r) {
  let a = src;
  for (let pass = 0; pass < 2; pass++) {
    let b = new Float32Array(src.length), c = new Float32Array(src.length), k = 1 / (2 * r + 1);
    for (let y = 0; y < h; y++) {
      let o = y * w, sum = 0;
      for (let x = -r; x <= r; x++) sum += a[o + clamp(x, 0, w - 1)];
      for (let x = 0; x < w; x++)
        b[o + x] = sum * k, sum += a[o + Math.min(w - 1, x + r + 1)] - a[o + Math.max(0, x - r)];
    }
    for (let x = 0; x < w; x++) {
      let sum = 0;
      for (let y = -r; y <= r; y++) sum += b[clamp(y, 0, h - 1) * w + x];
      for (let y = 0; y < h; y++)
        c[y * w + x] = sum * k, sum += b[Math.min(h - 1, y + r + 1) * w + x] - b[Math.max(0, y - r) * w + x];
    }
    a = c;
  }
  return a;
}
function rasterMask(shapes, box, origin, scale, narrow, wide) {
  let ctx = scratch("mask", box.w, box.h), small = 4, fw = Math.max(1, Math.ceil(box.w / small)), fh = Math.max(1, Math.ceil(box.h / small));
  fill(ctx, shapes, box, origin, scale);
  let lo = scratch("field", fw, fh);
  lo.imageSmoothingQuality = "medium", lo.drawImage(ctx.canvas, 0, 0, box.w, box.h, 0, 0, box.w / small, box.h / small);
  let px = lo.getImageData(0, 0, fw, fh).data, a = new Float32Array(fw * fh), field = new Uint8Array(fw * fh * 2);
  for (let i = 0; i < a.length; i++) a[i] = px[i * 4 + 3];
  let n = boxBlur(a, fw, fh, Math.max(1, Math.round(narrow / small))), w = boxBlur(a, fw, fh, Math.max(1, Math.round(wide / small)));
  for (let i = 0; i < a.length; i++)
    field[i * 2] = n[i], field[i * 2 + 1] = w[i];
  return { canvas: ctx.canvas, field, fw, fh };
}
function rasterClip(clips, box, origin, scale) {
  if (!clips.length) return null;
  let ctx = scratch("clip", box.w, box.h);
  ctx.fillRect(0, 0, box.w, box.h);
  for (let c of clips)
    ctx.globalCompositeOperation = c.cut ? "destination-out" : "destination-in", fill(ctx, c.shapes, box, origin, scale);
  return ctx.canvas;
}

// engine/src/shapes.ts
function checkPoints(points, who) {
  (!Array.isArray(points) || points.length < 2) && bad(who + ": needs at least 2 points");
  for (let p of points)
    (!Array.isArray(p) || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) && bad(who + ": bad point " + JSON.stringify(p) + ", expected [x, y] or [x, y, 1] for a corner");
}
function curve(points, { closed = !1, steps = 14 } = {}) {
  checkPoints(points, "curve");
  let n = points.length, out2 = [], at = (i) => closed ? points[(i + n) % n] : points[clamp(i, 0, n - 1)], spans = closed ? n : n - 1;
  for (let i = 0; i < spans; i++) {
    let p1 = at(i), p2 = at(i + 1), p0 = p1[2] ? p1 : at(i - 1), p3 = p2[2] ? p2 : at(i + 2), len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), reach2 = (a, b) => Math.min(1, len / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1) * 1.6), k1 = reach2(p0, p2) / 6, k2 = reach2(p1, p3) / 6, c1 = [p1[0] + (p2[0] - p0[0]) * k1, p1[1] + (p2[1] - p0[1]) * k1], c2 = [p2[0] - (p3[0] - p1[0]) * k2, p2[1] - (p3[1] - p1[1]) * k2];
    for (let s = 0; s < steps; s++) {
      let t = s / steps, u = 1 - t;
      out2.push([
        u * u * u * p1[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p2[0],
        u * u * u * p1[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p2[1]
      ]);
    }
  }
  return closed || out2.push([points[n - 1][0], points[n - 1][1]]), { pts: out2, closed };
}
var blob = (points, opts = {}) => curve(points, { ...opts, closed: !0 });
function poly(points, { round = 0 } = {}) {
  if (checkPoints(points, "poly"), !round) return { pts: points.map((p) => [p[0], p[1]]), closed: !0 };
  let n = points.length, out2 = [];
  for (let i = 0; i < n; i++) {
    let a = points[(i + n - 1) % n], b = points[i], c = points[(i + 1) % n], la = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, lc = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1, ra = Math.min(round, la / 2) / la, rc = Math.min(round, lc / 2) / lc, s = [lerp(b[0], a[0], ra), lerp(b[1], a[1], ra)], e = [lerp(b[0], c[0], rc), lerp(b[1], c[1], rc)];
    for (let k = 0; k <= 6; k++) {
      let t = k / 6, u = 1 - t;
      out2.push([u * u * s[0] + 2 * u * t * b[0] + t * t * e[0], u * u * s[1] + 2 * u * t * b[1] + t * t * e[1]]);
    }
  }
  return { pts: out2, closed: !0 };
}
var rect = (x, y, w, h, opts) => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], opts), numbers = (who, values) => {
  for (let [k, v] of Object.entries(values)) Number.isFinite(v) || bad(who + ": " + k + " must be a number, got " + v);
};
function ellipse(cx, cy, rx, ry = rx, rotate = 0) {
  numbers("ellipse", { cx, cy, rx, ry, rotate });
  let n = Math.max(24, Math.ceil(Math.sqrt(Math.max(rx, ry)) * 6)), c = Math.cos(rotate), s = Math.sin(rotate), pts = [];
  for (let i = 0; i < n; i++) {
    let a = i / n * TAU, x = Math.cos(a) * rx, y = Math.sin(a) * ry;
    pts.push([cx + x * c - y * s, cy + x * s + y * c]);
  }
  return { pts, closed: !0 };
}
function arc(cx, cy, rx, ry, from, to) {
  let n = Math.max(12, Math.ceil(Math.abs(to - from) * 14)), pts = [];
  for (let i = 0; i <= n; i++) {
    let a = lerp(from, to, i / n);
    pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  return { pts, closed: !1 };
}
function ring(cx, cy, rx, ry, thickness, rotate = 0) {
  let inner2 = ry / rx, a = ellipse(cx, cy, rx, ry, rotate).pts, b = [...ellipse(cx, cy, rx - thickness, ry - thickness * inner2, rotate).pts].reverse();
  return { pts: [...a, a[0], b[b.length - 1], ...b], closed: !0 };
}
function face(corners2) {
  (!Array.isArray(corners2) || corners2.length !== 4) && bad("face: pass one list of four corners, from top left clockwise"), checkPoints(corners2, "face");
  let [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = corners2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, ax = x1 - x2, ay = y1 - y2, bx = x3 - x2, by = y3 - y2, d = ax * by - bx * ay;
  Math.abs(d) < 1e-9 && bad("face: corners lie on one line");
  let g = (sx * by - bx * sy) / d, h = (ax * sy - sx * ay) / d;
  return (u, v) => {
    let w = g * u + h * v + 1;
    return [((x1 - x0 + g * x1) * u + (x3 - x0 + h * x3) * v + x0) / w, ((y1 - y0 + g * y1) * u + (y3 - y0 + h * y3) * v + y0) / w];
  };
}
function camera({ px, py, scale, yaw = 0.6, pitch = 0.2, roll = 0, distance = 12 }) {
  numbers("camera", { px, py, scale, yaw, pitch, roll, distance });
  let cr = Math.cos(roll), sr = Math.sin(roll), cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  return (x, y, z) => {
    let rx = x * cy - z * sy, rz = x * sy + z * cy, up = y * cp - rz * sp, near = y * sp + rz * cp, k = scale * distance / Math.max(0.1, distance - near), u = rx * k, v = -up * k;
    return [px + u * cr - v * sr, py + u * sr + v * cr];
  };
}
function limb(spine, widths, { cap = 0.5 } = {}) {
  checkPoints(spine, "limb");
  let w = typeof widths == "number" ? spine.map(() => widths) : widths;
  w.length !== spine.length && bad("limb: " + spine.length + " spine points but " + w.length + " widths");
  let steps = 14, mid = curve(spine, { steps }).pts, left = [], right = [], spread = [], m = mid.length, normal2 = (i) => {
    let a = mid[Math.max(0, i - 1)], b = mid[Math.min(m - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
  };
  for (let i = 0; i < m; i++) {
    let f = i / (m - 1) * (w.length - 1), k = Math.min(w.length - 2, Math.floor(f)), t = f - k, hw = lerp(w[k], w[k + 1], t * t * (3 - 2 * t)) / 2, n = normal2(i);
    spread.push(hw * 2), left.push([mid[i][0] + n[0] * hw, mid[i][1] + n[1] * hw]), right.push([mid[i][0] - n[0] * hw, mid[i][1] - n[1] * hw]);
  }
  let round = (i, dir, hw) => {
    let n = normal2(i), tx = n[1] * dir, ty = -n[0] * dir, pts = [];
    for (let k = 1; k < 8; k++) {
      let a = k / 8 * Math.PI, c = Math.cos(a) * dir, s = Math.sin(a) * cap * 2;
      pts.push([mid[i][0] + (n[0] * c + tx * s) * hw, mid[i][1] + (n[1] * c + ty * s) * hw]);
    }
    return pts;
  }, end = round(m - 1, 1, w[w.length - 1] / 2), start = round(0, -1, w[0] / 2);
  return { pts: [...left, ...end, ...right.reverse(), ...start], closed: !0, spine: mid, spread };
}
function svg(d, { step = 4, closed = /z\s*$/i.test(d) } = {}) {
  let first = d.trim().match(/^[Mm][^Mm]*/);
  if (!first) return bad("svg: path must start with M");
  let el = document.createElementNS("http://www.w3.org/2000/svg", "path");
  el.setAttribute("d", first[0]);
  let len = el.getTotalLength();
  len || bad("svg: empty or invalid path: " + d.slice(0, 60));
  let n = Math.max(8, Math.ceil(len / step)), pts = [];
  for (let i = 0; i <= n - (closed ? 1 : 0); i++) {
    let p = el.getPointAtLength(i / n * len);
    pts.push([p.x, p.y]);
  }
  return { pts, closed };
}
function union(shapes, { smooth: smooth3 = 3, detail = 1e3, name = "" } = {}) {
  shapes.length || bad("union: no shapes given");
  let b = bounds2(shapes), k = Math.min(4, detail / Math.max(b.w, b.h, 1)), w = Math.ceil(b.w * k) + 6, h = Math.ceil(b.h * k) + 6, ctx = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: !0 });
  ctx.setTransform(k, 0, 0, k, 3 - b.x * k, 3 - b.y * k);
  for (let s of shapes)
    ctx.beginPath(), s.pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)), ctx.fill();
  let d = ctx.getImageData(0, 0, w, h).data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 127, seen = new Uint8Array(w * h), dirs = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]], best = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!on(x, y) || on(x - 1, y) || seen[y * w + x]) continue;
    let loop = [], cx = x, cy = y, from = 4;
    for (let guard = 0; guard < w * h; guard++) {
      loop.push([cx, cy]), seen[cy * w + cx] = 1;
      let turn = -1;
      for (let i = 1; i <= 8; i++) {
        let q = (from + i) % 8;
        if (on(cx + dirs[q][0], cy + dirs[q][1])) {
          turn = q;
          break;
        }
      }
      if (turn < 0 || (cx += dirs[turn][0], cy += dirs[turn][1], from = (turn + 4) % 8, cx === x && cy === y)) break;
    }
    loop.length > best.length && (best = loop);
  }
  {
    let edge = { pts: best.map(([x, y]) => [(x - 3) / k + b.x, (y - 3) / k + b.y]), closed: !0 }, slack = 3 / k;
    shapes.forEach((s, i) => {
      s.pts.filter((_, j) => j % 4 === 0).some(([x, y]) => inside(edge, x, y) || edge.pts.some((q) => Math.hypot(q[0] - x, q[1] - y) < slack)) || console.warn("union" + (name && " " + name) + ": shape " + i + " does not touch the largest piece and was left out (near " + Math.round(s.pts[0][0]) + "," + Math.round(s.pts[0][1]) + "); wash and contour it separately");
    });
  }
  let n = best.length, r = Math.max(1, Math.round(smooth3 * k)), pts = [];
  for (let i = 0; i < n; i += Math.max(1, Math.round(k * 1.5))) {
    let sx = 0, sy = 0;
    for (let j = -r; j <= r; j++) {
      let p = best[(i + j + n * 8) % n];
      sx += p[0], sy += p[1];
    }
    pts.push([(sx / (2 * r + 1) - 2.5) / k + b.x, (sy / (2 * r + 1) - 2.5) / k + b.y]);
  }
  return { pts, closed: !0 };
}
function place2(shape, { x = 0, y = 0, scale = 1, sx = scale, sy = scale, rotate = 0, ox = 0, oy = 0 } = {}) {
  if (Array.isArray(shape)) return shape.map((s2) => place2(s2, { x, y, sx, sy, rotate, ox, oy }));
  if (!shape.pts) return Object.fromEntries(Object.entries(shape).map(([k2, s2]) => [k2, place2(s2, { x, y, sx, sy, rotate, ox, oy })]));
  let c = Math.cos(rotate), s = Math.sin(rotate), move = ([px, py]) => {
    let dx = (px - ox) * sx, dy = (py - oy) * sy;
    return [ox + dx * c - dy * s + x, oy + dx * s + dy * c + y];
  }, moved = { closed: shape.closed, pts: shape.pts.map(move) }, k = Math.sqrt(Math.abs(sx * sy));
  return shape.spine ? { ...moved, spine: shape.spine.map(move), spread: shape.spread.map((w) => w * k) } : moved;
}
function bounds2(shapes) {
  let list = Array.isArray(shapes) ? shapes : [shapes], x0 = 1 / 0, y0 = 1 / 0, x1 = -1 / 0, y1 = -1 / 0;
  for (let s of list) for (let [x, y] of s.pts)
    x < x0 && (x0 = x), x > x1 && (x1 = x), y < y0 && (y0 = y), y > y1 && (y1 = y);
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
}
function inside(shape, x, y) {
  let hit = !1, p = shape.pts;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++)
    p[i][1] > y != p[j][1] > y && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0] && (hit = !hit);
  return hit;
}
function scatter(shape, count, { gap = 0, seed = "scatter", accept } = {}) {
  let rng = makeRng(seed), b = bounds2(shape), out2 = [];
  for (let tries = 0; out2.length < count && tries < count * 60; tries++) {
    let x = b.x + rng() * b.w, y = b.y + rng() * b.h;
    !inside(shape, x, y) || accept && !accept(x, y) || gap && out2.some((q) => Math.hypot(q[0] - x, q[1] - y) < gap) || out2.push([x, y]);
  }
  return out2;
}
function drift(shape, count, { spread = 0, seed = "drift" } = {}) {
  let rng = makeRng(seed), p = resample(shape, 4).pts, out2 = [];
  for (let i = 0; i < count; i++) {
    let q = p[Math.min(p.length - 1, Math.floor((i + rng()) / count * p.length))], a = rng() * TAU, r = spread * Math.sqrt(rng());
    out2.push([q[0] + Math.cos(a) * r, q[1] + Math.sin(a) * r]);
  }
  return out2;
}
function follow(lines) {
  let parts = [];
  for (let s of Array.isArray(lines) ? lines : [lines]) {
    let p = resample(s, 24).pts;
    for (let i = 1; i < p.length; i++) {
      let a = Math.atan2(p[i][1] - p[i - 1][1], p[i][0] - p[i - 1][0]);
      parts.push([(p[i][0] + p[i - 1][0]) / 2, (p[i][1] + p[i - 1][1]) / 2, Math.cos(2 * a), Math.sin(2 * a)]);
    }
  }
  return parts.length || bad("follow: expected at least one line of two points"), (x, y) => {
    let c = 0, q = 0;
    for (let [px, py, u, v] of parts) {
      let w = 1 / ((x - px) ** 2 + (y - py) ** 2 + 400) ** 1.5;
      c += u * w, q += v * w;
    }
    return Math.atan2(q, c) / 2;
  };
}
function resample(shape, step) {
  let src = shape.closed ? [...shape.pts, shape.pts[0]] : shape.pts, out2 = [[src[0][0], src[0][1]]], left = step;
  for (let i = 1; i < src.length; i++) {
    let [ax, ay] = src[i - 1], [bx, by] = src[i], len = Math.hypot(bx - ax, by - ay);
    for (; len >= left && len > 0; ) {
      let t = left / len;
      ax += (bx - ax) * t, ay += (by - ay) * t, out2.push([ax, ay]), len -= left, left = step;
    }
    left -= len;
    let next = src[i + 1] ?? (shape.closed ? src[1] : null);
    if (next && len > 0.05) {
      let px = bx - src[i - 1][0], py = by - src[i - 1][1], qx = next[0] - bx, qy = next[1] - by;
      Math.abs(Math.atan2(px * qy - py * qx, px * qx + py * qy)) > 0.6 && (i < src.length - 1 || !shape.closed) && (out2.push([bx, by]), left = step);
    }
  }
  return shape.closed || out2.push([src[src.length - 1][0], src[src.length - 1][1]]), { pts: out2.length > 2 ? out2 : src.map((p) => [p[0], p[1]]), closed: shape.closed };
}

// engine/src/marks.ts
function wander2(shape, amount, seed, du, step = 4) {
  if (!amount) return shape;
  let s = resample(shape, step * du), n = s.pts.length, len = n * step, slow = Math.max(3, Math.round(len / 90)), quick = Math.max(5, Math.round(len / 26)), p = s.closed, a = lineNoise(seed + "a", p ? slow : 0), b = lineNoise(seed + "b", p ? slow : 0), c = lineNoise(seed + "c", p ? quick : 0), d = lineNoise(seed + "d", p ? quick : 0);
  return { closed: s.closed, pts: s.pts.map(([x, y], i) => {
    let t = i / n;
    return [x + (a(t * slow) + 0.32 * c(t * quick)) * amount, y + (b(t * slow) + 0.32 * d(t * quick)) * amount];
  }) };
}
var lengths = (pts) => {
  let l = 0;
  return pts.map((p, i) => i ? l += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0);
};
function weigh(pts, width, pressure, taper, seed, du, lean = null, vary = 0.7, crayon = 0) {
  let at = lengths(pts), len = at[at.length - 1] || 1, swell = lineNoise(seed + "s"), push = lineNoise(seed + "p"), rng = makeRng(seed + "t"), inn = rng.range(0.35, 1), out2 = rng.range(0.6, 1.25), reach2 = Math.min(len * 0.45, width * 7), w = [], press = [];
  for (let i = 0; i < pts.length; i++) {
    let l = at[i], z = l / (95 * du), k = 1 - 0.14 * vary + vary * (0.74 * swell(z) + 0.3 * swell(z * 2.7 + 40)) + (lean ? lean(i) : 0), ends = Math.min(1, smoothstep(-0.3 * reach2, reach2 * inn, l) * 1.02) * Math.min(1, smoothstep(-0.12 * reach2, reach2 * out2, len - l) * 1.02), blunt = 0.42 + 0.3 * crayon, lift = crayon ? crayon * (0.34 * push(z * 0.8 + 90) + 0.2 * push(z * 3.1 + 170)) : 0;
    w.push(Math.max(0.05, width * clamp(k + lift * 0.5, 0.3, 1.8) * lerp(1, blunt + (1 - blunt) * ends, taper))), press.push(clamp(pressure * (0.96 + 0.16 * push(z * 1.4) + 0.1 * (k - 0.92) + lift) * lerp(1, 0.45 + 0.55 * ends, taper), 0, 1.25));
  }
  return { pts, width: w, press, tone: rng(), shade: rng.range(-0.12, 0.12) };
}
function strokePaths(shapes, { o, seed, du }) {
  let width = o.width, wobble = o.wobble, smudge = clamp(o.smudge ?? 0), crayon = clamp(((o.tooth ?? 0.7) - 0.3) / 0.35) * (1 - smudge), paths2 = [];
  return shapes.forEach((s, i) => {
    let first = paths2.length, id = seed + ":" + i, line = wander2(resample(s, 3 * du), wobble, id, du, 3).pts, pts = s.closed ? [...line, line[0]] : line, n = pts.length;
    paths2.push(weigh(pts, width, o.pressure ?? 0.85, o.taper ?? 0.7, id, du, null, (0.4 + 0.15 * crayon) * (1 - 0.65 * smudge), crayon));
    let rng = makeRng(id + "again"), long = n * 3;
    if (!(crayon < 0.4 || long < 190))
      for (let k = 0, times = Math.min(3, Math.round(long / 420 + rng() * 0.8)); k < times; k++) {
        let from = Math.floor(rng() * n * 0.7), to = Math.min(n, from + Math.floor(rng.range(70, 210) / 3)), dx = rng.range(-0.42, 0.42) * width, dy = rng.range(-0.42, 0.42) * width;
        to - from > 8 && paths2.push({ ...weigh(wander2({ closed: !1, pts: pts.slice(from, to).map(([x, y]) => [x + dx, y + dy]) }, wobble, id + "again" + k, du, 3).pts, width * rng.range(0.5, 0.85), (o.pressure ?? 0.85) * 0.9, 0.9, id + "again" + k, du, null, 1, crayon), over: { path: first, from: from / n, to: to / n } });
      }
  }), widen(paths2, width, seed, du);
}
function widen(paths2, width, seed, du) {
  let out2 = [], at = [];
  return paths2.forEach((p, i) => {
    let start = out2.length;
    at.push(start);
    let [first, ...rest] = passes(p.over ? { ...p, over: { ...p.over, path: at[p.over.path] } } : p, width, seed + i, du);
    out2.push(first, ...rest.map((q) => ({ ...q, over: { ...q.over, path: start } })));
  }), out2;
}
function passes(path, width, seed, du) {
  let n = Math.min(9, Math.round(width / (6.4 * du)));
  if (width < 13 * du || n < 2) return [path];
  let rng = makeRng(seed + "side"), { pts } = path, at = lengths(pts), len = at[at.length - 1], each = width / n * 1.45, body = lerp(0.9, 0.36, smoothstep(20, 60, width / du));
  return [{ ...path, press: path.press.map((p) => p * body) }, ...Array.from({ length: n }, (_, k) => {
    let off = ((k + 0.5) / n - 0.5) * (width - each * 0.3), lift = lineNoise(seed + "lift" + k), late = rng() * width * 0.9, early = rng() * width * 1.5, hard = rng.range(0.72, 1.16), out2 = { pts: [], width: [], press: [], tone: path.tone, shade: path.shade + rng.range(-0.05, 0.05), over: { path: 0, from: late / (len || 1), to: Math.max(0, 1 - early / (len || 1)) } }, line = out2.pts;
    for (let i = 0; i < pts.length; i++) {
      if (at[i] < late || at[i] > len - early) continue;
      let p = pts[Math.max(0, i - 1)], q = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, d = off + lift(at[i] / (46 * du)) * each * 0.55;
      line.push([pts[i][0] - (q[1] - p[1]) / l * d, pts[i][1] + (q[0] - p[0]) / l * d]), out2.width.push(each * clamp(path.width[i] / width, 0.4, 1.3)), out2.press.push(clamp(path.press[i] * hard * (1 + 0.4 * lift(at[i] / (70 * du) + 60)), 0, 1.25));
    }
    return out2;
  }).filter((p) => p.pts.length > 1)];
}
function corners(pts, closed) {
  let n = pts.length, turn = (i) => {
    if (!closed && (i < 3 || i > n - 4)) return 0;
    let a = pts[(i - 3 + n) % n], b = pts[i], c = pts[(i + 3) % n], ux = b[0] - a[0], uy = b[1] - a[1], vx = c[0] - b[0], vy = c[1] - b[1];
    return Math.abs(Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy));
  }, t = pts.map((_, i) => turn(i)), out2 = [];
  for (let i = 0; i < n; i++) t[i] > 0.75 && [-3, -2, -1, 1, 2, 3].every((d) => t[(i + d + n) % n] < t[i] || t[(i + d + n) % n] === t[i] && d > 0) && out2.push(i);
  return out2;
}
function contourPaths(shapes, { o, seed, du }) {
  let width = o.width * 1.4, slip = o.slip, overshoot = o.overshoot, breaks = o.breaks ?? 0.05, vary = o.vary ?? 0.75, passes2 = o.passes ?? 1, restate = slip > 0 && vary > 0.3, step = 3 * du, paths2 = [];
  return shapes.forEach((shape, index) => {
    for (let pass = 0; pass < passes2; pass++) {
      let id = seed + ":" + index + ":" + pass, rng = makeRng(id), dir = rng() * TAU, by = slip * rng.range(0.4, 0.9) * (1 + pass), line = wander2(shape, o.wobble * (1 + pass * 0.7), id, du, 3).pts, n = line.length, closed = shape.closed;
      if (n < 3) continue;
      let hard = corners(line, closed), cuts = [...hard];
      closed && !cuts.length && cuts.push(Math.floor(rng() * n)), closed || cuts.unshift(0);
      let parts = [];
      cuts.forEach((from, i) => {
        let last = i === cuts.length - 1, to = last ? closed ? cuts[0] + n : n - 1 : cuts[i + 1], long = (to - from) * step / (rng.range(330, 620) * du), k = Math.max(1, Math.round(long));
        for (let j = 0; j < k; j++) parts.push({ from: Math.round(lerp(from, to, j / k + (j ? rng.range(-0.12, 0.12) / k : 0))), to: Math.round(lerp(from, to, (j + 1) / k)) });
      });
      for (let [i, part2] of parts.entries()) {
        let at = (j) => line[closed ? (j % n + n) % n : clamp(j, 0, n - 1)], gap = (limit) => rng() < breaks * 3.2 ? -Math.round(rng.range(1.2, 4.5) * width / step) : Math.round(rng.range(0.1, 0.8) * limit / step), whole2 = parts.length === 1 && !closed, runIn = whole2 ? 0 : gap(overshoot * 0.7), runOut = whole2 ? 0 : gap(overshoot), a = part2.from - (runIn < 0 ? runIn : Math.min(1, runIn)), b = part2.to + (runOut < 0 ? runOut : 0);
        if (b - a < 2) continue;
        let ox = Math.cos(dir) * by + rng.range(-0.45, 0.45) * slip, oy = Math.sin(dir) * by + rng.range(-0.45, 0.45) * slip, pts = [];
        for (let j = a; j <= b; j++) {
          let p = at(j);
          pts.push([p[0] + ox, p[1] + oy]);
        }
        if (runOut > 0) {
          let corner = hard.includes((part2.to % n + n) % n), p = pts[pts.length - 1], q = pts[Math.max(0, pts.length - 4)], l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1;
          for (let j = 1; j <= (corner ? Math.min(runOut, 3) : runOut); j++) pts.push(corner ? [p[0] + (p[0] - q[0]) / l * j * step * 0.7, p[1] + (p[1] - q[1]) / l * j * step * 0.7] : ((r) => [r[0] + ox, r[1] + oy])(at(part2.to + j)));
        }
        let box = closed ? bounds2(shape) : null, lean = box ? (j) => {
          let p = pts[j];
          return 0.14 * ((p[1] - box.cy) / (box.h || 1) * 0.8 + (p[0] - box.cx) / (box.w || 1) * 0.35);
        } : null;
        if (paths2.push(weigh(pts, width * (pass ? 0.6 : 1), o.pressure ?? 0.95, 0.72, id + ":" + i, du, vary ? lean : null, vary)), restate && pts.length > 14 && rng() < 0.28) {
          let start = Math.floor(rng.range(0.05, 0.5) * pts.length), end = Math.min(pts.length, start + Math.floor(rng.range(0.3, 0.6) * pts.length)), dx = rng.range(-0.8, 0.8) * width, dy = rng.range(-0.8, 0.8) * width, again = pts.slice(start, end).map(([x, y], j, all) => [x + dx * (j / all.length), y + dy * (j / all.length)]);
          again.length > 6 && paths2.push({ ...weigh(again, width * 0.5, (o.pressure ?? 0.95) * 0.85, 0.9, id + ":r" + i, du, null, vary), over: { path: paths2.length - 1, from: start / pts.length, to: end / pts.length } });
        }
      }
    }
  }), paths2;
}
var crossings = (pts, y) => {
  let hits = [];
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    let p = pts[i], q = pts[j];
    p[1] > y != q[1] > y && hits.push((q[0] - p[0]) * (y - p[1]) / (q[1] - p[1]) + p[0]);
  }
  return hits.sort((a, b) => a - b);
}, turner = (angle) => {
  let c = Math.cos(angle), s = Math.sin(angle);
  return { to: ([x, y]) => [x * c + y * s, -x * s + y * c], back: ([x, y]) => [x * c - y * s, x * s + y * c] };
};
function hatchPaths(shapes, { o, seed, du }) {
  let width = o.width, spacing = o.spacing, overshoot = o.overshoot, rng = makeRng(seed), { angle = -0.9, pressure = 0.74, jitter = 0.35, bend: bend2 = 0.06, fade = 0.3, scribble = 0 } = o, paths2 = [], side = smoothstep(8, 16, width / du), add = (pts) => paths2.push(weigh(pts, width, pressure * lerp(rng.range(0.78, 1.14), rng.range(0.66, 1.05), side), 0.62, seed + ":" + paths2.length, du, null, 0.7, lerp(0.5, 1, side)));
  for (let shape of shapes) {
    if (o.flow) {
      flowPaths(shape, o.flow, spacing, fade, rng, du, add);
      continue;
    }
    let { to, back: back2 } = turner(angle), turned = shape.pts.map(to), b = bounds2({ pts: turned, closed: !0 }), carry = null, flip = !1;
    for (let y = b.y + spacing * rng(); y < b.y + b.h; y += spacing * (1 + (rng() - 0.5) * jitter * 1.6)) {
      let hits = crossings(turned, y);
      for (let i = 0; i + 1 < hits.length; i += 2) {
        let span2 = hits[i + 1] - hits[i];
        if (span2 < width * 0.6) continue;
        let x0 = hits[i] + (rng() - 0.6) * overshoot * 2 + span2 * fade * rng() * 0.45, x1 = hits[i + 1] - (rng() - 0.6) * overshoot * 2 - span2 * fade * rng() * 0.65;
        if (x1 - x0 < width) continue;
        let steps = Math.max(5, Math.ceil((x1 - x0) / (6 * du))), sag = (x1 - x0) * bend2 * (rng() * 1.5 - 0.35), tilt = (rng() - 0.5) * spacing * jitter * 2.6, shake = lineNoise(seed + "h" + paths2.length + ":" + i), pts = [];
        for (let k = 0; k <= steps; k++) {
          let t = k / steps, x = lerp(x0, x1, t);
          pts.push(back2([x, y + Math.sin(t * Math.PI) * sag + tilt * (t - 0.5) + shake((x - x0) / (55 * du)) * 1.6 * du]));
        }
        flip && pts.reverse();
        let joined = hits.length === 2 && rng() < scribble;
        if (carry) {
          let a = carry[carry.length - 1], z = pts[0], c = carry[Math.max(0, carry.length - 3)], l = Math.hypot(a[0] - c[0], a[1] - c[1]) || 1, r = spacing * 0.8, m = [(a[0] + z[0]) / 2 + (a[0] - c[0]) / l * r, (a[1] + z[1]) / 2 + (a[1] - c[1]) / l * r];
          for (let k = 1; k < 6; k++) {
            let t = k / 6, u = 1 - t;
            carry.push([u * u * a[0] + 2 * u * t * m[0] + t * t * z[0], u * u * a[1] + 2 * u * t * m[1] + t * t * z[1]]);
          }
          carry.push(...pts);
        } else carry = pts;
        flip = !flip, (!joined || carry.length > 900) && (add(carry), carry = null, scribble || (flip = !1));
      }
    }
    carry && add(carry);
  }
  return widen(paths2, width, seed, du);
}
function flowPaths(shape, flow, spacing, fade, rng, du, add) {
  let b = bounds2(shape), cell = spacing * 0.85, cols = Math.ceil(b.w / cell) + 1, taken = /* @__PURE__ */ new Set(), step = 4 * du, key = (x, y) => Math.floor((y - b.y) / cell) * cols + Math.floor((x - b.x) / cell), rows = /* @__PURE__ */ new Map(), has = (x, y) => {
    let r = Math.round(y / du);
    rows.has(r) || rows.set(r, crossings(shape.pts, r * du + 1e-4));
    let odd = !1;
    for (let h of rows.get(r)) {
      if (h > x) break;
      odd = !odd;
    }
    return odd;
  }, starts = [];
  for (let y = b.y + cell / 2; y < b.y + b.h; y += cell) for (let x = b.x + cell / 2; x < b.x + b.w; x += cell * 3) starts.push([x + (rng() - 0.5) * cell * 2.4, y + (rng() - 0.5) * cell]);
  for (let i = starts.length - 1; i > 0; i--) {
    let j = Math.floor(rng() * (i + 1));
    [starts[i], starts[j]] = [starts[j], starts[i]];
  }
  for (let start of starts) {
    if (!has(start[0], start[1]) || taken.has(key(start[0], start[1]))) continue;
    let half = (sign) => {
      let pts2 = [], [x, y] = start, shared = 0, limit = Math.max(b.w, b.h) / step * rng.range(1 - fade * 1.4, 1) * 0.6;
      for (let i = 0; i < limit; i++) {
        let a = flow(x, y);
        if (Number.isFinite(a) || bad("hatch: flow must return an angle in radians"), x += Math.cos(a) * step * sign, y += Math.sin(a) * step * sign, shared = taken.has(key(x, y)) ? shared + 1 : 0, !has(x, y) || shared * step > spacing * 5) break;
        pts2.push([x, y]);
      }
      return pts2;
    }, pts = [...half(-1).reverse(), start, ...half(1)];
    if (!(pts.length < 5)) {
      for (let p of pts) taken.add(key(p[0], p[1]));
      add(pts);
    }
  }
}
function washTouches(shapes, { o, seed, du }) {
  let rng = makeRng(seed + "touch"), mood = lineNoise(seed + "mood"), patches2 = o.patches ?? 0.4, colors = Array.isArray(o.color) ? o.color.length : 1, paths2 = [], paint = (pts, width, press) => {
    let p = weigh(pts, width, press, 0.12, seed + "t" + paths2.length, du, null, 0.35), m = pts[pts.length >> 1], u = (m[0] + m[1] * 0.35) / (150 * du), v = (m[1] - m[0] * 0.2) / (110 * du), field = 0.6 * mood(u + 3 * mood(v * 0.6 + 50)) + 0.6 * mood(v + 90), pick = Math.min(colors - 1, Math.floor(clamp(0.5 + field * 1.1 + rng.range(-0.2, 0.2)) * colors)), kin = 0.42 + 0.95 * mood(u * 1.9 + 300 + 2 * mood(v * 1.7 + 400)) + rng.range(-0.24, 0.24);
    p.tone = (pick * KIN + Math.floor(clamp(kin) * (KIN - 0.01))) / (colors * KIN - 1), p.shade = (mood(v * 1.3 + 200 + u * 0.4) * 0.3 + rng.range(-0.14, 0.14)) * lerp(0.45, 1, smoothstep(10, 50, width / du)), paths2.push(p);
  };
  for (let shape of shapes) {
    let limb2 = shape;
    if (limb2.spine && limb2.spread) {
      let wide = Math.max(...limb2.spread), len = lengths(limb2.spine).at(-1), n2 = wide < 14 * du ? 0 : Math.round(patches2 * clamp(len / wide, 1, 6) * 1.6);
      for (let i = 0; i < n2; i++) {
        let a = rng() * 0.6, z = Math.min(1, a + rng.range(0.3, 0.8)), side = rng.range(-0.3, 0.3), from = Math.floor(a * (limb2.spine.length - 1)), to2 = Math.ceil(z * (limb2.spine.length - 1)), pts = [];
        for (let k = from; k <= to2; k++) {
          let p = limb2.spine[k], q = limb2.spine[Math.min(limb2.spine.length - 1, k + 1)], r = limb2.spine[Math.max(0, k - 1)], l = Math.hypot(q[0] - r[0], q[1] - r[1]) || 1, w = limb2.spread[k] * side;
          pts.push([p[0] - (q[1] - r[1]) / l * w, p[1] + (q[0] - r[0]) / l * w]);
        }
        pts.length > 2 && paint(pts, wide * rng.range(0.35, 0.7), rng.range(0.4, 0.85));
      }
      continue;
    }
    let { to, back: back2 } = turner(o.angle ?? 0.12), turned = shape.pts.map(to), b = bounds2({ pts: turned, closed: !0 });
    if (Math.min(b.w, b.h) < 26 * du) continue;
    let base = clamp(Math.min(b.w, b.h) * 0.28, 9 * du, 96 * du), area2 = Math.abs(turned.reduce((s, p, i) => {
      let q = turned[(i + 1) % turned.length];
      return s + p[0] * q[1] - q[0] * p[1];
    }, 0)) / 2, n = Math.min(420, Math.round(patches2 * (area2 > 6e4 * du * du ? 4 : 6) * area2 / (base * base * 3.6))), flipped = turned.map(([x, y]) => [y, x]), edge = /* @__PURE__ */ new Map(), top = (x) => {
      let k = Math.round(x / (12 * du));
      if (!edge.has(k)) {
        let h = crossings(flipped, k * 12 * du + 1e-4);
        edge.set(k, h.length ? h[0] : null);
      }
      return edge.get(k);
    };
    for (let i = 0; i < n; i++) {
      let w = base * rng.range(0.45, 1.35), len = w * rng.range(1.9, 5), y = b.y + b.h * rng(), hits = crossings(turned, y);
      if (hits.length < 2) continue;
      let k = 2 * Math.floor(rng() * Math.floor(hits.length / 2)), mid = lerp(hits[k], hits[k + 1], rng()), first = top(mid), follow2 = first === null ? 0 : lerp(1, 0.25, clamp((y - first) / (b.h || 1))), sag = len * rng.range(-0.09, 0.09), steps = Math.max(6, Math.ceil(len / (4 * du))), pts = [];
      for (let j = 0; j <= steps; j++) {
        let t = j / steps, x = mid + (t - 0.5) * len, e = top(x);
        pts.push([x, y + Math.sin(t * Math.PI) * sag + (e === null || first === null ? 0 : clamp(e - first, -len * 0.4, len * 0.4) * follow2)]);
      }
      let slope = len / steps * 0.4;
      for (let j = 1; j < pts.length; j++) pts[j][1] = pts[j - 1][1] + clamp(pts[j][1] - pts[j - 1][1], -slope, slope);
      let lean = rng.range(-0.5, 0.5), lc = Math.cos(lean), ls = Math.sin(lean);
      for (let p of pts) {
        let px = p[0] - mid, py = p[1] - y;
        p[0] = mid + px * lc - py * ls, p[1] = y + px * ls + py * lc;
      }
      for (let pass = 0; pass < 24; pass++) for (let j = 1; j < pts.length - 1; j++) pts[j][1] = (pts[j - 1][1] + 2 * pts[j][1] + pts[j + 1][1]) / 4;
      if (o.flow) {
        let step = len / steps, go = (sign) => {
          let line = [], [px, py] = back2([mid, y]);
          for (let j = 0; j < steps / 2; j++) {
            let a = o.flow(px, py);
            Number.isFinite(a) || bad("wash: flow must return an angle in radians"), px += Math.cos(a) * step * sign, py += Math.sin(a) * step * sign, line.push([px, py]);
          }
          return line;
        };
        paint([...go(-1).reverse(), back2([mid, y]), ...go(1)], w, rng.range(0.55, 1));
        continue;
      }
      paint(pts.map(back2), w, rng.range(0.55, 1));
    }
  }
  return paths2;
}
function scumblePatches(shapes, { o, seed, du }) {
  let rng = makeRng(seed), colors = Array.isArray(o.color) ? o.color : [o.color], b = bounds2(shapes), { angle = -0.1, spread = 0.35, softness = 0.25, dry = 0.45, glaze = 0.12, crayon = 0.25, opacity = 0.92 } = o, rubs = [], size2 = o.size, out2 = [], [lo, hi] = typeof size2 == "number" ? [size2 * 0.45, size2 * 1.35] : size2, covered = shapes.reduce((sum, s) => sum + Math.abs(s.pts.reduce((a, p, i) => {
    let q = s.pts[(i + 1) % s.pts.length];
    return a + p[0] * q[1] - q[0] * p[1];
  }, 0)) / 2, 0), count = o.count ?? Math.min(90, Math.round(covered / (((lo + hi) / 2) ** 2 * 0.25) * 0.95)), steps = 9, foci = o.focus?.length ? o.focus : Array.from({ length: 2 }, () => [b.x + b.w * rng.range(0.1, 0.9), b.y + b.h * rng.range(0.15, 0.9)]), near = Math.sqrt(b.w * b.h) * 0.27;
  for (let tries = 0; out2.length < count && tries < count * 60; tries++) {
    let x = b.x + rng() * b.w, y = b.y + rng() * b.h;
    if (!shapes.some((s) => inside(s, x, y))) continue;
    let busy = Math.max(...foci.map((f) => Math.exp(-(((x - f[0]) ** 2 + (y - f[1]) ** 2) / near ** 2))));
    if (rng() > 0.14 + busy) continue;
    let long = lerp(lo, hi, rng() ** 1.4) * lerp(1.2, 0.75, busy), wide = long * rng.range(0.2, 0.52), turn = (typeof angle == "function" ? angle(x, y) : angle) + (rng() - 0.5) * 2 * spread, c = Math.cos(turn), q = Math.sin(turn), bow = (rng() - 0.5) * wide * 0.7, pts = [];
    Number.isFinite(turn) || bad("scumble: angle must give a number in radians");
    for (let i = 0; i < steps * 2; i++) {
      let top = i < steps, t = (top ? i : steps * 2 - 1 - i) / (steps - 1), half = wide / 2 * Math.sin(Math.PI * clamp(t * 0.86 + 0.08)) ** 0.55 * rng.range(0.86, 1.12), u = (t - 0.5) * long + (rng() - 0.5) * wide * 0.12, v = (top ? -half : half) + Math.sin(t * Math.PI) * bow;
      pts.push([x + u * c - v * q, y + u * q + v * c]);
    }
    let melt = rng() < softness, drag2 = !melt && rng() < dry, base = tint(rng.pick(colors), { l: busy * rng.range(-0.12, 0.07) });
    if (out2.push({ shape: blob(pts, { steps: 5 }), o: { color: [tint(base, { l: -0.045, h: -4 }), base, tint(base, { l: 0.04, h: 5 })], opacity: opacity * rng.range(0.7, 1), variation: 0.9, mottle: 0.75, patches: 0.35, pooling: melt ? 0 : rng.range(0, 0.35), wobble: 5 * du, rough: 0.55, soft: melt ? wide * rng.range(0.2, 0.42) : drag2 ? 0 : wide * rng.range(0.03, 0.12), dry: drag2 ? rng.range(0.3, 0.6) : 0.1, angle: turn, mode: rng() < glaze ? "glaze" : "gouache" } }), rng() < crayon * lerp(0.4, 2.2, busy)) {
      let up = rng() < 0.6, w = clamp(wide * 0.09, 4 * du, 10 * du), h = rng.range(0.22, 0.42), bar = [[-0.42, -h], [0.1, -h * 1.2], [0.46, -h * 0.5], [0.4, h], [-0.2, h * 1.1], [-0.5, h * 0.4]].map(([a, d]) => {
        let u = a * long, v = d * wide;
        return [x + u * c - v * q, y + u * q + v * c];
      });
      rubs.push({ shape: blob(bar, { steps: 4 }), o: { color: tint(rng.pick(colors), { l: up ? rng.range(0.07, 0.15) : -rng.range(0.07, 0.13), c: up ? 1.05 : 1 }), width: w, spacing: w * rng.range(0.9, 1.9), angle: turn, pressure: rng.range(0.42, 0.62), tooth: 0.86, bend: 0.1, jitter: 0.7, overshoot: long * 0.08 } });
    }
  }
  return { patches: out2, rubs };
}
function limbPaths(shapes, seed, du) {
  return shapes.every((s) => s.spine) ? shapes.map((s, i) => {
    let line = wander2({ pts: s.spine, closed: !1 }, 1.4 * du, seed + "l" + i, du), n = line.pts.length, rng = makeRng(seed + "l" + i), spread = (t) => {
      let f = t * (s.spread.length - 1), k = Math.floor(f);
      return lerp(s.spread[k], s.spread[Math.min(s.spread.length - 1, k + 1)], f - k);
    };
    return { pts: line.pts, width: line.pts.map((_, j) => spread(j / Math.max(1, n - 1)) * 1.12), press: line.pts.map(() => 1), tone: rng.range(0.25, 0.75), shade: rng.range(-0.1, 0.1) };
  }) : null;
}
function dabShapes(points, { o, seed, du }) {
  let rng = makeRng(seed), size2 = o.size, [lo, hi] = typeof size2 == "number" ? [size2 * 0.7, size2 * 1.2] : size2, squash = o.squash ?? 0.66, colors = Array.isArray(o.color) ? o.color.length : 1, groups = Array.from({ length: colors }, () => []);
  for (let [x, y] of points) {
    let r = lerp(lo, hi, rng() ** 1.3) / 2, turn = o.angle ?? rng() * TAU, flat = squash * rng.range(0.8, 1.2), tooth = o.tooth ?? 0.32, c = Math.cos(turn), s = Math.sin(turn), n = 6 + Math.floor(rng() * 3), loose = 0.1 + tooth * 0.75, first = rng() * TAU, knots = Array.from({ length: n }, (_, i) => {
      let t = first + (i + rng.range(-0.25, 0.25)) / n * TAU, k = r * 1.06 * (1 + rng.range(-loose, loose)), px = Math.cos(t) * k, py = Math.sin(t) * k * flat;
      return [x + px * c - py * s, y + px * s + py * c, rng() < tooth * 1.5 ? 1 : 0];
    }), pts = blob(knots, { steps: 5 }).pts, group = groups[Math.floor(rng() * colors)];
    if (group.push({ pts, closed: !0 }), r > 4 * du && rng() < tooth * 1.6) {
      let t = turn + (rng() < 0.5 ? 0 : Math.PI) + rng.range(-0.5, 0.5), d = r * rng.range(1.15, 1.6), q = r * rng.range(0.1, 0.22);
      group.push({ closed: !0, pts: Array.from({ length: 8 }, (_, i) => [x + Math.cos(t) * d + Math.cos(i / 8 * TAU) * q * 1.5, y + Math.sin(t) * d + Math.sin(i / 8 * TAU) * q]) });
    }
  }
  return groups;
}
function part(paths2, from, to) {
  let measured = paths2.map((p) => lengths(p.pts)), sizes = measured.map((l) => l[l.length - 1] ?? 0), total = paths2.reduce((s, p, i) => s + (p.over ? 0 : sizes[i]), 0), starts = [], before = 0;
  return paths2.map((p, i) => {
    let at = measured[i], length = sizes[i], o = p.over, start = o ? starts[o.path] + sizes[o.path] * o.from : before, long = o ? sizes[o.path] * (o.to - o.from) || 1 : length || 1, a = Math.max(0, (from * total - start) / long * length), b = Math.min(length, (to * total - start) / long * length);
    starts.push(start), o || (before += length);
    let out2 = { ...p, pts: [], width: [], press: [], whole: { at: [], length } };
    if (!(b > a)) return out2;
    let add = (l) => {
      let k = 1;
      for (; k < at.length - 1 && at[k] < l; ) k++;
      let t = clamp((l - at[k - 1]) / (at[k] - at[k - 1] || 1)), w = lerp(p.width[k - 1], p.width[k], t), tip = Math.min(a > 0 ? (l - a) / (w * 0.7) : 1, b < length ? (b - l) / (w * 0.7) : 1, 1);
      out2.pts.push([lerp(p.pts[k - 1][0], p.pts[k][0], t), lerp(p.pts[k - 1][1], p.pts[k][1], t)]), out2.width.push(w * Math.sqrt(Math.max(0.06, 1 - (1 - tip) ** 2))), out2.press.push(lerp(p.press[k - 1], p.press[k], t)), out2.whole.at.push(l);
    };
    add(a);
    for (let l of at) l > a && l < b && add(l);
    return add(b), out2;
  });
}
function ribbonMesh(paths2, scale, unit, origin, seed) {
  let count = 0;
  for (let p of paths2) p.pts.length > 1 && (count += p.pts.length);
  let vertices = new Float32Array(count * 2 * 11), indices = [], rng = makeRng(seed + "mesh"), v = 0;
  for (let p of paths2) {
    let n = p.pts.length;
    if (n < 2) {
      p.whole && (rng(), rng());
      continue;
    }
    let at = p.whole?.at ?? lengths(p.pts), k = scale / unit, total = (p.whole?.length ?? at[n - 1]) * k, sa = rng(), sb = rng();
    for (let i = 0; i < n; i++) {
      let from = Math.max(0, i - 1), to = Math.min(n - 1, i + 1);
      for (let reach2 = p.width[i] * 0.45; from > 0 && at[i] - at[from] < reach2; from--) ;
      for (let reach2 = p.width[i] * 0.45; to < n - 1 && at[to] - at[i] < reach2; to++) ;
      let a = p.pts[from], b = p.pts[to], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, half = Math.max(0.4, p.width[i] * scale / 2), wide = half + 0.8, x = p.pts[i][0] * scale + origin[0], y = p.pts[i][1] * scale + origin[1];
      for (let side of [-1, 1]) vertices.set([x + nx * wide * side, y + ny * wide * side, at[i] * k, total, side * wide / half, half / unit, p.press[i], p.tone, p.shade, sa, sb], (v + i * 2 + (side > 0 ? 1 : 0)) * 11);
      if (i) {
        let q = v + i * 2;
        indices.push(q - 2, q - 1, q, q, q - 1, q + 1);
      }
    }
    v += n * 2;
  }
  return { vertices, indices: new Uint32Array(indices) };
}

// engine/src/oil.ts
var BODY = 0.8, MOST = 9e3, span = (v) => typeof v == "number" ? [v * 0.7, v * 1.3] : v, areaOf = (s) => Math.abs(s.pts.reduce((a, p, i) => {
  let q = s.pts[(i + 1) % s.pts.length];
  return a + p[0] * q[1] - q[0] * p[1];
}, 0)) / 2;
function run(x, y, flow, step, half) {
  let go = (sign) => {
    let out2 = [];
    for (let i = 0, px = x, py = y; i < half; i++) {
      let a = flow(px, py), b = flow(px + Math.cos(a) * step * sign / 2, py + Math.sin(a) * step * sign / 2);
      Number.isFinite(b) || bad("oil: flow must return an angle in radians"), out2.push([px += Math.cos(b) * step * sign, py += Math.sin(b) * step * sign]);
    }
    return out2;
  };
  return [...go(-1).reverse(), [x, y], ...go(1)];
}
function oilStrokes(shapes, { o, seed, du }) {
  let rng = makeRng(seed + "oil"), mood = lineNoise(seed + "mood"), [w0, w1] = span(o.width), [l0, l1] = span(o.length), given = o.flow ?? 0, flow = typeof given == "function" ? given : () => given, cover = o.cover ?? 1, jitter = o.jitter ?? 0.18, vary = o.vary ?? 0.5, moving = o.phase !== void 0, travel2 = moving ? o.travel : 0, turns = o.turns ?? 2, load = o.load ?? 0.85, out2 = [];
  moving && !Number.isInteger(turns) && bad("oil: turns must be a whole number or the loop will not close, got " + turns);
  let list = typeof o.color == "function" ? null : Array.isArray(o.color) ? o.color : [o.color], labs = /* @__PURE__ */ new Map(), lab = (hex) => {
    let v = labs.get(hex);
    return v || labs.set(hex, v = toLab(hex)), v;
  }, add = (line, home, at, long, width, hue, r) => {
    let u = moving ? ((o.phase * turns + at) % 1 + 1) % 1 : 0.5, env = moving ? smoothstep(0, 0.2, u) * (1 - smoothstep(0.76, 1, u)) : 1, own = r(), tone = r(), warm = r(), one = r(), full2 = r();
    if (env < 0.03) return;
    let mid = (u - 0.5) * travel2, l = long * Math.sqrt(env), pts = line(mid - l / 2, mid + l / 2), n = pts.length - 1;
    if (n < 2) return;
    let c = pts[n >> 1], seen = list ? null : o.color(c[0], c[1]), some = list ?? (Array.isArray(seen) ? seen : [seen]), field = (home[0] + home[1] * 0.35) / (190 * du), pick = list ? clamp(0.5 + 0.62 * mood(field + 3 * mood(home[1] / (230 * du) + 50)) + (hue - 0.5) * 0.62) : hue, [L, a, b2] = lab(some[Math.min(some.length - 1, Math.floor(pick * some.length))]), k = 1 + (one - 0.5) * 0.3 * vary, turn = (warm - 0.5) * 0.3 * vary, q = Math.cos(turn), s = Math.sin(turn);
    out2.push({ pts, width: pts.map((_, i) => {
      let t = i / n;
      return width * Math.sqrt(env) * (0.86 + 0.14 * smoothstep(0, 0.2, t)) * (1 - 0.34 * smoothstep(0.55, 1, t));
    }), rgb: labToRgb([clamp(L + (tone - 0.5) * 0.15 * vary), (a * q - b2 * s) * k, (a * s + b2 * q) * k]), seed: own, load: clamp(load * lerp(0.72, 1.12, full2), 0, 1) });
  };
  for (let [n, shape] of shapes.entries()) {
    if (shape.closed) continue;
    let step = 5 * du, pts = resample(shape, step).pts, long = pts.length * step, pieces = Math.max(1, Math.round(long / ((l0 + l1) * 0.42))), ends = pts.length - 1;
    for (let i = 0; i < pieces; i++) {
      let id = makeRng(seed + n + "/" + i), each = long / pieces * (pieces > 1 ? id.range(1.05, 1.45) : 1), middle3 = (i + 0.5) / pieces * long + (pieces > 1 ? id.range(-0.12, 0.12) * each : 0), off = id.range(-0.14, 0.14) * w1;
      add((from, to) => {
        let m = Math.max(4, Math.min(40, Math.ceil((to - from) / step))), piece = [];
        for (let j = 0; j <= m; j++) {
          let f = (middle3 + lerp(from, to, j / m)) / step;
          if (f < 0 || f > ends) continue;
          let k = Math.min(ends - 1, Math.floor(f)), a = pts[k], b2 = pts[k + 1];
          piece.push([lerp(a[0], b2[0], f - k), lerp(a[1], b2[1], f - k) + off]);
        }
        return piece;
      }, pts[Math.min(ends, Math.floor(middle3 / step))], id(), each, id.range(w0, w1), id(), id);
    }
  }
  let closed = shapes.filter((s) => s.closed);
  if (!closed.length) return out2;
  let b = bounds2(closed), wide = (w0 + w1) / 2, mean = (l0 + l1) / 2, cell = Math.sqrt(wide * mean / (2.1 * Math.max(0.05, cover))), full = closed.reduce((s, q) => s + areaOf(q), 0) / (cell * cell);
  full > MOST && bad("oil: that is " + Math.round(full) + " strokes; the most is " + MOST + ". Give a larger width or length, a lower cover, or paint a smaller shape");
  let starts = [], cols = Math.ceil(b.w / cell), rows = Math.ceil(b.h / cell), near = wide * 0.45;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    let px = b.x + (x + rng()) * cell, py = b.y + (y + rng()) * cell;
    closed.some((s) => inside(s, px, py) || inside(s, px + near, py) || inside(s, px - near, py) || inside(s, px, py + near) || inside(s, px, py - near)) && starts.push([px, py, y * cols + x]);
  }
  for (let i = starts.length - 1; i > 0; i--) {
    let j = Math.floor(rng() * (i + 1));
    [starts[i], starts[j]] = [starts[j], starts[i]];
  }
  for (let [x, y, id] of starts) {
    let r = makeRng(seed + "s" + id), long = r.range(l0, l1), width = r.range(w0, w1), lean = r.range(-jitter, jitter), reach2 = long / 2 + travel2 / 2, half = Math.max(3, Math.min(26, Math.ceil(reach2 / Math.max(5 * du, long / 14)))), step = reach2 / half, path = null;
    add((from, to) => {
      path ??= run(x, y, lean ? (u, v) => flow(u, v) + lean : flow, step, half);
      let m = Math.max(4, Math.min(16, Math.ceil((to - from) / (6 * du))));
      return Array.from({ length: m + 1 }, (_, j) => {
        let f = clamp(lerp(from, to, j / m) / step + half, 0, half * 2), k = Math.min(half * 2 - 1, Math.floor(f)), a = path[k], c = path[k + 1];
        return [lerp(a[0], c[0], f - k), lerp(a[1], c[1], f - k)];
      });
    }, [x, y], r(), long, width, r(), r);
  }
  return out2;
}
function oilCoat(b, o, seed) {
  let spots = Array.from({ length: 9 }, (_, i) => [b.x + b.w * (i % 3 + 1) / 4, b.y + b.h * (Math.floor(i / 3) + 1) / 4]), given = typeof o.color == "function" ? spots.flatMap(([x, y]) => {
    let c = o.color(x, y);
    return Array.isArray(c) ? c : [c];
  }) : Array.isArray(o.color) ? o.color : [o.color], mean = given.map(toLab).reduce((s, c) => [s[0] + c[0] / given.length, s[1] + c[1] / given.length, s[2] + c[2] / given.length], [0, 0, 0]), side = Math.max(b.w, b.h) * 2;
  return [{ pts: Array.from({ length: 9 }, (_, i) => [b.cx + (i / 8 - 0.5) * side * 2.4, b.cy]), width: new Array(9).fill(side), rgb: labToRgb([mean[0] * 0.92, mean[1], mean[2]]), seed: makeRng(seed + "coat")(), load: 0.5 }];
}
function oilMesh(strokes, scale, unit, origin) {
  let count = strokes.reduce((n, s) => n + s.pts.length, 0), vertices = new Float32Array(count * 2 * 11), indices = new Uint32Array(Math.max(0, count - strokes.length) * 6), k = scale / unit, v = 0, o = 0;
  for (let { pts, width, rgb, seed, load } of strokes) {
    let n = pts.length, along = 0, total = 0;
    for (let i = 1; i < n; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    for (let i = 0; i < n; i++) {
      i && (along += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      let a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, half = Math.max(0.6, width[i] * scale / 2 / BODY), x = pts[i][0] * scale + origin[0], y = pts[i][1] * scale + origin[1];
      for (let side = -1; side < 2; side += 2) {
        let q = (v + i * 2 + (side > 0 ? 1 : 0)) * 11;
        vertices[q] = x + nx * half * side, vertices[q + 1] = y + ny * half * side, vertices[q + 2] = along * k, vertices[q + 3] = total * k, vertices[q + 4] = side, vertices[q + 5] = half / unit, vertices[q + 6] = rgb[0], vertices[q + 7] = rgb[1], vertices[q + 8] = rgb[2], vertices[q + 9] = seed, vertices[q + 10] = load;
      }
      if (i) {
        let q = v + i * 2;
        indices[o++] = q - 2, indices[o++] = q - 1, indices[o++] = q, indices[o++] = q, indices[o++] = q - 1, indices[o++] = q + 1;
      }
    }
    v += n * 2;
  }
  return { vertices, indices };
}
function currents({ base = 0, swirls = [], along = [], wave: wave2 = 0.35, size: size2 = 420, seed = "currents" } = {}) {
  let r = makeRng("currents/" + seed), waves = Array.from({ length: 4 }, (_, i) => {
    let a = r() * TAU, k = TAU / size2 * (0.6 + i * 0.45);
    return { x: Math.cos(a) * k, y: Math.sin(a) * k, at: r() * TAU, size: 1 / (1 + i * 0.6) };
  }), most = waves.reduce((s, w) => s + w.size, 0), lines = along.map(({ line, reach: reach2, pull = 1.6 }) => {
    let p = resample(line, Math.max(8, reach2 / 6)).pts;
    return p.length < 2 && bad("currents: a line needs two points"), { reach: reach2, pull, parts: p.slice(1).map((b, i) => {
      let a = p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (b[0] - a[0]) / l, (b[1] - a[1]) / l];
    }) };
  });
  for (let s of swirls) s.r > 0 || bad("currents: every swirl needs a radius r above 0");
  return (x, y) => {
    let a = (typeof base == "function" ? base(x, y) : base) + (wave2 ? wave2 * waves.reduce((s, w) => s + Math.sin(x * w.x + y * w.y + w.at) * w.size, 0) / most : 0), u = Math.cos(a), v = Math.sin(a);
    for (let { x: cx, y: cy, r: r2, turn = 1, draw: draw2 = 0.12, pull = 3 } of swirls) {
      let dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy) || 1e-6, w = pull * Math.exp(-((d / r2) ** 2) * 1.6);
      u += w * (-dy / d * turn - dx / d * draw2), v += w * (dx / d * turn - dy / d * draw2);
    }
    for (let { parts, reach: reach2, pull } of lines) {
      let near = 1 / 0, p = 1, q = 0;
      for (let [px, py, cu, cv] of parts) {
        let d = (x - px) ** 2 + (y - py) ** 2;
        d < near && (near = d, p = cu, q = cv);
      }
      let w = pull * Math.exp(-near / (reach2 * reach2));
      u += w * p, v += w * q;
    }
    return Math.atan2(v, u);
  };
}

// engine/src/surface.ts
var PLAIN = pigmentRamp("#ffffff"), COMMON = ["color", "opacity", "seed", "within", "without"], KNOWN = {
  wash: ["variation", "mottle", "patches", "pooling", "blooms", "wobble", "rough", "soft", "dry", "crumble", "angle", "mode", "wet", "flow", "family"],
  scumble: ["count", "size", "angle", "spread", "softness", "dry", "glaze", "crayon", "focus"],
  stroke: ["width", "pressure", "tooth", "smudge", "taper", "wobble", "from", "to"],
  contour: ["width", "vary", "halo", "pressure", "tooth", "taper", "wobble", "slip", "breaks", "overshoot", "passes", "from", "to"],
  hatch: ["width", "spacing", "angle", "pressure", "tooth", "overshoot", "jitter", "bend", "fade", "flow", "scribble", "smudge"],
  dabs: ["size", "squash", "angle", "tooth"],
  oil: ["width", "length", "flow", "cover", "ridge", "load", "dry", "jitter", "vary", "edge", "light", "under", "phase", "travel", "turns"]
}, SIZES = {
  wash: { wobble: 2.2, soft: 0 },
  stroke: { width: 6, wobble: 1.2 },
  contour: { width: 7.4 / 1.4, wobble: 2.4, slip: 2.2, overshoot: 22 },
  hatch: { width: 5, overshoot: 4 },
  dabs: {},
  scumble: {},
  oil: { travel: 70, edge: 4 }
}, SPANS = { dabs: [10, 20], scumble: [150, 420] }, OIL = { width: [11, 21], length: [56, 140] }, listOf = (shapes) => Array.isArray(shapes) ? shapes : [shapes];
function checkShapes(kind, shapes) {
  let list = listOf(shapes);
  list.length || bad(kind + ": no shape given");
  for (let s of list) {
    (!s || !Array.isArray(s.pts) || s.pts.length < 2) && bad(kind + ": expected a Shape, got " + JSON.stringify(s)?.slice(0, 80));
    for (let p of s.pts) (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) && bad(kind + ": a shape has a point that is not a finite number");
  }
  return list;
}
function checkOptions(kind, o) {
  (!o || typeof o != "object") && bad(kind + ": options are required");
  let known2 = [...COMMON, ...KNOWN[kind]];
  for (let [k, v] of Object.entries(o)) {
    if (!known2.includes(k)) throw new DaubwrightError("unknown-option", kind + ': unknown option "' + k + '". Options: ' + known2.join(", "));
    typeof v == "number" && !Number.isFinite(v) && k !== "seed" && bad(kind + ": " + k + " is not a finite number"), v !== void 0 && typeof v != "number" && !["color", "under", "seed", "within", "without", "mode", "flow", "focus", "size", "halo", ...kind === "oil" ? ["width", "length"] : [], ...kind === "scumble" ? ["angle"] : []].includes(k) && bad(kind + ": " + k + " must be a number");
  }
  if (o.color || bad(kind + ": color is required"), kind === "oil" && typeof o.color == "function") return;
  let colors = colorList(o.color);
  colors.length || bad(kind + ": color is an empty list"), colors.forEach(hexToRgb), "halo" in o && o.halo && hexToRgb(o.halo);
}
var clipsOf = (o) => {
  let out2 = [];
  if (o.within)
    if ("all" in o.within) for (let s of o.within.all) out2.push({ shapes: checkShapes("within", s), cut: !1 });
    else out2.push({ shapes: checkShapes("within", o.within), cut: !1 });
  return o.without && ("all" in o.without && bad("without: { all } works with within only"), out2.push({ shapes: checkShapes("without", o.without), cut: !0 })), out2;
}, PaintSurface = class {
  paperOf;
  area;
  get seed() {
    return this.paperOf.seed;
  }
  target;
  origin;
  space;
  ground;
  count = 0;
  marks = [];
  constructor(paper, area2, space, ground = null) {
    this.paperOf = paper, this.area = area2, this.space = space, this.ground = ground, this.origin = [-Math.round(area2.x * paper.scale), -Math.round(area2.y * paper.scale)], this.target = paper.painter.create(Math.max(1, Math.round(area2.w * paper.scale)), Math.max(1, Math.round(area2.h * paper.scale))), ground && this.blank();
  }
  blank() {
    let p = this.paperOf;
    this.ground ? p.painter.paper(this.target, { origin: this.origin, unit: p.unit, tooth: p.tooth, ramp: this.ground.ramp }) : p.painter.clear(this.target);
  }
  clear() {
    return this.paperOf.check(), this.marks = [], this.count = 0, this.blank(), this;
  }
  /** Paint everything again after the graphics context came back empty. */
  replay() {
    this.blank();
    for (let m of this.marks) m.kind === "paste" ? this.paperOf.painter.paste(this.target, m.data) : this.draw(m.kind, m.shapes, m.o, m.seed);
  }
  paste(source) {
    this.paperOf.check(), (source.width !== this.target.w || source.height !== this.target.h) && bad("paste: pixels are " + source.width + " x " + source.height + ", this surface is " + this.target.w + " x " + this.target.h);
    let data = new Uint8ClampedArray(source.data);
    return this.marks.push({ kind: "paste", data }), this.paperOf.painter.paste(this.target, data), this;
  }
  view(options) {
    return new View(this, options, this.paperOf.du);
  }
  wash(shapes, o) {
    return this.mark("wash", shapes, o);
  }
  scumble(shapes, o) {
    return this.mark("scumble", shapes, o);
  }
  stroke(shapes, o) {
    return this.mark("stroke", shapes, o);
  }
  contour(shapes, o) {
    return this.mark("contour", shapes, o);
  }
  hatch(shapes, o) {
    return this.mark("hatch", shapes, o);
  }
  dabs(points, o) {
    return this.mark("dabs", points, o);
  }
  oil(shapes, o) {
    return this.mark("oil", shapes, o);
  }
  mark(kind, shapes, given) {
    this.paperOf.check(), checkOptions(kind, given), kind !== "dabs" ? checkShapes(kind, shapes) : (!Array.isArray(shapes) || shapes.some((p) => !Number.isFinite(p?.[0]) || !Number.isFinite(p?.[1]))) && bad("dabs: expected a list of [x, y] points");
    let du = this.paperOf.du, o = { ...given };
    for (let k in SIZES[kind]) o[k] ??= SIZES[kind][k] * du;
    if (this.paperOf.flow && o.angle === void 0 && !o.flow && (kind === "wash" || kind === "hatch" || kind === "oil" ? o.flow = this.paperOf.flow : kind === "scumble" && (o.angle = this.paperOf.flow)), (kind === "hatch" || kind === "stroke") && (o.smudge ??= 0.25 * smoothstep(14, 40, o.width / du)), kind === "hatch" && (o.spacing ??= o.width * (1.3 - 0.35 * smoothstep(7, 18, o.width / du)), o.spacing > 0 || bad("hatch: spacing must be above 0")), kind === "oil") for (let k of ["width", "length"])
      o[k] ??= OIL[k].map((v) => v * du), (typeof o[k] == "number" ? [o[k]] : o[k]).some((v) => !(v > 0)) && bad("oil: " + k + " must be above 0");
    let span2 = SPANS[kind];
    span2 && (o.size ??= [span2[0] * du, span2[1] * du]), kind === "wash" && !["gouache", "glaze", "light", void 0].includes(o.mode) && bad('wash: mode is "gouache", "glaze" or "light"'), clipsOf(o);
    let page = globalThis;
    page.__daubwrightMarks = (page.__daubwrightMarks ?? 0) + 1;
    let seed = this.paperOf.seed + "/" + (o.seed !== void 0 ? "=" + o.seed + "/" + kind : this.space + "#" + this.count++);
    return this.marks.push({ kind, shapes, o, seed }), this.draw(kind, shapes, o, seed), this;
  }
  draw(kind, shapes, o, seed) {
    let du = this.paperOf.du, settled = { o, seed, du }, list = shapes;
    if (kind === "wash") this.drawWash(listOf(shapes), o, seed);
    else if (kind === "stroke") this.drawSticks(strokePaths(listOf(shapes), settled), o, o.tooth ?? 0.7, seed);
    else if (kind === "oil") this.drawOil(listOf(shapes), settled);
    else if (kind === "scumble") {
      let within = o.within ?? shapes, { patches: patches2, rubs } = scumblePatches(listOf(shapes), settled), clip = { within, ...o.without ? { without: o.without } : {} };
      patches2.forEach((p, i) => this.drawWash([p.shape], { ...p.o, ...clip }, seed + ":" + i)), rubs.forEach((r, i) => this.drawSticks(hatchPaths([r.shape], { o: r.o, seed: seed + ":rub" + i, du }), { color: r.o.color, ...clip }, r.o.tooth, seed + ":rub" + i));
    } else if (kind === "contour") {
      let list2 = listOf(shapes), color = colorList(o.color);
      o.halo && this.drawSticks(contourPaths(list2, { o: { ...o, width: o.width * 1.7, slip: o.slip * 1.6, breaks: 0.18, pressure: 0.8, passes: 1 }, seed: seed + ":halo", du }), { color: o.halo, opacity: 0.88, within: o.within, without: o.without, from: o.from, to: o.to }, 0.5, seed + ":halo"), this.drawSticks(contourPaths(list2, settled), { ...o, color: color.length > 1 ? color : [tint(color[0], { l: -0.09, c: 0.9 }), color[0], tint(color[0], { l: 0.07, c: 1.12 })] }, o.tooth ?? 0.34, seed);
    } else if (kind === "hatch") this.drawSticks(hatchPaths(listOf(shapes), settled), o, o.tooth ?? 0.62, seed);
    else if (list.length) {
      let tooth = o.tooth ?? 0.32;
      dabShapes(shapes, settled).forEach((group, i) => {
        let c = colorList(o.color)[i], grade = (s) => {
          let b = bounds2(s), least = Math.min(b.w, b.h);
          return least < 8 * du ? 2 : least < 21 * du ? 1 : 0;
        }, hand = makeRng(seed + ":rub" + i), rubbed = tooth > 0.2 ? group.filter((s) => grade(s) < 2 && hand() < 0.45) : [];
        rubbed.length && rubbed.flatMap((s) => {
          let b = bounds2(s), least = Math.min(b.w, b.h), long = Math.max(b.w, b.h), lean = (b.w > b.h ? 0 : Math.PI / 2) + hand.range(-0.6, 0.6);
          return Array.from({ length: hand() < 0.3 ? 2 : 1 }, (_, n) => {
            let l = long * hand.range(0.3, 0.55), x = b.cx + hand.range(-0.4, 0.4) * long, y = b.cy + hand.range(-0.35, 0.35) * least, a = lean + n * hand.range(-0.5, 0.5);
            return { closed: !1, pts: [[x - Math.cos(a) * l, y - Math.sin(a) * l], [x + hand.range(-1, 1) * du, y + hand.range(-2, 2) * du], [x + Math.cos(a) * l, y + Math.sin(a) * l]], width: least * hand.range(0.4, 0.75) };
          });
        }).forEach((q, n) => this.drawSticks(strokePaths([q], { o: { ...o, width: q.width, wobble: du, pressure: hand.range(0.55, 1) }, seed: seed + ":rub" + i + ":" + n, du }), { ...o, color: c, smudge: 0 }, 0.5 + tooth * 0.4, seed + ":rub" + i + ":" + n));
        for (let [k, set2] of [0, 1, 2].map((q) => group.filter((s) => grade(s) === q)).entries()) set2.length && this.drawWash(set2, { color: [tint(c, { l: -0.03 }), c, tint(c, { l: 0.025 })], opacity: o.opacity ?? hand.range(0.86, 1), variation: 0.7, mottle: 0.28, patches: 0, pooling: 0.05, wobble: k > 1 ? 0 : 0.5 * du, rough: k > 1 ? 0.05 : k ? 0.1 + tooth * 0.4 : 0.12 + tooth * 1.1, crumble: k ? 0 : tooth * 0.85, dry: 0, soft: 0, within: o.within, without: o.without }, seed + ":g" + i + ["", "s", "t"][k], !0);
      });
    }
  }
  boxOf(b, margin) {
    let k = this.paperOf.scale, [ox, oy] = this.origin, { w, h } = this.target, x = Math.max(0, Math.floor((b.x - margin) * k + ox)), y = Math.max(0, Math.floor((b.y - margin) * k + oy)), x1 = Math.min(w, Math.ceil((b.x + b.w + margin) * k + ox)), y1 = Math.min(h, Math.ceil((b.y + b.h + margin) * k + oy));
    return x1 > x && y1 > y ? { x, y, w: x1 - x, h: y1 - y } : null;
  }
  job(box, o, seed, opacity, ramp) {
    let p = this.paperOf, rng = makeRng(seed + "o");
    return { box, origin: this.origin, unit: p.unit, tooth: p.tooth, ramp, opacity: clamp(o.opacity ?? opacity), clip: rasterClip(clipsOf(o), box, this.origin, p.scale), offsets: [rng(), rng(), rng(), rng()] };
  }
  drawWash(shapes, o, seed, thick = !1) {
    let p = this.paperOf, du = p.du, dry = clamp(o.dry ?? 0), soft2 = o.soft ?? 0, glaze = o.mode === "glaze", light = o.mode === "light", relief = light ? 0 : thick ? 0.05 : 0.12, settled = { o, seed, du }, touches = dry > 0 && !glaze && !light && !soft2 ? limbPaths(shapes, seed, du) : null;
    if (touches) {
      this.drawBristles(touches, o, seed, dry, 0.98, null, 0);
      return;
    }
    let loose = shapes.map((s, i) => wander2(s, o.wobble ?? 0, seed + ":w" + i, du)), whole2 = bounds2(loose), box = this.boxOf(whole2, soft2 * 2.2 + 12 * du);
    if (!box) return;
    let unit = p.unit, mask = rasterMask(loose, box, this.origin, p.scale, Math.max(soft2 * p.scale, 2.4 * unit), 15 * unit), rng = makeRng(seed + "b"), b = bounds2(loose), size2 = Math.sqrt(b.w * b.h) / du, count = Math.round(o.blooms ?? 0), blooms = Array.from({ length: count }, () => [(b.x + rng() * b.w) / du, (b.y + rng() * b.h) / du, size2 * rng.range(0.1, 0.24), rng()]), job = this.job(box, o, seed, 0.96, pigmentRamp(o.color)), rough = o.rough ?? 0.35, patches2 = o.patches ?? 0.4;
    if (p.painter.wash(this.target, {
      ...job,
      mask,
      cloud: 1 / clamp(size2 * 1.7, 170, 1500),
      angle: o.angle ?? 0.12,
      variation: o.variation ?? 0.6,
      mottle: o.mottle ?? 0.5,
      patches: patches2,
      pooling: o.pooling ?? 0.4,
      rough,
      dry,
      wet: clamp(o.wet ?? 0),
      crumble: clamp(o.crumble ?? 0),
      relief,
      lose: thick ? 0 : clamp(rough * 1.6 - 0.75),
      soft: soft2 > 0,
      glaze,
      light,
      blooms
    }), glaze || light || soft2 > 45 * du || !patches2 || o.mottle === 0) return;
    let own = !soft2 && size2 < 430 && o.flow === p.flow, strokes = washTouches(loose.map((s, i) => "spine" in shapes[i] ? shapes[i] : s), own ? { ...settled, o: { ...o, flow: void 0 } } : settled);
    if (!strokes.length) return;
    let quiet = shapes.every((q) => "spine" in q) ? 0.45 : 1, reach2 = clamp(o.family ?? quiet * (0.14 + 0.86 * smoothstep(130, 480, size2))), ramp = pigmentRamp(family(o.color, reach2));
    this.drawBristles(strokes, o, seed, Math.max(0.08, dry), 0.94, soft2 ? null : { mask, box }, rough, soft2 ? this.job(this.boxOf(whole2, 170 * du), o, seed, 0.96, ramp) : { ...job, ramp });
  }
  drawBristles(paths2, o, seed, dry, opacity, inside3, rough, base) {
    let p = this.paperOf, box = base?.box ?? this.boxOf(bounds2(paths2.map((q) => ({ pts: q.pts, closed: !1 }))), Math.max(...paths2.flatMap((q) => q.width)) + 4 * p.du);
    if (!box) return;
    let job = base ?? this.job(box, o, seed, 0.96, pigmentRamp(o.color));
    p.painter.ribbons(this.target, { ...job, opacity: job.opacity * opacity, ...ribbonMesh(paths2, p.scale, p.unit, this.origin, seed), kind: "bristle", grain: dry, smudge: 0, mask: inside3?.mask ?? null, rough });
  }
  drawSticks(paths2, o, tooth, seed) {
    if (!paths2.length) return;
    let p = this.paperOf, box = this.boxOf(bounds2(paths2.map((q) => ({ pts: q.pts, closed: !1 }))), Math.max(...paths2.map((q) => Math.max(...q.width))) + 2 * p.du);
    if (!box) return;
    let { from = 0, to = 1 } = o, shown = from > 0 || to < 1 ? part(paths2, clamp(from), clamp(to)) : paths2;
    shown.every((q) => q.pts.length < 2) || p.painter.ribbons(this.target, { ...this.job(box, o, seed, 0.95, pigmentRamp(colorList(o.color).length > 1 ? o.color : [tint(colorList(o.color)[0], { l: -0.035, h: -5 }), colorList(o.color)[0], tint(colorList(o.color)[0], { l: 0.03, h: 5 })])), ...ribbonMesh(shown, p.scale, p.unit, this.origin, seed), kind: "stick", grain: clamp(tooth), smudge: clamp(o.smudge ?? 0), mask: null, rough: 0 });
  }
  drawOil(shapes, { o, seed, du }) {
    let p = this.paperOf, filled = shapes.filter((s) => s.closed), lines = shapes.filter((s) => !s.closed), a = o.light ?? -2.2, ridge = Math.max(0, o.ridge ?? 0.8), lay = (strokes, where, keep, high, dry) => {
      let box = strokes.length ? this.boxOf(where, 6 * du) : null;
      box && p.painter.ribbons(this.target, { ...this.job(box, keep, seed, 1, PLAIN), ...oilMesh(strokes, p.scale, p.unit, this.origin), kind: "oil", grain: clamp(dry), smudge: 0, mask: null, rough: 0, ridge: high, lamp: [Math.cos(a), Math.sin(a)] });
    };
    if (filled.length) {
      let b = bounds2(filled), keep = { ...o, within: { all: [filled.map((s, i) => wander2(s, o.edge ?? 0, seed + ":e" + i, du)), ...o.within ? "all" in o.within ? o.within.all : [o.within] : []] } };
      if (o.under ?? (o.cover ?? 1) >= 0.8) {
        let big = (v, k) => typeof v == "number" ? v * k : [v[0] * k, v[1] * k], quiet = { ...o, width: big(o.width, 2.3), length: big(o.length, 1.8), cover: 1.5, vary: (o.vary ?? 0.5) * 0.7, phase: void 0 };
        lay([...oilCoat(b, o, seed), ...oilStrokes(filled, { o: quiet, seed: seed + "under", du })], b, keep, ridge * 0.6, 0.05);
      }
      lay(oilStrokes(filled, { o, seed, du }), b, keep, ridge, o.dry ?? 0.18);
    }
    if (lines.length) {
      let strokes = oilStrokes(lines, { o, seed, du });
      strokes.length && lay(strokes, bounds2(strokes.map((s) => ({ pts: s.pts, closed: !1 }))), o, ridge, o.dry ?? 0.18);
    }
  }
  free() {
    this.marks = [], this.paperOf.painter.free(this.target);
  }
}, View = class _View {
  onto;
  at;
  k;
  du;
  frame;
  own;
  seed;
  count = 0;
  constructor(onto2, { within, seed, ...at }, du) {
    this.onto = onto2, this.at = at, this.du = du, this.k = Math.sqrt(Math.abs((at.sx ?? at.scale ?? 1) * (at.sy ?? at.scale ?? 1))), (!(this.k > 0) || !Number.isFinite(this.k)) && bad("view: scale must be a number other than 0"), this.frame = within ? this.move(within) : null, this.own = seed === void 0 ? null : String(seed), this.seed = onto2.seed + (this.own === null ? "" : "/" + this.own);
  }
  move(shapes) {
    return place2(checkShapes("view", shapes), this.at);
  }
  /** A direction field given in the view's coordinates, as seen by the surface behind it. */
  bent(field) {
    let at = this.at, turn = at.rotate ?? 0, sx = at.sx ?? at.scale ?? 1, sy = at.sy ?? at.scale ?? 1, back2 = this.back();
    return (x, y) => {
      let a = field(...back2(x, y));
      return Math.atan2(Math.sin(a) * sy, Math.cos(a) * sx) + turn;
    };
  }
  /** Where a point of the surface behind lies in the view's coordinates. */
  back() {
    let at = this.at, turn = at.rotate ?? 0, sx = at.sx ?? at.scale ?? 1, sy = at.sy ?? at.scale ?? 1, c = Math.cos(-turn), s = Math.sin(-turn), ox = at.ox ?? 0, oy = at.oy ?? 0;
    return (x, y) => {
      let dx = x - ox - (at.x ?? 0), dy = y - oy - (at.y ?? 0);
      return [(dx * c - dy * s) / sx + ox, (dx * s + dy * c) / sy + oy];
    };
  }
  set(kind, o) {
    checkOptions(kind, o);
    let { k, du, at } = this, out2 = { ...o }, turn = at.rotate ?? 0, sx = at.sx ?? at.scale ?? 1, sy = at.sy ?? at.scale ?? 1, mirrored = sx * sy < 0;
    for (let name in SIZES[kind]) out2[name] = (o[name] ?? SIZES[kind][name] * du) * k;
    if (kind === "hatch" && o.spacing !== void 0 && (out2.spacing = o.spacing * k), kind === "oil") {
      for (let name of ["width", "length"]) {
        let s = o[name] ?? OIL[name].map((v) => v * du);
        out2[name] = typeof s == "number" ? s * k : s.map((v) => v * k);
      }
      let f = o.flow ?? 0;
      if (out2.flow = this.bent(typeof f == "function" ? f : () => f), typeof o.color == "function") {
        let back2 = this.back();
        out2.color = (x, y) => o.color(...back2(x, y));
      }
    }
    let span2 = SPANS[kind];
    if (span2) {
      let s = o.size ?? [span2[0] * du, span2[1] * du];
      out2.size = typeof s == "number" ? s * k : [s[0] * k, s[1] * k];
    }
    if (typeof o.angle == "function") {
      let f = this.bent(o.angle);
      out2.angle = f;
    } else if (o.angle !== void 0 || kind !== "dabs" && kind !== "oil" && (turn || mirrored)) {
      let a = o.angle ?? (kind === "hatch" ? -0.9 : kind === "scumble" ? -0.1 : 0.12);
      out2.angle = (mirrored ? -a : a) + turn, (kind === "stroke" || kind === "contour") && delete out2.angle;
    }
    o.flow && kind !== "oil" && (out2.flow = this.bent(o.flow)), o.focus && (out2.focus = place2({ pts: o.focus.map((p) => [p[0], p[1]]), closed: !1 }, at).pts);
    let within = this.frame ? [[...this.frame]] : [];
    if (o.within)
      if ("all" in o.within) for (let s of o.within.all) within.push(this.move(s));
      else within.push(this.move(o.within));
    return within.length && (out2.within = { all: within }), o.without && (out2.without = this.move(o.without)), this.own !== null && (out2.seed = this.own + "/" + (o.seed ?? "#" + this.count++)), out2;
  }
  scumble(shapes, o) {
    let moved = this.move(shapes), set2 = this.set("scumble", o);
    return this.frame && !o.within && (set2.within = { all: [moved, this.frame] }), this.onto.scumble(moved, set2), this;
  }
  wash(shapes, o) {
    return this.onto.wash(this.move(shapes), this.set("wash", o)), this;
  }
  stroke(shapes, o) {
    return this.onto.stroke(this.move(shapes), this.set("stroke", o)), this;
  }
  contour(shapes, o) {
    return this.onto.contour(this.move(shapes), this.set("contour", o)), this;
  }
  hatch(shapes, o) {
    return this.onto.hatch(this.move(shapes), this.set("hatch", o)), this;
  }
  dabs(points, o) {
    return this.onto.dabs(points.length ? this.move({ pts: points.length > 1 ? points : [points[0], points[0]], closed: !1 })[0].pts.slice(0, points.length) : [], this.set("dabs", o)), this;
  }
  oil(shapes, o) {
    return this.onto.oil(this.move(shapes), this.set("oil", o)), this;
  }
  view(options) {
    return new _View(this, options, this.du);
  }
  clear() {
    return bad("view: clear the surface itself, not a view of it");
  }
};

// engine/src/tiles.ts
var TILE = 512, MASK = TILE - 1, N = TILE * TILE;
function white(seed) {
  let r = makeRng(seed), out2 = new Float32Array(N);
  for (let i = 0; i < N; i++) out2[i] = r();
  return out2;
}
function gauss(src, sx, sy) {
  let pass = (from, sigma, across) => {
    if (sigma <= 0) return from;
    if (sigma > 8) {
      let r2 = Math.round((Math.sqrt(4 * sigma * sigma + 1) - 1) / 2), step = across ? 1 : TILE, line = across ? TILE : 1, a = from;
      for (let go = 0; go < 3; go++) {
        let b = new Float32Array(N);
        for (let l = 0; l < TILE; l++) {
          let o = l * line, sum2 = 0;
          for (let i = -r2; i <= r2; i++) sum2 += a[o + (i & MASK) * step];
          for (let x = 0; x < TILE; x++)
            b[o + x * step] = sum2 / (2 * r2 + 1), sum2 += a[o + (x + r2 + 1 & MASK) * step] - a[o + (x - r2 & MASK) * step];
        }
        a = b;
      }
      return a;
    }
    let r = Math.min(255, Math.ceil(sigma * 2.6)), k = [], out2 = new Float32Array(N), sum = 0;
    for (let i = -r; i <= r; i++) {
      let v = Math.exp(-i * i / (2 * sigma * sigma));
      k.push(v), sum += v;
    }
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
      let v = 0;
      if (across) {
        let o = y * TILE;
        for (let i = -r; i <= r; i++) v += from[o + (x + i & MASK)] * k[i + r];
      } else for (let i = -r; i <= r; i++) v += from[(y + i & MASK) * TILE + x] * k[i + r];
      out2[y * TILE + x] = v / sum;
    }
    return out2;
  };
  return pass(pass(src, sx, !0), sy, !1);
}
function normal(src) {
  let m = 0, v = 0;
  for (let x of src) m += x;
  m /= N;
  for (let x of src) v += (x - m) ** 2;
  let d = Math.sqrt(v / N) || 1;
  return src.map((x) => (x - m) / d);
}
function blend(...parts) {
  let out2 = new Float32Array(N);
  for (let [t, k] of parts) for (let i = 0; i < N; i++) out2[i] += t[i] * k;
  return out2;
}
function level(src) {
  let n = normal(src), bins = 8192, count = new Float64Array(bins + 1), out2 = new Float32Array(N), at = (v) => Math.min(bins - 1e-3, Math.max(0, (v / 8 + 0.5) * bins));
  for (let v of n) count[Math.floor(at(v)) + 1] += 1 / N;
  for (let i = 1; i <= bins; i++) count[i] += count[i - 1];
  for (let i = 0; i < N; i++) {
    let p = at(n[i]), k = Math.floor(p);
    out2[i] = count[k] + (count[k + 1] - count[k]) * (p - k);
  }
  return out2;
}
function lumps(seed, cells) {
  let r = makeRng(seed), g = new Float32Array(cells * cells).map(() => r()), out2 = new Float32Array(N), f = cells / TILE, w = (t) => [(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t * t + 4) / 6, (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, t ** 3 / 6];
  for (let y = 0; y < TILE; y++) {
    let gy = y * f, y0 = Math.floor(gy), wy = w(gy - y0);
    for (let x = 0; x < TILE; x++) {
      let gx = x * f, x0 = Math.floor(gx), wx = w(gx - x0), v = 0;
      for (let j = 0; j < 4; j++) {
        let row = (y0 + j - 1 + cells) % cells * cells;
        for (let i = 0; i < 4; i++) v += g[row + (x0 + i - 1 + cells) % cells] * wx[i] * wy[j];
      }
      out2[y * TILE + x] = v;
    }
  }
  return normal(out2);
}
function octaves(seed, cells, count, gain) {
  return blend(...Array.from({ length: count }, (_, o) => [lumps(seed + o, Math.min(TILE / 2, cells << o)), gain ** o]));
}
var packed;
function tiles() {
  if (packed) return packed;
  let grain = white("tooth"), fine = normal(gauss(grain, 0.72, 0.72)), broad = gauss(grain, 2, 2), felt = normal(gauss(white("felt"), 5, 0.8)), weave = normal(gauss(white("weave"), 0.8, 5)), tooth = level(blend([normal(blend([fine, 1], [normal(broad), -0.6])), 1], [felt, 0.16], [weave, 0.16], [lumps("hollow", 52), 0.1])), cloud = level(octaves("cloud", 4, 5, 0.46)), grit = level(octaves("grit", 24, 4, 0.62)), hair = white("hair"), bristle = level(blend([normal(gauss(hair, 46, 0.9)), 1], [normal(gauss(white("clump"), 70, 3.4)), 0.85], [normal(gauss(white("skip"), 9, 0.8)), 0.35]));
  packed = new Float32Array(N * 4);
  for (let i = 0; i < N; i++)
    packed[i * 4] = tooth[i], packed[i * 4 + 1] = cloud[i], packed[i * 4 + 2] = grit[i], packed[i * 4 + 3] = bristle[i];
  return packed;
}

// engine/src/backend/cpu.ts
var BITS = TILE - 1, shine = (u, k) => Math.min(1, Math.max(u, 1e-3) ** (1 / (1 + 1.5 * k)) + k * 0.1 * (1 - u)), TOOTH = 0, CLOUD = 1, GRIT = 2, BRISTLE = 3, tile;
function T(u, v, channel) {
  let x = u * TILE - 0.5, y = v * TILE - 0.5, xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, x0 = (xi & BITS) * 4 + channel, x1 = (xi + 1 & BITS) * 4 + channel, r0 = (yi & BITS) * TILE * 4, r1 = (yi + 1 & BITS) * TILE * 4, a = tile[r0 + x0], b = tile[r0 + x1], c = tile[r1 + x0], d = tile[r1 + x1], top = a + (b - a) * fx;
  return top + (c + (d - c) * fx - top) * fy;
}
var smooth = (u, v) => (T(u - 0.017, v - 9e-3, CLOUD) + T(u + 9e-3, v - 0.017, CLOUD) + T(u + 0.017, v + 9e-3, CLOUD) + T(u - 9e-3, v + 0.017, CLOUD)) * 0.25, readAlpha = (canvas, box) => ({ data: canvas.getContext("2d").getImageData(0, 0, box.w, box.h).data, w: box.w, h: box.h, box });
function alphaAt(m, gx, gy) {
  let x = clamp(gx - m.box.x - 0.5, 0, m.w - 1), y = clamp(gy - m.box.y - 0.5, 0, m.h - 1), xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, x1 = Math.min(m.w - 1, xi + 1), y1 = Math.min(m.h - 1, yi + 1), d = m.data, a = d[(yi * m.w + xi) * 4 + 3], b = d[(yi * m.w + x1) * 4 + 3], c = d[(y1 * m.w + xi) * 4 + 3], e = d[(y1 * m.w + x1) * 4 + 3], top = a + (b - a) * fx;
  return (top + (c + (e - c) * fx - top) * fy) / 255;
}
function fieldAt(m, box, gx, gy, channel) {
  let x = clamp((gx - box.x) / box.w * m.fw - 0.5, 0, m.fw - 1), y = clamp((gy - box.y) / box.h * m.fh - 0.5, 0, m.fh - 1), xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, x1 = Math.min(m.fw - 1, xi + 1), y1 = Math.min(m.fh - 1, yi + 1), f = m.field, a = f[(yi * m.fw + xi) * 2 + channel], b = f[(yi * m.fw + x1) * 2 + channel], c = f[(y1 * m.fw + xi) * 2 + channel], d = f[(y1 * m.fw + x1) * 2 + channel], top = a + (b - a) * fx;
  return (top + (c + (d - c) * fx - top) * fy) / 255;
}
var col = new Float32Array(3);
function pigment(ramp, tone, shade) {
  let x = clamp(tone) * (RAMP - 1), y = clamp(shade * 0.5 + 0.5) * (SHADES - 1), xi = Math.min(RAMP - 2, Math.floor(x)), yi = Math.min(SHADES - 2, Math.floor(y)), fx = x - xi, fy = y - yi, o = (yi * RAMP + xi) * 4, q = o + RAMP * 4;
  for (let c = 0; c < 3; c++) {
    let a = ramp[o + c] + (ramp[o + 4 + c] - ramp[o + c]) * fx;
    col[c] = a + (ramp[q + c] + (ramp[q + 4 + c] - ramp[q + c]) * fx - a) * fy;
  }
}
var ks = (v) => {
  let r = clamp(v * v, 4e-3, 1);
  return (1 - r) * (1 - r) / (2 * r);
}, unks = (k) => Math.sqrt(1 + k - Math.sqrt(k * k + 2 * k)), CPUPainter = class {
  kind = "cpu";
  canvas;
  onRestore = null;
  out;
  constructor(canvas) {
    let ctx = canvas.getContext("2d");
    if (!ctx) throw new DaubwrightError("no-backend", "this canvas has no 2D context");
    this.canvas = canvas, this.out = ctx, tile = tiles();
  }
  create(w, h) {
    try {
      return { w, h, px: new Float32Array(w * h * 4), shown: null, dirty: !0 };
    } catch {
      throw new DaubwrightError("out-of-memory", "no memory for " + w + " x " + h + " pixels");
    }
  }
  free(target) {
    let t = target;
    t.px = new Float32Array(0), t.shown = null;
  }
  clear(target) {
    let t = target;
    t.px.fill(0), t.dirty = !0;
  }
  toothAt(job, qx, qy) {
    let k = job.tooth / TILE, x = qx * k, y = qy * k;
    return lerp(T(x, y, TOOTH), T(y * 0.731 + 0.21, x * 0.731 + 0.21, TOOTH), 0.28);
  }
  paper(target, job) {
    let t = target, px = t.px;
    for (let y = 0, o = 0; y < t.h; y++) for (let x = 0; x < t.w; x++, o += 4) {
      let qx = (x + 0.5 - job.origin[0]) / job.unit, qy = (y + 0.5 - job.origin[1]) / job.unit, h = this.toothAt(job, qx, qy), h2 = this.toothAt(job, qx + 1.6, qy + 1.6), c = T(qx * 11e-4 + 0.3, qy * 11e-4 + 0.3, CLOUD), c2 = T(qx * 7e-3, qy * 7e-3, GRIT);
      pigment(job.ramp, 0.2 + c * 0.6, (h - h2) * 0.07 + (c - 0.5) * 0.16 + (c2 - 0.5) * 0.1), px[o] = col[0], px[o + 1] = col[1], px[o + 2] = col[2], px[o + 3] = 1;
    }
    t.dirty = !0;
  }
  /** Coverage of the mask after its edge has been frayed by the paper. */
  masked(m, job, rough, gx, gy, qx, qy) {
    let [s0, s1, s2, s3] = job.offsets, u = qx * 55e-4, v = qy * 55e-4, u2 = qx * 9e-3 + s1, v2 = qy * 9e-3 + s2, k = job.tooth / TILE, dx = (T(u + s0, v + s1, GRIT) - 0.5) * 6 + (T(u2, v2, CLOUD) - 0.5) * 1.6 + (this.toothAt(job, qx, qy) - 0.5) * 1.5, dy = (T(u + s2 + 0.37, v + s3 + 0.37, GRIT) - 0.5) * 6 + (T(u2, v2, GRIT) - 0.5) * 1.6 + (T(qx * k, qy * k, GRIT) - 0.5) * 1.5;
    return alphaAt(m, gx + dx * rough * job.unit, gy + dy * rough * job.unit);
  }
  wash(target, job) {
    let t = target, { box, origin, unit, offsets: [s0, s1, s2, s3], cloud, mottle, patches: patches2, pooling, dry, wet, crumble, relief, soft: soft2, glaze, light, rough, variation } = job, px = t.px, W = t.w, mask = readAlpha(job.mask.canvas, box), clip = job.clip && readAlpha(job.clip, box), blooms = job.blooms.slice(0, 8), ca = Math.cos(job.angle), sa = Math.sin(job.angle), M = job.mask, under = glaze || light || wet > 0 ? new Float32Array(box.w * box.h * 4) : null;
    if (under) for (let y = 0; y < box.h; y++) under.set(px.subarray(((box.y + y) * W + box.x) * 4, ((box.y + y) * W + box.x + box.w) * 4), y * box.w * 4);
    for (let y = 0; y < box.h; y++) for (let x = 0; x < box.w; x++) {
      let gx = box.x + x + 0.5, gy = box.y + y + 0.5, narrow = fieldAt(M, box, gx, gy, 0), broad = fieldAt(M, box, gx, gy, 1);
      if (narrow <= 2e-3 && broad <= 2e-3) continue;
      let cut = clip ? alphaAt(clip, gx, gy) : 1;
      if (cut <= 0) continue;
      let qx = (gx - origin[0]) / unit, qy = (gy - origin[1]) / unit, tooth = this.toothAt(job, qx, qy), kx = qx * cloud, ky = qy * cloud, bx = (T(kx * 2.1 + s0, ky * 2.1 + s1, CLOUD) - 0.5) * 0.13 / cloud, by = (T(kx * 2.1 + s2, ky * 2.1 + s3, CLOUD) - 0.5) * 0.13 / cloud, wx = (qx + bx) * cloud, wy = (qy + by) * cloud, c1 = smooth(wx + s1, wy + s0), c2 = smooth(wx * 2.9 + s3, wy * 2.9 + s2), c3 = T(qx * 65e-4 + s2, qy * 65e-4 + s1, GRIT), hx = qx + bx * 0.07, hy = qy + by * 0.07, e;
      if (soft2) e = smoothstep(0.24, 0.76, narrow + (tooth - 0.5) * 0.2 + (c2 - 0.5) * 0.14 + (T((hx * ca + hy * sa) * 16e-4 + s3, (-hx * sa + hy * ca) * 17e-4 + s1, BRISTLE) - 0.5) * 0.3);
      else {
        let lose = smoothstep(0.44, 0.72, T(qx * 24e-4 + s3, qy * 24e-4 + s1, CLOUD)) * job.lose;
        e = this.masked(mask, job, rough, gx, gy, qx, qy), lose > 0 && (e = lerp(e, smoothstep(0.12, 0.88, broad + (c2 - 0.5) * 0.5 + (tooth - 0.5) * 0.12), lose));
      }
      if (e <= 3e-3) continue;
      let hair = 0.5 + (T((hx * ca + hy * sa) * 13e-4 + s0, (-hx * sa + hy * ca) * 21e-4 + s3, BRISTLE) - 0.5) * smoothstep(0.25, 0.8, T(kx * 1.9 + s2, ky * 1.9 + s0, CLOUD)), deep = soft2 ? 1 : broad, a = e;
      if (dry > 0) {
        let lack = dry * (0.35 + 0.75 * c2 + 0.45 * (1 - smoothstep(0.5, 1, deep)));
        a *= smoothstep(lack - 0.13, lack + 0.13, hair * 0.6 + tooth * 0.36 + 0.04);
      }
      crumble > 0 && (a *= smoothstep(-0.16, 0.12, (narrow - 0.5) * 2 - crumble * 1.5 * (tooth - 0.12)));
      let tone = 0.5 + (c1 - 0.5) * 1.5 * variation + (hair - 0.5) * 0.16 * mottle + (c2 - 0.5) * 0.5 * mottle, shade = ((c2 - 0.5) * 0.62 + (smooth(kx * 4.7 + s0, ky * 4.7 + s2) - 0.5) * 0.28 + (hair - 0.5) * 0.09 + (c3 - 0.5) * 0.1) * mottle + (tooth - 0.5) * (0.1 + 0.14 * mottle) + (T(qx * 0.017 + s0, qy * 0.017 + s3, GRIT) - 0.5) * 0.24 * mottle, pool2 = smooth(qx * 21e-4 + s0, qy * 21e-4 + s3) + (c3 - 0.5) * 0.07, bloom = smooth(qx * 29e-4 + s2, qy * 29e-4 + s1) + (c3 - 0.5) * 0.09;
      if (shade += mottle * (-0.34 * smoothstep(0.55, 0.72, pool2) - 0.08 * smoothstep(0.555, 0.585, pool2) * (1 - smoothstep(0.585, 0.66, pool2)) + 0.22 * smoothstep(0.57, 0.74, bloom) - 0.07 * smoothstep(0.545, 0.57, bloom) * (1 - smoothstep(0.57, 0.6, bloom))), patches2 > 0) {
        let p = c1 * 0.62 + c2 * 0.38 + (c3 - 0.5) * 0.035, lost = smoothstep(0.35, 0.65, T(kx * 1.3 + s3, ky * 1.3 + s0, CLOUD)), wa = lerp(0.02, 0.19, lost), wb = lerp(0.19, 0.02, lost), A = smoothstep(0.6 - wa, 0.6 + wa, p), B = 1 - smoothstep(0.37 - wb, 0.37 + wb, p);
        shade += patches2 * (-0.4 * A - 0.05 * (1 - lost) * A * Math.exp(-Math.max(p - 0.6, 0) / 0.016) + 0.32 * B - 0.04 * lost * B * Math.exp(-Math.max(0.37 - p, 0) / 0.014)), tone += patches2 * (0.42 * A - 0.36 * B);
      }
      for (let [cx, cy, r, w] of blooms) {
        let d = Math.hypot(qx - cx, qy - cy) / r + (T(qx * 4e-3 + w, qy * 4e-3 + w, CLOUD) - 0.5) * 0.55 + (T(qx * 0.013 + w, qy * 0.013 + w, GRIT) - 0.5) * 0.16;
        shade += 0.5 * (1 - smoothstep(0.45, 1, d)) - 0.42 * smoothstep(0.8, 0.97, d) * (1 - smoothstep(0.97, 1.03, d));
      }
      let dust = smoothstep(0.55, 0.8, T(qx * 31e-4 + s3, qy * 31e-4 + s0, CLOUD)) * mottle;
      if (shade += dust * (0.55 * smoothstep(0.975, 0.99, 1 - tooth) - 0.8 * smoothstep(0.972, 0.99, tooth)), pooling > 0 && !soft2 && (shade -= pooling * smoothstep(0.42, 0.66, T(qx * 23e-4 + s0, qy * 23e-4 + s2, CLOUD)) * (0.4 * (1 - smoothstep(0.55, 0.98, deep)) * c2 + 0.9 * (1 - smoothstep(0.62, 0.93, narrow)) * (0.3 + c3))), relief > 0) {
        let n = 2.2 * unit;
        shade += relief * 2.4 * (fieldAt(M, box, gx + n, gy + n, 0) - fieldAt(M, box, gx - n, gy - n, 0));
      }
      a *= job.opacity * (1 - mottle * (0.07 * smoothstep(0.55, 0.98, hair) + 0.05 * smoothstep(0.6, 0.95, c3))) * cut, pigment(job.ramp, tone, shade);
      let o = ((box.y + y) * W + box.x + x) * 4, i = (y * box.w + x) * 4, ua = px[o + 3];
      if (light) {
        for (let c = 0; c < 3; c++)
          px[o + c] = ua ? shine(under[i + c] / ua, col[c] * a) * ua : 0;
        continue;
      }
      if (glaze) {
        for (let c = 0; c < 3; c++) px[o + c] = under[i + c] * (1 - a + a * col[c]) + col[c] * a * (1 - ua);
        px[o + 3] = ua + a * (1 - ua);
        continue;
      }
      if (wet > 0) {
        let r = under[i], g = under[i + 1], b = under[i + 2], n = under[i + 3];
        for (let d of [-1, -2, 1]) {
          let j = (Math.trunc(clamp(y + 0.5 + d * sa * 11 * unit, 0, box.h - 1)) * box.w + Math.trunc(clamp(x + 0.5 + d * ca * 11 * unit, 0, box.w - 1))) * 4;
          r += under[j], g += under[j + 1], b += under[j + 2], n += under[j + 3];
        }
        if (n > 0.02) {
          let k = clamp(wet * 0.85 * (n * 0.25) * (0.35 + 0.9 * c2 + 0.4 * (hair - 0.5) + 1.5 * (1 - smoothstep(0.45, 0.95, broad))), 0, 0.92), below = [clamp(r / n), clamp(g / n), clamp(b / n)];
          for (let c = 0; c < 3; c++) col[c] = unks(lerp(ks(col[c]), ks(below[c]), k));
        }
      }
      for (let c = 0; c < 3; c++) px[o + c] = px[o + c] * (1 - a) + col[c] * a;
      px[o + 3] = ua + a * (1 - ua);
    }
    t.dirty = !0;
  }
  ribbons(target, job) {
    let t = target, { box, origin, unit, grain, smudge, vertices: V, indices: I } = job, px = t.px, stick = job.kind === "stick";
    if (job.kind === "oil") {
      this.oil(t, job);
      return;
    }
    let clip = job.clip && readAlpha(job.clip, box), mask = job.mask && readAlpha(job.mask.canvas, box), dryness = smoothstep(0.1, 0.7, grain), under = stick && grain > 0.45 ? new Float32Array(box.w * box.h * 4) : null;
    if (under) for (let y = 0; y < box.h; y++) under.set(px.subarray(((box.y + y) * t.w + box.x) * 4, ((box.y + y) * t.w + box.x + box.w) * 4), y * box.w * 4);
    let paint = (x, y, s, len, v, hw, press, vTone, vShade, sa, sb) => {
      let gx = x + 0.5, gy = y + 0.5, qx = (gx - origin[0]) / unit, qy = (gy - origin[1]) / unit, a, tone, shade, pick = 0;
      if (stick) {
        let cap = Math.max(0, 1 - Math.min(s, len - s) / Math.max(hw, 0.5)), d = Math.sqrt(v * v + cap * cap), k = dryness;
        if (d >= 1 + 1 / (hw * unit)) return;
        let broad = smoothstep(5, 13, hw), c = job.tooth * 0.42 / TILE, h = clamp(0.5 + (lerp(this.toothAt(job, qx * (0.86 + 0.26 * k), qy * (0.86 + 0.26 * k)), T(qy * c + 0.37, qx * c + 0.37, TOOTH), 0.16 * k) - 0.5) * (1 + 0.4 * k)), streak = T(s * 0.012 + sa, v * hw * 17e-4 + sb, BRISTLE) - 0.5, slow = T(s * 35e-4 + sb, v * hw * 12e-4 + sa, GRIT), tiny = Math.max(0, 0.5 - 0.6 * unit), edge = clamp(((1 - d) * hw - (1 - h) * (0.8 + 1.2 * k) * Math.min(1, hw * 0.4)) * unit * (0.5 + tiny) + 0.3 + 0.45 * tiny), p = press * (1 - 0.42 * d * d * k) + ((slow - 0.5) * 0.34 + (T(qx * 45e-4 + 0.13, qy * 45e-4 + 0.13, CLOUD) - 0.5) * 0.42) * k * (1 + 0.9 * broad), soft2 = 0.36 + 0.16 * broad, flecks = smoothstep(1 - p - soft2, 1 - p + soft2, h + streak * 0.2 * k) * lerp(1, smoothstep(0.12, 0.5, p), k), clog = smoothstep(0.66, 0.92, p), milk = smoothstep(0.5, 0.78, T(qy * 62e-4 + sa * 0.2 + 0.4, qx * 62e-4 + sb * 0.2 + 0.4, CLOUD)) * 0.42 * press * (1 - d * d), film2 = Math.max(Math.max(p, 0) * (0.66 - 0.16 * broad) * (1 - d * d) * lerp(1, 0.8 + 0.5 * smoothstep(0.75, 0.3, p), k), milk), solid = clamp(press * 1.1) * (0.84 + 0.16 * smoothstep(0, 0.5, h)), rubbed = 0.9 * Math.min(1, press * 1.25) * smoothstep(0, 0.7, 1 - d) * (0.5 + 0.5 * smoothstep(0.1, 0.9, h + streak * 0.5));
        a = lerp(lerp(solid, 1 - (1 - Math.max(flecks * lerp(0.9, 0.62, broad) * (0.62 + 0.38 * smoothstep(0.2, 0.7, T(qx * 0.019 + 0.6, qy * 0.019 + 0.6, GRIT))), clog * (0.97 - 0.08 * broad))) * (1 - film2), k) * edge, rubbed, smudge) * job.opacity, tone = vTone + (T(qx * 6e-3, qy * 6e-3, CLOUD) - 0.5) * 0.9, shade = vShade * (1 - 0.7 * k) + (h - 0.5) * lerp(0.3, 0.12, k) + (slow - 0.5) * lerp(0.5, 0.1, k), pick = 0.34 * k * (1 - flecks) * (0.4 + 1.2 * slow);
      } else {
        let tooth = this.toothAt(job, qx, qy), hair = T(s * 14e-4 + sa, v * hw * 15e-4 + sb, BRISTLE), clump = T(s * 7e-4 + sb, v * hw * 24e-4 + 0.5 + sa, CLOUD), blur = 0.09 * (sa * 7.13 % 1), side = Math.abs(v) + (clump - 0.5) * 0.34 + (hair - 0.5) * 0.1, end = Math.min(s, len - s) / Math.max(hw, 1), run2 = s / Math.max(len, 1), lack = grain * (0.3 + 0.55 * clump + 0.5 * run2);
        if (a = (1 - smoothstep(0.8 - blur, 0.8 + Math.max(0.05, 1.2 / (hw * unit)) + blur * 0.4, side)) * smoothstep(0, 0.26, end - hair * 0.2 - clump * 0.24 - 0.5 * v * v) * smoothstep(lack - 0.14, lack + 0.14, hair * 0.62 + tooth * 0.34 + 0.06) * press * (1 - 0.45 * run2 * run2) * job.opacity, a <= 3e-3) return;
        mask && (a *= this.masked(mask, job, job.rough, gx, gy, qx, qy)), tone = vTone + (clump - 0.5) * 0.18 + (hair - 0.5) * 0.05, shade = vShade + (hair - 0.5) * 0.08 - smoothstep(0.56, 0.76, side) * (1 - smoothstep(0.5, 0.9, grain)) * (1 - smoothstep(0, 0.2, blur)) * 0.24 + (tooth - 0.5) * 0.09;
      }
      if (clip && (a *= alphaAt(clip, gx, gy)), a <= 3e-3) return;
      if (pigment(job.ramp, tone, shade), under && pick > 0) {
        let r = 5 * unit, red = 0, green = 0, blue = 0, n = 0;
        for (let [dx, dy] of [[r, 0], [-r, 0], [0, r], [0, -r]]) {
          let j = (Math.trunc(clamp(gy + dy - box.y, 0, box.h - 1)) * box.w + Math.trunc(clamp(gx + dx - box.x, 0, box.w - 1))) * 4;
          red += under[j], green += under[j + 1], blue += under[j + 2], n += under[j + 3];
        }
        n > 0.02 && (col[0] = lerp(col[0], red / n, pick), col[1] = lerp(col[1], green / n, pick), col[2] = lerp(col[2], blue / n, pick));
      }
      let o = (y * t.w + x) * 4, keep = 1 - a;
      px[o] = px[o] * keep + col[0] * a, px[o + 1] = px[o + 1] * keep + col[1] * a, px[o + 2] = px[o + 2] * keep + col[2] * a, px[o + 3] = px[o + 3] * keep + a;
    };
    this.triangles(box, V, I, (x, y, at, a) => paint(x, y, at(2), at(3), at(4), at(5), at(6), at(7), at(8), V[a + 9], V[a + 10])), t.dirty = !0;
  }
  oil(t, job) {
    let { box, unit, grain, vertices: V, indices: I, ridge = 0, lamp = [0, 0] } = job, px = t.px, clip = job.clip && readAlpha(job.clip, box), height = (s, y, len, hw, p, q) => {
      let hair = T(s * 1e-3 + p, y * 21e-4 + q, BRISTLE), side = Math.abs(y) / hw, e = (len - s) / hw, lip = smoothstep(0.4, 0.72, side) * (1 - smoothstep(0.72, 0.86, side)), heap = (1 - smoothstep(0.15, 0.85, e)) * smoothstep(-0.05, 0.2, e);
      return (hair * 0.62 + lip * 0.42 + heap * 0.4 + (1 - side * side) * 0.34) * (1 - smoothstep(0.7, 0.9, side));
    };
    this.triangles(box, V, I, (x, y, at, a, tx, ty) => {
      let s = at(2), len = at(3), v = at(4), hw = at(5), seed = V[a + 9], load = V[a + 10], Y = v * hw, p = seed * 7.31 % 1, q = seed * 13.7 % 1, l = Math.max(Math.hypot(tx, ty), 1e-5), ux = tx / l, uy = ty / l, hair = T(s * 1e-3 + p, Y * 21e-4 + q, BRISTLE), clump = T(s * 16e-4 + q + 0.4, Y * 11e-4 + p + 0.4, CLOUD), run2 = s / Math.max(len, 1), aa = Math.max(0.05, 0.8 / (hw * unit)), side = Math.abs(v) / 0.8 + (clump - 0.5) * 0.34 + (hair - 0.5) * 0.1, k = 1 - smoothstep(1 - aa, 1 + aa, side);
      k *= smoothstep(0, 0.16, s / hw - 0.1 - 0.35 * v * v - (hair - 0.5) * 0.12) * smoothstep(0, 0.2, (len - s) / hw - hair * 0.34 - 0.4 * v * v);
      let lack = grain * (0.12 + 0.95 * run2 * run2 + 0.35 * (clump - 0.5));
      k *= smoothstep(lack - 0.12, lack + 0.1, hair * 0.86 + 0.12 * load);
      let d = Math.max(0.7, 1 / unit), h0 = height(s, Y, len, hw, p, q), up = ridge * load * Math.min(hw, 16) * 0.34 / d, ds = (height(s + d, Y, len, hw, p, q) - h0) * up, dy = (height(s, Y + d, len, hw, p, q) - h0) * up, sx = ux * ds - uy * dy, sy = uy * ds + ux * dy, lit = -(sx * lamp[0] + sy * lamp[1]) / Math.sqrt(1 + sx * sx + sy * sy), away = Math.max(0, -(-uy * lamp[0] + ux * lamp[1]) * Math.sign(v)), shade = 0.42 * Math.min(1, ridge) * load * away * (1 - smoothstep(0.96, 1.24, Math.abs(v) / 0.8)) * smoothstep(0.1, 0.6, s / hw) * smoothstep(0.1, 0.6, (len - s) / hw), seen = job.opacity * (clip ? alphaAt(clip, x + 0.5, y + 0.5) : 1), al = clamp(k) * seen, all = al + shade * seen * (1 - al);
      if (all <= 3e-3) return;
      let o = (y * t.w + x) * 4;
      for (let c = 0; c < 3; c++) {
        let base = at(6 + c), own = clamp(base + base * ((hair - 0.5) * 0.2 + (clump - 0.5) * 0.1) + [0.03, 4e-3, -0.034][c] * (clump - 0.5));
        px[o + c] = px[o + c] * (1 - all) + (lit < 0 ? own * (1 + lit * 0.62) : lerp(own, [1, 0.985, 0.95][c], lit * 0.3 + 0.42 * lit ** 5)) * al;
      }
      px[o + 3] = px[o + 3] * (1 - all) + all;
    }), t.dirty = !0;
  }
  /** Every pixel of every triangle, once: `at` reads a value there, a is the first corner, and the last two say which way the stroke runs. */
  triangles(box, V, I, paint) {
    let F = 11;
    for (let i = 0; i < I.length; i += 3) {
      let a = I[i] * F, b = I[i + 1] * F, c = I[i + 2] * F, ax = V[a], ay = V[a + 1], area2 = (V[b] - ax) * (V[c + 1] - ay) - (V[c] - ax) * (V[b + 1] - ay);
      if (!area2) continue;
      if (area2 < 0) {
        let q2 = b;
        b = c, c = q2, area2 = -area2;
      }
      let bx = V[b], by = V[b + 1], cx = V[c], cy = V[c + 1], x0 = Math.max(box.x, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(box.x + box.w - 1, Math.ceil(Math.max(ax, bx, cx))), y0 = Math.max(box.y, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(box.y + box.h - 1, Math.ceil(Math.max(ay, by, cy))), owns = (px0, py0, px1, py1) => py0 === py1 ? px1 > px0 : py1 < py0, p = V[b + 2] - V[a + 2], q = V[c + 2] - V[a + 2], tx = (p * (cy - ay) - q * (by - ay)) / area2, ty = (q * (bx - ax) - p * (cx - ax)) / area2, ab = owns(ax, ay, bx, by), bc = owns(bx, by, cx, cy), ca = owns(cx, cy, ax, ay);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        let gx = x + 0.5, gy = y + 0.5, wc = (bx - ax) * (gy - ay) - (gx - ax) * (by - ay), wa = (cx - bx) * (gy - by) - (gx - bx) * (cy - by), wb = (ax - cx) * (gy - cy) - (gx - cx) * (ay - cy);
        if (wa < 0 || wb < 0 || wc < 0 || wc === 0 && !ab || wa === 0 && !bc || wb === 0 && !ca) continue;
        let ka = wa / area2, kb = wb / area2, kc = wc / area2;
        paint(x, y, (n) => V[a + n] * ka + V[b + n] * kb + V[c + n] * kc, a, tx, ty);
      }
    }
  }
  paste(target, data) {
    let t = target, px = t.px;
    for (let i = 0; i < data.length; i += 4) {
      let a = data[i + 3] / 255;
      if (a) {
        for (let c = 0; c < 3; c++) px[i + c] = px[i + c] * (1 - a) + data[i + c] / 255 * a;
        px[i + 3] = px[i + 3] * (1 - a) + a;
      }
    }
    t.dirty = !0;
  }
  show(target, source) {
    let t = target, ctx = canvas2d(t.w, t.h);
    ctx.drawImage(source, 0, 0, t.w, t.h), t.px.fill(0), this.paste(t, ctx.getImageData(0, 0, t.w, t.h).data);
  }
  read(target, box = { x: 0, y: 0, w: target.w, h: target.h }) {
    let t = target, out2 = new Uint8ClampedArray(box.w * box.h * 4);
    for (let y = 0; y < box.h; y++) for (let x = 0; x < box.w; x++) {
      let o = ((box.y + y) * t.w + box.x + x) * 4, i = (y * box.w + x) * 4, a = t.px[o + 3];
      a <= 0 || (out2[i] = t.px[o] / a * 255, out2[i + 1] = t.px[o + 1] / a * 255, out2[i + 2] = t.px[o + 2] / a * 255, out2[i + 3] = a * 255);
    }
    return out2;
  }
  lit = null;
  present(draws) {
    let ctx = this.out;
    ctx.setTransform(1, 0, 0, 1, 0, 0), ctx.globalAlpha = 1, ctx.fillStyle = "#000", ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    for (let d of draws) {
      let t = d.target;
      if ((t.dirty || !t.shown) && (t.shown ??= new OffscreenCanvas(t.w, t.h).getContext("2d"), t.shown.putImageData(new ImageData(this.read(t), t.w, t.h), 0, 0), t.dirty = !1), d.light) {
        let { width: W, height: H } = this.canvas, [a, b, c, e, f, g] = d.matrix, xs = [f, f + a * t.w, f + c * t.h, f + a * t.w + c * t.h], ys = [g, g + b * t.w, g + e * t.h, g + b * t.w + e * t.h], x = Math.max(0, Math.floor(Math.min(...xs))), y = Math.max(0, Math.floor(Math.min(...ys))), w = Math.min(W, Math.ceil(Math.max(...xs))) - x, h = Math.min(H, Math.ceil(Math.max(...ys))) - y;
        if (w <= 0 || h <= 0) continue;
        let lit = this.lit ??= new OffscreenCanvas(W, H).getContext("2d", { willReadFrequently: !0 });
        lit.setTransform(1, 0, 0, 1, 0, 0), lit.globalAlpha = 1, lit.fillStyle = "#000", lit.fillRect(x, y, w, h), lit.setTransform(a, b, c, e, f, g), lit.globalAlpha = d.opacity, lit.drawImage(t.shown.canvas, 0, 0);
        let k = lit.getImageData(x, y, w, h).data, under = ctx.getImageData(x, y, w, h), u = under.data;
        for (let i = 0; i < u.length; i++) i % 4 < 3 && k[i] && (u[i] = shine(u[i] / 255, k[i] / 255) * 255);
        ctx.putImageData(under, x, y);
        continue;
      }
      ctx.setTransform(...d.matrix), ctx.globalAlpha = d.opacity, ctx.drawImage(t.shown.canvas, 0, 0);
    }
  }
  dispose() {
  }
};

// engine/src/backend/shaders.ts
var HEAD = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D uTile; uniform sampler2D uRamp;
uniform vec2 uOrigin; uniform float uUnit; uniform float uTooth; uniform vec4 uSeed;
out vec4 outColor;
vec4 T(vec2 p){ return textureLod(uTile, p, 0.0); }
vec3 pigment(float tone, float shade){
  return textureLod(uRamp, vec2((clamp(tone,0.,1.)*63.+.5)/64., (clamp(shade*.5+.5,0.,1.)*32.+.5)/33.), 0.0).rgb;
}
vec4 paperAt(vec2 q){ vec2 p = q*uTooth/512.; vec4 a = T(p); a.r = mix(a.r, T(p.yx*.731+.21).r, .28); return a; }
`, MASKED = `
uniform sampler2D uMask; uniform sampler2D uField; uniform vec4 uBox; uniform float uRough;
vec2 frayed(vec2 q){
  vec2 a = T(q*.0055+uSeed.xy).ba, b = T(q*.0055+uSeed.zw+.37).ba, c = T(q*.009+uSeed.yz).gb;
  vec4 p = paperAt(q);
  return (vec2(a.x,b.x)-.5)*uRough*6. + (c-.5)*uRough*1.6 + (p.rb-.5)*uRough*1.5;
}
float inMask(vec2 g, vec2 q){ return textureLod(uMask, (g+frayed(q)*uUnit-uBox.xy)/uBox.zw, 0.0).a; }
vec2 fieldAt(vec2 g){ return textureLod(uField, (g-uBox.xy)/uBox.zw, 0.0).rg; }
`, SHINE = `
vec3 shine(vec3 u, vec3 k){ return min(pow(max(u, vec3(.001)), 1./(1.+1.5*k))+k*.1*(1.-u), vec3(1.)); }
`, CLIP = `
uniform sampler2D uClip; uniform vec4 uClipBox; uniform float uHasClip;
float clipAt(vec2 g){ return uHasClip>.5 ? textureLod(uClip, (g-uClipBox.xy)/uClipBox.zw, 0.0).a : 1.; }
`, QUAD_VS = `#version 300 es
uniform vec4 uRect; uniform vec2 uSize;
void main(){ vec2 c = vec2(gl_VertexID&1, gl_VertexID>>1); vec2 p = uRect.xy + c*uRect.zw; gl_Position = vec4(p/uSize*2.-1., 0., 1.); }`, PAPER_FS = HEAD + `
void main(){
  vec2 q = (gl_FragCoord.xy-uOrigin)/uUnit;
  float h = paperAt(q).r, h2 = paperAt(q+vec2(1.6,1.6)).r, c = T(q*.0011+.3).g, c2 = T(q*.007).b;
  outColor = vec4(pigment(.2+c*.6, (h-h2)*.07+(c-.5)*.16+(c2-.5)*.1), 1.);
}`, WASH_FS = HEAD + SHINE + MASKED + CLIP + `
uniform sampler2D uUnder;
uniform float uOpacity, uCloud, uVariation, uMottle, uPatches, uPooling, uDry, uWet, uRelief, uSoft, uGlaze, uLight, uLose, uCrumble;
uniform vec2 uAngle; uniform vec4 uBlooms[8]; uniform int uBloomCount;
float smoothed(vec2 p){ return (T(p+vec2(-.017,-.009)).g+T(p+vec2(.009,-.017)).g+T(p+vec2(.017,.009)).g+T(p+vec2(-.009,.017)).g)*.25; }
float ks(float r){ r = clamp(r*r, .004, 1.); return (1.-r)*(1.-r)/(2.*r); }
float unks(float k){ return sqrt(1.+k-sqrt(k*k+2.*k)); }
vec3 blendWet(vec3 a, vec3 b, float t){ return vec3(unks(mix(ks(a.r),ks(b.r),t)), unks(mix(ks(a.g),ks(b.g),t)), unks(mix(ks(a.b),ks(b.b),t))); }
void main(){
  vec2 g = gl_FragCoord.xy, q = (g-uOrigin)/uUnit;
  vec2 f = fieldAt(g);
  if (f.g <= .002 && f.r <= .002) discard;
  vec4 paper = paperAt(q);
  vec2 bend = (vec2(T(q*uCloud*2.1+uSeed.xy).g, T(q*uCloud*2.1+uSeed.zw).g)-.5)*(.13/uCloud);
  vec2 w = q+bend;
  float c1 = smoothed(w*uCloud+uSeed.yx), c2 = smoothed(w*uCloud*2.9+uSeed.wz), c3 = T(q*.0065+uSeed.zy).b;
  vec2 y = q+bend*.07, r = vec2(y.x*uAngle.x+y.y*uAngle.y, -y.x*uAngle.y+y.y*uAngle.x);
  float hair = .5+(T(vec2(r.x*.0013, r.y*.0021)+uSeed.xw).a-.5)*smoothstep(.25,.8,T(q*uCloud*1.9+uSeed.zx).g);
  float e = uSoft>.5 ? smoothstep(.24,.76, f.r+(paper.r-.5)*.2+(c2-.5)*.14+(T(vec2(r.x*.0016, r.y*.0017)+uSeed.wy).a-.5)*.3) : mix(inMask(g,q), smoothstep(.12,.88,f.g+(c2-.5)*.5+(paper.r-.5)*.12), smoothstep(.44,.72, T(q*.0024+uSeed.wy).g)*uLose);
  float a = e;
  if (a <= .003) discard;
  float deep = uSoft>.5 ? 1. : f.g;
  if (uDry>0.) { float lack = uDry*(.35+.75*c2+.45*(1.-smoothstep(.5,1.,deep))); a *= smoothstep(lack-.13, lack+.13, hair*.6+paper.r*.36+.04); }
  if (uCrumble>0.) a *= smoothstep(-.16,.12,(f.r-.5)*2.-uCrumble*1.5*(paper.r-.12));
  float tone = .5+(c1-.5)*1.5*uVariation+(hair-.5)*.16*uMottle+(c2-.5)*.5*uMottle;
  float shade = (c2-.5)*.62*uMottle+(smoothed(q*uCloud*4.7+uSeed.xz)-.5)*.28*uMottle+(hair-.5)*.09*uMottle+(c3-.5)*.10*uMottle+(paper.r-.5)*(.10+.14*uMottle)+(T(q*.017+uSeed.xw).b-.5)*.24*uMottle;
  float pool = smoothed(q*.0021+uSeed.xw)+(c3-.5)*.07, bloom = smoothed(q*.0029+uSeed.zy)+(c3-.5)*.09;
  shade += uMottle*(-.34*smoothstep(.55,.72,pool)-.08*smoothstep(.555,.585,pool)*(1.-smoothstep(.585,.66,pool))+.22*smoothstep(.57,.74,bloom)-.07*smoothstep(.545,.57,bloom)*(1.-smoothstep(.57,.60,bloom)));
  if (uPatches>0.) {
    float p = c1*.62+c2*.38+(c3-.5)*.035, lost = smoothstep(.35,.65, T(q*uCloud*1.3+uSeed.wx).g);
    float wa = mix(.02,.19,lost), wb = mix(.19,.02,lost);
    float A = smoothstep(.60-wa,.60+wa,p), B = 1.-smoothstep(.37-wb,.37+wb,p);
    shade += uPatches*(-.40*A-.05*(1.-lost)*A*exp(-max(p-.60,0.)/.016)+.32*B-.04*lost*B*exp(-max(.37-p,0.)/.014));
    tone += uPatches*(.42*A-.36*B);
  }
  for (int i=0;i<uBloomCount;i++) {
    vec4 b = uBlooms[i]; float d = length(q-b.xy)/b.z+(T(q*.004+b.w).g-.5)*.55+(T(q*.013+b.w).b-.5)*.16;
    shade += .5*(1.-smoothstep(.45,1.,d))-.42*smoothstep(.80,.97,d)*(1.-smoothstep(.97,1.03,d));
  }
  float dust = smoothstep(.55,.8,T(q*.0031+uSeed.wx).g)*uMottle;
  shade += dust*(.55*smoothstep(.975,.99,1.-paper.r)-.8*smoothstep(.972,.99,paper.r));
  if (uPooling>0. && uSoft<.5) shade -= uPooling*smoothstep(.42,.66,T(q*.0023+uSeed.xz).g)*(.40*(1.-smoothstep(.55,.98,deep))*c2+.90*(1.-smoothstep(.62,.93,f.r))*(.3+c3));
  if (uRelief>0.) { vec2 n = vec2(2.2*uUnit); shade += uRelief*2.4*(fieldAt(g+n).r-fieldAt(g-n).r); }
  float thin = uMottle*(.07*smoothstep(.55,.98,hair)+.05*smoothstep(.6,.95,c3));
  a *= uOpacity*(1.-thin)*clipAt(g);
  vec3 col = pigment(tone, shade);
  vec4 under = texelFetch(uUnder, ivec2(g-uBox.xy), 0);
  if (uLight>.5) { outColor = vec4(shine(under.rgb/max(under.a, .001), col*a)*under.a, under.a); return; }
  if (uGlaze>.5) { outColor = vec4(under.rgb*(1.-a+a*col)+col*a*(1.-under.a), under.a+a*(1.-under.a)); return; }
  if (uWet>0.) {
    vec2 d = uAngle*11.*uUnit; vec4 u = under; vec2 lim = uBox.zw-1.;
    u += texelFetch(uUnder, ivec2(clamp(g-uBox.xy-d,vec2(0.),lim)),0)+texelFetch(uUnder, ivec2(clamp(g-uBox.xy-2.*d,vec2(0.),lim)),0)+texelFetch(uUnder, ivec2(clamp(g-uBox.xy+d,vec2(0.),lim)),0);
    if (u.a>.02) col = blendWet(col, clamp(u.rgb/u.a,0.,1.), clamp(uWet*.85*(u.a*.25)*(.35+.9*c2+.4*(hair-.5)+1.5*(1.-smoothstep(.45,.95,f.g))),0.,.92));
  }
  outColor = vec4(under.rgb*(1.-a)+col*a, under.a+a*(1.-under.a));
}`, RIBBON_VS = `#version 300 es
layout(location=0) in vec2 aPos; layout(location=1) in vec4 aRun; layout(location=2) in vec3 aPaint; layout(location=3) in vec2 aSeed;
uniform vec2 uSize; out vec4 vRun; out vec3 vPaint; out vec2 vSeed;
void main(){ vRun=aRun; vPaint=aPaint; vSeed=aSeed; gl_Position = vec4(aPos/uSize*2.-1.,0.,1.); }`, RIBBON = HEAD + CLIP + `
in vec4 vRun; in vec3 vPaint; in vec2 vSeed;
uniform float uOpacity, uGrain, uSmudge;
`, STICK_FS = RIBBON + `
uniform sampler2D uUnder; uniform vec4 uBox; uniform float uPick;
vec4 below(vec2 g){ return texelFetch(uUnder, ivec2(clamp(g-uBox.xy, vec2(0.), uBox.zw-1.)), 0); }
void main(){
  float s=vRun.x, len=vRun.y, v=vRun.z, hw=vRun.w, press=vPaint.x;
  vec2 g = gl_FragCoord.xy, q = (g-uOrigin)/uUnit;
  float cap = max(0., 1.-min(s,len-s)/max(hw,.5)), d = sqrt(v*v+cap*cap), k = smoothstep(.1,.7,uGrain), broad = smoothstep(5.,13.,hw);
  if (d >= 1.+1./(hw*uUnit)) discard;
  float h = clamp(.5+(mix(paperAt(q*(.86+.26*k)).r, T(q.yx*uTooth*.42/512.+.37).r, .16*k)-.5)*(1.+.4*k), 0., 1.);
  float streak = T(vec2(s*.012, v*hw*.0017)+vSeed).a-.5, slow = T(vec2(s*.0035, v*hw*.0012)+vSeed.yx).b;
  float tiny = max(0., .5-.6*uUnit), edge = clamp(((1.-d)*hw-(1.-h)*(.8+1.2*k)*min(1.,hw*.4))*uUnit*(.5+tiny)+.3+.45*tiny, 0., 1.);
  float p = press*(1.-.42*d*d*k)+((slow-.5)*.34+(T(q*.0045+.13).g-.5)*.42)*k*(1.+.9*broad), g2 = h+streak*.2*k, soft = .36+.16*broad;
  float flecks = smoothstep(1.-p-soft, 1.-p+soft, g2)*mix(1.,smoothstep(.12,.5,p),k), film = max(p,0.)*(.66-.16*broad)*(1.-d*d)*mix(1.,.8+.5*smoothstep(.75,.3,p),k);
  float clog = smoothstep(.66,.92,p), milk = smoothstep(.5,.78,T(q.yx*.0062+vSeed*.2+.4).g)*.42*press*(1.-d*d);
  film = max(film, milk);
  float solid = clamp(press*1.1, 0., 1.)*(.84+.16*smoothstep(.0,.5,h));
  float rubbed = .9*min(1.,press*1.25)*smoothstep(0.,.7,1.-d)*(.5+.5*smoothstep(.1,.9,h+streak*.5));
  float a = mix(mix(solid, 1.-(1.-max(flecks*mix(.9,.62,broad)*(.62+.38*smoothstep(.2,.7,T(q*.019+.6).b)), clog*(.97-.08*broad)))*(1.-film), k)*edge, rubbed, uSmudge)*uOpacity*clipAt(g);
  if (a<=.003) discard;
  vec3 col = pigment(vPaint.y+(T(q*.006).g-.5)*.9, vPaint.z*(1.-.7*k)+(h-.5)*mix(.3,.12,k)+(slow-.5)*mix(.5,.1,k));
  if (uPick>.5) { float r = 5.*uUnit; vec4 u = below(g+vec2(r,0.))+below(g-vec2(r,0.))+below(g+vec2(0.,r))+below(g-vec2(0.,r)); if (u.a>.02) col = mix(col, u.rgb/u.a, .34*k*(1.-flecks)*(.4+1.2*slow)); }
  outColor = vec4(col*a, a);
}`, BRISTLE_FS = RIBBON + MASKED + `
uniform float uHasMask;
void main(){
  float s=vRun.x, len=vRun.y, v=vRun.z, hw=vRun.w, load=vPaint.x;
  vec2 g = gl_FragCoord.xy, q = (g-uOrigin)/uUnit;
  vec4 paper = paperAt(q);
  float hair = T(vec2(s*.0014, v*hw*.0015)+vSeed).a, clump = T(vec2(s*.0007, v*hw*.0024+.5)+vSeed.yx).g;
  float blur = .09*fract(vSeed.x*7.13);
  float side = abs(v)+(clump-.5)*.34+(hair-.5)*.1, end = min(s, len-s)/max(hw,1.);
  float a = (1.-smoothstep(.80-blur,.80+max(.05,1.2/(hw*uUnit))+blur*.4,side))*smoothstep(.0,.26,end-hair*.2-clump*.24-.5*v*v);
  float run = s/max(len,1.), have = load*(1.-.45*run*run);
  float lack = uGrain*(.30+.55*clump+.5*run);
  a *= smoothstep(lack-.14, lack+.14, hair*.62+paper.r*.34+.06);
  a *= have*uOpacity*clipAt(g);
  if (uHasMask>.5) a *= inMask(g,q);
  if (a<=.003) discard;
  float rim = smoothstep(.56,.76,side)*(1.-smoothstep(.5,.9,uGrain))*(1.-smoothstep(0.,.2,blur));
  outColor = vec4(pigment(vPaint.y+(clump-.5)*.18+(hair-.5)*.05, vPaint.z+(hair-.5)*.08-rim*.24+(paper.r-.5)*.09)*a, a);
}`, OIL_FS = HEAD + CLIP + `
in vec4 vRun; in vec3 vPaint; in vec2 vSeed;
uniform float uOpacity, uGrain, uRidge; uniform vec2 uLamp;
vec2 place(){ return vec2(fract(vSeed.x*7.31), fract(vSeed.x*13.7)); }
float height(float s, float y, float len, float hw){
  float hair = T(vec2(s*.0010, y*.0021)+place()).a, side = abs(y)/hw, e = (len-s)/hw;
  float lip = smoothstep(.40,.72,side)*(1.-smoothstep(.72,.86,side)), heap = (1.-smoothstep(.15,.85,e))*smoothstep(-.05,.2,e);
  return (hair*.62+lip*.42+heap*.40+(1.-side*side)*.34)*(1.-smoothstep(.70,.90,side));
}
void main(){
  float s=vRun.x, len=vRun.y, v=vRun.z, hw=vRun.w, load=vSeed.y, y=v*hw; vec2 g=gl_FragCoord.xy;
  vec2 t = vec2(dFdx(s), dFdy(s)); t /= max(length(t), 1e-5); vec2 n = vec2(-t.y, t.x);
  float hair = T(vec2(s*.0010, y*.0021)+place()).a, clump = T(vec2(s*.0016, y*.0011)+place().yx+.4).g, run = s/max(len,1.);
  float aa = max(.05, .8/(hw*uUnit)), side = abs(v)/.8+(clump-.5)*.34+(hair-.5)*.10;
  float a = 1.-smoothstep(1.-aa, 1.+aa, side);
  a *= smoothstep(0.,.16, s/hw-.10-.35*v*v-(hair-.5)*.12)*smoothstep(0.,.20, (len-s)/hw-hair*.34-.4*v*v);
  float lack = uGrain*(.12+.95*run*run+.35*(clump-.5)); a *= smoothstep(lack-.12, lack+.10, hair*.86+.12*load);
  float d = max(.7, 1./uUnit), h0 = height(s,y,len,hw), up = uRidge*load*min(hw,16.)*.34;
  vec2 slope = (t*(height(s+d,y,len,hw)-h0)+n*(height(s,y+d,len,hw)-h0))*up/d;
  float lit = dot(-slope, uLamp)/sqrt(1.+dot(slope,slope));
  vec3 col = clamp(vPaint+vPaint*((hair-.5)*.20+(clump-.5)*.10)+vec3(.030,.004,-.034)*(clump-.5), 0., 1.);
  col = lit < 0. ? col*(1.+lit*.62) : mix(col, vec3(1.,.985,.95), lit*.30+.42*pow(lit,5.));
  float out1 = abs(v)/.8, away = max(0., -dot(n*sign(v), uLamp)), shade = .42*min(1.,uRidge)*load*away*(1.-smoothstep(.96,1.24,out1))*smoothstep(.1,.6,s/hw)*smoothstep(.1,.6,(len-s)/hw);
  float k = uOpacity*clipAt(g); a = clamp(a,0.,1.)*k; float all = a+shade*k*(1.-a);
  if (all <= .003) discard;
  outColor = vec4(col*a, all);
}`, SHOW_VS = `#version 300 es
uniform mat3 uMatrix; uniform vec2 uSize, uView; out vec2 vUv;
void main(){ vec2 c = vec2(gl_VertexID&1, gl_VertexID>>1); vUv=c; vec3 p = uMatrix*vec3(c*uSize,1.); gl_Position = vec4(p.x/uView.x*2.-1., 1.-p.y/uView.y*2., 0., 1.); }`, SHOW_FS = `#version 300 es
precision highp float; uniform sampler2D uTex, uUnder; uniform float uOpacity, uLight; in vec2 vUv; out vec4 outColor;` + SHINE + `
void main(){ outColor = texture(uTex, vUv)*uOpacity; if (uLight>.5) outColor = vec4(shine(texelFetch(uUnder, ivec2(gl_FragCoord.xy), 0).rgb, outColor.rgb), 1.); }`, COPY_FS = `#version 300 es
precision highp float; uniform sampler2D uTex; uniform vec2 uOffset; out vec4 outColor;
void main(){ outColor = texelFetch(uTex, ivec2(gl_FragCoord.xy-uOffset), 0); }`;

// engine/src/backend/webgl.ts
var Unit = { Tile: 0, Ramp: 1, Mask: 2, Field: 3, Clip: 4, Under: 5 }, units = { uTile: 0, uRamp: 1, uMask: 2, uField: 3, uClip: 4, uUnder: 5, uTex: 0 }, WebGLPainter = class {
  kind = "webgl2";
  canvas;
  onRestore = null;
  gl;
  programs = {};
  textures = {};
  under = null;
  window = null;
  vao = null;
  quad = null;
  buffers = [];
  live = /* @__PURE__ */ new Set();
  lost = (e) => e.preventDefault();
  restored = () => {
    this.setup();
    for (let t of this.live) this.allocate(t);
    this.onRestore?.();
  };
  constructor(canvas) {
    let gl = canvas.getContext("webgl2", { alpha: !1, antialias: !1, depth: !1, stencil: !1, preserveDrawingBuffer: !0, powerPreference: "high-performance" });
    if (!gl) throw new DaubwrightError("no-backend", "WebGL2 is not available on this canvas");
    this.canvas = canvas, this.gl = gl, canvas.addEventListener("webglcontextlost", this.lost), canvas.addEventListener("webglcontextrestored", this.restored), this.setup();
  }
  setup() {
    let gl = this.gl;
    this.programs = {}, this.textures = {}, this.under = null, this.window = null;
    let build = (name, vs, fs) => {
      let program = gl.createProgram();
      for (let [type, source] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
        let shader = gl.createShader(type);
        if (gl.shaderSource(shader, source), gl.compileShader(shader), gl.attachShader(program, shader), gl.deleteShader(shader), !gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new DaubwrightError("no-backend", name + " shader: " + gl.getShaderInfoLog(shader));
      }
      if (gl.linkProgram(program), !gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) throw new DaubwrightError("no-backend", name + " program: " + gl.getProgramInfoLog(program));
      let places = /* @__PURE__ */ new Map(), at = (u) => (places.has(u) || places.set(u, gl.getUniformLocation(program, u)), places.get(u));
      gl.useProgram(program);
      for (let [u, i] of Object.entries(units)) gl.uniform1i(at(u), i);
      this.programs[name] = { program, at };
    };
    build("paper", QUAD_VS, PAPER_FS), build("wash", QUAD_VS, WASH_FS), build("stick", RIBBON_VS, STICK_FS), build("bristle", RIBBON_VS, BRISTLE_FS), build("oil", RIBBON_VS, OIL_FS), build("copy", QUAD_VS, COPY_FS), build("show", SHOW_VS, SHOW_FS), this.quad = gl.createVertexArray(), this.vao = gl.createVertexArray(), gl.bindVertexArray(this.vao), this.buffers = [gl.createBuffer(), gl.createBuffer()], gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers[0]), gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.buffers[1]), [[2, 0], [4, 2], [3, 6], [2, 9]].forEach(([n, o], i) => {
      gl.enableVertexAttribArray(i), gl.vertexAttribPointer(i, n, gl.FLOAT, !1, 44, o * 4);
    }), gl.bindVertexArray(null), gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1), gl.disable(gl.DITHER), this.upload("tile", Unit.Tile, gl.REPEAT, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, TILE, TILE, 0, gl.RGBA, gl.FLOAT, tiles()));
  }
  upload(name, unit, wrap2, put) {
    let gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + unit);
    let fresh = !this.textures[name];
    if (gl.bindTexture(gl.TEXTURE_2D, this.textures[name] ??= gl.createTexture()), fresh) for (let [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, wrap2], [gl.TEXTURE_WRAP_T, wrap2]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    put();
  }
  allocate(t) {
    let gl = this.gl;
    t.tex = gl.createTexture(), t.fbo = gl.createFramebuffer(), gl.activeTexture(gl.TEXTURE7), gl.bindTexture(gl.TEXTURE_2D, t.tex), gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, t.w, t.h);
    for (let [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    if (gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo), gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0), gl.clearColor(0, 0, 0, 0), gl.clear(gl.COLOR_BUFFER_BIT), gl.getError() === gl.OUT_OF_MEMORY) throw new DaubwrightError("out-of-memory", "no GPU memory for " + t.w + " x " + t.h + " pixels");
    return t;
  }
  create(w, h) {
    let max = this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE);
    if (w > max || h > max) throw new DaubwrightError("bad-argument", "a surface of " + w + " x " + h + " px is over this GPU's limit of " + max + "; use a smaller area or scale");
    let t = this.allocate({ w, h });
    return this.live.add(t), t;
  }
  free(target) {
    let t = target;
    this.live.delete(t), this.gl.deleteTexture(t.tex), this.gl.deleteFramebuffer(t.fbo);
  }
  clear(target) {
    let gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo), gl.disable(gl.SCISSOR_TEST), gl.clearColor(0, 0, 0, 0), gl.clear(gl.COLOR_BUFFER_BIT);
  }
  begin(name, target) {
    let gl = this.gl, p = this.programs[name];
    return gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo), gl.viewport(0, 0, target.w, target.h), gl.disable(gl.BLEND), gl.useProgram(p.program), gl.uniform2f(p.at("uSize"), target.w, target.h), p;
  }
  common(p, job, offsets = [0, 0, 0, 0]) {
    let gl = this.gl;
    gl.uniform2f(p.at("uOrigin"), job.origin[0], job.origin[1]), gl.uniform1f(p.at("uUnit"), job.unit), gl.uniform1f(p.at("uTooth"), job.tooth), gl.uniform4f(p.at("uSeed"), offsets[0], offsets[1], offsets[2], offsets[3]), gl.activeTexture(gl.TEXTURE0 + Unit.Tile), gl.bindTexture(gl.TEXTURE_2D, this.textures.tile), this.upload("ramp", Unit.Ramp, gl.CLAMP_TO_EDGE, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, RAMP, SHADES, 0, gl.RGBA, gl.FLOAT, job.ramp));
  }
  masks(p, box, mask, clip, rough) {
    let gl = this.gl;
    mask && (this.upload("mask", Unit.Mask, gl.CLAMP_TO_EDGE, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, mask.canvas)), this.upload("field", Unit.Field, gl.CLAMP_TO_EDGE, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, mask.fw, mask.fh, 0, gl.RG, gl.UNSIGNED_BYTE, mask.field)), gl.uniform4f(p.at("uBox"), box.x, box.y, box.w, box.h), gl.uniform1f(p.at("uRough"), rough)), clip && (this.upload("clip", Unit.Clip, gl.CLAMP_TO_EDGE, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, clip)), gl.uniform4f(p.at("uClipBox"), box.x, box.y, box.w, box.h)), gl.uniform1f(p.at("uHasClip"), clip ? 1 : 0);
  }
  rect(p, box) {
    let gl = this.gl;
    gl.uniform4f(p.at("uRect"), box.x, box.y, box.w, box.h), gl.bindVertexArray(this.quad), gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  paper(target, job) {
    let p = this.begin("paper", target);
    this.common(p, job), this.rect(p, { x: 0, y: 0, w: target.w, h: target.h });
  }
  /** Copy what is already painted under the box, so a wash can multiply it or pick it up. */
  copyUnder(target, box) {
    let gl = this.gl;
    (!this.under || this.under.w < box.w || this.under.h < box.h) && (this.under && this.free(this.under), this.under = this.allocate({ w: Math.max(box.w, this.under?.w ?? 0), h: Math.max(box.h, this.under?.h ?? 0) })), gl.activeTexture(gl.TEXTURE0 + Unit.Under), gl.bindTexture(gl.TEXTURE_2D, this.under.tex), gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo), gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, box.x, box.y, box.w, box.h);
  }
  wash(target, job) {
    let gl = this.gl;
    this.copyUnder(target, job.box);
    let p = this.begin("wash", target);
    this.common(p, job, job.offsets), this.masks(p, job.box, job.mask, job.clip, job.rough);
    let set2 = (name, v) => gl.uniform1f(p.at(name), v);
    set2("uOpacity", job.opacity), set2("uCloud", job.cloud), set2("uVariation", job.variation), set2("uMottle", job.mottle), set2("uPatches", job.patches), set2("uPooling", job.pooling), set2("uDry", job.dry), set2("uWet", job.wet), set2("uCrumble", job.crumble), set2("uRelief", job.relief), set2("uLose", job.lose), set2("uSoft", job.soft ? 1 : 0), set2("uGlaze", job.glaze ? 1 : 0), set2("uLight", job.light ? 1 : 0), gl.uniform2f(p.at("uAngle"), Math.cos(job.angle), Math.sin(job.angle));
    let n = Math.min(8, job.blooms.length);
    gl.uniform1i(p.at("uBloomCount"), n), n && gl.uniform4fv(p.at("uBlooms"), job.blooms.slice(0, n).flat()), this.rect(p, job.box);
  }
  ribbons(target, job) {
    if (!job.indices.length) return;
    let gl = this.gl, pick = job.kind === "stick" && job.grain > 0.45;
    pick && this.copyUnder(target, job.box);
    let p = this.begin(job.kind, target);
    this.common(p, job, job.offsets), this.masks(p, job.box, job.mask, job.clip, job.rough), gl.uniform1f(p.at("uOpacity"), job.opacity), gl.uniform1f(p.at("uGrain"), job.grain), gl.uniform1f(p.at("uSmudge"), job.smudge), job.kind === "stick" && (gl.uniform1f(p.at("uPick"), pick ? 1 : 0), gl.uniform4f(p.at("uBox"), job.box.x, job.box.y, job.box.w, job.box.h)), job.kind === "oil" && (gl.uniform1f(p.at("uRidge"), job.ridge ?? 0), gl.uniform2f(p.at("uLamp"), ...job.lamp ?? [0, 0])), job.kind === "bristle" && gl.uniform1f(p.at("uHasMask"), job.mask ? 1 : 0), gl.enable(gl.BLEND), gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA), gl.enable(gl.SCISSOR_TEST), gl.scissor(job.box.x, job.box.y, job.box.w, job.box.h), gl.bindVertexArray(this.vao), gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers[0]), gl.bufferData(gl.ARRAY_BUFFER, job.vertices, gl.STREAM_DRAW), gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, job.indices, gl.STREAM_DRAW), gl.drawElements(gl.TRIANGLES, job.indices.length, gl.UNSIGNED_INT, 0), gl.bindVertexArray(null), gl.disable(gl.SCISSOR_TEST);
  }
  paste(target, data) {
    let gl = this.gl, p = this.begin("copy", target), flat = new Uint8Array(data.length);
    for (let i = 0; i < data.length; i += 4) {
      let a = data[i + 3] / 255;
      flat[i] = data[i] * a + 0.5, flat[i + 1] = data[i + 1] * a + 0.5, flat[i + 2] = data[i + 2] * a + 0.5, flat[i + 3] = data[i + 3];
    }
    this.upload("paste", 0, gl.CLAMP_TO_EDGE, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, target.w, target.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, flat)), gl.enable(gl.BLEND), gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA), gl.uniform2f(p.at("uOffset"), 0, 0), this.rect(p, { x: 0, y: 0, w: target.w, h: target.h });
  }
  show(target, source) {
    let gl = this.gl;
    gl.isContextLost() || (gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !0), this.upload("shown", 0, gl.CLAMP_TO_EDGE, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source)), gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !1), this.window ??= gl.createFramebuffer(), gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.window), gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.textures.shown, 0), gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, target.fbo), gl.disable(gl.SCISSOR_TEST), gl.blitFramebuffer(0, 0, source.width, source.height, 0, 0, target.w, target.h, gl.COLOR_BUFFER_BIT, gl.LINEAR));
  }
  read(target, box = { x: 0, y: 0, w: target.w, h: target.h }) {
    let gl = this.gl, out2 = new Uint8ClampedArray(box.w * box.h * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo), gl.readPixels(box.x, box.y, box.w, box.h, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(out2.buffer));
    for (let i = 0; i < out2.length; i += 4) {
      let a = out2[i + 3];
      if (a && a < 255) {
        let k = 255 / a;
        out2[i] = out2[i] * k, out2[i + 1] = out2[i + 1] * k, out2[i + 2] = out2[i + 2] * k;
      }
    }
    return out2;
  }
  present(draws) {
    let gl = this.gl, p = this.programs.show, { width, height } = this.canvas;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null), gl.viewport(0, 0, width, height), gl.clearColor(0, 0, 0, 1), gl.clear(gl.COLOR_BUFFER_BIT), gl.useProgram(p.program), gl.uniform2f(p.at("uView"), width, height), gl.enable(gl.BLEND), gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA), gl.activeTexture(gl.TEXTURE0), gl.bindVertexArray(this.quad);
    for (let { target, matrix: [a, b, c, d, e, f], opacity, light } of draws) {
      if (gl.bindTexture(gl.TEXTURE_2D, target.tex), gl.uniformMatrix3fv(p.at("uMatrix"), !1, [a, b, 0, c, d, 0, e, f, 1]), gl.uniform2f(p.at("uSize"), target.w, target.h), gl.uniform1f(p.at("uOpacity"), opacity), gl.uniform1f(p.at("uLight"), light ? 1 : 0), light) {
        let xs = [e, e + a * target.w, e + c * target.h, e + a * target.w + c * target.h], ys = [f, f + b * target.w, f + d * target.h, f + b * target.w + d * target.h], x0 = Math.max(0, Math.floor(Math.min(...xs)) - 1), y0 = Math.max(0, height - Math.ceil(Math.max(...ys)) - 1), w = Math.min(width, Math.ceil(Math.max(...xs)) + 1) - x0, h = Math.min(height, height - Math.floor(Math.min(...ys)) + 1) - y0;
        if (w <= 0 || h <= 0) continue;
        gl.activeTexture(gl.TEXTURE0 + Unit.Under), this.textures.behind || (this.textures.behind = gl.createTexture(), gl.bindTexture(gl.TEXTURE_2D, this.textures.behind), gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGB8, width, height)), gl.bindTexture(gl.TEXTURE_2D, this.textures.behind), gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, x0, y0, x0, y0, w, h), gl.activeTexture(gl.TEXTURE0), gl.disable(gl.BLEND);
      }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4), light && gl.enable(gl.BLEND);
    }
  }
  dispose() {
    let gl = this.gl;
    this.canvas.removeEventListener("webglcontextlost", this.lost), this.canvas.removeEventListener("webglcontextrestored", this.restored);
    for (let t of [...this.live]) this.free(t);
    this.under && this.free(this.under), gl.deleteFramebuffer(this.window);
    for (let t of Object.values(this.textures)) gl.deleteTexture(t);
    for (let p of Object.values(this.programs)) gl.deleteProgram(p.program);
    for (let b of this.buffers) gl.deleteBuffer(b);
    gl.deleteVertexArray(this.vao), gl.deleteVertexArray(this.quad);
  }
};

// engine/src/stage.ts
var OPTIONS = ["width", "height", "scale", "seed", "paper", "grain", "flow", "backend", "canvas"];
function canvasOf(painter, target, box) {
  let ctx = canvas2d(box.w, box.h);
  return ctx.putImageData(new ImageData(painter.read(target, box), box.w, box.h), 0, 0), ctx.canvas;
}
var LayerSurface = class extends PaintSurface {
  width;
  height;
  forget;
  constructor(paper, w, h, space, forget) {
    super(paper, { x: 0, y: 0, w, h }, space), this.width = w, this.height = h, this.forget = forget;
  }
  toCanvas() {
    return this.paperOf.check(), canvasOf(this.paperOf.painter, this.target, { x: 0, y: 0, w: this.target.w, h: this.target.h });
  }
  show(source) {
    return this.paperOf.check(), this.paperOf.painter.show(this.target, source), this;
  }
  dispose() {
    this.forget(this);
  }
}, PlaneSurface = class extends PaintSurface {
  name;
  depth;
  parallax;
  visible = !0;
  opacity = 1;
  light = !1;
  x = 0;
  y = 0;
  painter = null;
  sprites = [];
  constructor(paper, name, depth, parallax, area2, ground = null) {
    super(paper, area2, name, ground), this.name = name, this.depth = depth, this.parallax = parallax;
  }
  live(paint) {
    return this.paperOf.check(), this.painter = paint, this;
  }
  sprite(layer2, at = {}) {
    this.paperOf.check();
    let sprite = { layer: layer2, x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1, opacity: 1, visible: !0, light: !1, anchor: [0, 0], ...at, remove: () => {
      this.sprites = this.sprites.filter((s) => s !== sprite);
    } };
    return this.sprites.push(sprite), sprite;
  }
};
function pickPainter(options, w, h) {
  let canvas = options.canvas ?? (typeof document > "u" ? new OffscreenCanvas(w, h) : document.createElement("canvas")), want = options.backend ?? "auto";
  if (canvas.width = w, canvas.height = h, ["auto", "webgl2", "cpu"].includes(want) || bad('createStage: backend is "auto", "webgl2" or "cpu"'), want === "cpu") return new CPUPainter(canvas);
  try {
    return new WebGLPainter(canvas);
  } catch (error) {
    if (want === "webgl2" || !(error instanceof DaubwrightError) || error.code !== "no-backend") throw error;
    return new CPUPainter(canvas);
  }
}
function createStageCore(options) {
  for (let k of Object.keys(options ?? {})) if (!OPTIONS.includes(k)) throw new DaubwrightError("unknown-option", 'createStage: unknown option "' + k + '". Options: ' + OPTIONS.join(", "));
  let { width, height, seed = "daubwright", paper = "#ffecd0", grain = 1 } = options, asked = options.scale ?? 1;
  width >= 16 && height >= 16 && Number.isFinite(width) && Number.isFinite(height) || bad("createStage: width and height must be numbers of at least 16"), asked > 0 && Number.isFinite(asked) && grain > 0 && Number.isFinite(grain) || bad("createStage: scale and grain must be above 0"), hexToRgb(paper);
  let scale = asked * (globalThis.__daubwrightCapture?.scale ?? 1), painter = pickPainter(options, Math.round(width * scale), Math.round(height * scale)), du = Math.min(width, height) / 1e3, unit = du * scale, disposed = !1, kind = null, check2 = () => {
    if (disposed) throw new DaubwrightError("disposed", "this stage has been disposed");
  }, sheet = { painter, seed: String(seed), scale, du, unit, tooth: Math.min(1.35, 1.35 * unit) / grain, flow: options.flow, check: check2 }, ground = new PlaneSurface(sheet, "", -1 / 0, 0, { x: 0, y: 0, w: width, h: height }, { ramp: pigmentRamp([tint(paper, { l: -0.012 }), paper, tint(paper, { l: 8e-3 })]) }), planes = [], layers = /* @__PURE__ */ new Set(), before = /* @__PURE__ */ new Set(), endings = [], layerCount = 0, target = null, limits, ease2 = 1, camera2 = {
    x: 0,
    y: 0,
    zoom: 1,
    follow(to, o = {}) {
      target = to, limits = o.bounds, ease2 = clamp(o.ease ?? 1, 0, 1);
    }
  }, track = () => {
    if (!target) return;
    let goal = (want, view, lo, size2) => size2 <= view ? lo : clamp(want - view / 2, lo, lo + size2 - view), x = limits ? goal(target.x, width, limits.x, limits.w) : target.x - width / 2, y = limits ? goal(target.y, height, limits.y, limits.h) : target.y - height / 2;
    camera2.x += (x - camera2.x) * ease2, camera2.y += (y - camera2.y) * ease2;
  }, compose2 = () => {
    let draws = [], k = scale;
    camera2.zoom > 0 && Number.isFinite(camera2.zoom) || bad("camera: zoom must be a number above 0, got " + camera2.zoom);
    let put = (p) => {
      if (!p.visible || p.opacity <= 0) return;
      let first = draws.length, dx = Math.round((p.x - camera2.x * p.parallax) * k), dy = Math.round((p.y - camera2.y * p.parallax) * k);
      draws.push({ target: p.target, matrix: [1, 0, 0, 1, dx + Math.round(p.area.x * k), dy + Math.round(p.area.y * k)], opacity: clamp(p.opacity), light: p.light });
      for (let s of p.sprites) {
        if (!s.visible || s.opacity <= 0) continue;
        let c = Math.cos(s.rotation), q = Math.sin(s.rotation), a = c * s.scaleX, b = q * s.scaleX, m = -q * s.scaleY, d = c * s.scaleY, ax = s.anchor[0] * k, ay = s.anchor[1] * k, e = s.x * k + dx - (a * ax + m * ay), f = s.y * k + dy - (b * ax + d * ay);
        !s.rotation && Math.abs(s.scaleX) === 1 && Math.abs(s.scaleY) === 1 && (e = Math.round(e), f = Math.round(f)), draws.push({ target: s.layer.target, matrix: [a, b, m, d, e, f], opacity: clamp(s.opacity * p.opacity), light: s.light || p.light });
      }
      let z = 1 + (camera2.zoom - 1) * p.parallax, w = painter.canvas.width / 2, h = painter.canvas.height / 2;
      if (z !== 1 && p !== ground) for (let i = first; i < draws.length; i++) {
        let { matrix: [a, b, m, d, e, f] } = draws[i];
        draws[i] = { ...draws[i], matrix: [a * z, b * z, m * z, d * z, (e - w) * z + w, (f - h) * z + h] };
      }
    };
    put(ground);
    for (let p of planes) put(p);
    painter.present(draws);
  }, last = { frame: 0, seconds: 0, phase: 0 }, stage = {
    width,
    height,
    scale,
    seed: sheet.seed,
    canvas: painter.canvas,
    backend: painter.kind,
    camera: camera2,
    get disposed() {
      return disposed;
    },
    plane(name, o) {
      check2(), (!name || planes.some((p2) => p2.name === name)) && bad("plane: " + (name ? 'there is already a plane named "' + name + '"' : "a name is required"));
      for (let key of Object.keys(o ?? {})) if (!["depth", "parallax", "area"].includes(key)) throw new DaubwrightError("unknown-option", 'plane: unknown option "' + key + '". Options: depth, parallax, area');
      let { depth, parallax = 1, area: area2 = { x: 0, y: 0, w: width, h: height } } = o ?? {};
      (![depth, parallax, area2.x, area2.y, area2.w, area2.h].every(Number.isFinite) || !(area2.w > 0 && area2.h > 0)) && bad("plane: depth, parallax and area must be finite numbers");
      let p = new PlaneSurface(sheet, name, depth, parallax, { ...area2 }), at = planes.findIndex((q) => q.depth > depth);
      return planes.splice(at < 0 ? planes.length : at, 0, p), p;
    },
    layer({ w, h, seed: own }) {
      check2(), w > 0 && h > 0 && Number.isFinite(w * h) || bad("layer: w and h must be above 0");
      let l = new LayerSurface({ ...sheet, flow: void 0 }, w, h, "layer" + (own ?? layerCount++), (gone) => {
        layers.delete(gone) && gone.free();
      });
      return layers.add(l), l;
    },
    beforeRender(hook) {
      return before.add(hook), () => {
        before.delete(hook);
      };
    },
    onDispose(hook) {
      endings.push(hook);
    },
    render(time = {}) {
      check2(), last = { frame: time.frame ?? 0, seconds: time.seconds ?? 0, phase: time.phase ?? 0 };
      for (let hook of before) hook(last);
      for (let p of planes) p.painter && (p.clear(), p.painter(p, last));
      track(), compose2(), announce();
    },
    async toBlob(o = {}) {
      check2();
      let from = o.plane, crop = o.crop ?? from?.area ?? { x: 0, y: 0, w: width, h: height }, box = { x: Math.round((crop.x - (from?.area.x ?? 0)) * scale), y: Math.round((crop.y - (from?.area.y ?? 0)) * scale), w: Math.round(crop.w * scale), h: Math.round(crop.h * scale) };
      box.w > 0 && box.h > 0 || bad("toBlob: the crop is empty");
      let whole2 = from ? canvasOf(painter, from.target, { x: 0, y: 0, w: from.target.w, h: from.target.h }) : (compose2(), painter.canvas), ctx = canvas2d(box.w, box.h);
      return ctx.drawImage(whole2, -box.x, -box.y), ctx.canvas.convertToBlob({ type: o.type ?? "image/png" });
    },
    dispose() {
      if (!disposed) {
        for (let end of endings) end();
        for (let s of [ground, ...planes, ...layers]) s.free();
        painter.dispose(), disposed = !0;
      }
    }
  }, announce = () => {
    if (kind || typeof window > "u" || window.__daubwright || !("toDataURL" in painter.canvas)) return;
    kind = "still";
    let hook = { contract: 1, ready: !0, kind, width: painter.canvas.width, height: painter.canvas.height, canvas: painter.canvas, hold: !1 };
    window.__daubwright = hook;
  };
  painter.onRestore = () => {
    try {
      for (let s of [ground, ...planes, ...layers]) s.replay();
      compose2();
    } catch (error) {
      typeof window < "u" && window.__daubwright && (window.__daubwright = { ...window.__daubwright, ready: !1, error: String(error) });
    }
  };
  for (let name of ["wash", "scumble", "stroke", "contour", "hatch", "dabs", "oil", "clear"]) Object.assign(stage, { [name](...args) {
    return check2(), ground[name](...args), this;
  } });
  return Object.assign(stage, { view: (o) => ground.view(o) }), stage;
}

// engine/src/create.ts
async function createStage(options) {
  let core = createStageCore(options);
  return Object.assign(core, attachMotion(core, options));
}

// engine/src/version.ts
var version = "0.2.4";

// engine/src/palettes.ts
var palettes = {
  "night-harbour": { paper: "#e9e4dc", air: ["#27406e", "#3c5c8f", "#6a6fa8", "#8f7fb4"], mass: ["#1e3550", "#2f5a6b", "#4f8583"], subject: ["#e8b27a", "#f4d3a0"], shade: "#8a3f5c", glow: "#f2b548", deep: "#1b2440", line: "#7a2a1e", loop: ["#f6e9cf", "#e98a8a", "#9fc1e8"], chalk: ["#f3d98b", "#a9c9e6", "#e39ab6"], accent: ["#ffcf5e", "#f4735e"] },
  "desert-noon": { paper: "#fff1da", air: ["#a9d3d6", "#d3e4da", "#f7dcb4", "#f3bfa0"], mass: ["#b4532f", "#dc8348", "#f0b56a"], subject: ["#f6ead6", "#fff6e6"], shade: "#6a5cae", glow: "#fbd27a", deep: "#6b2a3a", line: "#7d2438", loop: ["#fffaf0", "#e8674f", "#7fb8c9"], chalk: ["#ffe7a8", "#8ec7c4", "#e88aa0"], accent: ["#e8483f", "#2f9c95"] },
  "winter-shore": { paper: "#f6f1ea", air: ["#cfdbe6", "#b5c3d8", "#e9d5d6", "#d9d3e6"], mass: ["#46586c", "#7d93a5", "#b4c3c9"], subject: ["#d8704f", "#eb9a72"], shade: "#6d2f4e", glow: "#f3e2c4", deep: "#2c3850", line: "#24503c", loop: ["#ffffff", "#e48e98", "#7f9ad0"], chalk: ["#ffffff", "#9db9dd", "#dba9c4"], accent: ["#e0473f", "#e9b44c"] },
  "deep-water": { paper: "#f1ead8", air: ["#0f5a6e", "#1f7f8c", "#4fa79f", "#8cc7b2"], mass: ["#123c52", "#1d5f66", "#3f8a74"], subject: ["#f2b7a0", "#f9d8c4"], shade: "#a2386a", glow: "#a8dcc0", deep: "#10283f", line: "#74301a", loop: ["#eef7ea", "#f49a92", "#9adbd8"], chalk: ["#d7f0c2", "#7fd0d6", "#f2a7c0"], accent: ["#ff8a5c", "#ffe08a"] },
  "lamplight-room": { paper: "#fbe9cf", air: ["#8f4a4c", "#b9674f", "#d8925f", "#6b4a6e"], mass: ["#5b2f45", "#8c4a3f", "#c07b45"], subject: ["#f3dcb8", "#fdf0d2"], shade: "#3f5f9e", glow: "#ffd278", deep: "#3a2140", line: "#26472f", loop: ["#fff3da", "#f0908a", "#a9b8e0"], chalk: ["#ffdf9a", "#8fb7c4", "#e39a9a"], accent: ["#ff7a59", "#5aa39a"] },
  "city-candy": { paper: "#fff3e6", air: ["#bfe0ea", "#d9d0ee", "#fbd0d4", "#fde3b8"], mass: ["#5f6fb8", "#e4798f", "#f2b45c"], subject: ["#fff3da", "#ffe4b4"], shade: "#4a56a8", glow: "#ffe08c", deep: "#3a2f6b", line: "#2f3a9a", loop: ["#ffffff", "#ef6f8f", "#7fa6e0"], chalk: ["#fff2b0", "#8fd0c4", "#c79be0"], accent: ["#f0533f", "#2fa58c"] },
  "ink-and-one-red": { paper: "#f7f0e4", air: ["#e6ddcf", "#d5cdc3", "#c4c0bd", "#ddd6cc"], mass: ["#4f4d55", "#85828a", "#b7b2b0"], subject: ["#f2ebdf", "#fbf6ec"], shade: "#6a6872", glow: "#efe3cc", deep: "#34323c", line: "#3d2a1e", loop: ["#ffffff", "#6f6c78", "#b9b3b3"], chalk: ["#ffffff", "#6f6c78", "#a7a2a4"], accent: ["#c9382c"] }
}, skins = [
  { base: ["#f3cdb4", "#fbe2cd"], shadow: "#b98aa8", flush: "#ee8078" },
  { base: ["#e3ad86", "#f1c8a4"], shadow: "#a56a86", flush: "#e2706a" },
  { base: ["#c98a5e", "#dea77c"], shadow: "#7f4a78", flush: "#d65f56" },
  { base: ["#a5673f", "#bf8258"], shadow: "#5f3a78", flush: "#c9524c" },
  { base: ["#7c4a30", "#996244"], shadow: "#403070", flush: "#b8463f" },
  { base: ["#573426", "#734a36"], shadow: "#2f2a66", flush: "#a63e40" }
];

// engine/src/people.ts
var rad = (d) => d * Math.PI / 180;
function head({ x, y, size: size2, turn = 0, tilt = 0, nod = 0, jaw = 1, cheeks = 1 }) {
  let t = clamp(turn, -0.8, 0.8), a = Math.abs(t), side = t < 0 ? -1 : 1, c = Math.cos(rad(tilt)), s = Math.sin(rad(tilt)), at = (px, py) => [x + (px * c - py * s) * size2, y + (px * s + py * c) * size2], near = -side, axis = t * 0.27, drop = nod * 0.06, outline = [
    [near * (0.02 + a * 0.05), -0.5],
    [near * (0.25 + a * 0.07), -0.425],
    [near * (0.375 + a * 0.05), -0.16],
    [near * 0.355, 0.1],
    [near * 0.27 * lerp(1, 0.8, a) * jaw, 0.32],
    [axis * 0.75 + near * 0.12 * jaw, 0.475],
    [axis * 0.8 + side * 0.1 * jaw, 0.48],
    [side * lerp(0.25, 0.3, a) * jaw, 0.33],
    [side * lerp(0.35, 0.335, a) * cheeks, 0.12],
    [side * lerp(0.375, 0.31, a), -0.1],
    [side * lerp(0.27, 0.25, a), -0.4]
  ], gap = 0.165, eye = (dir) => at(axis + dir * gap * (dir === side ? lerp(1, 0.68, a) : 1), 0.03 + drop), L = eye(-1), R = eye(1);
  return {
    size: size2,
    turn: t,
    tilt,
    at,
    skull: blob(outline.map(([px, py]) => at(px, py))),
    eyes: { left: L, right: R, width: 0.13 * size2, farScale: lerp(1, 0.72, a), far: side < 0 ? "left" : "right" },
    brows: { left: at(axis - gap, -0.075 + drop), right: at(axis + gap * lerp(1, 0.7, a), -0.075 + drop) },
    nose: { bridge: at(axis * 1.08, -0.01 + drop), tip: at(axis * 1.42, 0.17 + drop), base: at(axis * 1.12, 0.2 + drop) },
    mouth: { centre: at(axis * 1.08, 0.31 + drop * 0.8), left: at(axis - 0.115 * (side < 0 ? lerp(1, 0.7, a) : 1), 0.3 + drop * 0.8), right: at(axis + 0.115 * (side > 0 ? lerp(1, 0.7, a) : 1), 0.3 + drop * 0.8) },
    cheeks: { left: at(axis - 0.2 * (side < 0 ? lerp(1, 0.6, a) : 1), 0.17 + drop), right: at(axis + 0.2 * (side > 0 ? lerp(1, 0.6, a) : 1), 0.17 + drop) },
    ears: { left: at(side > 0 ? -0.37 + a * 0.18 : -0.37, 0.06), right: at(side < 0 ? 0.37 - a * 0.18 : 0.37, 0.06), hidden: a > 0.25 ? side < 0 ? "left" : "right" : null },
    crown: at(0, -0.5),
    chin: at(axis * 0.8, 0.49),
    nape: at(near * 0.16, 0.42),
    hairline: at(axis * 0.9, -0.3)
  };
}
function figure({
  x,
  y,
  height,
  heads: heads2 = 6.5,
  build = 1,
  lean = 0,
  turn = 0,
  tilt = 0,
  nod = 0,
  shoulders = 0,
  hips = 0,
  armL = [-14, -8],
  armR = [14, 8],
  legL = [-5, -2],
  legR = [5, 2],
  seat
}) {
  [x, y, height].every(Number.isFinite) || bad("figure: x, y and height are required numbers");
  let H = height / heads2, legLen = height * 0.47, thigh = legLen * 0.51, shin = legLen * 0.45, torso = height - H * 1.22 - legLen, upper = height * 0.175, fore = height * 0.155, narrow = 1 - Math.abs(turn) * 0.35, step = (p, d, len) => [p[0] + Math.sin(rad(d)) * len, p[1] + Math.cos(rad(d)) * len], build2 = (hipY) => {
    let pelvis = [x, hipY], neck = [x + Math.sin(rad(lean)) * torso, hipY - Math.cos(rad(lean)) * torso], sw = H * 0.86 * narrow * build, hw = H * 0.4 * narrow * build, sy = Math.sin(rad(shoulders)) * sw, hy = Math.sin(rad(hips)) * hw, c = Math.cos(rad(lean)), s = Math.sin(rad(lean)), shL = [neck[0] - sw * c, neck[1] - sw * s * 0.6 - sy + H * 0.2], shR = [neck[0] + sw * c, neck[1] + sw * s * 0.6 + sy + H * 0.2], hipL = [pelvis[0] - hw, pelvis[1] - hy], hipR = [pelvis[0] + hw, pelvis[1] + hy], elL = step(shL, armL[0], upper), elR = step(shR, armR[0], upper), wrL = step(elL, armL[1], fore), wrR = step(elR, armR[1], fore), knL = step(hipL, legL[0], thigh), knR = step(hipR, legR[0], thigh), anL = step(knL, legL[1], shin), anR = step(knR, legR[1], shin);
    return { pelvis, neck, shL, shR, hipL, hipR, elL, elR, wrL, wrR, knL, knR, anL, anR };
  }, j = build2(y - (seat ?? legLen));
  seat === void 0 && (j = build2(y - legLen + (y - Math.max(j.anL[1], j.anR[1]) - legLen * 0.04)));
  let b = H * build, dir = turn < 0 ? -1 : 1, headAt = [j.neck[0] + Math.sin(rad(lean * 0.7 + tilt * 0.4)) * H * 0.72, j.neck[1] - H * 0.72], hand = (from, to) => {
    let l = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1, d = [(to[0] - from[0]) / l, (to[1] - from[1]) / l];
    return limb([to, [to[0] + d[0] * H * 0.2, to[1] + d[1] * H * 0.2], [to[0] + d[0] * H * 0.42, to[1] + d[1] * H * 0.42]], [b * 0.18, b * 0.28, b * 0.15]);
  }, foot = (an) => limb([[an[0] - dir * H * 0.1, an[1] + H * 0.02], [an[0] + dir * H * 0.22, an[1] + H * 0.08], [an[0] + dir * H * (0.35 + 0.3 * Math.abs(turn)), an[1] + H * 0.12]], [b * 0.26, b * 0.26, b * 0.16]), waist = [lerp(j.pelvis[0], j.neck[0], 0.42), lerp(j.pelvis[1], j.neck[1], 0.42)];
  return {
    headSize: H,
    joints: j,
    head: head({ x: headAt[0], y: headAt[1], size: H, turn, tilt: lean * 0.5 + tilt, nod }),
    neck: limb([[j.neck[0], j.neck[1] + H * 0.18], [headAt[0], headAt[1] + H * 0.25]], [b * 0.44, b * 0.36]),
    torso: blob([[j.shL[0], j.shL[1] - H * 0.12], [j.neck[0], j.neck[1] + H * 0.02], [j.shR[0], j.shR[1] - H * 0.12], [j.shR[0] + b * 0.08, j.shR[1] + H * 0.3], [waist[0] + b * 0.55 * narrow, waist[1]], [j.hipR[0] + b * 0.27, j.hipR[1] + H * 0.12], [j.pelvis[0], j.pelvis[1] + H * 0.3], [j.hipL[0] - b * 0.27, j.hipL[1] + H * 0.12], [waist[0] - b * 0.55 * narrow, waist[1]], [j.shL[0] - b * 0.08, j.shL[1] + H * 0.3]]),
    armL: limb([j.shL, j.elL, j.wrL], [b * 0.44, b * 0.33, b * 0.23]),
    armR: limb([j.shR, j.elR, j.wrR], [b * 0.44, b * 0.33, b * 0.23]),
    handL: hand(j.elL, j.wrL),
    handR: hand(j.elR, j.wrR),
    legL: limb([j.hipL, j.knL, j.anL], [b * 0.62, b * 0.45, b * 0.28]),
    legR: limb([j.hipR, j.knR, j.anR], [b * 0.62, b * 0.45, b * 0.28]),
    footL: foot(j.anL),
    footR: foot(j.anR)
  };
}

// engine/src/library/animals.ts
var animalPoses = {
  stand: { pitch: 0, arch: 0, neck: 52, head: 12, tail: 60, foreNear: [2, 0, 0], foreFar: [12, 4, 0], hindNear: [22, -26, -2], hindFar: [30, -20, 4] },
  walk: { pitch: 0, arch: 0, neck: 48, head: 14, tail: 50, foreNear: [26, 14, 4], foreFar: [-14, -26, -40], hindNear: [-2, -44, -22], hindFar: [44, -12, 4] },
  leap: { pitch: -20, arch: 0.03, neck: 40, head: 6, tail: 74, foreNear: [84, 52, 20], foreFar: [66, 6, -34], hindNear: [-28, -64, -38], hindFar: [-6, -52, -26] },
  run: { pitch: -4, arch: 0.02, neck: 30, head: 10, tail: 40, foreNear: [62, 34, 14], foreFar: [-6, -48, -74], hindNear: [-24, -66, -44], hindFar: [46, -8, 24] },
  gather: { pitch: 8, arch: 0.1, neck: 34, head: 10, tail: 24, foreNear: [-16, -52, -74], foreFar: [8, -30, -60], hindNear: [58, -14, 22], hindFar: [76, 6, 40] },
  land: { pitch: 24, arch: 0.05, neck: 58, head: -2, tail: 80, foreNear: [18, 10, 4], foreFar: [40, 22, 10], hindNear: [-50, -96, -58], hindFar: [-30, -82, -44] }
}, animalBuilds = {
  goat: { leg: 0.76, girth: 0.46, neck: 0.36, head: 0.43, muzzle: 0.76, bone: 1.12, ear: 0.135, earTurn: 4, tail: 0.17, tuft: 1, horns: 0.13, hoof: !0 },
  fox: { leg: 0.7, girth: 0.32, neck: 0.3, head: 0.4, muzzle: 1.12, bone: 0.8, ear: 0.24, earTurn: -10, tail: 0.75, tuft: 2.6, horns: 0, hoof: !1 },
  deer: { leg: 1.12, girth: 0.38, neck: 0.58, head: 0.36, muzzle: 1, bone: 0.78, ear: 0.24, earTurn: 14, tail: 0.14, tuft: 1, horns: 0, hoof: !0 },
  dog: { leg: 0.74, girth: 0.36, neck: 0.32, head: 0.38, muzzle: 1, bone: 1.05, ear: 0.2, earTurn: 60, tail: 0.5, tuft: 0.7, horns: 0, hoof: !1 }
};
function mixPose(a, b, t) {
  let leg = (p, q) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t), lerp(p[2], q[2], t)];
  return { pitch: lerp(a.pitch, b.pitch, t), arch: lerp(a.arch, b.arch, t), neck: lerp(a.neck, b.neck, t), head: lerp(a.head, b.head, t), tail: lerp(a.tail, b.tail, t), foreNear: leg(a.foreNear, b.foreNear), foreFar: leg(a.foreFar, b.foreFar), hindNear: leg(a.hindNear, b.hindNear), hindFar: leg(a.hindFar, b.hindFar) };
}
var rad2 = (d) => d * Math.PI / 180;
function animal({ x, y, length, pose = "stand", build = "goat", facing = 1 }) {
  let p = typeof pose == "string" ? animalPoses[pose] : pose, b = typeof build == "string" ? animalBuilds[build] : build;
  (!p || !b) && bad("animal: unknown pose or build"), (![x, y, length].every(Number.isFinite) || !(length > 0)) && bad("animal: x, y and length are required numbers");
  let cp = Math.cos(rad2(p.pitch)), sp = Math.sin(rad2(p.pitch)), g = b.girth, thick = b.bone, raw = (u, v) => [x + (u * cp - v * sp) * length * facing, y + (u * sp + v * cp) * length], free = ([px2, py], u, v) => [px2 + u * length * facing, py + v * length], px = (pts) => pts.map(([u, v, c]) => [...raw(u, v), c ?? 0]), a = p.arch, trunk = blob(px([[0.5, -0.12], [0.33, -g * 0.52], [0.05, -g * 0.42 - a], [-0.24, -g * 0.5 - a * 0.7], [-0.44, -g * 0.36], [-0.53, -0.02], [-0.44, g * 0.4], [-0.16, g * 0.36 - a * 0.35], [0.14, g * 0.5 - a * 0.2], [0.4, g * 0.46], [0.53, 0.06]])), leg = (root2, angles, hind) => {
    let l = b.leg, seg = hind ? [0.34 * l, 0.33 * l, 0.27 * l] : [0.32 * l, 0.29 * l, 0.26 * l], pts = [root2], dirs = [];
    angles.forEach((d, i) => {
      let q = pts[i], u2 = Math.sin(rad2(d)), v2 = Math.cos(rad2(d));
      dirs.push([u2, v2]), pts.push(free(q, u2 * seg[i], v2 * seg[i]));
    });
    let w = (hind ? [0.36, 0.235, 0.105, 0.088] : [0.25, 0.165, 0.1, 0.084]).map((v2) => v2 * length * thick), end = pts[3], [u, v] = dirs[2], mid = [lerp(pts[1][0], pts[2][0], 0.55), lerp(pts[1][1], pts[2][1], 0.55)], shape = limb([pts[0], pts[1], mid, pts[2], end], [w[0], w[1], lerp(w[1], w[2], 0.75), w[2], w[3]], { cap: 0.35 }), s = 0.05 * thick, n = [v, -u], back2 = free(end, -n[0] * s - u * 0.03, -n[1] * s - v * 0.03), front = free(end, n[0] * s - u * 0.03, n[1] * s - v * 0.03), foot = b.hoof ? poly([back2, front, free(end, n[0] * s * 1.45 + u * 0.1, n[1] * s * 1.45 + v * 0.1), free(end, -n[0] * s * 0.75 + u * 0.085, -n[1] * s * 0.75 + v * 0.085)], { round: 0.012 * length }) : limb([free(end, -n[0] * 0.02, -n[1] * 0.02), free(end, n[0] * 0.04 + u * 0.04, n[1] * 0.04 + v * 0.04), free(end, n[0] * 0.1 + u * 0.05, n[1] * 0.1 + v * 0.05)], [0.08 * length, 0.095 * length, 0.05 * length]);
    return { shape, foot, joints: pts };
  }, shoulder = raw(0.32, g * 0.16), hip = raw(-0.32, g * 0.02), foreNear = leg(shoulder, p.foreNear, !1), hindNear = leg(hip, p.hindNear, !0), foreFar = leg(raw(0.38, g * 0.16), p.foreFar, !1), hindFar = leg(raw(-0.27, g * 0.06), p.hindFar, !0), na = rad2(90 - p.neck), base = raw(0.36, -g * 0.12), poll = free(base, Math.sin(na) * b.neck, -Math.cos(na) * b.neck), neck = limb([raw(0.24, -0.02), [lerp(base[0], poll[0], 0.42), lerp(base[1], poll[1], 0.42)], poll], [g * 0.98 * length, 0.27 * length, 0.2 * length]), hs = b.head * length, hr = rad2(p.head), hc = Math.cos(hr), hq = Math.sin(hr), m = b.muzzle, centre2 = free(poll, 0.07, -0.015), at = (u, v) => [centre2[0] + (u * hc - v * hq) * hs * facing, centre2[1] + (u * hq + v * hc) * hs], skull = blob([at(-0.42, -0.12), at(-0.2, -0.34), at(0.08, -0.31), at(0.34 * m, -0.08), at(0.58 * m, 0.06), at(0.66 * m, 0.17), at(0.56 * m, 0.29), at(0.32 * m, 0.3), at(0.04, 0.3), at(-0.28, 0.24)]), ear = (u, v, d, size2) => {
    let r = rad2(d + b.earTurn), e = (f, k) => at(u + (Math.sin(r) * f + Math.cos(r) * k) * size2, v + (-Math.cos(r) * f + Math.sin(r) * k) * size2);
    return blob([[...e(-0.1, -0.2), 0], [...e(0.5, -0.36), 0], [...e(1.15, 0.02), 1], [...e(0.55, 0.32), 0], [...e(0, 0.24), 0]]);
  }, es = b.ear / b.head * 1.35, near = ear(-0.24, -0.22, -24, es), farEar = ear(-0.02, -0.28, 12, es * 0.85), horns = b.horns ? [limb([at(-0.08, -0.3), at(-0.12, -0.3 - b.horns * 1.6), at(-0.2, -0.3 - b.horns * 2.9)], [hs * 0.13, hs * 0.1, hs * 0.02])] : [], ta = rad2(p.tail), root = raw(-0.48, -g * 0.24), tl = b.tail * length, dir = (k, w = 0) => [root[0] - Math.cos(ta + w) * tl * k * facing, root[1] - Math.sin(ta + w) * tl * k], tail = b.tail > 0.3 ? limb([root, dir(0.35, -0.2), dir(0.75, 0.1), dir(1.05, 0.3)], [0.09 * length, 0.09 * length * b.tuft, 0.1 * length * b.tuft, 0.02 * length]) : blob([[...raw(-0.44, -g * 0.36), 0], [...dir(0.8, 0.42), 0], [...dir(1.25, 0.3), 1], [...dir(1, 0.1), 1], [...dir(1.3, -0.06), 1], [...dir(0.95, -0.22), 1], [...dir(1.05, -0.5), 1], [...raw(-0.5, -g * 0.02), 0]]), body = union([trunk, neck, skull, foreNear.shape, hindNear.shape, foreNear.foot, hindNear.foot], { smooth: 8e-3 * length }), knee = hindNear.joints[1], elbow = foreNear.joints[1], side = (from, to, k, w) => {
    let dx = to[0] - from[0], dy = to[1] - from[1], l = Math.hypot(dx, dy) || 1;
    return [lerp(from[0], to[0], k) + dy / l * w * length * facing, lerp(from[1], to[1], k) - dx / l * w * length * facing];
  };
  return {
    body,
    far: [foreFar.shape, hindFar.shape],
    hooves: [foreNear.foot, hindNear.foot],
    farHooves: [foreFar.foot, hindFar.foot],
    tail,
    ears: [farEar, near],
    horns,
    length,
    at,
    earInner: ear(-0.235, -0.27, -24, es * 0.6),
    folds: [
      curve([side(hip, knee, 0.25, 0.165 * thick), side(hip, knee, 0.75, 0.15 * thick), side(hip, knee, 1.12, 0.1 * thick)]),
      curve([side(shoulder, elbow, 0.2, -0.13 * thick), side(shoulder, elbow, 0.62, -0.115 * thick), side(shoulder, elbow, 1.05, -0.085 * thick)]),
      curve([raw(0.3, -g * 0.36), raw(0.37, -g * 0.12)])
    ],
    underside: blob(px([[-0.24, g * 0.1], [0.1, g * 0.22], [0.36, g * 0.2], [0.34, g * 0.6], [0, g * 0.6], [-0.3, g * 0.5]])),
    light: blob(px([[0.28, -g * 0.46], [0, -g * 0.36 - a], [-0.3, -g * 0.42 - a * 0.6], [-0.36, -g * 0.16], [0, -g * 0.06 - a * 0.4], [0.24, -g * 0.12]])),
    eye: at(0.12, -0.05),
    cheek: at(-0.08, 0.1),
    nose: at(0.6 * m, 0.13),
    mouth: curve([at(0.63 * m, 0.2), at(0.5 * m, 0.21), at(0.4 * m, 0.17)])
  };
}
function paintAnimal(s, a, { coat, line, shade = mix(line, "#4a86d0", 0.35), cheek = "#e8506a", light = "#fbf8f4", halo = "#f3ecd2", lineWidth = clamp(a.length * 0.019, 1.6, 9), seed = "animal" }) {
  let w = lineWidth, id = (n) => seed + "/" + n, ink = [line, tint(line, { l: 0.08, c: 1.2 })], dark = coat.map((c) => tint(c, { l: -0.05, c: 1.2 })), L = a.length, wet = { pooling: 0.12, rough: 0.12, wobble: L * 4e-3 };
  halo && s.contour([a.body, a.tail, ...a.far, a.ears[1]], { color: halo, width: w * 3.4, slip: w * 0.8, breaks: 0.16, vary: 0.8, tooth: 0.45, pressure: 0.8, opacity: 0.85, seed: id("halo") }), s.wash(a.far, { color: dark, ...wet, seed: id("far") }), a.far.forEach((leg, i) => s.hatch(leg, { color: shade, within: leg, width: w * 1.15, spacing: w * 1.25, angle: 1.15, tooth: 0.45, pressure: 0.85, seed: id("fh" + i) })), s.wash(a.farHooves, { color: [line, shade], ...wet, seed: id("fhoof") }), s.contour(a.far, { color: ink, width: w * 0.9, seed: id("fc") }), s.wash([a.tail, a.ears[0], ...a.horns], { color: coat, ...wet, seed: id("tail") }), s.hatch(a.ears[0], { color: shade, width: w, spacing: w * 1.1, tooth: 0.4, pressure: 0.9, angle: 1.2, seed: id("eh") }), s.contour([a.tail, a.ears[0], ...a.horns], { color: ink, width: w * 0.9, seed: id("tc") }), s.wash(a.body, { color: coat, ...wet, patches: 0.45, angle: 0.9, seed: id("body") }), s.hatch(a.light, { color: light, within: a.body, width: w * 3, spacing: w * 1.9, angle: 1, tooth: 0.85, pressure: 0.62, seed: id("light") }), s.hatch(a.underside, { color: shade, within: a.body, width: w * 0.8, spacing: w * 1.15, angle: 1.1, tooth: 0.75, pressure: 0.5, fade: 0.7, seed: id("under") }), s.wash(a.hooves, { color: [line, shade], ...wet, opacity: 0.92, seed: id("hoof") }), s.contour(a.body, { color: ink, width: w, slip: w * 0.4, overshoot: w * 4, seed: id("line") }), s.wash(a.ears[1], { color: coat, ...wet, seed: id("ear") }), s.hatch(a.earInner, { color: shade, width: w * 0.8, spacing: w * 0.8, tooth: 0.4, angle: 1.3, seed: id("inner") }), s.contour(a.ears[1], { color: line, width: w * 0.85, seed: id("ec") }), s.stroke(a.folds, { color: ink, width: w * 0.95, tooth: 0.3, seed: id("fold") }), s.stroke(a.mouth, { color: line, width: w * 0.7, tooth: 0.2, seed: id("mouth") }), s.dabs([a.eye], { color: line, size: [w * 2, w * 2.1], squash: 0.75, angle: 1.4, seed: id("eye") }), s.dabs([a.nose], { color: line, size: [w * 1.3, w * 1.4], seed: id("nose") }), cheek && (s.dabs([a.cheek], { color: mix(cheek, "#f4a0a0", 0.4), size: L * 0.1, squash: 0.95, tooth: 0.1, seed: id("cheek") }), s.dabs([a.cheek], { color: cheek, size: L * 0.05, squash: 0.95, tooth: 0.1, seed: id("cheek2") }));
}

// engine/src/library/creatures.ts
var rad3 = (d) => d * Math.PI / 180, BUILDS = {
  dog: { length: 1.05, girth: 0.42, leg: 0.13, neck: 0.3, neckWide: 0.27, head: 0.36, skull: 0.25, muzzle: 0.13, ear: 0.2, tail: 0.55, foot: 0.13 },
  cat: { length: 1.25, girth: 0.42, leg: 0.12, neck: 0.18, neckWide: 0.26, head: 0.33, skull: 0.31, muzzle: 0.12, ear: 0.17, tail: 0.95, foot: 0.12 },
  horse: { length: 1, girth: 0.42, leg: 0.1, neck: 0.5, neckWide: 0.24, head: 0.44, skull: 0.2, muzzle: 0.13, ear: 0.13, tail: 0.6, foot: 0.11 },
  deer: { length: 0.92, girth: 0.34, leg: 0.075, neck: 0.46, neckWide: 0.15, head: 0.32, skull: 0.17, muzzle: 0.09, ear: 0.2, tail: 0.15, foot: 0.07 },
  goat: { length: 1, girth: 0.44, leg: 0.1, neck: 0.32, neckWide: 0.2, head: 0.35, skull: 0.2, muzzle: 0.12, ear: 0.19, tail: 0.16, foot: 0.1 },
  bear: { length: 1.3, girth: 0.66, leg: 0.21, neck: 0.16, neckWide: 0.42, head: 0.44, skull: 0.38, muzzle: 0.17, ear: 0.13, tail: 0.05, foot: 0.17, round: 1 },
  elephant: { length: 1, girth: 0.62, leg: 0.2, neck: 0.12, neckWide: 0.42, head: 0.4, skull: 0.46, muzzle: 0.2, ear: 0.44, tail: 0.4, foot: 0.1, trunk: 0.85 }
}, STANCES = {
  stand: { frontNear: [4, -2], frontFar: [10, 0], hindNear: [18, -30, 6], hindFar: [8, -34, 2], pitch: 0, neck: 48, nose: -28 },
  walk: { frontNear: [26, 14], frontFar: [-16, -34], hindNear: [-4, -44, -16], hindFar: [36, -16, 14], pitch: 0, neck: 40, nose: -30 },
  stretch: { frontNear: [68, 60], frontFar: [52, 50], hindNear: [-46, -66, -58], hindFar: [-34, -58, -46], pitch: 3, neck: 28, nose: -14 },
  gather: { frontNear: [30, -72], frontFar: [48, -46], hindNear: [44, -8, 30], hindFar: [60, 6, 44], pitch: -4, neck: 38, nose: -30 },
  graze: { frontNear: [12, 4], frontFar: [-8, -12], hindNear: [16, -30, 6], hindFar: [4, -36, 0], pitch: -6, neck: -46, nose: -72 }
};
function quadruped({ x, y, height, build = "dog", stance = "stand", facing = 1, lift = 0 }) {
  [x, y, height].every(Number.isFinite) || bad("quadruped: x, y and height are required numbers");
  let pick = (table, v, base, who) => {
    let name = typeof v == "string" ? v : v.like ?? base;
    return table[name] || bad("quadruped: unknown " + who + ' "' + name + '". Known: ' + Object.keys(table).join(", ")), typeof v == "string" ? table[name] : { ...table[name], ...v };
  }, b = pick(BUILDS, build, "dog", "build"), s = pick(STANCES, stance, "stand", "stance"), H = height, F = facing < 0 ? -1 : 1, go = (p, d, len) => [p[0] + Math.sin(rad3(d)) * len * F, p[1] + Math.cos(rad3(d)) * len], tilt = rad3(s.pitch), half = b.length * H / 2 - b.girth * H * 0.3, at = (hy) => {
    let shoulder2 = [x + F * half * Math.cos(tilt), hy - half * Math.sin(tilt)], hip2 = [x - F * half * Math.cos(tilt), hy + half * Math.sin(tilt)], drop = b.girth * H * 0.18, reach2 = H * (1 - b.girth * 0.5) - drop, legs2 = {};
    for (let [k, off] of [["frontFar", 0.05], ["frontNear", -0.03]]) {
      let top = [shoulder2[0] + F * off * H, shoulder2[1] + drop], el = go(top, s[k][0], reach2 * 0.5), wr = go(el, s[k][1], reach2 * 0.5);
      legs2[k] = [top, el, wr];
    }
    for (let [k, off] of [["hindFar", 0.04], ["hindNear", -0.03]]) {
      let top = [hip2[0] + F * off * H, hip2[1] + drop * 0.6], kn = go(top, s[k][0], reach2 * 0.42), ho = go(kn, s[k][1], reach2 * 0.4), ft = go(ho, s[k][2], reach2 * 0.3);
      legs2[k] = [top, kn, ho, ft];
    }
    return { shoulder: shoulder2, hip: hip2, legs: legs2 };
  }, j = at(y - H * 0.7), low = Math.max(...Object.values(j.legs).map((l) => l[l.length - 1][1]));
  j = at(y - H * 0.7 + (y - low) - H * 0.03 - lift);
  let g = b.girth * H, { shoulder, hip, legs } = j, w = b.leg * H, up = [Math.sin(tilt) * F, -Math.cos(tilt)], along = [Math.cos(tilt) * F, -Math.sin(tilt)], on = (p, a, u) => [p[0] + along[0] * a * g + up[0] * u * g, p[1] + along[1] * a * g + up[1] * u * g], mid = [(shoulder[0] + hip[0]) / 2, (shoulder[1] + hip[1]) / 2], body = blob([on(shoulder, 0.42, -0.05), on(shoulder, 0.2, 0.5), on(mid, 0, 0.42), on(hip, 0, 0.5), on(hip, -0.42, 0.18), on(hip, -0.36, -0.3), on(mid, 0, -0.42), on(shoulder, 0.1, -0.56)]), root = on(shoulder, 0.16, 0.2), dir = (deg) => [Math.cos(rad3(deg)) * F, -Math.sin(rad3(deg))], n = dir(s.neck), poll = [root[0] + n[0] * b.neck * H, root[1] + n[1] * b.neck * H], f = dir(s.nose), q = [f[1] * F, -f[0] * F], hd = (a, u) => [poll[0] + f[0] * a * H + q[0] * u * H, poll[1] + f[1] * a * H + q[1] * u * H], L = b.head, K = b.skull, M = b.muzzle, skull = blob([hd(-K * 0.42, 0.02), hd(-K * 0.1, K * 0.5), hd(L * 0.38, K * 0.4), hd(L * 0.62, M * 0.62), hd(L * 0.8, M * 0.42), hd(L * 0.82, -M * 0.35), hd(L * 0.6, -M * 0.62), hd(L * 0.2, -K * 0.55), hd(-K * 0.25, -K * 0.42)]), lobe = (a, r) => blob([0, 1, 2, 3, 4, 5].map((i) => hd(a + Math.cos(i * 1.047) * r * 0.5, K * 0.42 + b.ear * 0.3 + Math.sin(i * 1.047) * r * 0.55))), flap = (a) => blob([hd(a + 0.02, K * 0.42), hd(a - b.ear * 0.45, K * 0.5), hd(a - b.ear * 0.95, K * 0.2), hd(a - b.ear * 0.85, -K * 0.45), hd(a - b.ear * 0.4, -K * 0.85), hd(a - 0.02, -K * 0.3)]), ear = (a, lean) => b.trunk ? flap(a + lean * 2) : b.round ? lobe(a - K * 0.12 + lean * 3, b.ear) : limb([hd(a, K * 0.36), hd(a - b.ear * 0.1 + lean * 0.5, K * 0.36 + b.ear * 0.6), hd(a - b.ear * 0.3 + lean, K * 0.36 + b.ear * 1.05)], [K * H * 0.32, K * H * 0.36, K * H * 0.06], { cap: 0.3 }), foot = (leg) => {
    let e = leg[leg.length - 1];
    return limb([[e[0] - F * w * 0.25, e[1] - w * 0.05], [e[0] + F * b.foot * H * 0.75, e[1] + w * 0.12]], [w * 0.8, w * 0.62], { cap: 0.35 });
  }, rump = on(hip, -0.38, 0.3), t = b.tail * H, out2 = { joints: j, body, neck: limb([on(shoulder, -0.02, 0.02), root, poll], [g * 0.8, (g * 0.8 + b.neckWide * H) / 2, b.neckWide * H * 0.92]), head: skull, earNear: ear(-K * 0.05, 0), earFar: ear(K * 0.18, 0.03), tail: limb([rump, [rump[0] - F * t * 0.4, rump[1] + t * 0.12], [rump[0] - F * t * 0.62, rump[1] + t * 0.75]], [w * 0.7, w * 0.6, w * 0.3]) };
  for (let k of ["frontNear", "frontFar"]) out2[k] = limb(legs[k], [w * 1.75, w * 1.05, w * 0.8]);
  for (let k of ["hindNear", "hindFar"]) out2[k] = limb(legs[k], [g * 0.72, w * 1.35, w * 0.85, w * 0.8]);
  if (out2.feet = { frontNear: foot(legs.frontNear), frontFar: foot(legs.frontFar), hindNear: foot(legs.hindNear), hindFar: foot(legs.hindFar) }, b.trunk) {
    let tip = hd(L * 0.7, 0), T2 = b.trunk * H;
    out2.trunk = limb([hd(L * 0.42, 0), tip, [tip[0] + F * T2 * 0.12, tip[1] + T2 * 0.42], [tip[0] + F * T2 * 0.08, tip[1] + T2 * 0.74], [tip[0] + F * T2 * 0.26, tip[1] + T2 * 0.84]], [K * H * 0.7, M * H * 0.95, M * H * 0.7, M * H * 0.52, M * H * 0.42]);
  }
  return { ...out2, eye: hd(L * 0.24, K * 0.12), cheek: hd(L * 0.2, -K * 0.16), nose: hd(L * 0.8, M * 0.12), mouth: [hd(L * 0.78, -M * 0.2), hd(L * 0.6, -M * 0.28), hd(L * 0.46, -M * 0.16)], headAt: hd };
}
function bird({ x, y, height, facing = 1, lean = 45, wing = "folded", leg = 0.16, neck = 0.08, beak = 0.1, tail = 0.38, plump = 1, look: look2 = 0, lift = 0 }) {
  [x, y, height].every(Number.isFinite) || bad("bird: x, y and height are required numbers"), ["folded", "up", "down"].includes(wing) || bad("bird: wing is folded, up or down");
  let F = facing < 0 ? -1 : 1, H = height, size2 = H * (1 - leg - neck) * 0.72, a = rad3(lean), ax = [Math.sin(a) * F, -Math.cos(a)], back2 = [-Math.cos(a) * F, -Math.sin(a)], c = [x + ax[0] * size2 * 0.1, y - lift - leg * H - size2 * 0.36], on = (u, v) => [c[0] + ax[0] * u * size2 + back2[0] * v * size2, c[1] + ax[1] * u * size2 + back2[1] * v * size2], fat = 0.3 * plump, body = blob([on(0.5, 0), on(0.3, fat * 0.8), on(-0.1, fat * 0.92), on(-0.5, fat * 0.42), on(-0.56, 0), on(-0.34, -fat * 0.7), on(0.05, -fat * 1.12), on(0.36, -fat * 0.8)]), r = size2 * 0.23, base = on(0.42, fat * 0.15), hx = base[0] + ax[0] * neck * H * 0.4 + F * r * 0.25, hy = base[1] - neck * H - r * 0.55, turn = rad3(look2), h = (u, v) => [hx + (Math.cos(turn) * u * F + Math.sin(turn) * v * F) * r, hy + (Math.sin(turn) * u - Math.cos(turn) * v) * r], bk = beak * H / r, root = on(0.22, fat * 0.35), span2 = size2 * 1.15, feather = wing === "folded" ? blob([on(0.3, fat * 0.35), on(0.1, fat * 0.72), on(-0.35, fat * 0.7), [...on(-0.78, fat * 0.34), 1], on(-0.3, -fat * 0.1), on(0.08, -fat * 0.28)]) : (() => {
    let d = wing === "up" ? -1 : 1, p = (u, v) => [root[0] - F * u * span2, root[1] + d * v * span2];
    return blob([[...p(-0.12, 0), 1], p(-0.1, 0.45), p(0.12, 0.88), [...p(0.42, 1.12), 1], p(0.46, 0.76), p(0.52, 0.42), [...p(0.42, 0.04), 1]]);
  })(), hip = on(-0.08, -fat * 0.75), legs = [-0.06, 0.08].map((o) => {
    let top = [hip[0] + o * size2 * F, hip[1]], foot = [x + F * o * size2 * 1.5, y - lift], knee = [(top[0] + foot[0]) / 2 - F * leg * H * 0.16, (top[1] + foot[1]) / 2];
    return [top, knee, foot];
  });
  return {
    joints: { shoulder: base, centre: c },
    hips: legs.map((l) => l[0]),
    belly: blob([on(0.3, -fat * 0.95), on(0.02, -fat * 0.25), on(-0.45, -fat * 0.1), on(-0.4, -fat * 0.75), on(0.05, -fat * 1.15)]),
    body,
    head: blob([h(1, 0.05), h(0.55, 0.82), h(-0.35, 0.92), h(-0.98, 0.1), h(-0.6, -0.78), h(0.45, -0.8)]),
    neck: limb([on(0.28, 0), base, [hx - F * r * 0.2, hy + r * 0.2]], [size2 * 0.44, size2 * 0.3, r * 1.35]),
    beak: { upper: blob([[...h(0.86, 0.36), 1], h(0.9 + bk * 0.5, 0.24), [...h(0.9 + bk, -0.08), 1], [...h(0.86, -0.06), 1]]), lower: blob([[...h(0.86, -0.06), 1], [...h(0.9 + bk * 0.82, -0.1), 1], [...h(0.8, -0.36), 1]]) },
    tail: limb([on(-0.42, fat * 0.18), on(-0.5 - tail * H / size2, fat * 0.2)], [size2 * 0.2, size2 * 0.26], { cap: 0.12 }),
    wing: feather,
    legs: legs.map((l) => curve(l)),
    feet: legs.map((l) => l[2]),
    eye: h(0.36, 0.22),
    cheek: h(0.12, -0.3),
    headAt: h,
    wingRoot: root
  };
}

// engine/src/library/comic.ts
function panels({ x, y, w, h, rows, gutter = 18, slant = 0 }) {
  (!rows?.length || rows.some((r) => !(r.height > 0) || !r.cells?.length || r.cells.some((c) => !(c > 0)))) && bad("panels: rows need a height and cells, all above 0");
  let tall = rows.reduce((s, r) => s + r.height, 0), free = h - gutter * (rows.length - 1), out2 = [], top = y;
  for (let row of rows) {
    let height = free * row.height / tall, total = row.cells.reduce((s, c) => s + c, 0), room = w - gutter * (row.cells.length - 1), left = x;
    row.cells.forEach((cell, i) => {
      let width = room * cell / total, a = i ? slant * (i % 2 ? 1 : -1) : 0, b = i < row.cells.length - 1 ? slant * (i % 2 ? -1 : 1) : 0;
      out2.push({ ...poly([[left + a, top], [left + width + b, top], [left + width - b, top + height], [left - a, top + height]]), x: left, y: top, w: width, h: height }), left += width + gutter;
    }), top += height + gutter;
  }
  return out2;
}
function balloon({ x, y, w, h, to, kind = "speech" }) {
  let cx = x + w / 2, cy = y + h / 2;
  if (kind === "caption") return { shape: poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], { round: 4 }), dots: [] };
  let body = curve(Array.from({ length: 16 }, (_, i) => {
    let a2 = i / 16 * Math.PI * 2, c = Math.cos(a2), s = Math.sin(a2), f = (v) => Math.sign(v) * Math.abs(v) ** 0.72;
    return [cx + f(c) * w / 2 * 1.08, cy + f(s) * h / 2 * 1.12];
  }), { closed: !0 });
  if (!to) return { shape: body, dots: [] };
  to = [lerp(to[0], cx, 0.24), lerp(to[1], cy, 0.24)];
  let a = Math.atan2(to[1] - cy, to[0] - cx), root = [cx + Math.cos(a) * w * 0.3, cy + Math.sin(a) * h * 0.34];
  if (kind === "thought") return { shape: body, dots: [0.5, 0.72, 0.9].map((t, i) => ellipse(lerp(cx + Math.cos(a) * w * 0.5, to[0], t), lerp(cy + Math.sin(a) * h * 0.5, to[1], t), Math.min(11, Math.hypot(to[0] - cx, to[1] - cy) * 0.09) * (1 - i * 0.27), Math.min(9, Math.hypot(to[0] - cx, to[1] - cy) * 0.075) * (1 - i * 0.27))) };
  let n = [-Math.sin(a), Math.cos(a)], half = Math.min(w, h) * 0.16, mid = [lerp(root[0], to[0], 0.6) + n[0] * half * 0.7, lerp(root[1], to[1], 0.6) + n[1] * half * 0.7], tail = curve([[root[0] + n[0] * half, root[1] + n[1] * half, 1], mid, [to[0], to[1], 1], [lerp(root[0], to[0], 0.5), lerp(root[1], to[1], 0.5)], [root[0] - n[0] * half, root[1] - n[1] * half, 1]], { closed: !0 });
  return { shape: union([body, tail], { smooth: 1.5 }), dots: [] };
}
var GLYPHS = {
  A: [0.62, "0 1 .31 0 .62 1", ".13 .64 .5 .64"],
  B: [0.56, "0 0 0 1", "~0 0 .42 .05 .44 .38 0 .47", "~0 .47 .54 .55 .52 .95 0 1"],
  C: [0.6, "~.58 .16 .3 0 .02 .3 .04 .78 .32 1 .6 .84"],
  D: [0.62, "0 0 0 1", "~0 0 .5 .1 .62 .5 .48 .92 0 1"],
  E: [0.5, ".5 0 0 0 0 1 .5 1", "0 .48 .4 .48"],
  F: [0.48, ".48 0 0 0 0 1", "0 .48 .38 .48"],
  G: [0.64, "~.6 .16 .32 0 .02 .3 .05 .8 .34 1 .62 .86", ".62 .9 .62 .54 .36 .54"],
  H: [0.6, "0 0 0 1", ".6 0 .6 1", "0 .5 .6 .5"],
  I: [0.12, ".06 0 .06 1"],
  J: [0.44, "~.42 0 .42 .5 .4 .86 .2 1 0 .82"],
  K: [0.56, "0 0 0 1", ".54 0 0 .56", ".17 .42 .56 1"],
  L: [0.46, "0 0 0 1 .46 1"],
  M: [0.76, "0 1 .06 0 .38 .66 .7 0 .76 1"],
  N: [0.62, "0 1 0 0 .62 1 .62 0"],
  O: [0.66, "~.33 0 .04 .2 0 .55 .1 .9 .36 1 .62 .8 .66 .4 .56 .1 .33 0"],
  P: [0.54, "0 1 0 0", "~0 0 .48 .06 .52 .4 0 .54"],
  Q: [0.68, "~.33 0 .04 .2 0 .55 .1 .9 .36 1 .62 .8 .66 .4 .56 .1 .33 0", ".42 .72 .7 1.08"],
  R: [0.58, "0 1 0 0", "~0 0 .48 .06 .5 .4 0 .52", ".2 .52 .58 1"],
  S: [0.52, "~.5 .14 .26 0 .03 .2 .14 .42 .4 .54 .5 .78 .28 1 0 .86"],
  T: [0.58, "0 0 .58 0", ".29 0 .29 1"],
  U: [0.6, "~0 0 .01 .6 .1 .92 .32 1 .54 .9 .6 .6 .6 0"],
  V: [0.6, "0 0 .3 1 .6 0"],
  W: [0.84, "0 0 .2 1 .42 .34 .64 1 .84 0"],
  X: [0.58, "0 0 .58 1", ".58 0 0 1"],
  Y: [0.56, "0 0 .28 .5 .56 0", ".28 .5 .28 1"],
  Z: [0.56, "0 0 .56 0 0 1 .56 1"],
  0: [0.54, "~.27 0 .02 .3 .04 .8 .27 1 .5 .75 .52 .25 .27 0"],
  1: [0.24, "0 .2 .18 0 .18 1"],
  2: [0.5, "~.02 .22 .2 0 .46 .14 .42 .42 .02 1", ".02 1 .5 1"],
  3: [0.5, "~.02 .1 .3 0 .46 .2 .2 .46", "~.2 .46 .52 .6 .44 .94 .2 1 0 .88"],
  4: [0.54, ".4 1 .4 0 0 .68 .54 .68"],
  5: [0.5, ".46 0 .06 0 .04 .42", "~.04 .42 .4 .4 .5 .7 .3 1 0 .9"],
  6: [0.5, "~.42 0 .08 .4 .02 .8 .26 1 .5 .8 .36 .52 .04 .66"],
  7: [0.5, "0 0 .5 0 .16 1"],
  8: [0.5, "~.25 0 .04 .2 .25 .46 .5 .76 .25 1 0 .76 .25 .46 .46 .2 .25 0"],
  9: [0.5, "~.48 .34 .22 .5 .02 .26 .24 0 .48 .2 .44 .7 .16 1"],
  ".": [0.1, ".04 .97 .07 1"],
  ",": [0.12, ".08 .93 .02 1.14"],
  "!": [0.12, ".06 0 .06 .68", ".05 .97 .07 1"],
  "?": [0.46, "~.02 .18 .22 0 .45 .18 .24 .46 .22 .68", ".21 .97 .23 1"],
  "'": [0.14, ".1 -.04 .03 .32"],
  '"': [0.32, ".1 -.04 .05 .32", ".28 -.04 .23 .32"],
  $: [0.52, "~.5 .14 .26 0 .03 .2 .14 .42 .4 .54 .5 .78 .28 1 0 .86", ".3 -.16 .22 1.16"],
  "%": [0.78, "~.18 0 .02 .12 .04 .36 .18 .44 .33 .3 .32 .1 .18 0", ".66 0 .12 1", "~.6 .56 .45 .7 .47 .92 .6 1 .75 .86 .74 .66 .6 .56"],
  "-": [0.34, "0 .55 .34 .53"],
  ":": [0.1, ".04 .4 .06 .43", ".04 .94 .06 .97"],
  "&": [0.6, "~.58 1 .1 .3 .24 0 .4 .2 .06 .66 .16 1 .42 .9 .58 .56"],
  "(": [0.22, "~.2 -.05 .02 .5 .2 1.05"],
  ")": [0.22, "~.02 -.05 .2 .5 .02 1.05"]
}, letters = Object.keys(GLYPHS).join("");
function lettering(text2, { x = 0, y = 0, size: size2 = 24, width = 1 / 0, align = "center", leading = 1.5, spacing = 0.2, seed = "letters", loose = 1 } = {}) {
  let clean = String(text2).normalize("NFC").replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").replace(/…/g, "...").toUpperCase(), missing = [...new Set(clean.replace(/\s/g, ""))].filter((c) => !GLYPHS[c]);
  missing.length && bad("lettering: no hand-drawn form for " + missing.join(" ") + ". It has " + letters + ". Set other scripts as HTML or canvas text with a suitable font.");
  let wide = (word) => [...word].reduce((s, c) => s + (GLYPHS[c][0] + spacing) * size2, -spacing * size2), gap = 0.62 * size2, lines = [];
  for (let para of clean.split(`
`)) {
    let line = [], used = 0;
    for (let word of para.split(/\s+/).filter(Boolean)) {
      let n = wide(word);
      line.length && used + gap + n > width && (lines.push({ line, used }), line = [], used = 0), used += (line.length ? gap : 0) + n, line.push(word);
    }
    lines.push({ line, used });
  }
  let w = Math.max(...lines.map((l) => l.used)), rng = makeRng(seed + text2), strokes = [];
  return lines.forEach(({ line, used }, row) => {
    let px = x + (align === "center" ? (w - used) / 2 : align === "right" ? w - used : 0);
    for (let word of line) {
      for (let ch of word) {
        let [gw, ...marks] = GLYPHS[ch], dy = (rng() - 0.5) * 0.07 * size2 * loose, lean = (rng() - 0.5) * 0.09 * loose, grow = 1 + (rng() - 0.5) * 0.08 * loose;
        for (let m of marks) {
          let smooth3 = m[0] === "~", v = m.replace("~", "").split(" ").map(Number), pts = [];
          for (let i = 0; i < v.length; i += 2) {
            let gy = v[i + 1] * grow, p = [px + (v[i] - (gy - 0.5) * lean) * size2, y + row * size2 * leading + dy + gy * size2];
            pts.push(smooth3 ? p : [...p, 1]);
          }
          strokes.push(curve(pts, { steps: smooth3 ? 6 : 4 }));
        }
        px += (gw + spacing) * size2;
      }
      px += gap - spacing * size2;
    }
  }), { strokes, w, h: size2 + (lines.length - 1) * size2 * leading, lines: lines.length };
}
function say(sheet, text2, { x, y, to, within, kind = "speech", size: size2 = 20, width = size2 * 13, line = "#43302c", fill: fill2 = "#fffaf0", seed = text2 }) {
  let pad = size2 * 0.8, m = lettering(text2, { size: size2, width: Math.min(width, within ? within.w - size2 * 4 : 1 / 0) });
  if (within) {
    let gap = size2 * 0.7;
    x = Math.max(within.x + gap, Math.min(within.x + within.w - gap - m.w - pad * 2, x)), y = Math.max(within.y + gap, Math.min(within.y + within.h - gap - m.h - pad * 1.7, y));
  }
  let box = { x, y, w: m.w + pad * 2, h: m.h + pad * 1.7 }, b = balloon({ ...box, to: to ?? null, kind });
  return sheet.wash([b.shape, ...b.dots], { color: fill2, opacity: 1, patches: 0, pooling: 0.1, mottle: 0.25, seed: seed + ":fill" }), sheet.contour([b.shape, ...b.dots], { color: line, width: size2 * 0.14, slip: 1, wobble: 1.2, breaks: 0, seed: seed + ":edge" }), sheet.stroke(lettering(text2, { x: x + pad, y: y + pad * 0.85, size: size2, width: m.w + 1, seed }).strokes, { color: line, width: size2 * 0.145, tooth: 0.15, wobble: 0.3, taper: 0.2, seed: seed + ":words" }), box;
}
function paintPanel(page, panel, paint, { size: size2, border = "#0d4b8c", borderWidth, seed = Math.round(panel.x) + "-" + Math.round(panel.y) } = {}) {
  let box = bounds2(panel), own = size2 ?? { w: box.w, h: box.h }, scale = Math.max(box.w / own.w, box.h / own.h), x = box.x + (box.w - own.w * scale) / 2, y = box.y + (box.h - own.h * scale) / 2, within = { closed: !0, pts: panel.pts.map(([px, py]) => [(px - x) / scale, (py - y) / scale]) };
  paint(page.view({ x, y, scale, within, seed: "panel" + seed }), own), border && page.contour({ pts: panel.pts, closed: !0 }, { color: border, ...borderWidth ? { width: borderWidth } : {}, overshoot: borderWidth ? borderWidth * 3 : 16, breaks: 0.02, seed: "border" + seed });
}

// engine/src/library/portrait.ts
function paintFace(s, h, { skin: skin2, line, iris = "#4a3426", lips = mix(skin2.flush, line, 0.18), brow = line, smile = 0.2, open = 0.7, gaze = h.turn, age = 0, light = h.turn > 0 ? "left" : "right", lineWidth = h.size * 0.013, seed = "face" }) {
  let id = (n2) => seed + "/" + n2, w = lineWidth, S = h.size, at = h.at, axis = h.turn * 0.27, drop = (h.nose.base[1] - at(axis * 1.12, 0.2)[1]) / S, side = light === "left" ? 1 : -1, wide = 0.09, P = (u, v, c = 0) => [...at(u, v + drop), c], face2 = { all: [h.skull] };
  for (let e of ["left", "right"]) if (h.ears.hidden !== e) {
    let [ex, ey] = h.ears[e], d = e === "left" ? -1 : 1, ear = blob([[ex, ey - S * 0.09], [ex + d * S * 0.055, ey - S * 0.08], [ex + d * S * 0.06, ey + S * 0.01], [ex + d * S * 0.025, ey + S * 0.09], [ex - d * S * 0.01, ey + S * 0.07]]);
    s.wash(ear, { color: [skin2.flush, ...skin2.base], pooling: 0.2, rough: 0.1, patches: 0.2, seed: id("ear" + e) }), s.contour(ear, { color: line, width: w * 0.8, seed: id("earline" + e) });
  }
  s.wash(h.skull, { color: skin2.base, patches: 0.32, pooling: 0.12, rough: 0.12, mottle: 0.5, angle: 1.1, seed: id("skin") });
  let cool = mix(skin2.base[0], skin2.shadow, 0.55), warm = mix(skin2.base[0], skin2.flush, 0.45);
  s.wash(blob([P(side * 0.4, -0.3), P(side * 0.27 + axis * 0.2, -0.16), P(side * 0.27 + axis * 0.3, 0.06), P(side * 0.2 + axis * 0.4, 0.22), P(side * 0.12 + axis * 0.5, 0.4), P(side * 0.2, 0.56), P(side * 0.46, 0.4), P(side * 0.5, 0)]), { color: [cool, warm], within: face2, opacity: 0.72, patches: 0.5, rough: 0.7, angle: 1.2, seed: id("shade") }), s.wash(blob([P(axis * 0.8 - 0.13, 0.4), P(axis * 0.8, 0.375), P(axis * 0.8 + 0.14, 0.4), P(axis * 0.8 + 0.09, 0.44), P(axis * 0.8 - 0.09, 0.44)]), { color: [cool, warm], within: face2, opacity: 0.4, soft: S * 0.012, seed: id("underlip") }), s.wash([h.eyes.left, h.eyes.right].map(([x, y], i) => ellipse(x, y - S * 0.012, S * wide * 1.25 * ((i ? "right" : "left") === h.eyes.far ? h.eyes.farScale : 1), S * 0.062)), { color: [cool, warm], within: face2, opacity: 0.5, soft: S * 0.012, seed: id("sockets") });
  for (let c of ["left", "right"]) {
    let [x, y] = h.cheeks[c], k = c === h.eyes.far ? h.eyes.farScale : 1;
    s.wash(ellipse(x, y, S * 0.1 * k, S * 0.07), { color: [skin2.flush, warm], within: face2, soft: S * 0.024, opacity: 0.62, seed: id("cheek" + c) }), s.hatch(ellipse(x, y, S * 0.1 * k, S * 0.062), { color: skin2.flush, within: face2, width: w * 2.6, spacing: w * 2.4, angle: -0.7, pressure: 0.42, tooth: 0.9, seed: id("rouge" + c) });
  }
  s.hatch(blob([P(side * 0.36, -0.12), P(side * 0.27 + axis * 0.3, 0.1), P(side * 0.16 + axis * 0.4, 0.36), P(side * 0.3, 0.42), P(side * 0.44, 0.1)]), { color: skin2.shadow, within: face2, width: w * 1.6, spacing: w * 2.8, angle: -1.05, pressure: 0.6, tooth: 0.62, seed: id("hatch") });
  let pale = tint(skin2.base[skin2.base.length - 1], { l: 0.055, c: 0.8 });
  s.wash([limb([P(axis - side * 0.17, -0.27), P(axis - side * 0.02, -0.29)], [S * 0.035, S * 0.05]), limb([P(axis * 1.1 - side * 0.012, -0.03), P(axis * 1.35 - side * 0.018, 0.12)], [S * 0.02, S * 0.034]), limb([P(axis - side * 0.27, 0.07), P(axis - side * 0.17, 0.1)], [S * 0.03, S * 0.02])], { color: pale, dry: 0.3, opacity: 0.75, seed: id("light") });
  for (let e of ["left", "right"]) {
    let d = e === "left" ? -1 : 1, k = (e === h.eyes.far ? h.eyes.farScale : 1) * S, [ex, ey] = h.eyes[e], c = Math.cos(h.tilt * Math.PI / 180), q = Math.sin(h.tilt * Math.PI / 180), E = (u, v, corner = 0) => {
      let x = u * k * wide * d, y = v * S * wide;
      return [ex + x * c - y * q, ey + x * q + y * c, corner];
    }, up = 0.12 + 0.52 * open, low = 0.3 * Math.min(1, open * 1.4);
    if (open > 0.12) {
      let white2 = blob([E(-0.95, 0.14, 1), E(-0.4, -up * 0.85), E(0.2, -up), E(0.75, -up * 0.45), E(1, 0.02, 1), E(0.45, low), E(-0.3, low * 1.05)]);
      s.wash(white2, { color: ["#fbf4ea", "#e6dfe2"], patches: 0, pooling: 0.2, rough: 0.05, wobble: 0, seed: id("white" + e) });
      let gx = gaze * 0.34 * d, pupil = E(gx, -up * 0.3);
      s.wash(ellipse(pupil[0], pupil[1], S * wide * 0.43, S * wide * 0.46), { color: [iris, tint(iris, { l: 0.1 })], within: white2, patches: 0, rough: 0, wobble: 0, pooling: 0.6, opacity: 1, seed: id("iris" + e) }), s.wash(ellipse(pupil[0], pupil[1], S * wide * 0.2, S * wide * 0.22), { color: tint(line, { l: -0.12 }), within: white2, patches: 0, rough: 0, wobble: 0, mottle: 0.1, opacity: 1, seed: id("pupil" + e) }), s.wash(ellipse(pupil[0] - side * S * 0.014, pupil[1] - S * 0.014, S * 85e-4), { color: "#fffaf2", patches: 0, rough: 0, wobble: 0, mottle: 0, opacity: 1, seed: id("glint" + e) }), s.stroke(curve([E(-0.5, low * 1.2), E(0.3, low * 1.2), E(0.85, 0.12)]), { color: skin2.shadow, width: w * 0.7, tooth: 0.45, seed: id("lower" + e) }), s.stroke(curve([E(-0.8, -up * 0.95), E(0.1, -up * 1.55), E(1, -up * 0.75)]), { color: skin2.shadow, width: w * 0.8, tooth: 0.5, seed: id("fold" + e) });
    }
    let lid = open > 0.12 ? curve([E(-1, 0.18), E(-0.45, -up * 0.85), E(0.2, -up * 1.04), E(0.8, -up * 0.42), E(1.22, -0.06)]) : curve([E(-1, 0), E(-0.3, 0.3), E(0.4, 0.3), E(1.15, -0.02)]);
    s.stroke(lid, { color: line, width: w * 1.5, tooth: 0.2, taper: 0.8, wobble: 0.3, seed: id("lid" + e) });
    let b = -0.1 - open * 0.012, bu = axis + d * 0.165 * (e === h.eyes.far ? h.eyes.farScale : 1), bw = 0.115 * (k / S);
    if (s.wash(limb([P(bu - d * bw * 0.85, b + 0.01), P(bu + d * bw * 0.1, b - 0.026), P(bu + d * bw * 1.05, b + 0.012)], [S * 0.03, S * 0.028, S * 7e-3]), { color: [brow, tint(brow, { l: 0.08 })], dry: 0.25, opacity: 0.92, seed: id("brow" + e) }), age > 0.25) for (let i = 0; i < Math.round(age * 3); i++) s.stroke(curve([E(1.25, -0.1 + i * 0.35), E(1.75, -0.2 + i * 0.55)]), { color: skin2.shadow, width: w * 0.7, tooth: 0.5, seed: id("crow" + e + i) });
  }
  let n = (u, v) => P(axis * 1.2 + u, v), far = h.turn >= 0 ? 1 : -1;
  s.stroke(curve([n(far * 0.035 - axis * 0.12, -0.05), n(far * 0.04 + axis * 0.05, 0.05), n(far * 0.045 + axis * 0.32, 0.15), n(far * 0.012 + axis * 0.2, 0.196)]), { color: mix(line, skin2.shadow, 0.35), width: w * 0.95, tooth: 0.3, seed: id("nose") }), s.stroke([curve([n(-0.052, 0.185), n(-0.06, 0.16), n(-0.046, 0.142)]), curve([n(0.05, 0.188), n(0.062, 0.165), n(0.052, 0.147)])], { color: line, width: w * 0.8, tooth: 0.3, seed: id("wings") }), s.wash([ellipse(...n(-0.026, 0.196).slice(0, 2), S * 0.013, S * 6e-3), ellipse(...n(0.03, 0.196).slice(0, 2), S * 0.012, S * 6e-3)], { color: mix(line, skin2.flush, 0.3), patches: 0, rough: 0.05, wobble: 0, opacity: 0.8, seed: id("nostrils") });
  let m = axis * 1.08, lift = -smile * 0.03, mw = 0.108 * lerp(1, 0.88, Math.abs(h.turn)) * (1 + Math.max(0, smile) * 0.14), farIn = 1 - Math.abs(h.turn) * 0.25, L = far > 0 ? 1 : farIn, R = far > 0 ? farIn : 1, upper = blob([P(m - mw * L, 0.312 + lift, 1), P(m - mw * 0.4 * L, 0.29), P(m - 0.018, 0.279), P(m, 0.286), P(m + 0.018, 0.279), P(m + mw * 0.4 * R, 0.29), P(m + mw * R, 0.312 + lift, 1), P(m, 0.314)]), lower = blob([P(m - mw * 0.92 * L, 0.312 + lift, 1), P(m, 0.314), P(m + mw * 0.92 * R, 0.312 + lift, 1), P(m + mw * 0.45 * R, 0.35), P(m, 0.362), P(m - mw * 0.45 * L, 0.35)]);
  if (s.wash(lower, { color: [lips, tint(lips, { l: 0.08 })], patches: 0.2, pooling: 0.2, rough: 0.08, wobble: 0, seed: id("lower") }), s.wash(upper, { color: [tint(lips, { l: -0.07 }), lips], patches: 0, pooling: 0.2, rough: 0.08, wobble: 0, seed: id("upper") }), s.stroke(curve([P(m - mw * 1.08 * L, 0.306 + lift * 1.3), P(m - mw * 0.4 * L, 0.318 + lift * 0.1), P(m, 0.313), P(m + mw * 0.4 * R, 0.318 + lift * 0.1), P(m + mw * 1.08 * R, 0.306 + lift * 1.3)]), { color: line, width: w * 1.05, tooth: 0.25, wobble: 0.3, seed: id("mouth") }), age > 0.2) for (let d of [-1, 1]) s.stroke(curve([n(d * 0.07, 0.17), n(d * 0.115, 0.24), P(m + d * (mw + 0.035), 0.32)]), { color: skin2.shadow, width: w * (0.6 + age * 0.6), tooth: 0.5, seed: id("smile" + d) });
  if (age > 0.4) for (let i = 0; i < 2; i++) s.stroke(curve([P(axis - 0.16, -0.21 - i * 0.055), P(axis, -0.225 - i * 0.055), P(axis + 0.15, -0.205 - i * 0.055)]), { color: skin2.shadow, width: w * 0.7, tooth: 0.55, seed: id("brow" + i) });
  s.contour(h.skull, { color: [line, tint(line, { l: 0.07, c: 1.15 })], width: w * 1.25, breaks: 0.03, slip: w * 0.4, seed: id("jaw") });
}
function paintFigure(s, f, { skin: skin2, line, top, bottom, hair, shoes = line, lineWidth = f.headSize * 0.05, seed = "figure" }) {
  let id = (n) => seed + "/" + n, w = lineWidth, H = f.headSize, calm = { pooling: 0.15, rough: 0.12, patches: 0.35, wobble: H * 0.012 }, dress = (shapes, color, n) => s.wash(shapes, { color, ...calm, seed: id(n) }).contour(shapes, { color: line, width: w, slip: w * 0.35, overshoot: w * 3, seed: id(n + "line") });
  dress([f.armL], top.map((c) => tint(c, { l: -0.05 })), "armL"), dress([f.handL], skin2.base, "handL"), dress([f.legL], bottom.map((c) => tint(c, { l: -0.05 })), "legL"), dress([f.footL], [shoes], "footL"), dress([f.legR], bottom, "legR"), dress([f.footR], [shoes], "footR"), s.wash(f.neck, { color: [mix(skin2.base[0], skin2.shadow, 0.3)], ...calm, seed: id("neck") }), dress([f.torso], top, "torso"), s.hatch(f.torso, { color: line, within: f.torso, width: w * 1.2, spacing: w * 3.4, angle: 1.1, pressure: 0.45, tooth: 0.75, seed: id("fold") }), dress([f.armR], top, "armR"), dress([f.handR], skin2.base, "handR");
  let h = f.head, a = h.at, t = h.turn * 0.27, eye = (d) => h.eyes[d < 0 ? "left" : "right"];
  s.wash(h.skull, { color: skin2.base, ...calm, seed: id("face") }), s.wash([ellipse(...h.cheeks.left, H * 0.09), ellipse(...h.cheeks.right, H * 0.09)], { color: skin2.flush, within: h.skull, soft: H * 0.03, opacity: 0.6, seed: id("cheeks") }), s.contour(h.skull, { color: line, width: w * 0.85, slip: w * 0.3, seed: id("faceline") }), s.wash(blob([a(-0.42 + t * 0.2, 0.05), a(-0.44, -0.3), a(-0.1, -0.58), a(0.3, -0.5), a(0.45, -0.2), a(0.4 + t * 0.2, 0.02), a(0.3 + t * 0.5, -0.2), a(t, -0.27), a(-0.28 + t * 0.5, -0.17)]), { color: [hair, tint(hair, { l: 0.08 })], ...calm, seed: id("hair") }), s.dabs([eye(-1), eye(1)], { color: line, size: H * 0.075, squash: 0.9, tooth: 0, seed: id("eyes") }), s.stroke(curve([h.mouth.left, h.mouth.centre, h.mouth.right]), { color: line, width: w * 0.6, tooth: 0.2, seed: id("mouth") });
}

// engine/src/library/objects.ts
function paintTree(s, { x, y, height: H, leaf, bark = ["#6b4a3a", "#8a6248"], light = tint(leaf[leaf.length - 1], { l: 0.12 }), line = null, kind = "round", lean = 0, seed = "tree@" + Math.round(x) + "," + Math.round(y) }) {
  let id = (n) => seed + "/" + n, r = makeRng(s.seed + "/" + id("r")), dx = lean * H;
  if (kind === "tall") {
    let crown = blob([[x, y], [x - H * 0.1, y - H * 0.12], [x - H * r.range(0.1, 0.14), y - H * 0.4], [x - H * 0.07 + dx * 0.6, y - H * 0.75], [x + dx, y - H], [x + H * 0.06 + dx * 0.6, y - H * 0.72], [x + H * r.range(0.1, 0.14), y - H * 0.38], [x + H * 0.09, y - H * 0.1]]);
    s.wash(crown, { color: leaf, patches: 0.6, rough: 0.7, wobble: H * 0.015, angle: 1.5, seed: id("crown") }), s.hatch(crown, { color: light, within: crown, width: H * 0.03, spacing: H * 0.045, angle: 1.35, pressure: 0.42, tooth: 0.9, fade: 0.8, seed: id("light") }), line && s.contour(crown, { color: line, breaks: 0.25, width: H * 0.012, seed: id("line") });
    return;
  }
  let top = [x + dx, y - H * 0.62], forks = Array.from({ length: kind === "bare" ? 7 : 4 }, (_, i) => {
    let t = r.range(0.45, 0.95), side = i % 2 ? 1 : -1, a = r.range(0.35, 0.95), l = H * r.range(0.2, 0.38), sx = lerp(x, top[0], t), sy = lerp(y, top[1], t);
    return [[sx, sy], [sx + side * l * a * 0.6, sy - l * 0.45], [sx + side * l * a, sy - l]];
  });
  if (s.wash([limb([[x, y], [lerp(x, top[0], 0.5) + H * 0.02, y - H * 0.32], top], [H * 0.085, H * 0.055, H * 0.03]), ...forks.map((f) => limb(f, [H * 0.034, H * 0.022, H * 8e-3]))], { color: bark, dry: 0.12, seed: id("wood") }), kind === "bare") {
    line && s.stroke(forks.map((f) => curve(f)), { color: line, width: H * 8e-3, seed: id("line") });
    return;
  }
  let clumps = Array.from({ length: 9 }, (_, i) => {
    let a = i / 9 * TAU + r.range(-0.3, 0.3), q = i % 3 ? 1 : 0.45;
    return { at: [x + dx + Math.cos(a) * H * 0.24 * q, y - H * 0.7 + Math.sin(a) * H * 0.17 * q], r: H * r.range(0.12, 0.19) };
  });
  clumps.sort((a, b) => b.at[1] - a.at[1]), clumps.forEach((c, i) => {
    let start = r() * TAU, shape = blob(Array.from({ length: 8 }, (_, k2) => {
      let a = start + k2 / 8 * TAU, q = c.r * r.range(0.8, 1.2);
      return [c.at[0] + Math.cos(a) * q * 1.15, c.at[1] + Math.sin(a) * q * 0.85];
    })), k = i / 8;
    s.wash(shape, { color: leaf.map((hex) => tint(hex, { l: lerp(-0.05, 0.05, k) })), patches: 0.6, rough: 0.8, seed: id("clump" + i) }), i > 2 && s.hatch(shape, { color: light, within: shape, width: H * 0.035, spacing: H * 0.04, angle: -0.7 + r.range(-0.3, 0.3), pressure: 0.36, tooth: 0.95, fade: 0.9, seed: id("chalk" + i) });
  }), s.dabs(clumps.flatMap((c, i) => drift(blob(Array.from({ length: 6 }, (_, k) => [c.at[0] + Math.cos(k) * c.r, c.at[1] + Math.sin(k) * c.r * 0.7])), 3, { spread: c.r * 0.5, seed: s.seed + id("d" + i) })), { color: [light, leaf[0]], size: [H * 0.018, H * 0.04], squash: 0.55, seed: id("leaves") }), line && s.stroke(clumps.filter((_, i) => i % 2 === 0).map((c) => curve(Array.from({ length: 5 }, (_, k) => {
    let a = -2.6 + k * 0.5;
    return [c.at[0] + Math.cos(a) * c.r * 1.1, c.at[1] + Math.sin(a) * c.r * 0.85];
  }))), { color: line, width: H * 0.012, tooth: 0.4, seed: id("line") });
}
function paintHouse(s, { x, y, w, h, wall, roof, line, glass = ["#3f5f8a", "#6f93b0"], floors = 2, bays = 2, top = "gable", side = 0.3, door = "#8a3f5c", shutters = null, seed = "house@" + Math.round(x) + "," + Math.round(y), lineWidth = Math.min(w, h) * 0.022 }) {
  let id = (n) => seed + "/" + n, r = makeRng(s.seed + "/" + id("r")), j = () => r.range(-0.02, 0.02) * w, W = lineWidth, d = side * w, ox = side < 0 ? 0 : w, tl = [x + j(), y - h + j()], tr = [x + w + j(), y - h + j()], front = poly([[x, y], tl, tr, [x + w, y]]), on = face([tl, tr, [x + w, y], [x, y]]), calm = { patches: 0.6, rough: 0.35, wobble: w * 8e-3 };
  if (side) {
    let wallSide = poly([[x + ox, y], [x + ox, y - h], [x + ox + d, y - h * 0.94], [x + ox + d, y - h * 0.04]]);
    s.wash(wallSide, { color: wall.map((c) => mix(tint(c, { l: -0.12 }), line, 0.2)), ...calm, seed: id("side") }), s.hatch(wallSide, { color: line, within: wallSide, width: W * 1.4, spacing: W * 3.2, angle: -1.2, pressure: 0.5, tooth: 0.75, seed: id("shade") }), s.contour(wallSide, { color: line, width: W * 0.8, breaks: 0.2, seed: id("sideline") });
  }
  s.wash(front, { color: wall, ...calm, angle: 1.45, seed: id("wall") }), s.hatch(poly([on(0.04, 0.55), on(0.9, 0.62), on(0.96, 0.98), on(0.04, 0.98)]), { color: tint(wall[0], { l: 0.09 }), within: front, width: w * 0.11, spacing: w * 0.1, angle: -0.5, pressure: 0.36, tooth: 0.95, seed: id("plaster") });
  let over = w * 0.06, rise = top === "flat" ? h * 0.05 : Math.min(h * 0.45, w * 0.42), roofs = [];
  if (top === "gable") {
    let peak = [x + w / 2 + j(), y - h - rise];
    s.wash(poly([tl, peak, tr]), { color: wall, ...calm, seed: id("gable") }), side && roofs.push(poly([peak, [peak[0] + d * 1.05, peak[1] + h * 0.05], [x + ox + d + Math.sign(d) * over, y - h * 0.92], side > 0 ? [tr[0] + over, tr[1] + over] : [tl[0] - over, tl[1] + over]])), roofs.push(limb([[tl[0] - over, tl[1] + over * 0.7], peak], [h * 0.055, h * 0.06], { cap: 0.1 }), limb([peak, [tr[0] + over, tr[1] + over * 0.7]], [h * 0.06, h * 0.055], { cap: 0.1 }));
  } else top === "hip" ? roofs.push(poly([[tl[0] - over + Math.min(0, d), tl[1] + over * 0.4], [x + w * 0.2, y - h - rise * 0.8], [x + w * 0.85 + d * 0.5, y - h - rise * 0.8], [tr[0] + over + Math.max(0, d), tr[1] + over * 0.4]])) : roofs.push(poly([[tl[0] - over, tl[1] + over * 0.5], [tl[0] - over, tl[1] - rise], [tr[0] + over + Math.max(0, d), tr[1] - rise], [tr[0] + over + Math.max(0, d), tr[1] + over * 0.5]]));
  roofs.forEach((shape, i) => {
    s.wash({ pts: shape.pts, closed: !0 }, { color: roof, ...calm, angle: 0.4, seed: id("roof" + i) }), s.hatch(shape, { color: tint(roof[0], { l: -0.14 }), within: shape, width: W * 1.3, spacing: h * 0.05, angle: 0.12, pressure: 0.55, tooth: 0.7, seed: id("tiles" + i) }), s.contour(shape, { color: line, width: W, seed: id("roofline" + i) });
  });
  let centres = [], ww = 0.5 / bays, hh = 0.5 / floors, doorAt = door ? Math.floor(r() * bays) : -1;
  for (let f = 0; f < floors; f++) for (let b = 0; b < bays; b++) {
    let ground = f === floors - 1, isDoor = ground && b === doorAt, u = (b + 0.5) / bays + r.range(-0.015, 0.015), v = (f + 0.5) / floors + 0.03, half = ww / 2, vt = v - hh / 2, vb = isDoor ? 0.995 : v + hh / 2, k = id("w" + f + b), hole = poly([on(u - half, vt), on(u + half, vt), on(u + half, vb), on(u - half, vb)]);
    if (s.wash(hole, { color: isDoor ? [door, tint(door, { l: 0.08 })] : glass, patches: 0.5, rough: 0.2, wobble: w * 4e-3, seed: k }), shutters && !isDoor) for (let q of [-1, 1]) {
      let leafShape = poly([on(u + q * half * 1.05, vt), on(u + q * half * 1.6, vt - 5e-3), on(u + q * half * 1.6, vb + 5e-3), on(u + q * half * 1.05, vb)]);
      s.wash(leafShape, { color: [shutters, tint(shutters, { l: 0.08 })], patches: 0.3, rough: 0.2, seed: k + "s" + q }).contour(leafShape, { color: line, width: W * 0.6, seed: k + "sl" + q });
    }
    s.contour(hole, { color: line, width: W * 0.8, breaks: 0.04, seed: k + "l" }), isDoor || s.stroke([curve([on(u, vt), on(u + 4e-3, vb)]), curve([on(u - half, v), on(u + half, v + 4e-3)])], { color: tint(wall[wall.length - 1], { l: 0.08 }), width: W * 0.75, tooth: 0.3, seed: k + "b" }), centres.push(on(u, v));
  }
  return s.contour(front, { color: line, width: W, breaks: 0.12, seed: id("line") }), centres;
}
function paintGrass(s, roots, { height, color, width = height * 0.06, seed = "grass" }) {
  let r = makeRng(s.seed + "/" + seed + "/r"), blades = [];
  for (let [x, y] of roots) {
    let n = 3 + Math.floor(r() * 5), lean = r.range(-0.3, 0.3);
    for (let i = 0; i < n; i++) {
      let a = lean + (i / (n - 1) - 0.5) * 1.1, l = height * r.range(0.5, 1.1);
      blades.push(curve([[x + (i - n / 2) * width * 0.6, y], [x + Math.sin(a) * l * 0.45, y - l * 0.6], [x + Math.sin(a) * l, y - l * Math.cos(a * 0.8)]]));
    }
  }
  blades.length && s.stroke(blades, { color, width, tooth: 0.5, pressure: 0.85, taper: 0.9, seed });
}

// engine/src/library/landscape.ts
var checkArea = (who, a) => ((!a || ![a.x, a.y, a.w, a.h].every(Number.isFinite) || !(a.w > 0 && a.h > 0)) && bad(who + ": area needs x, y, w and h"), a), checkColors = (who, name, list, least) => {
  (!Array.isArray(list) || list.length < least) && bad(who + ": " + name + " needs at least " + least + " colour" + (least > 1 ? "s" : ""));
};
function heads(r, x, y, w, h) {
  let n = Math.max(2, Math.round(r.range(2.4, 5.6))), lean = r.range(0.25, 0.75), out2 = [], at = 0, steps = Array.from({ length: n }, () => r.range(0.55, 1.5)), total = steps.reduce((a, b) => a + b, 0);
  for (let step of steps) {
    let t = (at + step / 2) / total, rise = Math.max(0.12, 1 - Math.abs(t - lean) / Math.max(lean, 1 - lean)) ** r.range(0.6, 1.1), radius = w * step / total * r.range(0.56, 0.74);
    out2.push({ x: x - w / 2 + t * w, y: y - Math.max(0, h * rise * r.range(0.8, 1.08) - radius), r: radius }), at += step;
  }
  return out2;
}
function skyline(row, y, grow = 1) {
  let x0 = Math.min(...row.map((c) => c.x - c.r * grow)), x1 = Math.max(...row.map((c) => c.x + c.r * grow)), n = 40, pts = [];
  for (let i = 0; i <= n; i++) {
    let x = lerp(x0, x1, i / n), top = y;
    for (let c of row) {
      let d = 1 - ((x - c.x) / (c.r * grow)) ** 2;
      d > 0 && (top = Math.min(top, c.y - c.r * grow * Math.sqrt(d)));
    }
    pts.push([x, top]);
  }
  return blob([...pts, [lerp(x0, x1, 0.8), y + (y - Math.min(...pts.map((p) => p[1]))) * 0.12], [lerp(x0, x1, 0.4), y + (y - Math.min(...pts.map((p) => p[1]))) * 0.05]]);
}
function arcOver(r, c, curl) {
  let from = r.range(-3.3, -2.6), to = r.range(-0.75, 0.25), grow = r.range(1.02, 1.3), squash = r.range(0.85, 1.15), dx = r.range(-0.16, 0.16) * c.r, dy = r.range(-0.18, 0.06) * c.r, flip = r() < 0.5 ? -1 : 1, pts = [];
  for (let i = 0; i <= 9; i++) {
    let a = lerp(from, to, i / 9), q = c.r * grow * r.range(0.96, 1.04);
    pts.push([c.x + dx + flip * Math.cos(a) * q, c.y + dy + Math.sin(a) * q * squash]);
  }
  if (curl) {
    let [ex, ey] = pts[pts.length - 1], k = c.r * r.range(0.14, 0.26);
    for (let i = 1; i <= 7; i++) {
      let a = i / 7 * TAU * 0.95;
      pts.push([ex + flip * (k * (Math.cos(a) - 1) - i * k * 0.12), ey + k * Math.sin(a) + i * k * 0.18]);
    }
  }
  return curve(pts);
}
function paintCloud(s, { x, y, w, h = w * 0.42, color, chalk = "#fdfaf8", line = "#c3cdee", seed = "cloud@" + Math.round(x) + "," + Math.round(y) }) {
  (![x, y, w, h].every(Number.isFinite) || !(w > 0 && h > 0)) && bad("paintCloud: x, y, w and h must be numbers, w and h above 0");
  let id = (n) => seed + "/" + n, r = makeRng(s.seed + "/" + id("r")), row = heads(r, x, y, w, h), body = skyline(row, y), lit = skyline(row.map((c) => ({ ...c, y: c.y - c.r * 0.05 })), y - h * 0.12, 0.86), a = r.range(-0.95, -0.3) * r.sign();
  s.wash(body, { color, soft: w * 0.022, opacity: 0.72, patches: 0.4, mottle: 0.5, angle: a, seed: id("body") }), s.hatch(lit, { color: chalk, within: body, width: w * 0.075, spacing: w * 0.045, angle: a, pressure: 0.5, smudge: 0.75, bend: 0.14, fade: 0.4, scribble: 0.5, seed: id("rub") });
  let best = row.reduce((p, c) => c.y - c.r < p.y - p.r ? c : p), glow = blob(Array.from({ length: 7 }, (_, i) => [best.x + Math.cos(i / 7 * TAU) * best.r * r.range(0.55, 0.85), best.y - best.r * 0.25 + Math.sin(i / 7 * TAU) * best.r * r.range(0.4, 0.62)]));
  s.hatch(glow, { color: chalk, width: clamp(w * 0.03, 4, 12), spacing: clamp(w * 0.03, 4, 12) * 1.25, angle: a + r.range(0.15, 0.5), pressure: 0.62, bend: 0.2, fade: 0.5, scribble: 0.8, seed: id("glow") }), line && row.forEach((c, i) => {
    (i % 2 === 0 || r() < 0.7) && s.stroke(arcOver(r, c, r() < 0.16), { color: typeof line == "string" ? line : r.pick(line), width: clamp(w * 0.021, 3.5, 11), tooth: r.range(0.45, 0.8), pressure: r.range(0.7, 0.95), seed: id("line" + i) });
  });
}
function paintSky(s, { area: area2, air, clouds, cover, cloud, chalk = tint(air[0], { l: 0.14, c: 0.35 }), lines = [chalk, tint(air[air.length - 1], { l: 0.12, c: 1.3 }), tint(air[0], { l: -0.12, c: 1.3 })], wind, seed = "sky" }) {
  let { x, y, w, h } = checkArea("paintSky", area2);
  checkColors("paintSky", "air", air, 2), clouds !== void 0 && !["heaped", "streaked", "scattered", "soft", "none"].includes(clouds) && bad('paintSky: clouds is "heaped", "streaked", "scattered", "soft" or "none"'), cover !== void 0 && !(cover >= 0 && cover <= 1) && bad("paintSky: cover is a number from 0 to 1");
  let id = (n2) => seed + "/" + n2, r = makeRng(s.seed + "/" + id("layout")), kind = clouds ?? r.pick(["heaped", "heaped", "streaked", "scattered", "soft"]), full = cover ?? r.range(0.35, 0.8), blow = wind ?? r.range(-0.75, 0.75), size2 = Math.sqrt(w * h), all = rect(x, y, w, h), body = cloud ?? [tint(air[air.length - 1], { l: 0.1 }), tint(air[0], { l: 0.09, c: 0.6 }), chalk], done = [], turn = lineNoise(s.seed + id("turn")), lean = (px, py) => blow + 0.55 * turn((px * 0.8 + py) / size2 * 2.2);
  s.wash(all, { color: air.slice(0, 2), wobble: 0, patches: 0.5, mottle: 0.6, angle: blow, seed: id("base") });
  let heart = [x + w * r.range(0.1, 0.9), y + h * r.range(0, 0.7)], n = Math.round(r.range(4, 7.4));
  for (let i = 0; i < n; i++) {
    let near = r() < 0.6, cx = near ? lerp(heart[0], x + r() * w, 0.5) : x + r() * w, cy = near ? lerp(heart[1], y + r() * h, 0.5) : y + r() * h, big = size2 * r.range(0.16, 0.34), flat = r.range(0.5, 0.95), a = lean(cx, cy), c = Math.cos(a), q = Math.sin(a), k = 7 + Math.floor(r() * 3), hue = air[1 + Math.floor(r() * (air.length - 1))], melts = r() < 0.4;
    s.wash(blob(Array.from({ length: k }, (_, j) => {
      let t = j / k * TAU, d = big * r.range(0.62, 1.15), u = Math.cos(t) * d, v = Math.sin(t) * d * flat;
      return [cx + u * c - v * q, cy + u * q + v * c];
    })), { color: [tint(hue, { l: -0.03 }), hue, tint(hue, { l: 0.04, h: 6 })], within: all, opacity: 0.88, patches: 0.5, mottle: 0.7, pooling: melts ? 0 : 0.5, rough: 0.6, wobble: size2 * 0.01, soft: melts ? big * 0.13 : 0, angle: a, seed: id("lobe" + i) });
  }
  s.scumble(all, { color: [...air], size: size2 * 0.19, angle: lean, spread: 0.4, count: Math.round(clamp(26 * Math.max(w, h) / Math.min(w, h) / 1.6, 14, 60)), softness: 0.45, seed: id("worked") });
  let loose = (shape, tag, width = r.range(7e-3, 0.011)) => {
    lines.length && s.stroke(shape, { color: r.pick(lines), width: size2 * width, tooth: r.range(0.45, 0.88), pressure: r.range(0.66, 0.95), within: all, seed: id(tag) });
  };
  if (kind === "heaped" || kind === "scattered") {
    let count = kind === "heaped" ? Math.max(1, Math.round(full * r.range(1.6, 3.6))) : Math.max(2, Math.round(full * r.range(5, 9))), slots = Array.from({ length: count }, (_, i) => i).sort(() => r() - 0.5), first = r();
    slots.forEach((slot, i) => {
      let cw = w * (kind === "heaped" ? r.range(0.24, 0.52) * (i ? 0.72 : 1) : r.range(0.08, 0.17)), ch = Math.min(cw * r.range(0.32, 0.62), h * 0.6), cx = x + w * ((slot + first + r.range(-0.18, 0.18)) / count % 1), cy = kind === "heaped" ? y + h * r.range(0.5, 0.96) : y + h * r.range(0.22, 0.9);
      paintCloud(s.view({ within: all }), { x: cx, y: cy, w: cw, h: ch, color: body, chalk, line: lines.length ? lines : null, seed: id("cloud" + i) }), done.push({ x: cx - cw / 2, y: cy - ch, w: cw, h: ch });
    });
  } else if (kind === "streaked") {
    let count = Math.max(2, Math.round(full * r.range(5, 9)));
    for (let i = 0; i < count; i++) {
      let cx = x + w * r(), cy = y + h * r.range(0.06, 0.94), l = w * r.range(0.16, 0.4), t = l * r.range(0.07, 0.15), a = lean(cx, cy) * 0.8, bow = r.range(-0.16, 0.16) * l, on = (u, v) => [cx + u * l * Math.cos(a) - (v + bow * (1 - 4 * u * u)) * Math.sin(a), cy + u * l * Math.sin(a) + (v + bow * (1 - 4 * u * u)) * Math.cos(a)], streak = limb([on(-0.5, 0), on(-0.15, 0), on(0.2, 0), on(0.5, 0)], [t * 0.4, t, t * 0.8, t * 0.15]);
      s.wash(streak, { color: body, within: all, dry: r.range(0.25, 0.55), opacity: 0.85, angle: a, seed: id("streak" + i) }), r() < 0.75 && s.hatch(streak, { color: chalk, within: all, width: t * 0.6, spacing: t * 0.4, angle: a + 0.12, pressure: r.range(0.36, 0.56), tooth: 0.85, bend: 0.1, fade: 0.5, seed: id("rub" + i) }), r() < 0.5 && loose(curve([on(-0.62, -t), on(-0.2, -t * 1.5), on(0.25, -t * 1.1), on(r.range(0.5, 0.75), -t * r.range(-0.6, 1))]), "line" + i);
      let ends = [on(-0.5, 0), on(0.5, 0)];
      done.push({ x: Math.min(ends[0][0], ends[1][0]), y: Math.min(ends[0][1], ends[1][1]) - t / 2, w: Math.abs(ends[1][0] - ends[0][0]), h: Math.abs(ends[1][1] - ends[0][1]) + t });
    }
  } else if (kind === "soft")
    for (let i = 0, count = Math.max(2, Math.round(full * 6)); i < count; i++) {
      let cx = x + w * r(), cy = y + h * r(), l = size2 * r.range(0.14, 0.3), patch = blob(Array.from({ length: 7 }, (_, j) => {
        let t = j / 7 * TAU, d = l * r.range(0.7, 1.1);
        return [cx + Math.cos(t) * d, cy + Math.sin(t) * d * 0.5];
      }));
      s.wash(patch, { color: body, within: all, soft: l * 0.22, opacity: 0.7, angle: lean(cx, cy), seed: id("haze" + i) }), done.push({ x: cx - l, y: cy - l / 2, w: l * 2, h: l });
    }
  if (kind !== "none") for (let i = 0, count = Math.round(r.range(1.6, 4.6)); i < count; i++) {
    let l = w * r.range(0.12, 0.3), cx = x + w * r(), cy = y + h * r.range(0.1, 0.8), a = lean(cx, cy), rise = l * r.range(0.12, 0.42) * r.sign();
    loose(curve([0, 0.25, 0.5, 0.75, 1].map((t) => {
      let u = (t - 0.5) * l, v = Math.sin(t * Math.PI * r.range(0.9, 1.5)) * rise;
      return [cx + u * Math.cos(a) - v * Math.sin(a), cy + u * Math.sin(a) + v * Math.cos(a)];
    })), "free" + i);
  }
  return done;
}
function paintLand(s, { area: area2, ground, ridges, relief, paper = "#fdf6ec", chalk = [tint(ground[ground.length - 1], { l: 0.14, c: 0.75 }), tint(ground[0], { l: -0.12 })], lines = [], flowers = [], seed = "land" }) {
  let { x, y, w, h } = checkArea("paintLand", area2);
  checkColors("paintLand", "ground", ground, 2);
  let id = (n) => seed + "/" + n, r = makeRng(s.seed + "/" + id("layout")), count = ridges ?? 2 + Math.floor(r() * 3), steep = relief ?? r.range(0.35, 0.9), size2 = Math.sqrt(w * h), out2 = [];
  Number.isInteger(count) && count >= 1 && count <= 8 || bad("paintLand: ridges is a whole number from 1 to 8"), steep >= 0 && steep <= 1 || bad("paintLand: relief is a number from 0 to 1");
  let tilt = r.sign();
  for (let k = 0; k < count; k++) {
    let depth = count > 1 ? k / (count - 1) : 0, foot = y + h * (0.12 + 0.6 * (k / count) ** 1.15), rise = h * 0.36 * steep * lerp(1, 0.75, depth), waves = [r.range(0.35, 0.8), r.range(0.9, 1.7), r.range(2.1, 3.4)].map((f, i) => ({ f, p: r() * TAU, a: [0.6, 0.34, 0.1][i] * r.range(0.7, 1.25) })), slope = tilt * r.range(0.15, 0.8);
    tilt = r() < 0.7 ? -tilt : tilt;
    let crest = (px) => {
      let t = (px - x) / w;
      return foot - rise * (waves.reduce((sum, v) => sum + v.a * Math.sin(t * v.f * TAU + v.p), 0) + slope * (t - 0.5) * 2);
    }, fall = (px, py) => Math.atan2(crest(px + w * 0.01) - crest(px - w * 0.01), w * 0.02) * clamp(1 - (py - crest(px)) / h * 0.9, 0.25, 1) + 0.12 * Math.sin(px / size2 * 9 + py / size2 * 5 + waves[0].p), m = 14, top = Array.from({ length: m + 1 }, (_, i) => {
      let px = lerp(x - 6, x + w + 6, i / m);
      return [px, crest(px), i === 0 || i === m ? 1 : 0];
    }), shape = blob([...top, [x + w + 6, y + h + 6, 1], [x - 6, y + h + 6, 1]]), at = lerp(0, ground.length - 1, depth), base = ground[Math.round(at)], next = ground[Math.min(ground.length - 1, Math.round(at) + 1)], prior = ground[Math.max(0, Math.round(at) - 1)];
    k === 0 && paper && s.wash(blob([...top.map(([px, py, hard]) => [px, py - h * r.range(4e-3, 0.022), hard ?? 0]), [x + w + 6, foot + h * 0.1, 1], [x - 6, foot + h * 0.1, 1]]), { color: paper, opacity: 0.92, wobble: size2 * 4e-3, patches: 0.1, pooling: 0, seed: id("paper") }), s.wash(shape, { color: [prior, base, next], patches: 0.8, mottle: 0.9, pooling: 0.4, wobble: size2 * 5e-3, angle: fall(x + w / 2, foot), seed: id("ridge" + k) });
    let band = (k + 1 < count ? 0.75 : 1) * (y + h - foot);
    s.scumble(blob([...top, [x + w + 6, foot + band, 1], [x - 6, foot + band, 1]]), { color: [prior, base, next, ground[Math.floor(r() * ground.length)], tint(next, { l: 0.05, h: 8 })], within: shape, size: size2 * lerp(0.13, 0.24, depth), angle: fall, spread: 0.2, softness: 0.3, dry: 0.5, count: Math.round(clamp(w / size2 * 20, 12, 40)), seed: id("worked" + k) });
    let spot = (lo, hi) => {
      let px = x + w * r.range(0.02, 0.98);
      return [px, crest(px) + band * r.range(lo, hi)];
    };
    for (let i = 0, rubs = Math.round(r.range(1.6, 4.2)); chalk.length && i < rubs; i++) {
      let [cx, cy] = spot(0.05, 0.75), l = w * r.range(0.09, 0.22), t = h * r.range(0.03, 0.08) * lerp(0.7, 1.4, depth), a = fall(cx, cy), upright = depth > 0.6 && r() < 0.35;
      s.hatch(limb([[cx - l / 2 * Math.cos(a), cy - l / 2 * Math.sin(a)], [cx, cy - t * 0.2], [cx + l / 2 * Math.cos(a), cy + l / 2 * Math.sin(a)]], [t * 0.5, t * 1.5, t * 0.6]), { color: r.pick(chalk), within: shape, width: size2 * r.range(8e-3, 0.017), spacing: size2 * r.range(0.01, 0.014), ...upright ? { angle: r.range(-1.35, -1.05) } : { flow: fall }, pressure: upright ? 0.7 : r.range(0.36, 0.52), tooth: upright ? 0.6 : 0.92, bend: 0.12, fade: 0.6, seed: id("rub" + k + "-" + i) });
    }
    if (r() < 0.75) {
      let from = r.range(0, 0.55), to = from + r.range(0.25, 0.5);
      s.stroke(curve(Array.from({ length: 8 }, (_, i) => {
        let px = x + w * lerp(from, to, i / 7);
        return [px, crest(px) + r.range(0, 3)];
      })), { color: tint(ground[0], { l: -0.1 }), width: size2 * 6e-3, tooth: 0.5, seed: id("crease" + k) });
    }
    for (let i = 0, n = Math.round(r.range(0.2, 2.2) * lerp(0.4, 1.3, depth)); lines.length && i < n; i++) {
      let [cx, cy] = spot(0.15, 0.6), l = w * r.range(0.16, 0.4), up = Math.min(band * 0.4, l * r.range(0.14, 0.36)), a = fall(cx, cy), side = r.sign(), drop = r.range(0.3, 1.5), kick = r() < 0.4;
      s.stroke(curve([[-0.5, 0.12], [-0.26, -0.42], [0.02, -0.52], [0.27, -0.16], [0.42, drop * 0.6], ...kick ? [[0.5, drop * 0.72], [0.62, drop * 0.45], [0.8, drop * 0.5]] : [[0.47, drop]]].map(([u, v]) => [cx + side * u * l * r.range(0.96, 1.04), cy + v * up + side * u * l * Math.sin(a)])), { color: r.pick(lines), within: shape, width: size2 * r.range(6e-3, 9e-3), tooth: r.range(0.55, 0.85), pressure: 0.8, seed: id("loop" + k + "-" + i) });
    }
    if (flowers.length && depth >= 0.5) for (let i = 0, n = Math.round(r.range(1.5, 3.5)); i < n; i++) {
      let [cx, cy] = spot(0.12, 0.8), l = w * r.range(0.12, 0.3), a = fall(cx, cy), path = curve([[cx - l / 2, cy - Math.sin(a) * l * 0.5], [cx - l * 0.1, cy + h * r.range(-0.03, 0.03)], [cx + l / 2, cy + Math.sin(a) * l * 0.5]]), color = r.pick(flowers);
      r() < 0.6 && s.stroke(path, { color: tint(color, { l: -0.04, h: -14 }), within: shape, width: size2 * 0.02, tooth: 0.95, pressure: 0.5, taper: 0.4, seed: id("bloom" + k + "-" + i) }), s.dabs(drift(path, Math.round(r.range(8, 22)), { spread: h * 0.035, seed: s.seed + id("drift" + k + "-" + i) }), { color: [color, tint(color, { l: 0.04 })], within: shape, size: [size2 * 0.01, size2 * lerp(0.02, 0.036, depth)], squash: 0.8, tooth: r() < 0.4 ? 0.3 : 0, seed: id("dabs" + k + "-" + i) });
    }
    out2.push({ shape, crest });
  }
  return out2;
}

// engine/src/motion/ease.ts
var out = (f) => (t) => 1 - f(1 - t), both = (f) => (t) => t < 0.5 ? f(t * 2) / 2 : 1 - f((1 - t) * 2) / 2, quad = (t) => t * t, cubic = (t) => t * t * t, back = (t) => t * t * (2.70158 * t - 1.70158), ease = {
  linear: ((t) => t),
  in: quad,
  out: out(quad),
  inOut: both(quad),
  cubicIn: cubic,
  cubicOut: out(cubic),
  cubicInOut: both(cubic),
  /** Pulls back before it goes: anticipation. */
  anticipate: back,
  /** Goes past and returns: settle. */
  settle: out(back),
  /** Moves in n jumps, like poses held on paper. */
  steps: (n) => (t) => t >= 1 ? 1 : Math.floor(t * n + 1e-9) / n
};

// engine/src/motion/timeline.ts
function blend2(a, b, t, name) {
  return typeof a == "number" && typeof b == "number" ? lerp(a, b, t) : Array.isArray(a) && Array.isArray(b) ? (a.length !== b.length && fail("bad-argument", 'timeline: track "' + name + '" mixes lists of different lengths'), a.map((v, i) => lerp(v, b[i], t))) : ((typeof a != typeof b || Array.isArray(a) !== Array.isArray(b)) && fail("bad-argument", 'timeline: track "' + name + '" mixes kinds of value'), t >= 1 ? b : a);
}
function timeline({ seconds, tracks, loop = !1, marks = {} }) {
  finite(seconds, "seconds") > 0 || fail("bad-argument", "timeline: seconds must be above 0");
  for (let [name, keys2] of Object.entries(tracks))
    keys2.length || fail("bad-argument", 'timeline: track "' + name + '" has no keys'), keys2.forEach(([at, value], i) => {
      (finite(at, name + " key time") < 0 || at > seconds) && fail("bad-argument", 'timeline: track "' + name + '" has a key at ' + at + " s, outside 0 to " + seconds), loop && at === seconds && fail("bad-argument", 'timeline: a looping track may not have a key at its end; the first key of "' + name + '" is the end'), i && at <= keys2[i - 1][0] && fail("bad-argument", 'timeline: keys of "' + name + '" must go forward in time');
      for (let v of Array.isArray(value) ? value : [value]) typeof v == "number" && finite(v, name + " value");
      blend2(keys2[0][1], value, 0, name);
    });
  for (let [name, at] of Object.entries(marks)) (finite(at, "mark " + name) < 0 || at > seconds || loop && at === seconds) && fail("bad-argument", 'timeline: mark "' + name + '" is outside the timeline');
  let ordered2 = Object.entries(marks).sort((a, b) => a[1] - b[1]), read = (name, keys2, t) => {
    let n = keys2.length, first = keys2[0], last = keys2[n - 1];
    if (t < first[0] || t >= last[0]) {
      if (!loop || n === 1) return t < first[0] ? first[1] : last[1];
      let span2 = first[0] + seconds - last[0], gone = t >= last[0] ? t - last[0] : t + seconds - last[0];
      return blend2(last[1], first[1], (first[2] ?? ease.linear)(gone / span2), name);
    }
    let i = 1;
    for (; keys2[i][0] <= t; ) i++;
    let a = keys2[i - 1], b = keys2[i];
    return blend2(a[1], b[1], (b[2] ?? ease.linear)((t - a[0]) / (b[0] - a[0])), name);
  };
  return {
    seconds,
    at(when) {
      let t = loop ? wrap(finite(when, "seconds"), seconds) : finite(when, "seconds");
      return Object.fromEntries(Object.entries(tracks).map(([name, keys2]) => [name, read(name, keys2, t)]));
    },
    marks(from, to) {
      let between = (a, b) => ordered2.filter(([, at]) => at > a && at <= b).map(([name]) => name);
      return loop && to < from ? [...between(from, seconds), ...between(-1, to)] : between(from, to);
    }
  };
}

// engine/src/motion/collide.ts
var centre = (c) => c.kind === "circle" ? { x: c.x, y: c.y } : { x: c.x + c.w / 2, y: c.y + c.h / 2 }, grown = (a, b) => {
  let p = centre(a), q = centre(b);
  return { x: p.x - q.x, y: p.y - q.y, hw: (a.kind === "box" ? a.w / 2 : 0) + (b.kind === "box" ? b.w / 2 : 0), hh: (a.kind === "box" ? a.h / 2 : 0) + (b.kind === "box" ? b.h / 2 : 0), r: (a.kind === "circle" ? a.r : 0) + (b.kind === "circle" ? b.r : 0) };
};
function overlap(a, b) {
  let { x, y, hw, hh, r } = grown(a, b), nx = clamp(x, -hw, hw), ny = clamp(y, -hh, hh), dx = x - nx, dy = y - ny, d = Math.hypot(dx, dy);
  if (d > 0) return d < r - 1e-9 ? { x: dx / d * (r - d), y: dy / d * (r - d) } : null;
  let ex = hw + r - Math.abs(x), ey = hh + r - Math.abs(y);
  return ex <= 1e-9 || ey <= 1e-9 ? null : ex < ey ? { x: x < 0 ? -ex : ex, y: 0 } : { x: 0, y: y < 0 ? -ey : ey };
}
var contains = (c, x, y) => overlap({ kind: "circle", x, y, r: 0 }, c) !== null || c.kind === "circle" && Math.hypot(x - c.x, y - c.y) < c.r;
function sweep(a, dx, dy, b) {
  let { x, y, hw, hh, r } = grown(a, b), best = null, offer = (at, nx, ny) => {
    at >= -1e-9 && at <= 1 && dx * nx + dy * ny < -1e-12 && (!best || at < best.at) && (best = { at: Math.max(0, at), nx, ny });
  }, face2 = (p, d, edge, q, e, half, nx, ny) => {
    if (d) {
      let t = (edge - p) / d;
      Math.abs(q + e * t) < half + (r ? 1e-9 : -1e-9) && offer(t, nx, ny);
    }
  };
  if (face2(x, dx, -hw - r, y, dy, hh, -1, 0), face2(x, dx, hw + r, y, dy, hh, 1, 0), face2(y, dy, -hh - r, x, dx, hw, 0, -1), face2(y, dy, hh + r, x, dx, hw, 0, 1), r) for (let cx of hw ? [-hw, hw] : [0]) for (let cy of hh ? [-hh, hh] : [0]) {
    let px = x - cx, py = y - cy, qa = dx * dx + dy * dy, qb = px * dx + py * dy, disc = qb * qb - qa * (px * px + py * py - r * r);
    if (qa && disc >= 0) {
      let t = (-qb - Math.sqrt(disc)) / qa, nx = (px + dx * t) / r, ny = (py + dy * t) / r;
      nx * cx >= -1e-9 && ny * cy >= -1e-9 && offer(t, nx, ny);
    }
  }
  return best;
}
function slide(body, dx, dy, solids) {
  let at = { ...body }, hits = [], GAP = 1e-4;
  for (let s of solids) if (!s.oneWay) {
    let out2 = overlap(at, s.shape);
    out2 && (at.x += out2.x, at.y += out2.y);
  }
  for (let turn = 0; turn < 4 && (dx || dy); turn++) {
    let first = null;
    for (let solid of solids) {
      let hit = sweep(at, dx, dy, solid.shape);
      !hit || solid.oneWay && (hit.ny > -0.7 || overlap(at, solid.shape)) || (!first || hit.at < first.at) && (first = { ...hit, solid });
    }
    if (!first) {
      at.x += dx, at.y += dy;
      break;
    }
    at.x += dx * first.at + first.nx * GAP, at.y += dy * first.at + first.ny * GAP;
    let rest = 1 - first.at, into2 = (dx * first.nx + dy * first.ny) * rest;
    hits.push({ solid: first.solid, nx: first.nx, ny: first.ny }), dx = dx * rest - into2 * first.nx, dy = dy * rest - into2 * first.ny;
  }
  return { x: at.x, y: at.y, hits, grounded: hits.some((h) => h.ny < -0.7) };
}

// engine/src/motion/interact.ts
var middle = (c) => c.kind === "circle" ? [c.x, c.y] : [c.x + c.w / 2, c.y + c.h / 2];
function meet(spots, { body, before = [], use = !1, touch, touchAnywhere = !1 }) {
  let open = spots.filter((s) => s.enabled !== !1), here = open.filter((s) => overlap(body, s.area)), inside3 = here.map((s) => s.id), [bx, by] = middle(body), far = (s) => {
    let [x, y] = middle(s.area);
    return Math.hypot(x - bx, y - by);
  }, focus = here.length ? here.reduce((best, s) => far(s) < far(best) ? s : best).id : null, touched = touch ? (touchAnywhere ? open : here).find((s) => contains(s.area, touch.x, touch.y))?.id : void 0;
  return { inside: inside3, entered: inside3.filter((id) => !before.includes(id)), left: before.filter((id) => !inside3.includes(id)), focus, used: touched ?? (use ? focus : null) };
}

// engine/src/motion/gait.ts
var TAU4 = Math.PI * 2, groundPerCycle = (g) => g.stride / (g.planted ?? 0.6);
function footPath(phase, { stride, lift, planted = 0.6 }) {
  planted > 0 && planted < 1 || fail("bad-argument", "gait: planted must be between 0 and 1, got " + planted);
  let t = wrap(phase);
  if (t < planted) return { x: stride * (0.5 - t / planted), y: 0, down: !0, swing: 0 };
  let s = (t - planted) / (1 - planted), ease2 = s * s * (3 - 2 * s);
  return { x: stride * (ease2 - 0.5), y: -lift * Math.sin(Math.PI * s), down: !1, swing: s };
}
function stepPose(rig, gait, phase) {
  let pose = gait.body ? gait.body(phase) : {}, root = rig.order[0], standing = solve(rig, pose), drop = 0;
  for (let { bones: [upper, lower], offset } of gait.legs) {
    let a = rig.joints[upper].at, b = rig.joints[lower].at, c = rig.tips[lower], f = footPath(phase + offset, gait), hip = standing.joint(upper), length = (Math.hypot(b[0] - a[0], b[1] - a[1]) + Math.hypot(c[0] - b[0], c[1] - b[1])) * 0.998, dx = c[0] + f.x - hip[0];
    f.down && Math.abs(dx) < length && (drop = Math.max(drop, c[1] - hip[1] - Math.sqrt(length * length - dx * dx)));
  }
  if (drop) {
    let t = pose[root], turn = typeof t == "number" ? { rotate: t } : t ?? {};
    pose = { ...pose, [root]: { ...turn, y: (turn.y ?? 0) + drop } };
  }
  for (let leg of gait.legs) {
    let [, lower] = leg.bones, rest = rig.tips[lower], f = footPath(phase + leg.offset, gait);
    if (pose = reach(rig, pose, leg.bones, [rest[0] + f.x, rest[1] + f.y], leg.bend), !leg.foot) continue;
    let m = solve(rig, pose).transforms[lower], lean = Math.atan2(m[1], m[0]);
    pose = { ...pose, [leg.foot]: -lean + (f.down ? 0 : Math.sin(Math.PI * f.swing) * 0.55 - Math.max(0, f.swing - 0.6) * 0.7) };
  }
  return pose;
}
function cycle(prefix, count, holds, pose) {
  (!Number.isInteger(count) || count < 2) && fail("bad-argument", "cycle: needs a whole number of at least 2 poses, got " + count);
  let names = Array.from({ length: count }, (_, i) => `${prefix}${i}`);
  return { poses: Object.fromEntries(names.map((n, i) => [n, pose(i / count)])), clip: { poses: names, holds, repeat: !0 } };
}
var wavy = (phase, turns, shift = 0) => Math.sin((phase * turns + shift) * TAU4);
function personRig({ x, y, height, heads: heads2 = 5 }) {
  let head2 = height / heads2, hip = y - height * 0.44, neck = y - height + head2 * 1.02, knee = y - height * 0.235, ankle = y - height * 0.045, shoulder = neck + height * 0.045, elbow = shoulder + height * 0.15, wrist = elbow + height * 0.14, a = head2 * 0.06, rig = skeleton({
    hips: { at: [x, hip], tip: [x, neck] },
    chest: { parent: "hips", at: [x, hip - height * 0.1], tip: [x, neck] },
    head: { parent: "chest", at: [x, neck], tip: [x, neck - head2 * 0.9] },
    armFar: { parent: "chest", at: [x + a, shoulder], tip: [x + a, elbow] },
    handFar: { parent: "armFar", at: [x + a, elbow], tip: [x + a, wrist] },
    armNear: { parent: "chest", at: [x - a, shoulder], tip: [x - a, elbow] },
    handNear: { parent: "armNear", at: [x - a, elbow], tip: [x - a, wrist] },
    thighFar: { parent: "hips", at: [x + a, hip], tip: [x + a, knee] },
    shinFar: { parent: "thighFar", at: [x + a, knee], tip: [x + a, ankle] },
    footFar: { parent: "shinFar", at: [x + a, ankle], tip: [x + a + head2 * 0.45, y] },
    thighNear: { parent: "hips", at: [x - a, hip], tip: [x - a, knee] },
    shinNear: { parent: "thighNear", at: [x - a, knee], tip: [x - a, ankle] },
    footNear: { parent: "shinNear", at: [x - a, ankle], tip: [x - a + head2 * 0.45, y] }
  }), legs = [{ bones: ["thighNear", "shinNear"], foot: "footNear", bend: 1, offset: 0 }, { bones: ["thighFar", "shinFar"], foot: "footFar", bend: 1, offset: 0.5 }], gait = (stride, lift, planted, swing, elbowBend, lean, bob) => ({
    legs,
    stride,
    lift,
    planted,
    body: (p) => ({ hips: { y: height * bob * (1.2 + Math.cos(p * 2 * TAU4)), rotate: 0 }, chest: lean + wavy(p, 2, 0.1) * 0.02, head: -lean * 0.7, armNear: wavy(p, 1, 0.25) * swing, armFar: -wavy(p, 1, 0.25) * swing, handNear: -elbowBend + wavy(p, 1, 0.2) * swing * 0.3, handFar: -elbowBend - wavy(p, 1, 0.2) * swing * 0.3 })
  });
  return { rig, walk: gait(height * 0.26, height * 0.06, 0.6, 0.5, 0.25, 0.05, 0.012), run: gait(height * 0.32, height * 0.15, 0.36, 0.95, 1.35, 0.18, 0.02) };
}
function quadrupedRig({ x, y, height, length = height * 1.25, legs: legShare = 0.58, neck = 0.5, neckAngle = -0.9, head: head2 = 0.4, tail = 0.6, far = 0.07 }) {
  let back2 = y - height, belly = y - height * legShare, hx = x - length / 2, cx = x + length / 2, spine = (back2 + belly) / 2, ankle = y - height * 0.07, off = height * far, n = [cx + Math.cos(neckAngle) * height * neck, spine - height * 0.08 + Math.sin(neckAngle) * height * neck], leg = (at, side, front) => {
    let px = at + (side === "Far" ? off : 0), g = side === "Far" ? -off * 0.5 : 0, top = belly - height * 0.1 + g, foot = ankle + g, mid = top + (foot - top) * (front ? 0.52 : 0.5), knee = px + height * (front ? 0.02 : -0.09), [u, l, f] = front ? ["arm", "wrist", "foreFoot"] : ["thigh", "hock", "hindFoot"];
    return { [u + side]: { parent: front ? "chest" : "hips", at: [px, top], tip: [knee, mid] }, [l + side]: { parent: u + side, at: [knee, mid], tip: [px, foot] }, [f + side]: { parent: l + side, at: [px, foot], tip: [px + height * 0.09, y + g] } };
  }, rig = skeleton({
    hips: { at: [hx, spine], tip: [x, spine] },
    chest: { parent: "hips", at: [x, spine], tip: [cx, spine] },
    neck: { parent: "chest", at: [cx, spine - height * 0.08], tip: n },
    head: { parent: "neck", at: n, tip: [n[0] + height * head2, n[1] + height * head2 * 0.35] },
    tail: { parent: "hips", at: [hx, back2 + height * 0.08], tip: [hx - height * tail * 0.5, back2 + height * 0.12] },
    tailEnd: { parent: "tail", at: [hx - height * tail * 0.5, back2 + height * 0.12], tip: [hx - height * tail, back2 + height * 0.2] },
    ...leg(hx, "Far", !1),
    ...leg(cx, "Far", !0),
    ...leg(hx, "Near", !1),
    ...leg(cx, "Near", !0)
  }), four = (hn, fn, hf, ff) => [
    { bones: ["thighNear", "hockNear"], foot: "hindFootNear", bend: -1, offset: hn },
    { bones: ["armNear", "wristNear"], foot: "foreFootNear", bend: 1, offset: fn },
    { bones: ["thighFar", "hockFar"], foot: "hindFootFar", bend: -1, offset: hf },
    { bones: ["armFar", "wristFar"], foot: "foreFootFar", bend: 1, offset: ff }
  ], follow2 = (p, size2) => ({ neck: wavy(p, 2, 0.1) * size2 * 0.5, head: -wavy(p, 2, 0.02) * size2 * 0.4, tail: wavy(p, 1) * size2, tailEnd: wavy(p, 1, -0.12) * size2 * 1.4 });
  return {
    rig,
    walk: { legs: four(0, 0.25, 0.5, 0.75), stride: height * 0.42, lift: height * 0.1, planted: 0.64, body: (p) => ({ ...follow2(p, 0.09), hips: { y: Math.cos(p * 2 * TAU4) * height * 0.012 + height * 0.02 } }) },
    trot: { legs: four(0, 0.5, 0.5, 0), stride: height * 0.5, lift: height * 0.17, planted: 0.46, body: (p) => ({ ...follow2(p, 0.13), hips: { y: Math.cos(p * 2 * TAU4) * height * 0.025 + height * 0.01 } }) },
    /** The back folds and opens, and all four feet leave the ground. */
    gallop: { legs: four(0, 0.42, 0.1, 0.52), stride: height * 0.85, lift: height * 0.24, planted: 0.27, body: (p) => ({ ...follow2(p, 0.2), hips: { y: -Math.max(0, wavy(p, 1, 0.3)) * height * 0.1, rotate: -wavy(p, 1, 0.02) * 0.14 }, chest: wavy(p, 1, 0.02) * 0.2 }) }
  };
}
function birdRig({ x, y, size: size2, wing = 1.5, neck = 0.35, legs = 0.5 }) {
  let w = size2 * wing, arm = (side) => {
    let d = side === "Far" ? size2 * 0.1 : 0;
    return {
      ["wing" + side]: { parent: "body", at: [x + size2 * 0.12 + d, y - size2 * 0.12], tip: [x + size2 * 0.02 + d, y - size2 * 0.12 - w * 0.34] },
      ["wrist" + side]: { parent: "wing" + side, at: [x + size2 * 0.02 + d, y - size2 * 0.12 - w * 0.34], tip: [x - size2 * 0.12 + d, y - size2 * 0.12 - w * 0.68] },
      ["tip" + side]: { parent: "wrist" + side, at: [x - size2 * 0.12 + d, y - size2 * 0.12 - w * 0.68], tip: [x - size2 * 0.34 + d, y - size2 * 0.12 - w] },
      ["leg" + side]: { parent: "body", at: [x - size2 * 0.05 + d, y + size2 * 0.16], tip: [x - size2 * 0.1 + d, y + size2 * (0.16 + legs * 0.5)] },
      ["shank" + side]: { parent: "leg" + side, at: [x - size2 * 0.1 + d, y + size2 * (0.16 + legs * 0.5)], tip: [x - size2 * 0.03 + d, y + size2 * (0.16 + legs)] }
    };
  }, rig = skeleton({
    body: { at: [x, y], tip: [x + size2 * 0.4, y - size2 * 0.05] },
    neck: { parent: "body", at: [x + size2 * 0.38, y - size2 * 0.1], tip: [x + size2 * (0.38 + neck * 0.75), y - size2 * (0.1 + neck * 0.65)] },
    head: { parent: "neck", at: [x + size2 * (0.38 + neck * 0.75), y - size2 * (0.1 + neck * 0.65)], tip: [x + size2 * (0.7 + neck * 0.75), y - size2 * (0.06 + neck * 0.65)] },
    tail: { parent: "body", at: [x - size2 * 0.42, y - size2 * 0.02], tip: [x - size2 * 0.85, y + size2 * 0.05] },
    ...arm("Far"),
    ...arm("Near")
  }), flap = (phase, { power = 1, tuck = 1.25 } = {}) => {
    let t = wrap(phase), open = (p) => {
      let u = wrap(p), s = u < 0.42 ? u / 0.42 : 1 - (u - 0.42) / 0.58;
      return (1 - Math.cos(Math.PI * s)) / 2;
    }, push = (p) => (open(p + 0.02) - open(p - 0.02)) / 0.04 / 3.7, trail = (p, down, up) => {
      let v = push(p);
      return v > 0 ? -v * down : -v * up;
    }, side = (name, late, lean) => ({ ["wing" + name]: -(0.02 + open(t - late) * 2.15 * power) + lean, ["wrist" + name]: trail(t - late - 0.06, 0.5, 1.35) * power, ["tip" + name]: trail(t - late - 0.14, 0.75, 1.15) * power }), lift = push(t - 0.05);
    return { ...side("Near", 0, 0), ...side("Far", 0.035, 0.08), body: { y: (open(t - 0.08) - 0.5) * -size2 * 0.2 * power, rotate: -lift * 0.07 * power }, neck: lift * 0.1, head: -lift * 0.05, tail: -push(t - 0.18) * 0.16, legNear: tuck + push(t - 0.2) * 0.08, shankNear: tuck * 0.25, legFar: tuck + push(t - 0.26) * 0.08, shankFar: tuck * 0.25 };
  }, walk2 = {
    legs: [{ bones: ["legNear", "shankNear"], bend: -1, offset: 0 }, { bones: ["legFar", "shankFar"], bend: -1, offset: 0.5 }],
    stride: size2 * legs * 0.6,
    lift: size2 * legs * 0.18,
    planted: 0.62,
    body: (p) => ({ body: { y: size2 * legs * 0.03 }, neck: clamp(wavy(p, 2), -0.5, 0.5) * 0.18, head: -clamp(wavy(p, 2), -0.5, 0.5) * 0.18 })
  };
  return { rig, flap, walk: walk2 };
}

// engine/src/motion/beast.ts
var BUILDS2 = {
  horse: {
    rig: { length: 0.8, legs: 0.58, neck: 0.62, neckAngle: -0.92, head: 0.46, tail: 0.8, far: 0.07 },
    step: 1,
    torso: [[-0.55, 0.76], [-0.5, 0.94], [-0.32, 1.02], [-0.06, 0.95], [0.16, 0.96], [0.34, 1.04], [0.5, 0.9], [0.55, 0.72], [0.45, 0.56], [0.22, 0.49], [-0.06, 0.52], [-0.28, 0.6], [-0.48, 0.62]],
    neck: { root: [[0.3, 0.78], [0.5, 1.02]], wide: [0.46, 0.33, 0.2] },
    head: [[0.67, 1.3], [0.72, 1.4], [0.82, 1.42], [0.93, 1.3], [1.06, 1.12], [1.12, 1.02], [1.09, 0.95], [1, 0.95], [0.91, 1.05], [0.83, 1.13], [0.73, 1.16]],
    ears: [[[0.78, 1.38, 1], [0.82, 1.55, 1], [0.87, 1.36, 1]], [[0.7, 1.37, 1], [0.72, 1.55, 1], [0.8, 1.39, 1]]],
    mane: [[0.92, 1.3, 1], [0.84, 1.45], [0.7, 1.43], [0.54, 1.3], [0.34, 1.24, 1], [0.42, 1.19], [0.18, 1.1, 1], [0.3, 1.04], [0.4, 0.98], [0.52, 1.07], [0.62, 1.2], [0.74, 1.32]],
    tail: [[-0.46, 0.92], [-0.62, 0.92], [-0.84, 0.78], [-1.04, 0.6], [-1.16, 0.58]],
    hind: [0.34, 0.23, 0.1, 0.075, 0.08],
    fore: [0.22, 0.15, 0.088, 0.065, 0.075],
    foot: "hoof",
    eye: [0.85, 1.28],
    nostril: [1.07, 1.02],
    mouth: [[1.06, 0.98], [1.01, 1], [0.97, 1.03]],
    cheek: [0.8, 1.21],
    sleepy: !1,
    front: { body: 0.25, rump: 0.27, stance: 0.13, face: [[0, 0.075], [0.2, 0.105], [0.45, 0.085], [0.75, 0.062], [0.93, 0.07], [1, 0.04]], eye: [0.27, 0.088], nose: [0.9, 0.034], crown: [0.74, 1.42], nosePoint: [1.02, 0.96], ear: [0.055, 0.17, 0.05] },
    coat: ["#b76f4f", "#c98a63", "#a85c48"],
    shade: "#4a3a7a",
    light: "#f3c9a0",
    manes: ["#3d2f52", "#57406a"],
    hooves: ["#4a3029", "#573a30"]
  },
  capybara: {
    rig: { length: 0.98, legs: 0.38, neck: 0.3, neckAngle: -0.3, head: 0.5, tail: 0.1, far: 0.09 },
    step: 0.56,
    torso: [[-0.7, 0.5], [-0.69, 0.78], [-0.5, 0.97], [-0.14, 1.03], [0.26, 0.99], [0.56, 0.93], [0.68, 0.7], [0.58, 0.42], [0.28, 0.3], [-0.14, 0.27], [-0.5, 0.33]],
    neck: { root: [[0.36, 0.66], [0.58, 0.77]], wide: [0.6, 0.55, 0.42] },
    head: [[0.6, 0.86], [0.66, 1.03], [0.84, 1.08], [1.08, 1.04], [1.24, 1], [1.31, 0.9], [1.29, 0.75], [1.17, 0.67], [0.95, 0.64], [0.74, 0.64], [0.62, 0.73]],
    ears: [[[0.8, 1.05], [0.79, 1.14], [0.85, 1.15], [0.89, 1.06]], [[0.69, 1.02], [0.66, 1.12], [0.73, 1.16], [0.79, 1.06]]],
    mane: null,
    tail: null,
    hind: [0.38, 0.24, 0.14, 0.12, 0.13],
    fore: [0.24, 0.18, 0.13, 0.11, 0.12],
    foot: "toes",
    eye: [0.95, 0.96],
    nostril: [1.25, 0.93],
    mouth: [[1.28, 0.8], [1.2, 0.76], [1.12, 0.77]],
    cheek: [0.97, 0.83],
    sleepy: !0,
    front: { body: 0.36, rump: 0.4, stance: 0.2, face: [[0, 0.13], [0.25, 0.185], [0.55, 0.19], [0.85, 0.175], [1, 0.11]], eye: [0.2, 0.155], nose: [0.45, 0.06], crown: [0.95, 1.08], nosePoint: [1.2, 0.66], ear: [0.12, 0.1, 0.075] },
    coat: ["#a9794f", "#bf9364", "#94684a"],
    shade: "#63463a",
    light: "#ecd0a0",
    manes: ["#6f4c3c"],
    hooves: ["#5d4030", "#6b4b38"]
  }
}, LEGS = [["thigh", "hock", "hindFoot"], ["arm", "wrist", "foreFoot"]];
function look(b, { coat = b.coat, shade = b.shade, light = b.light, mane = b.manes, hoof = b.hooves, line = tint(coat[0], { l: -0.3, c: 0.8 }) }) {
  return { coat, shade, light, mane, hoof, line, far: coat.map((c) => mix(c, shade, 0.28)) };
}
function movements(b, height) {
  let q = quadrupedRig({ x: 0, y: 0, height, ...b.rig, length: b.rig.length * height }), short = (g) => ({ ...g, stride: g.stride * b.step, lift: g.lift * b.step });
  return { rig: q.rig, gaits: { walk: short(q.walk), trot: short(q.trot), gallop: short(q.gallop) } };
}
var COUNT = 8;
function plan(wanted, holds, H, gaits, rig) {
  let poses = {}, clips = {}, stride = {};
  for (let name of wanted) {
    if (name === "stand" || name === "sit") {
      let still = name === "stand" ? {} : { ...SIT, hips: { ...SIT.hips, y: SIT.hips.y * H } };
      Object.assign(poses, { [name]: still, [name + "Breath"]: { ...still, neck: (still.neck ?? 0) + 0.03, head: (still.head ?? 0) - 0.02 } }), clips[name] = { poses: [name, name + "Breath"], holds: holds * 6, repeat: !0 }, stride[name] = 0;
      continue;
    }
    let g = gaits[name], c = cycle(name, COUNT, holds, (p) => stepPose(rig, g, p));
    Object.assign(poses, c.poses), clips[name] = c.clip, stride[name] = g.stride / g.planted;
  }
  return { poses, clips, stride };
}
var SIT = { hips: { rotate: -0.95, y: 0.4 }, neck: 0.34, head: 0.52, thighNear: -0.12, hockNear: -0.35, hindFootNear: 0.95, thighFar: -0.02, hockFar: -0.35, hindFootFar: 0.95, armNear: 0.18, wristNear: -0.75, foreFootNear: 0.5, armFar: -0.02, wristFar: -0.7, foreFootFar: 0.5 };
function beast(stage, options) {
  let { build, height: H, view = "side", holds = 1, clips: asked, seed = options.build } = options, b = BUILDS2[build];
  b || fail("bad-argument", 'beast: no build "' + build + '". Builds: ' + Object.keys(BUILDS2).join(", ")), (!(H > 0) || !Number.isFinite(H)) && fail("bad-argument", "beast: height must be a positive number of px, got " + H);
  let turn = view === "front" ? 0 : view, wanted = asked ?? (view === "side" ? ["stand", "walk", "gallop"] : ["gallop"]);
  typeof turn == "number" && !(Math.abs(turn) <= 0.9) && fail("bad-argument", 'beast: view must be "side", "front" or an angle from -0.9 to 0.9, got ' + view), wanted.length || fail("bad-argument", "beast: name at least one clip");
  for (let name of wanted) ["stand", "walk", "trot", "gallop", "sit"].includes(name) || fail("bad-argument", 'beast: no clip "' + name + '". Clips: stand, walk, trot, gallop, sit');
  return typeof turn == "number" && wanted.includes("sit") && fail("bad-argument", 'beast: "sit" is painted from the side only'), typeof turn == "number" ? coming(stage, b, turn, wanted, { ...options, holds, seed }) : passing(stage, b, wanted, { ...options, holds, seed, height: H });
}
function passing(stage, b, wanted, options) {
  let H = options.height, c = look(b, options), { rig: flat, gaits } = movements(b, H), made = plan(wanted, options.holds, H, gaits, flat), reachX = Math.max(1.55, b.rig.length + 0.75) * H, box = { w: Math.ceil(reachX * 2), h: Math.ceil(H * 2.15) }, ox = box.w / 2, oy = Math.round(H * 1.95), w = Math.max(1.6, H * 0.021), rig = skeleton(Object.fromEntries(flat.order.map((n) => {
    let { at: at2, parent } = flat.joints[n], tip = flat.tips[n];
    return [n, { at: [at2[0] + ox, at2[1] + oy], tip: [tip[0] + ox, tip[1] + oy], ...parent ? { parent } : {} }];
  }))), j = rig.joints, P = (list) => list.map(([u, v, k]) => [ox + u * H, oy - v * H, k ?? 0]), at = ([u, v]) => [ox + u * H, oy - v * H], leg = (front, side) => {
    let [u, l, f] = LEGS[front ? 1 : 0], a = j[`${u}${side}`].at, m = j[`${l}${side}`].at, e = j[`${f}${side}`].at, s = (front ? b.fore : b.hind).map((v) => v * H), shape = limb([[a[0], a[1] - H * 0.05], [(a[0] + m[0]) / 2 + (front ? 0 : H * 0.03), (a[1] + m[1]) / 2], m, [(m[0] + e[0]) / 2, (m[1] + e[1]) / 2], [e[0], e[1] + H * 0.02]], s, { cap: 0.3 }), [x, y] = e, g = oy + (y - (oy - H * 0.07)), z = s[4] / 2, foot = b.foot === "hoof" ? poly([[x - z * 0.9, y - H * 0.012], [x + z * 1.05, y - H * 0.012], [x + z * 1.8, g], [x - z * 0.8, g]], { round: H * 8e-3 }) : blob([[x - z, y - H * 0.03, 1], [x + z, y - H * 0.03], [x + z * 2.3, y + H * 0.03], [x + z * 2.4, g, 1], [x - z, g, 1]]);
    return { shape, foot, bones: [`${u}${side}`, `${l}${side}`, `${f}${side}`], foot1: `${f}${side}` };
  }, legs = { hindFar: leg(!1, "Far"), foreFar: leg(!0, "Far"), hindNear: leg(!1, "Near"), foreNear: leg(!0, "Near") }, torso = blob(P(b.torso)), head2 = blob(P(b.head)), ears = b.ears.map((e) => blob(P(e))), neck = limb([...P(b.neck.root), j.head.at], b.neck.wide.map((v) => v * H)), mane = b.mane && blob(P(b.mane)), tail = b.tail && limb(P(b.tail), [0.07, 0.13, 0.2, 0.13, 0.02].map((v) => v * H)), over = (l) => [l.shape, l.foot], paintLeg = (l, id, far) => (s) => {
    s.wash(l.shape, { color: [...far ? c.far : c.coat], opacity: 1, pooling: 0.25, patches: 0.5, seed: id }), s.wash(l.foot, { color: [...c.hoof], opacity: 1, pooling: 0.3, seed: id + "foot" }), far && s.hatch(l.shape, { within: l.shape, color: c.shade, width: w * 1.8, spacing: w * 2.3, angle: -1.1, pressure: 0.55, tooth: 0.8, seed: id + "shade" });
  }, parts = {
    hindFar: { bones: legs.hindFar.bones, stiffness: 4, fill: paintLeg(legs.hindFar, "hf", !0) },
    foreFar: { bones: legs.foreFar.bones, stiffness: 4, fill: paintLeg(legs.foreFar, "ff", !0) },
    ...tail ? { tail: { bones: ["tail", "tailEnd"], stiffness: 2, fill: (s) => {
      s.wash(tail, { color: [...c.mane], opacity: 1, rough: 0.7, patches: 0.6, seed: "tail" }), s.hatch(tail, { within: tail, color: c.light, width: w * 1.2, spacing: w * 4, angle: 0.5, pressure: 0.45, tooth: 0.9, seed: "tailchalk" });
    } } } : {},
    torso: { bones: ["hips", "chest"], stiffness: 2, fill: (s) => {
      s.wash(torso, { color: [...c.coat], opacity: 1, patches: 0.4, mottle: 1, pooling: 0.35, seed: "torso" });
      let [x0, x1] = [b.torso[0][0], b.torso[6][0]], low = b.torso[9][1], high = b.torso[3][1];
      s.hatch(blob(P([[x0 + 0.15, low + 0.16], [0, low + 0.1], [x1 - 0.1, low + 0.16], [x1 - 0.2, low], [0, low - 0.02], [x0 + 0.2, low + 0.02]])), { within: torso, color: c.shade, width: w * 1.4, spacing: w * 2.8, angle: -0.6, pressure: 0.5, tooth: 0.8, seed: "belly" }), s.hatch(blob(P([[x0 + 0.1, high - 0.08], [-0.1, high - 0.02], [x1 - 0.2, high - 0.02], [x1 - 0.25, high - 0.16], [-0.05, high - 0.2], [x0 + 0.12, high - 0.2]])), { within: torso, color: c.light, width: w * 3.4, spacing: w * 2.9, angle: 0.14, pressure: 0.5, tooth: 0.9, seed: "back" }), b.sleepy && s.stroke(b.torso.slice(1, 6).map(([u, v], i) => curve(P([[u + 0.06, v - 0.12], [u - 0.02, v - 0.17 - i % 2 * 0.03]]))), { color: c.shade, width: w * 0.9, tooth: 0.6, seed: "hair" });
    } },
    hindNear: { bones: legs.hindNear.bones, stiffness: 4, fill: paintLeg(legs.hindNear, "hn", !1) },
    foreNear: { bones: legs.foreNear.bones, stiffness: 4, fill: paintLeg(legs.foreNear, "fn", !1) },
    neck: { bones: ["chest", "neck", "head"], stiffness: 2, fill: (s) => {
      s.wash(neck, { color: [...c.coat], opacity: 1, pooling: 0, patches: 0.3, soft: H * 0.012, seed: "neck" });
    } },
    ...mane ? { mane: { bones: ["chest", "neck", "head"], stiffness: 2, fill: (s) => {
      s.wash(mane, { color: [...c.mane], opacity: 1, rough: 0.7, patches: 0.6, seed: "mane" }), s.hatch(mane, { within: mane, color: c.light, width: w * 1.1, spacing: w * 4.4, angle: 0.5, pressure: 0.42, tooth: 0.9, seed: "manechalk" });
    } } } : {},
    head: { bones: ["head"], fill: (s) => {
      s.wash(ears, { color: [...c.coat], opacity: 1, pooling: 0.3, seed: "ears" }), s.wash(head2, { color: [...c.coat], opacity: 1, pooling: 0.25, patches: 0.5, seed: "head" });
      let [nx, ny] = at(b.nostril), muzzle = ellipse(nx + H * 0.02, ny - H * 0.01 + (b.sleepy ? H * 0.08 : 0), H * (b.sleepy ? 0.12 : 0.1), H * (b.sleepy ? 0.17 : 0.08));
      s.wash(muzzle, { within: head2, color: c.far[0], opacity: 0.75, soft: H * 0.03, seed: "muzzle" });
      let [kx, ky] = at(b.cheek);
      s.hatch(ellipse(kx, ky, H * 0.06, H * 0.045), { within: head2, color: c.light, width: w * 2, spacing: w * 2, angle: 0.5, pressure: 0.6, tooth: 0.9, seed: "cheek" });
    } }
  };
  return { sheet: puppet(stage, {
    rig,
    box,
    anchor: [ox, oy],
    poses: made.poses,
    seed: options.seed,
    boil: options.boil ?? 3,
    ...options.bare ? { bare: options.bare } : {},
    parts,
    ink(s, on) {
      let lined = (part2, shape, without, id, k = 1) => s.contour(Array.isArray(shape) ? shape.map((o) => on(part2, o)) : on(part2, shape), { color: c.line, width: w * k, slip: w * 0.6, wobble: w * 0.6, breaks: 0.12, overshoot: w * 3, vary: 1.4, tooth: 0.34, seed: id, ...without.length ? { without } : {} }), body = on("torso", torso), throat = on("neck", neck), skull = on("head", head2), hair = mane ? [on("mane", mane)] : [], near = ["hindNear", "foreNear"].flatMap((n) => over(legs[n]).map((o) => on(n, o)));
      for (let n of ["hindFar", "foreFar"]) lined(n, over(legs[n]), [body, ...near], n, 0.92);
      tail && lined("tail", tail, [body], "tail", 0.9), lined("torso", torso, [throat, skull, ...near, ...hair, ...tail ? [on("tail", tail)] : []], "torso");
      for (let n of ["hindNear", "foreNear"]) lined(n, legs[n].shape, [body, on(n, legs[n].foot)], n);
      for (let n of ["hindNear", "foreNear"]) lined(n, legs[n].foot, [on(n, legs[n].shape)], n + "foot", 0.9);
      lined("neck", neck, [body, skull, ...hair], "neck"), mane && lined("mane", mane, [skull, body], "mane", 0.85), ears.forEach((e, i) => lined("head", e, [skull], "ear" + i, 0.92)), lined("head", head2, [throat, ...ears.map((e) => on("head", e))], "head");
      let [ex, ey] = at(b.eye), th = j.thighNear.at;
      s.stroke(on("hindNear", curve([[th[0] + H * 0.14, th[1] - H * 0.1], [th[0] + H * 0.17, th[1] + H * 0.02], [th[0] + H * 0.1, th[1] + H * 0.12]])), { color: c.line, width: w * 0.9, tooth: 0.3, seed: "haunch" }), b.sleepy ? s.stroke(on("head", curve([[ex - H * 0.035, ey - H * 4e-3], [ex, ey + H * 0.016], [ex + H * 0.04, ey]])), { color: c.line, width: w * 1.25, tooth: 0.1, seed: "eye" }) : s.dabs([on("head", ellipse(ex, ey, 1)).pts[0]], { color: c.line, size: w * 2.1, squash: 0.7, angle: 0.8, tooth: 0.05, seed: "eye" }), s.dabs([on("head", ellipse(...at(b.nostril), 1)).pts[0]], { color: c.line, size: w * 1.5, squash: 0.6, tooth: 0.05, seed: "nostril" }), s.stroke(on("head", curve(P(b.mouth))), { color: c.line, width: w * 0.75, tooth: 0.2, seed: "mouth" });
    }
  }), clips: made.clips, stride: made.stride };
}
function coming(stage, b, yaw, wanted, options) {
  let H = options.height, c = look(b, options), { rig: flat, gaits: seen } = movements(b, 1), gaits = { ...seen, gallop: { ...seen.gallop, lift: seen.gallop.lift * 1.5, legs: seen.gallop.legs.map((l, i) => ({ ...l, offset: [0, 0.4, 0.16, 0.66][i] })) } }, made = plan(wanted, options.holds, 1, gaits, flat), F = b.front, w = Math.max(1.6, H * 0.021), box = { w: Math.ceil(H * (1.7 + Math.abs(yaw) * 1.5)), h: Math.ceil(H * 2.35) }, ox = box.w / 2, oy = Math.round(H * 1.95), far = 3.1, eye = 0.75, cy = Math.cos(yaw), sy = Math.sin(yaw), see = ([u, x, v]) => {
    let near = u * cy - x * sy, size3 = far / (far - near);
    return { at: [ox + (u * sy + x * cy) * size3 * H, oy - (eye + (v - eye) * size3) * H], size: size3 };
  }, side = (s) => s === "Near" ? -1 : 1, across = (n, s) => side(s) * (n.startsWith("arm") || n.startsWith("wrist") || n.startsWith("fore") ? F.stance : F.stance * 1.15), lie = (solved, n, tip = !1) => {
    let [x, y] = tip ? solved.tip(n) : solved.joint(n), g = n.endsWith("Far") ? b.rig.far : 0;
    return [x - g, -y - g * 0.5];
  }, bones = (pose) => {
    let solved = solve(flat, pose), out2 = {}, put = (n, p, q) => {
      let s = see(p), e = see(q);
      out2[n] = { a: s.at, b: e.at, size: s.size, end: e.size };
    }, sway = 0.035 * Math.sin((typeof pose.tail == "number" ? pose.tail : 0) * 7), hips = lie(solved, "hips"), chest2 = lie(solved, "chest", !0), carry = (n, [u, v]) => {
      let m = solved.transforms[n], x = m[0] * u - m[2] * v + m[4], y = m[1] * u - m[3] * v + m[5];
      return [x, -y];
    }, top2 = carry("head", F.crown), nose = carry("head", F.nosePoint), root = carry("chest", [b.rig.length / 2 + 0.05, 0.84]);
    put("rump", [hips[0], -sway, hips[1]], [hips[0], -sway, hips[1] - 0.3]), put("chest", [chest2[0], sway, chest2[1]], [chest2[0], sway, chest2[1] - 0.3]), put("neck", [root[0], sway, root[1]], [top2[0], sway * 0.4, top2[1]]), put("head", [top2[0], sway * 0.4, top2[1]], [nose[0], -sway * 0.4, nose[1]]);
    let tail2 = lie(solved, "tail"), end = lie(solved, "tailEnd", !0);
    put("tail", [tail2[0], 0, tail2[1]], [end[0], ((typeof pose.tail == "number" ? pose.tail : 0) || 0) * 0.8, end[1]]);
    for (let names2 of LEGS) for (let s of ["Near", "Far"]) names2.forEach((n, i) => {
      let key = `${n}${s}`, x = across(n, s), a = lie(solved, key), z = lie(solved, key, !0);
      put(key, [a[0], x * (i ? 0.92 : 1), a[1]], i === 2 ? [z[0], x * 0.92, Math.min(a[1] - 0.03, z[1])] : [z[0], x * 0.92, z[1]]);
    });
    return out2;
  }, rest = bones({}), names = Object.keys(rest), rig = skeleton(Object.fromEntries(names.map((n) => [n, { at: rest[n].a, tip: rest[n].b }]))), angle = (p, q) => Math.atan2(q[1] - p[1], q[0] - p[0]), long = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]), poses = Object.fromEntries(Object.entries(made.poses).map(([name, pose]) => {
    let now = bones(pose);
    return [name, Object.fromEntries(names.map((n) => {
      let r = rest[n], q = now[n], grow = q.size / r.size, whole2 = n === "rump" || n === "chest", d = angle(q.a, q.b) - angle(r.a, r.b), stretch = whole2 ? grow : Math.max(0.25, long(q.a, q.b) / long(r.a, r.b));
      return [n, { x: q.a[0] - r.a[0], y: q.a[1] - r.a[1], rotate: whole2 ? 0 : Math.atan2(Math.sin(d), Math.cos(d)), sx: grow, sy: stretch }];
    }))];
  })), spot = (p) => {
    let [x, y] = see(p).at;
    return [x, y];
  }, hoofed = b.foot === "hoof", leg = (front, s) => {
    let [u, l, f] = LEGS[front ? 1 : 0], A = rest[`${u}${s}`], M = rest[`${l}${s}`], E = rest[`${f}${s}`], v = (front ? b.fore : b.hind).map((k) => k * H * (front ? 0.92 : 0.72)), shape = limb([[A.a[0], A.a[1] - H * 0.03], [(A.a[0] + M.a[0]) / 2, (A.a[1] + M.a[1]) / 2], M.a, [(M.a[0] + E.a[0]) / 2, (M.a[1] + E.a[1]) / 2], E.a].map(([x2, y2]) => [x2, y2]), [v[0] * A.size, v[1] * A.size, v[2] * 1.15 * M.size, v[3] * M.size, v[4] * E.size], { cap: 0.3 }), [x, y] = E.a, z = v[4] * E.size * (hoofed ? 0.62 : 0.72), g = E.b[1];
    return { shape, foot: hoofed ? poly([[x - z, y - H * 0.015], [x + z, y - H * 0.015], [x + z * 1.45, g], [x - z * 1.45, g]], { round: H * 0.012 }) : blob([[x - z, y - H * 0.02], [x + z, y - H * 0.02], [x + z * 1.35, g - H * 0.02], [x + z * 0.8, g], [x - z * 0.8, g], [x - z * 1.35, g - H * 0.02]]), bones: [`${u}${s}`, `${l}${s}`, `${f}${s}`] };
  }, legs = { hindFar: leg(!1, "Far"), hindNear: leg(!1, "Near"), foreFar: leg(!0, "Far"), foreNear: leg(!0, "Near") }, over = (l) => [l.shape, l.foot], turned = Math.abs(yaw) > 0.25, way = yaw > 0 ? -1 : 1, L = b.rig.length / 2, top = 1, low = b.rig.legs - (b.sleepy ? 0.1 : 0.06), mid = (top + low) / 2, slab = (u, half) => blob([[-0.55, top], [0.55, top], [0.98, mid + 0.1], [0.92, mid - 0.08], [0.5, low], [-0.5, low], [-0.92, mid - 0.08], [-0.98, mid + 0.1]].map(([k, v]) => spot([u, half * k, v]))), rump = slab(-L, F.rump), chest = slab(L + 0.04, F.body), sizeOf = (u) => see([u, 0, mid]).size, flank = limb([spot([-L, 0, mid + 0.03]), spot([0, 0, mid]), spot([L, 0, mid + 0.02])], [F.rump * 1.9 * H * sizeOf(-L), F.rump * 1.95 * H * sizeOf(0), F.body * 1.85 * H * sizeOf(L)]), N2 = rest.neck, K = rest.head, dirX = K.b[0] - K.a[0], dirY = K.b[1] - K.a[1], faceAt = (down, out2) => {
    let size3 = K.size + (K.end - K.size) * down;
    return [K.a[0] + dirX * down + out2 * H * size3 * cy, K.a[1] + dirY * down];
  }, neck = limb([[N2.a[0], N2.a[1] + H * 0.06], [(N2.a[0] + N2.b[0]) / 2, (N2.a[1] + N2.b[1]) / 2], [N2.b[0], N2.b[1] + H * 0.08]], [F.body * 1.45 * H, F.body * 1.2 * H, F.face[1][1] * 1.9 * H]), face2 = blob([...F.face.map(([d, h]) => faceAt(d, h)), ...[...F.face].reverse().map(([d, h]) => faceAt(d, -h))]), ear = (s) => {
    let [x, y] = faceAt(0.05, F.ear[0] * s), e = F.ear[2] * H * K.size, t = F.ear[1] * H * K.size;
    return hoofed ? blob([[x - e, y + t * 0.12], [x - e * 0.8, y - t * 0.5], [x + s * e * 0.35, y - t, 1], [x + e * 0.8, y - t * 0.45], [x + e, y + t * 0.12]]) : ellipse(x + s * e * 0.5, y - t * 0.3, e, t * 0.6, s * 0.4);
  }, ears = [ear(-1), ear(1)], mane = b.mane && (() => {
    let [x, y] = K.a, s = H * K.size;
    return blob([[x - way * s * 0.02, y - s * 0.05], [x + way * s * 0.1, y + s * 0.02], [x + way * s * 0.24, y + s * 0.1], [x + way * s * 0.4, y + s * 0.1, 1], [x + way * s * 0.27, y + s * 0.22], [x + way * s * 0.38, y + s * 0.3, 1], [x + way * s * 0.2, y + s * 0.36], [x + way * s * 0.22, y + s * 0.5, 1], [x + way * s * 0.02, y + s * 0.4], [x - way * s * 0.08, y + s * 0.14]]);
  })(), lock = b.mane && (() => {
    let [x, y] = faceAt(0, 0), s = H * K.size;
    return blob([[x - s * 0.05, y - s * 0.03], [x + s * 0.05, y - s * 0.03], [x + s * 0.055, y + s * 0.07], [x + s * 0.03, y + s * 0.17, 1], [x + s * 5e-3, y + s * 0.09], [x - s * 0.03, y + s * 0.13, 1], [x - s * 0.05, y + s * 0.05]]);
  })(), T2 = rest.tail, tail = b.tail && limb([T2.a, [(T2.a[0] + T2.b[0]) / 2 + way * H * 0.1, (T2.a[1] + T2.b[1]) / 2 - H * 0.06], [T2.b[0] + way * H * 0.26, T2.b[1] - H * 0.02], [T2.b[0] + way * H * 0.4, T2.b[1] + H * 0.05]], [0.08, 0.15, 0.15, 0.02].map((v) => v * H * T2.size)), wash = (s, shape, color, id, extra = {}) => s.wash(shape, { color: [...color], opacity: 1, pooling: 0.28, patches: 0.45, seed: id, ...extra }), chalk = (s, area2, within, color, id, dark = !1) => s.hatch(area2, { within, color, width: w * (dark ? 1.5 : 2.8), spacing: w * (dark ? 2.6 : 2.7), angle: dark ? -0.8 : 1.1, pressure: 0.5, tooth: 0.85, seed: id }), paintLeg = (l, id, back2) => (s) => {
    wash(s, l.shape, back2 ? c.far : c.coat, id), wash(s, l.foot, c.hoof, id + "foot"), back2 && chalk(s, l.shape, l.shape, c.shade, id + "shade", !0);
  }, part2 = (bones2, fill2, stiffness = 4) => ({ bones: bones2, fill: fill2, stiffness }), [chestX, chestY] = spot([L, 0, mid]), size2 = sizeOf(L) * H, parts = {
    ...tail ? { tail: part2(["tail"], (s) => {
      wash(s, tail, c.mane, "tail", { rough: 0.7 });
    }) } : {},
    hindFar: part2(legs.hindFar.bones, paintLeg(legs.hindFar, "hf", !0)),
    hindNear: part2(legs.hindNear.bones, paintLeg(legs.hindNear, "hn", !0)),
    rump: part2(["rump"], (s) => {
      wash(s, rump, turned ? c.coat : c.far, "rump");
    }),
    torso: part2(["rump", "chest"], (s) => {
      wash(s, flank, turned ? c.coat : c.far, "flank", { mottle: 1 }), turned || chalk(s, flank, flank, c.shade, "flankshade", !0);
    }, 2),
    foreFar: part2(legs.foreFar.bones, paintLeg(legs.foreFar, "ff", !1)),
    foreNear: part2(legs.foreNear.bones, paintLeg(legs.foreNear, "fn", !1)),
    ...mane ? { mane: part2(["neck", "head"], (s) => {
      wash(s, mane, c.mane, "mane", { rough: 0.7 }), s.hatch(mane, { within: mane, color: c.light, width: w * 1.1, spacing: w * 4.4, angle: 0.4, pressure: 0.42, tooth: 0.9, seed: "manechalk" });
    }, 2) } : {},
    neck: part2(["chest", "neck"], (s) => {
      wash(s, chest, c.coat, "chest", { mottle: 1 }), chalk(s, ellipse(chestX, chestY + size2 * 0.12, size2 * F.body * 0.8, size2 * 0.1), chest, c.shade, "chestshade", !0), wash(s, neck, c.coat, "neck", { pooling: 0.1 }), chalk(s, ellipse(chestX - size2 * F.body * 0.45, chestY - size2 * 0.08, size2 * F.body * 0.4, size2 * 0.13), chest, c.light, "chestlight");
    }, 3),
    head: part2(["head"], (s) => {
      wash(s, ears, c.coat, "ears"), wash(s, face2, c.coat, "face", { patches: 0.3 });
      let [mx, my] = faceAt(0.92, 0);
      s.wash(ellipse(mx, my, H * F.face.at(-2)[1] * 1.5 * K.end, H * 0.1 * K.end), { within: face2, color: c.far[0], opacity: 0.75, soft: H * 0.03, seed: "muzzle" });
      let [lx, ly] = faceAt(0.48, 0);
      chalk(s, ellipse(lx, ly, H * 0.035, H * (hoofed ? 0.13 : 0.06), angle(K.a, K.b) - Math.PI / 2), face2, c.light, "blaze"), lock && wash(s, lock, c.mane, "lock", { rough: 0.5 });
    })
  }, order2 = ["tail", "hindFar", "hindNear", "rump", "torso", "foreFar", "foreNear", "mane", "neck", "head"];
  return { sheet: puppet(stage, {
    rig,
    box,
    anchor: [ox, oy],
    poses,
    seed: options.seed,
    boil: options.boil ?? 3,
    ...options.bare ? { bare: options.bare } : {},
    parts: Object.fromEntries(order2.filter((n) => parts[n]).map((n) => [n, parts[n]])),
    ink(s, on) {
      let lined = (part3, shape, without, id, k = 1) => s.contour(Array.isArray(shape) ? shape.map((o) => on(part3, o)) : on(part3, shape), { color: c.line, width: w * k, slip: w * 0.6, wobble: w * 0.6, breaks: 0.12, overshoot: w * 3, vary: 1.4, tooth: 0.34, seed: id, ...without.length ? { without } : {} }), breast = on("neck", chest), throat = on("neck", neck), skull = on("head", face2), side2 = on("torso", flank), back2 = on("rump", rump), hair = mane ? [on("mane", mane)] : [], fore = ["foreNear", "foreFar"].flatMap((n) => over(legs[n]).map((o) => on(n, o))), mass = [breast, throat, skull, ...fore];
      tail && lined("tail", tail, [back2, side2, ...mass, ...hair], "tail", 0.85);
      for (let n of ["hindFar", "hindNear"]) lined(n, over(legs[n]), [back2, side2, ...mass], n, 0.85);
      lined("rump", rump, [side2, ...mass, ...hair], "rump", 0.9), lined("torso", flank, [back2, ...mass, ...hair], "flank", 0.9);
      for (let n of ["foreFar", "foreNear"])
        lined(n, legs[n].shape, [breast, throat, skull, on(n, legs[n].foot)], n), lined(n, legs[n].foot, [skull], n + "foot");
      lined("neck", chest, [throat, skull, ...hair, ...turned ? [side2] : []], "chest"), lined("neck", neck, [breast, skull], "neck"), mane && lined("mane", mane, [throat, skull], "mane", 0.85), ears.forEach((e, i) => lined("head", e, [skull], "ear" + i, 0.9)), lined("head", face2, ears.map((e) => on("head", e)), "face"), lock && lined("head", lock, [], "lock", 0.7);
      let dot = (p) => {
        let q = on("head", ellipse(p[0], p[1], 1)).pts[0];
        return [q[0], q[1]];
      }, [ed, eo] = F.eye, [nd, no] = F.nose;
      if (b.sleepy) for (let k of [-1, 1]) {
        let [x, y] = faceAt(ed, eo * k * 0.8);
        s.stroke(on("head", curve([[x - H * 0.035, y - H * 4e-3], [x, y + H * 0.014], [x + H * 0.035, y - H * 4e-3]])), { color: c.line, width: w * 1.2, tooth: 0.1, seed: "eye" + k });
      }
      else s.dabs([dot(faceAt(ed, eo * 0.86)), dot(faceAt(ed, -eo * 0.86))], { color: c.line, size: w * 2.2, squash: 0.7, angle: 1.4, tooth: 0.05, seed: "eyes" });
      s.dabs([dot(faceAt(nd, no)), dot(faceAt(nd, -no))], { color: c.line, size: w * 1.7, squash: 0.65, angle: 1.2, tooth: 0.05, seed: "nostrils" });
    }
  }), clips: made.clips, stride: Object.fromEntries(Object.entries(made.stride).map(([n, v]) => [n, v * H])) };
}

// engine/src/motion/keep.ts
var sheetOf = (width, height) => {
  let canvas = new OffscreenCanvas(width, height);
  return { canvas, ctx: canvas.getContext("2d", { willReadFrequently: !0 }) ?? fail("no-backend", "character: no 2D canvas") };
};
async function pack({ width, height, data }) {
  let left = width, top = height, right = -1, bottom = -1;
  for (let y = 0, i = 3; y < height; y++) for (let x = 0; x < width; x++, i += 4) data[i] && (x < left && (left = x), x > right && (right = x), y < top && (top = y), bottom = y);
  if (right < 0) return null;
  let w = right - left + 1, h = bottom - top + 1, { canvas, ctx } = sheetOf(w, h);
  ctx.putImageData(new ImageData(new Uint8ClampedArray(data), width, height), -left, -top);
  let bytes = new Uint8Array(await (await canvas.convertToBlob({ type: "image/png" })).arrayBuffer()), text2 = "";
  for (let i = 0; i < bytes.length; i += 32768) text2 += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return [left, top, w, h, btoa(text2)];
}
async function unpack(kept, width, height, by) {
  if (!kept) return { width, height, data: new Uint8ClampedArray(width * height * 4) };
  let [x, y, w, h, png] = kept, { ctx } = sheetOf(width, height), picture = await createImageBitmap(new Blob([Uint8Array.from(atob(png), (c) => c.charCodeAt(0))], { type: "image/png" }), { colorSpaceConversion: "none" }).catch(() => fail("bad-argument", "loadCharacter: a drawing in the file is damaged"));
  return ctx.imageSmoothingQuality = "high", ctx.drawImage(picture, x * by, y * by, w * by, h * by), picture.close(), { width, height, data: ctx.getImageData(0, 0, width, height).data };
}
async function saveCharacter(stage, character) {
  let { sheet, clips, ...more } = character, drawings = inner(stage).drawings ?? fail("bad-argument", "saveCharacter: the first argument must be a stage from createStage"), plain;
  try {
    plain = JSON.parse(JSON.stringify(more));
  } catch {
    return fail("bad-argument", "saveCharacter: what is kept beside sheet and clips must be plain data");
  }
  let poses = {};
  for (let [name, { lines, paint }] of Object.entries(drawings(sheet))) {
    let all = { lines: [], paint: [] };
    for (let l of lines) all.lines.push(await pack(readPixels(l)));
    for (let l of paint) all.paint.push(await pack(readPixels(l)));
    poses[name] = all;
  }
  let file = { daubwright: "character", version: 1, scale: stage.scale, box: { ...sheet.box }, anchor: sheet.anchor, boil: sheet.boil ?? 1, bare: sheet.bare ?? 0, clips, poses, more: plain };
  return new Blob([JSON.stringify(file)], { type: "application/json" });
}
async function loadCharacter(stage, saved) {
  let wrong = (why) => fail("bad-argument", "loadCharacter: " + why), file;
  try {
    file = saved instanceof Blob ? JSON.parse(await saved.text()) : typeof saved == "string" ? JSON.parse(saved) : saved;
  } catch {
    return wrong("this is not a saved character");
  }
  if (file?.daubwright !== "character") return wrong("this is not a saved character");
  if (file.version !== 1) return wrong("the file is version " + file.version + "; this engine reads version 1");
  let { box, anchor, boil, bare, clips, poses } = file;
  if (!(box?.w > 0 && box.h > 0 && file.scale > 0) || !poses || !clips || !Object.values(poses).every((p) => p.lines?.length === boil && p.paint?.length === bare)) return wrong("the file is incomplete");
  for (let [name, clip] of Object.entries(clips)) {
    clipLength(clip, name);
    for (let pose of clip.poses) if (!Object.hasOwn(poses, pose)) return wrong('clip "' + name + '" needs the missing pose "' + pose + '"');
  }
  let width = Math.max(1, Math.round(box.w * stage.scale)), height = Math.max(1, Math.round(box.h * stage.scale)), by = stage.scale / file.scale, open = (list) => Promise.all(list.map((k) => unpack(k, width, height, by))), drawn = {};
  for (let [name, p] of Object.entries(poses)) drawn[name] = { lines: await open(p.lines), paint: await open(p.paint) };
  let sheet = { box, anchor, boil, ...bare ? { bare } : {}, poses: Object.fromEntries(Object.keys(poses).map((n) => [n, () => {
  }])) };
  return finished.set(sheet, drawn), { ...file.more, sheet, clips };
}

// engine/src/motion/gesture.ts
var noDrag = { active: !1, fromX: 0, fromY: 0, x: 0, y: 0, dx: 0, dy: 0, reach: 0, ticks: 0, ended: !1, tap: !1 };
function drag(before, pointer, { slack = 8 } = {}) {
  let { x, y } = pointer;
  if (pointer.pressed && !before.active) return { ...noDrag, active: !0, fromX: x, fromY: y, x, y, ticks: 1 };
  if (!before.active) return before.ended ? noDrag : before;
  let reach2 = Math.max(before.reach, Math.hypot(x - before.fromX, y - before.fromY));
  return { ...before, x, y, dx: x - before.x, dy: y - before.y, reach: reach2, ticks: before.ticks + 1, active: pointer.down, ended: !pointer.down, tap: !pointer.down && reach2 <= slack };
}
var noRub = { cells: [], covered: 0, travel: 0, turns: 0, last: null, way: [0, 0] };
function rub(before, pointer, area2, { size: size2 = 24 } = {}) {
  if (size2 > 0 || fail("bad-argument", "rub: size must be above 0, got " + size2), !pointer.down) return before.last ? { ...before, last: null, way: [0, 0] } : before;
  let box = area2.kind === "box" ? area2 : { x: area2.x - area2.r, y: area2.y - area2.r, w: area2.r * 2, h: area2.r * 2 }, cell = size2 / 2, cols = Math.max(1, Math.ceil(box.w / cell)), rows = Math.max(1, Math.ceil(box.h / cell)), middle3 = (i) => [box.x + (i % cols + 0.5) * (box.w / cols), box.y + (Math.floor(i / cols) + 0.5) * (box.h / rows)], { x, y } = pointer, [ax, ay] = pointer.pressed || !before.last ? [x, y] : before.last, dx = x - ax, dy = y - ay, length = dx * dx + dy * dy, cells = new Set(before.cells), all = 0, met = !1;
  for (let i = 0; i < cols * rows; i++) {
    let [cx, cy] = middle3(i);
    if (!contains(area2, cx, cy)) continue;
    all++;
    let t = length ? Math.max(0, Math.min(1, ((cx - ax) * dx + (cy - ay) * dy) / length)) : 0;
    Math.hypot(cx - ax - dx * t, cy - ay - dy * t) <= size2 / 2 && (met = !0, cells.add(i));
  }
  let moved = Math.sqrt(length), back2 = moved > 1 && dx * before.way[0] + dy * before.way[1] < 0;
  return { cells: cells.size === before.cells.length ? before.cells : [...cells].sort((a, b) => a - b), covered: all ? cells.size / all : 0, travel: before.travel + (met ? moved : 0), turns: before.turns + (met && back2 ? 1 : 0), last: [x, y], way: moved > 1 ? [dx, dy] : before.way };
}

// engine/src/motion/scenes.ts
function scenes(stage, list, { seed = "scenes" } = {}) {
  let names = Object.keys(list), cover = mixer(stage, seed, "transition"), all = new Set(names.flatMap((n) => [...list[n].planes]));
  names.length || fail("bad-argument", "scenes: name at least one scene");
  let known2 = (n) => (list[n] || fail("bad-argument", 'scenes: no scene "' + n + '". Scenes: ' + names.join(", ")), n), show = (n) => {
    for (let p of all) p.visible = list[n].planes.includes(p);
  }, now = { scene: names[0] };
  return inner(stage).prepare.add((time) => {
    let { scene, from, progress = 1, by = "wipe", left, arrive } = now;
    if (!from || progress >= 1 || by === "cut") {
      cover.clear(), arrive?.(), show(scene);
      return;
    }
    cover.mix({ key: from + ">" + scene, moving: left !== void 0, by, progress, time, leave: () => {
      left?.(), show(from);
    }, arrive: () => {
      arrive?.(), show(scene);
    } });
  }), show(names[0]), {
    view(next) {
      known2(next.scene), next.from && known2(next.from), next.progress !== void 0 && !Number.isFinite(next.progress) && fail("bad-argument", "scenes: progress must be a number"), now = next;
    },
    film(shots, { fps = 12, repeat = !1 } = {}) {
      for (let shot of shots) known2(shot.scene);
      let plan2 = schedule("film", fps, shots.map((shot) => ({ shot, seconds: shot.seconds, over: shot.by && shot.by !== "cut" ? shot.over ?? 0.5 : 0 }))), seconds = plan2.frames / fps, enter = ({ shot, frames, start }, f) => () => {
        stage.camera.x = 0, stage.camera.y = 0, stage.camera.zoom = 1, shot.update?.({ frame: f - start, seconds: (f - start) / fps, phase: (f - start) / frames });
      };
      return frameCount(seconds, fps), { seconds, fps, once: !0, repeat, joins: plan2.joins, update({ frame }) {
        let { here, last, progress } = plan2.at(frame);
        now = { scene: here.shot.scene, arrive: enter(here, frame), ...last ? { from: last.shot.scene, left: enter(last, frame), by: here.shot.by ?? "cut", progress } : {} };
      } };
    }
  };
}

// engine/src/motion/words.ts
var inside2 = (stage) => stage, FONT = "'Trebuchet MS', 'Segoe UI', system-ui, sans-serif";
function wrapText(text2, width, measure) {
  return text2.split(`
`).flatMap((paragraph) => {
    let lines = [], line = "";
    for (let word of paragraph.split(/\s+/).filter(Boolean)) {
      let longer = line ? line + " " + word : word;
      line && measure(longer) > width ? (lines.push(line), line = word) : line = longer;
    }
    return [...lines, line];
  });
}
function write(words, options, scale) {
  let { width = 1 / 0, size: size2 = 22, color = "#2b2540", align = "center" } = options;
  if (words.trim() || fail("bad-argument", "text: there is nothing to write"), size2 > 0 && width > 0 && (options.leading ?? 1) > 0 || fail("bad-argument", "text: size, width and leading must be above 0"), options.font || !byHand(words)) return set(words, { ...options, width, size: size2, color, align }, scale);
  let cap = size2 * 0.74, pen = cap * (0.145 + ((options.weight ?? 600) - 600) * 2e-4), how = { size: cap, width, align, leading: (options.leading ?? 1.3) / 0.74 * 0.92, seed: words }, m = lettering(words, how), pad = cap * 0.2;
  return { w: m.w + pad * 2, h: m.h + pad * 2, put(layer2, x, y) {
    layer2.stroke(lettering(words, { ...how, x: x + pad, y: y + pad }).strokes, { color, width: pen, tooth: 0.15, wobble: pen * 0.12, taper: 0.2, seed: "words" });
  } };
}
var byHand = (words) => {
  try {
    return lettering(words), !0;
  } catch {
    return !1;
  }
};
function set(text2, { width, size: size2, font = FONT, weight = 600, color, align, leading = 1.3 }, scale) {
  let face2 = weight + " " + size2 * scale + "px " + font, probe = new OffscreenCanvas(1, 1).getContext("2d");
  probe.font = face2;
  let lines = wrapText(text2, width * scale, (l) => probe.measureText(l).width), wide = Math.max(...lines.map((l) => probe.measureText(l).width)), pad = Math.ceil(size2 * scale * 0.25), canvas = new OffscreenCanvas(Math.ceil(wide) + pad * 2, Math.ceil(lines.length * size2 * leading * scale) + pad * 2), ctx = canvas.getContext("2d", { willReadFrequently: !0 });
  ctx.font = face2, ctx.fillStyle = color, ctx.textAlign = align, ctx.textBaseline = "middle";
  let at = align === "left" ? pad : align === "right" ? canvas.width - pad : canvas.width / 2;
  lines.forEach((l, i) => ctx.fillText(l, at, pad + (i + 0.5) * size2 * leading * scale));
  let pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return { w: canvas.width / scale, h: canvas.height / scale, put(layer2, x, y) {
    layer2.paste(into(pixels, Math.round(layer2.width * scale), Math.round(layer2.height * scale), Math.round(x * scale), Math.round(y * scale)));
  } };
}
var into = (small, width, height, dx, dy) => {
  let data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < small.height; y++) {
    let ty = y + dy;
    ty >= 0 && ty < height && dx >= 0 && dx + small.width <= width && data.set(small.data.subarray(y * small.width * 4, (y + 1) * small.width * 4), (ty * width + dx) * 4);
  }
  return { width, height, data };
}, spoken = (text2) => {
  let p = document.createElement("p");
  return p.textContent = text2, Object.assign(p.style, { overflow: "hidden", opacity: "0", whiteSpace: "pre-wrap" }), p;
}, wordsOf = (sprite, box, element) => ({ sprite, box, get visible() {
  return sprite.visible;
}, set visible(on) {
  sprite.visible = on, element && (element.style.display = on ? "" : "none");
}, remove() {
  sprite.remove(), element?.remove();
} });
function text(stage, say2, options) {
  let written = write(say2, options, stage.scale), { w, h } = written, layer2 = stage.layer({ w, h, seed: "text/" + say2 }), [x, y] = options.at, align = options.align ?? "center", ax = align === "left" ? 0 : align === "right" ? w : w / 2;
  written.put(layer2, 0, 0);
  let box = { x: x - ax, y: y - h / 2, w, h }, element = typeof document > "u" ? null : spoken(say2);
  return element && place(inside2(stage), element, box), wordsOf(options.plane.sprite(layer2, { x, y, anchor: [ax, h / 2] }), box, element);
}
var oval = (cx, cy, rx, ry, square, gap) => {
  let pts = [], power = 2 / square, on = (a) => {
    let c = Math.cos(a), s = Math.sin(a);
    return [cx + Math.sign(c) * Math.abs(c) ** power * rx, cy + Math.sign(s) * Math.abs(s) ** power * ry];
  };
  if (!gap) {
    for (let i = 0; i < 96; i++) pts.push(on(i / 96 * Math.PI * 2));
    return { pts, closed: !0 };
  }
  let from = gap.at + gap.width, span2 = Math.PI * 2 - gap.width * 2;
  for (let i = 0; i <= 96; i++) pts.push(on(from + i / 96 * span2));
  let [ex, ey] = pts.at(-1), [sx, sy] = pts[0], [tx, ty] = gap.tip, mx = (ex + sx) / 2, my = (ey + sy) / 2, bow = 0.12, curve2 = (ax, ay, bx, by, side) => {
    for (let i = 1; i < 8; i++) {
      let t = i / 8, k = Math.sin(t * Math.PI) * bow * side;
      pts.push([ax + (bx - ax) * t - (ty - my) * k, ay + (by - ay) * t + (tx - mx) * k]);
    }
  };
  return curve2(ex, ey, tx, ty, 1), pts.push([tx, ty]), curve2(tx, ty, sx, sy, 1), { pts, closed: !0 };
};
function speech(stage, say2, options) {
  let { sprite, box } = paintBalloon(stage, say2, options), element = typeof document > "u" ? null : spoken(say2);
  return element && place(inside2(stage), element, box), wordsOf(sprite, box, element);
}
function paintBalloon(stage, say2, options) {
  let { fill: fill2 = "#fff8ea", line = "#0d4b8c", kind = "speech", tail, seed = say2, size: size2 = 22 } = options, words = write(say2, { width: Math.min(stage.width * 0.32, 300), color: line, ...options, size: size2 }, stage.scale), caption = kind === "caption", rx = words.w / 2 + size2 * (caption ? 0.5 : 1), ry = words.h / 2 + size2 * (caption ? 0.25 : 0.75), pad = size2 * 0.9, [x, y] = options.at, tip = tail && !caption ? [tail[0] - x, tail[1] - y] : null, left = Math.max(rx, tip ? -tip[0] : 0) + pad, right = Math.max(rx, tip?.[0] ?? 0) + pad, up = Math.max(ry, tip ? -tip[1] : 0) + pad, below = Math.max(ry, tip?.[1] ?? 0) + pad, w = Math.ceil(left + right), h = Math.ceil(up + below), cx = left, cy = up, layer2 = stage.layer({ w, h, seed: "balloon/" + seed }), at = tip ? Math.atan2(tip[1] * rx, tip[0] * ry) : 0, shapes = kind === "thought" && tip ? [oval(cx, cy, rx, ry, 2), ...[0.62, 0.82, 0.97].map((t, i) => {
    let ex = Math.cos(at) * rx, ey = Math.sin(at) * ry, s = (t - 0.5) * 2;
    return oval(cx + ex + (tip[0] - ex) * s, cy + ey + (tip[1] - ey) * s, size2 * (0.5 - i * 0.14), size2 * (0.4 - i * 0.11), 2);
  })] : [oval(cx, cy, rx, ry, caption ? 8 : 2.5, tip ? { at, width: 0.2, tip: [cx + tip[0], cy + tip[1]] } : void 0)];
  return layer2.wash(shapes, { color: fill2, opacity: 1, pooling: 0.12, mottle: 0.3, patches: 0.1, seed: "fill" }), layer2.contour(shapes, { color: line, width: size2 * 0.15, slip: size2 * 0.05, wobble: size2 * 0.07, overshoot: size2 * 0.4, breaks: 0.03, seed: "line" }), words.put(layer2, cx - words.w / 2, cy - words.h / 2), { sprite: options.plane.sprite(layer2, { x, y, anchor: [cx, cy] }), box: { x: x - rx, y: y - ry, w: rx * 2, h: ry * 2 } };
}
function button(stage, label, options) {
  let { sprite, box } = paintBalloon(stage, label, { ...options, tail: void 0, kind: "speech" });
  if (typeof document > "u") return wordsOf(sprite, box, null);
  let element = document.createElement("button");
  element.type = "button", element.setAttribute("aria-label", label), Object.assign(element.style, { background: "transparent", border: "0", padding: "0", borderRadius: "40%", cursor: "pointer", pointerEvents: "auto", touchAction: "manipulation" }), element.addEventListener("click", () => {
    let c = inner(stage).controls;
    c?.key("button:" + options.id, !0), c?.key("button:" + options.id, !1), options.onPress?.();
  });
  for (let type of ["keydown", "keyup"]) element.addEventListener(type, (e) => {
    (e.code === "Enter" || e.code === "Space") && e.stopPropagation();
  });
  return place(inside2(stage), element, box), wordsOf(sprite, box, element);
}

// engine/src/motion/morph.ts
var area = (p) => p.reduce((s, a, i) => {
  let b = p[(i + 1) % p.length];
  return s + a[0] * b[1] - b[0] * a[1];
}, 0) / 2;
function walk(pts) {
  let at = [0];
  pts.forEach((p, i) => {
    let q = pts[(i + 1) % pts.length];
    at.push(at[i] + Math.hypot(q[0] - p[0], q[1] - p[1]));
  });
  let total = at[pts.length];
  return {
    point(share) {
      let l = (share - Math.floor(share)) * total, i = 0;
      for (; i < pts.length - 1 && at[i + 1] < l; ) i++;
      let a = pts[i], b = pts[(i + 1) % pts.length], t = clamp((l - at[i]) / (at[i + 1] - at[i] || 1));
      return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
    },
    nearest([x, y]) {
      let best = 1 / 0, share = 0;
      for (let i = 0; i < pts.length; i++) {
        let a = pts[i], b = pts[(i + 1) % pts.length], dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)), d = Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y);
        d < best && (best = d, share = lerp(at[i], at[i + 1], t) / total);
      }
      return share;
    }
  };
}
function outlines(a, b, { count = 120, pins = [] } = {}) {
  for (let s of [a, b]) (!s.closed || s.pts.length < 3) && fail("bad-argument", "morph: both outlines must be closed shapes");
  let pa = a.pts.map(([x, y]) => [x, y]), pb = b.pts.map(([x, y]) => [x, y]);
  area(pa) * area(pb) < 0 && pb.reverse();
  let wa = walk(pa), wb = walk(pb), wrapped = (v) => v - Math.floor(v);
  if (pins.length) {
    let marks = pins.map(([p, q]) => [wa.nearest(p), wb.nearest(q)]).sort((p, q) => p[0] - q[0]), one2 = [], two2 = [], gaps = marks.map(([u, v], i) => {
      let [u1, v1] = marks[(i + 1) % marks.length], single = marks.length === 1;
      return { u, v, du: single ? 1 : wrapped(u1 - u), dv: single ? 1 : wrapped(v1 - v) };
    });
    Math.abs(gaps.reduce((s, g) => s + g.dv, 0) - 1) > 1e-6 && fail("bad-argument", "morph: the pins run round the two outlines in a different order");
    for (let g of gaps) {
      let n = Math.max(2, Math.round(count * (g.du + g.dv) / 2));
      for (let i = 0; i < n; i++)
        one2.push(wa.point(g.u + g.du * i / n)), two2.push(wb.point(g.v + g.dv * i / n));
    }
    return [one2, two2];
  }
  let round = (w) => Array.from({ length: count }, (_, i) => w.point(i / count)), even = (p) => {
    let cx = p.reduce((s, q) => s + q[0], 0) / count, cy = p.reduce((s, q) => s + q[1], 0) / count, r = Math.sqrt(p.reduce((s, q) => s + (q[0] - cx) ** 2 + (q[1] - cy) ** 2, 0) / count) || 1;
    return p.map((q) => [(q[0] - cx) / r, (q[1] - cy) / r]);
  }, one = round(wa), two = round(wb), na = even(one), nb = even(two), best = 1 / 0, turn = 0;
  for (let s = 0; s < count; s++) {
    let d = 0;
    for (let i = 0; i < count; i++) {
      let p = na[i], q = nb[(i + s) % count];
      d += (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
    }
    d < best && (best = d, turn = s);
  }
  return [one, one.map((_, i) => two[(i + turn) % count])];
}
function shares(outline, x, y, out2) {
  let n = outline.length;
  out2.fill(0);
  let before = 0, sum = 0;
  for (let i = -1; i < n; i++) {
    let p = outline[(i + n) % n], q = outline[(i + 1) % n], px = p[0] - x, py = p[1] - y, qx = q[0] - x, qy = q[1] - y, rp = Math.hypot(px, py), rq = Math.hypot(qx, qy);
    if (rp < 1e-6) {
      out2.fill(0), out2[(i + n) % n] = 1;
      return;
    }
    let cross = px * qy - py * qx, dot = px * qx + py * qy;
    if (Math.abs(cross) < 1e-7 * rp * rq && dot < 0) {
      out2.fill(0), out2[(i + n) % n] = rq / (rp + rq), out2[(i + 1) % n] = rp / (rp + rq);
      return;
    }
    let half = Math.abs(cross) < 1e-12 ? 0 : (rp * rq - dot) / cross;
    if (i >= 0) {
      let w = (before + half) / rp;
      out2[i] = w, sum += w;
    }
    before = half;
  }
  if (Math.abs(sum) < 1e-12) {
    out2.fill(1 / n);
    return;
  }
  for (let i = 0; i < n; i++) out2[i] /= sum;
}
var blend3 = (outline, w) => {
  let x = 0, y = 0;
  for (let i = 0; i < w.length; i++)
    x += outline[i][0] * w[i], y += outline[i][1] * w[i];
  return [x, y];
};
function silhouette(outline, width, height, scale, margin) {
  let ctx = new OffscreenCanvas(width, height).getContext("2d", { willReadFrequently: !0 }), out2 = new Uint8Array(width * height);
  ctx.beginPath();
  for (let [x, y] of outline) ctx.lineTo(x * scale, y * scale);
  ctx.closePath(), ctx.fill(), ctx.lineWidth = margin * 2 * scale, ctx.lineJoin = "round", ctx.stroke();
  let { data } = ctx.getImageData(0, 0, width, height);
  for (let i = 0; i < out2.length; i++) out2[i] = data[i * 4 + 3] > 100 ? 1 : 0;
  return out2;
}
function sample2({ width, height, data }, x, y, out2) {
  let xf = Math.floor(x - 0.5), yf = Math.floor(y - 0.5), fx = x - 0.5 - xf, fy = y - 0.5 - yf;
  out2.fill(0);
  for (let k = 0; k < 4; k++) {
    let sx = xf + (k & 1), sy = yf + (k >> 1), w = (k & 1 ? fx : 1 - fx) * (k >> 1 ? fy : 1 - fy);
    if (sx < 0 || sy < 0 || sx >= width || sy >= height || w <= 0) continue;
    let i = (sy * width + sx) * 4, a = w * data[i + 3] / 255;
    out2[0] += data[i] * a, out2[1] += data[i + 1] * a, out2[2] += data[i + 2] * a, out2[3] += a;
  }
}
function morph(stage, { box, anchor, from, to, steps = 10, pins, width, boil = 3, seed = "morph" }) {
  (!Number.isInteger(steps) || steps < 3) && fail("bad-argument", "morph: steps must be a whole number of at least 3, got " + steps);
  let [a, b] = outlines(from.shape, to.shape, pins ? { pins } : {}), n = a.length, k = stage.scale, first = patches(seed, Math.max(40, Math.sqrt(Math.abs(area(a))) * 0.34)), paint = null, paints = () => paint ??= [from, to].map((side, i) => {
    let layer2 = stage.layer({ ...box, seed: seed + "/" + i });
    side.fill(layer2);
    let pixels = readPixels(layer2);
    return layer2.dispose(), pixels;
  }), middle3 = (t) => a.map((p, i) => [lerp(p[0], b[i][0], t), lerp(p[1], b[i][1], t)]), picture = (t) => {
    let [pa, pb] = paints(), { width: w, height: h } = pa, now = middle3(t), data = new Uint8ClampedArray(w * h * 4), cell = Math.max(4, Math.round(8 * k)), weights = new Float64Array(n), pad = 14, xs = now.map((p) => p[0]), ys = now.map((p) => p[1]), x0 = Math.max(0, Math.floor((Math.min(...xs) - pad) * k)), y0 = Math.max(0, Math.floor((Math.min(...ys) - pad) * k)), x1 = Math.min(w, Math.ceil((Math.max(...xs) + pad) * k)), y1 = Math.min(h, Math.ceil((Math.max(...ys) + pad) * k)), cols = Math.ceil((x1 - x0) / cell) + 1, rows = Math.ceil((y1 - y0) / cell) + 1, map = new Float64Array(cols * rows * 4);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      shares(now, (x0 + c * cell) / k + 0.013, (y0 + r * cell) / k + 0.017, weights);
      let p = blend3(a, weights), q = blend3(b, weights);
      map.set([p[0], p[1], q[0], q[1]], (r * cols + c) * 4);
    }
    let half = Math.ceil(w / 2) + 1, within = silhouette(now, half, Math.ceil(h / 2) + 1, k / 2, 5), one = new Float32Array(4), two = new Float32Array(4), at = [0, 0, 0, 0], line = t * 1.24 - 0.12;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      let gx = (x + 0.5 - x0) / cell, gy = (y + 0.5 - y0) / cell, c = Math.min(cols - 2, Math.floor(gx)), r = Math.min(rows - 2, Math.floor(gy)), fx = gx - c, fy = gy - r, g = (r * cols + c) * 4, d = g + cols * 4;
      for (let i = 0; i < 4; i++) at[i] = (map[g + i] * (1 - fx) + map[g + 4 + i] * fx) * (1 - fy) + (map[d + i] * (1 - fx) + map[d + 4 + i] * fx) * fy;
      if (!within[Math.floor(y * 0.5) * half + Math.floor(x * 0.5)]) continue;
      let s = clamp((line - first(at[0], at[1])) / 0.16 + 0.5);
      s < 1 ? sample2(pa, at[0] * k, at[1] * k, one) : one.fill(0), s > 0 ? sample2(pb, at[2] * k, at[3] * k, two) : two.fill(0);
      let alpha = one[3] * (1 - s) + two[3] * s, o = (y * w + x) * 4;
      if (!(alpha <= 0)) {
        for (let i = 0; i < 3; i++) data[o + i] = (one[i] * (1 - s) + two[i] * s) / alpha;
        data[o + 3] = alpha * 255;
      }
    }
    return { width: w, height: h, data };
  }, carried = (lines, rest, now) => {
    let weights = new Float64Array(n);
    return lines.map((l) => ({ closed: l.closed, pts: l.pts.map(([x, y]) => (shares(rest, x, y, weights), blend3(now, weights))) }));
  }, names = Array.from({ length: steps }, (_, i) => "m" + i), ready = /* @__PURE__ */ new Map(), size2 = width === void 0 ? {} : { width };
  return { sheet: { poses: Object.fromEntries(names.map((name, i) => {
    let t = i / (steps - 1);
    return [name, (surface) => {
      ready.has(name) || ready.set(name, picture(t)), surface.paste(ready.get(name));
      let now = middle3(t), old = clamp(1 - t * 1.6), fresh = clamp((t - 0.4) / 0.6), thin2 = width === void 0 ? {} : { width: width * 0.8 };
      from.lines?.length && old > 0 && from.line && surface.stroke(carried(from.lines, a, now), { color: from.line, tooth: 0.25, seed: "old", ...thin2, to: old }), to.lines?.length && fresh > 0 && to.line && surface.stroke(carried(to.lines, b, now), { color: to.line, tooth: 0.25, seed: "new", ...thin2, to: fresh });
      let color = from.line && to.line ? mix(from.line, to.line, t) : from.line ?? to.line;
      color && surface.contour({ closed: !0, pts: now }, { color, seed: "outline", ...size2 });
    }];
  })), box, anchor, boil }, clips: { change: { poses: names, holds: 1 }, back: { poses: [...names].reverse(), holds: 1 } }, pose: (t) => names[Math.round(clamp(t) * (steps - 1))] };
}

// engine/src/motion/footage.ts
function footage(stage, source, { plane, box = { x: 0, y: 0, w: stage.width, h: stage.height }, fit = "cover", from = 0, speed = 1, after = "hold", ahead = 3 }) {
  source.frames >= 1 && source.fps > 0 && source.width > 0 && source.height > 0 || fail("bad-argument", "footage: the clip has no size, frame rate or pictures");
  let layer2 = stage.layer({ w: box.w, h: box.h, seed: "footage" }), sprite = plane.sprite(layer2, { x: box.x, y: box.y }), kept = /* @__PURE__ */ new Map(), w = Math.max(1, Math.round(box.w * stage.scale)), h = Math.max(1, Math.round(box.h * stage.scale)), k = fit === "cover" ? Math.max(w / source.width, h / source.height) : Math.min(w / source.width, h / source.height), sheet = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: !0 });
  sheet.imageSmoothingQuality = "high";
  let want = -1, on = -1, gone = !1, read = (picture) => {
    let from2;
    if ("data" in picture) {
      let c = new OffscreenCanvas(picture.width, picture.height);
      c.getContext("2d").putImageData(picture, 0, 0), from2 = c;
    } else from2 = picture;
    return sheet.clearRect(0, 0, w, h), sheet.drawImage(from2, (w - source.width * k) / 2, (h - source.height * k) / 2, source.width * k, source.height * k), "close" in picture && picture.close(), sheet.getImageData(0, 0, w, h).data;
  }, show = (n) => {
    let data = kept.get(n);
    gone || on === n || !(data instanceof Uint8ClampedArray) || (layer2.clear(), layer2.paste({ width: w, height: h, data }), on = n);
  }, load = (n) => {
    let had = kept.get(n);
    if (had instanceof Promise) return had;
    if (had) return Promise.resolve();
    let coming2 = source.frame(n).then((picture) => {
      if (gone || !kept.has(n)) {
        "close" in picture && picture.close();
        return;
      }
      kept.set(n, read(picture));
    }, (error) => {
      throw kept.delete(n), error;
    });
    return kept.set(n, coming2), coming2;
  }, step = (n, by) => after === "repeat" ? ((n + by) % source.frames + source.frames) % source.frames : Math.min(source.frames - 1, Math.max(0, n + by)), self = {
    sprite,
    frameAt(seconds) {
      return Number.isFinite(seconds) || fail("bad-argument", "footage: seconds must be a number, got " + seconds), step(Math.floor((from + seconds * speed) * source.fps + 1e-4), 0);
    },
    at(seconds) {
      let n = want = self.frameAt(seconds), near = new Set(Array.from({ length: ahead + 1 }, (_, i) => step(n, i * Math.max(1, Math.round(Math.abs(speed))) * Math.sign(speed || 1))));
      for (let key of [...kept.keys()]) !near.has(key) && key !== on && kept.size > ahead + 6 && kept.delete(key);
      kept.get(n) instanceof Uint8ClampedArray ? show(n) : inner(stage).waits.add(load(n).then(() => {
        want === n && show(n);
      }));
      for (let key of near) load(key).catch(() => {
      });
    },
    remove() {
      gone = !0, kept.clear(), sprite.remove(), layer2.dispose(), source.close();
    }
  };
  return self;
}

// engine/src/motion/zoom.ts
var HAND = { contour: { width: 4.6, wobble: 2.4, slip: 2.2, overshoot: 22 }, stroke: { width: 6, wobble: 1.2 } };
function thin(surface, by, du) {
  if (by === 1) return surface;
  let self = new Proxy(surface, { get(target, key) {
    let hand = HAND[key], value = Reflect.get(target, key);
    return hand ? (shapes, o) => {
      let own = { ...o };
      for (let k in hand) own[k] = (o[k] ?? hand[k] * du) * by;
      return target[key](shapes, own), self;
    } : key === "view" ? (o) => thin(target.view(o), by, du) : typeof value == "function" ? (...args) => {
      let back2 = value.apply(target, args);
      return back2 === target ? self : back2;
    } : value;
  } });
  return self;
}
function zoom(stage, levels, { plane, ratio = 1.22, seed = "zoom" }) {
  let { width: W, height: H } = stage, n = levels.length;
  n || fail("bad-argument", "zoom: needs at least one picture"), ratio > 1.02 && ratio <= 2 || fail("bad-argument", "zoom: ratio must be above 1.02 and at most 2, got " + ratio);
  let grow = levels.map(({ hole, window: window2 }, i) => {
    let h = hole.w * H / W;
    if ((!(hole.w > 0 && hole.w <= W / 1.5) || hole.x < 0 || hole.y < 0 || hole.x + hole.w > W || hole.y + h > H) && fail("bad-argument", "zoom: the hole in picture " + i + " must lie inside it and be at most two thirds of its width"), window2) for (let [x, y] of [[hole.x, hole.y], [hole.x + hole.w, hole.y], [hole.x, hole.y + h], [hole.x + hole.w, hole.y + h]]) inside(window2, lerp(x, hole.x + hole.w / 2, 0.01), lerp(y, hole.y + h / 2, 0.01)) || fail("bad-argument", "zoom: the window of picture " + i + " cuts off a corner of its hole, so the join would show");
    return W / hole.w;
  }), starts = [0];
  for (let g of grow) starts.push(starts.at(-1) + Math.log(g));
  let total = starts[n], count = Math.max(2, Math.ceil(total / Math.log(ratio))), step = total / count, at = (i) => (i % n + n) % n, centre2 = levels.map((_, i) => {
    let x = W / 2, y = H / 2;
    for (let k = n * 40 - 1; k >= 0; k--) {
      let j = at(i + k), { hole } = levels[j];
      x = hole.x + x / grow[j], y = hole.y + y / grow[j];
    }
    return [x, y];
  }), look2 = (depth) => {
    let d = wrap(depth, total), i = n - 1;
    for (; starts[i] > d; ) i--;
    let s = Math.exp(d - starts[i]), t = clamp((d - starts[i]) / Math.log(grow[i])), e = t * t * (3 - 2 * t), a = centre2[i], b = centre2[at(i + 1)], cx = lerp(a[0], b[0], e), cy = lerp(a[1], b[1], e);
    return { level: i, s, x: cx - a[0] * s, y: cy - a[1] * s, cx, cy };
  }, margin = 0, r = Math.exp(step);
  for (let k = 0; k < count; k++) for (let j = 0; j <= 8; j++) {
    let p = look2((k + j / 8) * step), here = look2(k * step), next = look2((k + 1) * step), g = Math.exp(step * j / 8), b = g / r;
    for (let [c, a, z, size2] of [[p.cx, here.cx, g, W], [p.cy, here.cy, g, H], [p.cx, next.cx, b, W], [p.cy, next.cy, b, H]]) margin = Math.max(margin, c / z - a, (size2 - c) / z - (size2 - a));
  }
  margin = Math.ceil(margin + 2);
  let made = new Array(count), painting = (k) => made[k] ??= paintAt(k), paintAt = (k) => {
    let layer2 = stage.layer({ w: W + margin * 2, h: H + margin * 2, seed: seed + "/step" }), here = look2(k * step), lie = { level: here.level, s: here.s, x: here.x + margin, y: here.y + margin };
    for (; lie.x > 0 || lie.y > 0 || lie.x + W * lie.s < layer2.width || lie.y + H * lie.s < layer2.height; ) {
      let up = at(lie.level - 1), { hole } = levels[up], s = lie.s * grow[up];
      lie = { level: up, s, x: lie.x - hole.x * s, y: lie.y - hole.y * s };
    }
    let nest = (l, within) => {
      if (W * l.s < 14) return;
      let level2 = levels[l.level], g = grow[l.level], s = l.s / g, x = l.x + level2.hole.x * l.s, y = l.y + level2.hole.y * l.s, view = thin(layer2.view({ x: l.x, y: l.y, scale: l.s, seed: "picture" + l.level, ...within ? { within } : {} }), Math.max(1, l.s) ** -0.62, Math.min(W, H) / 1e3);
      level2.paint(view);
      let opening2 = level2.window ?? { closed: !0, pts: [[level2.hole.x, level2.hole.y], [level2.hole.x + level2.hole.w, level2.hole.y], [level2.hole.x + level2.hole.w, level2.hole.y + H / g], [level2.hole.x, level2.hole.y + H / g]] };
      nest({ level: at(l.level + 1), s, x, y }, { closed: !0, pts: opening2.pts.map(([px, py]) => [(px - level2.hole.x) * g, (py - level2.hole.y) * g]) }), level2.over?.(view);
    };
    return nest(lie, void 0), layer2;
  }, sprites = [plane.sprite(painting(0)), plane.sprite(painting(1))], self = {
    paintings: count,
    async ready() {
      if (!globalThis.__daubwrightCapture)
        for (let k = 0; k < count; k++)
          painting(k), await new Promise((next) => setTimeout(next));
    },
    at(phase) {
      Number.isFinite(phase) || fail("bad-argument", "zoom.at: phase must be a number, got " + phase);
      let f = wrap(phase) * count, k = Math.min(count - 1, Math.floor(f + 1e-9)), t = Math.max(0, f - k), p = look2(f * step);
      [k, (k + 1) % count].forEach((i, j) => {
        let then = look2(i * step), size2 = Math.exp((t - j) * step), sprite = sprites[j];
        Object.assign(sprite, { layer: painting(i), x: p.cx, y: p.cy, anchor: [then.cx + margin, then.cy + margin], scaleX: size2, scaleY: size2, opacity: j ? t * t * (3 - 2 * t) : 1, visible: !j || t > 0 });
      });
    }
  };
  return self.at(0), self;
}

// engine/src/motion/pigments.ts
var BINS = 40;
function pigments(stage, colours, { from, except = [], stain = 0.07, reach: reach2 = 0.6, seed = "pigments" } = {}) {
  let core = stage, shared = inner(core), names = Object.keys(colours), count = names.length;
  count || fail("bad-argument", "pigments: name at least one colour");
  let direction = ([l, a, b]) => {
    let c = Math.hypot(a, b), k = 1 / (c + 0.035);
    return [l * 0.55, a * k, b * k];
  }, keys2 = names.flatMap((name, i) => (Array.isArray(colours[name]) ? colours[name] : [colours[name]]).map((hex2) => (hexToRgb(hex2), { i, at: direction(toLab(hex2)) }))), depth = except.length ? Math.min(...except.map((p) => p.depth)) - 1e-6 : 9e5, cover = core.plane("pigments " + String(seed), { depth, parallax: 0 }), amounts = Object.fromEntries(names.map((n) => [n, 1]));
  shared.planes.delete(cover);
  let shares2 = new Float32Array(BINS ** 3 * count), toBin = Uint8Array.from({ length: 256 }, (_, v) => Math.round(v / 255 * (BINS - 1))), hex = (v) => Math.round(v / (BINS - 1) * 255).toString(16).padStart(2, "0");
  for (let r = 0, o = 0; r < BINS; r++) for (let g = 0; g < BINS; g++) for (let b = 0; b < BINS; b++, o += count) {
    let p = direction(toLab("#" + hex(r) + hex(g) + hex(b))), near = new Float64Array(count).fill(1 / 0);
    for (let { i, at } of keys2) near[i] = Math.min(near[i], Math.hypot(p[0] - at[0], p[1] - at[1], p[2] - at[2]));
    let weights = [...near].map((d) => Math.exp(-((d / 0.13) ** 2) / 2)), none = Math.exp(-((reach2 / 0.13) ** 2) / 2), sum = weights.reduce((s, w) => s + w, none);
    weights.forEach((w, i) => {
      shares2[o + i] = w / sum;
    });
  }
  let { width, height } = stage.canvas, map = order("bloom", width, height, seed);
  if (from) {
    let k = width / stage.width, far = Math.max(...[0, width].flatMap((x) => [0, height].map((y) => Math.hypot(x - from[0] * k, y - from[1] * k))));
    for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i++) map[i] = clamp(Math.hypot(x - from[0] * k, y - from[1] * k) / far * 0.82 + map[i] * 0.3 - 0.06);
  }
  let layer2 = null, sprite = null, paper = null, soft2 = (v) => {
    let t = clamp(v);
    return t * t * (3 - 2 * t);
  };
  return shared.passes.add((time) => {
    if (sprite && (sprite.visible = !1), names.every((n) => amounts[n] >= 1)) return;
    let curtains = [...shared.curtains].filter((c) => c.visible), hidden = except.filter((p) => p.visible), planes = [...shared.planes].filter((p) => p.visible);
    for (let c of curtains) c.visible = !1;
    if (!paper) {
      for (let p of planes) p.visible = !1;
      core.render(time), paper = grab(core.canvas).data;
      for (let p of planes) p.visible = !0;
    }
    for (let p of hidden) p.visible = !1;
    core.render(time);
    let { data } = grab(core.canvas);
    for (let p of hidden) p.visible = !0;
    for (let c of curtains) c.visible = !0;
    let lines = names.map((n) => clamp(amounts[n]) * 1.12 - 0.06), keep = new Float32Array(count);
    for (let i = 0, o = 0; o < data.length; i++, o += 4) {
      let s = (toBin[data[o]] * BINS * BINS + toBin[data[o + 1]] * BINS + toBin[data[o + 2]]) * count, gone = 0;
      for (let c = 0; c < count; c++) {
        let w = shares2[s + c];
        w < 4e-3 || (keep[c] = soft2((lines[c] - map[i]) / 0.1 + 0.5), gone += w * (1 - keep[c]));
      }
      if (!(gone <= 0)) {
        gone *= 1 - stain;
        for (let j = 0; j < 3; j++) data[o + j] = data[o + j] + (paper[o + j] - data[o + j]) * gone;
      }
    }
    layer2 || (layer2 = core.layer({ w: stage.width, h: stage.height, seed: "pigments" }), sprite = cover.sprite(layer2)), layer2.clear(), layer2.paste({ width, height, data }), sprite.visible = !0;
  }), {
    amounts,
    set(next) {
      for (let [name, v] of Object.entries(next))
        name in amounts || fail("bad-argument", 'pigments: no colour "' + name + '". Colours: ' + names.join(", ")), Number.isFinite(v) || fail("bad-argument", "pigments: " + name + " must be a number from 0 to 1, got " + v), amounts[name] = clamp(v);
    }
  };
}

// engine/src/motion/strip.ts
function strip(stage, { length, height, overlap: overlap2 = length * 0.15, seed = "strip" }, paint) {
  overlap2 > 0 && overlap2 < length || fail("bad-argument", "strip: overlap must be above 0 and below the length");
  let long = stage.layer({ w: length + overlap2, h: height, seed }), k = stage.scale;
  paint(long);
  let from = readPixels(long), width = Math.round(length * k), lap = Math.min(from.width - width, Math.round(overlap2 * k)), data = new Uint8ClampedArray(width * from.height * 4), next = makeRng(seed + "/edge");
  long.dispose();
  let edge = 0.5, aim = 0.5;
  for (let y = 0; y < from.height; y++) {
    y % Math.max(2, Math.round(9 * k)) === 0 && (aim = 0.2 + next() * 0.6), edge += (aim - edge) * 0.35;
    let hair = (next() - 0.5) * 0.05, row = y * from.width * 4;
    data.set(from.data.subarray(row, row + width * 4), y * width * 4);
    for (let x = 0; x < lap; x++) {
      let t = clamp((x / lap - edge - hair) / 0.05 + 0.5), i = row + x * 4, j = i + width * 4, o = (y * width + x) * 4, a = from.data[i + 3] * t, b = from.data[j + 3] * (1 - t), sum = a + b;
      for (let c = 0; c < 3; c++) data[o + c] = sum ? (from.data[i + c] * a + from.data[j + c] * b) / sum : 0;
      data[o + 3] = sum;
    }
  }
  let out2 = stage.layer({ w: length, h: height, seed: seed + "/joined" });
  return out2.paste({ width, height: from.height, data }), out2;
}

// engine/src/film/lay.ts
var canvasFor = (w, h) => new OffscreenCanvas(Math.max(1, Math.ceil(w)), Math.max(1, Math.ceil(h))).getContext("2d", { willReadFrequently: !0 });
function pixelsFrom(p) {
  if (p.pixels) return p.pixels;
  let c = canvasFor(p.source.width, p.source.height);
  return c.drawImage(p.source, 0, 0), p.pixels = c.getImageData(0, 0, p.source.width, p.source.height);
}
var size = (m) => Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]));
function bent(from, density, w, h, move, tiles2 = [move]) {
  let x0 = 1 / 0, y0 = 1 / 0, x1 = -1 / 0, y1 = -1 / 0;
  for (let f of tiles2) for (let j = 0; j <= 16; j++) for (let i = 0; i <= 24; i++) {
    let [x, y] = f([w * i / 24, h * j / 16]);
    x < x0 && (x0 = x), x > x1 && (x1 = x), y < y0 && (y0 = y), y > y1 && (y1 = y);
  }
  if (!(x1 > x0 && y1 > y0)) return null;
  x0 = Math.floor(x0) - 4, y0 = Math.floor(y0) - 4, x1 = Math.ceil(x1) + 4, y1 = Math.ceil(y1) + 4;
  let c = canvasFor((x1 - x0) * density, (y1 - y0) * density), out2 = c.createImageData(c.canvas.width, c.canvas.height);
  for (let f of tiles2) warp(from, out2, ([x, y]) => {
    let q = f([x / density, y / density]);
    return [(q[0] - x0) * density, (q[1] - y0) * density];
  }, { cell: Math.max(5, Math.min(w, h) * density / 24) });
  return c.putImageData(out2, 0, 0), { source: c.canvas, x: x0, y: y0, w: c.canvas.width / density, h: c.canvas.height / density };
}
function onLine(line, stretch, anchor) {
  let p = resample(line, 3).pts, at = [0];
  for (let i = 1; i < p.length; i++) at.push(at[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  let length = at.at(-1), k = stretch(length), way = (i) => {
    let a = p[Math.max(0, i - 3)], b = p[Math.min(p.length - 1, i + 3)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  };
  return { length, move([x, y]) {
    let s = (x - anchor[0]) * k, u = Math.min(length, Math.max(0, s)), lo = 0, hi = p.length - 1;
    for (; hi - lo > 1; ) {
      let m = lo + hi >> 1;
      at[m] <= u ? lo = m : hi = m;
    }
    let q = (u - at[lo]) / (at[hi] - at[lo] || 1), a = way(lo), b = way(hi), tx = a[0] + (b[0] - a[0]) * q, ty = a[1] + (b[1] - a[1]) * q, l = Math.hypot(tx, ty) || 1, side = y - anchor[1];
    return [p[lo][0] + (p[hi][0] - p[lo][0]) * q + tx / l * (s - u) - ty / l * side, p[lo][1] + (p[hi][1] - p[lo][1]) * q + ty / l * (s - u) + tx / l * side];
  } };
}
function layer(desk, width, height, base) {
  let spare = [], deep = 0, sheet = (ctx, use) => {
    let { width: w, height: h } = ctx.canvas, i = deep++, c = spare[i];
    (!c || c.canvas.width !== w || c.canvas.height !== h) && (c = spare[i] = canvasFor(w, h)), c.setTransform(1, 0, 0, 1, 0, 0), c.globalAlpha = 1, c.globalCompositeOperation = "source-over", c.clearRect(0, 0, w, h), c.imageSmoothingQuality = "high";
    try {
      return use(c);
    } finally {
      deep--;
    }
  }, trace = (ctx, shapes) => {
    ctx.beginPath();
    for (let s of Array.isArray(shapes) ? shapes : [shapes])
      s.pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)), ctx.closePath();
  }, bends = /* @__PURE__ */ new WeakMap(), looseOf = (item) => {
    let l = bends.get(item);
    return l === void 0 && bends.set(item, l = shapeOf(item)), l;
  }, shapeOf = (item) => {
    let p = desk.picture(item.id), [ax, ay] = p.anchor;
    if (!item.along && !item.bend && !item.soak) return { source: p.source, x: -ax, y: -ay, w: p.w, h: p.h };
    let from = item.soak ? desk.soaked(item) : pixelsFrom(p), k = from.width / p.w;
    if (item.along) {
      if (!item.repeat) {
        let { move: move2 } = onLine(item.along, (l) => l / p.reach, p.anchor);
        return bent(from, k, p.w, p.h, move2);
      }
      let { length, move } = onLine(item.along, () => 1, [0, ay]), n = Math.ceil(length / p.w), last = length - (n - 1) * p.w;
      return bent(from, k, p.w, p.h, move, Array.from({ length: n }, (_, i) => ([x, y]) => move([Math.min(x, i === n - 1 ? last : 1 / 0) + i * p.w, y])));
    }
    if (item.bend) {
      let f = item.bend, out2 = bent(from, k, p.w, p.h, f);
      return out2 && { ...out2, x: out2.x - ax, y: out2.y - ay };
    }
    let c = canvasFor(from.width, from.height);
    return c.putImageData(new ImageData(from.data, from.width, from.height), 0, 0), { source: c.canvas, x: -ax, y: -ay, w: p.w, h: p.h };
  }, bentGroup = (item, to) => {
    let [x, y, w, h] = item.box, k = Math.min(2 * base[0], Math.max(0.25, size(compose(to, item.m)))), c = canvasFor(w * k, h * k);
    c.imageSmoothingQuality = "high", layer(desk, w, h, [k, 0, 0, k, -x * k, -y * k])(c, item.items);
    let f = item.bend, out2 = bent(c.getImageData(0, 0, c.canvas.width, c.canvas.height), k, w, h, ([a, b]) => {
      let q = f([a + x, b + y]);
      return [q[0] - x, q[1] - y];
    });
    return out2 && { ...out2, x: out2.x + x, y: out2.y + y };
  }, lay = (ctx, l, m) => {
    l && (ctx.setTransform(...m), ctx.drawImage(l.source, l.x, l.y, l.w, l.h));
  }, cast2 = (ctx, items, lean, fall) => {
    for (let item of items) {
      if (item.kind !== "put" && item.kind !== "group") continue;
      if (item.kind === "group" && !item.bend) {
        cast2(ctx, item.items, lean, fall);
        continue;
      }
      if (!item.cast) continue;
      let { cam, ground: g } = item.cast, inv = [1 / cam[0], 0, 0, 1 / cam[3], -cam[4] / cam[0], -cam[5] / cam[3]], m = compose(base, compose(compose(cam, [1, 0, -lean, -fall, lean * g, g * (1 + fall)]), compose(inv, item.m)));
      ctx.globalAlpha = item.opacity, lay(ctx, item.kind === "put" ? looseOf(item) : bentGroup(item, base), m), ctx.globalAlpha = 1;
    }
  };
  return function draw2(ctx, items) {
    ctx.imageSmoothingQuality = "high";
    for (let item of items) {
      if (item.kind === "shadows") {
        let { o } = item;
        sheet(ctx, (c) => {
          if (cast2(c, items, o.lean, o.fall), c.globalCompositeOperation = "source-in", c.setTransform(1, 0, 0, 1, 0, 0), c.fillStyle = o.color, item.paint) {
            let p = desk.picture(item.paint), tile2 = c.createPattern(p.source, "repeat"), k = p.w / p.source.width;
            tile2.setTransform(new DOMMatrix([...compose(compose(base, item.m), [k, 0, 0, k, 0, 0])])), c.fillStyle = tile2;
          }
          c.fillRect(0, 0, c.canvas.width, c.canvas.height), ctx.save(), ctx.setTransform(1, 0, 0, 1, 0, 0), ctx.globalAlpha = o.opacity, ctx.globalCompositeOperation = "multiply", o.soft > 0 && (ctx.filter = "blur(" + o.soft * base[0] + "px)"), ctx.drawImage(c.canvas, 0, 0), ctx.restore();
        });
        continue;
      }
      if (item.kind === "dark") {
        let { o } = item;
        sheet(ctx, (c) => {
          c.fillStyle = o.color, c.globalAlpha = Math.min(1, Math.max(0, o.opacity)), c.fillRect(0, 0, c.canvas.width, c.canvas.height), c.globalAlpha = 1, c.globalCompositeOperation = "destination-out", c.setTransform(...compose(base, item.m));
          for (let [x, y, r, strength = 1] of o.lights) {
            if (!(r > 0)) continue;
            let g = c.createRadialGradient(x, y, 0, x, y, r);
            g.addColorStop(0, "rgba(0,0,0," + strength + ")"), g.addColorStop(0.45, "rgba(0,0,0," + strength * 0.55 + ")"), g.addColorStop(1, "rgba(0,0,0,0)"), c.fillStyle = g, c.fillRect(x - r, y - r, r * 2, r * 2);
          }
          ctx.setTransform(1, 0, 0, 1, 0, 0), ctx.drawImage(c.canvas, 0, 0);
        });
        continue;
      }
      ctx.save();
      for (let { m, shapes } of item.clips)
        ctx.setTransform(...compose(base, m)), trace(ctx, shapes), ctx.clip();
      let finish = () => {
        ctx.globalAlpha = item.opacity, item.blend && (ctx.globalCompositeOperation = item.blend);
      };
      if (item.kind === "put") {
        let l = looseOf(item);
        finish(), lay(ctx, l, compose(base, item.m));
      } else if (item.bend) {
        let l = bentGroup(item, base);
        finish(), lay(ctx, l, compose(base, item.m));
      } else sheet(ctx, (c) => {
        draw2(c, item.items), finish(), ctx.setTransform(1, 0, 0, 1, 0, 0), ctx.drawImage(c.canvas, 0, 0);
      });
      ctx.restore();
    }
  };
}

// engine/src/film/show.ts
var idOf = (name, params) => name + JSON.stringify(params ?? {}), KNOWN2 = { put: ["x", "y", "rotation", "scale", "opacity", "light", "blend", "clip", "casts", "along", "repeat", "bend", "soak"], group: ["x", "y", "rotation", "scale", "opacity", "light", "blend", "clip", "casts", "parallax", "bend", "box"], shadows: ["lean", "fall", "color", "opacity", "soft", "paint"], dark: ["color", "opacity", "lights"] };
function check(kind, o, what) {
  for (let [k, v] of Object.entries(o))
    KNOWN2[kind].includes(k) || bad(what + ': unknown option "' + k + '". Options: ' + KNOWN2[kind].join(", ") + (kind === "put" ? ". What the drawing itself needs goes third: put(name, at, params)" : "")), typeof v == "number" && !Number.isFinite(v) && bad(what + ": " + k + " is not a finite number");
}
function placed({ x = 0, y = 0, rotation = 0, scale = 1 }) {
  let [sx, sy] = typeof scale == "number" ? [scale, scale] : scale, c = Math.cos(rotation), s = Math.sin(rotation);
  return [c * sx, s * sx, -s * sy, c * sy, x, y];
}
function tell(story, time, width, height, see, note) {
  let list = [], into2 = list, stack = see(1), cam = stack, clips = [], shade = null, deep = 0, groundOf = (at) => {
    let y = typeof at.casts == "number" ? at.casts : at.y ?? 0, x = at.x ?? 0, m = stack;
    return (m[1] * x + m[3] * y + m[5] - cam[5]) / cam[3];
  }, common = (at) => {
    let cast2 = at.casts !== void 0 && at.casts !== !1 ? { cam, ground: groundOf(at) } : shade;
    return { m: compose(stack, placed(at)), opacity: Math.min(1, Math.max(0, at.opacity ?? 1)), blend: at.blend ?? (at.light ? "screen" : null), clips: at.clip ? [...clips, { m: stack, shapes: at.clip }] : clips, ...cast2 ? { cast: cast2 } : {} };
  };
  return story({
    ...time,
    put: (name, at = {}, params = {}) => {
      if (check("put", at, 'put "' + name + '"'), (at.opacity ?? 1) <= 3e-3) return;
      let id = idOf(name, params);
      note(id, name, params);
      let soak2;
      if (at.soak) {
        let { at: share, name: other = name, params: next = other === name ? params : {}, ...options } = at.soak, to = idOf(other, next);
        note(to, other, next), soak2 = { to, at: share, options };
      }
      let line = at.along && ("pts" in at.along ? at.along : curve(at.along));
      into2.push({ kind: "put", id, ...common(at), repeat: at.repeat ?? !1, ...line ? { along: line } : {}, ...at.bend ? { bend: at.bend } : {}, ...soak2 ? { soak: soak2 } : {} });
    },
    group: (at, fill2) => {
      if (check("group", at, "group"), (at.opacity ?? 1) <= 3e-3) return;
      at.parallax !== void 0 && deep && bad("group: parallax works for a group that is in no other");
      let old = { into: into2, stack, cam, clips, shade }, whole2 = at.bend || (at.opacity ?? 1) < 1 || at.light || at.blend;
      at.parallax !== void 0 && (stack = cam = see(at.parallax));
      let own = common(at);
      deep++;
      try {
        if (whole2) {
          let items = [];
          into2.push({ kind: "group", items, box: at.box ?? [0, 0, width, height], ...at.bend ? { bend: at.bend } : {}, ...own }), into2 = items, clips = [], at.bend ? (stack = [1, 0, 0, 1, 0, 0], cam = stack, shade = null) : (stack = own.m, shade = own.cast ?? null);
        } else
          stack = own.m, clips = own.clips, shade = own.cast ?? null;
        fill2();
      } finally {
        deep--, { into: into2, stack, cam, clips, shade } = old;
      }
    },
    where(p) {
      let m = compose([1 / cam[0], 0, 0, 1 / cam[3], -cam[4] / cam[0], -cam[5] / cam[3]], stack);
      return [m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5]];
    },
    shadows(o = {}) {
      check("shadows", o, "shadows");
      let { paint, ...rest } = o;
      paint && note(idOf(paint), paint, {}), into2.push({ kind: "shadows", m: cam, o: { lean: 0.9, fall: 0.36, color: "#4b3f63", opacity: 0.55, soft: 1.2, ...rest }, ...paint ? { paint: idOf(paint) } : {} });
    },
    dark(o = {}) {
      check("dark", o, "dark"), into2.push({ kind: "dark", m: stack, o: { color: "#0b0812", opacity: 0.7, lights: [], ...o } });
    }
  }), list;
}

// engine/src/film/sketch.ts
var listOf2 = (s) => Array.isArray(s) ? s : [s], middles = /* @__PURE__ */ new Map();
function middle2(color) {
  let list = colorList(color), id = list.join(), made = middles.get(id);
  return made || (made = list.reduce((a, b, i) => mix(a, b, 1 / (i + 1))), middles.set(id, made)), made;
}
var Print = class {
  a = 2166136261;
  b = 2538058380;
  number(v) {
    let n = Number.isFinite(v) ? Math.round(v * 1e3) : 7;
    this.a = Math.imul(this.a ^ (n | 0), 16777619), this.b = Math.imul(this.b << 13 | this.b >>> 19, 5) + (n ^ Math.floor(n / 4294967296)) + 1390208809 | 0;
  }
  add(v, probe = []) {
    if (typeof v == "number") this.number(v);
    else if (typeof v == "string") {
      this.number(v.length);
      for (let i = 0; i < v.length; i++) this.number(v.charCodeAt(i));
    } else if (typeof v == "function") for (let [x, y] of probe) this.add(v(x, y));
    else if (Array.isArray(v)) {
      this.number(v.length);
      for (let q of v) this.add(q, probe);
    } else if (v && typeof v == "object") for (let k of Object.keys(v))
      this.add(k), this.add(v[k], probe);
    else this.number(v === !0 ? 1 : v === !1 ? 2 : 3);
  }
  toString() {
    return ((this.a >>> 0).toString(36) + (this.b >>> 0).toString(36)).padStart(13, "0");
  }
}, Sketch = class {
  seed;
  width;
  height;
  print = new Print();
  du;
  ctx;
  /** Without a ctx only the print is taken. */
  constructor(seed, w, h, du, ctx) {
    this.seed = seed, this.width = w, this.height = h, this.du = du, this.ctx = ctx;
  }
  view(options) {
    return new View(this, options, this.du);
  }
  clear() {
    return this.print.add("clear"), this.ctx && (this.ctx.save(), this.ctx.setTransform(1, 0, 0, 1, 0, 0), this.ctx.clearRect(0, 0, 1e5, 1e5), this.ctx.restore()), this;
  }
  trace(shapes) {
    let c = this.ctx;
    c.beginPath();
    for (let s of listOf2(shapes))
      s.pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)), s.closed && c.closePath();
  }
  mark(kind, shapes, given, draw2) {
    let page = globalThis;
    page.__daubwrightMarks = (page.__daubwrightMarks ?? 0) + 1, checkOptions(kind, given);
    let list = kind === "dabs" ? [{ pts: shapes, closed: !1 }] : checkShapes(kind, shapes), b = list[0].pts.length ? bounds2(list) : { x: 0, y: 0, w: 1, h: 1 }, o = { ...given };
    this.print.add(kind);
    for (let s of list) {
      this.print.number(s.closed ? 1 : 0);
      for (let [x, y] of s.pts)
        this.print.number(x), this.print.number(y);
    }
    this.print.add(given, typeof given.flow == "function" || typeof given.color == "function" || typeof given.angle == "function" ? Array.from({ length: 25 }, (_, i) => [b.x + b.w * (0.5 + i % 5) / 5, b.y + b.h * (0.5 + Math.floor(i / 5)) / 5]) : []);
    let c = this.ctx;
    if (!c || !list[0].pts.length) return this;
    for (let k in SIZES[kind]) o[k] ??= SIZES[kind][k] * this.du;
    kind === "oil" && (o.width ??= OIL.width.map((v) => v * this.du)), SPANS[kind] && (o.size ??= SPANS[kind].map((v) => v * this.du)), c.save();
    for (let w of o.within ? "all" in o.within ? o.within.all : [o.within] : [])
      this.trace(w), c.clip();
    for (let s of o.without ? listOf2(o.without) : [])
      this.trace(s), c.rect(-1e5, -1e5, 2e5, 2e5), c.clip("evenodd");
    return c.globalAlpha = clamp(o.opacity ?? 1), typeof o.color != "function" && (c.fillStyle = c.strokeStyle = middle2(o.color)), c.lineJoin = c.lineCap = "round", draw2(c, o), c.restore(), this;
  }
  fill(shapes) {
    this.trace(shapes), this.ctx.fill();
  }
  line(shapes, width) {
    this.trace(shapes), this.ctx.lineWidth = width, this.ctx.stroke();
  }
  wash(shapes, o) {
    return this.mark("wash", shapes, o, (c, q) => {
      q.mode === "glaze" && (c.globalCompositeOperation = "multiply"), q.mode === "light" && (c.globalCompositeOperation = "screen"), q.soft > 4 * this.du && (c.filter = "blur(" + (q.soft * 0.5 * c.getTransform().a).toFixed(1) + "px)"), c.globalAlpha *= 1 - 0.4 * clamp(q.dry ?? 0), this.fill(shapes);
    });
  }
  scumble(shapes, o) {
    return this.mark("scumble", shapes, o, (c) => {
      c.globalAlpha *= 0.12, this.fill(shapes);
    });
  }
  hatch(shapes, o) {
    return this.mark("hatch", shapes, o, (c, q) => {
      c.globalAlpha *= 0.4 * clamp(q.pressure ?? 0.7), this.fill(shapes);
    });
  }
  stroke(shapes, o) {
    return this.mark("stroke", shapes, o, (c, q) => {
      c.globalAlpha *= clamp(0.35 + (q.pressure ?? 0.85) * 0.75);
      let cut = (s) => {
        let n = s.pts.length;
        return { closed: s.closed && !(q.from > 0) && !(q.to < 1), pts: s.pts.slice(Math.floor(n * (q.from ?? 0)), Math.max(2, Math.ceil(n * (q.to ?? 1)))) };
      };
      this.line(listOf2(shapes).map(cut), q.width * 0.8);
    });
  }
  contour(shapes, o) {
    return this.mark("contour", shapes, o, (_, q) => this.line(shapes, q.width * 0.8));
  }
  dabs(points, o) {
    return this.mark("dabs", points, o, (c, q) => {
      let r = (typeof q.size == "number" ? q.size : (q.size[0] + q.size[1]) / 2) / 2, all = colorList(q.color);
      points.forEach(([x, y], i) => {
        c.fillStyle = all[i % all.length], c.beginPath(), c.arc(x, y, r, 0, 7), c.fill();
      });
    });
  }
  oil(shapes, o) {
    return this.mark("oil", shapes, o, (c, q) => {
      let list = listOf2(shapes), closed = list.filter((s) => s.closed), open = list.filter((s) => !s.closed), width = typeof q.width == "number" ? q.width : (q.width[0] + q.width[1]) / 2;
      if ((q.cover ?? 1) < 0.8 && (c.globalAlpha *= clamp(q.cover)), typeof q.color != "function") {
        closed.length && this.fill(closed), open.length && this.line(open, width);
        return;
      }
      for (let s of open) for (let i = 1; i < s.pts.length; i++)
        c.strokeStyle = middle2(q.color(s.pts[i][0], s.pts[i][1])), this.line({ closed: !1, pts: [s.pts[i - 1], s.pts[i]] }, width);
      if (!closed.length) return;
      this.trace(closed), c.clip();
      let b = bounds2(closed), step = Math.max(6 * this.du, Math.sqrt(b.w * b.h) / 28);
      for (let y = b.y; y < b.y + b.h; y += step) for (let x = b.x; x < b.x + b.w; x += step)
        c.fillStyle = middle2(q.color(x + step / 2, y + step / 2)), c.fillRect(x, y, step + 1, step + 1);
    });
  }
};

// engine/src/film/soak.ts
var FAR = 1e6;
function pixelsOf(layer2) {
  let c = layer2.toCanvas();
  return c.getContext("2d").getImageData(0, 0, c.width, c.height);
}
function paths(sheets, scale, from) {
  let { width: w, height: h } = sheets[0], far = new Float32Array(w * h).fill(FAR), solid = (i) => sheets.some((s) => s.data[i * 4 + 3] > 8), most = 0, each = (at) => {
    let least = 1 / 0;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) if (solid(i)) {
      let v = at(x / scale, y / scale);
      far[i] = v, v < least && (least = v), v > most && (most = v);
    }
    if (least < 1 / 0) {
      for (let i = 0; i < far.length; i++) far[i] !== FAR && (far[i] -= least);
      most -= least;
    }
  };
  if (from === void 0 || typeof from == "number") {
    let a = from ?? 0, c = Math.cos(a), s = Math.sin(a);
    return most = -1 / 0, each((x, y) => x * c + y * s), { far, most, way: () => a };
  }
  if ("pts" in from) {
    let line = resample(from, 6).pts;
    line.length < 2 && bad("soak: the line to run along needs two points");
    let run2 = [0];
    for (let i = 1; i < line.length; i++) run2.push(run2[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
    let near = (x, y) => {
      let best2 = 1 / 0, at = 0;
      for (let i = 0; i < line.length; i++) {
        let d2 = (line[i][0] - x) ** 2 + (line[i][1] - y) ** 2;
        d2 < best2 && (best2 = d2, at = i);
      }
      return at;
    }, steps = Math.max(1, Math.round(4 * scale)), gw2 = Math.ceil(w / steps) + 1, grid = new Float32Array(gw2 * (Math.ceil(h / steps) + 1));
    for (let j = 0; j * gw2 < grid.length; j++) for (let i = 0; i < gw2; i++) grid[j * gw2 + i] = run2[near(i * steps / scale, j * steps / scale)];
    return most = -1 / 0, each((x, y) => {
      let u = x * scale / steps, v = y * scale / steps, i = Math.floor(u), j = Math.floor(v), p = u - i, q = v - j, k = j * gw2 + i;
      return (grid[k] * (1 - p) + grid[k + 1] * p) * (1 - q) + (grid[k + gw2] * (1 - p) + grid[k + gw2 + 1] * p) * q;
    }), { far, most, way: (x, y) => {
      let i = near(x, y), a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)];
      return Math.atan2(b[1] - a[1], b[0] - a[0]);
    } };
  }
  let C = Math.max(2, Math.round(3.3 * scale)), gw = Math.ceil(w / C), gh = Math.ceil(h / C), inside3 = new Uint8Array(gw * gh), d = new Float32Array(gw * gh).fill(1e9);
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
    let i = Math.min(h - 1, y * C + (C >> 1)) * w + Math.min(w - 1, x * C + (C >> 1));
    inside3[y * gw + x] = sheets.some((s) => s.data[i * 4 + 3] > 90) ? 1 : 0;
  }
  let [sx, sy] = [from[0] * scale / C, from[1] * scale / C], start = -1, best = 1 / 0;
  for (let i = 0; i < inside3.length; i++) if (inside3[i]) {
    let k = (i % gw - sx) ** 2 + (Math.floor(i / gw) - sy) ** 2;
    k < best && (best = k, start = i);
  }
  if (start < 0) return { far, most: 0, way: () => 0 };
  let STEPS = [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]].flatMap(([a, b]) => [[a, b], [-a, b], [a, -b], [-a, -b]]).map(([a, b]) => [a, b, Math.hypot(a, b)]), buckets = [], spread = (seed, at) => {
    d[seed] = at, (buckets[Math.floor(at)] ??= []).push(seed);
    for (let b = Math.floor(at); b < buckets.length; b++) for (let i of buckets[b] ?? []) {
      if (Math.floor(d[i]) !== b) continue;
      let x = i % gw, y = Math.floor(i / gw);
      for (let [dx, dy, l] of STEPS) {
        let X = x + dx, Y = y + dy, j = Y * gw + X;
        if (X < 0 || Y < 0 || X >= gw || Y >= gh || !inside3[j]) continue;
        let n = d[i] + l;
        n < d[j] - 1e-4 && (d[j] = n, (buckets[Math.floor(n)] ??= []).push(j));
      }
    }
  };
  spread(start, 0);
  for (let guard = 0; guard < 40; guard++) {
    let lost = inside3.findIndex((v, i) => v === 1 && d[i] > 1e8);
    if (lost < 0) break;
    let x = lost % gw, y = Math.floor(lost / gw), gap = 1 / 0, at = 0;
    for (let i = 0; i < d.length; i += 3) if (d[i] < 1e8) {
      let k = Math.hypot(i % gw - x, Math.floor(i / gw) - y);
      k < gap && (gap = k, at = d[i]);
    }
    buckets.length = 0, spread(lost, at + gap);
  }
  let smooth3 = (times, grow) => {
    for (let t = 0; t < times; t++) {
      let o = d.slice();
      for (let y = 1; y < gh - 1; y++) for (let x = 1; x < gw - 1; x++) {
        let i = y * gw + x;
        if (d[i] > 1e8 !== grow) continue;
        let s = grow ? 0 : d[i] * 2, n = grow ? 0 : 2;
        for (let j of [i - 1, i + 1, i - gw, i + gw]) d[j] < 1e8 && (grow || Math.abs(d[j] - d[i]) < 14) && (s += d[j], n++);
        n && (o[i] = s / n);
      }
      d = o;
    }
  };
  smooth3(6, !0), smooth3(14, !1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let o = y * w + x;
    if (!solid(o)) continue;
    let u = clamp((x - C / 2) / C, 0, gw - 1.01), v = clamp((y - C / 2) / C, 0, gh - 1.01), i = Math.floor(u), j = Math.floor(v), p = u - i, q = v - j, m = j * gw + i, A = d[m], B = d[m + 1], D = d[m + gw], E = d[m + gw + 1], base = Math.min(A, B, D, E);
    if (base > 1e8) continue;
    let f = (t) => t > base + 12 ? base : t, z = ((f(A) * (1 - p) + f(B) * p) * (1 - q) + (f(D) * (1 - p) + f(E) * p) * q) * C / scale;
    far[o] = z, z > most && (most = z);
  }
  return { far, most, way: (x, y) => {
    let i = clamp(Math.round(x * scale / C), 3, gw - 4), j = clamp(Math.round(y * scale / C), 3, gh - 4), m = d[j * gw + i];
    if (!(m < 1e8)) return 0;
    let g = (a, b) => (Math.abs(a - m) < 20 ? a : m) - (Math.abs(b - m) < 20 ? b : m);
    return Math.atan2(g(d[(j + 3) * gw + i], d[(j - 3) * gw + i]), g(d[j * gw + i + 3], d[j * gw + i - 3]));
  } };
}
var brushOf = (o, w, h) => o.brush ?? [Math.min(w, h) * 0.0125, Math.min(w, h) * 0.03];
function wetSheets(stage, to, w, h, way, o) {
  let [lo, hi] = brushOf(o, w, h), k = stage.scale, id = String(o.seed ?? "soak"), all = rect(-hi, -hi, w + 2 * hi, h + 2 * hi), hex = (i) => "#" + [0, 1, 2].map((q) => to.data[i + q].toString(16).padStart(2, "0")).join(""), back2 = (by) => (x, y) => {
    let a = way(x, y);
    for (let l of [by, by / 2, 0, -by]) {
      let X = Math.round((x - Math.cos(a) * l) * k), Y = Math.round((y - Math.sin(a) * l) * k);
      if (X < 0 || Y < 0 || X >= to.width || Y >= to.height) continue;
      let i = (Y * to.width + X) * 4;
      if (to.data[i + 3] > 200) return hex(i);
    }
    return null;
  }, sum = [0, 0, 0], n = 0;
  for (let i = 0; i < to.data.length; i += 388) if (to.data[i + 3] > 200) {
    for (let q = 0; q < 3; q++) sum[q] += to.data[i + q];
    n++;
  }
  let mean = "#" + sum.map((v) => Math.round(n ? v / n : 128).toString(16).padStart(2, "0")).join(""), near = back2(hi), deep = back2(hi * 1.7), paint = (name, make) => {
    let l = stage.layer({ w, h, seed: id + name });
    make(l);
    let p = pixelsOf(l);
    return l.dispose(), p;
  };
  return {
    late: paint("late", (s) => s.oil(all, { color: ["#101010", "#707070", "#f0f0f0", "#404040", "#c0c0c0"], flow: way, width: [hi * 0.67, hi * 1.67], length: [hi * 3.6, hi * 9.2], ridge: 0, vary: 1, jitter: 0.1, dry: 0, edge: 0, seed: "late" })),
    wet: paint("wet", (s) => {
      s.oil(all, { color: (x, y) => near(x, y) ?? mean, flow: way, width: [lo, hi], length: [hi * 3, hi * 7.2], ridge: 0.45, dry: 0, vary: 0.15, jitter: 0.06, edge: 0, seed: "wet" }), s.oil(all, { color: (x, y) => mix(near(x, y) ?? mean, "#fffdf2", 0.82), flow: way, width: [lo * 0.35, hi * 0.4], length: [hi * 1.7, hi * 4.7], cover: 0.07, under: !1, jitter: 0.05, dry: 0.15, ridge: 0.3, opacity: 0.9, seed: "shine" });
    }),
    lip: paint("lip", (s) => s.oil(all, { color: (x, y) => tint(deep(x, y) ?? mean, { l: -0.12, c: 1.15 }), flow: way, width: [lo, hi], length: [hi * 2.5, hi * 5.6], ridge: 0.5, dry: 0, vary: 0.15, jitter: 0.06, edge: 0, seed: "lip" })),
    stain: paint("stain", (s) => s.oil(all, { color: (x, y) => near(x, y) ?? mean, flow: way, width: [lo, hi * 1.25], length: [hi * 3.3, hi * 8.3], cover: 0.5, under: !1, ridge: 0.25, dry: 0.35, edge: 0, opacity: 0.8, seed: "stain" }))
  };
}
function delay(late, radius) {
  let { width: w, height: h, data } = late, a = new Float32Array(w * h), b = new Float32Array(w * h);
  for (let i = 0; i < a.length; i++) a[i] = (data[i * 4] + data[i * 4 + 1] + data[i * 4 + 2]) / 765;
  let r = Math.max(1, Math.round(radius)), pass = (n, m, by, next) => {
    for (let l = 0; l < m; l++) {
      let o = l * next, sum = 0;
      for (let j = -r; j <= r; j++) sum += a[o + clamp(j, 0, n - 1) * by];
      for (let i = 0; i < n; i++)
        b[o + i * by] = sum / (2 * r + 1), sum += a[o + Math.min(n - 1, i + r + 1) * by] - a[o + Math.max(0, i - r) * by];
    }
    [a, b] = [b, a];
  };
  for (let t = 0; t < 2; t++)
    pass(w, h, 1, w), pass(h, w, w, 1);
  return a;
}
function soaker(to, sheets, reach2, w, h, scale, o) {
  let [, hi] = brushOf(o, w, h), u = hi / 36, ragged = (o.ragged ?? 1) * 175 * u, dry = Math.max(1, o.wet ?? 400 * u), late = delay(sheets.late, 4 * u * scale), { far, most } = reach2, ahead = 170 * u, { wet, lip, stain } = sheets;
  for (let i = 0; i < late.length; i++) late[i] = (late[i] - 0.42) * ragged;
  let out2 = null;
  return { at(from, share) {
    if (share <= 0) return from;
    if (share >= 1) return to;
    out2 ??= { width: to.width, height: to.height, data: new Uint8ClampedArray(to.data.length) };
    let O = out2.data, F = from.data, T2 = to.data, W = wet.data, L = lip.data, S = stain.data, front = -ragged * 0.58 - ahead + (most + ahead + dry + ragged * 1.2) * share;
    for (let i = 0, p = 0; i < far.length; i++, p += 4) {
      if (far[i] >= FAR) {
        O[p + 3] = 0;
        continue;
      }
      let d = front - far[i] + late[i], src = d <= -ahead ? F : d >= dry ? T2 : null;
      if (src) {
        O[p] = src[p], O[p + 1] = src[p + 1], O[p + 2] = src[p + 2], O[p + 3] = src[p + 3];
        continue;
      }
      let fa = F[p + 3], ta = T2[p + 3], cover = smoothstep(-5 * u, 6 * u, d), set2 = smoothstep(dry * 0.27, dry, d), rim = 1 - smoothstep(12 * u, 44 * u, d), thin2 = S[p + 3] / 255 * smoothstep(-ahead, -20 * u, d) * 0.9;
      for (let q = 0; q < 3; q++) {
        let old = fa ? F[p + q] : T2[p + q], under = old + (S[p + q] - old) * thin2, now = W[p + q];
        now += (L[p + q] - now) * rim * (L[p + 3] / 255), now += (T2[p + q] - now) * set2, O[p + q] = under + (now - under) * cover;
      }
      O[p + 3] = fa + (ta - fa) * cover;
    }
    return out2;
  } };
}
function soak(stage, { w, h, a, b, ...o }) {
  (!(w > 0 && h > 0) || typeof a != "function" || typeof b != "function") && bad("soak: give w, h and two functions, a and b, that paint the two sheets");
  let id = String(o.seed ?? "soak"), sheet = (paint) => {
    let l = stage.layer({ w, h, seed: id });
    paint(l);
    let p = pixelsOf(l);
    return l.dispose(), p;
  }, from = sheet(a), to = sheet(b), reach2 = paths([from, to], stage.scale, o.from), run2 = soaker(to, wetSheets(stage, to, w, h, reach2.way, o), reach2, w, h, stage.scale, o), layer2 = stage.layer({ w, h, seed: id + "show" }), pixels = (share) => run2.at(from, share), show = (share) => {
    layer2.clear(), layer2.paste(pixels(share));
  };
  return show(0), { layer: layer2, show, pixels };
}

// engine/src/film/film.ts
var GRAIN = "paper grain", MOST2 = 16e7, breath = () => new Promise((r) => setTimeout(r));
async function film(options) {
  let { width: W, height: H, seconds, fps = 24, poses = 12, hand, story, camera: camera2, world, cuts = [], grain = 0.7, paper = "#f4ead8", back: back2 = paper, seed = "film", repeat = !1 } = options, cast2 = options.cast;
  for (let k of Object.keys(options)) ["width", "height", "seconds", "fps", "poses", "hand", "cast", "story", "camera", "world", "cuts", "back", "grain", "paper", "seed", "repeat"].includes(k) || bad('film: unknown option "' + k + '"');
  W >= 16 && H >= 16 || bad("film: width and height are required"), (typeof story != "function" || !cast2) && bad("film: cast and story are required"), poses > 0 && poses <= fps || bad("film: poses must be above 0 and at most fps");
  for (let [name, d] of Object.entries(cast2)) (!(d?.w > 0 && d.h > 0) || typeof d.paint != "function") && bad('film: the drawing "' + name + '" needs w, h and paint(surface, h, params)');
  let page = globalThis, capture = page.__daubwrightCapture, K = capture?.scale ?? 1, rough = capture?.rough ?? (typeof location < "u" && new URLSearchParams(location.search).has("rough")), frames = frameCount(seconds, fps), du = Math.min(W, H) / 1e3, joins = [...cuts].sort((a, b) => a - b).map((c) => Math.ceil(c * fps - 1e-6)).filter((f) => f > 0 && f < frames), base = [K, 0, 0, K, 0, 0], needs = /* @__PURE__ */ new Map(), lens = (now) => {
    let { x = W / 2, y = H / 2, zoom: zoom2 = 1 } = camera2?.(now) ?? {};
    (![x, y, zoom2].every(Number.isFinite) || !(zoom2 > 0)) && bad("film: the camera at " + now.toFixed(2) + " s has no place: x, y and a zoom above 0 are needed");
    let hold = (v, size2, all) => {
      let half = size2 / 2 / zoom2;
      return all === void 0 ? v : half * 2 > all ? all / 2 : Math.min(all - half, Math.max(half, v));
    }, X = hold(x, W, world?.w), Y = hold(y, H, world?.h);
    return (p) => {
      let z = 1 + (zoom2 - 1) * p;
      return z > 0 || bad("film: parallax " + p + " turns the picture inside out at zoom " + zoom2), [z, 0, 0, z, W / 2 - (W / 2 + (X - W / 2) * p) * z, H / 2 - (H / 2 + (Y - H / 2) * p) * z];
    };
  }, itemsAt = (frame) => {
    let now = frame / fps, step = Math.floor(now * poses + 1e-6) / poses, cut = cuts.reduce((last, c) => c <= now + 1e-9 && c > last ? c : last, 0);
    return tell(story, { t: Math.max(step, cut), now, frame }, W, H, lens(now), (id, name, params) => {
      needs.has(id) || (cast2[name] || bad('film: the story puts "' + name + '" at ' + now.toFixed(2) + " s, which is not in the cast. Cast: " + Object.keys(cast2).join(", ")), needs.set(id, { id, name, params, detail: 0 }));
    });
  }, soakId = (item) => "soak " + JSON.stringify([item.id, item.soak.to, item.soak.options]), read = !1, readAll = async () => {
    if (read) return;
    read = !0;
    let most = /* @__PURE__ */ new Map(), seen = (id, m) => {
      let s = Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]));
      s > (most.get(id) ?? 0) && most.set(id, s);
    }, walk2 = (items, m) => {
      for (let i of items) if (i.kind === "group") walk2(i.items, i.bend ? compose(m, i.m) : m);
      else if (i.kind === "put") {
        let at2 = compose(m, i.m);
        if (seen(i.id, at2), i.soak) {
          seen(i.soak.to, at2);
          let id = soakId(i);
          needs.has(id) || needs.set(id, { id, name: "soak", params: {}, detail: 0, soak: { to: i.soak.to, from: i.id, o: i.soak.options } });
        }
      } else i.kind === "shadows" && i.paint && seen(i.paint, i.m);
    }, last = Date.now();
    for (let f = 0; f < frames; f++)
      walk2(itemsAt(f), [1, 0, 0, 1, 0, 0]), Date.now() - last > 200 && (page.__daubwrightMarks = (page.__daubwrightMarks ?? 0) + 1, await breath(), last = Date.now());
    let top = /* @__PURE__ */ new Map();
    for (let n of needs.values()) n.soak || top.set(n.name, Math.max(top.get(n.name) ?? 0, most.get(n.id) ?? 1));
    for (let n of needs.values()) if (!n.soak) {
      let d = cast2[n.name], wanted = d.detail ?? Math.min(2, Math.max(0.5, Math.ceil(top.get(n.name) * 2 - 0.1) / 2));
      n.detail = Math.min(wanted * K, 8192 / Math.max(d.w, d.h));
    }
    for (let n of needs.values()) n.soak && (n.detail = Math.max(needs.get(n.soak.to).detail, needs.get(n.soak.from).detail));
    needs.set(GRAIN, { id: GRAIN, name: GRAIN, params: {}, detail: K });
  }, paintGrain = (s) => {
    let all = rect(-20, -20, W + 40, H + 40);
    s.wash(all, { color: ["#8d8a86", "#7c7974", "#96918a"], patches: 0, mottle: 1, variation: 1, family: 0, seed: "sheet" }), s.hatch(all, { color: "#a39d92", width: 26 * du, spacing: 30 * du, tooth: 1, pressure: 0.3, seed: "tooth" });
  }, drawingOf = (n) => n.id === GRAIN ? { w: W, h: H, paint: paintGrain } : cast2[n.soak ? needs.get(n.soak.to).name : n.name], stub = { width: W, height: H, scale: 1, seed: String(seed) }, sketching = hand?.(stub), prints = /* @__PURE__ */ new Map(), pictures = /* @__PURE__ */ new Map(), sketches = /* @__PURE__ */ new Map(), files = /* @__PURE__ */ new Map(), kept = /* @__PURE__ */ new Set(), sketch = (n) => {
    let p = sketches.get(n.id);
    if (p) return p;
    let d = drawingOf(n), k = K, c = canvasFor(d.w * k, d.h * k), s = new Sketch(seed + "/layer" + n.name, d.w, d.h, du, c);
    return c.scale(k, k), d.paint(s, sketching, n.params), prints.set(n.id, s.print.toString()), sketches.set(n.id, p = framed(n, c.canvas)), p;
  }, framed = (n, source) => {
    let d = drawingOf(n), anchor = d.anchor ?? [0, 0];
    return { source, w: d.w, h: d.h, anchor, reach: d.reach ?? Math.max(1, d.w - 2 * anchor[0]) };
  }, fileOf = (n) => {
    let name = files.get(n.id);
    if (name) return name;
    let p = new Print();
    if (p.add([version, String(seed), paper, W, H, n.detail, drawingOf(n).w, drawingOf(n).h]), n.soak)
      p.add(fileOf(needs.get(n.soak.to))), p.add(fileOf(needs.get(n.soak.from))), p.add(JSON.stringify(n.soak.o));
    else {
      if (!prints.has(n.id)) {
        let d = drawingOf(n), s = new Sketch(seed + "/layer" + n.name, d.w, d.h, du, null);
        d.paint(s, sketching, n.params), prints.set(n.id, s.print.toString());
      }
      p.add(prints.get(n.id));
    }
    return files.set(n.id, name = n.name.replace(/[^\w-]+/g, "-") + "-" + p + ".png"), name;
  }, stages = /* @__PURE__ */ new Map(), studio = (detail) => {
    let s = stages.get(detail);
    return s || stages.set(detail, s = createStage({ width: W, height: H, scale: detail / K, seed, paper }).then((stage) => ({ stage, h: hand?.(stage) }))), s;
  }, paint = async (n) => {
    let { stage, h } = await studio(n.detail), d = drawingOf(n);
    if (n.soak) {
      let { to, way } = await reachOf(n), sheets = wetSheets(stage, to, d.w, d.h, way, { seed: "soak", ...n.soak.o }), c = canvasFor(to.width, to.height * 4);
      return ["late", "wet", "lip", "stain"].forEach((q, i) => c.putImageData(new ImageData(sheets[q].data, to.width, to.height), 0, to.height * i)), c.canvas;
    }
    let l = stage.layer({ w: d.w, h: d.h, seed: n.name });
    try {
      return d.paint(l, h, n.params), l.toCanvas();
    } catch (error) {
      throw new Error('the drawing "' + n.name + '": ' + (error instanceof Error ? error.message : error));
    } finally {
      l.dispose();
    }
  }, waiting = /* @__PURE__ */ new Map(), ensure = (id) => {
    let have = pictures.get(id);
    if (have)
      return pictures.delete(id), pictures.set(id, have), Promise.resolve(have);
    let job = waiting.get(id);
    return job || (job = (async () => {
      let n = needs.get(id), source;
      if (kept.size && kept.has(fileOf(n))) {
        let r = await fetch("./paint/" + fileOf(n));
        if (!r.ok) throw new Error("the kept painting " + fileOf(n) + " could not be read");
        source = await createImageBitmap(await r.blob());
      } else source = await paint(n);
      let p = framed(n, source);
      return pictures.set(id, p), p;
    })().finally(() => waiting.delete(id)), waiting.set(id, job), job);
  }, at = (p, detail) => {
    let w = Math.max(1, Math.round(p.w * detail)), h = Math.max(1, Math.round(p.h * detail));
    if (p.source.width === w && p.source.height === h) return pixelsFrom(p);
    let c = canvasFor(w, h);
    return c.imageSmoothingQuality = "high", c.drawImage(p.source, 0, 0, w, h), c.getImageData(0, 0, w, h);
  }, reaches = /* @__PURE__ */ new Map(), reachOf = (n) => {
    let r = reaches.get(n.id);
    return r || reaches.set(n.id, r = Promise.all([ensure(n.soak.from), ensure(n.soak.to)]).then(([a, b]) => {
      let from = at(a, n.detail), to = at(b, n.detail);
      return (a.w !== b.w || a.h !== b.h) && bad("film: a drawing can only soak into another of the same size"), { from, to, ...paths([from, to], n.detail, n.soak.o.from) };
    })), r;
  }, soaks = /* @__PURE__ */ new Map(), readySoak = async (id) => {
    if (soaks.has(id)) return;
    let n = needs.get(id), { from, to, ...reach2 } = await reachOf(n), p = await ensure(id), all = pixelsFrom(p), size2 = to.width * to.height * 4, cut = (i) => ({ width: to.width, height: to.height, data: all.data.subarray(size2 * i, size2 * (i + 1)) }), d = drawingOf(n);
    soaks.set(id, { from, run: soaker(to, { late: cut(0), wet: cut(1), lip: cut(2), stain: cut(3) }, reach2, d.w, d.h, n.detail, n.soak.o) }), pictures.delete(id);
  }, canvas = document.createElement("canvas");
  canvas.width = Math.round(W * K), canvas.height = Math.round(H * K);
  let ctx = canvas.getContext("2d", { alpha: !1, willReadFrequently: !!capture }), idsIn = (items) => items.flatMap((i) => i.kind === "group" ? idsIn(i.items) : i.kind === "put" ? [i.id, ...i.soak ? [i.soak.to, soakId(i)] : []] : i.kind === "shadows" && i.paint ? [i.paint] : []), desk = (pick, flat) => ({ picture: pick, soaked(item) {
    let { to, at: share } = item.soak, s = flat ? null : soaks.get(soakId(item));
    if (s) return s.run.at(s.from, share);
    let p = pick(share < 0.5 ? item.id : to);
    return at(p, p.source.width / p.w);
  } }), real = layer(desk((id) => pictures.get(id), !1), W, H, base), quick = layer(desk((id) => sketch(needs.get(id)), !0), W, H, base), lay = (items, draw2, sheet) => {
    ctx.setTransform(1, 0, 0, 1, 0, 0), ctx.globalAlpha = 1, ctx.globalCompositeOperation = "source-over", ctx.fillStyle = back2, ctx.fillRect(0, 0, canvas.width, canvas.height), draw2(ctx, items), sheet && (ctx.setTransform(1, 0, 0, 1, 0, 0), ctx.globalAlpha = Math.min(1, grain), ctx.globalCompositeOperation = "soft-light", ctx.drawImage(sheet.source, 0, 0, canvas.width, canvas.height), ctx.globalAlpha = 1, ctx.globalCompositeOperation = "source-over");
  }, render = async (frame) => {
    let items = itemsAt(Math.min(frames - 1, Math.max(0, Math.floor(frame))));
    if (rough) {
      lay(items, quick, null);
      return;
    }
    await readAll();
    let ids = new Set(idsIn(items));
    grain > 0 && ids.add(GRAIN), await Promise.all([...ids].filter((id) => !needs.get(id).soak).map(ensure));
    for (let id of ids) needs.get(id).soak && await readySoak(id);
    lay(items, real, grain > 0 ? pictures.get(GRAIN) : null);
    let held = 0;
    for (let p of pictures.values()) held += p.source.width * p.source.height * (p.pixels ? 2 : 1);
    for (let [id, p] of pictures) {
      if (held <= MOST2) break;
      ids.has(id) || (held -= p.source.width * p.source.height * (p.pixels ? 2 : 1), p.source instanceof ImageBitmap && p.source.close(), pictures.delete(id));
    }
  }, studioHook = {
    /** What has to be painted for these frames, or for all of them. */
    async needs(only2) {
      await readAll();
      let ids = only2 ? new Set(only2.flatMap((f) => idsIn(itemsAt(f)))) : new Set(needs.keys()), out2 = [];
      grain > 0 ? ids.add(GRAIN) : ids.delete(GRAIN);
      let last = Date.now(), listed = /* @__PURE__ */ new Set();
      for (let id of ids) {
        let n = needs.get(id), file = fileOf(n);
        listed.has(file) || (listed.add(file), out2.push({ file, name: n.soak ? "soak into " + needs.get(n.soak.to).name : n.name, after: !!n.soak })), Date.now() - last > 200 && (await breath(), last = Date.now());
      }
      return out2;
    },
    /** One painting as PNG, in base64. */
    async paint(file) {
      await readAll();
      let n = [...needs.values()].find((q) => fileOf(q) === file);
      n || bad("film: no drawing goes by " + file);
      let c = await paint(n), bytes = new Uint8Array(await (await c.convertToBlob({ type: "image/png" })).arrayBuffer()), s = "";
      for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768));
      return btoa(s);
    },
    /** The files that are in the folder `paint` beside the page. */
    keep(list) {
      kept = new Set(list);
    }
  };
  document.getElementById("loading")?.remove(), Object.assign(canvas.style, { display: "block", margin: "0 auto", maxWidth: "100vw", maxHeight: "100vh" }), document.body.append(canvas);
  let hook = { contract: 1, ready: !0, kind: "film", width: canvas.width, height: canvas.height, fps, frames, joins, canvas, hold: !!capture, render, film: studioHook }, shown = -1, playing = !1, origin = null, busy = !1, painted = rough, show = async (f) => {
    busy = !0;
    try {
      painted ? await render(f) : lay(itemsAt(f), quick, null), shown = f;
    } catch (error) {
      throw playing = !1, window.__daubwright = { ...hook, error: String(error) }, error;
    } finally {
      busy = !1;
    }
  };
  capture ? itemsAt(0) : await show(0), window.__daubwright = hook;
  let next = (now) => {
    if (requestAnimationFrame(next), !playing || hook.hold) {
      origin = null;
      return;
    }
    if (busy) return;
    origin ??= now - Math.max(0, shown) / fps * 1e3;
    let due = Math.floor((now - origin) / 1e3 * fps + 1e-6), f = repeat ? due % frames : Math.min(due, frames - 1);
    f !== shown && show(f);
  };
  return capture || (requestAnimationFrame(next), playing = !0, rough || (async () => {
    try {
      let r = await fetch("./paint/index.json");
      r.ok && (kept = new Set(await r.json()));
    } catch {
    }
    await readAll();
    for (let n of [...needs.values()]) !n.soak && (n.id !== GRAIN || grain > 0) && (await ensure(n.id), await breath());
    painted = !0, (!playing || shown === frames - 1) && await show(Math.max(0, shown));
  })().catch((error) => {
    window.__daubwright = { ...hook, error: String(error) };
  })), { frames, play() {
    playing = !0, origin = null;
  }, pause() {
    playing = !1;
  }, async seek(f) {
    origin = null, await render(f), shown = f;
  } };
}

// engine/src/film/keys.ts
var smooth2 = (t) => t * t * (3 - 2 * t);
function keys(t, list) {
  if ((!list.length || !Number.isFinite(t)) && bad("keys: give a time and at least one key"), t <= list[0][0]) return list[0][1];
  for (let i = 1; i < list.length; i++) {
    let [at, value, how] = list[i], [from, before] = list[i - 1];
    if (at < from && bad("keys: the key at " + at + " s comes after the one at " + from + " s"), t >= at) continue;
    if (typeof how == "string" && how !== "hold" && !(how in ease) && bad('keys: no easing "' + how + '". Easings: hold, ' + Object.keys(ease).filter((n) => n !== "steps").join(", ")), how === "hold") return before;
    let q = (how === void 0 ? smooth2 : typeof how == "string" ? ease[how] : how)((t - from) / (at - from));
    return typeof before == "number" && typeof value == "number" ? lerp(before, value, q) : before.map((v, k) => lerp(v, value[k], q));
  }
  return list.at(-1)[1];
}

// engine/src/video/read.ts
var COMMON2 = [12, 15, 24, 25, 30, 48, 50, 60], once = (el, good, ms, why) => new Promise((ok, no) => {
  let done = (error) => {
    clearTimeout(timer), el.removeEventListener(good, yes), el.removeEventListener("error", bad2), error ? no(new DaubwrightError("bad-argument", error)) : ok();
  }, yes = () => done(), bad2 = () => done(why), timer = setTimeout(() => done(why), ms);
  el.addEventListener(good, yes), el.addEventListener("error", bad2);
}), CANNOT = "This browser cannot read that video. Try an MP4 (H.264), or open it in Chrome or Edge.";
function arrived(v, t, within) {
  if (!v.requestVideoFrameCallback) return async () => {
  };
  let id = 0, up = () => {
  }, seen = !1, look2 = (_, m) => {
    m.mediaTime <= t + 1e-3 && m.mediaTime > t - within ? (seen = !0, up()) : id = v.requestVideoFrameCallback(look2);
  };
  return id = v.requestVideoFrameCallback(look2), () => new Promise((ok) => {
    if (seen) return ok();
    let stop = setTimeout(() => {
      v.cancelVideoFrameCallback(id), ok();
    }, 333);
    up = () => {
      clearTimeout(stop), ok();
    };
  });
}
async function measureRate(v) {
  if (!v.requestVideoFrameCallback) return 30;
  let times = [];
  await new Promise((done) => {
    let stop = setTimeout(done, 2500), tick = (_, m) => {
      times.push(m.mediaTime), times.length < 24 ? v.requestVideoFrameCallback(tick) : (clearTimeout(stop), done());
    };
    v.requestVideoFrameCallback(tick), v.play().catch(() => {
      clearTimeout(stop), done();
    });
  }), v.pause();
  let gaps = times.slice(1).map((t, i) => t - times[i]).filter((d) => d > 4e-3).sort((a, b) => a - b);
  if (gaps.length < 4) return 30;
  let rate = 1 / gaps[Math.floor(gaps.length * 0.25)];
  return COMMON2.reduce((a, b) => Math.abs(b - rate) < Math.abs(a - rate) ? b : a);
}
async function openVideo(file, options = {}) {
  let v = document.createElement("video"), url = URL.createObjectURL(file);
  v.muted = !0, v.playsInline = !0, v.preload = "auto";
  let free = () => {
    v.removeAttribute("src"), v.load(), URL.revokeObjectURL(url);
  };
  try {
    let loaded = once(v, "loadeddata", 2e4, CANNOT);
    if (v.src = url, await loaded, !v.videoWidth) throw new DaubwrightError("bad-argument", "That file has sound but no picture.");
    if (!Number.isFinite(v.duration)) {
      let at = once(v, "durationchange", 2e4, CANNOT);
      v.currentTime = 1e7, await at;
    }
    let fps = options.fps ?? await measureRate(v), from = Math.max(0, options.from ?? 0), to = Math.min(v.duration, options.to ?? v.duration), k = Math.min(1, (options.maxSide ?? 1 / 0) / Math.max(v.videoWidth, v.videoHeight)), width = 2 * Math.round(v.videoWidth * k / 2), height = 2 * Math.round(v.videoHeight * k / 2), queue = Promise.resolve(), closed = !1, read = async (n) => {
      if (closed) throw new DaubwrightError("disposed", "video is closed");
      let t = Math.min(from + (n + 0.5) / fps, v.duration - 1e-3);
      if (Math.abs(v.currentTime - t) > 1e-6) {
        let there = once(v, "seeked", 2e4, "The video stopped decoding at " + t.toFixed(2) + " s."), drawn = arrived(v, t, 1.5 / fps);
        v.currentTime = t, await there, await drawn();
      }
      return createImageBitmap(v, { resizeWidth: width, resizeHeight: height, resizeQuality: "medium" });
    };
    return {
      width,
      height,
      fps,
      frames: Math.max(1, Math.floor((to - from) * fps + 0.01)),
      frame(n) {
        let r = queue.then(() => read(n));
        return queue = r.catch(() => {
        }), r;
      },
      close() {
        closed = !0, free();
      }
    };
  } catch (e) {
    throw free(), e;
  }
}
export {
  DaubwrightError,
  MAX_STEPS,
  STEP,
  animal,
  animalBuilds,
  animalPoses,
  arc,
  assertCloses,
  balloon,
  beast,
  bend,
  bird,
  birdRig,
  blob,
  boilAt,
  boilPlan,
  bounds2 as bounds,
  button,
  camera,
  clamp,
  clipLength,
  contains,
  controls,
  createStage,
  currents,
  curve,
  cutter,
  cycle,
  cyclePoses,
  drag,
  drift,
  ease,
  ellipse,
  face,
  figure,
  film,
  fixedClock,
  follow,
  follower,
  footPath,
  footage,
  frameCount,
  groundPerCycle,
  head,
  inside,
  keys,
  lerp,
  lettering,
  letters,
  limb,
  listen,
  loadCharacter,
  makeRng,
  meet,
  mix,
  mixPose,
  mixPoses,
  morph,
  noDrag,
  noRub,
  onto,
  openVideo,
  outlines,
  overlap,
  paintAnimal,
  paintCloud,
  paintFace,
  paintFigure,
  paintGrass,
  paintHouse,
  paintLand,
  paintPanel,
  paintSky,
  paintTree,
  palettes,
  panels,
  personRig,
  pigments,
  place2 as place,
  poly,
  poseAt,
  puppet,
  quadruped,
  quadrupedRig,
  reach,
  rect,
  redraw,
  repeats,
  resample,
  ring,
  rub,
  saveCharacter,
  say,
  scatter,
  scenes,
  skeleton,
  skin,
  skins,
  slide,
  smoothstep,
  soak,
  solve,
  speech,
  stepPose,
  strip,
  svg,
  sweep,
  text,
  through,
  timeAt,
  timeline,
  tint,
  toLab,
  travel,
  union,
  version,
  wander,
  warp,
  wave,
  wrap,
  wrapText,
  zoom
};
