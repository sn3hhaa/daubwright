// All timing, free of any drawing: the page and the lift of the paint (lift.py) read the same numbers.
export const FPS = 12, SECONDS = 40, W = 1280, H = 720, G0 = 612;
export const clamp = (v) => Math.max(0, Math.min(1, v)), sm = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
export const lin = (...k) => (s) => { if (s <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (s <= k[i][0]) { const [a, u] = k[i - 1], [b, v] = k[i]; return u + (v - u) * (s - a) / (b - a); } return k.at(-1)[1]; };
// smooth through the keys without overshoot
export const key = (...k) => { const n = k.length, d = k.slice(1).map((q, i) => (q[1] - k[i][1]) / (q[0] - k[i][0])), m = k.map((_, i) => i === 0 || i === n - 1 || d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i])); return (s) => { if (s <= k[0][0]) return k[0][1]; if (s >= k[n - 1][0]) return k[n - 1][1]; let i = 1; while (s > k[i][0]) i++; const a = k[i - 1], b = k[i], h = b[0] - a[0], t = (s - a[0]) / h; return a[1] * (1 + 2 * t) * (1 - t) ** 2 + h * m[i - 1] * t * (1 - t) ** 2 + b[1] * t * t * (3 - 2 * t) + h * m[i] * t * t * (t - 1); }; };
// Film seconds to story seconds: the quiet walking is shorter, the unmasking and the gift are longer.
export const story = lin([0, 0], [2, 2], [4.5, 5], [5.9, 6.4], [7.5, 9], [27.0, 29.3], [28.6, 30.4], [29.9, 31.7], [31.6, 32.9], [40, 41.3]);
export const cx = key([0, 720], [2.4, 740], [5, 1380], [6.4, 1420], [9, 2130], [9.4, 2170], [13.0, 2290], [14.1, 3330], [15.2, 3420], [17.1, 4310], [18, 4390], [18.7, 4410], [19.4, 4560], [20.1, 4760], [21.2, 4850], [23.6, 5560], [27.2, 6740], [28.4, 6790], [30.3, 6800], [31.2, 6990], [31.8, 6880], [32.9, 6890], [33.5, 7120], [33.8, 7120], [34.7, 6300], [36.4, 2500], [36.65, 2480], [38, 6872], [41.5, 6884]);
export const cy = key([0, 350], [17.8, 360], [18.5, 530], [19.8, 530], [20.8, 360], [27.4, 360], [28.4, 375], [30.3, 375], [31.2, 350], [31.8, 372], [32.9, 372], [33.5, 345], [33.8, 340], [34.7, 110], [36.65, 110], [38, 385], [41.5, 380]);
export const zoom = key([0, 1.1], [2.4, 1.05], [5, 1], [17.8, 1], [18.5, 1.95], [19.8, 1.95], [20.8, 1], [27.2, 1], [28.4, 1.2], [30.3, 1.2], [31.2, 1], [31.8, 1.28], [32.9, 1.28], [33.5, 1], [33.8, 1], [34.7, 0.42], [36.65, 0.42], [38, 1.13], [41.5, 1.1]);
export const edge = lin([5.6, -900], [6.8, 1420], [9, 1960], [12.8, 2790], [14.4, 3700], [17.2, 4700], [20, 5000], [27, 6900], [29, 7900], [30, 9400]);
export const dawnEdge = lin([33.85, 8700], [34.7, 6300], [36.4, 1100], [36.8, -900]);
