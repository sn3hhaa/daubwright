// Daubwright engine. Built from engine/src by `npm run build`; do not edit. Apache-2.0.

// engine/src/errors.ts
var DaubwrightError = class extends Error {
  code;
  constructor(code, message) {
    super(message), this.name = "DaubwrightError", this.code = code;
  }
}, bad = (message) => {
  throw new DaubwrightError("bad-argument", message);
};

// engine/src/space/math.ts
var TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => {
  let t = clamp((v - a) / (b - a || 1e-9));
  return t * t * (3 - 2 * t);
}, turnTo = (a, b) => {
  let d = ((b - a) % TAU + TAU) % TAU;
  return d > Math.PI ? d - TAU : d;
};
function rng(seed) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  let a = h >>> 0;
  return () => {
    a = a + 1831565813 >>> 0;
    let t = Math.imul(a ^ a >>> 15, a | 1);
    return t ^= t + Math.imul(t ^ t >>> 7, t | 61), ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function viewProjection(eye, yaw, pitch, roll, fov, aspect, near, far, flat = 0) {
  let { right, up, forward } = basis(yaw, pitch, roll), f = 1 / Math.tan(fov / 2), g = f / aspect, a = (far + near) / (near - far), b = 2 * far * near / (near - far), dot3 = (v) => v[0] * eye[0] + v[1] * eye[1] + v[2] * eye[2], out = new Float32Array(16);
  if (flat) {
    let h = 2 / flat, w = h / aspect, d = 2 / (far - near);
    for (let i = 0; i < 3; i++)
      out[i * 4] = right[i] * w, out[i * 4 + 1] = up[i] * h, out[i * 4 + 2] = forward[i] * d;
    return out[12] = -dot3(right) * w, out[13] = -dot3(up) * h, out[14] = -dot3(forward) * d - (far + near) / (far - near), out[15] = 1, out;
  }
  for (let i = 0; i < 3; i++)
    out[i * 4] = right[i] * g, out[i * 4 + 1] = up[i] * f, out[i * 4 + 2] = -forward[i] * a, out[i * 4 + 3] = forward[i];
  return out[12] = -dot3(right) * g, out[13] = -dot3(up) * f, out[14] = dot3(forward) * a + b, out[15] = -dot3(forward), out;
}
function basis(yaw, pitch, roll = 0) {
  let sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch), cr = Math.cos(roll), sr = Math.sin(roll), forward = [sy * cp, sp, -cy * cp], r = [cy, 0, sy], u = [-sy * sp, cp, cy * sp];
  return { forward, right: [r[0] * cr - u[0] * sr, r[1] * cr - u[1] * sr, r[2] * cr - u[2] * sr], up: [u[0] * cr + r[0] * sr, u[1] * cr + r[1] * sr, u[2] * cr + r[2] * sr] };
}
function project(m, p) {
  let w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
  return [(m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w, (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w, w];
}

// engine/src/space/camera.ts
var SpaceCamera = class _SpaceCamera {
  x = 0;
  y = 2;
  z = 8;
  yaw = 0;
  pitch = 0;
  roll = 0;
  /** Vertical field of view in radians. */
  fov = 0.8;
  /** Above 0 the view is parallel, as in isometric pictures, and shows this many metres from top to bottom. */
  flat = 0;
  /** The place it stands on. Its x, y, z, yaw and pitch are that place's own, and it goes where the place goes. */
  on;
  /** The visitor's size. 0.1 brings air and camera distances down to a tenth. */
  size = 1;
  /** The eye is kept at least this far above the ground. 0 turns the check off. */
  clearance = 0.5;
  /** The point follow looks at, and whether the view is still turning upright after board. */
  aim = null;
  turning = !1;
  constructor(on) {
    this.on = on;
  }
  /** Step on to another place without a jump. While follow runs, the view then swings over until that place's up is up. */
  board(place) {
    if (place === this.on) return this;
    let from = this.on.frame, to = place.frame, turn = (v) => to.turnToLocal(from.turnToWorld(v)), carry = (p) => to.toLocal(from.toWorld(p)), b = basis(this.yaw, this.pitch, this.roll);
    return [this.x, this.y, this.z] = carry(this.eye), this.aim &&= carry(this.aim), this.face(turn(b.forward), turn(b.up)), this.on = place, this.turning = Math.abs(this.roll) > 2e-3, this;
  }
  face(f, up) {
    this.yaw = Math.atan2(f[0], -f[2]), this.pitch = Math.asin(clamp(f[1], -1, 1));
    let level2 = basis(this.yaw, this.pitch);
    this.roll = Math.atan2(dot(up, level2.right), dot(up, level2.up));
  }
  get eye() {
    return [this.x, this.y, this.z];
  }
  get forward() {
    return basis(this.yaw, this.pitch).forward;
  }
  place(eye, target) {
    return this.turning = !1, this.aim = null, this.look(eye, target);
  }
  look(eye, target) {
    [this.x, this.y, this.z] = eye;
    let dx = target[0] - eye[0], dy = target[1] - eye[1], dz = target[2] - eye[2];
    return this.yaw = Math.atan2(dx, -dz), this.pitch = Math.atan2(dy, Math.hypot(dx, dz)), this;
  }
  /** Look down on a point from a corner, without perspective. span is how many metres fit from top to bottom. */
  isometric(target, { span = 12, yaw = Math.PI / 4, pitch = -Math.atan(Math.SQRT1_2), distance = 60 } = {}) {
    (![span, yaw, pitch, distance].every(Number.isFinite) || span <= 0 || distance <= 0) && bad("isometric: span and distance must be above 0");
    let f = basis(yaw, pitch).forward;
    return this.flat = span, this.roll = 0, this.place([target[0] - f[0] * distance, target[1] - f[1] * distance, target[2] - f[2] * distance], target);
  }
  /** Trail behind a point. Call once per fixed step; ease is the share of the gap closed per step. */
  follow(at, { distance = 6, height = 2.4, yaw = this.yaw, lift = 1, ease = 0.08 } = {}) {
    let s = this.size, k = clamp(ease * 1.5), target = [at[0], at[1] + lift * s, at[2]], behind = (turn) => [at[0] - Math.sin(turn) * distance * s, at[1] + height * s, at[2] + Math.cos(turn) * distance * s];
    if (this.turning) return this.swing(behind(yaw), target, clamp(ease));
    let want = behind(this.yaw + turnTo(this.yaw, yaw) * clamp(ease));
    return this.aim = target, this.look([lerp(this.x, want[0], k), lerp(this.y, want[1], clamp(ease)), lerp(this.z, want[2], k)], target);
  }
  /** Turn the whole view about the point it looks at, nose down over an edge, so it goes round the ground and never through it. */
  swing(eye, target, ease) {
    let from = basis(this.yaw, this.pitch, this.roll), old = this.aim ?? target, held = Math.hypot(this.x - old[0], this.y - old[1], this.z - old[2]), far = Math.hypot(eye[0] - target[0], eye[1] - target[1], eye[2] - target[2]), goal = new _SpaceCamera(this.on).look(eye, target), to = basis(goal.yaw, goal.pitch), pairs = [[from.right, to.right], [from.up, to.up], [from.forward, to.forward]], m = (r, c2) => pairs.reduce((sum2, [a, b]) => sum2 + b[r] * a[c2], 0), angle = Math.acos(clamp((m(0, 0) + m(1, 1) + m(2, 2) - 1) / 2, -1, 1)), axis = [m(2, 1) - m(1, 2), m(0, 2) - m(2, 0), m(1, 0) - m(0, 1)], long = Math.hypot(...axis), down = [-from.right[0], -from.right[1], -from.right[2]];
    if (long > 1e-3 ? axis = axis.map((v) => v / long) : angle > 1 && (axis = down), angle > 2.4 && dot(axis, down) < 0 && (axis = axis.map((v) => -v), angle = Math.PI * 2 - angle), angle < 0.02)
      return this.turning = !1, this.roll = 0, this.aim = target, this.look(eye, target);
    let step = Math.min(angle, Math.max(0.015, angle * ease)), c = Math.cos(step), s = Math.sin(step), turn = (v) => {
      let d2 = dot(axis, v) * (1 - c), x = [axis[1] * v[2] - axis[2] * v[1], axis[2] * v[0] - axis[0] * v[2], axis[0] * v[1] - axis[1] * v[0]];
      return [0, 1, 2].map((i) => v[i] * c + x[i] * s + axis[i] * d2);
    }, f = turn(from.forward), share = step / angle, d = lerp(held, far, share);
    return this.aim = old.map((v, i) => lerp(v, target[i], share)), this.face(f, turn(from.up)), [this.x, this.y, this.z] = this.aim.map((v, i) => v - f[i] * d), this;
  }
  settle() {
    let { land } = this.on;
    land && !this.turning && !this.flat && !this.roll && this.clearance > 0 && land.contains(this.x, this.z) && (this.y = Math.max(this.y, land.at(this.x, this.z) + this.clearance * this.size));
  }
}, dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
function cameraPath(keys) {
  return keys.length || bad("cameraPath: needs at least one key"), keys.forEach((k, i) => {
    (!Number.isFinite(k.at) || i && k.at <= keys[i - 1].at) && bad("cameraPath: key times must rise");
  }), (camera, seconds) => {
    let i = 0;
    for (; i < keys.length - 1 && keys[i + 1].at <= seconds; ) i++;
    let a = keys[i], next = keys[i + 1];
    if (!next || next.cut || seconds <= a.at) {
      camera.place(a.eye, a.target), camera.fov = a.fov ?? 0.8, camera.roll = a.roll ?? 0;
      return;
    }
    let before = i > 0 && !a.cut ? keys[i - 1] : null, after = keys[i + 2] && !keys[i + 2].cut ? keys[i + 2] : null, span = next.at - a.at, t = (seconds - a.at) / span, bend = (pick) => [0, 1, 2].map((c) => {
      let p = pick(a)[c], q = pick(next)[c], m0 = before ? (q - pick(before)[c]) / (next.at - before.at) * span : 0, m1 = after ? (pick(after)[c] - p) / (after.at - a.at) * span : 0, t2 = t * t, t3 = t2 * t;
      return p * (2 * t3 - 3 * t2 + 1) + m0 * (t3 - 2 * t2 + t) + q * (3 * t2 - 2 * t3) + m1 * (t3 - t2);
    });
    camera.place(bend((k) => k.eye), bend((k) => k.target)), camera.fov = lerp(a.fov ?? 0.8, next.fov ?? 0.8, smooth(0, 1, t)), camera.roll = lerp(a.roll ?? 0, next.roll ?? 0, smooth(0, 1, t));
  };
}
function replay({ fps = 60, reset, step }) {
  let done = -1;
  return (seconds) => {
    let want = Math.max(0, Math.round(seconds * fps));
    for ((done < 0 || want < done) && (reset(), done = 0); done < want; ) step(1 / fps, done++);
  };
}

// engine/src/space/frame.ts
var sum = (a, p) => [0, 1, 2].map((i) => a[0][i] * p[0] + a[1][i] * p[1] + a[2][i] * p[2]), unsum = (a, p) => a.map((v) => v[0] * p[0] + v[1] * p[1] + v[2] * p[2]), Frame = class {
  x = 0;
  y = 0;
  z = 0;
  /** Turn right, nose up, and lean to the right, about the place's origin. A roll of pi hangs it upside down. */
  yaw = 0;
  pitch = 0;
  roll = 0;
  on;
  constructor(on = null) {
    this.on = on;
  }
  /** Local axes as seen from the world. */
  axes() {
    let { right, up, forward } = basis(this.yaw, this.pitch, this.roll), own = [right, up, [-forward[0], -forward[1], -forward[2]]], under = this.on?.axes();
    return under ? own.map((v) => sum(under, v)) : own;
  }
  origin() {
    return this.on ? this.on.toWorld([this.x, this.y, this.z]) : [this.x, this.y, this.z];
  }
  toWorld(p) {
    let o = this.origin();
    return this.turnToWorld(p).map((v, i) => v + o[i]);
  }
  toLocal(p) {
    let o = this.origin();
    return this.turnToLocal([p[0] - o[0], p[1] - o[1], p[2] - o[2]]);
  }
  turnToWorld(v) {
    return sum(this.axes(), v);
  }
  turnToLocal(v) {
    return unsum(this.axes(), v);
  }
  /** Column-major local to world, or world to local. */
  matrix(inverse = !1) {
    let [a, b, c] = this.axes(), o = inverse ? this.toLocal([0, 0, 0]) : this.origin();
    return new Float32Array(inverse ? [a[0], b[0], c[0], 0, a[1], b[1], c[1], 0, a[2], b[2], c[2], 0, ...o, 1] : [...a, 0, ...b, 0, ...c, 0, ...o, 1]);
  }
};
function multiply(a, b) {
  let out = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) out[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return out;
}
var swellAt = (waves, x, z) => {
  let y = 0;
  for (let w of waves) y += w.amount * Math.sin(((x * Math.cos(w.angle ?? 0) + z * Math.sin(w.angle ?? 0)) / w.length + (w.phase ?? 0)) * Math.PI * 2);
  return y;
};

// engine/src/math.ts
var TAU2 = Math.PI * 2;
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

// engine/src/colour.ts
function hexToRgb(hex) {
  let m = typeof hex == "string" ? /^#([0-9a-f]{6})$/i.exec(hex) : null;
  if (!m) return bad("colour must be #rrggbb, got " + JSON.stringify(hex));
  let v = parseInt(m[1], 16);
  return [(v >> 16) / 255, (v >> 8 & 255) / 255, (v & 255) / 255];
}

// engine/src/tiles.ts
var TILE = 512, MASK = TILE - 1, N = TILE * TILE;
function white(seed) {
  let r = makeRng(seed), out = new Float32Array(N);
  for (let i = 0; i < N; i++) out[i] = r();
  return out;
}
function gauss(src, sx, sy) {
  let pass = (from, sigma, across) => {
    if (sigma <= 0) return from;
    if (sigma > 8) {
      let r2 = Math.round((Math.sqrt(4 * sigma * sigma + 1) - 1) / 2), step = across ? 1 : TILE, line = across ? TILE : 1, a = from;
      for (let go = 0; go < 3; go++) {
        let b = new Float32Array(N);
        for (let l = 0; l < TILE; l++) {
          let o = l * line, sum3 = 0;
          for (let i = -r2; i <= r2; i++) sum3 += a[o + (i & MASK) * step];
          for (let x = 0; x < TILE; x++)
            b[o + x * step] = sum3 / (2 * r2 + 1), sum3 += a[o + (x + r2 + 1 & MASK) * step] - a[o + (x - r2 & MASK) * step];
        }
        a = b;
      }
      return a;
    }
    let r = Math.min(255, Math.ceil(sigma * 2.6)), k = [], out = new Float32Array(N), sum2 = 0;
    for (let i = -r; i <= r; i++) {
      let v = Math.exp(-i * i / (2 * sigma * sigma));
      k.push(v), sum2 += v;
    }
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
      let v = 0;
      if (across) {
        let o = y * TILE;
        for (let i = -r; i <= r; i++) v += from[o + (x + i & MASK)] * k[i + r];
      } else for (let i = -r; i <= r; i++) v += from[(y + i & MASK) * TILE + x] * k[i + r];
      out[y * TILE + x] = v / sum2;
    }
    return out;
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
  let out = new Float32Array(N);
  for (let [t, k] of parts) for (let i = 0; i < N; i++) out[i] += t[i] * k;
  return out;
}
function level(src) {
  let n = normal(src), bins = 8192, count2 = new Float64Array(bins + 1), out = new Float32Array(N), at = (v) => Math.min(bins - 1e-3, Math.max(0, (v / 8 + 0.5) * bins));
  for (let v of n) count2[Math.floor(at(v)) + 1] += 1 / N;
  for (let i = 1; i <= bins; i++) count2[i] += count2[i - 1];
  for (let i = 0; i < N; i++) {
    let p = at(n[i]), k = Math.floor(p);
    out[i] = count2[k] + (count2[k + 1] - count2[k]) * (p - k);
  }
  return out;
}
function lumps(seed, cells) {
  let r = makeRng(seed), g = new Float32Array(cells * cells).map(() => r()), out = new Float32Array(N), f = cells / TILE, w = (t) => [(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t * t + 4) / 6, (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, t ** 3 / 6];
  for (let y = 0; y < TILE; y++) {
    let gy = y * f, y0 = Math.floor(gy), wy = w(gy - y0);
    for (let x = 0; x < TILE; x++) {
      let gx = x * f, x0 = Math.floor(gx), wx = w(gx - x0), v = 0;
      for (let j = 0; j < 4; j++) {
        let row = (y0 + j - 1 + cells) % cells * cells;
        for (let i = 0; i < 4; i++) v += g[row + (x0 + i - 1 + cells) % cells] * wx[i] * wy[j];
      }
      out[y * TILE + x] = v;
    }
  }
  return normal(out);
}
function octaves(seed, cells, count2, gain) {
  return blend(...Array.from({ length: count2 }, (_, o) => [lumps(seed + o, Math.min(TILE / 2, cells << o)), gain ** o]));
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

// engine/src/space/gl.ts
function program(gl, name, vs, fs) {
  let id = gl.createProgram();
  for (let [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    let s = gl.createShader(type);
    if (gl.shaderSource(s, src), gl.compileShader(s), gl.attachShader(id, s), !gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error("space: shader " + name + ": " + gl.getShaderInfoLog(s));
  }
  if (gl.linkProgram(id), !gl.getProgramParameter(id, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error("space: program " + name + ": " + gl.getProgramInfoLog(id));
  let seen = /* @__PURE__ */ new Map();
  return { id, at: (n) => (seen.has(n) || seen.set(n, gl.getUniformLocation(id, n)), seen.get(n)) };
}
function picture(gl, source) {
  let t = gl.createTexture(), aniso = gl.getExtension("EXT_texture_filter_anisotropic");
  return gl.bindTexture(gl.TEXTURE_2D, t), gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !0), gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source), gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !1), gl.generateMipmap(gl.TEXTURE_2D), gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR), gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT), gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE), aniso && gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT))), t;
}

// engine/src/space/hit.ts
var dot2 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], less = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], SIZE = 96, solid = /* @__PURE__ */ new WeakMap();
function painted(paint, u, v) {
  let px = solid.get(paint);
  if (!px) {
    let x = new OffscreenCanvas(SIZE, SIZE).getContext("2d", { willReadFrequently: !0 });
    x.drawImage(paint.source, 0, 0, SIZE, SIZE), px = x.getImageData(0, 0, SIZE, SIZE).data, solid.set(paint, px);
  }
  return px[(Math.min(SIZE - 1, Math.floor(v * SIZE)) * SIZE + Math.min(SIZE - 1, Math.floor(u * SIZE))) * 4 + 3] > 60;
}
function triangle(from, to, a, b, c) {
  let e = less(b, a), f = less(c, a), p = cross(to, f), det = dot2(e, p);
  if (Math.abs(det) < 1e-9) return null;
  let s = less(from, a), u = dot2(s, p) / det, q = cross(s, e), v = dot2(to, q) / det, t = dot2(f, q) / det;
  return u < 0 || v < 0 || u + v > 1 || t <= 0 ? null : { t, u, v, front: det > 0 };
}
function hit(place, from, to, sight, flat, _seconds) {
  let best = null, keep = (far, kind, thing) => {
    (!best || far < best.far) && (best = { place, kind, thing, far, at: from.map((v, i) => v + to[i] * far) });
  }, ground = place.land?.hit(from, to, 400), waves = place.land?.swell ?? [];
  ground && keep(Math.hypot(...less(ground, from)), "ground", null);
  for (let s of place.parts.sheets) {
    if (!s.visible) continue;
    let part = Object.assign(new Frame(), { x: s.x, y: s.y, z: s.z, yaw: s.yaw, pitch: s.pitch, roll: s.roll }), wide = s.nu + 1, points = Array.from({ length: s.data.length / 5 }, (_, i) => {
      let p = part.toWorld(s.data.subarray(i * 5 + 2, i * 5 + 5));
      return p[1] += swellAt(waves, p[0], p[2]), p;
    });
    for (let j = 0; j < s.nv; j++) for (let i = 0; i < s.nu; i++) {
      let o = j * wide + i;
      for (let [a, b, c] of [[o, o + wide, o + 1], [o + 1, o + wide, o + wide + 1]]) {
        let h = triangle(from, to, points[a], points[b], points[c]);
        if (!h || s.cutaway && !h.front) continue;
        let uv = (k) => s.data[a * 5 + k] * (1 - h.u - h.v) + s.data[b * 5 + k] * h.u + s.data[c * 5 + k] * h.v;
        painted(s.paint, uv(0), uv(1)) && keep(h.t, "sheet", s);
      }
    }
  }
  for (let c of place.parts.cards) {
    if (!c.visible || c.opacity < 0.2 || c.range) continue;
    let y = c.y + swellAt(waves, c.x, c.z), back = flat ? [-sight.forward[0], -sight.forward[2]] : [sight.eye[0] - c.x, sight.eye[2] - c.z], l = Math.hypot(back[0], back[1]) || 1, [tx, tz] = c.yaw === "camera" ? [back[0] / l, back[1] / l] : [-Math.sin(c.yaw), Math.cos(c.yaw)], right = [tz, 0, -tx], lean = [-tx * (1 - c.stand), c.stand, -tz * (1 - c.stand)], n = Math.hypot(...lean), up = lean.map((v2) => v2 / n), face = cross(right, up), k = dot2(to, face);
    if (Math.abs(k) < 1e-6) continue;
    let t = dot2(less([c.x, y, c.z], from), face) / k, d = from.map((v2, i) => v2 + to[i] * t - [c.x, y, c.z][i]), a = dot2(d, right), b = dot2(d, up), s = Math.sin(c.turn), q = Math.cos(c.turn), across = a * q + b * s, high = -a * s + b * q;
    c.flip && (across = -across);
    let u = across / c.w + c.box[0], v = 1 - (high / c.h + c.box[1]);
    if (t > 0 && u >= 0 && u < 1 && v >= 0 && v < 1 && painted(c.paint, u, v)) {
      let figure = place.parts.figures.get(c);
      keep(t, figure ? "figure" : "card", figure ?? c);
    }
  }
  return best;
}

// engine/src/space/ground.ts
var Terrain = class {
  width;
  depth;
  nx;
  nz;
  heights;
  /** Slow waves through the ground, changed by the owner at any time. */
  swell = [];
  /** Set when heights change, until they are drawn. */
  dirty = !0;
  /** Half way between the lowest and highest point, and the distance between them. */
  middle;
  tall;
  base;
  inside;
  constructor(size, height, cell, inside) {
    this.inside = inside, [this.width, this.depth] = size, this.nx = Math.max(2, Math.round(this.width / cell) + 1), this.nz = Math.max(2, Math.round(this.depth / cell) + 1), this.heights = new Float32Array(this.nx * this.nz);
    for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) {
      let y = height((i / (this.nx - 1) - 0.5) * this.width, (j / (this.nz - 1) - 0.5) * this.depth);
      Number.isFinite(y) || bad("ground: height(x, z) must return a finite number"), this.heights[j * this.nx + i] = y;
    }
    this.base = this.heights.slice();
    let low = 1 / 0, high = -1 / 0;
    for (let y of this.heights)
      y < low && (low = y), y > high && (high = y);
    this.middle = (low + high) / 2, this.tall = high - low;
  }
  at(x, z) {
    let gx = clamp(x / this.width + 0.5) * (this.nx - 1), gz = clamp(z / this.depth + 0.5) * (this.nz - 1), i = Math.min(this.nx - 2, Math.floor(gx)), j = Math.min(this.nz - 2, Math.floor(gz)), u = gx - i, v = gz - j, o = j * this.nx + i, h = this.heights;
    return (h[o] * (1 - u) + h[o + 1] * u) * (1 - v) + (h[o + this.nx] * (1 - u) + h[o + this.nx + 1] * u) * v + (this.swell.length ? swellAt(this.swell, x, z) : 0);
  }
  /** Push the ground up, or down with a negative amount, in metres. It never passes the limit. */
  raise(x, z, { radius = 3, amount = 0.1, limit = 4 } = {}) {
    (![x, z, radius, amount, limit].every(Number.isFinite) || radius <= 0) && bad("raise: needs finite numbers and a radius above 0"), this.each(x, z, radius, (o, d) => {
      let k = 1 - d * d;
      this.heights[o] = this.base[o] + clamp(this.heights[o] - this.base[o] + amount * k * k, -limit, limit);
    });
  }
  /** Let raised ground sink back. rate is how fast: 0.5 halves it in about 1.4 seconds. */
  relax(dt, rate = 0.5) {
    let keep = Math.exp(-rate * dt);
    for (let o = 0; o < this.heights.length; o++) {
      let over = this.heights[o] - this.base[o];
      over && (this.heights[o] = Math.abs(over) < 1e-3 ? this.base[o] : this.base[o] + over * keep, this.dirty = !0);
    }
  }
  each(x, z, radius, f) {
    let cx = this.width / (this.nx - 1), cz = this.depth / (this.nz - 1), gx = (x + this.width / 2) / cx, gz = (z + this.depth / 2) / cz;
    for (let j = Math.max(0, Math.ceil(gz - radius / cz)); j <= Math.min(this.nz - 1, gz + radius / cz); j++) for (let i = Math.max(0, Math.ceil(gx - radius / cx)); i <= Math.min(this.nx - 1, gx + radius / cx); i++) {
      let d = Math.hypot((i - gx) * cx, (j - gz) * cz) / radius;
      d < 1 && f(j * this.nx + i, d);
    }
    this.dirty = !0;
  }
  normal(x, z) {
    let e = this.width / (this.nx - 1), dx = (this.at(x + e, z) - this.at(x - e, z)) / (2 * e), dz = (this.at(x, z + e) - this.at(x, z - e)) / (2 * e), l = Math.hypot(dx, 1, dz);
    return [-dx / l, 1 / l, -dz / l];
  }
  /** The same at a grid point, from the heights alone. */
  slope(i, j) {
    let h = this.heights, n = this.nx, a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), c = Math.max(0, j - 1), d = Math.min(this.nz - 1, j + 1), dx = (h[j * n + b] - h[j * n + a]) / ((b - a) * this.width / (n - 1)), dz = (h[d * n + i] - h[c * n + i]) / ((d - c) * this.depth / (this.nz - 1)), l = Math.hypot(dx, 1, dz);
    return [-dx / l, 1 / l, -dz / l];
  }
  contains(x, z) {
    return Math.abs(x) <= this.width / 2 && Math.abs(z) <= this.depth / 2 && (!this.inside || this.inside(x, z));
  }
  /** First point where a ray comes down on the ground, or null. From below it passes through. */
  hit(from, dir, far) {
    let last = 0, over = !1;
    for (let t = 0; t < far; ) {
      let x = from[0] + dir[0] * t, y = from[1] + dir[1] * t, z = from[2] + dir[2] * t, above = y > this.at(x, z);
      if (over && !above && this.contains(x, z)) {
        let a = last, b = t;
        for (let k = 0; k < 24; k++) {
          let m = (a + b) / 2;
          from[1] + dir[1] * m <= this.at(from[0] + dir[0] * m, from[2] + dir[2] * m) ? b = m : a = m;
        }
        let px = from[0] + dir[0] * b, pz = from[2] + dir[2] * b;
        return [px, this.at(px, pz), pz];
      }
      over = above, last = t, t += Math.max(0.1, t * 0.01);
    }
    return null;
  }
};

// engine/src/space/trace.ts
var CHANNELS = ["clear", "bloom", "press", "paint"], N2 = 256, Trace = class {
  size = N2;
  bytes = new Uint8Array(N2 * N2 * 4);
  dirty = !0;
  values = new Float32Array(N2 * N2 * 4);
  fade;
  width;
  depth;
  constructor(width, depth, fade = {}) {
    this.width = width, this.depth = depth, this.fade = { clear: 0.06, bloom: 0, press: 0.9, paint: 0, ...fade };
  }
  /** Raise a channel round (x, z). The highest value wins, so standing still does not build up. */
  stamp(channel, x, z, { radius = 2, amount = 1 } = {}) {
    let c = CHANNELS.indexOf(channel);
    c < 0 && bad("trace: channel is one of " + CHANNELS.join(", "));
    let sx = this.width / N2, sz = this.depth / N2, cx = (x / this.width + 0.5) * N2 - 0.5, cz = (z / this.depth + 0.5) * N2 - 0.5, x0 = Math.max(0, Math.ceil(cx - radius / sx)), x1 = Math.min(N2 - 1, Math.floor(cx + radius / sx)), z0 = Math.max(0, Math.ceil(cz - radius / sz)), z1 = Math.min(N2 - 1, Math.floor(cz + radius / sz));
    for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) {
      let v = clamp(amount) * (1 - smooth(0.35, 1, Math.hypot((i - cx) * sx, (j - cz) * sz) / radius)), o = (j * N2 + i) * 4 + c;
      v > this.values[o] && (this.values[o] = v);
    }
    this.dirty = !0;
  }
  value(channel, x, z) {
    let i = Math.round((x / this.width + 0.5) * N2 - 0.5), j = Math.round((z / this.depth + 0.5) * N2 - 0.5);
    return i < 0 || j < 0 || i >= N2 || j >= N2 ? 0 : this.values[(j * N2 + i) * 4 + CHANNELS.indexOf(channel)];
  }
  fill(channel, amount) {
    let c = CHANNELS.indexOf(channel);
    for (let o = c; o < this.values.length; o += 4) this.values[o] = amount;
    this.dirty = !0;
  }
  reset() {
    this.values.fill(0), this.dirty = !0;
  }
  step(dt) {
    CHANNELS.forEach((name, c) => {
      let loss = this.fade[name] * dt;
      if (loss)
        for (let o = c; o < this.values.length; o += 4) this.values[o] > 0 && (this.values[o] = Math.max(0, this.values[o] - loss), this.dirty = !0);
    });
  }
  pack() {
    for (let i = 0; i < this.bytes.length; i++) this.bytes[i] = this.values[i] * 255 + 0.5;
    return this.dirty = !1, this.bytes;
  }
};

// engine/src/space/place.ts
var CELL = 14, finite = (who, o) => {
  for (let [k, v] of Object.entries(o)) typeof v == "number" && !Number.isFinite(v) && bad(who + ": " + k + " must be a finite number");
}, only = (who, given, names) => {
  let known = names.split(" ");
  for (let k of Object.keys(given)) if (!known.includes(k)) throw new DaubwrightError("unknown-option", who + ': unknown option "' + k + '". Options: ' + known.join(", "));
}, CARD = "x z y lift w h anchor yaw stand opacity sway haze flip turn solid", count = 0, Place = class {
  name;
  id = ++count;
  frame;
  visible = !0;
  asleep = null;
  land = null;
  trace = null;
  host;
  parts = { batches: [], cards: [], sheets: [], ribbons: [], falls: [], lamps: [], figures: /* @__PURE__ */ new Map(), ground: null, gpu: null, whole: null };
  solids = [];
  constructor(name, on, host) {
    this.name = name, this.frame = new Frame(on?.frame ?? null), host && (this.host = host);
  }
  ground(options) {
    return only("ground", options, "size height cell paint cover ragged form inside"), only("form", options.form ?? {}, "deep light shade edge tooth"), this.land && bad("ground: a place has one ground. Make another with space.place()"), this.land = new Terrain(options.size, options.height, options.cell ?? 1, options.inside), this.trace = new Trace(options.size[0], options.size[1], this.host.fade), this.parts.ground = options, this.land;
  }
  /** Lay paint on the ground, in call order, like the next coat on a page. */
  marks(paint, spots) {
    this.scatter("marks", paint, spots, {}), this.host.repaint(this);
  }
  /** Many small upright pieces: grass, flowers, reeds, crowds of stones. */
  field(paint, spots, options = {}) {
    only("field", options, "reach sway part bloom stand seed"), this.scatter("field", paint, spots, { reach: 45, ...options });
  }
  card(paint, options) {
    return only("card", options, CARD), this.addCard(paint, options, 0, [0, 0], 0);
  }
  /** A soft painted bank of air at a real place. It fades where it meets the ground, drifts, and opens where the trace is clear. */
  mist(paint, options) {
    return only("mist", options, CARD + " drift range ground"), this.addCard(paint, { haze: 0.4, stand: 1, ...options }, options.ground ?? 1.2, options.drift ?? [0.25, 0], options.range ?? 30);
  }
  panel(paint, { corners, ...rest }) {
    (corners?.length !== 4 || corners.flat().some((v) => !Number.isFinite(v))) && bad("panel: corners must be four [x, y, z] points");
    let [a, b, c, d] = corners;
    return this.sheet(paint, { cells: [1, 1], ...rest, shape: (u, v) => [0, 1, 2].map((i) => (a[i] * (1 - u) + b[i] * u) * (1 - v) + (d[i] * (1 - u) + c[i] * u) * v) });
  }
  sheet(paint, options) {
    only("sheet", options, "shape cells hinge haze cutaway");
    let { shape, cells = [16, 8], hinge = [0, 0, 0], haze = 1, cutaway = !1 } = options, [nu, nv] = cells, data = [], far = [0, 0, 0];
    Number.isInteger(nu) && Number.isInteger(nv) && nu > 0 && nv > 0 && nu <= 256 && nv <= 256 || bad("sheet: cells must be two whole numbers from 1 to 256");
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      let p = shape(i / nu, j / nv);
      (p?.length !== 3 || !p.every(Number.isFinite)) && bad("sheet: shape(u, v) must return [x, y, z]"), data.push(i / nu, j / nv, ...p.map((v, k) => v - hinge[k])), p.forEach((v, k) => {
        far[k] = Math.max(far[k], Math.abs(v - hinge[k]));
      });
    }
    let list = this.parts.sheets, sheet = { paint, x: hinge[0], y: hinge[1], z: hinge[2], yaw: 0, pitch: 0, roll: 0, visible: !0, haze, cutaway, data: new Float32Array(data), nu, nv, reach: Math.hypot(...far), buffers: [], count: 0, remove: () => {
      let i = list.indexOf(sheet);
      i >= 0 && list.splice(i, 1);
    } };
    return list.push(sheet), sheet;
  }
  /** A floor and four walls painted on the inside. Walls between you and the room are left out. */
  room({ x = 0, y = 0, z = 0, size, floor, walls }) {
    let [w, h, d] = size, l = x - w / 2, r = x + w / 2, n = z - d / 2, s = z + d / 2, t = y + h, side = (i) => Array.isArray(walls) ? walls[i % walls.length] : walls;
    (![x, y, z, w, h, d].every(Number.isFinite) || Math.min(w, h, d) <= 0) && bad("room: size must be three lengths above 0");
    let out = floor ? [this.panel(floor, { corners: [[l, y, n], [r, y, n], [r, y, s], [l, y, s]] })] : [];
    return [[[l, t, n], [r, t, n], [r, y, n], [l, y, n]], [[r, t, n], [r, t, s], [r, y, s], [r, y, n]], [[r, t, s], [l, t, s], [l, y, s], [r, y, s]], [[l, t, s], [l, t, n], [l, y, n], [l, y, s]]].forEach((corners, i) => {
      let p = side(i);
      p && out.push(this.panel(p, { corners, cutaway: !0 }));
    }), out;
  }
  /** A painted stroke through the air. Raise drawn to paint it from its start. Flat ones can be walked on. */
  ribbon(paint, options) {
    only("ribbon", options, "points width flat walk repeat drawn opacity");
    let { points, width = 1, flat = !1, walk = flat, opacity = 1 } = options, line = [];
    (!(points?.length >= 2) || points.flat().some((v) => !Number.isFinite(v))) && bad("ribbon: needs at least two [x, y, z] points");
    let long = 0, last = null;
    for (let i = 0; i < points.length - 1; i++) {
      let [p, a, b, q] = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(points.length - 1, i + 2)]], n = Math.max(2, Math.min(64, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.4)));
      for (let k = i ? 1 : 0; k <= n; k++) {
        let t = k / n, at = [0, 1, 2].map((c) => 0.5 * (2 * a[c] + (b[c] - p[c]) * t + (2 * p[c] - 5 * a[c] + 4 * b[c] - q[c]) * t * t + (3 * a[c] - p[c] - 3 * b[c] + q[c]) * t * t * t));
        last && (long += Math.hypot(at[0] - last[0], at[1] - last[1], at[2] - last[2])), line.push(...at, long), last = at;
      }
    }
    let list = this.parts.ribbons, low = [0, 1, 2].map((c) => Math.min(...points.map((p) => p[c]))), high = [0, 1, 2].map((c) => Math.max(...points.map((p) => p[c]))), path = new Float32Array(line), ribbon = {
      paint,
      line: path,
      width,
      flat,
      walk,
      opacity,
      visible: !0,
      repeat: options.repeat ?? width * paint.width / paint.height,
      length: long,
      drawn: options.drawn ?? long,
      middle: low.map((v, c) => (v + high[c]) / 2),
      reach: Math.hypot(...low.map((v, c) => high[c] - v)) / 2 + width,
      buffers: [],
      count: 0,
      at: (along) => {
        let o = 0;
        for (; o < path.length - 8 && path[o + 7] < along; ) o += 4;
        let t = Math.min(1, Math.max(0, (along - path[o + 3]) / (path[o + 7] - path[o + 3] || 1)));
        return [0, 1, 2].map((c) => path[o + c] * (1 - t) + path[o + 4 + c] * t);
      },
      remove: () => {
        let i = list.indexOf(ribbon);
        i >= 0 && list.splice(i, 1);
      }
    };
    return list.push(ribbon), ribbon;
  }
  /** Small pieces that move for ever one way round the viewer: rain, snow, sparks, or rain that falls up. */
  fall(paint, options) {
    only("fall", options, "speed count box size within top seed");
    let { speed, count: n = 900, box = [26, 16, 26], size, within = 1, top = 40 } = options, random = rng(this.host.seed + "/fall/" + (options.seed ?? this.parts.falls.length)), list = this.parts.falls;
    (speed?.length !== 3 || !(Math.hypot(...speed) > 0)) && bad("fall: speed must be [x, y, z] metres a second, not all 0"), Number.isInteger(n) && n > 0 && n <= 2e4 || bad("fall: count must be a whole number from 1 to 20000");
    let fall = { paint, speed: [...speed], visible: !0, seeds: Float32Array.from({ length: n * 4 }, () => random()), box: [...box], size, within, top, buffers: [], count: 0, remove: () => {
      let i = list.indexOf(fall);
      i >= 0 && list.splice(i, 1);
    } };
    return list.push(fall), fall;
  }
  /** Light that belongs to a spot. Its colour takes the place of the air's tone near it. */
  lamp(options) {
    only("lamp", options, "x y z radius color amount"), finite("lamp", options);
    let list = this.parts.lamps, lamp = { y: 1.5, radius: 6, color: "#fff3d6", amount: 1, ...options, remove: () => {
      let i = list.indexOf(lamp);
      i >= 0 && list.splice(i, 1);
    } };
    return list.push(lamp), lamp;
  }
  /** Something solid that walk() goes round. */
  block(x, z, radius) {
    this.solids.push({ x, z, r: radius });
  }
  /** What can be stood on here: the ground, or a flat ribbon no more than a step above y. */
  floor(x, z, y, step = 0.7) {
    let best = this.land?.contains(x, z) ? { y: this.land.at(x, z), ribbon: null } : null;
    for (let r of this.parts.ribbons) {
      if (!r.walk || !r.visible || r.drawn <= 0) continue;
      let p = r.line, near = r.width / 2, at = null;
      for (let o = 0; o < p.length - 4 && p[o + 3] < r.drawn; o += 4) {
        let ex = p[o + 4] - p[o], ez = p[o + 6] - p[o + 2], t = Math.max(0, Math.min(1, ((x - p[o]) * ex + (z - p[o + 2]) * ez) / (ex * ex + ez * ez || 1))), d = Math.hypot(x - p[o] - ex * t, z - p[o + 2] - ez * t);
        d < near && p[o + 3] + (p[o + 7] - p[o + 3]) * t <= r.drawn && (near = d, at = p[o + 1] + (p[o + 5] - p[o + 1]) * t);
      }
      at === null || y != null && at > y + step || y == null && best || (!best || at > best.y) && (best = { y: at, ribbon: r });
    }
    return best;
  }
  /** Move over what can be stood on, sliding round solid things and stopping at steep slopes, edges and drops. */
  walk(from, dx, dz, { radius = 0.4, climb = 1.4, step = 0.7 } = {}) {
    let x = from.x + dx, z = from.z + dz;
    for (let s of this.solids) {
      let ex = x - s.x, ez = z - s.z, d = Math.hypot(ex, ez), r = s.r + radius;
      if (d < r) {
        let l2 = d || 1;
        x = s.x + (d ? ex / l2 : 1) * r, z = s.z + ez / l2 * r;
      }
    }
    let l = this.land, here = this.floor(from.x, from.z, from.y, step), stay = { x: from.x, z: from.z, y: here?.y ?? from.y ?? 0 };
    if (!l && !this.parts.ribbons.length) return { x, z, y: from.y ?? 0 };
    let to = this.floor(x, z, here?.y ?? from.y, step), run = Math.hypot(x - from.x, z - from.z);
    if (!to) return here ? stay : { x, z, y: stay.y };
    if (here?.ribbon && !to.ribbon && here.y - to.y > step || here && !to.ribbon && !here.ribbon && run > 1e-6 && (to.y - here.y) / run > climb) return stay;
    if (!to.ribbon && l) {
      let edge = radius + 0.5, w = l.width / 2 - edge, d = l.depth / 2 - edge;
      x = Math.max(-w, Math.min(w, x)), z = Math.max(-d, Math.min(d, z));
    }
    return { x, z, y: to.y };
  }
  figure(options) {
    only("figure", options, "name w h tall anchor directions mirror boil poses x z");
    let { name, w, h, anchor, tall, directions = 8, mirror = !0, boil = 1, poses } = options, names = Object.keys(poses), step = TAU / directions;
    (!names.length || directions < 2 || directions % 2) && bad("figure: needs poses and an even number of directions");
    let own = mirror ? Array.from({ length: directions }, (_, i) => i).filter((i) => Math.cos(i * step) > -1e-6) : Array.from({ length: directions }, (_, i) => i), drawn = /* @__PURE__ */ new Map();
    for (let pose of names) for (let i of own) for (let v = 0; v < boil; v++) {
      let yaw = i * step > Math.PI ? i * step - TAU : i * step;
      drawn.set(pose + "/" + i + "/" + v, this.host.paint([name, pose, i, v].join("/"), { w, h }, (s) => poses[pose](s, yaw, v)));
    }
    let home = this, card = this.addCard(drawn.get(names[0] + "/" + own[0] + "/0"), { x: options.x ?? 0, z: options.z ?? 0, w: tall * w / h, h: tall, anchor: [anchor[0] / w, 1 - anchor[1] / h] }, 0, [0, 0], 0), wide = card.w, figure = {
      x: card.x,
      z: card.z,
      y: null,
      lift: 0,
      size: 1,
      heading: 0,
      pose: names[0],
      turn: 0,
      opacity: 1,
      visible: !0,
      version: 0,
      card,
      get place() {
        return home;
      },
      board(next) {
        let to = next;
        if (to === home) return figure;
        let y = home.floor(figure.x, figure.z, figure.y)?.y ?? figure.y ?? 0, p = to.frame.toLocal(home.frame.toWorld([figure.x, y, figure.z])), f = to.frame.turnToLocal(home.frame.turnToWorld([Math.sin(figure.heading), 0, -Math.cos(figure.heading)]));
        return home.parts.cards.splice(home.parts.cards.indexOf(card), 1), home.parts.figures.delete(card), home = to, to.parts.cards.push(card), to.parts.figures.set(card, figure), Object.assign(figure, { x: p[0], y: p[1], z: p[2], heading: Math.atan2(f[0], -f[2]) }), figure;
      },
      remove() {
        let i = home.parts.cards.indexOf(card);
        i >= 0 && home.parts.cards.splice(i, 1), home.parts.figures.delete(card);
      },
      sync() {
        let eye = home.host.eyeOn(home), tx = eye[0] - figure.x, tz = eye[2] - figure.z, l = Math.hypot(tx, tz) || 1, fx = Math.sin(figure.heading), fz = -Math.cos(figure.heading), seen = Math.atan2((fx * tx + fz * tz) / l, (fx * tz - fz * tx) / l), i = (Math.round(seen / step) % directions + directions) % directions, flip = !1;
        mirror && !own.includes(i) && (i = (directions / 2 - i + directions) % directions, flip = !0), poses[figure.pose] || bad('figure: no pose "' + figure.pose + '". Poses: ' + names.join(", "));
        let y = home.floor(figure.x, figure.z, figure.y)?.y ?? home.land?.at(figure.x, figure.z) ?? figure.y ?? 0;
        Object.assign(card, { paint: drawn.get(figure.pose + "/" + i + "/" + Math.floor(figure.version) % boil), flip, x: figure.x, z: figure.z, w: wide * figure.size, h: tall * figure.size, y: y - (home.land ? swellAt(home.land.swell, figure.x, figure.z) : 0) + figure.lift, turn: flip ? -figure.turn : figure.turn, opacity: figure.opacity, visible: figure.visible });
      }
    };
    return this.parts.figures.set(card, figure), figure;
  }
  /** Give back the graphics memory. It is taken again if the place is shown. */
  unload() {
    this.host.free(this);
  }
  /** Take the place away for good. */
  remove() {
    this.host.leave(this);
  }
  addCard(paint, o, soft, drift, range) {
    finite("card", o);
    let land = this.land, list = this.parts.cards, card = {
      paint,
      x: o.x,
      z: o.z,
      y: o.y ?? (land ? land.at(o.x, o.z) - swellAt(land.swell, o.x, o.z) : 0) + (o.lift ?? 0),
      w: o.w,
      h: o.h ?? o.w * paint.height / paint.width,
      yaw: o.yaw ?? "camera",
      turn: o.turn ?? 0,
      opacity: o.opacity ?? 1,
      visible: !0,
      flip: o.flip ?? !1,
      box: o.anchor ?? [0.5, 0],
      stand: o.stand ?? 1,
      sway: o.sway ?? 0,
      haze: o.haze ?? 1,
      soft,
      drift,
      range,
      phase: list.length * 0.618,
      order: list.length,
      remove: () => {
        let i = list.indexOf(card);
        i >= 0 && list.splice(i, 1);
      }
    };
    return o.solid && this.solids.push({ x: o.x, z: o.z, r: o.solid }), list.push(card), card;
  }
  scatter(kind, paint, spots, o) {
    this.land || bad(kind + ": call ground first");
    let batches = this.parts.batches, list = Array.isArray(paint) ? paint : [paint], random = rng(this.host.seed + "/" + kind + "/" + (o.seed ?? batches.length)), piles = list.map(() => []);
    for (let s of spots)
      finite(kind, s), only(kind, s, "x z w h angle opacity flip shade solid"), piles[Math.floor(random() * list.length)].push(s), s.solid && this.solids.push({ x: s.x, z: s.z, r: s.solid });
    piles.forEach((pile, k) => {
      if (!pile.length) return;
      let groups = /* @__PURE__ */ new Map();
      for (let s of pile) {
        let key = Math.floor(s.x / CELL) + "," + Math.floor(s.z / CELL), group = groups.get(key);
        group ? group.push(s) : groups.set(key, [s]);
      }
      let data = new Float32Array(pile.length * 8), cells = [], n = 0, tall = 0;
      for (let [key, group] of groups) {
        let [cx, cz] = key.split(",").map(Number), from = n;
        for (let s of group) {
          let h = s.h ?? s.w * list[k].height / list[k].width;
          tall = Math.max(tall, h, s.w), data.set([s.x, s.z, s.w, h, kind === "marks" ? s.angle ?? 0 : 0, kind === "marks" ? s.opacity ?? 1 : s.shade ?? 0.95 + random() * 0.1, s.flip ?? random() < 0.5 ? -1 : 1, random()], n++ * 8);
        }
        cells.push({ x: (cx + 0.5) * CELL, z: (cz + 0.5) * CELL, from, to: n });
      }
      batches.push({ paint: list[k], kind, data, cells, reach: o.reach ?? 45, tall, move: [o.sway ?? 0.12, o.part ?? 1, o.bloom ? 1 : 0, 0], stand: o.stand ?? 1, live: new Float32Array(data.length), buffers: [], count: 0 });
    });
  }
};

// engine/src/space/shaders.ts
var HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform mat4 uView; uniform vec3 uEye; uniform vec4 uBack; uniform float uTime; uniform vec2 uLand; uniform ivec2 uGrid;
uniform sampler2D uHeight, uTrace, uGrain;
// xy: direction over length; z: amount; w: phase in turns.
uniform vec4 uSwell[3];
float swell(vec2 p) { float y = 0.; for (int i = 0; i < 3; i++) y += uSwell[i].z * sin((dot(p, uSwell[i].xy) + uSwell[i].w) * 6.2831853); return y; }
float cellH(ivec2 p) { return texelFetch(uHeight, clamp(p, ivec2(0), uGrid - 1), 0).r; }
float landY(vec2 p) {
  vec2 g = clamp(p / uLand + .5, 0., 1.) * vec2(uGrid - 1); ivec2 i = min(ivec2(g), uGrid - 2); vec2 f = g - vec2(i);
  return mix(mix(cellH(i), cellH(i + ivec2(1, 0)), f.x), mix(cellH(i + ivec2(0, 1)), cellH(i + 1), f.x), f.y) + swell(p);
}
vec4 traceAt(vec2 p) { return texture(uTrace, p / uLand + .5); }
`, PAINT = `
uniform vec3 uHazeNear, uHazeFar; uniform vec4 uHaze; uniform vec4 uLow; uniform vec4 uLevel; uniform float uGrainSize; uniform int uMethod;
float grain(vec2 p) {
  float foot = sqrt(length(dFdx(p)) * length(dFdy(p))) * uGrainSize, l = log2(max(foot, 1e-5) * 512.), o = floor(l), f = smoothstep(.2, .8, l - o), s = exp2(-o);
  return mix(texture(uGrain, p * s).r, texture(uGrain, p * s * .5).r, f);
}
// Light belongs to spots: up to six lamps over an even tone. Their edges break on the same tooth as everything else.
uniform vec3 uTone; uniform int uLamps; uniform vec4 uLamp[6], uLampColor[6];
// A sleeping place shows one quiet colour; its own soaks back out from the point it is woken at.
uniform vec4 uSleep, uWake;
vec3 lit(vec3 c, vec3 at, float g) {
  vec3 l = uTone;
  for (int i = 0; i < uLamps; i++) {
    float f = 1. - smoothstep(.2, 1., distance(at, uLamp[i].xyz) / uLamp[i].w);
    l = mix(l, uLampColor[i].rgb, uLampColor[i].a * mix(f, smoothstep(.3, .7, f + (g - .5) * .6), .5));
  }
  c *= l;
  if (uSleep.a <= 0.) return c;
  float woken = uWake.w <= 0. ? 0. : smoothstep(0., 1.4, uWake.w - distance(at, uWake.xyz) + (g - .5) * 2.4 * min(1., uWake.w));
  return mix(c, uSleep.rgb * (.5 + .7 * dot(c, vec3(.3, .59, .11))), uSleep.a * (1. - woken));
}
vec3 haze(vec3 c, vec3 world, float g, float open, float keep) {
  c = lit(c, world, g);
  float d = distance(world, uEye), a = (1. - exp(-pow(max(0., d - uHaze.x) / uHaze.y, 1.4))) * uHaze.z;
  float low = uLow.x * exp(-max(0., dot(uLevel, vec4(world, 1.)) - uLow.y) / uLow.z) * smoothstep(uLow.w * .4, uLow.w * 1.6, d) * (1. - open);
  a = clamp((1. - (1. - a) * (1. - low)) * keep, 0., 1.);
  float edge = smoothstep(.34, .66, a + (g - .5) * .75);
  return mix(c, mix(uHazeNear, uHazeFar, smoothstep(uHaze.x, uHaze.x + uHaze.y * 2., d)), mix(a, edge, uHaze.w * 4. * a * (1. - a)));
}
`, GROUND_VS = HEAD + `
layout(location = 0) in vec2 aUv; out vec3 vPos;
void main() { vec2 p = (aUv - .5) * uLand; vPos = vec3(p.x, landY(p), p.y); gl_Position = uView * vec4(vPos, 1.); }`, GROUND_FS = HEAD + PAINT + `
in vec3 vPos; out vec4 oColor;
uniform sampler2D uNormal, uMap, uNear, uMid, uCover; uniform vec3 uNearAt, uMidAt; uniform float uWhole; uniform bool uHasCover;
vec4 coat(vec4 under, sampler2D ring, vec3 at) { vec2 q = (vPos.xz - at.xy) / at.z; vec4 c = texture(ring, q + .5); return mix(c, under, smoothstep(.4, .48, max(abs(q.x), abs(q.y)))); } uniform vec3 uDeep, uLight; uniform vec4 uForm;
void main() {
  vec2 uv = vPos.xz / uLand + .5;
  vec3 n = texture(uNormal, uv * vec2(uGrid - 1) / vec2(uGrid) + .5 / vec2(uGrid)).rgb * 2. - 1.; n = normalize(n);
  float g = uMethod == 1 ? texture(uGrain, gl_FragCoord.xy / 512.).r : uMethod == 2 ? .5 : grain(vPos.xz);
  float broad = uMethod == 1 ? texture(uGrain, gl_FragCoord.xy / 1900.).g : texture(uGrain, vPos.xz / 23.).g;
  vec4 t = traceAt(vPos.xz);
  vec4 laid = coat(coat(texture(uMap, vPos.xz / uWhole + .5), uMid, uMidAt), uNear, uNearAt);
  float rim = clamp((laid.a - .5) / max(fwidth(laid.a), .001) + .5, 0., 1.);
  if (rim < .02) discard;
  vec3 c = laid.rgb / laid.a;
  float away = uForm.x * smoothstep(.1, -.55, dot(n, uLight) - .55 + (broad - .5) * .5);
  c = mix(c, uDeep, away * smoothstep(.25, .6, g + away * .35));
  float graze = dot(n, uBack.w > .5 ? uBack.xyz : normalize(uEye - vPos));
  c = mix(c, uDeep, uForm.y * smoothstep(.13, .0, graze) * smoothstep(.2, .7, g + .2));
  c *= 1. + (g - .5) * uForm.z;
  if (uHasCover) c = mix(texture(uCover, uv).rgb, c, smoothstep(.42, .58, t.a * 1.3 - .15 + (broad - .5) * .55 * step(.001, t.a) + (g - .5) * .3 * step(.001, t.a)));
  oColor = vec4(haze(c, vPos, g * .4 + broad * .6, t.r, 1.), rim);
}`, COAT_VS = `#version 300 es
precision highp float; layout(location = 0) in vec2 aUv; layout(location = 1) in vec4 aPlace; layout(location = 2) in vec4 aLook;
out vec2 vUv, vAt; out float vOpacity; uniform vec3 uAt; uniform vec2 uLand; uniform bool uBase;
void main() {
  vec2 q = (aUv - .5) * vec2(aPlace.z * aLook.z, aPlace.w); float c = cos(aLook.x), s = sin(aLook.x);
  vec2 p = uBase ? (aUv - .5) * uLand : aPlace.xy + vec2(q.x * c - q.y * s, q.x * s + q.y * c);
  vUv = aUv; vAt = p; vOpacity = uBase ? 1. : aLook.y; gl_Position = vec4((p - uAt.xy) / uAt.z * 2., 0., 1.);
}`, COAT_FS = `#version 300 es
precision highp float; precision highp sampler2D; in vec2 vUv, vAt; in float vOpacity; out vec4 oColor; uniform sampler2D uPaint, uGrain; uniform vec2 uLand; uniform bool uBase; uniform float uRagged;
void main() {
  if (!uBase) { oColor = texture(uPaint, vUv) * vOpacity; return; }
  vec2 bend = vec2(texture(uGrain, vAt / 5.).b + texture(uGrain, vAt / 1.3).b * .4, texture(uGrain, vAt / 5. + .37).b + texture(uGrain, vAt / 1.3 + .71).b * .4) - .7;
  float hair = texture(uGrain, (vAt + bend * 1.6 + vec2(sin(vAt.y * .5) * 1.1, sin(vAt.x * .37) * 1.4)) / 4.5).a, blot = texture(uGrain, vAt / 9.).g;
  vec4 c = texture(uPaint, vUv + bend * uRagged / uLand);
  float ink = max(c.a, .001);
  oColor = vec4(c.rgb * (1. + (hair - .5) * .13 * smoothstep(.35, .7, texture(uGrain, vAt / 13. + .2).g) + smoothstep(.58, .6, blot) * .07 - smoothstep(.36, .34, blot) * .07), ink);
}`, STAND = `
vec3 stand(vec3 root, vec2 q, float lean, float fixedYaw, bool facing) {
  vec2 to = uBack.w > .5 ? uBack.xz : uEye.xz - root.xz; to = facing ? to / max(.001, length(to)) : vec2(-sin(fixedYaw), cos(fixedYaw));
  vec3 right = vec3(to.y, 0., -to.x), up = normalize(mix(vec3(-to.x, 0., -to.y), vec3(0., 1., 0.), lean));
  return root + right * q.x + up * q.y;
}`, FIELD_VS = HEAD + STAND + `
layout(location = 0) in vec2 aUv; layout(location = 1) in vec4 aPlace; layout(location = 2) in vec4 aLook;
out vec3 vPos, vRoot; out vec2 vUv; out float vShade; uniform vec4 uMove; uniform float uReach, uStand; uniform bool uHasCover;
void main() {
  vec3 root = vec3(aPlace.x, landY(aPlace.xy), aPlace.y); float d = distance(root.xz, uEye.xz); vec4 t = traceAt(root.xz);
  float grow = smoothstep(uReach, uReach * .8, d) * mix(1., smoothstep(.15 + aLook.w * .5, .4 + aLook.w * .5, t.g), uMove.z);
  if (uHasCover) grow *= smoothstep(.3 + aLook.w * .25, .5 + aLook.w * .25, t.a);
  float k = aUv.y * aUv.y;
  vec2 e = uLand / 256.;
  vec2 push = vec2(traceAt(root.xz - vec2(e.x, 0.)).b - traceAt(root.xz + vec2(e.x, 0.)).b, traceAt(root.xz - vec2(0., e.y)).b - traceAt(root.xz + vec2(0., e.y)).b);
  float wind = sin(uTime * 1.4 + root.x * .35 + root.z * .22) * .6 + sin(uTime * 2.7 + aLook.w * 6.28) * .4;
  vec2 q = vec2((aUv.x - .5) * aPlace.z * aLook.z, aUv.y * aPlace.w) * grow;
  vPos = stand(root, q, uStand, 0., true);
  vPos.xz += (vec2(.8, .3) * wind * uMove.x + push * 2.4 * uMove.y) * k * aPlace.w * grow;
  vPos.y -= t.b * uMove.y * k * aPlace.w * .5 * grow;
  vRoot = root; vUv = vec2(aUv.x, 1. - aUv.y); vShade = aLook.y; gl_Position = grow < .01 ? vec4(2., 2., 2., 1.) : uView * vec4(vPos, 1.);
}`, FIELD_FS = HEAD + PAINT + `
in vec3 vPos, vRoot; in vec2 vUv; in float vShade; out vec4 oColor; uniform sampler2D uPaint;
void main() {
  vec4 p = texture(uPaint, vUv); if (p.a < .06) discard;
  vec2 size = vec2(textureSize(uPaint, 0)); vec2 dx = dFdx(vUv * size), dy = dFdy(vUv * size);
  float lod = max(0., .5 * log2(max(dot(dx, dx), dot(dy, dy)))), a = clamp(p.a * (1. + lod * .22), 0., 1.);
  vec3 c = p.rgb / p.a * vShade;
  oColor = vec4(haze(c, vPos, texture(uGrain, vRoot.xz + vUv).r, traceAt(vRoot.xz).r, 1.), a);
}`, CARD_VS = HEAD + STAND + `
layout(location = 0) in vec2 aUv; out vec3 vPos; out vec2 vUv;
uniform vec4 uPlace; uniform vec4 uBox; uniform float uYaw, uSway, uStand; uniform bool uFacing, uFlip;
void main() {
  vec2 q = vec2((aUv.x - uBox.z) * uBox.x, (aUv.y - uBox.w) * uBox.y); if (uFlip) q.x = -q.x;
  float s = sin(uPlace.w), c = cos(uPlace.w); q = vec2(q.x * c - q.y * s, q.x * s + q.y * c);
  vPos = stand(uPlace.xyz, q, uStand, uYaw, uFacing);
  vPos.x += sin(uTime * .9 + uPlace.x) * uSway * aUv.y * aUv.y;
  vUv = vec2(aUv.x, 1. - aUv.y); gl_Position = uView * vec4(vPos, 1.);
}`, CARD_FS = HEAD + PAINT + `
in vec3 vPos; in vec2 vUv; out vec4 oColor; uniform sampler2D uPaint; uniform vec4 uLook; uniform mat4 uToLand; uniform float uSize;
void main() {
  vec4 p = texture(uPaint, vUv); float d = distance(vPos, uEye), a = p.a * uLook.x; vec3 q = (uToLand * vec4(vPos, 1.)).xyz;
  float over = step(max(abs(q.x / uLand.x), abs(q.z / uLand.y)), .5), open = traceAt(q.xz).r * over;
  if (uLook.y > 0.) {
    float g = texture(uGrain, vUv * 3.).r;
    a *= mix(1., smoothstep(0., uLook.y, q.y - landY(q.xz)), over * step(landY(q.xz) - 6., q.y)) * smoothstep(uSize, 7. * uSize, d);
    a *= smoothstep(0., .5, 1. - open * 1.25 + (g - .5) * .35 * step(.01, open));
  }
  if (a < .004) discard;
  oColor = vec4(haze(p.rgb / max(p.a, .001), vPos, texture(uGrain, vUv * uLook.w).r, open, uLook.z) * a, a);
}`, SKY_VS = `#version 300 es
precision highp float; out vec2 vNdc;
void main() { vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); vNdc = p; gl_Position = vec4(p, .99999, 1.); }`, SKY_FS = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 vNdc; out vec4 oColor; uniform sampler2D uPaint, uNext, uGrain; uniform float uMix; uniform vec3 uRight, uUp, uForward; uniform vec4 uSky; uniform float uTurn;
void main() {
  vec3 r = normalize(uForward + uRight * vNdc.x * uSky.x + uUp * vNdc.y * uSky.y);
  float flatR = length(r.xz), v = 1. - (atan(r.y, flatR) - uSky.z) / (uSky.w - uSky.z), a = atan(r.x, -r.z) / 6.2831853 + uTurn, lap = .08;
  // The painted strip is one lap longer than the circle; the lap dissolves into the start so the join is paint over paint.
  float u = fract(a), span = 1. / (1. + lap); vec2 gx = vec2(dFdx(a), dFdy(a)); gx -= round(gx);
  v = clamp(v, .002, .998); vec2 dx = vec2(gx.x * span, dFdx(v)), dy = vec2(gx.y * span, dFdy(v));
  #define STRIP(t) (u < lap ? mix(textureGrad(t, vec2((u + 1.) * span, v), dx, dy), textureGrad(t, vec2(u * span, v), dx, dy), smoothstep(.15, .85, u / lap)) : textureGrad(t, vec2(u * span, v), dx, dy))
  vec4 c = STRIP(uPaint);
  // The next sky soaks through the first in blots, each fixed to its own part of the sky.
  if (uMix > 0.) { float blot = texture(uGrain, vec2(a * 3., v * .8)).g * .8 + texture(uGrain, vec2(a * 40., v * 10.)).r * .2; c = mix(c, STRIP(uNext), smoothstep(-.12, .12, uMix * 1.24 - .12 - blot)); }
  oColor = vec4(c.rgb / max(c.a, .001), 1.);
}`, SHEET_VS = HEAD + `
layout(location = 0) in vec2 aUv; layout(location = 1) in vec3 aPoint; out vec3 vPos; out vec2 vUv; uniform mat4 uPart;
void main() { vPos = (uPart * vec4(aPoint, 1.)).xyz; vPos.y += swell(vPos.xz); vUv = aUv; gl_Position = uView * vec4(vPos, 1.); }`, SHEET_FS = HEAD + PAINT + `
in vec3 vPos; in vec2 vUv; out vec4 oColor; uniform sampler2D uPaint; uniform float uKeep; uniform bool uCutaway;
void main() {
  if (uCutaway && !gl_FrontFacing) discard;
  vec4 p = texture(uPaint, vUv); if (p.a < .06) discard;
  oColor = vec4(haze(p.rgb / p.a, vPos, texture(uGrain, vUv * 2.).r, traceAt(vPos.xz).r, uKeep), p.a);
}`, RIBBON_VS = HEAD + `
layout(location = 0) in vec4 aPoint; layout(location = 1) in vec4 aAlong; out vec3 vPos; out vec2 vUv; out float vAlong; uniform float uWidth, uRepeat; uniform bool uFlat;
void main() {
  vec3 p = aPoint.xyz, side = normalize(cross(aAlong.xyz, uFlat ? vec3(0., 1., 0.) : uBack.w > .5 ? uBack.xyz : uEye - p) + vec3(1e-5, 0., 0.));
  vPos = p + side * aPoint.w * uWidth * .5; vAlong = aAlong.w; vUv = vec2(aAlong.w / uRepeat, aPoint.w * .5 + .5); gl_Position = uView * vec4(vPos, 1.);
}`, RIBBON_FS = HEAD + PAINT + `
in vec3 vPos; in vec2 vUv; in float vAlong; out vec4 oColor; uniform sampler2D uPaint; uniform float uDrawn, uOpacity;
void main() {
  float g = texture(uGrain, vUv * vec2(2., .5)).r; vec4 p = texture(uPaint, vUv); float a = p.a * uOpacity * smoothstep(.0, .25, uDrawn - vAlong + (g - .5) * .5);
  if (a < .05) discard;
  oColor = vec4(haze(p.rgb / max(p.a, .001), vPos, g, 1., .6), a);
}`, FALL_VS = HEAD + `
layout(location = 0) in vec2 aUv; layout(location = 1) in vec4 aSeed; out vec3 vPos; out vec2 vUv; uniform vec3 uBox, uSpeed; uniform vec2 uPiece, uSpan;
void main() {
  vec3 c = uEye + (fract(aSeed.xyz + (uSpeed * uTime * (.8 + .4 * aSeed.w) - uEye) / uBox) - .5) * uBox, up = normalize(uSpeed), right = normalize(cross(up, uEye - c) + vec3(1e-5, 0., 0.));
  vec3 e = abs(c - uEye) / uBox * 2.; float grow = smoothstep(1., .8, max(e.x, max(e.y, e.z))) * (.6 + .8 * aSeed.w), ground = landY(c.xz);
  if (any(greaterThan(abs(c.xz), uLand * uSpan.x * .5)) || c.y < ground || c.y > ground + uSpan.y) grow = 0.;
  vPos = c + right * (aUv.x - .5) * uPiece.x * grow + up * (aUv.y - .5) * uPiece.y * grow;
  vUv = vec2(aUv.x, 1. - aUv.y); gl_Position = grow < .01 ? vec4(2., 2., 2., 1.) : uView * vec4(vPos, 1.);
}`, FALL_FS = HEAD + PAINT + `
in vec3 vPos; in vec2 vUv; out vec4 oColor; uniform sampler2D uPaint;
void main() { vec4 p = texture(uPaint, vUv); if (p.a < .08) discard; oColor = vec4(haze(p.rgb / p.a, vPos, texture(uGrain, vUv).r, 1., .7), p.a); }`;

// engine/src/motion/errors.ts
function fail(code, message) {
  throw new DaubwrightError(code, message);
}

// engine/src/motion/time.ts
var wrap = (value, length = 1) => {
  let v = value % length;
  return v < 0 ? v + length : v === 0 ? 0 : v;
};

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

// engine/src/space/index.ts
var rgb = (hex) => [...hexToRgb(hex)], COAT = 2048, LAMPS = 6, FORM = { deep: "#3d4a55", light: [-0.5, 0.8, 0.3], shade: 0.55, edge: 0.7, tooth: 0.12 }, NOWHERE = { span: 1, size: 1, key: "", at: [1e6, 1e6] };
async function decode(prepared) {
  return Promise.all(Object.entries(prepared).map(async ([name, url]) => {
    let image = new Image();
    return image.src = url, await image.decode(), [name, image];
  }));
}
async function createSpace(stage, options = {}) {
  return new Space(stage, options, new Map(await decode(options.prepared ?? {})));
}
var Space = class extends Place {
  canvas;
  camera = new SpaceCamera(this);
  plane = null;
  air;
  stats = { draws: 0, instances: 0, triangles: 0, quality: 1, coats: 0, places: 0 };
  seed;
  fade;
  method;
  seconds = 0;
  dome = null;
  places = [this];
  sights = /* @__PURE__ */ new Map();
  world;
  stage;
  gl;
  background;
  grain;
  ready;
  paints = /* @__PURE__ */ new Map();
  textures = /* @__PURE__ */ new Map();
  auto;
  sprite = null;
  programs;
  patch;
  strip;
  blank;
  /** Two sharp squares of painted ground round the camera, shared by all places. */
  rings = [{ span: 14, size: COAT, key: "", at: [0, 0] }, { span: 44, size: COAT, key: "", at: [0, 0] }];
  lights = [];
  lastDraw = 0;
  slow = 0;
  disposed = !1;
  watcher = null;
  constructor(stage, options, ready) {
    super("home", null), this.host = this, only("createSpace", options, "haze background grain fade prepared quality mount method plane"), only("haze", options.haze ?? {}, "near far start reach most broken low tone"), this.stage = stage, this.ready = ready, this.seed = stage.seed, this.method = options.method ?? "surface";
    let { low, ...air } = options.haze ?? {};
    this.air = { near: "#f5e8dc", far: "#dccfda", start: 14, reach: 60, most: 0.92, broken: 0.6, tone: "#ffffff", ...air, low: { density: 0, level: 0, thickness: 3, from: 12, ...low } }, this.background = rgb(options.background ?? "#f3e4d6"), this.grain = options.grain ?? 1, this.fade = options.fade, this.canvas = document.createElement("canvas"), this.canvas.width = Math.round(stage.width * stage.scale), this.canvas.height = Math.round(stage.height * stage.scale);
    let capture = !!globalThis.__daubwrightCapture;
    this.auto = options.quality === "auto" && !capture, typeof options.quality == "number" && this.setQuality(options.quality);
    let gl = this.canvas.getContext("webgl2", { antialias: !0, alpha: !1, preserveDrawingBuffer: capture, powerPreference: "high-performance" });
    if (!gl) throw new DaubwrightError("no-backend", "createSpace: this browser has no WebGL2, which 3D needs");
    if (this.gl = gl, this.build(), this.canvas.addEventListener("webglcontextlost", (e) => e.preventDefault()), this.canvas.addEventListener("webglcontextrestored", () => {
      this.textures.clear();
      for (let p of this.places) this.forget(p);
      this.build(), this.draw();
    }), options.plane) {
      let { name = "space", depth = 0 } = options.plane, plane = stage.plane(name, { depth, parallax: 0 });
      this.plane = plane, this.sprite = plane.sprite(stage.layer({ w: stage.width, h: stage.height, seed: name }));
    }
    let stop = stage.beforeRender((time) => {
      if (this.seconds = time.seconds, this.sprite) {
        this.plane.visible && this.plane.opacity > 0 && (this.draw(), this.sprite.layer.show(this.canvas));
        return;
      }
      this.draw(), options.mount !== !1 && this.mount();
    });
    stage.onDispose(() => {
      stop(), this.dispose();
    });
  }
  /** Paint a named picture once, or take it from saved paint. Painting uses the stage's own brushes and paper. */
  paint(name, { w, h }, painter) {
    this.paints.has(name) && bad('paint: "' + name + '" is already painted');
    let source = this.ready.get(name);
    if (!source) {
      let layer = this.stage.layer({ w, h, seed: name });
      painter(layer), source = layer.toCanvas(), layer.dispose();
    }
    let max = this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE), size = source;
    Math.max(size.width, size.height) > max && bad('paint: "' + name + '" is ' + size.width + " x " + size.height + " px; this device allows " + max);
    let paint = { name, width: w, height: h, source };
    return this.paints.set(name, paint), paint;
  }
  /** Painted pictures as data URLs, to save and hand back so a page opens without painting. */
  async prepare(quality = 0.92, names) {
    let out = {};
    for (let p of this.paints.values()) {
      if (names && !names.includes(p.name)) continue;
      let s = p.source, c = document.createElement("canvas");
      c.width = s.width, c.height = s.height, c.getContext("2d").drawImage(s, 0, 0), out[p.name] = c.toDataURL("image/webp", quality);
    }
    return out;
  }
  /** Take in more saved paint later, such as the next place's. */
  async load(prepared) {
    for (let [name, image] of await decode(prepared)) this.ready.set(name, image);
  }
  /** Let go of pictures nothing shows any more. Their names can be painted again. */
  drop(...paints) {
    for (let p of paints) {
      let t = this.textures.get(p);
      t && this.gl.deleteTexture(t), this.textures.delete(p), this.paints.delete(p.name), this.ready.delete(p.name);
    }
  }
  /** Another place to stand, with its own ground and its own up. on: it goes where that place goes. */
  place(name, { on = null, x = 0, y = 0, z = 0, yaw = 0, pitch = 0, roll = 0 } = {}) {
    this.places.some((p) => p.name === name) && bad('place: there is already a place named "' + name + '"'), [x, y, z, yaw, pitch, roll].every(Number.isFinite) || bad("place: position and turn must be finite numbers");
    let place = new Place(name, on, this);
    return Object.assign(place.frame, { x, y, z, yaw, pitch, roll }), this.places.push(place), place;
  }
  sky(paint, { low = -0.35, high = 1.2, turn = 0, next = null, mix = 0 } = {}) {
    return this.dome = { paint, low, high, turn, next, mix };
  }
  /** The ground of a place under a point of the picture, in stage pixels. */
  pick(px, py, place = this.camera.on) {
    let { from, to } = this.ray(px, py, place);
    return place.land ? place.land.hit(from, to, 400) : null;
  }
  /** The nearest thing under a point of the picture, in any place. */
  find(px, py) {
    let best = null;
    this.look();
    for (let p of this.places) if (p.visible) {
      for (let f of p.parts.figures.values()) f.sync();
      let { from, to } = this.ray(px, py, p), found = hit(p, from, to, this.sights.get(p), this.camera.flat > 0, this.seconds);
      found && (!best || found.far < best.far) && (best = found);
    }
    return best;
  }
  /** Where a point of a place lands in stage pixels, or null behind the camera. */
  toScreen(at, place = this.camera.on) {
    this.look();
    let [x, y, w] = project(this.sights.get(place).view, at);
    return w <= 0 ? null : [(x / 2 + 0.5) * this.stage.width, (0.5 - y / 2) * this.stage.height];
  }
  ray(px, py, place) {
    this.look();
    let c = this.camera, { eye, forward, right, up } = this.world, t = c.flat ? c.flat / 2 : Math.tan(c.fov / 2), nx = (px / this.stage.width * 2 - 1) * t * (this.stage.width / this.stage.height), ny = (1 - py / this.stage.height * 2) * t, off = [0, 1, 2].map((i) => right[i] * nx + up[i] * ny), d = c.flat ? forward : forward.map((f, i) => f + off[i]), l = Math.hypot(...d);
    return { from: place.frame.toLocal(c.flat ? eye.map((v, i) => v + off[i]) : eye), to: place.frame.turnToLocal(d.map((v) => v / l)) };
  }
  eyeOn(place) {
    let s = this.sights.get(place);
    return this.camera.flat ? [s.eye[0] - s.forward[0] * 1e4, 0, s.eye[2] - s.forward[2] * 1e4] : s.eye;
  }
  repaint(place) {
    place.parts.whole && (place.parts.whole.key = "");
    for (let r of this.rings) r.key = "";
  }
  leave(place) {
    place === this && bad("remove: the first place stays with its space"), this.camera.on === place && bad('remove: the camera still stands on "' + place.name + '"'), this.free(place);
    let i = this.places.indexOf(place);
    i >= 0 && this.places.splice(i, 1);
  }
  free(place) {
    let gl = this.gl, { gpu, whole, batches, cards, sheets, ribbons, falls, ground } = place.parts;
    for (let m of [...batches, ...sheets, ...ribbons, ...falls, ...gpu ? [gpu] : []]) {
      m.vao && gl.deleteVertexArray(m.vao);
      for (let b of m.buffers) gl.deleteBuffer(b);
    }
    if (gpu) for (let t of [gpu.height, gpu.normal, gpu.trace]) gl.deleteTexture(t);
    whole?.texture && (gl.deleteTexture(whole.texture), gl.deleteFramebuffer(whole.frame));
    let used = new Set([...batches, ...cards, ...sheets, ...ribbons, ...falls].map((m) => m.paint).concat(ground ? [ground.paint, ...ground.cover ? [ground.cover] : []] : []));
    for (let p of used) {
      let t = this.textures.get(p);
      t && (gl.deleteTexture(t), this.textures.delete(p));
    }
    this.forget(place);
  }
  forget(place) {
    let { batches, sheets, ribbons, falls } = place.parts;
    for (let m of [...batches, ...sheets, ...ribbons, ...falls])
      m.vao = void 0, m.buffers = [];
    place.parts.gpu = place.parts.whole = null, place.trace && (place.trace.dirty = !0);
  }
  build() {
    let gl = this.gl, make = (name, vs, fs) => program(gl, name, vs, fs);
    this.programs = { ground: make("ground", GROUND_VS, GROUND_FS), marks: make("marks", COAT_VS, COAT_FS), field: make("field", FIELD_VS, FIELD_FS), card: make("card", CARD_VS, CARD_FS), sky: make("sky", SKY_VS, SKY_FS), sheet: make("sheet", SHEET_VS, SHEET_FS), ribbon: make("ribbon", RIBBON_VS, RIBBON_FS), fall: make("fall", FALL_VS, FALL_FS) };
    let mesh = (nx, ny) => {
      let uv = [], index = [];
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) uv.push(i / nx, j / ny);
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        let o = j * (nx + 1) + i;
        index.push(o, o + 1, o + nx + 1, o + 1, o + nx + 2, o + nx + 1);
      }
      let m = { buffers: [], count: 0 };
      return this.wire(m, [[new Float32Array(uv), [2]]], new Uint32Array(index)), { quad: m.buffers[0], index: m.buffers[1], count: m.count, vao: m.vao };
    };
    this.patch = mesh(1, 1), this.strip = mesh(1, 4);
    let height = this.data(gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, 2, 2, 0, gl.RED, gl.FLOAT, new Float32Array(4));
    let trace = this.data(gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    let grain = this.data(gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, TILE, TILE, 0, gl.RGBA, gl.UNSIGNED_BYTE, Uint8Array.from(tiles(), (v) => v * 255)), gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT), gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT), gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR), gl.generateMipmap(gl.TEXTURE_2D), this.blank = { height, trace, grain }, this.rings = this.rings.map(({ span, size }) => ({ span, size, key: "", at: [0, 0] }));
  }
  data(filter) {
    let gl = this.gl, t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0), gl.bindTexture(gl.TEXTURE_2D, t);
    for (let [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  }
  /** Vertex data for one mesh: interleaved floats, in attribute order. */
  wire(m, arrays, index) {
    let gl = this.gl, slot = 0;
    m.vao = gl.createVertexArray(), m.buffers = [], m.count = index.length, gl.bindVertexArray(m.vao);
    for (let [array, sizes] of arrays) {
      let buffer = gl.createBuffer(), stride = sizes.reduce((a, b) => a + b, 0) * 4, offset = 0;
      m.buffers.push(buffer), gl.bindBuffer(gl.ARRAY_BUFFER, buffer), gl.bufferData(gl.ARRAY_BUFFER, array, gl.STATIC_DRAW);
      for (let n of sizes)
        gl.enableVertexAttribArray(slot), gl.vertexAttribPointer(slot++, n, gl.FLOAT, !1, stride, offset), offset += n * 4;
    }
    let ib = gl.createBuffer();
    m.buffers.push(ib), gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib), gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW), gl.bindVertexArray(null);
  }
  /** The shared quad drawn many times, with one row of data for each copy. */
  copies(m, mesh, sizes, data) {
    let gl = this.gl, buffer = gl.createBuffer(), stride = sizes.reduce((a, b) => a + b, 0) * 4, offset = 0;
    m.vao = gl.createVertexArray(), m.buffers = [buffer], m.count = mesh.count, gl.bindVertexArray(m.vao), gl.bindBuffer(gl.ARRAY_BUFFER, mesh.quad), gl.enableVertexAttribArray(0), gl.vertexAttribPointer(0, 2, gl.FLOAT, !1, 0, 0), gl.bindBuffer(gl.ARRAY_BUFFER, buffer), typeof data == "number" ? gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW) : gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW), sizes.forEach((n, i) => {
      gl.enableVertexAttribArray(i + 1), gl.vertexAttribPointer(i + 1, n, gl.FLOAT, !1, stride, offset), gl.vertexAttribDivisor(i + 1, 1), offset += n * 4;
    }), gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.index), gl.bindVertexArray(null);
  }
  /** Bring a place's own data to the graphics card where it is missing or has changed. */
  refresh(place) {
    let gl = this.gl, l = place.land, parts = place.parts;
    if (l && !parts.gpu) {
      let uv = new Float32Array(l.nx * l.nz * 2), index = new Uint32Array((l.nx - 1) * (l.nz - 1) * 6);
      for (let j = 0, o = 0; j < l.nz; j++) for (let i = 0; i < l.nx; i++)
        uv[o++] = i / (l.nx - 1), uv[o++] = j / (l.nz - 1);
      for (let j = 0, o = 0; j < l.nz - 1; j++) for (let i = 0; i < l.nx - 1; i++) {
        let p = j * l.nx + i;
        index.set([p, p + l.nx, p + 1, p + 1, p + l.nx, p + l.nx + 1], o), o += 6;
      }
      parts.gpu = { buffers: [], count: 0, height: this.data(gl.NEAREST), normal: this.data(gl.LINEAR), trace: this.data(gl.LINEAR) }, this.wire(parts.gpu, [[uv, [2]]], index), l.dirty = place.trace.dirty = !0;
    }
    if (l?.dirty) {
      let slopes = new Uint8Array(l.nx * l.nz * 4);
      for (let j = 0, o = 0; j < l.nz; j++) for (let i = 0; i < l.nx; i++) {
        for (let v of l.slope(i, j)) slopes[o++] = v * 127.5 + 127.5;
        o++;
      }
      gl.activeTexture(gl.TEXTURE0), gl.bindTexture(gl.TEXTURE_2D, parts.gpu.height), gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, l.nx, l.nz, 0, gl.RED, gl.FLOAT, l.heights), gl.bindTexture(gl.TEXTURE_2D, parts.gpu.normal), gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, l.nx, l.nz, 0, gl.RGBA, gl.UNSIGNED_BYTE, slopes), l.dirty = !1;
    }
    place.trace?.dirty && (gl.activeTexture(gl.TEXTURE0), gl.bindTexture(gl.TEXTURE_2D, parts.gpu.trace), gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, place.trace.size, place.trace.size, 0, gl.RGBA, gl.UNSIGNED_BYTE, place.trace.pack()));
    for (let b of parts.batches) b.vao || this.copies(b, b.kind === "marks" ? this.patch : this.strip, [4, 4], b.data.byteLength);
    for (let f of parts.falls) f.vao || this.copies(f, this.patch, [4], f.seeds);
    for (let s of parts.sheets) if (!s.vao) {
      let index = new Uint32Array(s.nu * s.nv * 6);
      for (let j = 0, o = 0; j < s.nv; j++) for (let i = 0; i < s.nu; i++) {
        let p = j * (s.nu + 1) + i;
        index.set([p, p + s.nu + 1, p + 1, p + 1, p + s.nu + 1, p + s.nu + 2], o), o += 6;
      }
      this.wire(s, [[s.data, [2, 3]]], index);
    }
    for (let r of parts.ribbons) if (!r.vao) {
      let n = r.line.length / 4, data = new Float32Array(n * 16), index = new Uint32Array((n - 1) * 6), p = r.line;
      for (let i = 0; i < n; i++) for (let side of [0, 1]) {
        let a = Math.max(0, i - 1) * 4, b = Math.min(n - 1, i + 1) * 4, d = [0, 1, 2].map((c) => p[b + c] - p[a + c]), l2 = Math.hypot(...d) || 1;
        data.set([p[i * 4], p[i * 4 + 1], p[i * 4 + 2], side * 2 - 1, ...d.map((v) => v / l2), p[i * 4 + 3]], (i * 2 + side) * 8);
      }
      for (let i = 0; i < n - 1; i++) index.set([i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2], i * 6);
      this.wire(r, [[data, [4, 4]]], index);
    }
  }
  texture(p) {
    let t = this.textures.get(p);
    return t || (this.gl.activeTexture(this.gl.TEXTURE0), t = picture(this.gl, p.source), this.textures.set(p, t)), t;
  }
  bind(p, unit = 0) {
    let gl = this.gl, t = this.texture(p);
    gl.activeTexture(gl.TEXTURE0 + unit), gl.bindTexture(gl.TEXTURE_2D, t);
  }
  /** Work out what every place sees. The place under the camera uses its own numbers, so nothing on it shimmers when it moves. */
  look() {
    let c = this.camera, on = c.on, f = on.frame, aspect = this.stage.width / this.stage.height;
    c.settle();
    let own = viewProjection(c.eye, c.yaw, c.pitch, c.roll, c.fov, aspect, 0.15 * Math.min(1, c.size), 900, c.flat), b = basis(c.yaw, c.pitch, c.roll);
    this.world = { view: multiply(own, f.matrix(!0)), eye: f.toWorld(c.eye), forward: f.turnToWorld(b.forward), right: f.turnToWorld(b.right), up: f.turnToWorld(b.up), axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], origin: [0, 0, 0] }, this.sights.clear();
    for (let p of this.places) this.sights.set(p, p === on ? { view: own, eye: c.eye, forward: b.forward, axes: f.axes(), origin: f.origin() } : { view: multiply(this.world.view, p.frame.matrix()), eye: p.frame.toLocal(this.world.eye), forward: p.frame.turnToLocal(this.world.forward), axes: p.frame.axes(), origin: p.frame.origin() });
  }
  use(name, place, over = place) {
    let p = this.programs[name], gl = this.gl, h = this.air, c = this.camera, s = this.sights.get(place), l = over.land, gpu = over.parts.gpu, waves = new Float32Array(12), k = c.size;
    gl.useProgram(p.id), gl.uniformMatrix4fv(p.at("uView"), !1, s.view), gl.uniform3fv(p.at("uEye"), s.eye), gl.uniform4f(p.at("uBack"), -s.forward[0], -s.forward[1], -s.forward[2], c.flat ? 1 : 0), gl.uniform4f(p.at("uLevel"), s.axes[0][1], s.axes[1][1], s.axes[2][1], s.origin[1]), l?.swell.slice(0, 3).forEach((w, i) => waves.set([Math.cos(w.angle ?? 0) / w.length, Math.sin(w.angle ?? 0) / w.length, w.amount, w.phase ?? 0], i * 4)), gl.uniform4fv(p.at("uSwell"), waves), gl.uniform1f(p.at("uTime"), this.seconds), gl.uniform2f(p.at("uLand"), l?.width ?? 1, l?.depth ?? 1), gl.uniform2i(p.at("uGrid"), l?.nx ?? 2, l?.nz ?? 2), [gpu?.height ?? this.blank.height, gpu?.trace ?? this.blank.trace, this.blank.grain].forEach((t, i) => {
      gl.activeTexture(gl.TEXTURE1 + i), gl.bindTexture(gl.TEXTURE_2D, t);
    }), gl.uniform1i(p.at("uHeight"), 1), gl.uniform1i(p.at("uTrace"), 2), gl.uniform1i(p.at("uGrain"), 3), gl.uniform1i(p.at("uPaint"), 0), gl.uniform1i(p.at("uMap"), 0), gl.uniform1i(p.at("uCover"), 4), gl.uniform3fv(p.at("uHazeNear"), rgb(h.near)), gl.uniform3fv(p.at("uHazeFar"), rgb(h.far)), gl.uniform4f(p.at("uHaze"), h.start * k, h.reach * k, c.flat ? 0 : h.most, h.broken), gl.uniform4f(p.at("uLow"), h.low.density, h.low.level, h.low.thickness, c.flat ? 1e-3 : h.low.from * k), gl.uniform1f(p.at("uSize"), k), gl.uniform1f(p.at("uGrainSize"), this.grain * 1.1 * this.canvas.height / 1e3), gl.uniform1i(p.at("uMethod"), ["surface", "screen", "plain"].indexOf(this.method)), gl.uniform1i(p.at("uHasCover"), over.parts.ground?.cover ? 1 : 0);
    let at = new Float32Array(LAMPS * 4), color = new Float32Array(LAMPS * 4), z = place.asleep;
    return this.lights.forEach((lamp, i) => {
      at.set([...place.frame.toLocal(lamp.at), lamp.radius], i * 4), color.set([...lamp.color, lamp.amount], i * 4);
    }), gl.uniform3fv(p.at("uTone"), rgb(h.tone)), gl.uniform1i(p.at("uLamps"), this.lights.length), gl.uniform4fv(p.at("uLamp"), at), gl.uniform4fv(p.at("uLampColor"), color), gl.uniform4f(p.at("uSleep"), ...z ? rgb(z.color) : [1, 1, 1], z ? z.amount : 0), gl.uniform4f(p.at("uWake"), ...z ? z.from : [0, 0, 0], z ? z.awake : 0), p;
  }
  /** Draw the world now. Runs by itself on every stage render. */
  draw() {
    let gl = this.gl;
    if (this.disposed) throw new DaubwrightError("disposed", "this space has been disposed");
    if (gl.isContextLost()) return;
    this.auto && this.adapt(), this.look();
    let shown = this.places.filter((p) => p.visible), here = this.camera.on;
    this.lights = shown.flatMap((p) => p.parts.lamps.filter((l) => l.amount > 0).map((l) => ({ at: p.frame.toWorld([l.x, l.y + (p.land?.contains(l.x, l.z) ? p.land.at(l.x, l.z) : 0), l.z]), radius: l.radius, color: rgb(l.color), amount: Math.min(1, l.amount) }))).map((l) => ({ l, far: Math.hypot(...l.at.map((v, i) => v - this.world.eye[i])) - l.radius })).sort((a, b) => a.far - b.far).slice(0, LAMPS).map(({ l }) => l), this.stats.draws = this.stats.instances = this.stats.triangles = 0, this.stats.places = shown.length;
    for (let p of shown) {
      for (let f of p.parts.figures.values()) f.sync();
      this.refresh(p), p.land && this.near(p) && this.coat(p, p === here);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null), gl.viewport(0, 0, this.canvas.width, this.canvas.height), gl.clearColor(...this.background, 1), gl.depthMask(!0), gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT), gl.enable(gl.DEPTH_TEST), gl.depthFunc(gl.LEQUAL), gl.disable(gl.BLEND), gl.disable(gl.CULL_FACE);
    let count2 = (n, copies = 1) => {
      this.stats.draws++, this.stats.instances += copies, this.stats.triangles += n / 3 * copies;
    };
    for (let p of shown)
      p.land && this.near(p) && (this.drawGround(p, p === here, count2), this.drawFields(p, count2)), gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE), this.drawSurfaces(p, count2), gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    this.drawSky(count2), gl.enable(gl.BLEND), gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA), gl.depthMask(!1), this.drawCards(shown, count2), gl.depthMask(!0), gl.bindVertexArray(null);
    let hook = globalThis.__daubwright;
    hook && !this.sprite && hook.canvas === this.stage.canvas && (hook.canvas = this.canvas);
  }
  near(p) {
    let l = p.land;
    return this.seen(p, [0, l.middle, 0], Math.hypot(l.width, l.depth, l.tall) / 2 + 6, 900);
  }
  drawGround(place, here, count2) {
    let gl = this.gl, o = place.parts.ground, f = { ...FORM, ...o.form }, gpu = place.parts.gpu, p = this.use("ground", place), l = Math.hypot(...f.light), [near, mid] = here ? this.rings : [NOWHERE, NOWHERE], whole = place.parts.whole;
    gl.uniform3fv(p.at("uDeep"), rgb(f.deep)), gl.uniform3f(p.at("uLight"), f.light[0] / l, f.light[1] / l, f.light[2] / l), gl.uniform4f(p.at("uForm"), f.shade, f.edge, f.tooth, 0), o.cover && this.bind(o.cover, 4);
    for (let [unit, t, name] of [[0, whole.texture, "uMap"], [5, near.texture ?? whole.texture, "uNear"], [6, mid.texture ?? whole.texture, "uMid"], [7, gpu.normal, "uNormal"]])
      gl.activeTexture(gl.TEXTURE0 + unit), gl.bindTexture(gl.TEXTURE_2D, t), gl.uniform1i(p.at(name), unit);
    gl.uniform3f(p.at("uNearAt"), near.at[0], near.at[1], near.span), gl.uniform3f(p.at("uMidAt"), mid.at[0], mid.at[1], mid.span), gl.uniform1f(p.at("uWhole"), whole.span), gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE), gl.bindVertexArray(gpu.vao), gl.drawElements(gl.TRIANGLES, gpu.count, gl.UNSIGNED_INT, 0), gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE), count2(gpu.count);
  }
  drawFields(place, count2) {
    let gl = this.gl, list = place.parts.batches.filter((b) => b.kind === "field");
    if (!list.length) return;
    let p = this.use("field", place), mesh = this.strip;
    gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    for (let b of list) {
      let reach = this.camera.flat ? 1e6 : b.reach, n = 0;
      for (let cell of b.cells)
        this.seen(place, [cell.x, place.land.at(cell.x, cell.z), cell.z], CELL * 0.71 + b.tall + 3, reach) && (b.live.set(b.data.subarray(cell.from * 8, cell.to * 8), n * 8), n += cell.to - cell.from);
      n && (gl.bindBuffer(gl.ARRAY_BUFFER, b.buffers[0]), gl.bufferSubData(gl.ARRAY_BUFFER, 0, b.live, 0, n * 8), gl.uniform4f(p.at("uMove"), ...b.move), gl.uniform1f(p.at("uReach"), reach), gl.uniform1f(p.at("uStand"), b.stand), this.bind(b.paint), gl.bindVertexArray(b.vao), gl.drawElementsInstanced(gl.TRIANGLES, mesh.count, gl.UNSIGNED_INT, 0, n), count2(mesh.count, n));
    }
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
  }
  drawSurfaces(place, count2) {
    let gl = this.gl, { sheets, ribbons, falls } = place.parts;
    if (sheets.length) {
      let p = this.use("sheet", place);
      for (let s of sheets) {
        if (!s.visible || !this.seen(place, [s.x, s.y, s.z], s.reach, 900)) continue;
        let part = Object.assign(new Frame(), { x: s.x, y: s.y, z: s.z, yaw: s.yaw, pitch: s.pitch, roll: s.roll });
        gl.uniformMatrix4fv(p.at("uPart"), !1, part.matrix()), gl.uniform1f(p.at("uKeep"), s.haze), gl.uniform1i(p.at("uCutaway"), s.cutaway ? 1 : 0), this.bind(s.paint), gl.bindVertexArray(s.vao), gl.drawElements(gl.TRIANGLES, s.count, gl.UNSIGNED_INT, 0), count2(s.count);
      }
    }
    let lines = ribbons.filter((r) => r.visible && r.drawn > 0 && r.opacity > 0 && this.seen(place, r.middle, r.reach, 900));
    if (lines.length) {
      let p = this.use("ribbon", place);
      for (let r of lines)
        gl.uniform1f(p.at("uWidth"), r.width), gl.uniform1f(p.at("uRepeat"), r.repeat), gl.uniform1i(p.at("uFlat"), r.flat ? 1 : 0), gl.uniform1f(p.at("uDrawn"), r.drawn >= r.length ? r.length + 1 : r.drawn), gl.uniform1f(p.at("uOpacity"), r.opacity), this.bind(r.paint), gl.bindVertexArray(r.vao), gl.drawElements(gl.TRIANGLES, r.count, gl.UNSIGNED_INT, 0), count2(r.count);
    }
    let rain = falls.filter((f) => f.visible);
    if (rain.length) {
      let p = this.use("fall", place);
      for (let f of rain)
        gl.uniform3fv(p.at("uBox"), f.box), gl.uniform3fv(p.at("uSpeed"), f.speed), gl.uniform2f(p.at("uPiece"), f.size[0], f.size[1]), gl.uniform2f(p.at("uSpan"), place.land ? f.within : 1e6, place.land ? f.top : 1e6), this.bind(f.paint), gl.bindVertexArray(f.vao), gl.drawElementsInstanced(gl.TRIANGLES, f.count, gl.UNSIGNED_INT, 0, f.seeds.length / 4), count2(f.count, f.seeds.length / 4);
    }
  }
  drawSky(count2) {
    if (!this.dome) return;
    let gl = this.gl, p = this.programs.sky, d = this.dome, w = this.world, t = this.camera.flat ? 0 : Math.tan(this.camera.fov / 2);
    gl.useProgram(p.id), gl.uniform3fv(p.at("uRight"), w.right), gl.uniform3fv(p.at("uUp"), w.up), gl.uniform3fv(p.at("uForward"), w.forward), gl.uniform4f(p.at("uSky"), t * this.stage.width / this.stage.height, t, d.low, d.high), gl.uniform1f(p.at("uTurn"), d.turn / TAU), gl.uniform1f(p.at("uMix"), d.next ? d.mix : 0), gl.uniform1i(p.at("uPaint"), 0), gl.uniform1i(p.at("uNext"), 4), gl.uniform1i(p.at("uGrain"), 3), this.bind(d.next ?? d.paint, 4), this.bind(d.paint), gl.activeTexture(gl.TEXTURE3), gl.bindTexture(gl.TEXTURE_2D, this.blank.grain), gl.bindVertexArray(this.strip.vao), gl.drawArrays(gl.TRIANGLES, 0, 3), count2(3);
  }
  drawCards(shown, count2) {
    let gl = this.gl, list = [], here = this.camera.on;
    for (let place of shown) {
      let { eye, forward: f } = this.sights.get(place);
      for (let card of place.parts.cards) {
        if (!card.visible || card.opacity <= 0) continue;
        let { x, z, opacity } = card;
        if (card.range) {
          let speed = Math.hypot(...card.drift), t = ((this.seconds * speed / card.range + card.phase) % 1 + 1) % 1;
          speed && (x += card.drift[0] / speed * (t - 0.5) * card.range, z += card.drift[1] / speed * (t - 0.5) * card.range, opacity *= Math.min(1, Math.min(t, 1 - t) * 5));
        }
        let y = card.y + (place.land ? swellAt(place.land.swell, card.x, card.z) : 0);
        this.seen(place, [x, y + card.h * 0.5, z], Math.hypot(card.w, card.h), 900) && list.push({ place, card, x, y, z, opacity, far: (x - eye[0]) * f[0] + (y - eye[1]) * f[1] + (z - eye[2]) * f[2] });
      }
    }
    list.sort((a, b) => b.far - a.far || a.card.order - b.card.order);
    let last = null, p;
    for (let { place, card, x, y, z, opacity } of list) {
      if (place !== last) {
        let over = place.land || !here.land || !here.visible ? place : here;
        p = this.use("card", place, over), last = place, gl.bindVertexArray(this.strip.vao), gl.uniformMatrix4fv(p.at("uToLand"), !1, multiply(over.frame.matrix(!0), place.frame.matrix())), gl.uniform1i(p.at("uSame"), over === place ? 1 : 0);
      }
      gl.uniform4f(p.at("uPlace"), x, y, z, card.turn), gl.uniform4f(p.at("uBox"), card.w, card.h, card.box[0], card.box[1]), gl.uniform1f(p.at("uYaw"), card.yaw === "camera" ? 0 : card.yaw), gl.uniform1i(p.at("uFacing"), card.yaw === "camera" ? 1 : 0), gl.uniform1i(p.at("uFlip"), card.flip ? 1 : 0), gl.uniform1f(p.at("uSway"), card.sway), gl.uniform1f(p.at("uStand"), card.stand), gl.uniform4f(p.at("uLook"), opacity, card.soft, card.haze, Math.max(1, card.w / 6)), this.bind(card.paint), gl.drawElements(gl.TRIANGLES, this.strip.count, gl.UNSIGNED_INT, 0), count2(this.strip.count);
    }
  }
  /** Lay every mark into the ground pictures that moved. Squares move in whole steps of texels, so repainting one changes nothing on the ground. */
  coat(place, here) {
    let gl = this.gl, l = place.land, parts = place.parts, { eye, forward } = this.sights.get(place), flat = Math.hypot(forward[0], forward[2]) || 1, p = this.programs.marks, span = Math.max(l.width, l.depth);
    parts.whole ??= { span, size: Math.min(COAT, 2 ** Math.ceil(Math.log2(span * 40))), key: "", at: [0, 0] };
    let zoom = 2 ** Math.round(Math.log2(this.camera.flat ? Math.max(0.25, this.camera.flat / 12) : this.camera.size)), mid = this.camera.flat && here ? this.pick(this.stage.width / 2, this.stage.height / 2, place) : null;
    [parts.whole, ...here ? this.rings : []].forEach((ring, i) => {
      i && (ring.span = [14, 44][i - 1] * zoom);
      let step = ring.span / 8, ahead = ring.span * 0.3, at = i ? mid ? [Math.round(mid[0] / step) * step, Math.round(mid[2] / step) * step] : [Math.round((eye[0] + forward[0] / flat * ahead) / step) * step, Math.round((eye[2] + forward[2] / flat * ahead) / step) * step] : [0, 0], key = [place.id, ring.span, ...at].join();
      if (ring.key === key) return;
      ring.texture || this.canvasOf(ring), ring.key = key, ring.at = at, this.stats.coats++;
      let half = ring.span / 2, marks = parts.batches.filter((b) => b.kind === "marks"), first = marks[0]?.vao ?? this.patch.vao;
      gl.bindFramebuffer(gl.FRAMEBUFFER, ring.frame), gl.viewport(0, 0, ring.size, ring.size), gl.disable(gl.DEPTH_TEST), gl.clearColor(0, 0, 0, 0), gl.clear(gl.COLOR_BUFFER_BIT), gl.useProgram(p.id), gl.uniform1i(p.at("uPaint"), 0), gl.uniform3f(p.at("uAt"), at[0], at[1], ring.span), gl.uniform2f(p.at("uLand"), l.width, l.depth), gl.enable(gl.BLEND), gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA), gl.activeTexture(gl.TEXTURE3), gl.bindTexture(gl.TEXTURE_2D, this.blank.grain), gl.uniform1i(p.at("uGrain"), 3), gl.uniform1f(p.at("uRagged"), parts.ground.ragged ?? 0.45), gl.uniform1i(p.at("uBase"), 1), this.bind(parts.ground.paint), gl.bindVertexArray(first), gl.drawElementsInstanced(gl.TRIANGLES, this.patch.count, gl.UNSIGNED_INT, 0, 1), gl.uniform1i(p.at("uBase"), 0), gl.blendFuncSeparate(gl.DST_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
      for (let b of marks) {
        let n = 0;
        for (let cell of b.cells) Math.max(Math.abs(cell.x - at[0]), Math.abs(cell.z - at[1])) < half + CELL / 2 + b.tall && (b.live.set(b.data.subarray(cell.from * 8, cell.to * 8), n * 8), n += cell.to - cell.from);
        n && (gl.bindBuffer(gl.ARRAY_BUFFER, b.buffers[0]), gl.bufferSubData(gl.ARRAY_BUFFER, 0, b.live, 0, n * 8), this.bind(b.paint), gl.bindVertexArray(b.vao), gl.drawElementsInstanced(gl.TRIANGLES, this.patch.count, gl.UNSIGNED_INT, 0, n));
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null), gl.activeTexture(gl.TEXTURE0), gl.bindTexture(gl.TEXTURE_2D, ring.texture), gl.generateMipmap(gl.TEXTURE_2D);
    });
  }
  canvasOf(ring) {
    let gl = this.gl, aniso = gl.getExtension("EXT_texture_filter_anisotropic");
    ring.texture = this.data(gl.LINEAR), ring.frame = gl.createFramebuffer(), gl.texStorage2D(gl.TEXTURE_2D, Math.log2(ring.size) + 1, gl.RGBA8, ring.size, ring.size), gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR), aniso && gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT))), gl.bindFramebuffer(gl.FRAMEBUFFER, ring.frame), gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, ring.texture, 0);
  }
  seen(place, at, radius, reach) {
    let c = this.camera, { eye, forward: f } = this.sights.get(place), dx = at[0] - eye[0], dy = at[1] - eye[1], dz = at[2] - eye[2], wide = Math.hypot(1, this.stage.width / this.stage.height);
    if (Math.hypot(dx, dz) > reach + radius) return !1;
    let along = dx * f[0] + dy * f[1] + dz * f[2], off = Math.sqrt(Math.max(0, dx * dx + dy * dy + dz * dz - along * along));
    if (c.flat) return along > -radius && off < c.flat / 2 * wide + radius;
    let half = Math.atan(Math.tan(c.fov / 2) * wide);
    return along > -radius && off * Math.cos(half) - along * Math.sin(half) < radius;
  }
  setQuality(q) {
    this.stats.quality = Math.max(0.4, Math.min(1, q)), this.canvas.width = Math.round(this.stage.width * this.stage.scale * this.stats.quality), this.canvas.height = Math.round(this.stage.height * this.stage.scale * this.stats.quality);
  }
  /** Trade sharpness for a steady frame rate: step the resolution down after a second of slow frames. */
  adapt() {
    let now = performance.now(), gap = now - this.lastDraw;
    this.lastDraw = now, !(gap > 250) && (this.slow = Math.max(0, this.slow + (gap > 21 ? gap : -gap * 0.5)), this.slow > 1e3 && this.stats.quality > 0.5 && (this.setQuality(this.stats.quality - 0.15), this.slow = 0));
  }
  mount() {
    let under = this.stage.canvas;
    if (this.watcher || !(under instanceof HTMLCanvasElement) || !under.isConnected) return;
    let fit = () => Object.assign(this.canvas.style, { position: "absolute", left: under.offsetLeft + "px", top: under.offsetTop + "px", width: under.offsetWidth + "px", height: under.offsetHeight + "px", pointerEvents: "none" });
    under.after(this.canvas), fit(), this.watcher = new ResizeObserver(fit), this.watcher.observe(under), this.watcher.observe(document.documentElement);
  }
  dispose() {
    this.disposed || (this.disposed = !0, this.watcher?.disconnect(), this.canvas.remove(), this.gl.getExtension("WEBGL_lose_context")?.loseContext());
  }
};
export {
  cameraPath,
  createSpace,
  poseAt,
  replay
};
