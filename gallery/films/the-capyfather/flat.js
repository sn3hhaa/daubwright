// Block-in: the same calls as the painted film, filled flat, so the movement can be judged before any paint.
const list = (v) => (Array.isArray(v) ? v : [v]), one = (c) => list(c)[0];
function surface(ctx, m = [1, 0, 0, 1, 0, 0]) {
  const path = (sh) => { ctx.beginPath(); for (const q of list(sh)) { q.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); if (q.closed) ctx.closePath(); } };
  const clipped = (o, f) => { ctx.save(); ctx.setTransform(...m); if (o?.within) { const w = o.within.all ? o.within.all : [o.within]; for (const q of w) { path(q); ctx.clip(); } } f(); ctx.restore(); };
  const fill = (sh, c, a = 1, o) => clipped(o, () => { ctx.globalAlpha *= a; ctx.fillStyle = one(c); for (const q of list(sh)) { path(q); ctx.fill(); } });
  const line = (sh, c, w, a = 1, o) => clipped(o, () => { ctx.globalAlpha *= a; ctx.strokeStyle = one(c); ctx.lineWidth = w; ctx.lineJoin = ctx.lineCap = "round"; path(sh); ctx.stroke(); });
  return { seed: "flat", ctx, fill, line, wash: (sh, o) => fill(sh, o.color, (o.opacity ?? 1) * (o.soft ? 0.6 : 1), o), stroke: (sh, o) => line(sh, o.color, o.width ?? 6, 1, o), contour: (sh, o) => line(sh, o.color, o.width ?? 5, 1, o), hatch() {}, scumble() {},
    dabs(p, o) { const z = list(o.size ?? 12), r = z.length > 1 ? (z[0] + z[1]) / 4 : z[0] / 2; ctx.save(); ctx.setTransform(...m); p.forEach(([x, y], i) => { ctx.fillStyle = list(o.color)[i % list(o.color).length]; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }); ctx.restore(); },
    view: ({ x = 0, y = 0 }) => surface(ctx, [m[0], m[1], m[2], m[3], m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]) };
}
export const flatHand = { u: 1.08, ground: (s, sh, c) => s.fill(sh, c), brush() {}, thing: (s, sh, c) => s.fill(sh, c), rub: (s, sh, c, o) => s.fill(sh, c, 0.25, o), model: (s, sh, o) => s.fill(sh, o.coat), edge: (s, sh, c, o) => s.line(sh, c, o?.width ?? 4), subject: (s, sh, o) => { s.fill(sh, o.color); s.line(sh, o.line, 4); if (list(o.inner ?? []).length) s.line(o.inner, o.line, 4); }, loose: (s, l, c) => s.line(l, c, 8), sweep() {}, touches() {},
  letters(s, words, o) { s.ctx.font = `bold ${o.size}px sans-serif`; s.ctx.fillStyle = o.colors[0]; words.split("\n").forEach((w, i) => s.ctx.fillText(w, o.x, o.y + o.size * (1 + i * 1.2), o.width)); } };
export function flat(def, p) { const c = document.createElement("canvas"); c.width = def.w; c.height = def.h; def.paint(surface(c.getContext("2d")), flatHand, p); return c; }
