# K1646 s1: mirror diff clusters: python mdiff.py <a.bin> <b.bin> w h [thr]  (ink 0..1 shown over a 140 grey span; thr /255)
import sys, numpy as np
a, b = sys.argv[1], sys.argv[2]; w, h = int(sys.argv[3]), int(sys.argv[4]); thr = float(sys.argv[5]) if len(sys.argv) > 5 else 8
A = np.fromfile(a, dtype=np.float32).reshape(h, w); B = np.fromfile(b, dtype=np.float32).reshape(h, w)
D = np.abs(A - B) * 140 > thr
ys, xs = np.nonzero(D); print('changed px', len(xs))
C = 24; cells = {}
for x, y in zip(xs, ys): cells.setdefault((x // C, y // C), []).append((x, y))
par = {k: k for k in cells}
def f(k):
    while par[k] != k: par[k] = par[par[k]]; k = par[k]
    return k
for (cx, cy) in cells:
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            if (cx + dx, cy + dy) in cells: par[f((cx, cy))] = f((cx + dx, cy + dy))
G = {}
for k, v in cells.items(): G.setdefault(f(k), []).extend(v)
for v in sorted(G.values(), key=len, reverse=True):
    v = np.array(v); lost = int(sum(A[y, x] > B[y, x] for x, y in v))
    print(f'  ({int(v[:, 0].mean())},{int(v[:, 1].mean())}) px {len(v)} lost {lost} box {v[:,0].min()}-{v[:,0].max()},{v[:,1].min()}-{v[:,1].max()}')
