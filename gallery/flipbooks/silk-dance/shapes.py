"""Reads the shapes of the silk from the film frames and plans the brush strokes for each page.
usage: python shapes.py film.mp4 first_second out_folder [page ...]
One page is every second film frame. Writes out_folder/NN.json: areas, strokes, folds, lit edges, in film pixels."""
import sys, json, os, subprocess
import numpy as np, cv2
from scipy import ndimage as nd
from skimage.morphology import skeletonize

film, first, out = sys.argv[1], float(sys.argv[2]), sys.argv[3]
W, H, PAGES = 1440, 1080, 46

def frames(start, n, every):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(start), "-i", film, "-vf", f"select='not(mod(n,{every}))',scale={W}:{H},format=gray", "-fps_mode", "vfr", "-frames:v", str(n), "-f", "rawvideo", "-"], capture_output=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, H, W)

film_pages = frames(first, PAGES, 2)
ground = cv2.GaussianBlur(np.percentile(np.stack([cv2.medianBlur(f, 9) for f in film_pages]), 12, axis=0).astype(np.float32), (0, 0), 6)

KEYS = [-0.45, 0.0, 0.36, 0.66, 1.0]
TONES = [  # deep, shade, middle, light, pale for each key
 ["#5b2a10", "#b0561a", "#e58a2c", "#f8b557", "#ffe3ae"],
 ["#561a14", "#a92f1c", "#df5228", "#f68748", "#ffcfa2"],
 ["#521832", "#a02a56", "#d94a7b", "#f284a2", "#fdd0d2"],
 ["#2f1d50", "#5b3992", "#8960c1", "#b796dd", "#e6d6f2"],
 ["#0f3a43", "#17707a", "#2aa5a3", "#73cfc3", "#d5f1e3"]]
def lab(hexes):
    a = np.array([[int(h[i:i+2], 16) for i in (1, 3, 5)] for h in hexes], np.float32)[None] / 255
    return cv2.cvtColor(a, cv2.COLOR_RGB2LAB)[0]
TABLE = np.stack([lab(r) for r in TONES])
def colour(u, t):
    u = np.clip(u, KEYS[0], KEYS[-1]); k = min(len(KEYS) - 2, int(np.searchsorted(KEYS, u, "right")) - 1); f = (u - KEYS[k]) / (KEYS[k+1] - KEYS[k])
    row = TABLE[k] * (1 - f) + TABLE[k+1] * f; s = np.clip(t, 0, 1) * 4; j = min(3, int(s)); c = row[j] * (1 - (s - j)) + row[j+1] * (s - j)
    r = cv2.cvtColor(c[None, None].astype(np.float32), cv2.COLOR_LAB2RGB)[0, 0]
    return "#" + "".join(f"{int(np.clip(round(v * 255), 0, 255)):02x}" for v in r)

yy0, xx0 = np.mgrid[0:H, 0:W].astype(np.float32); X0, Y0 = xx0 / W - .5, yy0 / H - .5
def level(f):
    """The light of the silk alone: the dark stage, which flickers from frame to frame, is fitted and taken away."""
    small = lambda a: cv2.resize(cv2.GaussianBlur(a, (0, 0), 8), (144, 108), interpolation=cv2.INTER_AREA).ravel()
    parts = [ground, np.ones_like(ground), X0, Y0, X0 * X0, Y0 * Y0]; A = np.stack([small(a.astype(np.float32)) for a in parts], 1); b = small(f); use = b < np.percentile(b, 45)
    for _ in range(12):
        k, *_ = np.linalg.lstsq(np.vstack([A[use], np.diag([30., 1, 60, 60, 60, 60])]), np.concatenate([b[use], [30., 0, 0, 0, 0, 0]]), rcond=None); left = b - A @ k; use = (left < 5) & (left > -14)
    return f - sum(a * v for a, v in zip(parts, k)).astype(np.float32)

def polys(mask, least=900, eps=1.2):
    cs, tree = cv2.findContours(mask.astype(np.uint8), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    outer, holes = [], []
    for c, h in zip(cs, tree[0] if tree is not None else []):
        if cv2.contourArea(c) < least: continue
        p = cv2.approxPolyDP(c, eps, True)[:, 0].tolist()
        if len(p) > 3: (outer if h[3] < 0 else holes).append(p)
    return outer, holes

def chains(line, least):
    """Turns a one pixel wide drawing into lists of points."""
    n = nd.convolve(line.astype(int), np.ones((3, 3), int), mode="constant") - 1
    line = line & ~((n > 2) & line); lab_, k = nd.label(line, np.ones((3, 3)))
    res = []
    for i, sl in enumerate(nd.find_objects(lab_)):
        ys, xs = np.nonzero(lab_[sl] == i + 1)
        if len(ys) < least: continue
        pts = {(int(x) + sl[1].start, int(y) + sl[0].start) for x, y in zip(xs, ys)}
        near = lambda p: [q for q in ((p[0]+a, p[1]+b) for a in (-1, 0, 1) for b in (-1, 0, 1) if a or b) if q in pts]
        ends = [p for p in pts if len(near(p)) == 1]; p = ends[0] if ends else next(iter(pts)); path = [p]; pts.discard(p)
        while True:
            q = near(p)
            if not q: break
            p = q[0]; path.append(p); pts.discard(p)
        if len(path) >= least: res.append([list(map(int, q)) for q in path[::6] + [path[-1]]])
    return res

# the middle of each 8 pixel square, for the painter to look up
grid = lambda a: np.round(a[4::8, 4::8].astype(float), 3).tolist()
NOTES = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "figure.json")))

def plan(i):
    rng = np.random.default_rng(100 + i); L = film_pages[i].astype(np.float32)
    f = cv2.bilateralFilter(cv2.medianBlur(film_pages[i], 5), 9, 22, 7).astype(np.float32)
    d = level(f); soft = cv2.GaussianBlur(d, (0, 0), 5)
    n = NOTES.get(str(i + 1), {})
    cut = np.zeros((H, W), np.uint8)   # her head and legs are drawn on their own
    for tx, ty, bx_, w_, _ in n.get("legs", []): cv2.line(cut, (tx, ty + 14), (bx_, H + 20), 1, int(w_ + 26))
    if "head" in n and n["head"][4] < 2: cv2.ellipse(cut, tuple(int(v) for v in n["head"][:2]), (46, 64), 0, 0, 360, 1, -1)
    if "spot" in n: cv2.circle(cut, tuple(n["spot"][:2]), n["spot"][2], 1, -1)   # a flare in the old film
    d[cut > 0] = 0; soft = cv2.GaussianBlur(d, (0, 0), 6); wide = cv2.GaussianBlur(d, (0, 0), 11); oval = lambda k: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))
    bright = cv2.GaussianBlur(d, (0, 0), 3) > 34; bright = cv2.morphologyEx(bright.astype(np.uint8), cv2.MORPH_OPEN, oval(7)) > 0
    def drawn(lists):   # thin silk too faint for the program, traced by eye on the film frame
        m = np.zeros((H, W), np.uint8)
        for l in lists:
            q = np.array(l, float); k = len(q); t = np.linspace(0, 1, 12, endpoint=False)[:, None]; pts = []
            for j in range(k): a, b, c, e = q[j - 1], q[j], q[(j + 1) % k], q[(j + 2) % k]; pts.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t * t + (3 * b - a - 3 * c + e) * t ** 3))
            cv2.fillPoly(m, [np.concatenate(pts).astype(np.int32)], 1)
        return m > 0
    solid = cv2.dilate((d > 60).astype(np.uint8), oval(37)) > 0; auto = (wide > 15); body = cv2.morphologyEx((auto & ~solid).astype(np.uint8), cv2.MORPH_OPEN, oval(41)); auto &= cv2.dilate(body, oval(61)) > 0
    veil = (drawn(n["veil"]) if "veil" in n else auto) | drawn(n.get("more", [])); bright = cv2.GaussianBlur(d, (0, 0), 3) > 58; bright = cv2.morphologyEx(bright.astype(np.uint8), cv2.MORPH_OPEN, oval(9)) > 0
    # the middle tones between the lit parts are silk as well; the dark stage seen through an arch is not
    hull = cv2.copyMakeBorder(bright.astype(np.uint8), 80, 80, 80, 80, cv2.BORDER_REPLICATE); hull = cv2.morphologyEx(hull, cv2.MORPH_CLOSE, oval(141))[80:-80, 80:-80] > 0
    fill = hull & (cv2.GaussianBlur(d, (0, 0), 7) > 9) & (cut == 0); fill = cv2.morphologyEx(fill.astype(np.uint8), cv2.MORPH_OPEN, oval(15)) > 0
    bright |= fill
    lab_, _ = nd.label(veil | bright); keep = np.unique(lab_[bright]); silk = np.isin(lab_, keep[keep > 0]); silk &= cut == 0
    silk = cv2.GaussianBlur(cv2.morphologyEx(silk.astype(np.uint8), cv2.MORPH_CLOSE, oval(15)).astype(np.float32), (0, 0), 5) > 0.45
    lab_, k = nd.label(silk); size = nd.sum(silk, lab_, range(1, k + 1)); peak = nd.maximum(soft, lab_, range(1, k + 1)); low = nd.mean(yy0, lab_, range(1, k + 1))
    silk = np.isin(lab_, [j + 1 for j in range(k) if size[j] > 2600 and peak[j] > 60 and not (size[j] < 9000 and low[j] > 960)])
    lit = (cv2.GaussianBlur(d, (0, 0), 4) > 88) & silk
    for flip in (0, 1):   # no crumbs and no pinholes
        lab_, k = nd.label(lit ^ bool(flip)); size = nd.sum(lit ^ bool(flip), lab_, range(1, k + 1)); lit = np.isin(lab_, [j + 1 for j in range(k) if size[j] > 3500]) ^ bool(flip)
    lit &= silk
    # tone: the film's own light, with the faint folds inside the white cloth drawn out
    big = cv2.GaussianBlur(f, (0, 0), 24); detail = cv2.GaussianBlur(f, (0, 0), 3) - big; inside = nd.distance_transform_edt(lit)
    base = np.clip(d / 215, 0, 1); round_ = np.clip(inside / 90, 0, 1)
    tone = np.where(lit, 0.42 + 0.30 * np.clip((d - 92) / 110, 0, 1) + 0.14 * round_ + np.clip(detail / 38, -0.26, 0.2), 0.07 + 0.62 * np.clip(d / 105, 0, 1) + np.clip(detail / 60, -0.08, 0.16))
    tone = cv2.GaussianBlur(np.clip(tone, 0.13, 1).astype(np.float32), (0, 0), 3)
    # way of the brush: along folds, along the rim
    g = cv2.GaussianBlur(f, (0, 0), 4); gx, gy = cv2.Sobel(g, cv2.CV_32F, 1, 0), cv2.Sobel(g, cv2.CV_32F, 0, 1); m = np.hypot(gx, gy) + 1e-3; w = np.minimum(m, 24) / m ; gx, gy = gx * w, gy * w
    lab_, k = nd.label(~silk); size = nd.sum(~silk, lab_, range(1, k + 1)); silk |= np.isin(lab_, [j + 1 for j in range(k) if size[j] < 4200]) & (cut == 0)
    dist = nd.distance_transform_edt(silk).astype(np.float32); s = cv2.GaussianBlur(dist, (0, 0), 7); ex, ey = cv2.Sobel(s, cv2.CV_32F, 1, 0), cv2.Sobel(s, cv2.CV_32F, 0, 1); k = 1.1
    bx, by = n.get("heart", [0.58, 0.47]); vx, vy = xx0 - bx * W, yy0 - by * H; far = np.hypot(vx, vy) + 60
    if "veil" in n or "more" in n:   # thin silk hangs in pleats from her body
        thin = (drawn(n.get("veil", []) + n.get("more", [])) & ~(cv2.dilate(lit.astype(np.uint8), oval(25)) > 0)).astype(np.float32); thin = cv2.GaussianBlur(thin, (0, 0), 9)
        ex, ey = ex * (1 - thin) - vy / far * 1.6 * thin, ey * (1 - thin) + vx / far * 1.6 * thin
        turn = np.arctan2(vy, vx); tone = np.clip(tone + thin * (0.11 * np.sin(turn * 17 + 1.3 * np.sin(turn * 5 + i * .5) + far / 260) + 0.03), 0.1, 1).astype(np.float32)
    a = [cv2.GaussianBlur(np.where(silk, p + q * k, 0).astype(np.float32), (0, 0), 13) for p, q in ((gx*gx, ex*ex), (gy*gy, ey*ey), (gx*gy, ex*ey))]
    way = 0.5 * np.arctan2(2 * a[2], a[0] - a[1]) + np.pi / 2; c2, s2 = np.cos(2 * way), np.sin(2 * way); c2, s2 = cv2.GaussianBlur(c2, (0, 0), 9), cv2.GaussianBlur(s2, (0, 0), 9); way = 0.5 * np.arctan2(s2, c2)
    if "lift" in n: tone = np.where(cv2.GaussianBlur(drawn(n["lift"]).astype(np.float32), (0, 0), 9) > .5, np.maximum(tone, .5), tone)
    # colour is born at her body and travels out to the tips of the robe
    bx, by = n.get("heart", [0.58, 0.47]); yy, xx = np.mgrid[0:H, 0:W]; r = np.hypot((xx / W - bx) * 1.15, (yy / H - by) * 0.95)
    u = (i / (PAGES - 1)) * 1.33 - 0.06 - 1.15 * r + 0.05 * np.sin(xx / 170 + yy / 120 + i * 0.4)
    pale = lit & (tone > 0.72)
    edge = lambda area, pad: skeletonize(cv2.morphologyEx(area.astype(np.uint8), cv2.MORPH_GRADIENT, np.ones((3, 3), np.uint8)) > 0)
    dark = cv2.morphologyEx(cv2.GaussianBlur(f, (0, 0), 2), cv2.MORPH_BLACKHAT, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31)))
    folds = [dict(p=p, c=colour(float(u[p[len(p)//2][1], p[len(p)//2][0]]), 0.17)) for p in chains(skeletonize((dark > 24) & lit & (inside > 8)), 45)]
    lines = [dict(p=p, c=colour(float(u[p[len(p)//2][1], p[len(p)//2][0]]), 0.14)) for p in chains(edge(lit, 0) & silk & (dist > 12) & (cv2.GaussianBlur(m, (0, 0), 3) > 34), 70)]
    rims = []
    for p in chains(edge(silk, 0), 50):
        for j in range(0, len(p) - 6, 14):
            q = p[j:j+16]; x, y = q[len(q)//2]; x, y = min(W-1, x), min(H-1, y); near = lit[max(0, y-14):y+14, max(0, x-14):x+14].mean() if lit.any() else 0
            rims.append(dict(p=q, c=colour(float(u[y, x]), 0.96 if near > .12 else 0.6), lit=bool(near > .12)))
    shine = cv2.morphologyEx(cv2.GaussianBlur(f, (0, 0), 2), cv2.MORPH_TOPHAT, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (27, 27)))
    glints = [dict(p=p, c=colour(float(u[p[len(p)//2][1], p[len(p)//2][0]]), 0.97)) for p in chains(skeletonize((shine > 26) & silk), 40)]
    o, h = polys(silk, 900); lo, lh = polys(lit, 500); mu = float(np.median(u[silk]))
    if os.environ.get("LOOK"):
        v = cv2.cvtColor(film_pages[i], cv2.COLOR_GRAY2BGR); cv2.drawContours(v, cv2.findContours(silk.astype(np.uint8), 2, 2)[0], -1, (0, 160, 255), 5); cv2.drawContours(v, cv2.findContours(lit.astype(np.uint8), 2, 2)[0], -1, (255, 120, 60), 3)
        cv2.putText(v, str(i + 1), (20, 90), 0, 3, (0, 255, 255), 6); cv2.imwrite(f"{os.environ['LOOK']}/{i+1:02d}.jpg", cv2.resize(v, (400, 300), interpolation=cv2.INTER_AREA))
    json.dump(dict(page=i + 1, silk=o, holes=h, lit=lo, glow=colour(mu, 0.45), lit_holes=lh, pale=polys(pale, 500)[0], fields=dict(tone=grid(tone), u=grid(u), c2=grid(np.cos(2 * way)), s2=grid(np.sin(2 * way))), folds=folds, lines=lines, rims=rims, glints=glints, figure=n), open(f"{out}/{i+1:02d}.json", "w"), default=float)
    print(i + 1, len(lo), len(folds), len(lines), len(rims), len(glints), flush=True)

for i in ([int(a) - 1 for a in sys.argv[4:]] or range(PAGES)): plan(i)
