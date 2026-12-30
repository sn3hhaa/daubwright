import { cycle, mixPoses, personRig, puppet, reach, solve, stepPose, type PersonJoint, type Pose } from "../../src/motion/index.ts";
import type { Layer, PoseSheet, Seed } from "../../src/types.ts";
import { blob, curve, ellipse, limb } from "../../src/index.ts";
import { coral, cream, line } from "./hand.ts";

type Studio = { readonly scale: number; layer(options: { w: number; h: number; seed?: Seed }): Layer };
type Hex = `#${string}`;

/** A lantern keeper who walks, stands, jumps and lifts her lantern. */
export function keeper(stage: Studio, lit = false, tick = 1): { sheet: PoseSheet; clips: Record<"walk" | "stand" | "jump" | "raise" | "hold", { poses: string[]; holds: number | number[]; repeat?: boolean }>; stride: number; lamp: readonly [number, number] } {
  const box = { w: 250, h: 270 }, x = 115, y = 250, p = personRig({ x, y, height: 178, heads: 4.1 }), j = p.rig.joints, t = p.rig.tips, H = 178 / 4.1;
  const skin: Hex[] = ["#a5673f", "#bf8258"], coat: Hex[] = ["#c8dbdd", "#dde8ea", "#eef2ec"], boots: Hex[] = ["#8a3f4f", "#b3525a"], hair: Hex[] = ["#33264d", "#4a3560"], trousers: Hex[] = ["#4d5b8c", "#6373a3"];
  const [nx, ny] = j.head.at, hy = j.hips.at[1], sy = j.armNear.at[1];
  const cloak = blob([[nx - 14, ny + 1], [nx + 13, ny + 1], [nx + 25, sy + 14], [nx + 27, hy - 12], [nx + 36, hy + 26, 1], [nx + 8, hy + 31], [nx - 14, hy + 28], [nx - 36, hy + 24, 1], [nx - 27, hy - 12], [nx - 24, sy + 14]]);
  const face = blob([[nx - 20, ny - H * 0.55], [nx - 2, ny - H * 0.98], [nx + 19, ny - H * 0.82], [nx + 23, ny - H * 0.48], [nx + 26, ny - H * 0.36], [nx + 21, ny - H * 0.28], [nx + 15, ny - H * 0.04], [nx - 3, ny + 1], [nx - 18, ny - H * 0.2]]);
  const bob = blob([[nx + 20, ny - H * 0.86, 1], [nx + 5, ny - H * 1.12], [nx - 20, ny - H * 1.06], [nx - 34, ny - H * 0.66], [nx - 32, ny - H * 0.18], [nx - 25, ny + 5, 1], [nx - 8, ny - 1], [nx - 4, ny - H * 0.34], [nx - 1, ny - H * 0.62], [nx + 10, ny - H * 0.76]]);
  const scarf = limb([[nx - 17, ny + 1], [nx, ny + 8], [nx + 17, ny + 1]], [15, 18, 14]), end = limb([[nx - 13, ny + 4], [nx - 32, ny + 12], [nx - 52, ny + 8]], [12, 15, 17], { cap: 0.1 });
  const limbOf = (a: PersonJoint, b: PersonJoint, wide: number, narrow: number) => limb([j[a].at, j[b].at, t[b]], [wide, (wide + narrow) / 2, narrow]);
  const arms = { far: limbOf("armFar", "handFar", 19, 14), near: limbOf("armNear", "handNear", 21, 15) }, legs = { far: limbOf("thighFar", "shinFar", 22, 17), near: limbOf("thighNear", "shinNear", 23, 18) };
  const boot = (s: "Near" | "Far") => { const [ax, ay] = j[`foot${s}`].at; return blob([[ax - 11, ay - 17, 1], [ax + 11, ay - 17, 1], [ax + 11, ay - 2], [ax + 24, ay + 2], [ax + 24, ay + 9, 1], [ax - 12, ay + 9, 1]]); }, hand = (s: "Near" | "Far") => ellipse(t[`hand${s}`][0], t[`hand${s}`][1] + 3, 8, 9);
  const carry = (pose: Pose<PersonJoint>): Pose<PersonJoint> => { const at = solve(p.rig, pose).joint("armNear"); return reach(p.rig, pose, ["armNear", "handNear"], [at[0] + 25, at[1] + 41], 1); };
  const lift = (k: number): Pose<PersonJoint> => { const pose: Pose<PersonJoint> = { chest: -0.06 * k, head: -0.16 * k, armFar: -0.1 }; return reach(p.rig, pose, ["armNear", "handNear"], [nx + 24 + 24 * k, sy + 41 - 52 * k], 1); };
  const walk = cycle("walk", 8, tick, (f) => carry(stepPose(p.rig, p.walk, f))), up = Object.fromEntries([0, 0.12, 0.5, 0.86, 1.07, 1].map((k, i) => ["raise" + i, lift(k)])), leap = carry(mixPoses(stepPose(p.rig, p.run, 0.86), { hips: { y: -4 }, chest: 0.05 }, 0.25));
  const sheet = puppet<PersonJoint, string, string>(stage, {
    rig: p.rig, box, anchor: [x, y], seed: "keeper", poses: { ...walk.poses, ...up, breathe: { ...lift(0), chest: { y: 1.5, rotate: 0.01 } }, leap },
    parts: {
      armFar: { bones: ["armFar", "handFar"], fill: (s) => { s.wash(hand("Far"), { color: skin, opacity: 1, seed: "handF" }); s.wash(arms.far, { color: ["#9fb4c4", "#b4c5d0"], opacity: 1, seed: "armF" }); s.hatch(arms.far, { within: arms.far, color: "#2364ac", width: 3.5, spacing: 6, angle: -1, pressure: 0.55, seed: "armFs" }); } },
      legFar: { bones: ["thighFar", "shinFar"], fill: (s) => { s.wash(legs.far, { color: ["#3a4675", "#4d5b8c"], opacity: 1, seed: "legF" }); } }, bootFar: { bones: ["footFar"], fill: (s) => { s.wash(boot("Far"), { color: ["#6b2f45", "#8a3f4f"], opacity: 1, seed: "bootF" }); } },
      legNear: { bones: ["thighNear", "shinNear"], fill: (s) => { s.wash(legs.near, { color: trousers, opacity: 1, pooling: 0.3, seed: "legN" }); } }, bootNear: { bones: ["footNear"], fill: (s) => { s.wash(boot("Near"), { color: boots, opacity: 1, pooling: 0.3, seed: "bootN" }); } },
      cloak: { bones: ["hips", "chest"], stiffness: 2, fill: (s) => { s.wash(cloak, { color: coat, opacity: 1, patches: 0.4, mottle: 1, pooling: 0.35, seed: "coat" }); s.hatch(blob([[nx - 26, hy + 18], [nx - 22, sy + 20], [nx - 10, sy + 40], [nx - 12, hy + 24]]), { within: cloak, color: "#2364ac", width: 3.5, spacing: 7, angle: -1, pressure: 0.52, seed: "fold" }); s.hatch(blob([[nx + 6, sy + 4], [nx + 20, sy + 14], [nx + 20, hy], [nx + 10, hy]]), { within: cloak, color: cream, width: 5, spacing: 6, angle: 1.3, pressure: 0.7, seed: "light" }); } },
      end: { bones: ["chest"], fill: (s) => { s.wash(end, { color: [coral, "#f89381"], opacity: 1, seed: "end" }); } },
      head: { bones: ["head"], fill: (s) => { s.wash(face, { color: skin, opacity: 1, pooling: 0.2, seed: "face" }); s.hatch(ellipse(nx + 10, ny - H * 0.24, 6, 4.5), { color: "#e8505a", width: 3, spacing: 3, angle: 0.3, pressure: 0.8, seed: "cheek" }); s.wash(bob, { color: hair, opacity: 1, patches: 0.4, pooling: 0.3, seed: "hair" }); s.hatch(blob([[nx - 26, ny - H * 0.7], [nx - 6, ny - H * 1.02], [nx + 4, ny - H * 0.9], [nx - 16, ny - H * 0.5]]), { within: bob, color: "#8f86c0", width: 3, spacing: 7, angle: -0.7, pressure: 0.6, seed: "shine" }); } },
      scarf: { bones: ["chest"], fill: (s) => { s.wash(scarf, { color: [coral, "#f89381", "#f7a583"], opacity: 1, pooling: 0.3, seed: "scarf" }); } },
      armNear: { bones: ["armNear", "handNear"], fill: (s) => { s.wash(hand("Near"), { color: skin, opacity: 1, seed: "handN" }); s.wash(arms.near, { color: coat, opacity: 1, pooling: 0.4, seed: "armN" }); } },
    },
    ink(s, on, solved) {
      const o = { color: line, slip: 1.4, wobble: 1.4, breaks: 0.1, overshoot: 7, vary: 1.5, tooth: 0.32 } as const, body = on("cloak", cloak), arm = on("armNear", arms.near), wrap = on("scarf", scarf), curls = on("head", bob), near = on("legNear", legs.near);
      const [ax, ay] = solved.tip("handNear"), lamp = blob([[ax - 9, ay + 17, 1], [ax + 9, ay + 17, 1], [ax + 13, ay + 28], [ax + 10, ay + 41, 1], [ax - 10, ay + 41, 1], [ax - 13, ay + 28]]);
      s.contour([on("legFar", legs.far), on("bootFar", boot("Far"))], { ...o, width: 2.2, without: [body, near, on("bootNear", boot("Near"))], seed: "lf" }); s.contour(on("armFar", arms.far), { ...o, width: 2.2, without: [body, arm], seed: "af" });
      s.contour(near, { ...o, width: 2.5, without: [body, on("bootNear", boot("Near"))], seed: "ln" }); s.contour(on("bootNear", boot("Near")), { ...o, width: 2.5, seed: "bn" }); s.contour(on("end", end), { ...o, width: 2.3, without: [wrap, curls], seed: "en" });
      s.contour(body, { ...o, width: 2.7, without: [arm, wrap], seed: "co" }); s.contour(on("head", face), { ...o, width: 2.4, without: [curls, wrap], seed: "fa" }); s.contour(curls, { ...o, width: 2.5, without: wrap, seed: "ha" }); s.contour(wrap, { ...o, width: 2.4, seed: "sc" });
      s.wash(lamp, { color: lit ? ["#ffb84f", "#ffe08a", "#fff3c8"] : ["#8f9ab5", "#b9c3d3"], opacity: 1, seed: "lamp" }); s.stroke(curve([[ax - 8, ay + 17], [ax, ay + 5], [ax + 8, ay + 17]]), { color: line, width: 2.2, tooth: 0.1, seed: "handle" }); s.contour(lamp, { ...o, width: 2.4, seed: "lampline" });
      s.contour(arm, { ...o, width: 2.6, without: on("armNear", hand("Near")), seed: "an" });
      const [ex, ey] = on("head", { closed: false, pts: [[nx + 14, ny - H * 0.46], [nx + 15, ny - H * 0.42]] }).pts[0]!; s.dabs([[ex, ey]], { color: "#2b2540", size: 5.5, tooth: 0, seed: "eye" }); s.stroke(on("head", curve([[nx + 12, ny - H * 0.13], [nx + 16, ny - H * 0.11], [nx + 19, ny - H * 0.15]])), { color: "#5b2438", width: 2, tooth: 0.1, seed: "mouth" }); s.stroke(on("head", curve([[nx + 9, ny - H * 0.6], [nx + 14, ny - H * 0.64], [nx + 19, ny - H * 0.61]])), { color: "#33264d", width: 2.2, tooth: 0.1, seed: "brow" });
    },
  });
  const top = solve(p.rig, lift(1)).tip("handNear");
  return { sheet, stride: p.walk.stride / p.walk.planted!, lamp: [top[0] - x, top[1] + 30 - y], clips: { walk: walk.clip, stand: { poses: ["raise0", "breathe"], holds: 9 * tick, repeat: true }, jump: { poses: ["leap"], holds: 1 }, raise: { poses: ["raise0", "raise1", "raise2", "raise3", "raise4", "raise5"], holds: [1, 3, 1, 1, 2, 1].map((h) => h * tick) }, hold: { poses: ["raise5"], holds: 1 } } };
}
