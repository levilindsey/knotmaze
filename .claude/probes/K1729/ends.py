# K1729 s1: free ends of the border network in a still (a spur is a border that ends in paper).
# Dark px (gray < THR) -> Zhang-Suen skeleton -> endpoints; each endpoint's branch is walked back to the first
# fork, and an end whose branch is at least MINLEN px long is a candidate, assigned to the nearest census junction.
#   python ends.py <still.png> <still.json> <out.json> x0 y0 x1 y1 [thr=100] [minlen=10]   (env CS=4: a dsf2 census on a dsf8 image)
import sys, json
import numpy as np
from PIL import Image

png, js, outj = sys.argv[1:4]
x0, y0, x1, y1 = map(int, sys.argv[4:8])
thr = int(sys.argv[8]) if len(sys.argv) > 8 else 100
minlen = int(sys.argv[9]) if len(sys.argv) > 9 else 10
g = np.asarray(Image.open(png).convert("L"), dtype=np.int16)[y0:y1, x0:x1]
B = (g < thr).astype(np.uint8)


def nbrs(P):
    return [P[:-2, 1:-1], P[:-2, 2:], P[1:-1, 2:], P[2:, 2:], P[2:, 1:-1], P[2:, :-2], P[1:-1, :-2], P[:-2, :-2]]


while True:
    ch = False
    for step in (0, 1):
        P = np.pad(B, 1); p2, p3, p4, p5, p6, p7, p8, p9 = nbrs(P)
        N = p2 + p3 + p4 + p5 + p6 + p7 + p8 + p9
        seq = [p2, p3, p4, p5, p6, p7, p8, p9, p2]
        A = sum(((seq[i] == 0) & (seq[i + 1] == 1)).astype(np.uint8) for i in range(8))
        c = ((p2 * p4 * p6 == 0) & (p4 * p6 * p8 == 0)) if step == 0 else ((p2 * p4 * p8 == 0) & (p2 * p6 * p8 == 0))
        m = (B == 1) & (N >= 2) & (N <= 6) & (A == 1) & c
        if m.any():
            B[m] = 0; ch = True
    if not ch:
        break
P = np.pad(B, 1); N = sum(nbrs(P)) * B
ends = np.argwhere((B == 1) & (N == 1))
H, W = B.shape
OFF = [(-1, 0), (-1, 1), (0, 1), (1, 1), (1, 0), (1, -1), (0, -1), (-1, -1)]
cen = json.load(open(js))["census"]
import os
Pj = np.array([j["pt"] for j in cen], np.float64) * float(os.environ.get("CS", "1"))  # CS: census px -> this image's px
out = []
for (y, x) in ends:
    if y < 3 or x < 3 or y > H - 4 or x > W - 4:
        continue
    path = [(y, x)]; prev = None; cy, cx = y, x
    while len(path) < 200:
        nx = [(cy + dy, cx + dx) for dy, dx in OFF if 0 <= cy + dy < H and 0 <= cx + dx < W and B[cy + dy, cx + dx] and (cy + dy, cx + dx) != prev and (cy + dy, cx + dx) not in path[-3:]]
        if len(nx) != 1:
            break
        prev = (cy, cx); cy, cx = nx[0]; path.append((cy, cx))
    L = len(path)
    if L < minlen:
        continue
    X, Y = x + x0, y + y0
    d = np.hypot(Pj[:, 0] - X, Pj[:, 1] - Y); j = int(np.argmin(d))
    # direction the free end points (from the branch's 8th px to the tip)
    k = min(8, L - 1); dy, dx = path[0][0] - path[k][0], path[0][1] - path[k][1]
    out.append(dict(tip=[int(X), int(Y)], len=L, ji=cen[j]["ji"], dj=round(float(d[j])), dir=[int(dx), int(dy)]))
out.sort(key=lambda e: -e["len"])
json.dump(out, open(outj, "w"))
print(f"skeleton px {int(B.sum())}, ends {len(ends)}, ends with branch >= {minlen}: {len(out)}")
for e in out[:40]:
    print(f"  tip {e['tip'][0]},{e['tip'][1]} len {e['len']} j{e['ji']} ({e['dj']}) dir {e['dir']}")
