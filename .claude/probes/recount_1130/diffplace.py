# K1632 s1: pixel diff of two captures' gf_b2.png (the border look), clustered, each cluster attributed to the nearest
# changed pin of finder.mts's list (a G line: the stage lengthened that pin's key window). A diff pixel is "at a found
# place" when it lies within (stage window + 1.5 h) of a changed pin, in device px; everything else is "away".
#   python -I diffplace.py <capA> <capB> <list.txt|-> <out.json> [step=1]
import sys, json, re, os
import numpy as np
from PIL import Image
a_dir, b_dir, list_f, out_f = sys.argv[1:5]
step = int(sys.argv[5]) if len(sys.argv) > 5 else 1
A = np.asarray(Image.open(os.path.join(a_dir, "gf_b2.png")).convert("RGB")).astype(np.int16)
B = np.asarray(Image.open(os.path.join(b_dir, "gf_b2.png")).convert("RGB")).astype(np.int16)
d = np.abs(A - B).max(axis=2)
mask = d >= step
sites = json.load(open(os.path.join(a_dir, "sites_gf.json")))
ppw = abs(sites["toDevA"][0])
h_px = 0.4 * ppw
places = []
if list_f != "-":
    for ln in open(list_f):
        if " G" not in ln: continue
        m = re.search(r"q(\d+) c(\d+) .* (WL|WR) .* stage ([\d.]+) at \(([\d.]+),([\d.]+)\)", ln)
        if m: places.append((int(m[1]), int(m[2]), m[3], float(m[4]), float(m[5]), float(m[6])))
ys, xs = np.nonzero(mask)
H, W = mask.shape
# connected components (8-neighbour, 3 px dilation via a grid of 4 px cells)
cell = {}
for y, x in zip(ys.tolist(), xs.tolist()):
    cell.setdefault((y // 4, x // 4), []).append((y, x))
seen = set(); clusters = []
for k in cell:
    if k in seen: continue
    stack = [k]; seen.add(k); pts = []
    while stack:
        c = stack.pop(); pts += cell[c]
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                n = (c[0] + dy, c[1] + dx)
                if n in cell and n not in seen: seen.add(n); stack.append(n)
    clusters.append(pts)
away = 0; at = 0; out = []
for pts in clusters:
    py = np.array([p[0] for p in pts]); px = np.array([p[1] for p in pts])
    best = None
    for (q, c, side, ws, x0, y0) in places:
        r = (ws + 1.5 * 0.4) * ppw
        inside = ((px - x0) ** 2 + (py - y0) ** 2) <= r * r
        n = int(inside.sum())
        if best is None or n > best[0]: best = (n, q, c, side, x0, y0)
    # a pixel counts as attributed when ANY place covers it
    cov = np.zeros(len(pts), bool)
    for (q, c, side, ws, x0, y0) in places:
        r = (ws + 1.5 * 0.4) * ppw
        cov |= ((px - x0) ** 2 + (py - y0) ** 2) <= r * r
    na = int((~cov).sum()); away += na; at += int(cov.sum())
    la = A[py, px].sum(axis=1); lb = B[py, px].sum(axis=1)
    darker = int(((la - lb) >= 3 * 18).sum()); lighter = int(((lb - la) >= 3 * 18).sum())  # ink added / removed (>= 18 levels)
    out.append({"n": len(pts), "away": na, "darker": darker, "lighter": lighter, "cx": float(px.mean()), "cy": float(py.mean()), "bbox": [int(px.min()), int(py.min()), int(px.max()), int(py.max())],
                "maxd": int(d[py, px].max()), "place": None if best is None else {"q": best[1], "c": best[2], "side": best[3], "x": best[4], "y": best[5]}})
out.sort(key=lambda o: -o["n"])
json.dump({"step": step, "diff": int(mask.sum()), "at": at, "away": away, "clusters": out}, open(out_f, "w"), indent=1)
print(f"diff {int(mask.sum())} px (step {step}) in {len(clusters)} clusters: at places {at}, away {away}; places {len(places)}")
