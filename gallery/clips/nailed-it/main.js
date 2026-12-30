// Nailed it: a chameleon tries on stripes, spots and flowers, settles for green, and is quite sure nobody can see him.
import { blob, createStage, ellipse } from "./engine/index.js";
import { hand } from "./engine/hand.js";
import { warp } from "./engine/index.js";
import { EYE, H, SKINS, branchShape, W, headShape, paintBranch, paintCloth, paintLate, paintLids, paintLine, paintLip, paintShadow, paintSkin, paintStain, paintWall, paintWet } from "./paint.js";
import { lightness, read, soak, travel, turn } from "./soak.js";

const FPS = 24, SECONDS = 8, K = +(new URLSearchParams(location.search).get("k") ?? 0.9);
const stage = await createStage({ scale: K, width: W, height: H, seed: "nailed it", paper: "#fbf0da" }), h = hand(stage), bare = h.bare({ amount: 1, seed: "torn" });
const clamp = (v) => Math.max(0, Math.min(1, v)), ease = (t) => t * t * (3 - 2 * t), hump = (t, a, b, c, d) => ease(clamp((t - a) / (b - a))) * (1 - ease(clamp((t - c) / (d - c))));
const sheet = (paint) => { const l = stage.layer({ w: W, h: H, seed: "sheet" }); paint(l); const data = read(l); l.dispose(); return data; };

paintWall(stage.plane("wall", { depth: 0 }), h, bare);
const cloth = sheet((s) => paintCloth(s, h)), skins = Object.fromEntries(["green", "stripes", "spots", "flowers"].map((n) => [n, sheet((s) => paintSkin(s, h, n))])), lids = Object.fromEntries(["open", "half", "shut"].map((n) => [n, sheet((s) => paintLids(s, n))])), headMask = sheet((s) => s.wash(headShape, { color: "#000000", patches: 0, wobble: 0, rough: 0, seed: "mask" }));
const paper = stage.layer({ w: W, h: H, seed: "page" }), w = paper.toCanvas().width, H2 = paper.toCanvas().height, k = w / W; paper.dispose();
const { far, most: RUN, way } = travel(skins.green, w, H2, k, [176, 646]);
const late = lightness(sheet((s) => paintLate(s, way)), w, Math.round(4 * k)).map((v) => (v - 0.42) * 175);
const upstream = (px, by) => (x, y) => { const a = way(x, y); for (const l of [by, by / 2, 0]) { const i = (Math.max(0, Math.min(H2 - 1, Math.round((y - Math.sin(a) * l) * k))) * w + Math.max(0, Math.min(w - 1, Math.round((x - Math.cos(a) * l) * k)))) * 4; if (px[i + 3] > 200) return "#" + [0, 1, 2].map((q) => px[i + q].toString(16).padStart(2, "0")).join(""); } return "#808060"; };
const wet = Object.fromEntries(Object.keys(SKINS).map((n) => [n, { wet: sheet((s) => paintWet(s, h, n, upstream(skins[n], 34), way)), lip: sheet((s) => paintLip(s, h, n, upstream(skins[n], 60), way)), stain: sheet((s) => paintStain(s, h, n, way)) }]));
const shadow = sheet((s) => { paintShadow(s); s.wash(branchShape, { color: ["#7a1458", "#5d1450"], patches: 0, rough: 0.5, seed: "branch shadow" }); });

const show = (name, depth) => { const layer = stage.layer({ w: W, h: H, seed: name }), sprite = stage.plane(name, { depth }).sprite(layer, { x: 0, y: 0, anchor: [0, 0] }); return { sprite, put(data) { layer.clear(); layer.paste({ width: w, height: H2, data }); } }; };
const hung = show("cloth", 1), shade = show("shade", 1.5), animal = show("animal", 4);
paintLine(stage.plane("line", { depth: 1.2 }), h); paintBranch(stage.plane("branch", { depth: 3 }), h);

// Seconds. Each colour starts at his nose; the last is home.
const TRY = [[0.3, 1.95, "green", "stripes"], [2.15, 3.7, "stripes", "spots"], [3.9, 5.35, "spots", "flowers"], [5.4, 6.55, "flowers", "green"]];
const skinAt = (t) => { const now = TRY.findLast(([a]) => t >= a); if (!now || t >= now[1]) { const n = now ? now[3] : "green"; return { ...wet[n], from: skins[n], to: skins[n], front: -1e5 }; } const p = (t - now[0]) / (now[1] - now[0]); return { ...wet[now[3]], from: skins[now[2]], to: skins[now[3]], front: -40 + (RUN + 760) * (0.5 * p + 0.5 * p * p) }; };
// Where each eye points: seconds, across, up and down. They have separate opinions.
const track = (keys) => (t) => { let i = keys.findLastIndex(([a]) => t >= a); if (i < 0) i = 0; const a = keys[i], b = keys[Math.min(keys.length - 1, i + 1)], m = b === a ? 0 : ease(clamp((t - b[0] + 0.14) / 0.14)); return [a[1] + (b[1] - a[1]) * m, a[2] + (b[2] - a[2]) * m]; };
const REST = [-0.12, 0.12];
const nearLook = track([[0, 0.62, -0.42], [0.42, -0.5, 0.3], [0.8, 0.1, 0.5], [1.15, 0.66, 0.34], [1.62, 0.6, -0.5], [2.02, 0.68, 0.1], [2.3, -0.5, 0.3], [2.85, 0.6, 0.4], [3.4, 0.66, -0.35], [3.72, 0.3, 0.58], [4.05, -0.45, 0.35], [4.6, 0.66, 0.3], [5.08, 0.64, -0.5], [5.42, -0.6, 0], [5.75, 0.3, 0.45], [6.15, ...REST], [7.55, ...REST], [7.86, 0.62, -0.42]]);
const farLook = track([[0, ...REST], [0.34, -0.3, 0.4], [0.95, -0.6, -0.2], [1.5, -0.62, 0.3], [1.86, 0.2, -0.62], [2.25, -0.3, 0.4], [2.7, -0.62, -0.1], [3.3, -0.4, -0.55], [3.62, -0.6, 0.3], [4.0, -0.2, 0.3], [4.5, -0.6, 0.2], [5.0, 0.1, -0.62], [5.36, -0.62, 0.1], [5.85, -0.3, 0.3], [6.2, ...REST]]);
const lidAt = (t, wake) => (t >= wake || t < 6.38 ? (t >= wake && t < wake + 0.09 ? "half" : "open") : t < 6.48 ? "half" : "shut");
const farLid = (t) => (t < 0.12 ? "shut" : t < 0.2 ? "half" : t < 6.46 ? "open" : t < 6.56 ? "half" : "shut");
const px = () => new Uint8ClampedArray(w * H2 * 4), rest = px(), out = px(), sheetOut = px(), dark = px(), box = [Math.floor(90 * k), Math.floor(290 * k), Math.ceil(1190 * k), Math.ceil(1385 * k)], page = (data) => ({ width: w, height: H2, data });
const st = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, scaled = (f) => ([x, y]) => { const q = f(x / k, y / k); return [q[0] * k, q[1] * k]; };

// Wet paint drips: from the chin and the belly on to the branch, from the bend of the tail off the page. Seconds after each colour starts.
const DROPS = [[0.52, 330, 768, 930], [0.78, 610, 838, 952], [0.92, 742, 826, 958], [1.36, 962, 1338, 1560]], INK = { stripes: ["#f39a1e", "#0c8f95"], spots: ["#ea2f80", "#fdebc6"], flowers: ["#1ba9a6", "#f0388a"], green: ["#58a92f", "#93d34b"] };
const dropPlane = stage.plane("drops", { depth: 5 }), drops = TRY.flatMap(([a, b, , n], q) => DROPS.map(([late, x, y, stop], i) => { const make = (paint) => { const l = stage.layer({ w: 60, h: 60, seed: n + i }); paint(l); return dropPlane.sprite(l, { x: 0, y: 0, anchor: [30, 14], opacity: 0 }); }, c = INK[n][(i + q) % 2];
  return { at: a + late * (b - a) / 1.6, x: x + (q % 2 ? 14 : -9) * (i + 1) / 2, y, stop, drop: make((l) => { l.oil(blob([[30, 12, 1], [38, 32], [36, 43], [30, 47], [23, 43], [22, 32]]), { color: c, flow: 1.57, width: [5, 9], length: [14, 30], edge: 1, ridge: 0.9, seed: "drop" }); l.dabs([[27, 37]], { color: "#fffdf2", size: 5, seed: "drop light" }); }), splat: make((l) => { l.oil(ellipse(30, 16, 18, 6), { color: c, flow: 0, width: [4, 8], length: [12, 24], edge: 2, seed: "splat" }); }) }; }));

stage.loop({ seconds: SECONDS, fps: FPS, update({ frame, phase }) {
  const t = frame / FPS, push = TRY.reduce((v, [a, b]) => v + hump(t, a - 0.12, a + 0.3, b - 0.9, b - 0.3), 0), look = hump(t, 1.35, 1.6, 1.95, 2.2) - hump(t, 3.2, 3.45, 3.75, 4) + hump(t, 4.8, 5.05, 5.35, 5.6), settle = hump(t, 6.05, 6.5, 7.5, 7.98), awake = 1 - hump(t, 6.05, 6.5, 7.45, 7.95);
  const rock = awake * 9 * Math.sin(phase * 6.2832 * 5), nod = -0.05 * push + 0.075 * look + 0.055 * settle, puff = 0.028 * push - 0.012 * settle, sink = 9 * settle - 5 * push, curl = awake * 0.045 * Math.sin(phase * 6.2832 * 5 - 1.1) + 0.05 * settle;
  // head on its neck, ribs, weight over the feet, tail: feet never leave the branch
  const pose = (x, y) => {
    let X = x, Y = y; const side = (x - 470) * 0.94 + (y - 600) * 0.33, m = (1 - st(-70, 60, side)) * (1 - st(770, 850, y)) * nod, cn = Math.cos(m), sn = Math.sin(m), hx = x - 478, hy = y - 640; X = 478 + hx * cn - hy * sn; Y = 640 + hx * sn + hy * cn;
    const gx = x - 690, gy = y - 640, g = puff * Math.exp(-(gx * gx / 80000 + gy * gy / 42000)); X += gx * g; Y += gy * g * 1.4;
    const high = 1 - st(660, 925, y); X += rock * high; Y += sink * high;
    const a = curl * Math.max(st(955, 1020, x) * st(700, 900, y), st(1012, 1060, y)), c = Math.cos(a), s = Math.sin(a), tx = X - 1012, ty = Y - 700; return [1012 + tx * c - ty * s, 700 + tx * s + ty * c];
  };
  soak(rest, { ...skinAt(t), far, late, box, w });
  for (const [name, [yaw, pitch], lid] of [["far", farLook(t), farLid(t)], ["near", nearLook(t), lidAt(t, 7.55)]]) turn(rest, { w, h: H2, x: EYE[name][0] * k, y: EYE[name][1] * k, r: EYE[name][2] * k, yaw, pitch, lid: lids[lid], mask: name === "far" ? headMask : null });
  out.fill(0); warp(page(rest), page(out), scaled(pose)); animal.put(out);
  // the cloth in a light wind, and his shadow lying on it
  const T = phase * 6.28318, wind = (x, y) => { const free = st(110, 1200, y), a = x * 0.0105 - T * 2 + y * 0.0016, b = x * 0.0061 + T + y * 0.0031; return [x + free * (1 - st(960, 1190, x)) * (9 * Math.sin(a) + 7 * Math.sin(b)), y + free * (7 * Math.cos(a) + 5 * Math.sin(b + 1))]; };
  sheetOut.fill(0); warp(page(cloth), page(sheetOut), scaled(wind), { cell: 16 }); hung.put(sheetOut);
  dark.fill(0); warp(page(shadow), page(dark), scaled((x, y) => { const q = pose(x, y); return wind(q[0] + 58, q[1] + 66); }), { cell: 16 });
  for (let i = 3; i < dark.length; i += 4) if (dark[i]) dark[i] = dark[i] * sheetOut[i] / 255; shade.put(dark); shade.sprite.opacity = 0.62;
  for (const { at, x, y, stop, drop, splat } of drops) { const e = t - at, swell = ease(clamp(e / 0.28)), f = Math.max(0, e - 0.28), Y = y - 12 + 10 * swell + 1500 * f * f, down = 0.28 + Math.sqrt(Math.max(0, stop - y) / 1500), on = e > 0 && e < down; drop.x = splat.x = x; drop.y = Y; drop.opacity = on ? 1 : 0; drop.scaleX = 0.35 + 0.65 * swell - Math.min(0.2, f); drop.scaleY = 0.3 + 0.7 * swell + Math.min(0.5, f * 1.6); splat.y = stop; splat.opacity = e >= down && stop < 1500 ? 1 - ease(clamp((e - down - 0.25) / 0.6)) : 0; splat.scaleX = 0.6 + 0.4 * clamp((e - down) / 0.1); }
} }).play();
