# K1646 s2: per-place measures for classing places.py's places (before tag A, after tag B), and a first class.
#   python cls.py <tagA> <tagB> <maze,...>   reads out/places_<A>_<B>.json, writes out/cls_<A>_<B>.json + out/classes.json
# Per place, in its box padded 6 px: dark px (lum < 128) lost / gained, ink sum change, and the dark components
# (8-connected) before and after. A place whose component count changes (a border broken, or a bit gone or added),
# or that loses more than 15 dark px, is flagged 'look' (to be viewed before it is classed); the rest 'same kind'.
import json, os, sys
import numpy as np
from PIL import Image
def ncomp(m):  # 8-connected components of a bool array
    seen = np.zeros_like(m); n = 0; H, W = m.shape
    for sy, sx in zip(*np.nonzero(m)):
        if seen[sy, sx]: continue
        n += 1; st = [(sy, sx)]; seen[sy, sx] = True
        while st:
            y, x = st.pop()
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    yy, xx = y + dy, x + dx
                    if 0 <= yy < H and 0 <= xx < W and m[yy, xx] and not seen[yy, xx]: seen[yy, xx] = True; st.append((yy, xx))
    return n
here = os.path.dirname(os.path.abspath(__file__)); out = os.path.join(here, 'out')
ta, tb, mz = sys.argv[1], sys.argv[2], sys.argv[3].split(',')
P = json.load(open(os.path.join(out, 'places_%s_%s.json' % (ta, tb))))
NAMED = [('A_3', 875, 614, 'named place: specks'), ('A_6', 2124, 670, 'named place: nick'), ('A_6', 2153, 676, 'named place: ring'), ('A_4', 1838, 661, 'named place: spike')]
R, C = {}, {}
for m in mz:
    if m not in P: continue
    a = np.asarray(Image.open(os.path.join(out, ta, m, 'gf_b2.png')).convert('L')).astype(int)
    b = np.asarray(Image.open(os.path.join(out, tb, m, 'gf_b2.png')).convert('L')).astype(int)
    for i, p in enumerate(P[m]['places']):
        x0, y0, x1, y1 = p['x0'] - 6, p['y0'] - 6, p['x1'] + 7, p['y1'] + 7
        A, B = a[y0:y1, x0:x1], b[y0:y1, x0:x1]; da, db = A < 128, B < 128
        na = ncomp(da); nb = ncomp(db)
        lost, gain = int((da & ~db).sum()), int((db & ~da).sum()); ink = int(((255 - B) - (255 - A)).sum() / 255)
        r = dict(x=p['x'], y=p['y'], px=p['px'], lost=lost, gain=gain, ink=ink, cc=[int(na), int(nb)])
        cl = next((t for mm, x, y, t in NAMED if mm == m and p['x0'] - 14 <= x <= p['x1'] + 14 and p['y0'] - 14 <= y <= p['y1'] + 14), '')
        flag = na != nb or lost > 15
        r['class'] = cl or ('look' if flag else 'same kind'); R['%s#%d' % (m, i)] = r
        C['%s#%d' % (m, i)] = dict(cls=r['class'], note='lost %d / gained %d dark px, ink %+d, components %d -> %d' % (lost, gain, ink, na, nb))
json.dump(R, open(os.path.join(out, 'cls_%s_%s.json' % (ta, tb)), 'w'), indent=0)
json.dump({k: dict(**{'class': v['cls']}, note=v['note']) for k, v in C.items()}, open(os.path.join(out, 'classes.json'), 'w'), indent=0)
from collections import Counter
print('places', len(R), dict(Counter(v['class'] for v in R.values())))
for k, v in sorted(R.items(), key=lambda kv: -kv[1]['px']):
    if v['class'] != 'same kind': print(k, v)
