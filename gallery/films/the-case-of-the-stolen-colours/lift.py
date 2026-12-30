"""Lay the painted film over the pencil film. Along the moving edge the paint comes away in flakes, which fly after the ghost;
at sunrise the same flakes come home. Everything is fixed to the town, not the screen, so nothing swims."""
import json, subprocess, sys
import cv2, numpy as np
paint, pencil, track, out = sys.argv[1:5]; pick = [int(x) for x in sys.argv[5].split(",")] if len(sys.argv) > 5 else None
T = json.load(open(track)); W, H, K = 1920, 1080, 1.5
rng = np.random.default_rng(7); GW, GH = 9600, 2400; X0, Y0 = -900, -900
def cloth(sx, sy, seed):
    n = np.random.default_rng(seed).standard_normal((GH // 4, GW // 4)).astype(np.float32); n = cv2.GaussianBlur(n, (0, 0), sx, sigmaY=sy); return cv2.resize((n - n.mean()) / n.std(), (GW, GH))
rag = 46 * cloth(9, 26, 1) + 24 * cloth(3, 5, 2) + 9 * cloth(1.1, 1.1, 3)          # how early or late each spot lets go, in world px
scr = cloth(1.0, 7, 4)                                                              # dry scraps left behind
cell = 34; gx, gy = np.meshgrid(np.arange(X0, X0 + GW, cell), np.arange(-140, 1000, cell)); C = np.stack([gx.ravel(), gy.ravel()], 1).astype(np.float32) + rng.uniform(-12, 12, (gx.size, 2)).astype(np.float32)
R = rng.uniform(0, 1, (len(C), 5)); keep = R[:, 0] < 0.42; C, R = C[keep], R[keep]
def flake(i, r):
    g = np.random.default_rng(i); a = np.arange(26) / 26 * 6.283; q = 0.85 + 0.16 * np.sin(2 * a + g.uniform(0, 6)) + 0.12 * np.sin(3 * a + g.uniform(0, 6)) + g.normal(0, 0.055, 26); q *= r; return np.stack([np.cos(a) * q, np.sin(a) * q * 0.8], 1)
A, B = cv2.VideoCapture(paint), cv2.VideoCapture(pencil); enc = None
if not pick: enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", "12", "-i", "-", "-vf", "scale=out_color_matrix=bt709:out_range=tv", "-c:v", "libx264", "-crf", "15", "-preset", "slow", "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
px, py = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32)); f = -1
while True:
    ok, a = A.read(); ok2, b = B.read(); f += 1
    if not (ok and ok2) or f >= len(T): break
    if pick and f not in pick: continue
    cx, cy, z, e, d, t = T[f]; dawn = t > 33; e = d if dawn else e; s = z * K
    wx, wy = cx + (px - W / 2) / s, cy + (py - H / 2) / s
    if wx.min() > e + 420: m = np.full((H, W), 0 if not dawn else 1, np.float32); m[:] = 1.0
    if e - 420 > wx.max(): (enc.stdin.write((b).tobytes()) if enc else cv2.imwrite(f"{out}{f}.png", b)); continue
    if e + 420 < wx.min(): (enc.stdin.write((a).tobytes()) if enc else cv2.imwrite(f"{out}{f}.png", a)); continue
    n = cv2.remap(rag, wx - X0, wy - Y0, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT); q = cv2.remap(scr, wx - X0, wy - Y0, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    k = (1.0 if not dawn else 2.2); D = wx + n * k - e                                      # above 0: still painted
    m = np.clip(D * s / 2.2 + 0.5, 0, 1); scraps = ((D > -150 * k) & (D < 0) & (q > 0.9 + 1.5 * -D / (150 * k))).astype(np.float32); m = np.maximum(m, cv2.GaussianBlur(scraps, (0, 0), 0.8))
    af, bf = a.astype(np.float32), b.astype(np.float32); diff = np.clip((np.abs(af - bf).max(2) - 10) / 14, 0, 1); diff = cv2.erode(cv2.GaussianBlur(diff, (0, 0), 1.2), np.ones((3, 3)))
    # a lip of thickness: shadow on the paper side, a pale torn rim on the paint side
    sh = np.clip(cv2.GaussianBlur(np.roll(np.roll(m, -3, 1), 4, 0), (0, 0), 3.2) - m, 0, 1) * diff; rim = np.clip(1 - np.abs(D * s - 3.2) / 2.6, 0, 1) * diff
    o = bf * (1 - 0.42 * sh[..., None]); o = o * (1 - m[..., None]) + af * m[..., None]
    o = o * (1 - 0.6 * rim[..., None]) + np.array([214, 236, 246], np.float32) * 0.6 * rim[..., None]
    if dawn:
        w = np.clip(1 - np.abs(D) / 330, 0, 1) ** 2 * (D > 0); o += w[..., None] * np.array([28, 78, 120], np.float32)
    town = np.clip(cv2.GaussianBlur(cv2.dilate(diff, np.ones((13, 13))), (0, 0), 2), 0, 1)  # nothing lands on the cast
    # flakes in flight
    span = 200.0 * (1 if not dawn else 1.6); lo, hi = max(wx.min(), e - span - 80), min(wx.max(), e + 160)
    for i in np.nonzero((C[:, 0] > lo) & (C[:, 0] < hi))[0]:
        c, r = C[i], R[i]; p = (e - (c[0] + 40 * r[1] - 60)) / span
        if not 0 < p < 1: continue
        u = p * p * (0.6 + r[2]); go = np.array([190 * u, -90 * u + 60 * u * (r[3] - 0.3)]); size = (13 + 15 * r[4]) * (1 - 0.75 * p); th = (r[1] - 0.5) * 5 * p
        shp = flake(i, size); ct, st = np.cos(th), np.sin(th); sq = abs(np.cos(p * 5 + r[2] * 3)) * 0.7 + 0.3; rot = np.stack([shp[:, 0] * ct - shp[:, 1] * sq * st, shp[:, 0] * st + shp[:, 1] * sq * ct], 1)
        src = ((c - (cx, cy)) * s + (W / 2, H / 2)); dst = ((c + go - (cx, cy)) * s + (W / 2, H / 2)); xi, yi = int(src[0]), int(src[1])
        if not (4 <= xi < W - 4 and 4 <= yi < H - 4) or diff[max(0, yi - 14):yi + 15:7, max(0, xi - 14):xi + 15:7].min() < 0.5: continue
        poly = (rot * s + dst).astype(np.float32); x0, y0 = np.floor(poly.min(0)).astype(int) - 3; x1, y1 = np.ceil(poly.max(0)).astype(int) + 4
        if x0 < 0 or y0 < 0 or x1 >= W or y1 >= H: continue
        mk = np.zeros((y1 - y0, x1 - x0), np.uint8); cv2.fillPoly(mk, [np.round((poly - (x0, y0)) * 8).astype(np.int32)], 255, cv2.LINE_AA, 3); mk = mk.astype(np.float32)[..., None] / 255 * town[y0:y1, x0:x1, None]
        gxx, gyy = np.meshgrid(np.arange(x0, x1), np.arange(y0, y1)); tex = cv2.remap(af, (gxx - dst[0] + src[0]).astype(np.float32), (gyy - dst[1] + src[1]).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
        lit = 1.12 if r[3] > 0.5 else 0.9; ed = np.clip(mk - cv2.erode(mk[..., 0], np.ones((3, 3)))[..., None], 0, 1) * 0.22
        o[y0:y1, x0:x1] = o[y0:y1, x0:x1] * (1 - mk) + (np.clip(tex * lit, 0, 255) * (1 - ed) + 235 * ed) * mk
    o = np.clip(o, 0, 255).astype(np.uint8)
    enc.stdin.write(o.tobytes()) if enc else cv2.imwrite(f"{out}{f}.png", o)
if enc: enc.stdin.close(); sys.exit(enc.wait())
