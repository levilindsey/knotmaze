# K1604 s16: the pixels behind a place's nonzero count: python res16.py <name> <a> <b> [th]   (a, b in m16 s16 v1 mnow m16b s16b)
import json, os, sys
import numpy as np
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(here, 'out'); O14 = os.path.join(here, '..', 's14', 'out')
exec(open(os.path.join(here, 'places16.py'), encoding='utf-8').read())
nm, ta, tb = sys.argv[1:4]; th = int(sys.argv[4]) if len(sys.argv) > 4 else 6
S = lambda t: os.path.join(O14, 's14' if t == 'v1' else t) if t in ('v1', 'mnow') else os.path.join(O, t)
g, _, m, x, y = [p for p in P if p[1] == nm][0]
A, B = [np.asarray(Image.open(os.path.join(S(t), m, 'gf_b2.png')).convert('RGB')).astype(int) for t in (ta, tb)]
d = np.abs(A - B).max(2); y0, x0 = max(0, y - 60), max(0, x - 60); w = d[y0:y + 61, x0:x + 61]
ys, xs = np.nonzero(w > th)
print(nm, m, (x, y), len(xs), 'px >', th, ':', ' '.join('(%d,%d)%+d' % (xx + x0, yy + y0, int(B[yy + y0, xx + x0].max() - A[yy + y0, xx + x0].max())) for yy, xx in zip(ys, xs))[:900])
