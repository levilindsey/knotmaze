# K1687 s2: s1's places.py unchanged (reads and writes this dir's out/).
# K1687 s1: changed px per maze (max channel step > T levels) between two capture tags, clustered into places.
#   python places.py <tagBefore> <tagAfter> <maze,...> [T=8] [join_px=14]
# Writes out/places_<a>_<b>.json (per maze: views equal, px, places [{x, y, x0, y0, x1, y1, px}]) and prints a summary.
import json, os, sys
import numpy as np
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); out = os.path.join(here, 'out')
ta, tb, mz = sys.argv[1], sys.argv[2], sys.argv[3].split(',')
T = int(sys.argv[4]) if len(sys.argv) > 4 else 8; J = int(sys.argv[5]) if len(sys.argv) > 5 else 14
res = {}
for m in mz:
    pa, pb = os.path.join(out, ta, m), os.path.join(out, tb, m)
    if not (os.path.exists(os.path.join(pa, 'gf_b2.png')) and os.path.exists(os.path.join(pb, 'gf_b2.png'))):
        print(m, 'missing'); continue
    va = open(os.path.join(pa, 'gf_b2view.txt')).readline().strip(); vb = open(os.path.join(pb, 'gf_b2view.txt')).readline().strip()
    A = np.asarray(Image.open(os.path.join(pa, 'gf_b2.png')).convert('RGB'), dtype=np.int16)
    B = np.asarray(Image.open(os.path.join(pb, 'gf_b2.png')).convert('RGB'), dtype=np.int16)
    D = np.abs(A - B).max(2) > T
    Y, X = np.nonzero(D); cell = {}
    for x, y in zip(X, Y): cell.setdefault((x // J, y // J), []).append((x, y))
    seen = set(); pl = []
    for c0 in cell:
        if c0 in seen: continue
        st = [c0]; seen.add(c0); pts = []
        while st:
            c = st.pop(); pts += cell[c]
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    q = (c[0] + dx, c[1] + dy)
                    if q in cell and q not in seen: seen.add(q); st.append(q)
        xs = np.array([p[0] for p in pts]); ys = np.array([p[1] for p in pts])
        pl.append(dict(x=int(round(xs.mean())), y=int(round(ys.mean())), x0=int(xs.min()), y0=int(ys.min()), x1=int(xs.max()), y1=int(ys.max()), px=int(len(xs))))
    pl.sort(key=lambda p: -p['px'])
    res[m] = dict(view=va == vb, px=int(D.sum()), places=pl)
    print('%s view %s px %d places %d: %s' % (m, 'same' if va == vb else 'DIFF', D.sum(), len(pl), ' '.join('(%d,%d)%d' % (p['x'], p['y'], p['px']) for p in pl[:12])))
json.dump(res, open(os.path.join(out, 'places_%s_%s.json' % (ta, tb)), 'w'), indent=1)
