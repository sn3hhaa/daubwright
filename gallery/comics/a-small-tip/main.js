// A Small Tip: the screen that keeps turning round.
import { blob, createStage, curve, ellipse, lettering, limb, makeRng, panels, poly, rect, union } from "./engine/index.js";
import { hand } from "./engine/hand.js";
import { kit } from "./kit.js";
const W = 1200, H = 1500, word = "#5a1f3c", stage = await createStage({ width: W, height: H, seed: "tip", paper: "#fff3ef" }), h = hand(stage), K = kit(stage, h, { word });
const { calm, whole, talk, solid, ink, spot, person } = K;
const pink = ["#f4a9b8", "#f8bac6", "#ee98aa"], mint = ["#a9dcc6", "#bae6d2", "#97cfb7"], night = ["#1f5a58", "#276866", "#194c4b"], coat = ["#e0a11c", "#ebb236"], skin = ["#8e5a3c", "#9c6646"], curls = ["#3f1f34", "#4d2a41"];
const at = (f) => (u, v, e) => [f.x + u, f.y + v, ...(e ? [1] : [])], box = (f, x, y, w, hh, o) => rect(f.x + x, f.y + y, w, hh, o);
/** The screen. (x, y) its middle, k half its width, a its tilt. Three buttons, always. */
function screen(s, x, y, k, a, id, swing = 1) {
  const c = Math.cos(a), q = Math.sin(a), P = (u, v) => [x + (u * c - v * q) * k, y + (u * q + v * c) * k];
  solid(s, poly([P(-1.08, -0.78), P(1.08, -0.78), P(1.08, 0.78), P(-1.08, 0.78)], { round: k * 0.16 }), ["#4a3550", "#584260"], id + "case", { width: 5 }); spot(s, poly([P(-0.94, -0.64), P(0.94, -0.64), P(0.94, 0.64), P(-0.94, 0.64)], { round: k * 0.08 }), "#fffdf6", id + "glass");
  const put = (words, u, v, size, col, m = 0.17) => { const l = lettering(words, { size, spacing: 0.16, seed: id + words }), [px, py] = P(u, v); s.stroke(l.strokes.map((z) => ({ closed: false, pts: z.pts.map(([X, Y]) => { const dx = X - l.w / 2, dy = Y - size / 2; return [px + dx * c - dy * q, py + dx * q + dy * c]; }) })), { color: col, width: size * m, tooth: 0.1, taper: 0.05, pressure: 1, wobble: 0.2, seed: id + words }); return l.w; };
  put("TIP?", 0, -0.36, k * 0.34, "#5a1f3c");
  ["20", "25", "30"].forEach((n, i) => { const u = -0.61 + i * 0.61, z = k * 0.25; spot(s, poly([P(u - 0.28, -0.04), P(u + 0.28, -0.04), P(u + 0.28, 0.5), P(u - 0.28, 0.5)], { round: k * 0.08 }), ["#2f9d7c", "#e0577c", "#e0a11c"][i], id + "button" + i); put(n, u - 0.07, 0.23, z, "#fffdf6", 0.19); const e = (du, dv) => P(u + 0.17 + du, 0.23 + dv); ink(s, curve([e(0.055, -0.1), e(-0.045, 0.1)]), "#fffdf6", k * 0.035, id + "slash" + i); spot(s, [ellipse(...e(-0.045, -0.065), k * 0.032, k * 0.036), ellipse(...e(0.06, 0.07), k * 0.032, k * 0.036)], "#fffdf6", id + "pc" + i); });
  if (swing) h.loose(s, [curve([P(-0.9 * swing, -1.02), P(-0.1 * swing, -1.28), P(0.85 * swing, -1.06)]), curve([P(0.62 * swing, -1.3), P(0.88 * swing, -1.05), P(0.56 * swing, -0.92)])], "#fffdf6", { seed: id + "swing", width: 8, press: 0.9 });
}
const suit = [[-0.5, 1.2], [0, 1.45], [0.5, 1.2], [1.35, 1.65], [1.5, 5], [-1.5, 5], [-1.35, 1.65]];
const she = (s, o) => person(s, { skin, cloth: coat, body: suit, nose: 1.05, ...o,
  back: (s, P, B, k) => solid(s, union([[-1.0, -0.4, 0.62], [-0.7, -1.05, 0.62], [0, -1.35, 0.66], [0.7, -1.05, 0.62], [1.0, -0.4, 0.62], [-1.12, 0.32, 0.5], [1.12, 0.32, 0.5], [0, -0.5, 1.0]].map(([u, v, r]) => ellipse(...P(u, v), k * r, k * r * 0.95)), { smooth: 1 }), curls, o.id + "curls", { width: 4.4 }),
  front: (s, P, B, k) => { solid(s, union([[-0.62, -0.78, 0.36], [-0.2, -0.95, 0.38], [0.24, -0.95, 0.38], [0.66, -0.76, 0.36]].map(([u, v, r]) => ellipse(...P(u, v), k * r, k * r * 0.85)), { smooth: 1 }), curls, o.id + "fringe", { width: 3.6 }); },
  over: (s, P, B, k) => { solid(s, [blob([B(-0.62, 1.2), B(-0.05, 1.7), B(-0.5, 2.15), B(-0.98, 1.6)]), blob([B(0.62, 1.2), B(0.05, 1.7), B(0.5, 2.15), B(0.98, 1.6)])], ["#f3c55a", "#f7d06e"], o.id + "lapels", { width: 3.8 }); } });
/** Her dog: small, scruffy, cream, one ear up. (x, y) between the eyes, k half the head. */
function dog(s, { x, y, k, tilt = 0, look = [0, 0], mood = "sweet", paw, slipper, id, w = 4.8, trunk = 3 }) {
  const c = Math.cos(tilt), q = Math.sin(tilt), P = (u, v, e) => [x + (u * c - v * q) * k, y + (u * q + v * c) * k, ...(e ? [1] : [])], B = (u, v) => [x + u * k, y + v * k], fur = ["#f3e2c6", "#f9ebd3", "#e8d3b1"], line = "#8a6238", r = makeRng(id + "fur"), shag = (fn, n, d, from = 0) => blob(Array.from({ length: n }, (_, i) => { const t = from + i / n * Math.PI * 2, m = i % 2 ? 1 + d * r.range(0.7, 1.2) : 1; return fn(Math.cos(t) * m, Math.sin(t) * m); }));
  h.subject(s, shag((u, v) => B(u * 0.98, 1.85 + v * (trunk - 1.75)), 26, 0.07), { color: fur, line, seed: id + "body", light: "#fffaf0", free: 0.6, width: w });
  h.subject(s, [blob([P(0.4, -0.8), P(0.66, -1.62), P(0.98, -1.4), P(0.98, -0.5)]), blob([P(-0.5, -0.86), P(-1.1, -1.12), P(-1.46, -0.5), P(-1.28, -0.2), P(-0.9, -0.44)])], { color: ["#b9783c", "#c78848"], line: "#6a3c18", seed: id + "ears", light: false, free: 0.5, width: w });
  h.subject(s, shag((u, v) => P(u * 1.0, 0.06 + v * 0.98), 30, 0.075), { color: fur, line, seed: id + "head", light: "#fffaf0", free: 0.4, width: w });
  spot(s, ellipse(...P(0.42, -0.16), k * 0.38, k * 0.42), "#cf9356", id + "patch", { rough: 0.8, wobble: 4, mottle: 0.2 });
  [-1, 1].forEach((d) => { const ex = d * 0.4, z = mood === "sweet" ? 1.12 : 1; spot(s, ellipse(...P(ex, -0.12), k * 0.2 * z, k * 0.23 * z), "#2a1714", id + "eye" + d); spot(s, [ellipse(...P(ex + 0.07 + look[0], -0.2 + look[1]), k * 0.075, k * 0.08), ellipse(...P(ex - 0.06 + look[0], -0.03 + look[1]), k * 0.035, k * 0.035)], "#ffffff", id + "glint" + d); ink(s, curve([P(ex + d * 0.22, -0.46), P(ex, -0.54), P(ex - d * 0.16, -0.6)]), line, k * 0.075, id + "brow" + d); });
  h.subject(s, shag((u, v) => P(u * 0.42, 0.46 + v * 0.32), 16, 0.1), { color: ["#fff6e6", "#fbeeda"], line, seed: id + "muzzle", light: false, free: 0.3, width: 3 }); spot(s, ellipse(...P(0, 0.3), k * 0.17, k * 0.125), "#2a1714", id + "nose");
  if (slipper) { const S = (u, v) => P(u, 0.72 + v); solid(s, blob([S(-0.86, -0.12), S(-0.4, -0.22), S(0.3, -0.2), S(0.95, -0.06), S(1.08, 0.14), S(0.7, 0.28), S(-0.7, 0.26), S(-0.98, 0.1)]), ["#e0577c", "#ea6d8e"], id + "slipper", { width: 4.4 }); spot(s, blob([S(-0.78, -0.04), S(-0.3, -0.12), S(0.08, -0.06), S(-0.1, 0.08), S(-0.7, 0.1)]), "#8e2c4c", id + "hole"); }
  else ink(s, [curve([P(0, 0.42), P(-0.02, 0.56), P(-0.2, 0.6)]), curve([P(0, 0.42), P(0.04, 0.56), P(0.21, 0.58)])], "#5a3420", k * 0.065, id + "mouth");
  if (paw) { const p = paw.map((v) => B(...v)); h.subject(s, limb(p, p.map((_, i) => k * [0.56, 0.5, 0.46][i])), { color: fur, line, seed: id + "leg", light: false, free: 0.5, width: w, open: [ellipse(...p[0], k * 0.36, k * 0.36)] }); }
}
const stripes = (s, B, k, id) => { const body = blob(suit.map((p) => B(...p))); s.wash([1.95, 2.55, 3.15, 3.75, 4.35].map((v) => limb([B(-1.8, v + 0.08), B(0, v), B(1.8, v + 0.08)], [k * 0.28, k * 0.28, k * 0.28])), { color: "#33454f", patches: 0, mottle: 0.1, within: body, seed: id + "stripes" }); };
const art = [
  (s, f) => { const p = at(f); calm(s, whole(f), pink, "w1", { chalk: "#fcd3da", angle: 0.2 });
    person(s, { x: f.x + 92, y: f.y + 238, k: 38, turn: 0.55, tilt: -0.05, skin: ["#eebc98", "#f4caa9"], cloth: ["#fff6ea", "#f5e8d4"], body: suit, mood: "glad", look: [0.07, 0], id: "ba1", front: (s, P, B, k) => { solid(s, blob([P(-0.98, -0.16), P(-1.0, -0.8), P(-0.2, -1.3), P(0.7, -1.12), P(1.0, -0.6), P(0.96, -0.16), P(0.66, -0.56), P(-0.6, -0.52)]), ["#b3452f", "#c25540"], "ba1hair", { width: 3.8 }); }, over: (s, P, B) => solid(s, poly([B(-0.72, 2.2), B(0.72, 2.2), B(0.9, 5), B(-0.9, 5)]), ["#2f9d7c", "#3fae8c"], "apron", { width: 4 }) });
    she(s, { x: f.x + 404, y: f.y + 246, k: 40, turn: -0.55, mood: "beam", id: "s1", arms: [{ pts: [[-0.95, 2.1], [-1.6, 2.7], [-2.0, 2.2]], hand: true, bend: 0.2 }] });
    solid(s, poly([p(-20, 350), p(520, 346), p(520, 372), p(-20, 376)]), ["#fff6ea", "#f7e9d6"], "c1", { width: 5 }); solid(s, box(f, -20, 372, 560, 80), ["#5fbf9c", "#70cba9"], "c1f", { width: 5 });
    solid(s, poly([p(150, 300), p(190, 300), p(185, 352), p(155, 352)]), ["#fffdf6", "#f4ecdc"], "cup", { width: 4 }); solid(s, limb([p(146, 299), p(194, 299)], [11, 11]), ["#6a4636", "#7a5544"], "lid", { width: 3.4 });
    screen(s, f.x + 262, f.y + 308, 58, -0.04, "sc1");
    talk(s, f, "ONE BLACK\nCOFFEE.", 10, 12, [98, 184], { size: 40 }); talk(s, f, "SURE.", 340, 42, [406, 164], { size: 37 }); },
  (s, f) => { const p = at(f); calm(s, whole(f), mint, "w2", { chalk: "#d6f2e6", angle: -0.1 }); calm(s, box(f, -20, 344, f.w + 40, 90), ["#e7f3ea", "#d9ebe0", "#f1f8f1"], "fl2");
    solid(s, poly([p(60, 280), p(300, 276), p(306, 440), p(54, 440)]), ["#e9dff0", "#dccfe6"], "kiosk", { width: 5 }); solid(s, limb([p(180, 290), p(182, 236)], [26, 22], { cap: 0 }), ["#bfaecb", "#ad9abb"], "neck2", { width: 4 }); screen(s, f.x + 182, f.y + 174, 104, 0.05, "sc2");
    const bag = (x, y, k, id) => { const P = (u, v) => p(x + u * k, y + v * k); s.stroke([curve([P(-0.3, -0.9), P(-0.42, -1.6)]), curve([P(-0.2, -0.9), P(-0.12, -1.7)]), curve([P(-0.05, -0.9), P(0.12, -1.5)])], { color: "#3f9a52", width: k * 0.2, tooth: 0.3, taper: 0.3, pressure: 1, seed: id + "leek" }); solid(s, limb([P(0.4, -0.7), P(0.62, -1.55)], [k * 0.34, k * 0.28]), ["#d99242", "#e4a355"], id + "bread", { width: 4 }); solid(s, poly([P(-0.8, -0.9), P(0.8, -0.9), P(0.72, 0.9), P(-0.72, 0.9)]), ["#d8a873", "#e2b684"], id, { width: 4.6 }); };
    she(s, { x: f.x + 490, y: f.y + 252, k: 44, turn: -0.6, tilt: -0.08, mood: "dry", look: [-0.09, 0], id: "s2" }); bag(588, 372, 44, "bagB");
    solid(s, [limb([p(436, 332), p(404, 370), p(438, 392)], [30, 28, 24]), limb([p(546, 332), p(584, 368), p(546, 392)], [30, 28, 24])], coat, "arms2", { width: 4.4 }); solid(s, [ellipse(f.x + 446, f.y + 394, 15, 11), ellipse(f.x + 540, f.y + 394, 15, 11)], skin, "hands2", { width: 3.6 }); bag(356, 366, 52, "bagA");
    talk(s, f, "I DID ALL\nTHE WORK.", 318, 8, [474, 174], { size: 38 }); },
  (s, f) => { const p = at(f); calm(s, whole(f), night, "w3", { chalk: "#3f8583", angle: 0.3 });
    spot(s, poly([p(40, 84), p(330, 78), p(336, 356), p(36, 360)]), "#cfeee2", "moonwindow", { mottle: 0.2, wobble: 4 }); spot(s, ellipse(f.x + 78, f.y + 180, 24, 24), "#fff6cf", "moon");
    person(s, { x: f.x + 172, y: f.y + 218, k: 46, turn: 0.45, tilt: 0.05, skin: ["#f0c09c", "#f6cdac"], cloth: ["#f8f3ea", "#eee6d8"], body: suit, mood: "glad", look: [0.07, 0], id: "bu", nose: 1.25,
      over: (s, P, B, k) => stripes(s, B, k, "bu"),
      front: (s, P, B, k) => { spot(s, limb([P(-0.9, -0.14), P(0.14, -0.08), P(0.94, -0.14)], [k * 0.46, k * 0.54, k * 0.46], { cap: 0 }), "#2a3a44", "mask"); spot(s, [-1, 1].map((d) => ellipse(...P(0.14 + d * 0.33, -0.1), k * 0.17, k * 0.17)), "#fffaf0", "maskholes"); solid(s, blob([P(-0.94, -0.42), P(-0.98, -0.9), P(-0.4, -1.5), P(0.4, -1.5), P(0.98, -0.9), P(0.94, -0.42), P(0, -0.54)]), ["#33454f", "#40545f"], "beanie", { width: 4 }); solid(s, limb([P(-0.98, -0.46), P(0, -0.6), P(0.98, -0.46)], [k * 0.26, k * 0.26, k * 0.26]), ["#4a606c", "#587079"], "beaniecuff", { width: 3.6 }); } });
    solid(s, [poly([p(24, 70), p(346, 64), p(346, 84), p(24, 90)]), poly([p(24, 70), p(46, 70), p(44, 364), p(22, 364)]), poly([p(326, 66), p(348, 66), p(350, 362), p(328, 362)])], ["#f4a9b8", "#f8bac6"], "sash", { width: 4.6 }); calm(s, box(f, -20, 366, 420, 80), night, "under sill"); solid(s, poly([p(6, 350), p(368, 346), p(372, 376), p(4, 380)]), ["#f4a9b8", "#f8bac6"], "sill", { width: 5 });
    solid(s, blob([p(18, 300), p(40, 250), p(82, 262), p(104, 320), p(92, 366), p(20, 366)]), ["#b98a5a", "#c89a6a"], "sack", { width: 4.6 }); ink(s, curve([p(38, 268), p(58, 276), p(80, 270)]), "#6a4420", 5, "sacktie");
    screen(s, f.x + 296, f.y + 302, 64, 0.06, "sc3"); solid(s, ellipse(f.x + 236, f.y + 330, 17, 13), ["#f0c09c", "#f6cdac"], "burglarhand", { width: 3.8 });
    she(s, { x: f.x + 504, y: f.y + 312, k: 45, turn: -0.5, tilt: 0.08, mood: "ask", look: [-0.08, 0], id: "s3", arms: [{ pts: [[-0.95, 2.0], [-1.7, 2.4], [-1.9, 1.3]], spread: 1.7 }] });
    talk(s, f, "YOUR WALLET.", 8, 8, [168, 140], { size: 38 }); talk(s, f, "IS SERVICE\nINCLUDED?", 330, 66, [500, 222], { size: 36 }); },
  (s, f) => { const p = at(f); calm(s, whole(f), pink, "w4", { chalk: "#fcd3da", angle: -0.3 }); calm(s, box(f, -20, 330, f.w + 40, 100), ["#d9718c", "#e2829b", "#cd627e"], "fl4");
    s.wash(ellipse(f.x + 130, f.y + 392, 120, 14), { color: "#b04a68", patches: 0, soft: 4, seed: "dogshade" });
    dog(s, { x: f.x + 112, y: f.y + 242, k: 52, tilt: -0.12, look: [0.03, -0.02], slipper: true, trunk: 2.75, id: "dg4" }); screen(s, f.x + 252, f.y + 336, 66, -0.05, "sc4");
    h.subject(s, limb([p(140, 334), p(176, 352), p(196, 338)], [28, 26, 25]), { color: ["#f3e2c6", "#f9ebd3"], line: "#8a6238", seed: "pawpush", light: false, free: 0.5, width: 4.6 });
    she(s, { x: f.x + 410, y: f.y + 230, k: 46, turn: -0.5, tilt: -0.14, mood: "teary", look: [-0.08, 0.06], id: "s4" });
    talk(s, f, "NOT YOU TOO.", 60, 14, [396, 138], { size: 44, from: 0.84 }); },
  (s, f) => { const p = at(f); calm(s, whole(f), ["#f7c9b8", "#fbd8c8", "#f1b8a6"], "w5", { chalk: "#fff0e6", angle: 0.2 }); calm(s, box(f, -20, 400, f.w + 40, 140), ["#7fcbae", "#90d6bb", "#6dbd9f"], "rug5");
    she(s, { x: f.x + 576, y: f.y + 214, k: 88, turn: 0.35, tilt: 0.24, mood: "love", id: "s5", w: 5.6, nose: 1, body: [[-0.5, 1.2], [0, 1.45], [0.5, 1.2], [1.4, 1.8], [1.7, 5], [-1.6, 5], [-1.3, 1.7]] });
    spot(s, [[556, 250], [622, 236]].map(([x, y]) => blob([p(x, y - 18, 1), p(x + 9, y + 5), p(x, y + 14), p(x - 9, y + 5)])), "#6fc0e4", "tears5");
    dog(s, { x: f.x + 796, y: f.y + 242, k: 96, tilt: 0.3, look: [-0.02, -0.02], trunk: 3.4, id: "dg5", w: 5.6 });
    solid(s, limb([p(526, 420), p(676, 474), p(842, 436)], [84, 76, 62]), coat, "hug", { width: 5.6, open: [ellipse(f.x + 526, f.y + 420, 46, 46)] }); solid(s, union([ellipse(f.x + 868, f.y + 428, 30, 23, -0.3), ...[-14, 0, 14].map((v) => limb([p(880, 426 + v), p(912, 412 + v * 1.3)], [16, 12]))], { smooth: 1 }), skin, "hughand", { width: 4.6 });
    screen(s, f.x + 1024, f.y + 392, 84, -0.1, "sc5", 0);
    talk(s, f, "TAKE THE\nHOUSE.", 22, 70, [478, 226], { size: 58 }); },
];
stage.pages([(s) => { K.title(s, "A SMALL TIP", { W, y: 32, size: 62, ink: "#d9436c" });
  panels({ x: 38, y: 116, w: W - 76, h: H - 146, gutter: 20, slant: 8, rows: [{ height: 1, cells: [0.8, 1] }, { height: 1, cells: [1, 0.8] }, { height: 1.25, cells: [1] }] }).forEach((f, i) => { art[i](s.view({ within: f, seed: "panel" + i }), f); s.contour(f, { color: word, width: 5.5, vary: 1, breaks: 0.02, seed: "frame" + i }); });
}]);
