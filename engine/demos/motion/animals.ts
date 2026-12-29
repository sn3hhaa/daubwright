import { birdRig, cycle, mixPoses, personRig, puppet, quadrupedRig, reach, solve, stepPose, type PersonJoint, type Pose } from "../../src/motion/index.ts";
import type { Layer, PoseSheet, Seed, Shape, Surface } from "../../src/types.ts";
import { blob, curve, ellipse, limb } from "../../src/index.ts";
import { coral, cream, line } from "./hand.ts";

type Studio = { readonly scale: number; layer(options: { w: number; h: number; seed?: Seed }): Layer };
type Hex = `#${string}`;

/** A fox that trots and gallops. */
export function fox(stage: Studio, holds = 1, bare?: { steps: number; angle?: number }): { sheet: PoseSheet; clips: Record<"trot", { poses: string[]; holds: number; repeat: true }>; stride: number } {
  const box = { w: 430, h: 270 }, q = quadrupedRig({ x: 235, y: 235, height: 128, length: 138, legs: 0.52, neck: 0.36, neckAngle: -0.75, head: 0.4, tail: 0.95, far: 0.09 }), j = q.rig.joints, t = q.rig.tips;
  const [hx, hy] = j.hips.at, [cx, cy] = t.chest, [nx, ny] = j.head.at;
  const coat: Hex[] = ["#f0956b", "#f6b088", "#f9c6a2"], pale: Hex[] = ["#fdeedd", "#fff8ee"], dark: Hex[] = ["#56406b", "#7a5678"];
  const torso = blob([[hx - 24, hy + 4], [hx - 16, hy - 24], [hx + 20, hy - 32], [hx + 72, hy - 25], [cx - 8, cy - 33], [cx + 20, cy - 26], [cx + 25, cy + 2], [cx + 8, cy + 30], [cx - 34, cy + 28], [hx + 50, hy + 17], [hx + 14, hy + 25], [hx - 14, hy + 22]]);
  const throat = limb([[cx - 6, cy - 10], [cx + 14, cy - 22], [nx + 2, ny + 2]], [40, 44, 33]);
  const skull = blob([[nx - 23, ny - 5], [nx - 15, ny - 21], [nx + 6, ny - 25], [nx + 25, ny - 12], [nx + 52, ny + 5], [nx + 58, ny + 12], [nx + 48, ny + 18], [nx + 20, ny + 21], [nx - 8, ny + 21], [nx - 25, ny + 13]]);
  const muzzle = blob([[nx + 8, ny + 8], [nx + 32, ny + 3], [nx + 56, ny + 11], [nx + 46, ny + 18], [nx + 18, ny + 21], [nx - 6, ny + 20]]);
  const ears = [blob([[nx - 17, ny - 13, 1], [nx - 17, ny - 50, 1], [nx + 1, ny - 22, 1]]), blob([[nx - 2, ny - 19, 1], [nx + 8, ny - 52, 1], [nx + 18, ny - 18, 1]])];
  const [tx, ty] = j.tail.at, [ex, ey] = t.tailEnd, brush = limb([[tx + 14, ty + 6], [tx - 22, ty + 7], [tx - 66, ty + 3], [ex + 14, ey - 2], [ex, ey]], [15, 28, 47, 36, 5]), tip = blob([[ex + 40, ey - 26, 1], [ex + 48, ey - 4], [ex + 34, ey + 20, 1], [ex - 4, ey + 16], [ex - 8, ey - 12]]);
  const leg = (upper: "thighNear" | "thighFar" | "armNear" | "armFar", lower: "hockNear" | "hockFar" | "wristNear" | "wristFar", foot: "hindFootNear" | "hindFootFar" | "foreFootNear" | "foreFootFar", wide: number) => {
    const a = j[upper].at, b = j[lower].at, c = j[foot].at;
    return limb([[a[0], a[1] - 4], [(a[0] + b[0]) / 2 + (wide > 30 ? 5 : 0), (a[1] + b[1]) / 2], b, [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2], c, [c[0] + 9, c[1] + 6]], [wide, wide * 0.72, 17, 12, 13, 11]);
  };
  const legs = { hindFar: leg("thighFar", "hockFar", "hindFootFar", 38), foreFar: leg("armFar", "wristFar", "foreFootFar", 27), hindNear: leg("thighNear", "hockNear", "hindFootNear", 42), foreNear: leg("armNear", "wristNear", "foreFootNear", 30) };
  const sock = (y: number): Shape => blob([[0, y, 1], [430, y, 1], [430, 270, 1], [0, 270, 1]]);
  const paintLeg = (shape: Shape, id: string, far: boolean) => (s: Surface) => {
    s.wash(shape, { color: far ? ["#cf7f6d", "#dd9079"] : coat, opacity: 1, pooling: 0.25, patches: 0.5, seed: id });
    s.wash(shape, { within: sock(204), color: dark, opacity: 0.95, rough: 0.6, seed: id + "sock" });
    if (far) s.hatch(shape, { within: shape, color: "#2364ac", width: 6, spacing: 6, angle: -1.1, pressure: 0.62, tooth: 0.8, seed: id + "shade" });
  };
  const trot = cycle("trot", 8, holds, (p) => stepPose(q.rig, q.trot, p));
  const sheet = puppet(stage, {
    rig: q.rig, box, anchor: [235, 235], seed: "fox", poses: trot.poses, ...(bare ? { bare } : {}),
    parts: {
      hindFar: { bones: ["thighFar", "hockFar", "hindFootFar"], fill: paintLeg(legs.hindFar, "hf", true) },
      foreFar: { bones: ["armFar", "wristFar", "foreFootFar"], fill: paintLeg(legs.foreFar, "ff", true) },
      tail: { bones: ["tail", "tailEnd"], stiffness: 2, fill: (s) => { s.wash(brush, { color: coat, opacity: 1, patches: 0.7, pooling: 0.35, seed: "tail" }); s.wash(tip, { within: brush, color: pale, opacity: 1, rough: 0.8, seed: "tip" }); s.hatch(brush, { within: brush, color: "#d9694f", width: 7, spacing: 11, angle: 0.15, pressure: 0.48, tooth: 0.9, seed: "tailchalk" }); } },
      torso: { bones: ["hips", "chest"], stiffness: 2, fill: (s) => {
        s.wash(torso, { color: coat, opacity: 1, patches: 0.3, mottle: 1, pooling: 0.3, seed: "torso" });
        s.hatch(blob([[hx, hy + 14], [hx + 50, hy + 6], [cx - 20, cy + 14], [cx + 10, cy + 26], [hx + 40, hy + 22]]), { within: torso, color: "#2364ac", width: 4, spacing: 8, angle: -0.6, pressure: 0.55, seed: "belly" });
        s.hatch(blob([[hx - 6, hy - 22], [hx + 60, hy - 24], [cx, cy - 30], [cx - 10, cy - 14], [hx + 30, hy - 12]]), { within: torso, color: "#fdeedd", width: 9, spacing: 8, angle: 0.12, pressure: 0.5, tooth: 0.9, seed: "back" });
      } },
      hindNear: { bones: ["thighNear", "hockNear", "hindFootNear"], fill: paintLeg(legs.hindNear, "hn", false) },
      foreNear: { bones: ["armNear", "wristNear", "foreFootNear"], fill: paintLeg(legs.foreNear, "fn", false) },
      throat: { bones: ["chest", "neck", "head"], stiffness: 2, fill: (s) => { s.wash(throat, { color: coat, opacity: 1, pooling: 0, patches: 0.2, soft: 4, seed: "neck" }); s.wash(blob([[cx + 8, cy - 8], [nx + 8, ny + 12], [nx + 18, ny + 18], [cx + 24, cy + 2], [cx + 12, cy + 12]]), { within: throat, color: pale, opacity: 1, rough: 0.7, seed: "bib" }); } },
      head: { bones: ["head"], fill: (s) => {
        s.wash(ears, { color: coat, opacity: 1, pooling: 0.3, seed: "ears" }); s.wash(skull, { color: coat, opacity: 1, pooling: 0.3, patches: 0.6, seed: "skull" });
        s.wash(muzzle, { within: skull, color: pale, opacity: 1, rough: 0.6, seed: "muzzle" }); s.hatch(ears[1]!, { within: ears[1]!, color: "#56406b", width: 4, spacing: 6, angle: -1.2, pressure: 0.6, seed: "ear" });
        s.hatch(ellipse(nx + 6, ny + 7, 9, 7), { color: "#e8505a", width: 6, spacing: 3.5, angle: 0.4, pressure: 0.9, tooth: 0.5, fade: 0, seed: "cheek" });
      } },
    },
    ink(s, on) {
      const lined = (part: Parameters<typeof on>[0], shape: Shape, without: Shape[], seed: string, width = 2.9) => s.contour(on(part, shape), { color: line, width: width * 1.15, slip: 1.7, wobble: 1.7, breaks: 0.12, overshoot: 9, vary: 1.5, tooth: 0.34, seed, ...(without.length ? { without } : {}) });
      const body = on("torso", torso), neck = on("throat", throat), head = on("head", skull), near = [on("hindNear", legs.hindNear), on("foreNear", legs.foreNear)];
      lined("hindFar", legs.hindFar, [body, ...near], "hf", 2.8); lined("foreFar", legs.foreFar, [body, ...near], "ff", 2.8);
      lined("tail", brush, [body], "tail"); lined("torso", torso, [neck, head, ...near, on("tail", brush)], "torso");
      lined("hindNear", legs.hindNear, [body], "hn"); lined("foreNear", legs.foreNear, [body], "fn"); lined("throat", throat, [body, head], "neck");
      lined("head", ears[0]!, [head], "e0", 2.8); lined("head", ears[1]!, [head], "e1", 2.8); lined("head", skull, [neck, ...ears.map((e) => on("head", e))], "skull");
      s.stroke(on("hindNear", curve([[j.thighNear.at[0] + 20, j.thighNear.at[1] - 14], [j.thighNear.at[0] + 24, j.thighNear.at[1] + 4], [j.thighNear.at[0] + 12, j.thighNear.at[1] + 22]])), { color: line, width: 2.6, tooth: 0.3, seed: "haunch" });
      s.stroke(on("head", curve([[nx + 17, ny - 5], [nx + 23, ny - 7], [nx + 28, ny - 2]])), { color: line, width: 3.6, tooth: 0.1, seed: "eye" });
      s.dabs([on("head", ellipse(nx + 57, ny + 11, 1)).pts[0]!], { color: "#2b2540", size: 9, seed: "nose" });
    },
  });
  return { sheet, clips: { trot: trot.clip }, stride: q.trot.stride / q.trot.planted };
}

/** A crane in flight. */
export function crane(stage: Studio, holds = 1, count = 16): { sheet: PoseSheet; clips: Record<"fly", { poses: string[]; holds: number; repeat: true }> } {
  const box = { w: 290, h: 260 }, size = 74, x = 140, y = 130, b = birdRig({ x, y, size, wing: 1.45, neck: 0.95, legs: 0.72 }), j = b.rig.joints, t = b.rig.tips, white: Hex[] = ["#c8dbdd", "#ddeaeb", "#eef3ee"], ink: Hex[] = ["#46506f", "#5d6a8a"];
  const body = blob([[x - 34, y - 2], [x - 12, y - 17], [x + 18, y - 17], [x + 37, y - 6], [x + 22, y + 13], [x - 10, y + 15]]), [hx, hy] = j.head.at, neck = limb([[x + 22, y - 5], [x + 42, y - 14], [hx - 12, hy + 12], [hx, hy]], [24, 13, 9, 9]), skull = blob([[hx - 8, hy], [hx - 2, hy - 8], [hx + 9, hy - 5], [t.head[0] + 6, hy + 4, 1], [hx + 8, hy + 6], [hx - 4, hy + 7]]);
  const wing = (s: "Near" | "Far") => { const a = j[`wing${s}`].at, w = j[`wrist${s}`].at, e = j[`tip${s}`].at, z = t[`tip${s}`]; return blob([[a[0] + 15, a[1] + 9], [w[0] + 11, w[1] + 4], [e[0] + 8, e[1] - 6], [z[0] - 6, z[1] - 10, 1], [z[0] - 2, z[1] + 12], [z[0] - 22, z[1] + 12, 1], [z[0] - 12, z[1] + 26], [e[0] - 14, e[1] + 22], [w[0] - 24, w[1] + 24], [a[0] - 40, a[1] + 4], [a[0] - 20, a[1] + 14]]); };
  const primaries = (s: "Near" | "Far") => { const e = j[`tip${s}`].at, z = t[`tip${s}`]; return blob([[e[0] + 14, e[1] - 3, 1], [z[0] + 10, z[1] - 8], [z[0] - 22, z[1] + 6], [e[0] - 34, e[1] + 16, 1]]); };
  const tail = blob([[x - 24, y - 9], [x - 62, y - 3, 1], [x - 58, y + 5], [x - 64, y + 11, 1], [x - 24, y + 11]]), legs = (["Near", "Far"] as const).map((s) => limb([j[`leg${s}`].at, j[`shank${s}`].at, t[`shank${s}`], [t[`shank${s}`][0] + 8, t[`shank${s}`][1] + 6]], [6, 4, 3, 3]));
  const fly = cycle("fly", count, holds, (p) => b.flap(p * 2, { power: p < 0.5 ? 1 : 0.74 }));
  const paintWing = (s: "Near" | "Far") => (o: Surface) => { const shape = wing(s); o.wash(shape, { color: s === "Near" ? white : ["#a9c0cc", "#c2d2d8"], opacity: 1, patches: 0.6, pooling: 0.4, seed: s }); o.wash(primaries(s), { within: shape, color: ink, opacity: 0.95, rough: 0.7, seed: s + "tips" }); if (s === "Far") o.hatch(shape, { within: shape, color: "#2364ac", width: 3.5, spacing: 7, angle: -0.9, pressure: 0.55, seed: "farshade" }); };
  const sheet = puppet(stage, {
    rig: b.rig, box, anchor: [x, y], seed: "crane", poses: fly.poses,
    parts: {
      wingFar: { bones: ["wingFar", "wristFar", "tipFar"], stiffness: 2.5, fill: paintWing("Far") },
      legs: { bones: ["legNear", "shankNear"], fill: (s) => { s.wash(legs, { color: "#46506f", opacity: 1, seed: "legs" }); } },
      tail: { bones: ["tail"], fill: (s) => { s.wash(tail, { color: ink, opacity: 1, rough: 0.6, seed: "tail" }); } },
      body: { bones: ["body"], fill: (s) => { s.wash(body, { color: white, opacity: 1, pooling: 0.3, patches: 0.6, seed: "body" }); s.hatch(blob([[x - 24, y + 5], [x + 20, y + 4], [x + 14, y + 13], [x - 12, y + 14]]), { within: body, color: "#2364ac", width: 3.5, spacing: 6, angle: -0.5, pressure: 0.55, seed: "under" }); } },
      neck: { bones: ["body", "neck", "head"], stiffness: 2, fill: (s) => { s.wash(neck, { color: white, opacity: 1, pooling: 0.2, seed: "neck" }); } },
      head: { bones: ["head"], fill: (s) => { s.wash(skull, { color: white, opacity: 1, seed: "head" }); s.dabs([[hx + 1, hy - 5]], { color: coral, size: 9, seed: "crown" }); } },
      wingNear: { bones: ["wingNear", "wristNear", "tipNear"], stiffness: 2.5, fill: paintWing("Near") },
    },
    ink(s, on) {
      const near = on("wingNear", wing("Near")), trunk = on("body", body), nape = on("neck", neck), o = { color: line, slip: 1.5, wobble: 1.6, breaks: 0.12, overshoot: 8, vary: 1.5, tooth: 0.34 } as const;
      s.contour(on("wingFar", wing("Far")), { ...o, width: 2.4, without: [trunk, near], seed: "wf" }); s.contour(on("tail", tail), { ...o, width: 2.4, without: [trunk, near], seed: "t" });
      s.contour(trunk, { ...o, width: 2.7, without: [near, nape], seed: "b" }); s.contour(nape, { ...o, width: 2.5, without: [trunk, near, on("head", skull)], seed: "n" }); s.contour(on("head", skull), { ...o, width: 2.4, without: nape, seed: "h" });
      s.contour(near, { ...o, width: 2.8, seed: "wn" }); s.dabs([on("head", ellipse(hx + 6, hy - 1, 0.5)).pts[0]!], { color: "#2b2540", size: 4, seed: "eye" });
    },
  });
  return { sheet, clips: { fly: fly.clip } };
}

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
