# K1604 s14: clusters of changed pixels between two captures. python clus14.py <a.png> <b.png> [--r 40]
import sys
import numpy as np
from PIL import Image
a = sys.argv[1:]; r = int(a[a.index('--r') + 1]) if '--r' in a else 40
A = np.asarray(Image.open(a[0]).convert('L')).astype(int); B = np.asarray(Image.open(a[1]).convert('L')).astype(int)
ys, xs = np.nonzero(np.abs(A - B) > 2); cl = []
for x, y in zip(xs, ys):
    for c in cl:
        if abs(c['cx'] - x) < r and abs(c['cy'] - y) < r: c['p'].append((x, y)); break
    else: cl.append({'cx': x, 'cy': y, 'p': [(x, y)]})
for c in cl:
    P = np.array(c['p']); d = (B - A)[P[:, 1], P[:, 0]]
    print('ctr %d %d n %d bbox %d %d %d %d maxabs %d lighter %d darker %d' % (P[:, 0].mean(), P[:, 1].mean(), len(P), P[:, 0].min(), P[:, 1].min(), P[:, 0].max(), P[:, 1].max(), np.abs(d).max(), (d > 2).sum(), (d < -2).sum()))
print('total', len(xs))
