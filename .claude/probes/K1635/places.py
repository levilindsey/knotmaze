# K1635 s2: the places where a run's border look (gf_b2.png) differs from a base run's (> 6 levels), grouped by
# 8-neighbour 16 px cells: per place its centre, box, changed px, and px darker / lighter in the run (ink added / cut).
#   python places.py <base tag> <run tag> [A_3 A_4 A_5 A_6]   (tags = dirs under out/)
import os, sys
import numpy as np
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(here, 'out')
B, R = sys.argv[1], sys.argv[2]; MZ = sys.argv[3:] or ['A_3', 'A_4', 'A_5', 'A_6']
C = 16
def img(t, m): return np.asarray(Image.open(os.path.join(O, t, m, 'gf_b2.png')).convert('L')).astype(np.int16)
for m in MZ:
    a, b = img(B, m), img(R, m); dd = b - a; ch = np.abs(dd) > 6
    ys, xs = np.nonzero(ch); print('%s  %s -> %s  changed %d px' % (m, B, R, len(xs)))
    cells = {}
    for x, y in zip(xs, ys): cells.setdefault((x // C, y // C), []).append((x, y))
    seen = set()
    for c0 in sorted(cells):
        if c0 in seen: continue
        st, grp = [c0], []; seen.add(c0)
        while st:
            c = st.pop(); grp += cells[c]
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    n = (c[0] + dx, c[1] + dy)
                    if n in cells and n not in seen: seen.add(n); st.append(n)
        g = np.asarray(grp); v = dd[g[:, 1], g[:, 0]]
        print('   (%4d,%4d) box %d..%d x %d..%d  px %4d  darker %4d lighter %4d  max %3d'
              % (int(g[:, 0].mean()), int(g[:, 1].mean()), g[:, 0].min(), g[:, 0].max(), g[:, 1].min(), g[:, 1].max(),
                 len(g), int((v < 0).sum()), int((v > 0).sum()), int(np.abs(v).max())))
