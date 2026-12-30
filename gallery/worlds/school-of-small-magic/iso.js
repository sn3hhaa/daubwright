// The parts every cutaway building needs: rooms on terraces, torn wall tops, cut edges, upright cards and a picture behind it all.
import { blob, clamp, curve, ellipse, makeRng, rect, smoothstep } from "./engine/index.js";
import { createSpace } from "./engine/space.js";
import { hand } from "./engine/hand.js";

export const PX = 130;                                                    // texture pixels to a metre
export const h = hand({ width: 1500, height: 1500, seed: "iso" });          // marks sized for how small the pictures are shown
export const TALL = 1 / Math.cos(Math.atan(Math.SQRT1_2));                  // an upright card is seen from above, so it is made taller
export const ease = (a, b, t) => smoothstep(a, b, t), pop = (t) => t <= 0 ? 0 : 1 - Math.exp(-6 * t) * Math.cos(11 * t);
const R2 = Math.SQRT1_2, S3 = 1 / Math.sqrt(3), C3 = Math.sqrt(2 / 3);

/** cells: name -> [column, row, floor height, north wall height, west wall height]. ex, ez: the lines between columns and rows. */
export async function site(stage, { look, span, ex, ez, cells, background, prepared }) {
  const space = await createSpace(stage, { background, haze: { most: 0 }, quality: "auto", ...(prepared && { prepared }) }), names = Object.keys(cells);
  space.camera.clearance = 0; space.camera.isometric(look, { span, yaw: -Math.PI / 4 });
  const f = space.camera.forward, seen = (x, y, z) => { const a = x - look[0], b = y - look[1], c = z - look[2]; return [(a - c) * R2, b * C3 - (a + c) * R2 * S3]; };
  /** A point some metres right and up of the middle of the picture, at a depth behind it. */
  const onView = (a, b, depth) => [look[0] + f[0] * depth + R2 * a - R2 * S3 * b, look[1] + f[1] * depth + C3 * b, look[2] + f[2] * depth - R2 * a - R2 * S3 * b];
  const rooms = {}, box = {};
  for (const n of names) { const [i, j, y] = cells[n]; box[n] = { w: ex[i + 1] - ex[i], d: ez[j + 1] - ez[j] }; rooms[n] = space.place(n, { x: (ex[i] + ex[i + 1]) / 2, y, z: (ez[j] + ez[j + 1]) / 2 }); }

  /** The picture behind everything: painter(s, size, B), where B turns a point of the world into its pixel. */
  function behind(N, painter) { const wide = span * 1.04, k = N / wide, H = wide / 2, B = (x, y, z) => { const [a, b] = seen(x, y, z); return [N / 2 + a * k, N / 2 - b * k]; }; space.panel(space.paint("behind", { w: N, h: N }, (s) => painter(s, N, B)), { corners: [onView(-H, H, 40), onView(H, H, 40), onView(H, -H, 40), onView(-H, -H, 40)] }); }
  /** shade: dark rubbed under what stands there, [x, z, half width] in metres. */
  const floor = (n, colors, { shade = [], dark = "#4a4a5c", more, ...o } = {}) => space.paint(n + " floor", { w: box[n].w * PX, h: box[n].d * PX }, (s) => {
    const W = box[n].w * PX, D = box[n].d * PX; h.ground(s, rect(-30, -30, W + 60, D + 60), colors, { seed: n + "floor", busy: 0.3, ...o }); more?.(s, W, D);
    shade.forEach(([x, z, r], i) => h.rub(s, ellipse((x - 0.12) * PX + W / 2, (z - 0.12) * PX + D / 2, r * PX, r * PX * 0.55, -Math.PI / 4), dark, { seed: "shade" + i, angle: 0.6, press: 0.62, film: 0.5, width: 13 }));
  });
  /** side "n" or "w". torn: the top is a loose brush edge, for walls that stand against the sky. */
  const wall = (n, side, colors, { torn = false, more, seed = "", ...o } = {}) => { const len = side === "w" ? box[n].d : box[n].w, high = cells[n][side === "w" ? 4 : 3]; return space.paint(n + " " + side, { w: len * PX, h: high * PX }, (s) => {
    const W = len * PX, T = high * PX, r = makeRng(n + side + seed), top = Array.from({ length: 9 }, (_, i) => [-30 + (W + 60) * i / 8, torn ? 22 + r.range(-14, 26) : -30]);
    h.ground(s, blob([[-30, T + 30, 1], [...top[0], 1], ...top.slice(1, -1), [...top[8], 1], [W + 30, T + 30, 1]]), colors, { seed: n + side + seed, angle: 1.4, busy: 0.2, ...o }); more?.(s, W, T);
  }); };
  const shell = (n, floorPaint, north, west) => { const x = box[n].w / 2, z = box[n].d / 2, [, , , a, b] = cells[n], p = rooms[n]; p.panel(floorPaint, { corners: [[-x, 0, -z], [x, 0, -z], [x, 0, z], [-x, 0, z]] }); if (north) p.panel(north, { corners: [[-x, a, -z], [x, a, -z], [x, 0, -z], [-x, 0, -z]] }); if (west) p.panel(west, { corners: [[-x, b, z], [-x, b, -z], [-x, 0, -z], [-x, 0, z]] }); };
  /** A cut front face, from high down to a ragged foot. deep: how far down at its start and end. */
  const skirt = (n, side, deep, colors, { high = 0, lip = "#e7c39c", ragged = 0.35, more, ...o } = {}) => {
    const { w, d } = box[n], x = w / 2, z = d / 2, len = side === "s" ? w : d, low = -Math.max(...deep) - ragged, T = (high - low) * PX, r = makeRng(n + side);
    const p = space.paint(n + " skirt " + side, { w: len * PX, h: T }, (s) => { const W = len * PX, foot = Array.from({ length: 10 }, (_, i) => { const t = 1 - i / 9; return [t * (W + 60) - 30, (high + deep[0] + (deep[1] - deep[0]) * t + r.range(-ragged, ragged)) * PX]; }); h.ground(s, blob([[-30, -30, 1], [W + 30, -30, 1], [...foot[0], 1], ...foot.slice(1, -1), [...foot[9], 1]]), colors, { seed: n + side, busy: 0.3, ...o }); more?.(s, W, T); if (lip) s.stroke(curve([[-10, 7], [W / 2, 9], [W + 10, 6]]), { color: lip, width: 13, tooth: 0.5, seed: "lip" }); });
    rooms[n].panel(p, { corners: side === "s" ? [[-x, high, z], [x, high, z], [x, low, z], [-x, low, z]] : [[x, high, z], [x, high, -z], [x, low, -z], [x, low, z]] });
  };
  const poses = (id, w, tall, list) => list.map((painter, i) => space.paint(id + i, { w, h: tall }, painter));
  const stand = (n, paint, x, z, o = {}) => { const size = o.size ?? 1; return (n ? rooms[n] : space).card(paint, { x, z, y: o.y ?? 0, w: paint.width / PX * size, h: paint.height / PX * size * TALL, flip: o.flip, anchor: o.anchor ?? [0.5, 0.01], opacity: o.opacity ?? 1 }); };
  /** A bouncing chalk arrow over the chosen room. */
  const mark = (color) => { const c = stand(null, space.paint("mark", { w: 150, h: 150 }, (s) => { h.loose(s, curve([[75, 10], [70, 60], [76, 120]]), color, { seed: "stem", width: 15, press: 0.9 }); h.loose(s, curve([[34, 84], [76, 128], [118, 82]]), color, { seed: "tip", width: 15, press: 0.9 }); }), 0, 0, { opacity: 0 }); return (focus, T, calm) => { c.opacity = focus ? 1 : 0; if (focus) { const fr = rooms[focus].frame; Object.assign(c, { x: fr.x + 1, z: fr.z + 1, y: fr.y + 3.3 + (calm ? 0 : Math.abs(Math.sin(T * 3)) * 0.2) }); } }; };
  /** Rooms sleep in one colour until t is 0; then their own colours soak out from where they were touched. */
  const sleep = (color, t, from, amount = 0.88) => { for (const n of names) rooms[n].asleep = t[n] < 0 ? { color, amount, from: [0, 0, 0], awake: 0 } : t[n] < 3 ? { color, amount, from: from[n], awake: t[n] * 3.6 } : null; };
  // Everybody breathes. A change of pose at one of the given times starts with a small crouch and settles after it.
  const settle = (a, times, calm) => times.reduce((k, c) => { const d = a - c; return k * (calm || d < -0.2 ? 1 : d < 0 ? 1 - 0.09 * ease(-0.2, 0, d) : 1 - 0.09 * Math.exp(-8 * d) * Math.cos(13 * d)); }, 1);
  const live = (card, i, T, calm, a = -1, times = [], k = 0.016) => { card.base ??= [card.w, card.h]; const q = settle(a, times, calm), b = calm ? 0 : Math.sin(T * (a < 0 ? 1.7 : 2.3) + i * 1.3) * k; card.h = card.base[1] * q * (1 + b); card.w = card.base[0] * (1 + (1 - q) * 0.7 - b * 0.5); };
  /** The last value whose time has come: pick(a, [[-9, first], [0.5, second]]). */
  const pick = (a, list) => { let p = list[0][1]; for (const [at, q] of list) if (a >= at) p = q; return p; };
  return { space, rooms, box, onView, behind, floor, wall, shell, skirt, poses, stand, mark, sleep, live, pick };
}
export { clamp };
