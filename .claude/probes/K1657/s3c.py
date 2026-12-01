# K1657 s1: cluster the d3 readout's fringe pixels by status (2 flagged fallback taken, 3 dropped as unflagged, 4 none
# within h + INH_FR), with the master border grey under each cluster.   python s3c.py <maze>...
import os, sys
import numpy as np
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__))
def clusters(k):
    seen = np.zeros_like(k); out = []
    for y0, x0 in zip(*np.nonzero(k)):
        if seen[y0, x0]: continue
        st = [(y0, x0)]; seen[y0, x0] = True; pts = []
        while st:
            y, x = st.pop(); pts.append((y, x))
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    yy, xx = y + dy, x + dx
                    if 0 <= yy < k.shape[0] and 0 <= xx < k.shape[1] and k[yy, xx] and not seen[yy, xx]:
                        seen[yy, xx] = True; st.append((yy, xx))
        out.append(pts)
    return out
for mz in sys.argv[1:]:
    f = os.path.join(here, 'out', 'd3', mz, 'gf_b2.png')
    if not os.path.exists(f):
        print(mz, 'missing'); continue
    a = np.asarray(Image.open(f).convert('RGB')).astype(int)
    m = np.asarray(Image.open(os.path.join(here, 'out', 'm', mz, 'gf_b2.png')).convert('L')).astype(int)
    st = a[:, :, 1] // 40; rd = a[:, :, 0] < 200
    for s in (2, 3, 4):
        k = rd & (st == s); cl = clusters(k)
        print(mz, 'status', s, 'px', int(k.sum()), 'clusters', len(cl))
        if s >= 3:
            for pts in cl:
                ys = [p[0] for p in pts]; xs = [p[1] for p in pts]
                print('   (%d,%d)-(%d,%d) n%d grey %d' % (min(xs), min(ys), max(xs), max(ys), len(pts), np.mean([m[p] for p in pts])))
