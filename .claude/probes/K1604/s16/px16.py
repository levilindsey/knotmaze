# K1604 s16: values at pixels in m16 / s16 / v1, and the bake arms whose junction lies nearest: python px16.py <maze> x,y [x,y ...]
import json, os, sys
import numpy as np
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(here, 'out'); O14 = os.path.join(here, '..', 's14', 'out')
m = sys.argv[1]; pts = [tuple(int(v) for v in a.split(',')) for a in sys.argv[2:]]
I = {t: np.asarray(Image.open(os.path.join(p, m, 'gf_b2.png')).convert('RGB')).astype(int) for t, p in (('m16', os.path.join(O, 'm16')), ('s16', os.path.join(O, 's16')), ('v1', os.path.join(O14, 's14')))}
A = json.load(open(os.path.join(O14, 'dump_%s.json' % m)))['toDevA']; B = json.load(open(os.path.join(O, 'bake16_%s.json' % m)))['items']
for x, y in pts:
    v = {t: int(I[t][y, x].max()) for t in I}
    near = sorted(B, key=lambda q: (q['Jpos'][0] * A[0] + A[4] - x) ** 2 + (q['Jpos'][1] * A[3] + A[5] - y) ** 2)[:3]
    print((x, y), v, ' | '.join('E%d O%d x%d %s mc%d best %.3f d%.0f' % (q['E'], q['O'], q['x'], q['side'], q['mc'], q['mcBest'], ((q['Jpos'][0] * A[0] + A[4] - x) ** 2 + (q['Jpos'][1] * A[3] + A[5] - y) ** 2) ** .5) for q in near))
