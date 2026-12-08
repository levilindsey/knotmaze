# K1729 s1: spur candidates from scan.mts strips (the CPU mirror), grouped by nearest junction of the census.
#   python scan.py <cap.json> <still.png> <out.json> <strip.bin> [...]
# DEEP: ink > 0.5 whose depth inside its own surface (max over that surface's pieces of h - d) exceeds W + 3aa:
#       ink deeper than a border width inside the threads' union (a border cannot be there).
# FAINT: 0.12 < ink < 0.75 with no ink > 0.85 within 3 px (a line with no core: a tail, not an edge fringe).
# Also prints the mirror-vs-still agreement (dark px < 80 against ink > 0.5) as a sanity check.
import sys, json
import numpy as np
from PIL import Image

capj, png, outj = sys.argv[1], sys.argv[2], sys.argv[3]
strips = []
for f in sys.argv[4:]:
    b = open(f, "rb").read()
    x0, y0, w, h, _ = np.frombuffer(b[:20], np.int32)
    H, W, aa, sc = np.frombuffer(b[20:36], np.float32)
    n = w * h
    ink = np.frombuffer(b[36:36 + 4 * n], np.float32).reshape(h, w)
    dep = np.frombuffer(b[36 + 4 * n:36 + 8 * n], np.float32).reshape(h, w)
    wk = np.frombuffer(b[36 + 8 * n:36 + 9 * n], np.uint8).reshape(h, w)
    strips.append((y0, x0, ink, dep, wk))
strips.sort(key=lambda s: s[0])
X0, Y0 = int(strips[0][1]), int(strips[0][0])
ink = np.vstack([s[2] for s in strips]); dep = np.vstack([s[3] for s in strips]); wk = np.vstack([s[4] for s in strips])
Hh, Ww = ink.shape
im = np.asarray(Image.open(png).convert("L"), dtype=np.float32)[Y0:Y0 + Hh, X0:X0 + Ww]
dark = im < 80; mi = ink > 0.5
print(f"box {X0},{Y0} {Ww}x{Hh}; W {W:.4f} aa {aa:.5f}; still dark {dark.sum()} mirror ink {mi.sum()} both {(dark & mi).sum()}")


def dil(m, r):
    o = m.copy()
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            if dx * dx + dy * dy > r * r:
                continue
            o |= np.roll(np.roll(m, dy, 0), dx, 1)
    return o


deep = (ink > 0.5) & (dep > W + 3 * aa)
faint = (ink > 0.12) & (ink < 0.75) & ~dil(ink > 0.85, 3)


def comps(m):
    lab = np.zeros(m.shape, np.int32); out = []
    ys, xs = np.nonzero(m)
    for y, x in zip(ys, xs):
        if lab[y, x]:
            continue
        k = len(out) + 1; st = [(y, x)]; lab[y, x] = k; pts = []
        while st:
            cy, cx = st.pop(); pts.append((cy, cx))
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    ny, nx = cy + dy, cx + dx
                    if 0 <= ny < m.shape[0] and 0 <= nx < m.shape[1] and m[ny, nx] and not lab[ny, nx]:
                        lab[ny, nx] = k; st.append((ny, nx))
        out.append(np.array(pts))
    return out


cen = json.load(open(capj))["census"]
P = np.array([j["pt"] for j in cen], np.float64)
res = {}
for name, m in (("deep", deep), ("faint", faint)):
    L = []
    for pts in comps(m):
        if len(pts) < 6:
            continue
        cy, cx = pts.mean(0) + (Y0, X0)
        d = np.hypot(P[:, 0] - cx, P[:, 1] - cy); j = int(np.argmin(d))
        kinds = np.bincount(wk[pts[:, 0], pts[:, 1]], minlength=8)
        L.append(dict(n=int(len(pts)), c=[round(cx), round(cy)], ji=cen[j]["ji"], dj=round(float(d[j])),
                      box=[int(pts[:, 1].min() + X0), int(pts[:, 0].min() + Y0), int(pts[:, 1].max() + X0), int(pts[:, 0].max() + Y0)],
                      wk={int(k): int(v) for k, v in enumerate(kinds) if v}))
    L.sort(key=lambda c: -c["n"])
    res[name] = L
    print(f"{name}: {m.sum()} px, {len(L)} comps >= 6 px; top: " + "; ".join(f"j{c['ji']}({c['dj']}) n{c['n']} @{c['c'][0]},{c['c'][1]} wk{c['wk']}" for c in L[:12]))
json.dump(res, open(outj, "w"))
