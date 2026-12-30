// Block-in: the same calls as the painted film, filled flat, so the movement can be judged before any paint.
const list = (v) => (Array.isArray(v) ? v : [v]), one = (c) => list(c)[0];
function surface(ctx, m = [1, 0, 0, 1, 0, 0]) {
  const path = (sh) => { ctx.beginPath(); for (const q of list(sh)) { q.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); if (q.closed) ctx.closePath(); } };
  const clipped = (o, f) => { ctx.save(); ctx.setTransform(...m); if (o?.within) for (const q of o.within.all ?? [o.within]) { path(q); ctx.clip(); } f(); ctx.restore(); };
  const fill = (sh, c, a = 1, o) => clipped(o, () => { ctx.globalAlpha *= a; ctx.fillStyle = one(c); for (const q of list(sh)) { path(q); ctx.fill(); } });
  const line = (sh, c, w, a = 1, o) => clipped(o, () => { ctx.globalAlpha *= a; ctx.strokeStyle = one(c); ctx.lineWidth = w; ctx.lineJoin = ctx.lineCap = "round"; path(sh); ctx.stroke(); });
  return { seed: "flat", ctx, fill, line, oil: (sh, o) => { const b = list(sh)[0].pts; const c = typeof o.color === "function" ? o.color(b.reduce((a, q) => a + q[0], 0) / b.length, b.reduce((a, q) => a + q[1], 0) / b.length) : o.color; list(sh)[0].closed ? fill(sh, c, 1, o) : line(sh, c, list(o.width ?? 14)[0], 1, o); }, wash: (sh, o) => fill(sh, o.color, (o.soft > 20 ? 0.5 : 1) * (o.opacity ?? 1), o), stroke: (sh, o) => line(sh, o.color, o.width ?? 6, 1, o), contour: (sh, o) => line(sh, o.color, o.width ?? 5, 1, o), hatch() {}, scumble() {},
    dabs(p, o) { const z = list(o.size ?? 12), r = z.length > 1 ? (z[0] + z[1]) / 4 : z[0] / 2; ctx.save(); ctx.setTransform(...m); p.forEach(([x, y], i) => { ctx.fillStyle = list(o.color)[i % list(o.color).length]; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }); ctx.restore(); },
    view: ({ x = 0, y = 0 }) => surface(ctx, [m[0], m[1], m[2], m[3], m[4] + x, m[5] + y]) };
}
const flatHand = { u: 1.08, ground: (s, sh, c) => s.fill(sh, c), brush() {}, light: (s, sh, c) => s.fill(sh, c), thing: (s, sh, c) => s.fill(sh, c), rub: (s, sh, c, o) => s.fill(sh, c, 0.35, o), sweep() {},
  model: (s, sh, o) => { s.fill(sh, o.coat); if (o.shade) s.fill(o.shade, o.dark ?? "#000", 0.3, { within: sh }); }, edge: (s, sh, c, o) => s.line(sh, c, o?.width ?? 4), letters: (s, w, o) => { s.ctx.save(); s.ctx.setTransform(1, 0, 0, 1, 0, 0); s.ctx.fillStyle = o.colors[0]; s.ctx.font = `900 ${o.size}px sans-serif`; s.ctx.textAlign = "center"; s.ctx.fillText(w, 700, 330); s.ctx.restore(); },
  subject: (s, sh, o) => { s.fill(sh, o.color, 1, o); s.line(sh, o.line, 4); if (list(o.inner ?? []).length) s.line(o.inner, o.line, 4); }, loose: (s, l, c, o) => s.line(l, c, o?.width ?? 8, 0.7), touches: (s, l, n, c, o) => s.dabs(l.pts.filter((_, i) => i % 6 === 0), { color: c, size: o?.size ?? 16 }) };
export function flat(def, p) { const c = document.createElement("canvas"); c.width = def.w; c.height = def.h; def.paint(surface(c.getContext("2d")), flatHand, p); return c; }
