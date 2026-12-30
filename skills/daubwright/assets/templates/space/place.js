// The place: a slab of terraced stone adrift in mist, with a tower, standing stones and a walker. It only shows what the
// parts do. Replace the subject, the palette and the land with the brief's.
import { arc, blob, camera, curve, ellipse, limb, makeRng, poly, rect, scatter, union } from "./engine/index.js";
import { createSpace } from "./engine/space.js";

// This place's colours. Choose others to suit the brief; the paint, the chalk and the loose line stay.
const LINE = "#6b2c1a", PEACH = "#8ca6cf", CREAM = "#e9dcc3", LILAC = "#c3cbdc", MIST = "#d3d6de", OLIVE = "#8a4f3a", OCHRE = "#c98a4b", PALE = "#eee3cf", WHITE = "#fbf6f0", CORAL = "#e2b23c", DEEP = "#4a2a1e", W = 64, D = 48;
/** The slab's outline as a share of its width and depth, 1 at the edge. */
const edge = (x, z) => { const a = Math.atan2(z / D, x / W); return Math.hypot((x / W) * 2, (z / D) * 2) / (0.86 + 0.06 * Math.sin(a * 3 + 1) + 0.04 * Math.sin(a * 7)); };
const step = (v) => { const n = Math.floor(v), f = v - n; return n + Math.min(1, Math.max(0, (f - 0.35) / 0.3)); };
const height = (x, z) => step(2.2 + 1.7 * Math.sin(x * 0.1 + 0.4) * Math.cos(z * 0.12) + x * 0.03) * 0.8 - Math.max(0, edge(x, z) - 0.95) * 14;

export async function buildPlace(stage, options = {}) {
  const r = makeRng("place"), space = await createSpace(stage, { background: "#efe5d0", haze: { near: "#efe7d6", far: "#c6cedd", start: 20, reach: 62, low: { density: 0.6, level: 0.9, thickness: 0.8, from: 12 } }, ...options });
  const each = (name, size, colours, painter) => colours.map((c, i) => space.paint(name + i, size, (s) => painter(s, c, i)));
  const patch = (x, y, w, h) => blob([[x - w, y - h * 0.2], [x - w * 0.5, y - h * r.range(0.6, 1)], [x + w * 0.2, y - h * 0.7], [x + w * r.range(0.8, 1.1), y - h * 0.3], [x + w * 0.7, y + h * r.range(0.4, 0.9)], [x - w * 0.1, y + h * 0.6], [x - w * 0.8, y + h * 0.8]]);

  // Air: one strip round the whole horizon. About a fifth of it shows at once, so a few broad washes are enough. Bare paper stays between them.
  space.sky(space.paint("sky", { w: 5200, h: 1000 }, (s) => {
    s.wash(rect(-20, -20, 5240, 1040), { color: [CREAM, "#efe5d0"], opacity: 1, wobble: 0 });
    for (let i = 0; i < 30; i++) { const c = [[PEACH, "#b3c4dd"], [LILAC, "#d5dae6"], [MIST, "#e3e2e0"], [CREAM, PEACH]][i % 4]; s.wash(patch((i + r()) * 173, r.range(180, 760), r.range(190, 380), r.range(90, 210)), { color: c, rough: 0.7, patches: 0.6, dry: r() < 0.3 ? 0.4 : 0, soft: r() < 0.25 ? 16 : 0, opacity: 0.85, angle: -0.3 }); }
    for (let i = 0; i < 11; i++) { const x = (i + r()) * 470, y = r.range(300, 660); s.hatch(ellipse(x, y, r.range(90, 190), r.range(50, 90)), { color: WHITE, width: 20, spacing: 17, angle: -0.6, tooth: 0.95, pressure: 0.5, fade: 0.7 }); }
  }), { low: -0.55, high: 1.1 });

  // Land: seen from straight above. Paint left out cuts the outline. A few large pools with visible edges; leave most of it calm.
  const outline = blob(Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * Math.PI * 2; let k = 0.3; while (edge(Math.cos(a) * W * k, Math.sin(a) * D * k) < 1.12) k += 0.004; return [(Math.cos(a) * k + 0.5) * 1280, (Math.sin(a) * k + 0.5) * 960]; }));
  space.ground({ size: [W, D], height, cell: 0.5, inside: (x, z) => edge(x, z) < 0.96, form: { deep: DEEP, shade: 0.5, tooth: 0.05 }, paint: space.paint("land", { w: 1280, h: 960 }, (s) => {
    s.wash(outline, { color: ["#c08a5a", "#d6ad7c", "#e3cba6"], opacity: 1, patches: 0.7 });
    for (let i = 0; i < 26; i++) { const c = [[OCHRE, "#d9a468"], [OLIVE, "#a5664a"], [LILAC, "#dcd6cc"], [CREAM, "#eed9b8"], ["#b2bccd", MIST]][[0, 1, 0, 2, 3, 1, 4][i % 7]]; s.wash(patch(r() * 1280, r() * 960, r.range(90, 230), r.range(60, 150)), { color: c, rough: 0.7, patches: 0.6, pooling: 0.5, dry: r() < 0.3 ? 0.4 : 0, within: outline, angle: r() * 3 }); }
  }) });
  const area = rect(-W / 2, -D / 2, W, D), on = (limit) => (x, z) => edge(x, z) < limit && Math.hypot(x - 7, z + 5) > 4 && Math.hypot(x, z - 5) > 2;
  // Marks gather in a few places and leave the rest alone.
  const busy = (x, z) => Math.sin(x * 0.23 + 1) * Math.cos(z * 0.27) > 0.35, spots = (n, a, b, turn = 0.5, where = () => true) => scatter(area, n, { seed: "s" + n, accept: (x, z) => edge(x, z) < 1 && where(x, z) }).map(([x, z]) => ({ x, z, w: r.range(a, b), angle: r.range(-turn, turn) }));

  // Marks lie on the ground and cost nothing once laid: broken paint, rubbed chalk, thick dabs, then a few long lines.
  const land = [["#d9a468", "#c98a4b"], ["#a5664a", OLIVE], ["#ead8b6", "#dcb888"], [MIST, "#b2bccd"], ["#dca98a", "#c98c70"]];
  space.marks(each("pool", { w: 460, h: 300 }, land, (s, c) => s.wash(patch(230, 150, 175, 105), { color: c, rough: 0.8, patches: 0.8, pooling: 0.9, blooms: 2, variation: 0.6, opacity: 0.75 })), spots(420, 2.2, 6, 1.5));
  space.marks(each("brush", { w: 420, h: 220 }, ["#d9a468", "#a5664a", "#e3cba6", MIST], (s, c) => s.wash(limb([[40, 110], [210, 96], [380, 116]], [60, 110, 50]), { color: c, dry: 0.75, rough: 0.9, opacity: 0.8 })), spots(620, 1.2, 3.4));
  space.marks(each("chalk", { w: 420, h: 240 }, [WHITE, "#f0d59a", WHITE, "#6b3a38", "#9db4d6", "#d98a63"], (s, c, i) => s.hatch(ellipse(210, 120, 180, 80), { color: c, width: 15, spacing: 15, angle: -0.5 + i * 0.12, tooth: 0.97, pressure: 0.46, fade: 0.7 })), spots(240, 1.2, 3.2, 0.5, busy));
  space.marks(each("dabs", { w: 320, h: 200 }, [WHITE, WHITE, CORAL], (s, c) => s.dabs(Array.from({ length: 7 }, () => [r.range(30, 290), r.range(30, 170)]), { color: c, size: [16, 30], squash: 0.6 })), spots(34, 0.9, 1.6, 0.6, (x, z) => Math.sin(x * 0.3) * Math.cos(z * 0.2 + 2) > 0.6));
  space.marks(each("line", { w: 700, h: 260 }, [WHITE, LINE, WHITE], (s, c) => s.stroke(curve([[20, 210], [160, 60], [330, 70], [420, 190], [560, 200], [680, 70]]), { color: c, width: 6, tooth: 0.8 })), spots(11, 5, 9, 3));

  // Small upright things sway, and part round whoever walks through. With bloom they rise only where someone has been.
  space.field(each("reed", { w: 200, h: 200 }, [["#6b3a38", OLIVE], [WHITE, "#f0d59a"], [LINE, "#a05a3c"]], (s, c) => { for (let i = 0; i < 6; i++) { const x = r.range(50, 150), h = r.range(60, 160), b = (x - 100) * 0.5; s.stroke(curve([[x, 188], [x + b * 0.3, 188 - h / 2], [x + b, 188 - h]]), { color: r.pick(c), width: r.range(3, 6), tooth: 0.85 }); } }), scatter(area, 230, { seed: "reeds", accept: (x, z) => on(0.94)(x, z) && Math.sin(x * 0.28) * Math.cos(z * 0.35 + 1) > 0.5 }).map(([x, z]) => ({ x, z, w: r.range(0.5, 1) })), { reach: 40 });
  space.field(space.paint("pin", { w: 120, h: 240 }, (s) => { s.stroke(curve([[60, 236], [56, 150], [62, 70]]), { color: LINE, width: 4, tooth: 0.6 }); s.dabs([[62, 48], [50, 60]], { color: CORAL, size: [34, 46] }); }), scatter(area, 190, { gap: 0.8, seed: "pins", accept: on(0.92) }).map(([x, z]) => ({ x, z, w: r.range(0.25, 0.4) })), { bloom: true, sway: 0.05 });

  // Large things turn to the viewer about their foot, and are solid. Pale shapes, one loose line, a rub of shade and nothing more.
  const loose = { color: LINE, width: 7, tooth: 0.35, slip: 5, breaks: 2 };
  const stones = each("stone", { w: 260, h: 360 }, [[PALE, "#dccdb4"], [WHITE, "#f0e3cc"], ["#d5cdb6", PALE]], (s, c, i) => { const b = [blob([[40, 350], [54, 160], [110, 30], [180, 60], [214, 200], [226, 350]]), blob([[30, 350], [70, 210], [60, 90], [150, 40], [200, 130], [190, 230], [232, 350]]), blob([[24, 350], [40, 240], [120, 170], [210, 220], [236, 350]])][i]; s.wash(b, { color: c, opacity: 1, patches: 0.6, family: 0.05 }).hatch(ellipse(205, 270, 46, 90), { color: "#8a4a30", width: 10, spacing: 13, angle: 1.1, tooth: 0.95, pressure: 0.45, within: b }).contour(b, loose); });
  for (const [x, z] of scatter(area, 11, { gap: 7, seed: "stones", accept: on(0.88) })) { const w = r.range(1, 2.8); space.card(r.pick(stones), { x, z, w, lift: -0.15, solid: w * 0.35, flip: r() < 0.5 }); }

  // Built things are painted surfaces: a curved one for the wall, a cone for the roof, and a flag on a hinge.
  const tx = 7, tz = -5, ty = height(tx, tz) - 0.4, tower = (radius, y, u) => [tx + Math.sin(u * Math.PI * 2) * radius, y, tz - Math.cos(u * Math.PI * 2) * radius];
  space.sheet(space.paint("wall", { w: 1500, h: 700 }, (s) => {
    s.wash(rect(-20, -20, 1540, 740), { color: [PALE, WHITE], opacity: 1, wobble: 0, patches: 0.7, family: 0.05 });
    for (let i = 0; i < 3; i++) { const x = 250 + i * 500, door = limb([[x, 700], [x, 470]], [120, 104], { cap: 0.6 }), pane = ellipse(x + 230, 210, 40, 58); s.wash(door, { color: ["#8a4a3a", MIST], opacity: 1 }).contour(door, loose).wash(pane, { color: [OCHRE, "#f0cd74"], opacity: 1 }).contour(pane, { ...loose, width: 6 }); s.hatch(ellipse(x - 170, 520, 90, 120), { color: "#8a4a30", width: 13, spacing: 20, angle: -0.7, tooth: 0.95, pressure: 0.42 }); }
    s.stroke([curve([[-10, 20], [500, 30], [1000, 16], [1510, 26]]), curve([[-10, 676], [600, 684], [1510, 672]])], { color: LINE, width: 8, tooth: 0.5 });
  }), { shape: (u, v) => tower(2 - (1 - v) * 0.25, ty + (1 - v) * 4.2, u), cells: [32, 2] });
  space.sheet(space.paint("roof", { w: 1500, h: 400 }, (s) => { s.wash(rect(-20, -20, 1540, 440), { color: ["#c4604a", "#a8452f"], opacity: 1, wobble: 0, patches: 0.9 }); s.hatch(rect(0, 120, 1500, 270), { color: WHITE, width: 14, spacing: 44, angle: 1.5, tooth: 0.95, pressure: 0.42 }); s.stroke(curve([[-10, 386], [750, 378], [1510, 388]]), { color: LINE, width: 12, tooth: 0.45 }); }), { shape: (u, v) => tower(0.04 + v * 2.5, ty + 6.4 - v * 2.5, u), cells: [32, 3] });
  const flag = space.sheet(space.paint("flag", { w: 360, h: 200 }, (s) => { const f = blob([[8, 12, 1], [180, 30], [348, 16, 1], [280, 100, 1], [350, 184, 1], [160, 170], [8, 188, 1]]); s.wash(f, { color: [WHITE, PALE], opacity: 1 }).contour(f, { ...loose, width: 6 }).dabs([[110, 100], [170, 108]], { color: CORAL, size: 34 }); }), { hinge: [tx, ty + 7.2, tz], shape: (u, v) => [tx + u * 1.8, ty + 7.6 - v, tz + Math.sin(u * 5) * 0.16], cells: [10, 1] });
  space.card(space.paint("pole", { w: 40, h: 300 }, (s) => s.stroke(curve([[20, 296], [19, 150], [20, 8]]), { color: LINE, width: 11, tooth: 0.4 })), { x: tx, z: tz, y: ty + 6.2, w: 0.2 });
  space.block(tx, tz, 2.1);

  // Mist on the slab opens to visitors. The outer mist is a place of its own that stays still, so the slab sinks and rises through it.
  const banks = [CREAM, LILAC].map((c, i) => space.paint("mist" + i, { w: 800, h: 300 }, (s) => { for (let k = 0; k < 6; k++) s.wash(ellipse(r.range(180, 620), r.range(120, 210), r.range(110, 170), r.range(34, 56)), { color: [WHITE, k % 3 ? "#eeeadd" : c], soft: 24, opacity: 0.6 }); s.hatch(ellipse(400, 160, 270, 40), { color: WHITE, width: 18, spacing: 16, angle: -0.1, tooth: 0.95, pressure: 0.42, fade: 0.8 }); }));
  for (const [x, z] of scatter(area, 18, { gap: 5, seed: "mist", accept: (x, z) => edge(x, z) < 0.9 && height(x, z) < 1.7 })) space.mist(r.pick(banks), { x, z, w: r.range(8, 14), lift: -0.4, drift: [r.range(0.15, 0.4), 0.05], range: 12, opacity: 0.8 });
  const sea = space.place("sea");
  for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, far = r.range(0.62, 1.5); sea.mist(r.pick(banks), { x: Math.cos(a) * W * far, z: Math.sin(a) * D * far * 1.1, y: r.range(-9, -5), w: r.range(26, 46), drift: [r.range(0.3, 0.9), 0.1], range: 26, opacity: 0.9, haze: 0.2 }); }

  // The figure: one body in 3D points, painted from every side. Yaw 0 faces right, a quarter turn faces us.
  const walker = space.figure({ name: "walker", w: 260, h: 360, tall: 1.6, anchor: [130, 344], z: 5, poses: Object.fromEntries([["stand", 0], ["left", 1], ["right", -1]].map(([pose, swing]) => [pose, (s, yaw) => {
    const at = camera({ px: 130, py: 344, scale: 220, yaw, pitch: 0.1 }), front = Math.sin(yaw), side = Math.cos(yaw) >= 0 ? 1 : -1;
    for (const z of [-0.09, 0.09]) { const x = swing * Math.sign(z) * 0.14, foot = limb([at(x * 0.4, 0.3, z), at(x, 0.05, z), at(x + 0.09, 0.03, z)], [26, 22, 18]); s.wash(foot, { color: "#8a4a30", opacity: 1 }); }
    const cloak = union([limb([at(-0.03 - Math.abs(swing) * 0.05, 0.2, 0), at(0, 0.6, 0), at(0.02, 1, 0)], [150, 112, 58], { cap: 0.12 }), ellipse(...at(0.04, 1.14, 0), 47, 47), limb([at(-0.02, 1.28, 0), at(-0.16, 1.42, 0)], [44, 8])]);
    s.wash(cloak, { color: [PALE, WHITE], opacity: 1, patches: 0, family: 0 }).hatch(limb([at(-0.13, 0.25, 0), at(-0.09, 0.7, 0)], [50, 16]), { color: "#8a4a30", width: 6, spacing: 10, angle: 1.2, tooth: 0.9, within: cloak }).contour(cloak, { color: LINE, width: 7, tooth: 0.3, slip: 3, breaks: 1 });
    if (front > -0.35) { const x = 0.17, wide = Math.max(0, front); s.dabs([at(x - 0.02, 1.06, -0.1 * wide), ...(front > 0.3 ? [at(x - 0.02, 1.06, 0.1)] : [])], { color: CORAL, size: 17 }); for (const z of [-0.07, 0.07]) if (front > 0.3 || z * side > 0) s.dabs([at(0.23, 1.15, z)], { color: LINE, size: 9 }); }
  }])) });
  return { space, sea, walker, flag, height, start: { x: 0, z: 5 } };
}
