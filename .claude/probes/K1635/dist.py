# K1635 s1: for the grey pixels (L 70..200) in a box of a capture, the nearest chains' centreline distances in world
# units (h = 0.4 is a thread's outer edge, the AA fringe lies at h .. h + aa): which border a grey hairline belongs to.
#   python dist.py <capDir> <x0> <y0> <x1> <y1> [lo=70] [hi=200]
import json, os, sys
import numpy as np
from PIL import Image
d = sys.argv[1]; x0, y0, x1, y1 = map(int, sys.argv[2:6]); lo = int(sys.argv[6]) if len(sys.argv) > 6 else 70
hi = int(sys.argv[7]) if len(sys.argv) > 7 else 200
sc = json.load(open(os.path.join(d, 'scene_gf.json')))
v = [float(x) for x in open(os.path.join(d, 'gf_b2view.txt')).read().split('\n')[1].split(',')]; dpr = sc['camera']['dpr']
im = np.asarray(Image.open(os.path.join(d, 'gf_b2.png')).convert('L')).astype(int)
segs = []
for ci, c in enumerate(sc['chains']):
    P = np.asarray(c['pts']).reshape(-1, 2)
    if c.get('closed'): P = np.vstack([P, P[:1]])
    segs.append((ci, P))
def wpt(x, y): return ((x / dpr - v[4]) / v[0], (y / dpr - v[5]) / v[3])
def dseg(P, q):
    a, b = P[:-1], P[1:]; ab = b - a; t = np.clip(((q - a) * ab).sum(1) / np.maximum((ab * ab).sum(1), 1e-12), 0, 1)
    e = a + ab * t[:, None] - q; dd = np.hypot(e[:, 0], e[:, 1]); k = int(dd.argmin()); return dd[k], k
for y in range(y0, y1 + 1):
    for x in range(x0, x1 + 1):
        L = im[y, x]
        if not (lo <= L <= hi): continue
        q = np.asarray(wpt(x + 0.5, y + 0.5))
        r = sorted((dseg(P, q) + (ci,) for ci, P in segs if len(P) > 1), key=lambda t: t[0])[:3]
        print('(%d,%d) L%3d  ' % (x, y, L) + '  '.join('c%d d%.3f k%d' % (ci, dd, k) for dd, k, ci in r))
