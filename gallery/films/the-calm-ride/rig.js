// Paint each part once, bend it into any pose. Built on the engine's skeleton, skin and warp.
import * as E from "./engine/index.js";
const read = (layer) => { const c = layer.toCanvas(), x = c.getContext("2d", { willReadFrequently: true }); const d = x.getImageData(0, 0, c.width, c.height); return { width: c.width, height: c.height, data: d.data }; };

/** box in the character's own units: { x, y, w, h }. k: painted pixels to a unit. groups: which parts share a sprite. */
export function makeRig(stage, { id, box, k, joints, parts, groups }) {
  const rig = E.skeleton(joints), W = Math.ceil(box.w * k), H = Math.ceil(box.h * k);
  const painted = parts.map((p) => {
    const l = stage.layer({ w: W, h: H, seed: id + p.name });
    p.fill(l.view({ x: -box.x * k, y: -box.y * k, scale: k }));
    const px = read(l); l.dispose();
    let any = 0; for (let i = 3; i < px.data.length; i += 4 * 97) any += px.data[i] > 0;
    if (!any) console.warn(id + "/" + p.name + " painted nothing");
    return { ...p, px };
  });
  const names = groups ?? { all: parts.map((p) => p.name) }, out = {};
  for (const g of Object.keys(names)) out[g] = { cache: new Map(), list: names[g].map((n) => painted.find((p) => p.name === n)) };
  const buffer = { width: W, height: H, data: new Uint8ClampedArray(W * H * 4) };
  function draw(g, pose, hide = {}) {
    const grp = out[g], key = JSON.stringify([Object.entries(pose).map(([n, v]) => typeof v === "number" ? n + v.toFixed(3) : n + Object.entries(v).map(([a, b]) => a + b.toFixed(3)).join()), hide]);
    let l = grp.cache.get(key);
    if (l) { grp.cache.delete(key); grp.cache.set(key, l); return l; }
    const solved = E.solve(rig, pose);
    buffer.data.fill(0);
    for (const p of grp.list) {
      if (hide[p.name] || (p.optional && !pose["show_" + p.name] && !hide["+" + p.name])) continue;
      const move = E.skin(rig, solved, { bones: p.bones, stiffness: p.stiff ?? 3 });
      E.warp(p.px, buffer, ([x, y]) => { const q = move([x / k + box.x, y / k + box.y]); return [(q[0] - box.x) * k, (q[1] - box.y) * k]; }, { cell: p.bones.length > 1 ? 7 : 24 });
    }
    if (grp.cache.size > 5) { const [old, layer] = grp.cache.entries().next().value; grp.cache.delete(old); l = layer; l.clear(); } else l = stage.layer({ w: W, h: H, seed: id + g + grp.cache.size });
    l.paste(buffer); grp.cache.set(key, l);
    return l;
  }
  return { rig, box, k, draw, solve: (pose) => E.solve(rig, pose), anchor: (x, y) => [(x - box.x) * k, (y - box.y) * k] };
}
export const mixPose = (a, b, t) => { const o = {}; for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) { const p = a[n] ?? 0, q = b[n] ?? 0; if (typeof p === "number" && typeof q === "number") o[n] = p + (q - p) * t; else { const P = typeof p === "number" ? { rotate: p } : p, Q = typeof q === "number" ? { rotate: q } : q, r = {}; for (const f of new Set([...Object.keys(P), ...Object.keys(Q)])) { const d = f === "sx" || f === "sy" ? 1 : 0; r[f] = (P[f] ?? d) + ((Q[f] ?? d) - (P[f] ?? d)) * t; } o[n] = r; } } return o; };
