# K1424 s2 item 4: px differing OUTSIDE every routed junction's disc between two captures of one maze/mode.
#   python outside.py <census.json> <a.png> <b.png> [R=151.9] [shot labels]
# Disc centres = the census's per-junction screen point (pt, else center); the header SHA text (y 100-125,
# x > 2200 on a BIG shot) is excluded and counted apart.
import sys, json
import numpy as np
from PIL import Image

cen, pa, pb = sys.argv[1], sys.argv[2], sys.argv[3]
R = float(sys.argv[4]) if len(sys.argv) > 4 else 151.9
C = json.load(open(cen))
a = np.asarray(Image.open(pa).convert('RGB')).astype(int)
b = np.asarray(Image.open(pb).convert('RGB')).astype(int)
d = np.abs(a - b).max(2)
H, W = d.shape
yy, xx = np.mgrid[0:H, 0:W]
inside = np.zeros((H, W), bool)
for j in C['data']['jn']:
    c = j.get('pt') or j.get('center')
    if not c: continue
    inside |= (xx - c[0]) ** 2 + (yy - c[1]) ** 2 <= R * R
hdr = (yy >= 100) & (yy <= 125) & (xx >= W - 200)
out = (~inside) & (~hdr)
print(f"outside discs: {(d[out] > 0).sum()} px (max {d[out].max()}), >16: {(d[out] > 16).sum()} | inside discs: {(d[inside] > 0).sum()} px | header: {(d[hdr] > 0).sum()} px")
