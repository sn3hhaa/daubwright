// Jointed cast. Painted once per part in the rest pose; every drawing bends that paint. Origin: ground under the weight, facing right.
import { blob, bounds, curve, ellipse, limb, poly, puppet, rect, skeleton, stepPose, tint, union } from "./engine/index.js";
export const PAPER = "#fbf1dd", DARK = "#2a1418";
const flat = (s, shapes, color) => s.wash(shapes, { color: [color].flat()[0], patches: 0, mottle: 0, family: 0, pooling: 0, wobble: 0.6 });
const clips = (sheet) => Object.fromEntries(Object.keys(sheet.poses).map((n) => [n, { poses: [n], holds: 1, repeat: true }]));

export const HK = 1.3;
const BARE = /stripes|tip|bristle|slit/, CALM = /face|nose|skull|hand|neck|glass/;
/** One part: opaque paint in three neighbours, scribbled shade on the side away from the light, a broken line in its own darker colour. */
function paint(h, s, name, shapes, c, open, seed) {
  const b = bounds(shapes), low = Math.min(b.w, b.h), colours = [c, tint(c, { l: 0.05, h: 8 }), tint(c, { l: -0.055, h: -8 })];
  if (BARE.test(name)) return s.wash(shapes, { color: colours, patches: 0.3, pooling: 0.4, rough: 0.5, wobble: 1.5, seed });
  const shade = low > 26 && !CALM.test(name) ? blob([[b.x - 6, b.y + b.h * 0.12], [b.x + b.w * 0.22, b.y + b.h * 0.2], [b.x + b.w * 0.34, b.y + b.h * 0.6], [b.x + b.w * 0.3, b.y + b.h + 6], [b.x - 6, b.y + b.h + 6]]) : [];
  h.subject(s, shapes, { color: colours, line: tint(c, { l: -0.27, c: 1.15 }), seed, open, shade, free: 0.4, plain: CALM.test(name), width: 4.2, angle: 1.3 });
  if (low > 60 && !CALM.test(name)) { h.rub(s, blob([[b.x + b.w * 0.56, b.y + b.h * 0.12], [b.x + b.w * 0.86, b.y + b.h * 0.24], [b.x + b.w * 0.84, b.y + b.h * 0.72], [b.x + b.w * 0.6, b.y + b.h * 0.62]]), tint(c, { l: 0.13, c: 0.85, h: 10 }), { seed: seed + "chalk", within: shapes, angle: 1.25, press: 0.6, width: 9, film: 0.15 }); }
}
function build(stage, id, { k: k0, box: b0, anchor: a0, joints, parts, poses, ink, gait, runs = {}, skin: flesh, extra }) {
  const k = k0 * HK, h = stage.hand, box = { w: Math.round(b0.w * HK), h: Math.round(b0.h * HK) }, anchor = [Math.round(a0[0] * HK), Math.round(a0[1] * HK)];
  const P = ([x, y]) => [anchor[0] + x * k, anchor[1] + y * k], S = (sh) => ({ closed: sh.closed, pts: sh.pts.map(P) });
  const rig = skeleton(Object.fromEntries(Object.entries(joints).map(([n, j]) => [n, { ...j, at: P(j.at), ...(j.tip && { tip: P(j.tip) }) }])));
  const all = { ...poses };
  for (const [name, over] of Object.entries(runs)) for (let i = 0; i < 8; i++) { const p = stepPose(rig, { ...gait, stride: gait.stride * k, lift: gait.lift * k, ...(over.gait ? { ...over.gait, stride: over.gait.stride * k, lift: over.gait.lift * k } : {}) }, i / 8); all[name + i] = { ...p, ...over.pose?.(i / 8) }; }
  if (ink) for (const n of ["stand", "up", "up2", "back", "stand2", "sad", "lean", "give"]) if (poses[n]) all[n + "_b"] = poses[n];
  const list = [];
  for (const [n, [bones, shapes, color, stiffness = 4]] of Object.entries(parts)) {
    const q = [shapes].flat(), two = /^(leg|fore|arm)/.test(n) && joints[bones[0]], at = two ? P(joints[bones[0]].at) : null, open = at ? [ellipse(at[0], at[1], bounds(S(q[0])).w * 0.6, bounds(S(q[0])).w * 0.55)] : /^foot/.test(n) ? [ellipse(...P(joints[bones[0]].at), 10 * k, 8 * k)] : [];
    if (/^fore/.test(n) && q.length === 2) { const e = bounds(q[1]), cx = e.x + e.w / 2, cy = e.y + e.h / 2, r = e.w / 2; list.push([n.replace("fore", "hand"), { bones, stiffness, shapes: [union([blob([[cx - r * 0.8, cy - r], [cx + r * 0.8, cy - r], [cx + r, cy + r * 0.3], [cx + r * 0.4, cy + r * 1.35], [cx - r * 0.6, cy + r * 1.25], [cx - r, cy + r * 0.2]]), limb([[cx + r * 0.4, cy - r * 0.4], [cx + r * 1.35, cy + r * 0.6]], [r * 0.8, r * 0.55])], { smooth: 1 })], color: flesh, open: [] }]); q.length = 1; }
    list.push([n, { bones, stiffness, shapes: q, color, open }]);
  }
  const sheet = puppet(stage, { rig, box, anchor, seed: id, boil: 1, poses: all, parts: Object.fromEntries(list.map(([n, p]) => [n, { bones: p.bones, stiffness: p.stiffness, fill: (s) => { paint(h, s, n, p.shapes.map(S), p.color, p.open, id + n); extra?.(h, s, n, S, k); } }])), ink: ink && ((s, on, solved, pose) => ink({ s, k, blink: pose.endsWith("_b"), pose: pose.replace(/_b$/, "").replace(/\d+$/, ""), on: (part, sh) => on(part, S(sh)), at: (part, p) => on(part, { closed: false, pts: [P(p), P([p[0] + 1, p[1]])] }).pts[0] })) });
  return { sheet, clips: clips(sheet), cycle: gait ? (gait.stride * k0) / gait.planted : 1 };
}
const eyesInk = (part, eyes, mouth, mood, r = 8, lip) => ({ s, on, at, k, pose, blink }) => {
  const m = blink ? "shut" : mood[pose] ?? "calm", wide = m === "shock" || m === "fright";
  if (m === "shut") s.stroke(eyes.map(([x, y]) => on(part, curve([[x - r, y - 4], [x, y + 4], [x + r, y - 4]]))), { color: DARK, width: 4.2, tooth: 0.1, seed: "lids" });
  else { flat(s, eyes.map(([x, y]) => on(part, ellipse(x, y, r * (wide ? 1.5 : 0.95), r * (wide ? 1.8 : 1.15)))), PAPER); s.dabs(eyes.map(([x, y]) => at(part, [x + 3, y + 1])), { color: DARK, size: r * k * (wide ? 0.9 : 1.2), tooth: 0, squash: 0.95, seed: "pupils" }); }
  if (lip) flat(s, on(part, ellipse(mouth[0], mouth[1] + 3, mouth[2] * 1.05, mouth[2] * (wide ? 1.05 : 0.5))), lip);
  s.stroke(eyes.map(([x, y], i) => on(part, curve([[x - r * 1.1, y - r * (wide ? 2.5 : 1.7) + (m === "firm" ? -3 : m === "sad" ? 3 : 0)], [x, y - r * (wide ? 2.9 : 2.0)], [x + r * 1.1, y - r * (wide ? 2.5 : 1.7) + (m === "firm" ? 3 : m === "sad" ? -3 : 0)]]))), { color: DARK, width: 4.4, tooth: 0.25, seed: "brows" });
  const [x, y, w] = mouth;
  if (wide) flat(s, on(part, ellipse(x, y + 5, w * 0.6, w * (m === "shock" ? 0.9 : 0.7))), "#6a1a20");
  else s.stroke(on(part, curve(m === "sad" ? [[x - w, y + 5], [x, y - 2], [x + w, y + 5]] : [[x - w, y], [x, y + 5], [x + w, y - 2]])), { color: DARK, width: 4.2, tooth: 0.1, seed: "mouth" });
};
const T = Math.PI * 2, sin = (p, o = 0) => Math.sin((p + o) * T);
const shoe = (x, y, l) => blob([[x - l * 0.38, y - l * 0.36], [x + l * 0.1, y - l * 0.38], [x + l * 0.5, y - l * 0.2], [x + l * 0.7, y - 2], [x, y + 2], [x - l * 0.42, y]]);
const legs = (far, near, hip, knee, ankle) => ({
  thighFar: { parent: "hips", at: [far, hip], tip: [far, knee] }, shinFar: { parent: "thighFar", at: [far, knee], tip: [far, ankle] }, footFar: { parent: "shinFar", at: [far, ankle], tip: [far + 40, 0] },
  thighNear: { parent: "hips", at: [near, hip], tip: [near, knee] }, shinNear: { parent: "thighNear", at: [near, knee], tip: [near, ankle] }, footNear: { parent: "shinNear", at: [near, ankle], tip: [near + 40, 0] } });
const arms = (far, near, sh, el, wr) => ({
  armFar: { parent: "chest", at: [far, sh], tip: [far, el] }, foreFar: { parent: "armFar", at: [far, el], tip: [far, wr] },
  armNear: { parent: "chest", at: [near, sh], tip: [near, el] }, foreNear: { parent: "armNear", at: [near, el], tip: [near, wr] } });
const LEGS = [{ bones: ["thighNear", "shinNear"], foot: "footNear", bend: 1, offset: 0 }, { bones: ["thighFar", "shinFar"], foot: "footFar", bend: 1, offset: 0.5 }];
const walker = (stride, lift, planted, lean, swing, elbow) => ({ legs: LEGS, stride, lift, planted, body: (p) => ({ chest: lean + sin(p * 2) * 0.03, head: -lean * 0.6, armNear: sin(p, 0.25) * swing, armFar: -sin(p, 0.25) * swing, foreNear: -elbow, foreFar: -elbow }) });

export const juno = (stage) => build(stage, "juno", { skin: "#b9744c",
  k: 0.58, box: { w: 460, h: 480 }, anchor: [220, 450],
  joints: { hips: { at: [0, -268], tip: [0, -330] }, chest: { parent: "hips", at: [0, -330], tip: [6, -440] }, head: { parent: "chest", at: [12, -450], tip: [22, -580] }, hair: { parent: "head", at: [-30, -530], tip: [-140, -510] }, brush: { parent: "head", at: [14, -554], tip: [62, -574] }, red: { parent: "head", at: [-36, -534], tip: [-60, -522] }, hem: { parent: "hips", at: [0, -262], tip: [0, -160] }, ...legs(20, -16, -262, -138, -20), ...arms(28, -18, -412, -330, -258) },
  parts: {
    foreFar: [["armFar", "foreFar"], [limb([[28, -416], [28, -330], [28, -262]], [42, 34, 26]), ellipse(30, -252, 17, 17)], "#a92a25"],
    legFar: [["thighFar", "shinFar"], limb([[20, -268], [20, -138], [20, -14]], [40, 27, 20]), "#3b2440"], footFar: [["footFar"], shoe(20, 0, 72), "#c98f35"],
    legNear: [["thighNear", "shinNear"], limb([[-16, -268], [-16, -138], [-16, -14]], [42, 29, 21]), "#4a2c4c"], footNear: [["footNear"], shoe(-16, 0, 72), "#e9b04a"],
    hair: [["head", "hair"], blob([[8, -600], [-28, -584], [-34, -540], [-80, -516], [-140, -520], [-104, -486], [-44, -480], [-4, -502], [28, -548]]), "#3a2140"],
    tip: [["hair"], blob([[-96, -514], [-150, -521], [-106, -488]]), "#e8b23f"],
    neck: [["chest", "head"], limb([[6, -440], [14, -500]], [28, 26]), "#b9744c"],
    coat: [["chest", "hips", "hem"], blob([[-34, -442], [10, -456], [48, -438], [54, -350], [112, -166, 1], [0, -154], [-104, -172, 1], [-46, -350]]), "#d8422f", 2],
    face: [["head"], blob([[-6, -580], [32, -588], [54, -570], [58, -550], [96, -530, 1], [60, -520], [58, -504], [40, -486], [12, -494], [-10, -524]]), "#b9744c", 8],
    fringe: [["head"], blob([[-20, -568], [0, -604], [42, -608], [68, -582], [46, -576], [22, -578], [8, -552], [-14, -530]]), "#3a2140", 8],
    brush: [["brush"], limb([[-36, -534], [62, -574]], [8, 7]), "#e9c98a", 8], bristle: [["red"], limb([[-34, -534], [-60, -522]], [15, 6]), "#ff5a36", 8],
    foreNear: [["armNear", "foreNear"], [limb([[-18, -416], [-18, -330], [-18, -262]], [48, 38, 28]), ellipse(-16, -250, 18, 18)], "#c5382b"] },
  gait: walker(190, 74, 0.36, 0.3, 1.0, 1.3), runs: { run: { pose: (p) => ({ hair: 0.25 + sin(p * 2) * 0.2, hem: 0.3 + sin(p * 2, 0.1) * 0.12 }) }, creep: { gait: { stride: 60, lift: 14, planted: 0.6 }, pose: () => ({ chest: 0.95, head: -0.45, armFar: -1.5, foreFar: -0.3, armNear: 0.2, foreNear: -0.9 }) } },
  poses: { stand: { hem: 0.03 }, paint: { armFar: -1.5, foreFar: -0.35, chest: 0.06 }, paint2: { armFar: -1.75, foreFar: -0.1, chest: 0.1 }, huh: { armFar: -0.9, foreFar: -0.9, chest: -0.16, head: -0.1, hair: -0.3 }, lean: { hips: { rotate: 0.12 }, chest: 0.4, head: -0.25, armNear: 0.7, foreNear: -0.5, armFar: 0.5, thighFar: -0.3, thighNear: 0.1 }, brake: { hips: { rotate: -0.34 }, chest: -0.1, head: 0.35, thighFar: -0.55, thighNear: -0.35, armFar: -1.3, armNear: 0.9, hair: -0.6, hem: -0.4 }, shock: { chest: -0.2, head: -0.1, armFar: -2.3, armNear: 2.1, foreNear: 0.5, hair: -0.9, thighFar: -0.15 }, tug: { hips: { rotate: -0.42, y: 14 }, chest: -0.1, head: 0.4, thighFar: -0.55, thighNear: -0.25, armFar: -1.0, armNear: -1.1, foreNear: -0.2 }, give: { chest: -0.05, head: -0.25, armFar: -2.5, foreFar: -0.15, brush: { sx: 0.02, sy: 0.02 }, red: { sx: 0.02, sy: 0.02 } }, up: { head: -0.3, chest: -0.05 }, up2: { head: -0.3, chest: -0.05, armFar: -0.5, foreFar: -0.6, red: { sx: 0.02, sy: 0.02 } }, back: { head: { sx: -1 }, armNear: 0.2, red: { sx: 0.02, sy: 0.02 } }, stand2: { hem: 0.03, red: { sx: 0.02, sy: 0.02 } } },
  ink: eyesInk("face", [[32, -549], [52, -550]], [44, -506, 12], { huh: "shock", shock: "shock", brake: "shock", tug: "firm" }) });

export const bas = (stage, HAT = "#f0921f") => { const f = eyesInk("face", [[60, -402], [92, -403]], [74, -334, 14], { fright: "fright", shock: "shock", blind: "shut", brake: "shock", level: "fright", sad: "sad", hatup: "sad" }, 9.5, "#d98a72");
  return build(stage, "bas", { skin: "#e3a27c",
  k: 0.58, box: { w: 460, h: 380 }, anchor: [220, 345],
  joints: { hips: { at: [0, -128], tip: [6, -200] }, chest: { parent: "hips", at: [6, -200], tip: [20, -350] }, head: { parent: "chest", at: [40, -345], tip: [46, -450] }, ...legs(36, -34, -128, -68, -18), ...arms(108, -86, -298, -228, -160) },
  parts: {
    foreFar: [["armFar", "foreFar"], [limb([[108, -300], [108, -228], [108, -166]], [84, 66, 42]), ellipse(110, -150, 25, 25)], "#2f6650"],
    legFar: [["thighFar", "shinFar"], limb([[36, -134], [36, -68], [36, -12]], [66, 44, 30]), "#27323e"], footFar: [["footFar"], shoe(36, 0, 62), "#77442a"],
    legNear: [["thighNear", "shinNear"], limb([[-34, -134], [-34, -68], [-34, -12]], [68, 46, 31]), "#324150"], footNear: [["footNear"], shoe(-34, 0, 62), "#8a5230"],
    body: [["hips", "chest"], blob([[-60, -358], [30, -380], [114, -352], [168, -278], [140, -188], [62, -124], [0, -110], [-62, -122], [-118, -198], [-136, -288]]), "#4b8f6c", 2],
    stripes: [["hips", "chest"], [limb([[-130, -238], [10, -216], [156, -240]], [17, 22, 17]), limb([[-108, -196], [10, -172], [140, -198]], [15, 20, 15])], "#f3e3c0", 2],
    face: [["head"], blob([[-8, -374], [0, -420], [36, -440], [80, -434], [102, -400], [108, -360], [84, -328], [38, -322], [2, -338]]), "#e3a27c", 8],
    nose: [["head"], ellipse(90, -374, 22, 15), "#de8668", 8],
    beard: [["head"], blob([[-8, -384], [6, -366], [22, -350], [46, -352], [68, -356], [96, -358], [112, -352], [114, -326], [98, -300], [62, -286], [26, -296], [2, -322], [-8, -352]]), "#5b3423", 8],
    hair: [["head"], blob([[-12, -414], [14, -424], [22, -398], [12, -372], [-4, -374], [-14, -392]]), "#5b3423", 8],
    hat: [["head"], [blob([[0, -416], [6, -450], [42, -470], [80, -454], [94, -416], [46, -426]]), limb([[-6, -416], [46, -431], [100, -417]], [19, 21, 19]), ellipse(42, -484, 17, 16)], HAT, 8],
    foreNear: [["armNear", "foreNear"], [limb([[-86, -300], [-86, -228], [-86, -166]], [90, 74, 44]), ellipse(-84, -150, 26, 26)], "#3f7f62"] },
  gait: walker(96, 40, 0.36, 0.2, 0.8, 1.2), runs: { run: {}, blind: { pose: (p) => ({ chest: -0.12, head: 0.1, armFar: -2.2, foreFar: -0.6 + sin(p) * 0.3, armNear: -2.3, foreNear: -0.6 - sin(p) * 0.3 }) }, level: { pose: () => ({ chest: 0.0, head: { sx: -1 }, armFar: -0.9, armNear: 0.9 }) } },
  poses: { stand: {}, lean: { hips: { rotate: 0.1 }, chest: 0.3, head: -0.2, armNear: 0.5 }, brake: { hips: { rotate: -0.32 }, head: 0.2, thighFar: -0.5, thighNear: -0.4, armFar: -1.4, armNear: 1.3 }, bump: { hips: { rotate: 0.22, sy: 0.86, sx: 1.1 }, head: 0.2, armFar: -1.7, armNear: 1.5 }, shock: { chest: -0.12, armFar: -2.2, armNear: 2.2 }, sad: { chest: 0.12, head: 0.3 }, hatup: { head: -0.3, armFar: -2.9, foreFar: -0.9 }, back: { head: { sx: -1 } } },
  ink: (o) => f(o) }); };

export const pim = (stage) => build(stage, "pim", { skin: "#6b4130",
  k: 0.62, box: { w: 300, h: 260 }, anchor: [140, 225],
  joints: { hips: { at: [0, -84], tip: [2, -140] }, chest: { parent: "hips", at: [2, -130], tip: [6, -190] }, head: { parent: "chest", at: [8, -186], tip: [14, -260] }, hat: { parent: "head", at: [14, -226], tip: [14, -290] }, bag: { parent: "chest", at: [-40, -150], tip: [-90, -90] }, ...legs(18, -14, -88, -48, -14), ...arms(30, 14, -156, -122, -92) },
  parts: {
    legFar: [["thighFar", "shinFar"], limb([[18, -92], [18, -48], [18, -10]], [24, 18, 14]), "#5b3428"], footFar: [["footFar"], shoe(18, 0, 46), "#27435e"],
    legNear: [["thighNear", "shinNear"], limb([[-14, -92], [-14, -48], [-14, -10]], [25, 19, 14]), "#6b4130"], footNear: [["footNear"], shoe(-14, 0, 46), "#2f4f6e"],
    bag: [["bag"], blob([[-138, -146, 1], [-50, -154, 1], [-38, -78], [-128, -68]]), "#8a4a34"],
    cape: [["hips", "chest"], blob([[-20, -182], [10, -194], [42, -178], [66, -118], [80, -64, 1], [8, -52], [-78, -66, 1], [-50, -118]]), "#e8a92c", 2],
    face: [["head"], blob([[-18, -232], [26, -250], [58, -228], [70, -208], [54, -196], [48, -178], [20, -170], [-10, -182]]), "#6b4130", 8],
    hat: [["hat"], [blob([[-26, -222], [-34, -274], [4, -304], [56, -292], [66, -250], [62, -222]]), limb([[-44, -220], [16, -228], [94, -212]], [14, 26, 12])], "#2f4f6e", 8],
    foreNear: [["armNear", "foreNear"], [limb([[14, -158], [14, -122], [14, -94]], [30, 24, 16]), ellipse(15, -86, 11, 11)], "#d9961f"] },
  gait: walker(74, 34, 0.34, 0.22, 0.9, 1.1), runs: { run: { pose: (p) => ({ hat: { y: -5 - 5 * sin(p * 2) }, bag: 0.35 * sin(p * 2) }) } },
  poses: { stand: {}, lean: { hips: { rotate: 0.16 }, chest: 0.3, head: -0.3 }, brake: { hips: { rotate: -0.3 }, thighFar: -0.5, thighNear: -0.4, hat: { x: 8, rotate: 0.2 }, bag: -0.7 }, shock: { hat: { y: -34 }, armNear: -2.2, bag: 0.5 }, up: { head: -0.3 }, back: { head: { sx: -1 } } },
  ink: eyesInk("face", [[30, -214], [50, -215]], [40, -188, 10], { shock: "shock", }, 6) });

export const bird = (stage) => { const LEG = LEGS;
  return build(stage, "bird", {
  k: 0.66, box: { w: 380, h: 260 }, anchor: [170, 215],
  joints: { hips: { at: [0, -96], tip: [50, -96] }, neck: { parent: "hips", at: [36, -104], tip: [58, -190] }, head: { parent: "neck", at: [58, -190], tip: [200, -186] }, jaw: { parent: "head", at: [66, -184], tip: [200, -176] }, wing: { parent: "hips", at: [26, -118], tip: [-110, -86] }, ...legs(24, -10, -66, -34, -8) },
  parts: {
    legFar: [["thighFar", "shinFar"], limb([[24, -70], [24, -34], [24, -6]], [13, 10, 9]), "#c97840"], footFar: [["footFar"], shoe(24, 0, 34), "#c97840"],
    legNear: [["thighNear", "shinNear"], limb([[-10, -70], [-10, -34], [-10, -6]], [13, 10, 9]), "#d98a4e"], footNear: [["footNear"], shoe(-10, 0, 34), "#d98a4e"],
    body: [["hips"], [blob([[-108, -92], [-74, -130], [-10, -146], [48, -124], [62, -82], [30, -48], [-30, -42], [-78, -62]]), limb([[-84, -96], [-136, -92]], [40, 14])], "#f6e6d2"],
    neck: [["hips", "neck"], limb([[34, -104], [58, -140], [40, -170], [58, -190]], [62, 40, 32, 40]), "#f6e6d2", 2],
    pouch: [["jaw"], blob([[70, -184], [208, -178], [226, -174], [190, -148], [142, -122], [92, -132], [66, -168]]), "#f0a65c", 8],
    bill: [["head"], blob([[68, -200], [118, -196], [206, -188], [240, -178], [236, -168], [116, -178], [68, -180]]), "#f3bd78", 8],
    skull: [["head"], [ellipse(58, -190, 27, 25), blob([[50, -210], [24, -224], [4, -220], [20, -210], [0, -202], [30, -198]])], "#f6e6d2", 8],
    wing: [["wing"], blob([[36, -122], [-20, -130], [-86, -112], [-126, -84], [-84, -82], [-72, -68], [-34, -74], [16, -84]]), "#e3bfb0", 5] },
  gait: { legs: LEG, stride: 56, lift: 26, planted: 0.36, body: (p) => ({ neck: 0.3 + sin(p * 2) * 0.12, head: -0.25, wing: 0.15 + sin(p * 2) * 0.25 }) }, runs: { run: {}, fly: { pose: (p) => ({ hips: { rotate: -0.1, y: sin(p) * 10 }, neck: 0.7, head: -0.6, wing: 0.9 + 0.95 * sin(p, 0.2), thighNear: 0.9, thighFar: 1.0, jaw: 0.2 }) } },
  poses: { stand: {}, lean: { neck: 0.35, head: -0.25 }, brake: { hips: { rotate: -0.3 }, neck: -0.2, wing: 0.9 }, shock: { neck: -0.15, wing: 1.3, jaw: 0.35 }, gulp: { neck: -0.1, head: -0.35, jaw: 0.4, wing: 0.9 }, tug: { hips: { rotate: -0.35 }, neck: 0.55, head: -0.2, wing: 1.2, thighNear: -0.4, thighFar: -0.6 }, up: { head: -0.25 }, hic: { neck: { rotate: -0.12, sy: 1.18 }, head: -0.2, jaw: { rotate: 0.12, sy: 1.35 }, wing: 0.4 }, smug: { neck: -0.08, head: 0.12 } },
  ink: ({ s, at, on, k, pose }) => pose === "smug" ? s.stroke(on("skull", curve([[52, -196], [61, -191], [70, -197]])), { color: DARK, width: 4.2, tooth: 0.1, seed: "eye" }) : s.dabs([at("skull", [62, -195])], { color: DARK, size: ["shock", "hic"].includes(pose) ? 9 : 6, tooth: 0, squash: 0.95, seed: "eye" }) }); };

export const grey = (stage) => build(stage, "grey", {
  k: 0.62, box: { w: 560, h: 580 }, anchor: [230, 540],
  joints: { hips: { at: [0, -300], tip: [0, -500] }, chest: { parent: "hips", at: [0, -480], tip: [6, -640] }, shade: { parent: "chest", at: [10, -660], tip: [10, -800] }, hem: { parent: "hips", at: [0, -260], tip: [0, -60] }, railFar: { parent: "hips", at: [44, -300], tip: [44, 0] }, railNear: { parent: "hips", at: [-44, -300], tip: [-44, 0] }, arm: { parent: "chest", at: [20, -560], tip: [120, -500] }, pole: { parent: "arm", at: [120, -500], tip: [220, -720] } },
  parts: {
    railFar: [["railFar"], [limb([[44, -300], [44, -2]], [20, 20], { cap: 0 }), poly([[30, -14], [62, -14], [62, 0], [30, 0]])], "#8a7048", 8], railNear: [["railNear"], [limb([[-44, -300], [-44, -2]], [20, 20], { cap: 0 }), poly([[-58, -14], [-26, -14], [-26, 0], [-58, 0]])], "#a08355", 8],
    pole: [["pole"], [limb([[64, -376], [226, -734]], [10, 9]), limb([[226, -734], [240, -764], [270, -764], [272, -738]], [9, 9, 8, 6])], "#5a4a3a", 8],
    cloak: [["hips", "chest", "hem"], blob([[-30, -690], [16, -704], [58, -684], [80, -560], [96, -300], [116, -70, 1], [70, -96], [40, -50, 1], [4, -88], [-28, -44, 1], [-62, -84], [-120, -52, 1], [-104, -300], [-72, -560]]), "#565a72", 2],
    void: [["chest", "shade"], blob([[-26, -690], [16, -702], [54, -688], [48, -664], [16, -656], [-18, -664]]), "#4a4c56"],
    glass: [["shade"], poly([[-32, -756], [64, -756], [46, -674], [-14, -674]]), "#2d2f38", 8],
    slit: [["shade"], [ellipse(34, -712, 9, 18), blob([[27, -722], [36, -748], [42, -722]])], "#ffcf5c", 8],
    shade: [["shade"], [poly([[-50, -752], [16, -806], [82, -752]]), ellipse(16, -812, 8, 9), rect(-18, -680, 68, 10)], "#4a4d5c", 8],
    arm: [["arm"], limb([[20, -560], [80, -510], [128, -500]], [84, 74, 48]), "#4b4f66"] },
  gait: { stride: 130, lift: 34, planted: 0.55, legs: [] }, runs: Object.fromEntries([["walk", 0.26, 0.05], ["flee", 0.42, 0.18]].map(([n, a, lean]) => [n, { pose: (p) => ({ hips: { rotate: sin(p) * 0.03 + lean, y: -8 * Math.abs(sin(p)) }, railNear: { rotate: sin(p, 0.25) * a - lean, y: -16 * Math.max(0, sin(p)) }, railFar: { rotate: -sin(p, 0.25) * a - lean, y: -16 * Math.max(0, -sin(p)) }, hem: lean + sin(p, 0.1) * 0.08, shade: sin(p, 0.15) * 0.08 - lean * 0.5, arm: sin(p) * 0.06 }) }])),
  poses: { stand: {}, reach: { arm: -0.3, chest: 0.06 }, reach2: { arm: -0.12, chest: 0.02 }, look: { shade: { sx: -1 }, chest: -0.05 }, level: { shade: { sx: 1, rotate: 0.18 } }, pluck: { arm: 0.42, chest: 0.2, shade: 0.2, hips: { rotate: 0.1 }, railNear: 0.3, railFar: -0.35 }, wobble: { hips: { rotate: 0.12 }, shade: 0.2, arm: -0.4 }, wobble2: { hips: { rotate: -0.09 }, shade: -0.15, arm: 0.2 }, tugged: { hips: { rotate: 0.06 }, hem: 0.75, chest: 0.05, arm: -0.3, shade: -0.1 } } });

export const nell = (stage) => build(stage, "nell", { skin: "#d99a6c",
  k: 0.62, box: { w: 420, h: 420 }, anchor: [170, 340],
  joints: { hips: { at: [0, -120], tip: [2, -180] }, chest: { parent: "hips", at: [2, -160], tip: [6, -236] }, head: { parent: "chest", at: [8, -240], tip: [16, -340] }, ...legs(18, -16, -120, -64, -16), ...arms(32, -20, -204, -164, -124), pole: { parent: "foreFar", at: [32, -124], tip: [32, 60] } },
  parts: {
    pole: [["pole"], [limb([[32, -190], [32, 86]], [8, 8]), limb([[32, 86], [46, 108], [62, 92]], [8, 7, 5])], "#5a4a3a", 8],
    foreFar: [["armFar", "foreFar"], [limb([[32, -206], [32, -164], [32, -126]], [36, 29, 20]), ellipse(33, -116, 13, 13)], "#4b4680"],
    legFar: [["thighFar", "shinFar"], limb([[18, -124], [18, -64], [18, -10]], [34, 25, 18]), "#3a3040"], footFar: [["footFar"], shoe(18, 0, 54), "#6a3e28"],
    legNear: [["thighNear", "shinNear"], limb([[-16, -124], [-16, -64], [-16, -10]], [35, 26, 18]), "#463a4c"], footNear: [["footNear"], shoe(-16, 0, 54), "#7a4a30"],
    hair: [["head"], blob([[-34, -296], [-30, -322], [10, -336], [54, -316], [40, -270], [-8, -234], [-46, -242], [-48, -268]]), "#a8502c", 8],
    coat: [["hips", "chest"], blob([[-34, -228], [10, -242], [48, -224], [58, -138], [68, -72, 1], [0, -62], [-66, -74, 1], [-56, -138]]), "#5a5490", 2],
    face: [["head"], blob([[-16, -310], [24, -324], [54, -304], [60, -280], [72, -270], [58, -260], [50, -240], [22, -232], [-8, -244], [-20, -276]]), "#d99a6c", 8],
    cap: [["head"], [blob([[-30, -310], [-24, -346], [22, -356], [60, -334], [58, -312]]), limb([[40, -314], [82, -306]], [13, 8])], "#4b4680", 8],
    foreNear: [["armNear", "foreNear"], [limb([[-20, -206], [-20, -164], [-20, -126]], [40, 32, 22]), ellipse(-18, -114, 14, 14)], "#5a5490"] },
  gait: walker(84, 22, 0.6, 0.06, 0.4, 0.3), runs: { walk: { pose: (p) => ({ armNear: -1.9, foreNear: -1.0, armFar: 0.25, foreFar: -0.2, pole: 2.6 }) } },
  poses: { light: { armFar: -2.5, foreFar: -0.2, pole: 1.2, armNear: -1.2, foreNear: -0.4, head: -0.35 }, light2: { armFar: -2.45, foreFar: -0.2, pole: 1.5, armNear: -1.2, foreNear: -0.4, head: -0.4 }, slide: { hips: { y: -4 }, thighFar: -0.5, shinFar: 0.8, thighNear: -0.4, shinNear: 0.7, armFar: -2.2, foreFar: -0.4, pole: 2.6, armNear: -2.2, foreNear: -0.4 }, grab: { chest: -0.1, armNear: -2.1, foreNear: -0.5, armFar: -0.2, pole: 2.6 }, shy: { armFar: -0.8, foreFar: -0.9, pole: 0.6, armNear: 0.4, head: 0.12 }, shy2: { armFar: -0.9, foreFar: -1.0, pole: 0.7, armNear: 0.8, head: -0.05, chest: 0.05 }, point: { armFar: -1.45, foreFar: -0.05, pole: -0.15, armNear: 0.2, chest: 0.1 }, down: { armFar: -0.5, foreFar: 0.3, pole: 0.2, head: { sx: -1 }, chest: -0.05 }, sun: { hips: { rotate: 0.2 }, chest: 0.25, armFar: -2.0, foreFar: 0.0, pole: 0.05, armNear: 1.3, head: -0.4, thighNear: 0.4 }, glad: { armFar: -2.6, foreFar: -0.2, armNear: 2.4, head: -0.2 } },
  ink: eyesInk("face", [[24, -284], [49, -285]], [38, -254, 11], { shy: "sad", shy2: "sad", down: "sad" }) });
