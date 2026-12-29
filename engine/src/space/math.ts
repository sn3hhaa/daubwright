export type Vec3 = [number, number, number];
export const TAU = Math.PI * 2;
export const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number): number => { const t = clamp((v - a) / (b - a || 1e-9)); return t * t * (3 - 2 * t); };
/** Shortest signed turn from a to b, in radians. */
export const turnTo = (a: number, b: number): number => { const d = (((b - a) % TAU) + TAU) % TAU; return d > Math.PI ? d - TAU : d; };

export function rng(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Column-major view-projection. Yaw 0 looks along -z and positive yaw turns right; positive pitch looks up. */
export function viewProjection(eye: Vec3, yaw: number, pitch: number, roll: number, fov: number, aspect: number, near: number, far: number, flat = 0): Float32Array<ArrayBuffer> {
  const { right, up, forward } = basis(yaw, pitch, roll), f = 1 / Math.tan(fov / 2), g = f / aspect, a = (far + near) / (near - far), b = (2 * far * near) / (near - far);
  const dot = (v: Vec3) => v[0] * eye[0] + v[1] * eye[1] + v[2] * eye[2];
  const out = new Float32Array(16);
  if (flat) {
    // Parallel: flat metres fill the picture from top to bottom at any distance.
    const h = 2 / flat, w = h / aspect, d = 2 / (far - near);
    for (let i = 0; i < 3; i++) { out[i * 4] = right[i] * w; out[i * 4 + 1] = up[i] * h; out[i * 4 + 2] = forward[i] * d; }
    out[12] = -dot(right) * w; out[13] = -dot(up) * h; out[14] = -dot(forward) * d - (far + near) / (far - near); out[15] = 1;
    return out;
  }
  for (let i = 0; i < 3; i++) { out[i * 4] = right[i] * g; out[i * 4 + 1] = up[i] * f; out[i * 4 + 2] = -forward[i] * a; out[i * 4 + 3] = forward[i]; }
  out[12] = -dot(right) * g; out[13] = -dot(up) * f; out[14] = dot(forward) * a + b; out[15] = -dot(forward);
  return out;
}

export function basis(yaw: number, pitch: number, roll = 0): { right: Vec3; up: Vec3; forward: Vec3 } {
  const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
  const forward: Vec3 = [sy * cp, sp, -cy * cp], r: Vec3 = [cy, 0, sy], u: Vec3 = [-sy * sp, cp, cy * sp];
  return { forward, right: [r[0] * cr - u[0] * sr, r[1] * cr - u[1] * sr, r[2] * cr - u[2] * sr], up: [u[0] * cr + r[0] * sr, u[1] * cr + r[1] * sr, u[2] * cr + r[2] * sr] };
}

export function project(m: Float32Array, p: readonly number[]): [number, number, number] {
  const w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
  return [(m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w, (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w, w];
}
