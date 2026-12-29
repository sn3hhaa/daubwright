import { bad } from "../errors.ts";
import { basis, clamp, lerp, smooth, turnTo, type Vec3 } from "./math.ts";
import type { Place } from "../../../skills/daubwright/assets/engine/space-api.d.ts";

export interface CameraKey { at: number; eye: Vec3; target: Vec3; fov?: number; roll?: number; cut?: boolean }

export class SpaceCamera {
  x = 0; y = 2; z = 8; yaw = 0; pitch = 0; roll = 0;
  /** Vertical field of view in radians. */
  fov = 0.8;
  /** Above 0 the view is parallel, as in isometric pictures, and shows this many metres from top to bottom. */
  flat = 0;
  /** The place it stands on. Its x, y, z, yaw and pitch are that place's own, and it goes where the place goes. */
  on: Place;
  /** The visitor's size. 0.1 brings air and camera distances down to a tenth. */
  size = 1;
  /** The eye is kept at least this far above the ground. 0 turns the check off. */
  clearance = 0.5;
  /** The point follow looks at, and whether the view is still turning upright after board. */
  private aim: Vec3 | null = null;
  private turning = false;
  constructor(on: Place) { this.on = on; }
  /** Step on to another place without a jump. While follow runs, the view then swings over until that place's up is up. */
  board(place: Place): this {
    if (place === this.on) return this;
    const from = this.on.frame, to = place.frame, turn = (v: Vec3) => to.turnToLocal(from.turnToWorld(v)), carry = (p: Vec3) => to.toLocal(from.toWorld(p)), b = basis(this.yaw, this.pitch, this.roll);
    [this.x, this.y, this.z] = carry(this.eye); this.aim &&= carry(this.aim);
    this.face(turn(b.forward), turn(b.up)); this.on = place; this.turning = Math.abs(this.roll) > 0.002;
    return this;
  }
  private face(f: Vec3, up: Vec3): void {
    this.yaw = Math.atan2(f[0], -f[2]); this.pitch = Math.asin(clamp(f[1], -1, 1));
    const level = basis(this.yaw, this.pitch);
    this.roll = Math.atan2(dot(up, level.right), dot(up, level.up));
  }
  get eye(): Vec3 { return [this.x, this.y, this.z]; }
  get forward(): Vec3 { return basis(this.yaw, this.pitch).forward; }
  place(eye: Vec3, target: Vec3): this { this.turning = false; this.aim = null; return this.look(eye, target); }
  private look(eye: Vec3, target: Vec3): this {
    [this.x, this.y, this.z] = eye;
    const dx = target[0] - eye[0], dy = target[1] - eye[1], dz = target[2] - eye[2];
    this.yaw = Math.atan2(dx, -dz); this.pitch = Math.atan2(dy, Math.hypot(dx, dz));
    return this;
  }
  /** Look down on a point from a corner, without perspective. span is how many metres fit from top to bottom. */
  isometric(target: Vec3, { span = 12, yaw = Math.PI / 4, pitch = -Math.atan(Math.SQRT1_2), distance = 60 }: { span?: number; yaw?: number; pitch?: number; distance?: number } = {}): this {
    if (![span, yaw, pitch, distance].every(Number.isFinite) || span <= 0 || distance <= 0) bad("isometric: span and distance must be above 0");
    const f = basis(yaw, pitch).forward;
    this.flat = span; this.roll = 0;
    return this.place([target[0] - f[0] * distance, target[1] - f[1] * distance, target[2] - f[2] * distance], target);
  }
  /** Trail behind a point. Call once per fixed step; ease is the share of the gap closed per step. */
  follow(at: Vec3, { distance = 6, height = 2.4, yaw = this.yaw, lift = 1, ease = 0.08 }: { distance?: number; height?: number; yaw?: number; lift?: number; ease?: number } = {}): this {
    const s = this.size, k = clamp(ease * 1.5), target: Vec3 = [at[0], at[1] + lift * s, at[2]], behind = (turn: number): Vec3 => [at[0] - Math.sin(turn) * distance * s, at[1] + height * s, at[2] + Math.cos(turn) * distance * s];
    if (this.turning) return this.swing(behind(yaw), target, clamp(ease));
    const want = behind(this.yaw + turnTo(this.yaw, yaw) * clamp(ease));
    this.aim = target;
    return this.look([lerp(this.x, want[0], k), lerp(this.y, want[1], clamp(ease)), lerp(this.z, want[2], k)], target);
  }
  /** Turn the whole view about the point it looks at, nose down over an edge, so it goes round the ground and never through it. */
  private swing(eye: Vec3, target: Vec3, ease: number): this {
    const from = basis(this.yaw, this.pitch, this.roll), old = this.aim ?? target, held = Math.hypot(this.x - old[0], this.y - old[1], this.z - old[2]), far = Math.hypot(eye[0] - target[0], eye[1] - target[1], eye[2] - target[2]);
    const goal = new SpaceCamera(this.on).look(eye, target), to = basis(goal.yaw, goal.pitch);
    // The one turn that takes this view to that one, as an axis and an angle.
    const pairs = [[from.right, to.right], [from.up, to.up], [from.forward, to.forward]] as const, m = (r: number, c: number) => pairs.reduce((sum, [a, b]) => sum + b[r]! * a[c]!, 0);
    let angle = Math.acos(clamp((m(0, 0) + m(1, 1) + m(2, 2) - 1) / 2, -1, 1)), axis: Vec3 = [m(2, 1) - m(1, 2), m(0, 2) - m(2, 0), m(1, 0) - m(0, 1)];
    const long = Math.hypot(...axis), down: Vec3 = [-from.right[0], -from.right[1], -from.right[2]];
    if (long > 1e-3) axis = axis.map((v) => v / long) as Vec3; else if (angle > 1) axis = down;
    if (angle > 2.4 && dot(axis, down) < 0) { axis = axis.map((v) => -v) as Vec3; angle = Math.PI * 2 - angle; }
    if (angle < 0.02) { this.turning = false; this.roll = 0; this.aim = target; return this.look(eye, target); }
    const step = Math.min(angle, Math.max(0.015, angle * ease)), c = Math.cos(step), s = Math.sin(step);
    const turn = (v: Vec3): Vec3 => { const d = dot(axis, v) * (1 - c), x: Vec3 = [axis[1] * v[2] - axis[2] * v[1], axis[2] * v[0] - axis[0] * v[2], axis[0] * v[1] - axis[1] * v[0]]; return [0, 1, 2].map((i) => v[i]! * c + x[i]! * s + axis[i]! * d) as Vec3; };
    const f = turn(from.forward), share = step / angle, d = lerp(held, far, share);
    this.aim = old.map((v, i) => lerp(v, target[i]!, share)) as Vec3; this.face(f, turn(from.up));
    [this.x, this.y, this.z] = this.aim.map((v, i) => v - f[i]! * d) as Vec3;
    return this;
  }
  settle(): void { const { land } = this.on; if (land && !this.turning && !this.flat && !this.roll && this.clearance > 0 && land.contains(this.x, this.z)) this.y = Math.max(this.y, land.at(this.x, this.z) + this.clearance * this.size); }
}
const dot = (p: Vec3, q: Vec3): number => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];

/** A camera move as a pure function of seconds, for loops and films. A key with cut starts a new shot. */
export function cameraPath(keys: readonly CameraKey[]): (camera: SpaceCamera, seconds: number) => void {
  if (!keys.length) bad("cameraPath: needs at least one key");
  keys.forEach((k, i) => { if (!Number.isFinite(k.at) || (i && k.at <= keys[i - 1].at)) bad("cameraPath: key times must rise"); });
  return (camera, seconds) => {
    let i = 0;
    while (i < keys.length - 1 && keys[i + 1].at <= seconds) i++;
    const a = keys[i], next = keys[i + 1], hold = !next || next.cut || seconds <= a.at;
    if (hold) { camera.place(a.eye, a.target); camera.fov = a.fov ?? 0.8; camera.roll = a.roll ?? 0; return; }
    const before = i > 0 && !a.cut ? keys[i - 1] : null, after = keys[i + 2] && !keys[i + 2].cut ? keys[i + 2] : null, span = next.at - a.at, t = (seconds - a.at) / span;
    const bend = (pick: (k: CameraKey) => Vec3): Vec3 => [0, 1, 2].map((c) => {
      const p = pick(a)[c], q = pick(next)[c], m0 = before ? ((q - pick(before)[c]) / (next.at - before.at)) * span : 0, m1 = after ? ((pick(after)[c] - p) / (after.at - a.at)) * span : 0, t2 = t * t, t3 = t2 * t;
      return p * (2 * t3 - 3 * t2 + 1) + m0 * (t3 - 2 * t2 + t) + q * (3 * t2 - 2 * t3) + m1 * (t3 - t2);
    }) as Vec3;
    camera.place(bend((k) => k.eye), bend((k) => k.target));
    camera.fov = lerp(a.fov ?? 0.8, next.fov ?? 0.8, smooth(0, 1, t)); camera.roll = lerp(a.roll ?? 0, next.roll ?? 0, smooth(0, 1, t));
  };
}

/** Runs a fixed-step scene to any moment, so a film frame is the same however it was reached. */
export function replay({ fps = 60, reset, step }: { fps?: number; reset: () => void; step: (dt: number, tick: number) => void }): (seconds: number) => void {
  let done = -1;
  return (seconds) => {
    const want = Math.max(0, Math.round(seconds * fps));
    if (done < 0 || want < done) { reset(); done = 0; }
    while (done < want) step(1 / fps, done++);
  };
}
