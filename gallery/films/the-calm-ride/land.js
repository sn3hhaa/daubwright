// Scenery, bicycle and small things. World units as in ride.js.
import { blob, curve, ellipse, limb, ring, union, makeRng, mix, tint } from "./engine/index.js";
import { makeRig } from "./rig.js";
import { LINE } from "./cast.js";
import * as Q from "./ride.js";
const { base, road, xLip, xShore, xSlope, yLake, S, clamp, ss } = Q;

const pixels = (l) => { const c = l.toCanvas(), x = c.getContext("2d", { willReadFrequently: true }), d = x.getImageData(0, 0, c.width, c.height); return { width: c.width, height: c.height, data: d.data }; };
const noise = (r, n) => { const a = Array.from({ length: n + 2 }, () => r() * 2 - 1); return (u) => { const i = Math.floor(u), f = u - i, t = f * f * (3 - 2 * f), at = (k) => a[((k % n) + n) % n]; return at(i) + (at(i + 1) - at(i)) * t; }; };
/** Change the alpha of a finished painting: f(x, y, a) in layer px. */
function mask(stage, l, f) { const p = pixels(l); for (let y = 0, i = 3; y < p.height; y++) for (let x = 0; x < p.width; x++, i += 4) if (p.data[i]) p.data[i] = f(x, y, p.data[i]); const o = stage.layer({ w: p.width, h: p.height, seed: "mask" }); o.paste(p); return o; }
export function sheet(stage, { x, y, w, h, res = 1, seed, torn = 0 }, paint) {
  let l = stage.layer({ w: Math.ceil(w * res), h: Math.ceil(h * res), seed });
  paint(l.view({ x: -x * res, y: -y * res, scale: res }));
  if (torn) { const r = makeRng(seed + "torn"), n = noise(r, 97), m = noise(r, 89), g = makeRng(seed + "g"); l = mask(stage, l, (px, py, a) => { const e = (torn * res) * (0.5 + 0.34 * n(py / 46) + 0.13 * m(py / 9)); const v = clamp((px - e) / (9 * res) + 0.5 + (g() - 0.5) * 0.9); return a * v; }); }
  return { l, x, y, w, h, res };
}
const area = (top, x0, x1, bottom, step = 40) => { const p = []; for (let x = x0; x <= x1; x += step) p.push([x, top(x)]); p.push([x1, top(x1), 1], [x1, bottom, 1], [x0, bottom, 1]); p[0] = [...p[0], 1]; return blob(p, { steps: 3 }); };
const band = (a, b, x0, x1, step = 40) => { const p = [], q = []; for (let x = x0; x <= x1; x += step) { p.push([x, a(x)]); q.unshift([x, b(x)]); } p[0] = [...p[0], 1]; p.push([...p.pop(), 1]); q[0] = [...q[0], 1]; q.push([...q.pop(), 1]); return blob([...p, ...q], { steps: 3 }); };

// ---------- sky ----------
export function sky(stage, h) {
  return sheet(stage, { x: -640, y: -1760, w: 1950, h: 2130, res: 0.82, seed: "sky" }, (s) => {
    const X0 = -660, X1 = 1330;
    h.ground(s, blob([[X0, -1780, 1], [X1, -1780, 1], [X1, 400, 1], [X0, 400, 1]]), ["#f6d9a4", "#f3cfa0", "#eedcb8"], { seed: "air", angle: -0.1, busy: 0.2, chalk: 0.15 });
    h.ground(s, blob([[X0, -1780, 1], [X1, -1780, 1], [X1, -620], [900, -540], [420, -640], [40, -560], [-300, -650], [X0, -580]]), ["#8fc3c0", "#a6cfc4", "#7fb4ba", "#bcd8c6"], { seed: "high", angle: -0.15, busy: 0.3, chalk: 0.25 });
    s.wash(blob([[X0, -700], [-200, -760], [300, -690], [800, -740], [X1, -680], [X1, -430], [700, -470], [200, -420], [-300, -480], [X0, -420]]), { color: ["#d9dfc0", "#ecdcb4"], soft: 70, opacity: 0.8, seed: "between", patches: 0.3 });
    const cloud = (x, y, w, hh, id, c = ["#fdf0da", "#f8e0c2", "#fbe9cf"], under = "#e8b39a") => {
      const r = makeRng("cl" + id), heads = Array.from({ length: 7 }, (_, i) => { const u = (i + 0.5) / 7, rise = Math.sin(Math.PI * u) ** 0.7; return ellipse(x + (u - 0.5) * w * 0.86, y - rise * hh * r.range(0.45, 0.72), w * r.range(0.1, 0.17), hh * r.range(0.24, 0.36), r.range(-0.3, 0.3)); });
      const shape = union([...heads, blob([[x - w / 2, y], [x - w * 0.3, y - hh * 0.4], [x + w * 0.3, y - hh * 0.42], [x + w / 2, y], [x + w * 0.2, y + hh * 0.08], [x - w * 0.25, y + hh * 0.06]])], { smooth: 4 });
      s.wash(shape, { color: c, patches: 0.6, pooling: 0.3, mottle: 0.8, rough: 0.7, wobble: 6, angle: -0.4, soft: 2, seed: id + "b" });
      s.wash(blob([[x - w * 0.46, y - 4], [x - w * 0.2, y - hh * 0.26], [x + w * 0.1, y - hh * 0.16], [x + w * 0.44, y - hh * 0.2], [x + w * 0.4, y + 6], [x, y + 10]]), { color: [under, "#d9b7b0"], within: shape, soft: 26, opacity: 0.62, seed: id + "u", patches: 0.2 });
      heads.slice(1, 5).forEach((e, i) => h.rub(s, blob(e.pts.filter((_, j) => j % 6 === 0).map(([a, b]) => [a - 6, b - 10])), "#fffaf0", { seed: id + "c" + i, within: shape, angle: -0.7, press: 0.55, film: 0.35 }));
      h.loose(s, curve([[x - w * 0.42, y - hh * 0.24], [x - w * 0.3, y - hh * 0.62], [x - w * 0.12, y - hh * 0.74], [x - w * 0.02, y - hh * 0.6]]), "#fff6e6", { seed: id + "l", width: 9 });
    };
    cloud(170, -760, 820, 420, "A"); cloud(980, -560, 760, 360, "B", ["#fbe6c8", "#f6d3b0", "#fff1dc"]); cloud(-380, -500, 620, 260, "C", ["#fbe3c6", "#f7d2b2"]); cloud(620, -1130, 520, 190, "D", ["#eef0dc", "#dfe9d8"], "#b9cfc4"); cloud(-260, -1090, 420, 170, "E", ["#eef0dc", "#e3ead6"], "#b9cfc4"); cloud(60, -1330, 460, 200, "I", ["#f6ecd4", "#f3dfc2"], "#d9b9a8"); cloud(1010, -1400, 560, 230, "J", ["#f6ecd4", "#f3dfc2"], "#d9b9a8");
    [[-300, -1240, 0], [500, -1000, 1], [900, -860, 2], [200, -1560, 3], [-100, -700, 4], [760, -420, 5], [240, -470, 6]].forEach(([x, y, i]) => { const r = makeRng("br" + i); s.wash(Array.from({ length: 4 }, (_, j) => { const a = x + r.range(-120, 120), b = y + j * 22 + r.range(-8, 8), w = r.range(130, 280); return limb([[a - w, b + 16], [a - w * 0.2, b - 6], [a + w, b - 22]], [6, r.range(16, 30), 4]); }), { color: i < 5 ? ["#9fd0c8", "#7db6ba", "#c4e0cd"] : ["#f8d49a", "#f3bd92", "#fbe6b4"], seed: "bs" + i, patches: 0.6, dry: 0.5, opacity: 0.6, rough: 0.9, angle: -0.12 }); });
    [[350, -900], [640, -1260], [900, -640], [-60, -1000]].forEach(([x, y], i) => h.sweep(s, curve([[x - 260, y + 30], [x, y], [x + 280, y - 34]]), ["#fff6e4", "#f7dcb6"], { seed: "ss" + i, count: 3, spread: 40, press: 0.55 }));
    cloud(330, -300, 460, 110, "F", ["#fbe7c4", "#f9d9b0"]); cloud(1130, -250, 420, 100, "G", ["#fbe7c4", "#f9d9b0"]); cloud(-420, -230, 360, 90, "H", ["#fbe7c4", "#f9d9b0"]);
    // The sun, low and pale, with the hand's rays round it.
    s.wash(ellipse(-60, -330, 190, 170), { color: "#fce9a8", soft: 80, opacity: 0.75, seed: "halo", patches: 0 }); s.wash(ellipse(-60, -330, 62, 60), { color: ["#fdf3c8", "#fbe39a"], seed: "sun", patches: 0.3, rough: 0.6, wobble: 4 });
    h.rub(s, ellipse(-66, -338, 44, 40), "#fffbe6", { seed: "sunr", press: 0.6 });
  });
}
export function hills(stage, h) {
  const far = (x) => -300 - 60 * Math.sin(x / 330 + 0.4) - 26 * Math.sin(x / 121), mid = (x) => -205 - 34 * Math.sin(x / 260 + 2.2) - 14 * Math.sin(x / 83 + 1);
  return sheet(stage, { x: -820, y: -460, w: 3380, h: 900, res: 0.9, seed: "hills" }, (s) => {
    h.ground(s, area(far, -840, 2600, 460), ["#a9b48a", "#b9ba8c", "#93a585", "#c9b98e"], { seed: "far", angle: -0.12, busy: 0.3, chalk: 0.4 });
    h.ground(s, area(mid, -840, 2600, 460), ["#7f9158", "#94a05c", "#6d8453", "#ab9f58"], { seed: "mid", angle: 0.1, busy: 0.55, chalk: 0.5 });
    const r = makeRng("trees");
    for (let i = 0; i < 26; i++) { const x = -760 + i * 130 + r.range(-45, 45), y = mid(x) + 8, k = r.range(0.6, 1.2); if (r() < 0.3) continue; const tall = r() < 0.4; h.thing(s, tall ? blob([[x - 9 * k, y], [x - 12 * k, y - 34 * k], [x, y - 74 * k], [x + 11 * k, y - 32 * k], [x + 8 * k, y]]) : blob([[x - 26 * k, y], [x - 34 * k, y - 22 * k], [x - 14 * k, y - 46 * k], [x + 14 * k, y - 44 * k], [x + 34 * k, y - 20 * k], [x + 24 * k, y + 2]]), tall ? ["#4b6440", "#58704a"] : ["#5f7a44", "#738a4b", "#4f6b40"], { seed: "t" + i, light: "#a7b266" }); }
    [[-500, 60], [300, 40], [1100, 60], [1900, 50]].forEach(([x, d], i) => h.sweep(s, curve([[x - 260, mid(x - 260) + d], [x, mid(x) + d - 10], [x + 300, mid(x + 300) + d]]), ["#c9c27a", "#dcd08c"], { seed: "hs" + i, count: 3, spread: 26 }));
  });
}
// ---------- the field beyond the road ----------
export const PF = 0.6;
const river0 = PF * S(5.6), river1 = PF * S(9.7) + 120;
export const fieldTop = (x) => PF * base(x / PF) - 118 - 14 * Math.sin(x / 170) - 7 * Math.sin(x / 61) - 74 * ss(PF * S(8.6), PF * S(9.9), x) * (1 - 0.65 * ss(PF * S(10.6), PF * S(12), x)) + 34 * ss(river0 - 260, river0, x) * (1 - ss(river1 - 160, river1 + 60, x));
export const heronX = PF * (S(Q.T.heron[0]) + 124) + 300, riverY = (x) => fieldTop(x) + 26;
export function fields(stage, h) {
  const end = PF * (xLip + 1700), cuts = [-760, 780, 2280, end], out = [];
  const looks = [["#a9ad4c", "#bdb555", "#93a045", "#cfb65a"], ["#8fa650", "#a3b25a", "#7c9a50", "#c0b862"], ["#c6a94c", "#d6b858", "#b0a04a", "#a5a34a"]];
  for (let i = 0; i < 3; i++) {
    const x0 = cuts[i] - (i ? 170 : 0), x1 = cuts[i + 1] + 20; let lo = 1e9, hi = -1e9; for (let x = x0; x <= x1; x += 20) { lo = Math.min(lo, fieldTop(x)); hi = Math.max(hi, fieldTop(x)); }
    out.push(sheet(stage, { x: x0, y: lo - 90, w: x1 - x0, h: hi - lo + 640, res: 1, seed: "field" + i, torn: i ? 150 : 0 }, (s) => {
      const c = looks[i], bot = hi + 600;
      h.ground(s, area(fieldTop, x0 - 20, x1 + 20, bot), c, { seed: "f" + i, angle: -0.08, busy: 0.6, chalk: 0.55 });
      const r = makeRng("fd" + i);
      if (i === 0) for (let k = 0; k < 13; k++) { const x = r.range(x0, x1), y = fieldTop(x) + r.range(20, 100); h.touches(s, curve([[x - 100, y + 6], [x, y], [x + 110, y + 4]]), 16, ["#d9472b", "#e2603a", "#c83a26"], { seed: "pf" + k, size: [4, 11], spread: 9, chalk: k % 3 === 0 }); }
      if (i === 1) {
        const a = Math.max(x0, river0 - 60), b = Math.min(x1, river1 + 40), top = (x) => riverY(x) - 14 * ss(a, a + 160, x) * (1 - ss(b - 160, b, x)), low = (x) => riverY(x) + 6 + 82 * ss(a, a + 240, x) * (1 - ss(b - 240, b, x));
        h.ground(s, band(top, low, a, b), ["#8fbdb4", "#a9cdb9", "#7dadad", "#d9dcb4"], { seed: "riv", angle: 0.02, busy: 0.3, chalk: 0.4 });
        for (let k = 0; k < 6; k++) { const x = a + 90 + ((b - a - 180) * k) / 5; h.loose(s, curve([[x - 60, riverY(x) + 14 + (k % 3) * 14], [x, riverY(x) + 11 + (k % 3) * 14], [x + 70, riverY(x) + 15 + (k % 3) * 14]]), "#f4efd2", { seed: "rl" + k, width: 5 }); }
        for (let k = 0; k < 12; k++) { const x = r.range(a, b), y = k % 2 ? riverY(x) - 8 : riverY(x) + 78 * ss(a, a + 200, x) * (1 - ss(b - 200, b, x)); s.stroke(Array.from({ length: 6 }, (_, j) => { const q = x + j * 6 + r.range(-3, 3), t = r.range(22, 50); return curve([[q, y + 6], [q - 1, y - t / 2], [q - 4 + r.range(-4, 4), y - t]]); }), { color: ["#6d7d3a", "#8a8f45"], width: 4, tooth: 0.6, seed: "reed" + k }); }
      }
      if (i === 2) for (let k = 0; k < 10; k++) { const x = r.range(x0, x1), y = fieldTop(x) + r.range(30, 110), sl = base(x / PF + 100) - base(x / PF); h.sweep(s, curve([[x - 160, y - sl * 1.0], [x, y], [x + 160, y + sl * 1.0]]), ["#ecd27a", "#8f9540", "#f0dfa0"], { seed: "fs" + k, count: 3, spread: 16 }); }
      for (let k = 0; k < 5; k++) { const x = r.range(x0 + 60, x1 - 60); if (i === 1 && x > river0 - 80 && x < river1 + 80) continue; const y = fieldTop(x) + 6, g = r.range(0.7, 1.2); h.thing(s, blob([[x - 40 * g, y], [x - 48 * g, y - 20 * g], [x - 16 * g, y - 42 * g], [x + 22 * g, y - 38 * g], [x + 46 * g, y - 14 * g], [x + 38 * g, y + 3]]), ["#6f8740", "#839a48", "#5c773c"], { seed: "bush" + i + k, light: "#b7bb62" }); }
    }));
  }
  return out;
}
// ---------- road and near verge ----------
export function roads(stage, h) {
  const end = xLip + 1400, n = 5, out = [], wide = (end + 760) / n, themes = [["#8c9a3c", "#a4a645", "#74893a", "#c2ad4c"], ["#84983f", "#9aa848", "#6c8740", "#b7b155"], ["#7a9446", "#92a550", "#628042", "#adae58"], ["#a99a42", "#c0a94a", "#8d9140", "#cfb657"], ["#b99f45", "#cbb052", "#9a9641", "#d9c16a"]];
  for (let i = 0; i < n; i++) {
    const x0 = -760 + i * wide - (i ? 170 : 0), x1 = -760 + (i + 1) * wide + 20; let lo = 1e9, hi = -1e9; for (let x = x0; x <= x1; x += 20) { lo = Math.min(lo, road(x)); hi = Math.max(hi, road(x)); }
    out.push(sheet(stage, { x: x0, y: lo - 100, w: x1 - x0, h: hi - lo + 520, res: i < 2 ? 1.35 : 1.1, seed: "road" + i, torn: i ? 150 : 0 }, (s) => {
      const c = themes[i], bot = hi + 440, r = makeRng("rd" + i);
      h.ground(s, area((x) => road(x) - 34 - 5 * Math.sin(x / 43), x0 - 20, x1 + 20, bot), c, { seed: "verge" + i, angle: 0.06, busy: 0.7, chalk: 0.5 });
      const tr = (x) => road(x) - 20 + 3 * Math.sin(x / 71), br = (x) => road(x) + 34 + 5 * Math.sin(x / 57 + 1);
      h.ground(s, band(tr, br, x0 - 20, x1 + 20), ["#e6c597", "#dcb485", "#eed3aa", "#d3a87c"], { seed: "way" + i, angle: 0.03, busy: 0.55, chalk: 0.7 });
      for (let k = 0; k < 7; k++) { const x = r.range(x0, x1); h.loose(s, curve([[x - 90, road(x - 90) + 14 + (k % 3) * 6], [x, road(x) + 13 + (k % 3) * 6], [x + 120, road(x + 120) + 15 + (k % 3) * 6]]), k % 2 ? "#b98a62" : "#f7e6c4", { seed: "rut" + i + k, width: 6 }); }
      // Tufts that cross both edges of the road.
      for (let k = 0; k < 46; k++) { const x = r.range(x0, x1), near = r() < 0.6, y = near ? br(x) + 6 : tr(x) + 2, t = near ? r.range(20, 44) : r.range(14, 30), lean = 10 * ss(xSlope, xSlope + 500, x); if (x > xShore + 60) continue; s.stroke(Array.from({ length: 5 }, (_, j) => { const q = x + j * 5 + r.range(-3, 3), a = r.range(-9, 9) - lean, m = t * r.range(0.6, 1); return curve([[q, y + 4], [q + a * 0.3, y - m * 0.5], [q + a, y - m]]); }), { color: [c[2], mix(c[2], "#3f5a2c", 0.5), c[3]], width: near ? 4.2 : 3.4, tooth: 0.55, taper: 0.8, seed: "tuft" + i + k }); }
      const hot = i < 2 ? ["#dc4a2c", "#e8683e", "#c73a28"] : i === 2 ? ["#f5ead0", "#f1d873", "#fff6e2"] : ["#f0d56a", "#f7ead0", "#a987a8"];
      for (let k = 0; k < 12; k++) { const x = r.range(x0, x1), y = road(x) + r.range(80, 330); if (x > xShore) continue; h.touches(s, curve([[x - 80, y + 8], [x, y], [x + 80, y + 6]]), 9, hot, { seed: "hot" + i + k, size: i < 2 ? [9, 22] : [6, 14], spread: 20, chalk: k % 4 === 0 }); }
      for (let k = 0; k < 4; k++) { const x = r.range(x0 + 100, x1 - 100), y = road(x) + r.range(120, 260); h.sweep(s, curve([[x - 220, y + 8], [x, y - 10], [x + 240, y + 6]]), [c[3], tint(c[1], { l: 0.1 })], { seed: "vs" + i + k, count: 3, spread: 50 }); }
      if (x1 > xShore) {
        s.wash(band((x) => road(x) - 26, (x) => road(x) + 30 + 260 * ss(xShore - 160, xShore + 200, x), xShore - 160, x1 + 20), { color: ["#e9cfa0", "#dfc08e"], seed: "sand", patches: 0.5, wobble: 5 });
        h.ground(s, area((x) => yLake - 6 + 5 * Math.sin(x / 40) + 300 * (1 - ss(xShore - 40, xShore + 230, x)) ** 1.5, xShore - 40, x1 + 20, bot), ["#7db5ad", "#94c4b4", "#6aa5a5", "#cfdcb4"], { seed: "bay", angle: 0.02, busy: 0.5 });
      }
    }));
  }
  return out;
}
/** Near clumps that pass in front, close to the eye. */
export function clumps(stage, h) {
  const make = (id, hot, c, tall) => sheet(stage, { x: -170, y: -230, w: 340, h: 330, res: 1.25, seed: "cl" + id }, (s) => {
    const r = makeRng("cl" + id), rows = [];
    for (let k = 0; k < 34; k++) { const q = r.range(-105, 105), m = tall * r.range(0.45, 1) * (1 - Math.abs(q) / 210), a = q * 0.3 + r.range(-20, 20); rows.push(limb([[q, 100], [q + a * 0.35, 90 - m * 0.55], [q + a, 90 - m]], [r.range(7, 12), 7, 1.5])); }
    s.wash(rows.slice(0, 17), { color: [c[0], c[1]], seed: "g1", patches: 0.2 }); s.wash(rows.slice(17), { color: [c[2], c[1]], seed: "g2", patches: 0.2 });
    s.stroke(rows.slice(4, 12).map((l) => ({ closed: false, pts: l.pts.slice(0, Math.floor(l.pts.length / 2)) })), { color: c[3], width: 3, tooth: 0.8, seed: "g3" });
    for (let k = 0; k < hot; k++) { const x = r.range(-95, 95), y = 60 - tall * r.range(0.55, 1.05), z = r.range(15, 25); s.stroke(curve([[x * 0.7, 100], [x * 0.86, (y + 90) / 2], [x, y]]), { color: c[0], width: 4, tooth: 0.3, seed: "st" + k });
      const f = blob([[x - z, y - z * 0.2], [x - z * 0.7, y - z * 0.9], [x - z * 0.1, y - z * 0.72], [x + z * 0.6, y - z], [x + z, y - z * 0.2], [x + z * 0.6, y + z * 0.5], [x, y + z * 0.7], [x - z * 0.6, y + z * 0.5]]);
      s.wash(f, { color: k % 3 ? ["#dc4428", "#ea6a3c"] : ["#c53524", "#dc4a2c"], seed: "p" + k, patches: 0.6, pooling: 0.7, wobble: 2 }); s.stroke([curve([[x - z * 0.7, y - z * 0.5], [x - z * 0.2, y], [x, y + z * 0.5]])], { color: "#f39a6a", width: 3, tooth: 0.8, seed: "ph" + k }); s.dabs([[x + 1, y - z * 0.05]], { color: "#4a1f1c", size: [z * 0.36, z * 0.44], tooth: 0.2, seed: "pc" + k }); }
  });
  // The first flowers of the film, set one by one: all upright, no two alike, never one under another.
  const early = (id, list) => sheet(stage, { x: -170, y: -230, w: 340, h: 330, res: 1.25, seed: "early" + id }, (s) => {
    const r = makeRng("early" + id), rows = Array.from({ length: 20 }, () => { const q = r.range(-120, 120), m = r.range(40, 105), a = q * 0.2 + r.range(-16, 16); return limb([[q, 100], [q + a * 0.35, 90 - m * 0.55], [q + a, 90 - m]], [r.range(6, 10), 6, 1.5]); });
    s.wash(rows, { color: ["#4f6a2e", "#6f8436", "#8a9a3e"], seed: "g", patches: 0.2 });
    list.forEach(([x, y, z, lean], k) => {
      s.stroke(curve([[x - lean * 26, 100], [x - lean * 12, (y + 100) / 2], [x, y + z * 0.5]]), { color: "#4f6a2e", width: 4.4, tooth: 0.3, seed: "st" + k });
      const j = () => r.range(0.86, 1.14), P = (u, v) => [x + (u * Math.cos(lean * 0.3) - v * Math.sin(lean * 0.3)) * z, y + (u * Math.sin(lean * 0.3) + v * Math.cos(lean * 0.3)) * z];
      const f = blob([P(-1.05 * j(), -0.25), P(-0.75, -0.85 * j()), P(-0.3, -0.72 * j()), P(0.1, -0.98 * j()), P(0.55, -0.8 * j()), P(1.02 * j(), -0.35), P(0.8, 0.35 * j()), P(0.3, 0.68), P(-0.3, 0.7), P(-0.82, 0.32 * j())]);
      s.wash(f, { color: k % 2 ? ["#c53524", "#dc4a2c"] : ["#dc4428", "#ea6a3c"], seed: "p" + k, patches: 0.6, pooling: 0.7, wobble: 2 });
      s.wash(blob([P(-0.75, 0), P(-0.2, -0.3), P(0.5, -0.12), P(0.78, 0.1), P(0.3, 0.62), P(-0.35, 0.62)]), { color: ["#e8603a", "#d2402a"], within: f, seed: "pp" + k, patches: 0.5, pooling: 0.8, opacity: 0.8 });
      s.stroke([curve([P(-0.6, -0.55), P(-0.25, -0.35)]), curve([P(0.2, -0.7), P(0.35, -0.35)])], { color: "#f39a6a", width: 3.4, tooth: 0.8, seed: "ph" + k }); s.dabs([P(0.05, -0.08)], { color: "#4a1f1c", size: [z * 0.32, z * 0.4], tooth: 0.2, seed: "pc" + k });
    });
  });
  const firsts = [early("a", [[-58, -62, 24, -0.3], [64, -8, 17, 0.5]]), early("b", [[6, -96, 26, 0.35]]), early("c", [[-84, -14, 18, -0.6], [-4, -74, 21, 0.1], [92, -40, 23, 0.4]]), early("d", [[48, -58, 22, -0.4]]), early("e", [[-70, -88, 20, 0.3], [30, -26, 25, -0.2]])];
  const g = ["#4f6a2e", "#6f8436", "#8a9a3e", "#c3bd62"], w = ["#8a7a30", "#b0963c", "#cbb04a", "#efdc92"], a = ["#42652f", "#5f7f3a", "#7f9a48", "#b9c26a"];
  return { firsts, poppy: [make("a", 5, g, 170), make("b", 7, g, 200), make("c", 3, g, 140)], green: [make("d", 0, a, 190), make("e", 0, a, 150)], gold: [make("f", 0, w, 200), make("g", 0, w, 160)] };
}
// ---------- what they wait on ----------
export function props(stage, h) {
  const post = sheet(stage, { x: -60, y: -120, w: 260, h: 150, res: 1.5, seed: "post" }, (s) => { h.thing(s, [limb([[0, 14], [2, -40], [0, -90]], [28, 25, 24], { cap: 0 })], ["#a98a66", "#8f7253", "#c0a27a"], { seed: "po", light: "#e0c9a0", angle: 1.5 }); h.thing(s, limb([[6, -60], [90, -52], [190, -58]], [13, 11, 12]), ["#a98a66", "#8f7253"], { seed: "ra", light: "#e0c9a0", angle: 0 }); h.thing(s, limb([[150, 14], [152, -76]], [22, 19], { cap: 0 }), ["#97795a", "#8f7253"], { seed: "po2", light: "#d9c096", angle: 1.5 }); s.stroke(curve([[-6, -80], [-4, -40], [-7, 0]]), { color: "#6b4f38", width: 3, tooth: 0.6, seed: "gr" }); });
  const stone = sheet(stage, { x: -70, y: -80, w: 140, h: 110, res: 1.5, seed: "stone" }, (s) => { const b = blob([[-52, 14], [-48, -30], [-22, -56], [18, -57], [44, -34], [54, 14]]); h.thing(s, b, ["#a59f90", "#8f8a7e", "#b9b2a0"], { seed: "st", light: "#e2dcc8" }); s.wash(blob([[-46, -30], [-20, -58], [20, -58], [34, -44], [10, -40], [-14, -44], [-34, -22]]), { color: ["#8a9a4a", "#768a42"], within: b, seed: "moss", patches: 0.4 }); });
  const wall = sheet(stage, { x: -190, y: -180, w: 380, h: 210, res: 1.3, seed: "wall" }, (s) => { const r = makeRng("w"); h.thing(s, blob([[-170, 16, 1], [-166, -130], [-60, -146], [60, -142], [166, -134], [172, 16, 1]]), ["#b7a48a", "#a18f78", "#c9b79a"], { seed: "wb", light: "#e6d7b8" }); for (let k = 0; k < 15; k++) { const x = -140 + (k % 5) * 66 + r.range(-10, 10), y = -112 + Math.floor(k / 5) * 44; s.wash(blob([[x - 26, y - 14], [x + 22, y - 17], [x + 28, y + 12], [x - 24, y + 14]]), { color: [["#c7b394", "#b29b7e", "#a89a88"][k % 3], "#bba88b"], seed: "br" + k, patches: 0.4, wobble: 3, pooling: 0.6 }); } s.wash(blob([[-176, -132], [-60, -152], [60, -149], [176, -138], [172, -122], [0, -134], [-172, -118]]), { color: ["#d9c6a2", "#c9b38e"], seed: "cap", patches: 0.4 }); });
  const rock = sheet(stage, { x: -170, y: -160, w: 340, h: 190, res: 1.3, seed: "rock" }, (s) => { const b = blob([[-150, 18], [-132, -48], [-92, -104], [-40, -118], [50, -119], [96, -96], [138, -36], [154, 18]]); h.thing(s, b, ["#a3938a", "#8c7f7a", "#b9a698"], { seed: "ro", light: "#e2d0ba", angle: 0.9 }); h.rub(s, blob([[40, -110], [96, -92], [140, -30], [150, 14], [60, 10]]), "#6b5c5c", { seed: "rs", within: b, press: 0.5 }); s.stroke([curve([[-60, -100], [-44, -60], [-66, -20]]), curve([[30, -104], [22, -70], [44, -40]])], { color: "#6b5c5c", width: 4, tooth: 0.6, seed: "crk" }); });
  return { duck: post, frog: stone, cat: wall, goat: rock };
}
// ---------- bicycle ----------
export function bicycle(stage, h, P, k) {
  const RED = ["#d2342a", "#bb2621", "#e24a37"], DK = ["#8f1c1b", "#7c1817"], line = LINE.bike;
  const frame = makeRig(stage, {
    id: "bike", k, box: { x: -110, y: -260, w: 440, h: 300 },
    joints: { base: { at: [0, -64], tip: [250, -64] }, top: { at: [20, -170], tip: [240, -178] } },
    parts: [{ name: "frame", bones: ["base", "top"], stiff: 2.2, fill(s) {
      const tube = (pts, w, c = RED, id) => { s.wash(limb(pts, w), { color: c, seed: "tb" + id, patches: 0.4, family: 0.1, wobble: 1.4 }); s.contour(limb(pts, w), { color: line, width: 2.6, vary: 1.4, breaks: 0.2, slip: 1.4, wobble: 1.4, seed: "tl" + id }); };
      tube([[-72, -147], [56, -147]], 7, ["#6b4a3a", "#7d5844"], "rack"); tube([[-56, -146], [0, -66]], 5, ["#6b4a3a", "#7d5844"], "rst");
      tube([[0, -64], [105, -64]], 7, DK, "cs"); tube([[0, -64], [62, -142]], 7, DK, "ss");
      tube([[105, -64], [60, -160]], 11, RED, "st"); tube([[105, -64], [219, -152]], 13, RED, "dt"); tube([[64, -140], [216, -164]], 11, RED, "tt");
      tube([[214, -196], [224, -138], [238, -96], [250, -64]], [11, 12, 9, 7], RED, "fk");
      tube([[196, -205], [214, -216], [240, -214], [264, -207], [286, -206]], 8, ["#6b5a4c", "#8a7663"], "hb"); s.wash(limb([[192, -204], [212, -214]], 12), { color: "#3f2a22", seed: "grip", patches: 0 }); s.wash(limb([[272, -207], [292, -206]], 12), { color: "#3f2a22", seed: "grip2", patches: 0 });
      P.subj(s, blob([[22, -160], [30, -170], [66, -166], [100, -164], [104, -156], [70, -152], [30, -150]]), { color: ["#5a3626", "#4a2c20"], line: "#2f1a12", seed: "saddle", light: false, width: 3 });
      s.wash([ellipse(105, -64, 13, 13), ellipse(0, -64, 8, 8), ellipse(250, -64, 8, 8)], { color: ["#caa04a", "#b98a3a"], seed: "cog", patches: 0 }); s.contour(ellipse(105, -64, 13, 13), { color: "#6b4a1c", width: 2.4, seed: "cogl" });
    } }],
  });
  const wheel = (blur) => sheet(stage, { x: -72, y: -72, w: 144, h: 144, res: k, seed: "wheel" + blur }, (s) => {
    s.wash(ring(0, 0, 63, 63, 10), { color: ["#4b3730", "#3d2c27"], seed: "ty", patches: 0.4, wobble: 1.5 }); s.wash(ring(0, 0, 53, 53, 4), { color: ["#d9b98a", "#c7a474"], seed: "rim", patches: 0 });
    const n = 8; s.stroke(Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI + 0.1 * Math.sin(i * 5); return curve([[7 * Math.cos(a), 7 * Math.sin(a)], [52 * Math.cos(a), 52 * Math.sin(a)]]); }), { color: "#8a6a50", width: 2.8, tooth: 0.35, taper: 0.1, wobble: 1, seed: "sp" });
    s.wash(ellipse(26, -22, 8, 5, -0.7), { color: "#f2b634", seed: "refl", patches: 0 }); s.wash(ellipse(0, 0, 9, 9), { color: ["#caa04a", "#b98a3a"], seed: "hub", patches: 0 }); s.contour(ellipse(0, 0, 64, 64), { color: "#2f1f1a", width: 2.8, vary: 1.5, breaks: 0.2, slip: 1.2, seed: "tyl" });
  });
  const crank = (far) => sheet(stage, { x: -10, y: -10, w: 50, h: 20, res: k, seed: "crank" + far }, (s) => { s.wash(limb([[0, 0], [Q_CR, 0]], [9, 7]), { color: far ? "#7c5f3a" : "#caa04a", seed: "cr" + far, patches: 0 }); s.contour(limb([[0, 0], [Q_CR, 0]], [9, 7]), { color: "#5b3a18", width: 2, seed: "crl" + far }); });
  const pedal = sheet(stage, { x: -22, y: -10, w: 44, h: 20, res: k, seed: "pedal" }, (s) => s.wash(limb([[-15, 0], [15, 0]], 8), { color: "#3f2a22", seed: "pd", patches: 0 }));
  const bell = sheet(stage, { x: -24, y: -34, w: 48, h: 46, res: k * 1.3, seed: "bell" }, (s) => { const b = blob([[-18, 0], [-16, -14], [0, -24], [16, -14], [18, 0], [0, 4]]); P.subj(s, b, { color: ["#eec04a", "#dba534"], line: "#7a5214", seed: "be", width: 2.8, light: false }); s.wash(ellipse(0, -26, 4.5, 4), { color: "#b98324", seed: "bk", patches: 0 }); s.stroke(curve([[-9, -8], [-6, -15], [0, -18]]), { color: "#fff3c4", width: 3, tooth: 0.3, seed: "bs" }); });
  return { frame, wheel: wheel(false), crankN: crank(false), crankF: crank(true), pedal, bell };
}
const Q_CR = 23;
/** The umbrella, closed at 0 and open at 1. (0,0) is the grip of its handle. */
export function umbrellas(stage, h, P, k) {
  const C = ["#2f8f86", "#26797a", "#45a394"], line = "#174a48";
  return [0, 0.25, 0.6, 1.12, 1].map((o, i) => sheet(stage, { x: -170, y: -250, w: 340, h: 280, res: k, seed: "umb" }, (s) => {
    s.stroke(curve([[0, -200], [0, 0], [3, 14], [12, 16], [16, 6]]), { color: "#7d5230", width: 7, tooth: 0.15, taper: 0.1, wobble: 0.6, seed: "shaft" });
    const w = 12 + 126 * o, tip = -212, rim = -66 - 74 * Math.min(1, o) + (o > 1 ? -14 : 0), n = 5, pts = [[0, tip, 1], [w * 0.45, tip + (rim - tip) * 0.16 + 4], [w * 0.84, tip + (rim - tip) * 0.52], [w, rim, 1]];
    for (let j = n - 1; j >= 0; j--) { const a = -w + (2 * w * (j + 1)) / n, b = -w + (2 * w * j) / n; pts.push([(a + b) / 2, rim - 11 * Math.min(1, o)], [b, rim, 1]); }
    pts.push([-w * 0.84, tip + (rim - tip) * 0.52], [-w * 0.45, tip + (rim - tip) * 0.16 + 4]);
    const dome = blob(pts); P.subj(s, dome, { color: C, line, seed: "dome", angle: -0.6, width: 4, light: "#7cc0b0", inner: o > 0.4 ? [curve([[0, tip], [-w * 0.3, (tip + rim) / 2 - 8], [-w * 0.6, rim]]), curve([[0, tip], [w * 0.06, (tip + rim) / 2], [-w * 0.2 + w * 0.4, rim]])] : [curve([[0, tip + 10], [-3, rim]])] });
    const dots = [[-0.62, 0.72], [-0.3, 0.4], [-0.05, 0.75], [0.12, 0.28], [0.42, 0.62], [0.72, 0.86], [-0.34, 0.92], [0.3, 0.95], [-0.8, 0.98]].map(([u, v]) => [u * w, tip + (rim - tip) * v]);
    s.wash(dots.map(([x, y]) => ellipse(x, y, Math.max(3, 11 * Math.min(1, o) + 2), 10, 0.2)), { color: ["#fbeecb", "#f3dfb0"], within: dome, seed: "dots", patches: 0, pooling: 0.4 });
    s.stroke(curve([[0, tip + 2], [0, tip - 14]]), { color: "#7d5230", width: 5, tooth: 0.1, seed: "tip" });
  }));
}
// ---------- lake ----------
export function lake(stage, h) {
  const cx = Q.LAKE(), X0 = cx - 900, X1 = cx + 820, top = yLake - 205, back = sheet(stage, { x: X0, y: top - 90, w: X1 - X0, h: 760, res: 1.25, seed: "lake" }, (s) => {
    const rows = [["#e8dcae", "#cfdcb4", "#f1dfae"], ["#a9cdb6", "#93c1b2", "#c6d8b2"], ["#74b0aa", "#8abdae", "#62a0a2"], ["#4f8f95", "#5f9f9d", "#437f8a"]], ed = [top, top + 70, top + 180, top + 330, top + 700];
    h.ground(s, area((x) => ed[0], X0 - 20, X1 + 20, ed[2]), rows[0], { seed: "w0", angle: 0.01, busy: 0.2 });
    for (let i = 1; i < 4; i++) h.ground(s, area((x) => ed[i] + 12 * Math.sin(x / (120 + i * 30) + i), X0 - 20, X1 + 20, ed[Math.min(4, i + 1)] + (i < 3 ? 60 : 0)), rows[i], { seed: "w" + i, angle: 0.02, busy: 0.35, chalk: 0.4 });
    for (let i = 1; i < 4; i++) s.wash(band((x) => ed[i] - 16 + 12 * Math.sin(x / (120 + i * 30) + i), (x) => ed[i] + 30 + 12 * Math.sin(x / (120 + i * 30) + i), X0 - 20, X1 + 20), { color: [rows[i - 1][1], rows[i][1]], soft: 14, opacity: 0.6, seed: "wb" + i });
    const r = makeRng("glint"); for (let k = 0; k < 34; k++) { const u = r(), y = top + 14 + 560 * u * u, x = r.range(X0, X1), w = 24 + 120 * u; h.loose(s, curve([[x - w, y + 2], [x, y - 3 * u - 1], [x + w, y + 3]]), k % 3 ? "#f6ecc6" : "#3f7c84", { seed: "gl" + k, width: 3 + 6 * u }); }
    h.sweep(s, curve([[cx - 700, top + 34], [cx, top + 26], [cx + 700, top + 36]]), ["#fff3cc", "#f8dfa6"], { seed: "sunw", count: 7, spread: 22 });
    // far bank
    h.ground(s, area((x) => top - 26 - 12 * Math.sin(x / 130) - 6 * Math.sin(x / 47), X0 - 20, X1 + 20, top + 5), ["#7f9554", "#96a55a", "#6c854e"], { seed: "bank", angle: 0.05, busy: 0.6 });
    for (let k = 0; k < 14; k++) { const x = X0 + 60 + k * 122 + r.range(-40, 40), g = r.range(0.6, 1.15), y = top - 16; h.thing(s, blob([[x - 34 * g, y], [x - 40 * g, y - 22 * g], [x - 14 * g, y - 52 * g], [x + 18 * g, y - 48 * g], [x + 40 * g, y - 18 * g], [x + 32 * g, y + 4]]), ["#5f7a44", "#738a4b", "#4f6b40"], { seed: "lt" + k, light: "#b2ba68" }); }
    s.wash(band(() => top + 2, (x) => top + 20 + 5 * Math.sin(x / 30), X0 - 20, X1 + 20), { color: ["#8aa26a", "#a5b37a"], soft: 6, opacity: 0.6, seed: "bankr" });
  });
  // The same painting from the waterline down, laid in front of whoever is in the water.
  const r = makeRng("line"), n = noise(r, 101), m = noise(r, 83), wy = (yLake - back.y) * back.res;
  const front = { ...back, l: mask(stage, back.l, (px, py, a) => a * clamp((py - wy - 5 * n(px / 60) - 2 * m(px / 13)) / 4 + 0.5)) };
  return { back, front };
}
export function waterBits(stage, h) {
  const ringOf = (id, c) => sheet(stage, { x: -150, y: -44, w: 300, h: 88, res: 1.3, seed: id }, (s) => { [0, 1].forEach((i) => h.loose(s, ellipse(0, 0, 134 - i * 34, 30 - i * 9), c[i], { seed: id + i, width: 7 - i * 2, press: 0.75 })); });
  const crown = (id, k) => sheet(stage, { x: -170, y: -260, w: 340, h: 290, res: 1.2, seed: id }, (s) => {
    const r = makeRng(id), jets = Array.from({ length: 13 }, (_, i) => { const u = (i / 12) * 2 - 1, H = (70 + 120 * k) * (1 - 0.45 * u * u) * r.range(0.6, 1.1), W = (60 + 70 * k) * u; return limb([[u * 56, 12], [u * 66 + W * 0.3, -H * 0.55], [u * 60 + W, -H]], [30, 20 - 8 * k, 4]); });
    s.wash([...jets, ellipse(0, 6, 92, 20)], { color: ["#cfe6d2", "#a7d0c2", "#eef4dc"], seed: "j", patches: 0.7, pooling: 0.5, wobble: 4, rough: 0.7 }); s.stroke(jets.filter((_, i) => i % 2).map((j) => ({ closed: false, pts: j.pts.slice(2, Math.floor(j.pts.length * 0.45)) })), { color: "#5fa39f", width: 4, tooth: 0.7, seed: "jl" });
    h.rub(s, blob([[-70, -10], [-40, -70 - 60 * k], [40, -70 - 60 * k], [70, -10]]), "#fffdf0", { seed: "jr", angle: 1.4, press: 0.6 });
  });
  const drop = [0, 1, 2].map((i) => sheet(stage, { x: -14, y: -14, w: 28, h: 28, res: 1.4, seed: "dr" + i }, (s) => { s.wash(ellipse(0, 0, 9 - i * 2, 7.5 - i, i), { color: i % 2 ? "#eef4dc" : "#a7d0c2", seed: "d", patches: 0 }); s.contour(ellipse(0, 0, 9 - i * 2, 7.5 - i, i), { color: "#4d8d8c", width: 2, breaks: 0.3, seed: "dl" }); }));
  const ding = sheet(stage, { x: -70, y: -70, w: 140, h: 140, res: 1.6, seed: "ding" }, (s) => [-2.5, -2.05, -1.57, -1.1, -0.65].forEach((a, i) => s.stroke(curve([[34 * Math.cos(a), 34 * Math.sin(a)], [(52 + (i % 2) * 8) * Math.cos(a), (52 + (i % 2) * 8) * Math.sin(a)]]), { color: "#e8a92e", width: 6, tooth: 0.45, taper: 0.5, seed: "dg" + i })));
  // His warm colour broken on the water below him, and a pale line where fur meets lake.
  const wet = sheet(stage, { x: -260, y: -30, w: 520, h: 230, res: 1.2, seed: "wet" }, (s) => {
    s.wash([ellipse(80, 70, 120, 62), ellipse(-90, 60, 90, 50)], { color: ["#8f6a48", "#7a6a5c"], soft: 34, opacity: 0.42, patches: 0, seed: "wsoft" });
    const r = makeRng("wet"); for (let i = 0; i < 15; i++) { const y = 14 + i * 11, w = (150 - i * 6) * r.range(0.5, 1), x = r.range(-60, 60); const c = x > -10 ? ["#a9713f", "#8a5835"] : i % 2 ? ["#efe2c8", "#d9c7a4"] : ["#55465a", "#6b5a70"]; s.wash(limb([[x - w, y + 2], [x, y - 2], [x + w, y + 3]], [3, 15 - i * 0.6, 3]), { color: c, seed: "wr" + i, opacity: 0.62 - i * 0.025, dry: 0.4, patches: 0.4, rough: 0.8 }); }
    h.loose(s, curve([[-205, 4], [-120, 9], [-20, 7], [90, 10], [190, 3]]), "#f8f2d8", { seed: "w1", width: 8, press: 0.85 }); h.loose(s, curve([[-150, 24], [-20, 30], [140, 22]]), "#f8f2d8", { seed: "w2", width: 5 }); h.loose(s, curve([[-200, 1], [-60, 3], [120, 3], [180, 0]]), "#2f6f78", { seed: "w3", width: 4, press: 0.7 });
  });
  return { wet, ringA: ringOf("ra", ["#f6f1d4", "#4f9293"]), crowns: [crown("c0", 0.1), crown("c1", 0.6), crown("c2", 1)], drop, ding };
}
/** Chalk lines of wind, and dust. */
export function airBits(stage, h) {
  const wind = [0, 1, 2].map((i) => sheet(stage, { x: -190, y: -30, w: 380, h: 60, res: 1, seed: "wind" + i }, (s) => h.loose(s, curve([[-170, 6 - i * 4], [-60, -6], [60, 6 + i * 3], [170, -4]]), "#fff6de", { seed: "w" + i, width: 6 - i, press: 0.6 })));
  const puff = [0, 1].map((i) => sheet(stage, { x: -40, y: -40, w: 80, h: 60, res: 1.4, seed: "puff" + i }, (s) => { s.wash(blob([[-28, 6], [-24, -12], [-6, -22], [16, -16], [28, 4], [8, 10]]), { color: ["#f0d9b0", "#dfc090"], soft: 5, opacity: 0.85, seed: "p", patches: 0.4 }); h.rub(s, blob([[-20, 2], [-10, -16], [14, -12], [20, 2]]), "#fbeecf", { seed: "pr", press: 0.5, width: 5 }); }));
  const feather = sheet(stage, { x: -30, y: -14, w: 60, h: 28, res: 1.6, seed: "feather" }, (s) => { s.wash(blob([[-24, 2], [-6, -8], [18, -5], [25, 0], [16, 5], [-8, 6]]), { color: ["#fbf3e0", "#ead9ba"], seed: "f", patches: 0.2 }); s.stroke(curve([[-28, 3], [0, 0], [24, 0]]), { color: "#8d6a45", width: 2, seed: "fl" }); });
  return { wind, puff, feather };
}
